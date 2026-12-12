// Local test entrypoint only. Never referenced by wrangler.json and never deployed.
import worker,{FounderLeague,PlayerCloud} from '../../server/worker.js';
import {handlePlayer} from '../../server/player-cloud.js';
import {authParams,googleStart,random,verifyIdentityDetails} from '../../server/player-auth.js';
import {generateKeyPair,SignJWT} from 'jose';

export {FounderLeague,PlayerCloud};
const pair=generateKeyPair('RS256');
let rotatedKey;
export default {async fetch(req,env,ctx){
 const u=new URL(req.url);
 // Give independent test clients separate local rate-limit buckets. The same
 // production request limit applies to every simulated client.
 const client=['recovery','webkit','chromium'].indexOf(req.headers.get('X-Fixture-Client'));
 if(client>=0&&u.hostname==='127.0.0.1'&&env.PLAYER_TEST_FIXTURE==='local-only'){
  const headers=new Headers(req.headers);
  headers.set('CF-Connecting-IP','192.0.2.'+(client+1));
  req=new Request(req,{headers});
 }
 if(u.hostname==='localhost'&&u.pathname==='/__test/google'&&env.PLAYER_TEST_FIXTURE==='local-only'){
  const origin=env.PLAYER_ACCOUNTS_ORIGIN,state=u.searchParams.get('state');
  if(!/^http:\/\/127\.0\.0\.1:\d+$/.test(origin)||!(/^[a-f0-9]{64}$/).test(state||''))return new Response(null,{status:400});
  const callback=origin+'/api/player/callback?state='+state+'&code=fixture-a-'+random();
  return new Response('<!doctype html><script>location.replace('+JSON.stringify(callback)+')</script>',{headers:{'Content-Type':'text/html'}});
 }
 if(!u.pathname.startsWith('/api/player/'))return worker.fetch(req,env,ctx);
 if(u.hostname!=='127.0.0.1'||env.PLAYER_TEST_FIXTURE!=='local-only')return new Response(null,{status:404});
 const e=Object.create(env);
 if(req.headers.get('X-Fixture-Rotated')==='yes')e.PLAYER_SESSION_KEY=(rotatedKey??=random());
 if(req.headers.get('X-Fixture-Pilot')==='yes'){e.PLAYER_SIGNIN_AUDIENCE='pilot';e.PLAYER_PILOT_EMAIL='pilot@example.test';}
 return handlePlayer(req,e,{start:async(cfg,state)=>{
  const provider=new URL(await googleStart(cfg,state));
  const mock=new URL('/__test/google','http://localhost:'+new URL(cfg.origin).port);mock.search=provider.search;return mock.toString();
 },exchange:async(cfg,code,state)=>{
  if(!/^fixture-[abcd]-[a-z0-9]{4,80}$/.test(code))throw Error('Rejected fixture authorization');
  if(req.headers.get('X-Fixture-Second')==='yes')code=code.replace(/^fixture-a-/,'fixture-b-');
  const {nonce}=await authParams(cfg,state),{privateKey,publicKey}=await pair;
  const jwt=await new SignJWT({nonce,email:({a:'pilot@example.test',b:'other@example.test',c:'legacy@example.test',d:'another@example.test'})[code.split('-')[1]],email_verified:true}).setProtectedHeader({alg:'RS256'}).setIssuer('https://accounts.google.com').setAudience(cfg.client)
   .setSubject(code.split('-')[1]).setIssuedAt().setExpirationTime('5m').sign(privateKey);
  return verifyIdentityDetails(jwt,cfg.client,nonce,publicKey,cfg.pilotEmail);
 }});
}};
