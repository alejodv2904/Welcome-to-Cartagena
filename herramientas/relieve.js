/* Genera relieve.js: el relieve real de toda Cartagena (La Popa, Albornoz, Loma de Marion, Los Cerros / El Bosque,
   San Pedro Mártir, Henequén, las lomas hacia Turbaco, Tierra Bomba…) como una cuadrícula de alturas de 20 m sobre CIUDAD.WORLD.
   Fuente: FABDEM V1-2 (Hawker et al. 2022, Universidad de Bristol, licencia CC BY-NC-SA 4.0): el modelo Copernicus GLO-30
   (2011-2015, 1″ ≈ 30 m) con los edificios y los árboles quitados, es decir, el suelo desnudo.
   https://data.bris.ac.uk/data/dataset/s5hqmjcdj8yo2ibzi9b4ew3sn — sin clave. Del zip de 360 MB solo se baja, por rangos,
   el mosaico N10W076 (~9 MB), que cubre toda la ciudad.
   Uso:   node herramientas/relieve.js [carpeta-cache]      (descarga a la carpeta el mosaico si falta)
   Antes se usaba el SRTM (un modelo de superficie, con edificios y árboles) y se le quitaban las protuberancias angostas con una
   apertura de 100 m: eso también se comía las lomas angostas (Sucre, Henequén, El Country, El Rodeo…). Con el suelo desnudo no hace
   falta: solo se suaviza el ruido, se descuenta el «piso» de la ciudad plana y la orilla baja a nivel del mar.
   El Castillo de San Felipe se levanta sobre su propio cerro modelado a mano: ahí se conserva el relieve anterior. */
'use strict';
const fs=require('fs'),path=require('path'),zlib=require('zlib');
global.window={};
require(path.join(__dirname,'..','mapa.js'));require(path.join(__dirname,'..','ciudad-osm.js'));require(path.join(__dirname,'..','ciudad.js'));
const MAP=window.MAPA,CD=window.CIUDAD;
const ORIGIN=MAP.origin,KX=111320*Math.cos(ORIGIN[0]*Math.PI/180),KZ=110600;   // = toG de herramientas/ciudad-osm.js
const toLL=(x,z)=>[ORIGIN[0]-z/KZ,ORIGIN[1]+x/KX];
const WORLD=CD.WORLD,G=20,NX=Math.round((WORLD[2]-WORLD[0])/G)+1,NZ=Math.round((WORLD[3]-WORLD[1])/G)+1;
const CACHE=process.argv[2]||path.join(__dirname,'.relieve-cache');
fs.mkdirSync(CACHE,{recursive:true});

// ---- FABDEM: el mosaico de 1°×1° que contiene a Cartagena, sacado del zip por rangos HTTP ----
const ZIP='https://data.bris.ac.uk/datasets/s5hqmjcdj8yo2ibzi9b4ew3sn/N10W080-N20W070_FABDEM_V1-2.zip',TILE='N10W076_FABDEM_V1-2.tif';
async function range(a,b){const r=await fetch(ZIP,{headers:{Range:`bytes=${a}-${b}`}});if(r.status!==206)throw Error('HTTP '+r.status);return Buffer.from(await r.arrayBuffer())}
async function fabdem(){const f=path.join(CACHE,TILE);if(fs.existsSync(f))return fs.readFileSync(f);
  const h=await fetch(ZIP,{method:'HEAD'});const size=+h.headers.get('content-length');
  const tail=await range(size-65536,size-1);let i=tail.lastIndexOf(Buffer.from('PK\x05\x06','latin1'));if(i<0)throw Error('zip sin directorio');
  let cdSize=tail.readUInt32LE(i+12),cdOff=tail.readUInt32LE(i+16);const j=tail.lastIndexOf(Buffer.from('PK\x06\x06','latin1'));
  if(j>=0){cdSize=Number(tail.readBigUInt64LE(j+40));cdOff=Number(tail.readBigUInt64LE(j+48))}
  const cd=await range(cdOff,cdOff+cdSize-1);
  for(let p=0;p<cd.length&&cd.readUInt32LE(p)===0x02014b50;){const meth=cd.readUInt16LE(p+10),nl=cd.readUInt16LE(p+28),el=cd.readUInt16LE(p+30),cl=cd.readUInt16LE(p+32);
    let csz=cd.readUInt32LE(p+20),off=cd.readUInt32LE(p+42);const name=cd.toString('utf8',p+46,p+46+nl);
    // zip64: los campos en 0xFFFFFFFF van en el extra 0x0001 (tamaño descomprimido, comprimido, desplazamiento, en ese orden)
    for(let e=p+46+nl;e<p+46+nl+el;){const id=cd.readUInt16LE(e),n=cd.readUInt16LE(e+2);if(id===1){let q=e+4;if(cd.readUInt32LE(p+24)===0xffffffff)q+=8;
        if(csz===0xffffffff){csz=Number(cd.readBigUInt64LE(q));q+=8}if(off===0xffffffff)off=Number(cd.readBigUInt64LE(q))}e+=4+n}
    if(name.endsWith(TILE)){const lh=await range(off,off+29),d0=off+30+lh.readUInt16LE(26)+lh.readUInt16LE(28);
      let d=await range(d0,d0+csz-1);if(meth===8)d=zlib.inflateRawSync(d);else if(meth!==0)throw Error('método zip '+meth);fs.writeFileSync(f,d);return d}
    p+=46+nl+el+cl}
  throw Error(TILE+' no está en el zip')}
// ---- GeoTIFF mínimo: float32 en mosaicos, deflate, predictor horizontal (así viene FABDEM) ----
function tiff(buf){if(buf.toString('latin1',0,2)!=='II')throw Error('TIFF big-endian no soportado');const ifd=buf.readUInt32LE(4),n=buf.readUInt16LE(ifd),T={};
  const SZ={3:2,4:4,12:8,16:8};
  for(let k=0;k<n;k++){const e=ifd+2+k*12,tag=buf.readUInt16LE(e),ty=buf.readUInt16LE(e+2),cnt=buf.readUInt32LE(e+4),sz=SZ[ty]||1,at=cnt*sz<=4?e+8:buf.readUInt32LE(e+8),v=[];
    for(let q=0;q<cnt;q++)v.push(ty===3?buf.readUInt16LE(at+q*2):ty===4?buf.readUInt32LE(at+q*4):ty===12?buf.readDoubleLE(at+q*8):buf[at+q]);T[tag]=v}
  const W=T[256][0],H=T[257][0],tw=T[322][0],th=T[323][0],comp=T[259][0],pred=(T[317]||[1])[0],offs=T[324],cnts=T[325],sc=T[33550],tp=T[33922];
  if(T[258][0]!==32||T[339][0]!==3||(comp!==8&&comp!==32946&&comp!==1))throw Error('TIFF no soportado');
  const out=new Float32Array(W*H),ta=Math.ceil(W/tw);
  offs.forEach((o,k)=>{let d=buf.subarray(o,o+cnts[k]);if(comp!==1)d=zlib.inflateSync(d);const u=new Uint32Array(d.buffer.slice(d.byteOffset,d.byteOffset+tw*th*4));
    if(pred===2)for(let y=0;y<th;y++)for(let x=1;x<tw;x++)u[y*tw+x]=(u[y*tw+x]+u[y*tw+x-1])>>>0;
    const f=new Float32Array(u.buffer),X0=(k%ta)*tw,Y0=Math.floor(k/ta)*th;
    for(let y=0;y<th&&Y0+y<H;y++)for(let x=0;x<tw&&X0+x<W;x++)out[(Y0+y)*W+X0+x]=f[y*tw+x]});
  return{W,H,d:out,lon0:tp[3],lat0:tp[4],dl:sc[0],dt:sc[1]}}

// agua: la misma que usa el juego (máscara de mapa.js en el área detallada, ciudad.js afuera)
const MK=MAP.mask,MW=MK.w,MH=MK.h,water=new Uint8Array(MW*MH);
MK.runs.forEach((row,j)=>{let i=0,w=false;for(const n of row){if(w)water.fill(1,j*MW+i,j*MW+i+n);i+=n;w=!w}});
function isWater(x,z){const i=Math.floor((x-MK.x0)/MK.cell),j=Math.floor((z-MK.z0)/MK.cell);if(i>=0&&j>=0&&i<MW&&j<MH)return water[j*MW+i]===1;return!CD.outerLand(x,z)}
function inPoly(p,x,z){let c=false;for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){const xi=p[i],zi=p[i+1],xj=p[j],zj=p[j+1];if(((zi>z)!==(zj>z))&&(x<(xj-xi)*(z-zi)/(zj-zi)+xi))c=!c}return c}
function polyDist(p,x,z){if(inPoly(p,x,z))return 0;let d=1e9;for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){const ax=p[j],az=p[j+1],dx=p[i]-ax,dz=p[i+1]-az,l2=dx*dx+dz*dz||1,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/l2));d=Math.min(d,Math.hypot(ax+dx*t-x,az+dz*t-z))}return d}

(async()=>{
  const F=tiff(await fabdem());console.log(`FABDEM ${F.W}×${F.H}, ${F.lat0}°N ${F.lon0}°E`);
  const px=(la,lo)=>[(lo-F.lon0)/F.dl-.5,(F.lat0-la)/F.dt-.5];
  function elev(la,lo){const [x,y]=px(la,lo),x0=Math.floor(x),y0=Math.floor(y),fx=x-x0,fy=y-y0,A=(a,b)=>{const v=F.d[b*F.W+a];return v>-1000?v:0};
    return(A(x0,y0)*(1-fx)+A(x0+1,y0)*fx)*(1-fy)+(A(x0,y0+1)*(1-fx)+A(x0+1,y0+1)*fx)*fy}
  const N=NX*NZ,E=new Float32Array(N),L=new Uint8Array(N);
  for(let b=0;b<NZ;b++)for(let a=0;a<NX;a++){const x=WORLD[0]+a*G,z=WORLD[1]+b*G,[la,lo]=toLL(x,z);E[b*NX+a]=Math.max(0,elev(la,lo));L[b*NX+a]=isWater(x,z)?0:1}
  const at=(A,a,b)=>A[Math.min(NZ-1,Math.max(0,b))*NX+Math.min(NX-1,Math.max(0,a))];
  const avg=(A,r)=>{const T=new Float32Array(N),O=new Float32Array(N);   // promedio separable
    for(let b=0;b<NZ;b++)for(let a=0;a<NX;a++){let v=0;for(let k=-r;k<=r;k++)v+=at(A,a+k,b);T[b*NX+a]=v/(2*r+1)}
    for(let b=0;b<NZ;b++)for(let a=0;a<NX;a++){let v=0;for(let k=-r;k<=r;k++)v+=at(T,a,b+k);O[b*NX+a]=v/(2*r+1)}
    return O};
  const probe=(n,A)=>{const P={'Torre del Reloj':[0,0],'Cima de La Popa':[2568,369],'Bocagrande':[-1100,2200],'Manga':[800,1300]};
    console.log(n,Object.entries(P).map(([k,[x,z]])=>k+' '+at(A,Math.round((x-WORLD[0])/G),Math.round((z-WORLD[1])/G)).toFixed(1)).join(' · '))};
  probe('FABDEM:',E);
  // represas, estanques y lagunas en lo alto (Turbaco, Albornoz, Sucre…): agua que no toca el mar y cuya superficie está a más de 3 m.
  // No bajan al nivel del mar como la orilla (dejaban un cráter): su fondo queda 0.8 m bajo su nivel real y el juego dibuja el agua ahí
  const PONDS=[];{const C=new Int32Array(N).fill(-1);
    for(let s=0;s<N;s++){if(L[s]||C[s]>=0)continue;const q=[s];C[s]=s;let borde=false;
      for(let k=0;k<q.length;k++){const i=q[k],a=i%NX,b=(i-a)/NX;if(a===0||b===0||a===NX-1||b===NZ-1)borde=true;
        for(const [da,db] of [[1,0],[-1,0],[0,1],[0,-1]]){const A=a+da,B=b+db;if(A<0||B<0||A>=NX||B>=NZ)continue;const j=B*NX+A;if(!L[j]&&C[j]<0){C[j]=s;q.push(j)}}}
      if(borde||q.length>5000)continue;const v=q.map(i=>E[i]).sort((a,b)=>a-b),lv=v[v.length>>1];if(lv<=3)continue;
      for(const i of q)L[i]=1;PONDS.push({cells:q,lv})}
    console.log(`${PONDS.length} represas y estanques en alto (${PONDS.reduce((n,p)=>n+p.cells.length,0)} nodos)`)}
  // 1) suavizado del ruido del modelo (60 m); en lo alto (> 25 m) vuelve a la forma original para no limar las cimas
  let H=avg(E,1);
  for(let i=0;i<N;i++){const t=Math.min(1,Math.max(0,(H[i]-25)/35)),s=t*t*(3-2*t);H[i]+=(Math.max(H[i],E[i])-H[i])*s}
  probe('suave:',H);
  // 2) la ciudad baja (1-3 m reales) queda plana, a nivel 0 como en el juego: se descuenta un piso de 3 m con transición suave
  //    (4 m menos a los 5 m); más arriba el descuento baja a 2 m, la altura real de la ciudad sobre el mar, para que las lomas
  //    conserven su altura sobre ella (con el SRTM se descontaban 6 m, que compensaban casas y árboles)
  const FL=3,KN=2,sm=(a,b,v)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t)};
  for(let i=0;i<N;i++){const v=H[i],h=v-FL;H[i]=h<=0?0:h<KN?h*h/(2*KN):v-(FL+KN/2)+2*sm(5,25,v)}
  // 3) la orilla baja al nivel del mar (distancia al agua en celdas, 80 m de transición)
  const D=new Float32Array(N).fill(1e9),Q=[];for(let i=0;i<N;i++)if(!L[i]){D[i]=0;Q.push(i)}
  for(let q=0;q<Q.length;q++){const i=Q[q],a=i%NX,b=(i-a)/NX;for(const [da,db] of [[1,0],[-1,0],[0,1],[0,-1]]){const A=a+da,B=b+db;if(A<0||B<0||A>=NX||B>=NZ)continue;const j=B*NX+A;if(D[j]>D[i]+1){D[j]=D[i]+1;Q.push(j)}}}
  for(let i=0;i<N;i++){const t=Math.min(1,Math.max(0,(D[i]-1)/4));H[i]*=t*t*(3-2*t)}
  // las represas: el agua a su nivel (con el mismo descuento de la ciudad), el fondo 0.8 m más abajo
  const lvG=v=>{const h=v-FL;return h<=0?0:h<KN?h*h/(2*KN):v-(FL+KN/2)+2*sm(5,25,v)};
  const PO=PONDS.map(p=>{const lv=Math.max(.8,lvG(p.lv));for(const i of p.cells)H[i]=Math.max(0,lv-.8);return[+lv.toFixed(2),p.cells]});
  // 4) el cerro del Castillo de San Felipe: el castillo está modelado a mano sobre el relieve anterior; ahí se conserva (60 m de transición)
  const OLD=path.join(__dirname,'..','relieve.js'),CP=MAP.castle||[];
  if(CP.length&&fs.existsSync(OLD)){const ctx={window:{}};require('vm').runInNewContext(fs.readFileSync(OLD,'utf8'),ctx);const o=ctx.window.RELIEVE;
    if(o.x0===WORLD[0]&&o.z0===WORLD[1]&&o.cell===G&&o.nx===NX&&o.nz===NZ){const ob=Buffer.from(o.d,'base64');let nk=0;
      for(let b=0;b<NZ;b++)for(let a=0;a<NX;a++){const x=WORLD[0]+a*G,z=WORLD[1]+b*G,d=polyDist(CP,x,z);if(d>=100)continue;const w=d<=40?1:1-(d-40)/60,i=b*NX+a,ho=(ob[i]/255)**2*o.hmax;
        H[i]+=(ho-H[i])*w*w*(3-2*w);nk++}
      console.log(`Castillo de San Felipe: ${nk} nodos con el relieve anterior`)}}
  probe('final:',H);
  let mx=0;for(let i=0;i<N;i++)mx=Math.max(mx,H[i]);const HMAX=Math.ceil(mx);
  const V=new Uint8Array(N);let nz=0;for(let i=0;i<N;i++){V[i]=Math.round(Math.sqrt(H[i]/HMAX)*255);if(V[i])nz++}
  console.log(`altura máxima ${HMAX} m · ${(100*nz/N).toFixed(1)}% de la cuadrícula con relieve`);
  const out=`/* Relieve real de Cartagena (generado con herramientas/relieve.js; no editar a mano).
   Cuadrícula de ${NX}×${NZ} nodos cada ${G} m sobre CIUDAD.WORLD; altura = (byte/255)² × ${HMAX} m.
   Datos de elevación: FABDEM V1-2 (Hawker et al. 2022, Universidad de Bristol, CC BY-NC-SA 4.0), el Copernicus GLO-30 sin edificios ni árboles. */
window.RELIEVE={x0:${WORLD[0]},z0:${WORLD[1]},cell:${G},nx:${NX},nz:${NZ},hmax:${HMAX},d:'${Buffer.from(V).toString('base64')}',
  // represas y estanques en alto: [nivel del agua, nodos de la cuadrícula]
  represas:${JSON.stringify(PO)}};
`;
  fs.writeFileSync(OLD,out);console.log('relieve.js',(out.length/1024).toFixed(0),'KB')})().catch(e=>{console.error(e);process.exit(1)});
