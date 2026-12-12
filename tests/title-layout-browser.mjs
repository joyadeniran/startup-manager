// The title screen is the first thing every player sees. On desktop widths nothing in the
// menu column may spill into the 3D scene, the links under the buttons stay on one line each,
// and the scene's left edge stays under the dark fade (no bright strip).
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';

const root=fileURLToPath(new URL('../dist/',import.meta.url));
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.webmanifest':'application/manifest+json'};
const server=createServer(async(req,res)=>{try{const p=new URL(req.url,'http://localhost').pathname,path=resolve(root,'.'+decodeURIComponent(p==='/'?'/index.html':p));if(!path.startsWith(root.endsWith(sep)?root:root+sep))throw Error('bad');const body=await readFile(path);res.writeHead(200,{'Content-Type':mime[extname(path)]||'application/octet-stream','Cache-Control':'no-store'});res.end(body)}catch{res.writeHead(404);res.end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
const sizes=[[1920,1080],[1680,1050],[1440,900],[1280,800],[1210,1040],[1100,800],[1024,768],[900,1000],[800,900],[768,1024],[850,1100],[844,390]];
const failures=[];
try{
 for(const [width,height] of sizes){
  const ctx=await browser.newContext({viewport:{width,height}}),page=await ctx.newPage();
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.locator('.title-menu h1').waitFor({timeout:60000});
  await page.waitForTimeout(600);
  const r=await page.evaluate(()=>{
   const menu=document.querySelector('.title-menu'),art=document.querySelector('.title-art'),canvas=document.querySelector('.title-art canvas');
   const m=menu.getBoundingClientRect(),a=art.getBoundingClientRect(),c=canvas.getBoundingClientRect();
   const shade=getComputedStyle(art,'::before'),shadeLeft=a.left+parseFloat(shade.left||'0');
   const spill=[];
   for(const el of menu.querySelectorAll('h1,.eyebrow,.title-subtitle,.title-actions,.title-menu-extras > *')){
    const b=el.getBoundingClientRect();if(b.right>m.right+1)spill.push(`${el.tagName.toLowerCase()} "${el.textContent.trim().slice(0,24)}" ends at ${Math.round(b.right)} past ${Math.round(m.right)}`);
   }
   {const range=document.createRange();range.selectNodeContents(menu.querySelector('h1'));const t=range.getBoundingClientRect();if(t.right>m.right+1)spill.push(`headline text ends at ${Math.round(t.right)} past ${Math.round(m.right)}`);}
   const wrapped=[...menu.querySelectorAll('.title-menu-extras > *')].filter(el=>{const rg=document.createRange();rg.selectNodeContents(el);return new Set([...rg.getClientRects()].filter(x=>x.width>0).map(x=>Math.round(x.top))).size>1}).map(el=>el.textContent.trim());
   const body=document.querySelector('.title-body'),back=getComputedStyle(body,'::before'),bodyRect=body.getBoundingClientRect(),backRight=back.content&&back.content!=='none'&&back.position==='absolute'?m.right+Math.max(0,-parseFloat(back.right||'0'))-48:-Infinity,backFull=back.content&&back.content!=='none'&&Math.abs(parseFloat(back.height)-bodyRect.height)<2;
   if(getComputedStyle(body).display==='flex'&&back.content!=='none'&&back.content!=='normal')
    spill.push('desktop backdrop covers the stacked office scene');
   return {spill,wrapped,strip:((backRight>c.left+1&&backFull)||shadeLeft<=c.left)?0:Math.round(shadeLeft-c.left),h1:Math.round(document.querySelector('.title-menu h1').getBoundingClientRect().right)};
  });
  const tag=`${width}x${height}`;
  for(const s of r.spill)failures.push(`${tag}: ${s}`);
  if(r.wrapped.length)failures.push(`${tag}: links broken over lines: ${r.wrapped.join(', ')}`);
  if(width>760&&r.strip>0)failures.push(`${tag}: ${r.strip}px of the scene sits left of the dark fade`);
  await ctx.close();
  console.log((r.spill.length||r.wrapped.length||(width>760&&r.strip>0))?'FAIL':'PASS','title screen layout at',tag);
 }
 // Use the compatibility renderer to check the first-play controls independently of WebGL.
 const phone=await browser.newPage({viewport:{width:375,height:667}});
 await phone.goto(url);
 const press=action=>phone.locator(`[data-action="${action}"]:visible`).first().click();
 await press('titleSettings');
 await phone.locator('#modal-root [data-action="setGraphics"]').selectOption('2d');
 await press('toggleMotion');
 await phone.keyboard.press('Escape');
 await press('quickStart');
 await phone.waitForSelector('#modal-root [data-action="startTutorial"]');
 if(!await phone.locator('body').evaluate(el=>el.classList.contains('reduce-motion')))failures.push('Quick start reset reduced motion');
 const dialog=await phone.locator('.modal-dialog').boundingBox(),toast=await phone.locator('.toast').evaluateAll(els=>els[0]?.getBoundingClientRect().toJSON());
 if(toast&&toast.y<dialog.y+dialog.height&&toast.y+toast.height>dialog.y)failures.push('Toast covers the tutorial choices');
 await phone.getByRole('button',{name:'Explore myself'}).click();
 await press('autoAdvance');
 await phone.keyboard.press('Escape');
 if(!await phone.locator('[data-action="autoAdvance"]').isVisible())failures.push('Escape left a stale pause control');
 await press('autoAdvance');
 await press('toggleGraphics');
 await phone.keyboard.press('Escape');
 if(!await phone.locator('[data-action="autoAdvance"]').isVisible())failures.push('Graphics dialog left a stale pause control');
 // Fit the actual management content, allowing wide tables to scroll in their own wrapper.
 for(const [width,height,page] of [[320,568,'settings'],[320,568,'intelligence'],[768,1024,'products'],[844,390,'products']]){
  await phone.setViewportSize({width,height});
  await phone.locator('.world-menu summary').click();
  await phone.locator(`.world-menu [data-page="${page}"]`).click();
  const overflow=await phone.locator('.game-main,.v-panel-head,.v-button-grid,.topbar').evaluateAll(nodes=>
   nodes.filter(el=>el.scrollWidth>el.clientWidth+1||(el.matches('.topbar')&&el.scrollHeight>el.clientHeight+1)).map(el=>el.className));
  if(overflow.length)failures.push(`${width}x${height} ${page}: overflow in ${overflow.join(', ')}`);
  await phone.keyboard.press('h');
 }
 await phone.close();
}finally{await browser.close();server.close()}
assert.deepEqual(failures,[],failures.join('\n'));
