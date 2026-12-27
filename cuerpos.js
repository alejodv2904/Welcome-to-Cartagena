/* Cuerpos de estilo animado construidos por código: esqueleto (nombres de Mixamo, pose en T), cuerpo de proporciones de dibujo animado
   (cabeza grande, piernas cortas, manos y zapatos gruesos) y ropa como piezas separadas (camiseta, camisa de botones con cuello abierto,
   saco, pantalón, pantaloneta, falda, tenis). Los brazos se modelan colgando, como están casi siempre, y se enlazan así a los huesos:
   por eso los hombros quedan limpios. Todo sale en una sola malla con huesos por cada combinación de ropa y contextura. */
window.CUERPOS=function(THREE){
'use strict';
const TAU=Math.PI*2;
const NAMES=['Hips','Spine','Spine1','Spine2','Neck','Head','HeadTop_End','LeftShoulder','LeftArm','LeftForeArm','LeftHand','RightShoulder','RightArm','RightForeArm','RightHand','LeftUpLeg','LeftLeg','LeftFoot','LeftToeBase','RightUpLeg','RightLeg','RightFoot','RightToeBase'];
const PARENT={Spine:'Hips',Spine1:'Spine',Spine2:'Spine1',Neck:'Spine2',Head:'Neck',HeadTop_End:'Head',
  LeftShoulder:'Spine2',LeftArm:'LeftShoulder',LeftForeArm:'LeftArm',LeftHand:'LeftForeArm',RightShoulder:'Spine2',RightArm:'RightShoulder',RightForeArm:'RightArm',RightHand:'RightForeArm',
  LeftUpLeg:'Hips',LeftLeg:'LeftUpLeg',LeftFoot:'LeftLeg',LeftToeBase:'LeftFoot',RightUpLeg:'Hips',RightLeg:'RightUpLeg',RightFoot:'RightLeg',RightToeBase:'RightFoot'};
const IDX={};NAMES.forEach((n,i)=>IDX[n]=i);
// pose en T, en metros (x+ = izquierda del personaje); la mujer sale de escalar al hombre
const MALE={Hips:[0,.93,0],Spine:[0,1.0,.005],Spine1:[0,1.09,.01],Spine2:[0,1.19,.008],Neck:[0,1.345,-.012],Head:[0,1.41,-.008],HeadTop_End:[0,1.755,-.008],
  LeftShoulder:[.05,1.264,-.005],LeftArm:[.174,1.264,-.005],LeftForeArm:[.413,1.264,-.005],LeftHand:[.631,1.264,-.005],
  LeftUpLeg:[.104,.87,0],LeftLeg:[.117,.47,.004],LeftFoot:[.13,.095,-.012],LeftToeBase:[.134,.04,.13]};
const SC={m:{x:1,y:1,z:1,r:1},f:{x:.86,y:.945,z:.94,r:.84}};
const HIP={m:.93,f:.93*.945};
// línea de los ojos y tamaño de la cabeza en cada cuerpo
const EYE={m:{y:1.566,z:.008,s:1.05},f:{y:1.478,z:.004,s:.98}};
function restPos(kind){const k=SC[kind],o={};for(const n in MALE){const p=MALE[n];o[n]=[p[0]*k.x,p[1]*k.y,p[2]*k.z];if(n.startsWith('Left'))o['Right'+n.slice(4)]=[-p[0]*k.x,p[1]*k.y,p[2]*k.z]}return o}
/* ---------- esqueleto: huesos nuevos para cada persona (sin rotación: pose en T); los brazos se enlazan girados hacia abajo ---------- */
const HANG=1.17; // ángulo de los brazos en la malla (casi colgando)
function makeRig(kind){const P=restPos(kind),bones={};
  for(const n of NAMES){const b=new THREE.Bone();b.name=n;bones[n]=b}
  for(const n of NAMES){const par=PARENT[n];const p=P[n];if(par){const q=P[par];bones[n].position.set(p[0]-q[0],p[1]-q[1],p[2]-q[2]);bones[par].add(bones[n])}else bones[n].position.set(p[0],p[1],p[2])}
  const root=new THREE.Group();root.add(bones.Hips);
  bones.LeftArm.rotation.z=-HANG;bones.RightArm.rotation.z=HANG;root.updateMatrixWorld(true);
  const list=NAMES.map(n=>bones[n]);const inv=list.map(b=>new THREE.Matrix4().copy(b.matrixWorld).invert());
  bones.LeftArm.rotation.z=0;bones.RightArm.rotation.z=0;root.updateMatrixWorld(true);
  return{root,bones,list,inv}}
/* ---------- constructor de superficies con anillos ---------- */
const smooth=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
const mix=(a,b,t)=>a+(b-a)*t;
function curve(T,k,x){const n=T.length;if(x<=T[0][0])return T[0][k];if(x>=T[n-1][0])return T[n-1][k];let i=1;while(T[i][0]<x)i++;
  const a=T[i-1],b=T[i],h=b[0]-a[0],t=(x-a[0])/h;const sl=(b[k]-a[k])/h,m=j=>j<=0||j>=n-1?sl:(T[j+1][k]-T[j-1][k])/(T[j+1][0]-T[j-1][0]);
  const m0=m(i-1)*h,m1=m(i)*h,t2=t*t,t3=t2*t;return(2*t3-3*t2+1)*a[k]+(t3-2*t2+t)*m0+(-2*t3+3*t2)*b[k]+(t3-t2)*m1}
// pesos 1D: bones de menor a mayor coordenada, bounds = coordenadas de las articulaciones, s = ancho de la mezcla
function chainW(bones,bounds,s){return t=>{const out=[];for(let i=0;i<bones.length;i++){const lo=i===0?1:smooth(bounds[i-1]-s,bounds[i-1]+s,t),hi=i===bones.length-1?0:smooth(bounds[i]-s,bounds[i]+s,t);const w=lo-hi;if(w>.001)out.push([IDX[bones[i]],w])}return out}}
function Acc(){return{P:[],UV:[],C:[],PT:[],AL:[],SI:[],SW:[],I:[],weld:[]}}
function pushVert(A,p,u,v,tint,part,al,w){A.P.push(p[0],p[1],p[2]);A.UV.push(u,v);const c=tint===undefined?1:tint;if(c.length)A.C.push(c[0],c[1],c[2]);else A.C.push(c,c,c);A.PT.push(part);A.AL.push(al||0);
  w=w.slice().sort((a,b)=>b[1]-a[1]).slice(0,4);let s=0;for(const q of w)s+=q[1];const si=[0,0,0,0],sw=[0,0,0,0];w.forEach((q,i)=>{si[i]=q[0];sw[i]=q[1]/s});A.SI.push(...si);A.SW.push(...sw)}
/* rings: lista de anillos de n puntos [x,y,z]; o: part, w(p,j,i)->pesos, tint(p,j,i), al(j), closed (por defecto sí), capA/capB (tapas), u (ancho de la tela en metros) */
function loft(A,rings,o){const n=rings[0].length,closed=o.closed!==false,W=closed?n+1:n,base=A.P.length/3;let dist=0;const cen=rings.map(r=>{const c=[0,0,0];for(const p of r)for(let k=0;k<3;k++)c[k]+=p[k]/n;return c});
  const big=rings[Math.floor(rings.length/2)],tile=o.part===2?6:7;let per=0;for(let i=0;i<n;i++){const a=big[i],b=big[(i+1)%n];per+=Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])}per=Math.max(1,Math.round(per*tile))/tile; // vueltas enteras de la tela: sin costura
  rings.forEach((r,j)=>{if(j){const a=cen[j-1],b=cen[j];dist+=Math.max(Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]),.0001)}
    for(let i=0;i<W;i++){const p=r[i%n];pushVert(A,p,i/n*per,o.v?o.v(p):dist,o.tint?o.tint(p,j,i%n):1,o.part,o.al?o.al(j):0,o.w(p,j,i%n))}if(closed)A.weld.push([base+j*W,base+j*W+n])});
  // orientación: se compara la normal con la dirección que sale del centro del anillo
  let s=0;const at=q=>[A.P[q*3],A.P[q*3+1],A.P[q*3+2]];for(let j=0;j<rings.length-1;j++)for(let i=0;i<W-1;i++){const q=base+j*W+i,a=at(q),b=at(q+1),c=at(q+W);const e=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],f=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];const m=o.axis||cen[j];
    s+=(e[1]*f[2]-e[2]*f[1])*(a[0]-m[0])+(e[2]*f[0]-e[0]*f[2])*(a[1]-m[1])+(e[0]*f[1]-e[1]*f[0])*(a[2]-m[2])}
  const fl=(s<0)!==!!o.inside;for(let j=0;j<rings.length-1;j++)for(let i=0;i<W-1;i++){const a=base+j*W+i,b=a+1,c=a+W,d=c+1;if(fl)A.I.push(a,c,b,b,c,d);else A.I.push(a,b,c,b,d,c)}
  const cap=(j,end)=>{const ci=A.P.length/3,r=rings[j];const t=o.tint?o.tint(cen[j],j,0):1;pushVert(A,cen[j],0,0,t,o.part,0,o.w(cen[j],j,0));for(let i=0;i<n;i++)pushVert(A,r[i],r[i][0],r[i][2],t,o.part,0,o.w(r[i],j,i));
    for(let i=0;i<n;i++){const a=ci+1+i,b=ci+1+(i+1)%n;(end!==fl)?A.I.push(ci,a,b):A.I.push(ci,b,a)}};
  if(o.capA)cap(0,false);if(o.capB)cap(rings.length-1,true)}
// anillo ovalado: horizontal (y fijo) o alrededor del eje x (brazo) o z (pie). sq = qué tan cuadrado
const sp=(v,p)=>Math.sign(v)*Math.pow(Math.abs(v),p);
function ringY(n,cx,y,cz,a,b,p){const o=[];p=p||1;for(let i=0;i<n;i++){const t=i/n*TAU;o.push([cx+sp(Math.sin(t),p)*a,y,cz-sp(Math.cos(t),p)*b])}return o} // empieza atrás: la costura queda en la espalda
function ringX(n,x,cy,cz,a,b){const o=[];for(let i=0;i<n;i++){const t=i/n*TAU;o.push([x,cy-Math.cos(t)*a,cz+Math.sin(t)*b])}return o}
function ringZ(n,cx,cy,z,a,b,p){const o=[];p=p||1;for(let i=0;i<n;i++){const t=i/n*TAU;o.push([cx+sp(Math.sin(t),p)*a,cy-sp(Math.cos(t),p)*b,z])}return o}
function ell(A,c,r,part,tint,w,seg){seg=seg||[10,7];const rings=[];for(let j=0;j<=seg[1];j++){const ph=.02+j/seg[1]*(Math.PI-.04);rings.push(ringY(seg[0],c[0],c[1]+Math.cos(ph)*r[1],c[2],Math.sin(ph)*r[0],Math.sin(ph)*r[2]))}loft(A,rings,{part,tint:()=>tint===undefined?1:tint,w:()=>w})}
// gira hacia abajo lo que se armó en pose T a partir del vértice i0
function hang(A,i0,sd,sx,sy){const c=Math.cos(HANG),s=Math.sin(HANG);for(let i=i0;i<A.P.length/3;i++){const x=A.P[i*3]*sd-sx,y=A.P[i*3+1]-sy;A.P[i*3]=sd*(sx+x*c+y*s);A.P[i*3+1]=sy-x*s+y*c}}
function toGeo(A,kind){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(A.P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(A.UV,2));g.setAttribute('color',new THREE.Float32BufferAttribute(A.C,3));
  g.setAttribute('aPart',new THREE.Float32BufferAttribute(A.PT,1));g.setAttribute('aL',new THREE.Float32BufferAttribute(A.AL,1));g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(A.SI,4));g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(A.SW,4));g.setIndex(A.I);g.computeVertexNormals();
  const n=g.attributes.normal.array;for(const [a,b] of A.weld){let l=0;const v=[0,1,2].map(k=>{const q=n[a*3+k]+n[b*3+k];l+=q*q;return q});l=Math.sqrt(l)||1;for(let k=0;k<3;k++)n[a*3+k]=n[b*3+k]=v[k]/l}
  // hombros: manga y torso comparten la misma normal redonda donde se juntan, así se ven como una sola tela
  if(kind){const k=SC[kind],p=A.P;for(let i=0;i<p.length/3;i++){const q=A.PT[i];if(q!==PART.top&&q!==PART.skin)continue;const x=Math.abs(p[i*3])/k.x,y=p[i*3+1]/k.y,z=p[i*3+2];const w=smooth(.12,.165,x)*smooth(.3,.24,x)*smooth(1.13,1.24,y)*smooth(1.4,1.36,y)*.92;if(w<=0)continue;
    const v=[Math.sign(p[i*3])*(x-.125)*.9,(y-1.2)*.95,(z+.003)*1.35],l=Math.hypot(...v)||1;let s=0;for(let c=0;c<3;c++){v[c]=n[i*3+c]*(1-w)+v[c]/l*w;s+=v[c]*v[c]}s=Math.sqrt(s)||1;for(let c=0;c<3;c++)n[i*3+c]=v[c]/s}}
  g.computeBoundingSphere();g.boundingSphere.radius*=1.7;return g}
// partes de color: 0 piel, 1 camiseta/saco, 2 pantalón, 3 zapatos, 4 sombrero, 5 pelo/cejas, 6 blanco fijo, 7 barba, 8 camisa (debajo del saco), 9 cinturón
const PART={skin:0,top:1,bottom:2,shoes:3,hat:4,hair:5,eyes:6,beard:7,shirt:8,belt:9};
/* ---------- medidas del cuerpo: delgado → grueso (g de 0 a 1) ---------- */
// [y, medio ancho, medio fondo, centro z] de abajo hacia arriba
const TM0=[[.76,.12,.085,0],[.85,.158,.112,-.004],[.95,.15,.106,0],[1.03,.144,.102,.006],[1.12,.156,.108,.01],[1.2,.174,.114,.01],[1.26,.182,.109,.004],[1.3,.18,.099,-.002],[1.332,.16,.088,-.01],[1.358,.118,.083,-.012],[1.378,.09,.08,-.013],[1.4,.079,.077,-.014]];
const TM1=[[.76,.14,.1,0],[.85,.184,.136,.0],[.95,.197,.153,.012],[1.03,.2,.158,.018],[1.12,.199,.15,.016],[1.2,.199,.138,.01],[1.26,.202,.123,.003],[1.3,.197,.108,-.003],[1.332,.172,.093,-.01],[1.358,.125,.085,-.012],[1.378,.093,.082,-.013],[1.4,.08,.078,-.014]];
const TF0=[[.76,.13,.095,-.004],[.85,.176,.122,-.01],[.93,.164,.112,-.006],[1.02,.128,.092,.002],[1.1,.13,.098,.01],[1.19,.146,.124,.022],[1.25,.157,.112,.012],[1.3,.153,.092,.002],[1.33,.132,.082,-.005],[1.352,.1,.077,-.009],[1.378,.072,.068,-.013],[1.4,.064,.064,-.014]];
const TF1=[[.76,.15,.11,-.004],[.85,.205,.152,-.006],[.93,.198,.148,.004],[1.02,.176,.136,.014],[1.1,.166,.13,.018],[1.19,.168,.146,.026],[1.25,.169,.126,.012],[1.3,.163,.098,.002],[1.33,.139,.087,-.005],[1.352,.105,.08,-.009],[1.378,.074,.07,-.013],[1.4,.065,.065,-.014]];
function torsoR(kind,g,y){const k=SC[kind].y,a=kind==='m'?TM0:TF0,b=kind==='m'?TM1:TF1,q=y/k;return[1,2,3].map(i=>mix(curve(a,i,q),curve(b,i,q),g))}
const LEG=[[.095,.05,.054],[.2,.054,.058],[.32,.066,.07],[.47,.07,.074],[.62,.078,.084],[.78,.086,.096],[.9,.087,.098]]; // de abajo hacia arriba
const ARM=[[-.046,.01],[-.042,.024],[-.03,.042],[-.014,.055],[.004,.0615],[.06,.063],[.13,.061],[.2,.055],[.245,.053],[.3,.055],[.36,.05],[.42,.041],[.47,.036]]; // distancia desde el hombro
const legR=(kind,g,y)=>{const k=SC[kind];const q=y/k.y;return[1,2].map(i=>curve(LEG,i,q)*(kind==='f'?.98:1)*(1+.12*g))};
const legX=(kind,y)=>curve([[.095,.13],[.47,.117],[.87,.104]],1,y/SC[kind].y)*SC[kind].x*(kind==='f'?1.04:1);
const armR=(kind,g,d)=>curve(ARM,1,d/SC[kind].x)*(kind==='f'?.83:1)*(1+.14*g);
/* ---------- pesos por zona ---------- */
function weights(kind){const k=SC[kind],r=restPos(kind);
  return{torso:chainW(['Hips','Spine','Spine1','Spine2'],[.985*k.y,1.075*k.y,1.17*k.y],.05),neck:chainW(['Spine2','Neck','Head'],[1.335*k.y,1.4*k.y],.035),
    leg:s=>chainW(['Foot','Leg','UpLeg'].map(n=>s+n),[.12*k.y,.47*k.y],.05),arm:s=>chainW([s+'Arm',s+'ForeArm',s+'Hand'],[r.LeftForeArm[0]-r.LeftArm[0],r.LeftHand[0]-r.LeftArm[0]],.035),
    foot:s=>[[IDX[s+'Foot'],1]],hand:s=>[[IDX[s+'Hand'],1]]}}
/* ---------- cuerpo: solo se arma la piel que se ve ---------- */
function bodyParts(A,kind,g,o){const k=SC[kind],W=weights(kind),N=o.hi?24:16;const SK=PART.skin,r=restPos(kind);
  // torso (debajo de la ropa solo la parte alta, que se ve por el cuello abierto)
  {const y0=o.top?1.1:.76,ys=[];for(let y=y0;y<1.4;y+=.035)ys.push(y);ys.push(1.4);loft(A,ys.map(y=>{const t=torsoR(kind,g,y*k.y);return ringY(N,0,y*k.y,t[2],t[0],t[1],.92)}),{part:SK,w:p=>W.torso(p[1]),capA:true,tint:p=>1-.12*smooth(1.25*k.y,1.36*k.y,p[1])})}
  // cuello
  {const nr=kind==='m'?mix(.073,.079,g):.058;loft(A,[[1.33,1.12,-.012],[1.37,1.02,-.014],[1.41,.98,-.016],[1.46,.98,-.018],[1.5,.9,-.016]].map(q=>ringY(N,0,q[0]*k.y,q[2],nr*q[1],nr*q[1],1)),{part:SK,w:p=>W.neck(p[1]),tint:(p,j)=>[.9,.8,.7,.7,.7][Math.min(4,j)]})}
  for(const sd of [1,-1]){const s=sd>0?'Left':'Right',sx=r.LeftArm[0],sy=r.LeftArm[1],sz=r.LeftArm[2],wa=W.arm(s),wl=W.leg(s);
    if(o.bottom!=='long'){const ys=[.08,.12,.2,.29,.38,.43,.47,.51,.58,.68,.78,.88];loft(A,ys.map(y=>{const q=legR(kind,g,y*k.y);return ringY(12,sd*legX(kind,y*k.y),y*k.y,.002-.012*smooth(.5,.1,y),q[0],q[1])}),{part:SK,w:p=>wl(p[1]),capB:true,al:()=>-1})}
    const i0=A.P.length/3;const L=.47*k.x,from=o.sleeve===0?.36*k.x:o.sleeve===1?.05*k.x:-.075*k.x;const ds=ARM.map(q=>q[0]*k.x).filter(d=>d>=from);if(ds.length<2)ds.unshift(from);if(from>0)ds.unshift(from);for(const e of [.225,.262])if(e*k.x>from)ds.push(e*k.x);ds.sort((a,b)=>a-b);
    loft(A,ds.map(d=>{const q=armR(kind,g,d);const fl=d/k.x>.38?.88:1;return ringX(o.hi?18:12,sd*(sx+d),sy,sz,q*fl,q*(2-fl))}),{part:SK,w:p=>wa(Math.abs(p[0])-sx),capA:true});
    // mano gruesa: palma, cuatro dedos un poco recogidos y pulgar
    const hs=(kind==='m'?1:.84)*(1+.05*g),hx=sx+.455*k.x,hw=W.hand(s),at=(d,y,z)=>[sd*(hx+d*hs),sy+y*hs,sz+z*hs];
    loft(A,[[0,.036,.036,0],[.025,.031,.042,.002],[.055,.026,.05,.003],[.085,.024,.051,.002],[.1,.018,.046,0]].map(q=>{const c=at(q[0],0,q[3]);return ringX(o.hi?14:10,c[0],c[1],c[2],q[1]*hs,q[2]*hs)}),{part:SK,w:()=>hw,capB:true});
    [[.037,.066,.0133],[.0125,.076,.0139],[-.0125,.07,.0134],[-.036,.055,.0118]].forEach(q=>{const [z,len,rad]=q;const pts=[[.085,0],[.085+len*.4,-.004],[.085+len*.78,-.017],[.085+len*.97,-.026],[.085+len*1.02,-.029]];
      loft(A,pts.map((t,j)=>{const c=at(t[0],t[1],z);const rr=rad*hs*[1.04,1,.94,.7,.25][j];return ringX(o.hi?8:6,c[0],c[1],c[2],rr,rr)}),{part:SK,w:()=>hw,capB:true})});
    {const th=[[.018,-.004,.028,.017],[.042,-.009,.05,.0172],[.07,-.013,.063,.0152],[.09,-.016,.067,.0108],[.097,-.017,.068,.003]];loft(A,th.map(t=>{const c=at(t[0],t[1],t[2]);return ringX(o.hi?8:6,c[0],c[1],c[2],t[3]*hs,t[3]*hs)}),{part:SK,w:()=>hw,capB:true})}
    hang(A,i0,sd,sx,sy)}
  return A}
/* ---------- ropa ---------- */
const legW=(W,kind)=>{const k=SC[kind];return p=>{const base=W.torso(p[1]),q=smooth(.96*k.y,.8*k.y,p[1])*.88;if(q<.01)return base;const l=smooth(-.06,.06,p[0]);return base.map(b=>[b[0],b[1]*(1-q)]).concat([[IDX.LeftUpLeg,q*l],[IDX.RightUpLeg,q*(1-l)]])}};
function garments(A,kind,g,o){const k=SC[kind],W=weights(kind),r=restPos(kind),N=o.hi?36:22;const f=kind==='f';
  if(o.top){const jacket=o.top==='jacket',shirt=o.top==='shirt',tuck=o.tuck,sl=o.sleeve;const lo=jacket?.03:shirt?.018:f?.011:.015;const hem=tuck?.95:jacket?.8:shirt?.768:f?.87:.82;
    const tr=y=>{const t=torsoR(kind,g,y*k.y);let e=lo+(tuck?-.004*smooth(1.1,.98,y):(f&&!jacket?.004:.012)*smooth(1.08,.9,y));e+=.0*y;
      // la tela no se mete en la cintura: cae recta desde el pecho o la barriga
      let a=t[0]+e,b=t[1]+e;if(!f&&!tuck){const c=torsoR(kind,g,1.12*k.y);if(y<1.12){a=Math.max(a,c[0]+lo*.9);b=Math.max(b,c[1]+lo*.7)}}
      if(!tuck&&y<1){const q=smooth(1,.86,y),l=legR(kind,g,.8*k.y);a=Math.max(a,mix(a,legX(kind,.8*k.y)+l[0]+.02+lo*.75,q));b=Math.max(b,mix(b,l[1]+.018+lo*.7,q))}
      const u=smooth(1.33,1.395,y);a=mix(a,t[0]+.008,u);b=mix(b,t[1]+.008,u);return[a,b,t[2]]};
    const topY=shirt||jacket||o.collar?1.375:1.386;const ys=[];const M=o.hi?22:13;for(let i=0;i<=M;i++)ys.push(hem+(topY-hem)*i/M);for(const y of [1.33,1.355])ys.push(y);ys.sort((a,b)=>a-b);
    // ruedo de la camisa: más largo adelante y atrás, más corto a los lados
    const curveHem=shirt&&!tuck?.03:0;
    const ring=(y,d)=>{const t=tr(y);const R=ringY(N,0,y*k.y,t[2],t[0]+(d||0),t[1]+(d||0),.9);const q=smooth(hem+.34,hem,y);return R.map(p=>{const side=Math.pow(Math.abs(p[0])/(t[0]||1),2.2);const wv=q>0&&!tuck?.0028*q*Math.sin(Math.atan2(p[0],p[2])*7+1):0;return[p[0]*(1+wv*4),p[1]+curveHem*q*side*k.y,p[2]*(1+wv*4)]})};
    const wt=legW(W,kind);loft(A,ys.map(y=>ring(y)),{part:PART.top,w:tuck?p=>W.torso(p[1]):wt,v:p=>p[1]});
    if(!tuck)loft(A,[ring(hem),ring(hem,-.008),ring(hem+.03,-.01)],{part:PART.top,w:wt,tint:(p,j)=>j?.6:1,inside:false});
    // mangas: nacen redondas en el hombro
    if(sl<2)for(const sd of [1,-1]){const s=sd>0?'Left':'Right',wa=W.arm(s),sx=r.LeftArm[0],sy=r.LeftArm[1],sz=r.LeftArm[2],i0=A.P.length/3;const cut=(sl===1?(shirt?.205:.185):.45)*k.x,fl=(jacket?.02:shirt?.015:f?.01:.013);
      const ds=[-.046,-.042,-.032,-.016,.004,.04,.08,.12,.16].map(d=>d*k.x).filter(d=>d<cut-.01);if(sl===0)for(const d of [.2,.23,.262,.3,.36,.41])ds.push(d*k.x);ds.push(cut);const nA=o.hi?22:14;
      const rad=d=>{const e=Math.max(.0,armR(kind,g,Math.max(-.046*k.x,d))),t=d/cut;return e+fl*mix(.05,1,smooth(-.03*k.x,.1*k.x,d))+(sl===1?.017*Math.max(0,t):t>.9&&!jacket?.002:.004)};
      const R=(d,e)=>{const q=Math.max(.008,rad(d)+(e||0));return ringX(nA,sd*(sx+d),sy,sz,q,q*1.05)};
      loft(A,ds.map(d=>R(d)),{part:PART.top,w:p=>wa(Math.abs(p[0])-sx),al:j=>1+Math.max(0,ds[j])/cut,capA:true});
      if(shirt&&sl===1)loft(A,[R(cut-.03),R(cut-.028,.0035),R(cut,.0035)],{part:PART.top,w:p=>wa(Math.abs(p[0])-sx),al:()=>2}); // dobladillo
      const e0=shirt&&sl===1?.0035:0;loft(A,[R(cut,e0),R(cut,e0-.009),R(cut-.035,e0-.01)],{part:PART.top,w:p=>wa(Math.abs(p[0])-sx),al:()=>2,tint:(p,j)=>j?.55:1});
      if(jacket&&sl===0)loft(A,[R(cut-.02,-.006),R(cut+.016,-.008)],{part:PART.shirt,w:p=>wa(Math.abs(p[0])-sx)});
      hang(A,i0,sd,sx,sy)}
    // cuello de camisa: abierto adelante, doblado hacia afuera y con puntas
    const nk=(kind==='m'?mix(.073,.079,g):.058);
    if(shirt||jacket||o.collar){const n=o.hi?30:18,part=jacket?PART.shirt:PART.top;const row=(fn,op)=>{const open=op===undefined?(jacket?.12:.46):op;const R=[];for(let i=0;i<=n;i++){const q=i/n,a=open+(TAU-2*open)*q,fr=.5+.5*Math.cos(a);/* 1 adelante, 0 atrás */const e=fn(fr);const x=Math.sin(a)*e[0],y=e[1];let z=-.014+Math.cos(a)*e[0]*(1+.1*fr);if(e[2]&&fr>.5){const t=tr(y),u=Math.min(1,Math.abs(x)/t[0]);z=Math.max(z,t[2]+t[1]*Math.pow(1-Math.pow(u,2.2),.46)+e[2]*smooth(.5,.7,fr))}R.push([x,y*k.y,z])}return R};
      const pt=smooth;loft(A,[row(fr=>[nk+.012,1.355-.02*fr]),row(fr=>[nk+.008,1.4-.012*fr]),row(fr=>[nk+.011,1.42-.032*fr]),row(fr=>[nk+.018,1.418-.034*fr]),row(fr=>[nk+.032+.012*fr,1.39-.036*fr,.012],jacket?.12:.62),row(fr=>[nk+.0455+.034*pt(.5,.9,fr),1.357-.05*fr-.041*pt(.72,.87,fr),.0135],jacket?.29:.96),row(fr=>[nk+.05+.034*pt(.5,.9,fr),1.353-.05*fr-.045*pt(.72,.87,fr),.013],jacket?.3:1.02),row(fr=>[nk+.0505+.034*pt(.5,.9,fr),1.349-.05*fr-.046*pt(.72,.87,fr),.0105],jacket?.3:1.02)],{part,closed:false,axis:[0,1.36*k.y,-.014],w:p=>W.torso(p[1]),tint:(p,j,i)=>(j<1?.7:j>6?.35:j>5?.6:1.05)*(j>3&&(i===0||i===n)?.6:1)})}
    else if(o.neck==='crew'){loft(A,[[1.368,.024],[1.384,.0165],[1.392,.011],[1.388,.005],[1.37,.004]].map(q=>ringY(o.hi?26:16,0,q[0]*k.y,-.013,nk+q[1],nk+q[1])),{part:PART.top,w:p=>W.torso(p[1]),tint:(p,j)=>j>2?.7:.94})}
    // botones y tapeta
    if((shirt||jacket)&&o.buttons){const y1=jacket?1.02:tuck?1.24:1.255,y0=jacket?.93:tuck?1.0:.85,st=jacket?.09:.078;for(let y=y1;y>=y0-.001;y-=st){const t=tr(y);ell(A,[jacket?.012:0,y*k.y,t[2]+t[1]+.0015+(jacket?0:.001)],[.0078,.0078,.0034],PART.eyes,jacket?.16:.96,wt([0,y*k.y,0]),o.hi?[10,5]:[7,3])}}}
  /* pantalón / pantaloneta */
  if(o.bottom==='long'||o.bottom==='shorts'){const short=o.bottom==='shorts',cu=o.tuck?.004:0;const waist=.985;
    // cadera redondeada por debajo, para que no asome entre las piernas al caminar
    const wt=p=>W.torso(p[1]);loft(A,[[.775,.2],[.782,.42],[.8,.64],[.83,.84],[.87,.97],[.92,1],[.96,1],[waist,1]].map(q=>{const t=torsoR(kind,g,Math.max(.8,q[0])*k.y);return ringY(N,0,q[0]*k.y,t[2],(t[0]+.012+cu)*q[1],(t[1]+.012+cu)*q[1],.92)}),{part:PART.bottom,w:wt,capA:true,v:p=>p[1]});
    for(const sd of [1,-1]){const s=sd>0?'Left':'Right',wl=W.leg(s);const yE=short?.53:.092;const ys=[.905,.87,.82,.76,.69,.62,.56,.52,.47,.42,.36,.29,.23,.19,.165,.145,.125,.108].filter(y=>y>yE+.012);ys.push(yE);
      const nl=o.hi?22:14,R=(y,e)=>{const q=legR(kind,g,Math.max(.12,y)*k.y);const low=short?0:smooth(.5,.12,y);let ex=.013+(short?.022*smooth(.85,.55,y):.022*low+(f?-.004:0))+(e||0);
        // arrugas donde la bota cae sobre el tenis
        const fold=short?0:smooth(.26,.17,y)*smooth(.095,.115,y);const cz=.002-.012*smooth(.5,.1,y);const c=ringY(nl,sd*legX(kind,y*k.y),y*k.y,cz,q[0]+ex,q[1]+ex,.95);if(!fold)return c;return c.map((p,i)=>{const a=i/nl*TAU,w=fold*.0065*Math.sin(y*190+Math.sin(a+sd)*1.6);const dx=p[0]-sd*legX(kind,y*k.y),dz=p[2]-cz,l=Math.hypot(dx,dz)||1;return[p[0]+dx/l*w,p[1],p[2]+dz/l*w]})};
      loft(A,ys.map(y=>R(y)),{part:PART.bottom,w:p=>wl(p[1]),v:p=>p[1]});loft(A,[R(yE),R(yE,-.01),R(yE+.03,-.012)],{part:PART.bottom,w:p=>wl(p[1]),tint:(p,j)=>j?.5:1})}
    if(o.belt){const t=torsoR(kind,g,.965*k.y);const b=[.945,.948,.984,.987].map((y,j)=>{const e=(j===0||j===3)?.014:.021;return ringY(N,0,y*k.y,t[2],t[0]+e,t[1]+e,.92)});loft(A,b,{part:PART.belt,w:wt});ell(A,[0,.966*k.y,t[2]+t[1]+.024],[.022,.017,.005],PART.belt,[2.4,2.3,2.1],W.torso(.966*k.y),[8,5])}}
  // falda: sigue a las piernas (cada lado se mueve con su muslo) sin partirse
  if(o.bottom==='skirt-long'||o.bottom==='skirt-short'){const long=o.bottom==='skirt-long',yw=1.0,yh=long?.14:.52,M=long?11:8,ki=long?.55:.8,n=o.hi?32:24;const rg=(t,e)=>{const y=yw+(yh-yw)*t,q=torsoR(kind,g,Math.max(y,.86)*k.y);const u=smooth(.12,1,t),ra=mix(q[0]+.015,(long?.29:.25)*k.x*1.12,u*u*.55+u*.45),rb=mix(q[1]+.015,(long?.25:.215),u*u*.55+u*.45);return ringY(n,0,y*k.y,q[2]*(1-u),ra+(e||0),rb+(e||0)).map((p,i)=>{const w=1+.05*u*Math.sin(i/n*TAU*8);return[p[0]*w,p[1],p[2]*w]})};
    const wv=p=>{const h=Math.min(1,Math.max(0,(.92*k.y-p[1])/(.45*k.y)))*ki,wl=smooth(-.1,.1,p[0]);const base=W.torso(Math.max(p[1],.9*k.y)).map(q=>[q[0],q[1]*(1-h)]);if(h>.001)base.push([IDX.LeftUpLeg,h*wl],[IDX.RightUpLeg,h*(1-wl)]);return base};
    const rs=[];for(let i=0;i<=M;i++)rs.push(rg(i/M));loft(A,rs,{part:PART.bottom,w:wv,v:p=>p[1]});loft(A,[rg(1),rg(1,-.01),rg(.95,-.012)],{part:PART.bottom,w:wv,tint:(p,j)=>j?.5:1})}
  /* tenis gruesos: se arman por capas horizontales con la forma de la huella, así la puntera y el talón quedan redondos */
  for(const sd of [1,-1]){const s=sd>0?'Left':'Right',w=W.foot(s),cx=sd*.131*k.x*(f?1.04:1),q=(f?.86:1),n=o.hi?32:18;
    const foot=(y,z0,z1,wf,e)=>{const R=[],m=(z0+z1)/2,h=(z1-z0)/2;for(let i=0;i<n;i++){const t=i/n*TAU,z=m-sp(Math.cos(t),.82)*h,u=(z+.115)/.335;const hw=(.0525+.0125*smooth(.3,.72,u)-.004*smooth(.85,1,u))*wf+(e||0);R.push([cx+(sp(Math.sin(t),.78)*hw+sd*.014*smooth(.1,1,u))*q,y*q,z*q])}return R};
    const L={part:PART.shoes,w:()=>w};
    loft(A,[[.0,.94,.006],[.004,1.0,0],[.016,1.02,0],[.031,1.02,0],[.0345,.985,.003]].map(z=>foot(z[0],-.118+z[2],.224-z[2],z[1])),Object.assign({capA:true,tint:(p,j)=>j===4?.62:.95},L));
    loft(A,[[.033,-.113,.218,.975],[.045,-.115,.219,.99],[.058,-.115,.212,.975],[.069,-.114,.196,.94],[.078,-.112,.17,.9],[.086,-.11,.138,.86],[.093,-.1,.106,.82],[.1,-.09,.078,.78],[.108,-.082,.056,.74],[.114,-.078,.042,.7],[.116,-.073,.034,.66],[.106,-.068,.026,.58]].map(z=>foot(...z)),Object.assign({tint:(p,j)=>j===0?.62:j>10?.5:1},L));
    // lengüeta y cordones
    loft(A,[[.09,.05,.1],[.115,.03,.07],[.135,.02,.045],[.138,.022,.04]].map(z=>ringY(12,cx+sd*.002,z[0]*q,(z[1]+z[2])/2*q,.03*q,(z[2]-z[1])/2*q,.8)),Object.assign({capB:true,tint:()=>.97},L));
    if(o.laces)for(let i=0;i<5;i++){const z=.05+i*.0195,h=.1165-.0072*i-.0008*i*i;loft(A,[-1,-.65,0,.65,1].map(t=>ringX(6,cx+sd*.004+t*.031*q,(h-.013*t*t)*q,z*q+.0035*t*(i%2?1:-1),.0044,.0052)),Object.assign({tint:()=>.86,capA:true,capB:true},L))}}
  return A}
/* ---------- construcción de la malla para una combinación de ropa ---------- */
function build(kind,g,o){const A=Acc();bodyParts(A,kind,g,o);garments(A,kind,g,o);return toGeo(A,kind)}
// chaleco reflectivo (malla aparte, rígida): u da dos vueltas para que el letrero salga adelante y atrás; medidas respecto a Spine2
function vestGeo(kind,g){const k=SC[kind],n=28,P=[],U=[],I=[],ys=[.97,1.0,1.04,1.07,1.1,1.16,1.22,1.27,1.31];ys.forEach((y,j)=>{for(let i=0;i<=n;i++){const t=torsoR(kind,g,y*k.y),c=torsoR(kind,g,1.12*k.y),a=Math.max(t[0],y<1.12?c[0]:0)+.05,b=Math.max(t[1],y<1.12?c[1]:0)+.046,th=i/n*TAU;P.push(Math.sin(th)*a,(y-1.19)*k.y,t[2]-Math.cos(th)*b);U.push(-i/n*2+.5,j/(ys.length-1))}});
  for(let j=0;j<ys.length-1;j++)for(let i=0;i<n;i++){const a=j*(n+1)+i,b=a+1,c=a+n+1,d=c+1;I.push(a,c,b,b,c,d)}const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(P,3));G.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));G.setIndex(I);G.computeVertexNormals();
  let s=0;const nn=G.attributes.normal;for(let i=0;i<nn.count;i++)s+=nn.getX(i)*P[i*3]+nn.getZ(i)*P[i*3+2];if(s<0){for(let i=0;i<I.length;i+=3){const q=I[i];I[i]=I[i+1];I[i+1]=q}G.setIndex(I);G.computeVertexNormals()}return G}
return{makeRig,build,vestGeo,torsoR,armR,NAMES,IDX,PART,restPos,SC,HIP,EYE}};
