import assert from 'node:assert/strict';
import {chromium,devices} from 'playwright';
import {createGame} from '../dist/engine.js';
const local=process.env.LEAGUE_URL,saveKey='startup-manager-2027:autosave',P='./persistence.js?v='+JSON.parse((await import('node:fs')).readFileSync(new URL('../package.json',import.meta.url),'utf8')).version;
assert.match(local||'',/^http:\/\/127\.0\.0\.1:\d+$/);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
async function signIn(page){
 const diagnostics=[];
 page.on('response',r=>{const u=new URL(r.url());if(u.pathname.startsWith('/api/player/'))diagnostics.push([u.pathname,r.status()])});
 await page.getByRole('button',{name:'Continue with Google'}).click();
 try{await page.getByText('Signed in. A career syncs only after you save it to the cloud or load it here.').waitFor({timeout:12000})}
 catch(e){throw Error(JSON.stringify({routes:diagnostics,view:new URL(page.url()).pathname,status:await page.locator('#cloud-status').textContent({timeout:1500}).catch(()=>null)}),{cause:e})}
}
// Saves live in IndexedDB since 2.2.0-beta.5; read them through the game's own storage module.
const read=p=>p.evaluate(async m=>{const S=await import(m);await S.openStore();await S.refreshActive();return S.loadAuto()},P);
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
 await p.getByRole('heading',{name:'Cloud saves are on.'}).waitFor();
 assert.equal(await p.locator('#cloud-intro').isVisible(),false,'the guest pitch is hidden once signed in');
 await p.getByRole('button',{name:'Save my career to the cloud'}).click();
 await p.getByRole('heading',{name:'Save this career to the cloud?'}).waitFor();
 assert.equal(await p.locator('#cloud-delete-confirm').isVisible(),false,'saving never asks to type DELETE');
 await p.getByRole('button',{name:'Save cloud copy',exact:true}).click();
 try{await p.getByText('Cloud copy saved.',{exact:false}).waitFor({timeout:12000})}catch(e){throw Error('First cloud save status: '+await p.locator('#cloud-status').textContent({timeout:1500}).catch(()=>null),{cause:e})}
 await p.getByRole('button',{name:'Save my career to the cloud'}).click();
 await p.getByRole('heading',{name:'Replace your cloud copy?'}).waitFor();
 assert.equal(await p.locator('#cloud-delete-confirm').isVisible(),false,'replacing the cloud copy never asks to type DELETE');
 await p.getByText('In the cloud',{exact:true}).waitFor();
 await p.getByRole('button',{name:'Cancel',exact:true}).click();
 await p.locator('#cloud-delete').click();
 await p.getByRole('heading',{name:'Delete your cloud account?'}).waitFor();
 assert.equal(await p.locator('#cloud-delete-confirm').isVisible(),true,'deleting the cloud account still asks to type DELETE');
 await p.getByRole('button',{name:'Cancel',exact:true}).click();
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
 // The replace prompt on a phone: fits the screen, shows both copies, buttons reachable, no sideways scroll.
 await q.getByRole('button',{name:'Save my career to the cloud'}).click();
 await q.getByRole('heading',{name:'Replace your cloud copy?'}).waitFor();await q.getByText('In the cloud',{exact:true}).waitFor();
 const fit=await q.evaluate(()=>{const d=document.querySelector('#cloud-confirm').getBoundingClientRect(),b=[...document.querySelectorAll('#cloud-confirm button')].map(x=>x.getBoundingClientRect());return {inside:d.left>=0&&d.right<=innerWidth+1&&d.top>=0&&d.bottom<=innerHeight+1,buttons:b.every(r=>r.height>=40&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1),scroll:document.documentElement.scrollWidth<=innerWidth+2}});
 assert.deepEqual(fit,{inside:true,buttons:true,scroll:true},'replace prompt fits an iPhone screen');
 await q.getByRole('button',{name:'Cancel',exact:true}).click();
 const backup=await q.evaluate(async m=>{const S=await import(m);await S.openStore();await S.refreshActive();const first=S.slots()[0];return {meta:first,state:await S.loadSlot(first.id)}},P);
 assert.equal(backup.state.company.name,'Phone Guest Company','the legacy local career was migrated, then backed up before the cloud career replaced it');assert.equal(backup.meta.kind,'backup');
 await q.getByRole('link',{name:'Back to the game',exact:false}).click();
 await q.getByRole('button',{name:'Continue · Aster Labs',exact:true}).waitFor();
 await q.getByRole('button',{name:'Continue · Aster Labs',exact:true}).click();
 await q.locator('#world-canvas').waitFor();
 assert.equal((await read(q)).company.name,'Aster Labs');
 console.log('PASS actual game UI, passwordless sign-in fixture, explicit save, mobile cross-device load, phone replace prompt and local backup');
}finally{await browser.close()}
