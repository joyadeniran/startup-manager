import assert from 'node:assert/strict';
import './fair-play-test.mjs';
import {newCareer,publicMetrics,parseAction,executeAction,rankRows,HORIZON} from '../server/league-rules.js';
import {validate} from '../dist/engine.js';
const season={seed:202701};const a=newCareer(season,'Alpha','Ada'),b=newCareer(season,'Beta','Ben');
assert.deepEqual(publicMetrics(a),publicMetrics(b));assert.deepEqual(a.talent,b.talent);
const action=(type,payload={},revision=0)=>parseAction({type,payload,expectedRevision:revision,idempotencyKey:crypto.randomUUID()});
assert.throws(()=>action('advance',{days:91}));assert.throws(()=>action('advance',{days:1.5}));assert.throws(()=>action('setBudget',{key:'marketing',value:-100}));assert.throws(()=>action('restart',{}));assert.throws(()=>action('hire',{id:a.talent[0].id,salary:1000,equity:0,state:a}));
const infra=executeAction(a,action('infrastructure'));assert.equal(infra.metrics.cash,publicMetrics(a).cash-6000);assert.equal(a.company.infrastructure,68);assert.ok(validate(infra.state).ok);
const next=executeAction(b,action('advance',{days:1}));assert.equal(next.state.day,1);assert.equal(b.day,0);
const d=executeAction(a,action('beginDeal',{type:'enterprise',targetId:a.leads[0].id}));assert.equal(d.state.deal.status,'active');assert.throws(()=>executeAction(d.state,action('advance',{days:7})));
const walk=executeAction(d.state,action('dealTurn',{tactic:'walk',concession:0}));assert.equal(walk.state.deal.status,'walked');
let end=newCareer(season,'Finish','C');end.day=HORIZON-1;end.messages.forEach(m=>m.critical=false);const final=executeAction(end,action('advance',{days:7}));assert.equal(final.state.day,HORIZON);assert.notEqual(final.status,'active');assert.throws(()=>executeAction(final.state,action('infrastructure')));
const rows=rankRows([{status:'complete',metrics:{score:300,netCash:20}},{status:'complete',metrics:{score:300,netCash:20}},{status:'complete',metrics:{score:200,netCash:40}},{status:'active',metrics:{score:500,netCash:0}}]);assert.deepEqual(rows.final.map(r=>r.rank),[1,1,3]);assert.equal(rows.provisional[0].rank,1);
// Parity with solo play (Dec 2026): every solo management action has a canonical ranked form.
import('../dist/ranked-actions.js').then(async({canonicalAction,validPayload,SCHEMAS})=>{
 const fresh=()=>newCareer(season,'Parity','P');
 // Solo screens send dataset strings and aliases; the canonical form passes the server schema.
 const s0=fresh(),c=s0.talent[0];
 for(const [type,payload] of [['hire',{id:c.id,salary:String(c.salary),equity:'2'}],['expand',{value:'Nairobi'}],['boardStrategy',{value:'Aggressive growth'}],['upgradeFacility',{id:'sales'}],['press',{style:'transparent',response:'We ship.'}],['beginDeal',{type:'investment',id:'seed'}],['applyAdvice',{key:'x'}],['advance',{days:'30'}],['dealTurn',{tactic:'listen'}]]){const r=canonicalAction(type,payload,s0);assert.ok(validPayload(r.type,r.payload),type+' '+JSON.stringify(r.payload));parseAction({...r,expectedRevision:0,idempotencyKey:crypto.randomUUID()})}
 assert.equal(canonicalAction('scenario',{},s0),null);assert.equal(canonicalAction('restart',{},s0),null);assert.ok(!('readMessage' in SCHEMAS));
 // Postponing a decision releases the clock, as in solo play (previously blocked by a server-only check).
 const p=fresh();const m=p.messages.find(m=>m.critical&&m.choices?.length&&!m.resolved)||(()=>{const x={id:'msg-test',sender:'Board',subject:'Decide',body:'Decide',category:'Board',critical:true,choices:[{id:'a',label:'A',effects:[]}],day:0};p.messages.push(x);return x})();
 assert.throws(()=>executeAction(p,action('advance',{days:7})));const later=executeAction(p,action('postponeMessage',{id:m.id}));const moved=executeAction(later.state,action('advance',{days:7}));assert.ok(moved.state.day>0);
 // A month or next-event step stops at a fresh decision and reports where, like solo Continue.
 const run=executeAction(fresh(),action('advance',{days:30}));assert.ok(run.state.day>=1&&run.state.day<=30);assert.equal(typeof run.outcome.interrupted,'boolean');if(run.outcome.reason==='decision')assert.ok(run.state.messages.some(x=>x.id===run.outcome.messageId));
 // A cash crisis pauses the company but does not eliminate it before day 90 (published rules, section 6).
 const {act:engineAct,advance:engineAdvance}=await import('../dist/engine.js');const crisis=fresh();crisis.messages.forEach(m=>{m.critical=false});for(const t of [...crisis.talent].slice(0,4))engineAct(crisis,'hire',{id:t.id,salary:100000,equity:0});for(let i=0;i<60&&crisis.endKind!=='liquidity';i++){engineAdvance(crisis,1,{interrupt:false})}assert.ok(validate(crisis).ok);assert.throws(()=>executeAction(crisis,action('advance',{days:1})));
 assert.equal(crisis.endKind,'liquidity');const {stateStatus}=await import('../server/league-rules.js');assert.equal(stateStatus(crisis),'active');
 const rescued=executeAction(crisis,action('rescueRound'));assert.ok(rescued.state.accounts.cash>=0);assert.equal(rescued.status,'active');
 const closed=executeAction(crisis,action('windDown'));assert.equal(closed.status,'eliminated');
 // Advice and archiving stay open during a meeting; spending does not.
 const meet=executeAction(fresh(),action('beginDeal',{type:'enterprise',targetId:fresh().leads[0].id})).state;
 executeAction(meet,action('requestAdvice'));assert.throws(()=>executeAction(meet,action('research')));
 console.log('PASS ranked parity: canonical solo payloads, postpone, month and event steps, recoverable cash crisis, meeting-safe advice');
});
console.log('PASS fixed scenario, command validation, immutable inputs, deal isolation, horizon and tied ranks');
