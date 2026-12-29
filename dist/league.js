import {closingTime,playerAccount,renderLobby} from './league-entry.js?v=5';
import {createTelemetry} from './analytics.js?v=5';
const telemetry=createTelemetry('ranked');

const root=document.querySelector('#league'),notice=document.querySelector('#notice'),dialog=document.querySelector('#profile');
telemetry.init();telemetry.watch(root);
let league=null,entry=null,busy=false,online=false;
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=x=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',minimumFractionDigits:2,maximumFractionDigits:2}).format(Number(x)||0);
const btn=(type,p,label,style='')=>'<button class="'+style+'" data-act="'+esc(type)+'" data-payload="'+esc(JSON.stringify(p))+'">'+esc(label)+'</button>';
const block=(title,content)=>'<section class="panel"><h2>'+esc(title)+'</h2>'+content+'</section>';
const toast=x=>{notice.textContent=x};
async function api(path,data,{withStatus=false}={}){let r;try{r=await fetch('./api/league/'+path,{method:data===undefined?'GET':'POST',credentials:'same-origin',cache:'no-store',headers:data===undefined?{}:{'Content-Type':'application/json'},body:data===undefined?undefined:JSON.stringify(data)})}catch{throw Error('Network unavailable. Your confirmed career is safe.')}
 let j;try{j=await r.json()}catch{throw Error('Online league is not available on this host.')}if(!r.ok||!j.ok){const e=Error(j.error||'League unavailable.');e.status=r.status;throw e}return withStatus?{payload:j,status:r.status}:j}
// The lobby only discovers, registers and resumes. An open run plays in the full game
// (league-play.html), which loads the engine and 3D world itself.
const enterRun=()=>{location.replace('./league-play.html')};
const prefs=document.querySelector('#privacy-choices');
document.querySelector('#preferences').onclick=()=>{
 const signal=navigator.globalPrivacyControl===true||String(navigator.doNotTrack)==='1'||String(window.doNotTrack)==='1';
 prefs.querySelector('[data-signal]').hidden=!signal;
 prefs.querySelectorAll('.privacy-toggles button').forEach(b=>b.disabled=signal);
 prefs.showModal();
};
let account=null,signin=new URLSearchParams(location.search).get('signin');
function lobby(){
 renderLobby({root,dialog,season:league?.season,online,account,signin,standings:async target=>{
  try{
   const result=await api('leaderboard');
   if(!target.isConnected)return;
   league=result;online=true;target.innerHTML=board();
  }catch{
   target.innerHTML='<p>We couldn’t load the standings.</p><button data-refresh>Try again</button>';
  }
 }});
 signin=null;
}
window.addEventListener('hashchange',()=>{
 if(entry||busy)return;
 if(dialog.open)dialog.close();
 toast('');lobby();window.scrollTo(0,0);
 root.querySelector('[data-step]:not([hidden]) h1, .table-view h1, .kickoff h1, .entry-panel>h1')?.setAttribute('tabindex','-1');
 root.querySelector('[data-step]:not([hidden]) h1, .table-view h1, .kickoff h1, .entry-panel>h1')?.focus({preventScroll:true});
});
async function load(){
 try{
  const [season,state]=await Promise.all([api('season'),api('state').catch(e=>{if(e.status!==401)throw e;return null})]);
  league=season;entry=state;online=true;toast('');
  const returned=signin;
  if(returned)history.replaceState(null,'',location.pathname);
  if(!entry){
   account=playerAccount();
   if(returned||location.hash==='#google')account=await account;
   else {
    const pendingAccount=account;
    pendingAccount.then(info=>{if(account===pendingAccount)account=info});
   }
   if(returned==='resume'||returned==='league'){
    if(!account?.email)signin=returned==='resume'?'resume-retry':'retry';
    else{
     telemetry.reach('signin');
     try{
      await api('recover',{});
      entry=await api('state');
     }catch(e){
      if(e.status===404&&returned==='league'&&season.season?.status==='open'){
       history.replaceState(null,'',location.pathname+'#google');
      }else{
       signin=e.status===404?'no-link':'resume-retry';
      }
     }
    }
   }
   if(['resume-retry','no-link','link-retry','link'].includes(signin))history.replaceState(null,'',location.pathname+'#resume');
  }
  if(entry){
   signin=null;
   // Coming back from Google to link this run: confirm here, then return to the game.
   if(!entry.googleLinked&&returned==='link'){render();await confirmGoogle();return}
   if(returned==='link-retry')sessionStorage.setItem('sm27:ranked-notice','Sign-in cancelled. Your run is unchanged.');
   enterRun();return;
  }
  render();
 }catch(e){
  online=false;render();toast(e.message);
 }
}
async function confirmGoogle(){
 const id=entry.entryId,player=await playerAccount();
 if(id!==entry?.entryId||dialog.open)return;
 if(!player?.email){sessionStorage.setItem('sm27:ranked-notice','Google is unavailable. Your recovery code still works.');enterRun();return}
 dialog.innerHTML=`<h2 id="link-title">Link your run?</h2>
  <p>Use <strong>${esc(player.email)}</strong> to resume <strong>${esc(entry.state.company.name)}</strong> on another device. The email must match your league entry. Your code will still work.</p>
  <p role="alert"></p><form method="dialog"><button type="button" class="primary" id="confirm-link">Link Google</button><button>Cancel</button></form>`;
 dialog.setAttribute('aria-labelledby','link-title');
 dialog.addEventListener('close',()=>{dialog.removeAttribute('aria-labelledby');dialog.replaceChildren();enterRun()},{once:true});
 dialog.querySelector('#confirm-link').onclick=async e=>{
  const button=e.currentTarget,feedback=dialog.querySelector('[role=alert]');
  button.disabled=true;
  try{
   await api('link',{entryId:id,email:player.email.toLowerCase()});
   if(entry?.entryId===id){
    entry.googleLinked=true;
    sessionStorage.setItem('sm27:ranked-notice','Google linked. You can still use your recovery code.');
    if(button.isConnected)dialog.close();else enterRun();
   }
  }catch(err){feedback.textContent=err.message;button.disabled=false}
 };
 dialog.showModal();
}
function board(){
 if(!online||league?.unavailable||!league)return block('Standings','<p>Standings are unavailable. Sync to try again.</p>');
 if(![league.final,league.provisional,league.unranked].some(rows=>rows?.length))return block('No runs yet','<p>The first startup to enter will appear here.</p>');
 return [[league.season?.certified?'Final standings':'Completed runs',league?.final||[]],['Provisional standings',league?.provisional||[]],['Incomplete / eliminated',league?.unranked||[]]].filter(([,rows])=>rows.length).map(([title,rows])=>block(title,rows.length?rows.map(r=>'<button class="rank-row '+(entry?.entryId===r.id?'mine':'')+'" data-profile="'+esc(r.id)+'"><span class="rank">'+(r.rank??'—')+'</span><span><strong>'+esc(r.company)+'</strong><small>'+esc(r.alias)+' · Day '+r.metrics.day+' · '+esc(r.status)+'</small></span><span><small>Founder value</small><strong>'+money(r.metrics.score/100)+'</strong><small>'+money(r.metrics.revenue)+'/mo</small></span></button>').join(''):'<p>No entries yet.</p>')).join('')+'<p class="muted">As of '+esc(new Date(league.asOf).toLocaleTimeString())+' · Game USD · No AI companies</p>'}

function showRecovery(code){
 dialog.innerHTML='<h2 id="recovery-title">Save your recovery code</h2><p>'+(entry?.googleLinked?'Google recovery is on. Keep this code as a private backup.':'Keep this code private. You can also link Google later in Run & settings.')+'</p><p><code id="recovery-code" style="word-break:break-all;user-select:all">'+esc(code)+'</code></p><form method="dialog"><button type="button" id="copy-recovery">Copy code</button><span role="status"></span><button class="primary">I have saved it</button></form>';
 const feedback=dialog.querySelector('[role=status]');
 dialog.querySelector('#copy-recovery').onclick=async()=>{
  try{await navigator.clipboard.writeText(code);feedback.textContent='Code copied.'}
  catch{feedback.textContent='Select the code and copy it.'}
 };
 dialog.setAttribute('aria-labelledby','recovery-title');
 dialog.addEventListener('close',()=>{dialog.removeAttribute('aria-labelledby');dialog.replaceChildren();enterRun()},{once:true});
 dialog.showModal();
}
function render(){document.body.classList.remove('playing');lobby();telemetry.refreshButtons();telemetry.view('setup')}
root.addEventListener('click',ev=>{const b=ev.target.closest('button');if(!b||busy)return;if(b.dataset.profile){const r=[...(league?.final||[]),...(league?.provisional||[]),...(league?.unranked||[])].find(r=>r.id===b.dataset.profile);if(!r)return;dialog.innerHTML='<h2>'+esc(r.company)+'</h2><p>'+esc(r.alias)+' · '+esc(r.status)+' · Day '+r.metrics.day+'</p><dl>'+[['Founder value',money(r.metrics.score/100)],['Company valuation',money(r.metrics.valuation)],['Ownership',r.metrics.ownership.toFixed(5)+'%'],['Company cash',money(r.metrics.cash)],['Loan debt',money(r.metrics.debt)],['Net cash · tie-break',money(r.metrics.netCash/100)],['Sales / month',money(r.metrics.revenue)],['Profit / month',money(r.metrics.profit)],['Sales used for value',money(r.metrics.valuationRevenue??r.metrics.revenue)],['Annual sales multiple',Number(r.metrics.multiple||0).toFixed(3)+'×'],['Employees',r.metrics.employees]].map(([k,v])=>'<dt>'+k+'</dt><dd>'+esc(v)+'</dd>').join('')+'</dl><p class="muted">Founder value estimates what the shares are worth. Only company cash is available to spend. Scores use full ownership precision.</p><form method="dialog"><button>Close</button></form>';dialog.showModal();return}if(b.hasAttribute('data-refresh')){busy=true;load().finally(()=>{busy=false})}});
async function joinRun(f){
 if(busy)return;
 const d=Object.fromEntries(new FormData(f)),resume=f.id==='resume';
 const data=resume?{code:d.code}:{
  alias:d.alias,company:d.company,fullName:d.fullName,email:d.email,phone:d.phone,state:d.state,
  ...(f.dataset.google==='true'?{google:true}:{}),
  adult:d.eligible==='on',resident:d.eligible==='on',agree:d.agree==='on',consent:d.consent==='on'
 };
 const button=f.querySelector('.cta'),label=button.innerHTML,error=f.querySelector('[role=alert]');
 busy=true;button.disabled=true;button.textContent=resume?'Opening run…':'Starting your run…';error.textContent='';
 try{
  const joined=await api('join',data,{withStatus:true});entry=joined.payload;
  if(!resume&&joined.status===201)telemetry.newEntry?.(true);
  const code=entry.recoveryCode;
  f.reset();account=null;window.scrollTo(0,0);
  history.replaceState(null,'',location.pathname);
  // The game shows the code again from Run & settings during this visit.
  if(code){try{sessionStorage.setItem('sm27:ranked-recovery',JSON.stringify({id:entry.entryId,code}))}catch{}showRecovery(code)}else enterRun();
 }catch(e){
  if(!resume)telemetry.record('ranked_join','rejected');
  error.textContent=e.message;
  error.scrollIntoView({block:'nearest'});
 }finally{
  busy=false;button.disabled=false;button.innerHTML=label;
  if(!entry&&location.hash!==(resume?'#resume':f.dataset.route))lobby();
 }
}
root.addEventListener('league-entry',e=>joinRun(e.target));
root.addEventListener('submit',async ev=>{
 if(ev.target.matches('#google-resume'))return;
 ev.preventDefault();
 if(busy)return;
 const f=ev.target;
 if(f.id==='resume'){await joinRun(f);return}
});
load();
