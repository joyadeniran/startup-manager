// Real-browser acceptance suite. Requires Playwright + Chromium, not used in the game runtime.
// npm install --no-save playwright && npx playwright install chromium
// npm run test:browser
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium,devices} from 'playwright';
import {createGame,act,metrics,validate} from '../dist/engine.js';
import {campusProfile,WORKSPACE_SCENES} from '../dist/world-state.js';

const root=fileURLToPath(new URL('../dist/',import.meta.url));
const out=fileURLToPath(new URL('../artifacts/3d-browser/',import.meta.url));
await mkdir(out,{recursive:true});
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml'};
const server=createServer(async(req,res)=>{
 try{
   const path=resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname==='/'?'/index.html':new URL(req.url,'http://localhost').pathname));
   if(!path.startsWith(root.endsWith(sep)?root:root+sep))throw Error('Invalid path');
   const body=await readFile(path);res.writeHead(200,{'Content-Type':mime[extname(path)]||'application/octet-stream','Cache-Control':'no-store'});res.end(body);
 }catch{res.writeHead(404);res.end('Not found')}
});
await new Promise((yes,no)=>{server.once('error',no);server.listen(0,'127.0.0.1',yes)});
const url='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
const reports=[],errors=[];
// Since 2.2.0-beta.5 careers are stored in IndexedDB; read them through the game's own storage module.
const V=JSON.parse(await readFile(new URL('../package.json',import.meta.url),'utf8')).version;
const saved=page=>page.evaluate(async v=>{const S=await import('./persistence.js?v='+v);await S.openStore();await S.refreshActive();return S.loadAuto()},V);
const waitSaved=(page,test,arg)=>page.waitForFunction(async ([v,src,a])=>{const S=await import('./persistence.js?v='+v);await S.openStore();await S.refreshActive();const st=S.loadAuto();return !!st&&new Function('state','arg','return ('+src+')')(st,a)},[V,test,arg]);
const click=(page,selector)=>page.locator(selector).first().click({timeout:20000});
function watch(page){page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error'&&!m.text().includes('Failed to load resource'))errors.push(m.text())})}
async function frame(page,id,mode){
 await page.waitForFunction(({id,mode})=>{const c=document.querySelector(id);return c?.dataset.renderer==='webgl'&&Number(c.dataset.renderedFrames)>0&&(!mode||c.dataset.sceneMode===mode)&&c.width>0&&c.height>0},{id,mode},{timeout:120000});
 const info=await page.locator(id).evaluate(c=>({width:c.width,height:c.height,tier:c.dataset.worldTier,district:c.dataset.district,mode:c.dataset.sceneMode,frames:c.dataset.renderedFrames}));
 assert.ok(info.width>100&&info.height>100);return info;
}
async function screenshot(page,name,id,mode){const info=await frame(page,id,mode);await page.screenshot({path:out+name+'.png',animations:'disabled',timeout:120000});reports.push({name,...info})}
async function noOverflow(page){const x=await page.evaluate(()=>({doc:document.documentElement.scrollWidth,viewport:innerWidth}));assert.ok(x.doc<=x.viewport+2,JSON.stringify(x))}
async function openHome(page){await page.goto(url,{waitUntil:'domcontentloaded'});await frame(page,'#title-canvas','title');await click(page,'[data-action="quickStart"],[data-action="continueCareer"]');await dismissWelcome(page);await frame(page,'#world-canvas','overview')}
// A new career opens Mira's optional welcome; the suite explores the game itself (F11).
async function dismissWelcome(page){const b=page.locator('#modal-root [data-action="closeModal"]').first();try{await b.waitFor({timeout:8000});await b.click()}catch{}}
async function worldMode(page,id){await click(page,'.world-nav [data-action="worldView"][data-id="'+id+'"]');await frame(page,'#world-canvas',id)}
async function menuPage(page,name){await click(page,'.world-menu summary');await click(page,'.world-menu-content [data-page="'+name+'"]');await frame(page,'#workspace-canvas',WORKSPACE_SCENES[name][0])}
try{
 const desktop=await browser.newContext({viewport:{width:1440,height:900},deviceScaleFactor:1,reducedMotion:'reduce'}),page=await desktop.newPage();watch(page);
 await openHome(page);await screenshot(page,'01-headquarters','#world-canvas','overview');await noOverflow(page);
 let state=await saved(page);assert.equal(state.company.name,'Aster Labs');
 const old=state.employees.length;
 await worldMode(page,'talent');await screenshot(page,'02-talent','#world-canvas','talent');
 const first=await page.locator('.world-person h2').textContent();
 await click(page,'[data-action="worldNextCandidate"]');
 await frame(page,'#world-canvas','talent');assert.notEqual(await page.locator('.world-person h2').textContent(),first);
 await click(page,'[data-action="worldPrevCandidate"]');await frame(page,'#world-canvas','talent');assert.equal(await page.locator('.world-person h2').textContent(),first);
 await click(page,'[data-action="worldNextCandidate"]');await frame(page,'#world-canvas','talent');
 await click(page,'.world-card [data-modal="hire"]');
 await click(page,'#modal-root form[data-form="hire"] button[type="submit"]');
 await waitSaved(page,'state.employees.length===arg+1',old);
 assert.ok(validate(await saved(page)).ok);
 await worldMode(page,'market');await screenshot(page,'03-market','#world-canvas','market');
 assert.equal(await page.locator('.world-league-row.is-player').count(),1);
 await worldMode(page,'sales');await screenshot(page,'04-sales','#world-canvas','sales');
 await click(page,'.world-card [data-action="beginDeal"]');
 await screenshot(page,'05-deal','#world-canvas','deal');
 const round=(await saved(page)).deal.round;
 await click(page,'[data-world-role="counterparty"]');await page.waitForSelector('.participant-profile');assert.equal((await saved(page)).deal.round,round);await click(page,'#modal-root [data-action="closeModal"]');await frame(page,'#world-canvas','deal');
 await click(page,'.world-tactics [data-id="listen"]');
 await click(page,'.world-deal [data-action="dealNext"]');
 await waitSaved(page,'state.deal.round>arg',round);
 await click(page,'.world-deal [data-action="toggleDealWorkspace"]');
 await frame(page,'#deal-canvas','deal');
 await click(page,'[data-action="toggleDealWorkspace"]');
 await frame(page,'#world-canvas','deal');
 await click(page,'.world-deal [data-action="dealInstant"]');
 await waitSaved(page,"state.deal.status!=='active'");
 assert.ok(validate(await saved(page)).ok);
 await click(page,'.world-nav [data-action="worldView"][data-id="overview"]');
 await menuPage(page,'finance');await screenshot(page,'06-finance','#workspace-canvas','finance');
 await click(page,'[data-action="expandWorldDock"]');await frame(page,'#workspace-canvas','finance');assert.ok(await page.locator('.department-window.is-expanded').count());
 await click(page,'[data-action="toggleWorldDock"]');assert.equal(await page.locator('#workspace-canvas').count(),0);
 await click(page,'[data-action="toggleWorldDock"]');await frame(page,'#workspace-canvas','finance');
 await click(page,'.department-actions [data-page="home"]');await frame(page,'#world-canvas','overview');
 await click(page,'[data-action="toggleGraphics"]:visible');await page.locator('#modal-root select[data-action="setGraphics"]').selectOption('medium');await frame(page,'#world-canvas','overview');await page.waitForSelector('#world-canvas[data-graphics="medium"]');await click(page,'#modal-root [data-action="closeModal"]');
 await click(page,'[data-action="toggleGraphics"]:visible');await page.locator('#modal-root select[data-action="setGraphics"]').selectOption('low');await page.waitForSelector('#world-canvas[data-graphics="low"]');await click(page,'#modal-root [data-action="closeModal"]');
 await click(page,'[data-action="toggleGraphics"]:visible');await page.locator('#modal-root select[data-action="setGraphics"]').selectOption('2d');await page.waitForSelector('#world-canvas[data-renderer="2d"]');await click(page,'#modal-root [data-action="closeModal"]');await page.screenshot({path:out+'07-2d-compatibility.png'});
 await click(page,'[data-action="toggleGraphics"]:visible');await page.locator('#modal-root select[data-action="setGraphics"]').selectOption('medium');await frame(page,'#world-canvas','overview');await click(page,'#modal-root [data-action="closeModal"]');
 await worldMode(page,'talent');await click(page,'.world-card [data-page="talent"]');await frame(page,'#workspace-canvas','talent');
 const search=page.locator('input[data-ui-key="talentSearch"]');await page.locator('#workspace-canvas').evaluate(c=>c.dataset.qaIdentity='same');
 await search.fill('no-candidate-xyz');await page.waitForSelector('.v-candidate-grid .v-talent-count');assert.equal(await page.locator('.v-candidate').count(),0);
 await search.fill('');assert.ok(await page.locator('.v-candidate').count()>0);assert.equal(await page.locator('#workspace-canvas').getAttribute('data-qa-identity'),'same');
 await click(page,'.sidebar [data-page="inbox"]');await click(page,'[data-action="requestAdvice"]');const advice=page.locator('[data-action="applyAdvice"][data-key="infrastructure"]');if(await advice.count()){const before=(await saved(page)).accounts.cash;await advice.click();let after=before;for(let i=0;i<40&&after===before;i++){await page.waitForTimeout(100);after=(await saved(page)).accounts.cash}assert.equal(after,before-6000)}
 await desktop.close();
 const expanded=createGame({companyName:'Growth Test',location:'Dubai',capital:2000000,seed:74});
 for(const key of ['engineering','sales','operations','boardroom'])assert.ok(act(expanded,'upgradeFacility',{facility:key}).ok);
 assert.equal(campusProfile(expanded).tier,2);
 const growth=await browser.newContext({viewport:{width:1280,height:720},reducedMotion:'reduce'});
 await growth.addInitScript(s=>{if(!localStorage.getItem('startup-manager-2027:autosave'))localStorage.setItem('startup-manager-2027:autosave',JSON.stringify({version:1,state:s}))},expanded);
 const growPage=await growth.newPage();watch(growPage);await openHome(growPage);
 const info=await frame(growPage,'#world-canvas','overview');assert.equal(info.tier,'2');assert.equal(info.district,'Dubai');await screenshot(growPage,'08-expanded-campus','#world-canvas','overview');await growth.close();
 const mobile=await browser.newContext({...devices['iPhone 13'],defaultBrowserType:undefined,reducedMotion:'reduce'}),phone=await mobile.newPage();watch(phone);await openHome(phone);await noOverflow(phone);await screenshot(phone,'09-phone-hq','#world-canvas','overview');await worldMode(phone,'talent');await noOverflow(phone);await screenshot(phone,'10-phone-talent','#world-canvas','talent');await mobile.close();
 const blocked=await browser.newContext({viewport:{width:900,height:600},reducedMotion:'reduce'});
 await blocked.addInitScript(()=>{const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return /webgl/i.test(type)?null:get.call(this,type,...args)}});
 const low=await blocked.newPage();await low.goto(url);await low.waitForSelector('#title-canvas[data-renderer="2d"]',{timeout:60000});await click(low,'[data-action="quickStart"]');await dismissWelcome(low);await low.waitForSelector('#world-canvas[data-renderer="2d"]');await worldModeFallback(low);await blocked.close();
 assert.deepEqual(errors,[],'browser errors');
 console.log('PASS: desktop, mobile, growth, live recruitment, negotiation, workspace, renderer switches and no-WebGL fallback');
}finally{await writeFile(out+'report.json',JSON.stringify({reports,errors},null,2));await browser.close();await new Promise(done=>server.close(done))}
async function worldModeFallback(page){await click(page,'.world-nav [data-action="worldView"][data-id="market"]');await page.waitForSelector('.world-league-row.is-player');await page.waitForSelector('#world-canvas[data-renderer="2d"]')}
