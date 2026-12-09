/* Illustrated scenes, cast atlas and original fallback artwork. No external runtime assets. */
const PALETTES = [
  {skin:'#925c42',shade:'#75452f',hair:'#202a2a',coat:'#275b50',shirt:'#e4d7b9',bg:'#31483e',style:'crop',glasses:false},
  {skin:'#bd825f',shade:'#9b6548',hair:'#2c2227',coat:'#84634d',shirt:'#f4dfc1',bg:'#4d4444',style:'bob',glasses:false},
  {skin:'#70492f',shade:'#533522',hair:'#182321',coat:'#454f70',shirt:'#d3dbd4',bg:'#3d4150',style:'afro',glasses:true},
  {skin:'#daa982',shade:'#bc8a66',hair:'#41342d',coat:'#52645b',shirt:'#e8dfcb',bg:'#48544c',style:'sweep',glasses:false},
  {skin:'#8f5d44',shade:'#71432e',hair:'#24272c',coat:'#6f515b',shirt:'#ead8c2',bg:'#59454b',style:'long',glasses:true},
  {skin:'#e1b99a',shade:'#c79676',hair:'#a08e74',coat:'#405765',shirt:'#e3e0d4',bg:'#3d5059',style:'crop',glasses:false},
  {skin:'#aa7050',shade:'#8b5339',hair:'#1f2426',coat:'#a28247',shirt:'#ece3ce',bg:'#5c4e37',style:'short',glasses:false},
  {skin:'#6e4535',shade:'#513023',hair:'#202124',coat:'#596d65',shirt:'#e2d1b6',bg:'#3b5048',style:'bob',glasses:false},
  {skin:'#edbf9a',shade:'#cd9570',hair:'#423b35',coat:'#56516e',shirt:'#e1e1d9',bg:'#4f465e',style:'long',glasses:true},
  {skin:'#a6785a',shade:'#885b42',hair:'#50504a',coat:'#485d70',shirt:'#e8dbca',bg:'#3e4d60',style:'sweep',glasses:true}
];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function fallbackPortrait(index = 0, size = 40) {
  const p = PALETTES[((Number(index)||0)%10+10)%10];
  const hair = p.style === 'afro' ? `<path d="M20 34C13 18 25 9 36 10C46 5 61 13 63 25L59 42H22Z" fill="${p.hair}"/><circle cx="24" cy="23" r="9" fill="${p.hair}"/><circle cx="53" cy="19" r="10" fill="${p.hair}"/>` : p.style === 'long' || p.style === 'bob' ? `<path d="M20 35C16 10 33 7 42 9C62 10 64 25 61 40L65 ${p.style==='long'?65:50}H17L20 35Z" fill="${p.hair}"/>` : '';
  const topHair = ['long','bob'].includes(p.style) ? `<path d="M22 33C20 15 27 11 40 11C54 11 60 22 58 35L50 25C40 26 34 23 30 20C28 25 26 30 22 33Z" fill="${p.hair}"/>` : p.style === 'sweep' ? `<path d="M23 29C17 13 27 9 43 9C52 7 61 14 60 22L55 32L49 22C37 25 32 24 28 22L25 33Z" fill="${p.hair}"/>` : `<path d="M22 30C20 12 31 10 41 10C52 10 59 17 58 30L53 24C42 25 31 25 27 23L25 33Z" fill="${p.hair}"/>`;
  return `<svg class="sm-portrait" width="${Number(size)||40}" height="${Number(size)||40}" viewBox="0 0 80 80" role="img" aria-label="Character portrait" xmlns="http://www.w3.org/2000/svg"><rect width="80" height="80" rx="14" fill="${p.bg}"/><path d="M0 64L80 16V80H0Z" fill="#ffffff" opacity=".035"/>${hair}<path d="M7 80L11 64Q16 57 30 55H50Q66 57 70 65L75 80" fill="${p.coat}"/><path d="M29 55L40 72L51 55L46 52H34Z" fill="${p.shirt}"/><path d="M33 44H47V57Q40 65 33 57Z" fill="${p.shade}"/><path d="M23 30C22 18 30 14 40 14C52 14 58 21 57 33L54 45Q49 56 40 56Q29 53 26 44Z" fill="${p.skin}"/><path d="M53 29L54 43Q50 53 40 56L44 46L47 33Z" fill="${p.shade}" opacity=".22"/><ellipse cx="24" cy="36" rx="3" ry="5" fill="${p.skin}"/><ellipse cx="56" cy="36" rx="3" ry="5" fill="${p.shade}"/>${topHair}<path d="M28 31L35 30M45 30L51 31" fill="none" stroke="${p.hair}" stroke-width="1.8" stroke-linecap="round"/><path d="M40 33L38 42H42" fill="none" stroke="${p.shade}" stroke-width="1.3" stroke-linejoin="round"/><ellipse cx="32" cy="35" rx="1.3" ry="1.7" fill="#252a2b"/><ellipse cx="48" cy="35" rx="1.3" ry="1.7" fill="#252a2b"/><path d="M35 47Q40 50 45 46" fill="none" stroke="#633f34" stroke-width="1.3" stroke-linecap="round"/>${p.glasses?'<g fill="none" stroke="#b7b1a0" stroke-width="1.3"><rect x="26" y="31" width="12" height="9" rx="3"/><rect x="43" y="31" width="12" height="9" rx="3"/><path d="M38 34H43M23 33H26M55 33H58"/></g>':''}<path d="M29 58L25 65L35 79M51 58L55 65L45 79" fill="none" stroke="#ffffff" stroke-opacity=".13" stroke-width="1.4"/></svg>`;
}

function polygon(ctx, pts, fill, stroke, width = 1) {
  ctx.beginPath(); pts.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p)); ctx.closePath();
  if(fill) { ctx.fillStyle=fill; ctx.fill(); }
  if(stroke) { ctx.strokeStyle=stroke; ctx.lineWidth=width; ctx.stroke(); }
}
function line(ctx, pts, color, width=1) {
  ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.lineJoin='round';ctx.stroke();
}
function ellipse(ctx,x,y,rx,ry,fill) {ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();}
function rounded(ctx,x,y,w,h,r,fill,stroke) {
  ctx.beginPath();ctx.roundRect(x,y,w,h,r);if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.stroke();}
}
function label(ctx,text,x,y,color='#b7c6bf',size=11,align='left',weight=500) {ctx.fillStyle=color;ctx.font=`${weight} ${size}px Inter, ui-sans-serif, system-ui, sans-serif`;ctx.textAlign=align;ctx.fillText(text,x,y);}
function inside(point, vertices) {let n=false;for(let i=0,j=vertices.length-1;i<vertices.length;j=i++){const a=vertices[i],b=vertices[j];if((a[1]>point[1])!==(b[1]>point[1])&&point[0]<(b[0]-a[0])*(point[1]-a[1])/(b[1]-a[1])+a[0])n=!n;}return n;}
function sceneBase(canvas, draw, width, height, initial) {
  const ctx=canvas.getContext('2d');
  if(!ctx)return {opts:{...initial},destroy(){},update(){},setFocus(){}};
  let opts={...initial}, raf=0, destroyed=false, cw=1,ch=1,last=0,start=performance.now();
  const api={canvas,ctx,opts,
    get cw(){return cw}, get ch(){return ch}, get width(){return width}, get height(){return height},
    get time(){return opts.reduceMotion?0:(performance.now()-start)/1000},
    render(){
      if(destroyed)return;
      ctx.setTransform(canvas.width/cw,0,0,canvas.height/ch,0,0);ctx.clearRect(0,0,cw,ch);
      ctx.save();const scale=Math.min(cw/width,ch/height);
      ctx.translate((cw-width*scale)/2,(ch-height*scale)/2);ctx.scale(scale,scale);
      draw(api);ctx.restore();
    },
    toPoint(e){const r=canvas.getBoundingClientRect(),scale=Math.min(cw/width,ch/height);return [(e.clientX-r.left-(cw-width*scale)/2)/scale,(e.clientY-r.top-(ch-height*scale)/2)/scale];},
    update(o){Object.assign(opts,o);api.render();schedule();}, setFocus(){},
    destroy(){destroyed=true;cancelAnimationFrame(raf);observer?.disconnect();window.removeEventListener('resize',resize);document.removeEventListener('visibilitychange',visibility);api.cleanup?.();}
  };
  function resize(){
    const r=canvas.getBoundingClientRect();cw=Math.max(1,r.width);ch=Math.max(1,r.height);
    const dpr=Math.min(window.devicePixelRatio||1,2);canvas.width=Math.round(cw*dpr);canvas.height=Math.round(ch*dpr);
    ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';api.render();
  }
  function animate(t){raf=0;if(destroyed||document.hidden||opts.reduceMotion)return;if(t-last>=32){last=t;api.render();}schedule();}
  function schedule(){if(!destroyed&&!raf&&!opts.reduceMotion&&!document.hidden)raf=requestAnimationFrame(animate);}
  function visibility(){if(document.hidden){cancelAnimationFrame(raf);raf=0;}else{api.render();schedule();}}
  const observer=typeof ResizeObserver==='function'?new ResizeObserver(resize):null;
  if(observer)observer.observe(canvas);else window.addEventListener('resize',resize);
  document.addEventListener('visibilitychange',visibility);resize();schedule();return api;
}

function proceduralCampus(canvas, options={}) {
  canvas.setAttribute('role','img');canvas.setAttribute('aria-label',options.interactive===false?'Animated isometric startup headquarters.':'Animated isometric headquarters. Select a room to visit its department.');
  const zones=[
    {id:'investors',name:'BOARDROOM',x:15,y:14,w:160,d:125},
    {id:'products',name:'PRODUCT STUDIO',x:200,y:14,w:275,d:145},
    {id:'employees',name:'TEAM LOUNGE',x:15,y:165,w:165,d:135},
    {id:'sales',name:'COMMERCIAL',x:205,y:185,w:205,d:115},
    {id:'operations',name:'OPERATIONS',x:422,y:176,w:65,d:127}
  ];
  let hovered=null,focus='overview',camera={x:0,y:0,z:1},target={x:0,y:0,z:1};
  const origin=[455,139], sx=.95,sy=.46;
  const project=(x,y,z=0)=>[origin[0]+(x-y)*sx,origin[1]+(x+y)*sy-z];
  const body=(ctx,x,y,z,w,d,h,top='#c8c3b4',left='#8c8f82',right='#a5a696',stroke=null)=>{
    polygon(ctx,[project(x,y,z+h),project(x+w,y,z+h),project(x+w,y+d,z+h),project(x,y+d,z+h)],top,stroke);
    polygon(ctx,[project(x,y+d,z),project(x,y+d,z+h),project(x+w,y+d,z+h),project(x+w,y+d,z)],left,stroke);
    polygon(ctx,[project(x+w,y,z),project(x+w,y+d,z),project(x+w,y+d,z+h),project(x+w,y,z+h)],right,stroke);
  };
  const floor=(ctx,x,y,w,d,color,stroke)=>polygon(ctx,[project(x,y),project(x+w,y),project(x+w,y+d),project(x,y+d)],color,stroke);
  function plant(ctx,x,y,scale=1) {
    const p=project(x,y,0);ctx.save();ctx.translate(...p);ctx.scale(scale,scale);
    ellipse(ctx,1,1,13,6,'#14282455');polygon(ctx,[[-7,-14],[8,-14],[5,1],[-4,1]],'#b1a08b');ellipse(ctx,0,-14,8,4,'#c4b59a');ellipse(ctx,0,-14,5.5,2.8,'#514b38');
    line(ctx,[[0,-14],[0,-37]],'#3e6850',2);
    for(let i=0;i<7;i++){const a=i*2.4;ctx.save();ctx.translate(Math.cos(a)*6,-24-Math.sin(i*.9)*11);ctx.rotate(a*.3);ellipse(ctx,0,0,4.6,10,i%2?'#56825f':'#365e48');line(ctx,[[0,7],[0,-7]],'#9aae7455',.7);ctx.restore();}
    ctx.restore();
  }
  function tree(ctx,x,y,s=1) {
    const p=project(x,y);ctx.save();ctx.translate(...p);ctx.scale(s,s);ellipse(ctx,8,5,29,13,'#101c2480');polygon(ctx,[[-3,0],[-4,-39],[3,-39],[4,0]],'#82725a');line(ctx,[[0,-23],[-10,-40]],'#887757',3);ellipse(ctx,0,-49,25,31,'#354f47');ellipse(ctx,-15,-49,16,23,'#456959');ellipse(ctx,12,-59,17,24,'#5a7b62');ellipse(ctx,1,-70,16,17,'#668565');ellipse(ctx,-4,-61,16,20,'#557a61');ctx.restore();
  }
  function chair(ctx,x,y,z=0,angle=0,color='#4c6662') {
    const p=project(x,y,z);ctx.save();ctx.translate(...p);ellipse(ctx,0,1,10,4,'#00000026');line(ctx,[[0,-6],[0,3],[-9,6]],'#3a4542',1.7);line(ctx,[[0,3],[8,6]],'#3a4542',1.7);ellipse(ctx,0,-9,9,4.5,color);rounded(ctx,-8,-28,15,17,4,color);line(ctx,[[-6,-14],[-8,-7],[7,-7]],'#718480',1.2);ctx.restore();
  }
  function tinyPerson(ctx,x,y,idx,t,walking=false,dir=1) {
    const p=project(x,y),pal=PALETTES[idx%10];ctx.save();ctx.translate(p[0],p[1]);const bob=walking?Math.sin(t*6)*.8:Math.sin(t*1.4+idx)*.3;
    ellipse(ctx,0,1,6.8,2.9,'#1a262a45');const step=walking?Math.sin(t*6)*4:0;
    line(ctx,[[-2,-10],[-2+step,0]],'#33434a',3);line(ctx,[[3,-10],[3-step,0]],'#2c3c42',3);line(ctx,[[-3+step,1],[0+step,1]],'#202e33',2.7);line(ctx,[[1-step,1],[5-step,1]],'#202e33',2.7);
    rounded(ctx,-5,-25+bob,10,15,3,pal.coat);line(ctx,[[-5,-22+bob],[-7+step*.4,-12+bob]],pal.skin,2.7);line(ctx,[[5,-22+bob],[7-step*.5,-14+bob]],pal.skin,2.7);ellipse(ctx,0,-31+bob,4.8,6.3,pal.skin);ellipse(ctx,-.3,-35+bob,5,3.5,pal.hair);ellipse(ctx,dir*2.9,-31+bob,.7,.7,'#20282a');ctx.restore();
  }
  function seated(ctx,x,y,idx,t,flip=false) {
    const p=project(x,y),pal=PALETTES[idx%10];chair(ctx,x,y);ctx.save();ctx.translate(...p);rounded(ctx,-5,-28,10,15,3,pal.coat);ellipse(ctx,0,-33+Math.sin(t+idx)*.25,4.5,6,pal.skin);ellipse(ctx,0,-36.5,4.8,3,pal.hair);line(ctx,[[4,-23],[10+(Math.sin(t*4+idx)>.5?.7:0),-20]],pal.skin,2.5);line(ctx,[[-4,-23],[-8,-19]],pal.skin,2.4);ctx.restore();
  }
  function desk(ctx,x,y,idx,t,screen=true) {
    body(ctx,x+3,y+3,0,3,3,26,'#66766e','#4f6058','#596b64');body(ctx,x+50,y+3,0,3,3,26,'#66766e','#4f6058','#596b64');body(ctx,x+3,y+30,0,3,3,26,'#66766e','#4f6058','#596b64');body(ctx,x+50,y+30,0,3,3,26,'#66766e','#4f6058','#596b64');
    body(ctx,x,y,26,57,37,3,'#bca88a','#94856e','#a19176');
    if(screen){
      const monitor=[project(x+13,y+6,47),project(x+43,y+6,47),project(x+43,y+6,29),project(x+13,y+6,29)];polygon(ctx,monitor,'#2f403e','#647870',.8);
      const inner=[project(x+15,y+6,45),project(x+41,y+6,45),project(x+41,y+6,32),project(x+15,y+6,32)];polygon(ctx,inner,idx%3===0?'#59857d':'#3b5861');
      for(let k=0;k<4;k++)line(ctx,[project(x+18,y+5.9,42-k*2.3),project(x+24+(k%3)*5,y+5.9,42-k*2.3)],k===0?'#a4d3b8':'#8fa4a5',.7);
      body(ctx,x+24,y+10,29,8,5,1,'#465551','#3f4b48','#3f4b48');floorAt(ctx,x+13,y+22,27,8,30,'#7e8277');
    }
    const cup=project(x+47,y+22,32);ellipse(ctx,...cup,2.3,1.2,'#eee2c8');ctx.fillStyle='#d3cab7';ctx.fillRect(cup[0]-2,cup[1],4,4);ellipse(ctx,cup[0],cup[1],1.5,.8,'#5f513f');
    if(idx%2===0){const sheet=[project(x+3,y+15,30),project(x+11,y+15,30),project(x+11,y+27,30),project(x+3,y+27,30)];polygon(ctx,sheet,'#d5d5bc');}
    seated(ctx,x+26,y+43,idx,t);
  }
  function floorAt(ctx,x,y,w,d,z,c){polygon(ctx,[project(x,y,z),project(x+w,y,z),project(x+w,y+d,z),project(x,y+d,z)],c);}
  function sofa(ctx,x,y,w=70){body(ctx,x,y,0,w,26,10,'#6c8271','#4b6559','#617765');body(ctx,x,y,10,w,7,21,'#7f9481','#536e5c','#6f856e');body(ctx,x,y+8,10,w,19,5,'#91a28a','#6d836f','#78907b');body(ctx,x,y,10,7,27,13,'#879c83','#61775e','#6d876a');body(ctx,x+w-7,y,10,7,27,13,'#879c83','#61775e','#6d876a');line(ctx,[project(x+w/2,y+8,15),project(x+w/2,y+26,15)],'#526d5355',1);}
  function glow(ctx,x,y,r,color){const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'#d5b78100');ellipse(ctx,x,y,r,r*.55,g);}
  function glassWall(ctx,x,y,w,d,z,h){
    const a=project(x,y,z),b=project(x+w,y+d,z),c=project(x+w,y+d,z+h),e=project(x,y,z+h);
    polygon(ctx,[a,b,c,e],'#86b7c51c','#91b8bd50',1);
    line(ctx,[a,e,c,b],'#879f9566',1.5);const n=Math.max(1,Math.round((w+d)/40));for(let i=1;i<n;i++){let f=i/n;line(ctx,[project(x+w*f,y+d*f,z),project(x+w*f,y+d*f,z+h)],'#759e9d55',1);}
    line(ctx,[project(x+w*.12,y+d*.12,z+h-6),project(x+w*.6,y+d*.6,z+8)],'#d4e5db25',6);
  }
  function wallArt(ctx,x,y){const p=[project(x,y,76),project(x+42,y,76),project(x+42,y,43),project(x,y,43)];polygon(ctx,p,'#c8c1aa','#4d5d53',2);polygon(ctx,[project(x+4,y,47),project(x+13,y,68),project(x+25,y,48)],'#777b57');polygon(ctx,[project(x+16,y,47),project(x+29,y,71),project(x+39,y,47)],'#546a5c');}
  function draw(api) {
    const {ctx,opts}=api,t=api.time;const rate=opts.reduceMotion?1:.09;
    camera.x+=(target.x-camera.x)*rate;camera.y+=(target.y-camera.y)*rate;camera.z+=(target.z-camera.z)*rate;
    const bg=ctx.createLinearGradient(0,0,0,600);bg.addColorStop(0,'#162423');bg.addColorStop(1,'#111c1d');ctx.fillStyle=bg;ctx.fillRect(0,0,1100,600);
    // Fine cartographic grid under the architecture.
    ctx.save();ctx.globalAlpha=.09;for(let i=-900;i<1500;i+=45)line(ctx,[[i,0],[i+1100,600]],'#75a290',.6);for(let i=-400;i<1500;i+=45)line(ctx,[[i,0],[i-1100,600]],'#75a290',.6);ctx.restore();
    ctx.save();ctx.translate(550,300);ctx.scale(camera.z,camera.z);ctx.translate(-550+camera.x,-300+camera.y);
    // Soft architectural cast shadow.
    ctx.save();ctx.filter='blur(17px)';floor(ctx,-22,-18,559,383,'#020c14a0');ctx.restore();
    body(ctx,-40,-37,-20,575,386,12,'#33483f','#24352f','#2b3b34');
    floor(ctx,-31,-28,558,369,'#52634f');
    // Landscaping and paved paths.
    floor(ctx,-26,-20,548,340,'#6c7462');floor(ctx,-20,-15,535,332,'#797c67');
    body(ctx,0,0,-6,496,316,9,'#b1ad94','#666e5e','#858b70');
    floor(ctx,6,6,484,303,'#ada991');
    for(let row=10;row<307;row+=15){line(ctx,[project(6,row),project(490,row)],'#777b6534',.7);for(let col=6+(Math.round(row/15)%2)*40;col<490;col+=80)line(ctx,[project(col,row),project(col,row+15)],'#74755e30',.65);}
    // Back walls: warm timber to the west, glazed skyline wall behind the studio.
    body(ctx,0,0,0,7,316,88,'#bec7b4','#889681','#aeb7a0');
    body(ctx,7,0,0,489,6,88,'#abbba9','#728a7b','#9daf9e');
    for(let yy=8;yy<306;yy+=13)line(ctx,[project(7,yy,6),project(7,yy,84)],'#6d7f683a',1.4);
    // Studio panoramic windows; blue-green layered outside view.
    polygon(ctx,[project(205,6,20),project(486,6,20),project(486,6,78),project(205,6,78)],'#4b7476');
    for(let k=0;k<10;k++){const x=208+k*27;const h=18+(k*17%30);polygon(ctx,[project(x,6,20),project(x+20,6,20),project(x+20,6,h+20),project(x,6,h+20)],k%2?'#39595f':'#40646b');}
    for(let x=205;x<=486;x+=46)line(ctx,[project(x,5.5,20),project(x,5.5,78)],'#aec1af',2.2);
    line(ctx,[project(205,5,45),project(486,5,45)],'#90b1a1',1.5);
    line(ctx,[project(222,5,74),project(271,5,26)],'#d9e8db22',7);line(ctx,[project(401,5,74),project(450,5,26)],'#d9e8db22',7);
    wallArt(ctx,91,7);
    // Colored rugs make each team's territory legible.
    floor(ctx,18,20,153,112,'#64796d');floor(ctx,209,23,270,132,'#959c86');floor(ctx,18,170,160,124,'#7d8b6f');floor(ctx,208,184,204,114,'#8b9177');
    for(let i=0;i<8;i++)line(ctx,[project(20,178+i*15),project(173,178+i*15)],'#b2b28b21',1);
    // Meeting room equipment and furniture.
    body(ctx,20,15,0,66,12,25,'#8a816b','#6a6b56','#797e65');
    const screen=[project(32,7,72),project(81,7,72),project(81,7,42),project(32,7,42)];polygon(ctx,screen,'#223d39','#b5baa3',1.6);
    line(ctx,[project(38,6,48),project(49,6,54),project(60,6,52),project(73,6,64)],'#85c7a2',1.8);
    for(const xy of [[59,53],[102,53],[143,53],[59,112],[102,112],[143,112]])chair(ctx,...xy,0,0,'#526c60');
    body(ctx,38,60,0,123,42,25,'#9a8d72','#706f5a','#8b8368');body(ctx,35,57,25,129,48,3,'#c1b297','#8a826d','#a49477');
    floorAt(ctx,78,73,22,14,29,'#e1dfc8');floorAt(ctx,110,70,20,14,29,'#455c55');
    const meetingCup=project(48,72,30);ellipse(ctx,...meetingCup,2.5,1.6,'#e6dcc1');
    // Desk pods are depth sorted with their seated staff.
    const desks=[[219,28,0],[293,28,3],[367,28,2],[219,99,1],[293,99,6],[367,99,4],[224,194,7],[299,194,9],[224,259,5],[299,259,0]];
    for(const [x,y,i] of desks.sort((a,b)=>a[0]+a[1]-b[0]-b[1]))desk(ctx,x,y,i,t);
    // Operations rack, acoustic panels, and servers with subtly pulsing LEDs.
    body(ctx,441,187,0,33,84,52,'#55675a','#344b41','#435a4e');
    for(let y=190;y<268;y+=12){body(ctx,475,y,5,1,8,39,'#3c4e43','#263e34','#31473c');const p=project(477,y+3,37);ellipse(ctx,p[0],p[1],1,1,Math.sin(t*2+y)>.4?'#a5d49b':'#5f9471');}
    // Lounge, books, reception, coffee, and foliage.
    sofa(ctx,23,178,94);sofa(ctx,23,260,94);
    body(ctx,54,219,0,52,27,16,'#b2a280','#887f65','#a09477');body(ctx,52,217,16,56,31,2,'#c8b895','#a59a79','#b5a480');
    floorAt(ctx,66,224,17,13,19,'#d3c7a6');floorAt(ctx,73,221,17,13,20,'#3f7465');
    body(ctx,10,135,0,115,19,25,'#a68e6c','#80745a','#8f7c5d');body(ctx,9,134,25,117,21,3,'#c6b392','#9a876b','#b29e7d');body(ctx,34,140,28,18,10,21,'#59615b','#313d37','#485049');
    const cp=project(65,144,31);ellipse(ctx,cp[0],cp[1],3,1.5,'#d8d5c0');
    if(!opts.reduceMotion){ctx.save();ctx.globalAlpha=.18;for(let k=0;k<3;k++)line(ctx,[[cp[0]+Math.sin(t*1.5+k)*1.8,cp[1]-5-k*5],[cp[0]+Math.sin(t*1.5+k+1)*2,cp[1]-10-k*5]],'#e5dfbd',1.2);ctx.restore();}
    // Open glass partitions retain the room connections.
    glassWall(ctx,182,7,0,142,0,69);glassWall(ctx,14,151,116,0,0,69);glassWall(ctx,181,182,0,123,0,62);
    for(const [x,y,s] of [[17,22,1],[170,25,.85],[182,150,.8],[478,23,1],[476,140,.9],[175,296,.8],[414,294,1],[133,174,.7],[15,305,.8]])plant(ctx,x,y,s);
    // Building perimeter, front doors and stone entrance.
    body(ctx,0,310,0,194,6,15,'#b2b39b','#7c8c76','#9b9e85');body(ctx,342,310,0,154,6,15,'#b2b39b','#7c8c76','#9b9e85');
    body(ctx,496,0,0,5,316,15,'#b2b39b','#7c8c76','#9b9e85');
    body(ctx,204,316,-5,128,18,5,'#9d9e86','#76826d','#8b927a');body(ctx,209,334,-10,118,10,5,'#8d937b','#6a7b67','#7d8a70');
    // Warm floor lighting brings the drawn architecture to life.
    for(const xy of [[99,100],[310,130],[91,245]]){const p=project(...xy);glow(ctx,p[0],p[1],51,'#e6c88813');}
    // Staff wander on proper circulation paths and return to departments.
    const active=Math.max(3,Math.min(8,Array.isArray(opts.employees)?opts.employees.length:Number(opts.employees)||4));
    const walkers=[{x:193+Math.sin(t*.18)*7,y:140+Math.sin(t*.22)*126,idx:0},{x:206+Math.sin(t*.19+1)*178,y:170,idx:1},{x:146,y:231+Math.sin(t*.25+2)*59,idx:3},{x:420,y:190+Math.sin(t*.18+3)*92,idx:6}];
    for(let i=0;i<Math.min(active,4);i++){const p=walkers[i];tinyPerson(ctx,p.x,p.y,p.idx,t+i*3,!opts.reduceMotion,Math.cos(t*.2+i)>0?1:-1);}
    // Landscaping foreground, with blue pedestrian lamps.
    for(const [x,y,s] of [[-18,-15,.84],[-21,91,.77],[-21,227,.88],[504,-18,.88],[520,100,.68],[517,286,.84],[-15,324,.87],[396,333,.63]])tree(ctx,x,y,s);
    for(const xy of [[142,333],[362,333]]){const p=project(...xy);line(ctx,[[p[0],p[1]],[p[0],p[1]-29]],'#718178',2);ellipse(ctx,p[0],p[1]-30,4,2,'#ddce9e');glow(ctx,p[0],p[1]-27,19,'#e6d2951f');}
    // Hover/focus labels, shown only for real interactive rooms.
    if(hovered || focus!=='overview'){
      const z=zones.find(z=>z.id===(hovered?.id||focus));if(z){const p=project(z.x+z.w/2,z.y+z.d/2,7);const points=[project(z.x,z.y,1),project(z.x+z.w,z.y,1),project(z.x+z.w,z.y+z.d,1),project(z.x,z.y+z.d,1)];polygon(ctx,points,'#6ce6a20c','#8fdcb188',1.2);ctx.save();ctx.translate(p[0],p[1]-55);const w=z.name.length*6.6+32;rounded(ctx,-w/2,-20,w,29,6,'#132b24ee','#77b99866');label(ctx,z.name,0,-1,'#def0d8',10,'center',650);ctx.restore();}
    }
    ctx.restore();
    // The architectural drawing's understated coordinate markers.
    label(ctx,'HQ / '+String(opts.location||'LAGOS').toUpperCase(),34,552,'#9aaea0',11,'left',600);
    label(ctx,'N',1038,63,'#9eafa2',11,'center',650);line(ctx,[[1038,73],[1038,101]],'#789584',1);polygon(ctx,[[1038,69],[1034,78],[1042,78]],'#9cb09f');
    if(opts.interactive!==false)label(ctx,'SELECT A SPACE TO EXPLORE',34,573,'#627b70',9,'left',550);
  }
  const api=sceneBase(canvas,draw,1100,600,options);
  const move=e=>{const p=api.toPoint(e);const q=[(p[0]-550)/camera.z+550-camera.x,(p[1]-300)/camera.z+300-camera.y];const next=zones.find(z=>inside(q,[project(z.x,z.y),project(z.x+z.w,z.y),project(z.x+z.w,z.y+z.d),project(z.x,z.y+z.d)]));if(next?.id!==hovered?.id){hovered=next;canvas.style.cursor=next&&options.interactive!==false?'pointer':'default';api.render();}};
  const leave=()=>{hovered=null;canvas.style.cursor='default';api.render();};
  const click=()=>{if(hovered&&api.opts.interactive!==false){api.setFocus(hovered.id);api.opts.onSelect?.(hovered.id);}};
  canvas.addEventListener('pointermove',move);canvas.addEventListener('pointerleave',leave);canvas.addEventListener('click',click);
  api.cleanup=()=>{canvas.removeEventListener('pointermove',move);canvas.removeEventListener('pointerleave',leave);canvas.removeEventListener('click',click);};
  api.setFocus=id=>{focus=id||'overview';const z=zones.find(z=>z.id===id);if(!z){target={x:0,y:0,z:1};}else{const p=project(z.x+z.w/2,z.y+z.d/2,20);target={x:550-p[0],y:305-p[1],z:1.45};}api.render();};
  return api;
}

function boardPerson(ctx,x,y,index,scale,t,speaking=false,confidence=60,standing=false) {
  const p=PALETTES[index%10];ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
  const breathe=Math.sin(t*1.3+index)*.8,headTilt=speaking?Math.sin(t*1.1)*.022:Math.sin(t*.8+index)*.009;
  // Tailored jacket with collar, shirt, lapels, and a gently moving hand.
  if(!standing){rounded(ctx,-39,-64,78,104,22,'#334b44','#5a6a5a');line(ctx,[[-35,32],[-39,91]],'#4d5c51',4);line(ctx,[[35,32],[39,91]],'#4d5c51',4);}
  polygon(ctx,[[-29,5],[-33,74],[-5,78],[2,33],[8,78],[34,74],[29,5]],'#303d3e');
  polygon(ctx,[[-29,-64],[-44,-47],[-35,14],[34,14],[44,-47],[29,-64],[12,-71],[-12,-71]],p.coat);
  polygon(ctx,[[-16,-67],[16,-67],[11,-19],[0,0],[-11,-19]],p.shirt);
  polygon(ctx,[[-19,-68],[-29,-53],[-15,-46],[-20,-37],[0,0]],'#00000019');polygon(ctx,[[19,-68],[29,-53],[15,-46],[20,-37],[0,0]],'#ffffff0b');
  line(ctx,[[-32,-51],[-46,-13],[-36,0]],p.coat,15);
  const gesture=speaking?Math.sin(t*2)*5:0;line(ctx,[[32,-51],[45,-22],[speaking?53:35,-10-gesture]],p.coat,15);ellipse(ctx,speaking?56:35,-9-gesture,7,5,p.skin);ellipse(ctx,-34,1,7,4,p.skin);
  line(ctx,[[-8,11],[-4,13]],'#a5b5a1',1);line(ctx,[[5,-9],[7,-8]],'#d3cfaf88',1.6);
  // Neck and deliberately asymmetric face light.
  rounded(ctx,-11,-84,22,20,5,p.shade);ctx.save();ctx.translate(0,-99+breathe);ctx.rotate(headTilt);
  if(['long','bob'].includes(p.style)){ellipse(ctx,0,-5,28,36,p.hair);rounded(ctx,-27,-2,54,p.style==='long'?54:31,10,p.hair);}
  ellipse(ctx,0,0,23,30,p.skin);ellipse(ctx,-23,3,4.5,7,p.skin);ellipse(ctx,23,3,4.5,7,p.shade);
  ctx.save();ctx.beginPath();ctx.ellipse(0,0,23,30,0,0,Math.PI*2);ctx.clip();polygon(ctx,[[10,-30],[30,-30],[30,35],[2,35],[12,8]],'#0000000c');ctx.restore();
  if(p.style==='afro'){for(let i=0;i<8;i++){const a=Math.PI+i*Math.PI/7;ellipse(ctx,Math.cos(a)*19,Math.sin(a)*23-6,11,12,p.hair);}}else{ctx.beginPath();ctx.moveTo(-23,-4);ctx.bezierCurveTo(-32,-34,-5,-40,10,-30);ctx.bezierCurveTo(31,-29,29,-10,23,-3);ctx.lineTo(17,-20);ctx.bezierCurveTo(2,-14,-6,-18,-14,-21);ctx.lineTo(-20,-3);ctx.closePath();ctx.fillStyle=p.hair;ctx.fill();}
  const blink=(Math.floor(t*1.2+index*2)%7===0&&t%1<.12);line(ctx,[[-15,-5],[-7,-6]],p.hair,1.7);line(ctx,[[7,-6],[15,-5]],p.hair,1.7);ellipse(ctx,-10,0,1.7,blink?.4:2.1,'#253230');ellipse(ctx,10,0,1.7,blink?.4:2.1,'#253230');
  line(ctx,[[0,2],[-2,12],[3,12]],p.shade,1.6);if(speaking)ellipse(ctx,0,20,4.3,2+Math.abs(Math.sin(t*9))*1.7,'#674032');else line(ctx,[[-6,19],[0,confidence>60?21:18],[6,19]],'#6b4536',1.5);
  if(p.glasses){rounded(ctx,-19,-6,16,13,4,null,'#afb3a0');rounded(ctx,3,-6,16,13,4,null,'#afb3a0');line(ctx,[[-3,-2],[3,-2]],'#afb3a0',1);}
  ctx.restore();ctx.restore();
}
function proceduralBoardroom(canvas,options={}) {
  canvas.setAttribute('role','img');canvas.setAttribute('aria-label','Live negotiation room. The current speaker presents while the other participants react.');
  function draw(api){const {ctx,opts}=api,t=api.time;const confidence=Math.max(0,Math.min(100,Number(opts.confidence)||50));const sp=String(opts.speaker||'founder').toLowerCase();const team=sp==='team'||sp.includes('advisor')||sp.includes('commercial lead');const founder=!team&&(sp.includes('founder')||sp===String(opts.founderName||'').toLowerCase()||sp==='you');const counter=!founder&&!team&&!sp.includes('commentary')&&!sp.includes('facilitator');
    const bg=ctx.createLinearGradient(0,0,0,500);bg.addColorStop(0,'#233c3a');bg.addColorStop(1,'#536355');ctx.fillStyle=bg;ctx.fillRect(0,0,1100,500);
    // Architectural walls and a Lagos-inspired skyline behind full-height glazing.
    polygon(ctx,[[0,0],[1100,0],[1100,325],[0,325]],'#344c43');polygon(ctx,[[0,0],[185,55],[185,312],[0,390]],'#263f35');polygon(ctx,[[1100,0],[947,55],[947,312],[1100,380]],'#2b4238');
    const sky=ctx.createLinearGradient(0,47,0,283);sky.addColorStop(0,'#365f65');sky.addColorStop(.65,'#7d9a8c');sky.addColorStop(1,'#aab79b');ctx.fillStyle=sky;ctx.fillRect(194,45,744,255);
    // Backwater, atmospheric buildings, and city haze.
    ctx.fillStyle='#859f91';ctx.fillRect(195,245,740,54);
    for(let i=0;i<30;i++){const x=197+i*27,h=25+(i*53%104);const c=i%3===0?'#668481':'#71928b';ctx.fillStyle=c;ctx.fillRect(x,254-h,24,h);if(i%2===0){ctx.fillStyle='#91aa9b';for(let k=0;k<5;k++)ctx.fillRect(x+5,260-h+k*15,3,6);}}
    ctx.fillStyle='#4f7773';ctx.fillRect(249,145,42,139);ctx.fillRect(256,134,28,11);ctx.fillStyle='#5c8178';ctx.fillRect(820,137,52,147);polygon(ctx,[[827,137],[846,120],[865,137]],'#557b73');
    for(let i=0;i<12;i++){line(ctx,[[258,151+i*10],[283,151+i*10]],'#8aaa9966',2);line(ctx,[[829,148+i*10],[863,148+i*10]],'#8aa49955',2);}
    const haze=ctx.createLinearGradient(0,180,0,300);haze.addColorStop(0,'#cad1ac00');haze.addColorStop(1,'#b6c3a54d');ctx.fillStyle=haze;ctx.fillRect(194,45,744,255);
    for(let x=194;x<=938;x+=124){ctx.fillStyle='#2a493e';ctx.fillRect(x-4,44,8,260);ctx.fillStyle='#678370';ctx.fillRect(x+4,44,1,260);}ctx.fillStyle='#385448';ctx.fillRect(190,42,753,7);ctx.fillRect(190,294,753,12);line(ctx,[[194,173],[938,173]],'#537264',4);
    // A reflected pane of daylight sweeps softly across the glazing.
    polygon(ctx,[[610,49],[676,49],[850,294],[784,294]],'#e8f2db09');polygon(ctx,[[200,49],[214,49],[388,294],[374,294]],'#e8f2db0b');
    // Oak slat wall, display, and architectural light.
    for(let x=0;x<175;x+=11)line(ctx,[[x,12+x*.23],[x,384-x*.4]],'#63705940',4);
    polygon(ctx,[[36,99],[158,120],[158,222],[36,229]],'#182d28','#71826c',2);
    label(ctx,'GROWTH / STRATEGY',49,126,'#9cbaa0',8,'left',650);
    line(ctx,[[52,198],[76,185],[93,189],[112,164],[141,151]],'#78c49c',2.4);line(ctx,[[52,207],[52,152]],'#527b66',1);line(ctx,[[52,207],[145,207]],'#527b66',1);
    // Ceiling, pendant lamps and hardwood floor with perspective lines.
    polygon(ctx,[[0,0],[1100,0],[948,50],[185,50]],'#1e342e');line(ctx,[[180,28],[947,28]],'#92ad8f44',3);
    const floor=ctx.createLinearGradient(0,300,0,500);floor.addColorStop(0,'#5d6a54');floor.addColorStop(1,'#344c3b');polygon(ctx,[[185,305],[947,305],[1100,384],[1100,500],[0,500],[0,390]],floor);
    for(let i=-10;i<20;i++)line(ctx,[[560+i*23,306],[560+i*100,500]],'#b2ad7b16',1);for(let y=329;y<500;y+=27)line(ctx,[[0,y],[1100,y]],'#c7b78612',1);
    for(let x of [375,732]){line(ctx,[[x,0],[x,70]],'#142b23',2);ellipse(ctx,x,71,39,8,'#c3b286');polygon(ctx,[[x-30,57],[x+30,57],[x+40,71],[x-40,71]],'#46624c');ellipse(ctx,x,73,33,5,'#e3d2a4');const g=ctx.createRadialGradient(x,156,0,x,156,133);g.addColorStop(0,'#e2cd9b0c');g.addColorStop(1,'#e2cd9b00');ellipse(ctx,x,156,133,100,g);}
    // Sideboard and indoor plants.
    polygon(ctx,[[956,263],[1066,290],[1066,357],[956,318]],'#756c50');polygon(ctx,[[955,252],[1069,278],[1066,290],[956,263]],'#aa9c70');line(ctx,[[1013,282],[1013,337]],'#4c5341',1.3);
    for(let i=0;i<3;i++){rounded(ctx,976+i*16,255+i*3,9,16,2,'#b5b69e');ellipse(ctx,980+i*16,255+i*3,4.5,2,'#e0dac0');}
    function plant(x,y,s){ctx.save();ctx.translate(x,y);ctx.scale(s,s);polygon(ctx,[[-18,-26],[18,-26],[13,8],[-13,8]],'#a59e7e');ellipse(ctx,0,-26,18,6,'#c1b795');line(ctx,[[0,-25],[0,-89]],'#638368',3);for(let i=0;i<10;i++){ctx.save();ctx.translate(Math.sin(i*2.3)*17,-45-i*5);ctx.rotate(Math.sin(i)*.8);ellipse(ctx,0,0,9,23,i%2?'#68876b':'#446f54');ctx.restore();}ctx.restore();}plant(146,335,1.1);plant(957,300,.8);
    // Back seats remain secondary; founder and buyer occupy the visible near corners.
    boardPerson(ctx,464,268,3,.57,t,team,confidence);boardPerson(ctx,646,268,9,.57,t,false,confidence);
    // The back edge and table legs anchor participants in the same space.
    polygon(ctx,[[319,345],[360,345],[372,457],[346,457]],'#293c30');polygon(ctx,[[753,345],[793,345],[770,457],[744,457]],'#293c30');
    const table=ctx.createLinearGradient(0,300,0,432);table.addColorStop(0,'#a99770');table.addColorStop(1,'#bfa77d');
    polygon(ctx,[[390,283],[714,283],[858,371],[843,408],[258,408],[242,371]],'#796d4e');polygon(ctx,[[390,274],[714,274],[858,362],[843,399],[258,399],[242,362]],table,'#d1be8a55',1.2);
    for(let i=0;i<7;i++)line(ctx,[[400-i*14,289+i*13],[713+i*15,289+i*13]],'#d8c69924',1);line(ctx,[[261,389],[841,389]],'#6c674f40',1);
    // Documents, tablets, glasses and discreet conference microphone.
    polygon(ctx,[[490,299],[547,299],[560,323],[499,323]],'#e2dfc3');for(let i=0;i<4;i++)line(ctx,[[500+i*1.5,305+i*4],[537+i*2,305+i*4]],'#8a9b7b',1);
    polygon(ctx,[[600,304],[643,304],[658,325],[612,325]],'#2c493b','#a5b39b',1);line(ctx,[[609,310],[636,310]],'#77a08c',2);line(ctx,[[616,316],[644,316]],'#608b78',2);
    for(let p of [[428,306],[680,306],[358,361],[738,361]]){ellipse(ctx,p[0],p[1]+10,8,3,'#5a715b44');rounded(ctx,p[0]-5,p[1]-8,10,17,2,'#bbd4c733','#c5decb88');ellipse(ctx,p[0],p[1]+2,4,1.5,'#a6c5b377');}
    ellipse(ctx,553,348,18,7,'#375244');ellipse(ctx,553,345,15,5,'#456553');ellipse(ctx,553,345,2,1,confidence>50?'#a3d8ac':'#d2b678');
    // Confident gestures follow the actual speaker, never the teammate.
    boardPerson(ctx,314,326,Math.abs(Number(opts.founderAvatar)||0)%10,.83,t,founder,confidence,founder&&opts.presenting);boardPerson(ctx,789,326,Math.abs(Number(opts.counterpartyAvatar??1)||0)%10,.83,t,counter,confidence);
    // Speaker indicator remains subtle; prose and outcomes live in the interface.
    const speakerX=founder?314:team?464:789, speakerY=founder||counter?220:194;
    if((founder||team||counter)&&opts.status!=='won'&&opts.status!=='lost'&&opts.status!=='walked'){
      const opacity=.25+Math.sin(t*3)*.08;ctx.save();ctx.globalAlpha=opacity;ellipse(ctx,speakerX,speakerY,24,4,'#9cd7ae');ctx.restore();
      for(let i=0;i<3;i++){const h=opts.reduceMotion?5:3+Math.abs(Math.sin(t*7+i))*7;rounded(ctx,speakerX-7+i*5,speakerY-18-h,2.5,h,1.2,'#b5e6b8');}
    }
    // Photographic vignetting and a fine, cinematic top/bottom edge.
    const vignette=ctx.createRadialGradient(550,240,130,550,240,610);vignette.addColorStop(0,'#071b1900');vignette.addColorStop(1,'#071b1966');ctx.fillStyle=vignette;ctx.fillRect(0,0,1100,500);
    label(ctx,'DEAL ROOM / '+String(opts.location||'LAGOS').toUpperCase(),26,34,'#a9bfa6',10,'left',600);
    label(ctx,opts.status==='won'?'AGREEMENT REACHED':opts.status==='lost'?'MEETING CONCLUDED':'PRIVATE MEETING',1074,34,'#9bb39b',10,'right',550);
    label(ctx,String(opts.founderName||'FOUNDER').toUpperCase(),310,469,'#bbccb6',10,'center',600);label(ctx,String(opts.counterpartyName||'COUNTERPARTY').toUpperCase(),790,469,'#bbccb6',10,'center',600);
  }
  return sceneBase(canvas,draw,1100,500,options);
}

// Stable atlas slots are the character IDs already stored in version-one saves.
export const CHARACTER_COUNT=12;
const CAST_DESCRIPTIONS=[
  'Man in an emerald jacket and ivory shirt','Woman in a taupe jacket and cream blouse',
  'Man with glasses in a navy suit','Man in a grey jacket and open-collar shirt',
  'Woman with braids and glasses in a burgundy knit','Silver-haired man in a blue suit',
  'Man in a mustard polo shirt','Woman with natural curls in an emerald jacket',
  'Woman with glasses in a plum suit','Man with glasses in a slate-blue suit',
  'Woman in a lavender jacket and silk blouse','Man in a camel jacket and dark shirt'
];
const ART={
  cast:new URL('./assets/cast.png',import.meta.url).href,
  staff:new URL('./assets/staff.png',import.meta.url).href,
  campus:new URL('./assets/hq.png',import.meta.url).href,
  boardroom:new URL('./assets/boardroom.png',import.meta.url).href
};
const assetCache=new Map();
const slot=index=>((Math.trunc(Number(index)||0)%CHARACTER_COUNT)+CHARACTER_COUNT)%CHARACTER_COUNT;
export function characterDetails(index=0){const id=slot(index);return {index:id,description:CAST_DESCRIPTIONS[id],label:`Character ${id+1}: ${CAST_DESCRIPTIONS[id]}`};}
function loadArt(key){
  if(assetCache.has(key))return assetCache.get(key);
  const promise=new Promise(resolve=>{
    if(typeof Image==='undefined'){resolve(null);return;}
    const img=new Image();img.decoding='async';
    img.onload=()=>resolve(img);img.onerror=()=>resolve(null);img.src=ART[key];
  });
  assetCache.set(key,promise);return promise;
}

// The embedded fallback stays available when an image cannot be decoded. A local
// atlas is cropped with SVG coordinates so portraits remain crisp at every size.
export function portrait(index=0,size=40){
  const id=slot(index),p=PALETTES[id%PALETTES.length],safeSize=Math.max(16,Math.min(320,Number(size)||40));
  const col=id%4,row=Math.floor(id/4),cellW=362,cellH=362;
  const crop=[4,7,8].includes(id)?224:206,cropX=col*cellW+(cellW-crop)/2+5,cropY=row*cellH;
  return `<svg class="sm-portrait sm-portrait-illustrated" width="${safeSize}" height="${safeSize}" viewBox="0 0 80 80" role="img" aria-label="${esc(characterDetails(id).label)}" xmlns="http://www.w3.org/2000/svg"><title>${esc(characterDetails(id).description)}</title><rect width="80" height="80" rx="12" fill="${p.bg}"/><svg x="0" y="0" width="80" height="80" viewBox="${cropX} ${cropY} ${crop} ${crop}" preserveAspectRatio="xMidYMid slice" overflow="hidden"><image href="${ART.cast}" x="0" y="0" width="1448" height="1086" preserveAspectRatio="none"/></svg><path d="M.5 12A11.5 11.5 0 0 1 12 .5H68A11.5 11.5 0 0 1 79.5 12V68A11.5 11.5 0 0 1 68 79.5H12A11.5 11.5 0 0 1 .5 68Z" fill="none" stroke="#ffffff" stroke-opacity=".10"/></svg>`;
}
function sourceCell(image,index){const id=slot(index),w=image.naturalWidth/4,h=image.naturalHeight/3;return {x:(id%4)*w+5,y:Math.floor(id/4)*h,w:w-10,h};}
function drawCast(ctx,image,index,x,y,width,height,flip=false){
  const s=sourceCell(image,index),scale=Math.min(width/s.w,height/s.h),dw=s.w*scale,dh=s.h*scale;ctx.save();ctx.translate(x,y);if(flip)ctx.scale(-1,1);
  ctx.drawImage(image,s.x,s.y,s.w,s.h,-dw/2,0,dw,dh);ctx.restore();
}
function imageCover(ctx,image,w,h){const s=Math.max(w/image.naturalWidth,h/image.naturalHeight),iw=image.naturalWidth*s,ih=image.naturalHeight*s;ctx.drawImage(image,(w-iw)/2,(h-ih)/2,iw,ih);}
function paintedForeground(ctx,image,shapes,w,h){
  const scale=Math.max(w/image.naturalWidth,h/image.naturalHeight),dx=(w-image.naturalWidth*scale)/2,dy=(h-image.naturalHeight*scale)/2;
  ctx.save();ctx.beginPath();
  for(const points of shapes){points.forEach((p,i)=>{const x=p[0]*scale+dx,y=p[1]*scale+dy;i?ctx.lineTo(x,y):ctx.moveTo(x,y);});ctx.closePath();}
  ctx.clip();imageCover(ctx,image,w,h);ctx.restore();
}
function imageScene(canvas,options,keys,fallback,illustrated){
  // Mount synchronously for the existing callers; replace the fallback only
  // once all required local images are decoded, preserving focus and options.
  let current=fallback(canvas,options),destroyed=false,settings={...options},focus='overview';
  Promise.all(keys.map(loadArt)).then(images=>{
    if(destroyed||images.some(img=>!img))return;
    current.destroy();current=illustrated(canvas,settings,Object.fromEntries(keys.map((key,i)=>[key,images[i]])));
    if(focus!=='overview')current.setFocus(focus);
  });
  return {get opts(){return settings;},update(next){Object.assign(settings,next);current.update(next);},setFocus(id){focus=id||'overview';current.setFocus(focus);},destroy(){destroyed=true;current.destroy();}};
}
export function mountCampus(canvas,options={}){return imageScene(canvas,options,['campus','staff'],proceduralCampus,illustratedCampus);}
export function mountBoardroom(canvas,options={}){return imageScene(canvas,options,['boardroom','cast'],proceduralBoardroom,illustratedBoardroom);}

// Coordinates are expressed in the illustrated office's 1100 × 600 stage.
// Doorways and circulation paths are kept separate from the room selection zones.
const hqPoint=(x,y)=>[x*1100/1536,y*1100/1536-(1024*1100/1536-600)/2];
function officeZone(id,name,detail,center,polygon,floor){return {id,name,detail,center:hqPoint(...center),polygon:polygon.map(p=>hqPoint(...p)),floor:floor.map(p=>hqPoint(...p))};}
const OFFICE_ZONES=[
  officeZone('investors','Boardroom','Funding & partnerships',[421,316],[[244,72],[655,72],[650,407],[132,407]],[[256,263],[640,256],[642,403],[143,403]]),
  officeZone('products','Product studio','Build the next release',[1005,321],[[778,75],[1229,75],[1275,412],[797,409]],[[784,250],[1234,243],[1268,407],[797,405]]),
  officeZone('employees','Team lounge','People & culture',[409,628],[[132,416],[660,416],[670,779],[51,780]],[[138,563],[651,563],[673,777],[51,779]]),
  officeZone('sales','Commercial floor','Customers & revenue',[1092,621],[[800,417],[1394,410],[1440,708],[865,709]],[[867,574],[1389,573],[1423,703],[868,706]]),
  officeZone('operations','Operations','Infrastructure & reliability',[1362,306],[[1240,101],[1421,109],[1490,391],[1282,408]],[[1287,292],[1447,291],[1471,389],[1286,403]])
];
function departmentBadge(ctx,z,x,y,active=false){
  const title=z.name.toUpperCase(),width=Math.max(126,title.length*6.7+40);
  ctx.save();ctx.shadowColor='#071a16a0';ctx.shadowBlur=15;ctx.shadowOffsetY=4;
  rounded(ctx,x-width/2,y-31,width,49,8,active?'#102d26f5':'#142b26eb',active?'#b4d7b194':'#a4bea536');ctx.restore();
  ellipse(ctx,x-width/2+14,y-12,2.5,2.5,active?'#cceab1':'#8eb29b');
  label(ctx,title,x+3,y-8,active?'#f1f1dc':'#d6dfcb',10,'center',650);
  label(ctx,z.detail,x,y+8,'#94afa0',8.7,'center',450);
}
const STAFF_FEET=[511,509,510,510,507,505,507,508,507,508,507,508];
const STAFF_CENTERS=[142.5,127.5,119,113.5,133,130.5,122,116,132.5,124,120.5,112];
function miniature(ctx,staff,x,y,index,t,{walking=false,scale=1,direction=1}={}){
  const id=slot(index),cw=staff.naturalWidth/4,ch=staff.naturalHeight/3;
  const sx=(id%4)*cw,sy=Math.floor(id/4)*ch,pixelScale=86*scale/ch;
  const center=STAFF_CENTERS[id]/256*cw,foot=STAFF_FEET[id]/512*ch;
  const gait=walking?Math.sin(t*5.8):0,hip=ch*.57;
  ctx.save();ctx.translate(x,y);
  ellipse(ctx,1.5,1,10.5*scale,3*scale,'#18271d38');
  if(direction<0)ctx.scale(-1,1);
  // The actual illustrated shoes define the floor contact. Each image has its
  // own measured alpha baseline; transparent cell padding can never float it.
  if(walking){
    // A restrained cutout walk uses the painted trouser legs themselves. The
    // upper body overlaps the hip seam, and faces are never distorted.
    for(const leg of [{left:0,width:center,swing:gait*.034},{left:center,width:cw-center,swing:-gait*.034}]){
      ctx.save();ctx.translate(0,(hip-foot)*pixelScale);ctx.rotate(leg.swing);
      ctx.drawImage(staff,sx+leg.left,sy+hip,leg.width,ch-hip,(leg.left-center)*pixelScale,0,leg.width*pixelScale,(ch-hip)*pixelScale);
      ctx.restore();
    }
    ctx.save();ctx.translate(gait*.1,-Math.abs(gait)*.18);ctx.rotate(gait*.0015);
    ctx.drawImage(staff,sx,sy,cw,hip+8,-center*pixelScale,-foot*pixelScale,cw*pixelScale,(hip+8)*pixelScale);ctx.restore();
  }else{
    const breathe=Math.sin(t*1.2+id)*.0005;
    ctx.scale(1,1+breathe);
    ctx.drawImage(staff,sx,sy,cw,ch,-center*pixelScale,-foot*pixelScale,cw*pixelScale,ch*pixelScale);
  }
  ctx.restore();
}
function pathPosition(points,time,speed=8){
  const lengths=points.slice(1).map((p,i)=>Math.hypot(p[0]-points[i][0],p[1]-points[i][1]));
  const total=lengths.reduce((sum,n)=>sum+n,0),travel=total/speed,hold=12,period=2*(hold+travel),phase=time%period;
  let progress=0,reverse=false,moving=false;
  if(phase<hold)progress=0;
  else if(phase<hold+travel){progress=(phase-hold)*speed;moving=true;}
  else if(phase<2*hold+travel){progress=total;reverse=true;}
  else{progress=total-(phase-2*hold-travel)*speed;reverse=true;moving=true;}
  for(let i=0;i<lengths.length;i++){
    if(progress<=lengths[i]){const f=progress/lengths[i],a=points[i],b=points[i+1];return {x:a[0]+(b[0]-a[0])*f,y:a[1]+(b[1]-a[1])*f,direction:(b[0]-a[0])*(reverse?-1:1)>=0?1:-1,moving};}
    progress-=lengths[i];
  }
  return {x:points[0][0],y:points[0][1],direction:1,moving:false};
}
function illustratedCampus(canvas,options,images){
  const W=1100,H=600;
  canvas.setAttribute('role','img');canvas.setAttribute('aria-label','Illustrated startup headquarters with a glass boardroom, product studio, commercial team, lounge and operations room. Employees move through the office.');
  let hovered=null,focus='overview',camera={x:0,y:0,z:1},target={x:0,y:0,z:1},lastTime=0;
  const rooms=OFFICE_ZONES;
  const paths=[[[718,390],[724,444]],[[729,640],[735,683]]].map(path=>path.map(p=>hqPoint(...p)));
  const standing=[[1218,386],[1340,688]].map(p=>hqPoint(...p));
  function draw(api){
    const {ctx,opts}=api,t=api.time,delta=Math.min(.08,Math.max(.001,t-lastTime));lastTime=t;
    const ease=opts.reduceMotion?1:1-Math.exp(-delta*7);camera.x+=(target.x-camera.x)*ease;camera.y+=(target.y-camera.y)*ease;camera.z+=(target.z-camera.z)*ease;
    ctx.fillStyle='#10201b';ctx.fillRect(0,0,W,H);
    ctx.save();ctx.translate(W/2,H/2);ctx.scale(camera.z,camera.z);ctx.translate(-W/2+camera.x,-H/2+camera.y);
    imageCover(ctx,images.campus,W,H);
    // Glazing reflections and quiet illumination complement the painted shadows.
    const sunlight=ctx.createLinearGradient(380,100,790,450);sunlight.addColorStop(0,'#ffe2a007');sunlight.addColorStop(.55,'#ffe7aa03');sunlight.addColorStop(1,'#ffe2a000');
    polygon(ctx,[[488,180],[700,122],[810,363],[601,422]],sunlight);
    const number=Array.isArray(opts.employees)?opts.employees.length:Math.max(1,Number(opts.employees)||4);
    const population=Math.min(4,Math.max(1,number));
    const identities=Array.isArray(opts.employeeAvatars)&&opts.employeeAvatars.length?opts.employeeAvatars:[0,1,3,6];
    const occupants=[];
    for(let i=0;i<Math.min(2,population);i++){
      const p=pathPosition(paths[i],t+i*15,9+i*.4),scale=1.04+Math.max(0,p.y-120)/940;
      occupants.push({...p,index:identities[i%identities.length],walking:p.moving&&!opts.reduceMotion,scale});
    }
    for(let i=0;i<Math.max(0,population-2);i++){const [x,y]=standing[i];occupants.push({x,y,index:identities[(i+2)%identities.length],walking:false,scale:1.15+i*.14,direction:i%2?1:-1});}
    occupants.sort((a,b)=>a.y-b.y).forEach(p=>miniature(ctx,images.staff,p.x,p.y,p.index,t+Number(p.index)*.31,p));
    // A monitor flicker is expressed as a soft light, never a flashing effect.
    for(const [x,y] of [[682,144],[797,149],[838,345]]){ctx.save();ctx.globalAlpha=.06+(opts.reduceMotion?0:(Math.sin(t*.9+x)+1)*.025);ellipse(ctx,x,y,8,4,'#b1f4e0');ctx.restore();}
    const selection=rooms.find(z=>z.id===(hovered?.id||focus));
    if(selection){
      polygon(ctx,selection.floor,'#adf0c00a','#bce0b67a',1.35);
      const c=selection.center;line(ctx,[[c[0],c[1]-10],[c[0],c[1]-45]],'#d2d9b78c',1);ellipse(ctx,c[0],c[1]-8,3,1.8,'#cbe2b8');
      departmentBadge(ctx,selection,c[0],c[1]-61,true);
    }
    ctx.restore();
    const shade=ctx.createLinearGradient(0,435,0,600);shade.addColorStop(0,'#0c211800');shade.addColorStop(1,'#0c2118b0');ctx.fillStyle=shade;ctx.fillRect(0,435,W,165);
    // Department controls and location labels live in the accessible DOM overlay.

  }
  const api=sceneBase(canvas,draw,W,H,options);
  function hit(e){const p=api.toPoint(e);const q=[(p[0]-W/2)/camera.z+W/2-camera.x,(p[1]-H/2)/camera.z+H/2-camera.y];return [...rooms].reverse().find(z=>inside(q,z.polygon));}
  const move=e=>{if(api.opts.interactive===false)return;const next=hit(e);if(next?.id!==hovered?.id){hovered=next;canvas.style.cursor=next?'pointer':'default';api.render();}};
  const leave=()=>{hovered=null;canvas.style.cursor='default';api.render();};
  const click=e=>{if(api.opts.interactive===false)return;const selected=hit(e);if(selected){api.setFocus(selected.id);api.opts.onSelect?.(selected.id);}};
  canvas.addEventListener('pointermove',move);canvas.addEventListener('pointerleave',leave);canvas.addEventListener('click',click);
  api.setFocus=id=>{const z=rooms.find(z=>z.id===id);focus=z?z.id:'overview';hovered=null;target=z?{x:W/2-z.center[0],y:H/2-z.center[1]+10,z:1.52}:{x:0,y:0,z:1};if(api.opts.reduceMotion)camera={...target};api.render();};
  api.cleanup=()=>{canvas.removeEventListener('pointermove',move);canvas.removeEventListener('pointerleave',leave);canvas.removeEventListener('click',click);canvas.style.cursor='';};
  return api;
}
function speakingRole(opts){
  const speaker=String(opts.speaker??'founder').trim().toLowerCase();
  if(['won','lost','walked','accepted','declined'].includes(opts.status)||!speaker||speaker.includes('commentary')||speaker.includes('facilitator'))return null;
  if(speaker==='team'||speaker.includes('advisor')||speaker.includes('commercial lead')||speaker===String(opts.advisorName||'').trim().toLowerCase())return 'advisor';
  if(speaker==='you'||speaker.includes('founder')||speaker===String(opts.founderName||'').trim().toLowerCase())return 'founder';
  return 'counterparty';
}
function boardroomBadge(ctx,name,role,x,y,speaking){
  const text=String(name).length>26?String(name).slice(0,25)+'…':String(name);
  const width=Math.max(134,Math.min(235,text.length*6.5+32));
  rounded(ctx,x-width/2,y-22,width,42,7,'#132b24eb',speaking?'#b6d79c80':'#b8c9a52a');
  if(speaking){ellipse(ctx,x-width/2+12,y-6,2.5,2.5,'#bedb9e');}
  label(ctx,text,x+(speaking?3:0),y-3,'#e5e5cc',10.5,'center',600);
  label(ctx,role.toUpperCase(),x,y+11,'#93ac97',8,'center',550);
}
function illustratedBoardroom(canvas,options,images){
  const W=1100,H=500;
  canvas.setAttribute('role','img');
  let speakerPrevious=null,speakerSince=0;
  function draw(api){
    const {ctx,opts}=api,t=api.time,confidence=Math.max(0,Math.min(100,Number(opts.confidence)||50)),speaker=speakingRole(opts);
    if(speaker!==speakerPrevious){speakerPrevious=speaker;speakerSince=t;}
    imageCover(ctx,images.boardroom,W,H);
    const speakerAge=t-speakerSince,finished=['won','lost','walked'].includes(opts.status);
    const participants=[
      {role:'advisor',index:/(team|commercial lead)/i.test(String(opts.speaker||''))?(opts.teamAvatar??opts.advisorAvatar??8):(opts.advisorAvatar??8),x:555,y:122,w:246,h:246,depth:.78,flip:false},
      {role:'founder',index:opts.founderAvatar??0,x:366,y:73,w:305,h:305,depth:1,flip:false},
      {role:'counterparty',index:opts.counterpartyAvatar??1,x:770,y:73,w:305,h:305,depth:1,flip:false}
    ];
    // Seats and contact shadows sit below the illustrated torsos; active speakers
    // lean as a single piece of art, preserving the face's anatomy and brushwork.
    for(const person of participants){
      const active=speaker===person.role,phase=t*1.3+person.index,breath=opts.reduceMotion?0:Math.sin(phase)*.32;
      const enter=opts.reduceMotion?1:Math.min(1,speakerAge*1.8),nod=active&&!opts.reduceMotion?Math.sin(t*2.1)*.48:0;
      const engagement=active?1.1*enter:confidence>70?.4:0;
      const lean=(active?Math.sin(t*.85)*.0032:Math.sin(t*.35+person.index)*.0011)+(person.role==='counterparty'&&confidence<35?-.009:0);
      ctx.save();ctx.globalAlpha=.29;ellipse(ctx,person.x+5,315,person.w*.31,person.h*.085,'#14291c');ctx.restore();
      ctx.save();ctx.translate(person.x,person.y+person.h);ctx.rotate(opts.reduceMotion?0:lean);ctx.translate(-person.x,-person.y-person.h);
      drawCast(ctx,images.cast,person.index,person.x+(active&&person.role==='founder'?engagement:-engagement*.5),person.y+breath+nod-engagement,person.w,person.h,person.flip);
      ctx.restore();
      if(active){
        // A quiet three-bar signal identifies the speaker without painting over
        // eyes or mouths. The speech log remains the source of the actual words.
        const px=person.x,py=person.y+8;
        rounded(ctx,px-16,py-24,32,18,9,'#173b2ce6','#d2d8b142');
        for(let i=0;i<3;i++){const h=opts.reduceMotion?4:3+Math.abs(Math.sin(t*4.4+i*.8))*5;rounded(ctx,px-7+i*5.4,py-15-h/2,2.6,h,1.2,'#d7e4b3');}
      }
    }
    // Foreground table and its objects are redrawn from the exact same painting
    // over the lower bodies. This gives genuine seated depth and correct contact.
    paintedForeground(ctx,images.boardroom,[
      [[0,660],[1586,660],[1586,992],[0,992]],
      [[999,575],[1049,575],[1055,604],[1076,749],[978,749],[996,605]],
      [[799,696],[803,671],[844,613],[853,612],[864,620],[859,633],[816,681],[815,725],[801,725]]
    ],W,H);
    // Subtle daylight motes stay behind the tabletop and never distract from play.
    if(!opts.reduceMotion){
      ctx.save();for(let i=0;i<8;i++){const x=735+Math.sin(t*.09+i*2)*125,y=45+(i*31+t*1.2)%220;ctx.globalAlpha=.035+Math.sin(t*.4+i)*.018;ellipse(ctx,x,y,1,1,'#fff5ca');}ctx.restore();
    }
    const vignette=ctx.createLinearGradient(0,0,0,H);vignette.addColorStop(0,'#1122194d');vignette.addColorStop(.18,'#11221900');vignette.addColorStop(.71,'#11221900');vignette.addColorStop(1,'#1122199e');ctx.fillStyle=vignette;ctx.fillRect(0,0,W,H);
    label(ctx,'PRIVATE MEETING / '+String(opts.location||'Lagos').toUpperCase(),26,31,'#e6e4cb',9.5,'left',650);
    const status=opts.status==='won'?'AGREEMENT REACHED':opts.status==='lost'||opts.status==='walked'?'MEETING CONCLUDED':'LIVE NEGOTIATION';
    label(ctx,status,1074,31,finished?'#d8dfb8':'#d5decb',9,'right',550);
    boardroomBadge(ctx,opts.founderName||'Founder','Your company',366,459,speaker==='founder');
    boardroomBadge(ctx,opts.counterpartyName||'Counterparty','Counterparty',770,459,speaker==='counterparty');
    if(speaker==='advisor')boardroomBadge(ctx,opts.advisorName||'Commercial lead','Your advisor',550,459,true);
    const aria=`Illustrated negotiation room. ${opts.founderName||'Your founder'} is on the left, ${opts.counterpartyName||'the counterparty'} on the right, with your advisor between them. ${speaker==='founder'?'Your founder is speaking.':speaker==='counterparty'?'The counterparty is speaking.':speaker==='advisor'?'Your advisor is speaking.':finished?'The meeting has concluded.':'Participants are listening.'}`;
    if(canvas.getAttribute('aria-label')!==aria)canvas.setAttribute('aria-label',aria);
  }
  return sceneBase(canvas,draw,W,H,options);
}
