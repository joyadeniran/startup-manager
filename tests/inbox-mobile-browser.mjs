// Run against the real offline game in an isolated static server, no production credentials.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium,webkit} from 'playwright';
const root=fileURLToPath(new URL('../dist/',import.meta.url));
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.webmanifest':'application/manifest+json'};
const server=createServer(async(req,res)=>{try{const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);const path=resolve(root,'.'+(pathname==='/'?'/index.html':pathname));if(!path.startsWith(resolve(root)+sep))throw Error('path');res.setHeader('Content-Type',mime[extname(path)]||'application/octet-stream');res.end(await readFile(path));}catch{res.statusCode=404;res.end('Not found')}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
try{
 for(const [engine,runner] of [['Chromium',chromium],['WebKit',webkit]].filter(([e])=>e!=='WebKit'||process.env.SKIP_WEBKIT!=='1')){
  const browser=await runner.launch({headless:true,...(engine==='Chromium'?{executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}: {})});
  try{
   for(const viewport of [{width:320,height:568},{width:390,height:844},{width:844,height:390},{width:768,height:1024},{width:1280,height:800}]){
    const page=await browser.newPage({viewport,hasTouch:viewport.width<901,reducedMotion:'reduce'});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    try{
     await page.goto(url);await page.locator('[data-action=titleSettings]').click();await page.locator('#modal-root [data-action=setGraphics]').selectOption('2d');await page.keyboard.press('Escape');
     await page.locator('[data-action=quickStart]').click();await page.getByRole('button',{name:'Explore myself'}).click();await page.keyboard.press('i');
     const first=page.locator('.v-message').first(),subject=await first.locator('strong').innerText();
     const compact=viewport.width<=900;
     if(compact){assert.equal(await page.locator('.v-message-detail').isVisible(),false);assert.equal(await first.locator('p').isVisible(),true)}
     await first.click();const detail=page.locator('.v-message-detail'),body=detail.locator('.v-message-body');await body.waitFor({state:'visible'});
     assert.equal(await detail.locator('h2').innerText(),subject);assert.ok((await body.innerText()).trim().length>0,'body text missing');
     if(compact){assert.equal(await page.locator('.v-message-list').isVisible(),false);assert.equal(await detail.locator('h2').evaluate(e=>document.activeElement===e),true);const back=detail.getByRole('button',{name:'Back to inbox'});assert.ok((await back.boundingBox()).height>=44);await body.scrollIntoViewIfNeeded();assert.ok(await body.isVisible());await back.click();assert.equal(await page.locator('.v-message-list').isVisible(),true);assert.equal(await detail.isVisible(),false);}
     else{assert.equal(await page.locator('.v-message-list').isVisible(),true);assert.equal(await detail.isVisible(),true)}
     assert.equal(await page.locator('.game-main').evaluate(e=>e.scrollWidth>e.clientWidth+1),false,'horizontal overflow');
     await page.getByRole('button',{name:'Ask Mira for advice'}).click();await body.waitFor({state:'visible'});assert.ok((await body.innerText()).trim());if(compact)assert.equal(await page.locator('.v-message-list').isVisible(),false,'Mira opens reader directly');
     assert.deepEqual(errors,[]);console.log('PASS '+engine+' inbox '+viewport.width+'x'+viewport.height);
    }finally{await page.close()}
   }
  }finally{await browser.close()}
 }
}finally{server.close()}
