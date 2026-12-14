import {createGame,act,advance,beginDeal,dealTurn,metrics,validate} from '../dist/engine.js';
import {SCHEMAS,HORIZON as RANKED_HORIZON} from '../dist/ranked-actions.js';

export const VERSION='founder-league-pilot-1', HORIZON=RANKED_HORIZON, CAPACITY=1000, MAX_ACTIONS=3000;
// Full parity with solo play means more, smaller moves (reading is local; deal rounds, scouting and press count).
// December 2026 open league. Lagos is UTC+1, so 00:00 on 12 Dec Lagos is 23:00 UTC on 11 Dec, and entry closes
// at 00:00 on 1 Jan 2027 Lagos (23:00 UTC on 31 Dec), straight after 23:59 on 31 December.
export const LEAGUE_INSTANCE='founders-2026-12';
export const OPEN_SEASON=Object.freeze({id:'founders-2026-12',name:'Founders League · December 2026',startsAt:Date.UTC(2026,11,11,23,0,0),endsAt:Date.UTC(2026,11,31,23,0,0),seed:20261212,rulesVersion:VERSION,finalized:false});
export const SCORING_VERSION='daily-close-2026-12-14';
export const REVIEW_WINDOW=7*86400000;
export function sustainedSales(season){return season.id!==LEAGUE_INSTANCE}
export function reviewReady(season,now){return !!season&&now>=season.endsAt+REVIEW_WINDOW}
export const TERMS_VERSION='2026-12-12';
export const NG_STATES=Object.freeze(['Abia','Adamawa','Akwa Ibom','Anambra','Bauchi','Bayelsa','Benue','Borno','Cross River','Delta','Ebonyi','Edo','Ekiti','Enugu','FCT Abuja','Gombe','Imo','Jigawa','Kaduna','Kano','Katsina','Kebbi','Kogi','Kwara','Lagos','Nasarawa','Niger','Ogun','Ondo','Osun','Oyo','Plateau','Rivers','Sokoto','Taraba','Yobe','Zamfara']);
export function normalPhone(x){if(typeof x!=='string'||x.length>24)return null;const m=x.replace(/[\s().-]/g,'').match(/^(?:\+?234|0)([789][01]\d{8})$/);return m?'+234'+m[1]:null}
export function normalEmail(x){if(typeof x!=='string')return null;const e=x.trim().toLowerCase();return e.length<=254&&/^[^\s@]{1,64}@[^\s@]+\.[a-z]{2,}$/.test(e)?e:null}
// Private sign-up details, kept for prize payment only and never returned by a public route.
export function parseRegistration(b){
 const fullName=typeof b.fullName==='string'?b.fullName.trim().replace(/\s+/g,' '):'';
 if(fullName.length<3||fullName.length>100||!fullName.includes(' ')||!/^[\p{L}][\p{L}' .-]*[\p{L}.]$/u.test(fullName))reject(400,'Enter your first and last name.');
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
// One action contract for the browser and the server (dist/ranked-actions.js). The engine owns the rules.
export function parseAction(b){fields(b,['type','payload','expectedRevision','idempotencyKey']);const {type,payload,expectedRevision,idempotencyKey}=b;
 if(typeof type!=='string'||!Object.hasOwn(SCHEMAS,type))reject(400,'Action not allowed in ranked play.');
 if(!Number.isSafeInteger(expectedRevision)||expectedRevision<0||expectedRevision>MAX_ACTIONS)reject(400,'Invalid revision.');
 if(typeof idempotencyKey!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(idempotencyKey))reject(400,'Invalid action key.');
 fields(payload,Object.keys(SCHEMAS[type]));for(const [k,v] of Object.entries(SCHEMAS[type]))if(!v(payload[k]))reject(400,'Invalid '+k);
 return {type,payload,expectedRevision,idempotencyKey};
}
export function newCareer(season,company,alias){
 const s=createGame({companyName:'Founder League',founderName:'Founder',seed:season.seed,capital:180000,industry:'SaaS',location:'Lagos',difficulty:'Experienced Entrepreneur'});
 s.leagueHorizon=HORIZON;s.sustainedSales=sustainedSales(season);s.requireNegotiation=s.sustainedSales;s.company.name=label(company);s.founder.name=label(alias);const owner=s.capTable.find(h=>h.role==='Founder');if(owner)owner.name=s.founder.name;return s;
}
export function publicMetrics(s){const m=metrics(s);return {scoringVersion:SCORING_VERSION,valuationRevenue:m.valuationRevenue,multiple:m.valuationMultiple,day:s.day,revenue:m.revenue,profit:m.profit,valuation:m.valuation,cash:m.cash,debt:m.debt,ownership:m.ownership,employees:m.employees,customers:m.customers,score:Math.round(m.valuation*m.ownership),netCash:Math.round((m.cash-m.debt)*100)}}
// A cash crisis pauses the company (endKind 'liquidity') and can be fixed by borrowing, raising,
// a rescue round or a deal, exactly as in solo play. Only a closed company or a board removal
// ends a run early; day 90 then needs cash of zero or more, as the published rules say.
export function stateStatus(s){const final=s.ended&&['removed','bankrupt'].includes(s.endKind||(String(s.endReason||'').startsWith('Liquidity')?'liquidity':'removed'));return final?'eliminated':s.day>=HORIZON?(metrics(s).cash>=0?'complete':'eliminated'):'active'}
// Reading advice and archiving stay open during a meeting, exactly as in solo play.
const MEETING_SAFE=['dealTurn','requestAdvice','archiveMessage'];
// Legacy entries retain the exact ledger, employee IDs, random stream and
// accepted actions. Only fill missing calendar dates from a matching replay.
// Never replace a saved company with a freshly simulated one.
export function upgradeCareer(season,original,actions){
 const s=structuredClone(original);
 s.leagueHorizon=HORIZON;s.sustainedSales=sustainedSales(season);s.requireNegotiation=s.sustainedSales;
 if(s.history.length!==s.day+1||s.history.some((row,i)=>row.day!==i)){
  let copy=newCareer(season,s.company.name,s.founder.name);
  copy.requireNegotiation=false;copy.sustainedSales=false;
  let index=0;
  for(const row of actions()){
   const [type,payload,expected]=JSON.parse(row.request);
   if(expected!==index||row.revision!==++index)throw Error('History sequence mismatch');
   // Only the issued, previously validated action log is accepted here.
   const result=type==='advance'?advance(copy,Math.min(payload.days,HORIZON-copy.day),{interrupt:true})
    :type==='beginDeal'?beginDeal(copy,payload)
    :type==='dealTurn'?dealTurn(copy,payload.tactic,payload.concession):act(copy,type,payload);
   if(!result?.ok)throw Error('History replay failed');
  }
  const projection=x=>JSON.stringify(x.ledger.map(t=>[t.day,t.category,t.amount,t.entries]));
  if(copy.day!==s.day||copy.rng!==s.rng||projection(s)!==projection(copy)
     ||s.history.some(h=>copy.history[h.day]?.revenue!==h.revenue))throw Error('History reconciliation failed');
  // Copy just the missing dates. Preserve all original daily reports.
  const present=new Map(s.history.map(h=>[h.day,h]));
  s.history=copy.history.map(h=>present.get(h.day)??h);
 }
 for(const c of s.customers){
  if(c.monthly!=null&&Math.abs(c.annualValue-c.monthly*12)>.061){
   c.signedAnnualValue??=c.annualValue;c.annualValue=Math.round(c.monthly*1200)/100;
  }
 }
 for(const c of s.campaigns){
  if(c.status==='completed'&&c.deliveredDays==null&&s.day<HORIZON){
   c.status='active';c.originalEndDay=c.endDay;c.endDay=s.day+1;c.deliveredDays=c.duration-1;
  }
 }
 for(const m of s.messages){
  if(m.postponed&&!m.resolved&&m.choices?.length){
   m.revisitDay=Math.min(m.day+7,HORIZON-1);
   if(m.revisitDay<=s.day){m.critical=true;m.postponed=false;m.wasPostponed=true;m.archived=false;m.read=false;}
  }
 }
 if(!validate(s).ok||s.day!==original.day||s.rng!==original.rng||JSON.stringify(s.accounts)!==JSON.stringify(original.accounts))throw Error('Upgrade integrity check failed');
 return s;
}
export function executeAction(state,action){
 const s=structuredClone(state);if(stateStatus(s)!=='active')reject(409,'This official run has ended.');
 const {type,payload:p}=action;if(s.deal?.status==='active'&&!MEETING_SAFE.includes(type))reject(409,'Complete or leave the meeting first.');
 let r;if(type==='advance')r=advance(s,Math.min(p.days,HORIZON-s.day),{interrupt:true});
 else if(type==='beginDeal')r=beginDeal(s,p);
 else if(type==='dealTurn')r=dealTurn(s,p.tactic,p.concession);
 else r=act(s,type,p);
 if(!r?.ok)reject(422,r?.message||'Action rejected.');
 if(s.day>HORIZON||!validate(s).ok)reject(500,'Simulation integrity check failed; action not saved.');
 if(new TextEncoder().encode(JSON.stringify(s)).length>1000000)reject(409,'Pilot state limit reached.');
 const outcome={scoringVersion:SCORING_VERSION,message:String(r.message||'Action implemented'),actualDays:r.actualDays??null};
 // Only small, non-secret navigation hints go back with the result.
 for(const k of ['messageId','reason'])if(typeof r[k]==='string')outcome[k]=r[k].slice(0,100);
 for(const k of ['interrupted','openDeal'])if(typeof r[k]==='boolean')outcome[k]=r[k];
 return {state:s,outcome,status:stateStatus(s),metrics:publicMetrics(s)};
}
export function rankRows(rows){
 const cmp=(a,b)=>b.metrics.score-a.metrics.score||b.metrics.netCash-a.metrics.netCash;
 const assign=list=>{list.sort(cmp);let rank=0;return list.map((r,i)=>{if(!i||cmp(r,list[i-1])!==0)rank=i+1;return {...r,rank}})};
 return {final:assign(rows.filter(r=>r.status==='complete')),provisional:assign(rows.filter(r=>r.status==='active')),unranked:rows.filter(r=>!['complete','active'].includes(r.status)).map(r=>({...r,rank:null}))};
}
