// End-to-end offline play and background cloud sync (2.2.0-beta.5), against the isolated local Worker.
// Covers: offline start from the service-worker cache, offline progress saved locally, upload on reconnect,
// a two-device conflict that keeps both careers, and the stale-tab guard.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chromium} from 'playwright';
const local=process.env.LEAGUE_URL;
assert.match(local||'',/^http:\/\/127\.0\.0\.1:\d+$/);
const version=JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8')).version,P='./persistence.js?v='+version;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const errors=[];
const watch=page=>{page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|net::ERR_INTERNET_DISCONNECTED|ERR_NETWORK_CHANGED/.test(m.text()))errors.push(m.text())})};
const career=p=>p.evaluate(async m=>{const S=await import(m);await S.openStore();await S.refreshActive();return S.loadAuto()},P);
const cloud=p=>p.evaluate(()=>fetch('/api/player/status',{cache:'no-store'}).then(r=>r.json()).then(j=>j.save));
// The player API is rate limited (60 requests a minute per address), so poll gently.
const until=async(fn,what,ms=30000)=>{const end=Date.now()+ms;while(Date.now()<end){if(await fn())return;await new Promise(r=>setTimeout(r,1500))}throw Error('Timed out waiting for '+what)};
async function signIn(page){
 await page.goto(local+'/account.html');
 await page.getByRole('button',{name:'Continue with Google'}).click({noWaitAfter:true});
 try{await page.getByText('Signed in.',{exact:false}).waitFor({timeout:15000})}catch(e){throw Error('Sign-in did not finish at '+page.url()+': '+(await page.locator('body').innerText().catch(()=>'')).slice(0,300),{cause:e})}
}
async function advanceWeek(page){
 await page.locator('select[data-step]').first().selectOption('7');
 await page.locator('[data-action=advance]').first().click();
 await page.waitForTimeout(400);
 // A pending critical decision blocks time; postpone it so the run is deterministic.
 for(let i=0;i<3&&await page.locator('[data-action=postponeMessage]').count();i++){await page.locator('[data-action=postponeMessage]').first().click();await page.waitForTimeout(250);await page.locator('select[data-step]').first().selectOption('7');await page.locator('[data-action=advance]').first().click();await page.waitForTimeout(400)}
}
const closeTour=async p=>{const b=p.locator('#modal-root [data-action=closeModal]');if(await b.count())await b.first().click()};
// Start with a fresh rate-limit window after the preceding account tests.
if(!process.env.SKIP_RATE_WAIT)await new Promise(r=>setTimeout(r,61000));
try{
 // Device A: start a career, link it to the cloud once.
 const a=await browser.newContext({viewport:{width:1280,height:800},reducedMotion:'reduce'});
 const pa=await a.newPage();watch(pa);
 await pa.goto(local);await pa.locator('[data-action=quickStart]').click();await closeTour(pa);
 await until(async()=>(await career(pa))?.company?.name==='Aster Labs','career saved locally');
 await signIn(pa);
 await pa.getByRole('button',{name:'Save my career to the cloud'}).click();
 // The fixture account may already hold a copy from the preceding test, so either confirmation applies.
 try{await pa.getByRole('button',{name:/^(Save|Replace) cloud copy$/}).click({timeout:10000})}catch(e){throw Error('No confirm. Status: '+await pa.locator('#cloud-status').textContent()+' | local: '+await pa.locator('#cloud-local').textContent()+' | disabled: '+await pa.locator('#cloud-save').isDisabled()+' | errors: '+errors.join(' / '),{cause:e})}
 await pa.getByText('Cloud copy saved.',{exact:false}).waitFor();
 const linked=await cloud(pa);assert.equal(linked.company,'Aster Labs');assert.equal(linked.day,0);
 // Back in the game: the service worker has cached the game. Go offline and keep playing.
 await pa.goto(local);await pa.locator('[data-action=continueCareer]').click();
 await until(()=>pa.evaluate(()=>!!navigator.serviceWorker?.controller),'service worker control',30000);
 await a.setOffline(true);
 await pa.reload();
 await pa.locator('[data-action=continueCareer]').waitFor({timeout:15000});// the game opened with no network
 await pa.locator('[data-action=continueCareer]').click();
 await pa.evaluate(()=>dispatchEvent(new Event('offline')));
 const before=(await career(pa)).day;
 await advanceWeek(pa);
 const offlineDay=(await career(pa)).day;assert.ok(offlineDay>before,'offline progress saved on this device');
 await pa.locator('#save-chip').filter({hasText:'Offline'}).waitFor({timeout:8000});
 // Reconnect: the saved progress uploads with the expected revision.
 await a.setOffline(false);await pa.evaluate(()=>dispatchEvent(new Event('online')));
 await until(async()=>(await cloud(pa))?.day===offlineDay,'upload after reconnecting');
 console.log('PASS offline start from cache, offline progress saved locally and uploaded on reconnect');

 // Device B loads the cloud career, then both devices play on.
 const b=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
 const pb=await b.newPage();watch(pb);
 await signIn(pb);
 await pb.getByRole('button',{name:'Load cloud career here'}).click();
 await pb.getByRole('button',{name:'Load cloud career',exact:true}).click();
 await pb.getByText('Career loaded on this device.',{exact:false}).waitFor();
 await pb.goto(local);await pb.locator('[data-action=continueCareer]').click();
 await advanceWeek(pb);const bDay=(await career(pb)).day;
 await pb.evaluate(()=>dispatchEvent(new Event('online')));
 await until(async()=>(await cloud(pb))?.day===bDay,'device B upload');
 await advanceWeek(pa);const aDay=(await career(pa)).day;
 await pa.evaluate(()=>dispatchEvent(new Event('online')));
 await pa.locator('#modal-root').getByText('This career changed on two devices').waitFor({timeout:15000});
 assert.equal((await cloud(pa)).day,bDay,'the other device\'s cloud copy was not overwritten');
 await pa.locator('[data-action=cloudKeepDevice]').click();
 await until(async()=>(await cloud(pa))?.day===aDay,'keeping this device uploads it');
 const kept=await pa.evaluate(async m=>{const S=await import(m);await S.openStore();await S.refreshActive();return S.slots().filter(s=>s.name.startsWith('Cloud copy'))},P);
 assert.equal(kept.length,1,'the cloud copy was kept as a backup on this device');assert.equal(kept[0].day,bDay);
 console.log('PASS two-device conflict asks, never overwrites silently, and keeps both careers');

 // Stale tab: a second tab on device A holds an older revision and must not overwrite.
 const pa2=await a.newPage();watch(pa2);await pa2.goto(local);await pa2.locator('[data-action=continueCareer]').click();
 await advanceWeek(pa);const latest=(await career(pa)).day;
 await pa2.waitForTimeout(500);
 await pa2.locator('#modal-root').getByText('This career continued in another tab').waitFor({timeout:8000});
 await pa2.close();
 assert.equal((await career(pa)).day,latest,'closing the stale tab did not roll progress back');
 console.log('PASS a stale tab is paused and cannot roll back newer progress');
 assert.deepEqual(errors,[],'no page errors');
}finally{await browser.close()}
