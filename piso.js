/* Piso y paredes de verdad: el personaje pisa y choca con lo que se dibuja (gradas, bases de monumentos, plazas, tarimas, muros),
   no con una altura calculada aparte. Los triángulos fijos que quedan a la altura de una persona se reparten en celdas de 4 m,
   solo de las mallas cercanas al jugador y poco a poco, para no trabar el juego. */
window.PISO=function(C){
'use strict';
const {THREE,player,ground,groundRaw,baseY,exempt}=C;
const CS=4,NEAR=45,KEEP=420,STEP=.42,HEAD=1.7,RAD=.3,CAP=1.7,TOP=3.6,FLOTA=C.NIVEL-1.25;
const SRC=new Map();let extra=[],active=[],pend=[],cells=new Map(),cx=1e9,cz=1e9,t=0;
const _m=new THREE.Matrix4(),_s=new THREE.Sphere();
// vegetación, vidrios, brillos y calcomanías no cuentan
function usable(o){if(!o.isMesh||o.userData.noPiso||o.isSkinnedMesh||!o.geometry||!o.geometry.attributes.position)return false;const m=Array.isArray(o.material)?o.material[0]:o.material;
  return !(m.isShaderMaterial||m.alphaTest>0||m.transparent&&!m.depthWrite||m===C.MATS.paint)}
function source(o){if(SRC.has(o))return;const g=o.geometry;let x,z,r;
  if(o.isInstancedMesh){let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9,k=0;if(!g.boundingSphere)g.computeBoundingSphere();const a=o.instanceMatrix.array;
    for(let i=0;i<o.count;i++){_m.fromArray(a,i*16);_s.copy(g.boundingSphere).applyMatrix4(_m);k=Math.max(k,_s.radius);x0=Math.min(x0,_s.center.x);x1=Math.max(x1,_s.center.x);z0=Math.min(z0,_s.center.z);z1=Math.max(z1,_s.center.z)}
    x=(x0+x1)/2;z=(z0+z1)/2;r=Math.hypot(x1-x0,z1-z0)/2+k}
  else{if(!g.boundingSphere)g.computeBoundingSphere();_s.copy(g.boundingSphere).applyMatrix4(o.matrixWorld);x=_s.center.x;z=_s.center.z;r=_s.radius}
  SRC.set(o,{o,x,z,r,d:null})}
// lo que ya está en la escena (sin gente ni vehículos): se llama una vez, antes de crear al jugador
function snapshot(root){root.updateMatrixWorld(true);root.traverse(o=>{if(usable(o))source(o)})}
/* triángulos de una malla en coordenadas del mundo, repartidos en su propia cuadrícula */
function build(s){const o=s.o,g=o.geometry,P=g.attributes.position,I=g.index,n=I?I.count:P.count,T=[];const N=o.isInstancedMesh?o.count:1,v=new Float32Array(P.count*3);
  let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;
  for(let q=0;q<N;q++){if(o.isInstancedMesh)_m.fromArray(o.instanceMatrix.array,q*16).premultiply(o.matrixWorld);else _m.copy(o.matrixWorld);const e=_m.elements;
    for(let i=0;i<P.count;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i);v[i*3]=e[0]*x+e[4]*y+e[8]*z+e[12];v[i*3+1]=e[1]*x+e[5]*y+e[9]*z+e[13];v[i*3+2]=e[2]*x+e[6]*y+e[10]*z+e[14]}
    for(let k=0;k<n;k+=3){const a=(I?I.getX(k):k)*3,b=(I?I.getX(k+1):k+1)*3,c=(I?I.getX(k+2):k+2)*3;
      const lo=Math.min(v[a+1],v[b+1],v[c+1]);const gh=Math.max(ground(v[a],v[a+2]),ground(v[b],v[b+2]),ground(v[c],v[c+2]));if(lo>gh+TOP)continue;
      if(Math.max(v[a+1],v[b+1],v[c+1])<Math.min(groundRaw(v[a],v[a+2]),groundRaw(v[b],v[b+2]),groundRaw(v[c],v[c+2]))-.5)continue;
      T.push(v[a],v[a+1],v[a+2],v[b],v[b+1],v[b+2],v[c],v[c+1],v[c+2]);
      x0=Math.min(x0,v[a],v[b],v[c]);x1=Math.max(x1,v[a],v[b],v[c]);z0=Math.min(z0,v[a+2],v[b+2],v[c+2]);z1=Math.max(z1,v[a+2],v[b+2],v[c+2])}}
  const m=T.length/9;if(!m){s.d={n:0};return}
  const i0=Math.floor(x0/CS),j0=Math.floor(z0/CS),W=Math.floor(x1/CS)-i0+1,H=Math.floor(z1/CS)-j0+1,tri=new Float32Array(T),off=new Uint32Array(W*H+1);
  const span=(k,f)=>{const q=k*9,a0=Math.floor(Math.min(tri[q],tri[q+3],tri[q+6])/CS)-i0,a1=Math.floor(Math.max(tri[q],tri[q+3],tri[q+6])/CS)-i0,b0=Math.floor(Math.min(tri[q+2],tri[q+5],tri[q+8])/CS)-j0,b1=Math.floor(Math.max(tri[q+2],tri[q+5],tri[q+8])/CS)-j0;
    for(let b=Math.max(0,b0);b<=b1&&b<H;b++)for(let a=Math.max(0,a0);a<=a1&&a<W;a++)f(b*W+a)};
  for(let k=0;k<m;k++)span(k,c=>{off[c+1]++});for(let c=0;c<W*H;c++)off[c+1]+=off[c];
  const at=off.slice(0,W*H),idx=new Uint32Array(off[W*H]);for(let k=0;k<m;k++)span(k,c=>{idx[at[c]++]=k});
  s.d={n:m,tri,off,idx,i0,j0,W,H}}
// triángulos de una celda, de todas las mallas activas: [x,y,z ×3, inclinación]
function cell(i,j){const key=i*100003+j;let c=cells.get(key);if(c)return c;const F=[],S=[];
  for(const s of active){const d=s.d;if(!d||!d.n)continue;const a=i-d.i0,b=j-d.j0;if(a<0||b<0||a>=d.W||b>=d.H)continue;const h=b*d.W+a;
    for(let k=d.off[h];k<d.off[h+1];k++){const q=d.idx[k]*9,T=d.tri;const ux=T[q+3]-T[q],uy=T[q+4]-T[q+1],uz=T[q+5]-T[q+2],vx=T[q+6]-T[q],vy=T[q+7]-T[q+1],vz=T[q+8]-T[q+2];
      const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,L=Math.hypot(nx,ny,nz);if(L<1e-7)continue;(Math.abs(ny)/L>.6?F:S).push(T.subarray(q,q+9))}}
  c={F,S};cells.set(key,c);return c}
const near=(s,x,z,r)=>Math.hypot(s.x-x,s.z-z)<s.r+r;
function refresh(x,z){cx=x;cz=z;t=.4;
  const have=new Set();for(const m of C.chunkMeshes())if(usable(m)){have.add(m);if(!SRC.has(m)){m.updateMatrixWorld();source(m);SRC.get(m).chunk=true}}
  const A=[];for(const [o,s] of SRC){if(s.chunk&&!have.has(o)){SRC.delete(o);continue}if(near(s,x,z,NEAR))A.push(s);else if(s.d&&!near(s,x,z,KEEP))s.d=null}
  if(A.length!==active.length||A.some((s,i)=>s!==active[i])){active=A;cells.clear()}
  pend=A.filter(s=>!s.d);pend.sort((a,b)=>Math.hypot(a.x-x,a.z-z)-a.r-(Math.hypot(b.x-x,b.z-z)-b.r))}
function update(dt,ms){t-=dt;if(t<=0||Math.hypot(player.x-cx,player.z-cz)>8)refresh(player.x,player.z);
  if(!pend.length)return;const t0=performance.now();while(pend.length){build(pend.shift());if(performance.now()-t0>(ms||3))break}cells.clear()}
const ready=(x,z)=>Math.hypot(x-cx,z-cz)<NEAR-8&&!pend.some(s=>near(s,x,z,2));
// la superficie más alta que queda por debajo de lim
function top(x,z,lim,h0){let h=h0===undefined?groundRaw(x,z):h0;const F=cell(Math.floor(x/CS),Math.floor(z/CS)).F;
  for(const T of F){const ux=T[3]-T[0],uz=T[5]-T[2],vx=T[6]-T[0],vz=T[8]-T[2],D=ux*vz-uz*vx;if(D>-1e-9&&D<1e-9)continue;const px=x-T[0],pz=z-T[2],s=(px*vz-pz*vx)/D,q=(ux*pz-uz*px)/D;if(s<-1e-4||q<-1e-4||s+q>1.0001)continue;
    const y=T[1]+s*(T[4]-T[1])+q*(T[7]-T[1]);if(y>h&&y<=lim)h=y}
  return h}
// altura para poner de pie a cualquiera en (x,z); si va junto al jugador, cuenta desde donde él está parado
function standY(x,z){const b=baseY(x,z);if(!ready(x,z)||exempt(x,z))return b;const g=player.fy!==undefined&&Math.abs(x-player.fx)+Math.abs(z-player.fz)<1.2?Math.max(b,player.fy):b;return top(x,z,g+STEP+.08)}
const PX=[],PZ=[];
// saca a p (círculo de radio RAD) de las paredes que cruzan la franja entre la rodilla y la cabeza
function push(p,y){const lo=p.swim?.35:y+STEP,hi=p.swim?1.6:y+HEAD;let hit=false;const i0=Math.floor((p.x-RAD)/CS),i1=Math.floor((p.x+RAD)/CS),j0=Math.floor((p.z-RAD)/CS),j1=Math.floor((p.z+RAD)/CS);
  for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++)for(const T of cell(i,j).S){
    if(T[1]<=lo&&T[4]<=lo&&T[7]<=lo||T[1]>=hi&&T[4]>=hi&&T[7]>=hi)continue;
    if(Math.min(T[0],T[3],T[6])>p.x+RAD||Math.max(T[0],T[3],T[6])<p.x-RAD||Math.min(T[2],T[5],T[8])>p.z+RAD||Math.max(T[2],T[5],T[8])<p.z-RAD)continue;
    // vértices dentro de la franja y cortes de las aristas con sus dos bordes
    let n=0;for(let a=0;a<9;a+=3){const b=(a+3)%9,ya=T[a+1],yb=T[b+1];if(ya>=lo&&ya<=hi){PX[n]=T[a];PZ[n++]=T[a+2]}
      const A=ya<yb?lo:hi,B=ya<yb?hi:lo;for(const h of [A,B])if((ya<h)!==(yb<h)){const k=(h-ya)/(yb-ya);PX[n]=T[a]+(T[b]-T[a])*k;PZ[n++]=T[a+2]+(T[b+2]-T[a+2])*k}}
    if(!n)continue;let bd=1e9,bx=0,bz=0;
    for(let a=0;a<n;a++){const b=(a+1)%n,ex=PX[b]-PX[a],ez=PZ[b]-PZ[a],l2=ex*ex+ez*ez;let k=l2>1e-9?((p.x-PX[a])*ex+(p.z-PZ[a])*ez)/l2:0;k=k<0?0:k>1?1:k;const qx=PX[a]+ex*k,qz=PZ[a]+ez*k,d=(p.x-qx)**2+(p.z-qz)**2;if(d<bd){bd=d;bx=qx;bz=qz}}
    if(bd>=RAD*RAD||bd<1e-10)continue;const d=Math.sqrt(bd);p.x=bx+(p.x-bx)/d*RAD;p.z=bz+(p.z-bz)/d*RAD;hit=true}
  return hit}
// pone al día la altura del jugador; si llegó de otra parte (o se bajó de un vehículo) empieza desde el suelo
function settle(){const x=player.x,z=player.z;if(player.fy===undefined||Math.hypot(x-player.fx,z-player.fz)>1.5){const b=C.mar(x,z);player.fy=(b===null?baseY(x,z):Math.max(b,FLOTA))+.08;player.vyS=undefined;player.swim=false}
  // en el agua: camina por el fondo hasta que le llega al pecho y de ahí en adelante flota; nadando se puede subir a muelles, lanchas y orillas bajas
  const bed=C.mar(x,z);
  if(bed!==null){const lim=player.swim?.35:player.fy+STEP,y=ready(x,z)?top(x,z,lim,bed):bed;player.swim=y<FLOTA+(player.swim?.06:0);player.fy=player.swim?FLOTA:y;player.hondo=Math.max(0,C.NIVEL-player.fy);player.fx=x;player.fz=z;return player.fy}
  if(player.swim)player.fy=Math.max(player.fy,baseY(x,z));player.swim=false;player.hondo=0;
  player.fy=!ready(x,z)||exempt(x,z)?baseY(x,z):top(x,z,player.fy+STEP);player.fx=x;player.fz=z;return player.fy}
/* un paso a pie, en tramos cortos para no saltarse una pared delgada: sube gradas de hasta 42 cm, choca con lo más alto */
function walk(dx,dz){settle();const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.15));
  for(let k=0;k<n;k++){const ox=player.x,oz=player.z;if(C.enMundo(ox+dx/n,oz+dz/n)){player.x=ox+dx/n;player.z=oz+dz/n};C.collide(player,.4);
    if(ready(player.x,player.z)&&!exempt(player.x,player.z)){for(let q=0;q<3;q++)if(!push(player,player.fy))break;C.collide(player,.4);
      if(!C.enMundo(player.x,player.z)||top(player.x,player.z,player.fy+STEP)>baseY(player.x,player.z)+CAP){player.x=ox;player.z=oz;break}}
    settle()}}
// altura a la que se dibuja: sube y baja las gradas sin saltos, pero los pies nunca quedan más de 2 cm adentro
function drawY(dt){const y=settle();let v=player.vyS;if(v===undefined||Math.abs(v-y)>2.6)v=y;v+=(y-v)*(1-Math.exp(-dt*(y>v?22:14)));player.vyS=v=Math.max(v,y-.02);return v}
return{snapshot,update,standY,walk,drawY,top,push,ready,STEP,get stats(){return{src:SRC.size,active:active.length,pend:pend.length,tri:active.reduce((a,s)=>a+(s.d?s.d.n:0),0)}}}};
