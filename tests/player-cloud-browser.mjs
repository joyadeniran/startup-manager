import assert from 'node:assert/strict';
import {chromium,devices} from 'playwright';
import {createGame} from '../dist/engine.js';
const local=process.env.LEAGUE_URL,saveKey='startup-manager-2027:autosave';
assert.match(local||'',/^http:\/\/127\.0\.0\.1:\d+$/);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
async function signIn(page){
 const diagnostics=[];
 page.on('response',r=>{const u=new URL(r.url());if(u.pathname.startsWith('/api/player/'))diagnostics.push([u.pathname,r.status()])});
 await page.getByRole('button',{name:'Continue with Google'}).click();
 try{await page.getByText('Signed in. Nothing syncs until you choose it.').waitFor({timeout:12000})}
 catch(e){throw Error(JSON.stringify({routes:diagnostics,view:new URL(page.url()).pathname,status:await page.locator('#cloud-status').textContent({timeout:1500}).catch(()=>null)}),{cause:e})}
}
const read=p=>p.evaluate(k=>JSON.parse(localStorage.getItem(k))?.state,saveKey);
try{
 const desktop=await browser.newContext({viewport:{width:1280,height:853},reducedMotion:'reduce'});
 const p=await desktop.newPage();await p.goto(local);
 await p.getByRole('link',{name:'Sign in / Cloud saves'}).waitFor();
 await p.locator('[data-action=quickStart]').click();
 await p.locator('#modal-root [data-action=closeModal]').first().click();
 assert.equal(await p.getByRole('link',{name:'Save my career across devices'}).count(),0);
 await p.locator('.world-nav [data-action=worldView][data-id=talent]').click();
 await p.locator('.world-card [data-modal=hire]').click();
 await p.locator('#modal-root form[data-form=hire] button[type=submit]').click();
 await p.getByRole('link',{name:'Save my career across devices'}).click();
 await signIn(p);
 await p.getByText('No cloud copy yet.',{exact:false}).waitFor();
 const onDesktop=await read(p);
 await p.getByRole('button',{name:'Save my career to the cloud'}).click();
 await p.getByRole('button',{name:'Save cloud copy',exact:true}).click();
 await p.getByText('Cloud copy saved.',{exact:true}).waitFor();
 assert.deepEqual(await read(p),onDesktop);
 const phone=await browser.newContext({...devices['iPhone 13'],reducedMotion:'reduce'});
 const q=await phone.newPage();await q.goto(local+'/account.html');
 const localCareer=createGame({founderName:'Phone Founder',companyName:'Phone Guest Company',industry:'SaaS',location:'Lagos',capital:180000,seed:2030});
 await q.evaluate(({k,state})=>localStorage.setItem(k,JSON.stringify({version:1,state})),{k:saveKey,state:localCareer});
 await signIn(q);
 assert.equal(await q.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),true);
 await q.getByText('Saved in the cloud: Aster Labs',{exact:false}).waitFor();
 assert.equal((await read(q)).company.name,'Phone Guest Company');
 await q.getByRole('button',{name:'Load cloud career here'}).click();
 await q.getByRole('button',{name:'Load cloud career',exact:true}).click();
 try{await q.getByText('Career loaded on this device.',{exact:false}).waitFor({timeout:9000})}catch(e){throw Error('Restore status: '+await q.locator('#cloud-status').textContent(),{cause:e})}
 assert.deepEqual(await read(q),onDesktop);
 const slots=await q.evaluate(()=>JSON.parse(localStorage.getItem('startup-manager-2027:slots')));
 assert.equal(slots[0].state.company.name,'Phone Guest Company');
 await q.getByRole('link',{name:'Back to the game',exact:false}).click();
 await q.getByRole('button',{name:'Continue · Aster Labs',exact:true}).waitFor();
 await q.getByRole('button',{name:'Continue · Aster Labs',exact:true}).click();
 await q.locator('#world-canvas').waitFor();
 assert.equal((await read(q)).company.name,'Aster Labs');
 console.log('PASS actual game UI, passwordless sign-in fixture, explicit save, mobile cross-device load and local backup');
}finally{await browser.close()}
