import {available,keys,deliver,pushURL} from './channels.js';
import {reject} from './league-rules.js';
const day=86400000, hour=day/24, site='https://startupmanager.app/';
const channels=['push','email','whatsapp'];
export function install(db){
 if(db.reminderInstalled)return;
 const run=q=>db.sql.exec(q);
 run('CREATE TABLE IF NOT EXISTS reminder_keys(id INTEGER PRIMARY KEY,pub TEXT,priv TEXT)');
 run('CREATE TABLE IF NOT EXISTS subscriptions(player TEXT,channel TEXT,address TEXT,accepted INTEGER,stop TEXT UNIQUE,PRIMARY KEY(player,channel),UNIQUE(channel,address))');
 run('CREATE TABLE IF NOT EXISTS confirmations(player TEXT,channel TEXT,code TEXT,created INTEGER,tries INTEGER,PRIMARY KEY(player,channel))');
 run('CREATE TABLE IF NOT EXISTS campaigns(id TEXT PRIMARY KEY,audience TEXT,copy TEXT,due INTEGER)');
 run('CREATE TABLE IF NOT EXISTS notices(player TEXT,event TEXT,copy TEXT,created INTEGER,channel TEXT,result TEXT,opened INTEGER,returned INTEGER,resumed INTEGER,PRIMARY KEY(player,event))');
 run('CREATE INDEX IF NOT EXISTS notice_time ON notices(player,created)');
 run('CREATE TABLE IF NOT EXISTS positions(player TEXT PRIMARY KEY,place INTEGER,leader TEXT)');
 db.reminderInstalled=true;
}
export function choose(row,prior,leader,ends,now,deal){
 const idle=now-row.updatedAt,d=row.metrics.day;
 if(ends-now<=2*day)return ['closing','The league closes in '+Math.ceil((ends-now)/hour)+' hours. Finish your 90 days before time runs out.'];
 if(prior&&prior.place<row.rank)return ['rank-'+row.rank,'You moved from #'+prior.place+' to #'+row.rank+' in the provisional standings. See who moved ahead.'];
 if(prior&&leader&&prior.leader!==leader&&row.id!==leader)return ['lead-'+leader,'A new founder leads the provisional table. See how your company compares.'];
 if(idle>=hour*4&&deal)return ['deal-'+deal,'Your negotiation is still open. Pick up where you left off.'];
 if(d>=80&&d<90&&idle>=hour*4)return ['finish','Only '+(90-d)+' game days left. Bring your company to Day 90.'];
 if(idle>=day)return ['idle-'+row.updatedAt,'Your company is saved at Day '+d+'. Ready for your next move?'];
 return null;
}
const latest=(db,id)=>db.first('SELECT * FROM notices WHERE player=? ORDER BY created DESC LIMIT 1',id);
export function record(db,id,kind,now,n=latest(db,id)){
 if(!['opened','returned','resumed'].includes(kind))return;
 if(n&&now>=n.created&&now-n.created<day&&!n[kind])db.sql.exec('UPDATE notices SET '+kind+'=? WHERE player=? AND event=?',now,id,n.event);
}
function open(s,now){return s&&!s.finalized&&now>=s.startsAt&&now<s.endsAt}
export async function preferences(db,e,b,now){
 const id=e.id,c=b.channel,env=db.env,ready=available(env);
 const run=(q,...args)=>db.sql.exec(q,...args);
 if(b.action==='visit'){
  const n=latest(db,id);
  if(!n||now<n.created||now-n.created>=day)return {ok:true,message:'',fresh:false};
  if(b.clicked===true&&b.notice===n.created&&n.result==='accepted')record(db,id,'opened',now,n);
  record(db,id,'returned',now,n);
  return {ok:true,message:n.copy,fresh:!n.returned};
 }
 if(b.action==='pushMessage'){
  const n=latest(db,id);
  return {ok:true,notice:n?.created,message:n?.channel==='push'&&now-n.created<hour&&db.first("SELECT 1 FROM subscriptions WHERE player=? AND channel='push'",id)?n.copy:''};
 }
 if(b.action!=='read'){
  if(!channels.includes(c))reject(400,'Choose a channel.');
  if(b.action==='off'){
   run('DELETE FROM subscriptions WHERE player=? AND channel=?',id,c);
   run('UPDATE confirmations SET code=NULL WHERE player=? AND channel=?',id,c);
  }else{
   if(!ready[c]||!open(db.season(),now)||e.status!=='active'||b.consent!==true)reject(400,'Reminders unavailable.');
   const reg=db.first('SELECT email,phone FROM registrations WHERE entry_id=?',id);
   const address=c==='push'?b.endpoint:c==='email'?reg?.email:reg?.phone;
   if(!address||c==='push'&&!pushURL(address))reject(400,'Unavailable address.');
   if(b.action==='request'&&c!=='push'){
    const old=db.first('SELECT created FROM confirmations WHERE player=? AND channel=?',id,c);
    if(old&&now-old.created<hour)reject(429,'Try again in an hour.');
    const pin=String(100000+crypto.getRandomValues(new Uint32Array(1))[0]%900000);
    run('INSERT OR REPLACE INTO confirmations VALUES(?,?,?,?,0)',id,c,pin,now);
    const response=await deliver(db,c,address,'Founders League reminder code: '+pin+'. Expires in 10 minutes. Ignore if you did not request this.',true);
    if(!response.ok){
     // Only a definite rejection gets a shorter cooldown. Never resend automatically.
     run('UPDATE confirmations SET code=NULL,created=? WHERE player=? AND channel=? AND created=?',now-hour+60000,id,c,now);
     reject(503,'Verification failed. Request another code in a minute.');
    }
    return {ok:true,pending:true};
   }
   if(b.action!=='enable')reject(400,'Invalid action.');
   if(c!=='push'){
    const check=db.first('SELECT * FROM confirmations WHERE player=? AND channel=?',id,c);
    run('UPDATE confirmations SET tries=tries+1 WHERE player=? AND channel=?',id,c);
    if(typeof b.code!=='string'||!check||check.tries>=5||now-check.created>=600000||check.code!==b.code)reject(400,'Invalid or expired code.');
    run('UPDATE confirmations SET code=NULL WHERE player=? AND channel=?',id,c);
   }
   run('INSERT OR REPLACE INTO subscriptions VALUES(?,?,?,?,?)',id,c,address,now,crypto.randomUUID());
  }
 }
 const subscribed=run('SELECT channel FROM subscriptions WHERE player=?',id).toArray().map(x=>x.channel);
 return {ok:true,ready,subscribed,key:(await keys(db)).pub};
}
function pick(options,ready,allowWhatsApp){
 return channels.map(c=>options.find(x=>x.channel===c&&ready[c]&&(c!=='whatsapp'||allowWhatsApp))).find(Boolean);
}
function preview(db,rows,now,ready){
 const counts={push:0,email:0,whatsapp:0,inbox:0,limited:0};
 const recent=new Set(db.sql.exec('SELECT DISTINCT player FROM notices WHERE created>?',now-day).toArray().map(x=>x.player));
 const byPlayer=new Map();
 for(const row of db.sql.exec('SELECT player,channel FROM subscriptions').toArray()){
  if(!byPlayer.has(row.player))byPlayer.set(row.player,[]);
  byPlayer.get(row.player).push(row);
 }
 for(const row of rows){
  if(recent.has(row.id)){counts.limited++;continue}
  const sub=pick(byPlayer.get(row.id)||[],ready,true);
  counts[sub?.channel||'inbox']++;
 }
 return counts;
}
function matches(group,r,now){return group==='active'||group==='idle'&&now-r.updatedAt>=day||group==='finalStretch'&&r.metrics.day>=80}
export function manage(db,b,now){
 const rows=db.list(now).provisional;
 if(b.action==='schedule'){
  if(!open(db.season(),now)||!['active','idle','finalStretch'].includes(b.group)||typeof b.copy!=='string'||!b.copy.trim()||b.copy.length>180||/[<>\r\n]/.test(b.copy)||!Number.isSafeInteger(b.due)||b.due>=db.season().endsAt||b.due<now-60000||typeof b.id!=='string'||!/^[-a-f0-9]{36}$/.test(b.id))reject(400,'Check the message and scheduled time.');
  db.sql.exec('INSERT OR IGNORE INTO campaigns VALUES(?,?,?,?)',b.id,b.group,b.copy.trim(),Math.max(b.due,now));
 }else if(b.action==='cancel'&&typeof b.id==='string')db.sql.exec('DELETE FROM campaigns WHERE id=?',b.id);
 else if(b.action!=='stats')reject(400,'Invalid request.');
 const matched=rows.filter(r=>matches(b.group,r,now)),ready=available(db.env);
 return {ok:true,audience:matched.length,reach:preview(db,matched,now,ready),
  ready,subscriptions:db.sql.exec('SELECT channel,count(*) AS total FROM subscriptions GROUP BY channel').toArray(),
  campaigns:db.sql.exec('SELECT * FROM campaigns WHERE due>? ORDER BY due',now-day).toArray(),
  results:db.sql.exec("SELECT channel,result,count(*) AS total,count(opened) AS clicks,count(returned) AS visits,count(resumed) AS moves,count(CASE WHEN opened IS NOT NULL AND resumed>=opened AND result='accepted' THEN 1 END) AS afterClick FROM notices GROUP BY channel,result").toArray()};
}
export async function tick(db,now){
 const s=db.season(),run=(q,...args)=>db.sql.exec(q,...args);
 run('DELETE FROM confirmations WHERE created<?',now-hour);
 run('DELETE FROM notices WHERE created<?',now-30*day);
 if(!open(s,now)){
  if(s&&(s.finalized||now>=s.endsAt))for(const table of ['subscriptions','positions','campaigns','confirmations'])run('DELETE FROM '+table);
  return;
 }
 if(!db.scoresReady)return;
 const rows=db.list(now).provisional,leader=rows[0]?.id||'';
 const campaigns=run('SELECT * FROM campaigns WHERE due<=? AND due>? ORDER BY due DESC',now,now-day).toArray();
 const ready=available(db.env),wat=(new Date(now).getUTCHours()+1)%24;
 const batch=[];
 for(const r of rows){
  const id=r.id,last=latest(db,id);
  if(last&&now-last.created<day)continue;
  const prior=db.first('SELECT * FROM positions WHERE player=?',id);
  const manual=campaigns.find(x=>matches(x.audience,r,now));
  const deal=now-r.updatedAt>=4*hour?db.first("SELECT json_extract(state,'$.deal.id') AS deal FROM entries WHERE id=? AND json_extract(state,'$.deal.status')='active'",id)?.deal:null;
  const automatic=choose(r,prior,leader,s.endsAt,now,deal);
  // One inbox-only welcome for existing active runs on the first sweep.
  const welcome=!prior&&!last&&!manual;
  const event=manual?[manual.id,manual.copy]:welcome?['welcome',automatic?.[1]||'You’re on Day '+r.metrics.day+'. Check the provisional standings, then choose your next move. You can turn on reminders in your Inbox.']:automatic;
  const remember=()=>prior?.place===r.rank&&prior.leader===leader?null:run('INSERT OR REPLACE INTO positions VALUES(?,?,?)',id,r.rank,leader);
  if(!event||db.first('SELECT 1 FROM notices WHERE player=? AND event=?',id,event[0])){remember();continue}
  const [key,copy]=event;
  const options=run('SELECT * FROM subscriptions WHERE player=?',id).toArray();
  const sub=!welcome&&pick(options,ready,manual||key==='closing'||key.startsWith('lead-'));
  if(sub&&(wat<8||wat>=21||batch.length>=15))continue;
  remember();
  // Reserve synchronously before any network I/O. Ambiguous results are never retried.
  run('INSERT INTO notices VALUES(?,?,?,?,?,?,NULL,NULL,NULL)',id,key,copy,now,sub?.channel||'inbox',sub?'reserved':'posted');
  if(sub)batch.push({id,key,copy,sub});
 }
 await Promise.all(batch.map(async({id,key,copy,sub})=>{
  let result='unknown';
  try{
   const message=copy+'\nResume: '+site+'league-play.html?reminder=1&notice='+now+'\nStop these reminders: '+site+'reminders.html#stop='+sub.stop;
   const res=await deliver(db,sub.channel,sub.address,message);
   result=res.ok?'accepted':'failed';
   if(sub.channel==='push'&&[404,410].includes(res.status))run('DELETE FROM subscriptions WHERE stop=?',sub.stop);
   await res.body?.cancel();
  }catch{}
  run('UPDATE notices SET result=? WHERE player=? AND event=?',result,id,key);
 }));
}
