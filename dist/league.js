import {closingTime,playerAccount,renderLobby} from './league-entry.js?v=2';
import {createTelemetry} from './analytics.js?v=3';
const telemetry=createTelemetry('ranked');

import {tourStore,tutorialStep,tourLabel,showTour,clearTour,revealTourTarget} from './tutorial.js?v=1';
const root=document.querySelector('#league'),notice=document.querySelector('#notice'),dialog=document.querySelector('#profile');
telemetry.init();telemetry.watch(root);
let league=null,entry=null,view='hq',scene=null,busy=false,pending=null,online=false,graphics='low',brief=null,rankedTour=null,tourEntryId=null;
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=x=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0}).format(Number(x)||0);
const btn=(type,p,label,style='')=>'<button class="'+style+'" data-act="'+esc(type)+'" data-payload="'+esc(JSON.stringify(p))+'">'+esc(label)+'</button>';
const block=(title,content)=>'<section class="panel"><h2>'+esc(title)+'</h2>'+content+'</section>';
const toast=x=>{notice.textContent=x};
async function api(path,data){let r;try{r=await fetch('./api/league/'+path,{method:data===undefined?'GET':'POST',credentials:'same-origin',cache:'no-store',headers:data===undefined?{}:{'Content-Type':'application/json'},body:data===undefined?undefined:JSON.stringify(data)})}catch{throw Error('Network unavailable. Your confirmed career is safe.')}
 let j;try{j=await r.json()}catch{throw Error('Online league is not available on this host.')}if(!r.ok||!j.ok){const e=Error(j.error||'League unavailable.');e.status=r.status;throw e}return j}
// The entry screen needs neither the simulation engine nor the 3D workspace.
let advisorActions,mountImmersive;
async function prepareCareer(){
 if(mountImmersive)return;
 const [engine,world]=await Promise.all([import('./engine.js?v=2.2.0-beta.5'),import('./world3d.js?v=2.2.0-beta.5')]);
 advisorActions=engine.advisorActions;mountImmersive=world.mountImmersive;
}
const prefs=document.querySelector('#privacy-choices');
document.querySelector('#preferences').onclick=()=>{
 const signal=navigator.globalPrivacyControl===true||String(navigator.doNotTrack)==='1'||String(window.doNotTrack)==='1';
 prefs.querySelector('[data-signal]').hidden=!signal;
 prefs.querySelectorAll('.privacy-toggles button').forEach(b=>b.disabled=signal);
 prefs.showModal();
};
let linkAvailable=false;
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
   await prepareCareer();
   if(!entry.googleLinked){
    const target=entry.entryId;
    playerAccount().then(info=>{
     if(target!==entry?.entryId)return;
     linkAvailable=!!info?.available;
     const button=root.querySelector('[data-link-google]');
     if(button)button.hidden=!linkAvailable;
    });
   }
   history.replaceState(null,'',location.pathname);
   if(entry.state.deal?.status==='active')view='sales';
   try{league=await api('leaderboard')}catch{league.unavailable=true}
  }
  await refreshBrief();render();
  if(entry&&!entry.googleLinked&&returned==='link')await confirmGoogle();
  if(entry&&returned==='link-retry')toast('Sign-in cancelled. Your run is unchanged.');
 }catch(e){
  online=false;
  if(entry&&!mountImmersive){
   root.innerHTML='<section class="entry-panel"><h1>Game unavailable</h1><p>Your run is saved. Reload to try again.</p><a class="cta" href="./league.html">Reload</a></section>';
   return;
  }
  render();toast(e.message);
 }
}
async function confirmGoogle(){
 const id=entry.entryId,player=await playerAccount();
 if(id!==entry?.entryId||dialog.open)return;
 if(!player?.email){toast('Google is unavailable. Your recovery code still works.');return}
 dialog.innerHTML=`<h2 id="link-title">Link your run?</h2>
  <p>Use <strong>${esc(player.email)}</strong> to resume <strong>${esc(entry.state.company.name)}</strong> on another device. The email must match your league entry. Your code will still work.</p>
  <p role="alert"></p><form method="dialog"><button type="button" class="primary" id="confirm-link">Link Google</button><button>Cancel</button></form>`;
 dialog.setAttribute('aria-labelledby','link-title');
 dialog.addEventListener('close',()=>{dialog.removeAttribute('aria-labelledby');dialog.replaceChildren()},{once:true});
 dialog.querySelector('#confirm-link').onclick=async e=>{
  const button=e.currentTarget,feedback=dialog.querySelector('[role=alert]');
  button.disabled=true;
  try{
   await api('link',{entryId:id,email:player.email.toLowerCase()});
   if(entry?.entryId===id){
    entry.googleLinked=true;
    if(button.isConnected)dialog.close();
    render();toast('Google linked. You can still use your code.');
   }
  }catch(err){feedback.textContent=err.message;button.disabled=false}
 };
 dialog.showModal();
}
async function refreshBrief(){brief=null;if(!entry||!online)return;try{const a=await api('advisor');if(a.revision===entry.revision)brief=a.brief}catch{}}
const pageToTab={home:'hq',inbox:'inbox',talent:'people',employees:'people',products:'product',sales:'sales',deal:'sales',finance:'hq',operations:'hq',competitors:'league'};
function syncRankedTour(){if(!entry){clearTour(root);return}if(tourEntryId!==entry.entryId){tourEntryId=entry.entryId;rankedTour=tourStore('ranked',entry.entryId)}showTour(root,rankedTour.state,'ranked',tutorialCommand,{suspended:entry.state.deal?.status==='active'})}
function tutorialCommand(command){if(busy||!entry||!rankedTour)return;if(command==='pause'){const before=rankedTour.state;rankedTour.apply('pause');telemetry.tour(before,rankedTour.state,tutorialStep(rankedTour.state.index,'ranked').id);syncRankedTour();toast('Tutorial paused. Resume in Mira.');return}if(entry.state.deal?.status==='active'){toast('Finish the active meeting first.');return}if(command!=='show'){const before=rankedTour.state;rankedTour.apply(command);telemetry.tour(before,rankedTour.state,tutorialStep(rankedTour.state.index,'ranked').id);}if(rankedTour.state.status!=='active'){syncRankedTour();if(rankedTour.state.status==='done')toast('Quick tour complete. Welcome to Founders League.');return}const step=tutorialStep(rankedTour.state.index,'ranked');if(view!==step.page){view=step.page;render()}else syncRankedTour();revealTourTarget(root)}
function mira(){if(!brief)return block('Mira · Chief of staff','<p>Review unavailable. Sync to load the latest confirmed company state.</p><button data-refresh>Sync now</button>');const b=brief;return '<section class="mira-brief"><div class="mira-top"><div class="mira-avatar" aria-hidden="true">M</div><div><p class="eyebrow">MIRA / CHIEF OF STAFF · '+esc(b.phase)+'</p><h2>'+esc(b.headline)+'</h2></div></div><p>'+esc(b.message)+'</p><div class="mira-metrics"><span>Cash <b>'+money(b.cash)+'</b></span><span>Runway <b>'+(b.runway===null?'Not burning cash':b.runway.toFixed(1)+' months')+'</b></span></div><button class="primary" data-view="'+esc(pageToTab[b.page]||'hq')+'">Open recommended workspace →</button><button class="primary mira-quick-start" data-start-tour '+(b.meeting?'disabled':'')+'>'+esc(tourLabel(rankedTour?.state||{status:'new'}))+' · 2 min</button><h3>Your founder field guide</h3><div class="mira-steps">'+b.steps.map((s,i)=>'<button data-view="'+esc(pageToTab[s.page]||'hq')+'"><span class="mira-number">0'+(i+1)+'</span><span><strong>'+esc(s.title)+'</strong><small>'+esc(s.detail)+'</small></span><span>→</span></button>').join('')+'</div><h3>Actions for your review</h3>'+(!b.actions.length?'<p>No immediate management action suggested. Review the recommended workspace.</p>':b.actions.map(a=>'<article class="mira-action"><strong>'+esc(a.label)+'</strong><p>'+esc(a.hint)+'</p><button data-mira-action="'+esc(a.key)+'">Review & implement</button></article>').join(''))+'<p class="muted">Mira is powered by the game’s rules, not a remote AI model. She never advances time or spends funds without your action.</p></section>'}
function board(){
 if(!online||league?.unavailable)return block('Standings','<p>Standings are unavailable. Sync to try again.</p>');
 if(![league.final,league.provisional,league.unranked].some(rows=>rows?.length))return block('No runs yet','<p>The first startup to enter will appear here.</p>');
 return [['Final standings',league?.final||[]],['Provisional standings',league?.provisional||[]],['Incomplete / eliminated',league?.unranked||[]]].filter(([,rows])=>rows.length).map(([title,rows])=>block(title,rows.length?rows.map(r=>'<button class="rank-row '+(entry?.entryId===r.id?'mine':'')+'" data-profile="'+esc(r.id)+'"><span class="rank">'+(r.rank??'—')+'</span><span><strong>'+esc(r.company)+'</strong><small>'+esc(r.alias)+' · Day '+r.metrics.day+' · '+esc(r.status)+'</small></span><span><strong>'+money(r.metrics.score/100)+'</strong><small>'+money(r.metrics.revenue)+'/mo</small></span></button>').join(''):'<p>No entries yet.</p>')).join('')+'<p class="muted">As of '+esc(new Date(league.asOf).toLocaleTimeString())+' · Game USD · No AI companies</p>'}

function showRecovery(code){
 dialog.innerHTML='<h2 id="recovery-title">Save your recovery code</h2><p>'+(entry?.googleLinked?'Google recovery is on. Keep this code as a private backup.':'Keep this code private. You can also link Google from inside your run.')+'</p><p><code id="recovery-code" style="word-break:break-all;user-select:all">'+esc(code)+'</code></p><form method="dialog"><button type="button" id="copy-recovery">Copy code</button><span role="status"></span><button class="primary">I have saved it</button></form>';
 const feedback=dialog.querySelector('[role=status]');
 dialog.querySelector('#copy-recovery').onclick=async()=>{
  try{await navigator.clipboard.writeText(code);feedback.textContent='Code copied.'}
  catch{feedback.textContent='Select the code and copy it.'}
 };
 dialog.setAttribute('aria-labelledby','recovery-title');
 dialog.addEventListener('close',()=>{dialog.removeAttribute('aria-labelledby');dialog.replaceChildren()},{once:true});
 dialog.showModal();
}
const opts=xs=>xs.map(x=>'<option value="'+esc(x)+'">'+esc(x)+'</option>').join('');
const form=(type,fields,label)=>'<form class="action-form" data-form-act="'+type+'">'+fields+'<button class="primary">'+esc(label)+'</button></form>';
const input=(k,label,value,min,max)=>'<label>'+esc(label)+'<input type="number" name="'+k+'" value="'+value+'" min="'+min+'" max="'+max+'" step="any" required></label>';
const hidden=(k,v)=>'<input type="hidden" name="'+esc(k)+'" value="'+esc(v)+'">';
const select=(name,label,choices)=>'<label>'+esc(label)+'<select name="'+name+'">'+opts(choices)+'</select></label>';
const rec=(title,desc,controls)=>'<article class="record"><div><strong>'+esc(title)+'</strong><small>'+esc(desc)+'</small></div>'+controls+'</article>';
function content(s,m){
 if(view==='mira')return mira();
 if(view==='league')return board();
 if(view==='hq')return block('HQ investments','<div class="actions">'+[['engineering',5000],['sales',5000],['operations',6000],['boardroom',8000]].map(([facility,cost])=>btn('upgradeFacility',{facility},facility+' · '+money(cost))).join('')+btn('infrastructure',{},'Reliability · $6,000')+btn('research',{},'Market research · $2,500')+'</div>')+block('Strategy',form('boardStrategy',select('strategy','Direction',['Balanced growth','Aggressive growth','Profitability first','Product leadership']),'Apply strategy')+form('setBudget',hidden('key','marketing')+input('value','Monthly marketing',s.company.marketingBudget,0,1000000),'Change budget')+form('borrow',input('amount','Loan amount',10000,1000,1000000),'Borrow')+(m.debt>0?form('repay',input('amount','Principal repayment',Math.min(10000,m.debt),.01,m.debt),'Repay'):''));
 if(view==='people')return block('Your team',s.employees.map(e=>rec(e.name,e.role+' · '+money(e.salary)+'/mo · morale '+Math.round(e.morale),'<div class="actions">'+btn('train',{id:e.id},'Train · $1,500')+btn('promote',{id:e.id},'Promote')+btn('dismiss',{id:e.id},'Dismiss','danger')+'</div>')).join(''))+block('Talent market',s.talent.map(e=>rec(e.name,e.role+' · '+money(e.salary)+'/mo',form('hire',hidden('id',e.id)+input('salary','Monthly offer',e.salary,500,100000)+input('equity','Equity % (you decide, up to 25)',0,0,25),'Make offer'))).join('')||'<p>No candidates.</p>');
 if(view==='product')return block('Products',s.products.map(p=>rec(p.name,p.stage+' · '+Math.round(p.progress)+'% progress · quality '+Math.round(p.quality),'<div class="actions">'+(p.stage==='live'?btn('improveProduct',{id:p.id},'Improve · $5,000'):p.stage!=='retired'&&p.progress>=60?btn('launch',{id:p.id},'Launch · $1,500'):'')+'</div>'+(p.stage==='retired'?'':form('setPrice',hidden('id',p.id)+input('price','Price',p.price,5,10000),'Change price')))).join(''))+block('Build a product',form('buildProduct','<label>Name<input name="name" maxlength="60" required></label>'+input('budget','Development budget',12000,5000,1000000)+input('price','Price',79,5,10000)+select('complexity','Complexity',[1,2,3]),'Start development'))+block('Marketing campaign',form('campaign',select('channel','Channel',['Search advertising','Content marketing','Referral programme','Email marketing'])+input('budget','Budget',2000,250,1000000)+input('duration','Days',14,7,90),'Launch campaign'));
 if(view==='sales'){const d=s.deal;if(d?.status==='active')return block('Deal Day · '+d.counterparty,'<p>Round '+(d.round+1)+' / '+d.maxRounds+' · Confidence '+Math.round(d.confidence)+'%</p><p class="dialogue">'+esc(d.log.at(-1)?.text||'Meeting started.')+'</p>'+form('dealTurn',select('tactic','Tactic',['value','listen','data','concede','firm','relationship','observe','break','delegate','walk'])+input('concession','Concession %',0,0,30),'Make your move')+'<details><summary>Meeting transcript</summary>'+d.log.map(l=>'<p><strong>'+esc(l.speaker)+'</strong> · '+esc(l.text)+'</p>').join('')+'</details>');
 return block('Enterprise pipeline',s.leads.filter(l=>!['Won','Lost'].includes(l.stage)).map(l=>rec(l.name,l.stage+' · '+money(l.value)+'/year',l.stage==='Negotiation'?btn('beginDeal',{type:'enterprise',targetId:l.id},'Enter Deal Day','primary'):btn('advanceLead',{id:l.id},'Advance lead'))).join(''))+block('Investors',s.investors.map(i=>rec(i.name,i.thesis||i.stage||'Investment',btn('beginDeal',{type:'investment',targetId:i.id},'Pitch'))).join(''))}
 if(view==='inbox')return block('Inbox',btn('requestAdvice',{},'Ask Mira','primary')+s.messages.filter(m=>!m.archived).sort((a,b)=>Number(b.critical&&!b.resolved)-Number(a.critical&&!a.resolved)).slice(0,60).map(m=>'<article class="message"><small>'+esc(m.sender)+' · Day '+m.day+(m.critical?' · CRITICAL':'')+'</small><h3>'+esc(m.subject)+'</h3><p>'+esc(m.body)+'</p>'+(m.resolved?'<b>Implemented</b>':(m.choices||[]).map(c=>btn('resolveMessage',{id:m.id,choice:c.id},c.label)).join('')+advisorActions(s,m.id).map(a=>btn('applyAdvice',{messageId:m.id,key:a.key},a.label)).join(''))+'</article>').join(''));
 return '';
}
function render(){scene?.destroy?.();scene=null;document.body.classList.toggle('playing',!!entry);if(!entry){lobby();syncRankedTour();telemetry.refreshButtons();telemetry.view('setup');return}if(tourEntryId!==entry.entryId){tourEntryId=entry.entryId;rankedTour=tourStore('ranked',entry.entryId)}
 const s=entry.state,m=entry.metrics,active=online&&entry.status==='active'&&league?.season?.status==='open',deal=s.deal?.status==='active';
 const stats=[['Cash',money(m.cash)],['Revenue / mo',money(m.revenue)],['Profit / mo',money(m.profit)],['Founder value',money(m.score/100)],['Ownership',m.ownership.toFixed(1)+'%'],['Day',m.day+' / 90']];
 root.innerHTML='<div class="career-head"><div><p class="eyebrow">FOUNDERS LEAGUE · '+esc(entry.status)+'</p><h1>'+esc(s.company.name)+'</h1><p>'+esc(s.founder.name)+' · SaaS · Lagos · revision '+entry.revision+' · server confirmed</p><p>'+ (league?.season?'Closes '+esc(closingTime(league.season)):'')+'</p></div><div class="run-tools">'+(entry.googleLinked?'<small>Google linked</small>':'<form method="post" action="/api/player/start?from=link" data-link-google '+(linkAvailable?'':'hidden')+'><button '+(pending?'disabled':'')+'>Link Google</button></form>')+'<button data-logout>Sign out</button></div></div><div class="metrics">'+stats.map(([k,v])=>'<div><small>'+esc(k)+'</small><strong>'+esc(v)+'</strong></div>').join('')+'</div><div class="scene"><canvas id="league-canvas" aria-label="Live competition headquarters"></canvas><span data-scene-label>Preparing world…</span><div class="scene-tools"><button id="reset">Reset view</button><button id="graphics">'+(graphics==='low'?'2D mode':'3D mode')+'</button></div></div><div class="toolbar"><div class="tabs">'+[['mira','Mira'],['hq','HQ'],['people','People'],['product','Product'],['sales','Sales'],['inbox','Inbox'],['league','League']].map(([id,name])=>'<button data-view="'+id+'" class="'+(view===id?'active':'')+'">'+name+'</button>').join('')+'</div><div class="actions">'+btn('advance',{days:1},'+1 day')+btn('advance',{days:7},'+7 days','primary')+'<button data-refresh>Sync</button></div></div>'+(!active?'<p class="banner">This run is read-only, offline or the season is closed.</p>':'')+(pending?'<p class="banner">Action outcome uncertain. <button data-retry>Retry same action</button> or <button data-refresh>Reload confirmed state</button>.</p>':'')+content(s,m);
 const mode=deal?'deal':view==='people'?'talent':view==='sales'?'sales':view==='league'?'market':view==='product'?'products':'overview';
 scene=mountImmersive(document.querySelector('#league-canvas'),{company:s.company.name,founderName:s.founder.name,founderAvatar:s.founder.avatar??0,staff:s.employees.map(e=>({id:e.id,avatar:e.avatar})),employees:s.employees.length,facilities:s.facilities,quality:s.company.infrastructure,location:s.company.location,day:s.day,mode,workspace:true,graphics,interactive:true,candidate:s.talent[0],counterpartyAvatar:4,advisorAvatar:8,teamAvatar:s.employees.find(e=>e.department==='Sales')?.avatar??2,speaker:s.deal?.log?.at(-1)?.speaker,status:s.deal?.status});
 const disable=sel=>root.querySelectorAll(sel).forEach(b=>b.disabled=true);if(!active)disable('[data-act],[data-form-act] button,[data-mira-action]');if(deal)disable('[data-act]:not([data-act="dealTurn"]),[data-form-act]:not([data-form-act="dealTurn"]) button,[data-mira-action]');syncRankedTour();telemetry.refreshButtons();telemetry.view(view);const canvas=root.querySelector('canvas[data-renderer]');if(canvas)telemetry.renderer(canvas.dataset.renderer);
}
async function send(type,payload,retry=false){if(busy||!entry)return;if(!retry&&pending){toast('Resolve the pending request first.');return}busy=true;const action=retry?pending:{type,payload,expectedRevision:entry.revision,idempotencyKey:crypto.randomUUID()};if(!action){busy=false;return}pending=action;root.setAttribute('aria-busy','true');
 try{const before=entry;entry=await api('actions',{...action,entryId:entry.entryId});if(!entry.duplicate){telemetry.record('action',action.type);telemetry.advanced(before.state.day,entry.state.day);if(action.type==='beginDeal')telemetry.deal('active',action.payload.type);if(before.state.deal?.status==='active'&&entry.state.deal?.status!=='active')telemetry.deal(entry.state.deal?.status,entry.state.deal?.type)}pending=null;toast(entry.outcome?.message||'Saved.');if(entry.state.deal?.status==='active')view='sales';try{league=await api('leaderboard');online=true}catch{online=false;toast('Action saved, but standings sync failed.')}await refreshBrief();render()}
 catch(e){if(e.status&&e.status<500){pending=null;toast(e.message);if(e.status===409)await load()}else{toast(e.message+' Retry the same action or sync.');render()}}finally{busy=false;root.removeAttribute('aria-busy')}}
root.addEventListener('click',async ev=>{const b=ev.target.closest('button');if(!b||busy)return;if(b.hasAttribute('data-start-tour')){tutorialCommand('start');return}if(b.dataset.miraAction){const a=brief?.actions.find(x=>x.key===b.dataset.miraAction);if(!a)return;dialog.innerHTML='<h2>Implement recommendation?</h2><p><strong>'+esc(a.label)+'</strong></p><p>'+esc(a.hint)+'</p><p>Applies to your official career immediately. No time advance is required unless stated.</p><form method="dialog"><button value="cancel">Cancel</button><button class="primary" value="apply">Implement now</button></form>';dialog.returnValue='cancel';dialog.addEventListener('close',()=>{if(dialog.returnValue==='apply')send('applyAdvice',{messageId:null,key:a.key})},{once:true});dialog.showModal();return}if(b.dataset.act){await send(b.dataset.act,JSON.parse(b.dataset.payload));return}if(b.dataset.view){view=b.dataset.view;render();return}if(b.id==='reset'){scene?.reset?.();return}if(b.id==='graphics'){graphics=graphics==='low'?'2d':'low';telemetry.record('graphics',graphics);render();return}if(b.hasAttribute('data-retry')){await send(null,null,true);return}if(b.hasAttribute('data-refresh')){pending=null;busy=true;try{await load()}finally{busy=false}return}if(b.hasAttribute('data-logout')){busy=true;try{await api('logout',{});history.replaceState(null,'',location.pathname);entry=null;rankedTour=null;tourEntryId=null;pending=null;view='hq';await load()}catch(e){toast(e.message)}finally{busy=false}return}if(b.dataset.profile){const r=[...(league?.final||[]),...(league?.provisional||[]),...(league?.unranked||[])].find(r=>r.id===b.dataset.profile);if(!r)return;dialog.innerHTML='<h2>'+esc(r.company)+'</h2><p>'+esc(r.alias)+' · '+esc(r.status)+' · Day '+r.metrics.day+'</p><dl>'+[['Revenue / mo',money(r.metrics.revenue)],['Profit / mo',money(r.metrics.profit)],['Valuation',money(r.metrics.valuation)],['Founder value',money(r.metrics.score/100)],['Cash',money(r.metrics.cash)],['Debt',money(r.metrics.debt)],['Ownership',r.metrics.ownership.toFixed(1)+'%'],['Employees',r.metrics.employees]].map(([k,v])=>'<dt>'+k+'</dt><dd>'+esc(v)+'</dd>').join('')+'</dl><form method="dialog"><button>Close</button></form>';dialog.showModal()}});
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
  await prepareCareer();
  entry=await api('join',data);
  telemetry.record('ranked_join','success');
  view=entry.revision===0?'mira':'hq';
  const code=entry.recoveryCode;
  f.reset();account=null;window.scrollTo(0,0);
  history.replaceState(null,'',location.pathname);
  await load();
  if(code)showRecovery(code);
 }catch(e){
  telemetry.record('ranked_join','rejected');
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
 if(ev.target.matches('[data-link-google]')){
  if(pending||busy){ev.preventDefault();toast('Wait for your last move to finish before linking.')}
  return;
 }
 ev.preventDefault();
 if(busy)return;
 const f=ev.target;
 if(f.id==='resume'){await joinRun(f);return}
 if(f.dataset.formAct){
  const d=Object.fromEntries(new FormData(f));
  for(const key of ['salary','equity','price','budget','duration','complexity','value','amount','concession'])if(Object.hasOwn(d,key))d[key]=Number(d[key]);
  await send(f.dataset.formAct,d);
 }
});
view='mira';load();
