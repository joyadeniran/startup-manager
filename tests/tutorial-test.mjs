import assert from 'node:assert/strict';
import {normalizeTour,transitionTour,tutorialStep,TOUR_LENGTH,tourStore,tourLabel,SETUP_HINTS,JOIN_HINTS} from '../dist/tutorial.js';
assert.deepEqual(normalizeTour({index:-99,status:'invalid'}),{status:'new',index:0});
assert.equal(normalizeTour({index:100,status:'active'}).index,TOUR_LENGTH-1);
assert.equal(TOUR_LENGTH,7);
let s=transitionTour(null,'start');assert.equal(s.status,'active');assert.equal(s.index,0);
s=transitionTour(s,'next');assert.equal(s.index,1);s=transitionTour(s,'pause');assert.equal(tourLabel(s),'Resume quick tour');assert.equal(transitionTour(s,'next').index,1);s=transitionTour(s,'start');assert.equal(s.index,1);
while(s.status==='active')s=transitionTour(s,'next');assert.equal(s.status,'done');assert.equal(tourLabel(s),'Replay quick tour');assert.equal(transitionTour(s,'start').index,0);
const storage=new Map(),adapter={getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)};
const a=tourStore('offline','career-1',adapter);a.apply('start');a.apply('next');a.apply('pause');assert.equal(tourStore('offline','career-1',adapter).state.index,1);
assert.equal(tourStore('ranked','career-1',adapter).state.status,'new');
assert.equal(tourStore('offline','career-2',adapter).state.status,'new');
assert.equal(tourStore('offline','unavailable',{getItem(){throw Error()},setItem(){throw Error()}}).apply('start').status,'active');
for(let i=0;i<TOUR_LENGTH;i++){for(const mode of ['offline','ranked']){const step=tutorialStep(i,mode);assert.ok(step.page&&step.target&&step.text)}}
assert.equal(Object.keys(SETUP_HINTS).length,9);assert.equal(Object.keys(JOIN_HINTS).length,4);
console.log('PASS seven steps, safe navigation metadata, pause/resume/replay, isolated browser preferences and storage fallback');
