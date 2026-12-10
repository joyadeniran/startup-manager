// Self-test the geometry checker on synthetic markup, NOT on Startup Manager.
import assert from 'node:assert/strict';
import {chromium,webkit} from 'playwright';
import {auditLayout} from './browser-mobile.mjs';

const browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],...(process.env.BROWSER_CHROMIUM_EXECUTABLE?{executablePath:process.env.BROWSER_CHROMIUM_EXECUTABLE}:{})});
let passed=0,skipped=0;
try{
 const context=await browser.newContext({viewport:{width:390,height:844},screen:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});
 const page=await context.newPage();
 const html=`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>
 *{box-sizing:border-box}body{margin:0}button,summary,select{background:#ccc;border:1px solid #999;display:block;padding:0;min-height:32px;font-size:10px;flex:1;min-width:0}
 .world-screen{height:100dvh;display:grid;grid-template-rows:60px 20px minmax(0,1fr) 160px 90px;gap:4px;padding:4px;overflow:hidden}
 .world-hud{display:flex;gap:4px}.world-hud>div{flex:1;background:#ccc}.world-alert{grid-row:2;background:#ddd}
 .world-stage{grid-row:3;background:#acf}.world-overlay{grid-row:4;overflow:auto}.world-card{height:320px;background:#eee}
 .world-bottom{grid-row:5;display:grid;grid-template-rows:40px 40px;grid-template-columns:1fr 1fr 1fr;gap:3px}
 .world-camera,.world-continue,.world-tools,.world-nav{display:flex;gap:2px}.world-nav{grid-row:2;grid-column:1/-1}.world-menu{flex:1;min-width:0}.world-menu-content{position:absolute;bottom:100px;left:8px;right:8px;height:120px;background:#eee;z-index:3}.world-menu:not([open]) .world-menu-content{display:none}
 </style><main class="world-screen"><header class="world-hud"><div class="world-brand">Brand</div><div class="world-metrics">Metrics</div><div class="world-clock">Clock</div></header><div class="world-alert">Alert</div><div class="world-stage"></div><div class="world-overlay"><article class="world-card">Intentionally scrollable card</article></div><div class="world-bottom"><div class="world-camera"><button data-action="zoom">Zoom</button><button>Reset</button></div><div class="world-continue"><button>Continue</button><select><option>1 week</option></select></div><div class="world-tools"><button>Inbox</button><button>Graphics</button></div><nav class="world-nav"><button>HQ</button><button>Talent</button><button>Sales</button><button>Market</button><details class="world-menu"><summary>Menu</summary><div class="world-menu-content">Management</div></details></nav></div></main>`;
 const load=()=>page.setContent(html);
 const check=async(name,fn)=>{await fn();passed++;console.log(`PASS fixture: ${name}`)};
 const audit=()=>auditLayout(page,'world');
 await check('clean portrait layout, including intentional vertical scrolling',async()=>{await load();assert.deepEqual((await audit()).problems,[])});
 await check('horizontal document overflow is detected',async()=>{await load();await page.evaluate(()=>document.body.style.width='480px');assert.ok((await audit()).problems.some(x=>x.includes('overflow')||x.includes('horizontal clipping')))});
 await check('overlapping HUD regions are detected',async()=>{await load();await page.locator('.world-metrics').evaluate(e=>e.style.transform='translateX(-40px)');assert.ok((await audit()).problems.some(x=>x.includes('overlaps')))});
 await check('blocked touch target is detected',async()=>{await load();await page.evaluate(()=>{const r=document.querySelector('.world-camera button').getBoundingClientRect();const e=document.createElement('div');e.style.cssText=`position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;z-index:99;background:#000`;document.body.append(e)});assert.ok((await audit()).problems.some(x=>x.includes('not tappable')))});
 await check('missing navigation control region is detected',async()=>{await load();await page.locator('.world-bottom').evaluate(e=>e.remove());assert.ok((await audit()).problems.some(x=>x.includes('.world-bottom: missing/hidden')))});
 await check('real touchscreen tap opens menu and triggers touchstart',async()=>{await load();await page.evaluate(()=>{window.touches=0;document.addEventListener('touchstart',()=>window.touches++,{once:true})});await page.locator('.world-menu summary').tap();assert.equal(await page.locator('.world-menu').getAttribute('open'),'');assert.equal(await page.evaluate(()=>window.touches),1);assert.deepEqual((await auditLayout(page,'menu')).problems,[])});
 const gl=await page.evaluate(()=>{const c=document.createElement('canvas'),g=c.getContext('webgl2')||c.getContext('webgl');if(!g)return null;const ext=g.getExtension('WEBGL_debug_renderer_info');return {renderer:ext?g.getParameter(ext.UNMASKED_RENDERER_WEBGL):g.getParameter(g.RENDERER)}});
 if(gl)await check('WebGL context available',async()=>{console.log(`WebGL fixture renderer: ${gl.renderer}`)});
 else{skipped++;console.log('SKIP fixture: WebGL context unavailable; no Low renderer evidence')}
 await check('blocked WebGL leaves 2D canvas available',async()=>{const c=await browser.newContext();try{const p=await c.newPage();await p.setContent('<canvas></canvas>');await p.evaluate(()=>{const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return /webgl/i.test(type)?null:get.call(this,type,...args)}});assert.deepEqual(await p.evaluate(()=>{const canvas=document.querySelector('canvas');return [canvas.getContext('webgl')===null,!!canvas.getContext('2d')]}),[true,true])}finally{await c.close()}});
 console.log(`PASS: ${passed} synthetic-fixture checks, ${skipped} skipped in Chromium ${browser.version()}; no game code exercised`);
 await context.close();
}finally{await browser.close()}
let safari;
try{safari=await webkit.launch({headless:true});console.log(`WebKit launch: PASS (${safari.version()}); no game code exercised`)}catch(e){console.log(`WebKit launch: NOT RUN (${String(e).split('\n')[0]})`)}finally{await safari?.close()}
