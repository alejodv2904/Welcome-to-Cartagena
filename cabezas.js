/* Cabezas de estilo animado (como de película 3D) hechas por código: cara lisa con ojos grandes, nariz, labios y orejas esculpidos,
   cejas, barba y desvanecido pintados con borde suave, y el pelo como volumen aparte (rizos, corto, copete, afro, melena, moño, cola).
   Medidas en metros con el origen en la línea de los ojos: mentón en -.185, coronilla en +.178, frente hacia +z. */
window.CABEZAS=function(THREE){
'use strict';
const TAU=Math.PI*2,PI=Math.PI;
const smooth=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
const G=(d,s)=>Math.exp(-d*d/(2*s*s));
const mix=(a,b,t)=>a+(b-a)*t;
let seed=11;const R=()=>{seed=(seed*1664525+1013904223)%4294967296;return seed/4294967296};
// curva suave por los puntos [x, v1, v2...]
function curve(T,k,x){const n=T.length;if(x<=T[0][0])return T[0][k];if(x>=T[n-1][0])return T[n-1][k];let i=1;while(T[i][0]<x)i++;
  const a=T[i-1],b=T[i],h=b[0]-a[0],t=(x-a[0])/h;const sl=(b[k]-a[k])/h,m=j=>j<=0||j>=n-1?sl:(T[j+1][k]-T[j-1][k])/(T[j+1][0]-T[j-1][0]);
  const m0=m(i-1)*h,m1=m(i)*h,t2=t*t,t3=t2*t;return(2*t3-3*t2+1)*a[k]+(t3-2*t2+t)*m0+(-2*t3+3*t2)*b[k]+(t3-t2)*m1}
/* ---------- formas de cara: [y, medio ancho, frente, espalda] ---------- */
const TM=[[-.186,.004,.058,-.05],[-.183,.03,.082,-.02],[-.174,.054,.1,.012],[-.158,.077,.112,.045],[-.135,.095,.119,.078],[-.105,.106,.121,.1],[-.07,.111,.121,.115],[-.03,.111,.119,.127],[.01,.11,.12,.136],[.05,.109,.123,.138],[.09,.105,.118,.133],[.125,.094,.103,.116],[.152,.074,.079,.09],[.17,.044,.045,.054],[.1785,.003,.003,.003]];
const TF=[[-.18,.004,.056,-.05],[-.177,.022,.078,-.024],[-.168,.041,.095,.01],[-.152,.061,.106,.045],[-.13,.08,.113,.078],[-.102,.095,.117,.1],[-.07,.104,.119,.115],[-.03,.108,.117,.127],[.01,.108,.118,.136],[.05,.107,.12,.138],[.09,.103,.115,.133],[.125,.092,.101,.116],[.152,.072,.077,.09],[.17,.043,.044,.054],[.1785,.003,.003,.003]];
// w ancho, j mandíbula, n nariz, nw ancho de la nariz, lip labios, ck cachetes
const SHAPES={
  m0:{f:0,w:1,j:1,n:.98,nw:1.14,lip:1,ck:1},m1:{f:0,w:.94,j:.93,n:1.1,nw:.88,lip:.9,ck:.5},m2:{f:0,w:1.04,j:1.06,n:.88,nw:1.16,lip:1.15,ck:1.6},
  f0:{f:1,w:1,j:1,n:.66,nw:.82,lip:1.25,ck:1},f1:{f:1,w:.95,j:.93,n:.72,nw:.74,lip:1.1,ck:.6},f2:{f:1,w:1.05,j:1.07,n:.62,nw:.92,lip:1.4,ck:1.7}};
const MOUTH=-.0865,mouthY=x=>MOUTH-.001+4.2*x*x; // sonrisa leve
function displace(sh,x,y){const ax=Math.abs(x);let d=0;
  d-=.0075*G(ax-.05,.021)*G(y-.001,.016);                                   // cuenca del ojo
  d+=.0035*G(ax-.045,.026)*G(y-.034,.009)*(sh.f?.4:1);                       // arco de la ceja
  const t=smooth(.026,-.044,y),h=(.0045+.0315*t*t)*sh.n*smooth(-.0665,-.052,y)*smooth(.045,.012,y),sx=mix(.0115,.0158,t)*sh.nw; // nariz
  d+=h*Math.exp(-Math.pow(ax/(sx*1.35),2.4));
  d+=.0145*sh.n*G(ax-.0205*sh.nw,.0078)*G(y+.0515,.0085);                    // aletas
  const my=mouthY(x),lw=smooth(.052,.024,ax);
  d+=lw*(.0046*G(y-my-.006,.0045)+.0074*G(y-my+.0095,.0062))*sh.lip;d-=.0042*G(y-my,.0024)*smooth(.055,.03,ax);
  d-=.003*G(ax-.057,.006)*G(y-mouthY(.056),.007);                            // comisura
  d-=.003*G(y+.115,.007)*smooth(.045,.01,ax);d+=.0055*G(ax,.026)*G(y+.152,.016); // mentón
  d+=.0052*sh.ck*G(ax-.064,.021)*G(y+.048,.02);return d}
function surface(sh){const T=sh.f?TF:TM,P=.9;
  return(a,y)=>{const jw=mix(1,sh.j,smooth(-.05,-.13,y)),w=curve(T,1,y)*sh.w*jw,f=curve(T,2,y),b=curve(T,3,y);const s=Math.sin(a),c=Math.cos(a);
    const x=w*Math.sign(s)*Math.pow(Math.abs(s),P),zc=(f-b)/2,hz=(f+b)/2;let z=zc+hz*Math.sign(c)*Math.pow(Math.abs(c),P);
    if(c>0)z+=displace(sh,x,y)*smooth(.1,.5,c);return[x,y,z]}}
/* ---------- textura: el frente ocupa más ancho que la nuca ---------- */
const uOf=a=>{const t=Math.abs(a)/PI;return .5+.5*Math.sign(a)*(1.7*t-.7*t*t)},aOf=u=>{const q=Math.abs(u-.5)*2;return Math.sign(u-.5)*PI*(1.7-Math.sqrt(1.7*1.7-2.8*q))/1.4};
const Y0=-.19,YH=.372,vOf=y=>(y-Y0)/YH;
function dataTex(w,h,fn){const d=new Uint8Array(w*h*4);for(let j=0;j<h;j++)for(let i=0;i<w;i++){const r=fn((i+.5)/w,(j+.5)/h),o=(j*w+i)*4;for(let c=0;c<4;c++)d[o+c]=Math.max(0,Math.min(255,Math.round(r[c]*255)))}
  const t=new THREE.DataTexture(d,w,h,THREE.RGBAFormat);t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t}
// tabla de (columna → ángulo) y ancho aproximado por fila, para pintar en metros sobre la cara
function painter(kind,S,fn){const T=kind==='f'?TF:TM;const wy=new Float32Array(S);for(let j=0;j<S;j++)wy[j]=curve(T,1,Y0+YH*(j+.5)/S);const an=new Float32Array(S);for(let i=0;i<S;i++)an[i]=aOf((i+.5)/S);
  return dataTex(S,S,(u,v)=>{const i=Math.floor(u*S),j=Math.floor(v*S),a=an[i],s=Math.sin(a);const x=Math.cos(a)>0?wy[j]*Math.sign(s)*Math.pow(Math.abs(s),.9):Math.sign(a)*(.112+Math.abs(Math.abs(a)-PI/2)*.12);return fn(x,Y0+YH*v,Math.abs(a))})}
// cara: R cejas, G labios, B sombra (.5 = neutro), A rubor
const FTEX={};function faceTex(kind){if(FTEX[kind])return FTEX[kind];const f=kind==='f';
  return FTEX[kind]=painter(kind,512,(x,y,a)=>{const ax=Math.abs(x);let brow=0;
    const t=(ax-(f?.02:.0215))/(f?.062:.063);if(t>-.06&&t<1.05){const mid=(f?.0445+.0058*(1-Math.pow((t-.55)/.55,2))-.0055*t*t:.0435+.006*(1-Math.pow((t-.5)/.5,2))-.0055*t*t),th=(f?.0038*(1-.72*smooth(.5,1,t))*smooth(-.06,.05,t):.0104*(1-.6*smooth(.4,1.1,t))*(.62+.38*smooth(-.03,.12,t)))+.0004;
      brow=smooth(th+.0014,th-.001,Math.abs(y-mid))*smooth(1.03,.97,t)}
    const my=mouthY(x),lw=smooth(.051,.043,ax),up=.0078*(1-Math.pow(ax/.052,2))-.0014*G(ax,.005),lo=.0178*(1-Math.pow(ax/.047,2.2));let lip=0;
    if(ax<.052){lip=lw*(y>my?smooth(up+.0015,up-.0015,y-my):smooth(lo+.0016,lo-.0016,my-y))}
    let sh=.5;sh-=.3*G(y-my,.0016)*smooth(.056,.048,ax);                        // línea de la boca
    sh-=.13*G(ax-.0095,.0042)*G(y+.0625,.0024);                                 // huecos de la nariz
    sh-=.05*G(ax-.05,.026)*G(y-.0215,.006);sh-=.035*G(ax-.05,.02)*G(y+.0215,.005);sh-=.05*G(y+.117,.006)*G(ax,.02);
    sh-=.05*G(ax-(.03+Math.max(0,-.05-y)*.62),.0035)*smooth(-.048,-.06,y)*smooth(-.092,-.075,y);
    const bl=G(ax-.066,.02)*G(y+.046,.017);return[brow,lip,sh,bl]})}
/* línea del pelo por ángulo (0 = frente, PI = nuca): donde nace el volumen de arriba y hasta dónde baja el desvanecido */
const LINE={vol:[[0,.128],[.5,.127],[.78,.12],[.95,.1],[1.15,.082],[1.6,.073],[2.2,.062],[PI,.05]],
  fade:[[0,.128],[.5,.127],[.8,.119],[.93,.085],[1.08,.03],[1.25,.012],[1.45,.012],[1.75,.01],[1.95,-.035],[2.4,-.07],[PI,-.085]],
  fem:[[0,.126],[.5,.124],[.8,.108],[1.0,.07],[1.15,.02],[1.35,.0],[1.7,.002],[1.95,-.04],[2.4,-.085],[PI,-.1]]};
const line=(k,a)=>curve(LINE[k],1,Math.min(PI,Math.abs(a)));
const BEARDS=['none','full','goatee','stache'];
// pelo pintado: R barba, G cabello rapado o desvanecido
const PTEX={};function paintTex(kind,beard,cut){const key=kind+beard+cut;if(PTEX[key])return PTEX[key];
  return PTEX[key]=painter(kind,512,(x,y,a)=>{const ax=Math.abs(x),n=(R()-.5);let b=0,h=0;
    if(beard!=='none'){const my=mouthY(x);const lo=.0185*(1-Math.pow(ax/.05,2)),lips=ax<.05?(y>my?smooth(.0062*(1-Math.pow(ax/.05,2)),.0088*(1-Math.pow(ax/.054,2)),y-my):smooth(lo,lo+.004,my-y)):1;
      // bigote: nace bajo la nariz y baja por los lados de la boca
      const top=-.063-Math.max(0,ax-.012)*.22,mus=smooth(top+.0025,top-.002,y)*smooth(.0625,.055,ax)*(y>my-.001||ax>.048?1:0)*smooth(my-.014,my-.003,y);
      const link=.3*G(ax-.0565,.0045)*smooth(-.076,-.084,y)*smooth(-.112,-.094,y);
      const soul=.9*smooth(.016,.006,ax-Math.max(0,-.119-y)*1.2)*smooth(-.1085,-.115,y)*smooth(-.15,-.136,y);
      const chin=beard==='goatee'?smooth(.05,.036,ax)*smooth(-.121,-.134,y)*(a<1?1:0):0;
      // mejilla: de la patilla baja en curva hasta la comisura, con borde difuminado
      const ck=curve([[0,-.127],[.2,-.127],[.42,-.126],[.62,-.118],[.85,-.094],[1.02,-.068],[1.18,-.038],[1.28,.0],[1.36,.04],[PI,.045]],1,a);
      const side=beard==='full'?smooth(ck+.009,ck-.024,y)*smooth(1.72,1.5,a-smooth(-.06,-.15,y)*.35):0;
      b=Math.max(mus*lips,beard==='stache'?0:Math.max(link*.9,soul*.9*lips,chin*lips),side*lips);
      const dens=.6+.4*smooth(-.05,-.13,y);b*=(beard==='full'&&a>.6?dens:.95);b=Math.min(1,b*(1+n*.35))}
    if(cut!=='none'){const lv=line('vol',a);if(cut==='fem')h=smooth(line('fem',a)-.004,line('fem',a)+.004,y);
      else{const lf=line('fade',a);h=y>lv-.004&&a<.98?smooth(lv-.004,lv,y):Math.pow(smooth(lf-.006,Math.max(lf+.03,lv+(cut==='rapado'?-.01:.004)),y),1.6);if(a>.9&&a<1.02)h*=mix(1,smooth(.9,.96,a),y<lv?1:0);h=Math.min(1,h*(1+n*.3*(1-h)));if(cut==='rapado')h*=.86}}
    return[b,h,0,1]})}
// ojo: color y, en el alfa, cuánto tapa a la piel (el párpado es piel)
const EW=.0335,EH=.0275,ETEX={};
const lidU=(x,f)=>(f?.0165:.0148)*(1-Math.pow(Math.min(1,Math.abs(x)/.0268),2.7)),lidL=(x,f)=>-(f?.013:.0126)*(1-Math.pow(Math.min(1,Math.abs(x)/.0268),2.5));
function eyeTex(kind,iris){const key=kind+iris;if(ETEX[key])return ETEX[key];const f=kind==='f',ic=new THREE.Color(iris);
  return ETEX[key]=dataTex(128,128,(u,v)=>{const x=(u*2-1)*EW,y=(v*2-1)*EH,U=lidU(x,f),L=lidL(x,f);const inn=smooth(-.0005,.0007,Math.min(U-y,y-L))*(Math.abs(x)<.0268?1:0);
    let c=[.965,.95,.93];const sh=1-.34*smooth(.0075,0,U-y)-.12*smooth(.02,.027,Math.abs(x));c=c.map(q=>q*sh);
    const r=Math.hypot(x,y-(f?.0008:.0014)),ri=f?.0148:.0147;if(r<ri+.001){const k=smooth(ri+.0008,ri-.0006,r),g=.55+.75*smooth(.006,ri*.85,r)*(1-.55*smooth(ri*.82,ri,r))*(y<0?1.25:.8),pu=smooth(.0064,.0056,r);
      const q=[ic.r*g,ic.g*g,ic.b*g].map(z=>z*(1-pu)+.012*pu);c=c.map((z,i)=>z*(1-k)+q[i]*k)}
    const hl=Math.max(smooth(.0036,.0026,Math.hypot(x-.0046,y-.0056)),.55*smooth(.0019,.0011,Math.hypot(x+.0046,y+.0048)));c=c.map(z=>z*(1-hl)+hl);
    // línea de pestañas
    const lt=f?.0031:.0023,wing=f&&Math.abs(x)>.018?.0016:0,ex=Math.abs(x)<.0292?1:0;const lash=ex*smooth(lt+wing+.0008,lt+wing-.0008,y-U)*smooth(-.0009,.0002,y-U)*(f?1:.9),low=ex*.35*smooth(.0014,.0004,L-y)*(y<L?1:0);
    const al=Math.max(inn,lash,low),lk=Math.max(lash,low)*(1-inn*.6);return[...c.map(z=>z*(1-lk)+.05*lk),al]})}
/* ---------- malla de la cabeza (cara, ojos y orejas en una sola): aK 0 cara, 1 ojo, 2 oreja ---------- */
const ROWS=[-.1858,-.183,-.177,-.168,-.157,-.146,-.135,-.125,-.117,-.11,-.104,-.099,-.094,-.09,-.0865,-.083,-.079,-.0745,-.07,-.0655,-.061,-.056,-.05,-.043,-.035,-.026,-.016,-.006,.005,.016,.027,.038,.05,.065,.082,.1,.118,.134,.148,.16,.169,.175,.1783];
const COLS=[0,.032,.064,.098,.133,.17,.21,.25,.3,.35,.41,.48,.56,.66,.78,.92,1.08,1.26,1.46,1.7,1.98,2.3,2.7,PI];
const HEADS={};
function headGeo(shape,hi,noEars){const key=shape+(hi?'+':'')+(noEars?'-':'');if(HEADS[key])return HEADS[key];
  // debajo de la melena no van orejas: la misma malla con el índice recortado
  if(noEars){const b=headGeo(shape,hi),g=new THREE.BufferGeometry();for(const n in b.attributes)g.setAttribute(n,b.attributes[n]);g.setIndex(new THREE.BufferAttribute(b.index.array.slice(0,b.userData.ears),1));g.boundingSphere=b.boundingSphere;return HEADS[key]=g}
  const sh=SHAPES[shape],S=surface(sh);
  const thin=(L,keep)=>hi?L:L.filter((q,i)=>i===0||i===L.length-1||keep(q,i));
  const rows=thin(ROWS,(y,i)=>y>-.122&&y<-.04||i%2===0),half=thin(COLS,(a,i)=>a<.36||i%2===1);const cols=half.slice(1).reverse().map(a=>-a).concat(half);
  const P=[],U=[],K=[],C=[],I=[],N=[];const nx=cols.length;
  for(const y of rows)for(const a of cols){const p=S(a,y);P.push(...p);U.push(uOf(a),vOf(y));K.push(0);const d=.004,e=.02;
    const q=S(a+e,y),q2=S(a-e,y),y1=Math.min(.1784,y+d),y2=Math.max(-.1859,y-d),r=S(a,y1),r2=S(a,y2);const ux=q[0]-q2[0],uy=0,uz=q[2]-q2[2],vx=r[0]-r2[0],vy=r[1]-r2[1],vz=r[2]-r2[2];
    let n=[vy*uz-vz*uy,vz*ux-vx*uz,vx*uy-vy*ux];const l=Math.hypot(...n)||1;n=n.map(z=>-z/l);if(n[0]*p[0]+n[1]*(p[1])+n[2]*(p[2]-.02)<0)n=n.map(z=>-z);if(y>=.178)n=[0,1,0];if(y<=-.1855)n=[0,-1,0];N.push(...n);C.push(1)}
  for(let j=0;j<rows.length-1;j++)for(let i=0;i<nx-1;i++){const a=j*nx+i,b=a+1,c=a+nx,d=c+1;I.push(a,b,c,b,d,c)}
  // ojos: casquete liso; el párpado sobresale un poco del globo
  const f=sh.f;const ny=hi?16:11,nX=hi?20:13,RX=.0385,RY=.0325,RZ=.026,yw=.33;for(const sd of [-1,1]){const base=P.length/3,cx=sd*.05,p0=S(Math.asin(.05/(.11*sh.w)),0);const zc=p0[2]+.0078-RZ;
    for(let j=0;j<=ny;j++)for(let i=0;i<=nX;i++){const x=(i/nX*2-1)*EW,y=(j/ny*2-1)*EH;const q=1-(x*x)/(RX*RX)-(y*y)/(RY*RY);const od=Math.max(y-lidU(x,f),lidL(x,f)-y,(Math.abs(x)-.0262)*1.1),lid=.0019*smooth(-.0012,.0012,od)-.016*smooth(.0042,.0125,od);
      const z=q>0?RZ*Math.sqrt(q)+lid:-.004+q*.02;const ca=Math.cos(sd*yw),sa=Math.sin(sd*yw);P.push(cx+(x*ca+z*sa)*1.14,y*1.14,zc+(z*ca-x*sa)*1.0);U.push(i/nX,j/ny);K.push(1);C.push(1);
      const qq=Math.sqrt(Math.max(.05,q));let n=[x/(RX*RX),y/(RY*RY),qq/RZ];const l=Math.hypot(...n);n=n.map(v=>v/l);N.push(n[0]*ca+n[2]*sa,n[1],-n[0]*sa+n[2]*ca)}
    for(let j=0;j<ny;j++)for(let i=0;i<nX;i++){const a=base+j*(nX+1)+i,b=a+1,c=a+nX+1,d=c+1;I.push(a,b,c,b,d,c)}}
  const earI=I.length;
  // orejas: disco ovalado con borde enrollado y concha hundida
  const eg={P:[],I:[],C:[]};const nr=hi?7:5,na=hi?20:12;for(const sd of [-1,1])for(const face of [1,-1]){const base=eg.P.length/3;
      for(let j=0;j<=nr;j++)for(let i=0;i<=na;i++){const r=j/nr,t=i/na*TAU,ct=Math.cos(t),st=Math.sin(t);const lobe=st<0?1-.2*-st:1;const ez=ct*.031*r*lobe*(ct>0?.82:1),ey=st*.051*r;
        const h=face>0?(.0075*G(r-.82,.13)-.0065*smooth(.62,.15,r)*(ct>-.5?1:.6)):-.006*Math.sqrt(Math.max(0,1-r*r));const lift=.013-ez*.85;
        eg.P.push(sd*(.1085*sh.w+lift+h),-.034+ey,-.02+ez*.8-.004);eg.C.push(face>0?1-.3*smooth(.68,.2,r):.92)}
      for(let j=0;j<nr;j++)for(let i=0;i<na;i++){const a=base+j*(na+1)+i,b=a+1,c=a+na+1,d=c+1;(sd*face>0)?eg.I.push(a,b,c,b,d,c):eg.I.push(a,c,b,b,c,d)}}
  {const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(eg.P,3));g.setIndex(eg.I);g.computeVertexNormals();const base=P.length/3;const n=g.attributes.normal.array;for(let i=0;i<eg.P.length/3;i++){P.push(eg.P[i*3],eg.P[i*3+1],eg.P[i*3+2]);N.push(n[i*3],n[i*3+1],n[i*3+2]);U.push(0,0);K.push(2);C.push(eg.C[i])}for(const q of eg.I)I.push(base+q)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setAttribute('aK',new THREE.Float32BufferAttribute(K,1));g.setAttribute('aC',new THREE.Float32BufferAttribute(C,1));g.setIndex(I);g.computeBoundingSphere();g.userData.ears=earI;return HEADS[key]=g}
const FMAT={};
function faceMat(kind,skin,hair,beard,cut,iris){const key=[kind,skin,hair,beard,cut,iris].join();if(FMAT[key])return FMAT[key];const m=new THREE.MeshPhongMaterial({color:skin,shininess:18,specular:0x1f1a17,side:THREE.DoubleSide});
  const sk=new THREE.Color(skin),lum=sk.r*.3+sk.g*.59+sk.b*.11;const lip=kind==='f'?sk.clone().lerp(new THREE.Color('#b0303f'),.5):sk.clone().multiplyScalar(.9).lerp(new THREE.Color('#a8524a'),.38);
  const hc=new THREE.Color(hair),bc=hc.clone();if((hc.r+hc.g+hc.b)>1.5)bc.multiplyScalar(.75);
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,{tF:{value:faceTex(kind)},tP:{value:paintTex(kind,beard,cut)},tE:{value:eyeTex(kind,iris)},cH:{value:bc},cL:{value:lip},uBl:{value:(kind==='f'?.32:.16)*(lum>.35?1:.6)}});
    s.vertexShader='attribute float aK,aC;varying float vK,vC;varying vec2 vU;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvK=aK;vC=aC;vU=uv;');
    s.fragmentShader='uniform sampler2D tF,tP,tE;uniform vec3 cH,cL;uniform float uBl;varying float vK,vC;varying vec2 vU;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      float spk=1.0;
      if(vK<0.5){vec4 F=texture2D(tF,vU),H=texture2D(tP,vU);vec3 c=diffuseColor.rgb;c=mix(c,c*vec3(1.12,0.72,0.66),F.a*uBl);c=mix(c,cL,F.g*0.85);c*=F.b*2.0;
        c=mix(c,cH,clamp(max(F.r*0.96,max(H.r*0.95,H.g*0.93)),0.0,1.0));spk=1.0-0.75*max(F.r,max(H.r,H.g));diffuseColor.rgb=c;}
      else if(vK<1.5){vec4 E=texture2D(tE,vU);diffuseColor.rgb=mix(diffuseColor.rgb*0.97,E.rgb,E.a);spk=1.0-E.a*0.85;}
      else diffuseColor.rgb*=vC*vec3(1.0,0.96,0.95);`).replace('#include <lights_fragment_begin>','#include <lights_fragment_begin>\nirradiance*=1.42;').replace('#include <specularmap_fragment>','float specularStrength=spk;')};
  m.customProgramCacheKey=()=>'cara2';return FMAT[key]=m}
/* ---------- pelo ---------- */
const HT={};function hairTex(c,curly){const key=c+(curly?'r':'');if(HT[key])return HT[key];const S=128,cv=document.createElement('canvas');cv.width=cv.height=S;const g=cv.getContext('2d'),b=new THREE.Color(c);g.fillStyle='#'+b.getHexString();g.fillRect(0,0,S,S);
  const hi='#'+b.clone().offsetHSL(0,0,.045).getHexString(),lo='#'+b.clone().multiplyScalar(.6).getHexString();
  if(curly)for(let i=0;i<700;i++){g.strokeStyle=R()<.55?lo:hi;g.globalAlpha=.5;g.lineWidth=1.1;g.beginPath();g.arc(R()*S,R()*S,2+R()*4,R()*TAU,R()*TAU+3);g.stroke()}
  else for(let i=0;i<260;i++){const x=R()*S,y=R()*S,l=30+R()*60;g.strokeStyle=R()<.5?lo:hi;g.globalAlpha=.18+R()*.25;g.lineWidth=1+R()*2.4;for(const o of [0,-S]){g.beginPath();g.moveTo(x,y+o);g.quadraticCurveTo(x+(R()-.5)*4,y+o+l/2,x,y+o+l);g.stroke()}}
  const t=new THREE.CanvasTexture(cv);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;return HT[key]=t}
const HM={};function hairMat(c,curly){const key=c+(curly?'r':'');return HM[key]||(HM[key]=new THREE.MeshPhongMaterial({map:hairTex(c,curly),vertexColors:true,side:THREE.DoubleSide,shininess:curly?10:26,specular:curly?0x141210:0x2a2724}))}
function Acc(){return{P:[],N:[],U:[],C:[],I:[]}}
function done(A){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(A.P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(A.U,2));g.setAttribute('color',new THREE.Float32BufferAttribute(A.C,3));
  g.setAttribute('normal',new THREE.Float32BufferAttribute(A.N,3));g.setIndex(A.I);g.computeBoundingSphere();return g}
function grid(A,pts,nu,nv,uv,shade,closed){const base=A.P.length/3,g=new THREE.BufferGeometry(),P=[],I=[];for(const p of pts)P.push(...p);const W=nu+1;
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*W+i,b=a+1,c=a+W,d=c+1;I.push(a,b,c,b,d,c)}
  g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();const n=g.attributes.normal.array;
  if(closed)for(let j=0;j<=nv;j++){const a=j*W*3,b=(j*W+nu)*3;for(let k=0;k<3;k++){const s=(n[a+k]+n[b+k])/2;n[a+k]=n[b+k]=s}}
  // que las normales miren hacia afuera de la cabeza
  let s=0;for(let i=0;i<pts.length;i++)s+=n[i*3]*P[i*3]+n[i*3+1]*(P[i*3+1])+n[i*3+2]*P[i*3+2];const f=s<0?-1:1;
  for(let i=0;i<pts.length;i++){A.P.push(P[i*3],P[i*3+1],P[i*3+2]);A.N.push(n[i*3]*f,n[i*3+1]*f,n[i*3+2]*f);A.U.push(uv[i][0],uv[i][1]);const c=shade?shade[i]:1;A.C.push(c,c,c)}
  for(let i=0;i<I.length;i+=3)f>0?A.I.push(base+I[i],base+I[i+1],base+I[i+2]):A.I.push(base+I[i],base+I[i+2],base+I[i+1])}
const out=p=>{const x=p[0]/.112,y=(p[1]-.045)/.15,z=(p[2]+.008)/.13;const l=Math.hypot(x,y,z)||1;return[x/l,y/l,z/l]};
// volumen que nace en la línea del pelo y sube hasta la coronilla; th(ángulo, altura 0..1) = grosor
function volume(A,S,ln,th,nu,nv,wob){const pts=[],uv=[],sh=[];for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const a=-PI+TAU*i/nu,t=j/nv,y0=ln(a),y=y0+(.1784-y0)*Math.sin(t*PI/2);const p=S(a,y),n=out(p);const T=th(a,t)*Math.min(1,Math.sqrt(t*5))-.0015*(t<=0?1:0)+(wob&&t>0&&t<1?wob(a,t):0);
    pts.push([p[0]+n[0]*T,p[1]+n[1]*T,p[2]+n[2]*T]);uv.push([a/TAU*4,y*4+T*6]);sh.push(mix(.72,1,smooth(0,.3,t)))}grid(A,pts,nu,nv,uv,sh,true)}
function ball(A,c,r,detail,shade){const g=new THREE.IcosahedronGeometry(1,detail),p=g.attributes.position,base=A.P.length/3;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);A.P.push(c[0]+x*r[0],c[1]+y*r[1],c[2]+z*r[2]);A.N.push(x,y,z);A.U.push(x*.8+z*.3,y*.8);const s=shade*(.78+.3*Math.max(0,y));A.C.push(s,s,s);A.I.push(base+i)}}
// un rizo: aro grueso acostado sobre el pelo, un poco ladeado
const RING={};function ring(A,c,n,r,tilt,spin,hi,shade){const key=hi?1:0;let g=RING[key];if(!g){g=RING[key]=new THREE.TorusGeometry(1,.56,hi?5:4,hi?8:6)}
  const q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,0,1),new THREE.Vector3(...n)),q2=new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt*Math.cos(spin),tilt*Math.sin(spin),0));q.multiply(q2);
  const p=g.attributes.position,m=g.attributes.normal,ix=g.index.array,b=A.P.length/3,v=new THREE.Vector3(),w=new THREE.Vector3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const h=v.z;v.multiplyScalar(r).applyQuaternion(q);w.fromBufferAttribute(m,i).applyQuaternion(q);A.P.push(c[0]+v.x,c[1]+v.y,c[2]+v.z);A.N.push(w.x,w.y,w.z);A.U.push(p.getX(i)*.5,p.getY(i)*.5);const s=shade*(.62+.75*Math.max(0,h));A.C.push(s,s,s)}for(const i of ix)A.I.push(b+i)}
// rizos: aritos apretadas repartidas sobre el volumen, un poco disparejas
function curls(A,S,ln,th,n,r0,detail){const rn=(()=>{let s=77;return()=>{s=(s*1664525+1013904223)%4294967296;return s/4294967296}})();for(let i=0;i<n;i++){const k=(i+.5)/n,a=((i*2.399963)%TAU)-PI;const q=1-k;/* 0 coronilla, 1 línea */const t=1-Math.sqrt(q)*.98;const y0=ln(a)+.004,y=y0+(.1784-y0)*Math.sin(Math.min(1,t)*PI/2),p=S(a,y),o=out(p);
    const r=r0*(.82+.4*rn()),T=th(a,t)*(.62+.38*smooth(0,.25,t))+(rn()-.5)*r0*.55;ring(A,[p[0]+o[0]*T+(rn()-.5)*.004,p[1]+o[1]*T,p[2]+o[2]*T+(rn()-.5)*.004],o,r*.72,.2+rn()*.65,rn()*TAU,detail>0,.85+.4*rn())}}
const HAIRG={};
function hairGeo(shape,style,hi){const key=shape+style+(hi?'+':'');if(HAIRG[key]!==undefined)return HAIRG[key];const S=surface(SHAPES[shape]),A=Acc(),vol=a=>line('vol',a),fem=a=>line('fem',a);const nu=hi?40:26,nv=hi?12:8;
  const top=(a,t)=>smooth(0,.7,t);
  switch(style){
    case'rizos':{const th=(a,t)=>.009+.026*top(a,t)*(1+.2*Math.cos(a));volume(A,S,vol,(a,t)=>th(a,t)*.8,nu,nv);curls(A,S,vol,th,hi?200:100,hi?.0142:.0185,hi?1:0);break}
    case'corto':volume(A,S,vol,(a,t)=>.007+.009*top(a,t),nu,nv);break;
    case'copete':volume(A,S,vol,(a,t)=>.008+.012*top(a,t)+.03*Math.max(0,Math.cos(a))*smooth(0,.35,t)*smooth(1.05,.45,t),nu,nv+2,(a,t)=>.0025*Math.sin(a*9)*Math.sin(t*PI));break;
    case'bajo':volume(A,S,vol,()=>.0035,nu,nv);break; // debajo de gorras y cascos
    case'afro':{const th=(a,t)=>.03+.024*top(a,t);const ln=a=>line('fade',a)+.012*(Math.abs(a)>.95?1:0);volume(A,S,ln,(a,t)=>th(a,t),nu,nv+2,(a,t)=>.0035*Math.sin(a*13+t*7)*Math.sin(t*17));curls(A,S,ln,(a,t)=>th(a,t)*1.02,hi?190:120,hi?.019:.023,hi?1:0);break}
    case'afroF':{const th=(a,t)=>.05+.035*top(a,t);volume(A,S,fem,(a,t)=>th(a,t),nu,nv+2,(a,t)=>.004*Math.sin(a*13+t*7)*Math.sin(t*17));curls(A,S,fem,(a,t)=>th(a,t)*1.02,hi?220:135,.026,hi?1:0);break}
    case'femBajo':volume(A,S,fem,()=>.0045,nu,nv);break;
    case'bun':case'bunLow':case'cola':volume(A,S,fem,(a,t)=>.0065+.004*top(a,t),nu,nv,(a,t)=>.0012*Math.sin(a*16));
      if(style==='bun')ball(A,[0,.2,-.055],[.056,.048,.056],2,1);if(style==='bunLow')ball(A,[0,-.005,-.168],[.05,.046,.042],2,1);
      if(style==='cola'){const pts=[],uv=[],nU=12,nV=9;for(let j=0;j<=nV;j++)for(let i=0;i<=nU;i++){const t=j/nV,q=i/nU*TAU,r=(.02+.03*Math.sin(Math.min(1,t*1.15)*PI*.86))*(t>=1?.1:1);pts.push([Math.cos(q)*r,.075-.3*t+.02*Math.sin(t*3),-.15-.055*Math.sin(t*PI*.8)+Math.sin(q)*r*.85]);uv.push([i/nU,t])}const B=Acc();grid(B,pts.map(p=>p),nU,nV,uv,null,true);
        // normales de la cola desde su propio eje
        for(let k=0;k<pts.length;k++){const t=Math.floor(k/(nU+1))/nV,cy=.075-.3*t,cz=-.15-.055*Math.sin(t*PI*.8);const n=[pts[k][0],0,pts[k][2]-cz],l=Math.hypot(...n)||1;B.N.splice(k*3,3,n[0]/l,0,n[2]/l)}merge(A,B)}break;
    case'largo':case'largoBajo':{const low=style==='largoBajo';const T=(a,t)=>low?.005:.011+.009*top(a,t);volume(A,S,fem,T,nu,nv,(a,t)=>low?0:.0013*Math.sin(a*14));
      // melena: cae por detrás de las mejillas y las orejas hasta los hombros, con ondas suaves
      const nU=hi?36:24,nV=hi?14:9,pts=[],uv=[],sh=[];const a0=1.06;for(let j=0;j<=nV;j++)for(let i=0;i<=nU;i++){const t=j/nV,q=i/nU,a=a0+(TAU-2*a0)*q,aa=a>PI?a-TAU:a,edge=Math.min(q,1-q)*2,back=Math.max(0,-Math.cos(a));
          const yt=.105,len=.258+.085*smooth(0,.8,edge),y=yt-len*t-.004*Math.sin(q*40)*t;const p=S(aa,Math.max(y,-.03)),n=[Math.sin(a),Math.cos(a)];
          const off=(low?.006:mix(.011,.019,smooth(0,.3,t)))+.016*smooth(.12,.45,t)*(1-back)+.012*Math.sin(t*PI)*(.4+edge*.6)+.004*Math.sin(t*8+q*9)*t-.022*smooth(.72,1,t)*(1-back*.4)-(edge<.08?.006*(1-edge/.08):0);
          pts.push([p[0]*1.0+n[0]*off,y,p[2]+n[1]*off-.018*t*(1-back)]);uv.push([q*3,y*4]);sh.push(1-.14*t)}
      grid(A,pts,nU,nV,uv,sh,false);break}
    default:return HAIRG[key]=null}
  return HAIRG[key]=done(A)}
function merge(A,B){const b=A.P.length/3;A.P.push(...B.P);A.N.push(...B.N);A.U.push(...B.U);A.C.push(...B.C);for(const i of B.I)A.I.push(b+i)}
/* ---------- cabeza armada: un grupo con la cara y el pelo ---------- */
const EYES=['#5a2e17','#4a2411','#3a1c0e','#6b3d1c'];
function make(o){const f=o.kind==='f',k=f?'f':'m',shape=(o.shape&&SHAPES[o.shape])?o.shape:k+'0',hair=o.hair||null,st=hair?hair.style||'short':'none',hc=hair&&hair.c||o.hairC||'#1b1310';
  let style=null,cut='none',curly=false;
  if(hair){if(f){cut='fem';style=st==='afro'?(o.covered?'femBajo':'afroF'):st==='bun'?(o.covered?'bunLow':'bun'):st==='bunLow'?'bunLow':st==='ponytail'?'cola':o.covered?'largoBajo':'largo';curly=st==='afro'}
    else{cut='fade';const c=hair.cut||(st==='afro'?'afro':'corto');style=st==='none'?null:c==='rapado'?null:o.covered?'bajo':c;if(c==='rapado'||st==='none')cut=st==='none'?'none':'rapado';if(o.covered&&style==='bajo')curly=c==='rizos'||c==='afro';else curly=style==='rizos'||style==='afro'}}
  const g=new THREE.Group();const bd=!f&&o.beard?(BEARDS.includes(o.beard)?o.beard:'full'):'none';
  const face=new THREE.Mesh(headGeo(shape,o.hi,style==='largo'||style==='largoBajo'||style==='afroF'),faceMat(k,o.skin||'#8d5a3b',hc,bd,cut,o.iris||EYES[0]));face.name='cara';g.add(face);
  const hg=style&&hairGeo(shape,style,o.hi);let hm=null;if(hg){hm=new THREE.Mesh(hg,hairMat(hc,curly));hm.name='pelo';g.add(hm)}
  return{group:g,face,hair:hm}}
return{make,EYES}};
