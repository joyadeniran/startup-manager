// Account-bound background sync. Only a durably committed local snapshot can be uploaded.
// A v1 link had no account identity. Never silently adopt it under the currently signed-in account.
import {getMeta,setMeta,compareMeta,readCommitted} from './persistence.js?v=2.2.0-beta.5';
const LINK='cloudLinkV2',PREF='cloudAutoSync',DEBOUNCE=15000;
const ACCOUNT=/^[a-f0-9]{64}$/;
const same=(a,b)=>JSON.stringify(a??null)===JSON.stringify(b??null);
const fault=(message,status=0)=>Object.assign(Error(message),{status});
export async function api(path,body,{timeout=20000,expectedAccount}={}){
 const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),timeout);
 try{
  const headers={...(body===undefined?{}:{'Content-Type':'application/json'}),...(expectedAccount?{'X-Cloud-Account':expectedAccount}:{})};
  const r=await fetch('/api/player/'+path,{cache:'no-store',credentials:'same-origin',signal:ctrl.signal,headers,...(body===undefined?{}:{method:'POST',body:JSON.stringify(body)})});
  let data;try{data=await r.json()}catch{}
  if(!r.ok){const e=fault(data?.error||'Cloud saves could not be reached.',r.status);const retry=Number(r.headers.get('Retry-After'));if(Number.isFinite(retry)&&retry>0)e.retryAfter=retry*1000;throw e;}
  return data;
 }catch(e){if(e.name==='AbortError')throw fault('Cloud saves did not respond in time.');if(e.status===undefined)e.status=0;throw e}
 finally{clearTimeout(timer)}
}
export const summaryOf=state=>state?{careerId:state.id,company:state.company.name,day:state.day,cash:state.accounts?.cash??0}:null;
export async function getLink(){return (await getMeta(LINK,{strict:true}))||null}
export async function clearLink(){if(!await setMeta(LINK,null))throw Error('Cloud link could not be cleared on this device.');}
export async function linkCareer(state,cloudRevision,localRevision,accountId,expectedLink){
 if(!ACCOUNT.test(accountId||'')||!state?.id||!Number.isSafeInteger(cloudRevision)||cloudRevision<1||!Number.isSafeInteger(localRevision)||localRevision<1)throw Error('Cloud link could not be verified. Reconnect the career from Account.');
 const link={accountId,careerId:state.id,cloudRevision,syncedLocalRevision:localRevision,syncedAt:new Date().toISOString()};
 const ok=expectedLink===undefined?await setMeta(LINK,link):await compareMeta(LINK,expectedLink,link);
 if(!ok)throw Error('The cloud link could not be recorded. Your career data was not deleted. Refresh Account before retrying.');
 return true;
}
export async function autoSyncEnabled(){return (await getMeta(PREF,{strict:true}))!==false}
export async function setAutoSync(on){if(!await setMeta(PREF,!!on))throw Error('The sync preference could not be saved.');return true;}
export function decide(local,link,cloud,accountId){
 if(!local||local.warRoom||!link||link.careerId!==local.careerId)return {action:'idle',why:'not-linked'};
 if(!ACCOUNT.test(link.accountId||'')||accountId!==link.accountId)return {action:'relink'};
 // An empty cloud is not permission to recreate a deleted account or overwrite a new account.
 if(!cloud||local.revision<link.syncedLocalRevision)return {action:'relink'};
 const localChanged=local.revision>link.syncedLocalRevision;
 const cloudChanged=cloud.revision!==link.cloudRevision||cloud.careerId!==local.careerId;
 if(cloudChanged&&localChanged)return {action:'conflict'};
 if(cloudChanged)return {action:'cloud-newer'};
 if(localChanged)return {action:'upload',expectedRevision:cloud.revision};
 return {action:'idle',why:'in-sync'};
}
export function createCloudSync({onStatus=()=>{},onConflict=()=>{},onCloudNewer=()=>{},isOnline=()=>navigator.onLine,canSync=()=>true,request=api,scheduleTimer=setTimeout,cancelTimer=clearTimeout,random=Math.random,events=globalThis,visibility=globalThis.document}={}){
 let timer=null,running=null,available=null,signedIn=null,pending=false,lastStatus=null,failures=0,disposed=false;
 const status=(state,detail='')=>{lastStatus={state,detail,at:Date.now()};onStatus(lastStatus)};
 const clear=()=>{if(timer!==null)cancelTimer(timer);timer=null;};
 function schedule(ms){if(disposed)return;clear();timer=scheduleTimer(()=>{timer=null;void flush()},ms);timer?.unref?.();}
 function retry(e){pending=true;failures++;const delay=Math.min(300000,1000*2**Math.min(failures,8))*(.8+.4*random());status('retry','Saved on this device. Cloud sync will retry.');if(isOnline()&&canSync())schedule(Math.max(delay,e?.retryAfter||0,e?.status===429?60000:0));}
 const pendingSoon=()=>{pending=true;status('pending','Newer progress is saved on this device and waiting to sync.');};
 const relink=()=>status('relink','Cloud link needs verification. Open Account to link this career again. Your local save is unchanged.');
 async function checkAvailable(){
  if(available===true)return true;
  const host=globalThis.location?.hostname;
  if(!['startupmanager.app','127.0.0.1','localhost'].includes(host))return false;
  available=(await request('available',undefined,{timeout:8000})).available===true;
  return available;
 }
 async function ready(link){
  if(disposed||!canSync()||!isOnline())return false;
  if(!await autoSyncEnabled()){status('off','Automatic cloud sync is off.');return false;}
  if(!same(await getLink(),link)){pendingSoon();return false;}
  return !disposed&&canSync()&&isOnline();
 }
 async function run(){
  if(disposed||!canSync())return;
  if(!await autoSyncEnabled())return status('off','Automatic cloud sync is off.');
  const original=await readCommitted(),link=await getLink();
  if(!original.state)return;
  if(original.state.warRoom)return status('local','War Room practice stays on this device.');
  if(!link||link.careerId!==original.state.id){if((await getMeta('cloudLink',{strict:true}))?.careerId===original.state.id)return relink();return status('local','Saved on this device. Save it to the cloud from Account to sync it.');}
  if(!ACCOUNT.test(link.accountId||''))return relink();
  if(!isOnline())return status('offline','Offline. Saved on this device; it will sync when you are back online.');
  if(!(await checkAvailable()))return status('local','Saved on this device. Cloud service is unavailable.');
  const response=await request('status',undefined,{expectedAccount:link.accountId});
  signedIn=true;
  if(response.account?.id!==link.accountId)return relink();
  if(!await ready(link))return;
  const committed=await readCommitted(),state=committed.state,revision=committed.revision;
  if(!state||state.id!==original.state.id||state.warRoom){pendingSoon();return;}
  const local={careerId:state.id,revision,warRoom:!!state.warRoom},cloud=response.save;
  const plan=decide(local,link,cloud,response.account.id);
  if(plan.action==='relink')return relink();
  const conflict={local:summaryOf(state),localRevision:revision,accountId:link.accountId,link,cloud};
  if(plan.action==='conflict'){status('conflict','This career changed on another device too.');return onConflict(conflict);}
  if(plan.action==='cloud-newer'){status('cloud-newer','A newer cloud copy is available.');return onCloudNewer(conflict);}
  if(plan.action==='idle'){
   const current=await readCommitted();if(current.revision!==revision||current.state?.id!==state.id){pendingSoon();return;}
   if(!await ready(link))return;failures=0;return status('synced','Synced to the cloud.');
  }
  // Recheck the link, preference and local snapshot after asynchronous reads, before sending data.
  if(!await ready(link))return;
  const latest=await readCommitted();if(latest.revision!==revision||latest.state?.id!==state.id){pendingSoon();return;}
  if(!await ready(link))return;
  status('syncing','Syncing…');
  const r=await request('save',{state,expectedRevision:plan.expectedRevision,expectedAccount:link.accountId},{timeout:60000});
  if(r.account?.id!==link.accountId||r.save?.careerId!==state.id||!Number.isSafeInteger(r.save.revision)||r.save.revision!==plan.expectedRevision+1)throw Error('Unexpected cloud acknowledgement.');
  // If the local link has been revoked/replaced, never resurrect it after an in-flight upload.
  if(!same(await getLink(),link)){pendingSoon();return;}
  await linkCareer(state,r.save.revision,revision,link.accountId,link);
  if(!await autoSyncEnabled())return status('off','Automatic cloud sync is off.');
  const currentLink=await getLink(),current=await readCommitted();failures=0;
  if(!canSync()||disposed)return;
  if(currentLink?.accountId!==link.accountId||currentLink?.careerId!==state.id||currentLink?.cloudRevision!==r.save.revision||currentLink?.syncedLocalRevision!==revision){pendingSoon();return;}
  if(current.revision!==revision||current.state?.id!==state.id){pendingSoon();return;}
  status('synced','Synced to the cloud.');
 }
 async function handleError(e){
  if(disposed||!canSync())return;
  if(e.status===401){signedIn=false;return status('signed-out','Sign in again on the Account page to resume cloud sync.');}
  if(e.status===412)return relink();
  if(e.status===428)return status('relink','Update the game and reconnect the career in Account.');
  if(e.status===413)return status('too-large','This career is larger than cloud storage allows. Export a copy instead.');
  if(e.status===400)return status('rejected','The cloud refused this career. It is still saved on this device.');
  // A server revision/account conflict must re-read and present a fresh decision, never retry a blind write.
  if(e.status===409){pending=true;status('retry','Cloud state changed. Checking the latest copy.');if(isOnline())schedule(1000);return;}
  retry(e);
 }
 function flush(){if(disposed)return Promise.resolve();if(running){pending=true;return running;}clear();pending=false;running=run().catch(handleError).finally(()=>{running=null;if(pending&&timer===null&&isOnline()&&canSync())schedule(DEBOUNCE);});return running;}
 function changed(){pending=true;if(!running)schedule(DEBOUNCE);else status('pending','Newer progress is saved on this device and waiting to sync.');}
 function online(){void flush();}function offline(){clear();status('offline','Offline. Saved on this device; it will sync when you are back online.');}
 function hidden(){if(visibility?.hidden&&pending&&isOnline())void flush();}
 events.addEventListener?.('online',online);events.addEventListener?.('offline',offline);visibility?.addEventListener?.('visibilitychange',hidden);
 function dispose(){disposed=true;clear();events.removeEventListener?.('online',online);events.removeEventListener?.('offline',offline);visibility?.removeEventListener?.('visibilitychange',hidden);}
 return {changed,flush,dispose,get status(){return lastStatus},get signedIn(){return signedIn}};
}
