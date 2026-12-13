// Background cloud sync for solo careers (2.2.0-beta.5).
// Offline first: every move is saved on this device immediately. When the player is signed in and has
// linked this career to the cloud (by saving or loading it there once), the latest local save is uploaded
// whenever the device is online. The server revision is an optimistic lock, so a cloud copy changed on
// another device is never overwritten: both copies are shown and the player chooses (the other is kept).
// War Room practice careers and ranked Founders League runs are never synced here.
import {getMeta,setMeta,activeRevision,loadAuto} from './persistence.js?v=2.2.0-beta.5';

const LINK='cloudLink',PREF='cloudAutoSync';
const DEBOUNCE=15000;

export async function api(path,body,{timeout=20000}={}){
 const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),timeout);
 try{
  const r=await fetch('/api/player/'+path,{cache:'no-store',credentials:'same-origin',signal:ctrl.signal,...(body===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})});
  let data;try{data=await r.json()}catch{}
  if(!r.ok){const e=Error(data?.error||'Cloud saves could not be reached.');e.status=r.status;throw e}
  return data;
 }catch(e){if(e.name==='AbortError'){const t=Error('Cloud saves did not respond in time.');t.status=0;throw t}if(e.status===undefined)e.status=0;throw e}
 finally{clearTimeout(timer)}
}
export const summaryOf=state=>state?{careerId:state.id,company:state.company.name,day:state.day,cash:state.accounts?.cash??0}:null;
export async function getLink(){return (await getMeta(LINK))||null}
export async function setLink(link){return setMeta(LINK,link)}
// Record that `state` (now at local revision `localRevision`) matches cloud revision `cloudRevision`.
export async function linkCareer(state,cloudRevision,localRevision=activeRevision()){
 return setLink({careerId:state.id,cloudRevision,syncedLocalRevision:localRevision,syncedAt:new Date().toISOString()});
}
export async function autoSyncEnabled(){const v=await getMeta(PREF);return v!==false}
export async function setAutoSync(on){return setMeta(PREF,!!on)}

// Pure decision used by the sync loop and tests.
// local: {careerId, revision, warRoom}; link: stored link or null; cloud: server summary or null.
export function decide(local,link,cloud){
 if(!local)return {action:'idle',why:'no-career'};
 if(local.warRoom)return {action:'idle',why:'practice'};
 if(!link||link.careerId!==local.careerId)return {action:'idle',why:'not-linked'};
 const localChanged=local.revision>link.syncedLocalRevision;
 if(!cloud)return {action:'upload',expectedRevision:0};
 const cloudChanged=cloud.revision!==link.cloudRevision||(cloud.careerId&&cloud.careerId!==local.careerId);
 if(cloudChanged&&localChanged)return {action:'conflict'};
 if(cloudChanged)return {action:'cloud-newer'};
 if(localChanged)return {action:'upload',expectedRevision:cloud.revision};
 return {action:'idle',why:'in-sync'};
}

export function createCloudSync({onStatus=()=>{},onConflict=()=>{},onCloudNewer=()=>{},isOnline=()=>navigator.onLine}={}){
 let timer=null,running=null,available=null,signedIn=null,pending=false,lastStatus=null;
 const status=(state,detail='')=>{lastStatus={state,detail,at:Date.now()};onStatus(lastStatus)};
 async function checkAvailable(){
  if(available!==null)return available;
  if(!['startupmanager.app','127.0.0.1','localhost'].includes(location.hostname)){available=false;return false}
  try{available=(await api('available',undefined,{timeout:8000})).available===true}catch{available=null;return false}
  return available;
 }
 async function run(){
  pending=false;
  let state=loadAuto(),revision=activeRevision();
  if(!state){return}
  if(!(await autoSyncEnabled()))return status('off','Automatic cloud sync is off.');
  const link=await getLink();
  const local={careerId:state.id,revision,warRoom:!!state.warRoom};
  if(local.warRoom)return status('local','War Room practice stays on this device.');
  if(!link||link.careerId!==state.id)return status('local','Saved on this device. Save it to the cloud from Account to sync it.');
  if(!isOnline())return status('offline','Offline. Saved on this device; it will sync when you are back online.');
  if(!(await checkAvailable()))return status('local','Saved on this device.');
  let cloud;
  try{cloud=(await api('status')).save}
  catch(e){if(e.status===401){signedIn=false;return status('signed-out','Sign in again on the Account page to resume cloud sync.')}return status('retry','Saved on this device. Cloud sync will retry.')}
  signedIn=true;
  // A player can keep playing while the status request is in flight. Pair each
  // upload with the revision of its own snapshot, including for conflict checks.
  if(activeRevision()!==local.revision){
   state=loadAuto();
   if(!state||state.id!==local.careerId||state.warRoom)return;
   local.revision=activeRevision();
  }
  const plan=decide(local,link,cloud);
  if(plan.action==='idle')return status('synced','Synced to the cloud.');
  if(plan.action==='conflict'){status('conflict','This career changed on another device too.');return onConflict({local:summaryOf(state),cloud})}
  if(plan.action==='cloud-newer'){status('cloud-newer','A newer cloud copy is available.');return onCloudNewer({local:summaryOf(state),cloud})}
  status('syncing','Syncing…');
  try{
   const r=await api('save',{state,expectedRevision:plan.expectedRevision},{timeout:60000});
   await linkCareer(state,r.save.revision,local.revision);
   status('synced','Synced to the cloud.');
  }catch(e){
   if(e.status===409){status('conflict','This career changed on another device too.');return onConflict({local:summaryOf(state),cloud:(await api('status').catch(()=>({}))).save||cloud})}
   if(e.status===413)return status('too-large','This career is larger than cloud storage allows. Export a copy instead.');
   if(e.status===401){signedIn=false;return status('signed-out','Sign in again on the Account page to resume cloud sync.')}
   if(e.status===400)return status('rejected','The cloud refused this career. It is still saved on this device.');
   pending=true;return status('retry','Saved on this device. Cloud sync will retry.');
  }
 }
 function flush(){clearTimeout(timer);timer=null;if(running)return running.then(()=>pending?flush():undefined);running=run().catch(e=>{console.warn('Cloud sync failed',e);status('retry','Saved on this device. Cloud sync will retry.')}).finally(()=>{running=null});return running}
 function changed(){pending=true;clearTimeout(timer);timer=setTimeout(flush,DEBOUNCE)}
 addEventListener('online',()=>flush());
 addEventListener('offline',()=>status('offline','Offline. Saved on this device; it will sync when you are back online.'));
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&pending&&isOnline())flush()});
 return {changed,flush,get status(){return lastStatus},get signedIn(){return signedIn}};
}
