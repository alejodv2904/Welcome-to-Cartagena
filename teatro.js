/* Teatro Heredia por dentro, a partir de fotos: la sala en herradura con la platea de sillas rojas, tres pisos de palcos de madera oscura con
   celosías, columnas blancas y dorados, la lámpara de cristal, el cielo pintado, y el escenario con su telón de flores (una versión propia,
   inspirada en el de Enrique Grau) bajo el medallón de la India Catalina. En la platea se puede ver la función: se apagan las luces, sube el
   telón y sale el grupo de baile. Lo llama extra.js al entrar; H trae sus herramientas */
window.TEATRO=(function(){
const PI=Math.PI,TAU=PI*2;
function construir(H){const {THREE,lm,glow,canvasTex,boxAt,C,P,player,luces,anim,seatY}=H;
  const grp=new THREE.Group(),col=[],W=26,D=31,R=9.6,ZE=-9,ZS=-9.4,ALT=[0,3.35,6.45,9.4],FON=2.7,TECHO=12.7,HE=1.1;
  const MAD=lm('#4a1f16'),MAD2=lm('#64291b'),CREMA='#efe0bf',ORO=new THREE.MeshPhongMaterial({color:'#c8942f',specular:0xffe09a,shininess:70}),ROJO=lm('#b3191c'),BLA=lm('#f3ece0');
  const doble=c=>new THREE.MeshLambertMaterial(Object.assign({side:THREE.DoubleSide},c));
  const inst=(g,m,L)=>{const im=new THREE.InstancedMesh(g,m,L.length),o=new THREE.Object3D();L.forEach((q,i)=>{o.position.set(q[0],q[1],q[2]);o.rotation.set(0,q[3]||0,0);o.scale.setScalar(q[4]||1);o.updateMatrix();im.setMatrixAt(i,o.matrix)});im.frustumCulled=false;grp.add(im);return im};
  const malla=(g,m,x,y,z)=>{const o=new THREE.Mesh(g,m);o.position.set(x||0,y||0,z||0);grp.add(o);return o};
  // la herradura: punto a la distancia o hacia afuera de la baranda; t de 0 (izquierda del escenario) a 1
  const RE=-ZE,AR=PI*R,LT=2*RE+AR,U=(t,o)=>{const s=t*LT,r=R+o;if(s<RE)return[-r,ZE+s,PI/2];if(s>RE+AR)return[r,-(s-RE-AR),-PI/2];const a=(s-RE)/R;return[-Math.cos(a)*r,Math.sin(a)*r,PI/2+a]};   // último valor: hacia dónde mira quien da al centro
  const cinta=(o0,y0,o1,y1,m,rep,t0,t1)=>{const N=72,Pp=[],Uv=[],I=[];t0=t0||0;t1=t1===undefined?1:t1;for(let i=0;i<=N;i++){const t=t0+(t1-t0)*i/N,a=U(t,o0),b=U(t,o1);Pp.push(a[0],y0,a[1],b[0],y1,b[1]);const u=t*LT/(rep||1);Uv.push(u,0,u,1);if(i<N){const k=i*2;I.push(k,k+2,k+1,k+1,k+2,k+3)}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(Pp,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(Uv,2));g.setIndex(I);g.computeVertexNormals();return malla(g,m)};
  const rep=t=>{t.wrapS=t.wrapT=THREE.RepeatWrapping;return t};

  /* piso, alfombra y muros de la caja */
  const piso=canvasTex(512,512,(g,w,h)=>{for(let i=0;i<16;i++){g.fillStyle=['#6b3a22','#744027','#62341e','#7b462b'][i%4];g.fillRect(i*w/16,0,w/16,h);g.fillStyle='rgba(0,0,0,.25)';g.fillRect(i*w/16,0,1.5,h);g.fillRect(i*w/16,(i*137)%h,w/16,2)}});rep(piso).repeat.set(9,8);
  {const f=malla(new THREE.PlaneGeometry(W,D),new THREE.MeshPhongMaterial({map:piso,shininess:25,specular:0x332211}));f.rotation.x=-PI/2;const a=(w,d,x,z)=>{const m=malla(new THREE.PlaneGeometry(w,d),lm('#8e2a2c'),x,.012,z);m.rotation.x=-PI/2};a(1.9,22.5,0,4.2);a(17.6,1.3,0,-6.6)}
  // el pasillo de la salida, bajo los palcos del fondo
  const EW=1.5;for(const s of [-1,1]){boxAt(grp,.3,3.1,D/2-R+.2,lm(CREMA),s*(EW+.15),0,(D/2+R)/2);boxAt(grp,.12,1,D/2-R,MAD,s*(EW-.03),0,(D/2+R)/2)}
  boxAt(grp,EW*2+.6,.12,D/2-R+.2,lm('#e6d3ab'),0,3.08,(D/2+R)/2);{const d=malla(new THREE.PlaneGeometry(EW*2,2.9),glow('#fff1cc'),0,1.45,D/2-.06);d.rotation.y=PI;for(const x of [-1,0,1])boxAt(grp,.07,2.95,.08,BLA,x*EW*.97,0,D/2-.1);boxAt(grp,EW*2,.1,.08,BLA,0,2.1,D/2-.1)}
  for(const s of [-1,1]){const c=malla(new THREE.CylinderGeometry(.16,.24,3,10),lm('#a01418'),s*(EW-.12),1.5,R+.15);c.scale.z=1.6}   // cortinas de terciopelo
  // las paredes hasta el techo y el cielo raso con el óvalo pintado
  const g0=.5-(EW+.2)/LT,g1=.5+(EW+.2)/LT,fondoM=doble({color:CREMA});cinta(FON,0,FON,ALT[1],fondoM,1,0,g0);cinta(FON,0,FON,ALT[1],fondoM,1,g1,1);cinta(FON,ALT[1],FON,TECHO,fondoM);
  {const cielo=canvasTex(1024,1024,(g,w,h)=>{let sd=3;const r=()=>(sd=(sd*16807)%2147483647)/2147483647;g.fillStyle='#efe3c8';g.fillRect(0,0,w,h);g.save();g.beginPath();g.ellipse(w/2,h/2,w*.4,h*.4,0,0,TAU);g.clip();const q=g.createRadialGradient(w*.35,h*.35,10,w/2,h/2,w*.45);q.addColorStop(0,'#9fd0f2');q.addColorStop(.5,'#3f7fd0');q.addColorStop(1,'#1f4aa0');g.fillStyle=q;g.fillRect(0,0,w,h);
      g.save();g.translate(w*.33,h*.33);g.fillStyle='#ffe27a';for(let i=0;i<20;i++){g.rotate(TAU/20);g.beginPath();g.moveTo(34,-7);g.lineTo(i%2?105:78,0);g.lineTo(34,7);g.fill()}g.beginPath();g.arc(0,0,38,0,TAU);g.fill();g.restore();
      for(let k=0;k<26;k++){const a=r()*TAU,d=.24+r()*.15,x=w/2+Math.cos(a)*w*d,y=h/2+Math.sin(a)*h*d;for(let j=0;j<9;j++){g.fillStyle=j<5?'rgba(255,255,255,.4)':'rgba(255,214,190,.28)';g.beginPath();g.ellipse(x+(r()-.5)*110,y+(r()-.5)*50,20+r()*36,14+r()*20,0,0,TAU);g.fill()}}
      // cintas y flores al vuelo
      for(let k=0;k<9;k++){const a=k/9*TAU+.3,x=w/2+Math.cos(a)*w*.27,y=h/2+Math.sin(a)*h*.27;g.strokeStyle=['#e4572e','#f0b429','#c2185b','#1f9aa6'][k%4];g.lineWidth=9;g.lineCap='round';g.beginPath();g.moveTo(x-60,y);g.bezierCurveTo(x-20,y-60,x+20,y+60,x+66,y-14);g.stroke();g.fillStyle='#fff3d0';for(let i=0;i<5;i++){g.beginPath();g.arc(x+72+Math.cos(i*1.257)*10,y-16+Math.sin(i*1.257)*10,7,0,TAU);g.fill()}}
      g.restore();for(const [e,l,cc] of [[.405,20,'#c8942f'],[.425,6,'#8a5f1c'],[.385,5,'#f3dda0']]){g.strokeStyle=cc;g.lineWidth=l;g.beginPath();g.ellipse(w/2,h/2,w*e,h*e,0,0,TAU);g.stroke()}
      g.fillStyle='#fffaf0';g.beginPath();g.arc(w/2,h/2,46,0,TAU);g.fill();g.strokeStyle='#c8942f';g.lineWidth=6;for(let i=0;i<12;i++){const a=i/12*TAU;g.beginPath();g.moveTo(w/2,h/2);g.lineTo(w/2+Math.cos(a)*46,h/2+Math.sin(a)*46);g.stroke()}});
    const m=malla(new THREE.PlaneGeometry(W,R*2+8),new THREE.MeshBasicMaterial({map:cielo,color:'#e4ded2'}),0,TECHO,1.2);m.rotation.x=PI/2}

  /* los palcos: losa, antepecho de balaustres, celosía, columnas blancas, dorados, globos de luz y sillas */
  const antep=rep(canvasTex(256,192,(g,w,h)=>{g.fillStyle='#54241a';g.fillRect(0,0,w,h);g.fillStyle='#2a0f0a';g.fillRect(0,30,w,h-62);g.fillStyle='#efe2c6';for(let x=8;x<w;x+=32){g.fillRect(x+4,34,8,h-70);g.beginPath();g.ellipse(x+8,h*.42,9,17,0,0,TAU);g.ellipse(x+8,h*.66,7,13,0,0,TAU);g.fill()}g.fillStyle='#c8942f';for(let x=24;x<w;x+=64){g.fillRect(x,36,7,h-72)}g.fillStyle='#7a3524';g.fillRect(0,0,w,28);g.fillRect(0,h-30,w,30);g.fillStyle='#d9a645';g.fillRect(0,26,w,4);g.fillRect(0,h-34,w,4)}));
  const celo=rep(canvasTex(256,160,(g,w,h)=>{g.clearRect(0,0,w,h);g.fillStyle='#5b271b';g.fillRect(0,0,w,h);g.globalCompositeOperation='destination-out';g.beginPath();g.moveTo(16,h);g.quadraticCurveTo(20,64,w/2,52);g.quadraticCurveTo(w-20,64,w-16,h);g.fill();for(let x=14;x<w-8;x+=22)for(const y of [18,38]){g.beginPath();g.ellipse(x+(y>20?11:0),y,7,7,0,0,TAU);g.fill()}for(const s of [0,1])for(let i=0;i<4;i++){g.beginPath();g.arc(s?w-26-i*14:26+i*14,70+(3-i)*-2,5,0,TAU);g.fill()}g.globalCompositeOperation='source-over';g.fillStyle='#d9a645';g.fillRect(0,0,w,7);g.fillRect(w/2-9,44,18,14)}));
  const NC=17,CP=LT/NC,cols=[],glob=[],orn=[],sil=[],antM=doble({map:antep}),celM=doble({map:celo,alphaTest:.5}),losaM=doble({color:'#7a4a34'}),plaf=doble({color:'#f1e4c8'});
  for(let n=0;n<4;n++){const y=ALT[n],yt=n<3?ALT[n+1]:TECHO,hue=n===0;
    if(n>0){cinta(-.12,y,FON,y,losaM);cinta(-.12,y-.3,FON,y-.3,plaf);cinta(-.14,y-.34,-.14,y+.06,ORO.clone(),1).material.side=THREE.DoubleSide;cinta(-.1,y+.04,-.1,y+1.02,antM,1.6);cinta(-.16,y+1.02,.06,y+1.02,doble({color:'#7a3524'}))}
    else for(const [a,b] of [[0,g0],[g1,1]]){cinta(0,0,0,1.05,antM,1.6,a,b);cinta(-.08,1.05,.12,1.05,doble({color:'#7a3524'}),1,a,b)}
    cinta(.02,yt-1.28,.02,yt-.3,celM,CP);
    for(let i=0;i<=NC;i++){const t=i/NC,q=U(t,.08);if(hue&&t>g0&&t<g1)continue;cols.push([q[0],(y+yt)/2,q[1]]);if(n<3)glob.push([...(p=>[p[0],yt-1.42,p[1]])(U(t,-.12))]);if(n>0)orn.push([...(p=>[p[0],y-.2,p[1]])(U(t,-.22)),q[2]])}
    for(let i=0;i<NC*3;i++){const t=(i+.5)/(NC*3);if(hue&&t>g0-.02&&t<g1+.02)continue;const q=U(t,.95);sil.push([q[0],y,q[1],q[2]])}}
  inst(new THREE.CylinderGeometry(.06,.075,3.1,8),BLA,cols);inst(new THREE.SphereGeometry(.12,10,8),glow('#ffe2a0'),glob);inst(new THREE.SphereGeometry(.16,8,6).scale(1,1.7,.7),ORO,orn);
  // puertas de celosía al fondo de los palcos
  {const L=[];for(let n=0;n<4;n++)for(let i=0;i<NC;i++){const t=(i+.5)/NC;if(n===0&&t>g0-.03&&t<g1+.03)continue;const q=U(t,FON-.04);L.push([q[0],ALT[n]+1.15,q[1],q[2]])}const pt=canvasTex(96,192,(g,w,h)=>{g.fillStyle='#5b271b';g.fillRect(0,0,w,h);g.fillStyle='#f0c887';for(let y=16;y<h*.55;y+=13)for(let x=12;x<w-8;x+=13){g.beginPath();g.arc(x+((y/13|0)%2)*5,y,4,0,TAU);g.fill()}g.fillStyle='#48180f';g.fillRect(12,h*.62,w-24,h*.3)});inst(new THREE.PlaneGeometry(1,2.2),new THREE.MeshLambertMaterial({map:pt,emissive:'#3a2412'}),L)}

  /* platea: sillas rojas de espaldar redondo en dos bloques, con el pasillo del centro y los de los lados */
  const seats=[],filas=[];for(let z=-5;z<=6.7;z+=1.02){const mx=Math.min(7.9,Math.sqrt(Math.max(0,8.1*8.1-Math.max(0,z)**2)));let n=0;for(let x=1.35;x<=mx;x+=.6)n++;if(n<2)continue;for(const s of [-1,1]){for(let i=0;i<n;i++){const x=s*(1.35+i*.6);sil.push([x,0,z,PI]);if(i>0)seats.push({x,z:z+.02,yaw:PI})}
      col.push({x0:s>0?1.05:-(1.35+(n-1)*.6+.3),x1:s>0?1.35+(n-1)*.6+.3:-1.05,z0:z-.3,z1:z+.34})}filas.push(z)}
  {const esp=new THREE.CylinderGeometry(.27,.27,.09,18);esp.rotateX(PI/2);esp.scale(1,1.12,1);esp.translate(0,.74,-.24);const as=new THREE.BoxGeometry(.5,.13,.48);as.translate(0,.42,.02);const pi=new THREE.BoxGeometry(.06,.6,.46);pi.translate(.28,.3,0);const tr=new THREE.CylinderGeometry(.285,.285,.04,18);tr.rotateX(PI/2);tr.scale(1,1.12,1);tr.translate(0,.74,-.305);
    inst(esp,ROJO,sil);inst(as,ROJO,sil);inst(pi,MAD2,sil);inst(tr,lm('#8a3b22'),sil)}

  /* escenario: tarima, embocadura con marco dorado, medallón, telón, cortinas de los lados y telón de fondo */
  const BO=5.6,YB=HE+6.2;
  boxAt(grp,13.4,HE,1.3,MAD2,0,0,ZE+.55);{const ft=rep(canvasTex(128,128,(g,w,h)=>{g.fillStyle='#7a3b22';g.fillRect(0,0,w,h);g.fillStyle='#3a160d';for(let x=6;x<w;x+=20)g.fillRect(x,18,11,h-40);g.fillStyle='#c8942f';g.fillRect(0,6,w,4)}));ft.repeat.set(9,1);malla(new THREE.PlaneGeometry(13.4,HE),new THREE.MeshLambertMaterial({map:ft}),0,HE/2,ZE+1.21);boxAt(grp,13.6,.08,1.45,lm('#8a4a2a'),0,HE,ZE+.55)}
  {const f=malla(new THREE.PlaneGeometry(BO*2+1,6),new THREE.MeshPhongMaterial({color:'#6a4028',shininess:40}),0,HE+.01,-12.4);f.rotation.x=-PI/2;for(let i=-4;i<=4;i++){const b=malla(new THREE.SphereGeometry(.09,8,6),glow('#ffe9b8'),i*1.25,HE+.14,ZE+1.08);b.scale.y=.7}}
  {const s=new THREE.Shape();s.moveTo(-W/2,0);s.lineTo(W/2,0);s.lineTo(W/2,TECHO);s.lineTo(-W/2,TECHO);s.lineTo(-W/2,0);const h=new THREE.Path();h.moveTo(-BO,HE);h.lineTo(-BO,YB-.5);h.quadraticCurveTo(-BO,YB,-BO+.6,YB);h.lineTo(BO-.6,YB);h.quadraticCurveTo(BO,YB,BO,YB-.5);h.lineTo(BO,HE);h.lineTo(-BO,HE);s.holes.push(h);
    const g=new THREE.ExtrudeGeometry(s,{depth:.35,bevelEnabled:false,curveSegments:8});malla(g,lm('#ecdcb8'),0,0,ZE-.35)}
  for(const x of [-1,1]){boxAt(grp,.22,YB-HE,.2,ORO,x*(BO+.1),HE,ZE+.08);boxAt(grp,.09,YB-HE,.14,ORO,x*(BO+.45),HE,ZE+.06);
    // paneles laterales con guirnaldas doradas
    boxAt(grp,1.5,4.9,.06,lm('#6b3a2a'),x*(BO+1.55),HE+.6,ZE+.03);boxAt(grp,1.25,4.6,.05,lm('#c9b48c'),x*(BO+1.55),HE+.75,ZE+.06);for(let i=0;i<9;i++){const o=malla(new THREE.SphereGeometry(.2,8,6),ORO,x*(BO+1.55)+Math.sin(i*1.9)*.28,HE+5.9+i*.12-(i%3)*.3,ZE+.12);o.scale.set(1,.7,.4)}}
  boxAt(grp,BO*2+1.6,.3,.35,ORO,0,YB+.05,ZE+.14);for(let i=-8;i<=8;i++)malla(new THREE.SphereGeometry(.13,8,6),lm('#e6c06a'),i*.66,YB+.2,ZE+.34);
  // medallón: la India Catalina frente a la bahía
  {const s=new THREE.Shape(),y=YB+.42;s.moveTo(-5,0);s.quadraticCurveTo(-4.9,1.5,-3.3,1.75);s.quadraticCurveTo(-2.4,3.35,0,3.4);s.quadraticCurveTo(2.4,3.35,3.3,1.75);s.quadraticCurveTo(4.9,1.5,5,0);s.lineTo(-5,0);
    const t=canvasTex(1024,360,(g,w,h)=>{const q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,'#5d7487');q.addColorStop(.5,'#c9b48e');q.addColorStop(.56,'#4d7076');q.addColorStop(1,'#26474a');g.fillStyle=q;g.fillRect(0,0,w,h);g.fillStyle='#3d5548';g.beginPath();g.moveTo(0,h*.56);g.quadraticCurveTo(w*.12,h*.42,w*.27,h*.56);g.moveTo(w*.68,h*.56);g.quadraticCurveTo(w*.84,h*.38,w,h*.56);g.fill();
      for(const [x,y,k] of [[.2,.68,1],[.76,.66,1.2],[.9,.78,.8]]){g.fillStyle='#efe5cf';g.beginPath();g.moveTo(w*x,h*y-34*k);g.lineTo(w*x+24*k,h*y);g.lineTo(w*x,h*y);g.fill();g.fillStyle='#4a2c1c';g.fillRect(w*x-20*k,h*y,50*k,5*k)}
      g.strokeStyle='#5a3d22';g.lineWidth=11;g.beginPath();g.moveTo(w*.5,h*.95);g.quadraticCurveTo(w*.515,h*.5,w*.5,h*.26);g.stroke();g.strokeStyle='#2f5a34';g.lineWidth=9;for(let i=0;i<9;i++){const a=PI+i/8*PI;g.beginPath();g.moveTo(w*.5,h*.26);g.quadraticCurveTo(w*.5+Math.cos(a)*50,h*.26+Math.sin(a)*46-8,w*.5+Math.cos(a)*98,h*.27+Math.sin(a)*34+22);g.stroke()}
      g.fillStyle='#6e4329';g.beginPath();g.ellipse(w*.5,h*.6,13,16,0,0,TAU);g.fill();g.fillRect(w*.5-2,h*.6-44,5,32);g.beginPath();g.moveTo(w*.5-22,h*.68);g.lineTo(w*.5+22,h*.68);g.lineTo(w*.5+26,h*.98);g.lineTo(w*.5-26,h*.98);g.fill();g.fillStyle='#c8942f';g.fillRect(w*.5-24,h*.84,48,20)});
    const g=new THREE.ShapeGeometry(s,16),uv=g.attributes.uv,p=g.attributes.position;for(let i=0;i<p.count;i++)uv.setXY(i,(p.getX(i)+5)/10,p.getY(i)/3.45);malla(g,new THREE.MeshLambertMaterial({map:t,emissive:'#2a241a'}),0,y,ZE+.02);
    const pts=s.getPoints(20).slice(0,-1).map(q=>new THREE.Vector3(q.x,q.y+y,ZE+.1));malla(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),90,.13,8),ORO);malla(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(q=>new THREE.Vector3(q.x*1.05,y+(q.y-y)*1.07,ZE+.06))),90,.06,6),lm('#e6c06a'))}
  // el telón: un ramo de flores y campanas al vuelo sobre la ciudad
  const telT=canvasTex(1024,576,(g,w,h)=>{let sd=11;const r=()=>(sd=(sd*16807)%2147483647)/2147483647,q=g.createLinearGradient(0,0,w,h);q.addColorStop(0,'#c23a56');q.addColorStop(.45,'#a94a8c');q.addColorStop(.75,'#5b3f98');q.addColorStop(1,'#2f2a6e');g.fillStyle=q;g.fillRect(0,0,w,h);const s=g.createLinearGradient(0,h*.55,0,h*.86);s.addColorStop(0,'rgba(240,200,190,0)');s.addColorStop(1,'rgba(244,205,170,.85)');g.fillStyle=s;g.fillRect(0,h*.5,w,h*.4);
    g.fillStyle='#3f6f8f';g.fillRect(0,h*.86,w,h*.14);let x=w*.2;while(x<w){const a=22+r()*46,b=22+r()*46;g.fillStyle=['#efd9a8','#e8b778','#f3ead2','#d98f63','#e6c9b0'][r()*5|0];g.fillRect(x,h*.87-b,a,b);g.fillStyle='#b5482f';g.beginPath();g.moveTo(x-3,h*.87-b);g.lineTo(x+a/2,h*.87-b-10);g.lineTo(x+a+3,h*.87-b);g.fill();g.fillStyle='rgba(60,40,40,.5)';for(let k=6;k<a-6;k+=11)for(let j=8;j<b-6;j+=14)g.fillRect(x+k,h*.87-b+j,4,7);x+=a}
    const cup=(cx,k,c)=>{g.fillStyle='#f0dfb4';g.fillRect(cx-15*k,h*.87-86*k,30*k,86*k);g.fillStyle=c;g.beginPath();g.arc(cx,h*.87-86*k,17*k,PI,0);g.fill();g.fillRect(cx-2*k,h*.87-122*k,4*k,24*k)};cup(w*.42,1.2,'#d98a6a');cup(w*.63,1,'#c9793f');cup(w*.83,.9,'#8a7a6a');
    g.strokeStyle='rgba(255,255,255,.25)';g.lineWidth=2;for(let i=0;i<16;i++){g.beginPath();g.moveTo(r()*w,h*.9+r()*50);g.lineTo(r()*w,h*.9+r()*50);g.stroke()}
    for(let i=0;i<17;i++){const cx=w*(.55+r()*.4),cy=h*(.1+r()*.46),k=.7+r()*.6;g.save();g.translate(cx,cy);g.rotate((r()-.5)*1.2);g.fillStyle='#e9dfc8';g.beginPath();g.moveTo(-5*k,-16*k);g.quadraticCurveTo(-7*k,6*k,-14*k,14*k);g.lineTo(14*k,14*k);g.quadraticCurveTo(7*k,6*k,5*k,-16*k);g.fill();g.fillStyle='#9a8a62';g.beginPath();g.arc(0,17*k,4*k,0,TAU);g.fill();g.restore()}
    g.strokeStyle='#2f6b35';g.lineWidth=7;for(let i=0;i<15;i++){g.beginPath();g.moveTo(w*.19,h*.8);g.quadraticCurveTo(w*.2,h*.6,w*(.05+i*.023),h*(.2+r()*.3));g.stroke()}g.fillStyle='#2f7a3a';for(let i=0;i<26;i++){g.save();g.translate(w*(.03+r()*.36),h*(.12+r()*.48));g.rotate(r()*6);g.beginPath();g.ellipse(0,0,34,12,0,0,TAU);g.fill();g.restore()}
    const F=['#d8202c','#f4c531','#f6f0e2','#e8590c','#e0457b','#c2185b','#ffdf6b'];for(let i=0;i<38;i++){const cx=w*(.045+r()*.32),cy=h*(.08+r()*.45),k=16+r()*24,c=F[r()*F.length|0],n=6+(r()*4|0);g.fillStyle=c;for(let j=0;j<n;j++){const a=j/n*TAU;g.beginPath();g.ellipse(cx+Math.cos(a)*k*.62,cy+Math.sin(a)*k*.62,k*.52,k*.34,a,0,TAU);g.fill()}g.fillStyle='rgba(70,20,10,.55)';g.beginPath();g.arc(cx,cy,k*.26,0,TAU);g.fill()}
    g.strokeStyle='#e01f2d';g.lineWidth=20;g.lineCap='round';g.beginPath();g.moveTo(w*.1,h*.8);g.bezierCurveTo(w*.02,h*.66,w*.12,h*.66,w*.19,h*.76);g.bezierCurveTo(w*.28,h*.64,w*.36,h*.72,w*.26,h*.82);g.stroke();
    for(let k=0;k<w;k+=64){const f=g.createLinearGradient(k,0,k+64,0);f.addColorStop(0,'rgba(0,0,0,.12)');f.addColorStop(.5,'rgba(255,255,255,.05)');f.addColorStop(1,'rgba(0,0,0,.12)');g.fillStyle=f;g.fillRect(k,0,64,h)}g.fillStyle='#d9a645';g.fillRect(0,h-10,w,10)});
  const telon=malla(new THREE.PlaneGeometry(BO*2+.3,YB-HE+.15),new THREE.MeshLambertMaterial({map:telT,emissive:'#3a3030',side:THREE.DoubleSide}),0,(YB+HE)/2,ZS-.05),TY=telon.position.y;
  {const L=[];for(const s of [-1,1])for(let i=0;i<4;i++)L.push([s*(BO-.15-i*.19),(YB+HE)/2,ZS-.35]);inst(new THREE.CylinderGeometry(.13,.15,YB-HE,8),lm('#1c9aa8'),L)}
  {const f=canvasTex(1024,512,(g,w,h)=>{const q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,'#141a44');q.addColorStop(.6,'#8a3f6e');q.addColorStop(.8,'#f08a4b');g.fillStyle=q;g.fillRect(0,0,w,h);g.fillStyle='#ffe9b0';g.beginPath();g.arc(w*.7,h*.62,46,0,TAU);g.fill();for(let i=0;i<70;i++)g.fillRect((i*193)%w,(i*71)%(h*.45),2.5,2.5);g.fillStyle='#1d1430';g.fillRect(0,h*.84,w,h*.16);
      for(let i=0;i<22;i++)g.fillRect(i*w/22,h*(.74+.06*Math.sin(i*2.3)),w/22+1,h*.3);g.fillRect(w*.3,h*.5,34,h*.4);g.beginPath();g.moveTo(w*.3-6,h*.5);g.lineTo(w*.3+17,h*.38);g.lineTo(w*.3+40,h*.5);g.fill();g.beginPath();g.arc(w*.52,h*.72,42,PI,0);g.fill();g.fillStyle='#ffd77a';for(let i=0;i<44;i++)g.fillRect((i*157)%w,h*(.79+(i%5)*.03),6,9)});
    malla(new THREE.PlaneGeometry(BO*2+2.5,YB-HE+1),new THREE.MeshLambertMaterial({map:f,emissive:'#5a5060'}),0,(YB+HE)/2+.2,-15.2);for(const s of [-1,1])for(let k=0;k<3;k++)boxAt(grp,.12,YB-HE+.6,1,lm('#1a1220'),s*(BO+.1-k*.1),HE,-10.7-k*1.5)}

  /* la lámpara de cristal */
  {const y=8.6,L=[],G=[];malla(new THREE.CylinderGeometry(.03,.03,TECHO-y-1.2,6),ORO,0,(TECHO+y+1.2)/2,1);malla(new THREE.CylinderGeometry(.16,.52,1.5,16,1,true),new THREE.MeshPhongMaterial({color:'#f4f0e4',emissive:'#a89a78',shininess:120,transparent:true,opacity:.85,side:THREE.DoubleSide}),0,y+.9,1);
    malla(new THREE.SphereGeometry(.85,20,10,0,TAU,PI/2,PI/2),new THREE.MeshPhongMaterial({color:'#fbf4e0',emissive:'#b9a676',shininess:140,transparent:true,opacity:.9}),0,y+.1,1);const t=malla(new THREE.TorusGeometry(.88,.06,8,28),ORO,0,y+.12,1);t.rotation.x=PI/2;
    for(let i=0;i<12;i++){const a=i/12*TAU,x=Math.sin(a)*1.2,z=1+Math.cos(a)*1.2;const b=boxAt(grp,.04,.04,.5,ORO,Math.sin(a)*1,y+.15,1+Math.cos(a)*1);b.rotation.y=a;L.push([x,y+.42,z]);G.push([x,y+.18,z])}inst(new THREE.CylinderGeometry(.075,.05,.3,8),glow('#fff4d2'),L);inst(new THREE.SphereGeometry(.07,8,6),ORO,G);
    const cr=[];for(let k=0;k<60;k++){const a=k*2.4,q=.3+.6*((k*37)%60)/60;cr.push([Math.sin(a)*q,y-.05-.75*Math.sqrt(1-Math.min(1,q*q/.8))*((k%5)/5),1+Math.cos(a)*q])}inst(new THREE.OctahedronGeometry(.045),glow('#ffffff'),cr)}

  /* choques: los palcos (curva por tramos), el escenario y los muros del pasillo */
  for(const s of [-1,1]){col.push({x0:s>0?R-.15:-W/2,x1:s>0?W/2:-R+.15,z0:-D/2,z1:.3});col.push({x0:s>0?EW:-W/2,x1:s>0?W/2:-EW,z0:R-.2,z1:D/2})}
  for(let i=0;i<=40;i++){const a=i/40*PI,x=-Math.cos(a)*(R+.45),z=Math.sin(a)*(R+.45);if(Math.abs(x)<EW+.4&&z>0)continue;col.push({x0:x-.5,x1:x+.5,z0:z-.5,z1:z+.5})}
  col.push({x0:-W/2,x1:W/2,z0:-D/2,z1:ZE+1.35});

  // reflectores del escenario: solo prenden durante la función
  const FOCO=[[-3.2,'#ffd9a0'],[3.2,'#ffc2d4'],[0,'#fff1d0']].map(([x,c])=>{const l=new THREE.PointLight(c,0,15,1.1);l.position.set(x,HE+4.6,ZE-.9);grp.add(l);return l});
  // la cámara no pasa de la herradura ni del telón mientras el jugador está en la sala
  const camara=(x,z,px,pz)=>{if(pz>R-.9)return[Math.max(-EW+.25,Math.min(EW-.25,x)),Math.min(D/2-.3,Math.max(z,ZE+.5))];z=Math.max(z,ZE+.7);const q=R-.45;if(z>0){const d=Math.hypot(x,z);if(d>q){x*=q/d;z*=q/d}}else x=Math.max(-q,Math.min(q,x));return[x,z]};
  /* la función */
  const F={t:-1,asiento:null},NOTA=[392,440,494,587,494,440,392,330,392,440,494,440,392,330,294,330],DUR=44;let paso=0,prox=0;
  const empezar=()=>{H.cerrar();const s=seats.reduce((b,q)=>{const d=Math.hypot(q.x-player.ix,q.z-player.iz)+(q.z<-3?2:0);return!b||d<b.d?{d,q}:b},null).q;F.t=0;F.asiento=s;paso=0;prox=5;C.toast('Tercera llamada… comienza la función',2400)};
  const terminar=fin=>{F.t=-1;F.asiento=null;telon.position.y=TY;luces(1);if(fin){P.en=Math.min(P.max,P.en+25);C.toast('¡Bravo! La sala aplaude de pie (+25 energía)',2600)}};
  const tick=(dt,now,inp,IN)=>{let n=0;for(const p of IN)if(p.kind==='dance'){
      // el grupo de baile: dos filas que se cruzan, se abren en círculo y vuelven
      const i=n++,f=i%2,g=(i-4)*1.05,m=.5-.5*Math.cos(Math.max(0,F.t-8)*.32),a=i/9*TAU+now*.55,m2=p.ch.mesh;p.x=g+Math.sin(now*1.1+f*PI)*.55;p.z=-10.9-f*1.25;const x=p.x*(1-m)+Math.sin(a)*3.3*m,z=p.z*(1-m)+(-11.7+Math.cos(a)*1.15)*m;m2.position.set(x,m2.position.y+HE,z);m2.rotation.y=Math.sin(now*2.1+i)*.45+m*Math.sin(a)*.8}
    if(F.t<0){for(const l of FOCO)l.intensity=0;telon.position.y+=(TY-telon.position.y)*Math.min(1,dt*2);return false}
    F.t+=dt;if(Math.hypot(inp.ix||0,inp.iz||0)>.3&&F.t>1.2){terminar(false);return false}
    const t=F.t,osc=Math.min(1,t/3)*Math.min(1,Math.max(0,DUR-t)/3);luces(1-.68*osc);for(const l of FOCO)l.intensity=1.15*osc;telon.position.y=TY+(YB-HE+.3)*Math.min(1,Math.max(0,t-3)/3.2)*Math.min(1,Math.max(0,DUR-3-t)/2.6);
    if(t>prox&&t<DUR-5){prox+=.21;const k=paso%16;C.tone&&(paso%2===0&&C.tone(NOTA[(paso/2|0)%16]*(paso%64>31?1.5:1),.22,'triangle',.05),k%4===0&&C.tone(82,.14,'sine',.12),k%4===2&&C.tone(180,.06,'square',.02),C.tone(5200,.025,'square',.006));paso++}
    if(t>DUR){terminar(true);return false}
    // sentado en la platea, con la cámara por encima del hombro mirando al escenario
    const s=F.asiento;player.mesh.position.set(s.x,seatY(player.ch),s.z);player.mesh.rotation.y=PI;anim(player.ch,0,dt,'chair');const a=Math.min(1,t/2.5),z=s.z+1.9-.9*Math.min(1,t/14);C.camera.position.set(s.x*.75+.55,1.75+a*.75,Math.min(z,R-.8));C.camera.lookAt(s.x*.12,1.9+a*1.1,-10.5);return true};
  const menu=()=>[{n:'Sentarme a ver la función',p:0,tag:'Incluida',d:'Baile en vivo · +25 energía · camina para levantarte',run:empezar}];
  const spots=[[0,4],[0,0],[0,-4],[4,-6.6],[-4,-6.6],[0,7.4]];
  return{grp,col,R:{w:W,d:D,h:TECHO},clerk:null,clerks:[{x:-1.05,z:8.3,yaw:PI/2}],buy:null,spots,seats:seats.filter((s,i)=>s.z>-4&&s.z<6),publico:12,paseo:2,floor:{x0:-4.2,x1:4.2,z0:-13.4,z1:-10.6},
    menus:[{at:{x:0,z:5},menu:'teatro',label:'Teatro Heredia · Platea',verbo:'ver la función'},{at:{x:0,z:0},menu:'teatro',label:'Teatro Heredia · Platea',verbo:'ver la función'},{at:{x:0,z:-5},menu:'teatro',label:'Teatro Heredia · Platea',verbo:'ver la función'}],
    exit:{x:0,z:D/2-.8},mall:true,light:2,camHf:(x,z)=>z>R-.9?2.75:7.5,tick,camara,menu,alSalir:()=>terminar(false)}}
return{construir}})();
