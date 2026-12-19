// Serve local assets under a simulated production hostname to exercise the
// host guard. Every request is intercepted, even Google and form submission.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {OPEN_SEASON} from '../server/league-rules.js';

const base='https://startupmanager.app';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
try{
 for(const answer of ['yes','no','skip','private','google-only']){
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
    return r.fulfill({json:{ok:true,recoveryCode:'a'.repeat(64)}});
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
  const enabled=answer==='yes'||answer==='google-only';
  assert.equal(loads.length,0);
  assert.equal(await page.locator('[data-google-prompt]').isVisible(),answer!=='private');
  if(enabled||answer==='no')await click('[data-google-answer="'+(enabled?'yes':'no')+'"]');
  if(peer){
   await peer.waitForFunction(()=>document.querySelector('[data-google-analytics-preference]')?.getAttribute('aria-pressed')==='true');
   assert.equal(await peer.evaluate(()=>document.querySelectorAll('script[src*="googletagmanager"]').length),0);
   assert.equal(await peer.evaluate(()=>window.dataLayer?.length??0),0);
  }
  await click('[data-manual]');
  await field('company').fill('Lagoon Labs');await field('alias').fill('Lola');
  await click('#join .cta');
  await field('fullName').fill('Test Founder');await field('email').fill('other@example.test');
  await field('phone').fill('08031234591');await field('state').selectOption('Lagos');
  await click('#join .cta');
  for(const item of ['eligible','consent','agree'])await field(item).check();
  const sent=answer!=='private'&&answer!=='google-only';
  const recorded=sent?page.waitForRequest(r=>r.url()===base+'/api/analytics'&&r.postData().includes('league_entry')):null;
  await click('#join .cta');await page.locator('#recovery-code').waitFor();await recorded;
  assert.equal(joins.length,1);
  assert.doesNotMatch(JSON.stringify(joins),/linkedin|campaign|analytics/);
  assert.equal(await page.evaluate(()=>sessionStorage.getItem('sm27:ranked-notice')),'unchanged');
  const tags=await page.evaluate(()=>(window.dataLayer||[]).map(t=>Array.from(t)));
  assert.deepEqual(loads,enabled?['https://www.googletagmanager.com/gtag/js?id=G-TB8V6N3ND8']:[]);
  assert.equal(tags.filter(t=>t[0]==='config').length,Number(enabled));
  assert.deepEqual(tags.filter(t=>t[0]==='event').map(t=>[t[1],t[2].campaign_source]),enabled?[['league_entry','linkedin']]:[]);
  assert.equal(funnel.length>0,sent);
  for(const key of ['league_visit','league_entry'])assert.deepEqual(events.filter(e=>e.event===key).map(e=>e.detail),sent?['linkedin']:[]);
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
}finally{await browser.close()}
