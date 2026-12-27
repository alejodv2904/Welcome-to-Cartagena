/* Vehículos de Cartagena modelados por código: carrocería curva (secciones interpoladas), vidrios y pintura con reflejos,
   ruedas con llanta y rin que giran y doblan, suspensión, luces, placas y sombra de contacto. Diseños genéricos (sin marcas). */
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
function plateTex(){// Colombian private plate: yellow, black letters ABC·123, city below
  const c=document.createElement('canvas');c.width=128;c.height=64;const g=c.getContext('2d');g.fillStyle='#f6c516';g.fillRect(0,0,128,64);g.strokeStyle='#111';g.lineWidth=4;g.strokeRect(2,2,124,60);
  const L='ABCDEFGHJKLMNPRSTUVWXYZ';let s='';for(let i=0;i<3;i++)s+=L[Math.floor(Math.random()*L.length)];s+=' '+String(Math.floor(100+Math.random()*899));
  g.fillStyle='#111';g.font='bold 30px Arial Narrow,Arial,sans-serif';g.textAlign='center';g.fillText(s,64,38);g.font='bold 11px Arial,sans-serif';g.fillText('CARTAGENA',64,56);return new THREE.CanvasTexture(c)}
const PLATES=[...Array(10)].map(()=>new THREE.MeshLambertMaterial({map:plateTex()}));
function signTex(text,bg,fg,w,h){const c=document.createElement('canvas');c.width=w||256;c.height=h||64;const g=c.getContext('2d');g.fillStyle=bg;g.fillRect(0,0,c.width,c.height);g.fillStyle=fg;g.font='bold '+Math.round(c.height*.62)+'px Arial Narrow,Arial,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(text,c.width/2,c.height/2+2,c.width-10);return new THREE.CanvasTexture(c)}
M.taxiSign=new THREE.MeshBasicMaterial({map:signTex('TAXI','#fff4c2','#111',128,48)});
M.police=new THREE.MeshLambertMaterial({map:signTex('POLICÍA','#ffffff','#0f6b33',256,48),transparent:true});
M.busSign=new THREE.MeshBasicMaterial({map:signTex('CENTRO · BOCAGRANDE','#111','#ffb020',256,40)});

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
  const rimC=style==='black'?'#2b2b2b':style==='steel'?'#8d9196':'#c9ccd1';
  const dish=new THREE.CylinderGeometry(ri,ri,.03,20);dish.rotateZ(Math.PI/2);addGeo(A,dish,'#55585c',mx(w*.32,0,0));
  const lip=new THREE.TorusGeometry(ri*.98,.018,6,22);lip.rotateY(Math.PI/2);addGeo(A,lip,rimC,mx(w*.4,0,0));
  for(let k=0;k<spokes;k++){const a=k/spokes*TAU;const sp=new THREE.BoxGeometry(.03,ri*.9,ri*.18);addGeo(A,sp,rimC,mx(w*.39,Math.cos(a)*ri*.47,Math.sin(a)*ri*.47,a,0,0))}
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
function prof(p,z){const w=p.w(z),y0=p.y0(z),yt=p.yt(z),r=Math.min(.12,(yt-y0)*.3),bx=p.boxy;return[[0,y0],[w*(bx?.97:.92),y0],[w,y0+r*.8],[w,yt-(bx?.06:.11)],[w*(bx?.995:.965),yt-.03],[w-p.th,yt],[w*.5,yt+(bx?.004:.012)],[0,yt+(bx?.004:.018)]]}
function shell(A,p,col){const zs=new Set();const n=p.n||26,L=p.z1-p.z0;for(let i=0;i<=n;i++)zs.add(+(p.z0+L*(.5-.5*Math.cos(Math.PI*i/n))).toFixed(4));
  const must=[p.zr,p.zf];for(const d of p.doors)must.push(d.z0,d.z1);let l=[...zs].filter(z=>z===+p.z0.toFixed(4)||z===+p.z1.toFixed(4)||!must.some(m=>Math.abs(m-z)<.05)).concat(must);l=[...new Set(l)].sort((a,b)=>a-b);
  const g=loft(l.map(z=>({z,pts:prof(p,z)}))),I=g.index.array,P=g.attributes.position,N=g.attributes.normal,cc=C(col),k=14;
  const put=(t)=>{for(let q=0;q<3;q++){const i=I[t+q];A.p.push(P.getX(i),P.getY(i),P.getZ(i));A.n.push(N.getX(i),N.getY(i),N.getZ(i));A.c.push(cc.r,cc.g,cc.b);A.u.push(0,0)}};
  const strip=(j,i)=>{put((j*k+i)*6);put((j*k+i)*6+3)};
  const inDoor=(j,i)=>{const z=(l[j]+l[j+1])/2,s=i>=2&&i<=4?1:i>=9&&i<=11?-1:0;return s&&p.doors.find(d=>d.side===s&&z>d.z0&&z<d.z1)};
  for(let j=0;j<l.length-1;j++)for(let i=0;i<k;i++){const z=(l[j]+l[j+1])/2;if(i>=5&&i<=8&&z>p.zr&&z<p.zf||inDoor(j,i))continue;strip(j,i)}
  for(let t=(l.length-1)*k*6;t<I.length;t+=3)put(t);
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
  const nx=8,ex=.035,rx=wt+.046,ry=x=>roof+.028+.034*(1-Math.pow(Math.abs(x/rx),2.4));for(let i=0;i<nx;i++){const x0=rx,a=-x0+2*x0*i/nx,b=-x0+2*x0*(i+1)/nx,y=ry,za=p.cz1-ex,zb=p.cz0+ex,s=A.p.length/3;
      q4(A,[a,y(a),za],[a,y(a),zb],[b,y(b),zb],[b,y(b),za],col);const nn=x=>{const d=-(y(x+.01)-y(x-.01))/.02,l=Math.hypot(d,1);return[d/l,1/l,0]};[a,a,b,a,b,b].forEach((x,k)=>{const n=nn(x);A.n[(s+k)*3]=n[0];A.n[(s+k)*3+1]=n[1];A.n[(s+k)*3+2]=0})}
  if(!hd)for(let i=0;i<nx;i++)for(const [z,d] of [[p.cz1-ex,-1],[p.cz0+ex,1]]){const a=-rx+2*rx*i/nx,b=-rx+2*rx*(i+1)/nx;face(A,[a,roof-.012,z],[b,roof-.012,z],[b,ry(b),z],[a,ry(a),z],col,[0,0,d])}
  if(!hd)for(const s of [-1,1])face(A,[s*rx,roof-.012,p.cz1-ex],[s*rx,roof-.012,p.cz0+ex],[s*rx,ry(rx),p.cz0+ex],[s*rx,ry(rx),p.cz1-ex],col,[s,0,0]);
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
    const zz=new Set([p.zr,p.cz1,p.cz0,p.zf]);for(const d of p.doors)if(d.side===s){zz.add(d.z0);zz.add(d.z1)}for(let z=p.zr;z<p.zf;z+=.2)zz.add(z);const l=[...zz].sort((a,b)=>a-b);
    const seg=(a,b)=>face(G,[s*sx(yb(a)-.01),yb(a)-.01,a],[s*sx(yb(b)-.01),yb(b)-.01,b],[s*sx(rl(b)),rl(b),b],[s*sx(rl(a)),rl(a),a],'#ffffff',[s,0,0]);
    const of=(a,b)=>p.doors.find(d=>d.side===s&&(a+b)/2>d.z0&&(a+b)/2<d.z1)||null;
    for(let i=0;i<l.length-1;i++)if(!of(l[i],l[i+1])&&!(p.blind&&l[i]<p.blind))seg(l[i],l[i+1]);for(const d of p.doors)if(d.side===s)mark(d,'glass',G,()=>{for(let i=0;i<l.length-1;i++)if(of(l[i],l[i+1])===d)seg(l[i],l[i+1])})}
  const pane=(M,zb,zt,y0,y1,d,bow,cl,ins)=>{const n=8,x0=sx(y0)-(ins||0),x1=sx(y1)-(ins||0);for(let i=0;i<n;i++){const u=-1+2*i/n,v=-1+2*(i+1)/n,k=q=>d*bow*(1-q*q);
      const s=M.p.length/3;face(M,[u*x0,y0,zb+k(u)],[v*x0,y0,zb+k(v)],[v*x1,y1,zt+k(v)*.6],[u*x1,y1,zt+k(u)*.6],cl,[0,0,d]);}};
  pane(G,p.zf,p.cz0,yf-.01,top,1,p.bow===undefined?.07:p.bow,'#ffffff');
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
  for(const z of p.wz||[])if(z-p.wr<zF&&z+p.wr>zB)for(const s of [-1,1]){const q=p.wr+.05,x0=W-.25,x1=W-.02,g=new THREE.CylinderGeometry(q,q,x1-x0,14,1,true,0,TAU);g.rotateZ(Math.PI/2);addGeo(N,g,'#222427',mx(s*(x0+x1)/2,p.wr,z));const c2=new THREE.CircleGeometry(q,14);addGeo(N,c2,'#222427',mx(s*x0,p.wr,z,0,-s*Math.PI/2,0))}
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
function wells(A,W,wz,r){for(const z of wz)for(const s of [-1,1]){const g=new THREE.CircleGeometry(r+.055,22,-.35,Math.PI+.7);addGeo(A,g,'#0b0b0c',mx(s*(W+.004),r+.005,z,0,s*Math.PI/2,0));const t=new THREE.TorusGeometry(r+.06,.013,5,22,Math.PI);addGeo(A,t,'#1b1c1e',mx(s*(W+.004),r+.005,z,0,s*Math.PI/2,0))}}
/* ---------- vehicle designs ---------- */
const SPEC={};
// each returns {A (painted body arrays), glass:[geo], head:[geo], tail:[geo], extra:[{geo,mat}], wheels:[{x,z,r,w,front,spokes,style}], seat:{x,y,z}, len, wid,
// inner (interior), doors, ctl (steering wheel, pedals and lean of the driver)}
function sedan(col,o){o=o||{};const L=o.L||4.45,W=(o.W||1.76)/2,A=B();const hood=o.hood||.92,deck=o.deck||.97,belt=o.belt||.88;
  const roof=o.roof||1.48,zf=o.zf!==undefined?o.zf:.9,zr=o.zr!==undefined?o.zr:-1.62,cz0=zf-(o.ws||.62),cz1=zr+(o.rw||.55);const wz=o.wz||[L/2-.92,-L/2+.85],wr=o.wr||.32;
  const hip=o.hip||.57,fl=o.fl||.36,sz=zf-.93,rz=sz-(o.rk||.83),x0=W*.42;
  const zB=sz-.27,f0=Math.min(zf-.1,wz[0]-wr-.08),r1=Math.max(zr+.12,wz[1]+wr+.09);
  const doors=[];for(const s of [1,-1]){const k=s>0?'L':'R';doors.push({key:k+'f',side:s,z0:zB+.0,z1:f0,parts:[]});if(!o.two)doors.push({key:k+'r',side:s,z0:r1,z1:zB-.012,parts:[]})}
  const tail0=-L/2,p={z0:-L/2,z1:L/2,W,wz,wr,th:W*.135,belt,roof,wt:W*.75,zf,zr,cz0,cz1,fl,hip,sz,x0,doors,tap:TAPIZ[(o.tp!==undefined?o.tp:parseInt(C(col).getHexString(),16))%TAPIZ.length],pillars:[zB-.006],
    w:z=>W*interp([[-L/2,.86],[-L/2+.35,.98],[L/2-.45,.98],[L/2,.84]],z),y0:z=>interp([[-L/2,.42],[-L/2+.5,.3],[L/2-.6,.3],[L/2,.4]],z),
    yt:z=>interp([[tail0,deck-.06],[Math.min(tail0+.4,zr-.02),deck+.01],[zr,deck],[zr+.55,belt],[zf-.3,belt],[zf,hood+.03],[L/2-.35,hood-.04],[L/2,hood-.14]],z),
    seats:[[x0,hip,sz,.5],[-x0,hip,sz,.5],[0,hip+.02,rz,W*1.56,{bench:true,heads:[x0,-x0],sb:.54}]],zback:rz-.3,fw:zf+.06};
  shell(A,p,col);const cb=cabin(A,p,col);
  // bumpers, grille, sills, mirrors
  const dark='#1e1f21';addGeo(A,rbox(W*2-.06,.22,.2,.07),o.bumper||col,mx(0,.42,L/2-.03));addGeo(A,rbox(W*2-.06,.22,.2,.07),o.bumper||col,mx(0,.44,-L/2+.03));
  addGeo(A,new THREE.BoxGeometry(W*1.1,.13,.04),dark,mx(0,hood-.29,L/2+.0));for(let k=0;k<3;k++)addGeo(A,new THREE.BoxGeometry(W*1.06,.012,.02),'#9a9da2',mx(0,hood-.33+k*.04,L/2+.02));addGeo(A,new THREE.BoxGeometry(W*1.4,.07,.05),dark,mx(0,.35,L/2+.06));
  for(const s of [-1,1]){addGeo(A,new THREE.BoxGeometry(.03,.08,wz[0]-wz[1]-2*wr-.12),dark,mx(s*(W-.01),.34,(wz[0]+wz[1])/2));
    mark(doors.find(d=>d.side===s&&d.z1===f0),'paint',A,()=>{addGeo(A,rbox(.19,.12,.09,.035),col,mx(s*(W+.07),belt+.1,f0-.12));addGeo(A,new THREE.BoxGeometry(.15,.085,.006),'#a9bccb',mx(s*(W+.075),belt+.1,f0-.168));addGeo(A,new THREE.BoxGeometry(.12,.03,.05),dark,mx(s*(W-.05),belt+.05,f0-.12))});
    if(o.checks)for(let k=0;k<8;k++)sideBox(A,p,.012,.06,.12,k%2?'#111':'#f2c01e',s,W-.012,.6,-.93+k*.2)}
  wells(A,W-.008,wz,wr);
  const head=[],tail=[];for(const s of [-1,1]){head.push(rbox(.34,.12,.08,.03).applyMatrix4(mx(s*(W-.27),hood-.24,L/2-.03,-.2,s*.18,0)));tail.push(rbox(.3,.13,.07,.03).applyMatrix4(mx(s*(W-.26),deck-.2,-L/2-.012,0,s*.1,0)))}
  const plates=[new THREE.PlaneGeometry(.34,.17).applyMatrix4(mx(0,.45,L/2+.078)),new THREE.PlaneGeometry(.34,.17).applyMatrix4(mx(0,.66,-L/2-.012,0,Math.PI,0))];
  return Object.assign({A,p,head,tail,plates,wheels:wz.map((z,i)=>[-1,1].map(s=>({x:s*(W-.1),z,r:wr,w:.21,front:i===0,spokes:o.spokes||5,style:o.rim||'alloy'}))).flat(),
    seat:{x:x0,y:hip-.12,z:sz,rz,ry:.02},len:L,wid:W*2,roof,cz0,cz1},cb)}
SPEC.car=(col)=>sedan(col);
SPEC.hatch=(col)=>sedan(col,{L:3.7,W:1.68,roof:1.53,zr:-1.7,zf:.76,ws:.58,rw:.3,deck:.98,hood:.92,belt:.91,hip:.61,wz:[1.2,-1.22],wr:.3,spokes:4,rim:'steel'});
SPEC.taxi=(col)=>{const s=sedan(col,{L:3.65,W:1.66,roof:1.55,zr:-1.68,zf:.75,ws:.57,rw:.32,deck:.98,hood:.92,belt:.91,hip:.61,wz:[1.18,-1.2],wr:.29,spokes:4,rim:'steel',bumper:'#2a2a2a',checks:true,tp:2});
  s.extra=[{geo:new THREE.BoxGeometry(.56,.16,.22).applyMatrix4(mx(0,s.roof+.11,(s.cz0+s.cz1)/2)),mat:M.taxiSign}];
  // taxímetro en el tablero y rosario en el retrovisor
  const N=s.inner,zf=.75,y=.95;addGeo(N,rbox(.15,.07,.08,.015),'#17181a',mx(-.12,y+.045,zf-.26));addGeo(N,new THREE.BoxGeometry(.11,.035,.005),'#d8261a',mx(-.12,y+.05,zf-.303));
  for(let k=0;k<7;k++)for(const q of [-1,1])addGeo(N,new THREE.SphereGeometry(.007,5,4),'#7a4a26',mx(q*.018*Math.sin((k+1)/8*Math.PI),1.39-k*.02,s.cz0+.07));addGeo(N,new THREE.BoxGeometry(.008,.045,.006),'#c9a54a',mx(0,1.23,s.cz0+.07));addGeo(N,new THREE.BoxGeometry(.028,.008,.006),'#c9a54a',mx(0,1.238,s.cz0+.07));return s};
SPEC.suv=(col)=>sedan(col,{L:4.6,W:1.86,roof:1.76,hood:1.1,deck:1.12,belt:1.05,hip:.8,fl:.46,zr:-2.12,zf:.93,ws:.6,rw:.28,wz:[1.42,-1.42],wr:.37,spokes:6});
SPEC.police=(col)=>{const s=sedan('#f4f4f2',{L:4.5,W:1.78,roof:1.48,bumper:'#1f1f1f'});
  for(const sd of [-1,1]){addGeo(s.A,new THREE.BoxGeometry(.012,.16,3.6),'#0f6b33',mx(sd*(1.78/2+.006),.66,0));addGeo(s.A,new THREE.BoxGeometry(.012,.04,3.6),'#f2c01e',mx(sd*(1.78/2+.007),.56,0))}
  const bar=new THREE.BoxGeometry(1.0,.1,.24).applyMatrix4(mx(0,s.roof+.07,(s.cz0+s.cz1)/2));s.extra=[{geo:bar,mat:'siren'}];
  s.extra.push({geo:new THREE.PlaneGeometry(1.4,.26).applyMatrix4(mx(1.78/2+.012,.86,-.2,0,Math.PI/2,0)),mat:M.police},{geo:new THREE.PlaneGeometry(1.4,.26).applyMatrix4(mx(-1.78/2-.012,.86,-.2,0,-Math.PI/2,0)),mat:M.police});return s};
// buseta: carrocería alta con ventanas de verdad, puerta del conductor y puerta de pasajeros, puestos de a dos y pasamanos
SPEC.buseta=(col,alt)=>{const L=7,W=1.125,H=2.85,A=B(),wz=[1.45,-2.2],wr=.42,belt=1.55,fl=.85,x0=.6,sz=2.42,hip=1.42;
  const doors=[{key:'Lf',side:1,z0:2.02,z1:3.0,parts:[]},{key:'Rf',side:-1,z0:2.02,z1:3.0,parts:[]}],rows=[.95,.05,-.85,-1.75],seats=[[x0,hip,sz,.5,{legs:fl}]];
  for(const z of rows)for(const s of [-1,1])seats.push([s*.6,fl+.52,z,.82,{bench:true,heads:[.2,-.2],legs:fl,nohead:true}]);seats.push([0,fl+.52,-2.78,2.0,{bench:true,nohead:true,legs:fl}]);
  const p={z0:-L/2,z1:L/2,n:10,boxy:true,W,wz,wr:.32,fw:L/2-.07,th:.085,belt,roof:H,head:.3,wt:W-.075,zf:L/2-.05,cz0:L/2-.16,cz1:-L/2+.08,zr:-L/2+.03,bow:.03,fl,hip,sz,x0,doors,tap:['#2f4a6d','#4f77a8'],pillars:[2.0,1.0,0,-1,-2,3.02],pilC:col,pw:[.1,.1,.14],
    w:z=>W*interp([[-L/2,.975],[-L/2+.2,1],[L/2-.25,1],[L/2,.96]],z),y0:()=>.45,yt:()=>belt,seats,console:false,sr:.21,tilt:.9,wy:.24,wzz:.46,flC:'#4a4d50',rearWall:[1.65,2.4,.8],dashUp:-.1};
  shell(A,p,col);const cb=cabin(A,p,col);const N=cb.inner;
  for(const s of [-1,1]){for(const [a,b,c] of [[.95,1.15,alt[0]],[1.19,1.28,alt[1]]]){sideBox(A,p,.012,b-a,L-.6,c,s,W+.001,(a+b)/2,0)}
    addGeo(N,new THREE.CylinderGeometry(.014,.014,L-2.4,6).applyMatrix4(mx(0,0,0,Math.PI/2)),'#d5d8dc',mx(s*.32,H-.34,-.6));// pasamanos
    addGeo(A,new THREE.BoxGeometry(.04,.04,.3),'#1b1b1b',mx(s*(W+.03),H-.5,L/2+.08));addGeo(A,rbox(.1,.32,.14,.04),'#1e1f21',mx(s*(W+.05),H-.72,L/2+.2))}
  for(const z of [1.7,-.4])addGeo(N,new THREE.CylinderGeometry(.016,.016,H-.34-fl,6),'#d5d8dc',mx(-.32,(H-.34+fl)/2,z));
  for(const [a,b,c] of [[.95,1.15,alt[0]],[1.19,1.28,alt[1]]])for(const d of [-1,1])addGeo(A,new THREE.BoxGeometry(W*1.84,b-a,.02),c,mx(0,(a+b)/2,d*(L/2+.002)));
  addGeo(A,new THREE.BoxGeometry(W*1.2,.2,.03),'#1b1c1e',mx(0,.82,L/2+.01));addGeo(A,rbox(W*2,.28,.18,.06),'#1e1f21',mx(0,.55,L/2+.02));addGeo(A,rbox(W*2,.28,.18,.06),'#1e1f21',mx(0,.55,-L/2-.02));
  addGeo(N,new THREE.BoxGeometry(.3,.02,.5),'#2f3236',mx(-.85,.62,2.5));wells(A,W,wz,wr);
  const extra=[{geo:new THREE.PlaneGeometry(1.5,.24).applyMatrix4(mx(0,H-.15,L/2-.115)),mat:M.busSign}];
  const head=[],tail=[];for(const s of [-1,1]){head.push(rbox(.3,.17,.07,.03).applyMatrix4(mx(s*(W-.28),.82,L/2+.0)));tail.push(rbox(.18,.3,.06,.025).applyMatrix4(mx(s*(W-.17),1.42,-L/2-.005)))}
  const plates=[new THREE.PlaneGeometry(.34,.17).applyMatrix4(mx(0,.55,L/2+.115)),new THREE.PlaneGeometry(.34,.17).applyMatrix4(mx(0,.7,-L/2-.115,0,Math.PI,0))];
  return Object.assign({A,p,head,tail,plates,extra,wheels:wz.map((z,i)=>[-1,1].map(s=>({x:s*(W-.13),z,r:wr,w:.28,front:i===0,spokes:8,style:'steel'}))).flat(),
    seat:{x:x0,y:hip-.12,z:sz,rx:.4,rz:rows[0],ry:fl+.52-hip,aisle:true},len:L,wid:W*2,roof:H},cb)};
/* ---------- buses de Transcaribe ----------
   padrón (alimentador, 12 m) y articulado (troncal, 18 m): blanco arriba, franja negra de ventanas, faldón y esquinas naranja,
   la gaviota y el nombre del sistema, número interno, letrero LED adelante y parabrisas de vidrio (se ve el conductor).
   La pintura de los costados, el frente y la cola son texturas dibujadas aquí mismo. */
const TCOR='#f2661c',TBLK='#121619',TEX_C=new Map();
function cv(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
function gull(g,x,y,s,col){// gaviota estilizada (dos alas curvas sobre una ola)
  g.save();g.translate(x,y);g.scale(s,s);g.fillStyle=col;g.beginPath();g.moveTo(-30,4);g.quadraticCurveTo(-16,-14,0,-2);g.quadraticCurveTo(16,-14,30,4);g.quadraticCurveTo(16,-6,0,6);g.quadraticCurveTo(-16,-6,-30,4);g.fill();
  g.lineWidth=3.2;g.strokeStyle=col;g.beginPath();g.moveTo(-26,16);g.quadraticCurveTo(-12,8,0,14);g.quadraticCurveTo(12,20,26,12);g.stroke();g.restore()}
// costado: L metros de largo, alto de .3 m a H; frontLeft: el frente queda a la izquierda de la textura (lado +x del vehículo)
// o: {doors:[[desde el frente (m), ancho]], num, art:'front'|'rear'|undefined, cab: metros de cabina adelante (sin ventanas pintadas)}
function tcSideTex(L,H,frontLeft,o){const key='s'+L+H+frontLeft+JSON.stringify(o);if(TEX_C.has(key))return TEX_C.get(key);
  const PX=64,Wc=Math.round(L*PX),Hc=Math.round((H-.3)*PX),c=cv(Wc,Hc),g=c.getContext('2d');
  const X=m=>frontLeft?m*PX:Wc-m*PX,Y=y=>Hc-(y-.3)*PX;// m: metros desde el frente; y: altura sobre el piso
  const rect=(m0,m1,y0,y1,col)=>{const a=X(m0),b=X(m1);g.fillStyle=col;g.fillRect(Math.min(a,b),Y(y1),Math.abs(b-a),Y(y0)-Y(y1))};
  g.fillStyle='#f6f6f3';g.fillRect(0,0,Wc,Hc);
  // franja de ventanas y techo
  const wy0=1.22,wy1=H-.28;rect(0,L,wy0,wy1,'#1a2228');rect(0,L,H-.2,H,'#202428');
  // reflejo del cielo en los vidrios y parales
  {const gr=g.createLinearGradient(0,Y(wy1),0,Y(wy0));gr.addColorStop(0,'rgba(120,150,170,.35)');gr.addColorStop(.5,'rgba(40,55,65,.15)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(0,Y(wy1),Wc,Y(wy0)-Y(wy1))}
  for(let m=(o.cab||0)+.9;m<L-.3;m+=1.45)rect(m,m+.07,wy0,wy1,TBLK);
  // faldón naranja: bajo a lo largo, sube en la esquina delantera y en la trasera de cada cuerpo
  g.fillStyle=TCOR;g.beginPath();
  const pts=o.art==='rear'?[[0,.3],[0,.62],[L-2.2,.62],[L-.9,1.18],[L,1.18],[L,.3]]:o.art==='front'?[[0,.3],[0,1.18],[.9,1.18],[2.3,.62],[L,.62],[L,.3]]:[[0,.3],[0,1.18],[.9,1.18],[2.3,.62],[L-2.2,.62],[L-.8,1.18],[L,1.18],[L,.3]];
  pts.forEach(([m,y],i)=>i?g.lineTo(X(m),Y(y)):g.moveTo(X(m),Y(y)));g.closePath();g.fill();
  rect(0,L,wy0-.06,wy0,'#d8d8d4');
  // rejillas traseras (motor) en el último tramo de abajo
  if(o.art!=='front')for(let k=0;k<5;k++)rect(L-2.0+k*.22,L-1.88+k*.22,.68,1.08,'#8b8f93');
  // puertas: vidrio de piso a techo con marco negro
  for(const [m,w] of o.doors||[]){rect(m-.04,m+w+.04,.32,wy1,TBLK);rect(m+.05,m+w/2-.03,.4,wy1-.06,'#25323b');rect(m+w/2+.03,m+w-.05,.4,wy1-.06,'#25323b');
    rect(m+.05,m+w-.05,.95,1.0,'#9aa3a8')}
  // logo: gaviota naranja y TransCaribe, número interno y silla de ruedas
  if(o.art!=='rear'){const lm=o.art==='front'?5:4.3,ly=.9;gull(g,X(lm),Y(ly+.12),.95,TCOR);g.fillStyle=TCOR;g.font='bold 30px Arial,sans-serif';g.textAlign='center';g.fillText('TransCaribe',X(lm),Y(ly-.32));
    g.fillStyle='#222';g.font='bold 22px Arial Narrow,Arial,sans-serif';g.fillText(o.num||'TC32001',X(1.85),Y(1.06))}
  {const m=o.art==='rear'?2.6:L/2+.6;rect(m,m+.34,.72,1.06,'#1565c0');g.fillStyle='#fff';g.font='bold 20px Arial';g.textAlign='center';g.fillText('♿',X(m+.17),Y(.8))}
  const t=new THREE.CanvasTexture(c);t.anisotropy=4;TEX_C.set(key,t);return t}
// frente: parte baja (de .3 m hasta la base del parabrisas) con esquinas naranja, faros y placa; y letrero LED arriba
function tcFrontTex(W,route){const key='f'+W+route;if(TEX_C.has(key))return TEX_C.get(key);
  const PX=80,Wc=Math.round(W*PX),Hc=Math.round(.95*PX),Hs=Math.round(.32*PX),c=cv(Wc,Hc+Hs),g=c.getContext('2d');
  // letrero (franja superior de la textura)
  g.fillStyle='#0b0d0e';g.fillRect(0,0,Wc,Hs);g.fillStyle='#ffb020';g.font='bold '+Math.round(Hs*.62)+'px Arial Narrow,Arial,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(route,Wc/2,Hs/2+1);
  // parte baja
  const y0=Hs;g.fillStyle='#f6f6f3';g.fillRect(0,y0,Wc,Hc);
  g.fillStyle=TCOR;for(const sd of [0,1]){g.beginPath();const x0=sd?Wc:0,dx=sd?-1:1;g.moveTo(x0,y0);g.lineTo(x0+dx*Wc*.2,y0);g.quadraticCurveTo(x0+dx*Wc*.1,y0+Hc*.55,x0+dx*Wc*.16,y0+Hc);g.lineTo(x0,y0+Hc);g.closePath();g.fill()}
  // faros: franjas oscuras inclinadas con LED
  for(const sd of [0,1]){const cx=sd?Wc*.8:Wc*.2;g.save();g.translate(cx,y0+Hc*.3);g.rotate(sd?.18:-.18);g.fillStyle='#15191c';g.fillRect(-Wc*.11,-9,Wc*.22,18);g.fillStyle='#ffffff';for(let k=0;k<5;k++)g.fillRect(-Wc*.09+k*Wc*.04,-3,Wc*.025,5);g.restore()}
  // placa blanca de servicio público
  const pw=Wc*.2,ph=Hc*.24,py=y0+Hc*.4;g.fillStyle='#fbfbf6';g.fillRect(Wc/2-pw/2,py,pw,ph);g.strokeStyle='#111';g.lineWidth=2;g.strokeRect(Wc/2-pw/2,py,pw,ph);
  g.fillStyle='#111';g.font='bold '+Math.round(ph*.62)+'px Arial Narrow,Arial';g.fillText('WGM '+(100+Math.floor(Math.random()*899)),Wc/2,py+ph*.52);
  g.fillStyle='#1565c0';g.fillRect(Wc*.64,y0+Hc*.62,Hc*.2,Hc*.2);
  const t=new THREE.CanvasTexture(c);t.anisotropy=4;TEX_C.set(key,t);return t}
function tcRearTex(W,H){const key='r'+W+H;if(TEX_C.has(key))return TEX_C.get(key);const PX=64,Wc=Math.round(W*PX),Hc=Math.round((H-.3)*PX),c=cv(Wc,Hc),g=c.getContext('2d');
  g.fillStyle='#f6f6f3';g.fillRect(0,0,Wc,Hc);g.fillStyle='#1a2228';g.fillRect(Wc*.06,Hc*.08,Wc*.88,Hc*.36);g.fillStyle=TCOR;g.fillRect(0,Hc*.72,Wc,Hc*.28);
  g.fillStyle='#8b8f93';for(let k=0;k<6;k++)g.fillRect(Wc*.25,Hc*(.5+k*.035),Wc*.5,Hc*.018);gull(g,Wc/2,Hc*.62,.8,TCOR);
  const t=new THREE.CanvasTexture(c);TEX_C.set(key,t);return t}
// quad with explicit UVs: p = 4 corners [x,y,z] (bottom-left, bottom-right, top-right, top-left as seen from outside), uv = [u0,v0,u1,v1]
function quad(p,uv){const g=new THREE.BufferGeometry();const P=[...p[0],...p[1],...p[2],...p[0],...p[2],...p[3]];const [u0,v0,u1,v1]=uv;
  g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute([u0,v0,u1,v0,u1,v1,u0,v0,u1,v1,u0,v1],2));g.computeVertexNormals();return g}
const decalMat=new Map();function dmat(t){if(!decalMat.has(t))decalMat.set(t,new THREE.MeshLambertMaterial({map:t}));return decalMat.get(t)}
/* one body section: length L centred at zc. cab: driver's cabin with glass at the front (true for the front section).
   doorsR/doorsL: doors on the right (-x) / left (+x) side, in metres from the section's front */
function tcSection(A,glass,extra,o){const L=o.L,W=o.W/2,H=o.H,zc=o.zc||0,zf=zc+L/2,zb=zc-L/2,cab=o.cab?1.75:0;
  // painted box body (rounded loft) behind the cabin
  const Lb=L-cab,zcB=zb+Lb/2;const f={w:z=>W*interp([[-Lb/2,o.art==='front'?1:.985],[-Lb/2+.2,1],[Lb/2,1]],z),y0:z=>.32,yb:z=>H-.3,yt:z=>interp([[-Lb/2,o.art==='front'?H:H-.06],[-Lb/2+.25,H],[Lb/2,H]],z)};
  addGeo(A,bodyLoft(Lb,f,10).applyMatrix4(mx(0,0,zcB)),'#f6f6f3');
  if(cab){const z0=zf-cab;
    addGeo(A,new THREE.BoxGeometry(W*2-.04,.5,cab),'#3a3f44',mx(0,.55,z0+cab/2));// piso y tablero bajo
    addGeo(A,new THREE.BoxGeometry(W*2,.92,.18),'#f6f6f3',mx(0,.77,zf-.09));// frente bajo
    for(const sd of [-1,1])addGeo(A,new THREE.BoxGeometry(.06,.92,cab),'#f6f6f3',mx(sd*(W-.03),.77,z0+cab/2));// costados bajos
    addGeo(A,new THREE.BoxGeometry(W*2,.34,cab),'#f6f6f3',mx(0,H-.17,z0+cab/2));// techo de la cabina
    addGeo(A,new THREE.BoxGeometry(W*2-.3,.08,.5),'#2b2f33',mx(0,1.28,zf-.38));// tablero
    addGeo(A,new THREE.BoxGeometry(W*2-.1,H-.9,.06),'#262c31',mx(0,(H+.5)/2,z0+.04));// mampara oscura detrás del conductor
    addGeo(A,new THREE.BoxGeometry(.5,.12,.5),'#1d2226',mx(W-.62,.92,zf-1.05));addGeo(A,new THREE.BoxGeometry(.5,.7,.1),'#1d2226',mx(W-.62,1.3,zf-1.33));// silla del conductor
    addGeo(A,new THREE.TorusGeometry(.2,.025,6,14),'#111',mx(W-.62,1.45,zf-.62,-1.1,0,0));// timón
    for(const sd of [-1,1]){addGeo(A,new THREE.BoxGeometry(.1,H-1.55,.1),TBLK,mx(sd*(W-.05),(H+1.15)/2-.1,zf-.06));// parales del parabrisas
      // espejos "orejas de conejo"
      addGeo(A,new THREE.BoxGeometry(.04,.04,.55),'#1b1b1b',mx(sd*(W+.02),H-.45,zf+.2,-.5,0,0));addGeo(A,new THREE.BoxGeometry(.12,.34,.1),'#1b1b1b',mx(sd*(W+.04),H-.85,zf+.42))}
    // parabrisas y vidrios laterales de la cabina (vidrio de verdad: se ve el conductor)
    glass.push(new THREE.PlaneGeometry(W*2-.14,H-1.65).applyMatrix4(mx(0,(H+1.23)/2-.1,zf-.05,-.06,0,0)));
    for(const sd of [-1,1])glass.push(new THREE.PlaneGeometry(cab-.1,H-1.6).applyMatrix4(mx(sd*(W-.01),(H+1.23)/2-.1,z0+cab/2,0,sd*Math.PI/2,0)));
    // frente bajo pintado y letrero LED
    const ft=tcFrontTex(o.W,o.route);const fm=dmat(ft),r=.32/1.27;
    extra.push({geo:quad([[-W,.3,zf+.005],[W,.3,zf+.005],[W,1.23,zf+.005],[-W,1.23,zf+.005]],[0,0,1,1-r]),mat:fm});
    extra.push({geo:quad([[-W+.12,H-.42,zf+.02],[W-.12,H-.42,zf+.02],[W-.12,H-.1,zf+.02],[-W+.12,H-.1,zf+.02]],[0,1-r,1,1]),mat:fm})}
  // costados pintados (sobre la caja y la parte baja de la cabina)
  const so={doors:o.doors,num:o.num,art:o.art,cab};const sides=[[1,tcSideTex(L,H,true,Object.assign({},so,{doors:o.doorsL}))],[-1,tcSideTex(L,H,false,Object.assign({},so,{doors:o.doorsR}))]];
  for(const [sd,t] of sides){const x=sd*(W+.012),m=dmat(t);const u=z=>sd>0?(zf-z)/L:(z-zb)/L,v=y=>(y-.3)/(H-.3);
    const seg=(za,zb2,y0,y1)=>{const p=sd>0?[[x,y0,zb2],[x,y0,za],[x,y1,za],[x,y1,zb2]]:[[x,y0,za],[x,y0,zb2],[x,y1,zb2],[x,y1,za]];
      const ua=u(sd>0?zb2:za),ub=u(sd>0?za:zb2);extra.push({geo:quad(p,[ua,v(y0),ub,v(y1)]),mat:m})};
    const zs=zb+(o.art==='rear'?.02:.12);seg(zs,zf-cab-(cab?0:.12),.3,H-.04);if(cab)seg(zf-cab,zf-.02,.3,1.23)}
  // cola
  if(o.art!=='front'){const m=dmat(tcRearTex(o.W,H));extra.push({geo:quad([[W*.98,.3,zb-.012],[-W*.98,.3,zb-.012],[-W*.98,H-.06,zb-.012],[W*.98,H-.06,zb-.012]],[0,0,1,1]),mat:m})}
  for(const z of o.wz)for(const s of [-1,1]){const arch=new THREE.CylinderGeometry(o.wr+.08,o.wr+.08,.24,14,1,true,0,Math.PI);arch.rotateZ(Math.PI/2);addGeo(A,arch,'#121212',mx(s*(W-.11),o.wr+.03,z))}
  addGeo(A,new THREE.BoxGeometry(W*2,.22,.12),'#1e1f21',mx(0,.42,zf+.03))}
function tcBus(o){const A=B(),glass=[],extra=[];tcSection(A,glass,extra,o);const W=o.W/2,zf=(o.zc||0)+o.L/2,head=[],tail=[];
  for(const s of [-1,1])head.push(new THREE.BoxGeometry(.32,.06,.03).applyMatrix4(mx(s*(W-.48),.77,zf+.02,0,0,s*-.18)));
  return{A,glass,extra,head,tail,plates:[],wheels:o.wz.map((z,i)=>[-1,1].map(s=>({x:s*(W-.14),z,r:o.wr,w:.3,front:i===0,spokes:8,style:'steel'}))).flat(),
    seat:{x:W-.62,y:1.0,z:zf-1.05},ctl:{wheel:{x:W-.62,y:1.45,z:zf-.62,r:.2,t:1.1},feet:[[W-.52,.92,zf-.32],[W-.73,.92,zf-.3]],lean:0,sill:.9,fl:.8},len:o.Ltot||o.L,wid:W*2,roof:o.H}}
// alimentador (padrón de 12 m, piso bajo, dos ejes)
SPEC.bus=()=>{const s=tcBus({L:12,W:2.55,H:3.2,cab:true,wz:[3.45,-2.75],wr:.5,route:'A7 · TERMINAL - CENTRO',num:'TC32001',doorsR:[[.25,1.05],[5.6,1.25]],doorsL:[]});
  for(const sd of [-1,1])s.tail.push(new THREE.BoxGeometry(.2,.5,.04).applyMatrix4(mx(sd*1.08,1.25,-6.02)));return s};
// articulado de la troncal (18 m): cuerpo delantero de 11,2 m con dos ejes, fuelle y cuerpo trasero de 5,9 m con un eje que gira en la articulación
SPEC.busart=()=>{const Ltot=18,Lf=11.2,Lr=5.9,gap=.9,W=2.6,H=3.25,zcF=Ltot/2-Lf/2,hz=Ltot/2-Lf-gap/2;
  const s=tcBus({L:Lf,zc:zcF,Ltot,W,H,cab:true,art:'front',wz:[Ltot/2-2.6,hz+1.75],wr:.5,route:'T100E · PORTAL - CENTRO',num:'TC11001',doorsL:[[2.2,1.25],[6.6,1.25]],doorsR:[[.25,1.05],[7.0,1.25]]});
  // medio fuelle en el cuerpo delantero
  addGeo(s.A,new THREE.BoxGeometry(W-.16,H-.6,gap/2+.02),'#3b3d40',mx(0,(H+.45)/2,hz+gap/4));
  // cuerpo trasero: su origen es la articulación
  const A=B(),glass=[],extra=[];tcSection(A,glass,extra,{L:Lr,zc:-gap/2-Lr/2,W,H,art:'rear',wz:[-gap/2-Lr+1.6],wr:.5,num:'TC11001',doorsL:[[1.2,1.25]],doorsR:[[1.4,1.25]]});
  addGeo(A,new THREE.BoxGeometry(W-.16,H-.6,gap/2+.02),'#3b3d40',mx(0,(H+.45)/2,-gap/4));
  for(let k=0;k<5;k++)addGeo(A,new THREE.BoxGeometry(W-.1,H-.55,.04),'#24262a',mx(0,(H+.45)/2,-k*.1));
  const tail=[];for(const sd of [-1,1])tail.push(new THREE.BoxGeometry(.2,.5,.04).applyMatrix4(mx(sd*1.1,1.25,-gap/2-Lr-.02)));
  const az=-gap/2-Lr+1.6;
  s.trailer={A,glass,extra,tail,hz,Lt:-az,wheels:[-1,1].map(sd=>({x:sd*(W/2-.14),z:az,r:.5,w:.3,front:false,spokes:8,style:'steel'}))};return s};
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
SPEC.pickup=(col)=>{const s=sedan(col,{L:5.2,W:1.86,roof:1.86,hood:1.14,deck:1.1,belt:1.07,hip:.86,fl:.5,zr:-.72,zf:1.4,ws:.6,rw:.14,rk:.74,wz:[1.78,-1.7],wr:.38,spokes:6,rim:'steel',bumper:'#2a2a2a'});
  const W=1.86/2,z0=-5.2/2+.06,z1=-.78,BL=z1-z0,zc=(z0+z1)/2;addGeo(s.A,new THREE.BoxGeometry(W*2-.18,.02,BL),'#26282b',mx(0,1.11,zc));
  for(const sd of [-1,1])addGeo(s.A,new THREE.BoxGeometry(.07,.42,BL),col,mx(sd*(W-.05),1.3,zc));addGeo(s.A,new THREE.BoxGeometry(W*2-.04,.42,.07),col,mx(0,1.3,z0));
  for(const sd of [-1,1])addGeo(s.A,new THREE.BoxGeometry(.05,.05,.9),'#9a9da2',mx(sd*(W-.05),1.55,-1.25));return s};
// motocarro: three-wheeler with a canopy, front cowl and a bench for passengers or cargo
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
const CACHE=new Map();
function design(type,col,alt){const key=type+col+(alt||'');if(CACHE.has(key))return CACHE.get(key);const d=SPEC[type](col,alt||['#e4572e','#1565c0']);
  d.bodyGeo=toGeo(d.A);if(d.inner){d.innerGeo=toGeo(d.inner);d.glassGeo=toGeo(d.glass);d.glass=[]}d.wgeo=d.wheels.map(w=>w.style==='wood'?woodWheel(w.r,w.w,w.spokes):wheelGeo(w.r,w.w,w.spokes,w.style));
  if(d.trailer){const t=d.trailer;t.bodyGeo=toGeo(t.A);t.wgeo=t.wheels.map(w=>wheelGeo(w.r,w.w,w.spokes,w.style));t.tailGeo=t.tail.length?mergeG(t.tail):null}
  // far-away version: everything merged into one mesh
  const L=B();addGeo(L,d.bodyGeo,'#ffffff',null,(x,y,z)=>null);for(let i=0;i<L.c.length;i++)L.c[i]=d.bodyGeo.attributes.color.array[i];
  for(const g of d.glass)addGeo(L,g,'#26343e');for(const g of d.head)addGeo(L,g,'#d9d6c8');for(const g of d.tail)addGeo(L,g,'#7a1010');
  d.wheels.forEach((w,i)=>{const g=d.wgeo[i];const m=mx(w.x,w.r,w.z);const off=L.c.length;addGeo(L,g,'#ffffff',m);const src=g.attributes.color.array;for(let k=0;k<src.length;k++)L.c[off+k]=src[k]});
  for(const e of d.extra||[])addGeo(L,e.geo,e.mat==='siren'?'#2244aa':'#f4f4f2');
  // far-away version: a few boxes (body, dark cabin, wheels) instead of the full merged model, so hundreds of cars stay cheap
  {const S=B(),Lh=d.len/2,Wd=d.wid,R=d.roof||1.5,bc=col||'#cccccc';const big=R>2.2,moto=!!d.moto;
    if(moto){addGeo(S,new THREE.BoxGeometry(.3,.6,d.len*.8),bc,mx(0,.65,0));addGeo(S,new THREE.BoxGeometry(.1,.6,.6),'#1b1b1b',mx(0,.3,d.len*.35));addGeo(S,new THREE.BoxGeometry(.1,.6,.6),'#1b1b1b',mx(0,.3,-d.len*.35))}
    else{const y0=big?.45:.32,yb=big?R*.5:R*.55;addGeo(S,new THREE.BoxGeometry(Wd*.98,yb-y0,d.len*.98),bc,mx(0,(y0+yb)/2,0));
      if(big)addGeo(S,new THREE.BoxGeometry(Wd*.99,R-yb,d.len*.96),'#2a3640',mx(0,(yb+R)/2,0));else{addGeo(S,new THREE.BoxGeometry(Wd*.86,R-yb,d.len*.5),'#26343e',mx(0,(yb+R)/2,-d.len*.05));addGeo(S,new THREE.BoxGeometry(Wd*.8,.04,d.len*.42),bc,mx(0,R,-d.len*.05))}
      for(const w of d.wheels)addGeo(S,new THREE.BoxGeometry(.22,w.r*1.9,w.r*1.9),'#151515',mx(w.x,w.r,w.z))}
    d.lodGeo=toGeo(S)}d.head=d.head.length?mergeG(d.head):null;d.tail=d.tail.length?mergeG(d.tail):null;CACHE.set(key,d);return d}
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
  const plate=PLATES[Math.floor(Math.random()*PLATES.length)];for(const g of d.plates)body.add(new THREE.Mesh(g,plate));
  let siren=null;for(const e of d.extra||[]){if(e.mat==='siren'){const bb=e.geo.clone();bb.computeBoundingBox();const c=bb.boundingBox.getCenter(new THREE.Vector3());
      const sm=d.sirenSmall,sw=sm?.1:.46,so=sm?.07:.25,l=new THREE.Mesh(new THREE.BoxGeometry(sw,sm?.08:.1,sm?.1:.22),sirenMat[0]),r=new THREE.Mesh(new THREE.BoxGeometry(sw,sm?.08:.1,sm?.1:.22),sirenMat[1]);l.position.set(c.x-so,c.y,c.z);r.position.set(c.x+so,c.y,c.z);body.add(l,r);siren=[l,r]}
    else body.add(new THREE.Mesh(e.geo,e.mat))}
  const wheels=d.wheels.map((w,i)=>{const piv=new THREE.Group();piv.position.set(w.x,w.r,w.z);const m=new THREE.Mesh(d.wgeo[i],M.wheel);m.castShadow=false;if(w.x<0&&w.style!=='wood')m.rotation.y=Math.PI;piv.add(m);near.add(piv);return{piv,m,r:w.r,front:w.front,flip:w.x<0&&w.style!=='wood'}});
  const sh=new THREE.Mesh(new THREE.PlaneGeometry(d.wid+.7,d.len+.8),M.shadow);sh.rotation.x=-Math.PI/2;sh.position.y=.04;sh.renderOrder=1;root.add(sh);
  const lod=new THREE.Mesh(d.lodGeo,M.lod);lod.visible=false;lod.castShadow=true;root.add(lod);
  // far-away riders for two-wheelers (driver and the one behind), so a distant motorcycle never looks empty
  // articulated bus: the rear body hangs from the joint and turns on its own (see trailerStep)
  let trailer=null;if(d.trailer){const t=d.trailer,g=new THREE.Group();g.position.z=t.hz;near.add(g);const pm=new THREE.Mesh(t.bodyGeo,M.paint);pm.castShadow=true;g.add(pm);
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
return{openDoor,closeDoor,build,animateRig,setNear,trailerStep,M,sirenMat,design}};
