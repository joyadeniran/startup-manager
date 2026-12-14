// A deliberately closed telemetry schema. Never add arbitrary labels, IDs or text.
export const EVENT_DETAILS=Object.freeze({
 session_start:['first','returning','unknown'],
 engagement:['1m','5m','15m','30m'],
 career_start:['career','practice'],
 career_resume:['continue','load'],
 ranked_join:['success','rejected'],
 league_visit:['linkedin','x','whatsapp','instagram','facebook','threads','tiktok','untagged'],
 league_entry:['linkedin','x','whatsapp','instagram','facebook','threads','tiktok','untagged'],
 tutorial_start:['start','resume','replay'],
 tutorial_step:['hq','talent','product','sales','inbox','league','time'],
 tutorial_pause:['pause'],tutorial_complete:['complete'],
 workspace:['title','setup','hq','talent','sales','market','deal','campus','inbox','company','employees','products','marketing','operations','finance','investors','board','intelligence','competitors','partnerships','expansion','media','achievements','career','settings','overview','mira','people','product','league'],
 action:['hire','scout','train','dismiss','promote','promise','renew','assign','improveProduct','launch','retireProduct','setPrice','buildProduct','campaign','setBudget','advanceLead','infrastructure','compliance','research','upgradeFacility','boardStrategy','borrow','repay','resolveMessage','postponeMessage','requestAdvice','applyAdvice','beginDeal','dealTurn','advance'],
 time_advanced:['1','2-7','8-30','31+'],
 progress:['7','30','90','365'],
 deal_start:['enterprise','investment','partnership','acquisition','other'],
 deal_end:['won','lost','walked','other'],
 graphics:['auto','high','medium','low','2d'],
 renderer:['webgl','2d'],
 runtime_error:['render','script','promise','network','api']
});
export const MODES=['offline','ranked'];
export const VIEWPORTS=['small','medium','large'];
export const MAX_BATCH=8;
export function validEvent(e){
 return !!e&&typeof e==='object'&&!Array.isArray(e)&&Object.keys(e).length===4&&['mode','event','detail','viewport'].every(k=>Object.hasOwn(e,k))&&['mode','event','detail','viewport'].every(k=>typeof e[k]==='string')&&MODES.includes(e.mode)&&Object.hasOwn(EVENT_DETAILS,e.event)&&EVENT_DETAILS[e.event].includes(e.detail)&&VIEWPORTS.includes(e.viewport);
}
export function timeBucket(n){return n===1?'1':n<=7?'2-7':n<=30?'8-30':'31+'}
export function milestones(before,after){return [7,30,90,365].filter(n=>before<n&&after>=n).map(String)}

// Player funnel (2.2.0-beta.6). One random, anonymous ID per browser and a fixed set of milestones.
// The ID is never linked to a sign-in account, name, save or IP; the server stores only its hash.
export const FUNNEL_STAGES=Object.freeze(['visit','career','tutorial','day7','day30','day90','day365','signin','cloud','ranked']);
export const FUNNEL_LABELS=Object.freeze({visit:'Opened the game',career:'Started a career',tutorial:'Finished the tutorial',day7:'Reached game day 7',day30:'Reached game day 30',day90:'Reached game day 90',day365:'Reached game day 365',signin:'Signed in',cloud:'Turned on cloud save',ranked:'Joined Founders League'});
export const FUNNEL_ID=/^[a-f0-9]{32}$/;
export function validFunnel(b){
 return !!b&&typeof b==='object'&&!Array.isArray(b)&&Object.keys(b).length===2&&typeof b.id==='string'&&FUNNEL_ID.test(b.id)&&Array.isArray(b.stages)&&b.stages.length>=1&&b.stages.length<=FUNNEL_STAGES.length&&b.stages.every(s=>typeof s==='string'&&FUNNEL_STAGES.includes(s))&&new Set(b.stages).size===b.stages.length;
}
export const stageBits=stages=>stages.reduce((m,s)=>m|(1<<FUNNEL_STAGES.indexOf(s)),0);
export const dayStages=day=>[[7,'day7'],[30,'day30'],[90,'day90'],[365,'day365']].filter(([n])=>day>=n).map(([,s])=>s);
