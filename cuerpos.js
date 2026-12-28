/* Cuerpos humanos construidos por código: esqueleto (nombres de Mixamo, pose en T) y ropa hecha como superficies continuas:
   el torso se abre en la axila en tres (tronco y dos mangas) y el pantalón se abre en la entrepierna en dos perneras, así no hay
   tubos metidos unos dentro de otros. La piel solo se construye donde se ve (cuello, brazos, manos, piernas de pantaloneta).
   Todo sale en una sola malla con huesos por cada combinación de ropa. */
window.CUERPOS=function(THREE){
'use strict';
const TAU=Math.PI*2;
const NAMES=['Hips','Spine','Spine1','Spine2','Neck','Head','HeadTop_End','LeftShoulder','LeftArm','LeftForeArm','LeftHand','RightShoulder','RightArm','RightForeArm','RightHand','LeftUpLeg','LeftLeg','LeftFoot','LeftToeBase','RightUpLeg','RightLeg','RightFoot','RightToeBase'];
const PARENT={Spine:'Hips',Spine1:'Spine',Spine2:'Spine1',Neck:'Spine2',Head:'Neck',HeadTop_End:'Head',
  LeftShoulder:'Spine2',LeftArm:'LeftShoulder',LeftForeArm:'LeftArm',LeftHand:'LeftForeArm',RightShoulder:'Spine2',RightArm:'RightShoulder',RightForeArm:'RightArm',RightHand:'RightForeArm',
  LeftUpLeg:'Hips',LeftLeg:'LeftUpLeg',LeftFoot:'LeftLeg',LeftToeBase:'LeftFoot',RightUpLeg:'Hips',RightLeg:'RightUpLeg',RightFoot:'RightLeg',RightToeBase:'RightFoot'};
const ARMA=.56; // ángulo de los brazos con la vertical en la malla
const IDX={};NAMES.forEach((n,i)=>IDX[n]=i);
// pose en T, en metros (x+ = izquierda del personaje); la mujer sale de escalar al hombre
const MALE={Hips:[0,1.0,0],Spine:[0,1.08,.005],Spine1:[0,1.2,.012],Spine2:[0,1.33,.012],Neck:[0,1.5,0],Head:[0,1.58,0],HeadTop_End:[0,1.78,0],
  LeftShoulder:[.045,1.445,0],LeftArm:[.185,1.435,-.005],LeftForeArm:[.46,1.435,-.012],LeftHand:[.705,1.435,0],
  LeftUpLeg:[.09,.95,0],LeftLeg:[.095,.52,.005],LeftFoot:[.1,.095,-.01],LeftToeBase:[.1,.02,.091]};
const SC={m:{x:1,y:1,z:1,r:1},f:{x:.88,y:.933,z:.93,r:.9}};
function restPos(kind){const k=SC[kind],o={};for(const n in MALE){const p=MALE[n];o[n]=[p[0]*k.x,p[1]*k.y,p[2]*k.z];if(n.startsWith('Left'))o['Right'+n.slice(4)]=[-p[0]*k.x,p[1]*k.y,p[2]*k.z]}return o}
/* ---------- esqueleto: huesos nuevos para cada persona (sin rotación: pose en T) ---------- */
function makeRig(kind){const P=restPos(kind),bones={};
  for(const n of NAMES){const b=new THREE.Bone();b.name=n;bones[n]=b}
  for(const n of NAMES){const par=PARENT[n];const p=P[n];if(par){const q=P[par];bones[n].position.set(p[0]-q[0],p[1]-q[1],p[2]-q[2]);bones[par].add(bones[n])}else bones[n].position.set(p[0],p[1],p[2])}
  const root=new THREE.Group();root.add(bones.Hips);root.updateMatrixWorld(true);
  // la malla se modela con los brazos abajo (a ARMA del cuerpo) y no en T: así el hombro casi no se deforma al caminar o estar de pie
  const list=NAMES.map(n=>bones[n]);bones.LeftArm.rotation.z=ARMA-Math.PI/2;bones.RightArm.rotation.z=Math.PI/2-ARMA;root.updateMatrixWorld(true);
  const inv=list.map(b=>new THREE.Matrix4().copy(b.matrixWorld).invert());bones.LeftArm.rotation.z=bones.RightArm.rotation.z=0;root.updateMatrixWorld(true);
  return{root,bones,list,inv}}
/* ---------- constructor de tubos con anillos ---------- */
const smooth=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
// pesos 1D: bones de menor a mayor coordenada, bounds = coordenadas de las articulaciones, s = ancho de la mezcla
function chainW(bones,bounds,s){return t=>{const out=[];for(let i=0;i<bones.length;i++){const lo=i===0?1:smooth(bounds[i-1]-s,bounds[i-1]+s,t),hi=i===bones.length-1?0:smooth(bounds[i]-s,bounds[i]+s,t);const w=lo-hi;if(w>.001)out.push([IDX[bones[i]],w])}return out}}
function Acc(){return{P:[],UV:[],C:[],PT:[],S:[],SI:[],SW:[],I:[]}}
function pushVert(A,x,y,z,u,v,col,part,w,arm){A.S.push(arm||0);A.P.push(x,y,z);A.UV.push(u,v);A.C.push(col[0],col[1],col[2]);A.PT.push(part);
  w=w.slice().sort((a,b)=>b[1]-a[1]).slice(0,4);let s=0;for(const q of w)s+=q[1];const si=[0,0,0,0],sw=[0,0,0,0];w.forEach((q,i)=>{si[i]=q[0];sw[i]=q[1]/s});A.SI.push(...si);A.SW.push(...sw)}
// o: nodes [{p,a,b,w(fn(t)->pesos)|w[]}], axis 'x'|'y'|'z', part, tint, fn(vertex)->{part,tint}, capA, capB
function refine(nodes,st){const out=[nodes[0]];for(let i=1;i<nodes.length;i++){const a=nodes[i-1],b=nodes[i];const d=Math.hypot(b.p[0]-a.p[0],b.p[1]-a.p[1],b.p[2]-a.p[2]);const m=Math.ceil(d/st);
    for(let j=1;j<m;j++){const t=j/m;out.push({p:[a.p[0]+(b.p[0]-a.p[0])*t,a.p[1]+(b.p[1]-a.p[1])*t,a.p[2]+(b.p[2]-a.p[2])*t],a:a.a+(b.a-a.a)*t,b:a.b+(b.b-a.b)*t,w:a.w})}out.push(b)}return out}
function tube(A,o){const n=o.n||14,axis=o.axis||'y';const nodes=o.step===0?o.nodes:refine(o.nodes,o.step||.07);const perim=o.perim||TAU*(nodes[0].a+nodes[0].b)/2;const base=A.P.length/3;let dist=0;
  for(let i=0;i<nodes.length;i++){const nd=nodes[i];if(i>0){const q=nodes[i-1].p;dist+=Math.hypot(nd.p[0]-q[0],nd.p[1]-q[1],nd.p[2]-q[2])}
    const t=axis==='x'?Math.abs(nd.p[0]):axis==='y'?nd.p[1]:nd.p[2];const w=typeof nd.w==='function'?nd.w(t):nd.w;
    for(let k=0;k<n;k++){const th=k/n*TAU,c=Math.cos(th),s=Math.sin(th);let x,y,z;
      if(axis==='y'){x=nd.p[0]+c*nd.a;y=nd.p[1];z=nd.p[2]+s*nd.b}else if(axis==='x'){x=nd.p[0];y=nd.p[1]+c*nd.a;z=nd.p[2]+s*nd.b}else{x=nd.p[0]+c*nd.a;y=nd.p[1]+s*nd.b;z=nd.p[2]}
      let part=o.part,tint=o.tint||[1,1,1];if(o.fn){const r=o.fn(x,y,z,c,s,nd);if(r){if(r.part!==undefined)part=r.part;if(r.tint)tint=r.tint}}
      pushVert(A,x,y,z,k/n*perim,dist,tint,part,o.wv?o.wv(x,y,z):w)}}
  // orientación: que la cara mire hacia afuera
  const k0=base,k1=base+n,pA=[A.P[k0*3],A.P[k0*3+1],A.P[k0*3+2]],pB=[A.P[(k0+1)*3],A.P[(k0+1)*3+1],A.P[(k0+1)*3+2]],pC=[A.P[k1*3],A.P[k1*3+1],A.P[k1*3+2]];
  const e1=[pB[0]-pA[0],pB[1]-pA[1],pB[2]-pA[2]],e2=[pC[0]-pA[0],pC[1]-pA[1],pC[2]-pA[2]];const nm=[e1[1]*e2[2]-e1[2]*e2[1],e1[2]*e2[0]-e1[0]*e2[2],e1[0]*e2[1]-e1[1]*e2[0]];
  const cen=nodes[0].p,rad=[pA[0]-cen[0],pA[1]-cen[1],pA[2]-cen[2]];const flip=((nm[0]*rad[0]+nm[1]*rad[1]+nm[2]*rad[2])<0)!==(o.flip===true);
  for(let i=0;i<nodes.length-1;i++)for(let k=0;k<n;k++){const a=base+i*n+k,b=base+i*n+(k+1)%n,c=base+(i+1)*n+k,d=base+(i+1)*n+(k+1)%n;
    if(flip)A.I.push(a,c,b,b,c,d);else A.I.push(a,b,c,b,d,c)}
  const cap=(idx,up)=>{const nd=nodes[idx];const ci=A.P.length/3;const t=axis==='x'?Math.abs(nd.p[0]):axis==='y'?nd.p[1]:nd.p[2];const w=typeof nd.w==='function'?nd.w(t):nd.w;
    pushVert(A,nd.p[0],nd.p[1],nd.p[2],0,0,o.tint||[1,1,1],o.part,w);const r0=A.P.length/3;
    for(let k=0;k<n;k++){const s=base+idx*n+k;pushVert(A,A.P[s*3],A.P[s*3+1],A.P[s*3+2],0,0,o.tint||[1,1,1],o.part,w)}
    for(let k=0;k<n;k++){const a=r0+k,b=r0+(k+1)%n;(up!==flip)?A.I.push(ci,a,b):A.I.push(ci,b,a)}};
  if(o.capA)cap(0,false);if(o.capB)cap(nodes.length-1,true)}
function ell(A,c,r,part,tint,w,seg){// elipsoide suelto (ojos, nariz, orejas, busto...)
  seg=seg||[10,7];const base=A.P.length/3;
  for(let j=0;j<=seg[1];j++){const ph=j/seg[1]*Math.PI;for(let i=0;i<=seg[0];i++){const th=i/seg[0]*TAU;
    pushVert(A,c[0]+Math.cos(th)*Math.sin(ph)*r[0],c[1]+Math.cos(ph)*r[1],c[2]+Math.sin(th)*Math.sin(ph)*r[2],i/seg[0],j/seg[1],tint||[1,1,1],part,w)}}
  const W=seg[0]+1;for(let j=0;j<seg[1];j++)for(let i=0;i<seg[0];i++){const a=base+j*W+i,b=a+1,c2=a+W,d=c2+1;A.I.push(a,b,c2,b,d,c2)}}
// geometría final: normales, volumen de recorte y atributos de piel
function toGeo(A){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(A.P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(A.UV,2));g.setAttribute('color',new THREE.Float32BufferAttribute(A.C,3));
  g.setAttribute('aPart',new THREE.Float32BufferAttribute(A.PT,1));g.setAttribute('aArm',new THREE.Float32BufferAttribute(A.S,1));g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(A.SI,4));g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(A.SW,4));g.setIndex(A.I);g.computeVertexNormals();
  // cuello: luz pareja con la del cuello de la cabeza, para que no se vea la unión
  if(A.NR)for(const [i,c,s] of A.NR)g.attributes.normal.setXYZ(i,c,0,s);
  g.computeBoundingSphere();g.boundingSphere.radius*=2;g.userData.cullR=true;return g}
// partes de color: 0 piel, 1 camiseta/saco, 2 pantalón, 3 zapatos, 4 suela, 5 pelo/cejas, 6 ojos, 7 barba, 8 camisa (debajo del saco), 9 cinturón
const PART={skin:0,top:1,bottom:2,shoes:3,sole:4,hair:5,eyes:6,beard:7,shirt:8,belt:9};
/* ---------- medidas del cuerpo ---------- */
// tabla suave: filas [t, valores...] (interpolación de Hermite sin picos)
function spl(T,t){const n=T.length;const up=T[0][0]<T[n-1][0];const t0=up?t:-t,X=i=>up?T[i][0]:-T[i][0];if(t0<=X(0))return T[0].slice(1);if(t0>=X(n-1))return T[n-1].slice(1);let i=1;while(X(i)<t0)i++;
  const h=X(i)-X(i-1),u=(t0-X(i-1))/h,out=[];for(let c=1;c<T[0].length;c++){const d=T[i][c]-T[i-1][c];const sl=(a,b)=>(T[b][c]-T[a][c])/(X(b)-X(a));
    const s=d/h,mk=(a,b)=>{if(a*b<=0)return 0;const m=(a+b)/2;return Math.sign(m)*Math.min(Math.abs(m),2.5*Math.min(Math.abs(a),Math.abs(b)))};
    const m0=i>1?mk(sl(i-2,i-1),s):s,m1=i<n-1?mk(s,sl(i,i+1)):s;const u2=u*u,u3=u2*u;
    out.push(T[i-1][c]*(2*u3-3*u2+1)+h*m0*(u3-2*u2+u)+T[i][c]*(3*u2-2*u3)+h*m1*(u3-u2))}return out}
// torso: [y, medio ancho, medio fondo, centro z]; y en la altura del hombre, anchos ya reales
const TORSO={
  m:[[.84,.166,.112,-.012],[.92,.172,.115,-.012],[.98,.166,.108,-.008],[1.05,.152,.099,0],[1.12,.145,.096,.003],[1.2,.151,.099,.004],[1.28,.166,.106,.003],[1.335,.174,.109,.002]],
  f:[[.84,.166,.104,-.014],[.92,.175,.109,-.016],[.98,.168,.102,-.012],[1.05,.142,.088,-.002],[1.12,.124,.08,.003],[1.2,.128,.083,.004],[1.28,.142,.09,.003],[1.335,.15,.092,.002]]};
// pierna: [y, medio ancho, medio fondo, centro z]
const LEG=[[.95,.092,.1,-.006],[.84,.09,.098,-.004],[.72,.079,.084,.002],[.6,.066,.07,.004],[.52,.059,.063,.006],[.45,.055,.06,0],[.36,.055,.062,-.012],[.27,.047,.052,-.012],[.18,.038,.042,-.01],[.1,.036,.041,-.012]];
// brazo: [distancia desde el hombro, medio grueso, medio ancho]
const ARM=[[0,.057,.064],[.06,.055,.062],[.13,.05,.056],[.2,.045,.049],[.275,.041,.044],[.32,.043,.046],[.4,.036,.04],[.48,.027,.033],[.52,.025,.031]];
const legX=(kind,y,sd)=>sd*(.09+.01*(1-Math.min(1,y/(.95*SC[kind].y))))*SC[kind].x;
/* ---------- pesos por zona ---------- */
function weights(kind){const k=SC[kind];
  return{torso:chainW(['Hips','Spine','Spine1','Spine2'],[1.06*k.y,1.17*k.y,1.29*k.y],.06),
    neck:chainW(['Spine2','Neck','Head'],[1.46*k.y,1.56*k.y],.04),
    leg:s=>chainW(['Foot','Leg','UpLeg'].map(n=>s+n),[.115*k.y,.52*k.y],.06)}}
function mix(a,b,t){const m=new Map();for(const [i,w] of a)m.set(i,(m.get(i)||0)+w*(1-t));for(const [i,w] of b)m.set(i,(m.get(i)||0)+w*t);return[...m].filter(q=>q[1]>.002)}
/* ---------- superficies por anillos de vértices compartidos ---------- */
const lerp=(a,b,t)=>a+(b-a)*t;
// une dos anillos (listas de índices, en el mismo orden); inv voltea la cara
function band(A,r0,r1,inv,open){const n=r0.length;for(let i=0;i<(open?n-1:n);i++){const j=(i+1)%n,a=r0[i],b=r0[j],c=r1[i],d=r1[j];if(inv)A.I.push(a,b,c,b,d,c);else A.I.push(a,c,b,b,c,d)}}
// repite un anillo con vértices propios (para bordes marcados: dobladillos, cambio de tela a piel)
function dup(A,r,part,f){return r.map(i=>{const p=[A.P[i*3],A.P[i*3+1],A.P[i*3+2]],q=f?f(p,i):p;const n=A.P.length/3;A.P.push(q[0],q[1],q[2]);A.UV.push(A.UV[i*2],A.UV[i*2+1]);A.C.push(A.C[i*3],A.C[i*3+1],A.C[i*3+2]);A.PT.push(part===undefined?A.PT[i]:part);A.S.push(A.S[i]);
  for(let j=0;j<4;j++){A.SI.push(A.SI[i*4+j]);A.SW.push(A.SW[i*4+j])}return n})}
function center(A,r){const c=[0,0,0];for(const i of r)for(let j=0;j<3;j++)c[j]+=A.P[i*3+j]/r.length;return c}
// borde de tela: dobla hacia adentro para que la prenda tenga grosor y no se vea el hueco
function hem(A,r,dir,inv,th){const c=center(A,r);const g=k=>p=>{const v=[p[0]-c[0],p[1]-c[1],p[2]-c[2]],l=Math.hypot(...v)||1;return[0,1,2].map(j=>p[j]-v[j]/l*(th||.007)+dir[j]*k)};
  const a=dup(A,r),b=dup(A,r,undefined,g(0)),c2=dup(A,b),d=dup(A,r,undefined,g(-.05));band(A,a,b,inv);band(A,c2,d,inv)}
const W1=[1,1,1];
/* ---------- parte de arriba ---------- */
const NT=9,NA=11,NB=3; // columnas: frente (o espalda), lado de afuera de cada manga y puente de la axila
const YS=1.335; // altura de la axila
// contorno del hombro hacia arriba: [y, ancho hasta el pecho, fondo al centro, fondo en la axila, ancho total sobre la articulación del brazo, centro z]
const SHO=[[YS,1,.109,.066,0,.002],[1.375,.95,.105,.067,0,0],[1.41,.86,.097,.064,0,-.002],[1.438,.74,.087,.058,0,-.005],[1.458,.6,.078,.053,0,-.008],[1.474,.45,.071,.05,0,-.009],[1.488,.33,.066,.049,0,-.01],[1.5,.26,.062,.046,0,-.01]];
const OUT=[[1.375,.104],[1.41,.085],[1.438,.061],[1.458,.027],[1.474,-.03],[1.488,-.088],[1.5,-.116]]; // borde de afuera respecto al hombro (la axila sale de la manga)
function upper(A,kind,o,W){const k=SC[kind],f=kind==='f',J=[MALE.LeftArm[0]*k.x,MALE.LeftArm[1]*k.y,MALE.LeftArm[2]*k.z];const sa=Math.sin(ARMA),ca=Math.cos(ARMA),D=[sa,-ca],U=[ca,sa];
  const jacket=o.top==='jacket',shirt=o.top==='shirt',lo=jacket?.017:shirt?.011:.009;const TT=TORSO[kind],xs0=spl(TT,YS)[0];
  const hemY=o.hem!==undefined?o.hem:(f?.9:.86),tuck=hemY>=.98*k.y&&!jacket;
  const sl=o.sleeve===undefined?1:o.sleeve,cloth=sl<2;
  // punto del brazo: t metros desde el hombro, ángulo ph (0 = afuera, PI/2 = adelante)
  const slv=t=>{if(!cloth)return 0;const e=sl===0?.5*k.x:.2*k.x;const u=Math.min(1,Math.max(0,t/e));return sl===0?lo*(1.15-.25*u)+(jacket?.007:.004):lerp(lo*.9,jacket?.02:.021,u)};
  const armP=(sd,t,ph,ex)=>{const r=spl(ARM,t/k.x);const c=Math.cos(ph),s=Math.sin(ph),af=f?k.r*.8:k.r,ru=r[0]*af+ex,rz=r[1]*af+ex,bend=-.006*Math.min(1,t/(.27*k.x));return[sd*(J[0]+D[0]*t+U[0]*c*ru),J[1]+D[1]*t+U[1]*c*ru,J[2]+bend+s*rz]};
  const armS=p=>(Math.abs(p[0])-J[0])*D[0]+(p[1]-J[1])*D[1];
  const shW=(x,y)=>{const ax=Math.abs(x)/k.x,sd=x>0?'Left':'Right',yy=y/k.y;const a=smooth(.115,.262,ax)*smooth(1.2,1.33,yy)*lerp(1,.75,smooth(1.44,1.47,yy)),c=smooth(.04,.15,ax)*smooth(1.32,1.43,yy);
    return mix(mix(W.torso(y),[[IDX[sd+'Shoulder'],1]],c*.8),[[IDX[sd+'Arm'],1]],a)};
  const armW=(sd,t,w0,q)=>{const s=sd>0?'Left':'Right';const e=smooth(.275*k.x-.05,.275*k.x+.05,t),h=smooth(.52*k.x-.03,.52*k.x+.02,t);return mix(w0,[[IDX[s+'Arm'],1-e],[IDX[s+'ForeArm'],e*(1-h)],[IDX[s+'Hand'],e*h]].filter(q=>q[1]>0),q)};
  const bust=(x,y,z)=>f&&z>0?.034*Math.exp(-Math.pow((Math.abs(x)-.068)/.045,2)-Math.pow((y/k.y-1.27)/.052,2)):!f&&z>0?.007*Math.exp(-Math.pow((Math.abs(x)-.075)/.055,2)-Math.pow((y/k.y-1.32)/.05,2)):0;
  // u por columna: distancia desde el centro del frente hasta el centro de la espalda (igual a cada lado, así el estampado empata)
  const P2=.52*k.r,uT=i=>{const a=Math.abs(i/(NT-1)*2-1);return a*.17},uB=i=>P2-uT(i),uA=j=>lerp(.17,P2-.17,j/(NA-1)),uBr=j=>lerp(.17,P2-.17,(j+1)/(NB+1));
  const vtx=(p,u,v,w,part,arm)=>{const n=A.P.length/3;pushVert(A,p[0],p[1],p[2],u,v,W1,part===undefined?PART.top:part,w,arm);return n};
  // anillo ancho (hombros y pecho en una sola vuelta); devuelve las columnas por zonas
  const front=(y,s,sgn,R)=>{const [q,zc,zb,,cz]=R;const xs=q*xs0,x=s*(xs+lo*.4),c=Math.cos(Math.PI/2*s);let z=sgn*(lerp(zb,zc,c*c)*k.z+lo)+cz;if(sgn>0)z+=bust(x,y,z);
    if(sgn<0)z+=.006*Math.exp(-Math.pow(x/.02,2))*smooth(1.0,1.2,y/k.y)*(1-smooth(1.42,1.47,y/k.y));return[x,z]};
  const YR=[1.5,1.488,1.474,1.458,1.438,1.41,1.375,YS];const rings=YR.map(yy=>{const R=spl(SHO,yy),y=yy*k.y;const top=smooth(1.43,1.495,yy);
    const X=yy===YS?null:J[0]+(o1=>o1*k.x*(f?(o1>0?.84:1.02):1))(spl(OUT,yy)[0])+lo;const tilt=(z)=>-(z>0?.3:.05)*z*top;
    const mk=(x,z,u,w)=>{const yv=y+tilt(z);return vtx([x,yv,z],u,yv,w||shW(x,y))};
    const F=[],B=[];for(let i=0;i<NT;i++){const s=1-i/(NT-1)*2;const [x,z]=front(y,s,1,R);F.push(mk(x,z,uT(i)))}
    for(let i=0;i<NT;i++){const s=-1+i/(NT-1)*2;const [x,z]=front(y,s,-1,R);B.push(mk(x,z,uB(i)))}
    const arm=sd=>{const L=[];const [bx,zf]=front(y,sd,1,R),[,zk]=front(y,sd,-1,R);for(let j=1;j<NA-1;j++){const ph=Math.PI/2-j/(NA-1)*Math.PI;let x,z,yy2=y;const zm=(zf+zk)/2,zh=(zf-zk)/2;
        if(X===null){// a la altura de la axila el borde es el corte horizontal de la manga
          let t=.13*k.x,p;for(let it=0;it<12;it++){p=armP(sd,t,ph,slv(t));t+=(p[1]-y)/ca}x=p[0];z=p[2];const e=Math.abs(Math.cos(ph));z=lerp(zm+zh*Math.sin(ph),z,e)}
        else{x=sd*(Math.abs(bx)+(X-Math.abs(bx))*Math.cos(ph));z=zm+zh*Math.sin(ph)}
        L.push(mk(x,z,uA(j)))}return L};
    return{y,F,B,L:arm(1),R:arm(-1)}});
  // vuelta: frente (izq→der), brazo derecho (adelante→atrás), espalda (der→izq), brazo izquierdo (atrás→adelante)
  const all=r=>[...r.F,...r.R,...r.B,...r.L.slice().reverse()];
  const full=rings.map(all);for(let i=0;i<full.length-1;i++)band(A,full[i],full[i+1],true);
  const S=rings[rings.length-1],ySp=S.y;
  // puentes de la axila
  const bridge=sd=>{const a=sd>0?S.F[0]:S.F[NT-1],b=sd>0?S.B[NT-1]:S.B[0];const L=[];for(let j=0;j<NB;j++){const t=(j+1)/(NB+1),x=A.P[a*3],za=A.P[a*3+2],zb=A.P[b*3+2],y=ySp+.014*Math.sin(Math.PI*t);const p=[x,y,lerp(za,zb,t)];L.push(vtx(p,uBr(j),y,shW(x,y)))}return L};
  const bL=bridge(1),bR=bridge(-1);
  /* mangas (o brazos al aire) */
  for(const sd of [1,-1]){const fr=sd>0?S.F[0]:S.F[NT-1],bk=sd>0?S.B[NT-1]:S.B[0],out=sd>0?S.L:S.R,br=(sd>0?bL:bR).slice().reverse();
    const loop=[fr,...out,bk,...br],n=loop.length;const ph=[];for(let j=0;j<NA;j++)ph.push(Math.PI/2-j/(NA-1)*Math.PI);for(let j=0;j<NB;j++)ph.push(-Math.PI/2-(j+1)/(NB+1)*Math.PI);
    const pts=loop.map(i=>[A.P[i*3],A.P[i*3+1],A.P[i*3+2]]),t0=pts.map(armS),us=loop.map(i=>A.UV[i*2]);const wv=loop.map(i=>{const w=[];for(let j=0;j<4;j++)if(A.SW[i*4+j]>0)w.push([A.SI[i*4+j],A.SW[i*4+j]]);return w});
    const tm=Math.max(...t0);const end=!cloth?.52*k.x:sl===0?.5*k.x:Math.max(sl===1?.2*k.x:.4*k.x,tm+.02);const wrist=.52*k.x;
    const T=sl===1&&cloth?[.35,.7,1]:[.1,.2,.32,.42,.5,.56,.62,.72,.86,1];let prev=loop;const inv=sd>0;
    const at=(q,ex,part)=>loop.map((_,j)=>{const t=lerp(t0[j],end,q),p=armP(sd,t,ph[j],ex(t)),p0=armP(sd,t0[j],ph[j],ex(t0[j])),fd=1-smooth(0,.45,q);for(let c=0;c<3;c++)p[c]+=(pts[j][c]-p0[c])*fd;
      return vtx(p,us[j],ySp-(t-t0[j]),armW(sd,t,wv[j],smooth(0,.11*k.x,t-t0[j]+(j<NA?.03:0))),part,t)});
    for(const q of T){const r=at(q,slv,PART.top);band(A,prev,r,!inv);prev=r}
    if(cloth){hem(A,prev,[sd*D[0],D[1],0],!inv);
      if(sl===0&&jacket){const e=[.47,.515].map(t=>ph.map((h,j)=>{const w=spl(ARM,t);return vtx(armP(sd,t*k.x,h,.009),us[j],t,armW(sd,t*k.x,[],1),PART.shirt,t)}));band(A,e[0],e[1],!inv);hem(A,e[1],[sd*D[0],D[1],0],!inv,.006)}
      // brazo que se ve debajo de la manga
      const ts=[];if(sl!==0)for(let t=end-.045;t<wrist-.02;t+=.045*k.x)ts.push(t);else ts.push(end-.03);ts.push(wrist);prev=null;
      for(const t of ts){const r=ph.map((h,j)=>vtx(armP(sd,t,h,0),us[j],t,armW(sd,t,[],1),PART.skin,t));if(prev)band(A,prev,r,!inv);prev=r}}
    if(!cloth)for(const i of prev)A.PT[i]=PART.skin;
    hand(A,kind,sd,prev,ph,{J,D,U,k,inv:!inv,vtx})}
  /* tronco debajo de la axila */
  const tl=[...S.F,...bR,...S.B,...bL.slice().reverse()];
  // ángulo de cada columna en la elipse del torso
  const angs=[];const hw=.98;for(let i=0;i<NT;i++)angs.push(Math.PI/2+lerp(-hw,hw,i/(NT-1)));for(let j=0;j<NB;j++)angs.push(Math.PI/2+hw+(j+1)/(NB+1)*(Math.PI-2*hw));for(let i=0;i<NT;i++)angs.push(3*Math.PI/2+lerp(-hw,hw,i/(NT-1)));for(let j=0;j<NB;j++)angs.push(3*Math.PI/2+hw+(j+1)/(NB+1)*(Math.PI-2*hw));
  const sp=tl.map(i=>[A.P[i*3],A.P[i*3+1],A.P[i*3+2]]),tu=tl.map(i=>A.UV[i*2]);let prev=tl;const yE=hemY,N=Math.max(6,Math.round((ySp-yE)/.045));
  for(let i=1;i<=N;i++){const q=i/N;const ring=tl.map((_,j)=>{const y=lerp(sp[j][1],yE,q),yy=y/k.y,d=smooth(0,.12,ySp-y);const e=body(kind,yy);const c=Math.cos(angs[j]),s=Math.sin(angs[j]);
      // suelta en la cintura; por dentro del pantalón se ajusta y hace una pequeña bolsa encima de la correa
      let ex=lo+(tuck?.011*Math.exp(-Math.pow((yy-1.115)/.045,2))-.004*smooth(1.07,1.03,yy):jacket?.012*smooth(1.25,1.05,yy)+.008*smooth(1,.86,yy):.012*smooth(1.25,1.08,yy)+.004*smooth(1,.88,yy));
      const fold=(jacket?.0015:.0035)*smooth(1.28,1.1,yy)*Math.sin(angs[j]*5+y*22)*(tuck&&yy<1.06?0:1);ex+=fold;
      let x=c*(e[0]+ex),z=s*(e[1]+ex)+e[2];{const h=smooth(1.16,1.0,yy);if(h>0){const q=hipP(kind,yy,c,s,ex);x=lerp(x,q[0],h);z=lerp(z,q[1],h)}}if(s>0)z+=bust(x,y,z)*(f?.9:1);
      const p=[lerp(sp[j][0],x,d),y,lerp(sp[j][2],z,d)];return vtx(p,tu[j],y,mix(shW(p[0],y),hipW(W,k,p[0],y,tuck?0:hemY),yy<1.1?1:0))});
    band(A,prev,ring,true);prev=ring}
  if(!tuck)hem(A,prev,[0,-1,0],true);
  /* cuello */
  const nr=full[0];
  if(shirt||jacket||o.collar)collar(A,k,jacket?PART.shirt:PART.top,W);
  else if(o.neck!=='scoop'){// ribete del cuello
    const c=center(A,nr);const g=(kx,dy)=>p=>[c[0]+(p[0]-c[0])*kx,p[1]+dy,c[2]+(p[2]-c[2])*kx];const a=dup(A,nr),b=dup(A,nr,undefined,g(.965,.008)),d=dup(A,nr,undefined,g(.9,.008)),e=dup(A,nr,undefined,g(.86,-.04));
    for(const r of [a,b,d,e])for(const i of r)A.S[i]=-1;band(A,b,a,true);band(A,d,b,true);band(A,e,d,true)}
  // piel del cuello: sale de adentro de la prenda y entra en la cabeza
  const rows=[[1.45,.084,.068],[1.474,.075,.066],[1.49,.066,.064],[1.505,.0515,.0535],[1.525,.0495,.0515],[1.55,.045,.047],[1.6,.034,.036]];let pv=null;
  for(let [yy,a,b] of rows){const y=yy*k.y;if(f&&yy>1.48){a*=.9;b*=.9}const r=[];for(let i=0;i<16;i++){const t=i/16*TAU,c=Math.cos(t),s=Math.sin(t);r.push(vtx([c*a*k.r,y-(s>0?s*.014:0)*(1-smooth(1.49,1.54,yy)),s*b*k.r-.008],0,0,yy<1.48?W.torso(y):W.neck(y),PART.skin));(A.NR=A.NR||[]).push([r[i],c,s])}if(pv)band(A,pv,r,false);pv=r}}
function body(kind,yy){return spl(TORSO[kind],yy)}
// contorno de la cadera (con glúteos) en el ángulo de coseno c y seno s, separado ex de la piel: lo comparten pantalón, camisa por fuera y correa
function hipP(kind,yy,c,s,ex){const e=body(kind,yy),n=.86;const x=Math.sign(c)*Math.pow(Math.abs(c),n)*(e[0]+ex);let z=Math.sign(s)*Math.pow(Math.abs(s),n)*(e[1]+ex)+e[2];
  if(s<0)z-=.012*Math.exp(-Math.pow((Math.abs(x)-.075)/.05,2)-Math.pow((yy-.91)/.06,2));return[x,z]}
// la cadera pasa del hueso de la cadera a cada muslo poco a poco, igual para el pantalón y para la camisa que lo tapa
// (cov = ruedo de la camisa por fuera: lo que tapa se mueve menos con el muslo, para que la camisa no salte con cada paso)
function hipW(W,k,x,y,cov){const yy=y/k.y,l=smooth(1.02,.85,yy)*(cov?lerp(.4,1,smooth(cov,cov-.09,y)):1),wl=smooth(-.06,.06,x);return mix(W.torso(y),[[IDX.LeftUpLeg,wl],[IDX.RightUpLeg,1-wl]],l)}
/* ---------- cuello de camisa: banda parada y solapa doblada, abierto adelante ---------- */
function collar(A,k,part,W){const n=19,gap=.2;const rows=[[1.474,.071,.066,0],[1.516,.061,.061,0],[1.52,.065,.065,0],[1.482,.08,.076,1]];let pv=null;
  rows.forEach(([yy,a,b,fl],ri)=>{const r=[];for(let i=0;i<n;i++){const q=i/(n-1),t=Math.PI/2+gap*(fl?.9:.55)+q*(TAU-2*gap*(fl?.9:.55)),c=Math.cos(t),s=Math.sin(t),fr=Math.max(0,s);const pt=fl?Math.pow(fr,5)*.028:0;
      const y=yy*k.y-fr*.016-pt;const i0=A.P.length/3;pushVert(A,c*a*k.r,y,s*(b+(fl?fr*.014:0))*k.r-.008,q*.4,y,W1,part,mix(W.torso(y),[[IDX.Neck,1]],.25),-1);r.push(i0)}
    if(pv){const a0=ri>1?dup(A,pv):pv;band(A,a0,r,true,true);if(ri===1)band(A,dup(A,pv),dup(A,r),false,true)}pv=r})}
/* ---------- mano: sale de la muñeca, palma y dedos un poco recogidos ---------- */
function hand(A,kind,sd,wr,ph,H){const {J,D,U,k,vtx}=H,r=k.r,w=[[IDX[(sd>0?'Left':'Right')+'Hand'],1]];const L=.52*k.x;
  const at=(t,u,z)=>[sd*(J[0]+D[0]*t+U[0]*u),J[1]+D[1]*t+U[1]*u,J[2]+z];let pv=wr;
  for(const [t,a,b,u,z] of [[.02,.02,.033,0,.001],[.045,.0165,.04,0,.002],[.075,.015,.043,-.001,.001],[.098,.0125,.041,-.003,0],[.106,.006,.036,-.004,0]]){const q=ph.map(h=>vtx(at(L+t*r,(u+Math.cos(h)*a)*r,(z+Math.sin(h)*b)*r-.004),0,0,w,PART.skin,L+t));band(A,pv,q,H.inv);pv=q}
  // dedo: cadena de anillos que se dobla hacia la palma
  const finger=(t,u,z,len,rad,dirT,dirU,dirZ,curl)=>{let p=[t,u,z],a=0,pr=null;const n=6,seg=[0,.38,.36,.2,.06];const R=[1,1,.92,.82,.45];
    seg.forEach((s,i)=>{const d=[dirT*Math.cos(a)-0,dirU-Math.sin(a),dirZ];p=[p[0]+d[0]*len*s,p[1]+d[1]*len*s,p[2]+d[2]*len*s];const ring=[];for(let j=0;j<n;j++){const h=j/n*TAU,c=Math.cos(h),q=Math.sin(h);
        ring.push(vtx(at(L+(p[0]+Math.sin(a)*c*rad*R[i]-dirZ*q*rad*R[i])*r,(p[1]+Math.cos(a)*c*rad*R[i])*r,(p[2]+q*rad*R[i]*(1-Math.abs(dirZ)*.4))*r-.004),0,0,w,PART.skin,L+.1))}
      if(pr)band(A,pr,ring,!H.inv);pr=ring;a+=curl});const c=vtx(at(L+p[0]*r,p[1]*r,p[2]*r-.004),0,0,w,PART.skin,L+.1);for(let j=0;j<n;j++){const b=pr[j],d=pr[(j+1)%n];if(H.inv)A.I.push(b,d,c);else A.I.push(b,c,d)}};
  finger(.096,-.003,.031,.074,.0088,1,0,.05,.2);finger(.099,-.003,.0105,.082,.0092,1,0,.01,.24);finger(.097,-.003,-.01,.076,.0088,1,0,-.03,.28);finger(.09,-.003,-.029,.06,.0076,1,0,-.08,.32);
  finger(.026,-.003,.028,.076,.0108,.8,-.12,.52,.12)}
/* ---------- parte de abajo: pantalón, pantaloneta o piel ---------- */
const YC=.845; // entrepierna
function lower(A,kind,o,W,part,from){const k=SC[kind],short=o.bottom==='shorts',skin=part===PART.skin;const lo=skin?0:short?.013:.01,NL=13,NBr=3;
  const vtx=(p,u,v,w,pt)=>{const n=A.P.length/3;pushVert(A,p[0],p[1],p[2],u,v,W1,pt===undefined?part:pt,w,0);return n};
  const P2=.5*k.r,uL=j=>j/(NL-1)*P2,uBr=j=>(1-(j+1)/(NBr+1))*P2;
  // media vuelta por lado: del centro del frente, por afuera, al centro de atrás
  const cov=!skin&&!o.belt&&o.top&&o.hem!==0?(o.hem!==undefined?o.hem:(kind==='m'?.86:.9))+.02:0;
  const ring=yy=>{const q=smooth(.95,YC,yy);const half=sd=>{const L=[];for(let j=(sd>0?0:1);j<(sd>0?NL:NL-1);j++){const t=Math.PI/2-j/(NL-1)*Math.PI,c=Math.cos(t),s=Math.sin(t);
      // lo que tapa la camisa por fuera va más pegado al cuerpo
      let [x,z]=hipP(kind,yy,sd*Math.abs(c),s,cov&&yy*k.y>cov?.002:lo);
      const mid=Math.pow(Math.abs(s),8);z*=1-.13*mid*q;const y=yy*k.y-(s<0?.012*q*mid:0);L.push(vtx([x,y,z],uL(j),y,hipW(W,k,x,y,cov&&cov-.02)))}return L};return[half(1),half(-1)]};
  const Y=[o.belt?1.052:1.066,1.03,.99,.95,.915,.88,YC];let pv=null,last=null;for(const yy of Y){const [a,b]=ring(yy);const r=[...a,...b.slice().reverse()];if(pv)band(A,pv,r,false);pv=r;last=[a,b]}
  const [a,b]=last,f0=a[0],b0=a[NL-1];const zf=A.P[f0*3+2],zb=A.P[b0*3+2],yf=A.P[f0*3+1],yb=A.P[b0*3+1];
  const br=[];for(let j=0;j<NBr;j++){const t=(j+1)/(NBr+1);const y=lerp(yb,yf,t)-.012*Math.sin(Math.PI*t);br.push(vtx([0,y,lerp(zb,zf,t)],uBr(j),y,hipW(W,k,0,y,cov&&cov-.02)))}
  const end=(short?.54:.075)*k.y;
  for(const sd of [1,-1]){const s=sd>0?'Left':'Right';const outer=sd>0?a:[f0,...b,b0];const loop=[...outer,...br];const am=2.3,ph=[];for(let j=0;j<NL;j++)ph.push(am-j/(NL-1)*2*am);for(let j=0;j<NBr;j++)ph.push(-am-(j+1)/(NBr+1)*(TAU-2*am));
    const pts=loop.map(i=>[A.P[i*3],A.P[i*3+1],A.P[i*3+2]]),us=loop.map(i=>A.UV[i*2]);const jean=o.bottom==='long';
    const P=(y,h)=>{const yy=y/k.y,l=spl(LEG,yy);let ex=lo;if(short)ex+=.02*smooth(.84,.56,yy);else if(jean)ex+=.002+.007*smooth(.6,.3,yy)+.008*smooth(.36,.12,yy);
      if(jean){const an=Math.exp(-Math.pow((yy-.125)/.055,2)),kn=Math.exp(-Math.pow((yy-.5)/.05,2));ex+=.0045*an*Math.sin(yy*150+Math.sin(h)*1.6+sd)+.001*kn*Math.sin(yy*95-Math.sin(h)*2.2)}
      return[legX(kind,y,sd)+sd*Math.cos(h)*(l[0]*k.r+ex),y,Math.sin(h)*(l[1]*k.r+ex)+l[2]]};
    const ys=short?[.83,.81,.78,.74,.69,.64,.59,.54]:[.83,.81,.78,.74,.69,.64,.595,.56,.535,.51,.485,.455,.42,.37,.32,.27,.225,.19,.17,.155,.14,.125,.11,.092,.075];let prev=loop;const legW=W.leg(s);
    for(const yy of ys){const y=yy*k.y;const q=smooth(YC,.7,yy),r=ph.map((h,j)=>{const y1=y,p=P(y1,h),p0=P(YC*k.y,h);for(const c of [0,2])p[c]+=(pts[j][c]-p0[c])*(1-q);
        if(sd*p[0]<.0015)p[0]=sd*.0015;const cuff=jean?.012*smooth(.16,.075,yy)*Math.max(0,Math.sin(h)):0;p[1]+=cuff;
        return vtx(p,us[j],p[1],mix(hipW(W,k,p[0],y,cov&&cov-.02),legW(Math.max(y,.18*k.y)),smooth(.85,.72,yy)))});band(A,prev,r,sd<0);prev=r}
    if(!skin)hem(A,prev,[0,-1,0],sd<0)}
  }
// pierna de piel suelta (debajo de la pantaloneta o la falda, y el tobillo)
function bareLeg(A,kind,W,y0,y1){const k=SC[kind],n=14;for(const sd of [1,-1]){const w=W.leg(sd>0?'Left':'Right');let pv=null;const m=Math.max(2,Math.ceil((y0-y1)/.045));
    for(let i=0;i<=m;i++){const yy=lerp(y0,y1,i/m),y=yy*k.y,l=spl(LEG,yy),r=[];for(let j=0;j<n;j++){const h=j/n*TAU;const a=A.P.length/3;pushVert(A,legX(kind,y,sd)+sd*Math.cos(h)*l[0]*k.r,y,Math.sin(h)*l[1]*k.r+l[2],0,0,W1,PART.skin,w(y));r.push(a)}
      if(pv)band(A,pv,r,sd>0);pv=r}}}
/* ---------- zapatos: suela con borde, capellada redonda y boca en el tobillo ---------- */
function shoes(A,kind,W){const k=SC[kind];// a lo largo del pie: [z, medio ancho, alto de la capellada, corrimiento hacia adentro]
  const Z=[[-.082,.012,.05,0],[-.076,.024,.066,0],[-.06,.033,.082,0],[-.03,.036,.092,0],[.005,.037,.094,0],[.04,.039,.083,-.001],[.075,.043,.068,-.003],[.11,.047,.055,-.004],[.145,.046,.047,-.004],[.17,.04,.041,-.003],[.188,.029,.035,-.001],[.197,.013,.029,0]];
  for(const sd of [1,-1]){const s=sd>0?'Left':'Right',cx=.1*k.x*sd,zk=k.z,rk=k.r;const wf=z=>{const t=smooth(.07,.125,z);return[[IDX[s+'Foot'],1-t],[IDX[s+'ToeBase'],t]].filter(q=>q[1]>0)};
    const lift=z=>.012*Math.pow(Math.max(0,(z-.12)/.08),2);const V=(x,y,z,part,tint,w)=>{const n=A.P.length/3;pushVert(A,cx+sd*x*rk,y*k.y,z*zk,x+.1,z,tint||W1,part,w||wf(z));return n};
    let up=null,sl=null;const N=11;
    for(const [z,w,h,dx] of Z){const l=lift(z);const u=[];for(let i=0;i<N;i++){const t=i/(N-1)*Math.PI,c=Math.cos(t),q=Math.sin(t);u.push(V(dx+Math.sign(c)*Math.pow(Math.abs(c),.75)*w,.02+l+(h-.02)*Math.pow(q,.8),z,PART.shoes))}
      const ws=w+.0035;const S=[[ws-.002,.024],[ws,.02],[ws,.006],[ws-.004,0],[-ws+.004,0],[-ws,.006],[-ws,.02],[-ws+.002,.024]].map(([x,y])=>V(dx+x,y+l,z+(z<-.07?-.003:z>.18?.003:0),PART.sole));
      if(up){band(A,up,u,sd>0,true);band(A,sl,S,sd<0,true)}else{cap(A,u,sd>0);cap(A,S,sd<0)}up=u;sl=S}
    cap(A,up,sd<0);cap(A,sl,sd>0);
    // boca del zapato alrededor del tobillo y media
    const col=(rows,part)=>{let pv=null;for(const [y,a,b,z] of rows){const r=[];for(let j=0;j<14;j++){const h=j/14*TAU;r.push(V(Math.cos(h)*a,y+(part===PART.shoes?-.006*Math.sin(h):0),z+Math.sin(h)*b,part,null,mix(wf(0),[[IDX[s+'Leg'],1]],smooth(.1,.14,y))))}if(pv)band(A,pv,r,sd<0);pv=r}};
    col([[.06,.036,.052,-.014],[.088,.038,.05,-.017],[.1,.037,.047,-.02],[.101,.033,.043,-.02],[.09,.031,.041,-.02]],PART.shoes)}}
function cap(A,r,inv){const c=center(A,r),i0=r[0],n=A.P.length/3;const w=[];for(let j=0;j<4;j++)if(A.SW[i0*4+j]>0)w.push([A.SI[i0*4+j],A.SW[i0*4+j]]);pushVert(A,c[0],c[1],c[2],0,0,W1,A.PT[i0],w);for(let i=0;i<r.length;i++){const a=r[i],b=r[(i+1)%r.length];if(inv)A.I.push(n,b,a);else A.I.push(n,a,b)}}
/* ---------- vestir: arma todo según la ropa ---------- */
function dress(A,kind,o){const k=SC[kind],W=weights(kind);upper(A,kind,o,W);
  const skirt=o.bottom==='skirt-long'||o.bottom==='skirt-short';
  if(o.bottom==='long'||o.bottom==='shorts')lower(A,kind,o,W,PART.bottom);else if(!skirt)lower(A,kind,{bottom:'skin'},W,PART.skin);
  if(skirt)bareLeg(A,kind,W,o.bottom==='skirt-long'?.34:.68,.09);else if(o.bottom==='shorts')bareLeg(A,kind,W,.62,.09);else bareLeg(A,kind,W,.16,.085);
  if(o.belt){const wy=1.062*k.y;let pv=null;for(const [dy,ex] of [[.001,-.004],[.004,.012],[.001,.0165],[-.031,.018],[-.033,.008]]){const r=[];for(let i=0;i<28;i++){const t=i/28*TAU,[x,z]=hipP(kind,(wy+dy)/k.y,Math.cos(t),Math.sin(t),ex);const a=A.P.length/3;
        pushVert(A,x,wy+dy,z,t*.15,dy,W1,PART.belt,hipW(W,k,x,wy));r.push(a)}if(pv)band(A,pv,r,true);pv=r}
    // hebilla
    const e=body(kind,1.046),z=e[1]+e[2]+.02;for(const [x,y,w,h] of [[0,.015,.021,.0028],[0,-.015,.021,.0028],[-.019,0,.0028,.016],[.019,0,.0028,.016],[.006,0,.014,.0016]])box(A,[x,wy-.014+y,z],[w,h,.0028],PART.belt,[3.1,4.2,6.2],W.torso(wy))}
  // falda: sigue a las piernas (cada lado se mueve con su muslo) sin partirse
  if(skirt){const long=o.bottom==='skirt-long',yw=1.07*k.y,yh=(long?.14:.58)*k.y,N=long?12:7,ki=long?.72:.82;const nodes=[];
    for(let i=0;i<=N;i++){const t=i/N,y=yw+(yh-yw)*t,q=body(kind,Math.max(y/k.y,.95)),rh=(long?.31:.24)*k.r,g=Math.pow(t,.9);const a=lerp(q[0]+.013,Math.max(rh,q[0]+.02),g),b=lerp(q[1]+.013,rh*.88,g);nodes.push({p:[0,y,q[2]*(1-t)],a,b,w:W.torso})}
    const wv=(x,y,z)=>{const g=Math.min(1,Math.max(0,(1.0*k.y-y)/(.5*k.y)))*ki,wl=smooth(-.1,.1,x);const base=W.torso(Math.max(y,1.0*k.y)).map(q=>[q[0],q[1]*(1-g)]);if(g>.001){base.push([IDX.LeftUpLeg,g*wl],[IDX.RightUpLeg,g*(1-wl)])}return base};
    // pliegues: la tela ondea más hacia el ruedo
    const i0=A.P.length/3;tube(A,{nodes,axis:'y',part:PART.bottom,n:36,wv,step:0});for(let i=i0;i<A.P.length/3;i++){const x=A.P[i*3],y=A.P[i*3+1],z=A.P[i*3+2],h=Math.atan2(z,x),t=(yw-y)/(yw-yh),m=1+.05*t*Math.sin(h*9)+.018*t*Math.sin(h*5+1);A.P[i*3]=x*m;A.P[i*3+2]=z*m}
for(let i=i0;i<A.P.length/3;i++)A.UV[i*2]=Math.abs(Math.atan2(A.P[i*3],A.P[i*3+2]))*.17;// forro: la cara de adentro de la falda
    const i1=A.P.length/3,all=[];for(let i=i0;i<i1;i++)all.push(i);const q=dup(A,all,undefined,p=>[p[0]*.985,p[1],p[2]*.985]);for(let t=A.I.length-3;t>=0&&A.I[t]>=i0;t-=3)A.I.push(q[A.I[t]-i0],q[A.I[t+2]-i0],q[A.I[t+1]-i0])}
  if(o.shoes!==false)shoes(A,kind,W);
  return A}
function box(A,c,h,part,tint,w){for(const [ax,sg] of [[0,1],[0,-1],[1,1],[1,-1],[2,1],[2,-1]]){const b=(ax+1)%3,d=(ax+2)%3,q=[];for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){const p=c.slice();p[ax]+=sg*h[ax];p[b]+=u*h[b];p[d]+=v*h[d];q.push(A.P.length/3);pushVert(A,p[0],p[1],p[2],0,0,tint,part,w)}
  if(sg>0)A.I.push(q[0],q[1],q[2],q[0],q[2],q[3]);else A.I.push(q[0],q[2],q[1],q[0],q[3],q[2])}}
/* ---------- construcción de la malla para una combinación de ropa ---------- */
function build(kind,o){const A=Acc();dress(A,kind,o);return toGeo(A)}
function headInfo(kind){return kind==='m'?{c:[0,1.665,.015],r:[.099,.118,.108]}:{c:[0,1.508,.013],r:[.093,.111,.101]}}
function neckW(kind){return weights(kind).neck}
return{makeRig,build,NAMES,IDX,PART,restPos,SC,headInfo,neckW}};
