/* Vehículos de Cartagena modelados por código: carrocería curva (secciones interpoladas), vidrios y pintura con reflejos,
   ruedas con llanta y rin que giran y doblan, suspensión, luces, placas y sombra de contacto. Los carros particulares, los taxis y las motos son modelos reales (ver MOD y MOTOS); los demás, genéricos. */
window.VEHICULOS=function(THREE,opts){
'use strict';
const TAU=Math.PI*2;const env=opts.env;
const C=c=>new THREE.Color(c);
/* ---------- materials (shared) ---------- */
const M={
  paint:new THREE.MeshPhongMaterial({vertexColors:true,shininess:70,specular:0x555555,envMap:env,reflectivity:.22,combine:THREE.MixOperation}),
  glass:new THREE.MeshPhongMaterial({color:0x0d151a,shininess:140,specular:0xbbbbbb,envMap:env,reflectivity:.3,combine:THREE.MixOperation,transparent:true,opacity:.62,depthWrite:false}),
  // vidrio claro de los carros: deja ver el interior
  clear:new THREE.MeshPhongMaterial({color:0x24343c,shininess:140,specular:0xbbbbbb,envMap:env,reflectivity:.3,combine:THREE.MixOperation,transparent:true,opacity:.26,depthWrite:false}),
  inner:new THREE.MeshLambertMaterial({vertexColors:true}),
  wheel:new THREE.MeshPhongMaterial({vertexColors:true,shininess:50,specular:0x444444,envMap:env,reflectivity:.18,combine:THREE.MixOperation}),
  head:new THREE.MeshBasicMaterial({color:0xd9d6c8}),
  tail:new THREE.MeshBasicMaterial({color:0x7a1010}),
  brake:new THREE.MeshBasicMaterial({color:0xff2a1a}),
  lod:new THREE.MeshLambertMaterial({vertexColors:true}),
  shadow:null,
};
// soft contact shadow under each vehicle
{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');const gr=g.createRadialGradient(32,32,4,32,32,32);gr.addColorStop(0,'rgba(0,0,0,.55)');gr.addColorStop(.6,'rgba(0,0,0,.32)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(0,0,64,64);
  M.shadow=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6})}
M.tex={};
function plateTex(mo,pub){// Colombian private plate: yellow, black letters ABC·123, city below
  const c=document.createElement('canvas');c.width=128;c.height=64;const g=c.getContext('2d');g.fillStyle=pub?'#f7f7f2':'#f6c516';g.fillRect(0,0,128,64);g.strokeStyle='#111';g.lineWidth=4;g.strokeRect(2,2,124,60);
  const L='ABCDEFGHJKLMNPRSTUVWXYZ';let s='';for(let i=0;i<3;i++)s+=L[Math.floor(Math.random()*L.length)];s+=' '+(mo?String(Math.floor(10+Math.random()*89))+L[Math.floor(Math.random()*L.length)]:String(Math.floor(100+Math.random()*899)));
  g.fillStyle='#111';g.font='bold 30px Arial Narrow,Arial,sans-serif';g.textAlign='center';g.fillText(s,64,38);g.font='bold 11px Arial,sans-serif';g.fillText('CARTAGENA',64,56);return new THREE.CanvasTexture(c)}
const PLATES=[...Array(10)].map(()=>new THREE.MeshLambertMaterial({map:plateTex()})),PLATESM=[...Array(8)].map(()=>new THREE.MeshLambertMaterial({map:plateTex(true)})),PLATESP=[...Array(6)].map(()=>new THREE.MeshLambertMaterial({map:plateTex(false,true)}));// PLATESP: servicio público (blanca)
function signTex(text,bg,fg,w,h){const c=document.createElement('canvas');c.width=w||256;c.height=h||64;const g=c.getContext('2d');g.fillStyle=bg;g.fillRect(0,0,c.width,c.height);g.fillStyle=fg;g.font='bold '+Math.round(c.height*.62)+'px Arial Narrow,Arial,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(text,c.width/2,c.height/2+2,c.width-10);return new THREE.CanvasTexture(c)}
M.taxiSign=new THREE.MeshBasicMaterial({map:signTex('TAXI','#fff4c2','#111',128,48)});
M.police=new THREE.MeshLambertMaterial({map:signTex('POLICÍA','#ffffff','#0f6b33',256,48),transparent:true});

/* ---------- geometry helpers ---------- */
// arrays builder with per-vertex colours
function B(){return{p:[],n:[],c:[],u:[],idx:[]}}
function addGeo(A,geo,col,mtx,colFn){const g=geo.index?geo.toNonIndexed():geo.clone();if(mtx)g.applyMatrix4(mtx);if(!g.attributes.normal)g.computeVertexNormals();
  const p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv;const cc=C(col);const base=A.p.length/3;
  for(let i=0;i<p.count;i++){A.p.push(p.getX(i),p.getY(i),p.getZ(i));A.n.push(n.getX(i),n.getY(i),n.getZ(i));let q=cc;if(colFn){const r=colFn(p.getX(i),p.getY(i),p.getZ(i),n.getX(i),n.getY(i),n.getZ(i));if(r)q=r}A.c.push(q.r,q.g,q.b);A.u.push(uv?uv.getX(i):0,uv?uv.getY(i):0)}}
function toGeo(A){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(A.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(A.n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(A.c,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(A.u,2));g.computeBoundingSphere();return g}
const mx=(x,y,z,rx,ry,rz,sx,sy,sz)=>new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx||0,ry||0,rz||0)),new THREE.Vector3(sx||1,sy||sx||1,sz||sx||1));
// loft: sections along z, each a half-profile [[x,y],...] from the bottom centre to the top centre; mirrored in x
function loft(sections,smooth){const P=[],I=[];const m=sections[0].pts.length;
  sections.forEach(s=>{const full=[];for(let i=0;i<m;i++)full.push([s.pts[i][0],s.pts[i][1]]);for(let i=m-2;i>=1;i--)full.push([-s.pts[i][0],s.pts[i][1]]);full.forEach(q=>P.push(q[0],q[1],s.z))});
  const k=2*m-2;for(let j=0;j<sections.length-1;j++)for(let i=0;i<k;i++){const a=j*k+i,b=j*k+(i+1)%k,c=(j+1)*k+i,d=(j+1)*k+(i+1)%k;I.push(a,b,c,b,d,c)}
  // caps
  for(const [j,flip] of [[0,true],[sections.length-1,false]]){const s=sections[j];let cx=0,cy=0;for(let i=0;i<k;i++){cx+=P[(j*k+i)*3];cy+=P[(j*k+i)*3+1]}const ci=P.length/3;P.push(cx/k,cy/k,s.z);for(let i=0;i<k;i++){const a=j*k+i,b=j*k+(i+1)%k;flip?I.push(ci,b,a):I.push(ci,a,b)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();return g}
// smooth interpolation of a key list [[z,val],...]
function interp(keys,z){if(z<=keys[0][0])return keys[0][1];for(let i=1;i<keys.length;i++)if(z<=keys[i][0]){const a=keys[i-1],b=keys[i];let t=(z-a[0])/(b[0]-a[0]);t=t*t*(3-2*t);return a[1]+(b[1]-a[1])*t}return keys[keys.length-1][1]}
// rounded body: params as functions of z → width, bottom, shoulder (belt), top
function bodyLoft(L,f,n){const S=[];n=n||28;for(let i=0;i<=n;i++){const t=i/n,z=-L/2+L*(.5-.5*Math.cos(Math.PI*t));const w=f.w(z),y0=f.y0(z),yb=f.yb(z),yt=f.yt(z),r=Math.min(.12,(yt-y0)*.3);
  S.push({z,pts:[[0,y0],[w*.92,y0],[w,y0+r*.8],[w,yb-r*.3],[w*.97,yb+.02],[w*.86,yt-.01],[w*.55,yt],[0,yt]]})}return loft(S)}
/* ---------- wheels ---------- */
const WG=new Map();
function wheelGeo(r,w,spokes,style){const key=r+'|'+w+'|'+spokes+'|'+style;if(WG.has(key))return WG.get(key);const A=B();
  // tyre: lathe of a rounded profile, axis along x
  const prof=[];const ri=r*.66;for(let i=0;i<=10;i++){const a=-Math.PI/2+Math.PI*i/10;prof.push(new THREE.Vector2(r-.04+Math.cos(a)*.04*(1+.6*Math.abs(Math.sin(a))),w/2*Math.sin(a)*.98))}
  prof.unshift(new THREE.Vector2(ri,-w/2*.9));prof.push(new THREE.Vector2(ri,w/2*.9));
  const tyre=new THREE.LatheGeometry(prof,22);tyre.rotateZ(Math.PI/2);addGeo(A,tyre,'#1b1b1c');
  // rim: dish + spokes + hub, on the outer face
  const rimC=style==='black'?'#2b2b2b':style==='steel'?'#8d9196':'#c9ccd1',dos=style==='dark';
  const dish=new THREE.CylinderGeometry(ri,ri,.03,20);dish.rotateZ(Math.PI/2);addGeo(A,dish,dos?'#17181a':'#55585c',mx(w*.32,0,0));
  const lip=new THREE.TorusGeometry(ri*.98,.018,6,22);lip.rotateY(Math.PI/2);addGeo(A,lip,rimC,mx(w*.4,0,0));
  for(let k=0;k<spokes;k++){const a=k/spokes*TAU;if(dos){for(const q of [-1,1]){const b=a+q*.17;addGeo(A,new THREE.BoxGeometry(.03,ri*.9,ri*.09),rimC,mx(w*.39,Math.cos(b)*ri*.5,Math.sin(b)*ri*.5,a+q*.06,0,0))}continue}const sp=new THREE.BoxGeometry(.03,ri*.9,spokes>6?ri*.11:ri*.18);addGeo(A,sp,rimC,mx(w*.39,Math.cos(a)*ri*.47,Math.sin(a)*ri*.47,a,0,0))}
  const hub=new THREE.CylinderGeometry(ri*.22,ri*.26,.05,10);hub.rotateZ(Math.PI/2);addGeo(A,hub,rimC,mx(w*.4,0,0));
  const g=toGeo(A);WG.set(key,g);return g}
/* ---------- cabina de verdad: carrocería con el hueco de la cabina, puertas que son parte de la lata, vidrios claros y el interior ----------
   shell() arma la carrocería por secciones y deja abierto el techo del habitáculo; cabin() pone parales, techo, vidrios, piso, tablero,
   timón, sillas y tapizado. Los triángulos de cada puerta (lata, vidrio y tapa interior) quedan en tramos seguidos de la malla
   (door.parts), así openDoor() los puede sacar a un grupo que gira en la bisagra y closeDoor() los devuelve a su sitio. */
const DOORKEY={L:1,R:-1};
function rbox(w,h,d,r){const g=new THREE.BoxGeometry(w,h,d,4,4,4),P=g.attributes.position,N=g.attributes.normal;r=Math.min(r,w/2,h/2,d/2);const H=[w/2-r,h/2-r,d/2-r];
  for(let i=0;i<P.count;i++){const v=[P.getX(i),P.getY(i),P.getZ(i)],c=v.map((q,k)=>Math.max(-H[k],Math.min(H[k],q)));let n=v.map((q,k)=>q-c[k]);const l=Math.hypot(...n);
    if(l<1e-6)n=[N.getX(i),N.getY(i),N.getZ(i)];else n=n.map(q=>q/l);P.setXYZ(i,c[0]+n[0]*r,c[1]+n[1]*r,c[2]+n[2]*r);N.setXYZ(i,n[0],n[1],n[2])}return g}
// cuadrilátero a,b,c,d (en sentido antihorario visto por la cara que se ve)
function q4(A,a,b,c,d,col){const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[d[0]-a[0],d[1]-a[1],d[2]-a[2]],w=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];let n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];
  if(Math.hypot(...n)<1e-8)n=[w[1]*v[2]-w[2]*v[1],w[2]*v[0]-w[0]*v[2],w[0]*v[1]-w[1]*v[0]];const l=Math.hypot(...n)||1,k=C(col);for(const p of [a,b,c,a,c,d]){A.p.push(...p);A.n.push(n[0]/l,n[1]/l,n[2]/l);A.c.push(k.r,k.g,k.b);A.u.push(0,0)}}
// el mismo, volteado si hace falta para que mire hacia dir
function face(A,a,b,c,d,col,dir){const w=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],z=[d[0]-b[0],d[1]-b[1],d[2]-b[2]];const n=[w[1]*z[2]-w[2]*z[1],w[2]*z[0]-w[0]*z[2],w[0]*z[1]-w[1]*z[0]];
  n[0]*dir[0]+n[1]*dir[1]+n[2]*dir[2]>=0?q4(A,a,b,c,d,col):q4(A,a,d,c,b,col)}
// barra de sección rectangular entre dos puntos (w: ancho a lo largo del carro, t: grueso)
function bar(A,p,q,w,t,col){const a=new THREE.Vector3(...p),b=new THREE.Vector3(...q),y=b.clone().sub(a),l=y.length();y.normalize();const x=new THREE.Vector3(1,0,0);x.addScaledVector(y,-x.dot(y)).normalize();const z=x.clone().cross(y);
  addGeo(A,new THREE.BoxGeometry(t,l,w),col,new THREE.Matrix4().makeBasis(x,y,z).setPosition(a.add(b).multiplyScalar(.5)))}
// perfil cerrado [[z,y],...] extruido a lo ancho
function extr(A,pts,x0,x1,col){let ar=0;pts.forEach((p,i)=>{const q=pts[(i+1)%pts.length];ar+=p[0]*q[1]-q[0]*p[1]});const s=ar>0?1:-1;
  pts.forEach((p,i)=>{const q=pts[(i+1)%pts.length];face(A,[x0,p[1],p[0]],[x1,p[1],p[0]],[x1,q[1],q[0]],[x0,q[1],q[0]],col,[0,-s*(q[0]-p[0]),s*(q[1]-p[1])])});
  for(let i=1;i<pts.length-1;i++)for(const [x,d] of [[x0,-1],[x1,1]])face(A,[x,pts[0][1],pts[0][0]],[x,pts[i][1],pts[i][0]],[x,pts[i+1][1],pts[i+1][0]],[x,pts[i+1][1],pts[i+1][0]],col,[d,0,0])}
function mark(D,kind,A,fn){if(!D){fn();return}const s=A.p.length/3;fn();const n=A.p.length/3-s;if(!n)return;const l=D.parts[D.parts.length-1];if(l&&l[0]===kind&&l[1]+l[2]===s)l[2]+=n;else D.parts.push([kind,s,n])}
/* p: {z0,z1 extremos, w,y0,yt funciones de z, th grueso de la puerta, zf base del parabrisas, cz0/cz1 borde delantero/trasero del techo,
   zr base del vidrio trasero, roof, belt, W, wt medio ancho del techo, fl piso, hip altura de la cadera, x0 puesto del conductor, doors, tap colores} */
function prof(p,z){const w=p.w(z),y0=p.y0(z),yt=p.yt(z),r=p.r||Math.min(.12,(yt-y0)*.3),bx=p.boxy;return[[0,y0],[w*(bx?.97:.92),y0],[w,y0+r*.8],[w,yt-(bx?.06:.11)],[w*(bx?.995:.965),yt-.03],[w-p.th,yt],[w*.5,yt+(bx?.004:.012)],[0,yt+(bx?.004:.018)]]}
function shell(A,p,col){const zs=new Set();const n=p.n||26,L=p.z1-p.z0;for(let i=0;i<=n;i++)zs.add(+(p.z0+L*(.5-.5*Math.cos(Math.PI*i/n))).toFixed(4));
  const must=[p.zr,p.zf];for(const d of p.doors)must.push(d.z0,d.z1);let l=[...zs].filter(z=>z===+p.z0.toFixed(4)||z===+p.z1.toFixed(4)||!must.some(m=>Math.abs(m-z)<.05)).concat(must);l=[...new Set(l)].sort((a,b)=>a-b);
  const g=loft(l.map(z=>({z,pts:prof(p,z)}))),I=g.index.array,P=g.attributes.position,N=g.attributes.normal,cc=C(col),k=14;
  const kd=C('#1b1c1e');const put=(t,cc)=>{for(let q=0;q<3;q++){const i=I[t+q];A.p.push(P.getX(i),P.getY(i),P.getZ(i));A.n.push(N.getX(i),N.getY(i),N.getZ(i));A.c.push(cc.r,cc.g,cc.b);A.u.push(0,0)}};
  const strip=(j,i)=>{const q=p.r&&(i<2||i>11)?kd:cc;put((j*k+i)*6,q);put((j*k+i)*6+3,q)};
  const inDoor=(j,i)=>{const z=(l[j]+l[j+1])/2,s=i>=2&&i<=4?1:i>=9&&i<=11?-1:0;return s&&p.doors.find(d=>d.side===s&&z>d.z0&&z<d.z1)};
  for(let j=0;j<l.length-1;j++)for(let i=0;i<k;i++){const z=(l[j]+l[j+1])/2;if(i>=5&&i<=8&&z>p.zr&&z<p.zf||inDoor(j,i))continue;strip(j,i)}
  for(let t=(l.length-1)*k*6;t<I.length;t+=3)put(t,cc);
  for(const d of p.doors)mark(d,'paint',A,()=>{for(let j=0;j<l.length-1;j++)for(let i=0;i<k;i++)if(inDoor(j,i)===d)strip(j,i)})}
// pieza pegada al costado (franjas, manijas, espejos): se parte en los bordes de las puertas y cada pedazo se va con la suya
function sideBox(A,p,w,h,d,col,sd,x,y,z){const cuts=[z-d/2,z+d/2];for(const q of p.doors)if(q.side===sd)for(const e of [q.z0,q.z1])if(e>z-d/2+.004&&e<z+d/2-.004)cuts.push(e);cuts.sort((a,b)=>a-b);
  for(let i=0;i<cuts.length-1;i++){const a=cuts[i],b=cuts[i+1],D=y>p.y0((a+b)/2)+.08&&p.doors.find(q=>q.side===sd&&(a+b)/2>q.z0&&(a+b)/2<q.z1);mark(D||null,'paint',A,()=>addGeo(A,new THREE.BoxGeometry(w,h,b-a),col,mx(sd*x,y,(a+b)/2)))}}
const TAPIZ=[['#4a4d52','#6a6e74'],['#8b7355','#b59a78'],['#3b3f46','#8f959c'],['#5b3a2c','#8a5c45'],['#70757c','#a4a9ae']];
function seat(N,x,h,z,w,c,o){o=o||{};const a=-.2,cu=h-.135,sb=o.sb||.6;// h: altura de la cadera de quien se sienta
  addGeo(N,rbox(w,.15,.52,.055),c[0],mx(x,cu-.06,z+.13,-.07,0,0));addGeo(N,rbox(w*.62,.05,.44,.024),c[1],mx(x,cu+.005,z+.14,-.07,0,0));
  const bz=z-.2,by=cu+sb/2-.02;addGeo(N,rbox(w*.96,sb,.13,.055),c[0],mx(x,by,bz-.06,a,0,0));addGeo(N,rbox(w*.6,sb*.8,.04,.018),c[1],mx(x,by-.02,bz+.008,a,0,0));
  if(!o.bench)for(const s of [-1,1]){addGeo(N,rbox(.07,.12,.44,.03),c[0],mx(x+s*w*.44,cu+.02,z+.12,-.07,0,0));addGeo(N,rbox(.07,sb*.75,.1,.03),c[0],mx(x+s*w*.44,by-.03,bz+.02,a,0,0))}
  for(const hx of o.heads||[0])if(!o.nohead){addGeo(N,rbox(.27,.17,.1,.045),c[0],mx(x+hx,cu+sb+.1,bz-.155,a*.6,0,0));for(const s of [-1,1])addGeo(N,new THREE.CylinderGeometry(.008,.008,.1,5),'#a7abb0',mx(x+hx+s*.06,cu+sb-.01,bz-.13,a,0,0))}
  if(o.legs)addGeo(N,new THREE.BoxGeometry(w*.7,cu-.13-o.legs,.34),'#26282b',mx(x,(cu-.13+o.legs)/2,z+.1))}
function steerGeo(r){const A=B();addGeo(A,new THREE.TorusGeometry(r,.0165,8,26),'#17181a');addGeo(A,rbox(.13,.1,.035,.016),'#1f2124');addGeo(A,new THREE.BoxGeometry(.035,.02,.012),'#b9bcc1',mx(0,0,-.018));
  for(const a of [0,Math.PI,-Math.PI/2])addGeo(A,new THREE.BoxGeometry(r*.72,.03,.014),'#2a2c30',mx(Math.cos(a)*r*.6,Math.sin(a)*r*.6,0,0,0,a));return toGeo(A)}
const STG=new Map();const steerG=r=>{if(!STG.has(r))STG.set(r,steerGeo(r));return STG.get(r)};
function cabin(A,p,col){const N=B(),G=B();const W=p.W,xi=W*(p.boxy?.985:.965)-p.th-.004,wb=W-p.th+.03,wt=p.wt,roof=p.roof,hd=p.head||0,top=roof-hd,fl=p.fl;
  const yb=z=>p.yt(z),yf=yb(p.zf),yr=yb(p.zr);const sx=y=>wb-(y-p.belt)*(wb-wt)/(top-p.belt);
  const rl=z=>z>p.cz0?top+(yf-top)*(z-p.cz0)/(p.zf-p.cz0):z<p.cz1?top+(yr-top)*(p.cz1-z)/(p.cz1-p.zr):top;// borde de arriba de los vidrios
  const c=p.tap,dk='#1f2124',mid='#34373c',lin='#c9c4b8',trim='#15171a';
  // ---- techo (con curva) y tapizado del techo
  const nx=8,ex=.035,rx=wt+.046,ry=x=>roof+.028+.034*(1-Math.pow(Math.abs(x/rx),2.4));for(let i=0;i<nx;i++){const x0=rx,a=-x0+2*x0*i/nx,b=-x0+2*x0*(i+1)/nx,y=ry,za=p.cz1-ex,zb=p.cz0+ex,tz=p.cam?[0,1,2,3,4,5].map(i=>[za+(zb-za)*i/6,za+(zb-za)*(i+1)/6]):[[za,zb]],cz=z=>p.cam?p.cam*(1-Math.pow((2*z-za-zb)/(zb-za),2)):0;
      for(const [q,r] of tz){q4(A,[a,y(a)+cz(q),q],[a,y(a)+cz(r),r],[b,y(b)+cz(r),r],[b,y(b)+cz(q),q],col);const s=A.p.length/3-6;const nn=x=>{const d=-(y(x+.01)-y(x-.01))/.02,l=Math.hypot(d,1);return[d/l,1/l,0]};[a,a,b,a,b,b].forEach((x,k)=>{const n=nn(x);A.n[(s+k)*3]=n[0];A.n[(s+k)*3+1]=n[1];A.n[(s+k)*3+2]=0})}}
  if(!hd)for(let i=0;i<nx;i++)for(const [z,d] of [[p.cz1-ex,-1],[p.cz0+ex,1]]){const a=-rx+2*rx*i/nx,b=-rx+2*rx*(i+1)/nx;face(A,[a,roof-.012,z],[b,roof-.012,z],[b,ry(b),z],[a,ry(a),z],col,[0,0,d])}
  if(!hd)for(const s of [-1,1])face(A,[s*rx,roof-.012,p.cz1-ex],[s*rx,roof-.012,p.cz0+ex],[s*rx,ry(rx),p.cz0+ex],[s*rx,ry(rx),p.cz1-ex],col,[s,0,0]);
  if(p.cam)for(const s of [-1,1]){const a=p.cz1-ex,b=p.cz0+ex;for(let i=0;i<6;i++){const u=a+(b-a)*i/6,v=a+(b-a)*(i+1)/6,k=z=>p.cam*(1-Math.pow((2*z-a-b)/(b-a),2));face(A,[s*rx,ry(rx)-.004,u],[s*rx,ry(rx)-.004,v],[s*rx,ry(rx)+k(v),v],[s*rx,ry(rx)+k(u),u],col,[s,0,0])}}
  const hy=hd?top+.12:roof-.035;face(N,[-wt,hy,p.cz1],[wt,hy,p.cz1],[wt,hy,p.cz0],[-wt,hy,p.cz0],lin,[0,-1,0]);
  if(hd){for(const s of [-1,1]){face(A,[s*(sx(top)+.02),top,p.cz1-ex],[s*(sx(top)+.02),top,p.cz0+ex],[s*rx,ry(rx),p.cz0+ex],[s*rx,ry(rx),p.cz1-ex],col,[s,0,0]);
      face(N,[s*(wt-.01),top,p.cz1],[s*(wt-.01),top,p.cz0],[s*(wt-.01),hy,p.cz0],[s*(wt-.01),hy,p.cz1],lin,[-s,0,0])}
    for(const [z,d] of [[p.cz0+ex,1],[p.cz1-ex,-1]]){face(A,[-wt-.03,top-.02,z],[wt+.03,top-.02,z],[rx,ry(rx),z],[-rx,ry(rx),z],col,[0,0,d]);face(N,[-wt,top,z-d*.03],[wt,top,z-d*.03],[wt,hy,z-d*.03],[-wt,hy,z-d*.03],lin,[0,0,-d])}}
  // ---- parales, marcos y vidrios
  const pw=p.pw||[.075,.085,.15];
  for(const s of [-1,1]){const P=(y,z,d)=>[s*(sx(y)-(d||0)),y,z];
    bar(A,P(yf-.03,p.zf),P(top,p.cz0+.0),pw[0],.055,col);bar(N,P(yf-.03,p.zf-.02,.022),P(top,p.cz0-.04,.022),pw[0]*.8,.045,lin);
    bar(A,P(yr-.03,p.zr+.03),P(top,p.cz1+.03),pw[2],.055,col);bar(N,P(yr-.03,p.zr+.05,.022),P(top,p.cz1+.07,.022),pw[2]*.9,.045,lin);
    bar(A,P(top-.008,p.cz0+.02),P(top-.008,p.cz1-.02),.04,.05,col);
    for(const z of p.pillars){const t=rl(z),b=yb(z)-.02;bar(A,P(b,z),P(t,z),pw[1],.036,p.pilC||trim);bar(N,P(b,z,.022),P(t,z,.022),pw[1]*.9,.045,lin)}
    // vidrio de cada puerta y de los demás espacios
    const zz=new Set([p.zr,p.cz1,p.cz0,p.zf]);for(const d of p.doors)if(d.side===s){zz.add(d.z0);zz.add(d.z1)}for(let z=p.zr;z<p.zf;z+=.2)zz.add(z);if(p.solid)zz.add(p.solid);const l=[...zz].sort((a,b)=>a-b);
    const seg=(a,b)=>face(G,[s*sx(yb(a)-.01),yb(a)-.01,a],[s*sx(yb(b)-.01),yb(b)-.01,b],[s*sx(rl(b)),rl(b),b],[s*sx(rl(a)),rl(a),a],'#ffffff',[s,0,0]);
    const of=(a,b)=>p.doors.find(d=>d.side===s&&(a+b)/2>d.z0&&(a+b)/2<d.z1)||null;
    for(let i=0;i<l.length-1;i++)if(!of(l[i],l[i+1])&&!(p.blind&&l[i]<p.blind)){if(p.solid&&(l[i]+l[i+1])/2<p.solid)for(const [M,k,cl,d] of [[A,.004,p.solidC||col,1],[N,-.012,lin,-1]])face(M,[s*(sx(yb(l[i])-.01)+k),yb(l[i])-.01,l[i]],[s*(sx(yb(l[i+1])-.01)+k),yb(l[i+1])-.01,l[i+1]],[s*(sx(rl(l[i+1]))+k),rl(l[i+1]),l[i+1]],[s*(sx(rl(l[i]))+k),rl(l[i]),l[i]],cl,[s*d,0,0]);else seg(l[i],l[i+1])}for(const d of p.doors)if(d.side===s)mark(d,'glass',G,()=>{for(let i=0;i<l.length-1;i++)if(of(l[i],l[i+1])===d)seg(l[i],l[i+1])})}
  const pane=(M,zb,zt,y0,y1,d,bow,cl,ins)=>{const n=8,x0=sx(y0)-(ins||0),x1=sx(y1)-(ins||0);for(let i=0;i<n;i++){const u=-1+2*i/n,v=-1+2*(i+1)/n,k=q=>d*bow*(1-q*q);
      const s=M.p.length/3;face(M,[u*x0,y0,zb+k(u)],[v*x0,y0,zb+k(v)],[v*x1,y1,zt+k(v)*.6],[u*x1,y1,zt+k(u)*.6],cl,[0,0,d]);}};
  if(!p.vagon)pane(G,p.zf,p.cz0,yf-.01,top,1,p.bow===undefined?.07:p.bow,'#ffffff');
  if(p.rearWall){const y0=p.rearWall[0],y1=p.rearWall[1],xw=p.rearWall[2];for(const [M,k,d] of [[A,-.0,-1],[N,.03,1]]){const cl=d<0?col:mid,z=p.zr+k,xo=sx(yr),xt=sx(top);
      face(M,[-xo,yr-.05,z],[xo,yr-.05,z],[xo,y0,z],[-xo,y0,z],cl,[0,0,d]);face(M,[-xo,y1,z],[xo,y1,z],[xt,top+.02,z],[-xt,top+.02,z],cl,[0,0,d]);for(const s of [-1,1])face(M,[s*xw,y0,z],[s*xo,y0,z],[s*xo,y1,z],[s*xw,y1,z],cl,[0,0,d])}
    face(G,[-xw,y0,p.zr],[xw,y0,p.zr],[xw,y1,p.zr],[-xw,y1,p.zr],'#ffffff',[0,0,-1])}
  else pane(G,p.zr,p.cz1,yr-.01,top,-1,p.bow===undefined?.05:p.bow,'#ffffff');
  // ---- piso, mamparo, espaldar y costados por dentro
  const zF=p.fw!==undefined?p.fw:p.zf+.1,zB=p.zback!==undefined?p.zback:p.zr;
  face(N,[-xi,fl,zB],[xi,fl,zB],[xi,fl,zF],[-xi,fl,zF],p.flC||'#2a2b2d',[0,1,0]);face(N,[-xi,fl,zF],[xi,fl,zF],[xi,yf,zF],[-xi,yf,zF],'#191a1c',[0,0,-1]);
  face(N,[-xi,fl,zB],[xi,fl,zB],[xi,yb(zB)-.01,zB],[-xi,yb(zB)-.01,zB],mid,[0,0,1]);if(zB>p.zr+.03)face(N,[-xi,yr-.012,p.zr-.02],[xi,yr-.012,p.zr-.02],[xi,yb(zB)-.012,zB],[-xi,yb(zB)-.012,zB],mid,[0,1,0]);
  const card=(s,a,b,D)=>{const y1=yb(a)-.004,y2=yb(b)-.004,x=s*xi,dy=(p.belt-fl);face(N,[x,fl,a],[x,fl,b],[x,y2,b],[x,y1,a],mid,[-s,0,0]);
    if(D){const m=(a+b)/2,l=b-a;addGeo(N,rbox(.03,dy*.34,l*.8,.012),c[1],mx(x-s*.008,fl+dy*.6,m));addGeo(N,rbox(.075,.05,l*.46,.022),dk,mx(x-s*.035,fl+dy*.46,m-.02));
      addGeo(N,new THREE.BoxGeometry(.02,.03,.11),'#b9bcc1',mx(x-s*.018,fl+dy*.74,m+l*.2));addGeo(N,rbox(.05,.09,l*.6,.02),dk,mx(x-s*.02,fl+.1,m));
      const sp=new THREE.CylinderGeometry(.075,.075,.012,16);sp.rotateZ(Math.PI/2);addGeo(N,sp,'#17181a',mx(x-s*.008,fl+.2,b-.17));
      face(N,[x,y1-.02,a],[x,y2-.02,b],[s*(xi+.012),y2+.002,b],[s*(xi+.012),y1+.002,a],dk,[-s,1,0])}};
  const lip=(s,z,d,cl)=>{const q=prof(p,z);for(let i=2;i<5;i++)face(N,[s*q[i][0],q[i][1],z],[s*q[i+1][0],q[i+1][1],z],[s*xi,q[i+1][1],z],[s*xi,q[i][1],z],cl,[0,0,d]);};
  for(const s of [-1,1]){const ds=p.doors.filter(d=>d.side===s).sort((a,b)=>a.z0-b.z0);let z=zB;const fill=(a,b)=>{const n=Math.max(1,Math.ceil((b-a)/.4));for(let i=0;i<n;i++)card(s,a+(b-a)*i/n,a+(b-a)*(i+1)/n)};
    for(const d of ds){if(d.z0>z+.005)fill(z,d.z0);z=d.z1;mark(d,'inner',N,()=>{card(s,d.z0,d.z1,d);lip(s,d.z0,-1,'#2b2d30');lip(s,d.z1,1,'#2b2d30')});lip(s,d.z0,1,trim);lip(s,d.z1,-1,trim);
      const q=prof(p,(d.z0+d.z1)/2);face(N,[s*q[2][0],q[2][1],d.z0],[s*q[2][0],q[2][1],d.z1],[s*xi,fl,d.z1],[s*xi,fl,d.z0],'#46494d',[s*.2,1,0]);// estribo
      d.hx=W;d.in=[-(W-xi)-.05,fl+(p.belt-fl)*.5,(d.z0-d.z1)*.62];d.out=[.02,p.belt-.13,d.z0-d.z1+.12];
      sideBox(A,p,.03,.035,.17,'#c3c6ca',s,W*p.w((d.z0+d.z1)/2)/W+.008,p.belt-.13,d.z0+.14)}
    if(z<zF)fill(z,zF)}
  // guardabarros por dentro: tapan la llanta que entra al habitáculo
  for(const z of p.wz||[])if(z-p.wr<zF&&z+p.wr>zB)for(const s of [-1,1]){const q=p.wr+.05,x0=W-.25,x1=W-.02,g=new THREE.CylinderGeometry(q,q,x1-x0,14,1,true,0,TAU);g.rotateZ(Math.PI/2);const c2=new THREE.CircleGeometry(q,14),y0=p.y0(z)-p.wr+.02;c2.rotateY(-s*Math.PI/2);for(const G of [g,c2]){const P=G.attributes.position;for(let i=0;i<P.count;i++)P.setY(i,Math.max(y0,P.getY(i)))}addGeo(N,g,'#222427',mx(s*(x0+x1)/2,p.wr,z));addGeo(N,c2,'#222427',mx(s*x0,p.wr,z))}
  if(p.vagon)return{inner:N,glass:G,doors:p.doors};
  // ---- tablero
  const dz=p.zf,x0=p.x0,db=yf+(p.dashUp||0);const df=Math.min(dz+.03,zF-.01);extr(N,[[df,db-.005],[dz-.2,db+.012],[dz-.33,db-.02],[dz-.37,db-.09],[dz-.33,db-.2],[dz-.22,db-.33],[df,db-.36]],-xi,xi,dk);
  addGeo(N,new THREE.BoxGeometry(xi*2-.02,.018,.012),c[1],mx(0,db-.105,dz-.372,.1,0,0));
  extr(N,[[dz-.14,db+.005],[dz-.26,db+.075],[dz-.4,db+.06],[dz-.39,db+.045],[dz-.36,db-.07],[dz-.2,db-.07]],x0-.19,x0+.19,'#26282c');
  const fz=dz-.386,ti=.12;for(const [a,r] of [[-.078,.052],[.078,.052]]){const g=new THREE.CylinderGeometry(r,r,.008,18);g.rotateX(Math.PI/2);addGeo(N,g,'#0b0d10',mx(x0+a,db-.003,fz,ti,0,0));const h=new THREE.TorusGeometry(r,.005,5,18);addGeo(N,h,'#d5d8dc',mx(x0+a,db-.003,fz-.005,ti,0,0));
    for(let k=0;k<7;k++){const t=-.6+k*(Math.PI+1.2)/6;addGeo(N,new THREE.BoxGeometry(.012,.004,.004),'#f4f4f4',mx(x0+a+Math.cos(t)*r*.78,db-.003+Math.sin(t)*r*.78,fz-.006,0,0,t))}addGeo(N,new THREE.BoxGeometry(r*.75,.006,.004),'#ff5a36',mx(x0+a+r*.25,db+.012,fz-.007,0,0,.7))}
  // consola: rejillas de aire, radio con pantalla y botones
  const cz=dz-.375;addGeo(N,rbox(.3,.27,.06,.02),'#2a2c30',mx(0,db-.16,cz+.015,.14,0,0));for(const s of [-1,1])for(const [x,w] of [[s*.075,.12],[s*(xi-.1),.13]]){addGeo(N,new THREE.BoxGeometry(w,.055,.012),'#0c0d0f',mx(x,db-.062,cz-.018,.1,0,0));for(let k=0;k<3;k++)addGeo(N,new THREE.BoxGeometry(w,.006,.008),'#5a5e64',mx(x,db-.078+k*.016,cz-.026,.1,0,0))}
  addGeo(N,new THREE.BoxGeometry(.21,.09,.012),'#0c0d0f',mx(0,db-.15,cz-.014,.14,0,0));addGeo(N,new THREE.BoxGeometry(.18,.066,.006),'#1f7f97',mx(0,db-.15,cz-.021,.14,0,0));addGeo(N,new THREE.BoxGeometry(.1,.01,.004),'#dff6ff',mx(-.02,db-.14,cz-.025,.14,0,0));addGeo(N,new THREE.BoxGeometry(.07,.008,.004),'#9fe0f0',mx(-.035,db-.16,cz-.027,.14,0,0));
  for(const s of [-1,0,1]){const g=new THREE.CylinderGeometry(.017,.019,.02,12);g.rotateX(Math.PI/2);addGeo(N,g,'#c3c6ca',mx(s*.075,db-.24,cz+.0,.14,0,0))}
  addGeo(N,rbox(.36,.13,.02,.01),'#2d3035',mx(-x0,db-.17,cz+.008,.3,0,0));addGeo(N,new THREE.BoxGeometry(.07,.014,.012),'#b9bcc1',mx(-x0,db-.125,cz-.012,.3,0,0));
  // retrovisor y parasoles
  {const my=top-.1,mz=p.cz0+(p.zf-p.cz0)*(.1/(top-yf))-.05;if(!hd){addGeo(N,rbox(.24,.065,.025,.012),'#17181a',mx(0,my,mz,.12,0,0));addGeo(N,new THREE.BoxGeometry(.215,.045,.004),'#a9bccb',mx(0,my,mz-.014,.12,0,0));addGeo(N,new THREE.CylinderGeometry(.008,.008,.08,5),'#17181a',mx(0,my+.05,mz+.01))}
    for(const s of [-1,1])addGeo(N,rbox(.32,.014,.14,.006),'#b8b2a4',mx(s*Math.abs(x0),(hd?top+.08:roof-.055),p.cz0-.08,-.12,0,0))}
  // ---- pedales, consola central, palanca de cambios y freno de mano
  const h=p.hip,sz=p.sz;for(const [a,w] of [[.1,.06],[.0,.06],[-.11,.045]])addGeo(N,rbox(w,.09,.02,.008),'#3a3d42',mx(x0+a,fl+.12,sz+.86,-.6,0,0));
  if(p.console!==false){addGeo(N,rbox(.2,h-fl-.06,.85,.04),mid,mx(0,fl+(h-fl-.06)/2,sz+.18));addGeo(N,new THREE.CylinderGeometry(.009,.012,.17,8),'#8d9196',mx(0,h+.03,sz+.42,-.2,0,0));addGeo(N,new THREE.SphereGeometry(.026,10,8),'#141517',mx(0,h+.115,sz+.40));addGeo(N,new THREE.CylinderGeometry(.045,.06,.04,10),'#17181a',mx(0,h-.045,sz+.44));
    addGeo(N,rbox(.035,.03,.22,.013),'#17181a',mx(.03,h-.01,sz+.12,-.25,0,0))}
  for(const [x,y,z,w,o] of p.seats)seat(N,x,y,z,w,c,o);
  const wr=p.sr||.185,wh={x:x0,y:h+(p.wy||.3),z:sz+(p.wzz||.43),r:wr,t:p.tilt||.42};// timón y su columna
  bar(N,[x0,wh.y-.02,wh.z+.04],[x0,db-.14,dz-.2],.06,.06,'#1b1c1f');for(const s of [-1,1])addGeo(N,rbox(.12,.014,.016,.006),'#1b1c1f',mx(x0+s*.11,wh.y+.01,wh.z+.065,0,0,s*.15));
  const an=fl+.13;return{inner:N,glass:G,doors:p.doors,
    ctl:{wheel:wh,feet:[[x0+.1,an,sz+.76],[x0-.11,an,sz+.78]],lean:-.13,sill:fl+.1,fl}}}
// sombra negra del hueco de la llanta sobre la lata
function wells(A,W,wz,r,a){a=a===undefined?.35:a;for(const z of wz)for(const s of [-1,1]){const g=new THREE.CircleGeometry(r+.055,22,-a,Math.PI+a*2);addGeo(A,g,'#0b0b0c',mx(s*(W+.004),r+.005,z,0,s*Math.PI/2,0));const t=new THREE.TorusGeometry(r+.06,.013,5,22,Math.PI);addGeo(A,t,'#1b1c1e',mx(s*(W+.004),r+.005,z,0,s*Math.PI/2,0))}}
/* ---------- vehicle designs ---------- */
const SPEC={};
// each returns {A (painted body arrays), glass:[geo], head:[geo], tail:[geo], extra:[{geo,mat}], wheels:[{x,z,r,w,front,spokes,style}], seat:{x,y,z}, len, wid,
// inner (interior), doors, ctl (steering wheel, pedals and lean of the driver)}
/* ---------- carros reales de la calle: Kia Picanto y K3, Renault Duster, Stepway y Logan, Chevrolet Onix, Mazda 2 y CX-30, Toyota Corolla Cross,
   Hilux y Fortuner. Cada uno sale de una ficha (medidas reales en metros) y de su propio dibujo de trompa y cola: faros, parrilla, bómper,
   stops, emblema y nombre se pegan a la lata siguiendo su curva con panel(). ---------- */
// planta de la trompa (e=1) o la cola (e=-1): u es la distancia por la lata desde el centro del carro hacia el costado
function planta(p,e){const ze=e>0?p.z1:p.z0,R=[[0,ze,0]],add=(x,z)=>{const q=R[R.length-1];R.push([x,z,q[2]+Math.hypot(x-q[0],z-q[1])])};
  for(let i=0;i<=60;i++){const d=1.5*Math.pow(i/60,2.2);add(p.w(ze-e*d),ze-e*d)}
  const at=u=>{let i=1;while(i<R.length-1&&R[i][2]<u)i++;const a=R[i-1],b=R[i],t=(u-a[2])/((b[2]-a[2])||1);return[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]};
  const uAt=z=>{for(let i=2;i<R.length;i++)if((R[i][1]-z)*e<=0)return R[i][2];return R[R.length-1][2]};
  const dentro=(x,y,z)=>{if(z<p.z0||z>p.z1)return false;const P=prof(p,z);if(y<P[0][1]||y>P[7][1])return false;let h=0;for(let i=0;i<7;i++){const a=P[i],b=P[i+1];if(y>=a[1]&&y<=b[1])h=Math.max(h,b[1]-a[1]<1e-6?Math.max(a[0],b[0]):a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1]))}return Math.abs(x)<=h+1e-5};
  const memo=new Map();
  const S=(u,y)=>{const k=Math.round(u*2000)+'|'+Math.round(y*2000);let r=memo.get(k);if(r)return r;const s=u<0?-1:1,v=Math.abs(u),c=at(v),a=at(Math.max(0,v-.03)),b=at(v+.03);let nx=(b[1]-a[1])*-e,nz=(b[0]-a[0])*e;const l=Math.hypot(nx,nz)||1;nx/=l;nz/=l;
    let lo=-.01,hi=.03;while(hi<.7&&!dentro(c[0]-nx*hi,y,c[1]-nz*hi)){lo=hi;hi+=.03}for(let i=0;i<9;i++){const m=(lo+hi)/2;dentro(c[0]-nx*m,y,c[1]-nz*m)?hi=m:lo=m}
    r=[s*(c[0]-nx*hi),y,c[1]-nz*hi,s*nx,nz];memo.set(k,r);return r};
  const N=(u,y)=>{const q=.012,a=S(u-q,y),b=S(u+q,y),c=S(u,y-q),d=S(u,y+q),m=S(u,y),X=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],Y=[d[0]-c[0],d[1]-c[1],d[2]-c[2]];let n=[X[1]*Y[2]-X[2]*Y[1],X[2]*Y[0]-X[0]*Y[2],X[0]*Y[1]-X[1]*Y[0]];
    if(n[0]*m[3]+n[2]*m[4]<0)n=n.map(v=>-v);const l=Math.hypot(...n);return l<1e-9?[m[3],0,m[4]]:n.map(v=>v/l)};
  return{S,N,uAt}}
// lámina pegada a la lata: pts es el contorno [[u,y],...]; se dibuja a los dos lados (o.one: a uno solo) con grueso off y borde
function panel(A,F,pts,off,col,o){o=o||{};const cc=C(col),mxl=o.fine||.11;const T=THREE.ShapeUtils.triangulateShape(pts.map(q=>new THREE.Vector2(q[0],q[1])),[]);const L=(a,b)=>Math.hypot(a[0]-b[0],(a[1]-b[1])*.7);const out=[];
  const cut=(a,b,c,d)=>{const x=L(a,b),y=L(b,c),z=L(c,a),m=Math.max(x,y,z);if(m<mxl||d>9){out.push([a,b,c]);return}const h=(p,q)=>[(p[0]+q[0])/2,(p[1]+q[1])/2];if(m===x){const k=h(a,b);cut(a,k,c,d+1);cut(k,b,c,d+1)}else if(m===y){const k=h(b,c);cut(a,b,k,d+1);cut(a,k,c,d+1)}else{const k=h(c,a);cut(a,b,k,d+1);cut(k,b,c,d+1)}};
  for(const t of T)cut(pts[t[0]],pts[t[1]],pts[t[2]],0);
  let cx=0,cy=0;for(const q of pts){cx+=q[0]/pts.length;cy+=q[1]/pts.length}
  for(const s of o.one?[1]:[1,-1]){const V=(q,h)=>{const a=F.S(q[0]*s,q[1]),n=F.N(q[0]*s,q[1]);return{p:[a[0]+n[0]*h,a[1]+n[1]*h,a[2]+n[2]*h],n}};
    for(const t of out){const v=t.map(q=>V(q,off));const u=v[1].p.map((q,i)=>q-v[0].p[i]),w=v[2].p.map((q,i)=>q-v[0].p[i]),n=v[0].n;const f=(u[1]*w[2]-u[2]*w[1])*n[0]+(u[2]*w[0]-u[0]*w[2])*n[1]+(u[0]*w[1]-u[1]*w[0])*n[2];
      for(const q of f<0?[v[0],v[2],v[1]]:v){A.p.push(...q.p);A.n.push(...q.n);A.c.push(cc.r,cc.g,cc.b);A.u.push(0,0)}}
    if(off>.009)pts.forEach((a,i)=>{const b=pts[(i+1)%pts.length];if(!o.one&&a[0]===0&&b[0]===0)return;const n=Math.max(1,Math.ceil(L(a,b)/mxl));const M=V([cx,cy],0).p;
      for(let k=0;k<n;k++){const g=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],q=g(k/n),r=g((k+1)/n),x=V(q,off).p,y=V(r,off).p,z=V(r,-(o.hondo||.01)).p,w=V(q,-(o.hondo||.01)).p;face(A,x,y,z,w,col,[x[0]-M[0],x[1]-M[1],x[2]-M[2]])}})}}
// letras de trazos rectos para los nombres (cada letra en un cuadro de 1 x 1)
const LET={};
{const D={A:[[0,0,.5,1],[.5,1,1,0],[.2,.38,.8,.38]],C:[[1,1,0,1],[0,1,0,0],[0,0,1,0]],D:[[0,0,0,1],[0,1,.7,1],[.7,1,1,.7],[1,.7,1,.3],[1,.3,.7,0],[.7,0,0,0]],E:[[1,1,0,1],[0,1,0,0],[0,0,1,0],[0,.5,.8,.5]],F:[[1,1,0,1],[0,1,0,0],[0,.5,.8,.5]],G:[[1,1,0,1],[0,1,0,0],[0,0,1,0],[1,0,1,.5],[1,.5,.5,.5]],H:[[0,0,0,1],[1,0,1,1],[0,.5,1,.5]],I:[[.5,0,.5,1]],K:[[0,0,0,1],[0,.45,1,1],[.3,.6,1,0]],L:[[0,1,0,0],[0,0,1,0]],M:[[0,0,0,1],[0,1,.5,.35],[.5,.35,1,1],[1,1,1,0]],N:[[0,0,0,1],[0,1,1,0],[1,0,1,1]],O:[[0,0,0,1],[0,1,1,1],[1,1,1,0],[1,0,0,0]],P:[[0,0,0,1],[0,1,1,1],[1,1,1,.45],[1,.45,0,.45]],R:[[0,0,0,1],[0,1,1,1],[1,1,1,.45],[1,.45,0,.45],[.45,.45,1,0]],S:[[1,1,0,1],[0,1,0,.5],[0,.5,1,.5],[1,.5,1,0],[1,0,0,0]],T:[[0,1,1,1],[.5,1,.5,0]],U:[[0,1,0,0],[0,0,1,0],[1,0,1,1]],V:[[0,1,.5,0],[.5,0,1,1]],W:[[0,1,.25,0],[.25,0,.5,.7],[.5,.7,.75,0],[.75,0,1,1]],X:[[0,0,1,1],[0,1,1,0]],Y:[[0,1,.5,.5],[1,1,.5,.5],[.5,.5,.5,0]],Z:[[0,1,1,1],[1,1,0,0],[0,0,1,0]],0:[[0,0,0,1],[0,1,1,1],[1,1,1,0],[1,0,0,0]],2:[[0,1,1,1],[1,1,1,.5],[1,.5,0,.5],[0,.5,0,0],[0,0,1,0]],3:[[0,1,1,1],[1,1,1,0],[1,0,0,0],[.2,.5,1,.5]],'-':[[.1,.5,.9,.5]],' ':[]};Object.assign(LET,D)}
// texto centrado en u=cu (dir: 1 en la trompa, -1 en la cola, para que se lea bien desde afuera)
function rotulo(A,F,txt,cu,y,h,col,dir,o){o=o||{};const w=h*(o.w||.72),gap=h*(o.gap||.42),g=o.t||h*.17,tot=txt.length*w+(txt.length-1)*gap;let x=-tot/2;
  for(const ch of txt){for(const [a,b,c,d] of LET[ch]||[]){let dx=(c-a)*w,dy=(d-b)*h;const l=Math.hypot(dx,dy);dx/=l;dy/=l;const q=(X,Y,k,m)=>[cu+dir*(x+X*w+dx*k*g/2-dy*m*g/2),y+(Y-.5)*h+dy*k*g/2+dx*m*g/2];
      panel(A,F,[q(a,b,-1,-1),q(c,d,1,-1),q(c,d,1,1),q(a,b,-1,1)],o.off||.012,col,{one:true,fine:.3})}x+=w+gap}}
const elipse=(cx,cy,rx,ry,n,a0,a1)=>[...Array(n)].map((_,i)=>{const a=(a0||0)+((a1===undefined?TAU:a1)-(a0||0))*i/(a1===undefined?n:n-1);return[cx+Math.cos(a)*rx,cy+Math.sin(a)*ry]});
// aro (contorno con hueco) hecho de tramos
function aro(A,F,P,g,off,col,o){const n=P.length;let cx=0,cy=0;for(const q of P){cx+=q[0]/n;cy+=q[1]/n}const I=P.map(q=>{const l=Math.hypot(q[0]-cx,q[1]-cy)||1,k=(l-g)/l;return[cx+(q[0]-cx)*k,cy+(q[1]-cy)*k]});for(let i=0;i<n;i++){const j=(i+1)%n;panel(A,F,[P[i],P[j],I[j],I[i]],off,col,Object.assign({fine:.2},o))}}
let EB='#dfe2e6';// cromo de emblemas y letras: más oscuro en los carros claros, para que se lea
const EMB={// emblemas: k es el tamaño
  kia(A,F,y,k,d){rotulo(A,F,'KIA',0,y,k*.55,EB,d,{w:.95,gap:.12,t:k*.1,off:.02})},
  renault(A,F,y,k){aro(A,F,[[0,y+k*.62],[k*.44,y],[0,y-k*.62],[-k*.44,y]],k*.2,.026,EB,{one:true})},
  chevrolet(A,F,y,k){const a=k*.8,b=k*.2,c=k*.28,q=k*.07;const P=[[-c+q,y+b*1.35],[c+q,y+b*1.35],[c,y+b*.55],[a,y+b*.55],[a-q*1.6,y-b*.55],[c-q,y-b*.55],[c-q,y-b*1.35],[-c-q,y-b*1.35],[-c,y-b*.55],[-a,y-b*.55],[-a+q*1.6,y+b*.55],[-c+q,y+b*.55]];panel(A,F,P,.024,'#d8a634',{one:true})},
  mazda(A,F,y,k){aro(A,F,elipse(0,y,k*.62,k*.5,14),k*.09,.036,EB,{one:true});for(const s of [1,-1]){panel(A,F,[[0,y-k*.12],[s*k*.3,y+k*.12],[s*k*.52,y+k*.17],[s*k*.5,y+k*.06],[s*k*.3,y],[0,y-k*.26]],.036,EB,{one:true,fine:.3})}},
  toyota(A,F,y,k,h){h=h||0;aro(A,F,elipse(0,y,k*.66,k*.45,16),k*.08,.024+h,EB,{one:true});aro(A,F,elipse(0,y+k*.13,k*.4,k*.2,12),k*.065,.025+h,EB,{one:true});aro(A,F,elipse(0,y,k*.17,k*.42,12),k*.06,.026+h,EB,{one:true})}};
const NEG='#131416',GRI='#2b2d31',PLA='#a3a7ac',CRO='#d3d6da';
/* ficha: L largo, W ancho, H alto, va/vt voladizo de adelante y de atrás (la distancia entre ejes sale de ahí), wr radio de la llanta */
function auto(col,o){const lu=C(col);EB=lu.r*.3+lu.g*.6+lu.b*.1>.42?'#7d8289':'#dfe2e6';const L=o.L,W=o.W/2,A=B(),HL=B(),TL=B();const hood=o.hood,nose=o.nose,deck=o.deck,belt=o.belt,bR=o.beltR||belt,gc=o.gc||.2,cam=.022,roof=o.H-.062-cam-(o.rails?.03:0);
  const zf=o.zf,zr=o.zr,cz0=zf-(o.ws||.62),cz1=zr+(o.rw||.55),wz=[L/2-o.va,-L/2+o.vt],wr=o.wr;const hip=o.hip,fl=o.fl,sz=zf-(o.sd||.93),rz=sz-(o.rk||.83),x0=W*.42;
  const zB=sz-.27,f0=Math.min(zf-.1,wz[0]-wr-.08),r1=Math.max(zr+.12,wz[1]+wr+.09);
  const doors=[];for(const s of [1,-1]){const k=s>0?'L':'R';doors.push({key:k+'f',side:s,z0:zB,z1:f0,parts:[]});doors.push({key:k+'r',side:s,z0:r1,z1:zB-.012,parts:[]})}
  const cu=(d,D,e)=>{if(d>=D)return 1;const t=1-Math.max(0,d)/D;return e+(1-e)*Math.pow(1-Math.pow(t,2.2),1/2.2)},re=(d,D)=>d>=D?0:1-Math.sqrt(Math.max(0,1-Math.pow(1-Math.max(0,d)/D,2)));
  const ef=o.ef||[.42,.56],er=o.er||(o.aleron?[.17,.74]:[.36,.62]);
  const p={z0:-L/2,z1:L/2,W,wz,wr,n:30,r:.06,th:W*.135,belt,roof,wt:W*(o.wt||.75),zf,zr,cz0,cz1,fl,hip,sz,x0,doors,wy:o.wy||.3,cam,tap:TAPIZ[o.tp||0],solidC:o.cuarto,pillars:[zB-.006],solid:o.solid!==undefined?r1-o.solid:null,pw:o.pw,
    w:z=>W*.988*Math.min(cu(L/2-z,ef[0],ef[1]),cu(z+L/2,er[0],er[1])),y0:z=>interp([[-L/2,gc+.05],[-L/2+.5,gc],[L/2-.55,gc],[L/2,gc+.02]],z),
    yt:z=>interp([[-L/2,deck-(o.dd||.02)],[zr,deck],[zr+.55,bR],[zf-.3,belt],[zf,hood+.03],[L/2-.3,nose+(hood-nose)*.42],[L/2,nose+.02]],z)-.1*re(L/2-z,.17)-(o.dr===undefined?.05:o.dr)*re(z+L/2,.12),
    seats:[[x0,hip,sz,.5],[-x0,hip,sz,.5],[0,hip+.02,rz,W*1.56,{bench:true,heads:[x0,-x0],sb:.54}]],zback:rz-.3,fw:zf+.06};
  shell(A,p,col);const cb=cabin(A,p,col);const F=planta(p,1),R=planta(p,-1),dark='#1b1c1e';
  const ang=Math.asin((wr-gc)/(wr+.055));const c={A,p,W,L,col,gc,F,R,TL,uF:F.uAt(wz[0]+wr+.075),uR:R.uAt(wz[1]-wr-.075),
    f:(P,h,k,q)=>panel(A,F,P,h,k,q),r:(P,h,k,q)=>panel(A,R,P,h,k,q),fl:(P,h,q)=>panel(HL,F,P,h||.022,'#fff',q),rl:(P,h,q)=>panel(TL,R,P,h||.022,'#fff',q),
    faro:P=>panel(A,F,P,.014,'#22262b'),dot:(u,y,r,h)=>{panel(HL,F,elipse(u,y,r,r,10),h||.02,'#fff',{fine:.2})},
    sf:(k,y,h,col)=>panel(A,F,[[0,y],[k,y],[k,y+h],[0,y+h]],.02,col||CRO)};
  // bómper adelante y atrás, uniones de puertas y capó
  const rg=(A,F,u,y0,y1,h,k)=>panel(A,F,[[0,y0],[u,y0],[u,y1],[0,y1]],h,k);
  rg(A,F,c.uF,gc+.17,o.bf||.52,.018,o.bump||col);rg(A,R,c.uR,gc+.2,o.br||.56,.022,o.bump||col);rg(A,F,c.uF,gc+.03,gc+.19,.024,dark);rg(A,R,c.uR,gc+.06,gc+.24,.028,dark);
  for(const s of [-1,1]){const ds=doors.filter(d=>d.side===s);for(const z of [f0,zB-.006,r1]){const w=s*(p.w(z)+.0025);face(A,[w,p.y0(z)+.1,z-.004],[w,p.y0(z)+.1,z+.004],[w,p.yt(z)-.11,z+.004],[w,p.yt(z)-.11,z-.004],'#0c0d0e',[s,0,0])}
    const y=p.yt(zf)+.004;bar(A,[s*W*.8,y+.006,zf+.03],[s*W*.66,p.yt(L/2-.2)+.012,L/2-.2],.006,.004,'#0c0d0e');
    mark(ds.find(d=>d.z1===f0),'paint',A,()=>{addGeo(A,rbox(.2,.125,.1,.04),o.espejo||col,mx(s*(W+.075),belt+.1,f0-.12));addGeo(A,new THREE.BoxGeometry(.155,.088,.006),'#a9bccb',mx(s*(W+.08),belt+.1,f0-.173));addGeo(A,new THREE.BoxGeometry(.12,.03,.05),dark,mx(s*(W-.05),belt+.05,f0-.12))});
    sideBox(A,p,.02,.075,wz[0]-wz[1]-2*wr-.14,dark,s,W-.004,gc+.075,(wz[0]+wz[1])/2);
    if(o.plast){// molduras negras de los camperos: arcos de las llantas y parte baja de las puertas
      for(const z of wz){const g=new THREE.RingGeometry(wr+.05,wr+.05+o.plast,24,1,-ang*.8,Math.PI+ang*1.6);addGeo(A,g,GRI,mx(s*(W+.007),wr+.005,z,0,s*Math.PI/2,0))}
      sideBox(A,p,.022,.15,wz[0]-wz[1]-2*wr-.12-o.plast,GRI,s,W-.004,gc+.18,(wz[0]+wz[1])/2);if(o.franja)sideBox(A,p,.012,.025,(wz[0]-wz[1]-2*wr)*.8,PLA,s,W+.004,gc+.22,(wz[0]+wz[1])/2)}
    if(o.checks)for(let k=0;k<17;k++)sideBox(A,p,.012,.05,.1,'#141414',s,W-.008,k%2?.62:.67,-.86+k*.1);
    if(o.rails){const x=s*(p.wt+.005),y=roof+.075;addGeo(A,rbox(.035,.03,cz0-cz1-.12,.012),o.rails,mx(x,y,(cz0+cz1)/2));for(const z of [cz0-.1,(cz0+cz1)/2,cz1+.1])addGeo(A,new THREE.BoxGeometry(.03,.05,.09),NEG,mx(x,y-.025,z))}}
  wells(A,W-.014,wz,wr,ang);
  if(o.aleron)addGeo(A,rbox(p.wt*2+.02,.035,.2,.015),o.aleron===1?col:o.aleron,mx(0,roof+.045,cz1-.09,.08,0,0));
  if(o.aleta!==false)extr(A,[[cz1+.24,roof+.075],[cz1+.13,roof+.135],[cz1+.1,roof+.075]],-.012,.012,col);
  o.dib(c);if(o.mas)o.mas(c);
  const pf=F.S(0,o.pf||.42),pr=R.S(0,o.pr);const plates=[new THREE.PlaneGeometry(.33,.165).applyMatrix4(mx(0,o.pf||.42,pf[2]+.045)),new THREE.PlaneGeometry(.33,.165).applyMatrix4(mx(0,o.pr,pr[2]-.045,0,Math.PI,0))];
  for(const [y,z] of [[o.pf||.42,pf[2]+.034],[o.pr,pr[2]-.034]])addGeo(A,new THREE.BoxGeometry(.35,.185,.02),'#111',mx(0,y,z));
  return Object.assign({A,p,head:[toGeo(HL)],tail:[toGeo(TL)],plates,wheels:wz.map((z,i)=>[-1,1].map(s=>({x:s*(W-(o.ww||.2)/2+.012),z,r:wr,w:o.ww||.2,front:i===0,spokes:o.spokes||5,style:o.rim||'alloy'}))).flat(),
    seat:{x:x0,y:hip-.12,z:sz,rz,ry:.02},len:L,wid:W*2,roof:o.H,cz0,cz1,comun:true},cb)}
// ---- caras y colas
function caraPicanto(c){const {f,fl,r,rl,W,uF,uR}=c;
  c.faro([[.40,.665],[.37,.735],[.52,.775],[.80,.845],[.93,.86],[.93,.78],[.84,.69],[.62,.655]]);c.dot(.60,.715,.042);c.dot(.76,.755,.038);fl([[.42,.735],[.80,.825],[.92,.845],[.92,.828],[.80,.805],[.43,.72]]);
  f([[0,.655],[.36,.67],[.37,.735],[.22,.725],[.12,.735],[0,.735]],.016,NEG);f([[0,.735],[.12,.735],[.22,.725],[.37,.735],[.37,.748],[.22,.738],[.12,.748],[0,.748]],.022,CRO);f([[0,.643],[.36,.658],[.36,.67],[0,.655]],.022,CRO);
  f([[0,.30],[.42,.30],[.52,.36],[.46,.53],[0,.53]],.024,NEG);for(let k=0;k<3;k++)f([[0,.34+k*.055],[.46,.34+k*.055],[.46,.35+k*.055],[0,.35+k*.055]],.03,'#3a3d42');
  f([[.62,.38],[.80,.40],[.82,.53],[.70,.50]],.026,NEG);c.dot(.735,.455,.032,.032);EMB.kia(c.A,c.F,.79,.13,1);
  // stops en C, de pie a los lados
  r([[.50,.70],[.50,.90],[.62,.955],[.80,.965],[.86,.90],[.84,.70],[.70,.67]],.012,'#4a0d10');rl([[.53,.72],[.53,.885],[.64,.935],[.80,.945],[.83,.90],[.82,.86],[.66,.86],[.60,.83],[.60,.76],[.66,.735],[.82,.735],[.81,.71],[.70,.69]]);r([[.63,.765],[.81,.765],[.82,.835],[.68,.835],[.63,.81]],.02,'#d9dade');
  r([[0,.30],[.62,.30],[.70,.44],[0,.44]],.03,GRI);r([[.55,.46],[.72,.46],[.72,.49],[.55,.49]],.028,'#8a1a1a');EMB.kia(c.A,c.R,.90,.13,-1);rotulo(c.A,c.R,'PICANTO',.35,.72,.035,EB,-1)}
function caraRenault(c,o){const {f,fl,r,rl}=c,b=o.b||0;// Logan y Stepway: parrilla negra con el rombo grande y faros con luz en C
  c.faro([[.40,.66+b],[.40,.775+b],[.62,.80+b],[.90,.815+b],[.93,.74+b],[.86,.665+b],[.6,.645+b]]);c.dot(.56,.725+b,.045);c.dot(.72,.735+b,.042);
  fl([[.84,.785+b],[.90,.795+b],[.91,.74+b],[.85,.685+b],[.66,.668+b],[.66,.683+b],[.83,.70+b],[.875,.745+b]]);
  f([[0,.635+b],[.40,.655+b],[.40,.765+b],[0,.775+b]],.016,NEG);f([[.09,.735+b],[.40,.73+b],[.40,.745+b],[.09,.752+b]],.022,CRO);f([[.09,.675+b],[.40,.68+b],[.40,.693+b],[.09,.69+b]],.022,CRO);
  EMB.renault(c.A,c.F,.71+b,.15);f([[0,.32+b*.6],[.50,.32+b*.6],[.62,.38+b*.6],[.56,.50+b],[0,.52+b]],.026,NEG);for(let k=0;k<3;k++)f([[0,.35+b*.7+k*.05],[.52,.35+b*.7+k*.05],[.52,.36+b*.7+k*.05],[0,.36+b*.7+k*.05]],.032,'#3a3d42');
  f([[.68,.40+b],[.86,.42+b],[.86,.53+b],[.72,.52+b]],.026,NEG);c.dot(.78,.47+b,.036,.034);if(o.plata)f([[0,.27+b*.6],[.44,.27+b*.6],[.54,.35+b*.6],[.46,.35+b*.6],[.40,.31+b*.6],[0,.31+b*.6]],.036,PLA)}
const carasMazda=(c,o)=>{const {f,fl}=c,b=o.b,w=o.w;// parrilla en escudo con el ala cromada que abraza los faros
  c.faro([[w-.02,.705+b],[w+.02,.75+b],[.66,.785+b],[.93,.815+b],[.95,.785+b],[.86,.735+b],[.62,.695+b]]);c.dot(.60,.738+b,.034);c.dot(.74,.756+b,.032);fl([[.80,.775+b],[.93,.80+b],[.935,.787+b],[.82,.75+b],[.64,.712+b],[.64,.724+b],[.80,.758+b]]);
  f([[0,.44+b],[.26,.45+b],[w-.03,.60+b],[w,.76+b],[.2,.785+b],[0,.785+b]],.026,NEG);for(let k=0;k<5;k++){const y=.50+b+k*.05,q=Math.min(w-.05,.27+k*.045);f([[0,y],[q,y],[q,y+.009],[0,y+.009]],.031,'#3b3e43')}
  f([[0,.425+b],[.27,.435+b],[w,.595+b],[w+.05,.70+b],[.64,.70+b],[.64,.712+b],[w+.02,.715+b],[w-.03,.605+b],[.25,.452+b],[0,.442+b]],.036,CRO);EMB.mazda(c.A,c.F,.68+b,.17);
  f([[0,.31+b*.6],[.55,.31+b*.6],[.60,.38+b*.6],[0,.39+b]],.028,NEG);f([[.62,.40+b],[.92,.44+b],[.92,.47+b],[.64,.44+b]],.026,NEG)};
const COL={blanco:'#f1f1ee',plata:'#b9bdc2',gris:'#5a5e64',negro:'#141517',rojo:'#a3141c',azul:'#1f4b8f'};
const MOD={
  picanto:{n:'Kia Picanto',cols:['blanco','plata','gris','rojo','azul'],L:3.595,W:1.595,H:1.485,va:.705,vt:.49,wr:.285,hood:.93,nose:.86,deck:.98,belt:.92,beltR:.97,zf:.74,zr:-1.66,ws:.62,rw:.3,hip:.5,fl:.28,sd:.92,rk:.80,solid:.13,pw:[.075,.09,.2],aleron:1,pr:.62,pf:.42,spokes:8,dib:caraPicanto},
  duster:{n:'Renault Duster',cols:['blanco','gris','plata','negro','naranja'],L:4.341,W:1.822,H:1.693,va:.84,vt:.828,wr:.35,gc:.27,hood:1.09,nose:1.02,deck:1.1,belt:1.05,beltR:1.09,zf:.88,zr:-2.0,ws:.55,rw:.26,hip:.68,fl:.44,cuarto:'#12181c',solid:.3,pw:[.085,.09,.26],plast:.07,rails:PLA,aleron:1,espejo:NEG,pr:.86,pf:.56,bf:.6,br:.66,spokes:5,tp:3,dib(c){const {f,fl,r,rl}=c;
      c.faro([[.46,.80],[.46,.95],[.92,.98],[.96,.90],[.92,.80],[.7,.78]]);c.dot(.60,.875,.05);for(let k=0;k<3;k++)fl([[.70+k*.075,.84],[.75+k*.075,.84],[.75+k*.075,.935],[.70+k*.075,.93]]);fl([[.50,.80],[.66,.795],[.66,.812],[.50,.818]]);
      f([[0,.79],[.46,.80],[.46,.95],[0,.955]],.016,NEG);for(let k=0;k<2;k++)for(let i=0;i<3;i++)f([[.12+i*.115,.825+k*.065],[.215+i*.115,.825+k*.065],[.215+i*.115,.855+k*.065],[.12+i*.115,.855+k*.065]],.026,CRO);EMB.renault(c.A,c.F,.875,.16);
      f([[0,.40],[.62,.42],[.86,.50],[.98,.62],[.70,.66],[.56,.71],[0,.71]],.026,GRI);f([[0,.50],[.52,.50],[.58,.66],[0,.67]],.032,NEG);for(let k=0;k<3;k++)f([[0,.53+k*.045],[.53,.53+k*.045],[.53,.54+k*.045],[0,.54+k*.045]],.038,'#3f4247');c.dot(.76,.575,.045,.036);
      f([[0,.37],[.40,.37],[.56,.47],[.48,.48],[.38,.43],[0,.43]],.044,PLA);
      // stops cuadrados con la cruz
      r([[.60,.80],[.60,1.03],[.92,1.03],[.92,.80]],.014,'#3d0b0e');rl([[.625,.93],[.73,.93],[.73,1.01],[.625,1.01]]);rl([[.775,.93],[.90,.93],[.90,1.01],[.775,1.01]]);rl([[.625,.82],[.73,.82],[.73,.89],[.625,.89]]);rl([[.775,.82],[.90,.82],[.90,.89],[.775,.89]]);
      r([[0,.42],[.66,.42],[.82,.52],[.78,.60],[0,.60]],.03,GRI);r([[0,.40],[.42,.40],[.50,.50],[0,.50]],.036,PLA);r([[0,.955],[.36,.955],[.36,.985],[0,.985]],.022,NEG);EMB.renault(c.A,c.R,1.03,.11);rotulo(c.A,c.R,'DUSTER',.39,.77,.045,EB,-1);
      for(const s of [-1,1]){addGeo(c.A,rbox(.02,.1,.2,.01),NEG,mx(s*(c.W+.002),.93,c.p.wz[0]-.42));addGeo(c.A,new THREE.BoxGeometry(.02,.022,.16),CRO,mx(s*(c.W+.006),.95,c.p.wz[0]-.42))}}},
  onix:{n:'Chevrolet Onix',cols:['blanco','plata','negro','rojo','azul'],L:4.474,W:1.731,H:1.471,va:.86,vt:1.014,wr:.31,hood:.93,nose:.82,deck:1.04,belt:.90,beltR:.96,zf:.93,zr:-1.52,ws:.72,rw:.56,hip:.49,fl:.28,solid:.02,pr:.70,pf:.46,rim:'alloy',spokes:10,dib(c){const {f,fl,r,rl}=c;
      c.faro([[.46,.665],[.44,.715],[.70,.76],[.95,.80],[.96,.765],[.86,.695],[.66,.655]]);c.dot(.62,.70,.032);c.dot(.76,.722,.03);fl([[.46,.712],[.70,.75],[.94,.787],[.945,.772],[.70,.735],[.47,.70]]);
      f([[0,.65],[.46,.665],[.44,.715],[0,.73]],.016,NEG);f([[0,.628],[.46,.645],[.66,.638],[.66,.652],[.46,.668],[0,.652]],.026,CRO);
      f([[0,.33],[.40,.33],[.54,.42],[.50,.60],[0,.625]],.022,NEG);for(let k=0;k<4;k++){const y=.375+k*.055,q=.44+k*.015;f([[0,y],[q,y],[q,y+.01],[0,y+.01]],.028,'#43464b')}f([[.40,.315],[.56,.415],[.52,.60],[.50,.60],[.535,.42],[.40,.335]],.03,CRO);
      f([[.68,.39],[.90,.42],[.90,.53],[.74,.49]],.026,NEG);fl([[.80,.44],[.885,.45],[.885,.51],[.84,.50]],.034);EMB.chevrolet(c.A,c.F,.64,.17);
      r([[.40,.80],[.40,.90],[.88,.945],[1.0,.93],[.96,.83],[.72,.785]],.014,'#4a0d10');rl([[.42,.875],[.88,.925],[.98,.915],[.97,.885],[.72,.875],[.60,.845],[.60,.80],[.42,.81]]);rl([[.70,.80],[.90,.83],[.93,.855],[.72,.845]]);
      r([[0,.33],[.66,.33],[.74,.44],[0,.44]],.03,GRI);EMB.chevrolet(c.A,c.R,.885,.15);rotulo(c.A,c.R,'ONIX',.5,.735,.045,EB,-1)}},
  k3:{n:'Kia K3',cols:['blanco','gris','negro','plata','azul'],L:4.545,W:1.765,H:1.475,va:.865,vt:1.01,wr:.315,hood:.93,nose:.83,deck:1.05,belt:.90,beltR:.97,zf:.97,zr:-1.58,ws:.76,rw:.66,hip:.49,fl:.28,solid:.02,pr:.55,pf:.40,br:.66,rim:'dark',spokes:5,tp:2,dib(c){const {f,fl,r,rl}=c;
      // parrilla angosta de lado a lado que termina en los faros verticales
      f([[0,.66],[.50,.665],[.50,.745],[.22,.735],[0,.735]],.018,NEG);for(let i=0;i<5;i++)f([[.12+i*.075,.675],[.165+i*.075,.675],[.165+i*.075,.725],[.12+i*.075,.725]],.024,'#4a4d52');
      c.faro([[.50,.64],[.50,.745],[.72,.775],[.97,.80],[.98,.76],[.95,.60],[.86,.57],[.82,.65]]);c.dot(.60,.70,.03);c.dot(.70,.712,.03);c.dot(.79,.723,.028);fl([[.50,.735],[.72,.765],[.965,.79],[.97,.76],[.94,.60],[.90,.585],[.925,.745],[.72,.748],[.50,.72]]);f([[0,.735],[.22,.735],[.50,.745],[.50,.757],[.22,.747],[0,.747]],.024,CRO);
      f([[0,.32],[.60,.32],[.74,.42],[.66,.58],[.56,.60],[0,.60]],.024,NEG);for(let k=0;k<4;k++){const y=.37+k*.055;f([[0,y],[.58,y],[.58,y+.009],[0,y+.009]],.03,'#3f4247')}f([[.62,.32],[.76,.42],[.70,.54],[.68,.54],[.735,.425],[.6,.335]],.032,PLA);EMB.kia(c.A,c.F,.79,.14,1);
      // stops en forma de rayo
      r([[0,.885],[.60,.905],[.94,.95],[1.0,.93],[.98,.75],[.90,.75],[.88,.86],[.60,.86],[0,.855]],.014,'#4a0d10');rl([[.46,.878],[.62,.885],[.93,.935],[.98,.92],[.965,.77],[.93,.77],[.93,.885],[.62,.868],[.46,.866]]);rl([[.70,.70],[.90,.75],[.90,.78],[.68,.725]],.02);
      r([[0,.33],[.70,.33],[.84,.47],[.70,.47],[.6,.42],[0,.42]],.032,NEG);EMB.kia(c.A,c.R,.94,.14,-1);rotulo(c.A,c.R,'K3',.52,.80,.05,EB,-1)}},
  stepway:{n:'Renault Stepway',cols:['blanco','rojo','gris','plata','naranja'],L:4.083,W:1.761,H:1.6,va:.82,vt:.673,wr:.325,gc:.24,hood:1.0,nose:.90,deck:1.04,belt:.97,beltR:1.01,zf:.83,zr:-1.88,ws:.58,rw:.3,hip:.59,fl:.36,solid:.12,pw:[.08,.09,.2],plast:.06,rails:GRI,aleron:1,pr:.80,pf:.5,bf:.58,br:.62,rim:'dark',spokes:5,tp:4,dib(c){const {r,rl}=c;caraRenault(c,{b:.07,plata:true});
      r([[.54,.74],[.54,.97],[.70,1.0],[.90,.98],[.90,.76],[.74,.72]],.014,'#4a0d10');rl([[.57,.88],[.57,.95],[.70,.98],[.88,.96],[.88,.88]]);rl([[.57,.76],[.74,.74],[.88,.775],[.88,.82],[.57,.82]]);r([[.60,.83],[.87,.83],[.87,.868],[.60,.868]],.022,'#d9dade');
      r([[0,.40],[.66,.40],[.80,.50],[.76,.60],[0,.60]],.03,GRI);r([[0,.38],[.40,.38],[.48,.47],[0,.47]],.036,PLA);EMB.renault(c.A,c.R,.97,.11);rotulo(c.A,c.R,'STEPWAY',.35,.90,.036,EB,-1);
      for(const s of [-1,1])addGeo(c.A,new THREE.BoxGeometry(.012,.03,.3),PLA,mx(s*(c.W+.004),.60,c.p.wz[0]-.52))}},
  cx30:{n:'Mazda CX-30',cols:['rojo','gris','blanco','negro','azul'],L:4.395,W:1.795,H:1.54,va:.92,vt:.82,wr:.345,gc:.23,hood:1.0,nose:.89,deck:1.08,belt:.96,beltR:1.05,zf:.84,zr:-1.98,ws:.66,rw:.42,hip:.56,fl:.34,solid:.08,pw:[.075,.09,.27],plast:.12,aleron:1,pr:.70,pf:.40,bf:.52,br:.58,rim:'dark',spokes:10,tp:3,ef:[.46,.54],dib(c){const {f,r,rl}=c;carasMazda(c,{b:.07,w:.46});
      f([[0,.34],[.62,.34],[.80,.43],[c.uF,.50],[c.uF,.36],[.7,.30],[0,.30]],.032,GRI);
      r([[.38,.855],[.40,.905],[.70,.955],[.98,.965],[.98,.915],[.78,.86]],.014,'#4a0d10');for(const [u,q] of [[.62,.036],[.78,.04]])aro(c.TL,c.R,elipse(u,.905,q,q,12),.014,.024,'#fff');rl([[.40,.885],[.56,.91],[.56,.897],[.40,.872]]);rl([[.84,.945],[.97,.95],[.97,.93],[.85,.925]]);
      r([[0,.36],[c.uR,.40],[c.uR,.60],[.72,.60],[.60,.52],[0,.52]],.032,GRI);EMB.mazda(c.A,c.R,.955,.13);rotulo(c.A,c.R,'CX-30',.46,.79,.042,EB,-1);for(const s of [1,-1])panel(c.A,c.R,elipse(s*.55,.40,.05,.035,10),.045,CRO,{one:true})}},
  cross:{n:'Toyota Corolla Cross',cols:['blanco','gris','plata','negro','rojo'],L:4.46,W:1.825,H:1.62,va:.95,vt:.87,wr:.345,gc:.26,hood:1.06,nose:.97,deck:1.1,belt:1.0,beltR:1.05,zf:.88,zr:-2.04,ws:.62,rw:.32,hip:.62,fl:.39,cuarto:'#12181c',solid:.3,pw:[.08,.09,.24],plast:.085,rails:PLA,aleron:1,pr:.80,pf:.45,bf:.56,br:.62,rim:'dark',spokes:5,tp:0,dib(c){const {f,fl,r,rl}=c;
      c.faro([[.46,.83],[.46,.895],[.72,.92],[.98,.935],[.98,.87],[.86,.825],[.66,.81]]);c.dot(.58,.862,.032);c.dot(.70,.868,.032);fl([[.50,.892],[.72,.912],[.975,.926],[.975,.88],[.945,.86],[.945,.905],[.72,.896],[.50,.878]]);
      f([[0,.835],[.46,.83],[.46,.895],[0,.90]],.02,GRI);f([[0,.50],[.60,.50],[.66,.56],[.52,.80],[0,.815]],.02,NEG);for(let k=0;k<5;k++){const y=.545+k*.05,q=.60-k*.03;f([[0,y],[q,y],[q,y+.016],[0,y+.016]],.027,'#4c5056')}
      f([[.60,.485],[.69,.56],[.545,.815],[.515,.80],[.655,.56],[.58,.51]],.032,PLA);f([[.74,.52],[.92,.55],[.94,.66],[.78,.60]],.028,NEG);c.dot(.85,.592,.034,.036);f([[0,.39],[.56,.39],[.66,.47],[0,.47]],.034,GRI);f([[0,.375],[.44,.375],[.5,.415],[0,.415]],.04,PLA);EMB.toyota(c.A,c.F,.865,.15);
      r([[.40,.90],[.40,.96],[.72,1.0],[.99,1.0],[.99,.92],[.80,.87]],.014,'#4a0d10');rl([[.42,.925],[.72,.965],[.97,.985],[.97,.965],[.72,.945],[.42,.91]]);rl([[.72,.89],[.96,.93],[.96,.945],[.72,.92]]);r([[0,.945],[.40,.945],[.40,.965],[0,.965]],.024,CRO);
      r([[0,.42],[.72,.42],[.86,.52],[.80,.62],[0,.62]],.032,GRI);r([[0,.40],[.44,.40],[.5,.48],[0,.48]],.038,PLA);EMB.toyota(c.A,c.R,1.02,.12);rotulo(c.A,c.R,'COROLLA',.44,.865,.032,EB,-1);rotulo(c.A,c.R,'CROSS',.44,.815,.032,EB,-1)}},
  logan:{n:'Renault Logan',cols:['blanco','plata','gris','rojo','negro'],L:4.359,W:1.733,H:1.517,va:.82,vt:.905,wr:.31,gc:.21,hood:.95,nose:.84,deck:1.05,belt:.93,beltR:.98,zf:.87,zr:-1.52,ws:.6,rw:.42,hip:.52,fl:.3,solid:.02,pw:[.08,.09,.2],pr:.72,pf:.44,rim:'steel',spokes:7,tp:4,dib(c){const {r,rl}=c;caraRenault(c,{b:.0});
      r([[.58,.72],[.58,.93],[.74,.96],[.98,.95],[.98,.76],[.80,.70]],.014,'#4a0d10');rl([[.61,.84],[.61,.915],[.74,.94],[.96,.93],[.96,.85]]);rl([[.61,.74],[.80,.72],[.96,.775],[.96,.80],[.61,.785]]);r([[.63,.797],[.95,.81],[.95,.838],[.63,.828]],.022,'#d9dade');
      r([[0,.34],[.60,.34],[.68,.42],[0,.42]],.03,GRI);r([[0,.835],[.30,.835],[.30,.86],[0,.86]],.024,CRO);EMB.renault(c.A,c.R,.925,.11);rotulo(c.A,c.R,'LOGAN',.44,.80,.04,EB,-1)}},
  mazda2:{n:'Mazda 2',cols:['rojo','gris','blanco','negro','plata'],L:4.07,W:1.695,H:1.495,va:.86,vt:.64,wr:.305,hood:.95,nose:.83,deck:1.03,belt:.91,beltR:1.0,zf:.78,zr:-1.86,ws:.66,rw:.36,hip:.51,fl:.29,solid:.1,pw:[.075,.09,.22],aleron:1,pr:.70,pf:.36,rim:'dark',spokes:5,ef:[.44,.54],dib(c){const {f,r,rl}=c;carasMazda(c,{b:0,w:.44});
      r([[.48,.80],[.46,.87],[.66,.95],[.90,.97],[.92,.90],[.80,.80],[.64,.77]],.014,'#4a0d10');aro(c.TL,c.R,elipse(.68,.875,.055,.05,12),.016,.024,'#fff');rl([[.76,.93],[.90,.95],[.905,.91],[.80,.83],[.78,.85],[.85,.905]]);rl([[.49,.85],[.60,.89],[.60,.875],[.49,.83]]);
      r([[0,.32],[.62,.32],[.70,.42],[0,.42]],.032,NEG);EMB.mazda(c.A,c.R,.91,.13);rotulo(c.A,c.R,'MAZDA2',.42,.745,.036,EB,-1);panel(c.A,c.R,elipse(-.5,.34,.045,.032,10),.045,CRO,{one:true})}},
  hilux:{n:'Toyota Hilux',cols:['blanco','plata','gris','negro','rojo'],L:5.325,W:1.855,H:1.815,va:1.0,vt:1.24,wr:.385,ww:.24,gc:.34,hood:1.15,nose:1.08,deck:1.12,belt:1.12,beltR:1.13,zf:1.18,zr:-.86,ws:.58,rw:.14,rk:.76,hip:.8,fl:.55,solid:.02,pw:[.085,.09,.14],plast:.08,er:[.14,.9],dr:.02,aleta:false,pr:.76,pf:.56,bf:.66,br:.60,bump:null,spokes:6,rim:'alloy',tp:2,dib(c){caraToyota(c,.0)},mas(c){const {A,W,L,col,p}=c;
      const z0=-L/2+.05,z1=p.zr-.07,B_=z1-z0,z=(z0+z1)/2,y=1.22;addGeo(A,new THREE.BoxGeometry(W*2-.16,.02,B_),'#26282b',mx(0,1.135,z));for(let i=0;i<9;i++)addGeo(A,new THREE.BoxGeometry(.04,.014,B_-.1),'#33363a',mx((i-4)*.17,1.15,z));
      for(const s of [-1,1]){addGeo(A,rbox(.08,.3,B_,.03),col,mx(s*(W-.055),y,z));addGeo(A,rbox(.1,.03,B_,.012),NEG,mx(s*(W-.055),y+.155,z));
        addGeo(A,rbox(.13,.36,.1,.03),'#5a0d10',mx(s*(W-.07),1.165,z0-.01))}
      addGeo(A,rbox(W*2-.26,.5,.06,.02),col,mx(0,1.12,z0-.015));addGeo(A,rbox(W*2-.26,.03,.075,.012),NEG,mx(0,1.375,z0-.015));addGeo(A,rbox(.24,.06,.02,.01),NEG,mx(0,1.30,z0-.05));
      const T={S:(u,v)=>[u,v,z0-.046,0,-1],N:()=>[0,0,-1]};rotulo(A,T,'TOYOTA',0,1.12,.1,'#8d9196',-1,{w:.85,gap:.5,off:.006});rotulo(A,T,'HILUX',.52,.945,.05,EB,-1,{off:.006});
      for(const s of [-1,1])for(const [k,h] of [[1.255,.11],[1.11,.14]])addGeo(c.TL,rbox(.085,h,.02,.008),'#fff',mx(s*(W-.075),k,z0-.058));
      addGeo(A,rbox(W*1.7,.13,.16,.04),PLA,mx(0,.60,-L/2-.03));addGeo(A,new THREE.BoxGeometry(W*1.2,.012,.12),NEG,mx(0,.668,-L/2-.03))}},
  fortuner:{n:'Toyota Fortuner',cols:['blanco','negro','gris','plata','rojo'],L:4.795,W:1.855,H:1.835,va:1.0,vt:1.05,wr:.385,ww:.24,gc:.33,hood:1.15,nose:1.05,deck:1.2,belt:1.1,beltR:1.17,zf:.98,zr:-2.22,ws:.62,rw:.32,hip:.8,fl:.55,cuarto:'#12181c',solid:.36,pw:[.085,.09,.24],plast:.06,rails:PLA,aleron:1,pr:.92,pf:.56,bf:.64,br:.68,spokes:6,rim:'dark',tp:1,dib(c){caraToyota(c,1)}}};
function caraToyota(c,sw){const {f,fl,r,rl,uF}=c;
  if(!sw){// Hilux: parrilla grande de seis lados con marco
    c.faro([[.50,.88],[.50,.97],[.74,1.01],[1.0,1.03],[1.0,.93],[.88,.87],[.7,.85]]);c.dot(.62,.925,.038);c.dot(.75,.94,.036);fl([[.52,.965],[.74,1.0],[.99,1.02],[.99,.95],[.965,.93],[.965,.995],[.74,.982],[.52,.95]]);
    f([[0,.62],[.44,.62],[.56,.70],[.50,.98],[.38,1.01],[0,1.01]],.03,GRI);f([[0,.66],[.42,.66],[.51,.72],[.46,.955],[.36,.975],[0,.975]],.036,NEG);for(let k=0;k<5;k++)f([[0,.70+k*.05],[.46,.70+k*.05],[.46,.716+k*.05],[0,.716+k*.05]],.042,'#4c5056');
    aro(c.A,c.F,[[-.44,.62],[.44,.62],[.56,.70],[.50,.98],[.38,1.01],[-.38,1.01],[-.50,.98],[-.56,.70]],.022,.044,CRO,{one:true});EMB.toyota(c.A,c.F,.86,.2,.022);
    f([[.64,.60],[.92,.64],[.94,.78],[.74,.72]],.03,NEG);c.dot(.84,.69,.042,.038);f([[0,.45],[.6,.45],[.72,.55],[0,.55]],.034,GRI)}
  else{// Fortuner: faros afilados y parrilla baja con cromo en gancho
    c.faro([[.42,.90],[.42,.955],[.70,.99],[1.0,1.03],[1.0,.98],[.84,.915],[.62,.885]]);c.dot(.57,.926,.03);c.dot(.70,.944,.03);fl([[.46,.95],[.70,.98],[.99,1.018],[.99,1.0],[.70,.965],[.46,.938]]);fl([[.60,.892],[.84,.925],[.96,.97],[.96,.957],[.84,.912],[.60,.88]]);
    f([[0,.86],[.42,.88],[.42,.955],[0,.97]],.02,NEG);for(let k=0;k<2;k++)f([[0,.885+k*.04],[.41,.895+k*.035],[.41,.905+k*.035],[0,.895+k*.04]],.028,PLA);f([[0,.835],[.44,.855],[.62,.72],[.90,.70],[.90,.725],[.64,.745],[.46,.88],[0,.86]],.036,CRO);
    f([[0,.52],[.60,.52],[.66,.60],[.50,.78],[0,.80]],.026,NEG);for(let k=0;k<4;k++)f([[0,.57+k*.055],[.55-k*.03,.57+k*.055],[.55-k*.03,.582+k*.055],[0,.582+k*.055]],.032,'#45484d');f([[.72,.58],[.92,.60],[.94,.68],[.74,.67]],.03,NEG);c.dot(.84,.632,.034,.038);f([[0,.45],[.56,.45],[.68,.52],[0,.52]],.036,PLA);EMB.toyota(c.A,c.F,.915,.17);
    r([[.40,1.02],[.40,1.07],[.70,1.10],[1.0,1.13],[1.0,1.06],[.80,1.0]],.014,'#4a0d10');rl([[.42,1.05],[.70,1.085],[.98,1.115],[.98,1.095],[.70,1.065],[.42,1.035]]);rl([[.72,1.02],[.98,1.065],[.98,1.08],[.72,1.045]]);r([[0,1.03],[.40,1.03],[.40,1.065],[0,1.065]],.026,CRO);
    r([[0,.48],[.76,.48],[.90,.58],[.84,.68],[0,.68]],.032,GRI);r([[0,.46],[.5,.46],[.56,.54],[0,.54]],.038,PLA);EMB.toyota(c.A,c.R,1.13,.13);rotulo(c.A,c.R,'FORTUNER',.46,.98,.038,EB,-1)}}
COL.naranja='#b5521b';
for(const k in MOD)SPEC[k]=col=>auto(col,MOD[k]);
SPEC.taxi=(col)=>{const s=auto(col,Object.assign({},MOD.picanto,{checks:true,tp:2,rim:'steel',spokes:8}));
  s.extra=[{geo:new THREE.BoxGeometry(.56,.16,.22).applyMatrix4(mx(0,s.roof+.075,(s.cz0+s.cz1)/2)),mat:M.taxiSign}];
  // taxímetro en el tablero y rosario en el retrovisor
  const N=s.inner,zf=MOD.picanto.zf,y=MOD.picanto.hood+.03,g=s.p.roof-1.53;addGeo(N,rbox(.15,.07,.08,.015),'#17181a',mx(-.12,y+.045,zf-.26));addGeo(N,new THREE.BoxGeometry(.11,.035,.005),'#d8261a',mx(-.12,y+.05,zf-.303));
  for(let k=0;k<7;k++)for(const q of [-1,1])addGeo(N,new THREE.SphereGeometry(.007,5,4),'#7a4a26',mx(q*.018*Math.sin((k+1)/8*Math.PI),1.39+g-k*.02,s.cz0+.07));addGeo(N,new THREE.BoxGeometry(.008,.045,.006),'#c9a54a',mx(0,1.23+g,s.cz0+.07));addGeo(N,new THREE.BoxGeometry(.028,.008,.006),'#c9a54a',mx(0,1.238+g,s.cz0+.07));return s};
const CARROS={};for(const k in MOD)CARROS[k]={nombre:MOD[k].n,colores:MOD[k].cols.map(q=>COL[q])};
// chiva rumbera: open-sided wooden party bus painted in bright stripes, truck nose in front
SPEC.chiva=()=>{const A=B();const L=8.2,W=1.2,H=3.05,cols=['#e4572e','#f0b429','#1f9aa6','#2e7d32','#d32f2f','#7b1fa2','#f28c28','#1565c0'];const wood='#8a5a36';
  addGeo(A,new THREE.BoxGeometry(W*2,.35,L-.3),'#1e1f21',mx(0,.62,0));
  // truck nose and cab
  addGeo(A,new THREE.BoxGeometry(W*2-.3,.75,1.5),'#f0b429',mx(0,1.12,L/2-.85));addGeo(A,new THREE.BoxGeometry(W*2-.32,.08,1.3),'#d32f2f',mx(0,1.52,L/2-.8));
  addGeo(A,new THREE.BoxGeometry(W*2-.4,.5,.06),'#2b2b2b',mx(0,1.05,L/2-.08));
  addGeo(A,new THREE.BoxGeometry(W*2,.12,.6),'#1e1f21',mx(0,.55,L/2-.1));
  // body floor and painted side boards (stripes)
  const z0=-L/2+.1,z1=L/2-1.65,BL=z1-z0,zc=(z0+z1)/2;
  addGeo(A,new THREE.BoxGeometry(W*2,.1,BL),wood,mx(0,.85,zc));
  for(const sd of [-1,1]){for(let k=0;k<6;k++){const y=.9+k*.12;addGeo(A,new THREE.BoxGeometry(.05,.11,BL-.86),cols[(k+(sd>0?0:3))%cols.length],mx(sd*(W+.0),y+.055,zc-.43))}
    // pillars between the open benches
    const n=8;for(let k=0;k<=n;k++){const z=z0+k*BL/n;addGeo(A,new THREE.BoxGeometry(.07,H-1.62,.09),cols[k%cols.length],mx(sd*W,1.62+(H-1.62)/2,z))}
    addGeo(A,new THREE.BoxGeometry(.06,.22,BL),cols[(sd>0?2:5)],mx(sd*W,H-.1,zc))}
  // back and front walls of the body, roof and luggage rack
  addGeo(A,new THREE.BoxGeometry(W*2,H-.85,.08),'#f0b429',mx(0,.85+(H-.85)/2,z0));addGeo(A,new THREE.BoxGeometry(W*2,.42,.06),'#1f9aa6',mx(0,H-.21,z1));addGeo(A,new THREE.BoxGeometry(W*2,.66,.06),'#1f9aa6',mx(0,1.2,z1));
  addGeo(A,new THREE.BoxGeometry(W*2-.1,.12,.3),'#2b2b2b',mx(0,1.5,z1-.12));for(const x of [.37,.53]){const g=new THREE.CylinderGeometry(.055,.055,.02,14);g.rotateX(Math.PI/2);addGeo(A,g,'#f4f1ea',mx(x,1.52,z1-.275))}
  addGeo(A,steerGeo(.22),'#17181a',mx(.45,1.62,z1-.42,.85,0,0));addGeo(A,new THREE.CylinderGeometry(.02,.02,.3,6),'#1b1c1f',mx(.45,1.54,z1-.3,1.0,0,0));
  {const S=B();for(const x of [.45,-.5])seat(S,x,1.42,z1-.86,x>0?.5:.8,['#7a1414','#d32f2f'],{legs:.9,nohead:true,sb:.5});for(const k in S)if(k!=='idx')A[k].push(...S[k])}

  addGeo(A,new THREE.BoxGeometry(W*2+.12,.08,L-.2),'#f4f1ea',mx(0,H+.04,-.1));
  for(const sd of [-1,1])addGeo(A,new THREE.BoxGeometry(.05,.25,L-.6),'#c0c4c8',mx(sd*(W-.05),H+.2,-.2));
  for(let k=0;k<4;k++)addGeo(A,new THREE.BoxGeometry(.7,.45,.6),cols[k*2%cols.length],mx((k%2?-.4:.4),H+.3,-2.4+k*1.3));
  // benches across
  for(let k=0;k<6;k++){const z=z0+.5+k*(BL-2.0)/5;addGeo(A,new THREE.BoxGeometry(W*2-.15,.08,.4),wood,mx(0,1.3,z));addGeo(A,new THREE.BoxGeometry(W*2-.15,.4,.06),wood,mx(0,1.55,z-.2))}
  const head=[],tail=[];for(const s of [-1,1]){head.push(new THREE.BoxGeometry(.26,.2,.05).applyMatrix4(mx(s*(W-.35),1.15,L/2-.06)));tail.push(new THREE.BoxGeometry(.2,.26,.05).applyMatrix4(mx(s*(W-.2),1.1,-L/2+.04)))}
  const plates=[new THREE.PlaneGeometry(.34,.17).applyMatrix4(mx(0,.62,L/2+.21)),new THREE.PlaneGeometry(.34,.17).applyMatrix4(mx(0,.75,-L/2+.03,0,Math.PI,0))];
  const wz=[2.7,-2.4],wr=.48;
  return{A,glass:[],head,tail,plates,wheels:wz.map((z,i)=>[-1,1].map(s=>({x:s*(W-.14),z,r:wr,w:.3,front:i===0,spokes:8,style:'steel'}))).flat(),seat:{x:.45,y:1.3,z:L/2-2.51},ctl:{wheel:{x:.45,y:1.62,z:L/2-2.07,r:.22,t:.85},feet:[[.55,1.03,L/2-1.85],[.34,1.03,L/2-1.83]],lean:-.05,sill:.98,fl:.9},len:L,wid:W*2,roof:H}};
// motorcycle (no body loft): frame, tank, seat, fork; rider seated
SPEC.moto=(col)=>{const A=B();const dark='#1c1c1e',chrome='#b9bcc1',steel='#6f7378',rubber='#111214',amber='#f59e0b';const cc=C(col),white=C('#ffffff');
  const shade=(k,st)=>(x,y,z,nx,ny)=>{const c=cc.clone().lerp(white,Math.max(0,ny)*k);if(st&&Math.abs(x)<.028&&ny>.2)c.lerp(white,.7);return c};
  // chasis: viga principal, tubo inferior y cuna bajo el motor
  addGeo(A,new THREE.BoxGeometry(.09,.09,.95),dark,mx(0,.62,.02,-.22,0,0));addGeo(A,new THREE.BoxGeometry(.07,.07,.62),dark,mx(0,.4,.28,-.7,0,0));
  addGeo(A,new THREE.BoxGeometry(.08,.08,.75),dark,mx(0,.46,-.3,.2,0,0));addGeo(A,new THREE.BoxGeometry(.1,.14,.1),dark,mx(0,.9,.5));
  // tanque con cuello, franja y tapa
  addGeo(A,new THREE.SphereGeometry(.2,16,10),col,mx(0,.8,.16,0,0,0,.9,.68,1.4),shade(.3,true));addGeo(A,new THREE.CylinderGeometry(.045,.05,.03,10),chrome,mx(0,.93,.2));
  // asiento de dos plazas con borde
  addGeo(A,new THREE.BoxGeometry(.27,.1,.5),'#141414',mx(0,.8,-.18,.05,0,0));addGeo(A,new THREE.BoxGeometry(.25,.11,.34),'#181818',mx(0,.83,-.55,-.1,0,0));addGeo(A,new THREE.BoxGeometry(.3,.025,.82),'#2a2a2c',mx(0,.76,-.32,.05,0,0));
  // tapas laterales
  addGeo(A,new THREE.BoxGeometry(.3,.26,.34),col,mx(0,.6,-.4),shade(.2));addGeo(A,new THREE.BoxGeometry(.28,.2,.2),col,mx(0,.62,-.1),shade(.2));
  // motor: bloque inclinado con aletas, carter y tapa
  addGeo(A,new THREE.BoxGeometry(.22,.26,.3),'#3a3c40',mx(0,.34,.0));addGeo(A,new THREE.CylinderGeometry(.075,.075,.26,10),'#44474c',mx(0,.52,.12,-.5,0,0));
  for(let i=0;i<4;i++)addGeo(A,new THREE.BoxGeometry(.2,.012,.2),'#5b5f65',mx(0,.45+i*.04,.13-i*.0,-.5,0,0));addGeo(A,new THREE.CylinderGeometry(.09,.09,.24,12).applyMatrix4(mx(0,0,0,0,0,Math.PI/2)),'#4d5056',mx(0,.32,-.1));
  // escape: tubo de salida y silenciador con punta oscura
  const hdr=new THREE.CylinderGeometry(.025,.025,.5,8);addGeo(A,hdr,chrome,mx(.13,.3,.2,Math.PI/2+.1,0,0));
  const muf=new THREE.CylinderGeometry(.055,.065,.62,12);muf.rotateX(Math.PI/2);addGeo(A,muf,chrome,mx(.17,.34,-.5,.1,0,0));addGeo(A,new THREE.CylinderGeometry(.045,.045,.03,10).applyMatrix4(mx(0,0,0,Math.PI/2)),'#222',mx(.17,.31,-.82,.1,0,0));
  // brazo oscilante, amortiguadores con resorte y guardacadena
  for(const s of [-1,1]){addGeo(A,new THREE.BoxGeometry(.045,.06,.66),dark,mx(s*.1,.33,-.37,.04,0,0));
    addGeo(A,new THREE.CylinderGeometry(.018,.018,.34,6),steel,mx(s*.12,.55,-.55,.28,0,0));
    for(let k=0;k<5;k++)addGeo(A,new THREE.TorusGeometry(.03,.007,5,10).applyMatrix4(mx(0,0,0,Math.PI/2)),'#c0392b',mx(s*.12,.43+k*.05,-.6+k*.014,.28,0,0));}
  addGeo(A,new THREE.BoxGeometry(.03,.07,.5),dark,mx(-.12,.36,-.38));
  // horquilla: barras cromadas arriba, botellas oscuras abajo
  for(const s of [-1,1]){addGeo(A,new THREE.CylinderGeometry(.02,.02,.4,8),chrome,mx(s*.08,.72,.57,-.26,0,0));addGeo(A,new THREE.CylinderGeometry(.03,.026,.34,8),'#26282b',mx(s*.08,.45,.64,-.26,0,0));
    addGeo(A,new THREE.BoxGeometry(.04,.08,.1),'#888',mx(s*.1,.32,.69));}
  // manubrio con puños, palancas, espejos y tablero
  addGeo(A,new THREE.BoxGeometry(.7,.028,.028),chrome,mx(0,1.0,.45));for(const s of [-1,1]){addGeo(A,new THREE.CylinderGeometry(.021,.021,.1,8).applyMatrix4(mx(0,0,0,0,0,Math.PI/2)),rubber,mx(s*.34,1.0,.45));
    addGeo(A,new THREE.BoxGeometry(.012,.012,.12),'#333',mx(s*.3,.99,.51));addGeo(A,new THREE.CylinderGeometry(.007,.007,.2,5),'#222',mx(s*.3,1.1,.44,0,0,s*-.15));
    addGeo(A,new THREE.SphereGeometry(.045,8,6),'#222',mx(s*.32,1.2,.43,0,0,0,1.2,.75,.4));addGeo(A,new THREE.BoxGeometry(.04,.025,.03),amber,mx(s*.26,.98,.62));addGeo(A,new THREE.BoxGeometry(.04,.025,.03),amber,mx(s*.16,.7,-.88))}
  addGeo(A,new THREE.CylinderGeometry(.075,.075,.06,12),'#111',mx(0,1.03,.42,-.6,0,0));
  // faro: carcasa cromada con visera y soporte
  addGeo(A,new THREE.SphereGeometry(.1,14,10),'#d4d7db',mx(0,.9,.56,0,0,0,1,1,.8));addGeo(A,new THREE.BoxGeometry(.16,.02,.1),dark,mx(0,1.0,.6,-.3,0,0));
  // guardabarros delantero y trasero curvos
  const fF=new THREE.CylinderGeometry(.355,.355,.14,18,1,true,Math.PI*.1,Math.PI*.78);fF.rotateZ(Math.PI/2);addGeo(A,fF,col,mx(0,.3,.68),shade(.15));
  addGeo(A,new THREE.BoxGeometry(.13,.03,.12),col,mx(0,.41,.9,.55,0,0),shade(.1));
  const fR=new THREE.CylinderGeometry(.36,.36,.17,18,1,true,Math.PI*.55,Math.PI*.45);fR.rotateZ(Math.PI/2);addGeo(A,fR,col,mx(0,.3,-.66),shade(.1));
  addGeo(A,new THREE.BoxGeometry(.2,.03,.3),col,mx(0,.7,-.82,.35,0,0),shade(.1));addGeo(A,new THREE.BoxGeometry(.04,.03,.4),chrome,mx(0,.78,-.78,.1,0,0));// parrilla
  // estribos, pata de cabra, cadena
  for(const s of [-1,1]){addGeo(A,new THREE.BoxGeometry(.16,.025,.05),'#222',mx(s*.2,.28,-.1));addGeo(A,new THREE.BoxGeometry(.14,.02,.045),'#222',mx(s*.2,.4,-.58))}
  addGeo(A,new THREE.CylinderGeometry(.012,.012,.28,5),steel,mx(-.14,.17,-.15,0,0,.7));
  const head=[new THREE.CylinderGeometry(.075,.065,.06,14).applyMatrix4(mx(0,.9,.64,Math.PI/2,0,0))],tail=[new THREE.BoxGeometry(.14,.05,.03).applyMatrix4(mx(0,.62,-.97,.35,0,0))];
  const plates=[new THREE.PlaneGeometry(.2,.1).applyMatrix4(mx(0,.54,-.98,-.3,Math.PI,0))];
  return{A,glass:[],head,tail,plates,wheels:[{x:0,z:.68,r:.3,w:.11,front:true,spokes:6,style:'black'},{x:0,z:-.66,r:.3,w:.13,front:false,spokes:6,style:'black'}],seat:{x:0,y:.84,z:-.17,rz:-.58},ctl:{bar:[.33,1.03,.4],feet:[[.2,.39,-.12],[-.2,.39,-.12]],rfeet:[[.2,.5,-.6],[-.2,.5,-.6]],lean:.3,rlean:.12,moto:true,top:1.0},len:2,wid:.7,roof:1.2,moto:true}};
/* ---------- motos reales: Bajaj Boxer CT100 y Pulsar NS200, AKT NKD 125, Suzuki GN 125, DR 150 y Gixxer 150, Yamaha NMAX 155 y FZ,
   Honda XR150L y TVS Raider 125. moto() arma lo común (chasis, motor, horquilla, manubrio, escape, llantas) según la ficha de cada una
   y su dibujo (dib) pone tanque, asiento, faro, tapas y cola. Medidas en metros. ---------- */
Object.assign(LET,{B:[[0,0,0,1],[0,1,.9,1],[.9,1,.9,.55],[0,.5,1,.5],[1,.5,1,0],[1,0,0,0]],J:[[1,1,1,0],[1,0,0,0],[0,0,0,.3]],1:[[.5,0,.5,1],[.5,1,.2,.75]],5:[[1,1,0,1],[0,1,0,.5],[0,.5,1,.5],[1,.5,1,0],[1,0,0,0]]});
// tubo entre dos puntos, y el mismo a los dos lados
function tubo(A,p,q,r,col,n,r2){const a=new THREE.Vector3(...p),b=new THREE.Vector3(...q),d=b.clone().sub(a),l=d.length();const m=new THREE.Matrix4().compose(a.add(b).multiplyScalar(.5),new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize()),new THREE.Vector3(1,1,1));addGeo(A,new THREE.CylinderGeometry(r2===undefined?r:r2,r,l,n||7),col,m)}
const tubos=(A,p,q,r,col,n,r2)=>{for(const s of [1,-1])tubo(A,[p[0]*s,p[1],p[2]],[q[0]*s,q[1],q[2]],r,col,n,r2)};
const cano=(A,P,r,col)=>{for(let i=0;i<P.length-1;i++){tubo(A,P[i],P[i+1],r,col,8);if(i)addGeo(A,new THREE.SphereGeometry(r,8,6),col,mx(...P[i]))}};
// pieza redondeada: st son secciones [z,abajo,arriba,medio ancho] de atrás hacia adelante. Devuelve el medio ancho en (z,y) para pegarle franjas y letras
function cuerpo(A,st,col,o){o=o||{};const p=o.p||2.5,n=o.n||14,x=o.x||0;const at=z=>{let i=0;while(i<st.length-2&&z>st[i+1][0])i++;const a=st[i],b=st[i+1],P=st[i-1]||a,Q=st[i+2]||b,h=b[0]-a[0],t=Math.max(0,Math.min(1,(z-a[0])/h)),t2=t*t,t3=t2*t;
    return[1,2,3].map(j=>{const m0=P===a?(b[j]-a[j]):(b[j]-P[j])/(b[0]-P[0])*h,m1=Q===b?(b[j]-a[j]):(Q[j]-a[j])/(Q[0]-a[0])*h;return(2*t3-3*t2+1)*a[j]+(t3-2*t2+t)*m0+(3*t2-2*t3)*b[j]+(t3-t2)*m1})};
  const S=[],z0=st[0][0],z1=st[st.length-1][0];for(let i=0;i<=n;i++){const z=z0+(z1-z0)*(.5-.5*Math.cos(Math.PI*i/n)),[a,b,w]=at(z),c=(a+b)/2,h=(b-a)/2,pts=[];for(let k=0;k<=8;k++){const g=-Math.PI/2+Math.PI*k/8,C_=Math.max(0,Math.cos(g)),s=Math.sin(g);pts.push([Math.max(.0004,Math.max(.002,w)*Math.pow(C_,2/p)),c+h*Math.sign(s)*Math.pow(Math.abs(s),2/p)])}pts[0][0]=pts[8][0]=0;S.push({z,pts})}
  const g=loft(S);if(o.solo)addGeo(A,g,col,mx(x,0,0));else if(x)for(const s of [1,-1])addGeo(A,g,col,mx(s*x,0,0));else addGeo(A,g,col);
  const hw=(z,y)=>{const[a,b,w]=at(Math.max(z0,Math.min(z1,z))),c=(a+b)/2,h=(b-a)/2||1e-3,q=Math.min(1,Math.abs((y-c)/h));return x+Math.max(.002,w)*Math.pow(1-Math.pow(q,p),1/p)};return hw}
// superficies para panel(): el costado de una pieza (u va en z), un frente curvo y una cola
const costado=(hw,s)=>({S:(u,v)=>[s*hw(u,v),v,u],N:(u,v)=>{const e=.01,dz=(hw(u+e,v)-hw(u-e,v))/(2*e),dy=(hw(u,v+e)-hw(u,v-e))/(2*e),l=Math.hypot(1,dz,dy);return[s/l,-dy/l,-dz/l]}});
const frente=(z,yc,t,c,e)=>({S:(u,v)=>[u,v,z-(e||1)*(t*(v-yc)+c*u*u)],N:(u)=>{const l=Math.hypot(1,2*c*u,t);return[2*c*u/l,t/l,(e||1)/l]}});
const franja=(A,hw,P,col,h)=>{for(const s of [1,-1])panel(A,costado(hw,s),P,h||.004,col,{one:true,fine:.07})};
const letras=(A,hw,txt,z,y,h,col,o)=>{for(const s of [1,-1]){const F=costado(hw,s);rotulo(A,{S:(u,v)=>F.S(z-s*u,v),N:(u,v)=>F.N(z-s*u,v)},txt,0,y,h,col,1,Object.assign({off:.006,w:.62,gap:.35},o))}};
// tapa lateral: contorno [[z,y],...] entre x0 y x1 a los dos lados, con el filo biselado
function tapa(A,P,x0,x1,col,o){o=o||{};let cz=0,cy=0;for(const q of P){cz+=q[0]/P.length;cy+=q[1]/P.length}const bz=o.b===undefined?.012:o.b,X=y=>x1+(o.k||0)*(y-cy);
  const I=P.map(q=>{const l=Math.hypot(q[0]-cz,q[1]-cy)||1,k=Math.max(.3,(l-bz)/l);return[cz+(q[0]-cz)*k,cy+(q[1]-cy)*k]});const T=THREE.ShapeUtils.triangulateShape(P.map(q=>new THREE.Vector2(q[0],q[1])),[]);
  for(const s of [1,-1]){for(const t of T){const v=t.map(i=>[s*X(I[i][1]),I[i][1],I[i][0]]);face(A,v[0],v[1],v[2],v[2],col,[s,0,0])}
    P.forEach((a,i)=>{const j=(i+1)%P.length,b=P[j],d=[s*.4,(a[1]+b[1])/2-cy,(a[0]+b[0])/2-cz];const m=X(a[1])-bz,n=X(b[1])-bz;face(A,[s*m,a[1],a[0]],[s*n,b[1],b[0]],[s*X(I[j][1]),I[j][1],I[j][0]],[s*X(I[i][1]),I[i][1],I[i][0]],col,d);face(A,[s*x0,a[1],a[0]],[s*x0,b[1],b[0]],[s*n,b[1],b[0]],[s*m,a[1],a[0]],col,[0,d[1],d[2]])})}
  return (z,y)=>X(y)}
// guardabarros: arco alrededor de la llanta entre dos ángulos (0 adelante, PI/2 arriba, PI atrás)
function guarda(A,z,y,r,w,a0,a1,col,lado){const n=12;for(let i=0;i<n;i++){const P=k=>{const a=a0+(a1-a0)*k/n;return[Math.cos(a),Math.sin(a)]},p=P(i),q=P(i+1),V=(x,d,c)=>[x,y+c[1]*(r+d),z+c[0]*(r+d)],m=[(p[0]+q[0])/2,(p[1]+q[1])/2];
    for(const [xa,xb,da,db] of [[-w,-w*.55,-.012,.008],[-w*.55,w*.55,.008,.008],[w*.55,w,.008,-.012]]){const k0=A.p.length;face(A,V(xa,da,p),V(xb,db,p),V(xb,db,q),V(xa,da,q),col,[(xa+xb)*6,m[1],m[0]]);for(let k=k0;k<A.p.length;k+=3){const n=[A.p[k]/w*.7,(A.p[k+1]-y)/r,(A.p[k+2]-z)/r],l=Math.hypot(...n);A.n[k]=n[0]/l;A.n[k+1]=n[1]/l;A.n[k+2]=n[2]/l}face(A,V(xa,da-.006,p),V(xb,db-.006,p),V(xb,db-.006,q),V(xa,da-.006,q),'#1a1b1d',[0,-m[1],-m[0]])}
    if(lado)for(const s of [1,-1])face(A,V(s*w,-.012,p),V(s*w,-.012,q),V(s*w,-lado,q),V(s*w,-lado,p),col,[s,0,0])}}
// llanta de moto: rin de aspas o de rayos, disco o campana de freno
function motoWheel(w){const key=['m',w.r,w.w,w.style,w.spokes,w.disco,w.rin].join('|');if(WG.has(key))return WG.get(key);const A=B(),r=w.r,h=w.w/2,ri=r-(w.alto||.075),rc=w.rin||'#1d1e20';
  const pf=[];for(let i=0;i<=8;i++){const a=-Math.PI/2+Math.PI*i/8;pf.push(new THREE.Vector2(ri+.012+(r-ri-.012)*Math.pow(Math.cos(a),.6),h*Math.sin(a)))}pf[0].x=pf[8].x=ri;const t=new THREE.LatheGeometry(pf,28);t.rotateZ(Math.PI/2);addGeo(A,t,'#161617');
  const aro=new THREE.LatheGeometry([[ri+.004,-h*.72],[ri-.018,-h*.6],[ri-.024,0],[ri-.018,h*.6],[ri+.004,h*.72]].map(q=>new THREE.Vector2(...q)),28);aro.rotateZ(Math.PI/2);addGeo(A,aro,rc);const ex=new THREE.LatheGeometry([[ri+.004,h*.72],[ri-.018,h*.6],[ri-.024,0],[ri-.018,-h*.6],[ri+.004,-h*.72]].map(q=>new THREE.Vector2(...q)),28);ex.rotateZ(Math.PI/2);addGeo(A,ex,rc);
  const cil=(R,l,x,c,n)=>{const g=new THREE.CylinderGeometry(R,R,l,n||16);g.rotateZ(Math.PI/2);addGeo(A,g,c,mx(x||0,0,0))};cil(.035,h*2+.05,0,'#3a3c40',10);
  if(w.style==='rayos'){for(const s of [1,-1])for(let k=0;k<14;k++){const a=k/14*TAU+(s>0?0:.22),b=a+(k%2?.35:-.35);tubo(A,[s*h*.7,Math.cos(b)*.045,Math.sin(b)*.045],[s*h*.15,Math.cos(a)*(ri-.02),Math.sin(a)*(ri-.02)],.0028,'#c9ccd1',4)}cil(.05,h*1.5,0,'#8d9196')}
  else for(let k=0;k<w.spokes;k++){const a=k/w.spokes*TAU;for(const q of w.doble?[-.16,.16]:[0]){const b=a+q;tubo(A,[0,Math.cos(a+q*2.2)*.04,Math.sin(a+q*2.2)*.04],[0,Math.cos(b)*(ri-.015),Math.sin(b)*(ri-.015)],w.doble?.012:.019,rc,5)}}
  if(w.disco){for(const [R,q] of [[w.disco,'#a9adb2'],[w.disco*.62,'#2a2c2f']])cil(R,q[1]==='2'?.012:.006,-h-.012,q,24)}else cil(.07,.05,-h*.35,'#7d8187',18);
  const g=toGeo(A);WG.set(key,g);return g}
const MNEG='#17181a',MCH='#c6cacf',MAM='#f0950f';
/* o: wb distancia entre ejes, rF/rR radios, wF/wR anchos de llanta, as altura del asiento, my alto y mx_ medio ancho del manubrio, mz cuánto vuelve hacia atrás, rk inclinación de la horquilla */
function moto(col,o,ac){const A=B(),HL=B(),TL=B(),zf=o.wb/2,zr=-o.wb/2,tk=Math.tan(o.rk||.44),yt=o.yt||.92,zt=zf-(yt-o.rF)*tk,mot=o.mot||'#26282b',ale=o.ale||'#4a4d52',mz=zt-(o.mz===undefined?.04:o.mz),my=o.my,mw=o.mx_||.34,pz=o.pz||-.12;
  const FK=y=>zf-(y-o.rF)*tk,c={A,HL,TL,col,ac:ac||'#f1f1ee',o,zf,zr,zt,yt,my,mz,FK,plates:[],
    luz:(F,P,h)=>panel(HL,F,P,h||.01,'#fff'),stop:(F,P,h)=>panel(TL,F,P,h||.01,'#fff'),
    placa:(y,z)=>{c.plates.push(new THREE.PlaneGeometry(.2,.1).applyMatrix4(mx(0,y+.002,z-.007,.25,Math.PI,0)));addGeo(A,new THREE.BoxGeometry(.21,.11,.006),'#111',mx(0,y,z,.25,0,0))},
    dire:(x,y,z)=>{for(const s of [1,-1]){tubo(A,[s*.03,y,z],[s*x,y,z],.008,MNEG,5);addGeo(A,rbox(.055,.03,.035,.012),MAM,mx(s*(x+.02),y,z))}},
    asiento:(st,cl)=>cuerpo(A,st,cl||'#1a1b1d',{p:3.6,n:12})};
  if(!o.scooter){
    // chasis: tubo de cabeza, viga, cuna y subchasis
    tubo(A,[0,.7,FK(.7)-.05],[0,yt-.02,zt-.03],.035,o.cha||MNEG,10);tubo(A,[0,.8,FK(.8)-.06],[0,o.as-.14,-.12],.03,o.cha||MNEG,8);tubos(A,[.03,.72,FK(.72)-.06],[.07,.28,.24],.017,o.cha||MNEG);tubos(A,[.07,.28,.24],[.08,.24,-.16],.017,o.cha||MNEG);
    tubos(A,[.09,.3,-.2],[.09,o.as-.12,-.2],.02,o.cha||MNEG);tubos(A,[.09,.42,-.22],[.1,o.as-.09,zr+.06],.015,o.cha||MNEG);tubos(A,[.08,o.as-.1,-.1],[.09,o.as-.05,zr-.08],.015,o.cha||MNEG);
    // motor: cárter, tapas redondas, cilindro con aletas y culata
    const ez=o.ez||.02,ey=.33+(o.eh||0),ci=o.ci===undefined?.32:o.ci;addGeo(A,rbox(.2,.2,.36,.06),mot,mx(0,ey,ez));for(const [s,z,r,w] of [[1,ez+.08,.085,.05],[-1,ez+.06,.1,.055],[1,ez-.1,.06,.045],[-1,ez-.1,.05,.035]]){const g=new THREE.CylinderGeometry(r*.86,r,w,18);g.rotateZ(-s*Math.PI/2);addGeo(A,g,o.tap||mot,mx(s*(.1+w/2),ey+.01,z))}
    const cy=(k)=>[ey+.1+k*Math.cos(ci),ez+.09+k*Math.sin(ci)];for(let i=0;i<7;i++){const [y,z]=cy(i*.024);addGeo(A,rbox(.19,.011,.19,.004),ale,mx(0,y,z,ci,0,0))}{const [y,z]=cy(.07);addGeo(A,new THREE.BoxGeometry(.14,.18,.14),mot,mx(0,y,z,ci,0,0));const [y2,z2]=cy(.195);addGeo(A,rbox(.16,.075,.16,.025),mot,mx(0,y2,z2,ci,0,0));addGeo(A,rbox(.1,.03,.1,.01),ale,mx(0,y2+.045,z2+.01,ci,0,0))}
    addGeo(A,rbox(.08,.08,.12,.02),'#34363a',mx(0,ey+.24,ez-.07));// carburador
    // escape
    const [hy,hz]=cy(.18),ec=o.ec||MCH,X=-.12,E=o.esc||'largo';const P0=[-.04,hy-.02,hz+.09];
    if(E==='largo'){cano(A,[P0,[-.07,hy-.1,hz+.14],[-.1,.27,ez+.22],[X,.23,ez+.1],[X-.03,.24,-.2]],.018,ec);const a=[X-.03,.235,-.18],b=[X-.05,.3,zr-.2];tubo(A,a,[X-.035,.25,-.32],.02,ec,12,.045);tubo(A,[X-.035,.25,-.32],b,.045,ec,14,.05);tubo(A,b,[b[0],b[1]+.004,b[2]-.03],.03,'#111',10)}
    else if(E==='corto'){cano(A,[P0,[-.08,hy-.12,hz+.14],[-.1,.25,ez+.2],[X,.2,ez-.02],[X-.02,.22,-.26]],.02,'#3a3c40');cuerpo(A,[[-.66,.36,.5,.04],[-.5,.3,.47,.058],[-.3,.2,.34,.052],[-.2,.18,.28,.03]],'#1d1e20',{x:-.17,solo:true,n:8})}
    else if(E==='alto'){cano(A,[P0,[-.09,hy-.06,hz+.15],[-.12,.36,ez+.26],[-.13,.4,ez-.02],[-.13,.58,-.3]],.018,'#6f7378');tubo(A,[-.13,.57,-.29],[-.155,.63,-.4],.02,MNEG,12,.05);tubo(A,[-.155,.63,-.4],[-.17,.76,zr-.12],.05,o.ec||MNEG,14,.052);tubo(A,[-.17,.76,zr-.12],[-.171,.766,zr-.15],.028,'#6f7378',10);tubo(A,[-.2,.67,-.44],[-.215,.75,zr],.012,'#b9bdc2',6)}
    else if(E==='panza'){cano(A,[P0,[-.05,hy-.12,hz+.13],[-.04,.24,ez+.24],[-.03,.17,ez+.1]],.02,'#5b5f65');addGeo(A,rbox(.2,.1,.36,.035),'#2a2c2f',mx(-.01,.17,-.1));tubo(A,[-.1,.17,-.18],[-.15,.2,-.32],.03,'#8d9196',10)}
    // brazo trasero, cadena y amortiguadores
    tubos(A,[.085,.34,-.2],[.09,o.rR,zr],.02,o.bra||MNEG,6);addGeo(A,rbox(.03,.075,-zr-.2,.012),o.cad||MNEG,mx(.11,o.rR+.05,(zr-.2)/2-.01));
    if(o.mono){tubo(A,[0,.36,-.33],[0,.62,-.26],.032,o.mono,10);for(let k=0;k<5;k++)addGeo(A,new THREE.TorusGeometry(.036,.006,5,12).applyMatrix4(mx(0,0,0,Math.PI/2)),'#e8e8e8',mx(0,.4+k*.045,-.32+k*.012))}
    else for(const s of [1,-1]){const a=[s*.125,o.rR+.02,zr+.02],b=[s*.125,o.as-.1,zr+.14];tubo(A,a,b,.014,MCH,7);for(let k=0;k<8;k++){const t=.28+k*.075;addGeo(A,new THREE.TorusGeometry(.027,.006,4,10).applyMatrix4(mx(0,0,0,Math.PI/2-.3)),o.res||MCH,mx(a[0],a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t))}}
    // estribos y gato
    for(const s of [1,-1]){tubo(A,[s*.1,.29,pz+.0],[s*.25,.29,pz],.013,'#111',6);tubo(A,[s*.1,.42,o.rpz||-.5],[s*.23,.42,o.rpz||-.5],.011,'#111',6)}tubo(A,[.11,.23,-.1],[.15,.2,-.36],.011,'#333',6);tubo(A,[.13,.31,pz+.02],[.15,.27,pz+.17],.008,MCH,5);
    // horquilla
    for(const s of [1,-1]){const x=s*(o.hx||.085);tubo(A,[x,o.rF-.02,zf+.01],[x,o.rF+.3,FK(o.rF+.3)+.01],o.inv?.022:.029,o.inv?MCH:o.bot||'#8d9196',9);tubo(A,[x,o.rF+.28,FK(o.rF+.28)+.01],[x,yt+.03,zt],o.inv?.029:.018,o.inv||MCH,9);
      if(o.fue)for(let k=0;k<7;k++)addGeo(A,new THREE.TorusGeometry(.03,.012,5,10).applyMatrix4(mx(0,0,0,Math.PI/2+.44)),'#1a1b1d',mx(x,o.rF+.3+k*.03,FK(o.rF+.3+k*.03)+.01))}
    for(const y of [yt,o.rF+.44])addGeo(A,rbox(.23,.035,.09,.012),MNEG,mx(0,y,FK(y),.0,0,0))}
  // manubrio, puños, manijas, espejos
  const bc=o.bc||MNEG;if(!o.scooter){tubos(A,[0,yt+.04,zt],[.1,yt+.05,zt-.0],.013,bc);tubos(A,[.1,yt+.05,zt],[.2,my-.01,mz+.03],.013,bc);tubos(A,[.2,my-.01,mz+.03],[mw,my,mz-.01],.013,bc);if(o.trave)tubo(A,[-.16,my-.03,mz+.03],[.16,my-.03,mz+.03],.011,bc)}
  for(const s of [1,-1]){tubo(A,[s*(mw-.1),my,mz+.005],[s*(mw+.025),my,mz-.015],.019,'#111214',9);addGeo(A,rbox(.05,.045,.05,.012),'#1b1c1e',mx(s*(mw-.13),my,mz+.01));tubo(A,[s*(mw-.12),my-.005,mz+.05],[s*(mw+.02),my-.01,mz+.055],.006,'#9da1a6',5);
    const e=o.esp||[.05,.16];tubo(A,[s*(mw-.13),my+.02,mz+.01],[s*(mw-.13+e[0]),my+e[1],mz],.006,'#1b1c1e',5);addGeo(A,rbox(o.espR?.085:.12,o.espR?.085:.07,.022,o.espR?.04:.025),'#1b1c1e',mx(s*(mw-.1+e[0]),my+e[1]+.025,mz,.1,-s*.15,0));addGeo(A,new THREE.BoxGeometry(.075,.045,.003),'#a9bccb',mx(s*(mw-.1+e[0]),my+e[1]+.025,mz-.013,.1,-s*.15,0))}
  o.dib(c);
  const rb=o.rin||'#1d1e20',wh=(z,r,w,f)=>({x:0,z,r,w,front:f,spokes:o.asp||5,style:o.rayos?'rayos':'aspas',doble:o.doble,disco:f?o.dF===undefined?.13:o.dF:o.dR||0,rin:o.rayos?o.rin||MCH:rb,alto:o.alto,moto:true});
  return{A,glass:[],head:[toGeo(HL)],tail:[toGeo(TL)],plates:c.plates,extra:c.extra,wheels:[wh(zf,o.rF,o.wF,true),wh(zr,o.rR,o.wR,false)],seat:{x:0,y:o.as-.01+(o.sy||0),z:o.sz||-.17,rz:o.srz||-.55},
    ctl:Object.assign({bar:[mw-.01,my+.025,mz-.0],feet:[[.2,.4,pz],[-.2,.4,pz]],rfeet:[[.2,.52,(o.rpz||-.5)-.02],[-.2,.52,(o.rpz||-.5)-.02]],lean:o.lean===undefined?.2:o.lean,rlean:.12,moto:true,top:o.as+.16},o.ctl),len:o.L,wid:o.ancho||.74,roof:1.2,moto:true,comun:true}}
const caja=(A,w,h,d,r,col,x,y,z,rx)=>addGeo(A,rbox(w,h,d,r),col,mx(x,y,z,rx||0,0,0));
const reloj=(A,x,y,z,r,t)=>{const g=new THREE.CylinderGeometry(r,r*.85,.045,16);addGeo(A,g,'#1b1c1e',mx(x,y,z,t||-.7,0,0));const f=new THREE.CylinderGeometry(r*.84,r*.84,.003,16);addGeo(A,f,'#dfe3e6',mx(x,y+.024*Math.cos(t||-.7),z+.024*Math.sin(t||-.7),t||-.7,0,0))};
const pantalla=(A,y,z,w)=>{caja(A,w||.15,.03,.09,.012,'#111214',0,y,z,.7);addGeo(A,new THREE.BoxGeometry((w||.15)-.03,.003,.06),'#5f8f9c',mx(0,y+.013,z-.012,.7,0,0))};
// faro redondo cromado (GN, NKD)
function faroRedondo(c,y,z,r,aroC){const {A,HL}=c;const g=new THREE.SphereGeometry(r,16,10,0,TAU,0,Math.PI/2);g.rotateX(-Math.PI/2);addGeo(A,g,aroC===MCH?MCH:MNEG,mx(0,y,z,0,0,0,1,1,1.1));addGeo(A,new THREE.TorusGeometry(r,.01,7,22),aroC,mx(0,y,z));const f=new THREE.SphereGeometry(r*.96,16,6,0,TAU,0,Math.PI/2);f.rotateX(Math.PI/2);addGeo(HL,f,'#fff',mx(0,y,z,0,0,0,1,1,.28))}
// ---- Bajaj Boxer CT100
function dBoxer(c){const {A,col,ac,zr,zf,FK}=c;
  const t=cuerpo(A,[[-.1,.74,.83,.07],[0,.7,.88,.115],[.14,.68,.925,.135],[.27,.7,.915,.12],[.36,.77,.88,.06]],col);franja(A,t,[[-.04,.76],[.1,.735],[.28,.75],[.31,.79],[.1,.79],[-.05,.8]],ac);letras(A,t,'BOXER',.13,.83,.04,'#f1f1ee');addGeo(A,new THREE.CylinderGeometry(.032,.036,.02,12),MCH,mx(0,.93,.15));
  c.asiento([[-.83,.76,.81,.09],[-.72,.74,.825,.125],[-.4,.73,.815,.128],[-.12,.73,.8,.115],[-.02,.74,.8,.07]]);cuerpo(A,[[-.8,.735,.77,.1],[-.4,.72,.755,.132],[-.05,.72,.755,.1]],'#c6cacf',{n:6,p:4});
  const l=tapa(A,[[-.12,.72],[-.42,.72],[-.5,.66],[-.38,.5],[-.2,.48],[-.12,.56]],.06,.135,col);letras(A,l,'CT100',-.3,.63,.035,ac);
  cuerpo(A,[[zr-.3,.6,.7,.05],[zr-.16,.62,.75,.085],[zr+.05,.64,.76,.095],[-.42,.66,.75,.08]],col);guarda(A,zr,.33,.335,.075,1.5,2.75,MNEG,.03);guarda(A,zf,.29,.325,.062,.75,2.75,col,.035);
  // parrilla trasera cromada
  tubos(A,[.12,.8,-.45],[.12,.83,zr-.26],.01,MCH);tubo(A,[-.12,.83,zr-.26],[.12,.83,zr-.26],.01,MCH);for(let k=0;k<3;k++)tubo(A,[-.12,.825,zr-.02-k*.08],[.12,.825,zr-.02-k*.08],.007,MCH,5);
  // careta con faro casi cuadrado y visera
  const z=c.zt+.12;cuerpo(A,[[z-.16,.84,1.0,.07],[z-.06,.78,1.03,.115],[z+.03,.8,1.0,.105],[z+.06,.82,.97,.09]],col,{p:3.4});c.luz(frente(z+.062,.89,.12,1.2),[[-.082,.83],[.082,.83],[.09,.95],[-.09,.95]]);addGeo(A,rbox(.17,.09,.012,.005),'#39434a',mx(0,1.045,z-.01,-.6,0,0));reloj(A,-.05,1.04,c.zt+.0,.045);reloj(A,.05,1.04,c.zt+.0,.045);
  c.dire(.13,.88,z-.04);const F=frente(zr-.3,.65,.2,1,-1);c.stop(F,[[-.06,.615],[.06,.615],[.06,.685],[-.06,.685]],.012);c.dire(.12,.63,zr-.24);guarda(A,zr,.33,.36,.05,2.6,3.0,MNEG);c.placa(.51,zr-.34)}
// ---- AKT NKD 125
function dNKD(c){const {A,col,ac,zr,zf}=c;
  const t=cuerpo(A,[[-.1,.72,.82,.07],[0,.68,.88,.12],[.12,.66,.94,.15],[.26,.68,.95,.145],[.37,.76,.9,.07]],col,{p:2.8});franja(A,t,[[.02,.74],[.3,.76],[.33,.84],[.24,.9],[.2,.83],[.0,.79]],ac);letras(A,t,'AKT',.1,.86,.038,'#f1f1ee');addGeo(A,new THREE.CylinderGeometry(.034,.038,.02,12),MNEG,mx(0,.955,.18));
  tapa(A,[[.36,.82],[.4,.7],[.28,.58],[.16,.62],[.18,.76]],.1,.165,MNEG,{k:-.1});
  c.asiento([[-.8,.8,.845,.07],[-.68,.75,.85,.115],[-.42,.72,.81,.125],[-.2,.71,.765,.13],[-.03,.72,.785,.08]]);
  const l=tapa(A,[[-.06,.7],[-.42,.71],[-.5,.66],[-.34,.52],[-.14,.5]],.06,.14,col);letras(A,l,'NKD125',-.26,.62,.034,'#f1f1ee');
  cuerpo(A,[[zr-.22,.7,.8,.045],[zr-.06,.68,.79,.09],[-.42,.68,.76,.115]],col);tubos(A,[.11,.8,-.5],[.1,.86,zr-.14],.012,MNEG);tubo(A,[-.1,.86,zr-.14],[.1,.86,zr-.14],.012,MNEG);
  guarda(A,zr,.33,.34,.07,1.6,2.7,MNEG);guarda(A,zf,.3,.325,.062,.9,2.5,col,.03);faroRedondo(c,.9,c.zt+.13,.092,MNEG);addGeo(A,rbox(.16,.09,.012,.005),MNEG,mx(0,1.02,c.zt+.09,-.7,0,0));reloj(A,0,1.04,c.zt+.01,.055);c.dire(.13,.86,c.zt+.1);
  c.stop(frente(zr-.222,.75,.4,1.5,-1),[[-.05,.715],[.05,.715],[.055,.775],[-.055,.775]],.012);tubo(A,[0,.7,zr-.16],[0,.56,zr-.31],.018,MNEG);c.dire(.11,.64,zr-.24);c.placa(.55,zr-.32)}
// ---- Suzuki GN 125
function dGN(c){const {A,col,ac,zr,zf}=c;
  const t=cuerpo(A,[[-.12,.72,.79,.05],[0,.7,.85,.1],[.14,.7,.915,.135],[.27,.72,.92,.125],[.38,.79,.88,.05]],col,{p:2.2});franja(A,t,[[-.02,.775],[.32,.8],[.32,.812],[-.02,.787]],ac);franja(A,t,[[.0,.76],[.3,.785],[.3,.79],[.0,.765]],ac);letras(A,t,'SUZUKI',.15,.85,.036,'#f1f1ee');addGeo(A,new THREE.CylinderGeometry(.034,.038,.02,12),MCH,mx(0,.925,.19));
  c.asiento([[-.84,.8,.86,.09],[-.7,.76,.875,.13],[-.46,.74,.855,.135],[-.36,.72,.79,.14],[-.18,.71,.75,.14],[-.04,.71,.77,.08]]);tubos(A,[.13,.78,-.55],[.12,.93,zr-.24],.011,MCH);tubo(A,[-.12,.93,zr-.24],[.12,.93,zr-.24],.011,MCH);
  const l=tapa(A,[[-.1,.7],[-.4,.71],[-.44,.6],[-.3,.5],[-.12,.52]],.06,.13,col);letras(A,l,'GN125',-.26,.62,.036,ac);
  guarda(A,zr,.32,.335,.08,1.2,2.95,MCH,.035);guarda(A,zf,.305,.33,.065,.7,2.8,MCH,.03);faroRedondo(c,.92,c.zt+.13,.095,MCH);for(const s of [1,-1])reloj(A,s*.065,1.05,c.zt+.03,.05);
  c.dire(.15,.92,c.zt+.07);c.stop(frente(zr-.33,.63,.2,1.2,-1),[[-.055,.6],[.055,.6],[.055,.665],[-.055,.665]],.03);caja(A,.12,.09,.06,.02,MCH,0,.635,zr-.3);c.dire(.13,.64,zr-.28);c.placa(.5,zr-.35)}
// ---- Yamaha NMAX 155
function dNMAX(c){const {A,HL,TL,col,ac,zr,zf,FK}=c;
  // horquilla corta, piso con túnel y motor con el brazo atrás
  for(const s of [1,-1])tubo(A,[s*.085,.25,zf+.01],[s*.07,.56,FK(.56)],.024,'#2a2c2f',9);guarda(A,zf,.27,.295,.07,.55,2.7,MNEG,.05);
  const f=cuerpo(A,[[zf-.38,.36,.84,.2],[zf-.26,.4,.98,.235],[zf-.1,.46,1.0,.225],[zf+.06,.56,.95,.17],[zf+.17,.64,.86,.09],[zf+.21,.7,.78,.03]],col,{p:2.7,n:16});
  tapa(A,[[zf-.4,.36],[zf-.18,.46],[zf-.12,.62],[zf-.26,.74],[zf-.4,.66]],.12,.225,MNEG);
  const F=frente(zf+.17,.78,.35,3.6);for(const P of [[[.035,.72],[.15,.78],[.185,.88],[.1,.85],[.04,.79]]])for(const s of [1,-1]){const Q=P.map(q=>[q[0]*s,q[1]]);panel(A,F,Q.map(q=>[q[0]*1.1,(q[1]-.79)*1.18+.79]),.03,'#15171a',{one:true,hondo:.07});panel(HL,F,Q,.038,'#fff',{one:true})}
  panel(A,frente(zf+.2,.7,.2,3.4),[[0,.6],[.1,.62],[.13,.69],[0,.7]],.03,MNEG,{hondo:.08});
  // parabrisas ahumado y manubrio tapado
  addGeo(A,new THREE.CylinderGeometry(.2,.24,.26,12,1,true,-.75,1.5),'#30383e',mx(0,1.02,zf-.25,-.5,0,0));addGeo(A,new THREE.CylinderGeometry(.196,.236,.26,12,1,true,-.75,1.5).applyMatrix4(mx(0,0,0,0,0,0,1,1,1)).scale(-1,1,1),'#30383e',mx(0,1.02,zf-.255,-.5,0,0));
  cuerpo(A,[[c.mz-.06,c.my-.05,c.my+.03,.09],[c.mz+.03,c.my-.07,c.my+.04,.17],[c.mz+.12,c.my-.06,c.my+.02,.1]],MNEG);for(const s of [1,-1])tubo(A,[s*.1,c.my-.01,c.mz+.03],[s*.26,c.my,c.mz+.01],.02,MNEG,8);pantalla(A,c.my+.045,c.mz-.0,.14);tubo(A,[0,.8,zf-.3],[0,c.my,c.mz+.03],.04,MNEG,8);
  cuerpo(A,[[-.3,.2,.62,.15],[-.1,.2,.5,.12],[.12,.2,.5,.11],[zf-.36,.24,.62,.14]],MNEG,{p:3.2});for(const s of [1,-1]){addGeo(A,rbox(.15,.04,.66,.015),'#26282b',mx(s*.19,.27,.03));addGeo(A,rbox(.15,.03,.2,.012),'#26282b',mx(s*.19,.36,.4,-.7,0,0))}
  tapa(A,[[.34,.3],[-.32,.3],[-.36,.24],[.3,.22]],.2,.275,col);
  const l=cuerpo(A,[[zr-.31,.68,.76,.05],[zr-.2,.62,.8,.12],[zr+.06,.5,.78,.17],[-.3,.42,.74,.185],[-.12,.4,.7,.15],[-.04,.46,.66,.08]],col,{p:3});franja(A,l,[[-.1,.48],[-.42,.5],[-.6,.58],[-.42,.56],[-.1,.55]],MNEG);letras(A,l,'NMAX',-.36,.64,.045,ac);
  c.asiento([[zr-.2,.8,.87,.09],[zr,.76,.875,.15],[-.42,.74,.84,.165],[-.3,.72,.775,.17],[-.1,.7,.765,.13],[.0,.68,.74,.07]]);tubos(A,[.12,.82,zr-.0],[.1,.89,zr-.24],.014,MNEG);tubo(A,[-.1,.89,zr-.24],[.1,.89,zr-.24],.014,MNEG);
  caja(A,.16,.17,.5,.05,'#34363a',.1,.29,zr+.18);caja(A,.12,.16,.3,.05,'#4a4d52',-.02,.32,-.3);tubo(A,[-.17,.3,zr+.22],[-.18,.42,zr-.2],.052,'#1d1e20',14,.062);tubo(A,[-.205,.33,zr+.18],[-.215,.41,zr-.12],.034,'#b9bdc2',8);tubos(A,[.13,.28,zr],[.13,.6,zr+.07],.016,'#d8a634',8);guarda(A,zr,.27,.31,.08,1.7,2.9,MNEG);
  const R=frente(zr-.31,.72,.3,2,-1);c.stop(R,[[-.09,.69],[.09,.69],[.1,.75],[-.1,.75]],.012);tubo(A,[0,.66,zr-.22],[0,.5,zr-.34],.025,MNEG);c.dire(.1,.6,zr-.26);c.placa(.5,zr-.36)}
// ---- deportivas sin carenado: piezas parecidas, dibujo distinto
function colaDep(c,o){const {A,zr}=c;tubo(A,[0,o.y-.02,zr-.06],[0,o.y-.2,zr-.24],.022,MNEG);c.dire(.11,o.y-.13,zr-.17);c.placa(o.y-.23,zr-.27);guarda(A,zr,c.o.rR,c.o.rR+.03,c.o.wR/2+.01,1.55,2.35,MNEG)}
function dNS(c){const {A,col,ac,zr,zf}=c;
  const t=cuerpo(A,[[-.12,.76,.83,.07],[-.02,.72,.9,.13],[.1,.7,.975,.165],[.24,.72,.985,.16],[.36,.8,.93,.08]],col,{p:3});
  const e=tapa(A,[[.02,.8],[.3,.9],[.5,.79],[.44,.68],[.28,.56],[.18,.64],[.1,.7]],.1,.195,col,{k:.12,b:.02});tapa(A,[[.2,.7],[.4,.66],[.3,.5],[.2,.52]],.1,.18,MNEG);letras(A,e,'PULSAR',.24,.79,.034,'#f1f1ee',{off:.004});franja(A,t,[[.0,.86],[.28,.93],[.3,.955],[.0,.885]],ac);
  // chasis perimetral
  tapa(A,[[.36,.8],[.36,.7],[-.16,.44],[-.24,.46],[-.2,.58]],.085,.12,'#3a3d42');
  c.asiento([[-.5,.78,.815,.12],[-.36,.75,.81,.14],[-.16,.74,.8,.125],[-.02,.76,.83,.07]]);c.asiento([[-.8,.9,.945,.05],[-.7,.85,.95,.1],[-.54,.82,.92,.11],[-.47,.8,.86,.09]]);
  const l=cuerpo(A,[[zr-.26,.86,.9,.02],[zr-.14,.8,.9,.07],[-.6,.72,.85,.115],[-.38,.66,.77,.13],[-.2,.66,.74,.08]],col,{p:3});letras(A,l,'NS200',-.4,.725,.036,ac);tubos(A,[.1,.88,-.62],[.09,.95,zr-.1],.012,MNEG);
  cuerpo(A,[[-.18,.14,.24,.09],[.05,.11,.3,.13],[.24,.18,.4,.1],[.32,.3,.44,.03]],col,{p:3});// quilla
  guarda(A,zf,.3,.325,.068,.9,2.6,col,.06);
  // faro en cuña con dos pilotos
  const z=c.zt+.15;cuerpo(A,[[z-.16,.86,1.03,.08],[z-.05,.76,1.05,.13],[z+.04,.78,.96,.1],[z+.09,.81,.88,.05]],col,{p:2.8});const F=frente(z+.07,.87,.35,2.4);panel(A,F,[[0,.755],[.07,.79],[.115,.93],[.05,.965],[0,.955]],.02,'#15171a',{hondo:.08});c.luz(F,[[-.05,.79],[.05,.79],[.062,.865],[-.062,.865]],.028);for(const s of [1,-1])panel(c.HL,F,[[.02*s,.885],[.09*s,.915],[.095*s,.935],[.025*s,.905]],.028,'#fff',{one:true});
  addGeo(A,rbox(.15,.1,.01,.004),'#30383e',mx(0,1.07,z-.05,-.7,0,0));pantalla(A,1.045,c.zt+.02,.16);c.dire(.15,.86,c.zt+.09);
  const R=frente(zr-.25,.875,.3,3,-1);for(const s of [1,-1])panel(c.TL,R,[[.012*s,.835],[.03*s,.84],[.055*s,.895],[.036*s,.9]],.02,'#fff',{one:true});colaDep(c,{y:.84})}
function dFZ(c){const {A,col,ac,zr,zf}=c;
  const t=cuerpo(A,[[-.12,.74,.82,.08],[-.02,.7,.9,.14],[.1,.67,.98,.185],[.24,.69,.99,.18],[.37,.79,.92,.09]],col,{p:3});franja(A,t,[[-.02,.76],[.2,.74],[.32,.8],[.3,.84],[.18,.79],[-.03,.81]],ac);letras(A,t,'YAMAHA',.12,.88,.034,'#f1f1ee');
  const e=tapa(A,[[.12,.76],[.34,.84],[.47,.74],[.4,.58],[.26,.54],[.16,.62]],.1,.2,MNEG,{b:.02,k:.1});letras(A,e,'FZ',.3,.7,.055,ac);
  c.asiento([[-.8,.86,.91,.06],[-.68,.8,.91,.11],[-.46,.75,.86,.13],[-.34,.72,.795,.15],[-.16,.71,.785,.14],[-.02,.73,.81,.08]]);
  cuerpo(A,[[zr-.22,.81,.88,.03],[zr-.08,.76,.86,.08],[-.52,.68,.81,.125],[-.3,.6,.74,.13],[-.14,.58,.7,.07]],col,{p:3});tapa(A,[[-.12,.6],[-.36,.64],[-.42,.56],[-.28,.46],[-.14,.46]],.06,.135,MNEG);tubos(A,[.11,.86,-.6],[.09,.93,zr-.12],.013,MNEG);tubo(A,[-.09,.93,zr-.12],[.09,.93,zr-.12],.013,MNEG);
  cuerpo(A,[[-.1,.15,.22,.08],[.08,.13,.28,.11],[.26,.2,.38,.07]],MNEG,{p:3});guarda(A,zf,.3,.325,.072,.85,2.6,MNEG,.06);
  // careta baja y ancha con luz al centro
  const z=c.zt+.15;cuerpo(A,[[z-.15,.86,1.0,.09],[z-.04,.78,1.01,.135],[z+.04,.8,.95,.12],[z+.07,.83,.9,.08]],MNEG,{p:3});const F=frente(z+.07,.88,.3,2.2);panel(A,F,[[0,.8],[.06,.8],[.13,.87],[.12,.96],[0,.975]],.02,col,{hondo:.08});panel(A,F,[[0,.81],[.055,.81],[.1,.87],[.095,.91],[0,.92]],.026,'#15171a');c.luz(F,[[-.04,.825],[.04,.825],[.055,.885],[-.055,.885]],.034);for(const s of [1,-1])panel(c.HL,F,[[.07*s,.93],[.112*s,.94],[.12*s,.89],[.105*s,.89],[.1*s,.922]],.028,'#fff',{one:true});
  pantalla(A,1.03,c.zt+.02,.14);c.dire(.15,.85,c.zt+.09);c.stop(frente(zr-.215,.85,.35,2.4,-1),[[-.05,.82],[.05,.82],[.065,.87],[-.065,.87]],.018);colaDep(c,{y:.81})}
function dGixxer(c){const {A,col,ac,zr,zf}=c;
  const t=cuerpo(A,[[-.12,.75,.83,.07],[-.02,.71,.9,.13],[.1,.69,.975,.17],[.24,.7,.985,.165],[.36,.79,.93,.08]],col,{p:3});
  const e=tapa(A,[[.0,.84],[.26,.9],[.5,.76],[.45,.7],[.3,.7],[.2,.58],[.12,.66]],.1,.2,ac,{b:.02,k:.1});letras(A,t,'SUZUKI',.12,.89,.028,'#f1f1ee');letras(A,e,'GIXXER',.22,.79,.036,col===ac?'#f1f1ee':col,{off:.004});tapa(A,[[.2,.68],[.4,.68],[.32,.5],[.2,.5]],.1,.17,MNEG);
  c.asiento([[-.8,.87,.915,.06],[-.68,.82,.915,.11],[-.48,.77,.87,.125],[-.36,.74,.805,.145],[-.16,.73,.795,.13],[-.02,.75,.82,.07]]);
  cuerpo(A,[[zr-.24,.84,.89,.025],[zr-.1,.78,.87,.075],[-.54,.7,.82,.12],[-.3,.63,.75,.125],[-.14,.62,.71,.07]],col,{p:3});tapa(A,[[-.36,.76],[zr-.06,.83],[zr-.02,.79],[-.4,.7]],.1,.135,ac,{b:.006});tubos(A,[.11,.88,-.6],[.085,.94,zr-.12],.013,MNEG);
  cuerpo(A,[[-.14,.14,.22,.08],[.06,.12,.29,.115],[.26,.2,.4,.07]],ac,{p:3});guarda(A,zf,.3,.325,.068,.9,2.6,col,.06);
  // doble salida de escape
  for(const y of [.4,.47]){const g=new THREE.CylinderGeometry(.022,.022,.03,12);g.rotateX(Math.PI/2);addGeo(A,g,MCH,mx(-.0,0,0).setPosition(-.15,y,-.665))}
  // faro ovalado de ocho lados
  const z=c.zt+.15;cuerpo(A,[[z-.15,.87,1.02,.085],[z-.04,.77,1.04,.13],[z+.05,.79,.98,.11],[z+.08,.82,.93,.07]],col,{p:3});const F=frente(z+.08,.88,.25,2);panel(A,F,[[0,.785],[.06,.79],[.1,.835],[.105,.92],[.065,.97],[0,.975]],.02,'#15171a',{hondo:.08});c.luz(F,[[-.045,.805],[.045,.805],[.07,.84],[-.07,.84]],.028);c.luz(F,[[-.07,.865],[.07,.865],[.065,.91],[-.065,.91]],.028);
  addGeo(A,rbox(.14,.08,.01,.004),MNEG,mx(0,1.055,z-.05,-.7,0,0));pantalla(A,1.035,c.zt+.02,.15);c.dire(.15,.86,c.zt+.09);c.stop(frente(zr-.235,.865,.35,2.6,-1),[[-.055,.845],[.055,.845],[.04,.885],[-.04,.885]],.018);colaDep(c,{y:.83})}
function dRaider(c){const {A,col,ac,zr,zf}=c;
  const t=cuerpo(A,[[-.12,.74,.82,.07],[-.02,.7,.89,.125],[.1,.68,.96,.16],[.24,.7,.97,.155],[.36,.79,.91,.08]],col,{p:3});
  const e=tapa(A,[[.04,.8],[.3,.87],[.46,.8],[.42,.7],[.32,.66],[.3,.54],[.2,.56],[.14,.68]],.1,.19,col,{b:.02,k:.1});tapa(A,[[.3,.84],[.44,.79],[.4,.7],[.34,.7]],.15,.2,MNEG,{b:.008});letras(A,e,'RAIDER',.2,.765,.036,'#f1f1ee',{off:.004});franja(A,t,[[.0,.84],[.28,.91],[.29,.935],[.0,.87]],MNEG);
  c.asiento([[-.5,.76,.795,.12],[-.34,.73,.785,.145],[-.16,.72,.78,.13],[-.02,.74,.81,.07]]);c.asiento([[-.82,.86,.9,.05],[-.7,.82,.905,.1],[-.54,.79,.88,.115],[-.47,.77,.82,.09]]);
  const l=cuerpo(A,[[zr-.24,.82,.87,.03],[zr-.1,.77,.86,.075],[-.56,.69,.82,.12],[-.3,.62,.74,.125],[-.14,.6,.7,.07]],col,{p:3});letras(A,l,'TVS',-.42,.72,.034,'#f1f1ee');tapa(A,[[-.12,.6],[-.38,.64],[-.42,.56],[-.28,.46],[-.14,.46]],.06,.135,MNEG);tubos(A,[.11,.84,-.62],[.09,.92,zr-.12],.013,MNEG);tubo(A,[-.09,.92,zr-.12],[.09,.92,zr-.12],.013,MNEG);
  cuerpo(A,[[-.08,.15,.22,.07],[.1,.14,.29,.1],[.26,.22,.38,.06]],MNEG,{p:3});guarda(A,zf,.3,.325,.066,.9,2.6,MNEG,.05);
  // cara de robot: luz en H con cejas
  const z=c.zt+.15;cuerpo(A,[[z-.15,.86,1.02,.085],[z-.04,.75,1.03,.13],[z+.05,.77,.96,.11],[z+.08,.8,.9,.07]],col,{p:2.8});const F=frente(z+.08,.87,.3,2.2);panel(A,F,[[0,.77],[.05,.77],[.075,.83],[.12,.88],[.115,.965],[.06,.95],[0,.945]],.02,'#15171a',{hondo:.08});for(const s of [1,-1])panel(c.HL,F,[[.05*s,.865],[.105*s,.9],[.108*s,.95],[.09*s,.945],[.085*s,.912],[.05*s,.89]],.028,'#fff',{one:true});c.luz(F,[[-.05,.865],[.05,.865],[.05,.88],[-.05,.88]],.028);c.luz(F,[[-.03,.79],[.03,.79],[.042,.84],[-.042,.84]],.028);
  addGeo(A,rbox(.14,.09,.01,.004),MNEG,mx(0,1.05,z-.05,-.7,0,0));pantalla(A,1.03,c.zt+.02,.15);c.dire(.15,.85,c.zt+.09);const R=frente(zr-.235,.845,.35,2.6,-1);for(const s of [1,-1])panel(c.TL,R,[[.01*s,.835],[.06*s,.85],[.06*s,.87],[.04*s,.865],[.01*s,.85]],.018,'#fff',{one:true});colaDep(c,{y:.82})}
// ---- doble propósito: Honda XR150L y Suzuki DR 150
function dTrail(c,q){const {A,col,ac,zr,zf}=c,as=c.o.as;
  const t=cuerpo(A,[[-.08,as-.06,as+.0,.06],[.02,.76,.93,.105],[.14,.72,1.0,.13],[.26,.74,1.01,.125],[.36,.84,.96,.06]],col,{p:2.7});addGeo(A,new THREE.CylinderGeometry(.036,.04,.025,12),MNEG,mx(0,1.01,.18));
  const e=tapa(A,q.ale,.09,.19,q.aleC||col,{b:.018,k:.12});letras(A,e,q.t1,q.tz,q.ty,.036,q.tc,{off:.004});
  c.asiento([[-.82,as+.0,as+.045,.08],[-.7,as-.05,as+.05,.115],[-.4,as-.08,as+.02,.12],[-.15,as-.09,as-.0,.11],[.0,as-.07,as+.04,.085],[.08,as-.02,as+.08,.05]]);
  const l=tapa(A,[[-.1,as-.08],[-.46,as-.07],[zr-.06,as-.03],[zr-.02,as-.09],[-.44,as-.24],[-.2,as-.28],[-.1,as-.2]],.07,.135,q.lat||ac,{k:.05});letras(A,l,q.t2,-.32,as-.145,.036,q.tl||col,{off:.004});
  // guardabarros altos, parrilla
  const fz=c.FK(.74);cuerpo(A,[[fz-.16,.7,.745,.05],[fz+.02,.715,.775,.085],[fz+.2,.7,.76,.08],[fz+.36,.655,.69,.045],[fz+.41,.64,.66,.015]],col,{p:3});cuerpo(A,[[zr-.36,as-.14,as-.11,.04],[zr-.2,as-.1,as-.05,.075],[zr,as-.07,as-.01,.09],[-.5,as-.07,as-.02,.09]],q.col||col,{p:3});
  tubos(A,[.11,as+.02,-.52],[.1,as+.09,zr-.05],.011,MNEG);tubos(A,[.1,as+.09,zr-.05],[.09,as+.09,zr-.24],.011,MNEG);for(let k=0;k<3;k++)tubo(A,[-.1,as+.09,zr-.06-k*.085],[.1,as+.09,zr-.06-k*.085],.009,MNEG,5);
  // careta con faro
  const z=c.zt+.12;cuerpo(A,[[z-.1,.86,1.04,.07],[z-.02,.8,1.09,.12],[z+.04,.82,1.05,.115],[z+.06,.85,1.0,.09]],q.car||col,{p:3.2});const F=frente(z+.078,.92,.22,1.6);panel(A,F,q.marco,.014,'#15171a',{hondo:.07});c.luz(F,q.luz,.022);pantalla(A,1.1,c.zt+.02,.13);c.dire(.15,.92,z-.05);
  // protector del motor
  tapa(A,[[.26,.4],[.3,.34],[.16,.2],[-.1,.2],[-.1,.23],[.14,.24]],.0,.1,'#8d9196',{b:.004});
  c.stop(frente(zr-.34,as-.14,.2,1.6,-1),[[-.05,as-.17],[.05,as-.17],[.05,as-.115],[-.05,as-.115]],.03);caja(A,.11,.07,.06,.02,MNEG,0,as-.14,zr-.315);c.dire(.12,as-.17,zr-.28);tubo(A,[0,as-.16,zr-.3],[0,as-.27,zr-.36],.018,MNEG);c.placa(as-.28,zr-.37)}
const dXR=c=>dTrail(c,{ale:[[.04,.86],[.28,.96],[.44,.84],[.38,.7],[.28,.6],[.2,.62],[.2,.76]],t1:'HONDA',tz:.26,ty:.84,tc:'#f1f1ee',t2:'XR150L',marco:[[0,.835],[.075,.84],[.09,.9],[.07,.995],[0,1.0]],luz:[[-.06,.855],[.06,.855],[.075,.9],[.058,.975],[-.058,.975],[-.075,.9]]});
const dDR=c=>dTrail(c,{ale:[[.02,.88],[.24,.97],[.5,.86],[.46,.78],[.34,.74],[.32,.58],[.2,.6],[.14,.74]],t1:'SUZUKI',tz:.29,ty:.85,tc:'#f1f1ee',lat:MNEG,tl:'#f1f1ee',t2:'DR150',marco:[[0,.83],[.05,.83],[.1,.89],[.1,.97],[.05,1.01],[0,1.01]],luz:[[-.04,.85],[.04,.85],[.08,.895],[.08,.96],[-.08,.96],[-.08,.895]]});
const MC={negro:'#18191b',rojo:'#b3151c',azul:'#1d4fa8',blanco:'#f0f0ed',gris:'#5d6167',vino:'#5c1219',amar:'#f2c500',mate:'#34373b',plata:'#aeb3b8',azn:'#12326e'};
// cols: [color, segundo color]
const MOTOS={
  boxer:{n:'Bajaj Boxer CT100',cols:[['negro','rojo'],['rojo','blanco'],['azul','plata'],['negro','azul']],L:1.945,wb:1.235,rF:.29,rR:.295,wF:.075,wR:.085,as:.8,my:1.02,mx_:.35,mz:.1,rk:.46,rayos:true,dF:0,esc:'largo',bc:MCH,cad:MNEG,sz:-.2,srz:-.56,lean:.1,dib:dBoxer},
  nkd:{n:'AKT NKD 125',cols:[['negro','rojo'],['rojo','negro'],['gris','negro'],['azul','negro']],L:1.98,wb:1.27,rF:.295,rR:.3,wF:.085,wR:.105,as:.77,my:1.02,mx_:.36,mz:.09,rk:.46,asp:6,dF:.12,esc:'largo',ec:'#2a2c2f',res:'#b3151c',sz:-.2,srz:-.56,lean:.12,dib:dNKD},
  gn:{n:'Suzuki GN 125',cols:[['negro','plata'],['vino','plata'],['azn','plata']],L:1.945,wb:1.28,rF:.305,rR:.29,wF:.075,wR:.1,as:.75,my:1.07,mx_:.35,mz:.13,rk:.5,asp:7,doble:true,rin:'#8d9196',dF:.12,esc:'largo',bc:MCH,mot:'#6f7378',ale:'#8d9196',tap:'#b9bdc2',espR:true,sz:-.24,srz:-.6,lean:.02,dib:dGN},
  nmax:{n:'Yamaha NMAX 155',cols:[['negro','plata'],['mate','amar'],['blanco','negro'],['azn','plata'],['vino','plata']],L:1.935,wb:1.34,rF:.265,rR:.275,wF:.11,wR:.13,as:.775,my:1.02,mx_:.34,mz:.05,rk:.46,scooter:true,asp:5,doble:true,dF:.115,dR:.115,alto:.09,sz:-.22,srz:-.6,rpz:-.42,pz:.08,lean:0,ctl:{feet:[[.19,.39,.16],[-.19,.39,.16]],rfeet:[[.2,.46,-.4],[-.2,.46,-.4]]},dib:dNMAX},
  ns200:{n:'Bajaj Pulsar NS200',cols:[['rojo','blanco'],['negro','plata'],['blanco','rojo'],['azul','blanco']],L:2.017,wb:1.363,rF:.3,rR:.31,wF:.1,wR:.13,as:.805,my:1.0,mx_:.35,mz:.05,asp:5,doble:true,dF:.15,dR:.115,esc:'panza',mono:'#b3151c',sz:-.2,srz:-.6,sy:.0,rpz:-.42,pz:-.2,lean:.3,dib:dNS},
  xr:{n:'Honda XR150L',cols:[['rojo','blanco'],['negro','blanco'],['blanco','rojo']],L:2.091,wb:1.362,rF:.335,rR:.315,wF:.09,wR:.11,as:.835,yt:.98,my:1.1,mx_:.38,mz:.07,rk:.47,rayos:true,rin:'#8d9196',dF:.12,esc:'alto',fue:true,mono:'#b3151c',trave:true,eh:.04,sz:-.18,srz:-.52,lean:.06,dib:dXR},
  fz:{n:'Yamaha FZ',cols:[['azn','plata'],['negro','rojo'],['mate','azul'],['rojo','negro']],L:1.99,wb:1.33,rF:.3,rR:.31,wF:.105,wR:.145,as:.79,my:1.0,mx_:.36,mz:.06,asp:5,dF:.14,dR:.11,esc:'corto',mono:'#26282b',sz:-.2,srz:-.58,rpz:-.44,pz:-.15,lean:.22,bot:'#26282b',dib:dFZ},
  dr:{n:'Suzuki DR 150',cols:[['azul','blanco'],['negro','blanco'],['blanco','azul']],L:2.11,wb:1.365,rF:.335,rR:.315,wF:.09,wR:.115,as:.84,yt:.98,my:1.1,mx_:.38,mz:.07,rk:.47,rayos:true,rin:'#1d1e20',dF:.125,dR:.11,esc:'alto',ec:'#8d9196',mono:'#d8a634',trave:true,bot:'#26282b',eh:.04,sz:-.18,srz:-.52,lean:.06,dib:dDR},
  gixxer:{n:'Suzuki Gixxer 150',cols:[['azul','negro'],['negro','rojo'],['rojo','negro'],['plata','negro']],L:2.02,wb:1.335,rF:.3,rR:.31,wF:.105,wR:.14,as:.795,my:1.0,mx_:.35,mz:.06,asp:3,doble:true,dF:.14,dR:.11,esc:'corto',mono:'#b3151c',sz:-.2,srz:-.58,rpz:-.44,pz:-.16,lean:.25,bot:'#26282b',dib:dGixxer},
  raider:{n:'TVS Raider 125',cols:[['amar','negro'],['rojo','negro'],['azul','negro'],['negro','rojo']],L:2.07,wb:1.326,rF:.295,rR:.3,wF:.085,wR:.105,as:.78,my:1.01,mx_:.36,mz:.07,asp:5,doble:true,dF:.13,esc:'corto',mono:'#b3151c',sz:-.2,srz:-.58,rpz:-.44,pz:-.13,lean:.18,bot:'#26282b',dib:dRaider}};
// el color llega como 'principal|segundo'
for(const k in MOTOS){SPEC[k]=col=>{const [a,b]=col.split('|');return moto(a,MOTOS[k],b)};CARROS[k]={nombre:MOTOS[k].n,colores:MOTOS[k].cols.map(q=>MC[q[0]]+'|'+MC[q[1]])}}
/* ---------- busetas y buses ----------
   de la calle: Chevrolet NPR y NKR, Hyundai County y Hino FC. De Transcaribe: articulado (troncal, 18 m), padrón (Scania con carrocería Busscar, 12 m)
   y busetón (9,4 m). Todos son huecos: se ven el puesto del conductor, las sillas, los tubos y la gente. La pintura va con faja() sobre la lata
   (cada pedazo se abre con su puerta) y los letreros salen de una sola textura por modelo. */
const TCOR='#f2661c',TBLK='#14181b';
function cv(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
function gull(g,x,y,s,col){// gaviota estilizada (dos alas curvas sobre una ola)
  g.save();g.translate(x,y);g.scale(s,s);g.fillStyle=col;g.beginPath();g.moveTo(-30,4);g.quadraticCurveTo(-16,-14,0,-2);g.quadraticCurveTo(16,-14,30,4);g.quadraticCurveTo(16,-6,0,6);g.quadraticCurveTo(-16,-6,-30,4);g.fill();
  g.lineWidth=3.2;g.strokeStyle=col;g.beginPath();g.moveTo(-26,16);g.quadraticCurveTo(-12,8,0,14);g.quadraticCurveTo(12,20,26,12);g.stroke();g.restore()}
// letreros: arriba el de la ruta; en el medio el logo o el nombre de la ruta y el número; abajo la tabla del parabrisas
const LETR=new Map();
function letrero(k,o){if(LETR.has(k))return LETR.get(k);const c=cv(512,256),g=c.getContext('2d'),F='Arial Narrow,Arial,sans-serif',T=(t,x,y,h,w,col)=>{g.fillStyle=col;g.font='bold '+h+'px '+F;g.fillText(t,x,y,w)};g.textAlign='center';g.textBaseline='middle';
  g.fillStyle='#0b0d0e';g.fillRect(0,0,512,64);T(o.ruta,256,34,44,490,'#ffb020');
  if(o.tc){gull(g,160,88,1.05,TCOR);T('TransCaribe',160,134,44,300,TCOR);T(o.num,420,112,46,170,'#1d2023')}
  else{T(o.costado,190,112,44,370,o.letra||'#ffffff');T(o.num,450,112,46,110,o.letra||'#ffffff')}
  g.fillStyle='#fdfdf6';g.fillRect(0,168,256,88);(o.tabla||[]).forEach((t,i)=>T(t,128,184+i*28,27,244,['#c62828','#1a237e','#1b5e20'][i]));
  if(o.tc){g.fillStyle='#1565c0';g.fillRect(272,168,84,84);g.strokeStyle='#fff';g.lineWidth=7;g.beginPath();g.arc(310,222,19,-.6,3.4);g.stroke();g.beginPath();g.moveTo(308,188);g.lineTo(310,214);g.lineTo(328,214);g.lineTo(337,234);g.stroke();g.fillStyle='#fff';g.beginPath();g.arc(307,181,7,0,TAU);g.fill()}
  const t=new THREE.CanvasTexture(c);t.anisotropy=4;const m=new THREE.MeshLambertMaterial({map:t,transparent:true,alphaTest:.03,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});LETR.set(k,m);return m}
const LZ={ruta:[0,0,512,64],logo:[0,66,320,162],lado:[4,88,378,138],pnum:[394,86,506,138],num:[332,80,508,146],tabla:[0,168,256,256],silla:[272,168,356,252]};
// cuadro de letrero: centro, ancho, alto y hacia dónde mira (f adelante, b atrás, 1 y -1 costados)
function cuadro(L,z,x,y,c,w,h,dir){const [a,b,d,e]=LZ[z],u0=a/512,u1=d/512,v0=1-e/256,v1=1-b/256,g=new THREE.PlaneGeometry(w,h),U=g.attributes.uv;for(let i=0;i<4;i++)U.setXY(i,U.getX(i)?u1:u0,U.getY(i)?v1:v0);
  g.applyMatrix4(mx(x,y,c,0,dir==='f'?0:dir==='b'?Math.PI:dir*Math.PI/2,0));L.push(g)}
function silla(N,x,fl,z,c,rot){const m=(a,b,d,r)=>mx(x,0,z,0,rot||0,0).multiply(mx(a,b,d,r||0));addGeo(N,new THREE.BoxGeometry(.42,.07,.42),c[0],m(0,fl+.4,.13,-.06));addGeo(N,new THREE.BoxGeometry(.42,.56,.06),c[0],m(0,fl+.7,-.13,-.17));addGeo(N,new THREE.BoxGeometry(.32,.42,.02),c[1],m(0,fl+.7,-.09,-.17));addGeo(N,new THREE.BoxGeometry(.32,.02,.34),c[1],m(0,fl+.442,.14,-.06));
  addGeo(N,new THREE.BoxGeometry(.05,.38,.28),'#34373b',m(0,fl+.19,.1));addGeo(N,new THREE.BoxGeometry(.44,.03,.03),'#e0b32a',m(0,fl+1.0,-.19))}
// franja sobre el costado s entre dos alturas (números o funciones de z)
function faja(A,p,s,za,zb,ya,yb,col,off){const f=v=>typeof v==='function'?v:()=>v,a=f(ya),b=f(yb),cur=typeof ya==='function'||typeof yb==='function';off=off||.006;const l=new Set([za,zb]);for(const d of p.doors)if(d.side===s)for(const e of [d.z0,d.z1])if(e>za&&e<zb)l.add(e);
  const n=Math.ceil((zb-za)/(cur?.22:1.2));for(let i=1;i<n;i++)l.add(za+(zb-za)*i/n);for(const z of [p.z1-.05,p.z1-.12,p.z1-.22,p.z1-.35,p.z0+.1,p.z0+.2])if(z>za&&z<zb)l.add(z);const L=[...l].sort((x,y)=>x-y),P=(y,z)=>[s*(p.w(z)+off),y,z];
  for(let i=0;i<L.length-1;i++){const u=L[i],v=L[i+1],m=(u+v)/2;if(b(m)-a(m)<.004)continue;mark(p.doors.find(d=>d.side===s&&m>d.z0&&m<d.z1)||null,'paint',A,()=>face(A,P(a(u),u),P(a(v),v),P(b(v),v),P(b(u),u),col,[s,0,0]))}}
// puerta de pasajeros: vidrio hasta abajo, en dos hojas
function hojas(A,p,s,a,b){const y0=p.y0()+.13,y1=p.belt-.07,m=(a+b)/2;faja(A,p,s,a+.01,b-.01,y0,y1,TBLK,.009);for(const [u,v] of [[a+.07,m-.03],[m+.03,b-.07]]){faja(A,p,s,u,v,y0+.07,y1-.03,'#33454f',.012);faja(A,p,s,u,v,y0+.42,y0+.45,'#c9a227',.016)}}
function bus(k,col,o){const Q=col.split('|'),c1=Q[0],L=o.L,W=o.W/2,H=o.H,A=B(),HL=B(),TL=B(),T=[],lets=[],vag=!!o.vagon,z1=o.z1===undefined?L/2:o.z1,z0=z1-L,wr=o.wr,wz=o.ejes.map(e=>z1-e),belt=o.belt,fl=o.fl,hip=fl+.57,sz=z1-(o.sd||1.12),x0=W*.52,gc=o.gc||.42,hd=o.hd||.36,wb=vag?belt:o.wb,top=H-hd;
  const doors=vag?[]:[{key:'Lf',side:1,z0:wz[0]+wr+.09,z1:z1-.4,parts:[]},{key:'Rf',side:-1,z0:o.pd?z1-o.pd[1]:wz[0]+wr+.09,z1:o.pd?z1-o.pd[0]:z1-.4,parts:[]}];
  const zf=z1-.05,ws=vag?.12:o.ws,pil=[];if(!vag)for(const d of doors)pil.push(d.z0,d.z1);const fin=z0+.25,ini=vag?z1-.2:Math.min(doors[0].z0,doors[1].z0),nv=Math.round((ini-fin)/(o.vent||1.25));for(let i=1;i<nv;i++)pil.push(ini-(ini-fin)*i/nv);
  const p={z0,z1,n:10,boxy:true,W,wz,wr:.3,fw:z1-.07,th:.085,belt,roof:H-.05,head:hd-.05,wt:W-(o.in||.075),zf,cz0:z1-ws,cz1:z0+.08,zr:z0+.03,bow:vag?0:.05,fl,hip,sz,x0,doors,vagon:vag,tap:o.tap||['#2f4a6d','#4f77a8'],pillars:pil,pilC:o.tc?TBLK:o.pilC||c1,pw:[.1,o.tc?.12:.09,.14],
    w:z=>W*Math.min(vag||z<z1-.35?1:o.punta+(1-o.punta)*Math.sqrt(1-Math.pow(1-(z1-z)/.35,2)),interp([[z0,o.art?1:.97],[z0+.2,1]],z)),y0:()=>gc,yt:z=>interp([[z1-1.0,belt],[z1-.1,wb]],z),seats:vag?[]:[[x0,hip,sz,.5,{legs:fl}]],console:false,sr:o.sr||.22,tilt:.9,wy:.24,wzz:.46,flC:'#54585c',rearWall:o.art?[belt+.02,top,W-.12]:[belt+(o.rv||.12),top-.06,W*.74],dashUp:-.06};
  {const l=C(c1);EB=l.r*.3+l.g*.6+l.b*.1>.42?'#6d737a':'#dfe2e6'}shell(A,p,c1);const cb=cabin(A,p,c1),N=cb.inner,c={A,N,p,Q,W,H,L,z0,z1,wz,gc,belt,top,lets,T,o,fa:(a,b,y,q,k,of)=>{for(const s of [1,-1])faja(A,p,s,a,b,y,q,k,of)}};
  if(o.pinta)o.pinta(c);
  if(!vag){hojas(A,p,-1,doors[1].z0,doors[1].z1);const F=planta(p,1);Object.assign(c,{F,uF:F.uAt(z1-.33),f:(P,h,k,q)=>panel(A,F,P,h,k,Object.assign({fine:.25},q)),fl:(P,h,q)=>panel(HL,F,P,h||.03,'#fff',Object.assign({fine:.25},q)),dot:(u,y,r,h)=>{panel(A,F,elipse(u,y,r*1.2,r*1.2,14),h||.03,'#23262a',{fine:.25});panel(HL,F,elipse(u,y,r,r,14),(h||.03)+.008,'#fff',{fine:.25})}});o.cara(c);
    // letrero de la ruta, limpiabrisas, espejos y luces de arriba
    cuadro(lets,'ruta',0,H-hd/2-.01,p.cz0+.045,Math.min(W*1.5,1.9),hd*.68,'f');for(const s of [-1,1]){const y=wb+.03,a=[s*W*.12+.12,y,zf+.055],b=[s*W*.12-W*.42,y+.34,zf+.05-.34*(ws-.05)/(top-wb)+.012];bar(A,a,b,.018,.012,'#141516');
      bar(A,[s*(W-.06),top+.02,p.cz0+.02],[s*(W+.13),top-.03,z1+.13],.035,.035,'#1b1c1e');addGeo(A,rbox(.17,.36,.1,.04),o.tc?TBLK:'#1e1f21',mx(s*(W+.13),top-.26,z1+.13));addGeo(A,new THREE.BoxGeometry(.135,.3,.006),'#a9bccb',mx(s*(W+.13),top-.26,z1+.078));
      addGeo(A,rbox(.12,.045,.05,.02),'#e8961e',mx(s*W*.86,H-.06,p.cz0+.05))}
    cuadro(lets,'tabla',-W*.42,wb+.21,zf-.1,.5,.24,'f')}
  for(const [s,a,b] of o.puertas||[])hojas(A,p,s,z1-b,z1-a);
  // cola
  if(!o.art){const R=planta(p,-1);Object.assign(c,{R,uR:R.uAt(z0+.05),r:(P,h,k,q)=>panel(A,R,P,h,k,Object.assign({fine:.3},q)),rl:(P,h,q)=>panel(TL,R,P,h||.03,'#fff',Object.assign({fine:.3},q))});o.cola(c);
    for(const s of [-1,1])addGeo(A,rbox(.12,.045,.05,.02),'#a31515',mx(s*W*.86,H-.06,z0+.03));T.push(new THREE.PlaneGeometry(.33,.165).applyMatrix4(mx(0,gc+.37,z0-.05,0,Math.PI,0)));addGeo(A,new THREE.BoxGeometry(.36,.19,.03),'#1a1b1d',mx(0,gc+.37,z0-.028))}
  // huecos de las llantas, luces de costado, tapas y respiraderos del techo
  for(const z of wz)for(const s of [-1,1]){const g=new THREE.CircleGeometry(wr+.07,22,-.2,Math.PI+.4);addGeo(A,g,'#0b0b0c',mx(s*(W+.0125),wr+.01,z,0,s*Math.PI/2,0));const t=new THREE.TorusGeometry(wr+.08,.016,5,22,Math.PI);addGeo(A,t,o.tc?'#2a2c2f':'#1b1c1e',mx(s*(W+.013),wr+.01,z,0,s*Math.PI/2,0));addGeo(A,new THREE.BoxGeometry(.02,.24,.3),'#17181a',mx(s*(W-.1),.27,z-wr-.1,0,Math.PI/2,0))}
  for(const s of [-1,1])for(let z=z1-1.6;z>z0+.3;z-=2.3)if(!wz.some(q=>Math.abs(q-z)<wr+.15))addGeo(A,rbox(.02,.04,.1,.01),'#e8961e',mx(s*(W+.012),gc+.2,z));
  addGeo(A,new THREE.BoxGeometry(W*1.7,.14,L-.5),'#222427',mx(0,gc-.03,(z0+z1)/2));
  if(o.aire){addGeo(A,rbox(W*1.35,.24,o.aire,.09),'#eceeee',mx(0,H+.09,(z0+z1)/2-.3));for(const s of [-1,1])for(let i=0;i<4;i++){const q=new THREE.CylinderGeometry(.14,.14,.02,12);addGeo(A,q,'#4a4e52',mx(s*W*.36,H+.215,(z0+z1)/2-.3+(i-1.5)*o.aire*.22))}}
  else for(const z of [z1-L*.33,z1-L*.7])addGeo(A,rbox(.62,.1,.62,.04),o.tc?'#dfe1e1':'#d4d6d6',mx(0,H+.03,z));
  // sillas, tubos y escalón
  const paso=o.paso||.78,S=o.asientos,st=o.stc||p.tap,libre=(s,z)=>!doors.some(d=>d.side===s&&z+.4>d.z0&&z-.3<d.z1)&&!(o.puertas||[]).some(q=>q[0]===s&&z+.35>z1-q[2]&&z-.3<z1-q[1]);let rz=null;const xi=W-.36,atras=o.art?z0+.45:z0+.5;
  for(let z=vag?z1-.55:sz-1.05;z>atras-.01;z-=paso)for(const s of [1,-1]){if(!libre(s,z))continue;silla(N,s*xi,fl,z,st);if(S>(s>0?3:2))silla(N,s*(xi-.45),fl,z,st);if(rz===null&&s>0)rz=z}
  const tub='#d9b23a',hy=top-.02;for(const s of [-1,1])addGeo(N,new THREE.CylinderGeometry(.015,.015,L-(vag?.6:2.2),6),o.tc?tub:'#d5d8dc',mx(s*.33,hy,(z0+z1)/2-(vag?0:.8),Math.PI/2));
  for(let z=vag?z1-1:sz-1.3,i=0;z>z0+.7;z-=paso*2,i++)addGeo(N,new THREE.CylinderGeometry(.017,.017,hy+.05-fl,6),o.tc?tub:'#d5d8dc',mx((i%2?1:-1)*.33,(hy+.05+fl)/2,z+.36));
  if(!vag){addGeo(N,new THREE.BoxGeometry(.04,top-fl-.55,.9),'#3d4246',mx(x0-.42,fl+.45,sz-.05));addGeo(N,new THREE.BoxGeometry(W*.95,.95,.04),'#3d4246',mx(W*.5,fl+.48,sz-.52));addGeo(N,rbox(.2,.42,.2,.03),'#f0b429',mx(-.12,fl+.95,sz+.2));addGeo(N,new THREE.CylinderGeometry(.02,.02,.8,6),'#8d9196',mx(-.12,fl+.4,sz+.2));
    addGeo(N,new THREE.BoxGeometry(.34,.02,doors[1].z1-doors[1].z0-.06),'#2f3236',mx(-(W-.28),fl+.012,(doors[1].z0+doors[1].z1)/2))}
  const m=lets.length?lets.reduce((q,g)=>{addGeo(q,g,'#fff');return q},B()):null;const eg=m&&toGeo(m);if(eg)eg.deleteAttribute('color');
  return Object.assign({comun:!o.sinComun,publico:true,A,p,head:HL.p.length?[toGeo(HL)]:[],tail:TL.p.length?[toGeo(TL)]:[],plates:T,extra:eg?[{geo:eg,mat:letrero(k,o.let)}]:[],
    wheels:wz.map((z,i)=>[-1,1].map(s=>({x:s*(W-.085),z,r:wr,w:.28,front:i===0&&!vag,spokes:10,style:'steel'}))).flat(),seat:{x:x0,y:hip-.12,z:sz,rx:xi,rz,ry:fl+.45-hip,aisle:true},len:L,wid:W*2,roof:H},cb)}
// ---- trompas y colas
const placaF=c=>{const y=c.gc+.2;c.f([[0,y-.1],[.2,y-.1],[.2,y+.1],[0,y+.1]],.05,'#1a1b1d');c.T.push(new THREE.PlaneGeometry(.34,.17).applyMatrix4(mx(0,y,c.z1+.056)))};
const bomper=(c,h,k)=>{c.f([[0,c.gc+.02],[c.uF,c.gc+.02],[c.uF,c.gc+h],[0,c.gc+h]],.045,k,{hondo:.05})};
const direc=(c,P,h)=>c.f(P,h||.034,'#ee8a1a');
const CARAS={
  // Chevrolet (cabina japonesa): parrilla angosta con el corbatín, faros rectangulares metidos en un marco negro
  npr(c){const {F,A}=c,y=c.gc+.42;bomper(c,.3,'#e9e9e6');c.f([[.3,c.gc+.08],[.62,c.gc+.08],[.62,c.gc+.2],[.3,c.gc+.2]],.052,NEG);c.f([[0,y+.0],[c.uF-.1,y+.0],[c.uF-.12,y+.22],[0,y+.22]],.016,'#25282c');c.f([[0,y+.27],[.5,y+.27],[.46,y+.42],[0,y+.42]],.016,'#25282c');for(let i=0;i<3;i++)c.f([[0,y+.03+i*.06],[.44,y+.03+i*.06],[.44,y+.05+i*.06],[0,y+.05+i*.06]],.024,'#8d9196');
    for(const u of [.52,.72])c.fl([[u,y+.035],[u+.17,y+.035],[u+.17,y+.185],[u,y+.185]],.026);direc(c,[[c.uF-.13,y+.02],[c.uF-.02,y+.02],[c.uF-.03,y+.2],[c.uF-.14,y+.2]],.03);EMB.chevrolet(A,F,y+.345,.3);rotulo(A,F,'NPR',.68,y+.33,.075,EB,1,{off:.02});placaF(c)},
  nkr(c){const {F,A}=c,y=c.gc+.38;bomper(c,.27,c.Q[0]);c.f([[0,c.gc+.02],[c.uF,c.gc+.02],[c.uF,c.gc+.1],[0,c.gc+.1]],.055,'#25282c');c.f([[0,y],[.42,y],[.48,y+.2],[0,y+.2]],.018,'#1d1f22');c.f([[0,y+.09],[.44,y+.09],[.45,y+.11],[0,y+.11]],.026,'#a3a7ac');
    c.f([[.5,y-.02],[c.uF-.06,y+.0],[c.uF-.08,y+.24],[.54,y+.22]],.018,'#25282c');c.fl([[.54,y+.02],[.72,y+.02],[.72,y+.19],[.56,y+.19]],.028);direc(c,[[.74,y+.02],[c.uF-.08,y+.03],[c.uF-.1,y+.2],[.74,y+.19]],.028);EMB.chevrolet(A,F,y+.1,.26);rotulo(A,F,'NKR',.55,y+.33,.07,EB,1,{off:.014});placaF(c)},
  // Hyundai County: trompa lisa, faros grandes que suben hacia el costado y parrilla delgada
  county(c){const {F,A}=c,y=c.gc+.4;bomper(c,.3,c.Q[0]);c.f([[0,c.gc+.05],[.5,c.gc+.05],[.42,c.gc+.09],[0,c.gc+.09]],.055,NEG);c.f([[.55,c.gc+.09],[.76,c.gc+.09],[.76,c.gc+.2],[.55,c.gc+.2]],.054,NEG);c.fl(elipse(.655,c.gc+.145,.045,.045,12),.062);
    c.f([[0,y+.02],[.36,y+.02],[.44,y+.14],[0,y+.14]],.02,'#1d1f22');c.f([[0,y+.07],[.4,y+.07],[.41,y+.09],[0,y+.09]],.028,CRO);c.f([[.44,y-.03],[c.uF-.08,y+.03],[c.uF-.04,y+.3],[.72,y+.24],[.5,y+.15]],.018,'#30343a');c.fl([[.5,y+.01],[.72,y+.035],[.74,y+.2],[.55,y+.13]],.028);direc(c,[[.75,y+.045],[c.uF-.1,y+.06],[c.uF-.07,y+.26],[.77,y+.21]],.028);
    aro(A,F,elipse(0,y+.26,.105,.06,16),.014,.02,EB,{one:true});rotulo(A,F,'H',0,y+.26,.07,EB,1,{off:.02});rotulo(A,F,'COUNTY',-.5,y+.36,.06,EB,1,{off:.012});placaF(c)},
  // Hino: parrilla ancha de barras y dos faros redondos a cada lado
  hino(c){const {F,A}=c,y=c.gc+.44;bomper(c,.34,'#d9dadb');c.f([[.36,c.gc+.09],[.9,c.gc+.09],[.9,c.gc+.24],[.36,c.gc+.24]],.052,NEG);c.fl([[.42,c.gc+.12],[.6,c.gc+.12],[.6,c.gc+.21],[.42,c.gc+.21]],.058);c.f([[0,y],[c.uF-.06,y],[c.uF-.1,y+.3],[0,y+.3]],.016,'#1d1f22');for(let i=0;i<4;i++)c.f([[0,y+.035+i*.065],[.5,y+.035+i*.065],[.5,y+.06+i*.065],[0,y+.06+i*.065]],.026,'#b4b8bc');
    for(const u of [.65,.88])c.dot(u,y+.15,.082,.022);direc(c,[[c.uF-.15,y+.05],[c.uF-.08,y+.05],[c.uF-.1,y+.25],[c.uF-.16,y+.25]],.026);rotulo(A,F,'HINO',0,y+.4,.1,EB,1,{off:.016,w:.8});placaF(c)},
  // Transcaribe: esquinas naranja y faros LED inclinados
  padron(c){const {F,A}=c,y=c.gc+.36,u=c.uF,t=c.o.wb-.09;c.f([[u*.66,c.gc+.32],[u,c.gc+.32],[u,t],[u*.8,t]],.01,TCOR);bomper(c,.3,TCOR);c.f([[0,c.gc+.02],[u*.55,c.gc+.02],[u*.47,c.gc+.3],[0,c.gc+.3]],.052,'#23262a',{hondo:.05});c.f([[u*.52,y+.05],[u*.96,y+.16],[u*.97,y+.34],[u*.6,y+.21]],.02,'#1a1d20');for(let i=0;i<3;i++){const a=u*(.6+i*.11);c.fl([[a,y+.115+i*.028],[a+.1,y+.14+i*.028],[a+.1,y+.215+i*.028],[a,y+.19+i*.028]],.03)}direc(c,[[u*.92,y+.18],[u*.955,y+.19],[u*.96,y+.3],[u*.925,y+.29]],.03);
    if(c.o.marca)rotulo(A,F,c.o.marca,0,y+.03,.065,'#7d8289',1,{off:.014});cuadro(c.lets,'logo',0,y+.3,c.z1+.02,.62,.2,'f');cuadro(c.lets,'silla',-u*.5,y+.42,c.z1+.018,.13,.13,'f');placaF(c)},
  buseton(c){const {F,A}=c,y=c.gc+.34,u=c.uF,t=c.o.wb-.09;c.f([[u*.74,c.gc+.3],[u,c.gc+.3],[u,t],[u*.7,t]],.01,TCOR);bomper(c,.28,TCOR);c.f([[0,c.gc+.05],[u*.6,c.gc+.05],[u*.6,c.gc+.12],[0,c.gc+.12]],.052,NEG);c.f([[u*.72,y],[u*.97,y],[u*.97,y+.42],[u*.8,y+.42]],.018,'#1a1d20');for(const q of [.1,.28]){c.fl(elipse(u*.86,y+q,.075,.075,14),.03)}direc(c,[[u*.83,y+.37],[u*.95,y+.37],[u*.95,y+.405],[u*.84,y+.405]],.03);
    c.f([[0,y+.02],[u*.6,y+.02],[u*.6,y+.1],[0,y+.1]],.016,'#23262a');cuadro(c.lets,'logo',0,y+.27,c.z1+.02,.62,.2,'f');cuadro(c.lets,'silla',-u*.52,y+.36,c.z1+.018,.13,.13,'f');placaF(c)}};
const COLAS={
  calle(c){const {A,gc,uR:u,W}=c,y=gc+.6;c.r([[0,gc+.02],[u,gc+.02],[u,gc+.26],[0,gc+.26]],.045,'#25282c',{hondo:.05});c.r([[u-.24,y-.04],[u-.03,y-.04],[u-.03,y+.38],[u-.24,y+.38]],.016,'#1d1f22');c.rl([[u-.22,y+.14],[u-.05,y+.14],[u-.05,y+.36],[u-.22,y+.36]],.026);c.r([[u-.22,y+.05],[u-.05,y+.05],[u-.05,y+.12],[u-.22,y+.12]],.026,'#ee8a1a');c.r([[u-.22,y-.02],[u-.05,y-.02],[u-.05,y+.03],[u-.22,y+.03]],.026,'#f2f2ee');
    c.r([[0,c.belt-.34],[u-.02,c.belt-.34],[u-.02,c.belt-.17],[0,c.belt-.17]],.009,c.Q[1]);c.r([[0,c.belt-.15],[u-.02,c.belt-.15],[u-.02,c.belt-.11],[0,c.belt-.11]],.009,c.Q[2]);cuadro(c.lets,'pnum',0,c.belt-.46,c.z0-.012,.38,.176,'b')},
  tc(c){const {gc,uR:u}=c,y=gc+.55;c.r([[0,gc+.02],[u,gc+.02],[u,gc+.5],[0,gc+.5]],.03,TCOR,{hondo:.05});c.r([[0,gc+.02],[u,gc+.02],[u,gc+.14],[0,gc+.14]],.045,'#23262a',{hondo:.05});for(let i=0;i<5;i++)c.r([[0,y+.02+i*.07],[u*.56,y+.02+i*.07],[u*.56,y+.06+i*.07],[0,y+.06+i*.07]],.02,'#70757a');c.r([[u-.22,y],[u-.03,y],[u-.03,y+.5],[u-.22,y+.5]],.016,'#1d1f22');c.rl([[u-.2,y+.2],[u-.05,y+.2],[u-.05,y+.48],[u-.2,y+.48]],.026);c.r([[u-.2,y+.1],[u-.05,y+.1],[u-.05,y+.18],[u-.2,y+.18]],.026,'#ee8a1a');c.r([[u-.2,y+.02],[u-.05,y+.02],[u-.05,y+.08],[u-.2,y+.08]],.026,'#f2f2ee');
    cuadro(c.lets,'num',0,y+.47,c.z0-.02,.42,.15,'b')}};
// ---- pintura de los costados
const PINTA={
  // dos franjas rectas y el faldón de otro color
  franjas(c){const [,a,b]=c.Q,y=c.gc;c.fa(c.z0+.02,c.z1-.02,y+.12,y+.3,a);c.fa(c.z0+.02,c.z1-.02,y+.52,y+.72,a);c.fa(c.z0+.02,c.z1-.02,y+.75,y+.82,b)},
  // ola que sube hacia atrás
  ola(c){const [,a,b]=c.Q,y=c.gc,t=z=>(c.z1-z)/c.L,h=z=>y+.24+.62*Math.pow(t(z),1.6);c.fa(c.z0+.02,c.z1-.02,y+.11,h,a);c.fa(c.z0+.02,c.z1-.02,z=>h(z)+.03,z=>h(z)+.1,b)},
  // bloque de color atrás con corte inclinado
  corte(c){const [,a,b]=c.Q,y=c.gc,x=c.z0+c.L*.42,e=c.belt-.08;c.fa(c.z0+.02,x+.9,y+.11,z=>Math.min(e,Math.max(y+.11,e-(z-x)*1.1)),a);c.fa(c.z0+.02,c.z1-.02,y+.11,y+.22,b,.01)},
  tc(c){const y=c.gc,e=c.belt-.07,k=c.o.art||c.o.vagon,s=(a,b,t)=>{t=Math.max(0,Math.min(1,(t-a)/(b-a)));return t*t*(3-2*t)};
    c.fa(c.z0+(k==='del'?.0:.02),c.z1-.02,y+.11,z=>{const d=c.z1-z,q=z-c.z0;return y+.34+(e-y-.34)*Math.max(c.o.vagon?0:1-s(.7,2.3,d),c.o.art?0:1-s(.5,2.0,q))},TCOR);
    [1,-1].forEach((x,i)=>{const [m,n,w]=c.o.lg[i];cuadro(c.lets,'logo',x*(c.W+.014),(y+.34+e)/2+.02,c.z1-m,w||1.75,(w||1.75)*.297,x);if(n)cuadro(c.lets,'num',x*(c.W+.014),(y+.34+e)/2+.04,c.z1-n,.62,.23,x)})}};
const rotCalle=(a,b)=>c=>{PINTA[a](c);for(const x of [1,-1])cuadro(c.lets,'lado',x*(c.W+.014),b(c),c.z1-c.L*.5,1.5,.2,x)};
/* fichas en metros: ejes y puertas se miden desde el frente (puertas: [lado, desde, hasta]); pd: puerta de pasajeros detrás del eje */
const AZU=['#2f4a6d','#4f77a8'],VIN=['#6b2230','#a33a48'],GRZ=['#4b5058','#7d848d'],VER=['#23524a','#3f8a7c'],TCS=['#d9661f','#3a4148'];
const BUSES={// lg: dónde van el logo y el número en cada costado (izquierdo y derecho), en metros desde el frente

  npr:{nombre:'Chevrolet NPR',colores:['#f4f3ee|#1565c0|#e4572e','#f4f3ee|#c62828|#f0b429','#f0b429|#1b5e20|#f4f3ee','#f4f3ee|#2e7d32|#f0b429'],f:{L:7.3,W:2.2,H:2.95,ejes:[1.72,5.55],wr:.4,belt:1.62,wb:1.4,fl:.85,ws:.34,punta:.94,asientos:4,tap:AZU,cara:CARAS.npr,cola:COLAS.calle,pinta:rotCalle('franjas',c=>c.gc+.41),let:{ruta:'BOSQUE · CENTRO',costado:'BOSQUE - CENTRO',num:'047',letra:'#1d2023',tabla:['BOSQUE','CENTRO','BOCAGRANDE']}}},
  nkr:{nombre:'Chevrolet NKR',colores:['#f4f3ee|#f57c00|#1a237e','#1f9aa6|#f4f3ee|#f0b429','#f4f3ee|#7b1fa2|#f0b429'],f:{L:6.1,W:2.0,H:2.7,ejes:[1.6,4.65],wr:.36,belt:1.52,wb:1.32,fl:.78,hd:.34,ws:.42,punta:.92,asientos:3,vent:1.1,tap:VIN,cara:CARAS.nkr,cola:COLAS.calle,pinta:PINTA.corte,let:{ruta:'SOCORRO · VILLAGRANDE',costado:'',num:'112',letra:'#1d2023',tabla:['SOCORRO','BOSQUE','CENTRO']}}},
  county:{nombre:'Hyundai County',colores:['#f4f3ee|#1f6fb2|#8fc1e3','#dfe2e4|#37474f|#e4572e','#f4f3ee|#00897b|#f0b429'],f:{L:7.08,W:2.04,H:2.76,ejes:[1.56,5.64],pd:[2.15,2.95],wr:.38,belt:1.5,wb:1.22,fl:.74,hd:.32,ws:.62,punta:.9,asientos:3,vent:1.3,tap:GRZ,in:.1,cara:CARAS.county,cola:COLAS.calle,pinta:PINTA.ola,let:{ruta:'LA BOQUILLA · CENTRO',costado:'',num:'058',letra:'#1d2023',tabla:['LA BOQUILLA','CRESPO','CENTRO']}}},
  hino:{nombre:'Hino FC',colores:['#f4f3ee|#c62828|#1a237e','#f4f3ee|#1b5e20|#f0b429','#e4572e|#f4f3ee|#1a237e'],f:{L:9.2,W:2.45,H:3.12,ejes:[2.05,6.75],puertas:[[-1,7.4,8.3]],wr:.46,belt:1.72,wb:1.48,fl:.95,ws:.28,punta:.95,asientos:4,tap:VER,cara:CARAS.hino,cola:COLAS.calle,pinta:rotCalle('franjas',c=>c.gc+.41),let:{ruta:'TERNERA · CENTRO',costado:'TERNERA - CENTRO',num:'203',letra:'#1d2023',tabla:['TERNERA','SAN JOSE','CENTRO']}}},
  padron:{nombre:'Transcaribe padrón (Scania)',colores:['#f6f6f3'],f:{tc:1,L:12,W:2.55,H:3.25,ejes:[2.7,8.9],puertas:[[-1,5.6,6.85],[1,3.6,4.85],[1,6.9,8.15]],wr:.5,belt:1.72,wb:1.4,fl:.92,ws:.26,punta:.93,asientos:3,vent:1.45,paso:.82,aire:2.6,stc:TCS,marca:'SCANIA',lg:[[5.87,8.9],[4.1,7.7]],cara:CARAS.padron,cola:COLAS.tc,pinta:PINTA.tc,let:{tc:1,ruta:'X104 · TERMINAL - CENTRO',num:'TC32001',tabla:['CENTRO']}}},
  buseton:{nombre:'Transcaribe busetón',colores:['#f6f6f3'],f:{tc:1,L:9.4,W:2.4,H:3.08,ejes:[2.3,6.9],puertas:[[-1,4.6,5.6]],wr:.44,belt:1.66,wb:1.38,fl:.88,ws:.32,punta:.91,asientos:3,vent:1.35,paso:.8,aire:1.9,stc:TCS,lg:[[3.95,5.6],[3.6,5.97]],cara:CARAS.buseton,cola:COLAS.tc,pinta:PINTA.tc,let:{tc:1,ruta:'A114 · SANTA LUCIA',num:'TC51014',tabla:['PORTAL']}}},
  busart:{nombre:'Transcaribe articulado',colores:['#f6f6f3'],f:null}};
for(const k in BUSES){CARROS[k]={nombre:BUSES[k].nombre,colores:BUSES[k].colores};if(BUSES[k].f)SPEC[k]=col=>bus(k,col,BUSES[k].f)}
// articulado (18 m): cuerpo delantero de 11,2 m con dos ejes, fuelle y cuerpo trasero de 5,9 m con un eje que gira en la articulación
SPEC.busart=col=>{const Lf=11.2,Lr=5.9,gap=.9,W=2.6,H=3.28,hz=9-Lf-gap/2,let_={tc:1,ruta:'T100E · PORTAL - CENTRO',num:'TC11001',tabla:['PORTAL']},com={tc:1,W,H,wr:.5,belt:1.72,wb:1.4,fl:.92,ws:.26,punta:.93,asientos:3,vent:1.4,paso:.82,stc:TCS,cara:CARAS.padron,cola:COLAS.tc,pinta:PINTA.tc,let:let_};
  const s=bus('busart',col,Object.assign({},com,{L:Lf,z1:9,ejes:[2.7,8.4],art:'del',puertas:[[1,3.7,4.95],[1,9.4,10.65]],aire:2.4,lg:[[6.1,7.7],[5.2,6.9]]})),t=bus('busart',col,Object.assign({},com,{L:Lr,z1:-gap/2,ejes:[3.5],vagon:'atras',puertas:[[1,1.2,2.45]],lg:[[3.2,0,1.35],[2.2]],aire:1.8}));
  // fuelle: medio en cada cuerpo
  for(const [A,z,d] of [[s.A,hz,1],[t.A,0,-1]])for(let k=0;k<5;k++){const q=z+d*k*.1,w=W-(k%2?.12:.24),h=H-.12-(k%2?0:.06),c=k%2?'#2c2f33':'#45494e';addGeo(A,new THREE.BoxGeometry(w,.07,.1),c,mx(0,h,q));addGeo(A,new THREE.BoxGeometry(w,.1,.1),c,mx(0,.55,q));for(const x of [-1,1])addGeo(A,new THREE.BoxGeometry(.07,h-.5,.1),c,mx(x*(w/2-.035),(h+.5)/2,q));addGeo(A,new THREE.BoxGeometry(w-.1,.04,.1),'#3a3d41',mx(0,.92,q))}
  s.len=18;s.trailer={A:t.A,glass:[],inner:t.inner,cristal:t.glass,extra:t.extra,tail:t.tail,plates:t.plates,hz,Lt:gap/2+3.5,wheels:t.wheels};return s};
// motos de la Policía (verde neón, baúl con letrero y luces) y de Tránsito (blanca y azul), con espacio para dos
function motoKit(col,box,trim,txt,fg){const s=SPEC.moto(col);const A=s.A;
  addGeo(A,new THREE.BoxGeometry(.5,.4,.46),box,mx(0,1.0,-1.02));addGeo(A,new THREE.BoxGeometry(.52,.05,.48),trim,mx(0,1.22,-1.02));
  addGeo(A,new THREE.BoxGeometry(.06,.34,.6),'#1c1c1e',mx(0,.98,-.7));addGeo(A,new THREE.BoxGeometry(.28,.3,.05),'#9fb3bf',mx(0,1.12,.5,-.35,0,0));
  for(const sd of [-1,1])addGeo(A,new THREE.BoxGeometry(.05,.26,.5),trim,mx(sd*.17,.62,-.4));addGeo(A,new THREE.BoxGeometry(.3,.06,.36),trim,mx(0,.86,.18));
  const tm=new THREE.MeshLambertMaterial({map:signTex(txt,box,fg,256,64)});s.extra=[{geo:new THREE.BoxGeometry(.18,.06,.12).applyMatrix4(mx(0,1.27,-1.02)),mat:'siren'}];
  for(const sd of [-1,1])s.extra.push({geo:new THREE.PlaneGeometry(.42,.14).applyMatrix4(mx(sd*.253,1.0,-1.02,0,sd*Math.PI/2,0)),mat:tm});s.extra.push({geo:new THREE.PlaneGeometry(.42,.14).applyMatrix4(mx(0,1.0,-1.253,0,Math.PI,0)),mat:tm});
  s.sirenSmall=true;s.len=2.4;return s}
SPEC.motopol=()=>motoKit('#b5e61d','#b5e61d','#1c1c1e','POLICÍA','#0f3d1e');
SPEC.mototra=()=>motoKit('#f4f4f2','#1f4fa8','#1f4fa8','TRÁNSITO','#ffffff');
// cargo truck: square cab, chassis and either a closed box (furgón) or a wooden stake bed (estacas) loaded with sacks
function truck(col,kind){const A=B();const L=7.2,W=1.15,dark='#1e1f21',gl='#1f2b33',cz=L/2-1.0;
  addGeo(A,new THREE.BoxGeometry(W*2-.25,.28,L-.4),dark,mx(0,.72,0));
  const belt=1.6,zc1=cz+.93,zc0=cz-.9,sz=cz-.12,hip=1.36,fl=.92,x0=.52;
  const p={z0:zc0,z1:zc1,n:8,boxy:true,W,fw:zc1-.05,th:.085,belt,roof:2.4,wt:W-.12,zf:zc1-.03,cz0:zc1-.22,cz1:zc0+.05,zr:zc0+.02,bow:.04,fl,hip,sz,x0,tap:TAPIZ[2],pillars:[],pw:[.1,.1,.12],blind:sz-.36,
    doors:[1,-1].map(s=>({key:(s>0?'L':'R')+'f',side:s,z0:sz-.32,z1:zc1-.17,parts:[]})),w:z=>W*interp([[zc0,1],[zc1-.2,1],[zc1,.97]],z),y0:()=>.86,yt:()=>belt,seats:[[x0,hip,sz,.52],[-.35,hip,sz,.8,{bench:true,heads:[.2,-.2]}]],sr:.22,tilt:.8,wy:.26,rearWall:[1.72,2.18,.6],console:false};
  shell(A,p,col);const cb=cabin(A,p,col);for(const sd of [-1,1])addGeo(A,new THREE.BoxGeometry(.05,.82,.45),col,mx(sd*(W-.05),2.0,zc0+.26,0,0,sd*.04));// panel ciego detrás de la puerta
  addGeo(A,new THREE.BoxGeometry(W*2-.06,.5,.4),col,mx(0,1.05,L/2-.1));for(const sd of [-1,1])addGeo(A,new THREE.BoxGeometry(.26,.05,.5),dark,mx(sd*(W-.04),.56,cz+.52));
  addGeo(A,new THREE.BoxGeometry(W*1.3,.34,.03),'#9a9da2',mx(0,1.05,L/2+.11));addGeo(A,new THREE.BoxGeometry(W*2+.04,.22,.18),'#2a2a2a',mx(0,.72,L/2+.05));
  for(const sd of [-1,1]){addGeo(A,rbox(.1,.3,.09,.03),dark,mx(sd*(W+.14),1.95,L/2+.02));addGeo(A,new THREE.BoxGeometry(.2,.025,.025),dark,mx(sd*(W+.05),2.0,L/2-.06))}
  const z0=-L/2+.05,z1=cz-.95,BL=z1-z0,zc=(z0+z1)/2;
  if(kind==='box'){addGeo(A,new THREE.BoxGeometry(W*2+.05,2.4,BL),'#f2f0ea',mx(0,2.07,zc));for(const sd of [-1,1])addGeo(A,new THREE.BoxGeometry(.02,.28,BL-.2),col,mx(sd*(W+.04),1.2,zc))}
  else{const wood='#8a5a36',wood2='#a8774a';addGeo(A,new THREE.BoxGeometry(W*2+.05,.12,BL),wood,mx(0,.92,zc));
    for(const sd of [-1,1]){for(let k=0;k<=6;k++)addGeo(A,new THREE.BoxGeometry(.07,1.25,.08),wood2,mx(sd*(W+.0),1.6,z0+k*BL/6));for(const y of [1.25,1.65,2.1])addGeo(A,new THREE.BoxGeometry(.04,.12,BL),wood,mx(sd*(W+.02),y,zc))}
    for(let k=0;k<=4;k++)addGeo(A,new THREE.BoxGeometry(.07,1.25,.08),wood2,mx(-W+k*W/2,1.6,z0));
    for(let k=0;k<14;k++){const sx=-.7+(k%3)*.7,sz=z0+.6+Math.floor(k/3)*BL/5.3;addGeo(A,new THREE.SphereGeometry(.38,8,5),k%4?'#d8c79c':'#b5a07a',mx(sx,1.25+(k%2)*.12,sz,0,0,0,1,.6,1.3))}}
  const head=[],tail=[];for(const s of [-1,1]){head.push(new THREE.BoxGeometry(.3,.16,.05).applyMatrix4(mx(s*(W-.3),1.05,L/2+.11)));tail.push(new THREE.BoxGeometry(.18,.24,.05).applyMatrix4(mx(s*(W-.2),.9,-L/2-.02)))}
  const plates=[new THREE.PlaneGeometry(.34,.17).applyMatrix4(mx(0,.8,L/2+.15)),new THREE.PlaneGeometry(.34,.17).applyMatrix4(mx(0,.8,-L/2-.03,0,Math.PI,0))];
  const wz=[cz-.55,-L/2+1.55];wells(A,W-.02,wz.slice(0,1),.5);
  return Object.assign({A,p,head,tail,plates,wheels:wz.map((z,i)=>[-1,1].map(s=>({x:s*(W-.15),z,r:.5,w:.3,front:i===0,spokes:8,style:'steel'}))).flat(),seat:{x:x0,y:hip-.12,z:sz},len:L,wid:W*2,roof:kind==='box'?3.3:2.4},cb)}
SPEC.camion=(col)=>truck(col,'box');
SPEC.estacas=(col)=>truck(col,'stake');
// pickup (camioneta de platón): sedan cabin up front, open bed with side walls behind it
SPEC.motocarro=(col)=>{const A=B();const dark='#1c1c1e';
  addGeo(A,new THREE.BoxGeometry(1.25,.14,2.25),dark,mx(0,.38,-.15));addGeo(A,new THREE.BoxGeometry(1.2,.35,.9),col,mx(0,.62,-.7));
  addGeo(A,new THREE.BoxGeometry(.8,.95,.25),col,mx(0,.85,.98));addGeo(A,new THREE.BoxGeometry(.78,.45,.03),'#26343e',mx(0,1.55,.98));
  addGeo(A,new THREE.BoxGeometry(1.32,.06,2.3),col,mx(0,1.86,-.1));for(const sx of [-.6,.6])for(const sz of [.95,-1.15])addGeo(A,new THREE.BoxGeometry(.04,1.3,.04),dark,mx(sx,1.2,sz));
  addGeo(A,new THREE.BoxGeometry(.45,.12,.4),'#151515',mx(0,.74,.24));addGeo(A,new THREE.BoxGeometry(.3,.24,.28),dark,mx(0,.56,.24));addGeo(A,new THREE.BoxGeometry(1.1,.14,.45),'#151515',mx(0,.92,-.75));addGeo(A,new THREE.BoxGeometry(1.1,.45,.06),'#151515',mx(0,1.15,-1.0));
  addGeo(A,new THREE.BoxGeometry(.6,.03,.03),'#b9bcc1',mx(0,1.2,.75));
  const head=[new THREE.CylinderGeometry(.08,.07,.05,12).applyMatrix4(mx(0,1.2,1.12,Math.PI/2,0,0))],tail=[];for(const s of [-1,1])tail.push(new THREE.BoxGeometry(.1,.08,.03).applyMatrix4(mx(s*.5,.6,-1.27)));
  const plates=[new THREE.PlaneGeometry(.26,.13).applyMatrix4(mx(0,.6,-1.29,0,Math.PI,0))];
  return{A,glass:[],head,tail,plates,wheels:[{x:0,z:.98,r:.25,w:.12,front:true,spokes:5,style:'black'},{x:-.55,z:-.75,r:.25,w:.12,front:false,spokes:5,style:'black'},{x:.55,z:-.75,r:.25,w:.12,front:false,spokes:5,style:'black'}],
    seat:{x:0,y:.8,z:.25},ctl:{bar:[.28,1.23,.68],feet:[[.17,.55,.66],[-.17,.55,.66]],lean:.1,sill:.5,fl:.45},len:2.7,wid:1.32,roof:1.9,open:true}};
// bicycle: thin frame, handlebar and saddle; the rider sits on it like a motorcycle
SPEC.bici=(col)=>{const A=B();const dark='#1c1c1e',r=.34;const tube=(x0,y0,z0,x1,y1,z1,t,c)=>{const dx=x1-x0,dy=y1-y0,dz=z1-z0,l=Math.hypot(dx,dy,dz);const g=new THREE.CylinderGeometry(t,t,l,6);
    const q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(dx/l,dy/l,dz/l));g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3((x0+x1)/2,(y0+y1)/2,(z0+z1)/2),q,new THREE.Vector3(1,1,1)));addGeo(A,g,c)};
  const rear=[0,r,-.52],front=[0,r,.55],bb=[0,.33,-.02],seatT=[0,.88,-.22],head=[0,.92,.4];
  tube(...rear,...bb,.018,col);tube(...bb,...seatT,.022,col);tube(...seatT,...head,.022,col);tube(...bb,...head,.025,col);tube(...rear,...seatT,.015,col);tube(...head,...front,.018,'#9a9da2');
  addGeo(A,new THREE.BoxGeometry(.12,.05,.26),dark,mx(0,.93,-.24));addGeo(A,new THREE.BoxGeometry(.5,.025,.025),dark,mx(0,1.0,.36));addGeo(A,new THREE.CylinderGeometry(.08,.08,.03,10),'#b9bcc1',mx(.06,.33,-.02,0,0,Math.PI/2));
  return{A,glass:[],head:[],tail:[],plates:[],wheels:[{x:0,z:.55,r,w:.04,front:true,spokes:12,style:'black'},{x:0,z:-.52,r,w:.04,front:false,spokes:12,style:'black'}],seat:{x:0,y:.86,z:-.2},ctl:{bar:[.24,1.03,.34],crank:[0,.36,-.02,.15],feet:[[.09,.36,-.02],[-.09,.36,-.02]],lean:.42,moto:true,top:1.0},len:1.75,wid:.5,roof:1.2,moto:true}};
// horse-drawn carriage of the walled city (horse is an animated model added by the game)
SPEC.coche=(col)=>{const A=B();const wood='#3a2617',gold='#c9a54a',red='#7a1414';
  const body=loft([{z:-1.5,pts:[[0,.75],[.7,.75],[.74,1.2],[.66,1.5],[0,1.5]]},{z:-1.4,pts:[[0,.72],[.74,.72],[.78,1.2],[.7,1.55],[0,1.55]]},{z:-.15,pts:[[0,.72],[.74,.72],[.78,1.2],[.7,1.55],[0,1.55]]},{z:-.05,pts:[[0,.8],[.7,.8],[.72,1.15],[.66,1.4],[0,1.4]]}]);
  addGeo(A,body,col);addGeo(A,new THREE.BoxGeometry(1.36,.1,1.2),red,mx(0,1.18,-.85));addGeo(A,new THREE.BoxGeometry(1.36,.45,.1),red,mx(0,1.42,-1.42));
  addGeo(A,new THREE.BoxGeometry(.9,.5,.5),col,mx(0,1.2,.3));addGeo(A,new THREE.BoxGeometry(.9,.08,.5),red,mx(0,1.47,.3));
  addGeo(A,new THREE.BoxGeometry(1.0,.05,.42),wood,mx(0,.95,.78,-.18,0,0));// pisadera del cochero
  // folding canopy
  for(const s of [-1,1]){addGeo(A,new THREE.BoxGeometry(.04,.04,2.6),gold,mx(s*.78,1.2,-.4));addGeo(A,new THREE.BoxGeometry(.05,.05,1.9),wood,mx(s*.38,.95,1.55))}
  const head=[new THREE.BoxGeometry(.12,.16,.12).applyMatrix4(mx(-.7,1.7,.15)),new THREE.BoxGeometry(.12,.16,.12).applyMatrix4(mx(.7,1.7,.15))],tail=[];
  return{A,glass:[],head,tail,plates:[],wheels:[{x:-.8,z:-1.0,r:.62,w:.07,front:false,spokes:12,style:'wood'},{x:.8,z:-1.0,r:.62,w:.07,front:false,spokes:12,style:'wood'},{x:-.75,z:.35,r:.42,w:.06,front:true,spokes:10,style:'wood'},{x:.75,z:.35,r:.42,w:.06,front:true,spokes:10,style:'wood'}],
    seat:{x:0,y:1.5,z:.28},ctl:{hands:[[.09,1.86,.68],[-.09,1.86,.68]],feet:[[.13,1.08,.78],[-.13,1.08,.78]],lean:.06,sill:1.0,fl:.98},len:5.2,wid:1.6,roof:2.2,horse:{z:3.05}}};
function woodWheel(r,w,spokes){const key='wood|'+r;if(WG.has(key))return WG.get(key);const A=B();const t=new THREE.TorusGeometry(r-.03,.035,6,24);t.rotateY(Math.PI/2);addGeo(A,t,'#2a1a0e');
  for(let k=0;k<spokes;k++){const a=k/spokes*TAU;addGeo(A,new THREE.BoxGeometry(.03,r*.92,.03),'#b8862e',mx(0,Math.cos(a)*r*.46,Math.sin(a)*r*.46,a,0,0))}
  const hub=new THREE.CylinderGeometry(.07,.07,.12,10);hub.rotateZ(Math.PI/2);addGeo(A,hub,'#3a2617');const g=toGeo(A);WG.set(key,g);return g}

/* ---------- assemble ---------- */
const CACHE=new Map(),COMUN=new Map();
function design(type,col,alt){const key=type+col+(alt||'');if(CACHE.has(key))return CACHE.get(key);const d=SPEC[type](col,alt||['#e4572e','#1565c0']);
  d.bodyGeo=toGeo(d.A);const S0=d.comun&&COMUN.get(type);if(S0){d.innerGeo=S0.innerGeo;d.glassGeo=S0.glassGeo;d.glass=[]}else if(d.inner){d.innerGeo=toGeo(d.inner);d.glassGeo=toGeo(d.glass);d.glass=[]}d.wgeo=d.wheels.map(w=>w.moto?motoWheel(w):w.style==='wood'?woodWheel(w.r,w.w,w.spokes):wheelGeo(w.r,w.w,w.spokes,w.style));
  if(d.trailer){const t=d.trailer;t.bodyGeo=toGeo(t.A);t.wgeo=t.wheels.map(w=>wheelGeo(w.r,w.w,w.spokes,w.style));t.tailGeo=t.tail.length?mergeG(t.tail):null;if(t.inner){t.innerGeo=toGeo(t.inner);t.glassGeo=toGeo(t.cristal);t.inner=t.cristal=t.A=null}}
  // far-away version: a few boxes (body, dark cabin, wheels) instead of the full merged model, so hundreds of cars stay cheap
  {const S=B(),Lh=d.len/2,Wd=d.wid,R=d.roof||1.5,bc=(col||'#cccccc').split('|')[0];const big=R>2.2,moto=!!d.moto;
    if(moto){addGeo(S,new THREE.BoxGeometry(.3,.6,d.len*.8),bc,mx(0,.65,0));addGeo(S,new THREE.BoxGeometry(.1,.6,.6),'#1b1b1b',mx(0,.3,d.len*.35));addGeo(S,new THREE.BoxGeometry(.1,.6,.6),'#1b1b1b',mx(0,.3,-d.len*.35))}
    else{const y0=big?.45:.32,yb=big?R*.5:R*.55;addGeo(S,new THREE.BoxGeometry(Wd*.98,yb-y0,d.len*.98),bc,mx(0,(y0+yb)/2,0));
      if(big)addGeo(S,new THREE.BoxGeometry(Wd*.99,R-yb,d.len*.96),'#2a3640',mx(0,(yb+R)/2,0));else{addGeo(S,new THREE.BoxGeometry(Wd*.86,R-yb,d.len*.5),'#26343e',mx(0,(yb+R)/2,-d.len*.05));addGeo(S,new THREE.BoxGeometry(Wd*.8,.04,d.len*.42),bc,mx(0,R,-d.len*.05))}
      for(const w of d.wheels)addGeo(S,new THREE.BoxGeometry(.22,w.r*1.9,w.r*1.9),'#151515',mx(w.x,w.r,w.z))}
    d.lodGeo=toGeo(S)}if(S0){d.head=S0.head;d.tail=S0.tail}else{d.head=d.head.length?mergeG(d.head):null;d.tail=d.tail.length?mergeG(d.tail):null}if(d.comun&&!COMUN.has(type))COMUN.set(type,d);d.A=d.p=null;CACHE.set(key,d);return d}
// a seated person made of a few boxes (used only far away): shirt, trousers, skin and helmet colours vary a little
const RG=new Map();
function riderGeo(type,seat,rear){const pol=type==='motopol',tra=type==='mototra';const shirts=['#f4f1ea','#d32f2f','#1565c0','#2e7d32','#f0b429','#111111','#7b1fa2','#1f9aa6'];
  const k=Math.floor(Math.random()*6);const key=type+(rear?'r':'f')+k;if(RG.has(key))return RG.get(key);
  const shirt=pol?'#b5e61d':tra?'#f4f4f2':shirts[(k*3+(rear?5:0))%shirts.length],pants=pol||tra?'#20262c':['#2b3a55','#3a3a3a','#c8b89a','#1d1d1d'][k%4],skin=['#8d5a3c','#c68b5e','#5c3a24','#e0b08a'][(k+(rear?1:0))%4],helm=pol?'#0f3d1e':tra?'#1f4fa8':['#111111','#d32f2f','#f4f4f2','#1565c0'][k%4];
  const A=B(),z=rear?seat.z-.42:seat.z,y=seat.y+.18+(rear?.04:0),f=rear?.85:1;
  addGeo(A,new THREE.BoxGeometry(.32,.15,.4),pants,mx(0,y,z+.18));
  for(const sd of [-1,1])addGeo(A,new THREE.BoxGeometry(.11,.42,.12),pants,mx(sd*.14,y-.2,z+.38,-.25,0,0));
  addGeo(A,new THREE.BoxGeometry(.36,.52,.22),shirt,mx(0,y+.32,z-.02,.18*f,0,0));
  for(const sd of [-1,1])addGeo(A,new THREE.BoxGeometry(.09,.09,.42),shirt,mx(sd*.21,y+.42,z+.2,.55,0,0));
  addGeo(A,new THREE.BoxGeometry(.18,.2,.2),skin,mx(0,y+.7,z+.06));addGeo(A,new THREE.BoxGeometry(.25,.17,.27),helm,mx(0,y+.82,z+.05));addGeo(A,new THREE.BoxGeometry(.21,.07,.05),'#10161a',mx(0,y+.79,z+.19));addGeo(A,new THREE.BoxGeometry(.27,.04,.29),helm,mx(0,y+.91,z+.05));addGeo(A,new THREE.BoxGeometry(.09,.07,.09),skin,mx(0,y+.6,z+.05));for(const sd of [-1,1])addGeo(A,new THREE.BoxGeometry(.1,.1,.1),skin,mx(sd*.21,y+.34,z+.4));if(!pol&&!tra)addGeo(A,new THREE.BoxGeometry(.3,.4,.12),pants,mx(0,y+.32,z-.17,.18*f,0,0));
  const g=toGeo(A);RG.set(key,g);return g}
function mergeG(list){const A=B();list.forEach(g=>addGeo(A,g,'#fff'));const g=toGeo(A);g.deleteAttribute('color');return g}
const sirenMat=[new THREE.MeshBasicMaterial({color:0xff2a1a}),new THREE.MeshBasicMaterial({color:0x2a5bff})];
function build(type,col,alt){const d=design(type,col,alt);const root=new THREE.Group();const near=new THREE.Group();root.add(near);
  const body=new THREE.Group();near.add(body);// body moves with the suspension; wheels stay on the ground
  const paint=new THREE.Mesh(d.bodyGeo,M.paint);paint.castShadow=true;body.add(paint);
  let inner=null,clear=null,wheelM=null;if(d.innerGeo){inner=new THREE.Mesh(d.innerGeo,M.inner);clear=new THREE.Mesh(d.glassGeo,M.clear);clear.renderOrder=2;const w=d.ctl.wheel,g=new THREE.Group();g.position.set(w.x,w.y,w.z);g.rotation.x=w.t;wheelM=new THREE.Mesh(steerG(w.r),M.inner);g.add(wheelM);body.add(inner,clear,g)}
  for(const g of d.glass){const m=new THREE.Mesh(g,M.glass);m.renderOrder=2;body.add(m)}
  const hm=d.head?new THREE.Mesh(d.head,M.head):null;if(hm)body.add(hm);const tm=d.tail?new THREE.Mesh(d.tail,M.tail):null;if(tm)body.add(tm);
  const PL=d.moto?PLATESM:d.publico?PLATESP:PLATES,plate=PL[Math.floor(Math.random()*PL.length)];for(const g of d.plates)body.add(new THREE.Mesh(g,plate));
  let siren=null;for(const e of d.extra||[]){if(e.mat==='siren'){const bb=e.geo.clone();bb.computeBoundingBox();const c=bb.boundingBox.getCenter(new THREE.Vector3());
      const sm=d.sirenSmall,sw=sm?.1:.46,so=sm?.07:.25,l=new THREE.Mesh(new THREE.BoxGeometry(sw,sm?.08:.1,sm?.1:.22),sirenMat[0]),r=new THREE.Mesh(new THREE.BoxGeometry(sw,sm?.08:.1,sm?.1:.22),sirenMat[1]);l.position.set(c.x-so,c.y,c.z);r.position.set(c.x+so,c.y,c.z);body.add(l,r);siren=[l,r]}
    else body.add(new THREE.Mesh(e.geo,e.mat))}
  const wheels=d.wheels.map((w,i)=>{const piv=new THREE.Group();piv.position.set(w.x,w.r,w.z);const m=new THREE.Mesh(d.wgeo[i],M.wheel);m.castShadow=false;if(w.x<0&&w.style!=='wood')m.rotation.y=Math.PI;piv.add(m);near.add(piv);return{piv,m,r:w.r,front:w.front,flip:w.x<0&&w.style!=='wood'}});
  const sh=new THREE.Mesh(new THREE.PlaneGeometry(d.wid+.7,d.len+.8),M.shadow);sh.rotation.x=-Math.PI/2;sh.position.y=.04;sh.renderOrder=1;root.add(sh);
  const lod=new THREE.Mesh(d.lodGeo,M.lod);lod.visible=false;lod.castShadow=true;root.add(lod);
  // far-away riders for two-wheelers (driver and the one behind), so a distant motorcycle never looks empty
  // articulated bus: the rear body hangs from the joint and turns on its own (see trailerStep)
  let trailer=null;if(d.trailer){const t=d.trailer,g=new THREE.Group();g.position.z=t.hz;near.add(g);const pm=new THREE.Mesh(t.bodyGeo,M.paint);pm.castShadow=true;g.add(pm);if(t.innerGeo){const gl=new THREE.Mesh(t.glassGeo,M.clear);gl.renderOrder=2;g.add(new THREE.Mesh(t.innerGeo,M.inner),gl)}for(const q of t.plates||[])g.add(new THREE.Mesh(q,plate));
    for(const q of t.glass){const m=new THREE.Mesh(q,M.glass);m.renderOrder=2;g.add(m)}for(const e of t.extra)g.add(new THREE.Mesh(e.geo,e.mat));
    const tm2=t.tailGeo?new THREE.Mesh(t.tailGeo,M.tail):null;if(tm2)g.add(tm2);
    t.wheels.forEach((w,i)=>{const piv=new THREE.Group();piv.position.set(w.x,w.r,w.z);const m=new THREE.Mesh(t.wgeo[i],M.wheel);if(w.x<0)m.rotation.y=Math.PI;piv.add(m);g.add(piv);wheels.push({piv,m,r:w.r,front:false,flip:w.x<0})});
    trailer={g,hz:t.hz,Lt:t.Lt,ax:null,az:0,tail:tm2}}
  let lodR=null;if(d.moto){lodR=[riderGeo(type,d.seat,false),riderGeo(type,d.seat,true)].map(g=>{const m=new THREE.Mesh(g,M.lod);m.visible=false;root.add(m);return m})}
  return{root,near,body,paint,inner,glass:clear,steerM:wheelM,doorDefs:d.innerGeo?d.doors:null,ctl:d.ctl||null,steerA:0,footDown:0,wheels,lod,lodR,trailer,headMesh:hm,tailMesh:tm,siren,seat:d.seat,len:d.len,wid:d.wid,horse:d.horse,moto:!!d.moto,open:!!d.open,spin:0,steer:0,pitch:0,roll:0,pv:0,rv:0,lastSpeed:0,bounce:0}}
// per-frame animation: wheel spin & steering, suspension pitch/roll, brake lights
function animateRig(R,speed,yawRate,dt,opt){opt=opt||{};const near=!R.lod.visible;
  R.spin+=speed*dt;const acc=(speed-R.lastSpeed)/Math.max(dt,1e-3);R.lastSpeed=speed;
  if(near){for(const w of R.wheels){w.m.rotation.x=(w.flip?-1:1)*R.spin/w.r;if(w.front){const st=R.steerT=Math.max(-.55,Math.min(.55,yawRate*2.6/Math.max(2,Math.abs(speed))*Math.sign(speed||1)));w.piv.rotation.y+=(st-w.piv.rotation.y)*Math.min(1,dt*8)}}
    if(R.steerT!==undefined){R.steerA+=(R.steerT-R.steerA)*Math.min(1,dt*8);if(R.steerM)R.steerM.rotation.z=-R.steerA*2.1}
    if(R.moto)R.footDown+=((Math.abs(speed)<.7?1:0)-R.footDown)*Math.min(1,dt*7);
    // spring-damper on pitch (accel/brake) and roll (cornering)
    const tp=R.moto?0:Math.max(-.045,Math.min(.045,-acc*.006)),tr=R.moto?Math.max(-.6,Math.min(.6,-yawRate*speed*.075)):Math.max(-.05,Math.min(.05,yawRate*speed*.012));
    R.pv+=((tp-R.pitch)*60-R.pv*9)*dt;R.pitch+=R.pv*dt;R.rv+=((tr-R.roll)*(R.moto?30:55)-R.rv*(R.moto?10:8))*dt;R.roll+=R.rv*dt;
    R.bounce+=Math.abs(speed)*dt;const bump=opt.cobble?Math.sin(R.bounce*9)*.012*Math.min(1,Math.abs(speed)/6):0;
    if(R.moto){R.near.rotation.z=R.roll}else{R.body.rotation.x=R.pitch;R.body.rotation.z=R.roll;R.body.position.y=bump+Math.abs(R.pitch)*.2}}
  const bm=acc<-2.5||opt.braking?M.brake:M.tail;if(R.tailMesh)R.tailMesh.material=bm;if(R.trailer&&R.trailer.tail)R.trailer.tail.material=bm}
// articulated bus: the rear axle is dragged by the joint (like a trailer), so the rear body follows the front one's path around corners
function trailerStep(R,x,z,yaw){const T=R.trailer;if(!T)return;const sn=Math.sin(yaw),cs=Math.cos(yaw),hx=x+sn*T.hz,hz=z+cs*T.hz;
  if(T.ax===null||Math.abs(Math.hypot(T.ax-hx,T.az-hz)-T.Lt)>3){T.ax=hx-sn*T.Lt;T.az=hz-cs*T.Lt}
  let dx=T.ax-hx,dz=T.az-hz;const l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;
  let rel=Math.atan2(-dx,-dz)-yaw;rel=((rel+Math.PI)%(Math.PI*2)+Math.PI*2)%(Math.PI*2)-Math.PI;rel=Math.max(-.8,Math.min(.8,rel));
  const ty=yaw+rel;T.ax=hx-Math.sin(ty)*T.Lt;T.az=hz-Math.cos(ty)*T.Lt;T.g.rotation.y=rel}
function setNear(R,on){R.near.visible=on;R.lod.visible=!on}
/* puertas: al abrir, la lata, el vidrio y la tapa de esa puerta pasan a un grupo con la bisagra en el borde de adelante; al cerrar vuelven a la malla */
const KIND={paint:'paint',inner:'inner',glass:'glass'};
function openDoor(R,key){const D=R.doorDefs&&R.doorDefs.find(d=>d.key===key);if(!D)return null;R.openD=R.openD||{};if(R.openD[key])return R.openD[key];
  const g=new THREE.Group(),hx=D.side*D.hx,hz=D.z1;g.position.set(hx,0,hz);const saved=[];
  for(const kind in KIND){const mesh=R[kind],parts=D.parts.filter(p=>p[0]===kind);if(!parts.length)continue;
    R.own=R.own||{};if(!R.own[kind]){R.own[kind]=mesh.geometry;mesh.geometry=mesh.geometry.clone()}
    const at=mesh.geometry.attributes,n=parts.reduce((s,p)=>s+p[2],0),P=new Float32Array(n*3),N=new Float32Array(n*3),K=new Float32Array(n*3);let o=0;
    for(const [,s,c] of parts){P.set(at.position.array.subarray(s*3,(s+c)*3),o);N.set(at.normal.array.subarray(s*3,(s+c)*3),o);K.set(at.color.array.subarray(s*3,(s+c)*3),o);saved.push([kind,s,at.position.array.slice(s*3,(s+c)*3)]);at.position.array.fill(0,s*3,(s+c)*3);o+=c*3}
    at.position.needsUpdate=true;for(let i=0;i<P.length;i+=3){P[i]-=hx;P[i+2]-=hz}
    const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.BufferAttribute(P,3));q.setAttribute('normal',new THREE.BufferAttribute(N,3));q.setAttribute('color',new THREE.BufferAttribute(K,3));q.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(n*2),2));
    const m=new THREE.Mesh(q,mesh.material);m.renderOrder=mesh.renderOrder;m.castShadow=mesh.castShadow;g.add(m)}
  R.body.add(g);return R.openD[key]={g,D,saved,side:D.side,hin:new THREE.Vector3(D.side*D.in[0],D.in[1],D.in[2]),hout:new THREE.Vector3(D.side*D.out[0],D.out[1],D.out[2])}}
function closeDoor(R,key){const o=R.openD&&R.openD[key];if(!o)return;delete R.openD[key];R.body.remove(o.g);o.g.children.forEach(m=>m.geometry.dispose());
  for(const [kind,s,arr] of o.saved){const a=R[kind].geometry.attributes.position;a.array.set(arr,s*3);a.needsUpdate=true}
  // con todas cerradas vuelve a la malla compartida (salvo la lata abollada, que es propia)
  if(!Object.keys(R.openD).length){for(const kind in R.own){if(kind==='paint'&&R.dmg!==undefined)continue;R[kind].geometry.dispose();R[kind].geometry=R.own[kind]}R.own=R.dmg!==undefined?{paint:R.own.paint||true}:null}}
return{CARROS,openDoor,closeDoor,build,animateRig,setNear,trailerStep,M,sirenMat,design}};
