// First-party gameplay preferences never authorize sending events to Google.
import {campaignFields} from './league-campaign.js';
export const GOOGLE_MEASUREMENT_ID='G-TB8V6N3ND8';
export const GOOGLE_CHOICE='sm27:google-analytics:v1';
export const ADS_CHOICE='sm27:google-ads-measurement:v1';
export const GOOGLE_ADS_ID='AW-18664443401';
export const SIGNUP_CONVERSION=GOOGLE_ADS_ID+'/h9QHCKOO5NcdEImc88NF';
const LIVE_HOST='startupmanager.app';
const SCRIPT='https://www.googletagmanager.com/gtag/js';
const restricted=win=>win.navigator?.globalPrivacyControl===true||String(win.navigator?.doNotTrack)==='1'||String(win.doNotTrack)==='1';
const explicit=(win,key)=>{try{return !restricted(win)&&win.localStorage.getItem(key)==='yes'}catch{return false}};
const failedAdsChoice=new WeakSet();
const adsAllowed=win=>!failedAdsChoice.has(win)&&explicit(win,ADS_CHOICE);
const adConsent=win=>({ad_storage:adsAllowed(win)?'granted':'denied',ad_user_data:adsAllowed(win)?'granted':'denied',ad_personalization:'denied'});
const queues=new WeakSet();
function enqueue(win){return function(){(win.dataLayer||=[]).push(arguments)}}
function setConsent(win,tag,settings){tag('consent',queues.has(win)?'update':'default',settings);queues.add(win)}
const scripts=new WeakSet();
function loadTag(win,doc,id){
 if(scripts.has(win))return;
 const script=doc.createElement('script');script.async=true;script.referrerPolicy='no-referrer';script.src=SCRIPT+'?id='+encodeURIComponent(id);
 doc.head.append(script);scripts.add(win);
}
const disclosure='Allow optional Google Analytics? Google can receive a browser identifier, device and usage data, campaign source and limited game events, including a new league entry. This is separate from gameplay analytics. You can turn it off at any time.';
export function createGoogleAnalytics({id=GOOGLE_MEASUREMENT_ID,win=globalThis.window,doc=globalThis.document,host=globalThis.location?.hostname,mode,source=()=>null,beforeLoad=()=>{}}={}){
 const enabled=host===LIVE_HOST&&/^G-[A-Z0-9]+$/.test(id)&&!!win&&!!doc;
 const read=()=>{try{return win.localStorage.getItem(GOOGLE_CHOICE)}catch{return null}};
 const blockedSignal=()=>restricted(win);
 let blocked=false,loaded=false;
 const permitted=()=>enabled&&!blocked&&!blockedSignal()&&read()==='yes';
 const undecided=()=>enabled&&!blockedSignal()&&read()===null;
 const label=()=>permitted()?'Google Analytics: on':'Google Analytics: off';
 const path=mode==='ranked'?(win?.location?.pathname==='/league-play.html'?'/league-play.html':'/league.html'):'/';
 const fields=()=>({page_location:'https://'+LIVE_HOST+path,page_referrer:'',page_title:mode==='ranked'?'Founders League · Startup Manager':'Startup Manager',...campaignFields(source())});
 const tag=enqueue(win);
 function sync({remote=false,eventOnly=false}={}){
  if(!enabled)return false;
  try{
   if(!permitted()){win['ga-disable-'+id]=true;if(loaded&&explicit(win,ADS_CHOICE))tag('consent','update',{analytics_storage:'denied'});return false}
   // Storage broadcasts update consent, but do not create visits in other tabs.
   if(remote&&!loaded)return false;
   win['ga-disable-'+id]=false;
   if(loaded)return true;
   beforeLoad();
   setConsent(win,tag,{analytics_storage:'granted',...adConsent(win)});
   const settings={...fields(),allow_google_signals:false,allow_ad_personalization_signals:false};
   // A previously open tab can still report its next real event.
   if(eventOnly)settings.send_page_view=false;
   // Queue sanitized settings before initialization. Google's destination owns
   // the single initial page view, including with upgraded GTM containers.
   tag('set',settings);
   tag('js',new Date());
   tag('config',id,settings);
   loadTag(win,doc,id);loaded=true;
   return true;
  }catch{return false}
 }
 function event(name){
  if(!permitted()||!['career_start','gameplay_action','league_entry'].includes(name))return;
  if(!loaded&&!sync({eventOnly:true}))return;
  try{tag('event',name,{send_to:id,...fields()})}catch{}
 }
 function choose(yes){
  if(!enabled||blockedSignal()||typeof yes!=='boolean')return false;
  blocked=false;
  try{win.localStorage.setItem(GOOGLE_CHOICE,yes?'yes':'no')}catch{blocked=true}
  sync();return read()===(yes?'yes':'no')&&!blocked;
 }
 function toggle(){
  if(!enabled||blockedSignal())return;
  if(permitted())choose(false);
  else if(win.confirm(disclosure))choose(true);
 }
 return {enabled,sync,event,toggle,label,permitted,undecided,choose};
}

// Ad measurement is separate from first-party analytics and GA4. Basic consent:
// no Ads destination or conversion before affirmative permission, no enhanced
// conversions, no audience data, and no conversion on navigation or login.
export function createGoogleAdsRegistration({id=GOOGLE_ADS_ID,destination=SIGNUP_CONVERSION,win=globalThis.window,doc=globalThis.document,host=globalThis.location?.hostname}={}){
 const enabled=host===LIVE_HOST&&/^AW-[0-9]+$/.test(id)&&destination.startsWith(id+'/')&&!!win&&!!doc;
 const read=()=>{try{return win.localStorage.getItem(ADS_CHOICE)}catch{return null}};
 let blocked=false,loaded=false,granted=false,registered=false;
 const permitted=()=>enabled&&!blocked&&adsAllowed(win);
 const undecided=()=>enabled&&!restricted(win)&&read()===null;
 const label=()=>permitted()?'Google Ads measurement: on':'Google Ads measurement: off';
 const tag=enqueue(win);
 function locationFields(){
  const path=win.location?.pathname==='/league.html'?'/league.html':win.location?.pathname==='/league-play.html'?'/league-play.html':'/';
  // Only Google's opaque click identifiers, when the player explicitly opts in.
  // Never copy arbitrary query parameters, referrers, names or recovery codes.
  const url=new URL('https://'+LIVE_HOST+path),query=new URLSearchParams(win.location?.search||'');
  for(const key of ['gclid','gbraid','wbraid']){const values=query.getAll(key);if(values.length===1&&/^[A-Za-z0-9_-]{1,256}$/.test(values[0]))url.searchParams.set(key,values[0])}
  return {page_location:url.href,page_referrer:'',page_title:'Startup Manager'};
 }
 function sync({remote=false}={}){
  if(!enabled)return false;
  try{
   if(!permitted()){
    win['ga-disable-'+id]=true;
    if(granted){tag('consent','update',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});granted=false}
    return false;
   }
   if(remote&&!loaded)return false;
   win['ga-disable-'+id]=false;
   if(!granted){setConsent(win,tag,{analytics_storage:explicit(win,GOOGLE_CHOICE)?'granted':'denied',...adConsent(win)});granted=true}
   if(loaded)return true;
   tag('js',new Date());
   tag('config',id,{...locationFields(),send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false});
   loadTag(win,doc,id);loaded=true;return true;
  }catch{return false}
 }
 function choose(yes){
  if(!enabled||restricted(win)||typeof yes!=='boolean')return false;
  blocked=false;try{win.localStorage.setItem(ADS_CHOICE,yes?'yes':'no');failedAdsChoice.delete(win)}catch{blocked=true;failedAdsChoice.add(win)}
  sync();return !blocked&&read()===(yes?'yes':'no');
 }
 function toggle(){
  if(!enabled||restricted(win))return;
  if(permitted())choose(false);
  else if(win.confirm('Allow optional Google Ads measurement? Google can use advertising cookies and click identifiers to measure whether an ad led to a completed league registration. No names, emails, phone numbers, account IDs or saves are sent with the conversion. Advertising personalization is off. You can turn this off at any time.'))choose(true);
 }
 function signup(confirmed){
  // A server-confirmed new registration is the only caller. No backfill.
  if(confirmed!==true||registered||!permitted()||!sync())return false;
  registered=true;
  try{
   // Random conversion identifier, not the player/entry ID; no value or PII.
   tag('event','conversion',{send_to:destination,transaction_id:win.crypto.randomUUID(),...locationFields()});return true;
  }catch{return false}
 }
 return {enabled,permitted,undecided,label,sync,choose,toggle,signup};
}
