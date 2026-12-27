/* Personas realistas: modelos con esqueleto, ropa recoloreable por piezas y animaciones de captura de movimiento
   adaptadas (retarget) al esqueleto de cada modelo. */
window.GENTE=function(THREE,G){
'use strict';
const TAU=Math.PI*2;
const strip=n=>n.replace(/^mixamorig:?/,'');
// parts: 0 skin, 1 top, 2 bottom, 3 shoes, 4 hat/glasses, 5 hair, 6 eyes/teeth (never tinted), 7 beard
const NP=8;

/* ---------- animation retarget (world-space rotation deltas, so rest poses may differ) ---------- */
function bonesOf(root){const m={};root.traverse(o=>{const n=strip(o.name);if(n&&!m[n]&&o!==root)m[n]=o});return m}
const _q=new THREE.Quaternion(),_q2=new THREE.Quaternion(),_v=new THREE.Vector3(),_m=new THREE.Matrix4();
function restState(root){root.updateMatrixWorld(true);const s=new Map();root.traverse(o=>{s.set(o,{q:o.quaternion.clone(),p:o.position.clone(),wq:o.getWorldQuaternion(new THREE.Quaternion()),wp:o.getWorldPosition(new THREE.Vector3())})});return s}
// el cuerpo es más ancho que el de la captura: los brazos se abren un poco para no meterse en el torso
const ARMOUT={};{const Z=new THREE.Vector3(0,0,1);for(const [n,a] of [['Arm',.2],['ForeArm',.12],['Hand',.06]]){ARMOUT['Left'+n]=new THREE.Quaternion().setFromAxisAngle(Z,a);ARMOUT['Right'+n]=new THREE.Quaternion().setFromAxisAngle(Z,-a)}}
function retarget(src,clip,tgt,fps){fps=fps||30;
  const srcRest=restState(src.scene),tgtRest=restState(tgt.scene);
  const sb=bonesOf(src.scene),tb=bonesOf(tgt.scene);
  const order=[];tgt.hips.traverse(o=>order.push(o));
  const mixer=new THREE.AnimationMixer(src.scene);const act=mixer.clipAction(clip);act.play();
  const n=Math.max(2,Math.round(clip.duration*fps)+1),times=new Float32Array(n);
  const vals=new Map();order.forEach(o=>vals.set(o,new Float32Array(n*4)));const hipP=new Float32Array(n*3);
  const sH=sb.Hips,tH=tgt.hips;const sr=srcRest.get(sH).wp,tr=tgtRest.get(tH).wp;const k=tr.y/Math.max(1e-3,sr.y);
  // the capture rig may face another way than the model: R turns source world space into target world space
  const tb0=bonesOf(tgt.scene);const lr=(b,st)=>{const a=st.get(b.LeftUpLeg).wp.clone().sub(st.get(b.RightUpLeg).wp);a.y=0;return a.normalize()};
  const R=new THREE.Quaternion().setFromUnitVectors(lr(sb,srcRest),lr(tb0,tgtRest));if(Math.abs(R.w)<1e-4&&Math.abs(R.y)<1e-4)R.set(0,1,0,0);const Ri=R.clone().invert();
  // first bend the target's rest pose so every bone points like the source's rest pose (A-pose vs T-pose)
  const AL=new Map(),primary=o=>o.children.find(c=>sb[strip(c.name)]);
  for(const o of order){const pa=AL.get(o.parent)||tgtRest.get(o.parent).wq;const cand=pa.clone().multiply(tgtRest.get(o).q);const s=sb[strip(o.name)],c=primary(o);
    if(s&&c&&o!==tH){const sc=sb[strip(c.name)];const ds=srcRest.get(sc).wp.clone().sub(srcRest.get(s).wp).applyQuaternion(R);const dt=c.position.clone().applyQuaternion(cand);
      if(ds.lengthSq()>1e-10&&dt.lengthSq()>1e-10){const sw=new THREE.Quaternion().setFromUnitVectors(dt.normalize(),ds.normalize());cand.premultiply(sw)}}
    AL.set(o,cand)}
  const W=new Map();
  for(let f=0;f<n;f++){const t=Math.min(clip.duration,f/fps);times[f]=t;mixer.setTime(t);src.scene.updateMatrixWorld(true);
    for(const o of order){const name=strip(o.name),s=sb[name];const tr0=tgtRest.get(o);const parentW=W.get(o.parent)||tgtRest.get(o.parent).wq;let wq;
      if(s){const sr0=srcRest.get(s);s.getWorldQuaternion(_q);_q2.copy(sr0.wq).invert();_q.multiply(_q2);wq=R.clone().multiply(_q).multiply(Ri).multiply(AL.get(o))}
      else wq=parentW.clone().multiply(tr0.q);
      if(ARMOUT[name])wq.premultiply(ARMOUT[name]);W.set(o,wq);const lq=parentW.clone().invert().multiply(wq);vals.get(o).set([lq.x,lq.y,lq.z,lq.w],f*4)}
    // hips translation, scaled to the target's leg length
    sH.getWorldPosition(_v);_v.sub(sr).applyQuaternion(R).multiplyScalar(k).add(tr);_m.copy(tH.parent.matrixWorld).invert();_v.applyMatrix4(_m);hipP.set([_v.x,_v.y,_v.z],f*3);W.delete(null)}
  act.stop();mixer.uncacheRoot(src.scene);
  // restore source rest pose
  for(const [o,r] of srcRest){o.quaternion.copy(r.q);o.position.copy(r.p)}src.scene.updateMatrixWorld(true);
  const tracks=[];for(const o of order){const v=vals.get(o);for(let f=1;f<n;f++){const a=(f-1)*4,b=f*4;if(v[a]*v[b]+v[a+1]*v[b+1]+v[a+2]*v[b+2]+v[a+3]*v[b+3]<0)for(let c=0;c<4;c++)v[b+c]*=-1}
    tracks.push(new THREE.QuaternionKeyframeTrack(o.name+'.quaternion',times,v))}
  tracks.push(new THREE.VectorKeyframeTrack(tH.name+'.position',times,hipP));
  return new THREE.AnimationClip(clip.name,clip.duration,tracks)}

/* ---------- cuerpos construidos por código (cuerpos.js): hombre y mujer con esqueleto completo y ropa en piezas ---------- */
const CB=window.CUERPOS(THREE),HD=window.CABEZAS(THREE);
const WHITE=new THREE.DataTexture(new Uint8Array([255,255,255,255]),1,1,THREE.RGBAFormat);WHITE.needsUpdate=true;
// tejido: ruido fino de hilos que se repite sobre toda la ropa, para que la tela no se vea plana
const WEAVE=(function(){const S=64,c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d');const d=g.createImageData(S,S);for(let y=0;y<S;y++)for(let x=0;x<S;x++){const i=(y*S+x)*4;const v=128+(((x+y)%4<2)?18:-18)+((x%2)?10:-10)+(Math.random()*44-22);d.data[i]=d.data[i+1]=d.data[i+2]=Math.max(0,Math.min(255,v));d.data[i+3]=255}g.putImageData(d,0,0);
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;return t})();
const col=(c)=>new THREE.Color(c);
const models={};
for(const k of ['m','f']){const rig=CB.makeRig(k);models[k]={kind:k,rig,clips:{},tgt:{scene:rig.root,hips:rig.bones.Hips}}}
// clips: caminar/correr/quieto de una captura, gestos de conversación de otra; se adaptan al esqueleto de cada modelo
const srcA={scene:G.animA.scene},srcB={scene:G.animB.scene};
const findClip=(g,n)=>g.animations.find(a=>a.name===n);
for(const k in models){const M=models[k],tgt=M.tgt;
  M.clips.idle=retarget(srcA,findClip(G.animA,'Idle'),tgt);M.clips.walk=retarget(srcA,findClip(G.animA,'Walk'),tgt);M.clips.run=retarget(srcA,findClip(G.animA,'Run'),tgt);
  M.clips.idle2=retarget(srcB,findClip(G.animB,'idle'),tgt);M.clips.agree=retarget(srcB,findClip(G.animB,'agree'),tgt);M.clips.shake=retarget(srcB,findClip(G.animB,'headShake'),tgt)}
const smooth=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
/* ---------- material: un color por pieza (piel, camiseta, pantalón, zapatos...) y estampados ---------- */
const NPART=10;
function makeMaterial(cols,X){const m=new THREE.MeshPhongMaterial({vertexColors:true,skinning:true,shininess:14,specular:0x1c1a18,side:THREE.DoubleSide});
  const U={pcA:{value:cols},uPat:{value:X.pat||WHITE},uPatOn:{value:X.pat?1:0},uPatB:{value:X.patB||WHITE},uPatBOn:{value:X.patB?1:0},uWeave:{value:WEAVE},uJersey:{value:X.jersey?1:0},uJk:{value:new THREE.Vector2(X.kx||1,X.ky||1)},uNeck:{value:X.neck||0},uShirt:{value:X.shirt?1:0},uJean:{value:X.jean?1:0},uHem:{value:new THREE.Vector2(X.hem||9,X.skirtY||9)}};m.userData.U=U;
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);
    s.vertexShader='attribute float aPart,aL;varying float vPart,vAL;varying vec3 vPC;varying vec3 vBind;varying vec2 vUv2;uniform vec3 pcA['+NPART+'];\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvBind=position;vUv2=uv;vPart=aPart;vAL=aL;vPC=pcA[int(aPart+0.5)];');
    // uNeck: 1 = V, 2 = escote redondo, 3 = camisa abierta, 4 = saco (deja ver la camisa). Las costuras se dibujan como líneas finas
    s.fragmentShader='uniform sampler2D uPat,uPatB,uWeave;uniform float uPatOn,uPatBOn,uJersey,uNeck,uShirt,uJean;uniform vec2 uJk,uHem;varying float vPart,vAL;varying vec3 vPC;varying vec3 vBind;varying vec2 vUv2;\nuniform vec3 pcA['+NPART+'];\n#define pcS pcA[8]\nfloat ln(float d,float w){return 1.0-smoothstep(w*0.45,w,abs(d));}\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    float pid=vPart+0.02;diffuseColor.rgb*=vPC;float yy=vBind.y/uJk.y,xx=abs(vBind.x)/uJk.x;
    bool top=pid>0.5&&pid<1.5,bot=pid>1.5&&pid<2.5,cloth=top||bot||(pid>7.5&&pid<8.5),front=vBind.z>0.0,trunk=vAL<0.5;
    // lo que queda tapado por la camisa o la falda no se dibuja: así la pierna no atraviesa la tela al caminar
    if(((bot||vAL<-0.5)&&yy>uHem.x+uShirt*0.03*min(1.0,pow(xx/0.2,2.2)))||(vAL<-0.5&&yy>uHem.y))discard;
    if(top&&trunk&&front){
      if(uNeck>0.5&&uNeck<1.5&&yy>1.262+xx*1.35)discard;
      if(uNeck>1.5&&uNeck<2.5&&length(vec2(xx/0.105,(yy-1.385)/0.13))<1.0)discard;
      if(uNeck>2.5&&uNeck<3.5&&yy>1.3+xx*1.1&&yy<1.6)discard;}
    if(top&&uPatOn>0.5)diffuseColor.rgb=texture2D(uPat,vUv2*7.0).rgb*vColor.r;
    else if(bot&&uPatBOn>0.5)diffuseColor.rgb=texture2D(uPatB,vUv2*6.0).rgb*vColor.r;
    if(top&&trunk&&front&&uNeck>3.5&&yy>1.03+xx*2.6)diffuseColor.rgb=pcS;
    if(uNeck>3.5&&top&&trunk&&front&&yy>1.03)diffuseColor.rgb*=1.0-0.45*ln(yy-1.03-xx*1.75,0.012)*step(yy,1.3);
    if(uJersey>0.5&&top){vec3 bl=vec3(0.0,0.22,0.58),rd=vec3(0.81,0.07,0.15);
      if(trunk&&yy>1.362)diffuseColor.rgb=bl;
      if(vAL>1.86)diffuseColor.rgb=vAL>1.93?bl:rd;
      if(trunk&&front){vec2 d=vec2(vBind.x-0.085*uJk.x,vBind.y-1.215*uJk.y);float r=length(d);if(r<0.03)diffuseColor.rgb=r<0.01?bl:(r<0.022?vec3(0.99,0.82,0.09):rd);}}
    if(uShirt>0.5&&top){float k=0.0;
      if(trunk){if(front&&yy<1.303){k+=ln(xx-0.017,0.002)*0.16;k+=ln(vBind.x-0.0185*uJk.x,0.0045)*0.42;}
        if(!front)k+=ln(yy-1.265,0.003)*0.4;}
      diffuseColor.rgb*=1.0-min(k,0.6);}
    if(uJean>0.5&&bot){float fz=front?1.0:0.0,k=0.0;
      // desgaste claro en muslos y rodillas, costados más oscuros
      float w=smoothstep(0.045,0.0,abs(xx-0.1))*(smoothstep(0.3,0.5,yy)*smoothstep(0.85,0.66,yy))*smoothstep(0.0,0.07,vBind.z);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.6+vec3(0.06,0.055,0.045),w*0.8);diffuseColor.rgb*=0.86+0.14*smoothstep(0.03,0.1,abs(vBind.z));
      if(front){k+=ln(length(vec2((xx-0.185)/1.15,yy-0.975))-0.085,0.003)*step(0.86,yy)*0.4;k+=ln(vBind.x-0.02,0.003)*step(0.83,yy)*0.35;}
      else{float px=abs(xx-0.092),py=yy-0.795;float bx=max(px-0.052,abs(py)-0.055+min(0.0,0.05-px)*0.25);k+=ln(bx,0.004)*0.5;k+=ln(yy-0.925-0.02*xx/0.1,0.003)*0.35;}
      k+=ln(yy-0.952,0.0028)*0.3+ln(yy-0.108,0.003)*0.35;diffuseColor.rgb*=1.0-min(k,0.6);}
    if(pid>2.5&&pid<3.5){float z=vBind.z/uJk.y,h=yy,k=0.0;k+=ln(z-0.142+h*0.35,0.0035)*step(0.036,h)*0.22;k+=ln(z+0.045-h*0.4,0.0035)*step(0.036,h)*0.2;k+=ln(h-0.018,0.003)*0.2;diffuseColor.rgb*=1.0-k;}
    if(cloth)diffuseColor.rgb*=0.92+0.16*texture2D(uWeave,vUv2*28.0).r;`).replace('#include <lights_fragment_begin>','#include <lights_fragment_begin>\nirradiance*=vPart<0.5?1.42:1.1;').replace('#include <specularmap_fragment>','float specularStrength=vPart>2.5&&vPart<3.5?1.6:(vPart>0.5&&vPart<2.5?0.35:1.0);')};
  m.customProgramCacheKey=()=>'cuerpo2';return m}
/* ---------- ropa a partir de los datos de la persona ---------- */
const GEO=new Map();
const NECK={v:1,scoop:2,open:3,jacket:4};
function outfit(sp,kind){const f=kind==='f';let top='tee',neck='crew';
  if(sp.suit)top=(sp.hem!==undefined&&sp.hem>.95)?'shirt':'jacket';else if(sp.topReg==='camisa'||sp.topReg==='guaya'||sp.sleeve===0&&sp.top&&!sp.jersey&&!sp.pat||(sp.pat&&!sp.jersey&&!f&&sp.shirtPat))top='shirt';
  if(top==='jacket')neck='jacket';else if(top==='shirt')neck='open';else if(sp.jersey)neck='v';else if(sp.fem===2||sp.topReg==='blouse')neck='scoop';
  let sleeve=sp.sleeve===undefined?1:sp.sleeve;if(sp.fem===2)sleeve=2;if(sp.topReg==='camisa')sleeve=1;
  const skirt=sp.skirt&&sp.skirtReg!=='skirt'?'skirt-'+(sp.skirt==='long'?'long':'short'):null;
  const bottom=skirt||(sp.noBottom||sp.fem===2?null:(sp.shorts?'shorts':'long'));
  const tuck=!!skirt||(sp.hem!==undefined&&sp.hem>.95&&top!=='jacket'&&sp.topReg!=='camisa');
  return{top,neck,sleeve,tuck,bottom,belt:!!sp.belt&&!f&&tuck&&!!bottom,buttons:top!=='tee',laces:true,hi:!!sp.hi}}
/* ---------- tatuaje y reloj del antebrazo izquierdo ---------- */
let TAT=null;function tattooTex(){if(TAT)return TAT;const W=512,H=512,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');const ink=a=>'rgba(58,34,20,'+a+')';
  // timón de barco con sus radios
  const cx=256,cy=178,R=118;g.lineCap='round';g.fillStyle=ink(.16);g.beginPath();g.arc(cx,cy,R,0,TAU);g.fill();
  g.strokeStyle=ink(.85);g.lineWidth=13;g.beginPath();g.arc(cx,cy,R,0,TAU);g.stroke();g.lineWidth=4;g.beginPath();g.arc(cx,cy,R-17,0,TAU);g.stroke();
  for(let i=0;i<16;i++){const a=i/16*TAU;g.lineWidth=i%2?6:9;g.strokeStyle=ink(.72);g.beginPath();g.moveTo(cx+Math.cos(a)*26,cy+Math.sin(a)*26);g.lineTo(cx+Math.cos(a)*(R-10),cy+Math.sin(a)*(R-10));g.stroke()}
  g.fillStyle=ink(.8);g.beginPath();g.arc(cx,cy,25,0,TAU);g.fill();
  // brújula sombreada debajo
  const by=398,r2=88;const gr=g.createRadialGradient(cx-24,by-26,8,cx,by,r2);gr.addColorStop(0,ink(.38));gr.addColorStop(1,ink(.82));g.fillStyle=gr;g.beginPath();g.arc(cx+8,by,r2,0,TAU);g.fill();g.strokeStyle=ink(.8);g.lineWidth=5;g.stroke();
  g.lineWidth=2.5;g.strokeStyle=ink(.6);for(const k of [.3,.65]){g.beginPath();g.ellipse(cx+8,by,r2*k,r2,0,0,TAU);g.stroke();g.beginPath();g.ellipse(cx+8,by,r2,r2*k,0,0,TAU);g.stroke()}
  // flores y hojas
  for(const [x,y,r] of [[396,268,34],[120,300,30],[392,342,24]]){for(let k=0;k<6;k++){const a=k/6*TAU;g.fillStyle=ink(.42);g.beginPath();g.ellipse(x+Math.cos(a)*r*.55,y+Math.sin(a)*r*.55,r*.5,r*.34,a,0,TAU);g.fill();g.strokeStyle=ink(.6);g.lineWidth=2;g.stroke()}g.fillStyle=ink(.75);g.beginPath();g.arc(x,y,r*.22,0,TAU);g.fill()}
  g.strokeStyle=ink(.6);g.lineWidth=5;g.beginPath();g.moveTo(380,86);g.lineTo(432,34);g.moveTo(400,98);g.lineTo(446,56);g.stroke();
  const t=new THREE.CanvasTexture(c);t.anisotropy=8;return TAT=t}
// se arman a lo largo del antebrazo en pose T (x = hacia la mano, y = afuera, z = pulgar) y van pegados a su hueso
function armTube(kind,g,x0,x1,a0,a1,e,nx,na){const L=CB.restPos(kind),E=L.LeftForeArm[0]-L.LeftArm[0],P=[],U=[],I=[];for(let i=0;i<=nx;i++)for(let j=0;j<=na;j++){const x=x0+(x1-x0)*i/nx,a=a0+(a1-a0)*j/na,r=CB.armR(kind,g,E+x)+e;P.push(x,Math.cos(a)*r,Math.sin(a)*r);U.push(j/na,1-i/nx)}
  for(let i=0;i<nx;i++)for(let j=0;j<na;j++){const a=i*(na+1)+j,b=a+1,c=a+na+1,d=c+1;I.push(a,b,c,b,d,c)}const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(P,3));G.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));G.setIndex(I);G.computeVertexNormals();const n=G.attributes.normal;let s=0;for(let i=0;i<n.count;i++)s+=n.getY(i)*P[i*3+1]+n.getZ(i)*P[i*3+2];if(s<0){for(let i=0;i<I.length;i+=3){const q=I[i];I[i]=I[i+1];I[i+1]=q}G.setIndex(I);G.computeVertexNormals()}return G}
function tattoo(ch,kind,g){const m=new THREE.Mesh(armTube(kind,g,.012,.17,-.75,1.95,.0012,12,20),new THREE.MeshPhongMaterial({map:tattooTex(),transparent:true,depthWrite:false,shininess:10,specular:0x141210,polygonOffset:true,polygonOffsetFactor:-1}));m.name='tatuaje';ch.bones.LeftForeArm.add(m);ch.props.push(m)}
function watch(ch,kind,g){const L=CB.restPos(kind),x=L.LeftHand[0]-L.LeftForeArm[0]-.022,G=new THREE.Group(),ph=(c,s,sp)=>new THREE.MeshPhongMaterial({color:c,shininess:s,specular:sp,side:THREE.DoubleSide});
  const r=CB.armR(kind,g,L.LeftForeArm[0]-L.LeftArm[0]+x);G.add(new THREE.Mesh(armTube(kind,g,x-.014,x+.014,0,TAU,.0085,4,28),ph('#17181b',20,0x222222)));
  const a=.62,H=new THREE.Group();H.rotation.x=a;const bx=(w,h,d,y,m)=>{const q=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);q.position.set(x,r+y+.004,0);H.add(q)};bx(.04,.013,.036,.006,ph('#8d9299',90,0xaaaaaa));bx(.034,.004,.03,.0135,ph('#0c1118',140,0x9fb4cc));G.add(H);ch.bones.LeftForeArm.add(G);ch.props.push(G)}
/* ---------- instancias ---------- */
function create(sp){const kind=sp.model||'m';const M=models[kind];const O=outfit(sp,kind);const g0=sp.build===undefined?.4:sp.build;const key=kind+g0+JSON.stringify(O);let geo=GEO.get(key);if(!geo){geo=CB.build(kind,g0,O);GEO.set(key,geo)}
  const rig=CB.makeRig(kind),root=rig.root,bones=rig.bones;const skel=new THREE.Skeleton(rig.list,rig.inv);
  const sk=col(sp.skin||'#8d5a3b');const hairC=sp.hairC||'#1b1310';
  const cols=[sk,col(sp.top||'#ffffff'),col(sp.bottom||'#333333'),col(sp.shoes||'#222222'),col(sp.hatC||'#e9dcb0'),col(hairC),col('#ffffff'),col(hairC),col(sp.shirtC||'#f4f2ee'),col(sp.beltC||'#3b2416')];
  const mat=makeMaterial(cols,{pat:sp.pat,patB:sp.patB,jersey:sp.jersey,kx:CB.SC[kind].x,ky:CB.SC[kind].y,neck:NECK[O.neck]||0,shirt:O.top==='shirt',hem:O.tuck||!O.bottom||O.bottom.startsWith('skirt')?0:(O.top==='jacket'?.8:O.top==='shirt'?.768:kind==='f'?.87:.82)+.004,skirtY:O.bottom==='skirt-long'?.2:O.bottom==='skirt-short'?.58:sp.skirt?.3:0,jean:!!sp.patB&&(O.bottom==='long'||O.bottom==='shorts')&&sp.jean});
  const mesh=new THREE.SkinnedMesh(geo,mat);mesh.name='cuerpo';root.add(mesh);root.updateMatrixWorld(true);mesh.bind(skel,new THREE.Matrix4());mesh.castShadow=true;mesh.receiveShadow=false;mesh.frustumCulled=true;
  const mixer=new THREE.AnimationMixer(root);const A={};for(const k in M.clips){A[k]=mixer.clipAction(M.clips[k]);A[k].play();A[k].setEffectiveWeight(0)}
  A.idle.setEffectiveWeight(1);
  const g=new THREE.Group();g.add(root);const s=sp.scale||1;root.scale.multiplyScalar(s);
  const rest={};for(const n in bones)rest[n]=bones[n].quaternion.clone();
  // barba: completa, candado o bigote (si no viene dicha, se escoge al azar)
  const br=Math.random(),bv=sp.beard&&kind==='m'?(typeof sp.beard==='string'?sp.beard:br<.6?'full':br<.88?'goatee':'stache'):null;
  const hr=sp.hair&&Object.assign({},sp.hair);if(hr&&kind==='m'&&!hr.cut&&hr.style!=='afro')hr.cut=['corto','corto','rizos','rizos','rapado','copete'][Math.floor(Math.random()*6)];
  const H=HD.make({kind,shape:sp.shape,hi:sp.hi,skin:sp.skin,beard:bv,hair:hr,hairC,covered:sp.covered,iris:sp.iris});
  // cabeza: un grupo pegado al hueso, con el origen en la línea de los ojos (los sombreros y gafas van ahí mismo)
  const e=CB.EYE[kind],h0=CB.restPos(kind).Head;H.group.position.set(-h0[0],e.y-h0[1],e.z-h0[2]);H.group.scale.setScalar(e.s);bones.Head.add(H.group);
  const ch={mesh:g,root,skin:mesh,mixer,A,bones,rest,sp,model:kind,build:g0,head:H.group,face:H.face,hairMesh:H.hair,phase:Math.random()*10,talk:0,talkT:0,w:{idle:1,walk:0,run:0},props:[]};
  if(sp.tattoo)tattoo(ch,kind,g0);if(sp.watch)watch(ch,kind,g0);return ch}
function headProp(ch,obj,x,y,z){obj.position.set(x,y,z);ch.head.add(obj);ch.props.push(obj);return obj}


/* ---------- sombras solo para la gente cercana: cada persona animada pesa unos 16.000 triángulos y la sombra la dibuja otra vez ---------- */
const SHC={x:0,z:0,d2:Infinity};
function setShadowCenter(x,z,d){SHC.x=x;SHC.z=z;SHC.d2=d*d}
function shadowByDistance(ch){const e=ch.skin.matrixWorld.elements,dx=e[12]-SHC.x,dz=e[14]-SHC.z;const on=dx*dx+dz*dz<SHC.d2;
  if(ch.skin.castShadow!==on){ch.skin.castShadow=on;ch.face.castShadow=on;if(ch.hairMesh)ch.hairMesh.castShadow=on}}
/* ---------- pose overrides on top of the captured motion: aim bones along directions in character space ---------- */
const _a=new THREE.Vector3(),_b=new THREE.Vector3(),_pw=new THREE.Quaternion(),_mq=new THREE.Quaternion(),_sw=new THREE.Quaternion();
function aim(ch,name,x,y,z,blend){const b=ch.bones[name];if(!b)return;const c=b.children.find(o=>o.isBone);if(!c)return;
  b.updateMatrixWorld(true);b.getWorldPosition(_a);c.getWorldPosition(_b);_b.sub(_a).normalize();
  ch.mesh.getWorldQuaternion(_mq);const want=new THREE.Vector3(x,y,z).normalize().applyQuaternion(_mq);
  _sw.setFromUnitVectors(_b,want);if(blend!==undefined&&blend<1)_sw.slerp(new THREE.Quaternion(),1-blend);
  b.parent.getWorldQuaternion(_pw);const inv=_pw.clone().invert();b.quaternion.premultiply(inv.multiply(_sw).multiply(_pw));b.updateMatrixWorld(true)}
const POSES={
  sit(ch){// seated: thighs forward, shins down, hands forward on a wheel / handlebar
    aim(ch,'LeftUpLeg',.12,-.12,1);aim(ch,'RightUpLeg',-.12,-.12,1);aim(ch,'LeftLeg',.02,-1,.25);aim(ch,'RightLeg',-.02,-1,.25);
    aim(ch,'LeftArm',.22,-.55,.8);aim(ch,'RightArm',-.22,-.55,.8);aim(ch,'LeftForeArm',-.25,.15,1);aim(ch,'RightForeArm',.25,.15,1)},
  car(ch){// seated in a car: knees up and shins forward under the dashboard, so the feet stay inside the floor
    aim(ch,'LeftUpLeg',.1,.12,1);aim(ch,'RightUpLeg',-.1,.12,1);aim(ch,'LeftLeg',.02,-.42,.9);aim(ch,'RightLeg',-.02,-.42,.9);
    aim(ch,'LeftArm',.22,-.5,.8);aim(ch,'RightArm',-.22,-.5,.8);aim(ch,'LeftForeArm',-.25,.2,1);aim(ch,'RightForeArm',.25,.2,1)},
  bowl(ch){aim(ch,'RightArm',-.3,.95,.05,.9);aim(ch,'RightForeArm',.75,.55,0,.9)},
  hips(ch){aim(ch,'LeftArm',.6,-.75,-.12,.9);aim(ch,'RightArm',-.6,-.75,-.12,.9);aim(ch,'LeftForeArm',-.75,-.35,.45,.9);aim(ch,'RightForeArm',.75,-.35,.45,.9)},
  wave(ch,t){aim(ch,'RightArm',-.55,.8,.2,.95);aim(ch,'RightForeArm',-.15+Math.sin(t*8)*.45,1,.25,.95)},
  cooler(ch){},
  // agente de tránsito dirigiendo: un brazo extendido (pare) y el otro haciendo señas para que pasen
  traffic(ch,t){const s=Math.sin(t*2.6);aim(ch,'RightArm',-1,.08,.12,.95);aim(ch,'RightForeArm',-.85,.5,.1,.95);aim(ch,'LeftArm',.45,.05+.12*s,.88,.95);aim(ch,'LeftForeArm',.05-.8*Math.max(0,s),.25,1,.95)},
};
// blend idle / walk / run by speed (m/s); clips are time-scaled so the feet match the ground speed
function animate(ch,speed,dt,pose,far){const A=ch.A,t=(ch.clock=(ch.clock||0)+dt);
  shadowByDistance(ch);
  if(pose==='sit'||pose==='car'){for(const k in A)A[k].setEffectiveWeight(k==='idle2'?1:0);ch.mixer.update(dt);POSES[pose](ch);return}
  const walkW=Math.min(1,Math.max(0,(speed-.15)/.9)),runW=Math.min(1,Math.max(0,(speed-2.6)/2));
  const wi=1-walkW,ww=walkW*(1-runW),wr=walkW*runW;
  // standing people sometimes gesture as if chatting
  ch.talkT-=dt;if(ch.talkT<=0){ch.talkT=3+Math.random()*7;ch.talk=pose==='talk'||pose===''&&speed<.1&&Math.random()<.35?(Math.random()<.5?1:2):0}
  const tk=ch.talk&&wi>.9?1:0;ch.w.tk=(ch.w.tk||0)+(tk-(ch.w.tk||0))*Math.min(1,dt*3);
  A.idle.setEffectiveWeight(wi*(1-ch.w.tk)*(ch.sp.model==='f'?.4:.7));A.idle2.setEffectiveWeight(wi*(1-ch.w.tk)*(ch.sp.model==='f'?.6:.3));
  A.agree.setEffectiveWeight(ch.talk===1?wi*ch.w.tk:0);A.shake.setEffectiveWeight(ch.talk===2?wi*ch.w.tk:0);
  A.walk.setEffectiveWeight(ww);A.run.setEffectiveWeight(wr);
  const ws=speed/1.35,rs=speed/5.2;A.walk.timeScale=Math.max(.5,ws);A.run.timeScale=Math.max(.6,rs);
  // keep run in phase with walk
  if(wr>0&&ww>0){const p=A.walk.time/A.walk.getClip().duration;A.run.time=p*A.run.getClip().duration}
  ch.mixer.update(far?dt:dt);
  const P=POSES[pose];if(P)P(ch,t)}

/* ---------- props attached to bones (metres, in the bone's frame scaled back to world size) ---------- */
// attach at a point given in character space (metres, bind pose); the holder keeps the character's axes
function attachAt(ch,boneName,obj,X,Y,Z){const b=ch.bones[boneName];if(!b)return;ch.mesh.updateMatrixWorld(true);const holder=new THREE.Group();b.add(holder);
  const desired=new THREE.Matrix4().multiplyMatrices(ch.mesh.matrixWorld,new THREE.Matrix4().makeTranslation(X,Y,Z));const local=new THREE.Matrix4().copy(b.matrixWorld).invert().multiply(desired);
  local.decompose(holder.position,holder.quaternion,holder.scale);holder.add(obj);ch.props.push(obj);return obj}
function attach(ch,boneName,obj,x,y,z,rx,ry,rz){const b=ch.bones[boneName];if(!b)return;ch.root.updateMatrixWorld(true);const ws=b.getWorldScale(new THREE.Vector3()).x/ch.root.scale.x;
  const holder=new THREE.Group();holder.scale.setScalar(1/ws);b.add(holder);obj.position.set(x,y,z);obj.rotation.set(rx||0,ry||0,rz||0);holder.add(obj);ch.props.push(obj);return obj}

return{HIP:CB.HIP,vestGeo:CB.vestGeo,torsoR:CB.torsoR,headProp,create,animate,attach,attachAt,models,POSES,aim,setShadowCenter}};
