import assert from 'node:assert/strict';
import {chromium,webkit,devices} from 'playwright';
const base=process.env.LEAGUE_URL,token=process.env.SUPERADMIN_TOKEN,organizer=process.env.LEAGUE_ADMIN_TOKEN;
if(!base||!token||!organizer||!['127.0.0.1','localhost'].includes(new URL(base).hostname))throw Error('Run against disposable local Worker only.');
const configs=[
 {name:'Chromium desktop',engine:chromium,options:{viewport:{width:1440,height:900}}},
 {name:'Chromium Android emulation',engine:chromium,options:{...devices['Pixel 7']}},
 {name:'WebKit iPhone emulation',engine:webkit,options:{...devices['iPhone 13']}},
 {name:'WebKit tablet landscape',engine:webkit,options:{...devices['iPad (gen 7) landscape']}}
].filter(c=>c.engine!==webkit||process.env.SKIP_WEBKIT!=='1');
const login=async(page,key)=>{await page.locator('#token').fill(key);await page.locator('#login-form button').click()};
const waitStatus=(page,text)=>page.waitForFunction(text=>document.querySelector('#status').textContent.includes(text),text);
const assertLayout=async(page)=>{
 const layout=await page.evaluate(()=>({width:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,kpis:[...document.querySelectorAll('.kpi')].map(e=>({width:e.getBoundingClientRect().width,left:e.getBoundingClientRect().left,right:e.getBoundingClientRect().right})),button:document.querySelector('#refresh').getBoundingClientRect().height}));
 assert.ok(layout.scroll<=layout.width+1,JSON.stringify(layout));assert.equal(layout.kpis.length,8);assert.ok(layout.kpis.every(k=>k.width>0&&k.left>=0&&k.right<=layout.width+1));assert.ok(layout.button>=44);
};
for(const {name,engine,options} of configs){
 const browser=await engine.launch({headless:true});
 try{
  const context=await browser.newContext(options),page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'/superadmin.html');
  await page.locator('#login').waitFor({state:'visible'});assert.equal(await page.locator('#console').isVisible(),false);
  await login(page,organizer);
  await page.waitForFunction(()=>document.querySelector('#login-status').textContent.includes('authorization required'));
  assert.equal(await page.locator('#console').isVisible(),false);
  await login(page,token);await page.locator('#console').waitFor({state:'visible'});await waitStatus(page,'Snapshot refreshed');
  assert.equal(await page.locator('#kpis .kpi').count(),8);assert.equal(await page.locator('#daily progress').count(),7);assert.equal(await page.locator('#funnel-totals .fkpi').count(),4);
  assert.equal(await page.locator('#token').inputValue(),'');
  const privateState=await page.evaluate(()=>({local:JSON.stringify(localStorage),session:JSON.stringify(sessionStorage),url:location.href,html:document.documentElement.outerHTML}));
  for(const value of Object.values(privateState))assert.ok(!value.includes(token),'Credential retained in browser-visible data');
  assert.equal((await context.cookies()).length,0);
  await assertLayout(page);
  await page.locator('nav a[href="#mira"]').click();
  await page.locator('[data-topic="tutorial"]').click();
  await page.waitForFunction(()=>document.querySelector('[data-topic="tutorial"]').getAttribute('aria-pressed')==='true');
  assert.match(await page.locator('#brief').innerText(),/tutorial/i);
  await page.locator('[data-topic="health"]').click();
  await page.locator('#mira-propose').waitFor({state:'visible'});
  await page.locator('#mira-propose').click();await page.locator('#approval').waitFor({state:'visible'});
  assert.match(await page.locator('#flag-state').innerText(),/ENABLED/);
  await page.locator('#confirm-word').fill('YES');await page.locator('#approve').click();await waitStatus(page,'Type the exact approval word');
  assert.match(await page.locator('#flag-state').innerText(),/ENABLED/);
  await page.locator('#cancel').click();await page.locator('#approval').waitFor({state:'hidden'});
  await page.locator('#prepare').click();await page.locator('#approval').waitFor({state:'visible'});
  await page.locator('#confirm-word').fill('PAUSE');await page.locator('#approve').click();await waitStatus(page,'Control change committed and audited');
  assert.match(await page.locator('#flag-state').innerText(),/PAUSED/);
  assert.match(await page.locator('#audit').innerText(),/Paused/);
  await page.locator('#prepare').click();await page.locator('#approval').waitFor({state:'visible'});
  await page.locator('#confirm-word').fill('RESUME');await page.locator('#approve').click();await waitStatus(page,'Control change committed and audited');
  assert.match(await page.locator('#flag-state').innerText(),/ENABLED/);
  await assertLayout(page);
  await page.locator('#lock').click();await page.locator('#console').waitFor({state:'hidden'});
  assert.equal(await page.locator('#kpis .kpi').count(),0);assert.equal(await page.locator('#brief').innerText(),'');
  assert.equal(await page.locator('#token').inputValue(),'');assert.deepEqual(errors,[]);
  await context.close();
  console.log('PASS '+name+': credential isolation, dashboard layout, Mira, exact approval, pause/resume, audit and lock');
 }finally{await browser.close()}
}
console.log('PASS four browser configurations (emulated devices, not physical hardware)');
