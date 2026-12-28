/* La vida de las playas de Cartagena (Bocagrande, El Laguito, Marbella, Crespo, La Boquilla), a partir de fotos:
   filas de carpas azules de cuatro patas y parasoles rojos, amarillos y blancos; sillas plásticas, mesas, neveras de icopor y asoleadoras;
   gente sentada, asoleándose y bañándose; y los vendedores que recorren la orilla: chucherías, ceviche en carrito, algodón de azúcar
   y tatuajes temporales. Los sitios se escogen siempre igual (azar con semilla), siguiendo la línea de la orilla de mar.js. */
(function(){
'use strict';
const TAU=Math.PI*2;
/* ---------- tatuajes: los mismos dibujos en el muestrario y en el brazo ---------- */
const TATU=['Delfín','Ancla','Sol','Corazón','Tribal','Palmera'];
function dibujo(g,i,x,y,s){g.save();g.translate(x,y);g.scale(s,s);g.strokeStyle=g.fillStyle='#1b1a22';g.lineWidth=.07;g.lineCap=g.lineJoin='round';const L=(...p)=>{g.beginPath();g.moveTo(p[0],p[1]);for(let k=2;k<p.length;k+=2)g.lineTo(p[k],p[k+1]);g.stroke()};
  if(i===0){g.beginPath();g.moveTo(-.8,.35);g.bezierCurveTo(-.5,-.55,.35,-.7,.62,-.12);g.lineTo(.9,.02);g.lineTo(.58,.1);g.bezierCurveTo(.2,-.12,-.3,.0,-.62,.42);g.lineTo(-.55,.75);g.lineTo(-.78,.52);g.lineTo(-1,.55);g.closePath();g.fill();g.beginPath();g.moveTo(-.15,-.42);g.lineTo(-.3,-.8);g.lineTo(.18,-.48);g.fill()}
  else if(i===1){L(0,-.55,0,.75);L(-.32,-.28,.32,-.28);g.beginPath();g.arc(0,-.72,.17,0,TAU);g.stroke();g.beginPath();g.arc(0,.12,.64,.25,Math.PI-.25);g.stroke();L(.62,.02,.66,.34,.4,.28);L(-.62,.02,-.66,.34,-.4,.28)}
  else if(i===2){g.beginPath();g.arc(0,0,.36,0,TAU);g.stroke();for(let k=0;k<12;k++){const a=k/12*TAU,r=k%2?.72:.92;g.beginPath();g.moveTo(Math.cos(a-.13)*.46,Math.sin(a-.13)*.46);g.lineTo(Math.cos(a)*r,Math.sin(a)*r);g.lineTo(Math.cos(a+.13)*.46,Math.sin(a+.13)*.46);g.fill()}}
  else if(i===3){g.fillStyle='#b3202a';g.beginPath();g.moveTo(0,.75);g.bezierCurveTo(-1.25,-.1,-.6,-.95,0,-.35);g.bezierCurveTo(.6,-.95,1.25,-.1,0,.75);g.fill();g.stroke();L(-.95,.42,.9,-.5);L(.9,-.5,.66,-.52);L(.9,-.5,.78,-.28)}
  else if(i===4){for(const s2 of [1,-1]){g.save();g.scale(s2,1);g.beginPath();g.moveTo(0,-.2);g.bezierCurveTo(.5,-.75,.9,-.3,1,.25);g.bezierCurveTo(.7,-.15,.4,-.2,.1,.15);g.bezierCurveTo(.35,.1,.5,.25,.4,.7);g.bezierCurveTo(.25,.35,.1,.3,0,.45);g.fill();g.restore()}}
  else{g.beginPath();g.moveTo(-.08,.8);g.quadraticCurveTo(.12,.1,-.02,-.3);g.lineWidth=.12;g.stroke();g.lineWidth=.07;for(const a of [-2.9,-2.3,-1.5,-.8,-.15]){g.beginPath();g.moveTo(-.02,-.3);g.quadraticCurveTo(Math.cos(a)*.45,-.45+Math.sin(a)*.4,Math.cos(a)*.75,-.2+Math.sin(a)*.32);g.quadraticCurveTo(Math.cos(a)*.4,-.28+Math.sin(a)*.25,-.02,-.3);g.fill();g.stroke()}g.beginPath();g.moveTo(-.6,.82);g.quadraticCurveTo(0,.68,.6,.82);g.stroke()}
  g.restore()}
const TT={};window.PLAYA_TATU=function(THREE,i){if(TT[i])return TT[i];const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.globalAlpha=.86;dibujo(g,i%TATU.length,64,64,52);const t=new THREE.CanvasTexture(c);t.anisotropy=4;return TT[i]=t};

window.PLAYA=function(C){
const {THREE,scene,MAR,ground,onLand,solidAt,roadClear,inSpecial,instChunks,place,LOWEND}=C;
let sem=20261228;const rnd=()=>{sem=(sem*1664525+1013904223)>>>0;return sem/4294967296},de=a=>a[Math.floor(rnd()*a.length)],rr=(a,b)=>a+(b-a)*rnd();
const col=c=>new THREE.Color(c),WL=MAR.NIVEL;
/* ---------- piezas: varias geometrías en una, con color por vértice ---------- */
function une(L){const P=[],N=[],K=[],U=[];for(const [g0,c,m] of L){const g=g0.index?g0.toNonIndexed():g0.clone();if(m)g.applyMatrix4(m);const p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv,q=col(c);for(let i=0;i<p.count;i++){P.push(p.getX(i),p.getY(i),p.getZ(i));N.push(n.getX(i),n.getY(i),n.getZ(i));K.push(q.r,q.g,q.b);U.push(u?u.getX(i):0,u?u.getY(i):0)}}
  const g=new THREE.BufferGeometry();for(const [k,a,s] of [['position',P,3],['normal',N,3],['color',K,3],['uv',U,2]])g.setAttribute(k,new THREE.Float32BufferAttribute(a,s));g.computeBoundingSphere();return g}
const caja=(w,h,d)=>new THREE.BoxGeometry(w,h,d),cil=(a,b,h,n)=>new THREE.CylinderGeometry(a,b,h,n||8),en=place;
const VC=new THREE.MeshLambertMaterial({vertexColors:true}),VC2=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
// carpa de cuatro patas: techo en pirámide con faldón y respiradero arriba
function techoCarpa(){const g=[],h=1.48,y0=2.18,y1=2.86,tri=(a,b,c)=>{const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute([...a,...b,...c],3));q.computeVertexNormals();return q};
  const E=[[-h,-h],[h,-h],[h,h],[-h,h]];for(let i=0;i<4;i++){const a=E[i],b=E[(i+1)%4],k=.16,ym=y1-.07;
    const A=[a[0],y0,a[1]],B=[b[0],y0,b[1]],C1=[a[0]*k,ym,a[1]*k],D=[b[0]*k,ym,b[1]*k];g.push([tri(A,D,B),'#ffffff'],[tri(A,C1,D),'#ffffff']);
    g.push([tri([a[0]*.26,ym-.02,a[1]*.26],[0,y1+.1,0],[b[0]*.26,ym-.02,b[1]*.26]),'#f2f2f2']);
    const A2=[a[0]*1.005,y0-.24,a[1]*1.005],B2=[b[0]*1.005,y0-.24,b[1]*1.005];g.push([tri(A,B,B2),'#e4e4e4'],[tri(A,B2,A2),'#e4e4e4'])}return une(g)}
const patasCarpa=()=>une([[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[caja(.05,2.2,.05),'#c9ccd0',en(a*1.44,1.1,b*1.44)]).concat([[caja(2.9,.03,.03),'#c9ccd0',en(0,2.14,1.44)],[caja(2.9,.03,.03),'#c9ccd0',en(0,2.14,-1.44)],[caja(.03,.03,2.9),'#c9ccd0',en(1.44,2.14,0)],[caja(.03,.03,2.9),'#c9ccd0',en(-1.44,2.14,0)]]));
// parasol de ocho gajos, con la punta y las varillas
function lona(){const L=[];const n=8,R=1.5,y0=1.98,y1=2.52;const P=[],K=[];for(let i=0;i<n;i++){const a=i/n*TAU,b=(i+1)/n*TAU,m=(a+b)/2,k=i%2?.93:1;const p=(t,r,y)=>[Math.cos(t)*r,y,Math.sin(t)*r];const A=p(a,R,y0),B=p(b,R,y0),M=p(m,R*.9,y0+.03),T=[0,y1,0],A1=p(a,R*.55,y0+.33),B1=p(b,R*.55,y0+.33);
    for(const t of [[T,B1,A1],[A1,B1,M],[A1,M,A],[B1,B,M]])for(const v of t){P.push(...v);K.push(k,k,k)}for(const t of [[A,M,[A[0],y0-.13,A[2]]],[M,B,[B[0],y0-.13,B[2]]],[M,[B[0],y0-.13,B[2]],[A[0],y0-.13,A[2]]]])for(const v of t){P.push(...v);K.push(k*.86,k*.86,k*.86)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(K,3));g.computeVertexNormals();g.computeBoundingSphere();return g}
const palo=()=>une([[cil(.025,.028,2.55,6),'#d8d2c2',en(0,1.27,0)],[cil(.05,.02,.08,6),'#d8d2c2',en(0,2.55,0)],[cil(.16,.2,.1,8),'#8b8f94',en(0,.05,0)]]);
// silla plástica de una pieza (Rimax): espaldar de varillas curvo, brazos y patas abiertas
function silla(){const L=[],c='#ffffff',s='#ececec';L.push([caja(.46,.03,.44),c,en(0,.43,.02)],[caja(.46,.05,.02),s,en(0,.41,.24)]);const tubo=(w,h)=>new THREE.CylinderGeometry(w*.707,w*.707,h,4,1,true).rotateY(Math.PI/4),tira=(w,h)=>new THREE.PlaneGeometry(w,h);
  for(let i=0;i<5;i++)for(const v of [0,Math.PI])L.push([tira(.06,.42).rotateY(v),i%2?s:c,en((i-2)*.085,.66,-.24-Math.cos((i-2)*.5)*.02,-.2)]);L.push([caja(.5,.09,.025),c,en(0,.88,-.3,-.2)]);
  for(const x of [-1,1]){L.push([caja(.05,.025,.46),c,en(x*.265,.645,.0)],[tubo(.048,.46),s,en(x*.262,.43,.21,-.05,0,x*.03)],[tubo(.036,.2),s,en(x*.262,.75,-.25,-.2)],[tubo(.048,.64),s,en(x*.255,.32,-.24,.1,0,x*.04)])}return une(L)}
const mesa=()=>une([[cil(.42,.42,.03,12),'#ffffff',en(0,.7,0)],[cil(.42,.4,.05,12),'#e8e8e8',en(0,.665,0)]].concat([0,1,2,3].map(i=>[caja(.05,.68,.05),'#ececec',en(Math.cos(i*TAU/4+.78)*.3,.34,Math.sin(i*TAU/4+.78)*.3)])));
// lo que hay en la mesa: botellas, vasos con pitillo, la salsera y un plato
const trastes=()=>une([[cil(.03,.032,.2,7),'#6b3d12',en(.1,.815,.05)],[cil(.012,.026,.08,6),'#6b3d12',en(.1,.95,.05)],[cil(.03,.032,.2,7),'#e9c24a',en(-.17,.815,-.12)],[cil(.012,.026,.08,6),'#e9c24a',en(-.17,.95,-.12)],[cil(.04,.03,.12,8),'#f7f7f2',en(-.05,.775,.2)],[cil(.004,.004,.2,4),'#e4572e',en(-.04,.87,.2,.15)],[cil(.13,.09,.02,12),'#f4f4f4',en(.18,.725,-.16)],[new THREE.SphereGeometry(.07,8,5),'#d98b3a',en(.18,.745,-.16,0,0,0,1.2,.5,.9)],[new THREE.SphereGeometry(.03,6,5),'#5fae34',en(.11,.75,-.22)]]);
const nevera=()=>une([[caja(.55,.34,.36),'#f7f8f8',en(0,.17,0)],[caja(.58,.06,.39),'#e9edef',en(0,.37,0)],[caja(.4,.012,.02),'#c9d0d4',en(0,.3,.19)]]);
// asoleadora: cama de tiras con el espaldar levantado
function asoleadora(){const L=[],c='#ffffff',s='#e6e6e6';for(let i=0;i<9;i++)L.push([caja(.62,.025,.1),i%2?s:c,en(0,.33,.92-i*.125)]);for(let i=0;i<6;i++){const d=.08+i*.125;L.push([caja(.62,.025,.1),i%2?s:c,en(0,.33+d*.5,-.1-d*.86,.52)])}
  for(const x of [-1,1]){L.push([caja(.05,.06,1.2),s,en(x*.32,.31,.4)],[caja(.05,.06,.86),s,en(x*.32,.52,-.44,.52)],[caja(.05,.32,.06),c,en(x*.32,.16,.85)],[caja(.05,.32,.06),c,en(x*.32,.16,-.1)],[caja(.05,.6,.05),c,en(x*.32,.3,-.62,.2)])}return une(L)}
const flotador=()=>{const t=new THREE.TorusGeometry(.36,.13,8,18);t.rotateX(Math.PI/2);const p=t.attributes.position,k=[];for(let i=0;i<p.count;i++){const a=Math.floor((Math.atan2(p.getZ(i),p.getX(i))/TAU+1)*8)%2;k.push(1,a?1:.35,a?1:.35)}t.setAttribute('color',new THREE.Float32BufferAttribute(k,3));return t};

/* ---------- dónde: filas paralelas a la orilla ---------- */
// playas con vida (x, z, radio, cuánto se llenan)
const PLAYAS=[[-620,1780,420,1],[-900,2120,420,1],[-1230,2460,420,1],[-1500,2650,300,.9],[1310,-1534,500,.75],[2277,-2193,600,.6],[5440,-5500,560,.7],[-330,1500,260,.8]];
const llena=(x,z)=>{let k=0;for(const [a,b,r,d] of PLAYAS){const q=Math.hypot(x-a,z-b);if(q<r)k=Math.max(k,d*Math.min(1,(r-q)/90+.35))}return k};
const libre=(x,z,m)=>onLand(x,z)&&!solidAt(x,z)&&roadClear(x,z,m)&&!inSpecial(x,z);
const usados=new Map(),cg=(x,z)=>Math.floor(x/12)*100003+Math.floor(z/12);
const cerca=(x,z,r)=>{for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(const q of usados.get(cg(x+a*12,z+b*12))||[])if((q[0]-x)**2+(q[1]-z)**2<(r+q[2])**2)return true;return false};
const marca=(x,z,r)=>{const k=cg(x,z);if(!usados.has(k))usados.set(k,[]);usados.get(k).push([x,z,r])};
// los puntos con S = s, sobre toda la costa con playa: se camina por la orilla de celda en celda
const costa=[];for(const F of [MAR.IN,MAR.OUT])for(let j=1;j<F.H-1;j++)for(let i=1;i<F.W-1;i++){const k=j*F.W+i;if(F.b[k]<.9||F.S[k]>4||F.S[k]<-F.cell)continue;const x=F.x0+(i+.5)*F.cell,z=F.z0+(j+.5)*F.cell;if((F===MAR.IN)!==MAR.dentro(x,z)||llena(x,z)<=0)continue;costa.push([x,z])}
function alinea(x,z,s){for(let k=0;k<4;k++){const n=MAR.haciaMar(x,z),d=s-MAR.S(x,z);if(Math.abs(d)<.3)break;x+=n[0]*d;z+=n[1]*d}return[x,z]}
// recorre la costa en desorden fijo y propone puntos a s metros, separados al menos r*2
function fila(s,r,cuanto,f,paso){for(let q=0;q<costa.length;q++){const [x0,z0]=costa[(q*(paso||1))%costa.length];const [x,z]=alinea(x0+rr(-3,3),z0+rr(-3,3),typeof s==='function'?s():s);if(Math.abs(MAR.S(x,z)-(typeof s==='function'?MAR.S(x,z):s))>2||MAR.arena(x,z)<.7)continue;const d=llena(x,z)*cuanto;if(rnd()>d)continue;if(r&&cerca(x,z,r))continue;if(f(x,z,MAR.haciaMar(x,z))!==false&&r)marca(x,z,r)}}

const T={carpa:[],patas:[],lona:[],palo:[],silla:[],mesa:[],trastes:[],nevera:[],asol:[],flot:[]},PUESTOS=[];// PUESTOS: dónde se sienta la gente
const pon=(k,x,z,yaw,c,y,s)=>T[k].push({x,z,m:place(x,(y===undefined?ground(x,z):y),z,0,yaw,0,s||1),c:c?col(c):undefined});
const AZUL='#1767c4',LONAS=['#e23326','#e23326','#f3b51b','#f3b51b','#f6f4ee','#1f9aa6','#f07f22'];
const sillaEn=(x,z,yaw,c,uso)=>{pon('silla',x,z,yaw,c);PUESTOS.push({t:'silla',x,z,yaw,uso})};
// un corrillo de sillas alrededor de una mesita, mirando al mar en abanico
function corrillo(x,z,n,k,c,uso){const yaw=Math.atan2(n[0],n[1]);const W=(a,b)=>[x+Math.cos(yaw)*a+Math.sin(yaw)*b,z-Math.sin(yaw)*a+Math.cos(yaw)*b];
  if(k>1){const q=W(0,.25);pon('mesa',q[0],q[1],0,c==='#ffffff'?'#ffffff':c);if(uso)pon('trastes',q[0],q[1],rr(0,TAU))}
  const pos=k===2?[[-.95,.1],[.95,.1]]:k===3?[[-1,.35],[0,-.85],[1,.35]]:k===4?[[-1.02,.45],[-.62,-.8],[.62,-.8],[1.02,.45]]:[[0,0]];
  for(const [a,b] of pos){const q=W(a,b);const g=k===1?yaw+rr(-.3,.3):yaw-Math.max(-1.25,Math.min(1.25,a*1.05))+rr(-.12,.12);sillaEn(q[0],q[1],g,c,uso)}
  if(rnd()<.4){const q=W(de([-1.35,1.35]),-.6);pon('nevera',q[0],q[1],yaw+rr(-.4,.4))}}
// parasoles de colores en la fila de adelante y carpas azules en las dos de atrás
fila(-19.5,2.3,.8,(x,z,n)=>{if(!libre(x,z,5))return false;const c=LONAS[Math.floor((Math.sin(Math.floor(x/70)*12.9+Math.floor(z/70)*78.2)*43758.5%1+1)%1*LONAS.length)],b=rnd()<.15?de(LONAS):c;
  pon('lona',x,z,rr(0,TAU),b);pon('palo',x,z,0);const uso=rnd()<.72;corrillo(x-n[0]*.15,z-n[1]*.15,n,2+Math.floor(rnd()*2),b==='#e23326'?'#d9261c':'#ffffff',uso)},7);
for(const s of [-27.5,-35.5])fila(s,2.55,.85,(x,z,n)=>{if(!libre(x,z,5))return false;const yaw=Math.atan2(n[0],n[1]),c=rnd()<.8?AZUL:de(['#f6f4ee','#f3b51b']);pon('carpa',x,z,yaw,c);pon('patas',x,z,yaw);const uso=rnd()<(s>-30?.68:.42);corrillo(x,z,n,uso?3+Math.floor(rnd()*2):de([2,3,4]),c==='#f3b51b'||rnd()<.75?'#ffffff':de(['#d9261c','#1767c4']),uso)},11);
// asoleadoras al sol
fila(-14.2,1.5,.2,(x,z,n)=>{if(!libre(x,z,5))return false;const yaw=Math.atan2(n[0],n[1])+rr(-.25,.25);for(const a of rnd()<.6?[-.55,.55]:[0]){const px=x+Math.cos(yaw)*a,pz=z-Math.sin(yaw)*a;pon('asol',px,pz,yaw,de(['#ffffff','#ffffff','#7fb6e8']));PUESTOS.push({t:'asol',x:px,z:pz,yaw,uso:rnd()<.7})}},5);
// puestos fijos de tatuajes: parasol, la silla del cliente y el banquito del que tatúa
const FIJOS=[];fila(-15.5,2.6,.1,(x,z,n)=>{if(FIJOS.some(q=>Math.hypot(q.x-x,q.z-z)<160)||!libre(x,z,5))return false;const yaw=Math.atan2(n[0],n[1]);pon('lona',x,z,0,'#1f9aa6');pon('palo',x,z,0);FIJOS.push({x,z,yaw})},13);

const inst=(k,g,m,cat,sh)=>{if(T[k].length)for(const t of instChunks(g,m,T[k],cat,sh,100))if(k!=='silla'&&k!=='mesa'&&k!=='asol'&&k!=='nevera')t.m.userData.noPiso=true};
const flo=flotador();
inst('carpa',techoCarpa(),VC2,'lamp',true);inst('patas',patasCarpa(),VC,'trim',false);inst('lona',lona(),VC2,'lamp',true);inst('palo',palo(),VC,'lamp',false);
inst('silla',silla(),VC,'trim',false);inst('mesa',mesa(),VC,'trim',false);inst('trastes',trastes(),VC,'bal',false);inst('nevera',nevera(),VC,'trim',false);inst('asol',asoleadora(),VC,'trim',false);

/* ---------- la gente ---------- */
const G=[],VEND=[];let K=null;
const TELA=['#e4572e','#1f9aa6','#f0b429','#ff4fa3','#2b6cb0','#7c4dff','#00a58a','#d32f2f','#1d1d1d','#ffffff','#f28c28'];
const TROPI=['#1f9aa6,#2e7d32,#ff7043','#f0b429,#2e7d32,#d81b60','#1565c0,#43a047,#ffffff','#7c4dff,#00897b,#ffeb3b'];
// ropa de playa sobre el tipo de siempre (turista o de aquí): pantaloneta sin camisa, bikini, vestido de baño entero
function deBano(sp,kid){for(const k of ['pat','patC','topReg','suit','skirt','skirtPat','skirtPatC','skirtReg','fem','hem','belt','jeans','backpack','crossbag','flag','chain','longSleeve','shirtC','vestMesh','cooler','style'])delete sp[k];
  sp.shorts=true;sp.shoes=sp.skin;sp.sleeve=2;sp.bottom=de(TELA);if(!kid)sp.hat=null;
  if(sp.sex==='F'){sp.bano=rnd()<.6?2:3;sp.top=sp.bottom=de(TELA)}else{sp.bano=1;sp.top=sp.skin;if(rnd()<.3)sp.hairStyle='short'}
  if(!kid&&rnd()<.3){sp.hat=rnd()<.6?'sun':'cap';sp.hatC=de(['#f2e6c4','#ffffff','#1f9aa6','#e4572e'])}if(!kid)sp.glasses=rnd()<.35;return sp}
function conRopa(sp){sp.shorts=true;delete sp.skirt;delete sp.suit;delete sp.jeans;delete sp.backpack;delete sp.belt;delete sp.hem;delete sp.skirtPat;sp.shoes=de(['#8d5a3b','#d8b48a',sp.skin]);sp.sleeve=rnd()<.4?2:1;if(sp.sex==='M'&&rnd()<.5){sp.pat='hawaii';sp.patC=de(TROPI)}else{delete sp.pat;sp.top=de(TELA)}return sp}
function persona(kind,x,z,yaw,pose,arregla,op){const p=K.makePed(kind,x,z),sp=p.sp;arregla&&arregla(sp);p.look=K.crowdLook(sp);p.ang=yaw;p.pose=pose;p.static=true;p.noFace=true;p.playa=true;Object.assign(p,op);if(p.sentado)p.look.flags+=32;K.STAY.push(p);G.push(p);return p}
const alto=sp=>(sp.scale||1);
function gente(o){K=o;const kind=()=>rnd()<.5?'tourist':'local';const LIM=LOWEND?.6:1;
  for(const s of PUESTOS){if(!s.uso||rnd()>.86*LIM)continue;const f=[Math.sin(s.yaw),Math.cos(s.yaw)];
    if(s.t==='silla'){const p=persona(kind(),s.x-f[0]*.05,s.z-f[1]*.05,s.yaw,rnd()<.35?'toma':'rimax',sp=>rnd()<.55?deBano(sp):conRopa(sp),{sentado:1});p.yFija=ground(s.x,s.z)+.53-.955*alto(p.sp)*(p.sp.sex==='F'?.98:1)}
    else{const p=persona(kind(),s.x,s.z,s.yaw,'asolea',deBano,{});p.yFija=ground(s.x,s.z);p.incl=-1.05;p.hipY=.47;p.x+=f[0]*-.02;p.z+=f[1]*-.02}}
  // bañándose: en la orilla los niños, con el agua a la cintura los grupos, y más adentro los que nadan o flotan
  const dePie=(x,z,yaw,pose,k)=>persona(k||kind(),x,z,yaw,pose,sp=>deBano(sp,k==='nino'),{yFija:ground(x,z)});
  fila(()=>rr(9,20),1.7,.55*LIM,(x,z,n)=>{const c=rnd();if(MAR.S(x,z)<7||MAR.S(x,z)>23)return false;if(c<.6){const m=2+Math.floor(rnd()*3),a0=rr(0,TAU);for(let i=0;i<m;i++){const a=a0+i/m*TAU;dePie(x+Math.sin(a)*.85,z+Math.cos(a)*.85,a+Math.PI,de(['enagua','chapotea','enagua','talk']))}}else dePie(x,z,rr(0,TAU),de(['enagua','wave','chapotea']))},17);
  fila(()=>rr(1.5,5),1.5,.22*LIM,(x,z)=>{for(let i=0,m=1+Math.floor(rnd()*3);i<m;i++)dePie(x+rr(-1.2,1.2),z+rr(-1.2,1.2),rr(0,TAU),de(['chapotea','talk','']),'nino');if(rnd()<.6)dePie(x+1.6,z+.4,rr(0,TAU),'hips')},19);
  fila(()=>rr(23,37),2.4,.2*LIM,(x,z,n)=>{if(MAR.S(x,z)<21)return false;if(rnd()<.55){const p=persona(kind(),x,z,0,'nado',deBano,{poseMv:'nado',incl:1.4,hipY:1.15,cx:x,cz:z,rad:rr(3,6),fase:rr(0,TAU),giro:rnd()<.5?1:-1});p.yFija=WL-1.25;p.sp.hat=null;p.sp.glasses=false;p.look=K.crowdLook(p.sp);G.nada=(G.nada||[]);G.nada.push(p)}
    else{const p=persona(kind(),x,z,rr(0,TAU),'flota',deBano,{incl:-1.5,hipY:1.2});p.yFija=WL-1.25;p.sp.hat=null;p.look=K.crowdLook(p.sp)}},23);
  // flotadores de colores
  fila(()=>rr(8,18),1.2,.07,(x,z)=>{T.flot.push({x,z,m:place(x,WL+.06,z,0,rr(0,TAU),0,rr(.9,1.2)),c:col(de(['#ff5a7a','#ffd23f','#3bb3ff','#7ddc5a']))})},29);inst('flot',flo,VC,'trim',false);
  // caminando o parados en la arena mojada
  fila(()=>rr(-6,-3),2,.1*LIM,(x,z,n)=>{const y=Math.atan2(n[0],n[1]);dePie(x,z,y+rr(-.6,.6),de(['hips','','talk']));if(rnd()<.6)dePie(x+n[1]*.8,z-n[0]*.8,y+rr(-.6,.6),'')},31);
  vendedores()}

/* ---------- vendedores ---------- */
const letrero=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.anisotropy=4;return new THREE.MeshLambertMaterial({map:t,side:THREE.DoubleSide})};
const cara=(m,w,h,x,y,z,ry,rx)=>{const o=new THREE.Mesh(new THREE.PlaneGeometry(w,h),m);o.position.set(x,y,z);o.rotation.set(rx||0,ry||0,0);return o};
let MOD=null;function modelos(){if(MOD)return MOD;const M={};const fig=(g,m)=>{const o=new THREE.Mesh(g,m||VC);o.castShadow=true;return o};
  // carrito de ceviche: caja blanca y azul con letrero, vitrina con vasos, salsas, limones y galletas, ruedas de bicicleta y parasol
  {const L=[[caja(1.35,.52,.72),'#f5f6f4',en(0,.74,.95)],[caja(1.37,.09,.74),'#1767c4',en(0,.52,.95)],[caja(1.42,.04,.8),'#d5d9dc',en(0,1.02,.95)]];
    for(const x of [-1,1])for(const z of [.6,1.3])L.push([caja(.03,.42,.03),'#c9ccd0',en(x*.64,1.24,z)]);L.push([caja(1.36,.03,.76),'#1767c4',en(0,1.46,.95)]);
    for(const x of [-1,1]){const w=new THREE.TorusGeometry(.31,.028,6,22);w.rotateY(Math.PI/2);L.push([w,'#1c1c1c',en(x*.75,.34,.95)],[cil(.035,.035,.08,8),'#8d9297',en(x*.75,.34,.95,0,0,Math.PI/2)]);for(let i=0;i<4;i++)L.push([caja(.008,.6,.008),'#b9bec2',en(x*.75,.34,.95,i*Math.PI/4)])}
    L.push([caja(.05,.5,.05),'#8d9297',en(0,.25,.66)]);for(const x of [-.5,.5])L.push([caja(.035,.035,.42),'#8d9297',en(x,.99,.62)]);L.push([cil(.02,.02,1.04,6),'#1c1c1c',en(0,1.0,.47,0,0,Math.PI/2)]);
    // vasos de cóctel (camarón rosado), en dos filas
    for(let i=0;i<6;i++)for(const z of [1.0,1.16]){const x=-.52+i*.115;L.push([cil(.045,.032,.12,8),'#fbfbf7',en(x,1.1,z)],[new THREE.SphereGeometry(.044,7,4),i%3===1?'#f2b9a0':'#ef8d6b',en(x,1.165,z,0,0,0,1,.55,1)])}
    L.push([cil(.13,.11,.16,12),'#c9ced2',en(.34,1.12,.92)],[new THREE.SphereGeometry(.12,10,5),'#f0a184',en(.34,1.2,.92,0,0,0,1,.35,1)]);
    for(const [i,c] of ['#c62828','#f2a0a8','#f4efe0','#7a2e12'].entries())L.push([cil(.032,.034,.17,7),c,en(.2+i*.095,1.125,1.2)],[cil(.008,.02,.06,6),i===3?'#e9c24a':c,en(.2+i*.095,1.24,1.2)]);
    for(let i=0;i<9;i++)L.push([new THREE.SphereGeometry(.036,7,5),i%3?'#6fbf3b':'#8fce4a',en(-.55+(i%5)*.07+(i>4?.035:0),1.51+(i>4?.05:0),.82)]);
    for(let i=0;i<3;i++)L.push([caja(.1,.2,.06),'#d9a441',en(.12+i*.13,1.58,.82,0,.2*i)],[caja(.102,.06,.062),'#c62828',en(.12+i*.13,1.6,.82,0,.2*i)]);
    L.push([cil(.022,.022,1.3,6),'#d8d2c2',en(0,2.05,.7)]);const cv=lona();const gj=cv.attributes.color;for(let i=0;i<gj.count;i++){const r=(i/21|0)%2;gj.setXYZ(i,r?.97:.86,r?.96:.13,r?.93:.1)}
    const g=new THREE.Group();g.add(fig(une(L)));const u=new THREE.Mesh(cv,VC2);u.castShadow=true;u.position.set(0,.18,.7);u.scale.set(.86,1,.86);g.add(u);
    const v=new THREE.Mesh(caja(1.3,.4,.7),new THREE.MeshPhongMaterial({color:'#cfe8ee',transparent:true,opacity:.2,shininess:90,depthWrite:false}));v.position.set(0,1.24,.95);v.renderOrder=1;g.add(v);
    const le=letrero(512,176,(x,w,h)=>{x.fillStyle='#fdfdf8';x.fillRect(0,0,w,h);x.fillStyle='#1767c4';x.fillRect(0,0,w,14);x.fillRect(0,h-14,w,14);x.textAlign='center';x.fillStyle='#d9261c';x.font='900 66px Arial,sans-serif';x.fillText('CEVICHES',w/2,80);x.fillStyle='#1767c4';x.font='800 33px Arial,sans-serif';x.fillText('Camarón · Ostras · Caracol',w/2,122);x.fillStyle='#222';x.font='italic 700 25px Georgia,serif';x.fillText('¡Levanta muertos!',w/2,154)});
    g.add(cara(le,1.28,.42,0,.78,1.315,0));const l2=cara(le,.66,.24,.68,.78,.95,Math.PI/2);g.add(l2);const l3=cara(le,.66,.24,-.68,.78,.95,-Math.PI/2);g.add(l3);M.ceviche=g}
  // algodones de azúcar: bolsas infladas rosadas, azules y blancas amarradas a un palo
  {const L=[[cil(.018,.02,2.5,6),'#c79a5b',en(0,1.35,0)],[caja(.7,.03,.03),'#c79a5b',en(0,2.1,0)],[caja(.03,.03,.7),'#c79a5b',en(0,1.8,0)]],B=[];const CO=['#ff9ccc','#ff9ccc','#9fd8ff','#fff1f7','#ffd3e6','#c9b0ff'];
    for(let n=0;n<4;n++)for(let i=0;i<6;i++){const a=i/6*TAU+n*.52,y=1.58+n*.25,r=.27-(n===3?.07:0),p=[Math.cos(a)*r,y,Math.sin(a)*r],c=CO[(i*5+n*7)%CO.length];const g=new THREE.IcosahedronGeometry(.125,2),q=g.attributes.position;for(let k=0;k<q.count;k++){const h=1+.13*Math.sin(q.getX(k)*47+q.getY(k)*61+q.getZ(k)*53+n+i);q.setXYZ(k,q.getX(k)*h,q.getY(k)*h*1.2,q.getZ(k)*h)}{const nn=g.attributes.normal,v=new THREE.Vector3();for(let k=0;k<q.count;k++){v.fromBufferAttribute(q,k).normalize();nn.setXYZ(k,v.x,v.y,v.z)}}
        L.push([g,c,en(...p)],[cil(.004,.004,.12,4),'#d9261c',en(p[0]*.55,y+.13,p[2]*.55,0,0,.8)]);B.push([new THREE.SphereGeometry(.155,8,6),'#ffffff',en(p[0],p[1],p[2],0,0,0,1,1.28,1)])}
    const g=new THREE.Group();g.add(fig(une(L)));const b=new THREE.Mesh(une(B),new THREE.MeshPhongMaterial({color:'#ffffff',transparent:true,opacity:.2,shininess:120,specular:0xffffff,depthWrite:false}));b.renderOrder=1;g.add(b);g.children.forEach(o=>o.position.set(-.24,-.12,.36));M.algodon=g}
  // chucherías: bandeja colgada del cuello con dulces, maní, chicles y galletas, y las bolsas de papitas y platanitos colgando
  {const L=[[caja(.86,.03,.42),'#c98a4b',en(0,.98,.4)]];for(const z of [.2,.6])L.push([caja(.86,.09,.02),'#b3763a',en(0,1.02,z)]);for(const x of [-.43,.43])L.push([caja(.02,.09,.42),'#b3763a',en(x,1.02,.4)]);
    const CO=['#e4572e','#f0b429','#2b6cb0','#7ab51d','#ff4fa3','#7c4dff','#ffffff','#00a58a','#c62828','#ffd54f'];for(let i=0;i<8;i++)for(let j=0;j<3;j++){const c=CO[(i*3+j*4)%10],h=.06+((i*7+j*5)%4)*.022;L.push([caja(.088,h,.1),c,en(-.365+i*.104,1.0+h/2,.28+j*.12)],[caja(.07,.004,.045),'#ffffff',en(-.365+i*.104,1.002+h,.28+j*.12)])}
    for(let i=0;i<5;i++)L.push([cil(.004,.004,.16,4),'#f4f1ea',en(-.3+i*.03,1.16,.53,.1*(i-2))],[new THREE.SphereGeometry(.028,8,6),CO[i*2],en(-.3+i*.03,1.25,.53+.016*(i-2))]);
    for(let i=0;i<7;i++){const x=-.39+i*.13;L.push([caja(.115,.17,.035),['#f0b429','#c62828','#7ab51d','#2b6cb0'][i%4],en(x,.86,.625,.08)],[caja(.07,.05,.037),'#ffffff',en(x,.87,.627,.08)])}
    for(const x of [-1,1]){const a=new THREE.Vector3(x*.41,1.03,.24),b=new THREE.Vector3(x*.1,1.5,.02),d=b.clone().sub(a),q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.clone().normalize());L.push([caja(.03,d.length(),.006),'#1d1d1d',new THREE.Matrix4().compose(a.add(b).multiplyScalar(.5),q,new THREE.Vector3(1,1,1))])}
    const g=new THREE.Group();g.add(fig(une(L)));M.chucherias=g}
  // tatuajes temporales: muestrario de cartón con los diseños
  {const le=letrero(512,640,(x,w,h)=>{x.fillStyle='#fbf7ea';x.fillRect(0,0,w,h);x.fillStyle='#17181c';x.fillRect(0,0,w,104);x.textAlign='center';x.fillStyle='#ffd23f';x.font='900 58px Arial,sans-serif';x.fillText('TATUAJES',w/2,58);x.fillStyle='#fff';x.font='700 28px Arial,sans-serif';x.fillText('temporales · henna',w/2,92);for(let i=0;i<12;i++)dibujo(x,i%6,88+(i%3)*168,176+Math.floor(i/3)*122,i<6?50:34);x.strokeStyle='#17181c';x.lineWidth=10;x.strokeRect(5,5,w-10,h-10)});
    const g=new THREE.Group(),b=fig(caja(.6,.76,.025),new THREE.MeshLambertMaterial({color:'#8a6a44'}));b.position.set(-.03,1.12,.4);g.add(b);g.add(cara(le,.58,.73,-.03,1.12,.415));M.tatuajes=g;
    const f=new THREE.Group();f.add(cara(le,.72,.9,0,1.0,.03,0,-.1),fig(une([[caja(.03,1.35,.03),'#8a6a44',en(-.3,.67,0,-.1)],[caja(.03,1.35,.03),'#8a6a44',en(.3,.67,0,-.1)],[caja(.03,1.3,.03),'#8a6a44',en(0,.62,-.3,.25)],[caja(.74,.92,.015),'#8a6a44',en(0,.99,0,-.1)]])));M.caballete=f;
    M.banco=()=>fig(une([[cil(.17,.17,.05,10),'#d9261c',en(0,.4,0)],[cil(.13,.17,.38,10),'#b81e16',en(0,.19,0)],[caja(.3,.2,.2),'#2b3a55',en(.5,.1,.1)],[cil(.02,.02,.09,6),'#111',en(.45,.25,.1)],[cil(.02,.02,.09,6),'#7a2e12',en(.53,.25,.12)]]))}
  return MOD=M}
const TIPO={
  ceviche:{n:'Carrito de ceviche',pose:'empuja',v:.75,g:'M',r:3,dice:['¡Ceviche, el coctel de camarón!','¡Levanta muertos, mi rey, pruébelo!','¡Camarón, ostra y caracol, fresquecito!']},
  algodon:{n:'Algodón de azúcar',pose:'palo',v:.95,r:2.6,dice:['¡Algodón, algodón de azúcar!','¡Lleve el algodón para los niños!','¡A la orden el algodón, dulcecito!']},
  chucherias:{n:'Chucherías',pose:'bandeja',v:.95,r:2.6,dice:['¡Mecato, papitas, maní, bombones!','¡Chicles, galletas, platanitos, a la orden!','¡Qué le provoca, mi amor, bien barato!']},
  tatuajes:{n:'Tatuajes temporales',pose:'muestra',v:.95,r:2.6,dice:['¡Tatuajes temporales, sin dolor!','¡Le dura quince días, parce, escoja!','¡Mire el catálogo sin compromiso!']}};
function uniforme(k){return sp=>{for(const q of ['pat','patC','topReg','suit','skirt','skirtPat','skirtPatC','fem','hem','belt','cooler','backpack','flag','chain','bowl'])delete sp[q];sp.skin=de(['#5a3825','#6f4630','#8d5a3b','#a86f48']);sp.sleeve=1;sp.shorts=k!=='tatuajes';sp.shoes=de(['#1d1d1d','#8d5a3b']);
    if(k==='ceviche'){sp.top='#ffffff';sp.bottom='#2b3a55';sp.hat='cap';sp.hatC='#d9261c'}else if(k==='algodon'){sp.top='#ff7fb5';sp.bottom='#e7e1d3';sp.hat='sun';sp.hatC='#f2e6c4'}
    else if(k==='chucherias'){sp.top='#1f5fb5';sp.bottom='#c8b89a';sp.hat='cap';sp.hatC='#1f5fb5'}else{sp.top='#1d1d1d';sp.bottom='#5b7fa6';sp.glasses=true;sp.hat='cap';sp.hatC='#1d1d1d';sp.capBack=true}}}
function vendedores(){const M=modelos(),OR=['chucherias','ceviche','algodon','tatuajes'];let n=0;
  fila(-9,0,.8,(x,z,nn)=>{if(VEND.some(q=>Math.hypot(q.p.x-x,q.p.z-z)<34)||!libre(x,z,4))return false;const k=OR[n++%4],p=persona('local',x,z,0,TIPO[k].pose,uniforme(k),{poseMv:TIPO[k].pose});const g=M[k].clone();g.visible=false;scene.add(g);
    p.yFija=ground(x,z);VEND.push({k,p,g,dir:rnd()<.5?1:-1,t:rr(2,12),anda:true,carril:-9-rnd()*2,yaw:0,frase:de(TIPO[k].dice)})},37);
  for(const f of FIJOS){const a=[Math.sin(f.yaw),Math.cos(f.yaw)],b=[a[1],-a[0]];const y=ground(f.x,f.z);
    // el cliente en su silla mirando al mar; el que tatúa, de frente, en el banquito
    const cx=f.x-a[0]*.45,cz=f.z-a[1]*.45,ch=new THREE.Mesh(sillaGeo(),VC);ch.position.set(cx,ground(cx,cz),cz);ch.rotation.y=f.yaw;ch.visible=false;scene.add(ch);
    const cl=persona('tourist',cx,cz,f.yaw,'brazo',deBano,{sentado:1});cl.yFija=ground(cx,cz)+.53-.955*alto(cl.sp);
    const tx=cx+a[0]*1.12-b[0]*.12,tz=cz+a[1]*1.12-b[1]*.12,bn=M.banco();bn.position.set(tx,ground(tx,tz),tz);bn.rotation.y=f.yaw+Math.PI;bn.visible=false;scene.add(bn);
    const ar=persona('local',tx,tz,f.yaw+Math.PI,'tatua',uniforme('tatuajes'),{sentado:1});ar.yFija=ground(tx,tz)+.51-.955*alto(ar.sp);
    const kx=f.x+b[0]*1.5+a[0]*.6,kz=f.z+b[1]*1.5+a[1]*.6,cb=M.caballete.clone();cb.position.set(kx,ground(kx,kz),kz);cb.rotation.y=f.yaw;cb.visible=false;scene.add(cb);
    VEND.push({k:'tatuajes',fijo:true,p:ar,g:cb,otros:[ch,bn],frase:de(TIPO.tatuajes.dice)})}}
let _sg=null;const sillaGeo=()=>_sg||(_sg=silla());

/* ---------- cada cuadro ---------- */
let reloj=0,fuera=false;const ang=(a,b,t)=>{let d=(b-a)%TAU;if(d>Math.PI)d-=TAU;if(d<-Math.PI)d+=TAU;return a+d*t};
function update(dt,t,o){const pl=o.player;reloj-=dt;
  // de noche y con aguacero la playa se desocupa
  if(reloj<=0){reloj=1;const n=o.hora<6.3||o.hora>18.6,ll=o.lluvia>(fuera?.12:.4),f=n||ll;if(f!==fuera||G.nuevo===undefined){G.nuevo=1;fuera=f;for(const p of G)p.gone=f}}
  const lim=o.lejos+20;
  if(G.nada&&!fuera)for(const p of G.nada){if(Math.abs(p.x-pl.x)>lim||Math.abs(p.z-pl.z)>lim||p.down>0)continue;p.fase+=p.giro*dt*.85/p.rad;p.x=p.cx+Math.cos(p.fase)*p.rad;p.z=p.cz+Math.sin(p.fase)*p.rad;p.ang=Math.atan2(-Math.sin(p.fase)*p.giro,Math.cos(p.fase)*p.giro);p.mv=.85;if(p.ch){p.ch.crol=1;p.ch.enAgua=1}
    if(p.vis&&Math.abs(p.x-pl.x)<40&&Math.abs(p.z-pl.z)<40&&Math.random()<dt*1.1)o.AGUA.anillo(p.x+Math.sin(p.ang)*.6,p.z+Math.cos(p.ang)*.6,1.1,1.2)}
  for(const v of VEND){const p=v.p,dx=pl.x-p.x,dz=pl.z-p.z,d=Math.hypot(dx,dz),ver=!fuera&&d<Math.max(o.trim,lim);v.g.visible=ver;if(v.otros)for(const q of v.otros)q.visible=ver;if(v.sp){v.sp.r=fuera||p.down>0?0:TIPO[v.k].r+(v.fijo?.6:0)}if(!ver)continue;
    if(v.fijo)continue;if(p.down>0){v.g.visible=v.k==='ceviche';continue}
    const cliente=d<6.5&&!pl.car&&!pl.ride&&!pl.swim;v.t-=dt;if(v.t<=0){v.anda=!v.anda;v.t=v.anda?rr(9,24):rr(4,9);if(rnd()<.2)v.dir=-v.dir}
    let want=p.ang;const n=MAR.haciaMar(p.x,p.z);
    if(cliente)want=Math.atan2(dx,dz);
    else if(v.anda){const e=Math.max(-1,Math.min(1,(v.carril-MAR.S(p.x,p.z))*.35));let ux=n[1]*v.dir+n[0]*e,uz=-n[0]*v.dir+n[1]*e;const l=Math.hypot(ux,uz)||1;ux/=l;uz/=l;want=Math.atan2(ux,uz);
      const qx=p.x+ux*1.8,qz=p.z+uz*1.8;if(!libre(qx,qz,2)||MAR.playa(qx,qz)<.6||llena(qx,qz)<=0||VEND.some(q=>q!==v&&Math.hypot(q.p.x-qx,q.p.z-qz)<2.2)){v.dir=-v.dir;v.t=Math.max(v.t,6)}
      else{const w=TIPO[v.k].v,al=Math.max(0,Math.cos(want-p.ang));p.x+=ux*w*al*dt;p.z+=uz*w*al*dt;p.mv=w}}
    else want=Math.atan2(-n[0],-n[1]);// parado, ofreciendo hacia las carpas
    if(cliente||!v.anda)p.mv=0;p.ang=ang(p.ang,want,Math.min(1,dt*(v.k==='ceviche'?1.8:3.2)));if(p.ch)p.ch.ofrece=!p.mv;
    p.yFija=ground(p.x,p.z);v.g.position.set(p.x,p.yFija+(p.mv&&v.k!=='ceviche'?Math.abs(Math.sin(t*5.2))*.018:0),p.z);v.g.rotation.set(0,p.ang,0);if(v.sp){v.sp.x=p.x+(v.k==='ceviche'?Math.sin(p.ang)*.9:0);v.sp.z=p.z+(v.k==='ceviche'?Math.cos(p.ang)*.9:0)}}}

/* ---------- comprar ---------- */
function ventas({EX,toast,fmt,isTouch}){
  EX.setMenu('playa_ceviche',[{n:'Cóctel de camarón',p:20000,e:55,msg:'Con salsa rosada, cebolla, limón y galletas de soda. ¡Qué sabor!'},{n:'Ceviche de camarón',p:25000,e:65,msg:'Bastante limón y ajicito, como debe ser'},{n:'Cóctel de ostras',p:28000,e:75,msg:'¡Levanta muertos!'},{n:'Ceviche mixto grande',p:35000,e:95,msg:'Camarón, caracol y pulpo: quedaste lleno'}]);
  EX.setMenu('playa_algodon',[{n:'Algodón rosado',p:5000,e:14,msg:'Se deshace en la boca'},{n:'Algodón azul',p:5000,e:14,msg:'Te quedó la lengua azul'},{n:'Bolsa grande de colores',p:9000,e:26,msg:'Puro dulce de playa'}]);
  EX.setMenu('playa_chucherias',[{n:'Papitas',p:3500,e:12},{n:'Platanitos',p:3000,e:12},{n:'Maní salado',p:2500,e:10},{n:'Bombón',p:1000,e:5},{n:'Chicles',p:1000,e:3},{n:'Galletas',p:2000,e:10},{n:'Cocada',p:4000,e:18,msg:'Cocada de las buenas, con panela'}]);
  EX.setMenu('playa_tatuajes',()=>TATU.map((n,i)=>({n,p:15000,d:'En el antebrazo · dura hasta que te lo quites',run:it=>{if(!EX.charge(it.p,true))return;EX.setSpec(Object.assign({},EX.P.spec,{tatu:i}));EX.closeMenu();toast('Te quedó bacano: '+n.toLowerCase()+' en el antebrazo derecho',2200)}})).concat(EX.P.spec&&EX.P.spec.tatu!==undefined?[{n:'Quitarse el tatuaje',p:0,tag:'Gratis',d:'Con un poquito de aceite',run:()=>{const s=Object.assign({},EX.P.spec);delete s.tatu;EX.setSpec(s);EX.closeMenu();toast('Listo, como si nada',1600)}}]:[]));
  for(const v of VEND){v.sp={x:v.p.x,z:v.p.z,r:TIPO[v.k].r,prompt:()=>(isTouch()?'Toca Entrar':'F')+' · '+TIPO[v.k].n.toLowerCase()+' — «'+v.frase+'»',act:()=>EX.openMenuAt({label:TIPO[v.k].n,menu:'playa_'+v.k})};EX.SPOTS.push(v.sp)}}
window.__playa={MAR,VEND,G,T,PUESTOS,FIJOS,costa};
return{gente,ventas,update}};
})();
