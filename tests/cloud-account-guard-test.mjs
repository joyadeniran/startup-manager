// Test actual handlePlayer code with controlled auth and DO dispatch. The real Wrangler
// HTTP integration test additionally exercises actual auth and SQLite; this suite is not that test.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const source=readFileSync(new URL('../server/player-cloud.js',import.meta.url),'utf8');
const originalImports=source.match(/^import .*;\n/gm);assert.equal(originalImports.length,3);
const mock=`
class DurableObject{};
const validate=()=>({ok:true});
const accountKey=()=>{},authState=()=>{},exchangeGoogle=()=>{},googleStart=()=>{},random=()=>{},sessionValue=()=>{},verifyState=()=>{};
const token=x=>typeof x==='string'&&x.length>0;
const sha=async value=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))),x=>x.toString(16).padStart(2,'0')).join('');
const sessionSigningKey=async()=>null;
const parseSession=async(_,value)=>['fixtureA','fixtureB'].includes(value)?{id:value,digest:'fixture-digest'}:null;
`;
const {handlePlayer}=await import('data:text/javascript;base64,'+Buffer.from(mock+source.replace(/^import .*;\n/gm,'')).toString('base64'));
const A=createHash('sha256').update('startup-manager:cloud-sync-account:v1:fixtureA').digest('hex'),B=createHash('sha256').update('startup-manager:cloud-sync-account:v1:fixtureB').digest('hex');
const calls=[],origin='http://127.0.0.1:12345';
const env={PLAYER_ACCOUNTS_ORIGIN:origin,PLAYER_SIGNIN_AUDIENCE:'public',PLAYER_ACCOUNTS_ENABLED:'true',PLAYER_GOOGLE_CLIENT_ID:'fake.apps.googleusercontent.com',PLAYER_GOOGLE_CLIENT_SECRET:'local-fake-client-secret',PLAYER_ACCOUNT_ID_KEY:'local-id-key',PLAYER_SESSION_KEY:'local-session-key',PLAYER_LIMIT:{limit:async()=>({success:true})},PLAYER_ACCOUNTS:{idFromName:x=>x,get:id=>({fetch:async(path,opts)=>{const b=JSON.parse(opts.body);calls.push({id,path,b});return Response.json({ok:true,account:{id:b.accountId},save:null});}})}};
const req=(action,{method='GET',account='fixtureA',body,expected}={})=>handlePlayer(new Request(origin+'/api/player/'+action,{method,headers:{...(account?{Cookie:'sm_player_session='+account}:{}),...(method==='POST'?{Origin:origin,'Content-Type':'application/json'}:{}),...(expected?{'X-Cloud-Account':expected}:{})},...(body?{body:JSON.stringify(body)}:{})}),env);
const cases=[];const test=async(name,fn)=>{await fn();cases.push(name);console.log('PASS',name)};
const state={id:'career-a'};
await test('Unauthenticated status never dispatches to account storage',async()=>{const n=calls.length;assert.equal((await req('status',{account:null})).status,401);assert.equal(calls.length,n);});
await test('Old cached save lacking account binding is refused before storage',async()=>{const n=calls.length;assert.equal((await req('save',{method:'POST',body:{state,expectedRevision:0}})).status,428);assert.equal(calls.length,n);});
await test('Cookie switched after confirmation: mismatched upload is refused before storage',async()=>{const n=calls.length;assert.equal((await req('save',{method:'POST',account:'fixtureB',body:{state,expectedRevision:0,expectedAccount:A}})).status,412);assert.equal(calls.length,n);});
await test('Correct binding reaches the matching account only',async()=>{const r=await req('save',{method:'POST',body:{state,expectedRevision:0,expectedAccount:A}});assert.equal(r.status,200);const c=calls.at(-1);assert.equal(c.id,'player:fixtureA');assert.equal(c.b.accountId,A);assert.equal(c.b.payload.expectedAccount,A);assert.equal((await r.json()).account.id,A);});
await test('Status and download reject a stale account header',async()=>{const n=calls.length;for(const action of ['status','download'])assert.equal((await req(action,{account:'fixtureB',expected:A})).status,412);assert.equal(calls.length,n);});
await test('Account deletion requires binding and refuses a switched account',async()=>{const n=calls.length;assert.equal((await req('delete',{method:'POST',body:{confirm:'DELETE'}})).status,428);assert.equal((await req('delete',{method:'POST',account:'fixtureB',body:{confirm:'DELETE',expectedAccount:A}})).status,412);assert.equal(calls.length,n);});
await test('Opaque identifiers differ by account and are stable across status/download',async()=>{assert.equal((await (await req('status')).json()).account.id,A);assert.equal((await (await req('download')).json()).account.id,A);assert.equal((await (await req('status',{account:'fixtureB'})).json()).account.id,B);assert.notEqual(A,B);});
console.log(JSON.stringify({passed:cases.length,status:'passed'}));
