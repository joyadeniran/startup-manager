import {createGame,act,advance,beginDeal,dealTurn,metrics,validate} from '../dist/engine.js';

export const VERSION='founder-league-pilot-1', HORIZON=90, CAPACITY=1000, MAX_ACTIONS=500;
// December 2026 open league. Lagos is UTC+1, so 00:00 on 12 Dec Lagos is 23:00 UTC on 11 Dec, and entry closes
// at 00:00 on 1 Jan 2027 Lagos (23:00 UTC on 31 Dec), straight after 23:59 on 31 December.
export const LEAGUE_INSTANCE='founders-2026-12';
export const OPEN_SEASON=Object.freeze({id:'founders-2026-12',name:'Founders League · December 2026',startsAt:Date.UTC(2026,11,11,23,0,0),endsAt:Date.UTC(2026,11,31,23,0,0),seed:20261212,rulesVersion:VERSION,finalized:false});
export const TERMS_VERSION='2026-12-12';
export const NG_STATES=Object.freeze(['Abia','Adamawa','Akwa Ibom','Anambra','Bauchi','Bayelsa','Benue','Borno','Cross River','Delta','Ebonyi','Edo','Ekiti','Enugu','FCT Abuja','Gombe','Imo','Jigawa','Kaduna','Kano','Katsina','Kebbi','Kogi','Kwara','Lagos','Nasarawa','Niger','Ogun','Ondo','Osun','Oyo','Plateau','Rivers','Sokoto','Taraba','Yobe','Zamfara']);
export function normalPhone(x){if(typeof x!=='string'||x.length>24)return null;const m=x.replace(/[\s().-]/g,'').match(/^(?:\+?234|0)([789][01]\d{8})$/);return m?'+234'+m[1]:null}
export function normalEmail(x){if(typeof x!=='string')return null;const e=x.trim().toLowerCase();return e.length<=254&&/^[^\s@]{1,64}@[^\s@]+\.[a-z]{2,}$/.test(e)?e:null}
// Private sign-up details, kept for prize payment only and never returned by a public route.
export function parseRegistration(b){
 const fullName=typeof b.fullName==='string'?b.fullName.trim().replace(/\s+/g,' '):'';
 if(fullName.length<3||fullName.length>100||!fullName.includes(' ')||!/^[\p{L}][\p{L}' .-]*[\p{L}.]$/u.test(fullName))reject(400,'Enter your full name as it appears on your bank account (first and last name).');
 const email=normalEmail(b.email);if(!email)reject(400,'Enter a valid email address.');
 const phone=normalPhone(b.phone);if(!phone)reject(400,'Enter a Nigerian mobile number, for example 0803 123 4567.');
 if(!NG_STATES.includes(b.state))reject(400,'Choose your state of residence.');
 if(b.adult!==true)reject(400,'You must be 18 or older to join.');
 if(b.resident!==true)reject(400,'The December league is open to residents of Nigeria.');
 if(b.agree!==true)reject(400,'Agree to the league rules, Terms and Privacy Policy to join.');
 return {fullName,email,phone,state:b.state};
}
export class LeagueError extends Error { constructor(status,message){super(message);this.status=status} }
export const reject=(status,message)=>{throw new LeagueError(status,message)};
export function fields(x,allowed,required=allowed){if(!x||typeof x!=='object'||Array.isArray(x)||Object.keys(x).some(k=>!allowed.includes(k))||required.some(k=>!Object.hasOwn(x,k)))reject(400,'Invalid request fields.');return x}
const str=(x,max=100)=>typeof x==='string'&&x.trim().length>0&&x.length<=max&&!/[\u0000-\u001f\u007f]/.test(x);
export function label(x){if(!str(x,48))reject(400,'Use a name of 1–48 characters.');return x.trim()}
const n=(a,b)=>x=>typeof x==='number'&&Number.isFinite(x)&&x>=a&&x<=b;
const id=x=>str(x),choice=(...xs)=>x=>xs.includes(x);
const schemas=Object.freeze({
 hire:{id,salary:n(500,100000),equity:n(0,25)},scout:{id},train:{id},dismiss:{id},promote:{id},promise:{id},renew:{id},assign:{id,department:x=>str(x,50)},
 improveProduct:{id},launch:{id},retireProduct:{id},setPrice:{id,price:n(5,10000)},buildProduct:{name:x=>str(x,60),price:n(5,10000),budget:n(5000,1000000),complexity:choice(1,2,3)},
 campaign:{channel:choice('Search advertising','Content marketing','Referral programme','Email marketing'),budget:n(250,1000000),duration:n(7,90)},setBudget:{key:choice('marketing'),value:n(0,1000000)},
 advanceLead:{id},infrastructure:{},compliance:{},research:{},upgradeFacility:{facility:choice('engineering','sales','operations','boardroom')},
 boardStrategy:{strategy:choice('Balanced','Balanced growth','Aggressive growth','Profitability first','Product leadership')},borrow:{amount:n(1000,1000000)},repay:{amount:n(.01,1000000)},
 resolveMessage:{id,choice:id},postponeMessage:{id},requestAdvice:{},applyAdvice:{messageId:x=>x===null||id(x),key:id},
 advance:{days:choice(1,7)},beginDeal:{type:choice('enterprise','investment'),targetId:id},dealTurn:{tactic:choice('value','listen','data','concede','firm','relationship','observe','break','delegate','walk'),concession:n(0,30)}
});
export function parseAction(b){fields(b,['type','payload','expectedRevision','idempotencyKey']);const {type,payload,expectedRevision,idempotencyKey}=b;
 if(typeof type!=='string'||!Object.hasOwn(schemas,type))reject(400,'Action not allowed in ranked play.');
 if(!Number.isSafeInteger(expectedRevision)||expectedRevision<0||expectedRevision>MAX_ACTIONS)reject(400,'Invalid revision.');
 if(typeof idempotencyKey!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(idempotencyKey))reject(400,'Invalid action key.');
 const schema=schemas[type];fields(payload,Object.keys(schema));for(const [k,v] of Object.entries(schema))if(!v(payload[k]))reject(400,'Invalid '+k);
 return {type,payload,expectedRevision,idempotencyKey};
}
export function newCareer(season,company,alias){
 const s=createGame({companyName:'Founder League',founderName:'Founder',seed:season.seed,capital:180000,industry:'SaaS',location:'Lagos',difficulty:'Experienced Entrepreneur'});
 s.company.name=label(company);s.founder.name=label(alias);const owner=s.capTable.find(h=>h.role==='Founder');if(owner)owner.name=s.founder.name;return s;
}
export function publicMetrics(s){const m=metrics(s);return {day:s.day,revenue:m.revenue,profit:m.profit,valuation:m.valuation,cash:m.cash,debt:m.debt,ownership:m.ownership,employees:m.employees,customers:m.customers,score:Math.round(m.valuation*m.ownership),netCash:Math.round((m.cash-m.debt)*100)}}
export function stateStatus(s){return s.ended?'eliminated':s.day>=HORIZON?(metrics(s).cash>=0?'complete':'eliminated'):'active'}
export function executeAction(state,action){
 const s=structuredClone(state);if(stateStatus(s)!=='active')reject(409,'This official run has ended.');
 const {type,payload:p}=action;if(s.deal?.status==='active'&&type!=='dealTurn')reject(409,'Complete or leave the meeting first.');
 let r;if(type==='advance'){
  if(s.messages.some(m=>m.critical&&!m.resolved&&!m.archived&&m.choices?.length))reject(409,'Resolve critical inbox decisions first.');
  r=advance(s,Math.min(p.days,HORIZON-s.day));
 }else if(type==='beginDeal')r=beginDeal(s,p);
 else if(type==='dealTurn')r=dealTurn(s,p.tactic,p.concession);
 else r=act(s,type,p);
 if(!r?.ok)reject(422,r?.message||'Action rejected.');
 if(s.day>HORIZON||!validate(s).ok)reject(500,'Simulation integrity check failed; action not saved.');
 if(new TextEncoder().encode(JSON.stringify(s)).length>1000000)reject(409,'Pilot state limit reached.');
 return {state:s,outcome:{message:String(r.message||'Action implemented'),actualDays:r.actualDays??null},status:stateStatus(s),metrics:publicMetrics(s)};
}
export function rankRows(rows){
 const cmp=(a,b)=>b.metrics.score-a.metrics.score||b.metrics.netCash-a.metrics.netCash;
 const assign=list=>{list.sort(cmp);let rank=0;return list.map((r,i)=>{if(!i||cmp(r,list[i-1])!==0)rank=i+1;return {...r,rank}})};
 return {final:assign(rows.filter(r=>r.status==='complete')),provisional:assign(rows.filter(r=>r.status==='active')),unranked:rows.filter(r=>!['complete','active'].includes(r.status)).map(r=>({...r,rank:null}))};
}
