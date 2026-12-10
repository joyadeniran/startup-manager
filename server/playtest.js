import {validAlias} from '../dist/playtest.js';

export const PLAYTEST_OBJECT='playtest-checkins-v1';
const WINDOW=30*86400000, DAY=86400000;
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const headers={'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers});
const fail=status=>json({ok:false},status);
const valid=b=>b&&typeof b==='object'&&Object.keys(b).length===2&&typeof b.id==='string'&&uuid.test(b.id)&&validAlias(b.alias);
export const playtestStub=env=>env.LEAGUE.get(env.LEAGUE.idFromName(PLAYTEST_OBJECT));
export async function saveCheckin(req,env){
 if(req.method!=='POST')return fail(405);
 if(req.headers.get('Origin')!==new URL(req.url).origin||req.headers.get('Sec-Fetch-Site')==='cross-site')return fail(403);
 // Do not accept check-ins before a private owner report is configured.
 if(typeof env.LEAGUE_ADMIN_TOKEN!=='string'||env.LEAGUE_ADMIN_TOKEN.length<32||!env.ANALYTICS_LIMIT?.limit)return fail(503);
 if(req.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase()!=='application/json')return fail(415);
 if(Number(req.headers.get('Content-Length')||0)>512)return fail(413);
 try{
  if(!(await env.ANALYTICS_LIMIT.limit({key:'playtest:'+(req.headers.get('CF-Connecting-IP')||'unknown')})).success)return fail(429);
  const reader=req.body?.getReader();if(!reader)return fail(400);
  const parts=new Uint8Array(512);let n=0;
  while(true){const {value,done}=await reader.read();if(done)break;if(n+value.byteLength>512){await reader.cancel();return fail(413)}parts.set(value,n);n+=value.byteLength}
  let b;try{b=JSON.parse(new TextDecoder().decode(parts.subarray(0,n)))}catch{return fail(400)}
  if(!valid(b))return fail(400);
  return await playtestStub(env).fetch('https://internal.invalid/__playtest/submit',{method:'POST',body:JSON.stringify(b)});
 }catch{return fail(503)}
}
export async function handlePlaytest(req,ctx){
 const path=new URL(req.url).pathname,submit=path==='/__playtest/submit'&&req.method==='POST';
 if(!submit&&!(path==='/__playtest/read'&&req.method==='GET'))return fail(404);
 const b=submit?await req.json():null;
 if(submit&&!valid(b))return fail(400);
 const sql=ctx.storage.sql,now=Date.now();
 sql.exec('CREATE TABLE IF NOT EXISTS checkins (id TEXT PRIMARY KEY, alias TEXT NOT NULL, created INTEGER NOT NULL)');
 sql.exec('CREATE INDEX IF NOT EXISTS checkins_created ON checkins(created)');
 const r=ctx.storage.transactionSync(()=>{
  sql.exec('DELETE FROM checkins WHERE created<=?',now-WINDOW);
  if(!submit)return json({ok:true,checkins:sql.exec('SELECT alias, strftime(\'%Y-%m-%d\', created/1000, \'unixepoch\') AS day FROM checkins ORDER BY created DESC LIMIT 100').toArray(),count:sql.exec('SELECT COUNT(*) AS n FROM checkins').toArray()[0].n});
  const previous=sql.exec('SELECT alias FROM checkins WHERE id=?',b.id).toArray()[0];
  if(previous)return previous.alias===b.alias?json({ok:true}):fail(409);
  if(sql.exec('SELECT COUNT(*) AS n FROM checkins WHERE created>?',now-DAY).toArray()[0].n>=100)return fail(429);
  sql.exec('INSERT INTO checkins VALUES(?,?,?)',b.id,b.alias,now);
  return json({ok:true},201);
 });
 if(submit&&r.status===201&&await ctx.storage.getAlarm()===null)await ctx.storage.setAlarm(now+DAY);
 return r;
}
export async function expirePlaytest(ctx){
 const sql=ctx.storage.sql;
 sql.exec('DELETE FROM checkins WHERE created<=?',Date.now()-WINDOW);
 const oldest=sql.exec('SELECT MIN(created) AS oldest FROM checkins').toArray()[0].oldest;
 if(oldest!=null)await ctx.storage.setAlarm(oldest+WINDOW);
}
