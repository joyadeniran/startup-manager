import {buildBrief} from './superadmin-brief.js';
import {metricsStub} from './gameplay-metrics.js';
import {LEAGUE_INSTANCE} from './league-rules.js';
const headers={'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'};
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers});
const fail=(status,error)=>json({ok:false,error},status);
const topics=['overview','activity','tutorial','health','league'];
const valid=(b,keys)=>b&&typeof b==='object'&&!Array.isArray(b)&&Object.keys(b).length===keys.length&&keys.every(k=>Object.hasOwn(b,k));
async function auth(req,env){
 const key=env.SUPERADMIN_TOKEN;
 if(typeof key!=='string'||!/^[a-f0-9]{64}$/.test(key)||key===env.LEAGUE_ADMIN_TOKEN)return 503;
 const candidate=req.headers.get('Authorization')||'';
 if(!/^Bearer [a-f0-9]{64}$/.test(candidate))return 401;
 const bytes=s=>new TextEncoder().encode(s),a=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes(key))),b=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes(candidate.slice(7))));
 let diff=0;for(let i=0;i<a.length;i++)diff|=a[i]^b[i];return diff?401:200;
}
async function body(req){
 if(req.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase()!=='application/json')throw 415;
 if(Number(req.headers.get('Content-Length')||0)>1024)throw 413;
 const reader=req.body?.getReader();if(!reader)throw 400;
 let length=0;const parts=[];
 while(true){const {done,value}=await reader.read();if(done)break;length+=value.byteLength;if(length>1024){await reader.cancel();throw 413}parts.push(value)}
 const data=new Uint8Array(length);let offset=0;for(const part of parts){data.set(part,offset);offset+=part.byteLength}
 try{return JSON.parse(new TextDecoder().decode(data))}catch{throw 400}
}
async function safeRead(fn,key){try{const r=await fn();if(!r.ok)return null;const j=await r.json();return j.ok?j[key]??null:null}catch{return null}}
export async function handleSuperadmin(req,env){
 const url=new URL(req.url);
 if(req.method!=='POST')return fail(405,'Use POST.');
 if(req.headers.get('Origin')!==url.origin||req.headers.get('Sec-Fetch-Site')==='cross-site')return fail(403,'Cross-origin request denied.');
 try{
  const status=await auth(req,env);
  if(status!==200)return fail(status,status===503?'Superadmin not configured.':'Superadmin authorization required.');
  const path=url.pathname.slice('/api/superadmin/'.length),b=await body(req);
  if(path==='notifications'){
   const league=env.LEAGUE.get(env.LEAGUE.idFromName(LEAGUE_INSTANCE));
   return league.fetch('https://internal.invalid/__reminders/manage',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)});
  }
  if(path==='snapshot'||path==='mira'){
   if(path==='snapshot'?!valid(b,[]):!valid(b,['topic'])||!topics.includes(b.topic))return fail(400,'Invalid request.');
   const metrics=metricsStub(env),league=env.LEAGUE.get(env.LEAGUE.idFromName(LEAGUE_INSTANCE));
   const [gameplay,ranked,control,season,funnel]=await Promise.all([
    safeRead(()=>metrics.fetch('https://internal.invalid/__metrics/read'),'metrics'),
    safeRead(()=>league.fetch('https://internal.invalid/__superadmin/ranked'),'stats'),
    safeRead(()=>metrics.fetch('https://internal.invalid/__metrics/control'),'control'),
    safeRead(()=>league.fetch('https://internal.invalid/api/league/season'),'season'),
    safeRead(()=>metrics.fetch('https://internal.invalid/__metrics/funnel-read'),'funnel')
   ]);
   return json({ok:true,asOf:Date.now(),gameplay,ranked,control,season,funnel,brief:buildBrief(gameplay,ranked,control,path==='mira'?b.topic:'overview',funnel),externalMetrics:'not_connected'});
  }
  if(path==='prepare'||path==='confirm'){
   if(path==='prepare'&&(!valid(b,['paused','revision'])||typeof b.paused!=='boolean'||!Number.isSafeInteger(b.revision)||b.revision<0))return fail(400,'Invalid proposal.');
   if(path==='confirm'&&(!valid(b,['proposalId','confirmation'])||typeof b.proposalId!=='string'||!/^[a-f0-9-]{36}$/.test(b.proposalId)||!['PAUSE','RESUME'].includes(b.confirmation)))return fail(400,'Invalid approval.');
   const r=await metricsStub(env).fetch('https://internal.invalid/__metrics/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)});
   return new Response(r.body,{status:r.status,headers});
  }
  return fail(404,'Unknown superadmin endpoint.');
 }catch(e){return fail([400,413,415].includes(e)?e:503,[400,413,415].includes(e)?'Invalid or oversized JSON request.':'Superadmin temporarily unavailable.')}
}
