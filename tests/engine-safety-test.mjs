// Regression tests for v2.2.0-beta.4 engine safety fixes. Each case failed before its fix.
import assert from 'node:assert/strict';
import {createGame,advance,act,beginDeal,dealTurn,validate,metrics,INDUSTRIES,LOCATIONS} from '../dist/engine.js';
import {chiefBrief} from '../dist/onboarding.js';

const results=[];
const test=(name,fn)=>{fn();results.push(name);console.log('PASS',name)};
const negativeCash=(s,amount)=>{s.accounts.cash-=amount;s.accounts.retained+=amount;s.ledger.push({id:'test-'+s.ledger.length,day:s.day,label:'Test shock',category:'Test',amount,cashChange:-amount,entries:{cash:-amount,retained:amount}})};

test('An event about a departed employee never falls back to another employee',()=>{
 const s=createGame({seed:'evt'});
 const target=s.employees[1];
 s.messages.unshift({id:'msg-test',day:0,sender:target.name,subject:'Offer',body:'',category:'Team',read:false,archived:false,critical:true,resolved:false,choices:[{id:'go',label:'Let them go',effects:[['resign',1]]}],eventEmployeeId:target.id});
 assert.ok(act(s,'dismiss',{id:target.id}).ok);
 const before=s.employees.map(e=>e.id);
 const m=s.messages.find(x=>x.id==='msg-test');
 assert.equal(m.resolved,true,'pending decisions about a departed employee are closed');
 assert.match(m.outcome,/left/);
 act(s,'resolveMessage',{id:'msg-test',choice:'go'});
 assert.deepEqual(s.employees.map(e=>e.id),before,'nobody else resigns');
 // Defense in depth: a stale reference resolves without touching anyone.
 s.messages.unshift({id:'msg-stale',day:0,sender:'x',subject:'x',body:'',category:'Team',read:false,archived:false,critical:false,resolved:false,choices:[{id:'go',label:'Promote',effects:[['promote',1]]}],eventEmployeeId:'person-missing'});
 const salaries=s.employees.map(e=>e.salary);
 assert.ok(act(s,'resolveMessage',{id:'msg-stale',choice:'go'}).ok);
 assert.deepEqual(s.employees.map(e=>e.salary),salaries);
});

test('Board removal stays final through a later cash crisis and recovery',()=>{
 const s=createGame({seed:'board'});
 s.capTable=[{name:s.founder.name,role:'Founder',shares:40},{name:'VC',role:'Series A investor',shares:60}];
 s.company.founderOwnership=40;s.company.boardConfidence=0;s.day=89;
 advance(s,1,{interrupt:false});
 assert.equal(s.ended,true);assert.equal(s.endKind,'removed');
 negativeCash(s,1e6);
 assert.equal(advance(s,1).ok,false);
 assert.equal(s.endKind,'removed','liquidity does not overwrite removal');
 negativeCash(s,-2e6);
 assert.equal(advance(s,5).ok,false,'restored cash does not reinstate a removed CEO');
 assert.equal(s.ended,true);
});

test('A removed CEO cannot keep operating the company',()=>{
 const s=createGame({seed:'removed'});
 s.ended=true;s.endKind='removed';s.endReason='The board has removed you as CEO.';
 const cash=s.accounts.cash;
 for(const [type,p] of [['research',{}],['borrow',{amount:5000}],['hire',{id:s.talent[0].id}],['infrastructure',{}]]){
  const r=act(s,type,p);assert.equal(r.ok,false,type+' must be refused');
 }
 assert.equal(s.accounts.cash,cash);
 assert.equal(beginDeal(s,{type:'enterprise',targetId:s.leads[0].id}).ok,false);
 assert.ok(act(s,'readMessage',{id:s.messages[0].id}).ok,'reading the inbox stays available');
});

test('A liquidity crisis always has an exit: rescue round or explicit wind-down',()=>{
 const s=createGame({seed:'lock'});
 const cap=Math.floor(Math.max(0,Math.min(250000,100000+metrics(s).revenue*10)-metrics(s).debt));
 assert.ok(act(s,'borrow',{amount:cap}).ok);
 act(s,'retireProduct',{id:s.products[0].id});
 while(s.accounts.cash>300){const r=act(s,'campaign',{channel:'Search',budget:Math.max(250,Math.floor(s.accounts.cash)),duration:7});if(!r.ok)break}
 advance(s,120,{interrupt:false});
 assert.equal(s.endKind,'liquidity');
 assert.equal(act(s,'borrow',{amount:1000}).ok,false,'credit is exhausted, as before');
 const owned=s.company.founderOwnership;
 const r=act(s,'rescueRound',{});
 assert.ok(r.ok,r.message);
 assert.ok(s.accounts.cash>=0);
 assert.ok(s.company.founderOwnership<owned,'the rescue dilutes the founder');
 assert.equal(s.ended,false);
 assert.ok(validate(s).ok,validate(s).errors.join('; '));
 assert.equal(act(s,'rescueRound',{}).ok,false,'only during a crisis');
 const w=createGame({seed:'wind'});negativeCash(w,500000);advance(w,1);
 assert.equal(w.endKind,'liquidity');
 assert.ok(act(w,'windDown',{}).ok);
 assert.equal(w.endKind,'bankrupt');
 assert.equal(act(w,'rescueRound',{}).ok,false,'a wound-down company stays closed');
 assert.equal(chiefBrief(w).page,'career');
 const c=createGame({seed:'brief'});negativeCash(c,1e6);advance(c,1);
 assert.equal(chiefBrief(c).page,'finance','Mira routes a recoverable crisis to Finance');
 assert.match(chiefBrief(c).headline,/recoverable/);
 assert.equal(advance(w,1).ok,false);
});

test('A pending critical decision blocks interrupting advances until resolved or postponed',()=>{
 const s=createGame({seed:'decision'});
 s.messages.unshift({id:'msg-pending',day:0,sender:'Board',subject:'Choose',body:'',category:'Board',read:false,archived:false,critical:true,resolved:false,choices:[{id:'a',label:'A',effects:[]}],deadline:5});
 const day=s.day;
 const r=advance(s,7,{interrupt:true});
 assert.equal(r.ok,false);assert.equal(r.reason,'decision');assert.equal(s.day,day);
 assert.ok(act(s,'postponeMessage',{id:'msg-pending'}).ok);
 assert.ok(advance(s,1,{interrupt:true}).ok,'a postponed decision allows time to move');
 const t=createGame({seed:'batch'});
 t.messages.unshift({id:'msg-batch',day:0,sender:'Board',subject:'Choose',body:'',category:'Board',read:false,archived:false,critical:true,resolved:false,choices:[{id:'a',label:'A',effects:[]}],deadline:99});
 assert.ok(advance(t,3,{interrupt:false}).ok,'non-interrupting simulations are unchanged');
});

test('Management actions wait while a meeting is active; reading does not',()=>{
 const s=createGame({seed:'meeting'});
 assert.ok(beginDeal(s,{type:'enterprise',targetId:s.leads[0].id}).ok);
 const cash=s.accounts.cash;
 assert.equal(act(s,'infrastructure',{}).ok,false);
 assert.equal(act(s,'borrow',{amount:5000}).ok,false);
 assert.equal(s.accounts.cash,cash);
 assert.ok(act(s,'readMessage',{id:s.messages[0].id}).ok);
 while(s.deal.status==='active')dealTurn(s,'walk');
 assert.ok(act(s,'infrastructure',{}).ok,'after the meeting the action works');
});

test('Validation rejects damaged nested records that screens rely on',()=>{
 const cases=[
  s=>{s.talent[0]=null},
  s=>{s.messages[0].choices='oops'},
  s=>{delete s.messages[0].id},
  s=>{s.messages[0].subject={x:1}},
  s=>{s.employees[0].attributes=null},
  s=>{s.leads[0].stage='Sideways'},
  s=>{s.products[0].stage='unknown'},
  s=>{s.competitors[0].name=7},
  s=>{s.customers.push(null)},
  s=>{s.news.push('headline')},
  s=>{s.capTable[0].name=null},
  s=>{s.history.push({day:'x'})},
 ];
 for(const [i,damage] of cases.entries()){
  const s=createGame({seed:'deep'+i});damage(s);
  assert.equal(validate(s).ok,false,'case '+i+' must be rejected');
 }
});

test('Every generated career stays valid under the deeper validation',()=>{
 for(const industry of INDUSTRIES)for(const location of LOCATIONS){
  const s=createGame({industry,location,seed:2027,capital:1000000});
  advance(s,90,{interrupt:false});
  const v=validate(s);assert.ok(v.ok,industry+'/'+location+': '+v.errors.join('; '));
 }
 const long=createGame({seed:'long'});
 while(long.day<1095){const r=advance(long,30,{interrupt:false});if(!r.ok){if(long.endKind==='liquidity')act(long,'rescueRound',{});else break}}
 assert.ok(validate(long).ok,validate(long).errors.join('; '));
});

console.log(JSON.stringify({passed:results.length,status:'passed'}));
