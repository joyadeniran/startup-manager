// Only these public channel labels can pass from a link to telemetry. No free
// text, account keys, form values, click IDs, referrer URLs or player records.
export const CHANNELS=Object.freeze(['linkedin','x','whatsapp','instagram','facebook','threads','tiktok']);
export const CAMPAIGN='founders_league_dec_2026';
const KEY='sm27:league-campaign:v1',TTL=30*60*1000;
export function parseCampaign(search){
 const p=new URLSearchParams(search);
 const single=k=>p.getAll(k).length===1?(p.get(k)||'').trim().toLowerCase():'';
 const source=single('utm_source');
 if(!CHANNELS.includes(source))return null;
 if(p.has('utm_campaign')&&single('utm_campaign')!==CAMPAIGN)return null;
 if(p.has('utm_medium')&&!['social','organic_social'].includes(single('utm_medium')))return null;
 return source;
}
export function campaignFields(source){
 return CHANNELS.includes(source)?{campaign_source:source,campaign_medium:'social',campaign_name:CAMPAIGN}:{};
}
// Per tab. Preserve the original channel through Google sign-in and reloads.
// The timestamp is fixed, so refreshing cannot extend attribution indefinitely.
export function leagueCampaign(win,allowed,clock=Date.now){
 const here=win?.location?.pathname==='/league.html';
 const search=here?win.location.search:'';
 let current=null;
 function clear(){
  current=null;
  try{win.sessionStorage.removeItem(KEY)}catch{}
 }
 function save(){
  try{win.sessionStorage.setItem(KEY,JSON.stringify(current))}catch{}
 }
 function valid(c){
  return c&&Number.isSafeInteger(c.time)&&clock()>=c.time&&clock()-c.time<TTL&&
   (CHANNELS.includes(c.source)||c.source==='untagged')&&typeof c.counted==='boolean';
 }
 function start(){
  if(!here)return;
  if(!allowed()){clear();return}
  let old=current;
  if(!old)try{old=JSON.parse(win.sessionStorage.getItem(KEY))}catch{}
  const tagged=[...new URLSearchParams(search).keys()].some(k=>k.startsWith('utm_'));
  const source=parseCampaign(search);
  if(valid(old)&&(!tagged||source===old.source))current=old;
  else{current={source:source||'untagged',time:clock(),counted:false};save()}
 }
 function source(){
  if(!here||!allowed())return null;
  if(!valid(current)){clear();return null}
  return current.source;
 }
 function visit(){
  const value=source();
  if(!value||current.counted)return null;
  current.counted=true;save();return value;
 }
 return {start,source,visit,clear};
}
