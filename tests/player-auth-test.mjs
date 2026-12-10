import assert from 'node:assert/strict';
import {SignJWT,generateKeyPair} from 'jose';
import {accountKey,authParams,authState,googleStart,parseSession,random,sessionValue,verifyIdentity,verifyState} from '../server/player-auth.js';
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
console.log('PASS Google authorization state, PKCE, session integrity and signed identity checks');
