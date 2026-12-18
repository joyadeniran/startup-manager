// Founders League in the full game (league-play.html) against the isolated local Worker.
// Every move goes through the real solo screens and must be confirmed by the league server.
import assert from 'node:assert/strict';
import {randomInt} from 'node:crypto';
import {chromium,devices} from 'playwright';
const base=process.env.LEAGUE_URL;
assert.match(base||'',/^http:\/\/127\.0\.0\.1:\d+$/);
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const errors=[],moves=[];
const join=async(ctx,tag)=>{
 const phone='081'+String(randomInt(10000000,99999999)),r=await ctx.request.post(base+'/api/league/join',{headers:{Origin:base,'Content-Type':'application/json','X-Fixture-Client':'recovery'},data:{alias:tag,company:tag+' Labs',fullName:'Play Tester',email:tag.toLowerCase()+randomInt(1e6)+'@example.test',phone,state:'Lagos',adult:true,resident:true,agree:true,consent:true}});
 assert.equal(r.status(),201,await r.text());const e=await r.json();
 // 2D keeps the run fast in software rendering; the preference is device-only and never reaches the server.
 await ctx.addInitScript(id=>{localStorage.setItem('sm27:ranked-overlay-v1:'+id,JSON.stringify({read:[],settings:{graphics:'2d'}}));localStorage.setItem('sm27:mira-tour-v1:ranked:'+id,JSON.stringify({status:'done',index:6}));localStorage.setItem('sm27:gameplay-analytics:v1','no')},e.entryId);
 return e;
};
const open=async(ctx,hash='')=>{const p=await ctx.newPage();p.setDefaultTimeout(20000);p.setDefaultNavigationTimeout(45000);p.on('pageerror',x=>errors.push(x.message));p.on('console',m=>{if(m.type()==='error'&&!/net::|Failed to load resource|accounts\.google/.test(m.text()))errors.push(m.text())});
 p.on('response',async r=>{if(!r.url().includes('/api/league/actions'))return;let j={};try{j=await r.json()}catch{}moves.push({type:r.request().postDataJSON()?.type,status:r.status(),error:j.error})});
 await p.goto(base+'/league-play.html'+hash,{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>document.documentElement.dataset.booted==='true');return p};
const state=async ctx=>(await (await ctx.request.get(base+'/api/league/state')).json());
try{
 // 1. Full parity: the same screens and moves as solo play.
 const ctx=await browser.newContext({viewport:{width:1440,height:900},serviceWorkers:'block'});await join(ctx,'Parity');
 const page=await open(ctx);
 const idle=()=>page.waitForFunction(()=>!document.body.classList.contains('ranked-busy'));
 const go=async h=>{await page.evaluate(h=>{location.hash=h},h);await page.waitForFunction(h=>document.querySelector('.nav-item.active')?.dataset.page===h||h==='home',h)};
 const click=async sel=>{await page.locator(sel).first().click();await idle()};
 const modal=async(name,id)=>{await page.locator(id?`[data-modal="${name}"][data-id="${id}"]`:`[data-modal="${name}"]`).first().click();await page.locator('#modal-root .modal, #modal-root [role=dialog]').first().waitFor()};
 const submit=async(form,fill={})=>{await page.evaluate(([form,fill])=>{const f=document.querySelector(`form[data-form="${form}"]`);for(const [k,v] of Object.entries(fill))f.querySelector(`[name="${k}"]`).value=v;f.requestSubmit()},[form,fill]);await idle()};
 assert.equal(await page.evaluate(()=>document.body.dataset.rankedRun),'Parity Labs');
 for(const p of ['standings','overview','inbox','calendar','campus','company','employees','talent','products','sales','marketing','operations','finance','investors','board','intelligence','competitors','partnerships','expansion','media','achievements','career','settings']){
  await page.evaluate(p=>{location.hash=p},p);await page.waitForFunction(()=>document.querySelector('#main-content')?.innerText.length>40);
 }
 assert.match(await page.locator('#main-content').innerText(),/Run & settings/);
 assert.equal(await page.locator('[data-action="saveGame"],[data-action="importGame"],[data-action="warRoom"],[data-action="newCareer"]').count(),0);
 await go('talent');await click('[data-action="scout"]');await modal('hire');await submit('hire');
 await go('employees');await modal('employee');await click('#modal-root [data-action="train"]');
 await go('products');await click('[data-action="improveProduct"]');await modal('product','new');await submit('buildProduct',{name:'League Product'});
 await go('marketing');await modal('campaign');await submit('campaign');await submit('setBudget',{value:1500});
 await go('operations');await click('[data-action="infrastructure"]');await click('[data-action="compliance"]');
 await go('finance');await submit('borrow',{amount:5000});await submit('repay',{amount:1000});
 await go('board');await click('[data-action="boardStrategy"]');
 await go('media');await modal('press');await submit('press',{response:'Building in Lagos.'});
 await go('campus');await click('[data-action="campusUpgrade"]');await click('#modal-root [data-action="facilityQuote"]');await click('#modal-root [data-action="upgradeFacility"]');
 await go('sales');await modal('lead');await click('#modal-root [data-action="advanceLead"]');
 await go('inbox');await click('[data-action="requestAdvice"]');
 // Reading never spends a move; it is remembered on this device only.
 const before=(await state(ctx)).revision;await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>document.documentElement.dataset.booted==='true');
 assert.equal((await state(ctx)).revision,before);
 // Deal Day: the cinematic negotiation, played round by round on the server.
 await go('sales');await modal('lead',(await state(ctx)).state.leads.find(l=>l.stage==='Negotiation').id);await click('#modal-root [data-action="beginDeal"]');
 await page.locator('[data-action="toggleDealWorkspace"],[data-action="dealNext"]').first().waitFor();
 if(!(await page.locator('[data-action="dealNext"]').count()))await click('[data-action="toggleDealWorkspace"]');
 await click('.tactic[data-id="listen"]');await click('[data-action="dealNext"]');
 await page.locator('[data-action="dealInstant"]').first().click();await page.waitForFunction(()=>!document.querySelector('[data-action="dealInstant"]'),null,{timeout:30000});
 const s2=await state(ctx);assert.notEqual(s2.state.deal.status,'active');
 // Time: one day, one month and next event, each paused by decisions exactly as in solo play.
 await go('overview');
 const step=v=>page.evaluate(v=>{const s=document.querySelector('[data-step]');s.value=v;s.dispatchEvent(new Event('change',{bubbles:true}))},v);
 await step('1');await click('[data-action="advance"]');await step('30');await click('[data-action="advance"]');
 const s3=await state(ctx);assert.ok(s3.state.day>=2,'advanced '+s3.state.day);
 const rejected=moves.filter(m=>m.status!==200);assert.deepEqual(rejected,[],JSON.stringify(rejected));
 const types=new Set(moves.map(m=>m.type));
 for(const t of ['scout','hire','train','improveProduct','buildProduct','campaign','setBudget','infrastructure','compliance','borrow','repay','boardStrategy','press','upgradeFacility','advanceLead','requestAdvice','beginDeal','dealTurn','advance'])assert.ok(types.has(t),'missing '+t);
 assert.ok(!types.has('readMessage'));
 // 2. A stale second tab is refused, refreshed and can then move.
 const other=await open(ctx,'#operations');await page.evaluate(()=>{location.hash='operations'});
 await click('[data-action="research"],[data-action="infrastructure"]');
 await other.locator('[data-action="infrastructure"]').first().click();await other.waitForFunction(()=>/State changed/.test(document.querySelector('#toast-root')?.innerText||''));
 await other.locator('[data-action="infrastructure"]').first().click();await other.waitForFunction(()=>/Infrastructure/.test(document.querySelector('#toast-root')?.innerText||''));
 await other.close();
 // 3. A dropped response keeps the exact move; retrying can never apply it twice.
 await page.close();const fresh=await open(ctx,'#operations');
 const r0=(await state(ctx)).revision;let drop=true;
 await fresh.route('**/api/league/actions',async r=>{if(drop){drop=false;await r.fetch();await r.abort('connectionreset');return}await r.continue()});
 await fresh.locator('[data-action="compliance"]').first().click();await fresh.locator('#modal-root [data-action="rankedRetry"]').waitFor();
 await fresh.locator('#modal-root [data-action="rankedRetry"]').click();await fresh.waitForFunction(()=>/never|already/.test(document.querySelector('#toast-root')?.innerText||''));
 assert.equal((await state(ctx)).revision,r0+1);
 await ctx.close();
 // 4. Phone layout, standings and a signed-out visit.
 const phone=await browser.newContext({...devices['iPhone 13'],serviceWorkers:'block'});await join(phone,'Phone');
 const mp=await open(phone,'#standings');await mp.locator('.v-league-table').first().waitFor();
 assert.ok(await mp.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 const poster=mp.locator('.share-poster img');
 await poster.evaluate(img=>img.decode());
 assert.deepEqual(await poster.evaluate(img=>[img.naturalWidth,img.naturalHeight]),[1200,630]);
 const beforeShare=(await state(phone)).revision;
 const [file]=await Promise.all([mp.waitForEvent('download'),mp.locator('.share-save').click()]);
 assert.equal(file.suggestedFilename(),'founders-league.png');
 const png=(await import('node:fs')).readFileSync(await file.path());
 assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[1200,1200]);
 assert.equal((await state(phone)).revision,beforeShare);
 await mp.goto(base+'/league-play.html#inbox',{waitUntil:'domcontentloaded'});
 await mp.locator('.v-message').first().tap();
 const body=mp.locator('.v-message-detail .v-message-body');
 await body.waitFor({state:'visible'});
 await body.scrollIntoViewIfNeeded();
 assert.ok((await body.innerText()).trim());
 await mp.getByRole('button',{name:'Back to inbox'}).tap();
 assert.ok(await mp.locator('.v-message-list').isVisible());
 assert.equal((await state(phone)).revision,beforeShare);
 await mp.goto(base+'/league-play.html?v=1#settings',{waitUntil:'domcontentloaded'});await mp.waitForFunction(()=>document.documentElement.dataset.booted==='true');await mp.locator('[data-action="rankedLogout"]').click();await mp.waitForURL(/league\.html/);
 await mp.goto(base+'/league-play.html',{waitUntil:'commit'});await mp.waitForURL(/league\.html#resume/);
 await phone.close();
 assert.deepEqual(errors,[]);
 console.log('PASS ranked play in the full game: 23 screens, every department move, Deal Day, time steps, reads stay local, stale tab, no double-apply on retry, phone standings, sign-out redirect');
}finally{await browser.close()}
