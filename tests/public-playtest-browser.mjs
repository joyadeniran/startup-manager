import assert from 'node:assert/strict';
import {chromium,devices} from 'playwright';
const url=process.env.LEAGUE_URL;
assert.match(url||'',/^http:\/\/127\.0\.0\.1:\d+$/,'Use an isolated local Worker');
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const checkinReport=()=>fetch(url+'/api/league/admin/playtest',{method:'POST',headers:{Authorization:'Bearer '+process.env.LEAGUE_ADMIN_TOKEN,'Content-Type':'application/json'},body:'{}'}).then(r=>r.json());
const start=async(page,path='/',choice)=>{
 await page.goto(url+path);await page.locator('[data-action=quickStart]').waitFor();
 if(choice)await page.locator('[data-analytics-answer='+choice+']').click();
 await page.locator('[data-action=quickStart]').click();
 await page.locator('#modal-root [data-action=closeModal]').first().click();
};
const move=async page=>{
 const staff=await page.evaluate(()=>JSON.parse(localStorage.getItem('startup-manager-2027:autosave')).state.employees.length);
 await page.locator('.world-nav [data-action="worldView"][data-id="talent"]').click();
 await page.locator('.world-card [data-modal="hire"]').click();
 await page.locator('#modal-root form[data-form="hire"] button[type="submit"]').click();
 await page.waitForFunction(n=>JSON.parse(localStorage.getItem('startup-manager-2027:autosave')).state.employees.length===n+1,staff);
};
const firstMoves=async()=>{
 const r=await fetch(url+'/api/league/admin/gameplay',{method:'POST',headers:{Authorization:'Bearer '+process.env.LEAGUE_ADMIN_TOKEN,'Content-Type':'application/json'},body:'{}'});
 return (await r.json()).metrics.counts.filter(x=>x.event==='first_move').reduce((n,x)=>n+x.count,0);
};
try{
 const publicContext=await browser.newContext({...devices['iPhone 13'],reducedMotion:'reduce'});
 const publicPage=await publicContext.newPage(),requests=[];
 publicPage.on('request',r=>{if(/\/api\/(analytics|playtest)$/.test(r.url()))requests.push(r.url())});
 await publicPage.goto(url);await publicPage.locator('[data-analytics-choice]').waitFor();
 assert.ok(await publicPage.locator('[data-analytics-answer=no]').isVisible());
 assert.equal(await publicPage.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),true);
 await start(publicPage,'/','no');await move(publicPage);
 await publicPage.goto(url+'/privacy.html');assert.deepEqual(requests,[]);
 await publicContext.close();
 console.log('PASS mobile menu and no-account play without analytics or check-in');
 const consent=await browser.newContext({viewport:{width:1280,height:900},reducedMotion:'reduce'});
 const p=await consent.newPage(),events=[];
 p.on('request',r=>{if(r.url().endsWith('/api/analytics'))events.push(...r.postDataJSON().events)});
 const recorded=await firstMoves();
 await start(p,'/','yes');await move(p);
 await p.locator('button[data-action=advance]:visible').first().click();
 await p.waitForFunction(()=>sessionStorage.getItem('sm27:analytics:session:v1:move:offline')==='yes');
 for(let i=0;i<30&&await firstMoves()===recorded;i++)await new Promise(resolve=>setTimeout(resolve,500));
 assert.equal(await firstMoves(),recorded+1);
 assert.deepEqual(events.filter(e=>e.event==='first_move').map(e=>e.detail),['people']);
 await consent.close();
 console.log('PASS opted-in first move recorded once; no unique-player claim');
 const before=(await checkinReport()).count,c=await browser.newContext({...devices['iPhone 13'],reducedMotion:'reduce'}),q=await c.newPage();
 await start(q,'/?playtest=1');
 assert.equal(await q.locator('.playtest-checkin').count(),0);
 await move(q);await q.locator('.playtest-checkin input').fill('Browser QA');
 await q.locator('.playtest-checkin button[type=submit]').click();
 await q.getByText('Check-in sent.',{exact:true}).waitFor();
 assert.equal((await checkinReport()).count,before+1);
 await c.close();
 console.log('PASS mobile playtest: after a real move, optional nickname reaches owner report without analytics consent');
}finally{await browser.close()}
