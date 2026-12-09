/*
 * Original vector cast. Every visible mark is a path, ellipse, or rectangle.
 * SVG portraits and Canvas actors share the same drawing program and palette.
 *
 * drawCharacter(ctx, index, { x, y, height, pose, time, speaking, flip,
 *   expression, reduceMotion }) anchors the character at the centre of the feet.
 * Canonical standing height: 250 units, width about 100. A seated actor keeps the
 * same anatomy but has its head 195 units above its feet (78% of `height`).
 * Poses: standing, walking, seated, presenting. time is measured in seconds.
 * expression: neutral, happy, concerned, confident. Unknown values are neutral.
 * No network loading, raster textures, fonts, or image elements are required.
 */

export const CHARACTER_COUNT = 12;

const CAST = [
  {label:'Emerald jacket', description:'A man with close-cropped curls, a neat beard, and an emerald jacket.', skin:'#a96f4e', light:'#c48b64', shade:'#895036', hair:'#24322e', hairLight:'#435047', coat:'#315e50', coatLight:'#467568', coatShade:'#23443c', shirt:'#ece5cf', pants:'#293d38', bg:'#e6ddc9', accent:'#88a797', cut:'crop', face:'square', beard:'short', eyes:'#342b27'},
  {label:'Taupe blazer', description:'A woman with a sculpted dark bob, gold earrings, and a tailored taupe blazer.', skin:'#c28c6d', light:'#dfab86', shade:'#a46c53', hair:'#352d32', hairLight:'#5c454c', coat:'#9c7b66', coatLight:'#ba9880', coatShade:'#735744', shirt:'#fff0d4', pants:'#53463f', bg:'#e7d8ca', accent:'#a88771', cut:'bob', face:'oval', feminine:true, earrings:true, eyes:'#4b342c'},
  {label:'Navy suit', description:'A man with a shaped afro, round glasses, and a navy suit over an ivory shirt.', skin:'#82513a', light:'#a16a4a', shade:'#633b2b', hair:'#26302d', hairLight:'#454b3d', coat:'#394c67', coatLight:'#506984', coatShade:'#293a52', shirt:'#e2e9de', pants:'#2b384d', bg:'#dce1db', accent:'#849a9d', cut:'afro', face:'long', glasses:'round', beard:'goatee', eyes:'#2c2722'},
  {label:'Sage jacket', description:'A man with swept brown hair, expressive eyebrows, and a sage-grey jacket.', skin:'#d8a17e', light:'#efbd96', shade:'#b77e5e', hair:'#5b4235', hairLight:'#846149', coat:'#73847b', coatLight:'#92a094', coatShade:'#526960', shirt:'#ece8d8', pants:'#3f504b', bg:'#e6e3d2', accent:'#9caa8c', cut:'sweep', face:'square', eyes:'#526153'},
  {label:'Burgundy knit', description:'A woman with long braids, angular glasses, and a burgundy knit cardigan.', skin:'#995f43', light:'#b77c55', shade:'#75442e', hair:'#302c2e', hairLight:'#5a4540', coat:'#865261', coatLight:'#a56b78', coatShade:'#633d4b', shirt:'#eee1c9', pants:'#453b47', bg:'#e6d7d3', accent:'#b58a8a', cut:'braids', face:'round', feminine:true, glasses:'square', earrings:true, knit:true, eyes:'#332624'},
  {label:'Silver and blue', description:'A silver-haired man with a trimmed grey beard and a blue suit.', skin:'#dfb18d', light:'#f2c9a5', shade:'#bf8e6f', hair:'#bbc1b4', hairLight:'#e7e7d4', coat:'#466879', coatLight:'#658696', coatShade:'#314e60', shirt:'#f0ecdc', pants:'#314854', bg:'#dce5df', accent:'#8caba9', cut:'silver', face:'long', beard:'silver', aged:true, eyes:'#576b65'},
  {label:'Mustard polo', description:'A man with a sharp fade, dark curls, and a mustard polo shirt.', skin:'#b47a51', light:'#d39362', shade:'#935937', hair:'#282e2b', hairLight:'#4c4a3b', coat:'#ba9149', coatLight:'#d5ad65', coatShade:'#927039', shirt:'#e6d5aa', pants:'#47594c', bg:'#e8dfc5', accent:'#a4ad7a', cut:'fade', face:'square', polo:true, eyes:'#433128'},
  {label:'Emerald curls', description:'A woman with natural curls, small hoop earrings, and an emerald blazer.', skin:'#82523e', light:'#a06a4d', shade:'#61392d', hair:'#282d2b', hairLight:'#49433b', coat:'#487063', coatLight:'#648f7c', coatShade:'#305345', shirt:'#eadcc0', pants:'#31473d', bg:'#e1ddc9', accent:'#89a68e', cut:'curls', face:'oval', feminine:true, earrings:true, eyes:'#332c26'},
  {label:'Plum and brass', description:'A woman with long chestnut waves, fine glasses, and a plum suit.', skin:'#e4b28e', light:'#f5cba7', shade:'#c38e6e', hair:'#655044', hairLight:'#927260', coat:'#75627d', coatLight:'#99829f', coatShade:'#54465f', shirt:'#ebe9d9', pants:'#4a4459', bg:'#e4dce5', accent:'#a899ab', cut:'waves', face:'oval', feminine:true, glasses:'round', earrings:true, eyes:'#506351'},
  {label:'Slate blue', description:'A man with a neat side part, rectangular glasses, and a slate-blue suit.', skin:'#bd8969', light:'#d5a17d', shade:'#98674e', hair:'#4a4941', hairLight:'#767166', coat:'#577181', coatLight:'#76929e', coatShade:'#3d5363', shirt:'#ede4d3', pants:'#384c59', bg:'#dce3e2', accent:'#90aaa9', cut:'part', face:'long', glasses:'square', aged:true, eyes:'#53483a'},
  {label:'Lavender blazer', description:'A woman with a high textured bun, a silk blouse, and a lavender jacket.', skin:'#b27d59', light:'#d29b71', shade:'#8e593d', hair:'#393034', hairLight:'#64494b', coat:'#a18da8', coatLight:'#bca8bf', coatShade:'#786980', shirt:'#f2dfc9', pants:'#5a4b5f', bg:'#e7dfe7', accent:'#b9a6b9', cut:'bun', face:'round', feminine:true, earrings:true, silk:true, eyes:'#513b2d'},
  {label:'Camel jacket', description:'A man with wavy dark hair, a full beard, and a camel jacket over a charcoal shirt.', skin:'#a97a5e', light:'#c79875', shade:'#84583f', hair:'#382f2b', hairLight:'#615044', coat:'#b58b63', coatLight:'#d0a67e', coatShade:'#8d6848', shirt:'#3d4844', pants:'#394741', bg:'#e8dece', accent:'#b7a382', cut:'textured', face:'square', beard:'full', eyes:'#3f382b'}
];

const OUTLINE = '#273b35';
const GOLD = '#d8b76d';
const pathCache = new Map();
let portraitSequence = 0;

function castIndex(index) {
  const value = Number(index);
  return ((Math.trunc(Number.isFinite(value) ? value : 0) % CHARACTER_COUNT) + CHARACTER_COUNT) % CHARACTER_COUNT;
}
function escapeXML(value) {
  return String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
function finite(value, fallback) { return Number.isFinite(Number(value)) ? Number(value) : fallback; }
function clampLook(v){v=finite(v,0);return Math.max(-1,Math.min(1,v));}
function num(value) { return Math.round(value * 1000) / 1000; }

export function characterDetails(index = 0) {
  const i = castIndex(index), character = CAST[i];
  return { index:i, label:character.label, description:character.description };
}

// This tiny renderer interface deliberately supports only vector primitives.
class SVGInk {
  constructor(){ this.parts=[]; }
  group(x=0,y=0,angle=0,sx=1,sy=1){this.parts.push(`<g transform="translate(${num(x)} ${num(y)}) rotate(${num(angle)}) scale(${num(sx)} ${num(sy)})">`);}
  end(){this.parts.push('</g>');}
  path(d,fill='none',stroke=OUTLINE,width=.85,opacity=1){this.parts.push(`<path d="${d}" fill="${fill||'none'}"${stroke?` stroke="${stroke}" stroke-width="${width}"`:''}${opacity!==1?` opacity="${opacity}"`:''} stroke-linecap="round" stroke-linejoin="round"/>`);}
  ellipse(x,y,rx,ry,fill,stroke=null,width=.85,opacity=1){this.parts.push(`<ellipse cx="${num(x)}" cy="${num(y)}" rx="${num(rx)}" ry="${num(ry)}" fill="${fill}"${stroke?` stroke="${stroke}" stroke-width="${width}"`:''}${opacity!==1?` opacity="${opacity}"`:''}/>`);}
  rect(x,y,w,h,r,fill,stroke=null,width=.85){this.parts.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"${stroke?` stroke="${stroke}" stroke-width="${width}"`:''}/>`);}
}

class CanvasInk {
  constructor(ctx){this.ctx=ctx;}
  group(x=0,y=0,angle=0,sx=1,sy=1){const c=this.ctx;c.save();c.translate(x,y);if(angle)c.rotate(angle*Math.PI/180);if(sx!==1||sy!==1)c.scale(sx,sy);}
  end(){this.ctx.restore();}
  path(d,fill='none',stroke=OUTLINE,width=.85,opacity=1){
    const c=this.ctx;let p=pathCache.get(d);
    if(!p){p=new Path2D(d);if(pathCache.size<1100)pathCache.set(d,p);}
    c.save();c.globalAlpha*=opacity;c.lineCap='round';c.lineJoin='round';
    if(fill&&fill!=='none'){c.fillStyle=fill;c.fill(p);}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(p);}c.restore();
  }
  ellipse(x,y,rx,ry,fill,stroke=null,width=.85,opacity=1){const c=this.ctx;c.save();c.globalAlpha*=opacity;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);if(fill&&fill!=='none'){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}c.restore();}
  rect(x,y,w,h,r,fill,stroke=null,width=.85){const c=this.ctx;c.beginPath();c.roundRect(x,y,w,h,r);if(fill&&fill!=='none'){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}}
}

function hairBack(v,p){
  if(p.cut==='bob'){
    v.path('M-21 25C-28 9-17-5 1-4C19-5 27 8 24 27L28 53C17 60-18 61-28 52Z',p.hair);
    v.path('M-20 22C-23 38-21 49-18 53M20 21C24 35 20 49 19 53',null,p.hairLight,2);
  }else if(p.cut==='braids'){
    v.path('M-22 23C-28 3-11-6 3-4C24-3 27 9 24 27L31 80C23 88 16 82 13 67L-12 67C-18 88-26 86-30 76Z',p.hair);
    for(const x of [-24,-18,18,24]){
      v.path(`M${x} 23Q${x-3} 42 ${x+1} 59T${x+2} 82`,null,p.hairLight,2.2);
      for(let y=30;y<78;y+=7)v.path(`M${x-2} ${y}l4 4`,null,'#94806a',.6,.5);
    }
  }else if(p.cut==='waves'){
    v.path('M-21 29C-31 10-21-7 1-4C20-6 29 10 24 26C21 39 33 48 27 61C23 73 29 77 31 80C18 89 13 75 12 64L-13 64C-17 80-25 83-30 74C-18 57-32 48-24 38Z',p.hair);
    v.path('M-20 24C-30 42-11 42-22 61S-23 73-21 78M22 22C14 39 29 44 20 58S26 71 24 77',null,p.hairLight,1.8);
  }else if(p.cut==='curls'){
    const curls=[[-21,10,11],[-27,22,10],[-27,35,11],[-21,48,12],[-8,-2,13],[8,-3,13],[22,8,12],[27,23,11],[27,37,12],[19,49,12]];
    for(const [x,y,r] of curls)v.ellipse(x,y,r,r,p.hair,OUTLINE,.75);
    for(const [x,y,r] of curls)v.path(`M${x-4} ${y+1}c-3-6 8-10 10-4`,null,p.hairLight,1.25);
  }else if(p.cut==='bun'){
    v.ellipse(7,-9,15,12,p.hair,OUTLINE,.85);
    v.path('M-5-14C1-21 13-20 17-13M-2-8C4-15 12-12 19-8M2-3C9-10 18-7 20-5',null,p.hairLight,1.25);
    v.path('M-21 28C-25 7-15-6 1-5C19-6 26 8 22 30Z',p.hair);
  }
}

function hairFront(v,p){
  if(p.cut==='crop'||p.cut==='fade'){
    v.path('M-20 24L-22 11C-20 1-12-4 0-4C13-4 22 1 22 12L20 25L16 24L15 13C6 15-8 15-16 12L-16 24Z',p.hair);
    v.path('M-18 12C-8 8 6 10 17 12',null,p.hairLight,1.2);
    for(const [x,y] of [[-14,4],[-7,1],[1,2],[9,3],[15,7],[-4,8]])v.path(`M${x-2} ${y+1}q1-4 4-2`,null,p.hairLight,1.1);
    if(p.cut==='fade')v.path('M-19 14L-18 22M19 14L18 22',null,'#767866',1.6);
  }else if(p.cut==='afro'){
    v.path('M-20 24C-25 22-25 14-25 11C-32 4-25-5-18-5C-15-13-6-12-2-9C5-15 14-12 17-7C28-9 32 1 27 8C29 16 25 22 20 25L16 15C7 19-9 17-16 14Z',p.hair);
    v.path('M-21 4q-2-5 4-6M-9-3q2-7 7-3M6-5q5-5 8 1M20 1q6 1 4 6M-16 11q4-5 7-1M4 9q4-5 8-1',null,p.hairLight,1.4);
  }else if(p.cut==='sweep'||p.cut==='part'||p.cut==='silver'){
    v.path('M-20 25C-25 17-25 8-20 3C-16-4-8-6 1-3C14-9 28-3 27 7C27 12 23 17 20 25L16 22L15 10C5 17-6 17-15 13L-16 23Z',p.hair);
    v.path('M-18 9C-8 13 5 8 20 2M-17 3C-8 7 4 2 14 0M17 10L21 8M-19 14L-18 21',null,p.hairLight,1.7);
    if(p.cut==='part')v.path('M10-2C3 4 1 8-3 12',null,'#a09b81',.9);
    if(p.cut==='silver')v.path('M-16 2L-10 1M-9 6L3 3M8 7L18 3',null,'#f3eed9',1.3);
  }else if(p.cut==='bob'){
    v.path('M-22 26C-24 7-16-4 0-4C17-5 23 6 23 22L19 30C12 24 11 11 8 9C3 17-9 19-18 16L-18 29Z',p.hair);
    v.path('M5 2C0 11-8 12-17 13M13 3C15 9 15 16 20 22',null,p.hairLight,1.6);
  }else if(p.cut==='braids'){
    v.path('M-22 24C-24 7-16-4 1-4C18-4 26 7 22 24L18 26L16 12C5 13-6 13-16 12L-18 25Z',p.hair);
    for(let x=-16;x<=16;x+=5)v.path(`M${x} 12Q${x*.8} 0 ${x*.5+1} -2`,null,p.hairLight,1.7);
    v.path('M2-3C-2 6-3 12-1 17',null,'#c49a70',.8);
  }else if(p.cut==='curls'){
    v.path('M-20 22L-23 9L-13-1L3-5L21 7L21 24L16 24C13 20 13 12 9 11C3 17-8 15-15 12L-16 23Z',p.hair);
    for(const [x,y,r] of [[-16,4,6],[-6,1,7],[6,2,7],[16,8,7],[-18,14,5]]){
      v.ellipse(x,y,r,r,p.hair);
      v.path(`M${x-3} ${y+2}c-2-5 6-7 7-3`,null,p.hairLight,1.2);
    }
  }else if(p.cut==='waves'){
    v.path('M-21 25C-25 7-17-4 0-4C17-6 27 8 23 24L18 28C17 18 11 14 9 8C4 17-8 20-17 17L-17 27Z',p.hair);
    v.path('M5 1C0 12-8 11-17 14M13 2C19 9 15 17 20 23',null,p.hairLight,1.7);
  }else if(p.cut==='bun'){
    v.path('M-21 26C-24 8-17-5 0-5C18-5 26 9 22 26L18 26L16 11C6 13-5 11-15 8L-17 27Z',p.hair);
    v.path('M-17 5Q-8 8 0-2M-9 1Q0 5 6-3M3 6Q11 8 15 3M14 8L19 16',null,p.hairLight,1.4);
    v.path('M-20 25C-25 32-20 36-22 41',null,p.hair,1.7);
  }else{
    v.path('M-20 25C-25 19-24 10-23 7C-27-1-17-8-9-5C-1-12 9-8 13-5C22-9 31 1 26 8C29 18 23 23 20 26L17 22L16 12C6 17-6 17-16 13L-16 25Z',p.hair);
    v.path('M-20 5C-19-3-9-2-8 3M-6-1C-1-7 7-4 7 1M10 3C14-2 22-1 22 5M-11 10C-8 5-2 6 0 9M7 10C11 5 18 7 18 11',null,p.hairLight,1.5);
  }
}

function face(v,p,{blink=false,speaking=false,mouth=0,expression='neutral'}={}){
  // Ear, jaw, nose and cheek planes make the face legible at both icon and room scales.
  v.ellipse(-20.5,27.5,4.1,6.4,p.skin,OUTLINE,.8);
  v.ellipse(20.5,27.5,4.1,6.4,p.shade,OUTLINE,.8);
  v.path('M-22 25q4-3 3 5M22 25q-3-2-3 4',null,p.shade,1);
  const facePath=p.face==='square'?'M-19 14C-17 1 16 1 19 14L18 34C16 43 9 48 1 49C-8 49-17 43-19 35Z':p.face==='long'?'M-18 13C-15 1 14 1 18 13L17 34C15 45 7 50 0 51C-8 48-16 43-17 34Z':p.face==='round'?'M-19 14C-17 1 16 1 19 14L20 29C20 42 10 49 0 49C-11 48-20 41-20 29Z':'M-18 14C-17 1 16 1 18 14L18 29C17 41 8 49 0 49C-8 48-17 41-18 29Z';
  v.path(facePath,p.skin,OUTLINE,.95);
  v.path('M10 10C17 13 18 23 15 34C12 41 7 46 0 49C12 48 19 39 19 29L18 14Z',p.shade,null,0,.5);
  v.path('M-13 17C-9 12-3 12-1 15L-4 23L-14 25Z',p.light,null,0,.32);
  v.path('M-14 33Q-11 36-6 33M7 34Q12 36 15 32',null,p.light,1.5,.55);
  const concerned=expression==='concerned', happy=expression==='happy';
  v.path(concerned?'M-14 21L-5 18M5 18L14 21':'M-14 20Q-10 18-5 20M5 20Q10 18 14 20',null,p.hair,1.8);
  if(blink){
    v.path('M-14 26Q-10 29-5 26M5 26Q10 29 14 26',null,OUTLINE,1.1);
  }else{
    v.path('M-14 26Q-10 22.5-5 26Q-10 29-14 26ZM5 26Q10 22.5 14 26Q10 29 5 26Z','#f3ebd9',OUTLINE,.7);
    v.ellipse(-9.2,25.7,1.8,2,p.eyes);v.ellipse(9.1,25.7,1.8,2,p.eyes);
    v.ellipse(-9.15,25.8,.8,1.1,'#252c29');v.ellipse(9.15,25.8,.8,1.1,'#252c29');
    v.ellipse(-9.6,25.1,.48,.48,'#fff8e7');v.ellipse(8.7,25.1,.48,.48,'#fff8e7');
    if(p.feminine)v.path('M-14 26L-15 25M14 26L15 25',null,p.hair,.9);
  }
  v.path('M0 25L-2.2 34Q.1 36 3.4 34.6',null,p.shade,1.1);
  v.path('M-4 35Q-3 33-1 34M3 34L4 35',null,p.shade,.8);
  v.path('M.5 27L.5 31',null,p.light,1.15,.7);
  if(p.beard){
    const beard=p.beard==='silver'?'#999b8a':p.hair;
    if(p.beard==='full'||p.beard==='silver'){
      v.path('M-18 31L-14 36L-9 36L-7 33L6 33L10 36L15 35L18 31L16 42Q8 51 0 51Q-10 49-16 42Z',beard,null,0,p.beard==='silver'?.72:.92);
      v.path('M-8 38Q0 34 8 38L5 44Q0 47-5 44Z',p.skin,null);
      v.path('M-13 39L-11 43M-8 44L-5 47M7 45L9 43M13 39L12 42',null,p.hairLight,.7,.7);
    }else if(p.beard==='short'){
      v.path('M-17 33L-13 38L-8 40L-5 37H5L8 40L13 38L17 33L15 42Q7 49 0 50Q-10 48-15 42Z',p.hair,null,0,.55);
      v.path('M-6 38Q0 36 6 38',null,p.hair,1.5);
    }else{
      v.path('M-5 44Q0 46 5 44L3 48H-3Z',p.hair,null);
      v.path('M-7 38Q-2 36 0 38Q3 36 7 38',null,p.hair,1.4);
    }
  }
  const lip=p.feminine?'#965b53':'#704838';
  if(speaking&&mouth>0.35){
    v.path(mouth>.72?'M-6 40Q0 38 6 40Q4 47 0 47Q-4 46-6 40Z':'M-6 40Q0 38 6 40Q0 45-6 40Z','#533c35',lip,.7);
    v.path('M-4 40Q0 39 4 40L3 42H-3Z','#f4e9d3',null);
  }else{
    v.path(concerned?'M-6 42Q0 39 6 42':happy?'M-7 40Q0 46 7 40':'M-6 41Q0 44 6 40',null,lip,1.25);
    if(p.feminine)v.path('M-4 40Q-1 38 1 40L4 40',null,lip,.8);
    v.path('M-3 45Q0 46 3 45',null,p.light,.9,.65);
  }
  if(p.aged){
    v.path('M-9 15Q0 13 9 15M-15 29L-16 31M15 29L16 31M-10 35L-12 40M10 35L12 40',null,p.shade,.6,.75);
  }
  if(p.earrings){
    v.ellipse(-21,33,2.2,3.2,'none',GOLD,1.2);v.ellipse(21,33,2.2,3.2,'none',GOLD,1.2);
    v.ellipse(-21,30,1.1,1.1,'#f1d598');v.ellipse(21,30,1.1,1.1,'#f1d598');
  }
  hairFront(v,p);
  if(p.glasses){
    const wire=p.glasses==='round'?'#ad9871':'#374741';
    v.path('M-20 23L-17 24M17 24L20 23M-3 25Q0 23 3 25',null,wire,1.35);
    if(p.glasses==='round'){
      v.ellipse(-9.8,26,7.2,6.2,'none',wire,1.25);v.ellipse(9.8,26,7.2,6.2,'none',wire,1.25);
    }else{
      v.path('M-17 22H-3L-4 30Q-9 33-15 30ZM3 22H17L15 30Q9 33 4 30Z','none',wire,1.35);
    }
    v.path('M-14 23L-11 22M6 23L9 22',null,'#f9f3dc',.9,.8);
  }
}

function hand(v,p,gesture=false){
  if(gesture){
    v.path('M-4-1L-5-8Q-5-11-3-11L-1-4L0-12Q1-15 3-13L3-4L5-10Q7-12 8-9L6 0L8-4Q10-6 11-3L7 6Q4 10-1 7L-6 3L-9-1Q-11-4-9-5Z',p.skin,OUTLINE,.8);
    v.path('M0 2L4 4M-3-2L-1 2',null,p.shade,.7);
  }else{
    v.path('M-5-3L5-3L6 4L4 13Q2 16 0 13Q-3 15-4 11L-6 4L-8 1Q-8-2-6-2L-3 3Z',p.skin,OUTLINE,.8);
    v.path('M0 5L0 11M3 4L2 11',null,p.shade,.65);
  }
}

function arm(v,p,side,upperAngle=0,lowerAngle=0,gesture=false){
  const shoulder=p.feminine?29:32;
  v.group(side*shoulder,59,side*upperAngle,side,1);
  v.path('M-1-3C7-3 12 2 12 10L13 34L8 39L-1 35L-5 11Z',p.coat,OUTLINE,.95);
  v.path('M8 5L9 29',null,p.coatLight,1.6);
  v.group(7,34,lowerAngle);
  v.path('M-8-3L6-3L7 28L-4 30L-8 14Z',p.coat,OUTLINE,.9);
  v.path('M-4 2L-1 24',null,p.coatShade,1.1);
  v.path('M-4 25L7 24L7 30L-4 31Z',p.polo?p.coatLight:p.shirt,OUTLINE,.6);
  v.ellipse(4,22,1.1,1.1,p.coatShade);
  v.group(1,32,gesture?-110:0);hand(v,p,gesture);v.end();
  v.end();v.end();
}

function trousers(v,p,{pose='standing',step=0}={}){
  v.path('M-23 119Q0 114 23 119L24 141L-24 141Z',p.pants,OUTLINE,1);
  if(pose==='seated'){
    for(const side of [-1,1]){
      v.group(0,0,0,side,1);
      v.path('M1 134L22 133Q25 139 33 148L35 174L24 185L20 164L8 157Z',p.pants,OUTLINE,1);
      v.path('M24 168L35 171L32 187L22 188Z',p.pants,OUTLINE,.8);
      v.path('M21 184L32 184L36 190L45 191Q48 194 44 195H21Q18 193 21 184Z','#293b35',OUTLINE,1);
      v.path('M24 190L33 190M23 195H44',null,'#708075',.8);
      v.path('M16 144L28 153M28 171L27 182',null,'#94a08b',.7,.4);
      v.end();
    }
    return;
  }
  for(const side of [-1,1]){
    v.group(side*12,127,step*side);
    v.path('M-11-4L10-4L9 48L6 109L-9 109L-12 48Z',p.pants,OUTLINE,1);
    v.path('M3 2L0 43L-1 99',null,'#91a08c',.8,.35);
    v.path('M-9 106L6 106L8 115L17 118Q20 122 16 123H-11Q-14 120-9 106Z','#293b35',OUTLINE,1);
    v.path('M-7 115L4 116M-10 121H15',null,'#718178',.9);
    v.end();
  }
}

// Profile view, facing +x (flip mirrors it). Used for figures walking across a room.
function sideLeg(v,p,angle,dark){
  v.group(0,127,angle);
  v.path('M-10-4L10-4L8 48L6 109L-7 109L-10 48Z',p.pants,OUTLINE,1);
  if(dark)v.path('M-10-4L10-4L8 48L6 109L-7 109L-10 48Z','#00000026',null);
  v.path('M2 2L0 43L-1 99',null,'#91a08c',.8,.35);
  v.path('M-8 106L6 106L8 114L19 117Q22 122 17 123H-9Q-11 119-8 106Z','#293b35',OUTLINE,1);
  v.path('M-9 121H16',null,'#718178',.9);
  v.end();
}
function sideArm(v,p,angle,dark){
  v.group(-1,58,angle);
  v.path('M-7-3C3-6 10-1 9 10L9 34L0 37L-7 33Z',p.coat,OUTLINE,.95);
  if(dark)v.path('M-7-3C3-6 10-1 9 10L9 34L0 37L-7 33Z','#00000022',null);
  v.group(1,33,Math.max(-6,-angle*.6)-8);
  v.path('M-6-2L7-2L6 27L-5 29Z',p.coat,OUTLINE,.9);
  v.path('M-5 24L6 23L6 29L-5 30Z',p.polo?p.coatLight:p.shirt,OUTLINE,.6);
  v.path('M-5 29L6 29L6 37Q2 42-3 38Z',p.skin,OUTLINE,.8);
  v.end();v.end();
}
function sideHead(v,p,{blink,speaking,mouth,expression}){
  const hair=p.cut==='silver'?'#b9b8a8':p.hair;
  if(p.cut==='afro'||p.cut==='curls'||p.cut==='textured')v.ellipse(-3,12,p.cut==='afro'?25:22,p.cut==='afro'?22:20,hair,OUTLINE,.9);
  if(p.cut==='braids'||p.cut==='waves')v.path('M-17 18Q-24 50-20 84Q-13 88-8 82Q-10 52-4 30Z',hair,OUTLINE,.9);
  if(p.cut==='bob')v.path('M-18 16Q-23 40-15 54L-1 53Q-6 40-4 30Z',hair,OUTLINE,.9);
  if(p.cut==='bun')v.ellipse(-13,-3,11,10,hair,OUTLINE,.85);
  v.path('M-6 42L-7 55L7 55L6 42Z',p.shade,OUTLINE,.75);
  v.path('M-17 20C-19 4-8-5 3-5C14-5 19 5 19 15L20 22L25 30L20 32L20 37C19 44 13 48 5 48C-4 48-11 44-14 36C-18 32-18 26-17 20Z',p.skin,OUTLINE,.95);
  v.path('M-12 36C-6 44 2 47 8 47C0 44-6 40-9 33Z',p.shade,null,0,.5);
  v.ellipse(-2,27,4,6,p.shade,OUTLINE,.8);
  if(p.beard){const b=p.beard==='silver'?'#999b8a':p.hair;v.path(p.beard==='goatee'?'M11 43Q15 48 19 42L19 39Q15 42 11 41Z':'M-1 33Q2 45 8 48Q16 48 20 40L19 36Q13 41 6 38Q2 36 1 31Z',b,null,0,.85);}
  const concerned=expression==='concerned',happy=expression==='happy';
  v.path(concerned?'M8 19L16 21':'M8 20Q12 18 16 20',null,p.hair,1.8);
  if(blink)v.path('M10 26Q13 28 16 26',null,OUTLINE,1.1);
  else{v.path('M10 26Q13 23 16 26Q13 28 10 26Z','#f3ebd9',OUTLINE,.7);v.ellipse(14,25.7,1.6,1.9,p.eyes);v.ellipse(14.4,25.1,.45,.45,'#fff8e7');}
  const lip=p.feminine?'#965b53':'#704838';
  if(speaking&&mouth>.35)v.path('M13 39Q17 38 20 39Q18 44 14 42Z','#533c35',lip,.7);
  else v.path(happy?'M12 39Q16 42 19 38':concerned?'M12 41Q16 38 19 40':'M12 40Q16 41 19 39',null,lip,1.25);
  v.path(`M-18 24C-21 4-9-7 4-6C15-6 21 2 20 13L15 11C9 12 4 11-1 15L-4 26L-11 ${p.cut==='crop'||p.cut==='fade'?30:36}Q-17 31-18 24Z`,hair,OUTLINE,.9);
  v.path('M-12 6Q0 0 12 3M-15 16Q-6 10 2 12',null,p.hairLight,1.2,.7);
  if(p.glasses){const wire=p.glasses==='round'?'#ad9871':'#374741';v.ellipse(14,26,4.6,4.2,'none',wire,1.1);v.path('M10 25L1 24',null,wire,1);}
  if(p.earrings)v.ellipse(-2,34,2.2,3.2,'none',GOLD,1.2);
}
function sideFigure(v,p,o){
  sideLeg(v,p,-o.step,true);sideArm(v,p,o.step*.9,true);
  sideLeg(v,p,o.step,false);
  v.path('M-15 50Q-21 58-20 74L-17 121L-17 136Q0 140 17 136L17 121L19 74Q21 56 11 50Z',p.coat,OUTLINE,1.05);
  v.path('M5 48L13 52L11 62L4 55Z',p.polo?p.coatLight:p.shirt,OUTLINE,.7);
  v.path('M11 56L16 84M-14 96Q0 100 17 96',null,p.coatShade,.9,.6);
  v.group(0,o.headBob,o.speaking?Math.sin(o.time*1.8)*.7:0);sideHead(v,p,o);v.end();
  sideArm(v,p,-o.step*.9,false);
}
// Rear view, used when a figure walks away from the camera.
function backTorso(v,p){
  const s=p.feminine?29:32;
  v.path(`M-9 48L-${s} 56Q-36 61-33 76L-24 121L-24 135Q0 140 24 135L24 121L33 76Q36 61 ${s} 56L9 48Z`,p.coat,OUTLINE,1.05);
  v.path('M-8 43L-9 53Q0 57 9 53L8 43Z',p.shade,OUTLINE,.75);
  v.path('M-11 50Q0 56 11 50L12 55Q0 61-12 55Z',p.coatLight,OUTLINE,.7);
  v.path('M0 58V134M-22 96Q0 101 22 96',null,p.coatShade,.9,.7);
  v.path('M-27 64Q-14 70-10 92M27 64Q14 70 10 92',null,p.coatShade,.8,.5);
}
function backHead(v,p){
  v.ellipse(-20.5,27.5,4.1,6.4,p.shade,OUTLINE,.8);v.ellipse(20.5,27.5,4.1,6.4,p.shade,OUTLINE,.8);
  v.path('M-20 24C-21 6-12-5 0-5C12-5 21 6 20 24L19 36C17 44 10 48 0 48C-10 48-17 44-19 36Z',p.shade,OUTLINE,.95);
  if(p.cut==='afro'||p.cut==='curls'||p.cut==='textured')v.ellipse(0,12,p.cut==='afro'?27:24,p.cut==='afro'?23:21,p.hair,OUTLINE,.9);
  const nape=p.cut==='silver'?30:36;
  v.path(`M-21 26C-23 5-12-6 0-6C12-6 23 5 21 26L19 ${nape}Q0 ${nape+6}-19 ${nape}Z`,p.cut==='silver'?'#b9b8a8':p.hair,OUTLINE,.9);
  v.path('M-14 4Q0-2 14 4M-17 16Q0 10 17 16M-16 28Q0 23 16 28',null,p.hairLight,1.2,.7);
  if(['bob','braids','waves','bun','curls'].includes(p.cut))hairBack(v,p);
  if(p.earrings){v.ellipse(-21,33,2.2,3.2,'none',GOLD,1.2);v.ellipse(21,33,2.2,3.2,'none',GOLD,1.2);}
}
function torso(v,p){
  const s=p.feminine?29:32;
  v.path(`M-9 48L-${s} 56Q-36 61-33 76L-24 121L-24 135Q0 140 24 135L24 121L33 76Q36 61 ${s} 56L9 48Z`,p.coat,OUTLINE,1.05);
  v.path('M-8 48L8 48L16 61L11 124H-10L-16 61Z',p.shirt,OUTLINE,.7);
  v.path('M-8 43L-9 54Q0 64 9 54L8 43Z',p.skin,OUTLINE,.75);
  v.path('M-8 44Q0 50 8 44V49Q0 54-8 49Z',p.shade,null,0,.55);
  if(p.polo){
    v.path('M-9 53L0 60L9 53L16 61L10 71L0 64L-9 71L-16 61Z',p.coatLight,OUTLINE,.9);
    v.path('M0 63V84',null,p.coatShade,1.1);
    v.ellipse(3,71,1,1,p.shirt);v.ellipse(3,79,1,1,p.shirt);
    v.path('M-23 117Q0 122 23 117M-23 130Q0 133 23 130',null,p.coatShade,1);
    v.path('M13 84H24V96Q18 100 13 96Z',p.coatLight,p.coatShade,.7);
    v.path('M15 85H22',null,p.coatShade,.8);
  }else if(p.knit){
    v.path('M-10 52L-3 79L-3 134L-24 135L-25 64ZM10 52L3 79L3 134L24 135L25 64Z',p.coat,OUTLINE,.8);
    v.path('M-10 55L-5 80V133M10 55L5 80V133',null,p.coatLight,1.8);
    for(let y=84;y<130;y+=13)v.ellipse(6,y,1.5,1.5,GOLD,OUTLINE,.4);
    v.path('M-21 102H-9V115H-21ZM12 102H23V115H12Z',p.coatLight,p.coatShade,.7);
    for(let x=-20;x<=20;x+=5)if(Math.abs(x)>8)v.path(`M${x} 79V98M${x} 120V130`,null,p.coatLight,.55,.55);
  }else{
    if(p.silk){
      v.path('M-9 54Q-2 67 8 55L11 70Q1 66-8 74Z','#f9ead6',null);
      v.path('M-7 74Q2 78 7 73M-5 84L-3 106M7 81L5 112',null,'#d4ba9d',.8);
    }else{
      v.path('M-9 53L0 61L-7 72L-14 60ZM9 53L0 61L7 72L14 60Z',p.shirt,OUTLINE,.7);
      v.path('M0 65V120',null,p.coatShade,.65,.55);
      for(const y of [76,89,102])v.ellipse(1,y,.8,.8,p.coatShade);
    }
    v.path('M-12 51L-27 58L-22 78L-14 78L-20 86L-3 114L-4 83Z',p.coatLight,OUTLINE,.85);
    v.path('M12 51L27 58L22 78L14 78L20 86L3 114L4 83Z',p.coatLight,OUTLINE,.85);
    v.path('M-4 112L-3 136M5 111L8 134',null,p.coatShade,.9);
    v.path('M-23 106L-10 104L-10 110L-22 112ZM11 104L23 106L22 112L11 110Z',p.coatShade,OUTLINE,.65);
    v.path('M15 84L25 84L24 90L15 90Z',p.coatShade,OUTLINE,.6);
    if(!p.feminine)v.path('M17 84L19 79L22 82L24 80L24 84Z',p.shirt,null);
    v.ellipse(4,119,1.8,1.8,p.coatShade,OUTLINE,.5);
    v.ellipse(-16,70,1.8,1.8,GOLD,OUTLINE,.45);
  }
  v.path('M-28 81L-25 98M29 82L25 99',null,p.coatShade,1,.6);
  if(p.feminine&&!p.polo){
    v.path('M-6 57Q0 66 6 57',null,GOLD,.8);v.ellipse(0,62,1.6,2,GOLD);
  }
}

function character(v,index,options={}){
  const p=CAST[index],pose=options.pose||'standing';
  const time=options.reduceMotion?0:finite(options.time,0);
  const moving=pose==='walking'&&!options.reduceMotion;
  const speaking=Boolean(options.speaking)&&!options.reduceMotion;
  const phase=time*6.2+index*.7;
  const step=moving?Math.sin(phase)*12:0;
  const breathe=options.reduceMotion?0:Math.sin(time*1.8+index*.8)*.42;
  const bob=moving?-Math.abs(Math.sin(phase))*.8:breathe;
  const seated=pose==='seated';
  const offset=seated?55:0;
  const expression=options.expression||'neutral';
  const blink=!options.reduceMotion&&((time+index*.53)%4.9>4.74);
  const mouth=(Math.sin(time*13+index)*.5+.5);
  let leftUpper=4,rightUpper=4,leftLower=0,rightLower=0;
  let leftGesture=false,rightGesture=false;
  if(moving){leftUpper=step*.9;rightUpper=-step*.9;leftLower=-5;rightLower=-5;}
  if(seated){leftUpper=8;rightUpper=8;leftLower=65;rightLower=65;
    // Typing: small alternating forearm strokes over the desk.
    if(options.typing&&!options.reduceMotion){leftLower+=Math.sin(time*11+index)*5;rightLower+=Math.sin(time*12.5+index*1.7)*5;}}
  if(pose==='presenting'||speaking){
    rightUpper=17+Math.sin(time*2.3+index)*3;
    rightLower=-91-Math.sin(time*2.3+index)*8;
    rightGesture=true;
  }
  v.group(0,offset);
  if(options.side&&!seated){v.group(0,bob);sideFigure(v,p,{step:step*1.7,time,speaking,blink,mouth,expression,headBob:moving?-Math.abs(Math.sin(phase))*.6:0});v.end();v.end();return;}
  trousers(v,p,{pose,step});
  v.group(0,bob);
  const back=Boolean(options.back);
  if(back){arm(v,p,-1,leftUpper,leftLower,false);arm(v,p,1,rightUpper,rightLower,false);backTorso(v,p);v.group(0,moving?Math.abs(Math.sin(phase))*-.6:0);backHead(v,p);v.end();v.end();v.end();return;}
  hairBack(v,p);
  // Shoulder sleeves sit behind the torso; articulated forearms remain readable.
  arm(v,p,-1,leftUpper,leftLower,leftGesture);
  arm(v,p,1,rightUpper,rightLower,rightGesture);
  torso(v,p);
  // Listeners nod in agreement; gaze turns the head slightly toward a speaker.
  const nod=options.nod&&!options.reduceMotion&&!speaking?Math.max(0,Math.sin(time*3.4+index))*1.6:0;
  const look=options.reduceMotion?0:clampLook(options.look)*1.4;
  v.group(look,(speaking?Math.sin(time*2.4)*.35:0)+nod,speaking?Math.sin(time*1.8)*.7:look*.6);
  face(v,p,{blink,speaking,mouth,expression});v.end();
  v.end();v.end();
}

/** A square, accessible portrait: exactly the same face and clothes as the actor. */
export function portrait(index=0,size=40){
  const i=castIndex(index),p=CAST[i],dimension=Math.max(16,Math.min(1024,finite(size,40)));
  const id=`sm-vector-${++portraitSequence}`;
  const v=new SVGInk();
  // A generous head-and-shoulders crop remains readable inside circular avatars.
  // The high bun needs a little more headroom without changing actor geometry.
  const cropTop=p.cut==='bun'?-24:-16;
  v.rect(-56,cropTop,112,112,17,p.bg);
  v.path('M-56 70L56 12V96H-56Z',p.accent,null,0,.23);
  v.ellipse(20,27,48,49,'none',p.accent,1.2,.6);
  v.path('M-48 23V9Q-48-8-31-8H-15M38 79H47V66',null,p.accent,1,.6);
  character(v,i,{pose:'standing',time:0,reduceMotion:true,expression:'confident'});
  return `<svg class="sm-portrait sm-portrait-vector" xmlns="http://www.w3.org/2000/svg" width="${dimension}" height="${dimension}" viewBox="-56 ${cropTop} 112 112" role="img" aria-labelledby="${id}-title" focusable="false"><title id="${id}-title">${escapeXML(p.description)}</title><defs><clipPath id="${id}-clip"><rect x="-56" y="${cropTop}" width="112" height="112" rx="17"/></clipPath></defs><g clip-path="url(#${id}-clip)">${v.parts.join('')}</g></svg>`;
}

/** Draw a vector actor without changing the caller's Canvas drawing state. */
export function drawCharacter(ctx,index=0,options={}){
  if(!ctx)return;
  const i=castIndex(index),height=Math.max(1,Math.min(2000,finite(options.height,180)));
  const x=finite(options.x,0),y=finite(options.y,0),scale=height/250;
  ctx.save();
  ctx.translate(x,y);ctx.scale(options.flip?-scale:scale,scale);ctx.translate(0,-250);
  character(new CanvasInk(ctx),i,options);
  ctx.restore();
}
