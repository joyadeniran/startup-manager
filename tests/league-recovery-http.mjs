// Use disposable player-worker accounts only. No real Google, email or production requests.
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
const base=process.env.LEAGUE_URL;
assert.match(base||'',/^http:\/\/127\.0\.0\.1:\d+$/);
async function request(path,cookie='',data,status=200){
 const r=await fetch(base+'/api/'+path,{method:data===undefined?'GET':'POST',redirect:'manual',
  headers:{Cookie:cookie,Origin:base,'X-Fixture-Client':'recovery','Content-Type':'application/json'},body:JSON.stringify(data)});
 const j=r.status===303?null:await r.json();
 assert.equal(r.status,status,path+' '+(j?.error||r.status));
 const cookies=r.headers.getSetCookie().filter(c=>!c.includes('Max-Age=0')).map(c=>c.split(';')[0]).join('; ');
 return {j,cookies,location:r.headers.get('Location')};
}
async function login(who,solo=false){
 const flow=await request(solo?'player/start':'player/start?from=resume','',{},303);
 const state=new URL(flow.location).searchParams.get('state');
 const callback=await request('player/callback?state='+state+'&code=fixture-'+who+'-'+randomUUID().replaceAll('-',''),flow.cookies,undefined,303);
 assert.equal(callback.location,solo?'/account.html':'/league.html?signin=resume');
 return callback.cookies;
}
const state=async c=>(await request('league/state',c)).j;
const player={alias:'Tomi',company:'Beta Labs',fullName:'Test Founder',email:'legacy@example.test',phone:'08031234781',state:'Lagos',adult:true,resident:true,agree:true,consent:true};
const legacy=await request('league/join','',player,201);
const old=legacy.cookies,code=legacy.j.recoveryCode;
await request('league/actions',old,{type:'research',payload:{},expectedRevision:0,idempotencyKey:randomUUID()});
const before=await state(old),a=await login('c'),b=await login('d');
assert.equal(before.revision,1);
// Two people can share a device. Signing in to the league cannot move another
// person's solo career, replace a cloud session, or grant access to downloads.
const solo=await login('c',true),shared=solo+'; '+b;
assert.equal((await request('player/status',shared)).j.account.email,player.email);
assert.equal((await request('player/league-status',shared)).j.account.email,'another@example.test');
await request('player/download',a,undefined,401);
await request('player/download',a.replace('sm_player_league=','sm_player_session='),undefined,401);
await request('league/recover',solo,{},401);
const link={entryId:before.entryId,email:player.email};
await request('league/recover',a,{},404); // Matching email alone is not proof of run ownership.
await request('league/link',a,link,401);
await request('league/link',old,link,401);
await request('league/link',old+'; '+b,{...link,email:'another@example.test'},409);
await request('league/link',old+'; '+a,{...link,entryId:randomUUID()},409);
assert.deepEqual(await state(old),before);
await request('league/link',old+'; '+a,link);
await request('league/link',old+'; '+a,link);
const expected={...before,googleLinked:true};
assert.deepEqual(await state(old),expected);
const other=await login('c');
const recovered=await request('league/recover',other,{});
assert.deepEqual(recovered.j,{ok:true});
assert.ok(!recovered.cookies.includes(code));
const active=recovered.cookies+'; '+other;
assert.deepEqual(await state(active),expected);
await request('league/state',recovered.cookies,undefined,401);
await request('league/state',recovered.cookies+'; '+b,undefined,401);
await request('league/recover',b,{},404);
const command={type:'research',payload:{},entryId:expected.entryId,expectedRevision:1,idempotencyKey:randomUUID()};
await request('league/actions',active,{...command,entryId:randomUUID()},409);
await request('league/actions',active,command);
await request('league/actions',old,command);
const updated=await state(old);
assert.equal(updated.revision,2);
assert.deepEqual(await state(active),updated);
await request('league/logout',active+'; '+solo,{});
assert.equal((await request('player/status',solo)).j.account.email,player.email);
await request('league/recover',other,{},401);
await request('league/state',active,undefined,401);
const fallback=await request('league/join','',{code});
assert.deepEqual(await state(fallback.cookies),updated);
const fresh={...player,email:'another@example.test',alias:'Dee',company:'Clouds',phone:'08031234782',google:true};
await request('league/join','',fresh,401);
await request('league/join',a,fresh,401);
const created=await request('league/join',b,fresh,201);
assert.equal(created.j.googleLinked,true);
await request('league/recover',b+'; '+old,{},409);
const second=await request('league/recover',b,{});
assert.equal((await state(second.cookies+'; '+b)).entryId,created.j.entryId);
const board=JSON.stringify((await request('league/leaderboard')).j);
for(const x of [code,'@example.test','googleLinked','account_hash','08031234781'])assert.ok(!board.includes(x));
await request('player/delete',solo,{confirm:'DELETE'});
await request('league/recover',a,{},401);
const reset=await login('c');
await request('league/recover',reset,{},404);
const {googleLinked,...prior}=updated;
assert.deepEqual(await state(old),prior);
assert.deepEqual(await state(fallback.cookies),prior);
console.log('PASS original session, code, Google link, cross-device resume, stale tabs, revocation, unchanged progress and private standings');
