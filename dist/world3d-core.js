/* Original procedural geometry and cinematic rendering ported from the supplied Startup Manager 2027 HTML.
 * Three.js r160 is vendored under MIT. Textures are drawn from code, not imported bitmap art. */
import './vendor/three.min.js';
import {campusProfile,districtProfile} from './world-state.js';
const THREE=globalThis.THREE;
const {BoxGeometry,Vector3}=THREE;


const _tempNormal = new Vector3();

function getUv( faceDirVector, normal, uvAxis, projectionAxis, radius, sideLength ) {

	const totArcLength = 2 * Math.PI * radius / 4;

	// length of the planes between the arcs on each axis
	const centerLength = Math.max( sideLength - 2 * radius, 0 );
	const halfArc = Math.PI / 4;

	// Get the vector projected onto the Y plane
	_tempNormal.copy( normal );
	_tempNormal[ projectionAxis ] = 0;
	_tempNormal.normalize();

	// total amount of UV space alloted to a single arc
	const arcUvRatio = 0.5 * totArcLength / ( totArcLength + centerLength );

	// the distance along one arc the point is at
	const arcAngleRatio = 1.0 - ( _tempNormal.angleTo( faceDirVector ) / halfArc );

	if ( Math.sign( _tempNormal[ uvAxis ] ) === 1 ) {

		return arcAngleRatio * arcUvRatio;

	} else {

		// total amount of UV space alloted to the plane between the arcs
		const lenUv = centerLength / ( totArcLength + centerLength );
		return lenUv + arcUvRatio + arcUvRatio * ( 1.0 - arcAngleRatio );

	}

}

class RoundedBoxGeometry extends BoxGeometry {

	constructor( width = 1, height = 1, depth = 1, segments = 2, radius = 0.1 ) {

		// ensure segments is odd so we have a plane connecting the rounded corners
		segments = segments * 2 + 1;

		// ensure radius isn't bigger than shortest side
		radius = Math.min( width / 2, height / 2, depth / 2, radius );

		super( 1, 1, 1, segments, segments, segments );

		// if we just have one segment we're the same as a regular box
		if ( segments === 1 ) return;

		const geometry2 = this.toNonIndexed();

		this.index = null;
		this.attributes.position = geometry2.attributes.position;
		this.attributes.normal = geometry2.attributes.normal;
		this.attributes.uv = geometry2.attributes.uv;

		//

		const position = new Vector3();
		const normal = new Vector3();

		const box = new Vector3( width, height, depth ).divideScalar( 2 ).subScalar( radius );

		const positions = this.attributes.position.array;
		const normals = this.attributes.normal.array;
		const uvs = this.attributes.uv.array;

		const faceTris = positions.length / 6;
		const faceDirVector = new Vector3();
		const halfSegmentSize = 0.5 / segments;

		for ( let i = 0, j = 0; i < positions.length; i += 3, j += 2 ) {

			position.fromArray( positions, i );
			normal.copy( position );
			normal.x -= Math.sign( normal.x ) * halfSegmentSize;
			normal.y -= Math.sign( normal.y ) * halfSegmentSize;
			normal.z -= Math.sign( normal.z ) * halfSegmentSize;
			normal.normalize();

			positions[ i + 0 ] = box.x * Math.sign( position.x ) + normal.x * radius;
			positions[ i + 1 ] = box.y * Math.sign( position.y ) + normal.y * radius;
			positions[ i + 2 ] = box.z * Math.sign( position.z ) + normal.z * radius;

			normals[ i + 0 ] = normal.x;
			normals[ i + 1 ] = normal.y;
			normals[ i + 2 ] = normal.z;

			const side = Math.floor( i / faceTris );

			switch ( side ) {

				case 0: // right

					// generate UVs along Z then Y
					faceDirVector.set( 1, 0, 0 );
					uvs[ j + 0 ] = getUv( faceDirVector, normal, 'z', 'y', radius, depth );
					uvs[ j + 1 ] = 1.0 - getUv( faceDirVector, normal, 'y', 'z', radius, height );
					break;

				case 1: // left

					// generate UVs along Z then Y
					faceDirVector.set( - 1, 0, 0 );
					uvs[ j + 0 ] = 1.0 - getUv( faceDirVector, normal, 'z', 'y', radius, depth );
					uvs[ j + 1 ] = 1.0 - getUv( faceDirVector, normal, 'y', 'z', radius, height );
					break;

				case 2: // top

					// generate UVs along X then Z
					faceDirVector.set( 0, 1, 0 );
					uvs[ j + 0 ] = 1.0 - getUv( faceDirVector, normal, 'x', 'z', radius, width );
					uvs[ j + 1 ] = getUv( faceDirVector, normal, 'z', 'x', radius, depth );
					break;

				case 3: // bottom

					// generate UVs along X then Z
					faceDirVector.set( 0, - 1, 0 );
					uvs[ j + 0 ] = 1.0 - getUv( faceDirVector, normal, 'x', 'z', radius, width );
					uvs[ j + 1 ] = 1.0 - getUv( faceDirVector, normal, 'z', 'x', radius, depth );
					break;

				case 4: // front

					// generate UVs along X then Y
					faceDirVector.set( 0, 0, 1 );
					uvs[ j + 0 ] = 1.0 - getUv( faceDirVector, normal, 'x', 'y', radius, width );
					uvs[ j + 1 ] = 1.0 - getUv( faceDirVector, normal, 'y', 'x', radius, height );
					break;

				case 5: // back

					// generate UVs along X then Y
					faceDirVector.set( 0, 0, - 1 );
					uvs[ j + 0 ] = getUv( faceDirVector, normal, 'x', 'y', radius, width );
					uvs[ j + 1 ] = 1.0 - getUv( faceDirVector, normal, 'y', 'x', radius, height );
					break;

			}

		}

	}

}


// Furniture kit. Dimensions are in metres, with a local origin at floor level.
function furnishings(){
  const T=THREE,PI=Math.PI,TAU=2*PI,cos=Math.cos,sin=Math.sin;
  const geo=new Map(), mats=new Map();
  const oak=0xe0a26a, blond=0xf1c48e, walnut=0x8e5336, bronze=0xae733d, brass=0xe0aa53, dark=0x152632, petrol=0x17464b, ink=0x12212d, chalk=0xfff0da, grey=0x81949d, silver=0xc0cdce, orange=0xef703d, rust=0xc4512f, mustard=0xf4b349, mint=0x36e9b0, teal=0x147976, aqua=0x56bad6;
  const palette=[teal,rust,bronze,petrol,chalk,orange,grey,mustard,0x588f80,0x3b5a73];
  const rnd=n=>{const a=sin(n*89.329+14.651)*64322.6581;return a-Math.floor(a)};
  function get(k,f){if(!geo.has(k))geo.set(k,f());return geo.get(k)}
  function material(c){
    if(c&&c.isMaterial)return c;
    if(!mats.has(c)){
      const metal=[bronze,brass,silver,grey].includes(c);
      mats.set(c,new T.MeshStandardMaterial({color:c,roughness:metal?.39:.72,metalness:metal?.34:0}));
    }
    return mats.get(c);
  }
  function lit(c,v=.5){const k=c+':'+v;if(!mats.has(k))mats.set(k,new T.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:v,roughness:.46}));return mats.get(k)}
  function group(g,x=0,y=0,z=0){let o=new T.Group();o.position.set(x,y,z);if(g)g.add(o);return o}
  function mesh(g,ge,c,x,y,z){const m=new T.Mesh(ge,material(c));m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;g.add(m);return m}
  // The short corner arcs keep the flat panels planar and the silhouettes soft.
  function box(g,w,h,d,x,y,z,c,r=0){
    r=Math.min(w*.49,h*.49,d*.49,r);
    if(r<.0005){const m=mesh(g,get('cube',()=>new T.BoxGeometry()),c,x,y,z);m.scale.set(w,h,d);return m}
    const ge=get(['r',w,h,d,r].join(','),()=>{
      let n=r>.045?5:3;
      const b=new T.BoxGeometry(w,h,d,n,n,n),p=b.attributes.position,N=b.attributes.normal;
      for(let j=0;j<p.count;j++){
        let a=p.getX(j),q=p.getY(j),v=p.getZ(j);
        const dx=Math.sign(a)*Math.max(0,(Math.abs(2*a/w)-1/n)/(1-1/n)),dy=Math.sign(q)*Math.max(0,(Math.abs(2*q/h)-1/n)/(1-1/n)),dz=Math.sign(v)*Math.max(0,(Math.abs(2*v/d)-1/n)/(1-1/n));
        const l=1/(Math.hypot(dx,dy,dz)||1);
        p.setXYZ(j,Math.sign(a)*(w/2-r)+dx*l*r,Math.sign(q)*(h/2-r)+dy*l*r,Math.sign(v)*(d/2-r)+dz*l*r);
        N.setXYZ(j,dx*l,dy*l,dz*l);
      }
      return b;
    });return mesh(g,ge,c,x,y,z);
  }
  function cyl(g,r,h,x,y,z,c,rb=r,n=16){
    let m=mesh(g,get('c'+[rb/r,n],()=>new T.CylinderGeometry(1,rb/r,1,n)),c,x,y,z);m.scale.set(r,h,r);return m;
  }
  function ell(g,rx,ry,rz,x,y,z,c){
    const m=mesh(g,get('sphere',()=>new T.SphereGeometry(1,14,9)),c,x,y,z);m.scale.set(rx,ry,rz);return m;
  }
  function stem(g,a,b,r,c,n=7){
    const d=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]),m=cyl(g,r,d.length(),(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,c,r,n);
    m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return m;
  }
  function ring(g,r,t,x,y,z,c,arc=TAU){
    return mesh(g,get('ring'+[r,t,arc],()=>new T.TorusGeometry(r,t,6,24,arc)),c,x,y,z);
  }
  function mug(g,x,y,z,c,i=0){
    const p=group(g,x,y,z);p.rotation.y=.7+i;
    cyl(p,.051,.106,0,.053,0,c,.043);
    cyl(p,.048,.004,0,.107,0,chalk);
    cyl(p,.043,.004,0,.11,0,0x492413);
    ring(p,.031,.009,.049,.058,0,c);
    return p;
  }
  function folio(g,x,y,z,c,i=0,w=.23,d=.30,h=.035){
    const p=group(g,x,y,z);p.rotation.y=i;
    box(p,w,h,d,0,h/2,0,c,.004);
    box(p,w*.96,h*.67,d*.955,.007,.5*h,0,0xf8e4c0);
    box(p,.009,h+.002,d+.001,w*.28,h*.5,0,dark);
    return p;
  }
  function device(g,x,y,z,angle){
    const p=group(g,x,y,z);p.rotation.y=angle;
    box(p,.086,.012,.16,0,.006,0,grey,.006);
    box(p,.079,.005,.153,0,.012,0,ink,.002);
    box(p,.064,.002,.025,0,.015,-.041,0x2a6269);
    box(p,.024,.002,.004,0,.015,.067,silver);
  }
  function dashboard(g,w,h,i){
    const p=group(g);p.scale.set(w,h,w);
    const bright=lit([mint,0x61bdfe,0xffad68,0x6ff1cd][i%4],.55),dim=lit(0x305569,.22),accent=lit([0x65c3eb,0x3fe8ac,0x52d0bc,0xff9158][i%4],.55);
    function mark(x,y,a,b,col,z=.002){const m=box(p,a,b,.002,x,y,z,col);m.castShadow=m.receiveShadow=false;return m}
    mark(0,0,1,1,lit(0x102331,.27),0);
    mark(-.435,0,.13,.998,lit(0x1e3f4b,.24));
    mark(-.438,.385,.065,.074,bright,.005);
    for(let a=0;a<5;a++)mark(-.437,.18-a*.105,a===1?.079:.055,.028,a===1?accent:dim,.005);
    mark(-.232,.393,.18,.047,lit(0xc4e6ea,.35));
    mark(.402,.395,.124,.07,bright);
    mark(.06,-.016,.77,.008,dim);
    for(let a=0;a<9;a++){
      const h=.054+.16*rnd(5+i*4+a*35)+a*.011;
      mark(-.29+a*.091,-.408+h*.5,.058,h,(a+i)%4===1?bright:a%2?dim:accent);
    }
    let ly=.034;
    for(let a=0;a<10;a++){
      const ny=.034+.021*a+.091*rnd(i*3+a*59),dx=.077,dy=ny-ly;
      mark(-.321+(a+.5)*dx,.5*(ly+ny),Math.hypot(dx,dy)+.007,.024,bright,.006).rotation.z=Math.atan2(dy,dx);
      ly=ny;
    }
  }
  function monitor(g,x,y,z,i){
    const p=group(g,x,y,z);
    box(p,.33,.022,.19,0,.011,0,grey,.009);
    box(p,.078,.228,.055,0,.114,-.016,grey,.009);
    const s=group(p,0,.325,0);s.rotation.x=-.092;
    box(s,.792,.464,.051,0,0,0,dark,.023);
    box(s,.68,.37,.044,0,0,-.023,0x354753,.02);
    box(s,.13,.09,.015,0,-.077,-.046,grey,.007);
    const screen=group(s,0,.006,.026);dashboard(screen,.752,.414,i);
    box(s,.024,.006,.002,.34,-.216,.026,lit(mint,1));
  }
  function keyboard(g,x,y,z,w=.43,d=.148){
    const p=group(g,x,y,z);
    box(p,w,.014,d,0,.007,0,grey,.006);
    for(let row=0;row<5;row++){
      const h=d*.155;
      for(let j=0;j<4;j++){
        const a=[.09,.515,.095,.155][j],pos=[-.424,-.1,.229,.383][j];
        box(p,w*a,.007,h,pos*w,.017,(row-2)*d*.187,dark);
      }
    }
    for(let j=0;j<9;j++)box(p,.002,.002,.76*d,w*(-.30+.05*j),.021,-.08*d,grey);
    return p;
  }
  function desk(i=0){
    const g=group();g.name='Desk '+i;
    const wood=i%3===2?blond:oak;
    for(const side of [-1,1]){
      for(const z of [-.353,.353])box(g,.061,.71,.062,side*.803,.355,z,petrol,.007);
      box(g,.062,.047,.76,side*.803,.045,0,petrol,.006);
      box(g,.07,.062,.8,side*.803,.689,0,petrol,.007);
    }
    box(g,1.57,.105,.044,0,.62,-.351,dark,.005);
    box(g,1.78,.026,.885,0,.719,0,walnut,.01);
    box(g,1.8,.052,.9,0,.754,0,wood,.017);
    // Thin end-grain lip and a small cable grommet.
    cyl(g,.038,.006,.45,.781,-.334,ink);
    box(g,.907,.008,.358,.067,.784,.161,i%2?0x365962:0x285553,.003);
    monitor(g,-.014,.781,-.207,i);
    keyboard(g,-.034,.789,.13);
    ell(g,.041,.023,.062,.302,.806,.127,i%3===0?chalk:dark);
    box(g,.005,.005,.026,.302,.829,.11,grey);
    const side=i%2===0?1:-1;
    mug(g,.614*side,.781,-.015,[orange,chalk,teal,mustard][i%4],i);
    if(i%3===1){
      const p=plant(i,true);p.scale.setScalar(.22);p.position.set(-side*.676,.781,-.232);g.add(p);
    }else{
      folio(g,-side*.642,.782,-.021,palette[(i+1)%10],-.14*side);
      if(i%2===0)folio(g,-side*.643,.818,-.016,chalk,.11,.193,.248,.024);
    }
    if(i%2===0){
      const p=group(g,-side*.656,.781,-.30);
      cyl(p,.056,.12,0,.061,0,petrol,.047);
      for(let j=0;j<4;j++)stem(p,[0,.04,0],[(j-1.5)*.032,.195+rnd(j)*.043,.032*sin(j*4)],.007,[mustard,orange,chalk,grey][j]);
    }else device(g,.623*side,.781,.233,-.26);
    if(i%3!==1){
      const x=side*.575;
      box(g,.35,.515,.607,x,.421,-.027,0x32575a,.021);
      for(let k=0;k<3;k++){
        box(g,.315,.15,.02,x,.26+.162*k,.281,0x3e6767,.008);
        box(g,.09,.015,.022,x,.294+.162*k,.301,brass,.004);
      }
    }
    return g;
  }
  function chair(i=0){
    const g=group(),col=[0x254759,0x26706b,0x375563,0x234353][i%4];g.name='Chair';
    cyl(g,.043,.287,0,.229,0,grey);
    cyl(g,.064,.16,0,.157,0,dark,.059);
    for(let j=0;j<5;j++){
      const p=group(g);p.rotation.y=TAU*j/5;
      const m=box(p,.042,.052,.27,0,.101,.142,dark,.011);m.rotation.x=.15;
      cyl(p,.041,.048,0,.042,.249,ink,.041,10).rotation.z=PI/2;
    }
    box(g,.474,.072,.443,0,.348,0,dark,.03);
    box(g,.54,.116,.505,0,.412,.019,col,.05);
    const back=group(g,0,.423,-.21);back.rotation.x=-.135;
    box(back,.088,.546,.049,0,.242,-.047,dark,.018);
    box(back,.497,.507,.094,0,.36,0,dark,.043);
    box(back,.468,.479,.082,0,.361,.026,col,.038);
    box(back,.369,.09,.04,0,.219,.059,col,.016);
    for(const s of [-1,1]){
      box(g,.033,.246,.045,s*.261,.486,-.03,dark,.009);
      box(g,.056,.044,.266,s*.261,.612,-.006,col,.015);
    }
    return g;
  }
  // Creased leaves follow an arching centreline. A different crown for each planter.
  function leaf(parent,a,start,reach,rise,width,drop,color,style){
    const p=group(parent,...start);p.rotation.y=a;
    const verts=[],uv=[],ix=[],n=8;
    for(let k=0;k<=n;k++){
      const t=k/n,rad=width*(.01+Math.pow(sin(PI*t),style===2?.94:.62))*(.89+.20*t);
      for(let u=-1;u<=1;u++){
        const y=rise*t+drop*4*t*(1-t)+Math.abs(u)*rad*.20;
        verts.push(rad*u,y,reach*t+u*rad*.063*sin(t*4));uv.push(.5*(u+1),t);
      }
      if(k<n)for(let u=0;u<2;u++){
        const b=k*3+u;ix.push(b,b+3,b+1,b+3,b+4,b+1);
      }
    }
    const ge=new T.BufferGeometry();
    ge.setAttribute('position',new T.Float32BufferAttribute(verts,3));ge.setAttribute('uv',new T.Float32BufferAttribute(uv,2));ge.setIndex(ix);ge.computeVertexNormals();
    const ma=material(color);ma.side=T.DoubleSide;
    mesh(p,ge,ma,0,0,0);
  }
  function plant(i=0,small=false){
    const g=group(),style=i%3,r=[.214,.196,.205][style],h=[.401,.47,.363][style],c=[chalk,0xd97146,0x2b6660][style];
    g.name='Planter';
    cyl(g,r*.76,.032,0,.016,0,bronze,r*.74,20);
    cyl(g,r,h-.037,0,(h+.027)/2,0,c,r*.78,24);
    cyl(g,r*1.018,.044,0,h-.02,0,c,r*1.015,24);
    cyl(g,r*.912,.009,0,h+.002,0,0x493728,r*.91,20);
    if(style!==1)cyl(g,r*.833,.037,0,.093,0,brass,r*.805,24);
    const green=[0x116349,0x31955b,0x55ae59,0x13734f,0x237745,0x6dbd6c,0x328458];
    const count=small?9:[15,17,26][style];
    for(let j=0;j<count;j++){
      const q=j/(count-1),a=j*2.4+i*1.3,s=rnd(i*714+j*11),m=.04+.04*s;
      const length=[.49,.57,.51][style],dx=length*(.8-.61*q+.18*s),dy=[.97,1.13,.91][style]*(.26+.74*q)*(.904+.096*s);
      const u=[.11,.08,.039][style]*(.73+.27*s);
      const o=[sin(a)*m,h,cos(a)*m],stemH=dy*(style===2?.08:.43),stemW=dx*(style===2?.04:.27);
      const mid=[o[0]+sin(a)*stemW,h+stemH,o[2]+cos(a)*stemW];
      stem(g,o,mid,style===2?.006:.009,0x3e8c52,5);
      leaf(g,a,mid,dx-stemW,dy-stemH,u,style===2?.106:.113*(1-q)+.034,green[(3*j+i)%7],style);
    }
    return g;
  }
  function sofa(){
    const g=group();g.name='Sofa';
    for(const x of [-1.05,1.05])for(const z of [-.315,.315])cyl(g,.047,.158,x,.079,z,walnut,.035,9);
    box(g,2.407,.168,.875,0,.21,0,0xab4326,.061);
    box(g,2.39,.60,.205,0,.525,-.365,0xc35029,.069);
    for(let s of [-1,1]){
      box(g,.213,.473,.93,s*1.143,.412,.012,0xe76a33,.077);
      box(g,1.025,.172,.735,s*.515,.362,.105,0xf68540,.067);
      box(g,1.025,.507,.21,s*.514,.657,-.235,0xed7138,.085).rotation.x=-.15;
      const p=group(g,s*.819,.591,.009);p.rotation.set(-.32,.11*s,-.29*s);
      box(p,.427,.388,.174,0,0,0,s<0?petrol:chalk,.082);
      for(const k of [-1,0,1])box(p,.307,.015,.006,0,.064*k,.088,s<0?0x43a69b:mustard,.002).rotation.z=.26;
    }
    return g;
  }
  function coffee(){
    const g=group();g.name='Coffee table';
    for(let i of [-1,1]){
      const p=group(g,i*.468,.177,0);p.rotation.z=i*.10;
      box(p,.12,.343,.442,0,0,0,walnut,.029);
    }
    const m=cyl(g,.726,.079,0,.365,0,blond,.702,40);m.scale.z*=.502;
    folio(g,-.245,.406,0,teal,-.21,.304,.371,.042);
    folio(g,-.238,.449,-.016,chalk,.051,.239,.306,.03);
    mug(g,.11,.406,.115,petrol);
    const p=plant(1,true);p.scale.setScalar(.232);p.position.set(.367,.406,-.06);g.add(p);
    return g;
  }
  function pendant(){
    const g=group();g.name='Pendant';
    cyl(g,.058,.039,0,-.0195,0,dark);
    cyl(g,.008,.381,0,-.214,0,ink,.008,8);
    cyl(g,.051,.087,0,-.423,0,brass,.05);
    cyl(g,.112,.062,0,-.484,0,petrol,.207,32);
    cyl(g,.205,.098,0,-.564,0,petrol,.27,32);
    cyl(g,.274,.023,0,-.621,0,brass,.276,32);
    cyl(g,.261,.008,0,-.634,0,lit(0xffdb98,1.35),.26,32);
    return g;
  }
  function bookcase(){
    const g=group();g.name='Bookcase';
    box(g,2.387,2.04,.03,0,1.074,-.191,0x684735,.013);
    for(let x of [-1.17,1.17])box(g,.059,2.093,.42,x,1.047,0,walnut,.013);
    for(let y of [.07,.485,.888,1.29,1.688,2.070])box(g,2.358,.056,.413,0,y,0,oak,.008);
    for(let x of [-.403,.403])box(g,.043,2.04,.388,x,1.064,.003,walnut,.009);
    for(let x of [-.781,0,.781]){
      box(g,.743,.348,.368,x,.276,.006,petrol,.018);
      box(g,.113,.026,.021,x,.39,.198,brass,.005);
    }
    for(let a=0;a<4;a++)for(let b=0;b<3;b++){
      let i=3*a+b,y=[.514,.917,1.319,1.717][a],x=[-.783,0,.783][b];
      if(i===2||i===6||i===10){
        const p=plant(i,true);p.scale.setScalar(.202);p.position.set(x+.083,y,0);g.add(p);
        for(let j=0;j<2;j++)folio(g,x-.206,y+j*.041,-.007,palette[i%9+j],.023*j,.211,.222,.041);
      }else if(i===4||i===9){
        for(let j of [-1,1]){
          box(g,.322,.246,.31,x+j*.178,y+.123,0,i===4?0xc2c2a6:0x477879,.021);
          box(g,.34,.034,.33,x+j*.178,y+.25,0,i===4?chalk:petrol,.009);
          box(g,.102,.038,.008,x+j*.178,y+.15,.156,dark,.003);
        }
      }else if(i===7){
        cyl(g,.126,.049,x,y+.025,0,petrol);
        ring(g,.112,.023,x,y+.166,0,brass).rotation.y=.35;
        ell(g,.042,.042,.042,x,y+.17,0,brass);
      }else{
        let xx=x-.328;
        for(let j=0;j<8;j++){
          let w=.044+.048*rnd(i*85+j*49),h=.226+.104*rnd(i*121+j*3);
          if(xx+w>x+.35)break;
          const c=palette[(j*13+i)%10];
          box(g,w,h,.238,xx+w/2,y+h*.5,.007,c,.004);
          if(j%3!==0)box(g,w*.77,.014,.007,xx+w/2,y+.053,.128,j%2?brass:chalk);
          xx+=w+.009;
        }
      }
    }
    return g;
  }
  function laptop(g,x,y,z,angle,i){
    const p=group(g,x,y,z);p.rotation.y=angle;
    box(p,.394,.018,.261,0,.009,0,silver,.008);
    keyboard(p,0,.017,-.015,.345,.129);
    box(p,.108,.003,.055,0,.019,.087,grey,.001);
    const s=group(p,0,.018,-.122);s.rotation.x=-.294;
    box(s,.392,.246,.016,0,.121,0,i===3?grey:dark,.007);
    const scr=group(s,0,.122,.009);dashboard(scr,.371,.217,i);
    cyl(s,.021,.003,0,.132,-.009,brass,.021,12).rotation.x=PI/2;
  }
  function table(){
    const g=group();g.name='Conference table';
    for(const x of [-1.244,1.244]){
      box(g,.26,.703,.827,x,.366,0,petrol,.075);
      box(g,.321,.035,.885,x,.018,0,bronze,.014);
      for(let k=-2;k<=2;k++)box(g,.028,.584,.017,x+k*.041,.363,.418,0x21575b,.005);
    }
    box(g,3.831,.029,1.276,0,.697,0,walnut,.012);
    box(g,3.9,.071,1.35,0,.7445,0,oak,.032);
    box(g,3.645,.006,.199,0,.782,0,petrol,.003);
    for(let x of [-1.38,1.38])box(g,.25,.013,.112,x,.791,0,dark,.006);
    for(let s of [-1,1]){
      laptop(g,s*1.096,.781,s*.354,(s===1?0:PI)-.117,s===1?1:3);
      mug(g,-s*.346,.782,s*.31,s===1?chalk:teal,s);
      mug(g,s*1.477,.782,s*.369,s===1?teal:chalk,s);
      const notes=group(g,-s*1.097,.782,s*.379);notes.rotation.y=.184*s;
      folio(notes,0,0,0,s===1?petrol:rust,.018,.286,.351,.019);
      box(notes,.252,.005,.318,0,.022,0,chalk);
      for(let j=0;j<5;j++)box(notes,j===0?.087:.164,.002,.007,-.021,.026,-.094+.028*j,j===0?teal:grey);
      stem(notes,[.112,.033,.137],[.07,.033,-.051],.008,dark);
      device(g,s*.187,.781,s*.418,.13*s);
    }
    cyl(g,.178,.025,0,.797,0,dark,.193,24);
    cyl(g,.131,.02,0,.818,0,0x396468,.151,24);
    ring(g,.084,.006,0,.83,0,lit(mint,.7)).rotation.x=PI/2;
    for(let i of [-1,1]){
      cyl(g,.047,.149,.603*i,.861,-.104*i,0x58959e,.045);
      cyl(g,.026,.053,.603*i,.961,-.104*i,0x639ea4,.047);
      cyl(g,.021,.044,.603*i,1.008,-.104*i,0x7ac6c2);
      cyl(g,.024,.023,.603*i,1.032,-.104*i,brass);
    }
    return g;
  }
  return {desk,chair,plant,sofa,coffee,pendant,bookcase,table};
}

// The lagoon is built in street-level coordinates. Independent moving batches
// share immutable geometries. All colours are sRGB art fills converted to linear.
function waterfront(){
  const T=THREE, world=new T.Group(), movers=[], TAU=Math.PI*2, sin=Math.sin,cos=Math.cos;
  world.name="Marina";world.position.y=-6.5;
  let seed=2750883;
  const rnd=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  const colour=new Map(), rgb=c=>{
    if(Array.isArray(c))return c;
    if(!colour.has(c))colour.set(c,new T.Color(c).toArray());
    return colour.get(c)
  };
  const mul=(c,f)=>rgb(c).map(x=>x*f);
  const mix=(a,b,t)=>rgb(a).map((v,i)=>v*(1-t)+rgb(b)[i]*t);
  const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false});
  let P=[],C=[],I=[];
  function face(a,b,c,d,col,top=null){
    const n=P.length/3,k=rgb(col),t=top?rgb(top):k;
    P.push(...a,...b,...c);C.push(...k,...k,...t);I.push(n,n+1,n+2);
    if(d){P.push(...d);C.push(...t);I.push(n,n+2,n+3)}
  }
  function batch(){
    let g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(P,3));
    g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setIndex(I);
    g.computeBoundingSphere();P=[];C=[];I=[];const m=new T.Mesh(g,mat);m.matrixAutoUpdate=false;m.updateMatrix();return m
  }
  function plate(x,y,z,w,d,c){
    w/=2;d/=2;face([x-w,y,z-d],[x+w,y,z-d],[x+w,y,z+d],[x-w,y,z+d],c)
  }
  function box(x,y,z,w,h,d,c,top,side,fr){
    w/=2;d/=2;h/=2;
    const l=x-w,r=x+w,b=y-h,a=y+h,f=z+d,k=z-d;
    const bl=[l,b,f],br=[r,b,f],fl=[l,a,f],fox=[r,a,f],kl=[l,a,k],kr=[r,a,k],tl=[l,b,k],tr=[r,b,k];
    face(bl,br,fox,fl,fr||mul(c,.81),fr||c);
    face(tl,tr,kr,kl,mul(c,1.15));
    face(br,tr,kr,fox,side||mul(c,.71),side||mul(c,.79));
    face(bl,tl,kl,fl,mul(c,1.16));
    face(fl,fox,kr,kl,top||mul(c,1.31));face(bl,br,tr,tl,mul(c,.65));
  }
  function pipe(a,b,r,c,n=5,end=r){
    const p=new T.Vector3(...a),q=new T.Vector3(...b),z=q.clone().sub(p).normalize();
    const u=new T.Vector3(0,1,0);if(Math.abs(z.y)>.9)u.set(1,0,0);
    u.cross(z).normalize();const v=u.clone().cross(z);
    let last,next;
    for(let i=0;i<=n;i++){
      let d=u.clone().multiplyScalar(cos(TAU*i/n)).addScaledVector(v,sin(TAU*i/n));
      const l=p.clone().addScaledVector(d,r).toArray(),m=q.clone().addScaledVector(d,end).toArray();
      if(i)face(last,l,m,next,mul(c,.87-.15*d.x+.11*d.y-.075*d.z));
      last=l;next=m
    }
  }
  function oval(x,y,z,rx,rz,c,n=10){
    const a=[x,y,z];for(let i=0;i<n;i++){
      let k=i*TAU/n,j=(i+1)*TAU/n;face(a,[x+rx*cos(k),y,z+rz*sin(k)],[x+rx*cos(j),y,z+rz*sin(j)],null,c)
    }
  }
  // Reflections are short irregular strips, so the water still reads from overhead.
  const deep=0x428fa8,shallow=0x74cccb,waterY=-.56;
  face([-145,waterY,-150],[145,waterY,-150],[145,waterY,82],[-145,waterY,82],deep,shallow);
  function streak(x,z,len,dep,c,h=.008){
    face([x-len,waterY+h,z],[x+len*.7,waterY+h,z-dep],[x+len,waterY+h,z],[x-len*.3,waterY+h,z+dep],c)
  }
  for(let j=0;j<1270;j++){
    const x=rnd()*104-63,z=rnd()*76-53;
    if(x>-13&&z>-11)continue;
    const s=rnd();streak(x,z,.07+rnd()**2*1.64,.01+rnd()*.061,s>.9?0xa8dfe0:s>.68?0x85cbd1:s>.33?0x65b4c0:0x5eabb9)
  }
  for(let j=0;j<75;j++){
    let x=-30+rnd()*13,z=-10-rnd()*40;
    streak(x,z,.14+rnd()*.76,.02+rnd()*.045,j%3?0xf4e4c5:0xbbe8df,.013)
  }
  // Reclaimed shore, a stone promenade and two intersecting roads.
  const road=0x596879,edg=0xc4c9c3,ca=0xf5ebce,ci=0x859c98;
  box(21,-.49,24,70,.82,72,0x64888d,0xb4c8bd);
  box(21,-.182,24,70,.34,72,ci,edg);
  plate(21,-.004,-7.68,69,4.32,road);plate(-9.65,-.003,24,4.36,71.3,road);
  const paving=0xd8d3c3;
  box(24.18,.022,26.8,63.42,.09,64.62,paving,paving);
  box(21,.025,-10.9,70,.096,2.06,paving,paving);
  box(-12.92,.021,25,2.18,.09,69.7,paving,paving);
  for(let j=-4;j<26;j++){
    let p=j*1.68;
    if(p>-7.45)plate(p,.002,-7.68,.82,.048,ca);
    if(p>-5.48)plate(-9.65,.002,p,.048,.82,ca);
    plate(p,.076,-10.92,.012,2.05,0xbebead);
    plate(-12.88,.075,p,2.07,.012,0xbebead)
  }
  for(let j=0;j<60;j++){
    let p=j*.9-7.01,c=j%2?0xffefc1:0x627570;
    box(p,.036,-5.538,.90,.117,.115,c,c);
    box(-7.477,.03,p+1.95,.103,.11,.9,c,c);
    box(p-4.46,.029,-9.833,.9,.117,.106,c,c);
    box(-11.814,.037,p+1.94,.109,.116,.90,c,c)
  }
  for(let j=0;j<8;j++){
    let p=.48*j;
    plate(-6.41,.003,-9.33+p,1.02,.232,0xe1e3d7);
    plate(-11.30+p,.003,-4.54,.225,1.02,0xe1e3d7)
  }
  for(let j=0;j<21;j++){
    let p=-12.38+j*3.15;
    box(p,.118,-11.83,3.14,.168,.26,0xa7b3ae,0xe1dccb);
    box(-13.81,.118,p+2.64,.26,.168,3.14,0xa7b3ae,0xe1dccb);
    if(j<17){
      box(p,.217,-11.82,.32,.355,.302,0xa2abad,0xede0c0);
      box(-13.81,.214,p+2.64,.316,.348,.313,0xa2abad,0xede0c0)
    }
  }
  function palm(x,z,H,r){
    const bend=.11+rnd()*.29,swing=rnd()*TAU,xx=x+cos(swing)*bend,zz=z+sin(swing)*bend;
    oval(x+.54,.078,z+.28,.99,.49,0xb3b5a1);oval(x,.082,z,.49,.49,0x7c8b71);
    oval(x,.084,z,.40,.40,0x928369);
    pipe([x,.07,z],[x+.07,H*.42,z],.114,0x997557,7,.083);
    pipe([x+.07,H*.42,z],[xx,H,zz],.087,0xaf8563,7,.057);
    const tones=[0x31745f,0x68a462,0x548e57,0x94b55f,0x397e5f,0x77a961];
    for(let i=0;i<11;i++){
      const a=i*2.399+swing,l=(.69+rnd()*.34)*r*(i>7?.70:1),h=i>7?.95:.18+rnd()*.59,drop=i>7?.07:.37+rnd()*.29;
      const c=tones[(i+Math.floor(3*swing))%6],dx=cos(a),dz=sin(a),w=l*.115;
      const pos=(u,s,p)=>[xx+dx*l*u-dz*s*w,H+u*h*1.9-u*u*(1.14*h+drop)-p,zz+dz*l*u+dx*s*w];
      let last=pos(0,0,0);
      for(let j=1;j<=4;j++){
        const v=j/4,old=(j-1)/4,nxt=pos(v,0,0),ws=j===4?0:sin(v*Math.PI)**.64,ws0=sin(old*Math.PI)**.64;
        for(let k of [-1,1]){
          face(last,nxt,pos(v,ws*k,.06*ws),pos(old,ws0*k,.06*ws0),mul(c,k===1?.87:1.19));
        }
        last=nxt
      }
    }
  }
  for(let j=0;j<10;j++)palm(-11.54+j*5.05,-10.87,2.57+rnd()*.99,1.17+rnd()*.46);
  for(let j=0;j<7;j++)palm(-12.85,-5.34+j*4.76,2.87+rnd()*.8,1.31+rnd()*.4);
  for(let j=0;j<5;j++)palm(7.93+j*5.22,-4.31,2.48+rnd()*.81,1.27+rnd()*.36);
  function lamp(x,z,dx,dz){
    const c=0x465865;
    pipe([x,0,z],[x,2.5,z],.039,c,5,.028);
    pipe([x,2.45,z],[x+.5*dx,2.74,z+.5*dz],.033,c,4);
    box(x+.57*dx,2.744,z+.57*dz,.133+.29*Math.abs(dx),.067,.133+.29*Math.abs(dz),c,0x526069);
    box(x+.59*dx,2.714,z+.59*dz,.115+.24*Math.abs(dx),.039,.115+.24*Math.abs(dz),0xffedbf,0xfff6cc)
  }
  for(let j=0;j<6;j++)lamp(-9.03+j*8.4,-10.18,0,1);
  for(let j=0;j<4;j++)lamp(-12.1,-3.02+j*8.4,1,0);
  // Sunlit shoreline, a mix of stepped concrete towers and curtain wall high-rises.
  const pale=0xa0c0c5;
  box(-3,-.64,-67,140,1.12,43,0x95b4b5,0xbccac1);
  box(-58,-.6,-3,39,1.05,106,0x84a7aa,0xacc5bb);
  const glass=[0x6998aa,0x719aaa,0x658fa3,0x82aeb7,0x8baeb5,0x74939e,0x7eabba];
  const shell=[0xe8d2b1,0xc1c8c1,0xa9c0c3,0xd7cdc1,0x86adb7,0xa1bcc0,0xe6d7bf];
  function tower(x,z,w,d,h,i,distant){
    let style=i%5,k=glass[(rnd()*glass.length)|0],outer=shell[Math.floor(rnd()*shell.length)];
    const side=mul(k,.78),sky=mix(k,0xc3d7cf,.26);
    const roof=0xd6d5c4;
    if(distant){
      const base=mix(k,0xbbcbca,.46);
      box(x,h/2,z,w,h,d,base,mix(roof,pale,.3));if(i%3===1)box(x,h+.54,z,w*.57,1.08,d*.67,base);return
    }
    const l=x-w/2,r=x+w/2,f=z+d/2,b=z-d/2;
    box(x,h/2,z,w,h,d,k,roof,side,k);
    face([l,.06,f+.01],[r,.06,f+.01],[r,h-.06,f+.01],[l,h-.06,f+.01],mul(k,.72),sky);
    const floors=Math.max(2,Math.floor(h/.92));
    if(style===0||style===3){
      for(let j=0;j<floors;j++){
        let y=(j+.75)*h/floors,hh=style===3?.12:.23;
        face([l,y,f+.03],[r,y,f+.03],[r,y+hh,f+.03],[l,y+hh,f+.03],outer);
        face([r+.01,y,f],[r+.01,y,b],[r+.01,y+hh,b],[r+.01,y+hh,f],mul(outer,.8))
      }
      box(x-.363*w,h*.504,z+.503*d,w*.14,h*1.01,.163,outer,roof)
    }else if(style===1||style===2){
      let ns=style===2?4:7;
      for(let j=0;j<=ns;j++){
        const p=l+j*w/ns,ww=style===2?.145:.048;
        face([p,0,f+.023],[p+ww,0,f+.023],[p+ww,h,f+.023],[p,h,f+.023],style===2?outer:0xabc7cb);
      }
      for(let j=1;j<5;j++){
        const p=b+j*d/5;
        face([r+.025,0,p],[r+.025,0,p+.086],[r+.025,h,p+.086],[r+.025,h,p],0x94afb5)
      }
      if(style===1)box(x,h+.09,z,w+.15,.25,d+.12,0x8eb5bc,roof);
    }else{
      box(x+w*.35,h*.43,z+d*.31,w*.39,h*.9,d*.63,outer,roof);
      box(x-w*.27,h*.37,z+d*.506,w*.44,h*.74,.14,outer,roof)
    }
    if(i%3===1)box(x+.08*w,h+.38,z,w*.56,.83,d*.66,0xa3bac0,roof);
    if(i%5===1)pipe([x,h,z],[x,h+1.8,z],.052,0x8ca7ad,4,.024)
  }
  for(let i=0;i<22;i++){
    let x=-60+i*5.85,w=3.22+rnd()*2.17,z=-49-rnd()*2.3,d=3+rnd()*2;
    let h=2.6+rnd()**1.35*13.2;
    tower(x,z,w,d,h,i,false);tower(x-1.08,z-6.5,4+rnd()*3.9,5,6+rnd()*16.5,39+i,true);
    for(let j=0;j<11;j++){
      const f=j/11;streak(x+rnd()*1.5-.75,-45.37+f*h*.72,w*(1-f*.51)*(.18+rnd()*.34),.08+rnd()*.21,mix(0x618fa5,0x69b8bf,.14+f*.74),.015)
    }
  }
  for(let i=0;i<16;i++){
    const z=-42+i*5.26;
    tower(-41.5-rnd()*1.91,z,3.92+rnd()*1.35,3.14+rnd()*1.7,3.4+rnd()**1.38*12.8,i+13,false);
    tower(-49,z-1.8,4.5,4.4,6+rnd()*11,i+6,true)
  }
  for(let i=0;i<9;i++)tower(28+rnd()*2,i*4.92-1.7,4.1,4.03,4.2+rnd()*12,i+5,false);
  // Cable-stayed main span. The tower and cables are open to the skyline.
  const bz=-31.4,bx=-9.5,con=0xe6dcc5,shadow=0x8da6a9,ivory=0xfff3d5;
  plate(-1,waterY+.019,bz+.77,79,2.94,0x589eac);
  box(-1,1.97,bz,79,.43,2.21,0xa8b5b3,0x78868c);
  for(const k of [-1,1])box(-1,2.224,bz+k*1.086,79,.25,.114,con,ivory);
  for(let i=-5;i<=6;i++){
    const x=bx+i*6.9;
    if(Math.abs(i)===1)continue;
    box(x,.61,bz,.59,2.29,1.56,0xa6b4ae,con);
    box(x,1.59,bz,1.03,.42,1.79,0xbec3b6,con);
    oval(x+.53,waterY+.023,bz+.4,.68,1.4,0x4e90a2)
  }
  for(let k of [-1,1]){
    pipe([bx,1.71,bz+k*1.11],[bx,7.8,bz+k*.19],.405,ivory,6,.225);
    pipe([bx,7.75,bz+k*.19],[bx,9.37,bz+k*.13],.226,ivory,6,.162);
    pipe([bx,1.68,bz+k*1.12],[bx,.02,bz+k*.11],.37,con,5,.27);
    for(let i=1;i<=9;i++){
      const j=i/9;
      pipe([bx,5.76+3.56*j,bz+.205],[bx+k*(1.62+10.63*j),2.31,bz+.96],.038,ivory,3,.027)
    }
  }
  for(let j=0;j<25;j++){
    let x=-36+j*3;
    box(x,2.48,bz-.97,.045,.74,.055,0xa3b4b6,ivory)
  }
  const still=batch();world.add(still);
  const mod=(x,m)=>x-Math.floor(x/m)*m;
  function actor(model,fn){model.matrixAutoUpdate=true;world.add(model);movers.push(fn)}
  function vehicle(kind,paint){
    const bus=kind===0,w=bus?1.15:.95,l=bus?3.01:2.29,h=bus?1.38:1.01;
    const ink=0x304652,tyre=0x303d44;
    oval(.13,.009,.095,l*.60,w*.67,0x475865);
    plate(0,.011,0,l*1.014,w*1.08,0x354757);
    box(0,.447,0,l,.55,w,paint);
    if(bus){
      box(-.028,.977,0,l*.976,.61,w*.98,paint);
      for(const k of [-1,1]){
        for(let j=0;j<5;j++)box(-1.127+j*.556,.985,k*w*.496,j===4?.553:.487,.425,.027,ink,0x7293a2);
        box(0,.64,k*w*.506,l,.052,.015,0x34383a);
        box(0,.538,k*w*.506,l,.041,.015,0x383c3c);
      }
      box(l*.483,.962,0,.059,.507,w*.89,0x4b6677);
      box(-.032,h-.077,0,l*.99,.099,w*.985,paint,0xffd057);
      box(-.35,h-.003,0,.58,.079,.56,0xb58a41,0xffda77);
    }else{
      box(-.094,.787,0,l*.58,.377,w*.871,ink,paint);
      box(-.117,.995,0,l*.55,.092,w*.86,paint);
      for(let k of [-1,1])box(-.05,.796,k*w*.442,.067,.312,.024,paint)
    }
    for(let k of [-1,1])for(let s of [-1,1]){
      pipe([s*l*.319,.229,k*(w*.50-.032)],[s*l*.319,.229,k*(w*.50+.04)],.199,tyre,8);
      pipe([s*l*.319,.229,k*(w*.50+.044)],[s*l*.319,.229,k*(w*.50+.046)],.11,0xa3b4af,6);
      box(s*l*.5,.438,k*w*.334,.046,.128,.18,s>0?0xfff1c4:0xc4593f)
    }
    box(l*.50,.274,0,.086,.109,w*.92,0x34454a);
    return batch()
  }
  const yellow=0xffb924,swatch=[yellow,0xd0e2e1,0xcb6951,0x5a8095,0xf7e5d2,yellow,0x406784];
  // Two concentric quarter-circle bends join the waterfront lanes.
  // At both tangency points the heading and speed are continuous.
  for(let i=0;i<16;i++){
    const inner=i%2,direction=inner?-1:1,r=inner?1.705:3.675,L=r*Math.PI/2;
    const body=vehicle(i%5===0?0:1,swatch[i%swatch.length]);
    actor(body,t=>{
      const u=mod(direction*t*5+Math.floor(i/2)*10+inner*5.1+36.5,80)-40;
      let angle=Math.min(Math.PI/2,Math.max(0,u/r));
      body.position.set(-6.96-r*sin(angle)-Math.min(u,0),0,-4.99-r*cos(angle)+Math.max(0,u-L));
      body.rotation.y=(inner?0:Math.PI)+angle
    })
  }
  for(let dir of [-1,1]){
    for(let j=0;j<6;j++){
      let p=j*12.8+(dir>0?0:4.73);
      box(p,2.356,dir*.47,1.53,.326,.61,dir>0?yellow:0x89a4b3);
      box(p-.068,2.60,dir*.47,.89,.201,.523,0x607588,dir>0?yellow:0xc7d0c6)
    }
    const model=batch();
    actor(model,t=>{model.position.set(-38.6+mod(3.2+dir*t*3.2,12.8),0,bz)})
  }
  // Small lagoon ferries and angled foam trails. The wake moves with its hull.
  function ferry(i){
    let c=i%2?0xe26c48:0x298d8a,off=0xfff0cf,navy=0x2e5365;
    const nose=[1.71,.428,0];
    for(let k of [-1,1]){
      face([-1.24,.016,k*.31],[1.16,.016,k*.29], [1.09,.414,k*.48],[-1.33,.414,k*.475],off);
      face([1.16,.016,k*.29],[1.57,.076,0],nose,[1.09,.414,k*.48],0xe6e2d4);
      face([-1.32,.213,k*.416],[1.151,.213,k*.412],[1.11,.306,k*.462],[-1.33,.306,k*.461],c);
      face([-1.16,.068,k*.34],[-1.01,.068,k*.37],[-4.8,.068,k*1.21],[-3.67,.068,k*.83],0xb1d9d6,0x83c4c7);
      face([-1.04,.071,k*.28],[.54,.071,k*.451],[-2.75,.071,k*.783],[-3.11,.071,k*.759],0xe3efe6,0x9cd8d1);
      face([1.08,.411,0],[1.08,.411,k*.458],nose,null,off);
    }
    box(-.125,.36,0,2.39,.112,.883,off);
    box(-.14,.613,0,1.55,.372,.709,navy,0x57839a);
    for(let j=0;j<3;j++)box(-.894+j*.509,.606,0,.065,.41,.754,off);
    box(-.151,.835,0,1.73,.122,.892,c,off);
    box(-1.319,.309,0,.216,.41,.34,navy);
    return batch()
  }
  for(let i=0;i<4;i++){
    const m=ferry(i),d=i%2?1:-1,a=[.07,-.11,.084,-.03][i];
    m.rotation.y=(d<0?Math.PI:0)+a;
    m.scale.setScalar(i===1?1.03:.79);
    actor(m,t=>{
      let x=mod(22+i*17.2+d*t*4,64)-34;
      m.position.set(x,waterY+.013+.011*sin(TAU*7*t/16+i),[-16.13,-23.46,-27.89,-38.56][i]-Math.tan(a)*x);
      m.rotation.z=.012*sin(TAU*6*t/16+i)
    })
  }
  world.userData.act=t=>{for(let f of movers)f(t)};
  world.userData.act(0);
  return world
}

// Sculpted, articulated cast. +Z is the direction each character faces.
function makeCrew(index=0,pose='stand'){
 const T=THREE, V=T.Vector3, PI=Math.PI, sin=Math.sin, cos=Math.cos, tau=PI*2;
 const identity=(index%12+12)%12, id=[1,2,1,3,6,3,5,0,6,1,2,5][identity], seated=pose==='type'||pose==='talk', walking=pose==='walk';
 const main=id===0, femme=[0,2,4,6].includes(id), formal=[0,1,3,6].includes(id);
 const basePalette=[
 ['#995535','#241B25','#008E84','#07A296','#FFF2D6','#143B42','#5A3028'],
 ['#6E3826','#231F26','#233858','#344C72','#F2F6FF','#1D2A40','#282029'],
 ['#B66E44','#40202A','#D56B49','#F59D6D','#FFF1CB','#414564','#F5DBB0'],
 ['#874835','#1E1B22','#434251','#595967','#F9F6ED','#293244','#632F20'],
 ['#713D2D','#211924','#E59734','#FFBD4D','#FFEDC1','#213552','#F8F2E5'],
 ['#A96241','#271D22','#4274A6','#80B0DF','#FBF4DE','#253C48','#F6E8D7'],
 ['#733A26','#2D1B1F','#AB425A','#C35873','#F9E7D6','#39354C','#322930']][id];
 const variants=[
 ['#754229','#211A22','#267A5B','#459C79','#FFF0D7','#243C37','#362A27'],
 ['#B66E44','#40202A','#927D70','#C4AA94','#FFF1CB','#42404A','#F5DBB0'],
 ['#633924','#211E24','#263959','#486587','#F2F6FF','#1D2A40','#282029'],
 ['#AC7555','#362C2B','#555862','#777F88','#F9F6ED','#293244','#632F20'],
 ['#713D2D','#211924','#79364C','#A95868','#FFEDC1','#363342','#33282E'],
 ['#D4A381','#B8B5AC','#344C78','#6383B3','#F9F6ED','#293244','#322C28'],
 ['#A96241','#271D22','#B88837','#D2AC61','#FBF4DE','#253C48','#F6E8D7'],
 basePalette,
 ['#A16C52','#37252F','#71517D','#A478A5','#F9E7D6','#39354C','#322930'],
 ['#A97756','#3B302F','#475F7A','#7893A9','#F2F6FF','#293244','#352A24'],
 ['#D09A76','#56372B','#9A8BC4','#BBA8E1','#FFF0D6','#414564','#F5DBB0'],
 ['#8E5138','#27202B','#AF8155','#CBAB80','#2C303B','#253C48','#46332C']];
 const [skin,hair,suit,lapel,shirt,trouser,shoe]=variants[identity];
 const gold='#FFBF50', iris='#21131A', lip=femme?'#66282C':'#462426', root=new T.Group();
 root.name='crew'+index+'_'+pose;root.userData.identity=identity;
 const add=(p,m,x=0,y=0,z=0)=>{p.add(m);m.position.set(x,y,z);return m};
 const joint=(p,x,y,z)=>add(p,new T.Group(),x,y,z);
 const geom=new Map(), batches=new Map();
 const vertMat=makeCrew.surface||(makeCrew.surface=new T.MeshStandardMaterial({vertexColors:true,roughness:.71,metalness:0,side:T.DoubleSide}));
 const cache=(key,fn)=>geom.get(key)||(geom.set(key,fn()),geom.get(key));
 // Stamp primitives into one indexed, vertex-coloured mesh per articulated part.
 const M=new T.Matrix4(), Q=new T.Quaternion(), E=new T.Euler(), N=new T.Matrix3(), P=new V(), C=new T.Color(), up=new V(0,1,0), D=new V(), S=new V();
 function stamp(p,g,c,x=0,y=0,z=0,a=1,b=1,d=1,rx=0,ry=0,rz=0){
  if(!batches.has(p))batches.set(p,{v:[],n:[],c:[],i:[]});
  const B=batches.get(p), start=B.v.length/3, A=g.attributes, I=g.index;
  M.compose(D.set(x,y,z),rx?.isQuaternion?rx:Q.setFromEuler(E.set(rx,ry,rz)),S.set(a,b,d)); N.getNormalMatrix(M);
  C.set(c);
  for(let k=0;k<A.position.count;k++){
   P.fromBufferAttribute(A.position,k).applyMatrix4(M); B.v.push(P.x,P.y,P.z);
   P.fromBufferAttribute(A.normal,k).applyMatrix3(N).normalize(); B.n.push(P.x,P.y,P.z);
   const l=A.shade?A.shade.getX(k):1; B.c.push(C.r*l,C.g*l,C.b*l);
  }
  if(I)for(let k=0;k<I.count;k++)B.i.push(start+I.getX(k));
  else for(let k=0;k<A.position.count;k++)B.i.push(start+k);
 }
 function oval(p,c,x,y,z,a,b,d,rx=0,ry=0,rz=0,n=12){
  stamp(p,cache('o'+n,()=>new T.SphereGeometry(1,n,Math.max(5,n/2|0))),c,x,y,z,a,b,d,rx,ry,rz);
 }
 function line(p,c,pts,r,steps=8,rad=5){
  const curve=new T.CatmullRomCurve3(pts.map(x=>new V(...x)));
  stamp(p,new T.TubeGeometry(curve,steps,r,rad,false),c);
 }
 function ring(p,c,x,y,z,r,t,rx=0,ry=0,rz=0,ratio=1){
  stamp(p,new T.TorusGeometry(r,t,6,20),c,x,y,z,1,ratio,1,rx,ry,rz);
 }
 function mesh(v,i,s){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(i);
  if(s)g.setAttribute('shade',new T.Float32BufferAttribute(s,1));
  g.computeVertexNormals();return g;
 }
 // Smooth asymmetric rings: Y, lateral radius, depth, offset Z, ambient occlusion.
 function form(p,c,profile,n=20){
  const v=[],i=[],s=[];
  profile.forEach(([y,a,b,z=0,shade=1],j)=>{
   for(let k=0;k<n;k++){
    const phi=tau*k/n;v.push(sin(phi)*a,y,z+b*cos(phi));s.push(shade);
    if(j){const u=(j-1)*n+k,w=(j-1)*n+(k+1)%n;i.push(u,w,u+n,w,w+n,u+n);}
   }
  });stamp(p,mesh(v,i,s),c);
 }
 function section(profile,y){
  let j=1;
  while(j<profile.length-1&&profile[j][0]<y)j++;
  const a=profile[j-1],b=profile[j],t=Math.max(0,Math.min(1,(y-a[0])/(b[0]-a[0])));
  return [1,2,3].map(k=>(a[k]||0)*(1-t)+(b[k]||0)*t);
 }
 function facialHair(isBeard){
  const v=[],i=[],shade=[],n=48,h=15;
  for(let j=0;j<=h;j++)for(let k=0;k<n;k++){
   const r=tau*k/n, a=j/h,front=cos(r);
   const edge=isBeard ? -.177+.145*(1-Math.pow(Math.max(0,front),2)) : -.006+.161*front-.009*cos(r*5)+(femme?.008:0);
   const y=isBeard?(-.235+(edge+.235)*a):(edge+(.272-edge)*a), [x,z,offset]=section(skull,y);
   const lift=(isBeard?.008:.017)+.002*cos(r*17+1.5*a), R=(isBeard?a:1-a);
   v.push((x+lift)*sin(r),y+(isBeard?-1:1)*lift*(1-R),offset+(z+lift)*front);
   shade.push(.83+a*.18+.084*cos(r*17+1.5*a));
   if(j){const u=(j-1)*n+k,w=(j-1)*n+(k+1)%n;i.push(u,w,u+n,w,w+n,u+n)}
  }
  for(let k=1;k<n-1;k++){let a=isBeard?0:n*h;if(isBeard)i.push(a,a+k+1,a+k);else i.push(a,a+k,a+k+1)}
  stamp(head,mesh(v,i,shade),hair);
 }
 const hips=seated?.566:.868;
 const chest=joint(root,0,hips,0),head=joint(chest,0,.701,.022), eyes=joint(head,0,-.004,0);
 const shoulder=femme?.194:.213;
 const fw=femme?1:1.08;
 const tailoring=[[-.066,.01,.01,0,.68],[-.061,.219*fw,.156,0,.75],[-.042,.220*fw,.16,0,.9],[.051,.197*fw,.135],[.155,.176*fw,.125],[.24,.198*fw,.149,.008],[.327,.216*fw,.139,.011],[.383,.219*fw,.121],[.411,.186*fw,.108,0,.88],[.435,.094,.093,0,.72],[.436,.01,.01]];form(chest,suit,tailoring,32);
 form(chest,skin,[[.39,.084,.086,0,.58],[.433,.085,.086,0,.72],[.53,.089,.092,.006,.62],[.59,.095,.09,.014,.56]]);
 oval(chest,trouser,0,-.01,-.01,.199*fw,.092,.143);
 if(formal||id===2){
  // Layered cloth follows the jacket contour, including the notch of each lapel.
  function cloth(c,profile,lift=0,dir=1){
   let v=[],i=[],n=8;
   profile.forEach(([y,left,right],j)=>{
    let [a,b,z]=section(tailoring,y);
    for(let k=0;k<=n;k++){
     let x=(left+(right-left)*k/n)*dir; v.push(x,y,z+b*Math.sqrt(Math.max(0,1-x*x/(a*a)))+lift);
     if(j&&k){const u=j*(n+1)+k;i.push(u-n-2,u-n-1,u,u-n-2,u,u-1)}
    }
   });
   stamp(chest,mesh(v,i),c);
  }
  cloth(shirt,[[.115,-.002,.002],[.155,-.025,.025],[.24,-.064,.064],[.327,-.091,.091],[.383,-.100,.100],[.411,-.095,.095],[.426,-.072,.072]],.008);
  for(const s of [-1,1]){
   cloth(lapel,[[.079,.0,.006],[.155,.014,.068],[.24,.051,.116],[.313,.068,.167],[.343,.075,.128],[.35,.079,.168],[.383,.082,.145],[.411,.089,.124],[.427,.088,.094]],.017,s);
   if(!femme)cloth(shirt,[[.336,.059,.06],[.383,.014,.101],[.397,0,.105],[.413,.042,.089],[.43,.081,.083]],.024,s);
  }
  if(!femme){
   const tie=id===1?'#19B39A':'#B84E42';
   cloth(tie,[[.148,-.001,.001],[.21,-.025,.025],[.24,-.025,.025],[.327,-.017,.017],[.37,-.014,.014]],.02);
   oval(chest,tie,0,.377,.152,.025,.025,.014);
   cloth(shirt,[[.29,.117,.17],[.31,.149,.157]],.013);
  } else{
   line(chest,gold,[[-.08,.428,.104],[-.052,.378,.152],[0,.341,.177],[.052,.378,.152],[.08,.428,.104]],.004,16);
   oval(chest,gold,0,.335,.177,.012,.015,.006);
  }
  for(let m=0;m<2;m++)oval(chest,main?gold:lapel,.018,.080-.083*m,.138,.011,.011,.007);
 }else{
  form(chest,lapel,[[.395,.126,.107],[.419,.121,.106],[.441,.104,.1],[.449,.097,.095]]);
  if(id===4){
   for(const s of [-1,1])line(chest,shirt,[[.075*s,.404,.10],[.062*s,.338,.153],[.075*s,.216,.15]],.006);
   oval(chest,lapel,0,.402,-.082,.21,.115,.135);
  }else for(let m=0;m<3;m++)oval(chest,shirt,0,.366-.043*m,.148+(m>0?.009:0),.007,.007,.007);
 }
 // Head and facial features
 const skull=[[-.235,.007,.009,.042,.72],[-.227,.093,.101,.041,.79],[-.207,.147,.156,.035,.92],[-.169,.199,.196,.022],[-.116,.237,.218,.014],[-.060,.253,.229,.006],[.003,.258,.231,0],[.086,.257,.235,0],[.150,.246,.223],[.202,.216,.204],[.248,.146,.14],[.268,.067,.075],[.272,.004,.004]];form(head,skin,skull,32);
 const beard=[0,2,3,9,11].includes(identity);
 for(const s of [-1,1]){
  oval(head,skin,.25*s,-.05,-.002,.062,.076,.048,0,0,-s*.14);
  oval(head,femme?'#75382C':'#592B22',.273*s,-.047,.036,.026,.041,.015,.12,0,-s*.19);
  if(femme){
   if(main||id===6)ring(head,gold,.282*s,-.141,.04,.042,.008,0,s*.38,0,1.17);
   oval(head,gold,.276*s,-.097,.043,.015,.016,.014);
  }
  const x=s*.110;
  oval(eyes,iris,x,0,.210,.030,.043,.017,0,s*.39,0,16);
  oval(eyes,'#100F17',s*.108,.003,.216,.024,.034,.015,0,s*.40);
  oval(eyes,'#FFFBEA',x-.006,.018,.23-s*0.001,.009,.010,.005,0,s*.28);
  oval(eyes,'#CF9B71',x+.006,-.019,.228-s*.002,.004,.004,.003);
  if(femme)line(eyes,iris,[[s*.088,.026,.222],[s*.115,.039,.209],[s*.139,.036,.197],[s*.154,.047,.188]],.005,8);
  line(head,hair,[[.056*s,.081,.23],[.09*s,.098,.221],[.132*s,.099,.203],[.162*s,.085,.182]],femme?.010:.014,10,6);
  for(const a of [.056,.162])oval(head,hair,a*s,a<.06?.081:.085,a<.06?.23:.182,.010,.010,.008);
 }
 oval(head,skin,0,-.055,.231,.043,.031,.035,0,0,0,16);
 for(const s of [-1,1])oval(head,skin,s*.023,-.065,.237,.026,.017,.019);
 const smile=[],sv=[],si=[];
 for(let k=0;k<=12;k++){
  const q=k/6-1,x=q*.082,y=-.131+.030*q*q,z=.236-.016*q*q;
  smile.push([x,y,z]);sv.push(x,y-.002,z+.009,x,y-.002-(1-q*q)*.017,z+.009);
  const a=k*2;if(k)si.push(a-2,a-1,a,a-1,a+1,a);
 }
 if(beard){
  facialHair(true);
 }
 line(head,lip,smile,.009,16,6);
 if(main||id===2||id===5){
  line(head,lip,smile.map(([x,y,z],k)=>[x,y-.022*(1-(k/6-1)**2),z-.002]),.010,16);
  stamp(head,mesh(sv,si),'#FFF6E4');
 }
 if([2,4,8,9].includes(identity)){
  const frame=id===6?'#D89A44':'#1B2633';
  for(const s of [-1,1]){
   ring(head,frame,s*.113,0,.23,.087,.009,0,s*.26,0,.86);
   line(head,frame,[[s*.196,.016,.209],[s*.234,.029,.151],[s*.276,.015,.00]],.008);
  }
  line(head,frame,[[-.032,.009,.251],[0,.022,.258],[.032,.009,.251]],.008);
 }
 facialHair(false);
 function afro(x,y,z,a,b,d,k){
  const g=new T.SphereGeometry(1,36,24),attr=g.attributes.position,sh=[];
  for(let j=0;j<attr.count;j++){
   const X=attr.getX(j),Y=attr.getY(j),Z=attr.getZ(j),w=.55*sin(X*13+Y*6+k)*cos(Y*12-Z*3)+.36*sin(Z*16+X*3)*cos(X*10+Y*4)+.2*sin(37*Y+X*9)*cos(Z*27+X*8);
   const f=1+.089*w;attr.setXYZ(j,X*f,Y*f,Z*f);sh.push(.94+.26*w);
  }
  g.computeVertexNormals();g.setAttribute('shade',new T.Float32BufferAttribute(sh,1));stamp(head,g,hair,x,y,z,a,b,d);
 }
 if(main){
  oval(head,'#CF8C32',0,.195,-.177,.204,.084,.163,.72);
  afro(.015,.251,-.237,.32,.225,.251,1);
  for(let k=0;k<14;k++){
   const a=tau*k/14;oval(head,hair,.015+cos(a)*.257,.254+sin(a)*.175,-.23+.046*sin(3*a),.083,.078,.091,0,a,0,9);
  }
  for(const s of [-1,1])line(head,hair,[[s*.203,.118,.139],[s*.224,.075,.134],[s*.235,.032,.112],[s*.244,-.01,.082]],.015);
 }else if(id===2){
  for(const s of [-1,1]){
   afro(.218*s,.203,-.104,.158,.163,.168,s);
   for(let k=0;k<4;k++)line(head,hair,[[s*(.145+.025*k),.203,.11],[s*(.237+.012*k),.105,.116-.038*k],[s*(.245+.013*k),-.015,.11-.04*k],[s*(.235+.02*k),-.094+.026*k,.1-.04*k]],.024);
  }
 }else if(id===4){
  afro(0,.092,-.116,.365,.318,.29,4);
  for(let k=0;k<13;k++){
   const a=k/12*PI;oval(head,hair,.302*cos(a),.03+.242*sin(a),.092-.014*sin(k),.061,.064,.074);
  }
 }else if(id===6){
  for(let k=0;k<18;k++){
   const a=.91+k*(tau-1.82)/17, x=.270*sin(a),z=.246*cos(a),y=-.365-.04*sin(5*a);
   line(head,hair,[[x*.42,.235,z*.42],[x*.9,.15,z*.96],[x*1.05,-.025,z],[x*1.08,y*.69,z-.039],[x*1.01,y,z-.064]],.028,10,6);
   if(k%4===1)oval(head,gold,x*1.022,y+.017,z-.06,.03,.019,.030);
  }
 }else if(id===1){
  afro(0,.195,-.045,.276,.129,.234,2);
 }else if(id===5){
  for(let k=0;k<15;k++){
   const a=tau*k/15;oval(head,hair,.185*sin(a),.196+.029*sin(3*a),.153*cos(a),.088,.098,.086,0,a,.24);
  }
 }
 // Lower body. Rotating about the hip keeps the planted leg attached.
 const legs=[],arms=[];
 function limb(p,c,rad,ratio=1){
  const g=joint(p,0,0,0);
  form(g,c,[[0,.01,.01],[.025,.70*rad,.7*rad],[.103,rad,rad],[.35,rad,rad],[.80,rad*ratio,rad*ratio],[.953,rad*ratio*.91,rad*ratio*.91],[1,.24*rad,.24*rad]],12);
  return g;
 }
 function between(g,a,b){
  D.subVectors(b,a);g.position.copy(a);g.scale.y=Math.max(.001,D.length());g.quaternion.setFromUnitVectors(up,D.normalize());
 }
 for(const s of [-1,1]){
  const x=s*.108, thigh=joint(root,x,hips,0), shin=joint(thigh,0,-.386,0), foot=joint(shin,0,-.392,0);
  const upperLeg=limb(thigh,trouser,.097,.89),lowerLeg=limb(shin,trouser,.082,.76);
  between(upperLeg,new V(0,.058,0),new V(0,-.436,0));
  between(lowerLeg,new V(0,.041,0),new V(0,-.375,0));
  oval(shin,trouser,0,0,0,.083,.084,.085);
  oval(shin,formal?trouser:shirt,0,-.35,0,.057,.055,.062);
  oval(foot,shoe,0,-.021,.054,.084,.067,.153);
  oval(foot,formal?'#211D27':'#C4B69E',0,-.064,.058,.085,.026,.155);
  if(!formal)for(let k=0;k<3;k++)oval(foot,shirt,0,.035-k*.004,.044+.024*k,.049,.008,.007);
  legs.push({s,thigh,shin,foot});
  const upper=limb(root,suit,.078,.92), fore=limb(root,suit,.071,.74), palm=joint(root,0,0,0);
  oval(upper,suit,0,.105,0,.078,.31,.078);
  oval(fore,suit,0,.055,0,.071,.245,.071);
  form(fore,formal?shirt:lapel,[[.832,.055,.055],[.84,.057,.057],[.938,.056,.056],[.947,.052,.052]],12);
  if(s===-1){
   form(fore,main?gold:'#1A2B35',[[.79,.061,.061],[.85,.061,.061]],12);
   oval(fore,main?gold:'#111921',0,.822,.055,.033,.073,.013);
  }
  oval(palm,skin,0,0,.028,.056,.04,.074);oval(palm,skin,0,.004,-.008,.046,.039,.042);
  oval(palm,skin,-s*.041,.005,.018,.024,.024,.047,0,.55*s);
  arms.push({s,upper,fore,palm,a:new V(),e:new V(),w:new V()});
 }
 for(const [p,b] of batches){
  const g=new T.BufferGeometry();
  for(const [name,key] of [['position','v'],['normal','n'],['color','c']])g.setAttribute(name,new T.Float32BufferAttribute(b[key],3));
  g.setIndex(b.i);g.computeBoundingSphere();
  const m=new T.Mesh(g,vertMat);m.castShadow=m.receiveShadow=true;p.add(m);
 }
 batches.clear();geom.clear();
 const phase=id*1.736;
 root.userData.act=function(t,excited=false){
  const u=t+phase, step=t*5.5+phase, k=excited?1:0, talk=pose==='talk',
   breathe=.008*sin(2.22*u), rise=walking?-.012-.047*sin(step)**2:0,
   nod=sin(u*2.25),lift=k*(.76+.24*sin(t*4.15));
  chest.position.y=hips+breathe+rise;
  chest.rotation.x=seated?(talk?.034:.105)+.012*sin(2.2*u):.018;
  chest.rotation.y=walking?.085*sin(step):.045*sin(u*1.1);
  head.rotation.x=(pose==='type'?.094:0)+.032*nod+(talk?.054*sin(4*u):0)-.047*lift;
  head.rotation.y=.103*sin(u*1.25)+.035*sin(2.73*u)+(talk?.11*sin(1.91*u):0);
  head.rotation.z=.032*sin(1.33*u)+.032*lift;
  const cycle=3.1+id*.143, blink=((u+1.63)%cycle+cycle)%cycle;
  eyes.scale.y=1-.948*Math.max(0,1-Math.abs(blink-.090)/.089);
  for(const {s,thigh,shin,foot} of legs){
   thigh.position.y=hips+rise;
   if(walking){
    // Solve both joint angles from a planted ankle and a lifted return arc.
    const u=sin(step)*s,air=Math.max(0,cos(step)*s),z=.260*u;
    const h=hips+rise-.090-.122*air*air, len=Math.hypot(h,z);
    const knee=Math.acos(Math.max(-1,Math.min(1,(len*len-.386**2-.392**2)/(2*.386*.392))));
    thigh.rotation.x=-Math.atan2(z,h)-Math.atan2(.392*sin(knee),.386+.392*cos(knee));
    shin.rotation.x=knee;
    foot.rotation.x=-thigh.rotation.x-knee-.22*air*air*u;
   }else{
    thigh.rotation.x=seated?-1.349:-.025;
    shin.rotation.x=seated?1.243:.053;
    foot.rotation.x=seated?.106:-.028;
   }
   foot.rotation.y=.09*s;
  }
  for(const {s,upper,fore,palm,a,e,w} of arms){
   const gl=sin(3.32*u+s),r=sin(step)*s,handBeat=.012*(.5+.5*sin(t*15.3+3*s+phase)),lively=(s===-1||talk)?lift:0;
   a.set(s*shoulder,chest.position.y+.365,(seated?.044:.005)-s*chest.rotation.y*.18);
   if(seated){
    const g=talk?(s===1?.60+.35*gl:.20+.17*gl):0, b=Math.min(1,lively+g);
    e.set(s*(.298+.025*gl),.79+.056*b,.186+.031*gl);
    w.set(s*(.148+.025*gl+.10*b),.822+(talk?.009:handBeat)+.222*b,.494+.017*sin(4.32*u+s)-.094*b);
    palm.rotation.set(-.84*b+.090,.15*-s,s*(talk?.3+.71*b:.14));
   }else if(walking){
    e.set(s*.256,1.005+rise,.018-.126*r);
    w.set(s*.245,.786+rise+.080*r*r,.104-.25*r);
    palm.rotation.set(1.28+.41*r,.13*s,s*1.1);
   }else{
    const b=lively, handRest=s===1&&main;
    e.set(s*(handRest?.31:.261)+s*.095*b,1.016+.14*b,-.019+.104*b);
    w.set(s*((handRest?.167:.22)+.155*b), (handRest?.97:.790)+.012*gl+(handRest?.33:.608)*b,(handRest?.145:.113)+.009*gl+.146*b);
    palm.rotation.set((handRest?.16:1.20)-2.27*b,handRest?-1.03:.06*s,s*(.95-.96*b));
   }
   between(upper,a,e);between(fore,e,w);palm.position.copy(w);
  }
 };
 root.userData.act(0);
 return root;
}

// All scenery is built in metres. +Y is up, and +Z looks out of the open facade.
export function createWorld(cnv, initial={}){
const T=THREE, PI=Math.PI, tau=2*PI, V=(...x)=>new T.Vector3(...x);
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t,smooth=x=>x*x*(3-2*x),smoother=x=>x*x*x*(10-15*x+6*x*x),step=(a,b,t)=>clamp((t-a)/(b-a)),rng=i=>{let u=Math.sin(i*101.58+3.77)*41347.935;return u-Math.floor(u)};
const C={company:String(initial.company||'Startup Manager')},scene=new T.Scene(),room=new T.Group(),actors=[],clockwork=[];
let brandTexture,opts={...initial},profile=campusProfile(initial),district=districtProfile(initial.location),cityKey='',evolution=null,dataWallTexture=null,dataWallKey='',ambient;
function place(p,m,x=0,y=0,z=0,yaw=0){p.add(m);m.position.set(x,y,z);m.rotation.y=yaw;return m}
function group(p,...a){return place(p,new T.Group(),...a)}
const materials=new Map();
function mat(c){if(typeof c==='object')return c;if(!materials.has(c))materials.set(c,new T.MeshStandardMaterial({color:c,roughness:.72}));return materials.get(c)}
function obj(p,g,c,x,y,z,rot=0){const m=new T.Mesh(g,mat(c));return place(p,m,x,y,z,rot)}
function box(p,c,x,y,z,w,h,d,r=0,rot=0){return obj(p,r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d),c,x,y,z,rot)}
function tube(p,c,x,y,z,r,h,r2=r,n=20){return obj(p,new T.CylinderGeometry(r,r2,h,n),c,x,y,z)}
function ball(p,c,x,y,z,w,h=w,d=w){let b=obj(p,new T.SphereGeometry(1,14,10),c,x,y,z);b.scale.set(w,h,d);return b}
function bitmap(w,h,fn){let c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}
function print(p,x,y,z,w,h,t,flat=false,lit=false){let m=lit?new T.MeshBasicMaterial({map:t,transparent:true}):new T.MeshStandardMaterial({map:t,roughness:.86});let a=obj(p,new T.PlaneGeometry(w,h),m,x,y,z);if(flat)a.rotation.x=-PI/2;return a}
function floorTex(){return bitmap(2048,1356,(ctx,w,h)=>{
 const colors=['#d4a270','#d9ad7f','#e5bd8c','#e4b681','#cc9769','#ddae7b','#e0b17e','#dbab73','#d1a076'];
 ctx.fillStyle='#93684d';ctx.fillRect(0,0,w,h);let n=2;
 for(let j=0;j<42;j++){let y=j*h/42;for(let x=-310*rng(++n);x<w;){
 const width=220+170*rng(++n);ctx.fillStyle=colors[Math.floor(rng(++n)*colors.length)];ctx.fillRect(x+.5,y+.6,width-.85,h/42-1);
 ctx.lineWidth=.6;
 for(let k=0;k<18;k++){ctx.beginPath();const v=y+1+rng(++n)*(h/42-2);ctx.moveTo(x,v);ctx.bezierCurveTo(x+width*.48,v+rng(++n)*6-3,x+width*.6,v+rng(++n)*4-2,x+width,v);ctx.strokeStyle=(k%3?'rgba(87,46,21,.105)':'rgba(255,245,195,.26)');ctx.stroke()}x+=width}}})}
function rug(x,z,w,d,col,edge,kind){
 const tex=bitmap(1024,768,(c,u,v)=>{c.fillStyle=col;c.fillRect(0,0,u,v);c.strokeStyle=edge;c.lineWidth=5;c.strokeRect(22,22,u-44,v-44);c.lineWidth=2;c.strokeRect(34,34,u-68,v-68);
 c.save();c.beginPath();c.rect(41,41,u-82,v-82);c.clip();c.globalAlpha=.46;
 if(kind===0){for(let k=0;k<44;k++){c.beginPath();c.arc(20,640,86+k*14,-1.8,.5);c.strokeStyle=k%6<3?'#f7d796':'#a75926';c.lineWidth=7;c.stroke()}c.fillStyle='#e59048';c.beginPath();c.arc(820,140,127,0,tau);c.fill()}
 else{for(let i=0;i<46;i++){c.beginPath();c.moveTo(i*42-640,0);c.lineTo(i*42-25,768);c.strokeStyle=edge;c.lineWidth=2;c.stroke()}}
 c.restore();for(let k=0;k<45000;k++){c.fillStyle=k%2?'#ffffff20':'#00000019';c.fillRect(rng(k)*u,rng(k+331)*v,1.6,1.6)}});
 box(room,col,x,.009,z,w,.019,d,.009);print(room,x,.0191,z,w-.01,d-.01,tex,true);
}
const metal=0x183440,oak=0xba7745,trim=0xf0e8d5,teal=0x075454,brass=0xe8af59,ash=0x9e603b;
const emit=c=>new T.MeshBasicMaterial({color:c});
function paintBrand(c){
 c.clearRect(0,0,1024,256);c.fillStyle='#fffce8';c.font='700 164px system-ui,sans-serif';
 c.fillText(C.company.slice(0,35),266,181,720);c.fillStyle='#c1fa60';
 c.save();c.translate(28,42);c.scale(6.8,6.8);c.beginPath();
 for(const [x,y,base] of [[3,14,0],[13,8,8],[23,1,16]]){
  c.moveTo(x,y);c.lineTo(x+6,y);c.lineTo(base+6,24);c.lineTo(base,24);c.closePath()
 }
 c.fill();c.restore()
}
function officeShell(){
 scene.add(room);
 // Penthouse slab, mullions and spandrel bands on the floors below
 box(room,metal,0,-3.45,0,12.83,6.35,8.43);box(room,0x426374,0,-3.42,0,12.91,6.09,8.48);
 for(let n=0;n<2;n++){let y=-.62-n*2.92;box(room,0x0d2831,0,y,0,13.08,.35,8.62);box(room,0xc5cabe,0,y+.15,0,13.12,.065,8.7);
 for(let i=0;i<=20;i++)box(room,0x253b44,-6.44+i*.644,y-1.53,4.26,.055,2.85,.1);
 for(let i=0;i<=13;i++)box(room,0x273e45,6.455,y-1.53,4.21-i*.648,.085,2.85,.055)}
 box(room,0x19343b,0,-.20,0,13.16,.385,8.75,.055);box(room,oak,0,-.075,0,13.12,.125,8.72,.026);box(room,brass,0,-.128,0,13.14,.025,8.74);
 print(room,0,0,0,13.04,8.64,floorTex(),true);
 const glass=new T.MeshBasicMaterial({color:0xaddfdf,transparent:true,opacity:.12,depthWrite:false,side:T.DoubleSide});
 function windows(p,w,n){
 box(p,0xece5d5,0,.21,0,w,.42,.18);box(p,metal,0,.44,0,w,.055,.21);box(p,metal,0,3.30,0,w+.08,.12,.18);
 box(p,0xdca864,0,3.382,0,w+.09,.048,.194);
 for(let i=0;i<=n;i++){let x=-w/2+w*i/n;box(p,metal,x,1.86,0,.071,2.9,.124);if(i<n)box(p,glass,x+w/n/2,1.84,0,w/n-.062,2.78,.011)}
 box(p,metal,0,2.83,0,w,.046,.11);
 }
 windows(group(room,0,0,-4.26),13,10);windows(group(room,-6.46,0,0,PI/2),8.55,7);
 // Ribbed casing, backlit identity and window planters
 const panel=group(room,-3.17,0,-4.13);box(panel,0x173f40,0,1.68,0,4.1,3.36,.21,.03);
 for(let i=0;i<35;i++){let x=-1.99+i*.117;box(panel,i%3?0x135652:0x1b5f57,x,1.7,.113,.078,3.26,.033)}
 box(panel,0x123d3e,0,2.12,.147,3.6,1.02,.053,.025);
 const txt=brandTexture=bitmap(1024,256,(c)=>paintBrand(c));
 print(panel,0,2.125,.177,3.44,.86,txt,false,true);
 for(let i of [-1,1]){box(panel,brass,i*1.95,1.7,.14,.035,3.27,.04);box(panel,emit(0xffdf99),i*1.9,1.7,.14,.023,3.26,.04)}
 box(panel,0x204b44,0,.31,.38,4.2,.62,.52,.07);box(panel,0x573b29,0,.635,.36,4.02,.04,.44);
 for(let i=0;i<100;i++){let a=ball(panel,[0x3f9744,0x86bd45,0x478631,0x146950][i%4],rng(i)*3.87-1.93,.70+rng(83+i)*.13,.28+rng(i-9)*.24,.065,.13+rng(6+i)*.18,.055);a.rotation.z=rng(i+104)*1.35-.68}
 // Interior acoustic divider, framed glass and an entrance
 const partition=group(room,.50,0,-2.08,PI/2);
 box(partition,metal,0,.044,0,4.32,.087,.085);box(partition,metal,0,2.72,0,4.32,.093,.097);
 for(let j of [-2.12,-.74,.64,2.12])box(partition,metal,j,1.367,0,.052,2.71,.061);
 box(partition,glass,0,1.37,0,4.22,2.62,.018);
 for(let j=0;j<3;j++)box(partition,0xb8e1d7,0,1.12+j*.067,0,4.2,.02,.023);
 for(let j=0;j<8;j++)box(partition,oak,1.25+j*.121,1.36,0,.063,2.72,.15,.012);
 // Industrial ceiling lights hanging from crossrails over workstations
 for(let xx of [-4.33,-2.11]){for(let x of [-.57,.57])tube(room,metal,xx+x,2.98,-1.25,.012,.62,.012,6);
 box(room,metal,xx,2.655,-1.25,1.62,.092,.122,.028);box(room,emit(0xffedbc),xx,2.609,-1.25,1.53,.025,.107,.01)}
 // thin bridging rail
 box(room,metal,-3.22,3.29,-1.25,4.08,.046,.07);
 for(let x of [-5.23,-1.105])box(room,metal,x,3.288,-2.76,.072,.06,3.12);
}
function setDress(){
 const F=typeof furnishings==='function'?furnishings():new Proxy({},{get:()=>()=>new T.Group()});
 function asset(n,i,...p){return place(room,F[n](i),...p)}
 function person(i,pose,x,z,yaw){
 let a=typeof makeCrew==='function'?makeCrew(i,pose):new T.Group();place(scene,a,x,.015,z,yaw);if(!a.userData.act)a.userData.act=()=>{};actors.push(a);return a}
 function sit(i,pose,x,z,yaw){asset('chair',i,x,.017,z,yaw);return person(i,pose,x,z,yaw)}
 rug(-3.29,-1.24,4.85,3.56,'#597b7b','#82a59e',1);
 for(let j=0;j<2;j++)for(let k=0;k<2;k++){
 const sign=k===0?-1:1,x=-4.36+j*2.13,z=-1.24+sign*.466;asset('desk',j+k*2,x,.018,z,k?0:PI);sit([1,2,3,4][j+k*2],'type',x,z+sign*.687,k?PI:0)}
 asset('bookcase',0,-6.19,.00,-1.26,PI/2);
 asset('plant',0,-5.94,0,-3.64);asset('plant',1,-.4,0,-3.58);
 // Lounge, sideboard, and fluted coffee counter
 rug(-3.975,2.46,4.4,3.03,'#f1d5aa','#bd7945',0);
 asset('sofa',0,-5.43,.025,2.35,PI/2);asset('coffee',0,-3.89,.02,2.28,PI/2);
 asset('plant',1,-5.95,0,3.82);asset('plant',2,-5.9,0,.66);
 const art=group(room,-6.32,0,2.2,PI/2);box(art,0x885031,0,1.91,0,2.63,2.2,.09,.045);box(art,trim,0,1.91,.046,2.5,2.08,.03);
 const mural=bitmap(768,606,(c,w,h)=>{c.fillStyle='#f5ddb2';c.fillRect(0,0,w,h);c.fillStyle='#f6a432';c.beginPath();c.arc(492,203,139,0,tau);c.fill();for(let k=0;k<4;k++){c.beginPath();c.moveTo(0,140+k*120);c.bezierCurveTo(280,80+k*100,305,570-k*26,768,220+k*85);c.lineTo(768,606);c.lineTo(0,606);c.fillStyle=['#ce5231','#e69351','#00776d','#123d41'][k];c.fill()}for(let i=0;i<13;i++){c.beginPath();c.arc(8,225,98+i*11,0,1.6);c.lineWidth=3;c.strokeStyle='#f8ebc4';c.stroke()}});
 print(art,0,1.91,.065,2.35,1.91,mural);
 // A second, cooler textile defines the deal room
 rug(3.51,-1.71,5.16,4.12,'#366466','#739995',1);
 asset('table',0,3.48,.02,-1.72);
 for(let j=0;j<3;j++){sit([5,6,2][j],'talk',2.19+j*1.3,-2.735,0);if(j!==1)sit([3,1,4][j],'talk',2.19+j*1.3,-.705,PI)}
 asset('plant',3,5.97,0,-3.61);asset('plant',1,1.05,0,-3.67);
 for(let j=0;j<3;j++)asset('pendant',j,2.22+1.28*j,3.3,-1.74);
 box(room,metal,3.5,3.3,-1.74,3.25,.045,.074);for(let x of [1.9,5.1])box(room,metal,x,3.3,-3,.055,.042,2.52);
 // Post-it project board on castors
 let board=group(room,.88,0,1.18,-.37);
 for(let k of [-1,1]){box(board,metal,k*.797,.977,0,.042,1.83,.039);box(board,metal,k*.797,.091,0,.06,.055,.59);for(let i of [-1,1])ball(board,metal,k*.797,.052,i*.23,.05)}
 box(board,0x435657,0,1.32,0,1.88,1.18,.075,.03);box(board,0xfaf7e9,0,1.32,.044,1.823,1.13,.02,.01);
 for(let j=0;j<4;j++){box(board,0xaacac4,-.64+j*.43,1.72,.059,.33,.033,.006);
 for(let k=0;k<3;k++){if((j*3+k)%7===1)continue;let a=box(board,[0xf6bf4a,0xe67d5c,0x5cbba5,0xf6c23e][j],-.68+j*.434,1.535-k*.263,.071,.26,.193,.009);a.rotation.z=rng(5+j*8+k)*.18-.09}}
 let b=group(room,3.93,0,3.385);
 box(b,0x184c48,0,.486,0,3.76,.933,.91,.06);box(b,0xefcf9e,0,.974,0,3.89,.114,1.003,.05);
 for(let j=0;j<42;j++)box(b,0x246358,-1.80+j*.088,.50,.457,.047,.8,.039,.008);
 box(b,brass,0,.095,.438,3.69,.04,.04);
 for(let x of [-1.19,-.36,.47]){tube(b,0x192e30,x,.356,-.808,.041,.59);tube(b,0x253c3e,x,.042,-.808,.204,.065);tube(b,0xca7440,x,.679,-.808,.255,.12);tube(b,0xf4b964,x,.745,-.808,.237,.026)}
 // Espresso maker, chrome spouts, reservoir, mugs, fruit
 box(b,0x273a40,1.23,1.379,.032,.81,.68,.578,.075);box(b,0xcbc8ae,1.23,1.484,-.212,.75,.293,.24,.03);box(b,metal,1.23,1.129,-.204,.774,.08,.4,.019);
 for(let i=0;i<3;i++){let x=1.044+i*.18;ball(b,i===0?0x83ec9d:0xffad53,x,1.53,-.342,.035);tube(b,metal,x,1.34,-.281,.029,.127)}
 for(let i=0;i<4;i++){let x=.045+i*.20;tube(b,i%2?trim:0xc46536,x,1.121,.06,.081,.175,.063);tube(b,0x6f4931,x,1.211,.06,.066,.004)}
 tube(b,0xf2e1cb,-.923,1.093,0,.30,.12,.18);for(let i=0;i<9;i++)ball(b,[0xf5a119,0xec6525,0x92af3e][i%3],-.92+Math.sin(i*2.48)*.17,1.18+(i>5?.1:0),Math.cos(i*2.48)*.15,.097);
 asset('plant',2,6.10,0,1.80);
 const lead=person(0,'stand',-1.285,2.39,.26);lead.userData.lead=true;
 const runner=person(5,'walk',-.64,-2,0);runner.userData.runner=true;
 return {lead,runner};
}

// Opaque surfaces are packed by shader. The moving joints keep separate transforms.
function pack(source){
 let groups=new Map();source.updateMatrixWorld(true);
 source.traverse(m=>{
 if(!m.isMesh)return;let a=m.material;
 if(a.map||a.transparent){m.castShadow=false;m.receiveShadow=true;return}
 const k=a.isMeshBasicMaterial?'ink':a.emissiveIntensity>0&&a.emissive.getHex()?'lit':a.metalness>.14?'alloy':'base';
 if(!groups.has(k))groups.set(k,[]);groups.get(k).push(m)});
 for(const [k,ms] of groups){let nv=0,ni=0;
 for(const m of ms){const g=m.geometry;nv+=g.attributes.position.count;ni+=g.index?g.index.count:g.attributes.position.count}
 const pos=new Float32Array(nv*3),norm=new Float32Array(nv*3),colors=new Float32Array(nv*3),idx=new Uint32Array(ni);
 let a=0,b=0;const tv=V(),nm=new T.Matrix3();
 for(const m of ms){
 const g=m.geometry,p=g.attributes.position,n=g.attributes.normal,col=m.material.color;nm.getNormalMatrix(m.matrixWorld);
 for(let j=0;j<p.count;j++){let q=(a+j)*3;tv.fromBufferAttribute(p,j).applyMatrix4(m.matrixWorld).toArray(pos,q);tv.fromBufferAttribute(n,j).applyNormalMatrix(nm).toArray(norm,q);col.toArray(colors,q)}
 if(g.index){for(const i of g.index.array)idx[b++]=i+a}else for(let j=0;j<p.count;j++)idx[b++]=j+a;
 a+=p.count;m.removeFromParent()}
 let g=new T.BufferGeometry();for(let [key,arr] of [['position',pos],['normal',norm],['color',colors]])g.setAttribute(key,new T.BufferAttribute(arr,3));g.setIndex(new T.BufferAttribute(idx,1));
 let m=new T.Mesh(g,k==='ink'||k==='lit'?new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}):new T.MeshStandardMaterial({vertexColors:true,roughness:k==='base'?.77:.39,metalness:k==='base'?0:.22,side:T.DoubleSide}));
 m.castShadow=k!=='ink'&&k!=='lit';m.receiveShadow=true;source.add(m)
 }}

// Earned changes to the physical world: prebuilt, batched geometry, no external assets.
function buildEvolution(){
 const floors=[],modules={},extraSlots=[];
 for(let i=0;i<6;i++){
  const g=group(scene),y=-6.5-i*2.92;
  box(g,0x16343d,0,y-1.46,0,12.9,2.92,8.45);
  box(g,0x8baba9,0,y-.14,0,13.13,.22,8.72);
  box(g,0x284e5a,0,y-1.52,4.24,12.8,2.58,.09);
  box(g,0x284e5a,6.43,y-1.52,0,.09,2.58,8.45);
  for(let j=0;j<20;j++){
   const x=-6.12+j*.64,lit=(j+i*3)%7<3;
   box(g,lit?0x95b8af:0x345c69,x,y-1.56,4.302,.57,2.29,.025);
   box(g,0x17343d,x-.30,y-1.56,4.33,.045,2.5,.045);
   if(lit)box(g,0xd5cc98,x,y-.58,4.34,.35,.055,.025);
  }
  for(let j=0;j<13;j++){
   const z=-3.91+j*.64;
   box(g,(j+i)%5===0?0xa0b4a1:0x375d6a,6.49,y-1.56,z,.025,2.29,.57);
   box(g,0x183740,6.53,y-1.56,z-.30,.045,2.5,.045);
  }
  box(g,0x1d414a,0,y-2.79,0,13.12,.16,8.7);
  pack(g);g.visible=false;floors.push(g);
 }
 const annex=group(scene);
 box(annex,0x16343b,8.63,-.24,.35,4.35,.43,6.2,.03);
 box(annex,0xe2b98a,8.63,-.025,.35,4.28,.11,6.06,.02);
 box(annex,0x20434a,8.63,-.68,.35,4.12,.40,5.88);
 for(const z of [-2.59,3.28]){
  box(annex,0x193b44,8.72,1.03,z,4.22,.065,.075);
  for(let i=0;i<6;i++)box(annex,0x234d52,6.72+i*.80,.49,z,.06,1.08,.06);
 }
 box(annex,0x193b44,10.77,1.03,.35,.075,.065,5.87);
 for(let i=0;i<8;i++)box(annex,0x234d52,10.77,.49,-2.49+i*.81,.06,1.08,.06);
 const glass=new T.MeshBasicMaterial({color:0xa2d8db,transparent:true,opacity:.19,depthWrite:false,side:T.DoubleSide});
 box(annex,glass,8.73,.54,-2.59,4.08,.87,.023);box(annex,glass,8.73,.54,3.28,4.08,.87,.023);box(annex,glass,10.77,.54,.35,.023,.87,5.78);
 for(let j=0;j<4;j++){
  const x=7.63+(j%2)*1.82,z=-1.45+Math.floor(j/2)*2.35;
  box(annex,0x405d5c,x,.68,z,1.46,.11,.75,.045);box(annex,0xb89b77,x,.75,z,1.47,.06,.77,.02);
  for(const sx of [-.58,.58])box(annex,0x29464b,x+sx,.34,z,.055,.68,.055);
  box(annex,0x20353d,x,.89,z-.12,.38,.24,.035,.025);box(annex,0x92c5b7,x,.89,z-.094,.33,.185,.01);
  tube(annex,0x233b43,x,.27,z+.74,.17,.06);tube(annex,0x35555a,x,.36,z+.74,.035,.31);
  box(annex,0x27646a,x,.49,z+.74,.37,.12,.38,.035);box(annex,0x27646a,x,.77,z+1.01,.37,.43,.07,.035);
  const person=makeCrew(j+4,'type');place(scene,person,x,.015,z+.74,PI);
  person.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});
  extraSlots.push(actors.length);actors.push(person);person.visible=false;
 }
 for(const x of [7.04,10.16])for(const z of [-2.13,2.86]){
  box(annex,0x285d54,x,.32,z,.37,.64,.37,.025);
  for(let i=0;i<8;i++){const b=ball(annex,i%2?0x579c59:0x89b957,x+rng(i+3)*.28-.14,.75+rng(i+8)*.32,z+rng(i+7)*.25-.125,.075,.17,.055);b.rotation.z=rng(i+5)-.5}
 }
 for(let i=0;i<2;i++){const b=box(annex,0x244a50,7.85,-1.1,-1.7+i*3.8,3.12,.16,.16);b.rotation.z=.57}
 pack(annex);annex.visible=false;
 const engineering=modules.engineering=group(scene);
 for(let j=0;j<2;j++){
  const z=-3.72+j*.68;box(engineering,0x193039,-5.83,1.04,z,.64,2.08,.60,.03);
  for(let k=0;k<7;k++){box(engineering,0x41636b,-5.475,.25+k*.23,z,.018,.18,.52);box(engineering,k%3?0x98db92:0x67b6d5,-5.455,.25+k*.23,z+.15,.018,.045,.09)}
 }
 const sales=modules.sales=group(scene);
 for(let j=0;j<3;j++){
  const x=2.08+j*1.27;box(sales,0x17373e,x,1.38,-3.92,1.06,.24,.105,.025);
  for(let k=0;k<4;k++)box(sales,0xa4d7b9,x-.37+k*.23,1.38,-3.855,.13,.035+(k%3)*.04,.015);
 }
 const operations=modules.operations=group(scene);
 box(operations,0x244a50,6.08,1.33,2.21,.34,2.66,.78,.04);
 for(let j=0;j<5;j++){box(operations,0xadc2b8,5.88,.34+j*.43,2.21,.02,.31,.64,.02);box(operations,0x74be96,5.862,.34+j*.43,2.43,.02,.04,.09)}
 const boardroom=modules.boardroom=group(scene);
 for(const x of [1.52,5.42]){box(boardroom,0x28665c,x,2.22,-4.08,.12,1.12,.08);box(boardroom,0xdfc68c,x,2.22,-4.02,.035,1.02,.025)}
 for(const g of Object.values(modules)){pack(g);g.visible=false}
 const screen=group(scene);box(screen,0x132f36,3.48,2.18,-4.09,3.26,1.15,.12,.035);
 dataWallTexture=bitmap(1024,330,c=>paintDataWall(c));print(screen,3.48,2.18,-4.005,3.1,1.0,dataWallTexture,false,true);
 return {floors,annex,modules,extraSlots};
}
function paintDataWall(c){
 const m=opts.metrics||{},fmt=n=>Number.isFinite(Number(n))?Math.round(Number(n)).toLocaleString('en-US'):'—';
 const bg=c.createLinearGradient(0,0,1024,330);bg.addColorStop(0,'#0c252c');bg.addColorStop(1,'#18504d');
 c.fillStyle=bg;c.fillRect(0,0,1024,330);c.fillStyle='#c9ff64';c.font='700 29px system-ui,sans-serif';c.fillText('LIVE COMPANY SIGNALS',43,52);
 const items=[['MONTHLY REVENUE',m.revenue==null?'—':'$'+fmt(m.revenue)],['AVAILABLE CASH',m.cash==null?'—':'$'+fmt(m.cash)],['YOUR PEOPLE',fmt(opts.employees??opts.staff?.length)]];
 for(let i=0;i<3;i++){const x=43+i*330;c.fillStyle='#9ec8c1';c.font='600 22px system-ui,sans-serif';c.fillText(items[i][0],x,112);
  c.fillStyle='#f5f9f0';c.font='700 44px system-ui,sans-serif';c.fillText(items[i][1],x,174,300);
  c.fillStyle='#284b4c';c.fillRect(x,225,285,10);
  c.fillStyle='#c9ff64';c.fillRect(x,225,Math.min(285,Math.max(4,i===2?(Number(opts.employees)||0)*4:i===1?Math.max(0,Number(m.cash)||0)/10000:Math.max(0,Number(m.revenue)||0)/1000)),10);
 }
 c.fillStyle='#9fc5bc';c.font='500 22px system-ui,sans-serif';c.fillText('STARTUP MANAGER  •  '+String(C.company).slice(0,40),43,290,900);
}
function buildDistrict(p){
 if(p.name==='Lagos')return waterfront();
 const world=new T.Group(),fixed=new T.Group(),traffic=new T.Group();world.add(fixed,traffic);world.name=p.name+' stylized district';
 const random=i=>rng(i+p.seed*198);
 box(fixed,p.ground,0,-.42,0,185,.72,185);
 if(p.water){box(fixed,0x579aa9,0,-.03,-52,185,.05,63);for(let i=0;i<70;i++)box(fixed,0x8ac1c5,random(i)*100-50,.006,-25-random(i+90)*50,.4+random(i+180)*3,.008,.05)}
 for(const z of [-8,10,28,-27]){
  if(p.water&&z<-10)continue;
  box(fixed,0x455762,0,.01,z,150,.035,4.7);for(let i=-22;i<=22;i++)box(fixed,0xe0d5b0,i*3.4,.035,z,1.55,.01,.04);
 }
 for(const x of [-10,12,30,-29]){
  box(fixed,0x455762,x,.025,p.water?24:0,4.7,.035,p.water?69:143);
  for(let i=-8;i<24;i++){const z=i*3.4;if(p.water&&z<-8)continue;box(fixed,0xe0d5b0,x,.049,z,.045,.01,1.5)}
 }
 function tower(x,z,w,d,h,i){
  const col=p.palette[i%p.palette.length],glass=p.palette[(i+1)%p.palette.length];box(fixed,col,x,h/2,z,w,h,d);
  const n=Math.max(2,Math.min(12,Math.round(h/1.35)));
  for(let j=0;j<n;j++){const y=(j+.62)*h/n;box(fixed,glass,x,y,z+d/2+.015,w*.86,Math.min(.62,h/n*.56),.035);box(fixed,glass,x+w/2+.015,y,z,.035,Math.min(.62,h/n*.56),d*.84);}
  box(fixed,0xd2cbbc,x,h+.08,z,w+.12,.16,d+.12);
  if(i%4===0){box(fixed,col,x,h+.65,z,w*.5,1.2,d*.5);tube(fixed,0x78918f,x,h+1.6,z,.04,1.5)}
 }
 for(let j=0;j<5;j++)for(let k=0;k<5;k++){
  const x=-43+j*20.5,z=-35+k*19.4;if(Math.abs(x)<12&&Math.abs(z)<12||p.water&&z<-10)continue;
  const i=j*5+k,h=(3.8+random(i+250)**1.15*17)*p.height;
  tower(x+random(i+10)*2.1,z+random(i+20)*2.3,5+random(i+30)*5,5+random(i+40)*5,h,i);
 }
 if(p.water)for(let i=0;i<12;i++)tower(-52+i*9.5,-72+random(i+110)*4,4+random(i+50)*5,5+random(i+60)*4,(7+random(i+70)*14)*p.height,i+40);
 for(let i=0;i<18;i++){const x=-15+i*2.3,z=i%2===0?-4.98:6.95;if(Math.abs(x)<7)continue;tube(fixed,0x746752,x,.8,z,.10,1.6,.12,7);ball(fixed,i%3===0?0x779d66:0x4d8a64,x,1.82,z,.65,.95,.65);}
 pack(fixed);
 const cars=[];
 for(let i=0;i<12;i++){const car=group(traffic);box(car,[0xd5a45e,0x6b9da9,0xe2e2ce,0xb7674e][i%4],0,.34,0,1.73,.44,.78,.10);box(car,0x31505a,-.15,.66,0,.95,.35,.72,.07);for(const x of [-.57,.57])for(const z of [-.39,.39]){const w=tube(car,0x203036,x,.22,z,.17,.105,.17,9);w.rotation.x=PI/2;}cars.push(car);}
 world.userData.act=t=>{for(let i=0;i<cars.length;i++){const speed=1.4+(i%3)*.4,x=((t*speed+i*12)%142)-71;cars[i].position.set(i%2?x:-x,0,i%3===0?9.12:-8.9);cars[i].rotation.y=i%2?0:PI}};
 world.userData.act(0);return world;
}
function syncEvolution(){
 profile=campusProfile(opts);if(!evolution)return;
 const d=districtProfile(opts.location);
 if(cityKey!==d.name){
  if(city){city.traverse(o=>{if(o.isMesh)o.geometry?.dispose()});city.removeFromParent()}
  city=buildDistrict(d);scene.add(city);cityKey=d.name;district=d;
 }
 city.position.y=-6.5-profile.extraFloors*2.92;
 for(let i=0;i<evolution.floors.length;i++)evolution.floors[i].visible=i<profile.extraFloors;
 evolution.annex.visible=profile.annex;
 for(const [k,g] of Object.entries(evolution.modules))g.visible=profile.facilities[k]>=2;
 const warm=((Number(opts.day)||0)%9+9)%9>=6;
 scene.background.setHex(d.sky);scene.fog.color.setHex(d.sky);
 if(light){light.color.setHex(warm?0xffd6a5:0xffe2b4);light.intensity=warm?2.12:2.42;}
 if(ambient)ambient.intensity=warm?1.32:1.49;
 const key=JSON.stringify([C.company,opts.metrics,profile.employees]);
 if(dataWallTexture&&key!==dataWallKey){dataWallKey=key;paintDataWall(dataWallTexture.image.getContext('2d'));dataWallTexture.needsUpdate=true}
}

const videoMode=false;
let banker,guest,renderer,camera=new T.PerspectiveCamera(32,1,.12,175),stage,city,lead,runner,buffer,post,quadCam,light,hotspots=[],width,height,pix;
const vshader='varying vec2 vUV;void main(){vUV=uv;gl_Position=vec4(position.xy,0.,1.);}';
const fshader=`
uniform sampler2D src,depth;
uniform vec2 iRes;
uniform float focal,dist,aperture,nearP,farP,quality;
varying vec2 vUV;
float zAt(vec2 uv){return (nearP*farP)/(farP-texture2D(depth,uv).r*(farP-nearP));}
vec3 pointAt(vec2 uv,float d){return vec3((uv-.5)*iRes*d/focal,-d);}
float noise(vec2 q){return fract(52.982*fract(dot(q,vec2(.06711056,.00583715))));}
void main(){
 vec2 uv=vUV;float z=zAt(uv);
 vec3 p=pointAt(uv,z);
 vec3 n=normalize(cross(dFdx(p),dFdy(p)));
 vec3 col=texture2D(src,uv).rgb;
 vec2 px=1./iRes;
 vec3 leftC=texture2D(src,uv-vec2(px.x,0.)).rgb, rightC=texture2D(src,uv+vec2(px.x,0.)).rgb;
 vec3 upC=texture2D(src,uv+vec2(0.,px.y)).rgb,downC=texture2D(src,uv-vec2(0.,px.y)).rgb;
 vec3 lum=vec3(.299,.587,.114);
 vec2 grad=vec2(dot(rightC-leftC,lum),dot(upC-downC,lum));
 vec2 along=vec2(-grad.y,grad.x)/max(length(grad),.0001)*px*.63;
 col=mix(col,.5*(texture2D(src,uv+along).rgb+texture2D(src,uv-along).rgb),.72*smoothstep(.04,.38,length(grad)));
 float rnd=noise(gl_FragCoord.xy),ang=rnd*6.283185;
 vec2 spin=vec2(cos(ang),sin(ang));
 mat2 rot=mat2(-.73737,.67549,-.67549,-.73737);
 float blur=clamp((abs(z-dist)/max(z,.0001)-.115)*aperture,0.,9.)*(iRes.y/900.);
 if(blur>.52){
  vec3 s=col;float a=1.;
  for(int j=0;j<16;j++){
   spin=rot*spin;
   vec2 coord=uv+spin*(sqrt((float(j)+.7)/16.)*blur)/iRes;
   float z2=zAt(coord);
   float w=1.-smoothstep(.03,.4,(z-z2)/z);
   s+=texture2D(src,coord).rgb*w;a+=w;
  }col=s/a;
 }
 if(quality>.5&&z<dist+8.&&blur<4.){
 float occ=0.,rad=clamp(.52*focal/z,5.,iRes.y*.17);
 for(int i=0;i<16;i++){
  spin=rot*spin;float v=(float(i)+.5+rnd)/17.;
  vec2 coord=uv+spin*(1.5+rad*v*v)/iRes;
  vec3 q=pointAt(coord,zAt(coord))-p;float l=length(q);
  occ+=max(dot(q,n)/max(l,.0001)-.08,0.)*(1.-smoothstep(.035,.68,l));
 }
 col*=max(.34,1.-occ*.127*(1.-smoothstep(1.,4.,blur)));
 }
 vec2 v=(uv-.5)*1.36;
 col*=1.025-.20*dot(v,v);
 col=col/(1.+.30*max(col-.8,vec3(0.)));
 col=mix(vec3(dot(col,vec3(.2126,.7152,.0722))),col,1.085);
 col=pow(max(col,vec3(.001)),vec3(.466));
 col=col*vec3(1.018,1.007,.997)+vec3(.001,.002,.009);
 gl_FragColor=vec4(col+(rnd-.5)/225.,1.);
}`;
function setup3D(){
 renderer=new T.WebGLRenderer({canvas:cnv,alpha:false,antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:videoMode});
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
 if(renderer.debug)renderer.debug.onShaderError=(gl,program,vertex,fragment)=>{throw Error('3D shader compilation failed: '+[gl.getProgramInfoLog(program),gl.getShaderInfoLog(vertex),gl.getShaderInfoLog(fragment)].filter(Boolean).join(' | '))};
 scene.background=new T.Color(0xffe7c4);scene.fog=new T.FogExp2(0xffecd3,.0057);
 ambient=new T.HemisphereLight(0xfff6e7,0xffc999,1.49);scene.add(ambient);
 function sun(col,power,x,y,z){let l=new T.DirectionalLight(col,power);l.position.set(x,y,z);scene.add(l);return l}
 light=sun(0xffe2b4,2.42,-6,10,-7);light.castShadow=true;
 light.shadow.mapSize.setScalar(Math.min(cnv.clientWidth,cnv.clientHeight)<620?768:1536);
 Object.assign(light.shadow.camera,{left:-12,right:12,bottom:-10.4,top:10.4,near:.1,far:36});light.shadow.normalBias=.016;light.shadow.bias=-.00026;light.shadow.radius=1.53;
 sun(0xc7e8ff,1.05,4,6,9);sun(0xffdeaa,.58,1,4,-5);
 officeShell();({lead,runner}=setDress());pack(room);
 // Meeting participants are selected from live simulation state below.
 for(let a of actors)a.traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=true}});
 evolution=buildEvolution();syncEvolution();
 let depth=new T.DepthTexture(2,2,T.UnsignedIntType);
 buffer=new T.WebGLRenderTarget(2,2,{depthTexture:depth,depthBuffer:true,samples:0});
 post=new T.Scene();quadCam=new T.Camera();
 const uniforms={src:{value:buffer.texture},depth:{value:depth},iRes:{value:new T.Vector2()},focal:{value:0},dist:{value:0},aperture:{value:0},nearP:{value:camera.near},farP:{value:camera.far},quality:{value:1}};
 stage=new T.ShaderMaterial({uniforms,vertexShader:vshader,fragmentShader:fshader,depthTest:false,depthWrite:false});
 const q=new T.Mesh(new T.PlaneGeometry(2,2),stage);q.frustumCulled=false;post.add(q);resize();
}
function resize(){
 width=Math.max(1,cnv.clientWidth);height=Math.max(1,cnv.clientHeight);
 const preset=opts.renderQuality||(opts.eco?'low':'high');const config={high:[1.5,1800000,1536],medium:[1,850000,768],low:[.8,360000,0]}[preset]||[1,850000,768];
 pix=Math.min(devicePixelRatio||1,config[0],Math.sqrt(config[1]/width/height));
 if(renderer.shadowMap){renderer.shadowMap.enabled=config[2]>0;renderer.shadowMap.needsUpdate=true;}if(light){light.castShadow=config[2]>0;if(config[2]&&light.shadow.mapSize.x!==config[2]){light.shadow.map?.dispose();light.shadow.map=null;light.shadow.mapSize.setScalar(config[2]);light.shadow.needsUpdate=true;}}
 const w=Math.max(1,Math.round(width*pix)),h=Math.max(1,Math.round(height*pix));
 renderer.setSize(w,h,false);buffer.setSize(w,h);stage.uniforms.iRes.value.set(w,h);camera.aspect=width/height;camera.updateProjectionMatrix();
}
function draw3D(t,shot,celebrate,won){
 const [x,y,z,yaw,elevation,d,fov,dx,dy,ap]=shot;
 const u=Math.cos(elevation)*d;
 camera.position.set(x+Math.sin(yaw)*u,y+Math.sin(elevation)*d,z+Math.cos(yaw)*u);
 camera.fov=fov;camera.updateProjectionMatrix();camera.lookAt(x,y,z);
 camera.projectionMatrix.elements[8]=-dx*2;camera.projectionMatrix.elements[9]=dy*2;
 camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();camera.updateMatrixWorld();
 if(city.userData.act)city.userData.act(t);
 for(let m of actors){if(!m.visible)continue;let a=m===lead;m.userData.act(t,a?celebrate:won&&m.name.includes('talk')||m.userData.speaking===true)}
 const phase=(t*.099+.15)%1;
 runner.position.x=-.56+.09*Math.sin(phase*tau);runner.position.z=-.96-1.98*Math.cos(phase*tau);
 runner.rotation.y=PI*(smooth(step(.45,.53,phase))+smooth(step(.92,1,phase)));
 lead.rotation.y=.28+.05*Math.sin(t*1.9);
 stage.uniforms.focal.value=buffer.height/(2*Math.tan(fov*PI/360));stage.uniforms.dist.value=d;const preset=opts.renderQuality||(opts.eco?'low':'high');stage.uniforms.aperture.value=preset==='low'?0:preset==='medium'?ap*.35:ap;
 stage.uniforms.quality.value=preset==='high'?1:0;
 renderer.setRenderTarget(buffer);renderer.render(scene,camera);renderer.setRenderTarget(null);renderer.render(post,quadCam);
}

const TIMING={hire:5.45,deal:9.6,chapters:[0,3.5,7,11.5,14],duration:16};
const tiny=()=>height<=515&&width>height,portrait=()=>!tiny()&&(width/height<=.85);
const morph=(a,b,q)=>a.map((v,i)=>mix(v,b[i],q));
// position, bearing, tilt, radius, field of view, lens shift, focus spread
function frame(i,t=0){
 const a=width/height,m=portrait(),n=tiny();
 if(i===1)return m?[-1.285,1.47,2.39,.24,.041,Math.max(5.79,2.82/a),30,0,-.122,13]:[-1.285,1.289,2.39,.24,.048,4,30,n?.201:.167,.032,14];
 if(i===2)return m?[3.48,1.07,-1.75,.21,.49,Math.max(10,5.44/a),34,0,-.103,9]:[3.42,1.12,-1.71,.51,.425,n?8.02:7.47,35,.0,n?-.136:-.115,10];
 if(i===3)return m?[0,1.26,0,.18,.48,19,36,0,0,8]:[-2.7,1.31,-.5,.16,.415,12.6,33,-.183,0,11];
 if(i===4)return m?[0,1.1,0,.29,.5,34,31,0,.17,8]:[0,.87,0,.52,.57,22.4,33,.212,.035,7];
 return m?[0,.65,0,.417,.63,Math.max(20,14.6/a),33,0,-.019,7]:[0,.78,0,.48,.587,Math.max(22.45,27.85/a),31.5,0,-.024,8];
}
/* Presentation-only state. The simulation remains authoritative in engine.js. */
const slots=actors;
function disposeActor(actor){const gs=new Set();actor.traverse(o=>{if(o.isMesh&&o.geometry)gs.add(o.geometry)});for(const g of gs)g.dispose();actor.removeFromParent()}
function setActor(i,avatar,visible,personId=null,speaking=false){
 let a=slots[i];if(!a)return;
 if(!visible){a.visible=false;a.userData.personId=null;return}
 const identity=((Number.isFinite(Number(avatar))?Math.trunc(Number(avatar)):0)%12+12)%12;
 const pose=a.name.split('_').at(-1);
 if(a.userData.identity!==identity){
   const old=a,next=makeCrew(identity,pose);
   next.position.copy(old.position);next.rotation.copy(old.rotation);next.userData.identity=identity;next.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});
   scene.add(next);slots[i]=next;if(old===lead)lead=next;if(old===runner)runner=next;
   disposeActor(old);a=next;
 }
 a.visible=true;a.userData.personId=personId;a.userData.speaking=speaking;
}
function setOptions(next={}){
 const oldEco=opts.eco,oldQuality=opts.renderQuality;opts={...opts,...next};
 const company=String(opts.company||'Startup Manager');
 if(C.company!==company&&brandTexture){C.company=company;paintBrand(brandTexture.image.getContext('2d'));brandTexture.needsUpdate=true}
 syncEvolution();
 const list=Array.isArray(opts.staff)?opts.staff:[];
 const personAvatar=(p,i)=>p?.avatar??opts.employeeAvatars?.[i]??i+1;
 const mode=opts.mode||'overview',demo=opts.preview===true;
 for(let i=0;i<4;i++){const p=list[i];setActor(i,personAvatar(p,i),demo||!!p,p?.id)}
 if(mode==='deal'){
   const people=[opts.counterpartyAvatar,opts.advisorAvatar,opts.teamAvatar,opts.founderAvatar];
   const order=[4,6,7,5];const speakers=['counterparty','advisor','team','founder'];
   for(let i=4;i<9;i++)setActor(i,0,false);
   for(let i=0;i<people.length;i++)setActor(order[i],people[i],true,'deal:'+speakers[i],speakers[i]===opts.speaker||i===3&&opts.speaker===opts.founderName||i===0&&opts.speaker===opts.counterpartyName);
 }else{
   for(let i=4;i<9;i++){const p=list[i];setActor(i,personAvatar(p,i),demo||!!p,p?.id)}
 }
 const candidate=mode==='talent'?opts.candidate:null;
 setActor(9,candidate?.avatar??opts.founderAvatar??7,mode!=='talent'||!!candidate,candidate?.id??null);
 setActor(10,personAvatar(list[9],9),demo||!!list[9],list[9]?.id);
 for(let i=0;i<evolution.extraSlots.length;i++){const p=list[10+i];setActor(evolution.extraSlots[i],personAvatar(p,10+i),profile.annex&&!!p,p?.id)}
 if(mode==='deal') {lead.visible=false;runner.visible=false;}
 if((oldEco!==opts.eco||oldQuality!==opts.renderQuality)&&renderer)resize();
}
const viewFor={overview:0,talent:1,deal:2,market:3,title:4,products:0,employees:0,sales:2,investors:2,operations:0,finance:2,marketing:0,tower:4,district:4};
function shotFor(mode='overview',zoom=1,orbit=0,tilt=0){
 const q=frame(viewFor[mode]??0);
 if(['products','employees','operations','marketing','finance'].includes(mode)){const center={products:[-3.25,1,-1.35],employees:[-3.6,1,2.4],operations:[3.9,.95,3.3],marketing:profile.annex?[8.4,1,.35]:[-3.1,1,1.8],finance:[3.48,1.25,-1.73]}[mode];q.splice(0,3,...center);q[5]=Math.max(8.7,5.5/(width/height));q[6]=35;q[7]=0;q[8]=0}
 if(mode==='market')q[7]=portrait()?0:-.18;if(mode==='title')q[7]=0;
 if(mode==='talent'){q[7]=portrait()?0:.19;q[8]=portrait()?-.15:0}
 if(mode==='deal'||mode==='sales'||mode==='investors'){q[7]=mode==='sales'&&!portrait()?.13:0;q[8]=0;if(mode==='deal'&&opts.cinematic){const side=!opts.stacked&&width>=600&&width/height>1.05&&!opts.dealPanelHidden;q[7]=side?-.16:0;q[8]=side?-.045:0;q[5]*=side?1.13:1.06;q[3]+=opts.speaker==='counterparty'?-.07:opts.speaker==='founder'?.07:0;}}
 if(mode==='overview'&&profile.annex){q[0]=1.65;q[5]*=1.16;}
 if(['tower','district'].includes(mode)){q[0]=profile.annex?1.6:0;q[1]=-(profile.extraFloors*1.1+1.8);q[3]=mode==='district'?.23:.53;q[4]=mode==='district'?.48:.42;q[5]=Math.max(mode==='district'?57:31+profile.extraFloors*3.1,(mode==='district'?25:18+profile.extraFloors*1.6)/(width/height));q[6]=35;q[7]=0;q[8]=0;q[9]=4;}
 if(opts.stacked){q[7]=0;q[8]=0;if(mode==='talent'){q[1]=1.25;q[5]=Math.max(4.9,3.0/(width/height));}if(mode==='deal'||mode==='sales'){q[5]=Math.max(q[5],8.6,5.45/(width/height));}if(mode==='market')q[5]=Math.max(13,10/(width/height));}
 if(opts.workspace){q[7]=0;q[8]=0;}
 q[3]+=orbit;q[4]=clamp(q[4]+tilt,.045,1.15);q[5]*=zoom;return q;
}
function project(point){const v=V(...point).project(camera);return {x:(v.x+1)*width/2,y:(1-v.y)*height/2,visible:v.z>-1&&v.z<1&&Math.abs(v.x)<.98&&Math.abs(v.y)<.93}}
function projectRole(role){const index={counterparty:4,advisor:6,team:7,founder:5}[role],a=slots[index];return a?.visible?project([a.position.x,a.position.y+1.85,a.position.z]):{visible:false}}
const ray=new T.Raycaster(),plane=new T.Plane(V(0,1,0),0);
function pick(x,y){
 ray.setFromCamera(new T.Vector2(x/width*2-1,1-y/height*2),camera);
 const visible=slots.filter(a=>a.visible&&a.userData.personId);
 const hit=ray.intersectObjects(visible,true)[0];
 if(hit){let a=hit.object;while(a&&!a.userData.personId)a=a.parent;if(a?.userData.personId)return {personId:a.userData.personId}}
 const p=ray.ray.intersectPlane(plane,V());if(!p||p.x<-6.55||p.x>(profile.annex?10.85:6.55)||Math.abs(p.z)>4.35)return null;
 if(p.x>6.55)return {zone:'marketing'};
 return {zone:p.x<0?(p.z<.4?'products':'employees'):(p.z<.5?'investors':'operations')};
}
function destroy(){
 const gs=new Set(),ms=new Set(),ts=new Set();
 for(const root of [scene,post])root?.traverse(o=>{if(o.geometry)gs.add(o.geometry);for(const m of [].concat(o.material||[])){ms.add(m);for(const v of Object.values(m))if(v?.isTexture)ts.add(v)}});
 for(const g of gs)g.dispose();for(const m of ms)m.dispose();for(const t of ts)t.dispose();buffer?.dispose();light?.shadow?.dispose();renderer?.dispose();
 makeCrew.surface=undefined;
}
try{setup3D();setOptions(initial)}catch(e){destroy();throw e}
return {resize,setOptions,shotFor,draw:draw3D,project,projectRole,pick,destroy,get size(){return [width,height]},get revision(){return THREE.REVISION},get profile(){return profile},get district(){return district}};
}
