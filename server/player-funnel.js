import {validFunnel,stageBits,FUNNEL_STAGES} from '../dist/analytics-events.js';
// Player funnel storage, kept in the isolated gameplay-metrics-v1 object beside the aggregate counters.
// One row per anonymous browser: hashed ID, first and last UTC day seen, number of active days and a
// bitmask of fixed milestones. No IP, account, name, save, URL or free text is stored.
export const FUNNEL_DAILY_CAP=10000;   // accepted funnel writes per UTC day (shared free quota)
export const FUNNEL_NEW_CAP=5000;      // new anonymous players accepted per UTC day
export const FUNNEL_RETENTION_DAYS=120;// rows are deleted this long after a player was last seen
export const RETURN_DAYS=[1,7,14,30];
const DAY=86400000;
const utcDay=now=>new Date(now).toISOString().slice(0,10);
const hashId=async id=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode('sm27-funnel-v1:'+id))),b=>b.toString(16).padStart(2,'0')).join('').slice(0,40);
const result=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const empty=()=>new Response(null,{status:204,headers:{'Cache-Control':'no-store'}});

export function ensureFunnel(sql){
 sql.exec('CREATE TABLE IF NOT EXISTS funnel_players (pid TEXT PRIMARY KEY,first_day TEXT NOT NULL,last_day TEXT NOT NULL,days INTEGER NOT NULL,stages INTEGER NOT NULL) WITHOUT ROWID');
 sql.exec('CREATE INDEX IF NOT EXISTS funnel_first ON funnel_players(first_day)');
 sql.exec('CREATE INDEX IF NOT EXISTS funnel_last ON funnel_players(last_day)');
 sql.exec('CREATE TABLE IF NOT EXISTS funnel_budget (day TEXT PRIMARY KEY,writes INTEGER NOT NULL,new_players INTEGER NOT NULL) WITHOUT ROWID');
}

export async function recordFunnel(req,ctx,paused){
 let b;try{b=await req.json()}catch{return result({ok:false},400)}
 if(!validFunnel(b))return result({ok:false},400);
 if(paused)return empty();
 const sql=ctx.storage.sql,now=Date.now(),day=utcDay(now),pid=await hashId(b.id),bits=stageBits(b.stages);
 ensureFunnel(sql);
 return ctx.storage.transactionSync(()=>{
  sql.exec('DELETE FROM funnel_players WHERE last_day<?',utcDay(now-FUNNEL_RETENTION_DAYS*DAY));
  sql.exec('DELETE FROM funnel_budget WHERE day<?',utcDay(now-7*DAY));
  const budget=sql.exec('SELECT writes,new_players FROM funnel_budget WHERE day=?',day).toArray()[0]||{writes:0,new_players:0};
  if(budget.writes>=FUNNEL_DAILY_CAP)return result({ok:false,error:'Daily funnel limit reached.'},429);
  const known=sql.exec('SELECT 1 AS x FROM funnel_players WHERE pid=?',pid).toArray().length>0;
  if(!known&&budget.new_players>=FUNNEL_NEW_CAP)return result({ok:false,error:'Daily new-player limit reached.'},429);
  sql.exec('INSERT INTO funnel_players VALUES(?,?,?,1,?) ON CONFLICT(pid) DO UPDATE SET days=days+(CASE WHEN excluded.last_day>last_day THEN 1 ELSE 0 END),last_day=MAX(last_day,excluded.last_day),stages=stages|excluded.stages',pid,day,day,bits);
  sql.exec('INSERT INTO funnel_budget VALUES(?,1,?) ON CONFLICT(day) DO UPDATE SET writes=writes+1,new_players=new_players+excluded.new_players',day,known?0:1);
  return empty();
 });
}

// Cohort: anonymous players first seen in the last `windowDays` UTC days.
export function readFunnel(sql,now=Date.now(),windowDays=30){
 ensureFunnel(sql);
 const today=utcDay(now),from=utcDay(now-(windowDays-1)*DAY);
 const sums=FUNNEL_STAGES.map((s,i)=>`SUM((stages>>${i})&1) AS s${i}`).join(',');
 const row=sql.exec(`SELECT COUNT(*) AS players,${sums},SUM(CASE WHEN last_day>first_day THEN 1 ELSE 0 END) AS returned,SUM(CASE WHEN days>=3 THEN 1 ELSE 0 END) AS days3 FROM funnel_players WHERE first_day>=?`,from).toArray()[0]||{};
 const stages=FUNNEL_STAGES.map((stage,i)=>({stage,players:row['s'+i]||0}));
 const retention=RETURN_DAYS.map(n=>{
  // Only players first seen at least n days ago (and still within retention) can have come back n days later.
  const r=sql.exec("SELECT COUNT(*) AS eligible,SUM(CASE WHEN julianday(last_day)-julianday(first_day)>=? THEN 1 ELSE 0 END) AS returned FROM funnel_players WHERE first_day<=? AND first_day>=?",n,utcDay(now-n*DAY),utcDay(now-(FUNNEL_RETENTION_DAYS-1)*DAY)).toArray()[0]||{};
  return {days:n,eligible:r.eligible||0,returned:r.returned||0};
 });
 const daily=sql.exec(`SELECT first_day AS day,COUNT(*) AS players,SUM((stages>>1)&1) AS career,SUM((stages>>2)&1) AS tutorial,SUM(CASE WHEN last_day>first_day THEN 1 ELSE 0 END) AS returned FROM funnel_players WHERE first_day>=? GROUP BY first_day ORDER BY first_day DESC LIMIT 14`,utcDay(now-13*DAY)).toArray();
 const active=sql.exec('SELECT SUM(CASE WHEN last_day=? THEN 1 ELSE 0 END) AS today,SUM(CASE WHEN last_day>=? THEN 1 ELSE 0 END) AS week,SUM(CASE WHEN last_day>=? THEN 1 ELSE 0 END) AS month FROM funnel_players',today,utcDay(now-6*DAY),utcDay(now-29*DAY)).toArray()[0]||{};
 return {from,through:today,asOf:now,windowDays,players:row.players||0,returned:row.returned||0,days3:row.days3||0,stages,retention,daily,active:{today:active.today||0,week:active.week||0,month:active.month||0},retentionDays:FUNNEL_RETENTION_DAYS,dailyCap:FUNNEL_DAILY_CAP,newCap:FUNNEL_NEW_CAP};
}
export async function readFunnelResponse(ctx){return result({ok:true,funnel:readFunnel(ctx.storage.sql)})}
