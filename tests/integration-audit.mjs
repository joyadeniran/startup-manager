import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createGame,advance,act,metrics,rankings,beginDeal,dealTurn,validate} from '../dist/engine.js';
import {renderPage,renderModal} from '../dist/views.js';

const failures=[]; const notes=[]; const outcomes=[];
function record(name,fn){try{const out=fn();outcomes.push({test:name,passed:true,detail:out});return out;}catch(e){failures.push({test:name,error:e.stack||e.message});outcomes.push({test:name,passed:false,error:e.message});}}
function checkState(s){
 const m=metrics(s); for(const k of ['cash','revenue','profit','monthlyExpenses','payroll','valuation','customers','marketShare','morale','ownership','receivables','debt','assets','liabilities','equity'])assert.ok(Number.isFinite(m[k]),`${k} is not finite on day ${s.day}: ${m[k]}`);
 assert.ok(Math.abs(m.assets-m.liabilities-m.equity)<.05,`Accounting identity mismatch day ${s.day}: ${m.assets-m.liabilities-m.equity}`);
 assert.ok(m.customers>=0,'negative customers');assert.ok(m.receivables>=-.011,'negative receivables');assert.ok(m.debt>=-.011,'negative debt');
 const cap=s.capTable.reduce((a,c)=>a+c.shares,0);assert.ok(Math.abs(cap-100)<.001,`cap table=${cap}`);assert.ok(s.capTable.every(c=>c.shares>=0&&c.shares<=100),'impossible shareholder percentage');
 const rs=rankings(s,'revenue');assert.ok(rs.every(c=>c.marketShare>=0&&c.marketShare<=100),'invalid share');assert.ok(rs.reduce((a,c)=>a+c.marketShare,0)<=100.05,'market shares exceed total market');
 const v=validate(s);if(Array.isArray(v))assert.equal(v.length,0,JSON.stringify(v));else if(v&&typeof v==='object'&&'ok' in v)assert.ok(v.ok,JSON.stringify(v));
 for(const c of s.competitors){assert.ok(c.customers>=0&&Number.isFinite(c.customers),'invalid rival customer count');assert.ok(Number.isFinite(c.cash)&&Number.isFinite(c.revenue),'invalid rival economics');}
 return m;
}
function resolveInbox(s){for(const msg of [...s.messages].filter(m=>!m.resolved&&m.choices?.length)){let choices=[...msg.choices];let choice=choices.find(c=>['decline','hold','no','later','internal','mediate','gradual','transparent','negotiate','review','honest','maintain','focus','trust'].includes(c.id))||choices.at(-1);act(s,'resolveMessage',{id:msg.id,choice:choice.id});}}
function closeDeal(s,type,targetId,tactic='value',concession=8){const r=beginDeal(s,{type,targetId});if(!r.ok)return r;for(let i=0;i<12&&s.deal?.status==='active';i++)dealTurn(s,Array.isArray(tactic)?tactic[i%tactic.length]:tactic,concession);return {ok:s.deal?.status==='won',status:s.deal?.status};}
const pageNames=['inbox','calendar','company','employees','talent','products','sales','marketing','operations','finance','investors','board','intelligence','competitors','partnerships','expansion','media','achievements','career','settings'];
record('Every management page and record modal renders',()=>{
 const s=createGame({seed:2027});
 for(const page of pageNames){const html=renderPage(page,s,{financeTab:'Overview'},{});assert.ok(typeof html==='string'&&html.length>100,`${page} is empty`);assert.ok(!html.includes('NaN'),`${page} contains NaN`);}
 for(const tab of ['Overview','Profit & loss','Balance sheet','Ledger','Forecast'])assert.ok(!renderPage('finance',s,{financeTab:tab},{}).includes('NaN'),`${tab} contains NaN`);
 for(const [type,id] of [['employee',s.employees[0].id],['candidate',s.talent[0].id],['hire',s.talent[0].id],['product','new'],['product',s.products[0].id],['lead',s.leads[0].id],['campaign','new'],['competitor',s.competitors[0].id],['press','new']]){const html=renderModal(type,s,id,{});assert.ok(typeof html==='string'&&html.length>100,`${type} modal empty`);assert.ok(!html.includes('NaN'),`${type} modal contains NaN`);}
 return {pages:pageNames.length,financeTabs:5,modals:10};
});
record('Rejected spend and malformed actions preserve valid state',()=>{
 const s=createGame({seed:31,capital:60000});const before=metrics(s).cash;
 for(const [type,payload] of [['borrow',{amount:-1000}],['repay',{amount:-100}],['hire',{id:s.talent[0].id,salary:-10,equity:-5}],['buildProduct',{name:'Impossible',budget:1e12,price:99,complexity:2}],['setPrice',{id:s.products[0].id,price:-10}]]){const r=act(s,type,payload);assert.equal(r.ok,false,`${type} accepted invalid payload`);checkState(s);}
 assert.equal(metrics(s).cash,before);return 'Invalid actions neither created cash nor corrupted balances.';
});
record('Debt principal and equity transfer accounting',()=>{
 const s=createGame({seed:1,capital:1000000,cofounders:2});const b=metrics(s),r=act(s,'borrow',{amount:25000});
 if(r.ok){const m=checkState(s);assert.ok(Math.abs(m.cash-b.cash-25000)<.01);assert.ok(Math.abs(m.debt-b.debt-25000)<.01);act(s,'repay',{amount:10000});const a=checkState(s);assert.ok(Math.abs(a.debt-b.debt-15000)<.01);}
 const beforeCap=structuredClone(s.capTable),beforeCash=metrics(s).cash;closeDeal(s,'investment',s.investors?.[0]?.id||'angel',['listen','data','value','relationship','concede','data'],10);checkState(s);assert.equal(s.deal.status,'won','Seed 1 investment should close for this deterministic strategy');const investment=s.deal.originalOffer,preMoney=s.deal.originalPreMoney*.9,expectedStake=investment/(preMoney+investment)*100;assert.ok(Math.abs(s.deal.outcome.stake-expectedStake)<.00001,'Post-money stake formula is wrong');for(const holder of beforeCap)assert.ok(Math.abs(s.capTable.find(h=>h.name===holder.name).shares-holder.shares*(1-expectedStake/100))<.00001,'Existing holder diluted incorrectly');assert.ok(Math.abs(metrics(s).cash-beforeCash-investment)<.001,'Investment proceeds do not reconcile');const cap=structuredClone(s.capTable),before=metrics(s).cash,len=s.ledger.length;
 for(let i=0;i<8;i++)dealTurn(s,'concede',30);
 assert.equal(metrics(s).cash,before,'repeated deal resolution changed cash');assert.equal(s.ledger.length,len,'repeated deal resolution posted entries');assert.deepEqual(s.capTable,cap,'repeated resolution diluted again');return {loanAccepted:r.ok,dealStatus:s.deal?.status,ownership:metrics(s).ownership};
});
record('Extreme price does not create instantaneous cash',()=>{
 const s=createGame({seed:2027,capital:1000000});const before=metrics(s).cash,startingRevenue=metrics(s).revenue,p=s.products[0];const r=act(s,'setPrice',{id:p.id,price:100000});assert.equal(metrics(s).cash,before);checkState(s);
 advance(s,30,{interrupt:false});const after=checkState(s);assert.ok(after.cash-before<startingRevenue*8,'Extreme price generated implausible cash before customers could reject it');return {accepted:r.ok,customersBefore:72,customersAfter:after.customers,cashDelta:after.cash-before,revenue:after.revenue};
});

record('Monthly closed accounts include one-off management costs',()=>{
 const s=createGame({seed:2027,capital:1000000});const openingRetained=s.accounts.retained;
 act(s,'train',{id:s.employees[0].id});act(s,'infrastructure',{});act(s,'research',{});
 advance(s,30,{interrupt:false});checkState(s);const report=s.monthlyReports?.[0];assert.ok(report,'January close report missing');
 const ledgerProfit=-(s.accounts.retained-openingRetained);assert.ok(Math.abs(report.profit-ledgerProfit)<.1,`January report profit ${report.profit} differs from ledger retained profit ${ledgerProfit}`);return {reportProfit:report.profit,ledgerProfit};
});


record('Failed investment pitches cannot be rerolled on the same day',()=>{
 let rejected;
 for(let seed=1;seed<40&&!rejected;seed++){const s=createGame({seed,capital:1000000});closeDeal(s,'investment','angel','firm',0);if(s.deal?.status==='lost')rejected=s;}
 assert.ok(rejected,'Could not construct a rejected pitch fixture');const before=metrics(rejected).cash;
 assert.equal(beginDeal(rejected,{type:'investment',targetId:'angel'}).ok,false,'Failed pitch can be rerolled without time passing');assert.equal(metrics(rejected).cash,before);
 advance(rejected,21,{interrupt:false});assert.ok(beginDeal(rejected,{type:'investment',targetId:'angel'}).ok,'Investor remained unavailable after the cooldown');
 return {seed:rejected.seed,cooldownDays:21};
});
record('Day-zero rivals have economically grounded acquisition values',()=>{
 const s=createGame({seed:2027,capital:1000000});assert.ok(s.competitors.every(c=>c.valuation>=c.revenue*12),'Uninitialized rival valuation creates a cheap acquisition exploit');
 return {lowestValue:Math.min(...s.competitors.map(c=>c.valuation)),rivals:s.competitors.length};
});

function strategy(name,seed){
 const industry=name==='stress'?'E-commerce':'SaaS';const s=createGame({seed,capital:1000000,industry,difficulty:'Experienced Entrepreneur'});const initial=structuredClone(s.competitors);let turns=0,prevDay=-1;
 if(name==='growth'){for(const c of s.talent.slice(0,4))act(s,'hire',{id:c.id,salary:Math.ceil(c.salary*1.1/50)*50,equity:0});act(s,'setBudget',{key:'marketingBudget',value:5000});act(s,'buildProduct',{name:'Growth Studio',price:99,budget:25000,complexity:2});}
 if(name==='prudent')act(s,'setBudget',{key:'marketingBudget',value:700});
 if(name==='stress'){act(s,'borrow',{amount:50000});act(s,'setPrice',{id:s.products[0].id,price:100000});}
 while(s.day<1095&&turns<1500){
  if(s.day===prevDay)break;prevDay=s.day;turns++;
  resolveInbox(s);
  if(name==='stress'&&s.day>=14&&s.products[0].price>1000)act(s,'setPrice',{id:s.products[0].id,price:96});
  for(const p of s.products.filter(p=>p.progress>=100&&['development','beta'].includes(p.stage)))act(s,'launch',{id:p.id});
  if(s.day%28<7){
   const m=metrics(s);const lead=s.leads.find(l=>!['Won','Lost'].includes(l.stage));if(lead)closeDeal(s,'enterprise',lead.id,'value',name==='growth'?12:4);
   for(const e of s.employees.filter(e=>e.contractEnd-s.day<40))act(s,'renew',{id:e.id});
   if(m.cash>75000&&s.company.infrastructure<70)act(s,'infrastructure',{});
   if(m.cash>75000&&s.company.compliance<65)act(s,'compliance',{});
   if(m.cash>140000&&name!=='stress')act(s,'train',{id:s.employees[0]?.id});
   if(m.cash<60000)closeDeal(s,'investment',s.investors?.find(i=>!i.invested)?.id||'seed','value',15);
  }
  advance(s,Math.min(7,1095-s.day),{interrupt:false});checkState(s);
 }
 const m=metrics(s);const changed=s.competitors.filter((c,i)=>c.employees!==initial[i].employees||c.quality!==initial[i].quality||c.customers!==initial[i].customers||c.status!==initial[i].status).length;
 assert.ok(changed>=6,`${changed} rivals changed`);
 assert.equal(s.day,1095,`${name} failed to advance 36 months: day ${s.day}, ended ${s.ended}`);
 return {state:s,result:{strategy:name,day:s.day,cash:m.cash,revenue:m.revenue,profit:m.profit,customers:m.customers,employees:m.employees,ownership:m.ownership,changedRivals:changed,rivalStatuses:s.competitors.map(c=>`${c.name}:${c.status}`),ledgerEntries:s.ledger.length,news:s.news.length,achievements:s.achievements.length}};
}
for(const name of ['prudent','growth','stress'])record(`36-month ${name} strategy, daily accounting and market invariants`,()=>strategy(name,2027).result);
record('Identical seed and strategy reproduce the same 36-month economy',()=>{
 const a=strategy('prudent',713).state,b=strategy('prudent',713).state;
 assert.deepEqual(metrics(a),metrics(b));assert.deepEqual(a.competitors,b.competitors);assert.deepEqual(a.capTable,b.capTable);return {day:a.day,cash:metrics(a).cash};
});
record('JSON save round trip preserves deterministic continuation',()=>{
 const s=createGame({seed:333,capital:1000000});advance(s,61,{interrupt:false});const copy=JSON.parse(JSON.stringify(s));
 advance(s,31,{interrupt:false});advance(copy,31,{interrupt:false});assert.deepEqual(metrics(s),metrics(copy));assert.deepEqual(s.competitors,copy.competitors);checkState(copy);return {day:s.day};
});
const report={generatedAt:new Date().toISOString(),passed:outcomes.filter(x=>x.passed).length,failed:failures.length,outcomes,failures,notes};
fs.writeFileSync(new URL('../QA.md',import.meta.url),'# Independent integration audit\n\n'+JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
if(failures.length)process.exitCode=1;
