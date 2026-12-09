/* Original 2D vector scenery. Every surface, furnishing and person is drawn
 * from paths; no bitmap atlas, image element or image loading is involved. */
import {drawCharacter, CHARACTER_COUNT} from './characters.js';
export {portrait, characterDetails, CHARACTER_COUNT} from './characters.js';

const C={ink:'#253e37',ivory:'#e4dfc8',cream:'#c6c7ad',mint:'#9ac4a8',green:'#547f67',deep:'#142b25',gold:'#d8b978',oak:'#c5a77a',wood:'#9b7c57',blue:'#83b4b4'};
function polygon(c,points,fill,stroke,width=1){c.beginPath();points.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.closePath();if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.lineJoin='round';c.stroke()}}
function path(c,points,stroke,width=1){c.beginPath();points.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.strokeStyle=stroke;c.lineWidth=width;c.lineCap='round';c.lineJoin='round';c.stroke()}
function oval(c,x,y,rx,ry,fill,stroke,width=1){c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}}
function rect(c,x,y,w,h,r,fill,stroke,width=1){c.beginPath();c.roundRect(x,y,w,h,r);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}}
function label(c,text,x,y,size=10,color=C.ivory,align='left',weight=600){c.fillStyle=color;c.font=`${weight} ${size}px Inter, ui-sans-serif, system-ui, sans-serif`;c.textAlign=align;c.fillText(String(text),x,y)}
function inside(p,vs){let hit=false;for(let i=0,j=vs.length-1;i<vs.length;j=i++){const a=vs[i],b=vs[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])hit=!hit}return hit}
function glow(c,x,y,r,color){const g=c.createRadialGradient(x,y,1,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'#f3dba800');oval(c,x,y,r,r*.65,g)}
function clamp(v,lo,hi){return Math.min(hi,Math.max(lo,v))}
function finite(v,fallback){const n=Number(v);return Number.isFinite(n)?n:fallback}

/* A scene owns its canvas backing buffer and listeners. Reduced motion renders
 * only on resize, focus, pointer selection or an explicit state update. */
function sceneBase(canvas,draw,dimensions,initial={}){
  const ctx=canvas.getContext('2d');
  if(!ctx)return{destroy(){},update(){},setFocus(){}};
  const opts={...initial};let destroyed=false,raf=0,cw=1,ch=1,width=1100,height=650,lastFrame=-Infinity;
  const started=performance.now();
  const api={canvas,ctx,opts,get cw(){return cw},get ch(){return ch},get width(){return width},get height(){return height},get time(){return opts.reduceMotion?0:(performance.now()-started)/1000},
    render(){if(destroyed)return;ctx.setTransform(canvas.width/cw,0,0,canvas.height/ch,0,0);ctx.fillStyle=canvas.id==='title-canvas'?'#111a15':C.deep;ctx.fillRect(0,0,cw,ch);ctx.save();const scale=Math.min(cw/width,ch/height);ctx.translate((cw-width*scale)/2,(ch-height*scale)/2);ctx.scale(scale,scale);draw(api);ctx.restore()},
    toPoint(e){const r=canvas.getBoundingClientRect(),scale=Math.min(cw/width,ch/height);return[(e.clientX-r.left-(cw-width*scale)/2)/scale,(e.clientY-r.top-(ch-height*scale)/2)/scale]},
    update(next){Object.assign(opts,next);if(opts.reduceMotion&&raf){cancelAnimationFrame(raf);raf=0}api.render();schedule()},setFocus(){},
    destroy(){if(destroyed)return;destroyed=true;cancelAnimationFrame(raf);raf=0;observer?.disconnect();window.removeEventListener('resize',resize);document.removeEventListener('visibilitychange',visibility);api.cleanup?.()}
  };
  function resize(){const bounds=canvas.getBoundingClientRect();cw=Math.max(1,bounds.width);ch=Math.max(1,bounds.height);[width,height]=typeof dimensions==='function'?dimensions(cw,ch):dimensions;const dpr=Math.min(window.devicePixelRatio||1,2);canvas.width=Math.round(cw*dpr);canvas.height=Math.round(ch*dpr);api.render()}
  function animate(now){raf=0;if(destroyed||document.hidden||opts.reduceMotion)return;if(now-lastFrame>=1000/30){lastFrame=now;api.render()}schedule()}
  function schedule(){if(!destroyed&&!raf&&!opts.reduceMotion&&!document.hidden)raf=requestAnimationFrame(animate)}
  function visibility(){if(document.hidden){cancelAnimationFrame(raf);raf=0}else{api.render();schedule()}}
  const observer=typeof ResizeObserver==='function'?new ResizeObserver(resize):null;
  if(observer)observer.observe(canvas);else window.addEventListener('resize',resize);
  document.addEventListener('visibilitychange',visibility);resize();schedule();return api;
}

function plant(c,x,y,size=1,t=0){
  c.save();c.translate(x,y);c.scale(size,size);oval(c,1,2,17,6,'#0d281a24');
  polygon(c,[[-12,-21],[12,-21],[9,2],[-9,2]],'#cfa97a',C.ink,1);oval(c,0,-21,12,4.2,'#ead3a5',C.ink,.8);oval(c,0,-21,9,2.8,'#4e5140');
  path(c,[[0,-20],[0,-62]],'#42694c',2.2);
  for(let i=0;i<7;i++){const side=i%2?1:-1,yy=-31-i*5.8,spread=side*(7+i%3*2);c.save();c.translate(spread,yy);c.rotate(side*(.65+Math.sin(t*.3+i)*.025));c.beginPath();c.moveTo(0,10);c.bezierCurveTo(-12,-2,-7,-17,1,-21);c.bezierCurveTo(12,-13,11,2,0,10);c.fillStyle=i%2?'#699b69':'#3b7957';c.fill();c.strokeStyle='#2e6249';c.lineWidth=.8;c.stroke();path(c,[[0,7],[1,-15]],'#a4bc7799',.7);c.restore()}
  c.restore();
}
function tree(c,x,y,s=1){c.save();c.translate(x,y);c.scale(s,s);oval(c,9,2,27,11,'#0c211e35');path(c,[[0,0],[0,-44],[-9,-58]],'#79674e',6);path(c,[[0,-27],[13,-53]],'#79674e',4);for(const [xx,yy,rx,ry,col] of [[0,-62,27,29,'#486f55'],[-20,-51,18,22,'#56815e'],[19,-56,20,25,'#6a9568'],[0,-83,20,17,'#81a374']])oval(c,xx,yy,rx,ry,col,C.ink,.9);path(c,[[-21,-51],[-14,-59]],'#90ad7d',1.8);path(c,[[9,-78],[17,-74]],'#aac18c',1.8);c.restore()}

export function mountCampus(canvas,options={}){
  canvas.setAttribute('role',options.interactive===false?'img':'group');
  canvas.setAttribute('aria-label',options.interactive===false?'Vector drawing of the startup headquarters, with furnished departments and animated staff.':'Vector headquarters. Use arrow keys to choose a department, Enter to visit it, or select a room.');
  if(options.interactive!==false)canvas.tabIndex=0;
  const zones=[{id:'investors',name:'BOARDROOM',x:14,y:12,w:174,d:124},{id:'products',name:'PRODUCT STUDIO',x:207,y:12,w:292,d:147},{id:'employees',name:'TEAM LOUNGE',x:14,y:175,w:174,d:140},{id:'sales',name:'COMMERCIAL',x:210,y:189,w:205,d:122},{id:'operations',name:'OPERATIONS',x:430,y:180,w:68,d:135}];
  let hovered=null,focused='overview',keyboardIndex=-1,camera={x:0,y:0,z:1},target={x:0,y:0,z:1};
  const W=1100,H=650,project=(x,y,z=0)=>[470+(x-y)*1.01,172+(x+y)*.48-z];
  const floor=(c,x,y,w,d,col,z=0,stroke=null)=>polygon(c,[project(x,y,z),project(x+w,y,z),project(x+w,y+d,z),project(x,y+d,z)],col,stroke,.9);
  const body=(c,x,y,z,w,d,h,top=C.oak,left=C.wood,right='#b5966a',stroke='#304d3b60')=>{
    polygon(c,[project(x,y+d,z),project(x,y+d,z+h),project(x+w,y+d,z+h),project(x+w,y+d,z)],left,stroke,.7);
    polygon(c,[project(x+w,y,z),project(x+w,y+d,z),project(x+w,y+d,z+h),project(x+w,y,z+h)],right,stroke,.7);
    floor(c,x,y,w,d,top,z+h,stroke);
  };
  function seat(c,x,y,color='#4a7464',s=1){const p=project(x,y);c.save();c.translate(...p);c.scale(s,s);oval(c,0,2,10,4,'#25433724');path(c,[[0,-8],[0,3],[-9,6]],'#3c5146',2);path(c,[[0,3],[8,6]],'#3c5146',2);rect(c,-10,-37,20,23,5,color,C.ink,.8);path(c,[[-7,-34],[7,-34]],'#acbba03c',1);oval(c,0,-12,11,5,'#8ca088',C.ink,.8);path(c,[[-12,-18],[-11,-10]],'#334e43',1.5);path(c,[[12,-18],[11,-10]],'#334e43',1.5);c.restore()}
  function screen(c,x,y,z=26,w=31){const panel=[project(x,y,z+22),project(x+w,y,z+22),project(x+w,y,z+2),project(x,y,z+2)];polygon(c,panel,'#253e3d','#91a591',1.1);polygon(c,[project(x+2,y-.2,z+20),project(x+w-2,y-.2,z+20),project(x+w-2,y-.2,z+4),project(x+2,y-.2,z+4)],'#3d6563');for(let i=0;i<4;i++)path(c,[project(x+5,y-.5,z+17-i*3),project(x+9+(i*7%16),y-.5,z+17-i*3)],i===0?'#b4d3a2':'#79a49b',.85);body(c,x+w/2-1,y,26,2,4,6,'#56695a','#3d534a','#4c6354');floor(c,x+w/2-7,y+1,14,6,'#53675a',27)}
  function cup(c,x,y,z=31){const p=project(x,y,z);c.save();c.translate(...p);oval(c,0,5,4.5,1.7,'#2c493d22');rect(c,-3,-3,6,7,1,'#eee0bb',C.ink,.55);oval(c,0,-3,3,1.5,'#f2e6ca',C.ink,.55);oval(c,0,-3,1.9,.75,'#6b5036');c.beginPath();c.ellipse(4,0,2,2.1,0,-Math.PI/2,Math.PI/2);c.strokeStyle='#ddc9a0';c.lineWidth=1.5;c.stroke();c.restore()}
  let spots=[],hoveredPerson=null;
  const staffAt=i=>{const list=Array.isArray(currentOpts.staff)?currentOpts.staff:[];return list.length?list[i%list.length]:null};
  let currentOpts=options;
  function moodOf(m){return !Number.isFinite(m)?'neutral':m>=74?'happy':m<45?'concerned':m>=60?'confident':'neutral'}
  function person(c,x,y,index,t,pose='seated',height=67,flip=false,emp=-1,extra={}){const p=project(x,y);oval(c,p[0]+1,p[1]+1,9,3,'#15392a22');const st=emp>=0?staffAt(emp):null;const isHover=st&&hoveredPerson&&hoveredPerson.emp===emp&&hoveredPerson.x===p[0];if(isHover)glow(c,p[0],p[1]-height*.45,height*.55,'#f3e7a640');drawCharacter(c,index,{x:p[0],y:p[1],height,pose,time:t,flip,reduceMotion:t===0,expression:st?moodOf(st.morale):'neutral',...extra});if(emp>=0)spots.push({emp,x:p[0],y:p[1],h:height,pose})}
  function desk(c,x,y,index,t,occupied=true,emp=-1){
    seat(c,x+27,y+4);
    if(occupied){const st=staffAt(emp);person(c,x+27,y+9,index,t,'seated',73,false,emp,{typing:!st||st.morale>=45,look:Math.sin(t*.23+emp*2.1)>.85?-1:0})}
    for(const [xx,yy]of [[3,3],[58,3],[3,36],[58,36]])body(c,x+xx,y+yy,0,3,3,26,'#6b7b62','#435e4c','#5b735b');
    body(c,x,y,26,65,43,3,'#d7c29b','#9a8967','#b5a17b');
    // Screens, a keyboard, mouse, paper, a mug and tiny desk greenery.
    screen(c,x+20,y+22,29,31);floor(c,x+20,y+9,27,8,'#3b5750',30);for(let row=0;row<3;row++)path(c,[project(x+23,y+11+row*2,30.3),project(x+44,y+11+row*2,30.3)],'#b3b8a0',.45);
    const mouse=project(x+50,y+12,30);oval(c,mouse[0],mouse[1],2,1.3,'#d5d6bd');
    floor(c,x+3,y+11,11,18,'#efe6cb',30);for(let i=0;i<3;i++)path(c,[project(x+5,y+15+i*3,30.2),project(x+12,y+15+i*3,30.2)],'#a1a487',.5);
    cup(c,x+56,y+32,32);const pp=project(x+7,y+35,31);plant(c,pp[0],pp[1],.19,t);
  }
  function sofa(c,x,y,w=112){body(c,x+7,y+4,0,w-14,22,5,'#3f6452','#355343','#43634c');body(c,x,y,5,w,33,11,'#8fa386','#597b62','#6b8c6f');body(c,x,y,16,w,7,22,'#a5b396','#688c6c','#789b78');body(c,x+5,y+9,16,w-10,23,5,'#bdc2a1','#8b9e7d','#9eaf8d');body(c,x,y,14,7,33,17,'#a3b795','#68886b','#84a27c');body(c,x+w-7,y,14,7,33,17,'#a3b795','#68886b','#84a27c');for(let i=1;i<3;i++)path(c,[project(x+w*i/3,y+9,21),project(x+w*i/3,y+31,21)],'#69826780',.9);body(c,x+12,y+10,21,18,10,7,'#c8b47d','#b59b67','#bfa672');body(c,x+w-37,y+10,21,17,10,7,'#577e70','#3e6558','#4f7565')}
  function glazing(c,x,y,w,d,h=75){const pts=[project(x,y),project(x+w,y+d),project(x+w,y+d,h),project(x,y,h)];polygon(c,pts,'#a2d0bf18','#557b6755',1);path(c,[pts[0],pts[3],pts[2],pts[1]],'#6e907a99',1.8);for(let i=1;i<4;i++){const f=i/4;path(c,[project(x+w*f,y+d*f),project(x+w*f,y+d*f,h)],'#7da58f88',1)}path(c,[project(x+w*.17,y+d*.17,h-8),project(x+w*.56,y+d*.56,8)],'#e5eed94a',3.5)}
  function draw(api){
    const {ctx:c,opts}=api,t=api.time;currentOpts=opts;spots=[];const ease=opts.reduceMotion?1:.15;camera.x+=(target.x-camera.x)*ease;camera.y+=(target.y-camera.y)*ease;camera.z+=(target.z-camera.z)*ease;
    // The base paints one continuous canvas backdrop, including letterboxing.
    // Keep this world transparent so neither zoom nor narrow layouts reveal
    // a rectangular background or a hard edge in the title composition.
    c.save();c.translate(W/2,H/2);c.scale(camera.z,camera.z);c.translate(-W/2+camera.x,-H/2+camera.y);
    // An architectural plinth gives the cutaway a grounded silhouette.
    floor(c,-34,-26,580,389,'#071e1855',-20);body(c,-28,-24,-21,568,381,13,'#557457','#254734','#3b5c42');floor(c,-20,-17,551,366,'#849b70',-7);
    body(c,0,0,-7,513,327,9,'#c6b68d','#9b9670','#adad83');floor(c,7,7,500,313,'#cbb793',3);
    for(let y=9;y<320;y+=15){path(c,[project(7,y,3.2),project(506,y,3.2)],'#8979513a',.7);for(let x=6+(Math.round(y/15)%2)*44;x<505;x+=88)path(c,[project(x,y,3.2),project(x,y+15,3.2)],'#9d865b33',.6)}
    // Back walls, timber battens and true vector window reflections.
    body(c,0,0,0,7,327,94,'#e4e0c5','#b2b99a','#cfd1af');body(c,7,0,0,506,7,94,'#e4e0c5','#9eae93','#c9cdb0');
    for(let y=14;y<320;y+=12)path(c,[project(7,y,10),project(7,y,88)],'#8f9b7460',1.6);
    polygon(c,[project(208,7,22),project(502,7,22),project(502,7,84),project(208,7,84)],'#99c2b8','#456d59',1.3);
    for(let i=0;i<12;i++){const x=210+i*24,h=18+(i*17%33);polygon(c,[project(x,7,22),project(x+18,7,22),project(x+18,7,22+h),project(x,7,22+h)],i%2?'#709f98':'#7ead9f');for(let k=0;k<3;k++)path(c,[project(x+4,6.8,27+k*8),project(x+13,6.8,27+k*8)],'#abc9ad',.75)}
    for(let x=208;x<=503;x+=49)path(c,[project(x,6.7,22),project(x,6.7,84)],'#d9e0bf',2.6);path(c,[project(208,6.5,48),project(502,6.5,48)],'#d3dfbd',1.6);
    for(let x of [232,365,461])path(c,[project(x,6.5,79),project(x+29,6.5,27)],'#f3f1d64d',5);
    // A hand drawn strategy screen and framed graphic prints.
    polygon(c,[project(30,7,79),project(97,7,79),project(97,7,36),project(30,7,36)],'#31564d','#809779',2);path(c,[project(39,6,45),project(51,6,53),project(63,6,51),project(76,6,64),project(89,6,69)],'#c9d9a5',1.8);for(let i=0;i<3;i++)path(c,[project(40,6,42+i*9),project(90,6,42+i*9)],'#7fa98b33',.7);
    polygon(c,[project(119,7,78),project(159,7,78),project(159,7,43),project(119,7,43)],'#d4c99d','#64745b',2);polygon(c,[project(123,6,47),project(133,6,72),project(146,6,47)],'#6e9270');polygon(c,[project(135,6,47),project(147,6,67),project(155,6,47)],'#b5965c');
    // Different rugs distinguish departments without painting labels over staff.
    floor(c,15,16,174,119,'#6d9680',3.4);floor(c,211,17,286,142,'#a8b595',3.4);floor(c,15,179,173,136,'#9eae88',3.4);floor(c,212,190,201,123,'#aab291',3.4);floor(c,431,180,67,134,'#7c9b83',3.4);
    for(let i=0;i<8;i++)path(c,[project(19,185+i*16,3.5),project(184,185+i*16,3.5)],'#d8d4a84d',1);floor(c,22,186,159,122,null,3.6,'#d3cea157');
    const identities=Array.isArray(opts.employeeAvatars)&&opts.employeeAvatars.length?opts.employeeAvatars:[0,1,4,2,6,7,9,3];const number=Array.isArray(opts.employees)?opts.employees.length:finite(opts.employees,6);const active=clamp(number,0,10);const q=[];const item=(x,y,fn)=>q.push({depth:x+y,draw:fn});
    // Meeting table, upholstered chairs, notebooks and participants.
    item(80,46,()=>{seat(c,60,45);seat(c,110,45);if(active>0)person(c,60,48,identities[0],t,'seated',73,false,0,{speaking:active>4&&Math.sin(t*.5)>0,look:1,nod:Math.sin(t*.5)<=0});if(active>4)person(c,110,48,identities[4%identities.length],t,'seated',73,false,4,{speaking:Math.sin(t*.5)<=0,look:-1,nod:Math.sin(t*.5)>0})});
    item(96,82,()=>{body(c,42,57,0,123,45,25,'#9f8f69','#776f51','#92805b');body(c,38,53,25,131,53,4,'#ddc99f','#a6916e','#bfaa7e');floor(c,76,67,25,17,'#efe8cb',30);for(let i=0;i<4;i++)path(c,[project(80,71+i*2.7,30.2),project(96,71+i*2.7,30.2)],'#9aab86',.5);floor(c,117,72,24,15,'#35594c',30);cup(c,51,69,32);cup(c,149,89,32)});
    item(90,122,()=>{seat(c,62,121,'#5d806b');seat(c,115,121,'#5d806b')});
    // Product and sales workstations. Their silhouettes share the same cast.
    [[221,25],[300,25],[379,25],[221,98],[300,98],[379,98],[222,194],[305,194],[222,265],[305,265]].forEach(([x,y],i)=>item(x+30,y+30,()=>desk(c,x,y,identities[i%identities.length],t,i<active,i)));
    // A lounge, low bookshelf and warm café corner.
    item(65,191,()=>sofa(c,23,184,107));item(68,285,()=>sofa(c,23,282,107));
    item(85,246,()=>{body(c,56,229,0,55,29,15,'#ad956c','#8f7753','#a38a60');body(c,53,226,15,61,35,3,'#dfc796','#b1996c','#c8b17d');floor(c,63,233,22,15,'#d8ddbc',19);floor(c,69,230,20,14,'#547c68',20);cup(c,100,247,21)});
    item(160,181,()=>{body(c,145,177,0,32,15,51,'#b8a078','#85714f','#a58d64');for(let row=0;row<3;row++){floor(c,147,179,28,13,'#d1b68c',13+row*16);for(let k=0;k<6;k++)body(c,148+k*4.3,178,14+row*16,3,7,9+(k%2)*2,['#768e74','#bd996e','#647f7a','#d8c49b'][k%4],'#617456','#8fa27c',null)}});
    item(50,149,()=>{body(c,12,143,0,115,21,29,'#d4bd92','#8d8261','#b09c72');body(c,10,141,29,119,25,3,'#eee2bb','#b4a27f','#d0bb91');body(c,29,146,32,21,12,23,'#7b8e7c','#2d4d41','#496c59');screen(c,33,147,34,12);cup(c,65,153,35);cup(c,80,151,35);const p=project(66,153,40);for(let k=0;k<2;k++){c.globalAlpha=.27;path(c,[[p[0]+Math.sin(t+k)*2,p[1]-k*5],[p[0]+Math.sin(t+k+1)*2,p[1]-7-k*5]],'#fff1cb',.9)}c.globalAlpha=1});
    // Network cabinets with vents, cables, status lights and a technical bench.
    item(468,226,()=>{body(c,445,185,0,39,98,60,'#779180','#314e42','#476a54');for(let y=190;y<280;y+=17){body(c,484,y,7,1,13,46,'#5d7e68','#203e32','#365844');for(let k=0;k<5;k++){path(c,[project(486,y+2,16+k*6),project(486,y+11,16+k*6)],'#698d70',.75)}const p=project(486,y+8,50);oval(c,p[0],p[1],1.1,1.1,Math.sin(t*.8+y)>.3?'#d4dca2':'#8eb986')}path(c,[project(470,284,7),project(461,292,6),project(445,292,6)],'#44644f',1.5)});
    // People move along the clear corridor, never through furniture.
    if(active>1){const phase=t*.18,yy=166+Math.sin(phase)*121;const away=Math.cos(phase)<0;item(198,yy,()=>person(c,198,yy,identities[1%identities.length],t,'walking',71,!away,1,{back:away}))}
    if(active>3){const phase=t*.14+1,xx=242+((Math.sin(phase)+1)/2)*166;const away=Math.cos(phase)<0;item(xx,170,()=>person(c,xx,170,identities[3%identities.length],t+2,'walking',69,away,3,{back:away}))}
    if(active>5)item(154,242,()=>person(c,154,242,identities[5%identities.length],t+1,'standing',71,false,5,{speaking:Math.sin(t*.4)>.2,look:-1}));
    for(const [x,y,s]of [[17,23,.85],[184,24,.74],[496,23,.95],[491,151,.76],[182,313,.75],[414,312,.82],[131,188,.6],[16,317,.7]])item(x,y,()=>{const p=project(x,y);plant(c,p[0],p[1],s,t)});
    q.sort((a,b)=>a.depth-b.depth).forEach(p=>p.draw());
    // Office chatter: one person at a time voices a thought shaped by their morale,
    // department and what is happening in the company.
    if(t>0&&spots.length&&opts.chatter!==false){const slot=Math.floor(t/4.2),local=t-slot*4.2;if(local<3.1){const sp=spots[(slot*7)%spots.length],text=chatterLine(staffAt(sp.emp),opts.pulse,slot+sp.emp);if(text)bubble(c,sp.x,sp.y-sp.h*(sp.pose==='seated'?.86:1.02),text,Math.min(1,local*4,(3.1-local)*4))}}
    if(hoveredPerson){const st=staffAt(hoveredPerson.emp);if(st)tooltip(c,hoveredPerson.x,hoveredPerson.y-hoveredPerson.h-8,st)}
    // Thin open glazing preserves visibility and room boundaries.
    glazing(c,194,9,0,125,77);glazing(c,15,139,118,0,65);glazing(c,192,199,0,116,59);
    body(c,0,321,0,186,6,13,'#d3d5b4','#92a383','#b5bf9a');body(c,352,321,0,161,6,13,'#d3d5b4','#92a383','#b5bf9a');body(c,513,0,0,5,327,13,'#d3d5b4','#92a383','#b5bf9a');
    body(c,200,327,-4,137,18,5,'#c9c8a7','#859879','#a7b38f');body(c,206,345,-9,125,10,5,'#abb997','#708b6e','#91a781');
    // Outdoor tree canopies are individual outlined leaves, never decals.
    for(const [x,y,s]of [[-15,8,.9],[-16,135,.8],[-16,278,.9],[529,11,.84],[535,146,.72],[531,304,.8],[-10,340,.78],[411,346,.65]]){const p=project(x,y);tree(c,p[0],p[1],s)}
    for(const [x,y]of [[159,347],[365,348]]){const p=project(x,y);path(c,[[p[0],p[1]],[p[0],p[1]-32]],'#6f8d71',2);rect(c,p[0]-4,p[1]-36,8,6,2,'#e8d39b',C.ink,.6);glow(c,p[0],p[1]-33,20,'#eddca12a')}
    const selected=zones.find(z=>z.id===(hovered?.id||focused));if(selected){floor(c,selected.x,selected.y,selected.w,selected.d,'#b4eab617',4,'#c5e4b6');const p=project(selected.x+selected.w/2,selected.y+selected.d/2,80),w=selected.name.length*6.5+28;rect(c,p[0]-w/2,p[1]-17,w,28,6,'#173c2eef','#b5d5a6',.8);label(c,selected.name,p[0],p[1]+1,10,'#e8ebd0','center',650)}
    c.restore();
  }
  function bubble(c,x,y,text,alpha){c.save();c.globalAlpha=alpha;c.font='600 9px system-ui,sans-serif';const w=Math.min(150,c.measureText(text).width+16);rect(c,x-w/2,y-22,w,18,8,'#fbf5e2','#40624f',.8);polygon(c,[[x-4,y-4.5],[x+4,y-4.5],[x,y+1]],'#fbf5e2');label(c,text,x,y-10,9,'#26443a','center',600);c.restore()}
  function tooltip(c,x,y,st){const lines=[st.name||'Team member',`${st.role||''}${st.department?' · '+st.department:''}`,`Morale ${Math.round(st.morale??0)}% · ${moodWord(st.morale)}`];c.save();c.font='600 10px system-ui,sans-serif';const w=Math.max(...lines.map(l=>c.measureText(l).width))+20;rect(c,x-w/2,y-52,w,52,7,'#173c2ef2','#b5d5a6',.8);lines.forEach((l,i)=>label(c,l,x-w/2+10,y-38+i*13,i?9:10,i?'#c9d8bd':'#f1efd8','left',i?500:700));const m=clamp(finite(st.morale,50),0,100);rect(c,x-w/2+10,y-8,w-20,3,1.5,'#3e5d4c');rect(c,x-w/2+10,y-8,(w-20)*m/100,3,1.5,m<45?'#e39b76':m<65?'#e0cc87':'#a8d68e');c.restore()}
  const api=sceneBase(canvas,draw,[W,H],options);
  if(!api.ctx)return api;
  const personHit=e=>{const p=api.toPoint(e),q=[(p[0]-W/2)/camera.z+W/2-camera.x,(p[1]-H/2)/camera.z+H/2-camera.y];let best=null,bd=1e9;for(const sp of spots){const cy=sp.y-sp.h*.4,dx=q[0]-sp.x,dy=(q[1]-cy)/2.2,d=dx*dx+dy*dy;if(d<bd&&Math.abs(dx)<sp.h*.22&&Math.abs(q[1]-cy)<sp.h*.5){bd=d;best=sp}}return best&&staffAt(best.emp)?best:null};
  const hit=e=>{const p=api.toPoint(e),q=[(p[0]-W/2)/camera.z+W/2-camera.x,(p[1]-H/2)/camera.z+H/2-camera.y];return zones.find(z=>inside(q,[project(z.x,z.y),project(z.x+z.w,z.y),project(z.x+z.w,z.y+z.d),project(z.x,z.y+z.d)]))};
  function move(e){if(api.opts.interactive===false)return;const pp=personHit(e);const changed=(pp?.emp)!==(hoveredPerson?.emp)||(pp?.x)!==(hoveredPerson?.x);hoveredPerson=pp;const z=pp?null:hit(e);if(changed||z?.id!==hovered?.id){hovered=z;canvas.style.cursor=pp||z?'pointer':'default';api.render()}}
  function leave(){hovered=null;hoveredPerson=null;canvas.style.cursor='';api.render()}
  function click(e){if(api.opts.interactive===false)return;const pp=personHit(e),st=pp&&staffAt(pp.emp);if(st&&api.opts.onSelectPerson){api.opts.onSelectPerson(st.id);return}const z=hit(e);if(z){api.setFocus(z.id);api.opts.onSelect?.(z.id)}}
  function key(e){if(api.opts.interactive===false)return;if(['ArrowRight','ArrowDown','ArrowLeft','ArrowUp'].includes(e.key)){e.preventDefault();keyboardIndex=(keyboardIndex+(['ArrowRight','ArrowDown'].includes(e.key)?1:-1)+zones.length)%zones.length;hovered=zones[keyboardIndex];canvas.setAttribute('aria-label',`${hovered.name}. Press Enter to visit this department.`);api.render()}else if((e.key==='Enter'||e.key===' ')&&hovered){e.preventDefault();const id=hovered.id;api.setFocus(id);api.opts.onSelect?.(id)}else if(e.key==='Escape'){hovered=null;api.setFocus('overview')}}
  canvas.addEventListener('pointermove',move);canvas.addEventListener('pointerleave',leave);canvas.addEventListener('click',click);canvas.addEventListener('keydown',key);
  api.setFocus=id=>{const zone=zones.find(z=>z.id===id);focused=zone?.id||'overview';hovered=null;if(zone){const p=project(zone.x+zone.w/2,zone.y+zone.d/2,30);target={x:W/2-p[0],y:H/2-p[1]+12,z:1.72}}else target={x:0,y:0,z:1};if(api.opts.reduceMotion)camera={...target};api.render()};
  api.cleanup=()=>{canvas.removeEventListener('pointermove',move);canvas.removeEventListener('pointerleave',leave);canvas.removeEventListener('click',click);canvas.removeEventListener('keydown',key);canvas.style.cursor=''};
  return api;
}

function moodWord(m){return m>=74?'thriving':m>=60?'engaged':m>=45?'steady':m>=30?'strained':'at risk'}
const LINES={
  Engineering:['Tests are green.','Shipping a fix now.','Who touched prod?','Refactor done!','Pairing after lunch?'],
  Product:['Users love the new flow.','Reviewing the roadmap.','Beta feedback is in.','One more prototype.'],
  Sales:['Demo booked!','Following up a lead.','Pipeline looks healthy.','They want a discount…'],
  Marketing:['Campaign is live.','CTR is up today.','New brand assets!'],
  Finance:['Invoices sent.','Checking the runway.','Books reconcile.'],
  Operations:['Servers look stable.','Vendor call at 3.','Uptime is solid.'],
  happy:['Love this team.','Great week!','We are on a roll.'],
  low:['I need a break.','Another late night…','Does anyone notice?','Thinking about my options.'],
  idle:['Coffee?','Standup in 5.','Nice work, all.']};
function chatterLine(st,pulse,seed){const k=Math.abs(seed|0);const pool=[];const m=st?finite(st.morale,60):60;if(m<45)pool.push(...LINES.low,...LINES.low);else if(m>=74)pool.push(...LINES.happy);pool.push(...(LINES[st?.department]||LINES.idle));if(Array.isArray(pulse))for(const p of pulse)if(p)pool.push(String(p),String(p));return pool.length?pool[k%pool.length]:''}
function roomMood(role,opts,confidence){if(opts.status==='won')return 'happy';if(opts.status==='lost'||opts.status==='walked')return role==='counterparty'?'neutral':'concerned';if(role==='counterparty')return confidence>=72?'happy':confidence>=58?'confident':confidence<35?'concerned':'neutral';if(role==='founder')return opts.tone==='negative'?'concerned':opts.tone==='positive'?'confident':'neutral';return confidence<35?'concerned':confidence>=65?'confident':'neutral'}
function speakingRole(opts){const s=String(opts.speaker??'').trim().toLowerCase();if(['won','lost','walked','accepted','declined'].includes(opts.status)||!s||s.includes('commentary')||s.includes('facilitator'))return null;if(s==='team'||s.includes('commercial lead'))return 'team';if(s.includes('advisor')||s==='mira')return 'advisor';if(s==='founder'||s==='you'||s===String(opts.founderName||'').trim().toLowerCase())return 'founder';if(s==='counterparty'||s===String(opts.counterpartyName||'').trim().toLowerCase())return 'counterparty';return null}

export function mountBoardroom(canvas,options={}){
  canvas.setAttribute('role','img');
  function draw(api){
    const {ctx:c,opts}=api,W=api.width,H=api.height,t=api.time,narrow=W<900,speaker=speakingRole(opts),confidence=clamp(finite(opts.confidence,50),0,100);
    const x0=W*.13,x1=W*.87,wallY=H*.55,windowTop=58,windowBottom=wallY-10;
    c.fillStyle='#213e33';c.fillRect(0,0,W,H);
    polygon(c,[[0,0],[x0,43],[x0,wallY],[0,wallY+55]],'#b7ba9b');polygon(c,[[W,0],[x1,43],[x1,wallY],[W,wallY+55]],'#9fab8c');
    rect(c,x0,43,x1-x0,wallY-35,0,'#d5d3af');
    // Daylight, waterfront and overlapping skyline silhouettes are paths too.
    const sky=c.createLinearGradient(0,windowTop,0,windowBottom);sky.addColorStop(0,'#8db8b5');sky.addColorStop(1,'#cad1af');rect(c,x0+9,windowTop,x1-x0-18,windowBottom-windowTop,0,sky);
    rect(c,x0+9,windowBottom-42,x1-x0-18,42,0,'#a9c1ae');
    c.save();c.beginPath();c.rect(x0+9,windowTop,x1-x0-18,windowBottom-windowTop);c.clip();for(let i=0;i<24;i++){const x=x0+10+i*(x1-x0)/24,h=24+(i*37%89),w=19+(i%3)*6;rect(c,x,windowBottom-25-h,w,h,0,i%2?'#739f96':'#88ada0');if(i%4===0)polygon(c,[[x,windowBottom-25-h],[x+w/2,windowBottom-39-h],[x+w,windowBottom-25-h]],'#6d9a91');for(let y=windowBottom-18-h;y<windowBottom-34;y+=13)for(let k=0;k<2;k++)rect(c,x+5+k*8,y,3,5,0,'#bfd0b3')}
    for(let i=0;i<6;i++)path(c,[[x0+30+i*100,windowBottom-12],[x0+75+i*100,windowBottom-12]],'#d5dbb955',1.3);c.restore();
    for(let i=0;i<=5;i++){const x=x0+6+(x1-x0-12)*i/5;rect(c,x-3,54,6,windowBottom-48,0,'#577960');rect(c,x+3,54,1,windowBottom-48,0,'#e5e5bf')}
    rect(c,x0+2,windowBottom-2,x1-x0-4,11,0,'#849b78');path(c,[[x0+8,windowTop+(windowBottom-windowTop)*.57],[x1-8,windowTop+(windowBottom-windowTop)*.57]],'#829c7a',3);
    polygon(c,[[x0+40,windowTop],[x0+66,windowTop],[x0+207,windowBottom],[x0+181,windowBottom]],'#f4edce33');polygon(c,[[x1-178,windowTop],[x1-124,windowTop],[x1-12,windowBottom-56],[x1-12,windowBottom]],'#fff6d221');
    // Pale oak slats, a framed chart, a ceiling rail and warm pendant shades.
    for(let x=6;x<x0-10;x+=12)path(c,[[x,8+x*.23],[x,wallY+55-x*.35]],'#7e8d685e',3.3);
    const screenX=23,screenY=107,sw=Math.max(66,x0-39),sh=103;polygon(c,[[screenX,screenY],[screenX+sw,screenY+13],[screenX+sw,screenY+sh],[screenX,screenY+sh+7]],'#315a4c','#849b78',2);for(let i=0;i<4;i++)path(c,[[screenX+10,screenY+39+i*17],[screenX+sw-10,screenY+43+i*15]],'#6e997133',.7);path(c,[[screenX+12,screenY+85],[screenX+sw*.36,screenY+70],[screenX+sw*.55,screenY+77],[screenX+sw*.75,screenY+53],[screenX+sw-12,screenY+40]],'#c4d7a4',2.5);
    polygon(c,[[0,0],[W,0],[x1,44],[x0,44]],'#315043');path(c,[[x0+20,25],[x1-20,25]],'#8baf8166',2);
    polygon(c,[[x0,wallY],[x1,wallY],[W,wallY+55],[W,H],[0,H],[0,wallY+55]],'#a99c73');for(let i=-12;i<20;i++)path(c,[[W/2+i*21,wallY],[W/2+i*103,H]],'#6e765332',1);for(let y=wallY+28;y<H;y+=33)path(c,[[0,y],[W,y]],'#d6c49755',.8);
    for(const px of [W*.31,W*.69]){path(c,[[px,0],[px,63]],'#28483b',2);polygon(c,[[px-30,58],[px+30,58],[px+42,75],[px-42,75]],'#4a7057',C.ink,1.2);oval(c,px,75,42,7,'#aeb98a',C.ink,1);oval(c,px,77,33,4,'#eddbac');glow(c,px,130,110,'#f4deb21a')}
    // A credenza, ceramics, books and large outlined indoor leaves.
    polygon(c,[[x1+8,wallY-34],[W-18,wallY-13],[W-18,wallY+55],[x1+8,wallY+24]],'#9b835a',C.ink,.8);polygon(c,[[x1+4,wallY-43],[W-14,wallY-20],[W-18,wallY-11],[x1+7,wallY-33]],'#d6bc8b',C.ink,.8);path(c,[[x1+(W-x1)*.52,wallY-21],[x1+(W-x1)*.52,wallY+38]],'#6f704c',1.4);
    for(let i=0;i<3;i++){rect(c,x1+22+i*14,wallY-55+i*3,9,18,2,['#d9d4b2','#f1e5c5','#76977c'][i],C.ink,.6);oval(c,x1+26.5+i*14,wallY-55+i*3,4.5,1.6,'#e8e3c4')}
    plant(c,x0-19,wallY+30,narrow?.9:1.15,t);plant(c,x1-3,wallY+9,.85,t);
    // Four identities are seated on the far side of the table. Foreground table
    // geometry occludes their legs, with animated hands meeting its upper edge.
    const footY=narrow?452:436,mainHeight=narrow?420:430,backHeight=narrow?320:350;
    const people=[{role:'advisor',index:opts.advisorAvatar??8,x:W*.43,y:footY-35,height:backHeight},{role:'team',index:opts.teamAvatar??2,x:W*.57,y:footY-35,height:backHeight},{role:'founder',index:opts.founderAvatar??0,x:W*.255,y:footY,height:mainHeight},{role:'counterparty',index:opts.counterpartyAvatar??1,x:W*.745,y:footY,height:mainHeight}];
    for(const p of people){const chairWidth=p.height*.31,cy=p.y-p.height*.44;rect(c,p.x-chairWidth/2,cy,chairWidth,p.height*.29,18,'#456d59',C.ink,1.4);path(c,[[p.x-chairWidth*.36,cy+10],[p.x+chairWidth*.36,cy+10]],'#9cb28a99',1.3);path(c,[[p.x-chairWidth*.42,cy+p.height*.26],[p.x-chairWidth*.46,p.y]],'#47604b',5);path(c,[[p.x+chairWidth*.42,cy+p.height*.26],[p.x+chairWidth*.46,p.y]],'#47604b',5)}
    for(const p of people){drawCharacter(c,p.index,{x:p.x,y:p.y,height:p.height,pose:'seated',time:t,speaking:speaker===p.role,expression:roomMood(p.role,opts,confidence),nod:speaker&&speaker!==p.role&&(opts.tone==='positive'||(p.role!=='counterparty'&&speaker!=='counterparty')),look:(()=>{const sp=people.find(q=>q.role===speaker);return sp&&sp!==p?Math.sign(sp.x-p.x)*(p.role==='counterparty'?-1:1):0})(),flip:p.role==='counterparty',reduceMotion:!!opts.reduceMotion});if(speaker===p.role){const py=p.y-p.height*.8-19;rect(c,p.x-16,py-10,32,21,10,'#254b38','#b6cda1',.8);for(let i=0;i<3;i++){const h=opts.reduceMotion?6:4+Math.abs(Math.sin(t*5+i)) *7;rect(c,p.x-7+i*5.5,py-h/2,2.6,h,1.3,'#d7e3b6')}}}
    const tableTop=narrow?324:307,tableBottom=H*.86,tableLeft=W*.09,tableRight=W*.91;
    polygon(c,[[W*.24,tableTop+35],[W*.28,tableTop+35],[W*.25,H*.96],[W*.21,H*.96]],'#56714f',C.ink,1);polygon(c,[[W*.72,tableTop+35],[W*.76,tableTop+35],[W*.79,H*.96],[W*.75,H*.96]],'#56714f',C.ink,1);
    const points=[[W*.26,tableTop],[W*.74,tableTop],[tableRight,tableBottom-30],[tableRight-13,tableBottom],[tableLeft+13,tableBottom],[tableLeft,tableBottom-30]];polygon(c,points.map(([x,y])=>[x,y+10]),'#a28a5d',C.ink,1.2);polygon(c,points,'#d6bd8b','#e8d4a4',1.4);
    for(let i=0;i<8;i++){const y=tableTop+18+i*(tableBottom-tableTop)/9,spread=(y-tableTop)/(tableBottom-tableTop);path(c,[[W*.27-spread*W*.155,y],[W*.73+spread*W*.155,y]],'#aa945e33',.9)}
    // Meeting kit: branded folders, annotated paper, tablets, glass water,
    // pens and an elliptical conference speaker with an active status lamp.
    function papers(x,y,s=1){polygon(c,[[x-24*s,y],[x+22*s,y],[x+31*s,y+29*s],[x-21*s,y+29*s]],'#f0e9cb','#a7ac83',.7);for(let i=0;i<5;i++)path(c,[[x-14*s+i*.7,y+7*s+i*4*s],[x+(i===0?8:18)*s+i*.7,y+7*s+i*4*s]],i===0?'#7f9e75':'#b3b999',i===0?1.5:.9);path(c,[[x+24*s,y+4*s],[x+32*s,y+23*s]],'#3a6552',2.2)}
    papers(W*.34,tableTop+22,.95);papers(W*.66,tableTop+32,1.05);
    polygon(c,[[W*.44,tableTop+18],[W*.51,tableTop+18],[W*.525,tableTop+45],[W*.449,tableTop+45]],'#365e51','#7d9875',1);path(c,[[W*.456,tableTop+27],[W*.496,tableTop+27]],'#a7c394',2);path(c,[[W*.46,tableTop+34],[W*.505,tableTop+34]],'#7aa781',1.5);
    for(const [xx,yy]of [[W*.27,tableTop+26],[W*.74,tableTop+27],[W*.4,tableTop+76],[W*.62,tableTop+95]]){oval(c,xx+1,yy+17,9,3,'#6a815343');rect(c,xx-5,yy-7,10,23,3,'#dce8ce55','#e7f0d7',1);oval(c,xx,yy-7,5,2,'#e5e9cd77','#d2dfbb',.8);path(c,[[xx-3,yy+8],[xx+3,yy+8]],'#b4d0b2',1.2)}
    oval(c,W*.53,tableTop+93,27,11,'#547655');oval(c,W*.53,tableTop+89,25,9,'#40664c',C.ink,1);for(let i=0;i<5;i++)path(c,[[W*.53-13+i*6,tableTop+85],[W*.53-14+i*6,tableTop+91]],'#7b9a6e',.8);oval(c,W*.53+15,tableTop+89,2,1.7,speaker?'#c8dfa3':'#93ae7a');
    // A short rim light and soft lower tint leave the DOM dialogue legible.
    path(c,[[tableLeft+15,tableBottom-2],[tableRight-15,tableBottom-2]],'#f0ddb0',1.2);
    const shade=c.createLinearGradient(0,H*.72,0,H);shade.addColorStop(0,'#173a2900');shade.addColorStop(1,'#173a2938');rect(c,0,H*.72,W,H*.28,0,shade);
    const spoken=speaker?`${speaker==='founder'?opts.founderName||'Your founder':speaker==='counterparty'?opts.counterpartyName||'The counterparty':speaker==='advisor'?'Your advisor':'Your commercial lead'} is speaking.`:'The participants are listening.';
    const aria=`Vector negotiation room. ${opts.founderName||'Your founder'} on the left, ${opts.counterpartyName||'the counterparty'} on the right, your advisor and commercial lead between them. ${spoken}`;if(canvas.getAttribute('aria-label')!==aria)canvas.setAttribute('aria-label',aria);
  }
  return sceneBase(canvas,draw,(w,h)=>w/h<1.2?[760,610]:[1100,590],options);
}
