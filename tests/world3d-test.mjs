// CPU-only scene regression: use the actual Three.js math and procedural meshes,
// but replace GPU rendering and canvas painting. This is not a pixel or WebGL test.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {campusProfile,districtProfile} from '../dist/world-state.js';

const source = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const vendor = source('../dist/vendor/three.min.js');
const core = source('../dist/world3d-core.js');
const exports = {};
new Function('exports','module','console',vendor)(exports,{exports},console);
const THREE = exports;
let frames=0, meshes=0, disposed=false, people=[];
THREE.WebGLRenderer = class {
  constructor(){this.shadowMap={}}
  setSize(w,h){assert.ok(w>0&&h>0,'positive viewport')}
  setRenderTarget(t){this.target=t}
  render(scene,camera){
    scene.updateMatrixWorld(true);
    camera.updateMatrixWorld(true);
    scene.traverse(o=>{
      if(o.isMesh&&o.visible){
        meshes++;
        assert.ok(o.matrixWorld.elements.every(Number.isFinite),'finite transform');
      }
    });
    if(this.target){
      frames++;
      people=scene.children.filter(o=>o.name.startsWith('crew')&&o.visible)
        .map(o=>o.userData.personId).filter(Boolean);
    }
  }
  dispose(){disposed=true}
};
const gradient={addColorStop(){}};
const ctx=new Proxy({
  measureText(t){return {width:String(t).length*100}},
  createLinearGradient(){return gradient},
  createRadialGradient(){return gradient},
  createPattern(){return {}},
  getImageData(){return {data:new Uint8Array(4)}}
},{get:(o,k)=>k in o?o[k]:(()=>{})});
const canvas=()=>({width:1,height:1,clientWidth:960,clientHeight:540,getContext:()=>ctx});
const cnv=canvas();
const createWorld=new Function('globalThis','document','devicePixelRatio','innerWidth','console','campusProfile','districtProfile',
  core.replace(/^import[^\n]+\n/gm,'').replace(/^export /gm,'')+'\nreturn createWorld;'
)({THREE},{createElement:canvas},1,960,console,campusProfile,districtProfile);

const world=createWorld(cnv,{company:'Test Co',mode:'overview',preview:true});
try{
  const cases=[
    ['title',960,540,true],['overview',1280,720,false],
    ['talent',1280,720,false],['deal',1280,720,false],
    ['market',1280,720,false],['overview',390,844,false],
    ['deal',844,390,false]
  ];
  for(const [mode,w,h,preview] of cases){
    cnv.clientWidth=w;cnv.clientHeight=h;
    world.setOptions({
      mode,preview,company:'Test Co',
      staff:[{id:'staff-1',avatar:1},{id:'staff-2',avatar:2}],
      candidate:{id:'candidate-1',avatar:3},
      founderAvatar:0,counterpartyAvatar:4,teamAvatar:1,advisorAvatar:2,
      cinematic:mode==='deal',eco:w<500
    });
    world.resize();
    const shot=world.shotFor(mode,1,.1,.02);
    assert.ok(shot.every(Number.isFinite),'finite camera');
    world.draw(2,shot,false,false);
    const projected=world.project([0,0,0]);
    assert.ok(Number.isFinite(projected.x)&&Number.isFinite(projected.y),'finite projection');
    world.pick(w/2,h/2);
    assert.deepEqual(world.size,[w,h]);
    if(mode==='talent')assert.ok(people.includes('candidate-1'),'live candidate visible');
    if(mode==='overview'&&!preview){
      assert.ok(people.includes('staff-1'),'live staff visible');
      assert.ok(!people.includes('candidate-1'),'candidate does not leak into HQ');
    }
  }
  world.setOptions({mode:'overview',location:'Nairobi',employees:16,facilities:{engineering:2,sales:2,operations:2,boardroom:2}});
  assert.equal(world.profile.tier,2);assert.equal(world.profile.extraFloors,2);assert.equal(world.district.name,'Nairobi');world.draw(3,world.shotFor('tower'),false,false);
  world.setOptions({location:'Dubai',employees:55,facilities:{engineering:5,sales:5,operations:5,boardroom:5}});
  assert.equal(world.profile.tier,4);assert.equal(world.profile.floors,9);assert.equal(world.district.name,'Dubai');world.draw(4,world.shotFor('district'),false,false);
  world.setOptions({location:'Lagos',employees:2,facilities:{engineering:1,sales:1,operations:1,boardroom:1}});
  assert.equal(world.profile.tier,0);assert.equal(world.district.name,'Lagos');world.draw(5,world.shotFor('overview'),false,false);
}finally{world.destroy()}
assert.equal(frames,10);
assert.ok(meshes>0);
assert.ok(disposed,'renderer disposed');
console.log('PASS: '+frames+' scene cases; '+meshes+' mesh observations; Three.js r'+world.revision);
