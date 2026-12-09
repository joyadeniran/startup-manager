import assert from 'node:assert/strict';
import {createGame,act,advisorActions,validate,metrics} from '../dist/engine.js';
const fresh=()=>createGame({seed:2027,capital:180000});
let s=fresh(),m=s.messages.find(m=>m.subject==='Your first 90 days'),a=advisorActions(s,m.id).find(a=>a.key==='infrastructure'),cash=s.accounts.cash,infra=s.company.infrastructure;
assert.ok(a);assert.ok(act(s,'applyAdvice',{messageId:m.id,key:a.key}).ok);assert.equal(s.accounts.cash,cash-6000);assert.equal(s.company.infrastructure,infra+15);assert.ok(m.resolved);assert.ok(m.resolution);assert.equal(act(s,'applyAdvice',{messageId:m.id,key:a.key}).ok,false);assert.ok(validate(s).ok);
s=fresh();const product=s.products[0];product.stage='beta';product.progress=100;const notice={id:'test-launch',category:'Product',sender:'Product team',relatedId:product.id,choices:[],resolved:false};s.messages.push(notice);a=advisorActions(s,notice.id)[0];assert.equal(a.type,'launch');cash=s.accounts.cash;assert.ok(act(s,'applyAdvice',{messageId:notice.id,key:a.key}).ok);assert.equal(product.stage,'live');assert.equal(s.accounts.cash,cash-1500);assert.ok(notice.resolved);
s=fresh();const r=act(s,'requestAdvice');assert.ok(r.ok);assert.ok(s.messages.find(m=>m.id===r.messageId).advisory);assert.equal(act(s,'applyAdvice',{messageId:r.messageId,key:'invented'}).ok,false);
assert.equal(act(s,'applyAdvice',{messageId:'missing',key:'infrastructure'}).ok,false);assert.ok(validate(s).ok);
console.log('PASS: immediate spend, infrastructure, launch, advisor inbox, stale and duplicate recommendations');
