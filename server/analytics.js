import {validEvent,MAX_BATCH,validFunnel} from '../dist/analytics-events.js';
import {metricsStub} from './gameplay-metrics.js';
const HEADERS={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
const response=status=>new Response(null,{status,headers:HEADERS});
export async function collectAnalytics(req,env){
 // Browser analytics is deliberately untrusted, optional and isolated from game state.
 if(req.method!=='POST')return response(405);
 if(req.headers.get('Sec-GPC')==='1'||req.headers.get('DNT')==='1')return response(204);
 if(req.headers.get('Origin')!==new URL(req.url).origin||req.headers.get('Sec-Fetch-Site')==='cross-site')return response(403);
 if(!env.LEAGUE?.get||!env.ANALYTICS_LIMIT?.limit)return response(503);
 if(!req.headers.get('Content-Type')?.toLowerCase().startsWith('application/json'))return response(415);
 if(Number(req.headers.get('Content-Length')||0)>4096)return response(413);
 try{
  // The IP is used only as a transient abuse-limit key; it is not written to analytics.
  const key=req.headers.get('CF-Connecting-IP')||'unknown';
  if(!(await env.ANALYTICS_LIMIT.limit({key})).success)return response(429);
  const reader=req.body?.getReader();if(!reader)return response(400);let n=0;const parts=[];
  while(true){const {done,value}=await reader.read();if(done)break;n+=value.byteLength;if(n>4096){await reader.cancel();return response(413)}parts.push(value)}
  const bytes=new Uint8Array(n);let offset=0;for(const p of parts){bytes.set(p,offset);offset+=p.byteLength}
  let b;try{b=JSON.parse(new TextDecoder().decode(bytes))}catch{return response(400)}
  if(!b||Object.keys(b).length!==1||!Array.isArray(b.events)||!b.events.length||b.events.length>MAX_BATCH||!b.events.every(validEvent))return response(400);
  // Only enumerated dimensions and the server-owned version. No IP, cookie, name, URL, user ID or free text.
  const r=await metricsStub(env).fetch('https://internal.invalid/__metrics/collect',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({events:b.events})});
  return response(r.status===204?204:r.status===429?429:503);
 }catch{return response(503)}
}

// Player funnel: an anonymous browser ID and fixed milestone names only. Same guards as aggregate events.
export async function collectFunnel(req,env){
 if(req.method!=='POST')return response(405);
 if(req.headers.get('Sec-GPC')==='1'||req.headers.get('DNT')==='1')return response(204);
 if(req.headers.get('Origin')!==new URL(req.url).origin||req.headers.get('Sec-Fetch-Site')==='cross-site')return response(403);
 if(!env.LEAGUE?.get||!env.ANALYTICS_LIMIT?.limit)return response(503);
 if(!req.headers.get('Content-Type')?.toLowerCase().startsWith('application/json'))return response(415);
 if(Number(req.headers.get('Content-Length')||0)>1024)return response(413);
 try{
  const key=req.headers.get('CF-Connecting-IP')||'unknown';
  if(!(await env.ANALYTICS_LIMIT.limit({key})).success)return response(429);
  let text;try{text=await req.text()}catch{return response(400)}
  if(text.length>1024)return response(413);
  let b;try{b=JSON.parse(text)}catch{return response(400)}
  if(!validFunnel(b))return response(400);
  const r=await metricsStub(env).fetch('https://internal.invalid/__metrics/funnel',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:b.id,stages:b.stages})});
  return response(r.status===204?204:r.status===429?429:503);
 }catch{return response(503)}
}
