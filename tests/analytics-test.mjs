import assert from 'node:assert/strict';
import {validEvent,timeBucket,milestones,validFunnel,stageBits,dayStages,FUNNEL_STAGES} from '../dist/analytics-events.js';
import {analyticsAllowed,createTelemetry} from '../dist/analytics.js';
import {collectAnalytics,collectFunnel} from '../server/analytics.js';
import {aggregateBatch,METRICS_OBJECT,DAILY_CAP} from '../server/gameplay-metrics.js';
const e={mode:'offline',event:'tutorial_step',detail:'hq',viewport:'small'};
assert.ok(validEvent(e));assert.ok(!validEvent({...e,company:'private'}));assert.ok(!validEvent({...e,detail:'private name'}));assert.ok(!validEvent({...e,event:'constructor'}));assert.ok(!validEvent({...e,viewport:'390x844'}));
assert.equal(timeBucket(7),'2-7');assert.deepEqual(milestones(2,95),['7','30','90']);assert.equal(analyticsAllowed(null,{}),true);assert.equal(analyticsAllowed(null,{},false),false);assert.equal(analyticsAllowed('no',{}),false);assert.equal(analyticsAllowed(null,{globalPrivacyControl:true}),false);assert.equal(analyticsAllowed('yes',{globalPrivacyControl:true}),false);assert.equal(analyticsAllowed('yes',{doNotTrack:'1'}),false);assert.equal(analyticsAllowed('yes',{}),true);assert.equal(createTelemetry('offline',{host:'preview.workers.dev'}).record('session_start','first'),false);
const points=[],keys=[];const env={LEAGUE:{idFromName:n=>n,get:id=>({fetch:async(url,init)=>{assert.equal(id,METRICS_OBJECT);assert.equal(url,'https://internal.invalid/__metrics/collect');points.push(...JSON.parse(init.body).events);return new Response(null,{status:204})}})},ANALYTICS_LIMIT:{limit:async({key})=>{keys.push(key);return {success:true}}}};
const request=(body,extra={})=>new Request('https://startupmanager.app/api/analytics',{method:'POST',headers:{'Origin':'https://startupmanager.app','Content-Type':'application/json','CF-Connecting-IP':'192.0.2.42',...extra},body:JSON.stringify(body)});
assert.equal((await collectAnalytics(request({events:[e]}),env)).status,204);assert.equal(points.length,1);assert.deepEqual(points[0],e);assert.deepEqual(aggregateBatch([e,e,{...e,viewport:'large'}]),[['offline','tutorial_step','hq','small',2],['offline','tutorial_step','hq','large',1]]);assert.equal(DAILY_CAP,5000);assert.equal(keys[0],'192.0.2.42');assert.ok(!JSON.stringify(points).includes('192.0.2.42'));
for(const body of [{events:[{...e,founder:'private'}]},{events:[{...e,detail:'private'}]},{events:Array(9).fill(e)},{events:[]},{events:[e],token:'secret'}])assert.equal((await collectAnalytics(request(body),env)).status,400);
assert.equal((await collectAnalytics(request({events:[e]},{Origin:'https://unrelated.example'}),env)).status,403);
assert.equal((await collectAnalytics(request({events:[e]},{'Sec-GPC':'1'}),env)).status,204);
assert.equal((await collectAnalytics(request({events:[e]},{DNT:'1'}),env)).status,204);
assert.equal((await collectAnalytics(request({events:[e]}),{})).status,503);
assert.equal((await collectAnalytics(request({events:[e]}),{...env,ANALYTICS_LIMIT:{limit:async()=>({success:false})}})).status,429);
assert.equal((await collectAnalytics(request({events:[e]},{'Content-Length':'99999'}),env)).status,413);
assert.equal((await collectAnalytics(request({events:[e]}),{...env,LEAGUE:{...env.LEAGUE,get:()=>({fetch:async()=>new Response(null,{status:429})})}})).status,429);assert.equal(points.length,1);console.log('PASS telemetry allowlist, no private data, default-on with opt-out, privacy signals, batch limit, origin, rate limit and unavailable binding');

// Player funnel: anonymous ID and fixed milestones only.
const id='0123456789abcdef0123456789abcdef',f={id,stages:['visit','career']};
assert.ok(validFunnel(f));
for(const bad of [{...f,id:'not-an-id'},{...f,id:id.toUpperCase()},{...f,stages:[]},{...f,stages:['visit','visit']},{...f,stages:['constructor']},{...f,stages:['visit'],email:'a@b.c'},{id,stages:'visit'},null,[]])assert.ok(!validFunnel(bad),JSON.stringify(bad));
assert.equal(stageBits(['visit']),1);assert.equal(stageBits(['visit','career','ranked']),1|2|(1<<FUNNEL_STAGES.indexOf('ranked')));
assert.deepEqual(dayStages(3),[]);assert.deepEqual(dayStages(45),['day7','day30']);
const sent=[];const fenv={LEAGUE:{idFromName:n=>n,get:objId=>({fetch:async(url,init)=>{assert.equal(objId,METRICS_OBJECT);assert.equal(url,'https://internal.invalid/__metrics/funnel');sent.push(JSON.parse(init.body));return new Response(null,{status:204})}})},ANALYTICS_LIMIT:{limit:async()=>({success:true})}};
const freq=(body,extra={})=>new Request('https://startupmanager.app/api/funnel',{method:'POST',headers:{'Origin':'https://startupmanager.app','Content-Type':'application/json','CF-Connecting-IP':'192.0.2.42',...extra},body:JSON.stringify(body)});
assert.equal((await collectFunnel(freq(f),fenv)).status,204);assert.deepEqual(sent,[f]);assert.ok(!JSON.stringify(sent).includes('192.0.2.42'));
for(const body of [{...f,name:'Ada'},{...f,stages:['private']},{id:'x',stages:['visit']}])assert.equal((await collectFunnel(freq(body),fenv)).status,400);
assert.equal((await collectFunnel(freq(f,{Origin:'https://unrelated.example'}),fenv)).status,403);
assert.equal((await collectFunnel(freq(f,{'Sec-GPC':'1'}),fenv)).status,204);assert.equal((await collectFunnel(freq(f,{DNT:'1'}),fenv)).status,204);assert.equal(sent.length,1);
assert.equal((await collectFunnel(freq(f),{})).status,503);
assert.equal((await collectFunnel(freq(f),{...fenv,ANALYTICS_LIMIT:{limit:async()=>({success:false})}})).status,429);
assert.equal((await collectFunnel(new Request('https://startupmanager.app/api/funnel'),fenv)).status,405);
console.log('PASS player funnel: anonymous ID format, fixed milestones, no extra fields, origin, privacy signals, rate limit');

const {createGoogleAnalytics,GOOGLE_CHOICE}=await import('../dist/google-analytics.js');
const gaSettings=new Map();
const gaScripts=[];
const gaWindow={navigator:{},localStorage:{getItem:k=>gaSettings.get(k),setItem:(k,v)=>gaSettings.set(k,v)},confirm:()=>true};
const gaDoc={createElement:()=>({}),head:{append:script=>gaScripts.push(script)}};
const gaArgs={id:'G-TEST123',host:'startupmanager.app',win:gaWindow,doc:gaDoc};
const ga=createGoogleAnalytics(gaArgs);
assert.equal(analyticsAllowed(null,{}),true,'first-party analytics default does not authorize GA4');
ga.sync();
assert.equal(gaScripts.length,0);
gaSettings.set('sm27:gameplay-analytics:v1','yes');
ga.sync();
ga.event('career_start');
assert.equal(gaScripts.length,0,'first-party consent must not authorize Google');
assert.equal(gaWindow.dataLayer,undefined);
ga.toggle();
assert.equal(gaSettings.get(GOOGLE_CHOICE),'yes');
assert.equal(gaScripts.length,1);
ga.event('career_start');
ga.event('gameplay_action');
ga.event('player_email@example.test');
assert.deepEqual(gaWindow.dataLayer.filter(x=>x[0]==='event').map(x=>x[1]),['career_start','gameplay_action']);
ga.sync();
ga.event('page_view');
assert.equal(gaWindow.dataLayer.filter(x=>x[0]==='config').length,1);
assert.equal(gaWindow.dataLayer.find(x=>x[0]==='config')[2].send_page_view,undefined);
assert.equal(gaWindow.dataLayer.filter(x=>x[0]==='event'&&x[1]==='page_view').length,0,'destination owns the initial view');
assert.ok(gaWindow.dataLayer.filter(x=>x[0]==='event').every(x=>x[2].page_location==='https://startupmanager.app/'&&x[2].page_referrer===''));
assert.ok(gaWindow.dataLayer.some(x=>x[0]==='consent'&&x[2].ad_storage==='denied'&&x[2].ad_user_data==='denied'&&x[2].ad_personalization==='denied'));
ga.toggle();
assert.equal(gaWindow['ga-disable-G-TEST123'],true);
const gaSent=gaWindow.dataLayer.length;
ga.event('career_start');
assert.equal(gaWindow.dataLayer.length,gaSent,'revoking consent stops new events');
gaSettings.set(GOOGLE_CHOICE,'yes');
gaWindow.navigator.globalPrivacyControl=true;
assert.equal(createGoogleAnalytics(gaArgs).sync(),false);
gaWindow.navigator.globalPrivacyControl=false;
gaWindow.navigator.doNotTrack='1';
assert.equal(createGoogleAnalytics(gaArgs).sync(),false);
gaWindow.navigator.doNotTrack='0';
assert.equal(createGoogleAnalytics({...gaArgs,host:'preview.workers.dev'}).sync(),false);
assert.equal(createGoogleAnalytics({...gaArgs,id:''}).sync(),false);
assert.equal(gaScripts.length,1);
console.log('PASS Google tag stays unloaded without separate opt-in, no ad consent, restricted events, revocation and privacy signals');

const {leagueCampaign,parseCampaign,campaignFields}=await import('../dist/league-campaign.js');
const session=new Map(),tab={location:{pathname:'/league.html',search:''},sessionStorage:{getItem:k=>session.get(k),setItem:(k,v)=>session.set(k,v),removeItem:k=>session.delete(k)}};
let now=0;
const openTab=(query,enabled=true)=>{
 tab.location.search=query;
 const attribution=leagueCampaign(tab,()=>enabled,()=>now);
 attribution.start();return attribution;
};
for(const src of ['linkedin','x','whatsapp','instagram','facebook','threads','tiktok']){
 const query='?utm_medium=social&utm_source='+src+'&utm_campaign=founders_league_dec_2026&code=private';
 assert.equal(parseCampaign(query),src);
 const c=openTab(query);assert.equal(c.visit(),src);assert.equal(c.visit(),null);
 assert.equal(openTab(query).visit(),null,'reload');
 const callback=openTab('?signin=league');assert.equal(callback.visit(),null);
 assert.equal(callback.source(),src);
 assert.equal(campaignFields(src).campaign_source,src);
 assert.equal(JSON.stringify([...session]).includes('private'),false);
 for(const event of ['league_visit','league_entry']){
  const row={...e,event,mode:'ranked',detail:src};
  assert.ok(validEvent(row));assert.ok(!validEvent({...row,detail:'staff@example.org'}));
  assert.equal((await collectAnalytics(request({events:[row]}),env)).status,204);
 }
 now+=1800001;assert.equal(callback.source(),null,'expired campaign');
}
assert.equal(openTab('?utm_source=x',false).visit(),null);
assert.equal(session.size,0);
for(const search of ['?utm_source=private','?utm_source=x&utm_source=whatsapp','?utm_source=x&utm_medium=secret','?utm_source=linkedin&utm_campaign=private','?utm_source=__proto__'])assert.equal(parseCampaign(search),null);
assert.deepEqual(campaignFields('account@example.org'),{});
const gaLive={...gaWindow,location:{...tab.location,search:'?code=private'},navigator:{},dataLayer:[]};
const leagueGA=createGoogleAnalytics({...gaArgs,mode:'ranked',win:gaLive,source:()=> 'linkedin'});
leagueGA.sync();leagueGA.sync();leagueGA.event('league_entry');
const commands=gaLive.dataLayer.map(a=>Array.from(a));
assert.deepEqual(commands.map(x=>x[0]),['consent','set','js','config','event']);
assert.equal(commands[1][1].campaign_source,'linkedin');
assert.equal(commands[4][2].page_location,'https://startupmanager.app/league.html');
assert.equal(commands[4][2].campaign_name,'founders_league_dec_2026');
assert.ok(!JSON.stringify(commands).includes('private'));
const broken=createGoogleAnalytics({...gaArgs,win:{navigator:{},get localStorage(){throw new Error('blocked')}}});
assert.equal(broken.choose(true),false);assert.equal(broken.permitted(),false);
console.log('PASS ranked campaign allowlist, deduplication, OAuth return, expiry, blocked storage and single automatic view');
if(process.env.PLAYER_BROWSER==='1')await import('./league-campaign-browser.mjs');

// A consent update from a different tab is not a navigation.
{
 const shared=new Map(),scripts=[];
 const make=pathname=>{
  const win={navigator:{},location:{pathname},localStorage:{getItem:k=>shared.get(k),setItem:(k,v)=>shared.set(k,v)}};
  const doc={createElement:()=>({}),head:{append:s=>scripts.push(s)}};
  return {win,ga:createGoogleAnalytics({...gaArgs,win,doc,mode:'ranked'})};
 };
 const lobby=make('/league.html'),game=make('/league-play.html');
 lobby.ga.sync();game.ga.sync();
 lobby.ga.choose(true);
 game.ga.sync({remote:true});game.ga.sync({remote:true});
 assert.equal(game.ga.permitted(),true);
 assert.equal(scripts.length,1,'only the tab granting consent should initialize');
 assert.equal(game.win.dataLayer,undefined);
 game.ga.event('not_allowed');
 assert.equal(scripts.length,1);
 game.ga.event('gameplay_action');
 const configs=[...lobby.win.dataLayer,...game.win.dataLayer].filter(x=>x[0]==='config');
 assert.equal(configs.filter(x=>x[2].send_page_view!==false).length,1);
 assert.equal(game.win.dataLayer.filter(x=>x[0]==='event').length,1);
 lobby.ga.choose(false);game.ga.sync({remote:true});
 assert.equal(game.win['ga-disable-G-TEST123'],true);
 game.ga.event('gameplay_action');
 assert.equal(game.win.dataLayer.filter(x=>x[0]==='event').length,1);
 console.log('PASS lobby and game share consent without a second automatic view');
}


// Ads uses its own explicit opt-in, sends no GTAG conversion for GA/gameplay
// permission, and emits exactly once after confirmed new registration.
{
 const {createGoogleAdsRegistration,ADS_CHOICE,SIGNUP_CONVERSION,GOOGLE_ADS_ID}=await import('../dist/google-analytics.js');
 const make=({ga=false,ads=false,signal={}}={})=>{
  const prefs=new Map([['sm27:gameplay-analytics:v1','yes']]),scripts=[];
  if(ga)prefs.set(GOOGLE_CHOICE,'yes');if(ads)prefs.set(ADS_CHOICE,'yes');
  const win={navigator:signal,location:{pathname:'/league.html',search:'?gclid=opaque-test&email=private%40example.test&code=secret'},localStorage:{getItem:k=>prefs.get(k)??null,setItem:(k,v)=>prefs.set(k,v)},crypto:globalThis.crypto,confirm:()=>true};
  const doc={createElement:()=>({}),head:{append:s=>scripts.push(s)}};
  const measurement=createGoogleAdsRegistration({host:'startupmanager.app',win,doc});
  return {measurement,win,doc,prefs,scripts,commands:()=>Array.from(win.dataLayer||[],x=>Array.from(x))};
 };
 const no=make({ga:true});
 assert.equal(no.measurement.sync(),false);assert.equal(no.measurement.signup(true),false);assert.equal(no.scripts.length,0);assert.equal(no.win.dataLayer,undefined);
 const yes=make();
 assert.equal(yes.measurement.signup(false),false);assert.equal(yes.measurement.choose(true),true);
 assert.equal(yes.prefs.get(GOOGLE_CHOICE),undefined);assert.equal(yes.scripts.length,1);
 assert.equal(yes.commands().find(x=>x[0]==='config')[2].send_page_view,false);
 assert.equal(yes.commands().find(x=>x[0]==='consent')[2].analytics_storage,'denied');
 assert.equal(yes.commands().find(x=>x[0]==='consent')[2].ad_personalization,'denied');
 assert.equal(yes.commands().filter(x=>x[0]==='event').length,0);
 assert.equal(yes.measurement.signup(true),true);assert.equal(yes.measurement.signup(true),false);
 const [event]=yes.commands().filter(x=>x[0]==='event');
 assert.equal(event[1],'conversion');assert.equal(event[2].send_to,SIGNUP_CONVERSION);
 assert.ok(/^[a-f0-9-]{36}$/.test(event[2].transaction_id));assert.match(event[2].page_location,/gclid=opaque-test/);
 assert.doesNotMatch(JSON.stringify(yes.commands()),/private|secret|playerId|accountId|value/);
 assert.equal(yes.measurement.choose(false),true);assert.equal(yes.win['ga-disable-'+GOOGLE_ADS_ID],true);
 assert.equal(yes.commands().at(-1)[2].ad_storage,'denied');assert.equal(yes.measurement.signup(true),false);
 const gaAndAds=make({ga:true,ads:true});
 const ga=createGoogleAnalytics({host:'startupmanager.app',win:gaAndAds.win,doc:gaAndAds.doc});
 assert.equal(ga.sync(),true);assert.equal(gaAndAds.measurement.sync(),true);assert.equal(gaAndAds.scripts.length,1);
 assert.equal(gaAndAds.commands().filter(x=>x[0]==='config').length,2);
 ga.event('league_entry');gaAndAds.measurement.signup(true);
 assert.deepEqual(gaAndAds.commands().filter(x=>x[0]==='event').map(x=>x[2].send_to),['G-TB8V6N3ND8',SIGNUP_CONVERSION]);
 for(const signal of [{globalPrivacyControl:true},{doNotTrack:'1'}]){
  const privateTab=make({ads:true,signal});assert.equal(privateTab.measurement.choose(true),false);assert.equal(privateTab.measurement.signup(true),false);assert.equal(privateTab.scripts.length,0);
 }
 const preview=make({ads:true});assert.equal(createGoogleAdsRegistration({host:'preview.workers.dev',win:preview.win,doc:preview.doc}).signup(true),false);
 const failed=make({ads:true});failed.measurement.sync();failed.win.localStorage.setItem=()=>{throw Error('blocked')};
 assert.equal(failed.measurement.choose(false),false);assert.equal(failed.measurement.signup(true),false);
 console.log('PASS registration-only Google Ads destination, separate consent, GPC/DNT, revocation, no data leakage and GA coexistence');
}

// Consented ad identifiers survive same-tab navigation, but not revocation,
// expiry, invalid or duplicate query fields, or privacy signals.
{
 const {createGoogleAdsRegistration,ADS_CHOICE}=await import('../dist/google-analytics.js');
 const prefs=new Map(),cache=new Map(),key='sm27:ads-click:v1';let now=100;
 const storage=m=>({getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)});
 const page=(pathname,search='',signal={})=>{
  const win={navigator:signal,location:{pathname,search},localStorage:storage(prefs),sessionStorage:storage(cache),crypto:globalThis.crypto};
  const doc={createElement:()=>({}),head:{append:()=>{}}};
  return {win,ads:createGoogleAdsRegistration({host:'startupmanager.app',win,doc,clock:()=>now})};
 };
 const landing=page('/','?gclid=opaque-click&wbraid=opaque-w&email=secret');
 landing.ads.sync();assert.equal(cache.size,0);assert.equal(landing.win.dataLayer,undefined);
 landing.ads.choose(true);assert.match(cache.get(key),/opaque-click/);assert.doesNotMatch(cache.get(key),/secret/);
 const league=page('/league.html','?signin=league');league.ads.sync();
 const cfg=league.win.dataLayer.find(x=>x[0]==='config')[2];assert.match(cfg.page_location,/gclid=opaque-click/);assert.match(cfg.page_location,/wbraid=opaque-w/);
 league.ads.signup(true);assert.equal(cache.size,0);
 landing.ads.sync(); // reload is not a conversion
 const fresh=page('/','?gclid=new-click');fresh.ads.sync();now+=30*60*1000+1;
 const expired=page('/league.html');expired.ads.sync();assert.doesNotMatch(expired.win.dataLayer.find(x=>x[0]==='config')[2].page_location,/gclid/);assert.equal(cache.size,0);
 page('/','?gclid=another-click').ads.sync();const invalid=page('/league.html','?gclid=bad%20value&gclid=duplicate');invalid.ads.sync();assert.equal(cache.size,0);
 const beforeRevoke=page('/','?gclid=another-click');beforeRevoke.ads.sync();assert.equal(cache.size,1);
 prefs.set(ADS_CHOICE,'no');beforeRevoke.ads.sync({remote:true});assert.equal(cache.size,0);assert.equal(beforeRevoke.ads.signup(true),false);
 prefs.set(ADS_CHOICE,'yes');page('/','?gclid=another-click').ads.sync();assert.equal(cache.size,1);
 page('/league.html','',{globalPrivacyControl:true}).ads.sync();assert.equal(cache.size,0);
 console.log('PASS consented same-tab click context, expiry, invalid query, revocation and GPC');
}
