import {openStore,refreshActive,loadAuto,activeRevision,activeSavedAt,readCommitted,saveSlot} from './persistence.js?v=2.2.0-beta.5';
import {installCloudCareer} from './cloud-career.js?v=2.2.0-beta.5';
import {linkCareer,clearLink,autoSyncEnabled,setAutoSync,getLink} from './cloud-sync.js?v=2.2.0-beta.5';
import {funnel} from './analytics.js?v=2';
await openStore();
const $=id=>document.getElementById(id),status=$('cloud-status'),settings=$('cloud-settings'),signin=$('cloud-signin');
const saveButton=$('cloud-save'),restoreButton=$('cloud-restore'),dialog=$('cloud-confirm'),word=$('cloud-delete-word'),yes=$('cloud-confirm-yes');
let cloud=null,busy=false,link=null,autoOn=true,accountId=null;
const notice=value=>{status.textContent=value};
const when=t=>t?new Date(t).toLocaleString([],{dateStyle:'medium',timeStyle:'short'}):'';
const describe=(name,day,t)=>`${name} · day ${day}`+(t?` · saved ${when(t)}`:'');
// Signed in and signed out look different: the guest pitch is only for people who aren't signed in.
const setPanel=value=>{settings.hidden=!value;$('cloud-danger').hidden=!value;$('cloud-intro').hidden=!!value;$('cloud-title').textContent=value?'Cloud saves are on.':'Your career, on another device.'};
async function api(path,body,{expectedAccount}={}){
 const r=await fetch('/api/player/'+path,{cache:'no-store',credentials:'same-origin',headers:{...(body===undefined?{}:{'Content-Type':'application/json'}),...(expectedAccount?{'X-Cloud-Account':expectedAccount}:{})},...(body===undefined?{}:{method:'POST',body:JSON.stringify(body)})});
 let data;try{data=await r.json()}catch{}
 if(!r.ok){const err=Error(data?.error||'Could not reach cloud saves. Guest play still works.');err.status=r.status;throw err}
 return data;
}
function buttons(){
 const local=loadAuto();
 $('cloud-local').textContent=local?describe(local.company.name,local.day,activeSavedAt()):'No solo career on this device yet.';
 const linked=!!(cloud&&link&&link.accountId===accountId&&link.careerId===cloud.careerId&&local&&local.id===cloud.careerId);
 $('cloud-syncing').textContent=!cloud?'Nothing yet':linked?`${cloud.company}${autoOn?' · automatic sync on':' · automatic sync off'}`:`${cloud.company} is in the cloud, but not linked to this device`;
 $('cloud-last-sync').textContent=cloud?when(cloud.updated):'Never';
 saveButton.disabled=busy||!local||!!local.warRoom;restoreButton.disabled=busy||!cloud;
 for(const id of ['cloud-signout','cloud-delete','cloud-refresh'])$(id).disabled=busy;
}
function summary(save){
 cloud=save;
 $('cloud-summary').textContent=save?`Saved in the cloud: ${save.company} · day ${save.day} · ${new Date(save.updated).toLocaleString()}.`:'No cloud copy yet. Save an existing career here, or start one in the game first.';
 buttons();
}
// tone: 'primary' for saves and loads, 'danger' for deletes. Only a real delete asks for the typed word.
function ask(title,copy,label,{deleting=false,tone=deleting?'danger':'primary',compare=[],warning=''}={}){
 $('cloud-confirm-title').textContent=title;$('cloud-confirm-copy').textContent=copy;yes.textContent=label;yes.className=tone;
 const list=$('cloud-confirm-compare');list.replaceChildren(...compare.flatMap(([k,v])=>{const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=k;dd.textContent=v;return [dt,dd]}));list.hidden=!compare.length;
 $('cloud-confirm-warning').textContent=warning;$('cloud-confirm-warning').hidden=!warning;
 $('cloud-delete-confirm').hidden=!deleting;word.value='';word.required=false;yes.disabled=deleting;
 word.oninput=()=>{yes.disabled=deleting&&word.value!=='DELETE'};
 dialog.returnValue='';
 return new Promise(resolve=>{dialog.addEventListener('close',()=>resolve(dialog.returnValue==='confirm'),{once:true});dialog.showModal()});
}
async function operate(task){
 if(busy)return;busy=true;buttons();
 try{await refreshActive();await task()}catch(e){
  if(e.status===401){setPanel(false);signin.hidden=false;cloud=null;accountId=null}
  if(e.status===412){cloud=null;accountId=null;link=null;await refresh().catch(()=>{});}
  notice(e.message||'Could not reach cloud saves. Guest play still works.');
 }finally{busy=false;buttons()}
}
async function refresh(){
 const {save,account}=await api('status');accountId=account?.id||null;funnel().reach('signin');
 $('cloud-email').textContent=account?.email?`${account.email} · cloud saves are on in this browser.`:'Cloud saves are on in this browser.';link=await getLink().catch(()=>null);setPanel(true);signin.hidden=true;summary(save);
}
saveButton.onclick=()=>operate(async()=>{
 const state=loadAuto();if(!state||state.warRoom)throw Error('Start or load a solo career first.');
 const revision=cloud?.revision||0,intendedAccount=accountId,intendedLocalRevision=activeRevision(),intendedLink=await getLink();
 if(!intendedAccount)throw Error('Cloud account could not be verified. Refresh Account.');
 const sameCareer=cloud&&cloud.careerId===state.id;
 const warning=!cloud?'':!sameCareer?`This is a different career. ${cloud.company} in the cloud will be replaced by ${state.company.name}.`:cloud.day>state.day?`The cloud copy is further ahead (day ${cloud.day}). A copy of that cloud progress will be backed up on this device before replacing it.`:'';
 const ok=cloud?await ask('Replace your cloud copy?','Upload the career on this device and use it as your cloud copy. A differing previous cloud copy is kept as a local backup.','Replace cloud copy',{compare:[['In the cloud',describe(cloud.company,cloud.day,cloud.updated)],['On this device',describe(state.company.name,state.day,activeSavedAt())]],warning})
  :await ask('Save this career to the cloud?',`Save ${state.company.name} (day ${state.day}) to your private account? Your local copy stays here.`,'Save cloud copy');
 if(!ok)return;
 await refreshActive();const localRevision=activeRevision();if(localRevision!==intendedLocalRevision||JSON.stringify(loadAuto())!==JSON.stringify(state))throw Error('The local career changed in another tab. Please try again.');
 if(revision){const prior=await api('download',undefined,{expectedAccount:intendedAccount});if(prior.account?.id!==intendedAccount||prior.save?.revision!==revision||prior.save?.careerId!==cloud?.careerId||!prior.state)throw Error('The cloud copy changed. Refresh before replacing it.');if(JSON.stringify(prior.state)!==JSON.stringify(state)){const backup=await saveSlot(prior.state,'Before manual cloud replacement',{kind:'backup'});if(!backup.ok)throw Error('The previous cloud copy could not be backed up. Nothing was replaced.');}}
 const latest=await readCommitted();if(latest.revision!==localRevision||latest.state?.id!==state.id||JSON.stringify(await getLink())!==JSON.stringify(intendedLink))throw Error('Local progress or authorization changed. Please review again.');
 const result=await api('save',{state,expectedRevision:revision,expectedAccount:intendedAccount});if(result.account?.id!==intendedAccount||result.save?.careerId!==state.id||result.save?.revision!==revision+1)throw Error('Cloud acknowledgement could not be verified. Refresh Account.');await linkCareer(state,result.save.revision,localRevision,intendedAccount,intendedLink);funnel().reach('cloud');link=await getLink().catch(()=>null);summary(result.save);notice('Cloud copy saved. This career now syncs automatically when you are online.');
});
restoreButton.onclick=()=>operate(async()=>{
 const intended=cloud,local=loadAuto(),intendedAccount=accountId,localRevision=activeRevision(),intendedLink=await getLink();if(!intended||!intendedAccount)return;
 if(!await ask('Load this cloud career?',`Load ${intended.company} (day ${intended.day}) on this device?`+(local?` Your current local career, ${local.company.name}, will be backed up under Load career.`:''),'Load cloud career'))return;
 const result=await api('download',undefined,{expectedAccount:intendedAccount});
 if(result.account?.id!==intendedAccount||!result.save||result.save.revision!==intended.revision||result.save.careerId!==intended.careerId)throw Error('The cloud save changed on another device. Refresh before loading it.');
 await refreshActive();if(activeRevision()!==localRevision||JSON.stringify(loadAuto())!==JSON.stringify(local))throw Error('The local career changed in another tab. Please try again.');
 await installCloudCareer(result.state,result.save.revision,intendedAccount,{expectedRevision:localRevision,expectedLink:intendedLink});funnel().reach('cloud');link=await getLink().catch(()=>null);buttons();notice('Career loaded on this device. Go back to the game and select Continue.');
});
$('cloud-refresh').onclick=()=>operate(async()=>{await refresh();notice('Cloud status updated.')});
$('cloud-signout').onclick=()=>operate(async()=>{await api('signout',{},{expectedAccount:accountId});await clearLink();accountId=null;link=null;cloud=null;setPanel(false);signin.hidden=false;notice('Signed out. Your local career is still here.')});
$('cloud-delete').onclick=()=>operate(async()=>{
 const intendedAccount=accountId;if(!intendedAccount)throw Error('Cloud account could not be verified. Refresh Account.');
 if(!await ask('Delete your cloud account?', 'This removes your cloud copy and signs you out on every device. It won’t delete saves stored in this browser. To undo a mistake before deleting, export a local copy first.', 'Delete cloud account',{deleting:true}))return;
 await api('delete',{confirm:'DELETE',expectedAccount:intendedAccount});await clearLink();accountId=null;link=null;cloud=null;setPanel(false);signin.hidden=false;notice('Cloud account deleted. Local saves are unchanged.');
});
const auto=$('cloud-auto');autoSyncEnabled().then(on=>{auto.checked=autoOn=on;buttons()}).catch(()=>{auto.checked=false;auto.disabled=true;notice('Sync preference could not be read. Refresh Account.');});
 auto.onchange=async()=>{const next=auto.checked;auto.disabled=true;try{await setAutoSync(next);autoOn=next;buttons();notice(next?'Automatic sync is on for this device.':'Automatic sync is off. An upload already sent may still finish.');}catch(e){auto.checked=autoOn;notice(e.message);}finally{auto.disabled=false;}};
async function init(){
 try{
  const availability=await api('available');
  if(!availability.available){notice('Cloud saves aren’t available here yet. Guest play still works.');return}
  const retry=new URL(location.href).searchParams.get('signin')==='retry';
  if(retry)history.replaceState(null,'',location.pathname);
  try{await refresh();notice(retry?'Google sign-in did not complete. You can sign out and try again.':'Signed in. A career syncs only after you save it to the cloud or load it here.')}
  catch(e){if(e.status!==401)throw e;signin.hidden=false;notice(retry?'Google sign-in did not complete. Try again, or go back to play as a guest.':availability.publicEntry?'Sign in when you want a cloud copy.':'Sign-in is currently limited to the private pilot.')}
 }catch{notice('Could not reach cloud saves. Guest play still works.')}
}
init();
