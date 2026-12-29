// Serve local assets under a simulated production hostname to exercise the
// host guard. Every request is intercepted, even Google and form submission.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {OPEN_SEASON} from '../server/league-rules.js';

const base='https://startupmanager.app';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
try{
 for(const answer of ['yes','no','skip','private','google-only','ads-only','ads-and-ga','ads-revoked','ads-rejected','ads-200']){
  const context=await browser.newContext({serviceWorkers:'block',viewport:{width:360,height:740},reducedMotion:'reduce'});
  const errors=[],events=[],loads=[],funnel=[],joins=[];
  await context.route('**/*',async r=>{
   const req=r.request(),url=new URL(req.url()),p=url.pathname;
   if(url.hostname==='www.googletagmanager.com'){
    loads.push(req.url());
    return r.fulfill({contentType:'application/javascript',body:'/* local stub */'});
   }
   if(url.origin!==base)return r.abort();
   if(p==='/api/league/season')return r.fulfill({json:{ok:true,season:{...OPEN_SEASON,status:'open'}}});
   if(p==='/api/league/state')return r.fulfill({status:401,json:{ok:false,error:'Signed out'}});
   if(p==='/api/player/available')return r.fulfill({json:{ok:true,publicEntry:true}});
   if(p==='/api/player/league-status')return r.fulfill({json:{ok:true}});
   if(p==='/api/league/join'){
    joins.push(req.postDataJSON());
    if(answer==='ads-rejected'&&joins.length===1)return r.fulfill({status:409,json:{ok:false,error:'Test rejection'}});
    return r.fulfill({status:answer==='ads-200'?200:201,json:{ok:true,recoveryCode:'a'.repeat(64)}});
   }
   if(p==='/api/analytics'||p==='/api/funnel'){
    if(req.headers().origin!==base)errors.push('missing same-origin header on '+p);
    if((req.headers().referer||'').includes('?'))errors.push('query in referrer');
    if(p==='/api/funnel')funnel.push(req.postDataJSON());
    else events.push(...req.postDataJSON().events);
    return r.fulfill({status:204});
   }
   if(!/^\/[a-z0-9_/-]+\.(svg|html|woff2|js|css|png)$/i.test(p))return r.abort();
   return r.fulfill({path:'dist'+p});
  });
  // An existing peer receives the opt-in through storage. It must not count a visit.
  const peer=answer==='yes'?await context.newPage():null;
  if(peer){
   await peer.goto(base+'/league.html');
   await peer.waitForFunction(()=>document.querySelector('[data-google-analytics-preference]')?.getAttribute('aria-pressed')==='false');
  }
  const page=await context.newPage();
  page.setDefaultTimeout(10000);
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(answer=>{
   if(answer==='private')Object.defineProperty(navigator,'globalPrivacyControl',{value:true});
   if(answer==='google-only')localStorage.setItem('sm27:gameplay-analytics:v1','no');
   sessionStorage.setItem('sm27:ranked-notice','unchanged');
  },answer);
  await page.goto(base+'/league.html?utm_source=linkedin&utm_medium=social&utm_campaign=founders_league_dec_2026&extra=secret');
  const click=selector=>page.locator(selector).click(),field=name=>page.locator('#join [name="'+name+'"]');
  await click('#enter');
  await page.locator('[data-manual]').waitFor();
  const enabled=['yes','google-only','ads-and-ga'].includes(answer);
  const adsEnabled=answer.startsWith('ads-'),adsActive=adsEnabled&&answer!=='ads-revoked';
  assert.equal(loads.length,0);
  assert.equal(await page.locator('[data-google-prompt]').isVisible(),answer!=='private');
  if(enabled||answer==='no')await click('[data-google-answer="'+(enabled?'yes':'no')+'"]');
  if(adsEnabled)await click('[data-ads-answer="yes"]');
  if(peer){
   await peer.waitForFunction(()=>document.querySelector('[data-google-analytics-preference]')?.getAttribute('aria-pressed')==='true');
   assert.equal(await peer.evaluate(()=>document.querySelectorAll('script[src*="googletagmanager"]').length),0);
   assert.equal(await peer.evaluate(()=>window.dataLayer?.length??0),0);
  }
  await click('[data-manual]');
  if(answer==='ads-revoked'){await click('#preferences');await click('[data-ads-measurement-preference]');await click('#privacy-choices form button')}
  await field('company').fill('Lagoon Labs');await field('alias').fill('Lola');
  await click('#join .cta');
  await field('fullName').fill('Test Founder');await field('email').fill('other@example.test');
  await field('phone').fill('08031234591');await field('state').selectOption('Lagos');
  await click('#join .cta');
  for(const item of ['eligible','consent','agree'])await field(item).check();
  const sent=answer!=='private'&&answer!=='google-only';
  const recorded=sent&&answer!=='ads-200'?page.waitForRequest(r=>r.url()===base+'/api/analytics'&&r.postData().includes('league_entry')):null;
  await click('#join .cta');if(answer==='ads-rejected'){await page.getByText('Test rejection').waitFor();assert.equal(await page.evaluate(()=>Array.from(window.dataLayer||[]).filter(t=>t[0]==='event'&&t[1]==='conversion').length),0);await click('#join .cta')}await page.locator('#recovery-code').waitFor();await recorded;
  assert.equal(joins.length,answer==='ads-rejected'?2:1);
  assert.doesNotMatch(JSON.stringify(joins),/linkedin|campaign|analytics/);
  assert.equal(await page.evaluate(()=>sessionStorage.getItem('sm27:ranked-notice')),'unchanged');
  const tags=await page.evaluate(()=>(window.dataLayer||[]).map(t=>Array.from(t)));
  assert.deepEqual(loads,enabled?['https://www.googletagmanager.com/gtag/js?id=G-TB8V6N3ND8']:adsEnabled?['https://www.googletagmanager.com/gtag/js?id=AW-18664443401']:[]);
  assert.equal(tags.filter(t=>t[0]==='config').length,Number(enabled)+Number(adsEnabled));
  assert.deepEqual(tags.filter(t=>t[0]==='event'&&t[1]!=='conversion').map(t=>[t[1],t[2].campaign_source]),enabled?[['league_entry','linkedin']]:[]);
  const conversions=tags.filter(t=>t[0]==='event'&&t[1]==='conversion');assert.equal(conversions.length,adsActive&&answer!=='ads-200'?1:0);
  if(conversions.length)assert.equal(conversions[0][2].send_to,'AW-18664443401/h9QHCKOO5NcdEImc88NF');
  assert.equal(funnel.length>0,sent);
  if(answer==='ads-200')assert.equal(events.filter(e=>e.event==='league_entry').length,0);
  else for(const key of ['league_visit','league_entry'])assert.deepEqual(events.filter(e=>e.event===key).map(e=>e.detail),sent?['linkedin']:[]);
  assert.doesNotMatch(JSON.stringify([events,funnel,tags]),/secret|Lagoon|Lola|Test Founder|other@|08031234591|a{64}/);
  assert.deepEqual(errors,[]);
  if(peer){
   await peer.evaluate(()=>localStorage.setItem('sm27:google-analytics:v1','no'));
   await page.waitForFunction(()=>window['ga-disable-G-TB8V6N3ND8']===true);
   console.log('PASS cross-tab opt-in counts one visit and remote revocation disables GA4');
  }
  await context.close();
  console.log('PASS isolated league registration and campaign privacy',answer);
 }
 // Actual paid ad final URL is the game homepage. Prove the complete
 // home -> League -> confirmed registration path without any external requests.
 for(const answer of ['accept','skip','revoke']){
  const context=await browser.newContext({serviceWorkers:'block',viewport:{width:390,height:844},reducedMotion:'reduce'});
  const loads=[],joins=[];
  await context.route('**/*',async r=>{
   const req=r.request(),u=new URL(req.url()),p=u.pathname;
   if(u.hostname==='www.googletagmanager.com'){loads.push(req.url());return r.fulfill({contentType:'application/javascript',body:'/* stub */'})}
   if(u.origin!==base)return r.abort();
   if(p==='/api/league/season')return r.fulfill({json:{ok:true,season:{...OPEN_SEASON,status:'open'}}});
   if(p==='/api/league/state')return r.fulfill({status:401,json:{ok:false,error:'Signed out'}});
   if(p==='/api/player/available')return r.fulfill({json:{ok:true,publicEntry:true}});
   if(p==='/api/player/league-status')return r.fulfill({json:{ok:true}});
   if(p==='/api/league/join'){joins.push(req.postDataJSON());return r.fulfill({status:201,json:{ok:true,recoveryCode:'b'.repeat(64)}})}
   if(p==='/api/analytics'||p==='/api/funnel'){assert.doesNotMatch(req.postData()||'',/opaque-click|unrelated-secret/);return r.fulfill({status:204})}
   if(p==='/')return r.fulfill({path:'dist/index.html'});
   if(!/^\/[a-z0-9_./-]+\.(svg|html|woff2|js|css|png|webmanifest|json|jpg|webp)$/i.test(p))return r.abort();
   return r.fulfill({path:'dist'+p});
  });
  const page=await context.newPage();
  page.setDefaultTimeout(20000);
  await page.goto(base+'/?utm_source=google&utm_medium=cpc&utm_campaign=sm27_nigeria_launch&gclid=opaque-click&extra=unrelated-secret');
  await page.locator('.title-menu a[href="./league.html"]').waitFor();
  assert.equal(loads.length,0);
  assert.equal(await page.evaluate(()=>sessionStorage.getItem('sm27:ads-click:v1')),null);
  if(answer!=='skip'){
   page.once('dialog',d=>d.accept());
   await page.locator('.title-menu [data-ads-measurement-preference]').click();
   await page.waitForFunction(()=>document.querySelector('.title-menu [data-ads-measurement-preference]')?.getAttribute('aria-pressed')==='true');
   const data=await page.evaluate(()=>Array.from(window.dataLayer||[],x=>Array.from(x)));
   assert.equal(data.filter(x=>x[0]==='event'&&x[1]==='conversion').length,0);
   assert.match(data.find(x=>x[0]==='config')[2].page_location,/gclid=opaque-click/);
   assert.doesNotMatch(JSON.stringify(data),/unrelated-secret/);
  }
  await page.locator('.title-menu a[href="./league.html"]').click();
  await page.locator('#enter').click();
  await page.locator('[data-manual]').waitFor();
  if(answer==='revoke'){
   await page.locator('[data-manual]').click();
   await page.locator('#preferences').click();
   await page.locator('[data-ads-measurement-preference]').click();
   await page.locator('#privacy-choices form button').click();
   assert.equal(await page.evaluate(()=>sessionStorage.getItem('sm27:ads-click:v1')),null);
  }
  if(answer==='skip'){
   await page.locator('[data-ads-answer="no"]').click();
   assert.equal(await page.evaluate(()=>sessionStorage.getItem('sm27:ads-click:v1')),null);
  }
  if(answer!=='revoke')await page.locator('[data-manual]').click();
  const field=name=>page.locator('#join [name="'+name+'"]'),next=()=>page.locator('#join .cta').click();
  await field('company').fill('Lagoon Labs');await field('alias').fill('Lola');await next();
  await field('fullName').fill('Test Founder');await field('email').fill('other@example.test');
  await field('phone').fill('08031234591');await field('state').selectOption('Lagos');await next();
  for(const item of ['eligible','consent','agree'])await field(item).check();
  assert.equal(await page.evaluate(()=>Array.from(window.dataLayer||[],x=>Array.from(x)).filter(x=>x[0]==='event'&&x[1]==='conversion').length),0);
  await next();await page.locator('#recovery-code').waitFor();
  const tags=await page.evaluate(()=>Array.from(window.dataLayer||[],x=>Array.from(x)));
  const conversion=tags.filter(x=>x[0]==='event'&&x[1]==='conversion');
  assert.equal(joins.length,1);assert.equal(conversion.length,answer==='accept'?1:0);
  if(conversion.length){assert.match(conversion[0][2].page_location,/\/league.html\?gclid=opaque-click$/);assert.equal(conversion[0][2].send_to,'AW-18664443401/h9QHCKOO5NcdEImc88NF')}
  assert.equal(await page.evaluate(()=>sessionStorage.getItem('sm27:ads-click:v1')),null);
  assert.doesNotMatch(JSON.stringify([joins,tags]),/unrelated-secret/);
  if(answer==='skip')assert.equal(loads.length,0);
  await context.close();
  console.log('PASS paid ad actual landing path, confirmed signup and consent',answer);
 }
}finally{await browser.close()}
