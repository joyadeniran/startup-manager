import {openStore,refreshActive,loadAuto,activeRevision} from './persistence.js?v=2.2.0-beta.5';
import {installCloudCareer} from './cloud-career.js?v=2.2.0-beta.5';
import {linkCareer,autoSyncEnabled,setAutoSync} from './cloud-sync.js?v=2.2.0-beta.5';
import {funnel} from './analytics.js?v=2';
await openStore();
const $=id=>document.getElementById(id),status=$('cloud-status'),settings=$('cloud-settings'),signin=$('cloud-signin');
const saveButton=$('cloud-save'),restoreButton=$('cloud-restore'),dialog=$('cloud-confirm'),word=$('cloud-delete-word'),yes=$('cloud-confirm-yes');
let cloud=null,busy=false;
const notice=value=>{status.textContent=value};
const setPanel=value=>{settings.hidden=!value};
async function api(path,body){
 const r=await fetch('/api/player/'+path,{cache:'no-store',credentials:'same-origin',...(body===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})});
 let data;try{data=await r.json()}catch{}
 if(!r.ok){const err=Error(data?.error||'Could not reach cloud saves. Guest play still works.');err.status=r.status;throw err}
 return data;
}
function buttons(){
 const local=loadAuto();
 $('cloud-local').textContent=local?`On this device: ${local.company.name} · day ${local.day}.`:'No solo career on this device yet.';
 saveButton.disabled=busy||!local||!!local.warRoom;restoreButton.disabled=busy||!cloud;
 for(const id of ['cloud-signout','cloud-delete','cloud-refresh'])$(id).disabled=busy;
}
function summary(save){
 cloud=save;
 $('cloud-summary').textContent=save?`Saved in the cloud: ${save.company} · day ${save.day} · ${new Date(save.updated).toLocaleString()}.`:'No cloud copy yet. Save an existing career here, or start one in the game first.';
 buttons();
}
function ask(title,copy,label,deleting=false){
 $('cloud-confirm-title').textContent=title;$('cloud-confirm-copy').textContent=copy;yes.textContent=label;
 $('cloud-delete-confirm').hidden=!deleting;word.value='';word.required=false;yes.disabled=deleting;
 word.oninput=()=>{yes.disabled=deleting&&word.value!=='DELETE'};
 dialog.returnValue='';
 return new Promise(resolve=>{dialog.addEventListener('close',()=>resolve(dialog.returnValue==='confirm'),{once:true});dialog.showModal()});
}
async function operate(task){
 if(busy)return;busy=true;buttons();
 try{await refreshActive();await task()}catch(e){
  if(e.status===401){setPanel(false);signin.hidden=false;cloud=null}
  notice(e.message||'Could not reach cloud saves. Guest play still works.');
 }finally{busy=false;buttons()}
}
async function refresh(){
 const {save}=await api('status');funnel().reach('signin');setPanel(true);signin.hidden=true;summary(save);
}
saveButton.onclick=()=>operate(async()=>{
 const state=loadAuto();if(!state||state.warRoom)throw Error('Start or load a solo career first.');
 const revision=cloud?.revision||0;
 if(!await ask(cloud?'Replace your cloud copy?':'Save this career to the cloud?',cloud?`Replace the cloud copy of ${cloud.company} (day ${cloud.day}) with ${state.company.name} (day ${state.day})? This won’t delete anything on this device.`:`Save ${state.company.name} (day ${state.day}) to your private account? Your local copy stays here.`,cloud?'Replace cloud copy':'Save cloud copy'))return;
 await refreshActive();const localRevision=activeRevision();if(JSON.stringify(loadAuto())!==JSON.stringify(state))throw Error('The local career changed in another tab. Please try again.');
 const result=await api('save',{state,expectedRevision:revision});await linkCareer(state,result.save.revision,localRevision);funnel().reach('cloud');summary(result.save);notice('Cloud copy saved. This career now syncs automatically when you are online.');
});
restoreButton.onclick=()=>operate(async()=>{
 const intended=cloud,local=loadAuto();if(!intended)return;
 if(!await ask('Load this cloud career?',`Load ${intended.company} (day ${intended.day}) on this device?`+(local?` Your current local career, ${local.company.name}, will be backed up under Load career.`:''),'Load cloud career'))return;
 const result=await api('download');
 if(!result.save||result.save.revision!==intended.revision)throw Error('The cloud save changed on another device. Refresh before loading it.');
 await refreshActive();if(JSON.stringify(loadAuto())!==JSON.stringify(local))throw Error('The local career changed in another tab. Please try again.');
 await installCloudCareer(result.state,result.save.revision);funnel().reach('cloud');buttons();notice('Career loaded on this device. Go back to the game and select Continue.');
});
$('cloud-refresh').onclick=()=>operate(async()=>{await refresh();notice('Cloud status updated.')});
$('cloud-signout').onclick=()=>operate(async()=>{await api('signout',{});cloud=null;setPanel(false);signin.hidden=false;notice('Signed out. Your local career is still here.')});
$('cloud-delete').onclick=()=>operate(async()=>{
 if(!await ask('Delete your cloud account?', 'This removes your cloud copy and signs you out on every device. It won’t delete saves stored in this browser. To undo a mistake before deleting, export a local copy first.', 'Delete cloud account',true))return;
 await api('delete',{confirm:'DELETE'});cloud=null;setPanel(false);signin.hidden=false;notice('Cloud account deleted. Local saves are unchanged.');
});
const auto=$('cloud-auto');autoSyncEnabled().then(on=>{auto.checked=on});auto.onchange=()=>setAutoSync(auto.checked).then(()=>notice(auto.checked?'Automatic sync is on for this device.':'Automatic sync is off. Cloud copies only change when you save here.'));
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
