// Browser check for the founder-chosen equity offer: live caution, confirmation, and the saved cap table.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';

const root=fileURLToPath(new URL('../dist/',import.meta.url));
const out=fileURLToPath(new URL('../artifacts/equity-browser/',import.meta.url));
await mkdir(out,{recursive:true});
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.webmanifest':'application/manifest+json'};
const server=createServer(async(req,res)=>{try{const p=new URL(req.url,'http://localhost').pathname,path=resolve(root,'.'+decodeURIComponent(p==='/'?'/index.html':p));if(!path.startsWith(root.endsWith(sep)?root:root+sep))throw Error('bad');const body=await readFile(path);res.writeHead(200,{'Content-Type':mime[extname(path)]||'application/octet-stream','Cache-Control':'no-store'});res.end(body)}catch{res.writeHead(404);res.end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url='http://127.0.0.1:'+server.address().port;
const V=JSON.parse(await readFile(new URL('../package.json',import.meta.url),'utf8')).version;
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
const errors=[];
try{
 for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
  const ctx=await browser.newContext({viewport,reducedMotion:'reduce'}),page=await ctx.newPage();
  page.on('pageerror',e=>errors.push(String(e)));
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.locator('[data-action="quickStart"]').first().click({timeout:60000});
  const close=page.locator('#modal-root [data-action="closeModal"]').first();try{await close.waitFor({timeout:8000});await close.click()}catch{}
  await page.locator('.world-nav [data-action="worldView"][data-id="talent"]').first().click({timeout:60000});
  await page.locator('.world-card [data-modal="hire"]').first().click({timeout:60000});
  const form=page.locator('#modal-root form[data-form="hire"]'),box=page.locator('#equity-caution');
  await form.waitFor();
  assert.equal(await box.isHidden(),true,'no caution before any equity');
  await form.locator('input[name="equity"]').fill('1.5');
  assert.equal(await box.isHidden(),true,'no caution for a median grant');
  await form.locator('input[name="equity"]').fill('12');
  await box.waitFor({state:'visible'});
  assert.match(await box.textContent(),/co-founder/);
  await page.screenshot({path:out+`caution-${viewport.width}.png`});
  const salary=await form.locator('input[name="salary"]').inputValue();
  await form.locator('button[type="submit"]').click();
  const confirm=page.locator('#modal-root [data-action="confirmPending"]');
  await confirm.waitFor({timeout:10000});
  assert.match(await page.locator('#modal-root').textContent(),/12% of the company/);
  await page.screenshot({path:out+`confirm-${viewport.width}.png`});
  await confirm.click();
  await page.waitForFunction(async v=>{const S=await import('./persistence.js?v='+v);await S.openStore();await S.refreshActive();const s=S.loadAuto();return s&&s.capTable.some(h=>h.role==='Employee equity'&&Math.abs(h.shares-12)<1e-9)},V,{timeout:20000});
  assert.ok(+salary>=500);
  await ctx.close();
  console.log('PASS equity offer caution, confirmation and saved cap table at',viewport.width+'px');
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close();server.close()}
