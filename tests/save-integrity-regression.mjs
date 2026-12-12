// Deterministic regression cases for the actual client modules. No production I/O.
import assert from 'node:assert/strict';
import * as P from '../dist/persistence.js?v=2.2.0-beta.5';
import {createCloudSync,linkCareer,getLink,clearLink,setAutoSync} from '../dist/cloud-sync.js';
const A='a'.repeat(64),B='b'.repeat(64);const tests=[];
const test=async(name,fn)=>{await fn();tests.push(name);console.log('PASS',name)};
const career=(id='career-a',day=0)=>({id,company:{name:'Fixture '+id},founder:{name:'Test Founder'},day,accounts:{cash:100}});
const fault=(status,message='fixture network error')=>Object.assign(Error(message),{status});
function deferred(){let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b});return {promise,resolve,reject};}
async function fixture({legacy=false,backend=P.memoryBackend(),day=1,remote=null,account=A,linked=true}={}){
 await P.openStore({backend});const state=career();assert.ok((await P.replaceActive(state)).ok);
 if(legacy)assert.ok(await P.setMeta('cloudLink',{careerId:state.id,cloudRevision:1,syncedLocalRevision:P.activeRevision()}));
 else if(linked)await linkCareer(state,1,P.activeRevision(),A);
 if(day){state.day=day;assert.ok((await P.saveActive(state,P.activeRevision())).ok);}
 let cloud=remote===null?{revision:1,careerId:state.id,day:0,company:state.company.name}:remote;
 const writes=[],requests=[],statuses=[],conflicts=[],timers=new Map();let seq=0,online=true,hookStatus=null,hookSave=null,errStatus=null,errSave=null;
 const request=async(path,body,options={})=>{requests.push(path);
  if(path==='available')return {available:true};
  if(path==='status'){
   if(hookStatus){const h=hookStatus;hookStatus=null;await h();}if(errStatus)throw errStatus;
   if(options.expectedAccount&&options.expectedAccount!==account)throw fault(412,'account changed');
   return {account:{id:account},save:structuredClone(cloud)};
  }
  if(path==='save'){
   writes.push(structuredClone(body));if(hookSave){const h=hookSave;hookSave=null;await h(body);}if(errSave)throw errSave;
   if(body.expectedAccount!==account)throw fault(412,'account changed');
   if(body.expectedRevision!==(cloud?.revision||0))throw fault(409,'revision changed');
   cloud={revision:(cloud?.revision||0)+1,careerId:body.state.id,company:body.state.company.name,day:body.state.day};return {account:{id:account},save:structuredClone(cloud)};
  }throw Error('Unexpected path '+path);
 };
 const sync=createCloudSync({request,isOnline:()=>online,events:new EventTarget(),visibility:new EventTarget(),random:()=>.5,onStatus:s=>statuses.push(s.state),onConflict:c=>conflicts.push(c),onCloudNewer:c=>conflicts.push(c),scheduleTimer:(fn,ms)=>{const id=++seq;timers.set(id,{fn,ms});return id},cancelTimer:id=>timers.delete(id)});
 return {sync,state,writes,requests,statuses,conflicts,timers,backend,get cloud(){return cloud},set cloud(v){cloud=v},set account(v){account=v},set online(v){online=v},set hookStatus(v){hookStatus=v},set hookSave(v){hookSave=v},set errStatus(v){errStatus=v},set errSave(v){errSave=v},async advance(day){state.day=day;assert.ok((await P.saveActive(state,P.activeRevision())).ok);sync.changed();},async tick(){const item=[...timers.entries()][0];assert.ok(item,'scheduled retry exists');timers.delete(item[0]);item[1].fn();await sync.flush();}};
}
const oldLocation=globalThis.location;globalThis.location={hostname:'localhost'};
try{
 await test('Status-race fix: upload latest committed snapshot and its exact revision',async()=>{const f=await fixture();try{f.hookStatus=()=>f.advance(2);await f.sync.flush();assert.equal(f.cloud.day,2);assert.equal((await getLink()).syncedLocalRevision,(await P.readCommitted()).revision);assert.equal(f.sync.status.state,'synced');}finally{f.sync.dispose();}});
 await test('Upload-race fix: newer progress stays pending until acknowledged',async()=>{const f=await fixture();try{f.hookSave=()=>f.advance(2);await f.sync.flush();assert.equal(f.cloud.day,1);assert.notEqual(f.sync.status.state,'synced');assert.equal((await getLink()).syncedLocalRevision,2);assert.ok(f.timers.size);await f.sync.flush();assert.equal(f.cloud.day,2);assert.equal(f.sync.status.state,'synced');}finally{f.sync.dispose();}});
 await test('Transient status failure has a real retry timer and recovers without gameplay',async()=>{const f=await fixture();try{f.errStatus=fault(503);await f.sync.flush();assert.equal(f.sync.status.state,'retry');assert.equal(f.timers.size,1);f.errStatus=null;await f.tick();assert.equal(f.cloud.day,1);assert.equal(f.sync.status.state,'synced');}finally{f.sync.dispose();}});
 await test('Transient upload failure has a real retry timer',async()=>{const f=await fixture();try{f.errSave=fault(0);await f.sync.flush();assert.equal(f.sync.status.state,'retry');assert.equal(f.timers.size,1);f.errSave=null;await f.tick();assert.equal(f.cloud.day,1);assert.equal(f.sync.status.state,'synced');}finally{f.sync.dispose();}});
 await test('HTTP 429 retry waits at least one minute',async()=>{const f=await fixture();try{f.errStatus=fault(429);await f.sync.flush();assert.ok([...f.timers.values()][0].ms>=60000);}finally{f.sync.dispose();}});
 await test('Failed link metadata commit never claims synced',async()=>{const f=await fixture();try{f.backend.compareMeta=async()=>false;await f.sync.flush();assert.equal(f.cloud.day,1);assert.equal((await getLink()).cloudRevision,1);assert.notEqual(f.sync.status.state,'synced');assert.ok(f.timers.size);}finally{f.sync.dispose();}});
 await test('Account switch before status cannot upload the old account career',async()=>{const f=await fixture({account:B});try{f.cloud=null;await f.sync.flush();assert.equal(f.writes.length,0);assert.equal(f.sync.status.state,'relink');assert.equal(f.cloud,null);}finally{f.sync.dispose();}});
 await test('Account switch after status is rejected by bound upload',async()=>{const f=await fixture();try{f.hookSave=()=>{f.account=B;f.cloud=null};await f.sync.flush();assert.equal(f.writes.length,1);assert.equal(f.writes[0].expectedAccount,A);assert.equal(f.cloud,null);assert.equal(f.sync.status.state,'relink');}finally{f.sync.dispose();}});
 await test('Legacy unbound link requires explicit relink; never sends a career',async()=>{const f=await fixture({legacy:true});try{await f.sync.flush();assert.equal(f.writes.length,0);assert.equal(f.requests.length,0);assert.equal(f.sync.status.state,'relink');}finally{f.sync.dispose();}});
 await test('Deleted or empty cloud does not silently recreate a save',async()=>{const f=await fixture();try{f.cloud=null;await f.sync.flush();assert.equal(f.writes.length,0);assert.equal(f.sync.status.state,'relink');}finally{f.sync.dispose();}});
 await test('Opt-out during status prevents upload',async()=>{const f=await fixture();try{f.hookStatus=()=>setAutoSync(false);await f.sync.flush();assert.equal(f.writes.length,0);assert.equal(f.sync.status.state,'off');}finally{f.sync.dispose();}});
 await test('Clearing link during upload does not resurrect it',async()=>{const f=await fixture();try{f.hookSave=()=>clearLink();await f.sync.flush();assert.equal(await getLink(),null);assert.notEqual(f.sync.status.state,'synced');}finally{f.sync.dispose();}});
 await test('Replacement during upload cannot report new career synced',async()=>{const f=await fixture();try{f.hookSave=async()=>{assert.ok((await P.replaceActive(career('career-b'), 'previous',{expectedRevision:P.activeRevision()})).ok);f.sync.changed();};await f.sync.flush();assert.equal(f.cloud.careerId,'career-a');assert.equal((await P.readCommitted()).state.id,'career-b');assert.notEqual(f.sync.status.state,'synced');await f.sync.flush();assert.equal(f.writes.length,1);assert.equal(f.sync.status.state,'local');}finally{f.sync.dispose();}});
 await test('Offline progress persists and reconnect uploads it',async()=>{const f=await fixture();try{f.online=false;await f.sync.flush();assert.equal(f.sync.status.state,'offline');assert.equal(f.writes.length,0);assert.equal((await P.readCommitted()).state.day,1);f.online=true;await f.sync.flush();assert.equal(f.cloud.day,1);}finally{f.sync.dispose();}});
 await test('Conflict carries the displayed local revision, account and cloud revision',async()=>{const f=await fixture();try{f.cloud={revision:2,careerId:'career-a',day:9};await f.sync.flush();assert.equal(f.writes.length,0);assert.equal(f.conflicts.length,1);assert.equal(f.conflicts[0].localRevision,2);assert.equal(f.conflicts[0].accountId,A);assert.equal(f.conflicts[0].cloud.revision,2);}finally{f.sync.dispose();}});
 await test('Atomic career replacement refuses stale expected revision and preserves all saves',async()=>{await P.openStore({backend:P.memoryBackend()});const old=career('old',7);const r=await P.replaceActive(old);const newer=career('old',9);assert.ok((await P.saveActive(newer,r.revision)).ok);const denied=await P.replaceActive(career('new'),'old',{expectedRevision:r.revision});assert.equal(denied.ok,false);assert.equal(denied.code,'conflict');assert.equal((await P.readCommitted()).state.day,9);assert.equal(P.slots().length,0);const ok=await P.replaceActive(career('new'),'old',{expectedRevision:P.activeRevision()});assert.ok(ok.ok);assert.equal((await P.loadSlot(ok.backup.id)).day,9);});
 await test('Committed snapshot stays immutable when game mutates',async()=>{await P.openStore({backend:P.memoryBackend()});const s=career();await P.replaceActive(s);s.day=4;assert.equal((await P.readCommitted()).state.day,0);await P.saveActive(s,P.activeRevision());s.day=5;assert.equal((await P.readCommitted()).state.day,4);});
 await test('Concurrent localStorage fallback writers: one succeeds, stale writer is refused',async()=>{const map=new Map(),storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,String(v)),removeItem:k=>map.delete(k)};let queue=Promise.resolve();const nav=Object.getOwnPropertyDescriptor(globalThis,'navigator');Object.defineProperty(globalThis,'navigator',{configurable:true,value:{locks:{request:(name,options,fn)=>{const job=queue.then(fn);queue=job.catch(()=>{});return job;}}}});
  try{const one=P.storageBackend(storage),two=P.storageBackend(storage);const record=(day,revision)=>({json:JSON.stringify(career('race',day)),careerId:'race',revision,savedAt:'fixture'});await one.apply(()=>({active:record(0,1)}));const write=(b,day)=>b.apply(({active})=>active.revision!==1?{abort:true}:{active:record(day,2)});const [a,b]=await Promise.all([write(one,10),write(two,2)]);assert.equal(a.abort,undefined);assert.equal(b.abort,true);assert.equal(JSON.parse((await one.readActive()).json).day,10);Object.defineProperty(globalThis,'navigator',{configurable:true,value:{}});await assert.rejects(one.apply(()=>({active:record(0,3)})),/coordinate writes/);assert.equal(JSON.parse((await one.readActive()).json).day,10);}finally{if(nav)Object.defineProperty(globalThis,'navigator',nav);else delete globalThis.navigator;}});
}finally{if(oldLocation===undefined)delete globalThis.location;else globalThis.location=oldLocation;}
console.log(JSON.stringify({passed:tests.length,status:'passed'}));
