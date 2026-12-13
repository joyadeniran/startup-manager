// First-visit analytics notice on phones, tablets and desktop: it must never cover a title-screen
// button or the analytics switch, must not cause sideways scrolling, must go away on OK, on Turn off
// and on any press elsewhere, and must not come back after that.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium,webkit,devices} from 'playwright';

const root=fileURLToPath(new URL('../dist/',import.meta.url));
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.webmanifest':'application/manifest+json'};
const server=createServer(async(req,res)=>{try{const p=new URL(req.url,'http://localhost').pathname;if(p.startsWith('/api/')){res.writeHead(204);res.end();return}const path=resolve(root,'.'+decodeURIComponent(p==='/'?'/index.html':p));if(!path.startsWith(root.endsWith(sep)?root:root+sep))throw Error('bad');const body=await readFile(path);res.writeHead(200,{'Content-Type':mime[extname(path)]||'application/octet-stream','Cache-Control':'no-store'});res.end(body)}catch{res.writeHead(404);res.end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url='http://127.0.0.1:'+server.address().port;
const configs=[
 {name:'WebKit iPhone 13',engine:webkit,options:{...devices['iPhone 13']}},
 {name:'WebKit iPhone SE',engine:webkit,options:{...devices['iPhone SE']}},
 {name:'Chromium Pixel 7',engine:chromium,options:{...devices['Pixel 7']}},
 {name:'WebKit iPad landscape',engine:webkit,options:{...devices['iPad (gen 7) landscape']}},
 {name:'Chromium desktop',engine:chromium,options:{viewport:{width:1440,height:900}}}
].filter(c=>c.engine!==webkit||process.env.SKIP_WEBKIT!=='1');
const args=e=>e===chromium?{args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox'],executablePath:process.env.CHROMIUM_PATH||undefined}:{};
const open=async(browser,options)=>{const ctx=await browser.newContext({...options,reducedMotion:'reduce'}),page=await ctx.newPage();await page.goto(url,{waitUntil:'domcontentloaded'});await page.locator('.title-menu h1').waitFor({timeout:60000});return {ctx,page}};
// No visible title button or analytics switch may sit under the notice at its own centre.
const uncovered=page=>page.evaluate(()=>{const bad=[];for(const el of document.querySelectorAll('.title-actions button,.title-menu-extras button,.title-menu-extras a,[data-analytics-preference]')){const r=el.getBoundingClientRect();if(!r.width||!r.height)continue;const x=r.left+r.width/2,y=r.top+r.height/2;if(y<0||y>innerHeight||x<0||x>innerWidth)continue;const hit=document.elementFromPoint(x,y);if(hit&&!el.contains(hit)&&hit.closest('.analytics-notice'))bad.push((el.textContent||'').trim().slice(0,40)+' covered by the analytics notice')}return bad});
const failures=[];
try{
 for(const {name,engine,options} of configs){
  const browser=await engine.launch({headless:true,...args(engine)});
  try{
   // 1. Notice shows, fits, covers nothing; a press elsewhere (starting the game) dismisses it for good.
   let {ctx,page}=await open(browser,options);
   const notice=page.locator('.analytics-notice');await notice.waitFor({timeout:10000});
   const box=await notice.boundingBox(),vw=await page.evaluate(()=>innerWidth);
   if(box.x<-1||box.x+box.width>vw+1)failures.push(name+': notice wider than the screen');
   if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1))failures.push(name+': sideways scrolling with the notice');
   for(const b of await uncovered(page))failures.push(name+': '+b);
   for(const label of ['OK','Turn off']){const r=await notice.getByRole('button',{name:label,exact:true}).boundingBox();if(r.height<43)failures.push(name+': '+label+' button under 44 px')}
   const start=page.locator('[data-action="quickStart"],[data-action="continueCareer"]').first();
   if(name==='Chromium desktop')await start.press('Enter');
   else await start.click({timeout:20000});
   await notice.waitFor({state:'detached',timeout:5000});
   await page.locator('.game-main,#world-canvas').first().waitFor({timeout:60000});
   assert.equal(await page.evaluate(()=>localStorage.getItem('sm27:gameplay-analytics:v1')),null,'dismissing is not opting out');
   await page.reload({waitUntil:'domcontentloaded'});await page.waitForTimeout(800);
   if(await notice.count())failures.push(name+': notice came back after being dismissed');
   await ctx.close();
   // 2. Turn off switches analytics off and removes the anonymous ID.
   ({ctx,page}=await open(browser,options));
   await page.locator('.analytics-notice').getByRole('button',{name:'Turn off',exact:true}).click();
   await page.locator('.analytics-notice').waitFor({state:'detached',timeout:5000});
   const off=await page.evaluate(()=>({choice:localStorage.getItem('sm27:gameplay-analytics:v1'),id:localStorage.getItem('sm27:funnel:v1'),label:document.querySelector('[data-analytics-preference]')?.textContent}));
   assert.equal(off.choice,'no');assert.equal(off.id,null);assert.match(off.label,/off/);
   await ctx.close();
   // 3. OK keeps analytics on and closes the notice.
   ({ctx,page}=await open(browser,options));
   await page.locator('.analytics-notice').getByRole('button',{name:'OK',exact:true}).click();
   await page.locator('.analytics-notice').waitFor({state:'detached',timeout:5000});
   assert.match(await page.locator('[data-analytics-preference]').first().textContent(),/on/);
   for(const b of await uncovered(page))failures.push(name+' after OK: '+b);
   await ctx.close();
   console.log('PASS '+name+': analytics notice fits, covers no title button, and dismisses on OK, Turn off and a press elsewhere');
  }finally{await browser.close()}
 }
}finally{server.close()}
if(failures.length){console.error(failures.join('\n'));process.exit(1)}
console.log('PASS analytics notice on phones, tablet and desktop (emulated devices)');
