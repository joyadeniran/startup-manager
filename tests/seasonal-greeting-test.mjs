import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {greetingFor,greetOnce,CHRISTMAS} from '../dist/seasonal-greeting.js';
const at=s=>Date.parse(s+'+01:00');
// Lagos dates, right at the edges.
for(const [when,due] of [['2026-12-24T23:59:59',false],['2026-12-25T00:00:00',true],['2026-12-26T23:59:59',true],['2026-12-27T00:00:00',false],['2026-11-25T12:00:00',false],['2027-12-25T09:00:00',true]])assert.equal(!!greetingFor(at(when)),due,when);
assert.notEqual(greetingFor(at('2026-12-25T09:00:00')).id,greetingFor(at('2027-12-25T09:00:00')).id);
assert.ok(CHRISTMAS.length<110&&!/[\u2013\u2014]/.test(CHRISTMAS));
const setup=(when,extra={})=>{
 const data=new Map(),shown=[];let tick=null,stopped=0,open=false,now=at(when);
 const o={store:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)},show:t=>shown.push(t),ready:()=>open,clock:()=>now,timer:f=>{tick=f;return 1},stop:()=>{stopped++},...extra};
 return {o,data,shown,start:()=>greetOnce(o),tick:()=>tick(),set:v=>{open=v},time:v=>{now=at(v)},get stopped(){return stopped},get armed(){return !!tick}};
};
// Waits while a dialog, tour or title screen is open, then shows once and stops.
let t=setup('2026-12-25T09:00:00');t.start();t.tick();t.tick();assert.equal(t.shown.length,0);t.set(true);t.tick();assert.deepEqual(t.shown,[CHRISTMAS]);assert.equal(t.stopped,1);
// Not again on the same device, today or tomorrow.
const again=setup('2026-12-26T09:00:00',{store:t.o.store});again.set(true);assert.equal(again.start(),null);assert.equal(again.armed,false);
// Any other day: no timer at all. A tab left open past the 26th stays quiet.
const off=setup('2026-12-20T09:00:00');off.start();assert.equal(off.armed,false);
const late=setup('2026-12-26T23:59:00');late.start();late.set(true);late.time('2026-12-27T00:01:00');late.tick();assert.equal(late.shown.length,0);assert.equal(late.stopped,1);
// Blocked storage must not break the game: it shows once per visit.
const blocked=setup('2026-12-25T09:00:00',{store:{getItem(){throw Error('blocked')},setItem(){throw Error('blocked')}}});blocked.set(true);blocked.start();blocked.tick();assert.equal(blocked.shown.length,1);assert.equal(blocked.stopped,1);
// Display only: no engine, network, save or telemetry access.
const src=readFileSync(new URL('../dist/seasonal-greeting.js',import.meta.url),'utf8');assert.ok(!/\bimport\b|fetch\(|act\(|telemetry/.test(src));
console.log('PASS Christmas greeting: right days, once per device, waits its turn, display only');
