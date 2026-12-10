// Real browser emulation, not physical device/GPU certification.
import assert from 'node:assert/strict';
import {devices,webkit} from 'playwright';
import {join} from 'node:path';

const SAVE='startup-manager-2027:autosave';
const TIMEOUT=20000, SCENE_TIMEOUT=60000;
const matrix=[
 ['small-phone','iPhone SE',320,568],
 ['iphone-portrait','iPhone 13',390,844],
 ['android-portrait','Pixel 7',412,915],
 ['compact-landscape','iPhone SE',667,375],
 ['iphone-landscape','iPhone 13',844,390],
 ['tablet-portrait','iPad Mini',768,1024],
 ['tablet-landscape','iPad Mini',1024,768],
];
const lowMatrix=matrix.filter(([name])=>['iphone-portrait','iphone-landscape'].includes(name));
const safariMatrix=matrix.filter(([name])=>['iphone-portrait','iphone-landscape','tablet-portrait','tablet-landscape'].includes(name));
const contextOptions=([name,device,width,height])=>{
 const preset=devices[device];
 assert.ok(preset,`Unknown Playwright device: ${device}`);
 const {defaultBrowserType,...descriptor}=preset;
 return {...descriptor,viewport:{width,height},screen:{width,height},deviceScaleFactor:1,
   isMobile:true,hasTouch:true,reducedMotion:'reduce',locale:'en-US',timezoneId:'UTC'};
};
const saved=page=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)||'null')?.state,SAVE);
const tap=(page,selector)=>page.locator(selector).first().tap({timeout:TIMEOUT});
const visible=(page,selector)=>page.locator(selector).first().waitFor({state:'visible',timeout:TIMEOUT});
const closeModal=page=>tap(page,'#modal-root .modal-close');
const worldNav=id=>`.world-nav [data-action="worldView"][data-id="${id}"]`;

// Exported so the geometry/hit-test assertions can be tested independently.
// Vertical scrolling inside title, setup, workspace, modal, and card containers
// is legitimate; an off-screen/clipped *fixed navigation control* is not.
export async function auditLayout(page,region){
 const expected=page.viewportSize();
 assert.ok(expected,'Explicit viewport required for mobile layout audit');
 const result=await page.evaluate(({region,expected})=>{
  const tolerance=2, problems=[], boxes={};
  // Mobile browsers can expand innerWidth when content overflows. Compare to
  // the configured CSS viewport, never to that expanded layout viewport.
  const {width:w,height:h}=expected;
  if(innerWidth>w+tolerance)problems.push(`layout viewport overflow: ${innerWidth} > ${w}`);
  const rect=e=>{const r=e.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height}};
  const isVisible=e=>{const r=rect(e),s=getComputedStyle(e);return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none'&&!e.closest('[hidden]')};
  const get=selector=>Array.from(document.querySelectorAll(selector)).filter(isVisible);
  const add=(name,e,{vertical=false,required=false}={})=>{
   if(!e){if(required)problems.push(`${name}: missing/hidden`);return null}
   const r=rect(e);boxes[name]=r;
   if(r.left < -tolerance||r.right>w+tolerance)problems.push(`${name}: horizontal clipping`);
   if(vertical&&(r.top < -tolerance||r.bottom>h+tolerance))problems.push(`${name}: vertical clipping`);
   return r;
  };
  const box=(s,options)=>add(s,get(s)[0],options);
  const separate=(a,b)=>{if(!a||!b)return;const x=boxes[a],y=boxes[b];if(x&&y&&Math.min(x.right,y.right)-Math.max(x.left,y.left)>tolerance&&Math.min(x.bottom,y.bottom)-Math.max(x.top,y.top)>tolerance)problems.push(`${a} overlaps ${b}`)};
  const pairs=keys=>{for(let i=0;i<keys.length;i++)for(let j=i+1;j<keys.length;j++)separate(keys[i],keys[j])};
  const noScrollX=(s)=>{const e=get(s)[0];if(e&&e.scrollWidth>e.clientWidth+tolerance)problems.push(`${s}: horizontal content overflow (${e.scrollWidth} > ${e.clientWidth})`)};
  const hit=(name,e)=>{if(!e||e.disabled)return;const r=rect(e),x=(r.left+r.right)/2,y=(r.top+r.bottom)/2,top=document.elementFromPoint(x,y);if(!top||!e.contains(top))problems.push(`${name}: center not tappable (${top?.tagName||'outside viewport'})`)};
  const required={required:true,vertical:true};
  if(document.documentElement.scrollWidth>w+tolerance)problems.push(`document overflow: ${document.documentElement.scrollWidth} > ${w}`);
  if(document.body.scrollWidth>w+tolerance)problems.push(`body overflow: ${document.body.scrollWidth} > ${w}`);
  if(region==='world'||region==='menu'){
   box('.world-screen',required);noScrollX('.world-screen');
   for(const s of ['.world-hud','.world-bottom','.world-stage'])box(s,required);
   for(const s of ['.world-brand','.world-metrics','.world-clock'])box(s,required);
   pairs(['.world-brand','.world-metrics','.world-clock']);
   separate('.world-hud','.world-bottom');
   // In landscape and desktop-like tablet layouts the stage intentionally sits
   // behind the HUD and side cards. Only the stacked portrait regions separate.
   const stacked=matchMedia('(max-width: 850px) and (orientation: portrait)').matches;
   if(stacked){separate('.world-hud','.world-stage');separate('.world-stage','.world-bottom');box('.world-overlay',{vertical:true});pairs(['.world-stage','.world-overlay','.world-bottom']);}
   for(const s of ['.world-alert','.world-growth'])box(s,{vertical:true});
   pairs(['.world-hud','.world-alert','.world-growth','.world-bottom']);
   // Cards in portrait can be taller than their intentional scroll container.
   box('.world-card',{vertical:!stacked});noScrollX('.world-card');
   if(!stacked)pairs(['.world-hud','.world-card','.world-bottom']);
   if(region==='menu'){
    box('.world-menu[open] .world-menu-content',required);noScrollX('.world-menu[open] .world-menu-content');
   }else{
    const selector='.world-nav > button,.world-menu summary,.world-continue button,.world-continue select,.world-camera button,.world-tools button';
    const controls=get(selector).map((e,i)=>{const name=`nav:${i}:${e.dataset.action||e.dataset.page||e.tagName}:${e.dataset.id||''}`;add(name,e,{vertical:true});hit(name,e);return name});
    if(controls.length<8)problems.push(`too few visible navigation controls: ${controls.length}`);
    pairs(controls);
   }
  }else if(region==='title'){
   for(const s of ['.title-screen','.title-menu','.title-actions','.title-art'])box(s,{required:true});
   noScrollX('.title-screen');noScrollX('.title-actions');
  }else if(region==='setup'){
   for(const s of ['.setup-screen','#career-form','.setup-grid','.setup-start'])box(s,{required:true});
   noScrollX('.setup-screen');noScrollX('#career-form');
  }else if(region==='shell'){
   for(const s of ['.shell','.topbar','.game-main','.game-footer'])box(s,required);
   pairs(['.topbar','.game-main','.game-footer']);noScrollX('.game-main');
   for(const s of ['.department-window','.v-message-detail','.deal-stage'])box(s);
  }else if(region==='modal'){
   box('#modal-root .modal-dialog',required);noScrollX('#modal-root .modal-dialog');
   const e=get('#modal-root .modal-close')[0];add('modal close',e,required);hit('modal close',e);
  }else problems.push(`unknown audit region: ${region}`);
  return {viewport:{width:w,height:h},actualViewport:{width:innerWidth,height:innerHeight},boxes,problems};
 },{region,expected});
 return result;
}

async function scene(page,id,renderer,mode){
 // Workspace and title canvases may legitimately be above the current scroll position.
 await page.locator(id).scrollIntoViewIfNeeded({timeout:TIMEOUT});
 await page.waitForFunction(({id,renderer,mode})=>{
  const c=document.querySelector(id),r=c?.getBoundingClientRect();
  if(!c||!r||r.width<=0||r.height<=0||c.width<=0||c.height<=0)return false;
  if(renderer==='low')return c.dataset.renderer==='webgl'&&c.dataset.graphics==='low'&&Number(c.dataset.renderedFrames)>0&&c.dataset.sceneMode===mode&&c.parentElement?.dataset.sceneState==='ready';
  return c.dataset.renderer==='2d'&&c.parentElement?.dataset.sceneState==='fallback';
 },{id,renderer,mode},{timeout:SCENE_TIMEOUT});
 return page.locator(id).evaluate(c=>({renderer:c.dataset.renderer,graphics:c.dataset.graphics||null,mode:c.dataset.sceneMode||null,frames:Number(c.dataset.renderedFrames||0),width:c.width,height:c.height,status:c.parentElement?.dataset.sceneState}));
}
async function switchQuality(page,scope,quality){
 await tap(page,`${scope} [data-action="toggleGraphics"]`);
 await visible(page,'#modal-root select[data-action="setGraphics"]');
 // Native picker choice is Playwright selectOption, not a physical picker gesture.
 await page.locator('#modal-root select[data-action="setGraphics"]').selectOption(quality);
 await closeModal(page);
}
async function swipe(page,points){
 const cdp=await page.context().newCDPSession(page);
 try{
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[points[0]]});
  for(const point of points.slice(1))await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[point]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 }finally{await cdp.detach()}
}
async function dragCanvas(page){
 const points=await page.locator('#world-canvas').evaluate(c=>{
  const r=c.getBoundingClientRect();
  for(const y of [.35,.5,.65,.8].map(f=>Math.round(r.top+r.height*f)))for(const f of [.2,.4,.6]){
   const x=Math.round(r.left+r.width*f),points=Array.from({length:7},(_,i)=>({x:x+i*8,y}));
   if(points.every(p=>document.elementFromPoint(p.x,p.y)===c))return points;
  }
  return null;
 });
 assert.ok(points,'No uncovered canvas path for touch drag');
 const before=await page.evaluate(()=>window.__mobileQA.canvasMoves);
 const frames=Number(await page.locator('#world-canvas').getAttribute('data-rendered-frames'));
 await swipe(page,points);
 await page.waitForFunction(n=>window.__mobileQA.canvasMoves>n,before,{timeout:TIMEOUT});
 await page.waitForFunction(n=>Number(document.querySelector('#world-canvas')?.dataset.renderedFrames)>n,frames,{timeout:TIMEOUT});
}

async function runCase(browser,engine,profile,mode,{url,out,validate,results}){
 const [name,device,width,height]=profile,id=`${engine}-${name}-${mode}`;
 const record={id,engine,device,viewport:{width,height},orientation:width>height?'landscape':'portrait',mode,emulated:true,browserVersion:browser.version(),status:'running',checks:[],layouts:[],errors:[]};
 results.push(record);
 let context,page,stage='launch';
 const recordCheck=(name,status,details={})=>record.checks.push({name,status,...details});
 const check=async(name,fn)=>{stage=name;try{const details=await fn();recordCheck(name,'pass',details||{});}catch(e){recordCheck(name,'fail',{error:String(e)});throw e}};
 const layout=async(region)=>{const result=await auditLayout(page,region);record.layouts.push({stage,region,status:result.problems.length?'fail':'pass',...result});assert.deepEqual(result.problems,[],JSON.stringify(result));return result};
 const checkpoint=(name,region,canvas,sceneMode)=>check(name,async()=>{
  const info=canvas?await scene(page,canvas,mode,sceneMode):null;
  return {layout:await layout(region),...(info?{scene:info}:{})};
 });
 const state=async()=>{const s=await saved(page);assert.ok(s,'Missing autosave');assert.ok(validate(s).ok,'Invalid game state');return s};
 try{
  context=await browser.newContext(contextOptions(profile));
  await context.addInitScript(()=>{
   window.__mobileQA={touchStarts:0,canvasMoves:0};
   document.addEventListener('touchstart',()=>window.__mobileQA.touchStarts++,{capture:true,passive:true});
   document.addEventListener('pointermove',e=>{if(e.pointerType==='touch'&&e.target.id==='world-canvas')window.__mobileQA.canvasMoves++},true);
  });
  if(mode==='fallback')await context.addInitScript(()=>{
   const get=HTMLCanvasElement.prototype.getContext;
   HTMLCanvasElement.prototype.getContext=function(type,...args){return /webgl/i.test(type)?null:get.call(this,type,...args)};
  });
  page=await context.newPage();page.setDefaultTimeout(TIMEOUT);
  page.on('pageerror',e=>record.errors.push(`pageerror: ${e}`));
  page.on('console',m=>{if(m.type()==='error')record.errors.push(`console: ${m.text()}`)});
  page.on('response',r=>{if(r.status()>=400&&r.url().startsWith(url+'/'))record.errors.push(`HTTP ${r.status()} ${r.url()}`)});
  page.on('requestfailed',r=>{if(r.url().startsWith(url+'/')&&!/ERR_ABORTED|cancelled/i.test(r.failure()?.errorText||''))record.errors.push(`request: ${r.url()} ${r.failure()?.errorText}`)});
  await check('load title',async()=>{await page.goto(url,{waitUntil:'domcontentloaded'});await visible(page,'.title-screen')});
  if(mode==='low')await check('select WebGL Low',async()=>{await switchQuality(page,'.title-scene-tools','low');return {scene:await scene(page,'#title-canvas','low','title')}});
  await checkpoint('title layout','title','#title-canvas','title');
  await check('onboarding help dialog',async()=>{await tap(page,'.title-menu-extras [data-action="help"]');await visible(page,'#modal-root .help-grid');const result=await layout('modal');await closeModal(page);return {layout:result}});
  await check('career setup layout',async()=>{await tap(page,'.title-actions [data-action="newCareer"]');await visible(page,'#career-form');return {layout:await layout('setup')}});
  await check('create career by touch',async()=>{
   const before=await page.locator('#founder-portrait-number').textContent();
   await tap(page,'[data-action="cycleAvatar"]');assert.notEqual(await page.locator('#founder-portrait-number').textContent(),before);
   await page.locator('#founderName').fill('QA Founder');await page.locator('#companyName').fill('Mobile QA');
   await page.locator('#difficulty').selectOption('First-time Founder');
   await tap(page,'#career-form button[type="submit"]');await visible(page,'.world-screen.mode-overview');
   const s=await state();assert.equal(s.company.name,'Mobile QA');assert.equal(s.founder.name,'QA Founder');
  });
  await checkpoint('headquarters layout','world','#world-canvas','overview');
  await check('camera controls by touch',async()=>{await tap(page,'.world-camera [data-action="worldZoom"][data-id="in"]');await tap(page,'.world-camera [data-action="worldCameraReset"]');return {scene:await scene(page,'#world-canvas',mode,'overview')}});
  if(engine==='chromium'&&mode==='low')await check('canvas touch drag',()=>dragCanvas(page));
  else recordCheck('canvas touch drag','skip',{reason:'CDP touch drag is tested on Chromium WebGL Low only; other cases use real Playwright taps'});
  await check('first-run inbox and Mira message',async()=>{
   await tap(page,'.world-tools [data-page="inbox"]');await visible(page,'.v-message-list');
   const s=await state(),m=s.messages.find(m=>m.subject==='Your first 90 days');assert.ok(m);
   await page.locator('.v-message').filter({hasText:'Your first 90 days'}).tap({timeout:TIMEOUT});
   await visible(page,'.v-message-detail h2');assert.equal(await page.locator('.v-message-detail h2').textContent(),m.subject);
   assert.ok((await state()).messages.find(x=>x.id===m.id).read);
   return {layout:await layout('shell'),scene:await scene(page,'#workspace-canvas',mode,'operations')};
  });
  await check('request and apply advisor recommendation',async()=>{
   const before=await state();await tap(page,'[data-action="requestAdvice"]');
   const s=await state(),msg=s.messages.find(m=>m.advisory&&!before.messages.some(old=>old.id===m.id));assert.ok(msg,'Advisor request must create a message');
   const action=page.locator('.v-message-detail [data-action="applyAdvice"][data-key="infrastructure"]');
   await action.waitFor({state:'visible'});assert.equal(await action.getAttribute('data-message-id'),msg.id);
   await action.tap({timeout:TIMEOUT});const after=await state();
   assert.equal(after.accounts.cash,s.accounts.cash-6000);assert.equal(after.company.infrastructure,Math.min(100,s.company.infrastructure+15));
   assert.ok(after.messages.find(m=>m.id===msg.id).resolved);assert.equal(await action.count(),0,'Resolved action must not remain available');
   return {layout:await layout('shell'),cashDelta:after.accounts.cash-s.accounts.cash,infrastructureDelta:after.company.infrastructure-s.company.infrastructure};
  });
  await check('talent layout',async()=>{await tap(page,'.department-actions [data-page="home"]');await visible(page,'.world-screen.mode-overview');await tap(page,worldNav('talent'));return {scene:await scene(page,'#world-canvas',mode,'talent'),layout:await layout('world')}});
  await check('candidate paging and offer dialog by touch',async()=>{
   const first=await page.locator('.world-person h2').textContent();await tap(page,'[data-action="worldNextCandidate"]');assert.notEqual(await page.locator('.world-person h2').textContent(),first);
   await tap(page,'[data-action="worldPrevCandidate"]');assert.equal(await page.locator('.world-person h2').textContent(),first);
   await tap(page,'.world-card [data-modal="hire"]');await visible(page,'#modal-root form[data-form="hire"]');const result=await layout('modal');await closeModal(page);return {layout:result};
  });
  await check('market layout',async()=>{await tap(page,worldNav('market'));const info=await scene(page,'#world-canvas',mode,'market');assert.equal(await page.locator('.world-league-row.is-player').count(),1);return {scene:info,layout:await layout('world')}});
  await check('sales layout',async()=>{await tap(page,worldNav('sales'));return {scene:await scene(page,'#world-canvas',mode,'sales'),layout:await layout('world')}});
  await check('enter enterprise negotiation',async()=>{await tap(page,'.world-card [data-action="beginDeal"]');await visible(page,'.world-screen.mode-deal');assert.equal((await state()).deal.status,'active')});
  await checkpoint('negotiation layout','world','#world-canvas','deal');
  await check('hide conversation and inspect participant',async()=>{
   const before=(await state()).deal.round;
   await tap(page,'.world-deal [data-action="toggleDealPanel"]');await visible(page,'.deal-reveal');
   const hiddenLayout=await layout('world');await tap(page,'.deal-reveal [data-modal="dealRoster"]');await visible(page,'.meeting-roster');
   const rosterLayout=await layout('modal');await tap(page,'.meeting-roster [data-id="counterparty"]');await visible(page,'.participant-profile');const participantLayout=await layout('modal');await closeModal(page);
   await tap(page,'.deal-reveal [data-action="toggleDealPanel"]');await visible(page,'.world-deal');assert.equal((await state()).deal.round,before);
   return {hiddenLayout,rosterLayout,participantLayout};
  });
  await check('negotiation tactic and turn by touch',async()=>{
   const round=(await state()).deal.round;await tap(page,'.world-tactics [data-id="listen"]');assert.equal(await page.locator('.world-tactics [data-id="listen"]').getAttribute('aria-pressed'),'true');
   await tap(page,'.world-deal [data-action="dealNext"]');await page.waitForFunction(({key,round})=>JSON.parse(localStorage.getItem(key))?.state.deal.round>round,{key:SAVE,round},{timeout:TIMEOUT});
   await state();return {roundBefore:round,roundAfter:(await saved(page)).deal.round};
  });
  await check('detailed negotiation workspace and return',async()=>{
   await tap(page,'.world-continue [data-action="toggleDealWorkspace"]');await visible(page,'.deal-page');
   const result=await layout('shell'),info=await scene(page,'#deal-canvas',mode,'deal');
   await tap(page,'.game-main [data-action="toggleDealWorkspace"]');await visible(page,'.world-screen.mode-deal');await scene(page,'#world-canvas',mode,'deal');return {layout:result,scene:info};
  });
  await check('finish negotiation and validate save',async()=>{
   if((await state()).deal.status==='active')await tap(page,'.world-deal [data-action="dealInstant"]');
   await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key))?.state.deal.status!=='active',SAVE,{timeout:TIMEOUT});
   await visible(page,'.world-deal-result');return {status:(await state()).deal.status,layout:await layout('world')};
  });
  await check('management menu layout',async()=>{await tap(page,worldNav('overview'));await visible(page,'.world-screen.mode-overview');await tap(page,'.world-menu summary');return {layout:await layout('menu')}});
  await check('finance workspace layout',async()=>{await tap(page,'.world-menu-content [data-page="finance"]');return {scene:await scene(page,'#workspace-canvas',mode,'finance'),layout:await layout('shell')}});
  await check('workspace expand, hide and restore',async()=>{
   await tap(page,'.department-actions [data-action="expandWorldDock"]');await visible(page,'.department-window.is-expanded');
   await tap(page,'.department-actions [data-action="toggleWorldDock"]');assert.equal(await page.locator('#workspace-canvas').count(),0);
   await tap(page,'.department-actions [data-action="toggleWorldDock"]');await scene(page,'#workspace-canvas',mode,'finance');
   await tap(page,'.department-actions [data-action="expandWorldDock"]');await tap(page,'.department-actions [data-page="home"]');await visible(page,'.world-screen.mode-overview');
  });
  if(mode==='low')await check('manual 2D switch and WebGL Low recovery',async()=>{
   await switchQuality(page,'.world-tools','2d');const fallback=await scene(page,'#world-canvas','fallback','overview');assert.equal((await state()).settings.graphics,'2d');
   const fallbackLayout=await layout('world');await switchQuality(page,'.world-tools','low');const low=await scene(page,'#world-canvas','low','overview');assert.equal((await state()).settings.graphics,'low');return {fallback,low,fallbackLayout};
  });
  else await check('automatic fallback does not force saved 2D preference',async()=>{assert.notEqual((await state()).settings.graphics,'2d')});
  if(mode==='low')await check('rotate live viewport and restore',async()=>{
   const before=await state(),original={width,height};
   await page.setViewportSize({width:height,height:width});
   await page.waitForFunction(({width,height})=>innerWidth===height&&innerHeight===width,original,{timeout:TIMEOUT});
   await scene(page,'#world-canvas',mode,'overview');const rotatedLayout=await layout('world');
   await page.setViewportSize(original);await page.waitForFunction(({width,height})=>innerWidth===width&&innerHeight===height,original,{timeout:TIMEOUT});
   await scene(page,'#world-canvas',mode,'overview');const restoredLayout=await layout('world');
   const after=await state();assert.equal(after.day,before.day);assert.equal(after.accounts.cash,before.accounts.cash);
   return {rotatedLayout,restoredLayout};
  });
  await check('touch delivery before reload',async()=>{const events=await page.evaluate(()=>window.__mobileQA);assert.ok(events.touchStarts>=15,`Only ${events.touchStarts} touchstarts`);return {events}});
  await check('reload and continue saved career',async()=>{
   const before=await state();await page.reload({waitUntil:'domcontentloaded'});await scene(page,'#title-canvas',mode,'title');await tap(page,'.title-actions [data-action="continueCareer"]');await scene(page,'#world-canvas',mode,'overview');
   const after=await state();assert.equal(after.company.name,before.company.name);assert.equal(after.day,before.day);assert.equal(after.accounts.cash,before.accounts.cash);assert.equal(after.settings.graphics,before.settings.graphics);
   return {layout:await layout('world')};
  });
  await check('browser errors',async()=>{assert.deepEqual(record.errors,[]);});
  record.status='pass';
  await page.screenshot({path:join(out,`${id}-pass.png`),animations:'disabled',timeout:TIMEOUT});
 }catch(e){
  record.status='fail';record.failedStage=stage;record.error=String(e?.stack||e);
  if(page)try{await page.screenshot({path:join(out,`${id}-fail.png`),animations:'disabled',timeout:TIMEOUT})}catch(screenshotError){record.screenshotError=String(screenshotError)}
 }finally{try{await context?.close()}catch(e){record.status='fail';record.error=String(e);record.failedStage='context cleanup'}console.log(`${record.status.toUpperCase()}: ${id} (${record.checks.filter(c=>c.status==='pass').length} passed checks)${record.error?' '+record.failedStage:''}`)}
}

async function webglAvailable(browser,profile){
 const context=await browser.newContext(contextOptions(profile));
 try{const p=await context.newPage();return await p.evaluate(()=>!!(document.createElement('canvas').getContext('webgl2')||document.createElement('canvas').getContext('webgl')))}finally{await context.close()}
}
export async function runMobileQA({chromiumBrowser,url,out,validate,results,requireWebKit=false}){
 const options={url,out,validate,results};
 for(const profile of matrix)await runCase(chromiumBrowser,'chromium',profile,'fallback',options);
 for(const profile of lowMatrix)await runCase(chromiumBrowser,'chromium',profile,'low',options);
 let safari;
 try{safari=await webkit.launch({headless:true})}catch(e){
  const unavailable=/executable doesn't exist|host system is missing dependencies|missing libraries|playwright install/i.test(String(e));
  results.push({id:'webkit-launch',engine:'webkit',emulated:true,status:unavailable&&!requireWebKit?'skip':'fail',reason:String(e)});
  console.log(`${unavailable&&!requireWebKit?'SKIP':'FAIL'}: WebKit launch: ${e.message}`);return;
 }
 try{
  for(const profile of safariMatrix)await runCase(safari,'webkit',profile,'fallback',options);
  for(const profile of lowMatrix){
   let available;
   try{available=await webglAvailable(safari,profile)}catch(e){results.push({id:`webkit-${profile[0]}-low`,engine:'webkit',emulated:true,status:'fail',reason:`WebGL capability probe failed: ${e}`});continue}
   if(available)await runCase(safari,'webkit',profile,'low',options);
   else {const id=`webkit-${profile[0]}-low`;results.push({id,engine:'webkit',emulated:true,status:'skip',reason:'WebGL context unavailable in this WebKit environment'});console.log(`SKIP: ${id} (WebGL unavailable)`)}
  }
 }finally{await safari.close()}
}
