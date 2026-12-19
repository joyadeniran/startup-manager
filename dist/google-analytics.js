// First-party gameplay preferences never authorize sending events to Google.
import {campaignFields} from './league-campaign.js';
export const GOOGLE_MEASUREMENT_ID='G-TB8V6N3ND8';
export const GOOGLE_CHOICE='sm27:google-analytics:v1';
const LIVE_HOST='startupmanager.app';
const SCRIPT='https://www.googletagmanager.com/gtag/js';
const disclosure='Allow optional Google Analytics? Google can receive a browser identifier, device and usage data, campaign source and limited game events, including a new league entry. This is separate from gameplay analytics. You can turn it off at any time.';
export function createGoogleAnalytics({id=GOOGLE_MEASUREMENT_ID,win=globalThis.window,doc=globalThis.document,host=globalThis.location?.hostname,mode,source=()=>null,beforeLoad=()=>{}}={}){
 const enabled=host===LIVE_HOST&&/^G-[A-Z0-9]+$/.test(id)&&!!win&&!!doc;
 const read=()=>{try{return win.localStorage.getItem(GOOGLE_CHOICE)}catch{return null}};
 const restricted=()=>win.navigator?.globalPrivacyControl===true||String(win.navigator?.doNotTrack)==='1'||String(win.doNotTrack)==='1';
 let blocked=false,loaded=false;
 const permitted=()=>enabled&&!blocked&&!restricted()&&read()==='yes';
 const undecided=()=>enabled&&!restricted()&&read()===null;
 const label=()=>permitted()?'Google Analytics: on':'Google Analytics: off';
 const path=mode==='ranked'?(win?.location?.pathname==='/league-play.html'?'/league-play.html':'/league.html'):'/';
 const fields=()=>({page_location:'https://'+LIVE_HOST+path,page_referrer:'',page_title:mode==='ranked'?'Founders League · Startup Manager':'Startup Manager',...campaignFields(source())});
 function tag(){(win.dataLayer||=[]).push(arguments)}
 function sync({remote=false,eventOnly=false}={}){
  if(!enabled)return false;
  try{
   if(!permitted()){win['ga-disable-'+id]=true;return false}
   // Storage broadcasts update consent, but do not create visits in other tabs.
   if(remote&&!loaded)return false;
   win['ga-disable-'+id]=false;
   if(loaded)return true;
   beforeLoad();
   const script=doc.createElement('script');
   script.async=true;script.referrerPolicy='no-referrer';script.src=SCRIPT+'?id='+encodeURIComponent(id);
   tag('consent','default',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
   const settings={...fields(),allow_google_signals:false,allow_ad_personalization_signals:false};
   // A previously open tab can still report its next real event.
   if(eventOnly)settings.send_page_view=false;
   // Queue sanitized settings before initialization. Google's destination owns
   // the single initial page view, including with upgraded GTM containers.
   tag('set',settings);
   tag('js',new Date());
   tag('config',id,settings);
   doc.head.append(script);loaded=true;
   return true;
  }catch{return false}
 }
 function event(name){
  if(!permitted()||!['career_start','gameplay_action','league_entry'].includes(name))return;
  if(!loaded&&!sync({eventOnly:true}))return;
  try{tag('event',name,{send_to:id,...fields()})}catch{}
 }
 function choose(yes){
  if(!enabled||restricted()||typeof yes!=='boolean')return false;
  blocked=false;
  try{win.localStorage.setItem(GOOGLE_CHOICE,yes?'yes':'no')}catch{blocked=true}
  sync();return read()===(yes?'yes':'no')&&!blocked;
 }
 function toggle(){
  if(!enabled||restricted())return;
  if(permitted())choose(false);
  else if(win.confirm(disclosure))choose(true);
 }
 return {enabled,sync,event,toggle,label,permitted,undecided,choose};
}
