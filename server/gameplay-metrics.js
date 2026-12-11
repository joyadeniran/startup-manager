import {validEvent,MAX_BATCH} from '../dist/analytics-events.js';
import {ensureControl,controlState,handleControl} from './metrics-control.js';
import {recordFunnel,readFunnelResponse} from './player-funnel.js';

// Dedicated instance of the existing SQLite-backed namespace; never the season object.
export const METRICS_OBJECT='gameplay-metrics-v1';
export const DAILY_CAP=5000;
export const RETENTION_DAYS=30;
const DAY=86400000;
const utcDay=now=>new Date(now).toISOString().slice(0,10);
export const metricsStub=env=>env.LEAGUE.get(env.LEAGUE.idFromName(METRICS_OBJECT));
export function aggregateBatch(events){
 const counts=new Map();
 for(const e of events){const key=JSON.stringify([e.mode,e.event,e.detail,e.viewport]);counts.set(key,(counts.get(key)||0)+1)}
 return [...counts].map(([key,count])=>[...JSON.parse(key),count]);
}
const result=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
export async function handleMetrics(req,ctx,env){
 // Only internal fetches routed to this exact object are permitted.
 if(ctx.id.toString()!==env.LEAGUE.idFromName(METRICS_OBJECT).toString())return result({ok:false},404);
 const path=new URL(req.url).pathname,sql=ctx.storage.sql;
 if(['/__metrics/control','/__metrics/prepare','/__metrics/confirm'].includes(path))return handleControl(req,ctx);
 if(path==='/__metrics/funnel'&&req.method==='POST'){ensureControl(sql);return recordFunnel(req,ctx,controlState(sql).paused)}
 if(path==='/__metrics/funnel-read'&&req.method==='GET')return readFunnelResponse(ctx);
 if(!(path==='/__metrics/collect'&&req.method==='POST')&&!(path==='/__metrics/read'&&req.method==='GET'))return result({ok:false},404);
 let events;
 if(path==='/__metrics/collect'){
  const b=await req.json();events=b.events;
  if(!Array.isArray(events)||!events.length||events.length>MAX_BATCH||!events.every(validEvent))return result({ok:false},400);
 }
 const now=Date.now(),day=utcDay(now),cutoff=utcDay(now-(RETENTION_DAYS-1)*DAY),week=utcDay(now-6*DAY);
 sql.exec('CREATE TABLE IF NOT EXISTS metric_counts (day TEXT NOT NULL,mode TEXT NOT NULL,event TEXT NOT NULL,detail TEXT NOT NULL,viewport TEXT NOT NULL,n INTEGER NOT NULL,PRIMARY KEY(day,mode,event,detail,viewport)) WITHOUT ROWID');
 sql.exec('CREATE TABLE IF NOT EXISTS metric_budget (day TEXT PRIMARY KEY,n INTEGER NOT NULL) WITHOUT ROWID');
 if(events)ensureControl(sql);
 return ctx.storage.transactionSync(()=>{
  // On each collection/read, remove counters outside the rolling retention window.
  // No individual event records, IPs, names or tracking IDs are stored.
  sql.exec('DELETE FROM metric_counts WHERE day<?',cutoff);
  sql.exec('DELETE FROM metric_budget WHERE day<?',cutoff);
  if(events){
   if(controlState(sql).paused)return new Response(null,{status:204,headers:{'Cache-Control':'no-store'}});
   const used=sql.exec('SELECT n FROM metric_budget WHERE day=?',day).toArray()[0]?.n||0;
   if(used+events.length>DAILY_CAP)return result({ok:false,error:'Daily aggregate analytics limit reached.'},429);
   for(const [mode,event,detail,viewport,count] of aggregateBatch(events)){
    sql.exec('INSERT INTO metric_counts VALUES(?,?,?,?,?,?) ON CONFLICT(day,mode,event,detail,viewport) DO UPDATE SET n=n+excluded.n',day,mode,event,detail,viewport,count);
   }
   sql.exec('INSERT INTO metric_budget VALUES(?,?) ON CONFLICT(day) DO UPDATE SET n=n+excluded.n',day,events.length);
   return new Response(null,{status:204,headers:{'Cache-Control':'no-store'}});
  }
  const daily=sql.exec('SELECT day,SUM(n) AS count FROM metric_counts WHERE day>=? GROUP BY day ORDER BY day',week).toArray();
  const counts=sql.exec('SELECT mode,event,detail,viewport,SUM(n) AS count FROM metric_counts WHERE day>=? GROUP BY mode,event,detail,viewport ORDER BY mode,event,detail,viewport',week).toArray();
  return result({ok:true,metrics:{from:week,through:day,asOf:now,daily,counts,dailyCap:DAILY_CAP,retentionDays:RETENTION_DAYS}});
 });
}
