// A deliberately closed telemetry schema. Never add arbitrary labels, IDs or text.
export const EVENT_DETAILS=Object.freeze({
 session_start:['first','returning','unknown'],
 first_move:['people','product','sales','strategy','time'],
 engagement:['1m','5m','15m','30m'],
 career_start:['career','practice'],
 career_resume:['continue','load'],
 ranked_join:['success','rejected'],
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
const moveTypes={
 hire:'people',train:'people',dismiss:'people',promote:'people',renew:'people',assign:'people',
 improveProduct:'product',launch:'product',retireProduct:'product',setPrice:'product',buildProduct:'product',
 campaign:'sales',advanceLead:'sales',dealTurn:'sales',
 setBudget:'strategy',infrastructure:'strategy',compliance:'strategy',research:'strategy',upgradeFacility:'strategy',
 boardStrategy:'strategy',borrow:'strategy',repay:'strategy',resolveMessage:'strategy',advance:'time'
};
export const moveCategory=type=>Object.hasOwn(moveTypes,type)?moveTypes[type]:null;
export const MODES=['offline','ranked'];
export const VIEWPORTS=['small','medium','large'];
export const MAX_BATCH=8;
export function validEvent(e){
 return !!e&&typeof e==='object'&&!Array.isArray(e)&&Object.keys(e).length===4&&['mode','event','detail','viewport'].every(k=>Object.hasOwn(e,k))&&['mode','event','detail','viewport'].every(k=>typeof e[k]==='string')&&MODES.includes(e.mode)&&Object.hasOwn(EVENT_DETAILS,e.event)&&EVENT_DETAILS[e.event].includes(e.detail)&&VIEWPORTS.includes(e.viewport);
}
export function timeBucket(n){return n===1?'1':n<=7?'2-7':n<=30?'8-30':'31+'}
export function milestones(before,after){return [7,30,90,365].filter(n=>before<n&&after>=n).map(String)}
