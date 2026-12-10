// Owner decision, 11 December 2026: founders choose how much equity to offer a hire.
// The game cautions when a grant or the total employee pool is high, but does not block it.
import assert from 'node:assert/strict';
import {createGame,act,validate,equityCaution,EQUITY_OFFER_LIMIT} from '../dist/engine.js';

const test=(name,fn)=>{fn();console.log('PASS',name)};
const employeePool=s=>s.capTable.filter(h=>h.role==='Employee equity').reduce((a,h)=>a+h.shares,0);
const ownership=s=>s.capTable.reduce((a,h)=>a+h.shares,0);

test('A founder can offer more than the old 5% limit, up to the stated ceiling',()=>{
  const s=createGame({seed:11}),c=s.talent[0];
  assert.equal(EQUITY_OFFER_LIMIT,25);
  const r=act(s,'hire',{id:c.id,salary:c.salary,equity:12});
  assert.equal(r.ok,true,r.message);
  assert(Math.abs(employeePool(s)-12)<1e-9);
  assert(Math.abs(ownership(s)-100)<1e-6,'cap table must still total 100%');
  assert.deepEqual(validate(s).errors??[],[]);
});

test('Offers above the ceiling or below zero are refused with a clear message',()=>{
  const s=createGame({seed:12}),c=s.talent[0];
  for(const equity of [25.5,-1,Number.NaN]){const r=act(s,'hire',{id:c.id,salary:c.salary,equity});assert.equal(r.ok,false);assert.match(r.message,/25%/);}
  assert.equal(employeePool(s),0);
});

test('More equity still lowers the salary a candidate will accept',()=>{
  const a=createGame({seed:13}),b=createGame({seed:13}),ca=a.talent[0],cb=b.talent[0];
  const low=Math.max(500,Math.round(ca.expectedSalary*(.96-a.founder.attributes.negotiation*.004))-500);
  assert.equal(act(a,'hire',{id:ca.id,salary:low,equity:0}).ok,false);
  assert.equal(act(b,'hire',{id:cb.id,salary:low,equity:10}).ok,true);
});

test('No caution for an ordinary grant',()=>{
  const s=createGame({seed:14});
  assert.equal(equityCaution(s,0),null);
  assert.equal(equityCaution(s,1.5),null);
});

test('Caution for a grant above what three in four startups give their first hire',()=>{
  const c=equityCaution(createGame({seed:15}),6);
  assert.equal(c.level,'high');
  assert.match(c.text,/first hire/);
});

test('Stronger caution at co-founder level',()=>{
  const c=equityCaution(createGame({seed:16}),10);
  assert.equal(c.level,'very-high');
  assert.match(c.text,/co-founder/);
});

test('Caution when the whole employee pool would pass 20%',()=>{
  const s=createGame({seed:17});
  for(const c of s.talent.slice(0,5))assert.equal(act(s,'hire',{id:c.id,salary:c.salary,equity:4}).ok,true);
  const c=equityCaution(s,3);
  assert(c,'expected a caution');
  assert.match(c.text,/team/);
  assert(c.poolAfter>20);
});
