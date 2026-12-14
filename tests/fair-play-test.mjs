import assert from 'node:assert/strict';
import {act,advance,beginDeal,dealTurn,dealOdds,metrics,validate} from '../dist/engine.js';
import {newCareer,publicMetrics,executeAction,upgradeCareer,OPEN_SEASON,HORIZON,REVIEW_WINDOW,reviewReady} from '../server/league-rules.js';
const fresh=(alias='Founder',season=OPEN_SEASON)=>newCareer(season,'Example',alias);
const ok=r=>assert.equal(r.ok,true,r.message);
const msg=(s,effects=[])=>{
 const m={id:'example',day:s.day,critical:true,sender:'Sales',subject:'Decision',body:'',choices:[{id:'go',label:'Go',effects}],eventEmployeeId:s.employees[0].id,deadline:s.day+35};
 s.messages.unshift(m);return m;
};
const response={id:'example',choice:'go'};
const change=(s,type,payload)=>executeAction(s,{type,payload}).state;
const pitch=s=>{
 ok(beginDeal(s,{type:'investment',targetId:'seed'}));
 const before=metrics(s);
 for(const t of ['listen','data','value','relationship','firm','observe']){
  ok(dealTurn(s,t));
  assert.ok(s.deal.probability<=95);
  if(s.deal.status==='active')assert.equal(s.deal.probability,dealOdds(s,s.deal).percent);
 }
 if(s.deal.won){
  assert.equal(s.accounts.cash,before.cash+350000);
  assert.ok(Math.abs(metrics(s).ownership-(100-s.deal.outcome.stake))<1e-8);
 }
 return s;
};
{
 let winner;
 for(let i=0;i<12&&!winner;i++){
  const season={...OPEN_SEASON,seed:i},s=pitch(fresh('Name',season));
  if(!s.deal.won)continue;
  const other=pitch(fresh(s.investors.find(x=>x.id==='seed').name,season));
  assert.deepEqual(publicMetrics(s),publicMetrics(other));winner=s;
 }
 assert.ok(winner);
 const s=fresh();ok(beginDeal(s,{type:'investment',targetId:'seed'}));
 s.company.compliance=100;s.deal.confidence=97;s.deal.prepared=10;
 ok(dealTurn(s,'break'));assert.equal(s.deal.probability,95);
 s.company.compliance=10;assert.equal(dealOdds(s,s.deal).percent,0);
}
{
 const s=fresh('Harbour Rescue Partners');
 ok(act(s,'setBudget',{key:'marketingBudget',value:1000000}));
 ok(advance(s,20,{interrupt:false}));assert.equal(s.endKind,'liquidity');
 const a=structuredClone(s);
 ok(act(a,'setBudget',{key:'marketingBudget',value:10}));
 for(const p of [s,a]){ok(act(p,'rescueRound'));assert.ok(metrics(p).ownership<100);assert.ok(validate(p).ok);}
 assert.equal(a.stats.raised,s.stats.raised);assert.equal(a.accounts.cash,s.accounts.cash);
}
{
 const s=fresh(),m=msg(s);
 ok(act(s,'dismiss',{id:m.eventEmployeeId}));assert.ok(!m.resolved);
 ok(act(s,'postponeMessage',response));assert.equal(m.deadline,35);
 ok(act(s,'archiveMessage',response));ok(advance(s,30));
 assert.equal(s.day,7);assert.ok(m.critical&&!m.archived&&!m.postponed);
 assert.ok(!advance(s,1).ok&&!act(s,'postponeMessage',response).ok);
 ok(act(s,'resolveMessage',response));ok(advance(s,1));
 const late=fresh();late.day=HORIZON-7;msg(late);assert.ok(!act(late,'postponeMessage',response).ok);
 assert.ok(!advance(late,7).ok);
}
{
 const s=fresh(),p=s.products[0];p.price=237;
 const m=msg(s,[['price',.05]]);
 const copy=structuredClone(s);assert.ok(!act(s,'resolveMessage',response).ok);assert.deepEqual(s,copy);
 p.price=79;const count=p.customers;ok(act(s,'resolveMessage',response));assert.ok(p.customers<count);
 assert.ok(!act(s,'setPrice',{id:p.id,price:79}).ok);
 assert.ok(m.resolved);
 const t=fresh();ok(act(t,'setPrice',{id:t.products[0].id,price:82.95}));
 msg(t,[['price',-.05]]);assert.ok(!act(t,'resolveMessage',response).ok);
}
{
 const s=fresh();ok(beginDeal(s,{type:'partnership',targetId:'technology'}));
 ok(dealTurn(s,'concede',30));assert.equal(s.deal.offer,20800);
 const t=fresh();t.accounts.cash=16000;ok(beginDeal(t,{type:'partnership',targetId:'technology'}));
 const old=structuredClone(t);assert.ok(!dealTurn(t,'concede',10).ok);assert.deepEqual(t,old);
}
{
 for(const duration of [7,30]){
  const s=fresh();ok(act(s,'campaign',{channel:'Search',duration,budget:30000}));
  ok(advance(s,duration-1,{interrupt:false}));const c=s.campaigns[0],prior=c.acquired;
  assert.equal(c.status,'active');ok(advance(s,1,{interrupt:false}));assert.equal(c.status,'completed');
  assert.ok(c.acquired>prior);assert.equal(c.deliveredDays,duration);
  delete c.deliveredDays;const credited=upgradeCareer(OPEN_SEASON,s);
  assert.equal(credited.campaigns[0].status,'active');ok(advance(credited,1,{interrupt:false}));
  assert.equal(upgradeCareer(OPEN_SEASON,credited).campaigns[0].status,'completed');
 }
 const s=fresh();s.customers.push({monthly:6000,annualValue:72000,status:'active'});
 msg(s,[['customerDiscount',.1]]);ok(act(s,'resolveMessage',response));
 assert.equal(s.customers[0].annualValue,64800);assert.equal(s.customers[0].signedAnnualValue,72000);
 const t=fresh();for(let i=0;i<6&&t.research.quality<100;i++)ok(act(t,'research'));
 const old=structuredClone(t);assert.ok(!act(t,'research').ok);assert.deepEqual(t,old);
}
{
 const s=fresh('Name',{...OPEN_SEASON,id:'later'});const m=metrics(s);
 assert.equal(beginDeal(s,{type:'enterprise',targetId:s.leads[2].id}).ok,false);
 s.customers.push({monthly:30000,status:'active',paymentTerms:60});
 assert.equal(metrics(s).valuationRevenue,m.revenue);
 ok(advance(s,1,{interrupt:false}));assert.ok(metrics(s).valuationRevenue<metrics(s).revenue/2);
 const a=fresh(),b=fresh();ok(advance(a,7));for(let i=0;i<7;i++)ok(advance(b,1));
 assert.deepEqual(a,b);
 const legacy=structuredClone(a);legacy.history=[legacy.history[0],legacy.history[7]];
 const log=()=>[{revision:1,request:JSON.stringify(['advance',{days:7},0])}];
 const fixed=upgradeCareer(OPEN_SEASON,legacy,log);
 assert.deepEqual(fixed,a);assert.deepEqual(upgradeCareer(OPEN_SEASON,fixed),fixed);
 legacy.rng++;assert.throws(()=>upgradeCareer(OPEN_SEASON,legacy,log));
 assert.ok(!reviewReady(OPEN_SEASON,OPEN_SEASON.endsAt+REVIEW_WINDOW-1));
 assert.ok(reviewReady(OPEN_SEASON,OPEN_SEASON.endsAt+REVIEW_WINDOW));
}
console.log('PASS equity, rescue capital, odds, reminders, pricing, partnership, campaigns, discounts, research, calendar, scoring versions, migration and review');
