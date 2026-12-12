// Career storage, v2 (Startup Manager 2.2.0-beta.5).
// Guarantees:
//  - The active career is written with an expected revision. A tab holding an older revision can never
//    overwrite newer progress (F01); it is told, and its copy can be kept as a separate save.
//  - Replacing the active career archives the stored one first, in the same transaction (F02, P0-1).
//    If the archive cannot be written, nothing changes.
//  - Manual saves are never deleted automatically. Automatic backups rotate (newest BACKUP_LIMIT kept).
//  - IndexedDB is the primary store (large quota). localStorage is a fallback with the same rules.
//  - Every write reports its real outcome; callers must not claim success without it (F26).
const PREFIX='startup-manager-2027:';
const DB_NAME='startup-manager-2027',DB_VERSION=1;
export const MANUAL_LIMIT=8,BACKUP_LIMIT=6,SAVE_FORMAT=1;
const tabId=Math.random().toString(36).slice(2)+Date.now().toString(36);
let backend=null,opening=null,cache={active:null,activeJson:null,revision:0,careerId:null,savedAt:null,slots:[],damaged:null};
let lastWrite={ok:true,at:null,error:null};
const listeners=new Set();
let channel=null;
const clone=v=>v==null?v:JSON.parse(JSON.stringify(v));
const now=()=>new Date().toISOString();
const newId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const meta=(state,extra={})=>({name:state.company.name,day:state.day,company:state.company.name,founder:state.founder.name,careerId:state.id,warRoom:!!state.warRoom,savedAt:now(),...extra});
const quotaError=e=>e&&(e.name==='QuotaExceededError'||e.name==='NS_ERROR_DOM_QUOTA_REACHED'||e.code===22||e.code===1014);
const reason=e=>quotaError(e)?'quota':e?.message||String(e||'unknown');
function noteWrite(ok,error=null){lastWrite={ok,at:now(),error};return ok}

// ---------- Backends. Each implements read() and write(mutator) atomically. ----------
// A snapshot is {active:{json,revision,careerId,savedAt}|null, slots:[meta], slotJson:{id:json}}.
function idbBackend(){
 return new Promise((resolve,reject)=>{
  let req;try{req=indexedDB.open(DB_NAME,DB_VERSION)}catch(e){reject(e);return}
  req.onupgradeneeded=()=>{const db=req.result;for(const s of ['active','slots','index','meta'])if(!db.objectStoreNames.contains(s))db.createObjectStore(s)};
  req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error('Storage is blocked by another tab.'));
  req.onsuccess=()=>{
   const db=req.result;
   db.onversionchange=()=>db.close();
   const tx=(stores,mode,fn)=>new Promise((res,rej)=>{let out;const t=db.transaction(stores,mode);t.oncomplete=()=>res(out);t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error||Error('Storage transaction aborted.'));Promise.resolve(fn(t)).then(v=>{out=v}).catch(e=>{try{t.abort()}catch{}rej(e)})});
   const get=(t,store,key)=>new Promise((res,rej)=>{const r=t.objectStore(store).get(key);r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
   resolve({
    kind:'indexeddb',
    async readActive(){return tx(['active'],'readonly',t=>get(t,'active','career'))},
    async readIndex(){return tx(['index'],'readonly',t=>get(t,'index','slots'))},
    async readSlot(id){return tx(['slots'],'readonly',t=>get(t,'slots',id))},
    async getMeta(k){return tx(['meta'],'readonly',t=>get(t,'meta',k))},
    async setMeta(k,v){return tx(['meta'],'readwrite',t=>{t.objectStore('meta').put(v,k)})},
    async compareMeta(k,expected,value){return tx(['meta'],'readwrite',async t=>{
     const current=await get(t,'meta',k);if(JSON.stringify(current??null)!==JSON.stringify(expected??null))return false;
     t.objectStore('meta').put(value,k);return true;
    })},
    // ops: run against current active + index inside ONE readwrite transaction.
    async apply(plan){return tx(['active','slots','index'],'readwrite',async t=>{
     const active=await get(t,'active','career'),index=await get(t,'index','slots')||[];
     const result=plan({active,index});if(!result||result.abort)return result;
     for(const [id,json] of result.putSlots||[])t.objectStore('slots').put(json,id);
     for(const id of result.deleteSlots||[])t.objectStore('slots').delete(id);
     if(result.index)t.objectStore('index').put(result.index,'slots');
     if(result.active)t.objectStore('active').put(result.active,'career');
     return result;
    })}
   });
  };
 });
}
export function storageBackend(storage,kind='localStorage'){
 // Fallback layout keeps the v1 keys readable: autosave envelope and a slots array.
 const read=k=>{try{const v=storage.getItem(PREFIX+k);return v==null?null:JSON.parse(v)}catch{return undefined}};
 const raw=k=>{try{return storage.getItem(PREFIX+k)}catch{return null}};
 const write=(k,v)=>storage.setItem(PREFIX+k,typeof v==='string'?v:JSON.stringify(v));
 const remove=k=>{try{storage.removeItem(PREFIX+k)}catch{}};
 const slotsArray=()=>{const v=read('slots');return Array.isArray(v)?v:[]};
 const guarded=fn=>{
  if(kind!=='localStorage')return fn();
  if(!globalThis.navigator?.locks?.request)throw Error('Browser storage cannot safely coordinate writes. Export your career or use a browser with IndexedDB.');
  return navigator.locks.request(PREFIX+'storage-write',{mode:'exclusive'},fn);
 };
 const readActive=()=>{const text=raw('autosave');if(text==null)return null;let env;try{env=JSON.parse(text)}catch{return {json:text,revision:0,careerId:null,savedAt:null,corrupt:true}}
  if(!env||typeof env!=='object')return {json:text,revision:0,careerId:null,savedAt:null,corrupt:true};
  return {json:JSON.stringify(env.state??null),revision:Number.isInteger(env.revision)?env.revision:1,careerId:env.careerId||env.state?.id||null,savedAt:env.savedAt||null}};
 const readIndex=()=>slotsArray().filter(s=>s&&typeof s==='object'&&typeof s.id==='string').map(({state,...m})=>({kind:'manual',...m}));
 return {
  kind,
  async readActive(){return readActive()},
  async readIndex(){return readIndex()},
  async readSlot(id){const s=slotsArray().find(x=>x?.id===id);return s?(s.rawState?s.state:JSON.stringify(s.state)):undefined},
  async getMeta(k){const raw=storage.getItem(PREFIX+'meta:'+k);return raw==null?undefined:JSON.parse(raw)},
  async setMeta(k,v){return guarded(()=>write('meta:'+k,v))},
  async compareMeta(k,expected,value){return guarded(()=>{
   const raw=storage.getItem(PREFIX+'meta:'+k),current=raw==null?null:JSON.parse(raw);
   if(JSON.stringify(current??null)!==JSON.stringify(expected??null))return false;write('meta:'+k,value);return true;
  })},
  async apply(plan){return guarded(()=>{
   const active=readActive(),index=readIndex();
   const result=plan({active,index});if(!result||result.abort)return result;
   const list=slotsArray().filter(s=>s&&typeof s==='object'&&typeof s.id==='string');
   const before=raw('slots');
   try{
    let next=list.filter(s=>!(result.deleteSlots||[]).includes(s.id));
    for(const [id,json] of result.putSlots||[]){const m=(result.index||[]).find(x=>x.id===id)||{id};let state,rawState=false;try{state=JSON.parse(json)}catch{state=json;rawState=true}next=[{...m,state,...(rawState?{rawState}:{})},...next.filter(s=>s.id!==id)]}
    if(result.putSlots?.length||result.deleteSlots?.length)write('slots',next);
    if(result.active)write('autosave',{version:SAVE_FORMAT,savedAt:result.active.savedAt,revision:result.active.revision,careerId:result.active.careerId,tabId,state:JSON.parse(result.active.json)});
   }catch(e){if(before==null)remove('slots');else try{storage.setItem(PREFIX+'slots',before)}catch{}throw e}
   return result;
  })}
 };
}
export function memoryBackend(){const m=new Map();return storageBackend({getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k),get size(){return m.size}},'memory')}

// ---------- Lifecycle ----------
async function migrateLegacy(db){
 // v1 kept everything in localStorage. Copy it into IndexedDB once, verify, then free the old keys.
 let legacyActive,legacySlots;
 try{legacyActive=localStorage.getItem(PREFIX+'autosave');legacySlots=localStorage.getItem(PREFIX+'slots')}catch{return}
 if(legacyActive==null&&legacySlots==null)return;
 const existing=await db.readActive();
 if(existing){return}// Already migrated (or a newer career exists); never overwrite it with legacy data.
 const ls=storageBackend(localStorage);
 const active=await ls.readActive(),index=await ls.readIndex();
 const putSlots=[];for(const m of index){const json=await ls.readSlot(m.id);if(json)putSlots.push([m.id,json])}
 const migrated=await db.apply(({active:current,index:currentIndex})=>current||currentIndex.length?{abort:true}:{active:active?{...active,revision:1}:null,index,putSlots});
 if(migrated?.abort)return; // Never replace a migration or newer career committed by another tab.
 const check=await db.readActive(),checkIndex=await db.readIndex()||[];
 if((active&&check?.json!==active.json)||checkIndex.length!==index.length)throw Error('Save migration could not be verified.');
 try{localStorage.removeItem(PREFIX+'autosave');localStorage.removeItem(PREFIX+'slots')}catch{}
}
function parseActive(rec){
 cache.damaged=null;cache.active=null;cache.activeJson=null;
 if(!rec){cache.revision=0;cache.careerId=null;cache.savedAt=null;return}
 cache.revision=rec.revision||0;cache.careerId=rec.careerId||null;cache.savedAt=rec.savedAt||null;
 try{const state=JSON.parse(rec.json);if(!state||typeof state!=='object'||!state.company)throw Error('missing company');cache.active=state;cache.activeJson=rec.json}
 catch(e){cache.damaged={raw:rec.json,reason:e.message}}
}
export async function openStore(options={}){
 if(backend&&!options.backend)return status();
 if(opening&&!options.backend)return opening;
 opening=(async()=>{
  if(options.backend)backend=options.backend;
  else{
   try{if(typeof indexedDB==='undefined')throw Error('no indexedDB');backend=await idbBackend();await migrateLegacy(backend)}
   catch(e){console.warn('IndexedDB unavailable; using browser storage fallback.',e);backend=typeof localStorage!=='undefined'?storageBackend(localStorage):{...memoryBackend(),kind:'unavailable',async apply(){throw Error('Durable browser storage is unavailable')},async setMeta(){throw Error('Durable browser storage is unavailable')},async compareMeta(){return false}}}
   // Ask the browser not to evict saves under storage pressure. A refusal changes nothing.
   try{navigator.storage?.persist?.().catch(()=>{})}catch{}
  }
  parseActive(await backend.readActive());
  const index=await backend.readIndex();cache.slots=Array.isArray(index)?index.filter(s=>s&&typeof s==='object'&&typeof s.id==='string'):[];
  if(!options.backend&&typeof BroadcastChannel!=='undefined'){
   channel=new BroadcastChannel('startup-manager-2027:saves');
   channel.onmessage=e=>{const d=e.data;if(!d||d.tabId===tabId)return;for(const fn of listeners)try{fn(d)}catch(err){console.error(err)}};
  }
  return status();
 })();
 try{return await opening}finally{opening=null}
}
function status(){return {backend:backend?.kind,active:clone(cache.active),revision:cache.revision,careerId:cache.careerId,savedAt:cache.savedAt,damaged:cache.damaged?{...cache.damaged}:null,slots:slots()}}
function broadcast(type,extra={}){try{channel?.postMessage({type,tabId,revision:cache.revision,careerId:cache.careerId,...extra})}catch{}}
export function onStorageChange(fn){listeners.add(fn);return ()=>listeners.delete(fn)}
export function storageStatus(){return {backend:backend?.kind||'unopened',lastWrite:{...lastWrite},revision:cache.revision}}
export async function refreshActive(){parseActive(await backend.readActive());const index=await backend.readIndex();cache.slots=Array.isArray(index)?index:[];return status()}

// ---------- Reads ----------
export function loadAuto(){return clone(cache.active)}
// Fresh committed state/revision pair, without mutating the UI's cached revision or in-memory game.
export async function readCommitted(){const record=await backend.readActive();let state=null;
 if(record?.json)try{const parsed=JSON.parse(record.json);if(parsed&&typeof parsed==='object'&&parsed.company)state=parsed}catch{}
 return {state,revision:record?.revision||0,careerId:record?.careerId||null,savedAt:record?.savedAt||null};
}
export function activeRevision(){return cache.revision}
export function activeSavedAt(){return cache.savedAt}
export function damagedActive(){return cache.damaged?{...cache.damaged}:null}
export function slots(){return cache.slots.map(s=>({...s}))}
export async function loadSlot(id){const json=await backend.readSlot(id);if(!json)return null;try{return JSON.parse(json)}catch{return null}}

// ---------- Writes ----------
function trimBackups(index,putIds){
 const backups=index.filter(s=>s.kind==='backup');const remove=[];
 while(backups.length>BACKUP_LIMIT){const old=backups.pop();if(!putIds.includes(old.id))remove.push(old.id)}
 return remove;
}
// Save the career this tab is playing. baseRevision is the revision this tab last loaded or wrote.
export async function saveActive(state,baseRevision){
 const json=JSON.stringify(state);
 try{
  const result=await backend.apply(({active})=>{
   const current=active?.revision||0;
   if(current!==baseRevision)return {abort:true,conflict:{revision:current,careerId:active?.careerId||null}};
   return {active:{json,revision:current+1,careerId:state.id,savedAt:now()}};
  });
  if(result?.abort){noteWrite(false,'conflict');return {ok:false,code:'conflict',conflict:result.conflict}}
  parseActive(result.active);
  noteWrite(true);broadcast('active',{day:state.day,company:state.company.name});
  return {ok:true,revision:cache.revision};
 }catch(e){noteWrite(false,reason(e));return {ok:false,code:reason(e)==='quota'?'quota':'error',error:reason(e)}}
}
// Make `state` the active career. The stored active career is archived first as an automatic backup,
// in the same transaction, unless it is identical. If that is impossible, nothing changes.
export async function replaceActive(state,archiveName='Automatic backup',{expectedRevision}={}){
 const json=JSON.stringify(state);
 try{
  const result=await backend.apply(({active,index})=>{
   if(expectedRevision!==undefined&&(active?.revision||0)!==expectedRevision)return {abort:true,code:'conflict'};
   const putSlots=[];let nextIndex=index.slice();let backup=null;
   if(active&&active.json&&active.json!==json){
    let prior;try{prior=JSON.parse(active.json)}catch{prior=null}
    const id='backup-'+newId();
    backup=prior?.company?{id,kind:'backup',...meta(prior,{name:archiveName})}:{id,kind:'backup',name:archiveName+' (damaged)',day:0,company:'Damaged save',founder:'',careerId:null,savedAt:now(),damaged:true};
    putSlots.push([id,active.json]);nextIndex=[backup,...nextIndex];
   }
   const deleteSlots=trimBackups(nextIndex,putSlots.map(p=>p[0]));nextIndex=nextIndex.filter(s=>!deleteSlots.includes(s.id));
   return {active:{json,revision:(active?.revision||0)+1,careerId:state.id,savedAt:now()},index:nextIndex,putSlots,deleteSlots,backup};
  });
  if(result?.abort){noteWrite(false,'conflict');return {ok:false,code:'conflict'}}
  parseActive(result.active);cache.slots=result.index;
  noteWrite(true);broadcast('active',{day:state.day,company:state.company.name,replaced:true});
  return {ok:true,revision:cache.revision,backup:result.backup};
 }catch(e){noteWrite(false,reason(e));return {ok:false,code:reason(e)==='quota'?'quota':'error',error:reason(e)}}
}
export async function saveSlot(state,name,{kind='manual'}={}){
 const json=JSON.stringify(state),id=(kind==='backup'?'backup-':'slot-')+newId();
 try{
  const result=await backend.apply(({index})=>{
   if(kind==='manual'&&index.filter(s=>s.kind!=='backup').length>=MANUAL_LIMIT)return {abort:true,code:'full'};
   const item={id,kind,...meta(state,{name:String(name||state.company.name).slice(0,80)})};
   let nextIndex=[item,...index];const deleteSlots=trimBackups(nextIndex,[id]);nextIndex=nextIndex.filter(s=>!deleteSlots.includes(s.id));
   return {index:nextIndex,putSlots:[[id,json]],deleteSlots,item};
  });
  if(result?.abort)return {ok:false,code:result.code};
  cache.slots=result.index;broadcast('slots');
  return {ok:true,item:{...result.item}};
 }catch(e){return {ok:false,code:reason(e)==='quota'?'quota':'error',error:reason(e)}}
}
export async function deleteSlot(id){
 try{
  const result=await backend.apply(({index})=>index.some(s=>s.id===id)?{index:index.filter(s=>s.id!==id),deleteSlots:[id]}:{abort:true,code:'missing'});
  if(result?.abort)return {ok:false,code:result.code};
  const check=await backend.readIndex();cache.slots=Array.isArray(check)?check:[];broadcast('slots');
  return {ok:!cache.slots.some(s=>s.id===id)};
 }catch(e){return {ok:false,code:'error',error:reason(e)}}
}
export async function getMeta(key,{strict=false}={}){try{return await backend.getMeta(key)}catch(e){if(strict)throw e;return undefined}}
export async function setMeta(key,value){try{await backend.setMeta(key,value);broadcast('meta',{key});return true}catch{return false}}
export async function compareMeta(key,expected,value){try{const ok=await backend.compareMeta(key,expected,value);if(ok)broadcast('meta',{key});return ok}catch{return false}}

// Small preferences stay in localStorage (synchronous, tiny).
export function readStorage(key,fallback=null){try{const v=localStorage.getItem(PREFIX+key);return v?JSON.parse(v):fallback}catch{return fallback}}
export function writeStorage(key,value){try{localStorage.setItem(PREFIX+key,JSON.stringify(value));return true}catch{return false}}

// ---------- Files ----------
function download(text,filename){
 const blob=new Blob([text],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');
 a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
}
export function exportSave(state){
 const slug=String(state.company.name).replace(/[^a-z0-9]+/gi,'-').replace(/^-+|-+$/g,'').toLowerCase()||'career';
 download(JSON.stringify({format:'startup-manager-2027',version:SAVE_FORMAT,savedAt:now(),state},null,2),`${slug}-day-${state.day}.json`);
}
export function exportRaw(text,label='damaged-save'){download(String(text??''),`startup-manager-${label}-${Date.now()}.json`)}
export async function importSave(file){
 if(!file||file.size>20*1024*1024)throw Error('Choose a Startup Manager save smaller than 20 MB.');
 let raw;try{raw=JSON.parse(await file.text())}catch{throw Error('This file is not valid JSON.')}
 if(!raw||raw.format!=='startup-manager-2027'||raw.version!==SAVE_FORMAT||!raw.state?.company||!raw.state?.founder||!Number.isFinite(raw.state.day))throw Error('This file is not a compatible Startup Manager 2027 save.');
 if(/"__proto__"|"constructor"\s*:\s*\{|"prototype"\s*:/.test(JSON.stringify(raw)))throw Error('Invalid save data.');
 return raw.state;
}
