import {mountCampus,mountBoardroom} from './scenes.js?v=1.2.0';
import {setSceneStatus} from './scene-status.js?v=2.1.1';

// One renderer, one WebGL context. The app may rebuild its DOM after every
// turn, but the geometry and camera survive those rebuilds.
let world=null,surface=null,loading=null,previousShot=null,owner=null,failed=false,lastGraphics=null,worldTime=0,autoEco=false,cameraState=null;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
function releaseWorld(){if(world){world.destroy();world=null;}surface?.remove();surface=null;previousShot=null;cameraState=null;worldTime=0;}
export function mountImmersive(canvas,initial={}){
 if(!canvas)return {destroy(){},setFocus(){},zoom(){}};
 let opts={...initial},alive=true,raf=0,observer=null,intersection=null,cleanup=[],fallback=null;
 let mode=opts.mode||'overview',zoom=1,orbit=0,tilt=0,last=0,shot=null,dirty=true,slow=0,drag=null,active=false,visible=true,frames=0,fpsSamples=0,fpsSeconds=0;
 const pointers=new Map();let pinch=null;
 if(cameraState?.mode===mode){({zoom,orbit,tilt}=cameraState)}
 const prefers=window.matchMedia?.('(prefers-reduced-motion: reduce)');
 const still=()=>!!opts.reduceMotion||!!prefers?.matches;
 const host=canvas.parentElement;
 const stackedLayout=()=>!!host?.closest('.world-screen')&&!!window.matchMedia?.('(max-width: 850px) and (orientation: portrait)').matches;
 const setStatus=(message,state='loading')=>setSceneStatus(host,message,state);
 const pins=()=>Array.from(host?.querySelectorAll('[data-world-point],[data-world-role]')||[]);
 const showFallback=()=>{
   if(!alive||fallback)return;
   active=false;cancelAnimationFrame(raf);raf=0;
   observer?.disconnect();observer=null;intersection?.disconnect();intersection=null;
   cleanup.splice(0).forEach(fn=>fn());
   if(surface?.parentElement===host)surface.replaceWith(canvas);
   if(!canvas.isConnected)return;
   setStatus('2D · Compatibility mode','fallback');
   canvas.dataset.renderer='2d';
   document.documentElement.dataset.renderer='2d';
 // One effective motion preference for every renderer: game setting or OS setting (F09).
 fallback=(mode==='deal'?mountBoardroom:mountCampus)(canvas,{...opts,reduceMotion:still(),interactive:opts.interactive!==false});
 if(prefers?.addEventListener){const sync=()=>fallback?.update?.({reduceMotion:still()});prefers.addEventListener('change',sync);cleanup.push(()=>prefers.removeEventListener('change',sync));}
   if(mode!=='overview'&&mode!=='deal'&&mode!=='title')fallback?.setFocus?.(mode);
   for(const p of pins()){p.hidden=!!p.dataset.worldRole;p.style.left='';p.style.top='';p.classList.add('world-pin-fallback')}
 };
 const on=(el,type,fn,options)=>{el.addEventListener(type,fn,options);cleanup.push(()=>el.removeEventListener(type,fn,options))};
 function request(){if(alive&&active&&visible&&!raf&&!document.hidden)raf=requestAnimationFrame(draw)}
 function draw(now){
   raf=0;if(!alive||!active||!visible||document.hidden)return;
   const elapsed=last?Math.max(0,(now-last)/1000):0;const fps=opts.renderQuality==='low'?24:opts.renderQuality==='medium'?30:60;if(last&&elapsed<1/fps-.003&&!dirty){request();return}const dt=Math.min(.05,elapsed);last=now;
   if(!still())worldTime+=dt;
   try{
     const target=world.shotFor(mode,zoom,orbit,tilt);
     shot=(!shot||still())?target:shot.map((v,i)=>v+(target[i]-v)*(1-Math.exp(-7*Math.max(dt,.016))));
     const moving=shot.some((v,i)=>Math.abs(v-target[i])>.001);
     if(dirty||moving||!still()){
       world.draw(worldTime,shot,!!opts.celebrate,opts.status==='won');
       frames++;if(frames===1)setStatus('3D · '+(opts.renderQuality||'high'),'ready');surface.dataset.graphics=opts.renderQuality||'high';surface.dataset.renderedFrames=String(frames);surface.dataset.worldTier=String(world.profile.tier);surface.dataset.district=world.district.name;surface.dataset.sceneMode=mode;
       if(elapsed>0){fpsSeconds+=elapsed;fpsSamples++;if(fpsSamples>=30){surface.dataset.fps=String(Math.round(fpsSamples/fpsSeconds));fpsSamples=0;fpsSeconds=0;}}
       previousShot=shot.slice();dirty=false;
       const occupied=[];const compact=surface.clientWidth<850;
       for(const p of pins()){
         const v=p.dataset.worldRole?world.projectRole(p.dataset.worldRole):world.project(p.dataset.worldPoint.split(',').map(Number));p.hidden=!v?.visible;if(!v?.visible)continue;
         p.classList.remove('world-pin-fallback');const w=p.offsetWidth,h=p.offsetHeight,x=clamp(v.x,w/2+4,Math.max(w/2+4,surface.clientWidth-w/2-4)),y=clamp(v.y,p.dataset.worldRole?h+4:h/2+4,surface.clientHeight-h/2-4),top=y-(p.dataset.worldRole?h:h/2),r=[x-w/2,top,x+w/2,top+h];
         if(compact&&occupied.some(a=>r[0]<a[2]+4&&r[2]>a[0]-4&&r[1]<a[3]+4&&r[3]>a[1]-4)){p.hidden=true;continue;}occupied.push(r);p.style.left=x+'px';p.style.top=y+'px';
       }
     }
     if(!still()&&opts.graphics==='auto'&&!autoEco){slow=elapsed>.039?slow+1:Math.max(0,slow-1);if(slow>25){autoEco=true;opts.renderQuality='low';opts.eco=true;world.setOptions({eco:true,renderQuality:'low'});setStatus('3D · Low (Auto)','ready');dirty=true}}
     if(!still()||moving||dirty)request();
   }catch(error){console.warn('3D rendering unavailable; using compatibility mode.',error);failed=true;releaseWorld();if(!canvas.isConnected&&host?.isConnected)host.prepend(canvas);showFallback();}
 }
 function refresh(){dirty=true;last=0;request()}
 function setFocus(next){mode=next||'overview';zoom=1;orbit=0;tilt=0;opts.mode=mode;if(active){world.setOptions(opts);refresh()}else fallback?.setFocus?.(mode);}
 function changeZoom(amount){zoom=clamp(zoom+amount,.6,1.7);refresh()}
 async function boot(){
   if(lastGraphics!==opts.graphics){autoEco=false;if(opts.graphics!=='2d')failed=false;}lastGraphics=opts.graphics;
   if(opts.graphics==='2d'){releaseWorld();showFallback();return}if(failed){showFallback();return}
   try{
     if(!loading)loading=import('./world3d-core.js?v=2.1.3').catch(e=>{loading=null;throw e});
     let timeout;const {createWorld}=await Promise.race([loading,new Promise((_,reject)=>{timeout=setTimeout(()=>reject(Error('3D module timed out')),12000)})]).finally(()=>clearTimeout(timeout));
     if(!alive||owner!==api||!canvas.isConnected)return;
     if(!surface)surface=document.createElement('canvas');
     for(const a of [...surface.attributes])surface.removeAttribute(a.name);
     for(const a of [...canvas.attributes])surface.setAttribute(a.name,a.value);
     surface.classList.add('immersive-surface');surface.dataset.renderer='webgl';
     surface.setAttribute('aria-label',canvas.getAttribute('aria-label')||'Interactive 3D headquarters');
     if(opts.interactive!==false)surface.tabIndex=0;
     if(opts.workspace)surface.style.touchAction='pan-y';
     canvas.replaceWith(surface);
     opts.renderQuality=opts.graphics==='auto'?(autoEco?'low':((navigator.deviceMemory||8)<=4||window.innerWidth<620)?'medium':'high'):opts.graphics==='eco'?'low':opts.graphics;opts.eco=opts.renderQuality==='low';opts.stacked=stackedLayout();
     if(!world)world=createWorld(surface,opts);else{world.setOptions(opts);world.resize()}
     active=true;document.documentElement.dataset.renderer='webgl';shot=previousShot?.slice()||world.shotFor(mode);setStatus('Rendering scene…','loading');
     if(typeof ResizeObserver!=='undefined'){observer=new ResizeObserver(()=>{if(!alive||!active)return;const stacked=stackedLayout();if(opts.stacked!==stacked){opts.stacked=stacked;world.setOptions({stacked})}world.resize();refresh()});observer.observe(surface)}
     if(typeof IntersectionObserver!=='undefined'){intersection=new IntersectionObserver(entries=>{visible=entries.some(e=>e.isIntersecting);if(!visible){cancelAnimationFrame(raf);raf=0;last=0;}else refresh()});intersection.observe(surface)}
     on(document,'visibilitychange',()=>{last=0;if(document.hidden){cancelAnimationFrame(raf);raf=0}else refresh()});
     on(surface,'webglcontextlost',e=>{e.preventDefault();failed=true;active=false;cancelAnimationFrame(raf);raf=0;surface.replaceWith(canvas);releaseWorld();showFallback()});
     if(opts.interactive!==false){
       const distance=()=>{const [a,b]=[...pointers.values()];return a&&b?Math.hypot(a.x-b.x,a.y-b.y):0};
       on(surface,'pointerdown',e=>{
         if(e.button!==0)return;
         pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});surface.setPointerCapture?.(e.pointerId);
         if(pointers.size===2){pinch={distance:Math.max(1,distance()),zoom};if(drag)drag.moved=true;return}
         if(pointers.size===1)drag={x:e.clientX,y:e.clientY,id:e.pointerId,moved:false,orbit,tilt};
       });
       on(surface,'pointermove',e=>{
         if(!pointers.has(e.pointerId))return;
         pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
         if(pinch&&pointers.size>=2){zoom=clamp(pinch.zoom*pinch.distance/Math.max(1,distance()),.6,1.7);refresh();return}
         if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
         if(Math.hypot(dx,dy)>5)drag.moved=true;if(!drag.moved)return;
         orbit=clamp(drag.orbit-dx*.006,-1.4,1.4);tilt=clamp(drag.tilt+dy*.004,-.4,.55);refresh();
       });
       on(surface,'pointercancel',e=>{pointers.delete(e.pointerId);if(pointers.size<2)pinch=null;drag=null});
       on(surface,'pointerup',e=>{
         const wasPinching=!!pinch;pointers.delete(e.pointerId);if(pointers.size<2)pinch=null;
         if(wasPinching){drag=null;return}if(!drag||drag.id!==e.pointerId)return;
         const moved=drag.moved;drag=null;if(moved)return;
         const r=surface.getBoundingClientRect(),pick=world.pick(e.clientX-r.left,e.clientY-r.top);
         if(pick?.personId&&opts.onSelectPerson)opts.onSelectPerson(pick.personId);
         else if(pick?.zone&&opts.onSelect)opts.onSelect(pick.zone);
       });
       on(surface,'wheel',e=>{if(opts.workspace&&!e.ctrlKey&&!e.metaKey)return;e.preventDefault();changeZoom(Math.sign(e.deltaY)*.09)},{passive:false});
       on(surface,'keydown',e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-','Home'].includes(e.key))return;e.preventDefault();e.stopPropagation();if(e.key==='ArrowLeft')orbit=clamp(orbit-.14,-1.4,1.4);if(e.key==='ArrowRight')orbit=clamp(orbit+.14,-1.4,1.4);if(e.key==='ArrowUp')tilt=clamp(tilt+.08,-.4,.55);if(e.key==='ArrowDown')tilt=clamp(tilt-.08,-.4,.55);if(e.key==='+')changeZoom(-.1);if(e.key==='-')changeZoom(.1);if(e.key==='Home'){orbit=tilt=0;zoom=1}refresh()});
     }
     if(prefers?.addEventListener)on(prefers,'change',refresh);
     if(!document.hidden&&surface.clientWidth>0&&surface.clientHeight>0)draw(performance.now());else refresh();
   }catch(error){console.warn('3D initialisation unavailable; using compatibility mode.',error);failed=true;if(surface?.parentElement===host)surface.replaceWith(canvas);releaseWorld();showFallback()}
 }
 const api={setFocus,zoom:changeZoom,reset(){zoom=1;orbit=tilt=0;shot=null;if(fallback)fallback.setFocus?.(mode);else refresh()},destroy(){if(alive&&active)cameraState={mode,zoom,orbit,tilt};alive=false;active=false;cancelAnimationFrame(raf);observer?.disconnect();intersection?.disconnect();cleanup.splice(0).forEach(fn=>fn());fallback?.destroy?.();if(owner===api)owner=null;},get renderer(){return active?'webgl':fallback?'2d':'loading'}};
 owner=api;setStatus('Preparing your world…');boot();return api;
}
window.addEventListener('pagehide',e=>{if(!e.persisted)releaseWorld()});
