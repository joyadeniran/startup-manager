// Storage safety regressions (F01, F02, F03, F26 and the quota data-loss path). Uses the real persistence
// module with an in-memory storage that can be made to fail like a full browser quota.
import assert from 'node:assert/strict';
import {createGame,advance} from '../dist/engine.js';
import * as P from '../dist/persistence.js';
const results=[];const test=async(name,fn)=>{await fn();results.push(name);console.log('PASS',name)};
function quotaStorage(limit=Infinity){const m=new Map();let size=0;const total=()=>[...m].reduce((n,[k,v])=>n+k.length+v.length,0);
 return {limit,getItem:k=>m.has(k)?m.get(k):null,setItem(k,v){v=String(v);const next=total()-(m.get(k)?.length||0)-(m.has(k)?k.length:0)+k.length+v.length;if(next>this.limit){const e=Error('quota');e.name='QuotaExceededError';throw e}m.set(k,v)},removeItem:k=>m.delete(k),raw:m}}
const career=(seed,days=0)=>{const s=createGame({seed});if(days)advance(s,days,{interrupt:false});return s};

await test('A stale tab cannot overwrite newer progress (F01)',async()=>{
 await P.openStore({backend:P.memoryBackend()});
 const a=career('tabs');const first=await P.replaceActive(a,'start');assert.ok(first.ok);
 const base=P.activeRevision();
 const tabA=structuredClone(a);advance(tabA,7,{interrupt:false});
 assert.ok((await P.saveActive(tabA,base)).ok,'tab A saves day 7');
 const stale=await P.saveActive(a,base);// tab B still holds the day-0 copy and the old revision
 assert.equal(stale.ok,false);assert.equal(stale.code,'conflict');
 await P.refreshActive();assert.equal(P.loadAuto().day,7,'day 7 survives');
 const kept=await P.saveSlot(a,'Tab B copy',{kind:'backup'});assert.ok(kept.ok,'the stale copy can still be kept separately');
});

await test('Replacing a career archives the stored one first, or changes nothing (F02)',async()=>{
 const storage=quotaStorage();await P.openStore({backend:P.storageBackend(storage,'test')});
 const a=career('old',30);assert.ok((await P.replaceActive(a)).ok);
 const b=career('new');const r=await P.replaceActive(b,'before new career');
 assert.ok(r.ok);assert.ok(r.backup,'previous career archived');
 assert.equal((await P.loadSlot(r.backup.id)).id,a.id);
 // Now storage is nearly full: the archive of b cannot fit, so c must not replace it.
 storage.limit=[...storage.raw].reduce((n,[k,v])=>n+k.length+v.length,0)+1000;
 const c=career('third',60);const fail=await P.replaceActive(c,'before third');
 assert.equal(fail.ok,false);assert.equal(fail.code,'quota');
 await P.refreshActive();assert.equal(P.loadAuto().id,b.id,'the working career stays active');
 assert.equal(P.storageStatus().lastWrite.ok,false,'failure is reported');
});

await test('Same-career, same-day replacement still keeps a backup when content differs',async()=>{
 await P.openStore({backend:P.memoryBackend()});
 const a=career('same');assert.ok((await P.replaceActive(a)).ok);
 const edited=structuredClone(a);edited.accounts.cash-=6000;edited.accounts.retained+=6000;
 const r=await P.replaceActive(edited,'before import');assert.ok(r.backup,'identical id, day and name still archived');
 const unchanged=await P.replaceActive(structuredClone(edited));assert.equal(unchanged.backup,null,'an identical copy is not duplicated');
});

await test('Manual saves are never evicted; automatic backups rotate',async()=>{
 await P.openStore({backend:P.memoryBackend()});
 const s=career('slots');
 for(let i=0;i<P.MANUAL_LIMIT;i++)assert.ok((await P.saveSlot(s,'Manual '+i)).ok);
 const full=await P.saveSlot(s,'One too many');assert.equal(full.ok,false);assert.equal(full.code,'full');
 for(let i=0;i<P.BACKUP_LIMIT+3;i++)assert.ok((await P.saveSlot(s,'Backup '+i,{kind:'backup'})).ok);
 const list=P.slots();
 assert.equal(list.filter(x=>x.kind==='manual').length,P.MANUAL_LIMIT,'all manual saves remain');
 assert.equal(list.filter(x=>x.kind==='backup').length,P.BACKUP_LIMIT);
 assert.equal(list.find(x=>x.kind==='backup').name,'Backup '+(P.BACKUP_LIMIT+2),'newest backup kept');
});

await test('Delete reports a storage failure instead of claiming success (F26)',async()=>{
 const storage=quotaStorage();await P.openStore({backend:P.storageBackend(storage,'test')});
 const s=career('del');const saved=await P.saveSlot(s,'Keep me');assert.ok(saved.ok);
 const setItem=storage.setItem;storage.setItem=()=>{const e=Error('locked');throw e};
 const r=await P.deleteSlot(saved.item.id);assert.equal(r.ok,false);
 storage.setItem=setItem;await P.refreshActive();assert.ok(P.slots().some(x=>x.id===saved.item.id),'the save is still listed');
 assert.ok((await P.deleteSlot(saved.item.id)).ok);assert.ok(!P.slots().some(x=>x.id===saved.item.id));
});

await test('A damaged active save is detected instead of loaded (F03)',async()=>{
 const storage=quotaStorage();storage.setItem('startup-manager-2027:autosave','{"version":1,"state":');
 await P.openStore({backend:P.storageBackend(storage,'test')});
 assert.equal(P.loadAuto(),null);assert.ok(P.damagedActive()?.raw.startsWith('{"version"'));
 const fresh=career('recover');const r=await P.replaceActive(fresh,'Damaged autosave');
 assert.ok(r.ok);assert.ok(r.backup.damaged,'the damaged bytes are kept as a backup, not discarded');
});

await test('Imports reject prototype keys and non-saves',async()=>{
 const file=v=>({size:100,text:async()=>v});
 await assert.rejects(P.importSave(file('{"format":"startup-manager-2027","version":1,"state":{"__proto__":{}}}')));
 await assert.rejects(P.importSave(file('not json')),/valid JSON/);
 await assert.rejects(P.importSave(file('{"format":"other"}')),/compatible/);
});
await test('Cloud sync cannot mark a newer local day as uploaded during a slow status check',async()=>{
 // Use the same versioned module as cloud-sync.js so both read the same store.
 const store=await import('../dist/persistence.js?v=2.2.0-beta.5');
 const {createCloudSync,linkCareer,getLink}=await import('../dist/cloud-sync.js');
 await store.openStore({backend:store.memoryBackend()});
 const s=career('sync');
 await store.replaceActive(s);
 const accountId='a'.repeat(64);await linkCareer(s,1,store.activeRevision(),accountId);
 advance(s,1,{interrupt:false});
 await store.saveActive(s,store.activeRevision());
 const originalFetch=globalThis.fetch;
 let remote={revision:1,careerId:s.id,day:0},first=true;
 globalThis.location={hostname:'localhost'};
 globalThis.addEventListener=()=>{};
 globalThis.document=new EventTarget();
 globalThis.fetch=async(url,options)=>{
  if(url==='/api/player/available')return Response.json({available:true});
  if(url==='/api/player/status'&&first){
   first=false;
   advance(s,1,{interrupt:false});
   await store.saveActive(s,store.activeRevision());
  }
  if(url==='/api/player/save'){
   const {state}=JSON.parse(options.body);
   remote={revision:remote.revision+1,careerId:state.id,day:state.day};
  }
  return Response.json({save:remote,account:{id:accountId}});
 };
 try{
  const sync=createCloudSync({isOnline:()=>true});
  await sync.flush();
  await sync.flush();
  assert.equal(remote.day,2,'the second day must reach the cloud');
  assert.equal((await getLink()).syncedLocalRevision,store.activeRevision());sync.dispose();
 }finally{
  globalThis.fetch=originalFetch;
  delete globalThis.location;
  delete globalThis.addEventListener;
  delete globalThis.document;
 }
});

await test('Autosave reads only return committed progress',async()=>{
 await P.openStore({backend:P.memoryBackend()});
 const s=career('committed');
 await P.replaceActive(s);
 advance(s,1,{interrupt:false});
 assert.equal(P.loadAuto().day,0);
 await P.saveActive(s,P.activeRevision());
 advance(s,1,{interrupt:false});
 assert.equal(P.loadAuto().day,1);
});

console.log(JSON.stringify({passed:results.length,status:'passed'}));
