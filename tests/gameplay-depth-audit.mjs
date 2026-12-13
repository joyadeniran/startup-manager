// Broad reproducible synthetic coverage. Not a production load test or a win-rate forecast.
// All state is disposable; no network calls, real player records, secrets or deployment.
import assert from 'node:assert/strict';
import {createGame,act,metrics,advance,beginDeal,dealTurn,validate,EVENTS,advisorActions} from '../dist/engine.js';
import {SCHEMAS,DEAL_TYPES,TACTICS} from '../dist/ranked-actions.js';
import {executeAction,parseAction} from '../server/league-rules.js';
const fresh=seed=>createGame({seed,capital:2000000});
const check=s=>assert.deepEqual(validate(s),{ok:true,errors:[]});
const team=s=>{for(const c of [...s.talent].slice(0,4))assert.ok(act(s,'hire',{id:c.id,salary:100000,equity:0}).ok)};
let deals=0,events=0,duplicates=0;
for(const type of DEAL_TYPES)for(let seed=1;seed<=12;seed++){
 const base=fresh(seed),ids=type==='enterprise'?base.leads.slice(0,3).map(x=>x.id):type==='investment'?['angel','seed']:type==='partnership'?base.partners.map(x=>x.id):base.competitors.slice(0,2).map(x=>x.id);
 for(const targetId of ids)for(const tactic of TACTICS){
  const s=fresh(seed);if(type==='acquisition')team(s);
  assert.ok(beginDeal(s,{type,targetId}).ok,type+' '+targetId);
  const seq=tactic==='walk'?['walk']:['break','delegate'].includes(tactic)?[tactic,'listen','data','value','relationship','firm','observe']:Array(6).fill(tactic);
  for(const t of seq){if(s.deal.status!=='active')break;assert.ok(dealTurn(s,t,t==='concede'?10:0).ok);check(s)}
  assert.notEqual(s.deal.status,'active');const before=JSON.stringify(s);assert.equal(dealTurn(s,'data').ok,false);assert.equal(JSON.stringify(s),before);deals++;duplicates++;
 }
}
for(const event of EVENTS)for(const choice of event.choices){
 const s=fresh(7);for(const [id,name,monthly] of [['audit-c1','Small',500],['audit-c2','Large',5000]])s.customers.push({id,name,contact:name,industry:'SaaS',monthly,annualValue:monthly*12,paymentTerms:30,satisfaction:72,status:'active',joined:0,renewalDay:365});
 assert.ok(act(s,'borrow',{amount:10000}).ok);
 const message={id:'audit-message',sender:'Audit fixture',subject:event.title,body:event.body,category:event.category,day:s.day,critical:event.severity>=2,choices:structuredClone(event.choices),eventId:'audit-event',eventEmployeeId:s.employees[0].id,eventRivalId:s.competitors[0].id,deadline:35};
 s.messages.push(message);s.events.push({id:'audit-event',templateId:event.id,day:s.day,severity:event.severity,resolved:false});
 assert.ok(act(s,'resolveMessage',{id:message.id,choice:choice.id}).ok,event.id+' '+choice.id);check(s);
 const before=JSON.stringify(s);assert.equal(act(s,'resolveMessage',{id:message.id,choice:choice.id}).ok,false);assert.equal(JSON.stringify(s),before);events++;duplicates++;
}
const msg=s=>{const m={id:'audit-msg',subject:'Audit fixture',sender:'Audit',body:'Audit',category:'Team',day:s.day,critical:true,choices:[{id:'yes',label:'Confirm',effects:[['morale',1]]}],deadline:s.day+14};s.messages.push(m);return m.id};
const fixtures={
 hire:s=>({id:s.talent[0].id,salary:100000,equity:2}),scout:s=>({id:s.talent[0].id}),train:s=>({id:s.employees.find(e=>e.skill<e.potential).id}),dismiss:s=>({id:s.employees[0].id}),promote:s=>({id:s.employees[0].id}),promise:s=>({id:s.employees[0].id}),renew:s=>{s.employees[0].contractEnd=s.day+45;return {id:s.employees[0].id}},assign:s=>({id:s.employees[0].id,department:'Sales'}),
 improveProduct:s=>({id:s.products[0].id}),launch:s=>{assert.ok(act(s,'buildProduct',{name:'Audit beta',price:s.products[0].price,budget:12000,complexity:1}).ok);const p=s.products.at(-1);p.progress=100;p.stage='beta';return {id:p.id}},retireProduct:s=>({id:s.products[0].id}),setPrice:s=>({id:s.products[0].id,price:s.products[0].price+1}),buildProduct:s=>({name:'New product',price:s.products[0].price,budget:12000,complexity:1}),
 campaign:s=>({channel:'Search advertising',budget:1000,duration:7}),setBudget:s=>({key:'marketing',value:1000}),advanceLead:s=>({id:s.leads.find(l=>!['Negotiation','Won','Lost'].includes(l.stage)).id}),infrastructure:s=>({}),compliance:s=>({}),research:s=>({}),upgradeFacility:s=>({facility:'engineering'}),boardStrategy:s=>({strategy:'Product leadership'}),borrow:s=>({amount:1000}),repay:s=>{assert.ok(act(s,'borrow',{amount:10000}).ok);return {amount:500}},dividend:s=>{s.products[0].customers=1000;s.marketSize=100000;assert.ok(advance(s,1,{interrupt:false}).ok);return {amount:1}},
 expand:s=>{team(s);return {location:'Nairobi'}},partnership:s=>({id:'distribution'}),acquire:s=>{team(s);return {id:s.competitors[0].id}},press:s=>({style:'Transparent',response:'We are improving delivery.'}),rescueRound:s=>({}),windDown:s=>({}),resolveMessage:s=>({id:msg(s),choice:'yes'}),postponeMessage:s=>({id:msg(s)}),archiveMessage:s=>({id:s.messages[0].id}),requestAdvice:s=>({}),applyAdvice:s=>({messageId:null,key:advisorActions(s)[0].key}),advance:s=>({days:1}),beginDeal:s=>({type:'enterprise',targetId:s.leads[0].id}),dealTurn:s=>{assert.ok(beginDeal(s,{type:'enterprise',targetId:s.leads[0].id}).ok);return {tactic:'listen',concession:0}}
};
assert.deepEqual(Object.keys(fixtures).sort(),Object.keys(SCHEMAS).sort());
let parity=0;
for(const type of Object.keys(SCHEMAS)){
 let s=fresh(7);
 if(type==='rescueRound'||type==='windDown'){s=createGame({seed:4,capital:5000,difficulty:'Survival Mode'});for(let i=0;i<80&&s.endKind!=='liquidity';i++)advance(s,1,{interrupt:false});assert.equal(s.endKind,'liquidity')}
 const p=fixtures[type](s),before=structuredClone(s);
 const cmd=parseAction({type,payload:p,expectedRevision:0,idempotencyKey:'00000000-0000-4000-8000-000000000001'});
 const ranked=executeAction(s,cmd),local=structuredClone(s),r=type==='beginDeal'?beginDeal(local,p):type==='dealTurn'?dealTurn(local,p.tactic,p.concession):type==='advance'?advance(local,p.days,{interrupt:true}):act(local,type,p);
 assert.ok(r.ok,type);assert.deepEqual(ranked.state,local,type);assert.deepEqual(s,before,type+' input mutated');check(ranked.state);parity++;
}
console.log(JSON.stringify({deals,eventChoices:events,duplicateGuards:duplicates,rankedSoloParity:parity,status:'passed'}));
