// Run only against the isolated player-worker fixture and an open test season.
import assert from 'node:assert/strict';
import {chromium,webkit} from 'playwright';
import {OPEN_SEASON} from '../server/league-rules.js';
const base=process.env.LEAGUE_URL;
assert.match(base||'',/^http:\/\/127\.0\.0\.1:\d+$/);
const url=base+'/league.html';
// SKIP_WEBKIT=1 for machines without the WebKit build; CI always runs both engines.
const engines=[webkit,chromium].filter(e=>e!==webkit||process.env.SKIP_WEBKIT!=='1');
for(const engine of engines){
 const browser=await engine.launch(engine===chromium?{executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']}:{});
 const errors=[],requests=[];
 try{
  const page=await browser.newPage({serviceWorkers:'block',viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce',extraHTTPHeaders:{'X-Fixture-Client':engine.name()}});
  page.setDefaultTimeout(12000);
  const loc=s=>page.locator(s),click=s=>loc(s).click(),field=name=>loc('[name="'+name+'"]');
  page.on('pageerror',err=>errors.push(err.message));
  page.on('request',r=>requests.push(new URL(r.url()).pathname));
  // Freeze the public copy only. Sign-in, registration, recovery and the
  // standings still use the real local Worker and its SQLite tables.
  let status='open';
  await page.route('**/api/league/season',r=>r.fulfill({json:{ok:true,season:{...OPEN_SEASON,status}}}));
  const shared=engine===chromium;
  if(shared){
   await page.goto(base+'/account.html');
   await page.getByRole('button',{name:'Continue with Google'}).click({noWaitAfter:true});
   await page.getByText('Signed in.',{exact:false}).waitFor();
  }
  const checkSolo=async()=>{
   if(!shared)return;
   const status=await page.request.get(base+'/api/player/status');
   assert.equal((await status.json()).account.email,'pilot@example.test');
  };
  await checkSolo();
  requests.length=0; // Only measure the public league navigation below.
  await page.goto(url);
  await loc('#enter').waitFor();
  await page.evaluate(()=>document.fonts.ready);
  for(const [width,height] of [[320,568],[360,640],[375,667],[390,844],[430,932],[720,1024],[768,1024],[820,1180],[1024,768],[1440,900]]){
   await page.setViewportSize({width,height});
   const check=await page.evaluate(()=>{
    const rect=selector=>document.querySelector(selector).getBoundingClientRect();
    const button=rect('#enter'),footer=rect('.analytics-notice');
    return {fits:document.documentElement.scrollWidth<=innerWidth&&rect('.nav-resume').right<=innerWidth,
     visible:button.bottom<=innerHeight&&document.elementFromPoint(button.x+12,button.y+13)?.id==='enter',
     footer:footer.top>=rect('.prizes').bottom-1&&getComputedStyle(document.querySelector('.analytics-notice')).position==='static'};
   });
   assert.deepEqual(check,{fits:true,visible:true,footer:true},engine.name()+' '+width+' '+JSON.stringify(check));
  }
  await page.setViewportSize({width:390,height:844});
  assert.match(await loc('.pitch').innerText(),/₦500,000/);
  assert.match(await loc('.eligibility').innerText(),/31 Dec 2026.*23:59 WAT/);
  assert.equal(await loc('#join,.rank-row').count(),0);
  assert.ok(!requests.some(path=>/leaderboard|world3d|engine\.js/.test(path)));
  await click('#how');await click('#profile .cta');
  await click('.analytics-notice button:first-of-type');
  assert.equal(await page.evaluate(()=>localStorage.getItem('sm27:gameplay-analytics:v1')),'no');
  await click('#preferences');
  assert.equal(await loc('[data-analytics-preference]').getAttribute('aria-pressed'),'false');
  await click('#privacy-choices .primary');
  await click('.nav-ranks');await loc('#ranks .panel').first().waitFor();await click('.back');
  await click('#enter');await click('[data-manual]');
  await field('company').fill('Demo');await field('alias').fill('Founder');
  await click('#join .cta');
  assert.equal(await field('email').inputValue(),'');
  await click('.nav-ranks');await loc('#ranks .panel').first().waitFor();
  await click('.back');await field('phone').waitFor();
  await click('#previous');assert.equal(await field('company').inputValue(),'Demo');
  await click('#previous');
  const n=engines.indexOf(engine);
  if(n)await page.setExtraHTTPHeaders({'X-Fixture-Second':'yes'});
  await click('#enter');await click(n?'[data-manual]':'.provider');
  await field('company').waitFor();
  if(!n){
  assert.match(page.url(),/league\.html#google$/);
  assert.equal(await field('email').inputValue(),'pilot@example.test');
  assert.ok(await field('email').evaluate(e=>e.readOnly));
  }
  await field('company').fill('Lagoon Labs');await field('alias').fill('Lola');
  assert.equal(await loc('[data-company]').first().textContent(),'Lagoon Labs');
  await click('#join .cta');
  await field('fullName').fill('Test Founder');
  assert.doesNotMatch(await loc('#join').innerText(),/737|demo details|GTBank/i);
  if(n)await field('email').fill('other@example.test');
  await field('phone').fill('123');await field('state').selectOption('Lagos');await click('#join .cta');
  assert.equal(await field('phone').isVisible(),true);
  await field('phone').fill('0803123459'+n);await click('#join .cta');
  await click('#join .cta');
  assert.equal(requests.filter(x=>x==='/api/league/join').length,0);
  for(const item of ['eligible','consent','agree'])await field(item).check();
  await click('#join .cta');
  const code=await loc('#recovery-code').textContent();
  assert.match(code,/^[a-f0-9]{64}$/);
  assert.equal(requests.filter(x=>x==='/api/league/join').length,1);
  // Saving the code opens the full game in ranked mode (league-play.html).
  const inRun=async company=>{await page.waitForURL(/league-play\.html/);await page.waitForFunction(c=>document.body.dataset.rankedRun===c,company);await page.locator('#modal-root [data-action="closeModal"]').first().click({timeout:1500}).catch(()=>{})};
  const settings=async()=>{await page.goto(base+'/league-play.html?v='+Date.now()+'#settings');await page.waitForFunction(()=>document.documentElement.dataset.booted==='true');await loc('[data-action="rankedLogout"]').waitFor()};
  await click('#profile .primary');await inRun('Lagoon Labs');
  assert.match(await loc('.topbar-season, .world-screen').first().innerText().catch(()=>''),/./);
  if(n){
   await settings();await click('form[action*="from=link"] button');await click('#confirm-link');await inRun('Lagoon Labs');
  }
  await settings();await page.getByText('Google linked').first().waitFor();
  await checkSolo();
  await click('[data-action="rankedLogout"]');await page.waitForURL(/league\.html/);await loc('#enter').waitFor();
  await click('.nav-resume');await click('#google-resume button');
  await inRun('Lagoon Labs');
  await settings();await click('[data-action="rankedLogout"]');await loc('#enter').waitFor();
  await click('.nav-ranks');await loc('.rank-row').first().waitFor();
  const publicText=await loc('#ranks').innerText();
  assert.match(publicText,/Lagoon Labs/);
  assert.doesNotMatch(publicText,/Test Founder|0803123459|@example.test/);
  await click('.nav-resume');await field('code').fill(code);await click('#resume button');
  await inRun('Lagoon Labs');
  // A closed season keeps the run readable but stops moves.
  status='closed';await settings();
  assert.ok(await loc('.ranked-banner').count());assert.ok(await loc('[data-action="advance"]').first().isDisabled());
  await click('[data-action="rankedLogout"]');await loc('.kickoff').waitFor();
  assert.equal(await loc('#enter').count(),0);
  await click('.nav-resume');await loc('#resume').waitFor();
  await checkSolo();
  assert.deepEqual(errors,[]);
  console.log('PASS '+engine.name()+': 10 layouts, scrolling footer, separate standings, manual setup, Google fixture, validation, one join, recovery, full ranked game, Google link, sign out, resume and closed season');
 }finally{await browser.close()}
}
