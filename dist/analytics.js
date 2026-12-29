import {createGoogleAnalytics,GOOGLE_CHOICE,createGoogleAdsRegistration,ADS_CHOICE} from './google-analytics.js?v=3';
import {leagueCampaign} from './league-campaign.js';
import {validEvent,EVENT_DETAILS,timeBucket,milestones,MAX_BATCH,FUNNEL_STAGES,dayStages} from './analytics-events.js?v=2';
const NOTICE='sm27:analytics:notice:v1',CHOICE='sm27:gameplay-analytics:v1',SEEN='sm27:analytics:seen:v1',SESSION='sm27:analytics:session:v1:',FUNNEL='sm27:funnel:v1';
// Anonymous gameplay analytics are on unless the player turns them off (or sends GPC / Do Not Track).
// Set to false to return to strict opt-in; the privacy page must then say the same thing.
export const DEFAULT_ON=true;
const ANALYTICS_HOSTS=['startupmanager.app','localhost','127.0.0.1'];
const localGet=k=>{try{return localStorage.getItem(k)}catch{return null}};
const localSet=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
const localDel=k=>{try{localStorage.removeItem(k)}catch{}};
const privacySignal=()=>globalThis.navigator?.globalPrivacyControl===true||String(globalThis.navigator?.doNotTrack)==='1'||String(globalThis.window?.doNotTrack)==='1';
export function analyticsAllowed(choice,signals,defaultOn=DEFAULT_ON){if(signals?.globalPrivacyControl===true||String(signals?.doNotTrack)==='1')return false;return choice==='yes'||(defaultOn&&choice!=='no')}
const utcDay=()=>new Date().toISOString().slice(0,10);
const randomId=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');

// Player funnel: one anonymous browser ID plus fixed milestones, sent once per milestone and once per day.
// Shared by the game, Founders League and the account page through localStorage (same origin).
export function createFunnel({host=globalThis.location?.hostname,allowed=()=>analyticsAllowed(localGet(CHOICE),globalThis.navigator)&&!privacySignal()}={}){
 const enabledHost=ANALYTICS_HOSTS.includes(host);let pending=new Set(),inflight=false;
 const read=()=>{try{const v=JSON.parse(localGet(FUNNEL)||'null');if(v&&typeof v.id==='string'&&/^[a-f0-9]{32}$/.test(v.id)&&Array.isArray(v.reached))return v}catch{}return null};
 function flush(){
  if(inflight||!pending.size||!enabledHost||!allowed())return;
  const state=read()||{id:randomId(),reached:[],pinged:''};localSet(FUNNEL,JSON.stringify(state));
  const stages=[...pending].filter(s=>FUNNEL_STAGES.includes(s));pending=new Set();if(!stages.length)return;
  inflight=true;
  try{fetch('/api/funnel',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:state.id,stages}),keepalive:true,credentials:'omit',cache:'no-store',referrerPolicy:'origin'})
   .then(r=>{if(r.status===204){const now=read();if(now&&now.id===state.id){now.reached=[...new Set([...now.reached,...stages])];now.pinged=utcDay();localSet(FUNNEL,JSON.stringify(now))}}})
   .catch(()=>{}).finally(()=>{inflight=false;if(pending.size)flush()})}catch{inflight=false}
 }
 function reach(...stages){
  if(!enabledHost||!allowed())return false;const state=read(),today=utcDay();
  for(const s of stages){if(!FUNNEL_STAGES.includes(s))continue;if(!state||!state.reached.includes(s)||(s==='visit'&&state.pinged!==today))pending.add(s)}
  // Any milestone also counts as a visit today, so the server always sees the active day.
  if(pending.size&&!pending.has('visit')&&state?.pinged!==today)pending.add('visit');
  flush();return true;
 }
 return {reach,forget(){pending=new Set();localDel(FUNNEL)}};
}
let shared=null;
export const funnel=()=>shared||(shared=createFunnel());

export function createTelemetry(mode,{host=globalThis.location?.hostname}={}){
 // Production and isolated localhost tests only; previews do not contaminate the production dataset.
 const enabledHost=ANALYTICS_HOSTS.includes(host);
 let choice=typeof window==='undefined'?null:localGet(CHOICE),queue=[],sent=0,timer=null,session=false,lastView='',lastRenderer='',seconds=0,visibleSince=0,seenEngagement=new Set();
 const allowed=()=>enabledHost&&analyticsAllowed(choice,globalThis.navigator)&&!privacySignal();
 const path=createFunnel({host,allowed});
 const campaign=leagueCampaign(globalThis.window,()=>allowed()||google.permitted());
 const ads=createGoogleAdsRegistration({host});
 const google=createGoogleAnalytics({host,mode,source:()=>campaign.source(),beforeLoad:()=>{
  // A player can opt in to Google after declining first-party statistics.
  if(mode==='ranked'&&!campaign.source())campaign.start();
 }});
 function syncPreferences(){
  if(!allowed()&&!google.permitted())campaign.clear();
 }
 function visitLeague(){
  if(mode!=='ranked'||globalThis.location?.pathname!=='/league.html')return;
  campaign.start();
  const source=allowed()&&campaign.visit();
  if(source)record('league_visit',source);
 }
 function newEntry(confirmed){
  if(confirmed!==true)return;
  // Only called after the server accepts a new registration. Never wait for
  // analytics or fail the join if storage or a browser extension throws.
  try{
   record('ranked_join','success');
   google.event('league_entry');
   ads.signup(true);
   if(allowed()){
    record('league_entry',campaign.source()||'untagged');
    flush();
   }
   campaign.clear();
  }catch{}
 }
 function refreshPrompt(){
  for(const row of document.querySelectorAll('[data-google-prompt]'))row.hidden=!google.undecided();
  for(const row of document.querySelectorAll('[data-ads-prompt]'))row.hidden=!ads.undecided();
 }

 const viewport=()=>innerWidth<600?'small':innerWidth<1000?'medium':'large';
 function flush(){clearTimeout(timer);timer=null;if(!allowed()){queue=[];return}const batch=queue.splice(0,MAX_BATCH);if(!batch.length)return;try{void fetch('/api/analytics',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({events:batch}),keepalive:true,credentials:'omit',cache:'no-store',referrerPolicy:'origin'}).catch(()=>{})}catch{}if(queue.length)timer=setTimeout(flush,10000)}
 function milestone(event,detail){
  if(event==='career_start')path.reach('career');
  else if(event==='tutorial_complete')path.reach('tutorial');
  else if(event==='progress')path.reach('day'+detail);
  else if(event==='ranked_join'&&detail==='success')path.reach('ranked');
 }
 function record(event,detail){if(google.enabled&&(event==='career_start'||event==='action')&&validEvent({mode,event,detail,viewport:viewport()}))google.event(event==='action'?'gameplay_action':event);if(!allowed())return false;milestone(event,detail);if(sent>=120)return false;const e={mode,event,detail,viewport:viewport()};if(!validEvent(e))return false;sent++;queue.push(e);if(queue.length>=MAX_BATCH)flush();else if(!timer)timer=setTimeout(flush,10000);return true}
 function start(){if(!allowed())return;path.reach('visit');if(session){visibleSince=document.visibilityState==='visible'?Date.now():0;return}session=true;let earlier=false;try{earlier=sessionStorage.getItem(SESSION+mode)==='yes';sessionStorage.setItem(SESSION+mode,'yes')}catch{}
  if(!earlier)record('session_start',localGet(SEEN)==='yes'?'returning':'first');localSet(SEEN,'yes');visibleSince=document.visibilityState==='visible'?Date.now():0;
 }
 function refreshButtons(){refreshPrompt();if(google.enabled){document.querySelectorAll('[data-analytics-preference]').forEach(b=>{let next=b.nextElementSibling;if(!next?.hasAttribute('data-google-analytics-preference')){next=document.createElement('button');next.type='button';next.setAttribute('data-google-analytics-preference','');next.className=b.className;b.after(next)}next.textContent=google.label();next.setAttribute('aria-pressed',String(google.permitted()));if(ads.enabled){let ad=next.nextElementSibling;if(!ad?.hasAttribute('data-ads-measurement-preference')){ad=document.createElement('button');ad.type='button';ad.setAttribute('data-ads-measurement-preference','');ad.className=b.className;next.after(ad)}ad.textContent=ads.label();ad.setAttribute('aria-pressed',String(ads.permitted()));ad.disabled=privacySignal()}})}document.querySelectorAll('[data-analytics-preference]').forEach(b=>{b.textContent=allowed()?'Gameplay analytics: on':'Gameplay analytics: off';b.setAttribute('aria-pressed',String(allowed()));b.title='Choose whether to share anonymous gameplay metrics'})}
 function stop(){syncPreferences();queue=[];clearTimeout(timer);timer=null;visibleSince=0;path.forget()}
 function updateChoice(){localSet(NOTICE,'seen');document.querySelector('.analytics-notice')?.remove();if(!enabledHost||privacySignal()){choice='no';stop();refreshButtons();return}if(allowed()){choice='no';stop();localSet(CHOICE,choice)}else if(window.confirm('Share anonymous gameplay metrics to improve Startup Manager? We count milestones like starting a career or finishing the tutorial, using a random ID for this browser. No names, saves or credentials are included. You can turn this off at any time.')){choice='yes';localSet(CHOICE,choice);visitLeague();start()}refreshButtons()}
 function engagement(){if(!allowed())return;const total=seconds+(visibleSince?Math.max(0,Date.now()-visibleSince)/1000:0);for(const [n,label] of [[60,'1m'],[300,'5m'],[900,'15m'],[1800,'30m']])if(total>=n&&!seenEngagement.has(label)){seenEngagement.add(label);record('engagement',label)}}
 // One-time, non-blocking notice that anonymous analytics are on, with a direct off switch.
 function notice(){
  if(!DEFAULT_ON||choice!==null||!allowed()||localGet(NOTICE)==='seen'||document.querySelector('.analytics-notice'))return;
  const box=document.createElement('aside');box.className='analytics-notice';box.setAttribute('aria-label','Analytics notice');box.setAttribute('role','status');
  // The league has a scrolling footer. Keep the first visit notice there until
  // acknowledged, even when someone continues through the entry form.
  const footer=mode==='ranked'&&document.querySelector('[data-league-notice]');
  if(footer){
   const text=document.createElement('p');
   text.textContent='Gameplay stats are on. Choose whether to share visits with Google in Privacy choices.';
   const button=(label,action)=>{
    const el=document.createElement('button');el.type='button';el.textContent=label;el.onclick=action;return el;
   };
   const dismiss=()=>{localSet(NOTICE,'seen');box.remove()};
   box.append(text,button('Turn off',()=>{if(allowed())updateChoice();else dismiss()}),button('Got it',dismiss));
   footer.append(box);
   return;
  }
  // A compact bar pinned over the top header (brand only, no buttons), on every screen size. It doesn't
  // move the page, so the title scene stays in view, and it never sits over a menu button.
  // Any press outside it also dismisses it.
  const narrow=true;
  Object.assign(box.style,{background:'#17211b',color:'#fff',font:'13px/1.45 system-ui, sans-serif',boxSizing:'border-box'});
  if(narrow)Object.assign(box.style,{position:'fixed',zIndex:'110',top:'0',left:'0',right:'0',display:'flex',alignItems:'center',gap:'.6rem',borderBottom:'1px solid #82966e',padding:'max(.4rem, env(safe-area-inset-top)) max(.75rem, env(safe-area-inset-right)) .4rem max(.75rem, env(safe-area-inset-left))',font:'12px/1.35 system-ui, sans-serif'});
  else Object.assign(box.style,{position:'fixed',zIndex:'110',left:'.75rem',bottom:'max(.75rem, env(safe-area-inset-bottom))',width:'min(22rem, calc(100vw - 1.5rem))',border:'1px solid #82966e',borderRadius:'.75rem',padding:'.7rem .8rem',boxShadow:'0 .4rem 2rem #0008'});
  const text=document.createElement('p');text.style.margin=narrow?'0':'0 0 .5rem';if(narrow)text.style.flex='1';text.textContent=narrow?'Gameplay stats are on. Google measurement is optional. ':'We count anonymous gameplay milestones, like finishing the tutorial, to see where players get stuck. No names, saves or sign-in details. ';
  const link=document.createElement('a');link.href='./privacy.html';link.textContent='Privacy';link.style.color='#c9ff64';text.append(link);
  const row=document.createElement('div');row.style.cssText='display:flex;gap:.5rem;flex-wrap:'+(narrow?'nowrap;flex:none':'wrap');
  const mk=(label,primary)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.style.cssText='min-height:44px;padding:.4rem '+(narrow?'.6rem':'.9rem')+';border-radius:.5rem;font:inherit;font-weight:650;cursor:pointer;'+(primary?'background:#c9ff64;color:#162a19;border:1px solid #c9ff64':'background:transparent;color:#fff;border:1px solid #82966e');return b};
  const ok=mk('OK',true),off=mk('Turn off',false);
  // Playing on (any press outside the notice) also dismisses it, so it never sits over game controls.
  const outside=e=>{if(!box.contains(e.target))close()};
  const close=()=>{localSet(NOTICE,'seen');box.remove();document.removeEventListener('pointerdown',outside,true);document.removeEventListener('click',outside,true)};
  document.addEventListener('pointerdown',outside,true);
  // Keyboard and assistive technology can activate a control without a pointer event.
  document.addEventListener('click',outside,true);
  ok.onclick=close;off.onclick=()=>{close();if(allowed()){choice='no';stop();localSet(CHOICE,choice);refreshButtons()}};
  row.append(ok,off);
  if(google.undecided()){
   const settings=mk('Google Analytics',false);
   settings.style.cssText='padding:0 2px;background:none;border:0;color:#c9ff64;font:inherit;text-decoration:underline;cursor:pointer';
   settings.onclick=()=>{if(google.undecided()){google.toggle();refreshButtons()}close()};
   text.replaceChildren('Gameplay stats are on. ',settings,' is optional. ',link);
  }
  if(ads.undecided()){const ad=mk('Ad measurement',false);ad.style.cssText='padding:0 2px;background:none;border:0;color:#c9ff64;font:inherit;text-decoration:underline;cursor:pointer';ad.onclick=()=>{ads.toggle();refreshButtons();close()};text.append(' ',ad)}
  box.append(text,row);document.body.append(box);
 }
 function init(){if(!enabledHost||typeof document==='undefined')return;visitLeague();google.sync();ads.sync();start();refreshButtons();notice();
  document.addEventListener('league-choices',refreshPrompt);
  document.addEventListener('click',e=>{
   const button=e.target.closest?.('[data-google-answer]');
   if(!button||!google.undecided())return;
   const row=button.closest('[data-google-prompt]');
   if(!row)return;
   const yes=button.dataset.googleAnswer==='yes';
   const ok=google.choose(yes);syncPreferences();
   refreshButtons();
   const note=row.parentElement.querySelector('[data-google-result]');
   if(note){note.hidden=false;note.textContent=ok?'Google Analytics '+(yes?'on.':'off.')+' Change this in Privacy choices.':'Could not save this choice. Google Analytics stays off.'}
  });
  document.addEventListener('click',e=>{const b=e.target.closest?.('[data-ads-answer]');if(b&&ads.undecided()&&b.closest('[data-ads-prompt]')){ads.choose(b.dataset.adsAnswer==='yes');refreshButtons()}if(e.target.closest?.('[data-ads-measurement-preference]')){ads.toggle();refreshButtons()}});
  document.addEventListener('click',e=>{if(e.target.closest?.('[data-analytics-preference]'))updateChoice();if(e.target.closest?.('[data-google-analytics-preference]')){google.toggle();syncPreferences();refreshButtons()}});window.addEventListener('storage',e=>{if(e.key===GOOGLE_CHOICE||e.key===null){google.sync({remote:true});syncPreferences();refreshButtons()}if(e.key===ADS_CHOICE||e.key===null){ads.sync({remote:true});refreshButtons()}if(e.key===CHOICE||e.key===null){choice=localGet(CHOICE);if(!allowed()){queue=[];clearTimeout(timer);timer=null;visibleSince=0;syncPreferences()}else start();refreshButtons()}});window.addEventListener('error',e=>{if(e instanceof ErrorEvent)record('runtime_error','script')});window.addEventListener('unhandledrejection',()=>record('runtime_error','promise'));document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'){if(visibleSince)seconds+=Math.max(0,Date.now()-visibleSince)/1000;visibleSince=0;engagement();flush()}else if(allowed())visibleSince=Date.now()});window.addEventListener('pagehide',()=>{engagement();flush()});setInterval(()=>{if(document.visibilityState==='visible')engagement()},30000)}
 return {init,record,refreshButtons,newEntry,reach:(...s)=>path.reach(...s),day(n){if(Number.isFinite(n)){const s=dayStages(n);if(s.length)path.reach(...s)}},watch(root){if(!root||typeof MutationObserver==='undefined')return;const observer=new MutationObserver(records=>{for(const x of records){const v=x.target.dataset?.renderer;if(v&&v!==lastRenderer&&record('renderer',v))lastRenderer=v}});observer.observe(root,{subtree:true,attributes:true,attributeFilter:['data-renderer']})},view(v){if(v!==lastView&&record('workspace',v))lastView=v},renderer(v){if(v!==lastRenderer&&record('renderer',v))lastRenderer=v},advanced(before,after){if(Number.isFinite(before)&&Number.isFinite(after)&&after>before){record('time_advanced',timeBucket(after-before));for(const m of milestones(before,after))record('progress',m)}},deal(status,type){if(status==='active')record('deal_start',EVENT_DETAILS.deal_start.includes(type)?type:'other');else if(status)record('deal_end',EVENT_DETAILS.deal_end.includes(status)?status:'other')},tour(before,after,step){if(after.status==='active'&&before.status!=='active')record('tutorial_start',before.status==='paused'?'resume':before.status==='done'?'replay':'start');if(after.status==='active'&&(before.status!=='active'||before.index!==after.index))record('tutorial_step',step);if(after.status==='done'&&before.status!=='done')record('tutorial_complete','complete');if(after.status==='paused'&&before.status!=='paused')record('tutorial_pause','pause')}};
}
