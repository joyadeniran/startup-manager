// Separate from first-party analytics: an earlier opt-in never authorizes Google.
export const GOOGLE_MEASUREMENT_ID='G-TB8V6N3ND8';
export const GOOGLE_CHOICE='sm27:google-analytics:v1';
const LIVE_HOST='startupmanager.app';
const SCRIPT='https://www.googletagmanager.com/gtag/js';
export function createGoogleAnalytics({id=GOOGLE_MEASUREMENT_ID,win=globalThis.window,doc=globalThis.document,host=globalThis.location?.hostname,mode}={}){
 const enabled=host===LIVE_HOST&&/^G-[A-Z0-9]+$/.test(id)&&!!win&&!!doc;
 const read=()=>{try{return win.localStorage.getItem(GOOGLE_CHOICE)}catch{return null}};
 const permitted=()=>enabled&&read()==='yes'&&win.navigator?.globalPrivacyControl!==true&&String(win.navigator?.doNotTrack)!=='1'&&String(win.doNotTrack)!=='1';
 const label=()=>permitted()?'Google Analytics: on':'Google Analytics: off';
 let loaded=false,viewSent=false;
 const path=mode==='ranked'?'/league.html':'/';
 function tag(){(win.dataLayer||=[]).push(arguments)};
 function sync(){
  if(!enabled)return false;
  if(!permitted()){win['ga-disable-'+id]=true;return false}
  win['ga-disable-'+id]=false;
  if(!loaded){
   loaded=true;
   tag('consent','default',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
   tag('js',new Date());
   tag('config',id,{send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false,page_location:'https://'+LIVE_HOST+path,page_referrer:'',page_title:'Startup Manager'});
   const script=doc.createElement('script');
   script.async=true;script.referrerPolicy='no-referrer';script.src=SCRIPT+'?id='+encodeURIComponent(id);doc.head.append(script);
  }
  if(!viewSent){viewSent=true;event('page_view')}
  return true;
 }
 function event(name){
  if(!permitted()||!loaded||!['page_view','career_start','gameplay_action'].includes(name))return;
  tag('event',name,{send_to:id,page_location:'https://'+LIVE_HOST+path,page_referrer:'',page_title:'Startup Manager'});
 }
 function toggle(){
  if(!enabled||win.navigator?.globalPrivacyControl===true||String(win.navigator?.doNotTrack)==='1'||String(win.doNotTrack)==='1')return;
  const prev=permitted();
  if(!prev&&!win.confirm('Allow optional Google Analytics? Google can receive a browser identifier, device and usage data, and limited game events. This is separate from first-party gameplay analytics. You can turn it off any time.'))return;
  try{win.localStorage.setItem(GOOGLE_CHOICE,prev?'no':'yes')}catch{return}
  sync();
 }
 return {enabled,sync,event,toggle,label,permitted};
}
