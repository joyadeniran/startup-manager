import assert from 'node:assert/strict';
import {SignJWT,generateKeyPair} from 'jose';
import {accountKey,authParams,authState,exchangeGoogle,googleStart,parseSession,random,sessionValue,verifyIdentity,verifyState} from '../server/player-auth.js';
const key=random(),cfg={key,client:'fixture.apps.googleusercontent.com',origin:'http://127.0.0.1:4242'};
const flow=await authState(key,1000);
assert.equal(await verifyState(key,flow.cookie,flow.state,1200),true);
assert.equal(await verifyState(key,flow.cookie,random(),1200),false);
assert.equal(await verifyState(random(),flow.cookie,flow.state,1200),false);
assert.equal(await verifyState(key,flow.cookie,flow.state,602000),false);
const params=await authParams(cfg,flow.state),url=new URL(await googleStart(cfg,flow.state));
assert.equal(url.origin,'https://accounts.google.com');
assert.equal(url.searchParams.get('code_challenge_method'),'S256');
assert.equal(url.searchParams.get('code_challenge'),params.challenge);
assert.equal(url.searchParams.get('nonce'),params.nonce);
assert.ok(!url.toString().includes(params.verifier));
const id=await accountKey(key,'fixture-a'),secret=random(),session=await sessionValue(key,id,secret);
assert.notEqual(id,await accountKey(key,'fixture-b'));
assert.equal((await parseSession(key,session)).id,id);
assert.equal(await parseSession(key,session.replace(id,random())),null);
const {privateKey,publicKey}=await generateKeyPair('RS256');
const sign=(opts={})=>new SignJWT({nonce:opts.nonce||params.nonce}).setProtectedHeader({alg:'RS256'})
 .setIssuer(opts.issuer||'https://accounts.google.com').setAudience(opts.aud||cfg.client).setSubject('fixture-a').setIssuedAt().setExpirationTime(opts.exp||'5m').sign(privateKey);
assert.equal(await verifyIdentity(await sign(),cfg.client,params.nonce,publicKey),'fixture-a');
for(const values of [{nonce:'wrong'},{issuer:'https://example.com'},{aud:'wrong'},{aud:[cfg.client,'wrong']},{exp:1}]){
 const signed=await sign(values);await assert.rejects(()=>verifyIdentity(signed,cfg.client,params.nonce,publicKey));
}
const invalid=await sign(),wrong=(await generateKeyPair('RS256')).publicKey;
await assert.rejects(()=>verifyIdentity(invalid,cfg.client,params.nonce,wrong));
// Cloudflare Workers (compatibility date 2025-04-01) throw on redirect:'error', which broke every live sign-in.
const realFetch=globalThis.fetch;let seen;
globalThis.fetch=async (u,init)=>{seen=init;return new Response('{}',{status:400})};
await assert.rejects(()=>exchangeGoogle({...cfg,clientSecret:'fixture-secret-0000'},'code',flow.state),/did not confirm/);
assert.ok(['follow','manual'].includes(seen.redirect),'token exchange must use a redirect mode Workers accept');
globalThis.fetch=async ()=>new Response(null,{status:302,headers:{Location:'https://example.com'}});
await assert.rejects(()=>exchangeGoogle({...cfg,clientSecret:'fixture-secret-0000'},'code',flow.state),/did not confirm/);
globalThis.fetch=realFetch;
console.log('PASS Google authorization state, PKCE, session integrity and signed identity checks');
const leagueFlow=await authState(key,1000,'league');
assert.equal(await verifyState(key,leagueFlow.cookie,leagueFlow.state,1500),true);
assert.equal(await verifyState(key,leagueFlow.cookie.slice(7),leagueFlow.state,1500),false);
assert.equal(await verifyState(key,'league.'+flow.cookie,flow.state,1500),false);
for(const target of ['resume','link']){
 const f=await authState(key,1000,target);
 assert.equal(await verifyState(key,f.cookie,f.state,1200),true);
 assert.equal(await verifyState(key,f.cookie.replace(target+'.','league.'),f.state,1200),false);
}
console.log('PASS signed league return and unchanged account flow');
