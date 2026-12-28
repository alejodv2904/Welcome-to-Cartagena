/* La orilla: distancia suave a la costa, playas en bajada, fondo del mar, espolones de piedra y el agua con espuma.
   El mapa de agua viene en celdas de 8 m (16 m fuera del área detallada); aquí se vuelve una línea de costa sin escalones.
   S = metros hasta la orilla (positivo en el agua). playa = 0..1, dónde la arena baja hasta entrar al agua. */
window.MAR=function(o){
'use strict';
const {MAP,CD,water,owater}=o,MK=MAP.mask,WB=CD.WORLD,OC=o.OC;
const NIVEL=-.7,LIM=64,clamp=(v,a,b)=>v<a?a:v>b?b:v,sm=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)};
/* perfil de la playa según S: la arena llega al nivel del mar en la orilla y el fondo sigue bajando despacio (se camina unos 25 m antes de nadar) */
const PERF=[[-17,0],[-12,-.13],[0,-.7],[12,-1.2],[26,-1.95],[40,-3],[64,-4.2]];
function perfil(s){if(s<=-17)return 0;for(let i=1;i<PERF.length;i++)if(s<=PERF[i][0]){const a=PERF[i-1],b=PERF[i];return a[1]+(b[1]-a[1])*(s-a[0])/(b[0]-a[0])}return -4.2}

// distancia con signo en celdas (barridos 8SSED) y la celda de tierra más cercana
function campo(w,W,H,cell,x0,z0,busy){const N=W*H;
  function sweep(target){const dx=new Int16Array(N),dz=new Int16Array(N);for(let i=0;i<N;i++)if(w[i]!==target){dx[i]=dz[i]=9999}
    const t=(i,j,a,b)=>{const u=i+a,v=j+b;if(u<0||v<0||u>=W||v>=H)return;const k=j*W+i,q=v*W+u;if(dx[q]===9999)return;const nx=dx[q]+a,nz=dz[q]+b;if(dx[k]===9999||nx*nx+nz*nz<dx[k]*dx[k]+dz[k]*dz[k]){dx[k]=nx;dz[k]=nz}};
    for(let j=0;j<H;j++){for(let i=0;i<W;i++){t(i,j,-1,0);t(i,j,0,-1);t(i,j,-1,-1);t(i,j,1,-1)}for(let i=W-1;i>=0;i--)t(i,j,1,0)}
    for(let j=H-1;j>=0;j--){for(let i=W-1;i>=0;i--){t(i,j,1,0);t(i,j,0,1);t(i,j,1,1);t(i,j,-1,1)}for(let i=0;i<W;i++)t(i,j,-1,0)}
    return{dx,dz}}
  const aT=sweep(0),aW=sweep(1),S=new Float32Array(N);
  const len=(q,i)=>q.dx[i]===9999?999:Math.hypot(q.dx[i],q.dz[i]);
  for(let i=0;i<N;i++)S[i]=clamp(w[i]?(len(aT,i)-.5)*cell:-(len(aW,i)-.5)*cell,-LIM*3,LIM);
  // playa: tierra a menos de 34 m del mar abierto (el Caribe), sin calles ni edificios encima
  const b=new Float32Array(N),arena=new Float32Array(N);
  const mar=(i,j)=>{const x=x0+(i+.5)*cell,z=z0+(j+.5)*cell;return x<WB[0]||z<WB[1]||CD.waterName(x,z)==='Mar Caribe'};
  // el agua más cercana tiene que ser mar de verdad (no un caño): a 90 m hacia afuera sigue habiendo agua
  const m9=Math.round(90/cell);
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){const k=j*W+i;if(w[k]||S[k]<-34)continue;const u=i+aW.dx[k],v=j+aW.dz[k];if(aW.dx[k]===9999||!mar(u,v))continue;
    let l=Math.hypot(aW.dx[k],aW.dz[k])||1,ok=false;const base=Math.atan2(aW.dz[k]/l,aW.dx[k]/l);
    for(const da of [0,.6,-.6]){const p=Math.round(u+Math.cos(base+da)*m9),q=Math.round(v+Math.sin(base+da)*m9);if(p<0||q<0||p>=W||q>=H||w[q*W+p]){ok=true;break}}
    if(ok)b[k]=1}
  const semilla=b.slice();
  // lo ocupado (y un margen de una celda) no baja
  if(busy)for(let j=1;j<H-1;j++)for(let i=1;i<W-1;i++){const k=j*W+i;if(b[k]&&(busy[k]||cell<10&&(busy[k-1]||busy[k+1]||busy[k-W]||busy[k+W])))b[k]=0}
  // espolones: tierra angosta que se mete al mar; van cubiertos de piedra
  const esp=[];{const R=Math.ceil(20/cell),core=new Uint8Array(N);for(let i=0;i<N;i++)core[i]=!w[i]&&S[i]<-1.45*cell?1:0;
    if(cell<10)for(let j=R;j<H-R;j++)for(let i=R;i<W-R;i++){const k=j*W+i;if(w[k]||!b[k]||core[k])continue;let c=false;for(let v=-R;v<=R&&!c;v++)for(let u=-R;u<=R;u++)if(core[k+v*W+u]){c=true;break}
      if(!c)esp.push(k)}}
  // la arena se extiende tierra adentro hasta la primera calle (máx. 120 m)
  {let fr=[];for(let i=0;i<N;i++)if(b[i]||semilla[i]){arena[i]=1;fr.push(i)}const mx=Math.round(120/cell);for(let s=0;s<mx&&fr.length;s++){const nx=[];for(const k of fr)for(const d of [1,-1,W,-W]){const q=k+d;if(q<0||q>=N||w[q]||arena[q]||busy&&busy[q])continue;arena[q]=1;nx.push(q)}fr=nx}}
  // hacia el agua, cada celda hereda lo que hay en su orilla
  for(let i=0;i<N;i++)if(w[i]&&aT.dx[i]!==9999&&S[i]<LIM-2){const k=i+aT.dx[i]+aT.dz[i]*W;b[i]=b[k];arena[i]=arena[k]}
  const blur=(A,n)=>{const T=new Float32Array(N);for(;n>0;n--){for(let j=0;j<H;j++)for(let i=0;i<W;i++){const k=j*W+i;T[k]=(A[i?k-1:k]+2*A[k]+A[i<W-1?k+1:k])/4}for(let j=0;j<H;j++)for(let i=0;i<W;i++){const k=j*W+i;A[k]=(T[j?k-W:k]+2*T[k]+T[j<H-1?k+W:k])/4}}};
  for(let i=0;i<N;i++)S[i]=Math.max(S[i],-LIM);
  blur(S,cell<10?3:1);blur(b,3);blur(arena,1);
  for(let i=0;i<N;i++)b[i]=clamp((b[i]-.25)/.7,0,1);
  // donde no es playa (muros, muelles, manglar) la tierra sale 2.5 m más, para no dejar calles ni casas en el aire
  const tex=new Uint8Array(N*4);for(let i=0;i<N;i++){S[i]-=(1-b[i])*2.5;tex[i*4]=clamp(Math.round(S[i]*2+127.5),0,255);tex[i*4+1]=Math.round(b[i]*255);tex[i*4+2]=Math.round(arena[i]*255);tex[i*4+3]=255}
  return{W,H,cell,x0,z0,S,b,arena,tex,esp}}

// celdas ocupadas por calles, edificios, parques y plazas del mapa detallado
function ocupado(W,H,cell,x0,z0){const B=new Uint8Array(W*H),set=(x,z)=>{const i=Math.floor((x-x0)/cell),j=Math.floor((z-z0)/cell);if(i>=0&&j>=0&&i<W&&j<H)B[j*W+i]=1};
  const linea=(p,cerrada,ancho)=>{const n=p.length;for(let i=0;i<(cerrada?n:n-2);i+=2){const ax=p[i],az=p[i+1],bx=p[(i+2)%n],bz=p[(i+3)%n],L=Math.hypot(bx-ax,bz-az),m=Math.max(1,Math.ceil(L/(cell/2)));const nx=L?-(bz-az)/L:0,nz=L?(bx-ax)/L:0;
    for(let k=0;k<=m;k++){const x=ax+(bx-ax)*k/m,z=az+(bz-az)*k/m;for(const w of ancho?[-ancho,0,ancho]:[0])set(x+nx*w,z+nz*w)}}};
  for(const r of MAP.roads)linea(r[5],false,5);if(CD.OSM&&Array.isArray(CD.OSM.roads))for(const r of CD.OSM.roads){const p=Array.isArray(r)&&r.find(q=>Array.isArray(q)&&q.length>3);if(p)linea(p,false,5)}
  for(const b of MAP.buildings)linea(b[3],true);for(const p of MAP.parks)linea(p,true);for(const p of MAP.squares)linea(p,true);for(const p of MAP.walls)linea(p,true,4);return B}

const IN=campo(water,MK.w,MK.h,MK.cell,MK.x0,MK.z0,ocupado(MK.w,MK.h,MK.cell,MK.x0,MK.z0));
const OW=Math.ceil((WB[2]-WB[0])/OC),OH=Math.ceil((WB[3]-WB[1])/OC);
// la cuadrícula de afuera también conoce el agua de adentro, para que las dos empaten
const ow=new Uint8Array(OW*OH);for(let j=0;j<OH;j++)for(let i=0;i<OW;i++)ow[j*OW+i]=o.isWater(WB[0]+(i+.5)*OC,WB[1]+(j+.5)*OC)?1:0;
const OUT=campo(ow,OW,OH,OC,WB[0],WB[1],ocupado(OW,OH,OC,WB[0],WB[1]));
const R0=[MK.x0+12,MK.z0+12,MK.x0+MK.w*MK.cell-12,MK.z0+MK.h*MK.cell-12];
const dentro=(x,z)=>x>R0[0]&&x<R0[2]&&z>R0[1]&&z<R0[3];
function lee(F,A,x,z){const u=clamp((x-F.x0)/F.cell-.5,0,F.W-1.001),v=clamp((z-F.z0)/F.cell-.5,0,F.H-1.001),i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,k=j*F.W+i;
  return(A[k]*(1-a)+A[k+1]*a)*(1-b)+(A[k+F.W]*(1-a)+A[k+F.W+1]*a)*b}
const campoEn=(x,z)=>dentro(x,z)?IN:OUT;
const S=(x,z)=>{const F=campoEn(x,z);return lee(F,F.S,x,z)};
const playa=(x,z)=>{const F=campoEn(x,z);return lee(F,F.b,x,z)};
const arena=(x,z)=>{const F=campoEn(x,z);return lee(F,F.arena,x,z)};
// cuánto baja el suelo por la playa (0 lejos de ella); se suma al relieve
function baja(x,z){const F=campoEn(x,z);const u=Math.floor((x-F.x0)/F.cell),v=Math.floor((z-F.z0)/F.cell);if(u<0||v<0||u>=F.W||v>=F.H||F.S[v*F.W+u]<-40)return 0;
  const b=lee(F,F.b,x,z);if(b<.004)return 0;const s=lee(F,F.S,x,z),p=perfil(s);return s<=0?p*b:p*b+(-.7*b-3*sm(0,3,s))*(1-b)}
// fondo donde no hay playa: cae de una vez, como en un muelle
const fondo=(x,z)=>{const s=S(x,z);return s<=0?0:-.7-2.6*sm(0,3,s)};
// el fondo (o la arena) donde se puede entrar al agua a pie o nadando; null en tierra firme
function lecho(x,z){const s=S(x,z);if(s<=0)return null;const y=baja(x,z);return y<-.05?y:fondo(x,z)}
// hacia dónde queda el mar (unitario)
function haciaMar(x,z){const e=6,dx=S(x+e,z)-S(x-e,z),dz=S(x,z+e)-S(x,z-e),l=Math.hypot(dx,dz)||1;return[dx/l,dz/l]}
/* ---------- dibujo ---------- */
// la lámina del agua, en cuadros de 250 m sobre la ciudad: un solo rectángulo de 40 km pierde precisión de profundidad y se asoma sobre la arena
function lamina(THREE){const eje=(a,b)=>{const m=(a+b)/2,L=[-20000];for(let v=a;v<=b;v+=250)L.push(v-m);L.push(20000);return L},X=eje(WB[0],WB[2]),Z=eje(WB[1],WB[3]),g=new THREE.PlaneGeometry(1,1,X.length-1,Z.length-1),p=g.attributes.position;
  for(let j=0,k=0;j<Z.length;j++)for(let i=0;i<X.length;i++,k++)p.setXYZ(k,X[i],-Z[j],0);g.computeBoundingSphere();return g}
function dibujar(d){const {THREE,scene,TX,groundRaw,gmat,ANISO}=d;
  const T=F=>{const t=new THREE.DataTexture(F.tex,F.W,F.H,THREE.RGBAFormat);t.magFilter=t.minFilter=THREE.LinearFilter;t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;t.needsUpdate=true;return t};
  const U={mI:{value:T(IN)},mO:{value:T(OUT)},mR:{value:new THREE.Vector4(IN.x0,IN.z0,IN.W*IN.cell,IN.H*IN.cell)},mQ:{value:new THREE.Vector4(OUT.x0,OUT.z0,OUT.W*OUT.cell,OUT.H*OUT.cell)},mT:{value:0}};
  // x = metros hasta la orilla, y = playa, z = arena
  const GL='uniform sampler2D mI,mO;uniform vec4 mR,mQ;uniform float mT;\nvec3 mar(vec2 p){vec2 a=(p-mR.xy)/mR.zw,e=12./mR.zw;vec3 t=(a.x>e.x&&a.x<1.-e.x&&a.y>e.y&&a.y<1.-e.y)?texture2D(mI,a).rgb:texture2D(mO,(p-mQ.xy)/mQ.zw).rgb;return vec3((t.r*255.-127.5)*.5,t.gb);}\n';
  // el suelo: se corta en la orilla; donde hay playa le deja el sitio a la malla en bajada. La arena, beige y húmeda junto al agua
  const suelo=(m,orilla)=>{const prev=m.onBeforeCompile;m.alphaTest=0;m.onBeforeCompile=s=>{prev(s);Object.assign(s.uniforms,U);
      s.fragmentShader=GL+s.fragmentShader.replace('diffuseColor*=texelColor;',`vec3 mm=mar(vUv);${orilla?'':'if(mm.x>0.||mm.y>.02&&mm.x>-16.5)discard;'}
        float l1=dot(det,vec3(.4,.4,.2)),l2=dot(texture2D(detail,vUv/23.+.37).rgb,vec3(.4,.4,.2));vec3 are=vec3(.80,.735,.63)*(.40+.5*l1+.42*l2);
        float moj=smoothstep(-8.,-3.5,mm.x+3.*l2)*mm.y;are*=mix(vec3(1.),vec3(.70,.68,.67),moj);texelColor.rgb=mix(texelColor.rgb,are,smoothstep(.15,.85,mm.z));diffuseColor*=texelColor;`)};
    m.customProgramCacheKey=()=>'suelo'+(orilla?1:0)};
  const base=gmat.onBeforeCompile,om=gmat.clone();om.onBeforeCompile=base;suelo(gmat,false);suelo(om,true);
  // playa en bajada: cuadros de 4 m (8 m fuera del área detallada), en bloques, desde la arena seca hasta donde el agua ya no deja ver el fondo
  let tris=0,muros=0;
  for(const F of [IN,OUT]){const n=2,CQ=F.cell/2,B=F===IN?32:16,bl=new Map();
    for(let j=1;j<F.H-1;j++)for(let i=1;i<F.W-1;i++){const k=j*F.W+i;let bm=0,lo=99,hi=-99;for(const q of [k,k+1,k+F.W,k+F.W+1]){bm=Math.max(bm,F.b[q]);lo=Math.min(lo,F.S[q]);hi=Math.max(hi,F.S[q])}
      if(bm<.004||hi<-17||lo>34)continue;const x=F.x0+(i+.5)*F.cell,z=F.z0+(j+.5)*F.cell;if(F===OUT&&dentro(x,z)&&dentro(x+F.cell,z+F.cell))continue;if(F===IN&&!dentro(x,z)&&!dentro(x+F.cell,z+F.cell))continue;
      const key=(i/B|0)+'|'+(j/B|0);let g=bl.get(key);if(!g){g={p:[],n:[],u:[],i:[],m:new Map()};bl.set(key,g)}
      const v=(a,b)=>{const X=x+a*CQ,Z=z+b*CQ,kk=Math.round(X*4)*1e6+Math.round(Z*4);let q=g.m.get(kk);if(q!==undefined)return q;q=g.p.length/3;g.m.set(kk,q);const e=2,nx=groundRaw(X-e,Z)-groundRaw(X+e,Z),nz=groundRaw(X,Z-e)-groundRaw(X,Z+e),l=Math.hypot(nx,2*e,nz);const y0=groundRaw(X,Z);g.p.push(X,y0>-.05&&S(X,Z)>2?-3.4:y0,Z);g.n.push(nx/l,2*e/l,nz/l);g.u.push(X,Z);return q};
      for(let b=0;b<n;b++)for(let a=0;a<n;a++){const q=v(a,b),r=v(a+1,b),s=v(a,b+1),t=v(a+1,b+1);g.i.push(q,s,r,r,s,t)}}
    for(const g of bl.values()){const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(g.p,3));q.setAttribute('normal',new THREE.Float32BufferAttribute(g.n,3));q.setAttribute('uv',new THREE.Float32BufferAttribute(g.u,2));q.setIndex(g.i);q.computeBoundingSphere();
      const m=new THREE.Mesh(q,om);m.receiveShadow=true;m.matrixAutoUpdate=false;m.userData.noPiso=true;scene.add(m);tris+=g.i.length/3}
    // donde no hay playa: el borde de piedra (o de barro, en la ciénaga) que baja hasta el fondo
    const mb=new Map(),MB=F===IN?64:32;
    for(let j=0;j<F.H-1;j++)for(let i=0;i<F.W-1;i++){const k=j*F.W+i,c=[F.S[k],F.S[k+1],F.S[k+F.W+1],F.S[k+F.W]];const w=c.filter(q=>q>0).length;if(w===0||w===4)continue;if(F.b[k]>.55)continue;
      const x=F.x0+(i+.5)*F.cell,z=F.z0+(j+.5)*F.cell;if(F===OUT&&dentro(x,z)||F===IN&&!dentro(x,z))continue;const P=[[x,z],[x+F.cell,z],[x+F.cell,z+F.cell],[x,z+F.cell]],cr=[];
      for(let e=0;e<4;e++){const f=(e+1)%4;if(c[e]>0!==c[f]>0){const t=c[e]/(c[e]-c[f]);cr.push([P[e][0]+(P[f][0]-P[e][0])*t,P[e][1]+(P[f][1]-P[e][1])*t,c[e]>0])}}
      const key=(i/MB|0)+'|'+(j/MB|0);let g=mb.get(key);if(!g){g={p:[],u:[],c:[],n:[]};mb.set(key,g)}
      const barro=CD.waterName(x,z)!=='Mar Caribe'&&(CD.inPolyA(CD.CIENAGA,x+30,z)||CD.inPolyA(CD.CIENAGA,x-30,z)||CD.inPolyA(CD.CIENAGA,x,z+30)||CD.inPolyA(CD.CIENAGA,x,z-30)),col=barro?[.42,.36,.26]:[.72,.69,.62];
      for(let q=0;q+1<cr.length;q+=2){let a=cr[q],b=cr[q+1];if(a[2])[a,b]=[b,a];const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);if(L<.05)continue;const ya=groundRaw(a[0],a[1])+.02,yb=groundRaw(b[0],b[1])+.02,u0=(a[0]+a[1])/3,u1=u0+L/3;
        const [N0,N1]=haciaMar((a[0]+b[0])/2,(a[1]+b[1])/2),V=[[a[0],ya,a[1],u0,0],[a[0],-3.4,a[1],u0,1.1],[b[0],yb,b[1],u1,0],[b[0],-3.4,b[1],u1,1.1]];
        for(const e of [0,1,2,2,1,3]){g.p.push(V[e][0],V[e][1],V[e][2]);g.u.push(V[e][3],V[e][4]);g.c.push(...col);g.n.push(N0,0,N1)}}}
    const mm=window.__muroMat||(window.__muroMat=new THREE.MeshLambertMaterial({map:TX.coral_stone,vertexColors:true,side:THREE.DoubleSide}));
    for(const g of mb.values()){if(!g.p.length)continue;const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(g.p,3));q.setAttribute('normal',new THREE.Float32BufferAttribute(g.n,3));q.setAttribute('uv',new THREE.Float32BufferAttribute(g.u,2));q.setAttribute('color',new THREE.Float32BufferAttribute(g.c,3));q.computeBoundingSphere();
      const m=new THREE.Mesh(q,mm);m.matrixAutoUpdate=false;m.userData.noPiso=true;scene.add(m);muros+=g.p.length/9}}
  // espolones de piedra
  if(espolones.length){const g=new THREE.IcosahedronGeometry(1,0),p=g.attributes.position;for(let i=0;i<p.count;i++){const h=Math.sin(p.getX(i)*12.9+p.getY(i)*78.2+p.getZ(i)*37.7)*.14+1;p.setXYZ(i,p.getX(i)*h,p.getY(i)*h,p.getZ(i)*h)}g.computeVertexNormals();
    const gr=new Map();espolones.forEach((e,n)=>{const k=Math.floor(e[0]/160)+'|'+Math.floor(e[1]/160);if(!gr.has(k))gr.set(k,[]);gr.get(k).push([e,n])});
    const mt=new THREE.MeshLambertMaterial({map:TX.coral_stone}),O=new THREE.Object3D(),C=new THREE.Color(),H=(a,b)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5453;return s-Math.floor(s)};
    for(const L of gr.values()){const im=new THREE.InstancedMesh(g,mt,L.length*9);let q=0;for(const [e,n] of L)for(let r=0;r<9;r++){const s=1.15+H(n,r)*.75,x=e[0]+((r%3)-1)*2.7+(H(n,r+20)-.5)*1.6,z=e[1]+((r/3|0)-1)*2.7+(H(n,r+40)-.5)*1.6,d=S(x,z);
          O.position.set(x,clamp(-.15-d*.02+H(n,r+60)*.45,-1.2,.35)-(d>0?.55:0),z);O.rotation.set(H(n,r+80)*6,H(n,r+90)*6,H(n,r+100)*6);O.scale.set(s*1.15,s*.8,s);O.updateMatrix();im.setMatrixAt(q,O.matrix);const c=.62+H(n,r+110)*.3;im.setColorAt(q++,C.setRGB(c,c*.96,c*.88))}
      // la esfera de la malla es la de una sola piedra: se dibuja siempre que el bloque esté cerca
      im.frustumCulled=false;im.castShadow=false;im.receiveShadow=true;scene.add(im);d.tiles.push({m:im,x:L.reduce((a,b)=>a+b[0][0],0)/L.length,z:L.reduce((a,b)=>a+b[0][1],0)/L.length,cat:'tree'})}}
  /* el mar: verde claro y transparente en la orilla, más hondo afuera; franjas de espuma que vienen hacia la playa y brillo del sol */
  function agua(m){m.transparent=true;m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);
      s.vertexShader='varying vec2 vW;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xz;');
      s.fragmentShader='varying vec2 vW;\n'+GL+'vec2 onda;\n'+s.fragmentShader.replace('#include <map_fragment>',`vec3 mm=mar(vW);float S=mm.x,pl=mm.y;if(S<-6.)discard;float lej=1.-smoothstep(120.,420.,distance(vW,cameraPosition.xz));
        // el detalle solo se calcula donde se alcanza a ver: el agua llena media pantalla
        float r1=.6,r2=.6,r5=.6,r6=.6;if(lej>0.){r1=texture2D(map,vW/21.+mT*vec2(.012,.008)).g;r2=texture2D(map,vW.yx/9.3-mT*vec2(.017,.011)).g;}
        float r3=texture2D(map,vW/170.+mT*vec2(.0013,.0021)).g,r4=texture2D(map,vW/67.-mT*.004).g;
        float cer=1.-smoothstep(15.,60.,distance(vW,cameraPosition.xz));if(cer>0.){r5=texture2D(map,vW/3.7+mT*vec2(.03,-.022)).g;r6=texture2D(map,vW.yx/2.3-mT*vec2(.035,.02)).g;}
        onda=vec2(r1-r2,r2-r4)*lej+vec2(r5-r6,r6-r1)*cer*.8;
        vec3 hon=mix(vec3(.05,.27,.33),vec3(.06,.33,.38),smoothstep(.55,.7,r3)),som=vec3(.31,.53,.46),bah=vec3(.09,.29,.30);
        vec3 col=mix(som,hon,smoothstep(-2.,52.,S));col=mix(mix(bah,hon,smoothstep(40.,63.,S)*.5),col,pl);
        col*=.80+.34*(r1*.5+r2*.5)*lej+.2*(1.-lej)+(r5+r6-1.2)*.35*cer;
        // olas: cada cresta tiene el filo hacia la playa y la espuma se deshace detrás
        float esp=0.;if(pl>0.&&S<47.){float ond=sin(vW.x*.043+vW.y*.031)*.6+sin(vW.x*.017-vW.y*.052+1.7)*.8,ph=S/15.+mT*.1+ond*.32,f=fract(ph),id=floor(ph);
        float corta=smoothstep(.1,.55,.5+.5*sin(vW.x*.11+vW.y*.083+id*2.4)+(r4-.6)*2.);
        esp=smoothstep(0.,.035,f)*(1.-smoothstep(.03,.21,f))*corta*smoothstep(46.,30.,S)*smoothstep(-1.,5.,S);esp*=mix(.75,.25+1.5*smoothstep(.57,.70,mix(r5,r6,.5)+.02),cer)*(.5+.9*smoothstep(.55,.7,r1));
        // la lengua de espuma que sube y baja por la arena
        float bor=S+1.1*sin(vW.x*.21+vW.y*.17+mT*.5)+(r2-.6)*4.;esp=max(esp,(1.-smoothstep(.0,2.6,abs(bor-1.2)))*.85*smoothstep(.45,.65,r1+.05));
        esp=clamp(esp,0.,1.)*pl;}col=mix(col,vec3(.95,.98,.97),esp);
        diffuseColor.rgb*=col*1.16;diffuseColor.a=mix(1.,max(mix(.30,1.,smoothstep(0.,30.,S)),esp),smoothstep(0.,.3,pl));`)
       .replace('#include <normal_fragment_maps>','normal=normalize(normal+(viewMatrix*vec4(onda.x*1.6,0.,onda.y*1.6,0.)).xyz);')};
    m.customProgramCacheKey=()=>'mar2';m.needsUpdate=true}
  window.__orilla={tris,muros,espolones:espolones.length};return{agua,U,om}}
const espolones=IN.esp.map(k=>[MK.x0+(k%MK.w+.5)*MK.cell,MK.z0+(Math.floor(k/MK.w)+.5)*MK.cell]);
return{NIVEL,S,playa,arena,baja,fondo,lecho,haciaMar,espolones,IN,OUT,R0,dentro,perfil,dibujar,lamina}};
