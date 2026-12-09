import assert from 'node:assert/strict';
import {setSceneStatus} from '../dist/scene-status.js';
for(const kind of ['title','campus','workspace','deal','hq','no-label']){
 const canvas={isConnected:true},label={textContent:'',contains:()=>false},host={dataset:{},canvas,querySelector:()=>kind==='hq'?label:null,parentElement:{querySelector:()=>kind==='no-label'?null:label}};
 Object.defineProperty(host,'textContent',{set(){canvas.isConnected=false;throw Error('Scene host was overwritten')}});
 setSceneStatus(host,'Preparing world…');assert.equal(host.dataset.sceneState,'loading');assert.ok(canvas.isConnected);
 setSceneStatus(host,'3D · Live','ready');assert.equal(host.dataset.sceneState,'ready');assert.ok(canvas.isConnected);
 if(kind!=='no-label')assert.equal(label.textContent,'3D · Live');
}
console.log('PASS: six scene-host shapes preserve canvas through loading and ready');
