/* Centro Histórico: Las Bóvedas, la Catedral de Santa Catalina y la Iglesia de San Pedro Claver, la Plaza de los Coches con el Portal de
   los Dulces, la Inquisición con la Plaza de Bolívar, el Café del Mar, la
   India Catalina y el Teatro Heredia,
   modeladas a partir de fotos sobre su planta real de OpenStreetMap (mapa.js). index.html llama a preparar() antes de construir los edificios y la muralla, y a construir()
   desde construirSitios con sus herramientas (H). En cada fachada: s va de izquierda a derecha para quien la mira, o hacia afuera. */
window.CENTRO=(function(){
const TAU=Math.PI*2,PI=Math.PI;
// el borde de la muralla hacia la ciudad que en OpenStreetMap son Las Bóvedas: 23 tramos de unos 6 m, uno por bóveda
const BOV={a:[323.2,-856.5],b:[210.3,-782.2],D:4.1};

function preparar(MAP,SIT,SIT_SKIP,CHURCH_NAMES,ground){prepararCoches(MAP,SIT,SIT_SKIP);prepararInquisicion(MAP,SIT,SIT_SKIP);prepararBaluarte(MAP,SIT);prepararTeatro(MAP,SIT,SIT_SKIP);prepararAduana(MAP,SIT,SIT_SKIP);if(window.MUELLE)MUELLE.preparar(MAP,SIT,SIT_SKIP,{dentro,saltar});if(window.CAMELLON)CAMELLON.preparar(MAP,SIT,{dentro});SIT.push({n:'Getsemaní',k:'centro',m:'getsemani',x:400,z:280});SIT.push({n:'India Catalina',k:'centro',m:'india',x:0,z:0});
  // la muralla se retira para dejar el portal de Las Bóvedas en su línea real
  const [ax,az]=BOV.a,[bx,bz]=BOV.b,L=Math.hypot(bx-ax,bz-az),ux=(bx-ax)/L,uz=(bz-az)/L,nx=uz,nz=-ux;let k=0;
  for(const w of MAP.walls)for(let i=0;i<w.length;i+=2){const dx=w[i]-ax,dz=w[i+1]-az,t=dx*ux+dz*uz,o=dx*nx+dz*nz;if(t>-.5&&t<L+.5&&Math.abs(o)<1){w[i]-=nx*BOV.D;w[i+1]-=nz*BOV.D;k++}}
  if(k>=20){SIT.push({n:'Las Bóvedas',k:'centro',m:'bovedas',x:(ax+bx)/2,z:(az+bz)/2});
    const l=MAP.landmarks.find(l=>l[0]==='Las Bóvedas');if(l){l[1]=(ax+bx)/2+nx*3;l[2]=(az+bz)/2+nz*3}}
  for(const [re,m,n,alto,lm,fx,fz] of [[/^Catedral de Santa Catalina/,'catedral','Catedral de Santa Catalina de Alejandría',46,/^Catedral/,-222,-124],[/^Iglesia de San Pedro Claver/,'claver','Iglesia de San Pedro Claver',35,/San Pedro Claver/,-206,80]]){
    const b=MAP.buildings.find(b=>re.test(b[2]||''));if(!b)continue;let x=0,z=0;const p=b[3],c=p.length/2;for(let i=0;i<p.length;i+=2){x+=p[i]/c;z+=p[i+1]/c}
    SIT.push({n,k:'centro',m,x,z,p});SIT_SKIP.push(p);CHURCH_NAMES[n]=[x,z,ground(x,z)+alto];
    const l=MAP.landmarks.find(l=>lm.test(l[0]));if(l){l[1]=fx;l[2]=fz}}}   // el punto del mapa y de los encargos, frente a la puerta

// textura de sillares rosados, parejos y con juntas claras, del Teatro Heredia (5 m por repetición; index.html la pone en MATS.sillar)
function sillares(THREE){const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d');let sd=9;const R=()=>(sd=(sd*16807)%2147483647)/2147483647;g.fillStyle='#e9d9cc';g.fillRect(0,0,512,512);
  const h=512/14,w=512/7;for(let f=0;f<14;f++)for(let k=-1;k<7;k++){const x=(k+(f%2)*.5)*w,v=R(),q=k<0?6:k;g.fillStyle=(f*7+q*3)%11===0?'#e6c98f':v<.25?'#dcae9d':v<.6?'#e3bdab':v<.85?'#e8c6b2':'#ecd3b6';g.fillRect(x+1.5,f*h+1.5,w-3,h-3);g.fillStyle='rgba(120,70,50,.12)';g.fillRect(x+1.5,(f+1)*h-4,w-3,2.5)}
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;return t}
// herramientas de una fachada: macizos de piedra, molduras, siluetas extruidas y cuerpos centrados (torres y cúpulas)
function kit(H,e,gy){const {THREE,geoInto,place,colObj,fP,fM,band,flatRoof,ccw}=H;
  const C=c=>typeof c==='string'?colObj(c):c.isColor?c:colObj(c.c).multiplyScalar(c.k),V=(g,k)=>{const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*k,uv.getY(i)*k);return g};
  const rp=(s0,s1,o0,o1)=>ccw([...fP(e,s0,o0),...fP(e,s1,o0),...fP(e,s1,o1),...fP(e,s0,o1)]);
  const mass=(s0,s1,o0,o1,y0,y1,col,mk)=>{const q=rp(s0,s1,o0,o1);band(q,gy+y0,gy+y1,mk||'coralLit',C(col),gy,5,5,false);flatRoof(q,gy+y1,mk||'coralLit',C(col),5)};
  const kb=(s0,s1,y0,y1,o0,o1,col,mk)=>{const g=new THREE.BoxGeometry(s1-s0,y1-y0,o1-o0);g.translate((s0+s1)/2,(y0+y1)/2,(o0+o1)/2);geoInto(mk||'plainLit',g,C(col),fM(e,gy))};
  const kx=(sh,o0,o1,col,mk)=>{const g=V(new THREE.ExtrudeGeometry(sh,{depth:o1-o0,bevelEnabled:false,curveSegments:10}),.2);g.translate(0,0,o0);geoInto(mk||'plainLit',g,C(col),fM(e,gy))};
  // cuerpo centrado en (s,o): x a lo largo de la fachada, z hacia afuera
  const cuerpo=(s,o)=>{const q=fP(e,s,o),base=place(q[0],gy,q[1],0,e.yaw,0);
    return(g,col,x,y,z,ry,mk,esc)=>geoInto(mk||'plainLit',g,C(col),base.clone().multiply(place(x,y,z,0,ry||0,0,...(esc||[1,1,1]))))};
  return{e,gy,C,V,rp,mass,kb,kx,cuerpo}}
// color de piedra aclarado: la textura coralina es oscura
const cl=(c,k)=>({c,k});
const poli=(THREE,p)=>{const h=new THREE.Shape();h.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)h.lineTo(p[i],p[i+1]);h.lineTo(p[0],p[1]);return h};
const arco=(THREE,c,w,y0,sp)=>{const h=new THREE.Shape();h.moveTo(c-w/2,y0);h.lineTo(c+w/2,y0);h.lineTo(c+w/2,sp);h.absarc(c,sp,w/2,0,PI,false);h.lineTo(c-w/2,y0);return h};
// marco de arco: jambas desde y0 y la rosca encima
const marco=(THREE,c,w,y0,sp,t)=>{const h=new THREE.Shape(),r=w/2,R=r+t;h.moveTo(c-R,y0);h.lineTo(c-r,y0);h.lineTo(c-r,sp);h.absarc(c,sp,r,PI,0,true);h.lineTo(c+r,y0);h.lineTo(c+R,y0);h.lineTo(c+R,sp);h.absarc(c,sp,R,0,PI,false);h.lineTo(c-R,y0);return h};
const disco=(THREE,c,y,r)=>{const h=new THREE.Shape();h.absarc(c,y,r,0,TAU,false);return h};
// pared de una torre (de -w a w) con arcos calados: [[centro, ancho, base, arranque]]
const calada=(THREE,w,h,ar)=>{const sh=poli(THREE,[-w,0,w,0,w,h,-w,h]);for(const a of ar)sh.holes.push(arco(THREE,...a));return sh};
const cruz=(THREE,put,y,k,col)=>{put(new THREE.BoxGeometry(.13*k,1.6*k,.13*k),col,0,y+.8*k,0,0,'plain');put(new THREE.BoxGeometry(.9*k,.13*k,.13*k),col,0,y+1.1*k,0,0,'plain')};
const costillas=(THREE,put,R,y,ky,n,t,col)=>{for(let i=0;i<n;i++)put(new THREE.TorusGeometry(R,t,5,10,PI/2),col,0,y,0,i/n*TAU,null,[1,ky,1])};

// avisa a la cámara que hay techo sobre un tramo del marco e: de s0 a s1 y de o0 a o1, a la altura y
function cubierto(H,e,s0,s1,o0,o1,y){if(!H.techo)return;const q=H.fP(e,(s0+s1)/2,(o0+o1)/2),a=H.fP(e,0,0),b=H.fP(e,1,0);H.techo(q[0],q[1],b[0]-a[0],b[1]-a[1],Math.abs(s1-s0)/2,Math.abs(o1-o0)/2,y)}
// tapa de una galería con un arco: ocupa de s0 a s1 y de o=O a 0, con el arco centrado en c (el dibujo queda en el plano o–y)
function costado(H,K,s0,s1,O,HT,c,w,sp,col){const {THREE}=H,h=poli(THREE,[O,0,0,0,0,HT,O,HT]);h.holes.push(arco(THREE,c,w,.02,sp));
  const g=new THREE.ExtrudeGeometry(h,{depth:s1-s0,bevelEnabled:false,curveSegments:10});g.rotateY(-PI/2);g.translate(s1,0,0);H.geoInto('plainLit',g,K.C(col),H.fM(K.e,K.gy));H.fsolid(K.e,s0,s1,c+w/2,0);H.fsolid(K.e,s0,s1,O,c-w/2)}

/* Las Bóvedas: el portal amarillo de 47 arcos con sus molduras blancas, el frontón con el escudo en la mitad, los remates sobre cada pilar
   y, adentro, la galería con los 23 locales de artesanías (se entra a todos) */
function bovedas(H){const {THREE,fr,fP,ground,colObj,addSpecial,fsolid,flatPoly,MALL_SHOPS,LATER,stayAt,XGLOW,ctex,smat,scene,icon,signAt,hash}=H;
  const e=fr(...BOV.a,...BOV.b,null),L=e.L;let gy=1e9;for(let s=0;s<=L;s+=5)for(const o of [-3.6,0,1])gy=Math.min(gy,ground(...fP(e,s,o)));
  const K=kit(H,e,gy),{kb,kx,cuerpo}=K,Y='#e2b860',YS='#d1a34a',W='#f6f1e4',ST='#cfc8b8',MAD='#6d2c1f',N=47,p=L/N,AW=2.1,SP=3.5,HT=5.9,PB=-3.7,CIE=5.1;
  // un paño por arco: muro, rosca blanca, clave, impostas y zócalo del pilar
  for(let i=0;i<N;i++){const c=(i+.5)*p,a=i*p,b=a+p,sh=new THREE.Shape();sh.moveTo(a,0);sh.lineTo(c-AW/2,0);sh.lineTo(c-AW/2,SP);sh.absarc(c,SP,AW/2,PI,0,true);sh.lineTo(c+AW/2,0);sh.lineTo(b,0);sh.lineTo(b,HT);sh.lineTo(a,HT);sh.lineTo(a,0);
    kx(sh,-.8,0,Y);kx(marco(THREE,c,AW,SP,SP,.17),0,.07,W);kb(c-.1,c+.1,SP+AW/2+.1,SP+AW/2+.62,0,.12,W)}
  for(let i=0;i<=N;i++){const a=Math.max(0,i*p-(p-AW)/2),b=Math.min(L,i*p+(p-AW)/2);kb(a-.07,b+.07,SP-.2,SP,-.87,.1,W);kb(a-.05,b+.05,0,.5,-.85,.06,YS);fsolid(e,a,b,-.8,0);
    kb(i*p-.17,i*p+.17,6.55,7.45,-.42,-.06,W);cuerpo(i*p,-.24)(new THREE.ConeGeometry(.3,.42,4),W,0,7.66,0,PI/4)}
  cubierto(H,e,0,L,PB,-.4,gy+CIE-1.35);cubierto(H,e,0,L,-.8,0,gy+SP+AW/2);
  // costados: un arco en cada punta de la galería
  for(const [s0,s1] of [[-.35,0],[L,L+.35]])costado(H,K,s0,s1,PB-.4,HT,-1.9,2.1,SP,Y);
  // cornisa doble, antepecho y cubierta
  kb(-.5,L+.5,HT-.05,HT+.2,-.9,.22,W);kb(-.62,L+.62,HT+.2,HT+.42,-.9,.38,W);kb(-.4,L+.4,HT+.42,6.95,-.4,-.06,Y);kb(-.45,L+.45,6.95,7.05,-.45,0,W);
  for(const s of [-.35,L])kb(s,s+.35,HT,6.95,PB-2.6,0,Y);
  kb(-.3,L+.3,HT-.1,HT+.3,PB-2.8,-.4,'#b98f6c');kb(0,L,CIE,CIE+.12,PB,-.8,'#efe3c4');
  // muro del fondo y piso de ladrillo
  kb(0,L,0,CIE,PB-.35,PB,Y);kb(0,L,0,.45,PB,PB+.05,YS);fsolid(e,0,L,PB-1,PB);
  for(let s=0;s<L;s+=15){const t=Math.min(L,s+15);flatPoly([...fP(e,s,PB),...fP(e,t,PB),...fP(e,t,.45),...fP(e,s,.45)],'plaza',.09,2.2,colObj('#f0b896'))}
  for(let s=-2;s<L+2;s+=12)flatPoly([...fP(e,s,.45),...fP(e,Math.min(L+2,s+12),.45),...fP(e,Math.min(L+2,s+12),21),...fP(e,s,21)],'plaza',.035,3,colObj('#c9c2b8'));   // la calle enladrillada de enfrente
  addSpecial(K.rp(-.8,L+.8,PB-1,.6));
  // el frontón de la mitad, de lados curvos, con el escudo de piedra y su remate
  {const c=L/2,w=8.6,h=4.3,y=HT+.42,f=t=>h*Math.pow(1-t,1.7),lado=(d)=>{const P=[];for(let i=0;i<=12;i++)P.push([c-w+w*i/12,y+.35+f(1-i/12)+d]);for(let i=11;i>=0;i--)P.push([c+w-w*i/12,y+.35+f(1-i/12)+d]);return P};
    const P=lado(0),up=lado(.26);kx(poli(THREE,[c-w,y,...P.flat(),c+w,y]),-.55,.02,Y);kx(poli(THREE,[...P.flat(),...up.reverse().flat()]),-.65,.2,W);
    kb(c-.75,c+.75,y+.1,y+2.75,.02,.14,W);kb(c-.55,c+.55,y+.75,y+2.3,.14,.22,ST);kx(disco(THREE,c,y+1.5,.38),.22,.28,'#aaa292');kb(c-.05,c+.05,y+1.2,y+1.85,.28,.32,'#7f786a');kb(c-.2,c+.2,y+1.55,y+1.64,.28,.32,'#7f786a');kb(c-.9,c+.9,y+2.75,y+2.95,.02,.3,W);
    const t=cuerpo(c,-.25),y1=y+.35+h+.2;t(new THREE.BoxGeometry(.9,.35,.75),ST,0,y1+.1,0);t(new THREE.CylinderGeometry(.18,.38,.9,8),ST,0,y1+.7,0);t(new THREE.SphereGeometry(.24,10,8),ST,0,y1+1.3,0)}
  // los 23 locales: vano oscuro con la mercancía, hojas de madera abiertas, ropa y mochilas colgadas, número y farol
  const VAR=4,merc=ctex(1024,320,(g,w,h)=>{let sd=11;const R=()=>(sd=(sd*16807)%2147483647)/2147483647;const COL=['#f5f0e2','#d9443a','#f2c230','#1f9aa6','#c2185b','#2e8b57','#e98a2b','#7b3fa0','#2f6db5'];
    for(let v=0;v<VAR;v++){const x0=v*w/VAR,W0=w/VAR;g.fillStyle='#2a1a12';g.fillRect(x0,0,W0,h);const gr=g.createRadialGradient(x0+W0/2,h*.4,8,x0+W0/2,h*.45,W0*.8);gr.addColorStop(0,'rgba(255,205,130,.55)');gr.addColorStop(1,'rgba(255,190,110,0)');g.fillStyle=gr;g.fillRect(x0,0,W0,h);
      for(let k=0;k<3;k++){g.fillStyle='#6b4a2b';g.fillRect(x0+14,h*(.34+k*.2),W0-28,5);for(let x=x0+18;x<x0+W0-40;x+=24+R()*14){const c=COL[R()*COL.length|0],hh=20+R()*26;g.fillStyle=c;g.fillRect(x,h*(.34+k*.2)-hh,16+R()*10,hh);g.fillStyle='rgba(0,0,0,.22)';g.fillRect(x,h*(.34+k*.2)-hh*.5,18,4)}}
      for(let k=0;k<4;k++){const x=x0+40+k*56,y=34+R()*12;g.fillStyle='#efe6cc';g.beginPath();g.ellipse(x,y,25,9,0,0,TAU);g.fill();g.fillStyle='#2a2420';g.beginPath();g.ellipse(x,y-1,16,5,0,0,TAU);g.fill();g.fillStyle='#efe6cc';g.fillRect(x-9,y-13,18,11)}
      for(let k=0;k<5;k++){g.fillStyle=COL[R()*COL.length|0];g.fillRect(x0+16+k*46,h*.79,38,h*.21)}}});
  const pos=[],uv=[],nor=[],COL=['#f7f3e8','#f7f3e8','#d9443a','#f2c230','#1f9aa6','#c2185b','#f7f3e8','#2f6db5','#2e8b57'],n=[e.nx,0,e.nz],DW=1.8,DH=2.9;
  for(let i=0;i<23;i++){const c=(i+.5)*L/23,o=PB,q=(ds,y,oo)=>{const r=fP(e,c+ds,oo);return[r[0],gy+y,r[1]]};
    const A=q(-DW/2,.05,o+.04),B=q(DW/2,.05,o+.04),C=q(DW/2,DH,o+.04),D=q(-DW/2,DH,o+.04),u0=(i%VAR)/VAR,u1=u0+1/VAR;pos.push(...A,...B,...C,...A,...C,...D);uv.push(u0,0,u1,0,u1,1,u0,0,u1,1,u0,1);for(let k=0;k<6;k++)nor.push(...n);
    kb(c-DW/2-.16,c-DW/2,0,DH+.16,o,o+.12,MAD);kb(c+DW/2,c+DW/2+.16,0,DH+.16,o,o+.12,MAD);kb(c-DW/2,c+DW/2,DH,DH+.16,o,o+.12,MAD);
    // hojas abiertas contra el muro, con barrotes arriba
    for(const k of [-1,1]){const a=c+k*(DW/2+.62);kb(a-.42,a+.42,.1,1.35,o+.03,o+.12,MAD);kb(a-.42,a+.42,DH-.2,DH,o+.03,o+.12,MAD);for(const d of [-.38,-.19,0,.19,.38])kb(a+d-.03,a+d+.03,1.35,DH-.2,o+.05,o+.11,MAD);
      // vestidos, camisas y mochilas colgados
      const h1=hash(i,k+3),y0=3.15;for(let j=0;j<2;j++){const x=a+k*(.62+j*.42),cc=COL[(h1*97+j*5|0)%COL.length],al=.8+hash(i*3+j,k+9)*.6;if(x<.3||x>L-.3)continue;kb(x-.17,x+.17,y0-al*.5,y0,o+.08,o+.18,cc,'plain');kb(x-.21,x+.21,y0-al-.35,y0-al*.5,o+.07,o+.2,cc,'plain')}}
    kb(c-.24,c+.24,DH+.35,DH+.75,o,o+.05,'#24457f','plain');kb(c-.19,c+.19,DH+.4,DH+.7,o+.05,o+.06,'#f4efe0','plain');
    // farol colgado del techo de la galería
    const f=fP(e,c,-2);kb(c-.02,c+.02,4.35,CIE,-2.02,-1.98,'#24211e','plain');kb(c-.17,c+.17,4.28,4.36,-2.17,-1.83,'#24211e','plain');kb(c-.12,c+.12,3.85,4.28,-2.12,-1.88,'#ffeec2','plain');kb(c-.15,c+.15,3.78,3.85,-2.15,-1.85,'#24211e','plain');if(i%2===0)XGLOW.push([f[0],gy+4.05,f[1],0xffd79a,.55]);
    const dr=fP(e,c,o+1.5),wl=fP(e,c,o);MALL_SHOPS.push({x:dr[0],z:dr[1],wx:wl[0],wz:wl[1],nx:e.nx,nz:e.nz,len:DW,yaw:e.yaw,gy,type:'recuerdos',name:'Las Bóvedas · Local '+(i+1),custom:true});
    if(i%4===1){const v=fP(e,c+1.9,o+1);LATER.push(()=>stayAt('vendor',v[0],v[1],e.yaw,''))}
    if(i%5===3){const v=fP(e,c-2.2,o+1.5);LATER.push(()=>stayAt('tourist',v[0],v[1],e.yaw+PI,'hips'))}}
  {const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));
    const m=new THREE.Mesh(g,new THREE.MeshLambertMaterial({map:merc,emissive:'#3a2a18'}));m.receiveShadow=true;scene.add(m)}
  // la placa de azulejos con el nombre de la calle, en los dos extremos del portal
  const placa=ctex(384,256,(g,w,h)=>{g.fillStyle='#27356f';g.fillRect(0,0,w,h);g.fillStyle='#f3ead0';g.fillRect(22,22,w-44,h-44);g.strokeStyle='#27356f';g.lineWidth=4;g.strokeRect(34,34,w-68,h-68);g.fillStyle='#e9b23a';g.fillRect(44,44,w-88,h-88);
    g.strokeStyle='#27356f';g.lineWidth=5;g.fillStyle='#f3ead0';g.beginPath();g.ellipse(106,h/2,42,60,0,0,TAU);g.fill();g.stroke();g.fillStyle='#b5402c';g.fillRect(100,h/2-34,12,72);g.fillRect(84,h/2-14,44,12);
    g.fillStyle='#1d1b18';g.textAlign='center';g.textBaseline='middle';g.font='700 34px Georgia,serif';['PLAYA','DE LAS','BÓVEDAS'].forEach((t,i)=>g.fillText(t,250,h/2-44+i*44,170))});
  for(const s of [p*.5,L-p*.5]){const q=fP(e,s,.12);signAt(placa,q[0],gy+5.25,q[1],e.yaw,.93,.62)}
  for(let s=p*4;s<L;s+=p*6)XGLOW.push([...(q=>[q[0],gy+.3,q[1]])(fP(e,s,1)),0xffc870,.45]);
  icon('star',...fP(e,L/2,2),'Las Bóvedas');
  window.__bovedas={gy,L,arcos:N,e:[e.lx,e.lz,e.yaw]}}

/* Catedral de Santa Catalina: fachada ocre a dos aguas con la portada de piedra coralina y sus cuatro santos, los costados de piedra con la
   galería de arcos arriba, y en la esquina norte la torre de Gastón Lelarge: ocre y terracota, campanario, cúpula rosada y aguja */
function catedral(H,s,P){const {THREE,fr,fP,minG,band,ring,flatRoof,addSolidPoly,addSpecial,geoInto,fM,XGLOW,icon,WHITE,colObj,edges}=H;
  const e=fr(-218,-113.5,-219.8,-139.9,null),gy=minG(P),K=kit(H,e,gy),{kb,kx,mass,cuerpo}=K;
  const YEL='#d9ac55',PI3='#cfbd98',PI1=cl('#e6d6b4',1.6),PI2='#e6d9bb',W='#f6eedc',OC='#e2a552',TE='#c06a50',RO='#dc9a83',OS='#2b2320',PU='#7a2a20',c=15.2,TL=e.L,EA=15.2,CU=20.2,FO=-62.4;
  // costados de piedra, el piso alto ocre y el techo de teja a dos aguas a todo lo largo
  band(P,gy-2,gy+11,'coralS',K.C(cl('#dccfb2',1.45)),gy,5,5,false);ring(P,gy+10.9,gy+11.25,.3,colObj(PI2),'plain');band(P,gy+11.2,gy+EA,'plainLit',colObj(YEL),gy,5,5,false);flatRoof(P,gy+EA-.1,'roof_flat',WHITE,6);addSolidPoly(P);addSpecial(P);
  {const Pp=[],U=[],k=2.2,T=(a,b,d,ua,ub,ud)=>{Pp.push(...a,...b,...d);U.push(...ua,...ub,...ud)};
    for(const [s0,y0] of [[-.5,EA-.1],[TL+.6,EA-.1]]){const sl=Math.hypot(c-s0,CU-y0)/k,A=[s0,y0,-.55],B=[s0,y0,FO],D=[c,CU,FO],F=[c,CU,-.55],u=-FO/k;T(A,B,D,[0,0],[u,0],[u,sl]);T(A,D,F,[0,0],[u,sl],[0,sl])}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(Pp,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));geoInto('roof_tile',g,WHITE,fM(e,gy));
    kx(poli(THREE,[.3,EA-.2,TL-.3,EA-.2,c,CU-.15]),FO+.2,FO+.5,YEL)}
  // galería de arcos del costado sur, hacia la Plaza de la Proclamación, y las ventanas de reja del muro de piedra
  const sur=edges(P).filter(q=>q.L>40&&q.nz>.8)[0];if(sur){const f=fr(sur.ax,sur.az,sur.bx,sur.bz,P),J=kit(H,f,gy);
    for(let q=2.6;q<f.L-2;q+=4.1){J.kx(arco(THREE,q,2,11.9,13.1),.02,.06,OS);J.kx(marco(THREE,q,2,11.9,13.1,.16),.02,.16,W);J.kb(q-1.25,q+1.25,11.62,11.86,.02,.3,W)}
    for(let q=6;q<f.L-4;q+=9.5){J.kb(q-.85,q+.85,4.2,7,.02,.12,PI2);J.kb(q-.65,q+.65,4.4,6.8,.12,.15,OS,'plain');for(let d=-.5;d<=.5;d+=.25)J.kb(q+d-.03,q+d+.03,4.4,6.8,.15,.2,'#5a2a20','plain')}
    J.kb(-.1,f.L+.1,EA-.2,EA+.05,0,.4,W)}
  // fachada
  kx(poli(THREE,[7.4,0,TL,0,TL,EA,c,CU,7.4,EA+(CU-EA)*7.4/c]),-.6,.05,YEL);
  for(const [a,ya,b,yb] of [[TL+.5,EA-.05,c,CU+.1],[7.4,EA+(CU-EA)*7.4/c+.1,c,CU+.1]])kx(poli(THREE,[a,ya,b,yb,b,yb+.28,a,ya+.28]),-.6,.4,'#b4583c','plain');
  mass(TL-.9,TL+.05,-.5,.22,0,11,PI1);
  // ventana cuadrada y arco del hombro derecho
  kb(20.1,21.6,12.3,13.9,.05,.14,W);kb(20.3,21.4,12.5,13.7,.14,.17,OS,'plain');kx(arco(THREE,24.2,1.9,11.9,13.1),.05,.1,OS);kx(marco(THREE,24.2,1.9,11.9,13.1,.16),.05,.2,W);kb(22.7,TL+.1,11.1,11.4,.05,.35,W);
  // portada: dos pares de columnas estriadas con los santos entre ellas, puerta de arco, entablamento, ventana con frontón y volutas
  {const PH=9;mass(c-5.6,c-2,.05,.45,0,PH,PI1);mass(c+2,c+5.6,.05,.45,0,PH,PI1);kx((()=>{const h=poli(THREE,[c-2.1,0,c+2.1,0,c+2.1,PH,c-2.1,PH]);h.holes.push(arco(THREE,c,3.4,.02,5.1));return h})(),.05,.42,PI1,'coralLit');
    kx(arco(THREE,c,3.4,0,5.1),.06,.16,PU);kx(marco(THREE,c,3.4,0,5.1,.28),.42,.56,PI2);kb(c-.04,c+.04,0,6.7,.16,.2,'#4a1812','plain');for(let y=.8;y<5.2;y+=.75)for(const d of [-1.3,-.9,-.45,.45,.9,1.3])kb(c+d-.05,c+d+.05,y,y+.1,.16,.22,'#c9a45a','plain');
    for(const k of [-1,1]){for(const d of [2.35,4.95]){const q=c+k*d;kb(q-.52,q+.52,0,1.7,.42,1.15,PI2);const t=cuerpo(q,.78);t(new THREE.CylinderGeometry(.3,.35,6,14),PI3,0,4.75,0);for(let i=0;i<7;i++){const a=(i-3)*.42;t(new THREE.BoxGeometry(.05,5.7,.05),'#b3a382',Math.sin(a)*.33,4.75,Math.cos(a)*.33)}
          t(new THREE.CylinderGeometry(.46,.32,.55,10),PI2,0,7.95,0);t(new THREE.BoxGeometry(.95,.2,.8),PI2,0,8.3,0)}
      const m=c+k*3.65;for(const y of [2,5.1]){kx(arco(THREE,m,1.05,y,y+1.7),.45,.48,'#6e6350');kx(marco(THREE,m,1.05,y,y+1.7,.12),.45,.56,PI2);kb(m-.6,m+.6,y-.2,y,.45,.85,PI2);const t=cuerpo(m,.62);t(new THREE.CylinderGeometry(.16,.27,1.35,10),'#efece4',0,y+.72,0,0,null,[1,1,.7]);t(new THREE.SphereGeometry(.16,10,8),'#efece4',0,y+1.55,0)}}
    kb(c-5.8,c+5.8,8.4,9.2,.05,1.15,PI3);kb(c-6,c+6,9.2,9.55,.05,1.35,PI2);
    // segundo cuerpo
    kb(c-2.5,c+2.5,9.55,13.1,.05,.45,PI3);for(const d of [-2.05,-1.45,1.45,2.05]){kb(c+d-.24,c+d+.24,9.55,10.2,.4,.85,PI2);cuerpo(c+d,.62)(new THREE.CylinderGeometry(.17,.2,2.7,10),PI2,0,11.5,0)}
    kb(c-.85,c+.85,10.3,12.5,.45,.5,OS,'plain');for(let d=-.7;d<=.7;d+=.2)kb(c+d-.03,c+d+.03,10.3,11,.5,.55,'#7a2a20','plain');kb(c-2.6,c+2.6,12.85,13.3,.05,.95,PI2);kx(poli(THREE,[c-2.8,13.3,c+2.8,13.3,c,14.5]),.05,.95,PI2);
    for(const k of [-1,1]){const h=new THREE.Shape(),x=q=>c+k*q;h.moveTo(x(2.5),9.55);h.lineTo(x(5.2),9.55);h.quadraticCurveTo(x(2.9),10,x(2.5),12.4);h.lineTo(x(2.5),9.55);kx(h,.05,.4,PI2);kb(c+k*5.45-.4,c+k*5.45+.4,9.55,10.9,.15,.95,PI2);cuerpo(c+k*5.45,.55)(new THREE.ConeGeometry(.45,.9,4),PI2,0,11.35,0,PI/4)}}
  // puertas laterales de marco blanco y frontón
  for(const q of [8.75,22.6]){kx(arco(THREE,q,1.7,0,2.9),.06,.14,q<c?PU:OS);kx(marco(THREE,q,1.7,0,2.9,.2),.06,.3,W);for(const k of [-1,1]){kb(q+k*1.25-.2,q+k*1.25+.2,0,4.1,.06,.42,W);kb(q+k*1.25-.27,q+k*1.25+.27,0,.7,.06,.5,W)}kb(q-1.65,q+1.65,4.1,4.45,.06,.55,W);kx(poli(THREE,[q-1.75,4.45,q+1.75,4.45,q,5.45]),.06,.5,W)}
  // la torre
  {const hw=3.75,ts=hw+.05,to=-hw+.35,T=cuerpo(ts,to),B=(w,h,d,col,x,y,z,mk)=>T(new THREE.BoxGeometry(w,h,d),col,x,y+h/2,z,0,mk);
    const cor=(y,out,h)=>{B(2*hw+out*2,h,2*hw+out*2,W,0,y,0);B(2*hw+out,h*.6,2*hw+out,W,0,y-h*.6,0)};
    const cara=(g,col,x,y,z,mk)=>{for(let i=0;i<4;i++){const a=i*PI/2;T(g.clone(),col,x*Math.cos(a)+z*Math.sin(a),y,-x*Math.sin(a)+z*Math.cos(a),a,mk)}};
    const ext=(sh,d)=>new THREE.ExtrudeGeometry(sh,{depth:d,bevelEnabled:false,curveSegments:10}),bx=(w,h,d)=>new THREE.BoxGeometry(w,h,d);
    B(2*hw,20.5,2*hw,OC,0,0,0);cor(10,.35,.4);cor(20,.45,.5);cara(bx(2*hw+.3,1.1,.2),W,0,.55,hw+.05);
    for(const [y0,y1] of [[1.1,9.7],[10.5,19.6]]){for(const k of [-1,1]){cara(bx(1,y1-y0,.22),OC,k*(hw-.5),(y0+y1)/2,hw+.08);cara(bx(.55,y1-y0-1.2,.06),TE,k*(hw-.5),(y0+y1)/2,hw+.21);cara(bx(1.15,.3,.34),W,k*(hw-.5),y1-.15,hw+.1)}
      cara(bx(4.9,y1-y0-.8,.06),TE,0,(y0+y1)/2,hw+.02);cara(bx(4.2,.18,.14),W,0,(y0+y1)/2+1.9,hw+.06)}
    for(const y of [2.4,12]){cara(ext(arco(THREE,0,1.5,0,2.6),.05),'#40586a',0,y,hw+.06);cara(ext(marco(THREE,0,1.5,0,2.6,.3),.2),W,0,y,hw+.05);cara(bx(2.5,.22,.4),W,0,y-.1,hw+.15);cara(bx(.07,3.2,.04),W,0,y+1.6,hw+.13);cara(bx(1.5,.07,.04),W,0,y+1.5,hw+.13)}
    for(const y of [7.9,17.6]){cara(ext(disco(THREE,0,0,.62),.08),W,0,y,hw+.05);cara(ext(disco(THREE,0,0,.42),.1),'#40586a',0,y,hw+.05)}
    // campanario calado
    const b=3.3,y0=20.5,h=6.2;for(let i=0;i<4;i++){const g=ext(calada(THREE,b,h,[[0,2.3,1,3.9]]),.6),a=i*PI/2;g.translate(0,0,b-.6);T(g,OC,0,y0,0,a);const m=ext(marco(THREE,0,2.3,1,3.9,.25),.14);m.translate(0,0,b);T(m,W,0,y0,0,a);for(const k of [-1,1]){const q=bx(.9,h,.25);q.translate(k*(b-.45),h/2,b+.06);T(q,TE,0,y0,0,a);const r=bx(1.05,.3,.4);r.translate(k*(b-.45),h-.5,b+.06);T(r,W,0,y0,0,a)}
      const l=bx(2.3,.6,.12);l.translate(0,1.3,b-.3);T(l,W,0,y0,0,a)}
    T(new THREE.CylinderGeometry(.35,.8,1.2,12,1,true),'#6b5631',0,y0+3.6,0,0,'plain');B(6.4,.1,6.4,'#8a6a45',0,y0,0);B(2*b+1,.5,2*b+1,W,0,y0+h,0);B(2*b+.5,.35,2*b+.5,W,0,y0+h-.35,0);
    // remates de las esquinas y tambor ochavado con ventanas
    const y2=y0+h+.5;for(const i of [-1,1])for(const j of [-1,1]){B(.8,1.3,.8,W,i*(b-.1),y2,j*(b-.1));T(new THREE.ConeGeometry(.5,2,4),RO,i*(b-.1),y2+2.3,j*(b-.1),PI/4);T(new THREE.SphereGeometry(.16,8,6),W,i*(b-.1),y2+3.4,j*(b-.1))}
    T(new THREE.CylinderGeometry(2.85,3,4,8),OC,0,y2+2,0,PI/8);for(let i=0;i<8;i++){const a=i*PI/4,R=2.72,pt=(g,col,z)=>{g.translate(0,0,z);T(g,col,0,y2,0,a)};pt(ext(arco(THREE,0,1.15,.6,2.4),.05),OS,R);pt(ext(marco(THREE,0,1.15,.6,2.4,.22),.14),W,R);const q=bx(.45,4,.3);q.translate(0,2,3);T(q,W,0,y2,0,a+PI/8)}
    T(new THREE.CylinderGeometry(3.4,3.2,.45,8),W,0,y2+4.1,0,PI/8);
    // cúpula rosada con costillas blancas y óvalos calados, linterna y aguja
    const y3=y2+4.3;T(new THREE.SphereGeometry(2.95,20,10,0,TAU,0,PI/2),RO,0,y3,0,0,null,[1,1.35,1]);costillas(THREE,T,2.97,y3,1.35,8,.13,W);
    for(let i=0;i<8;i++){const a=(i+.5)*PI/4,g=new THREE.TorusGeometry(.45,.09,5,14);g.rotateX(-.35);g.translate(0,1.7,2.78);T(g,W,0,y3,0,a)}
    const y4=y3+3.8;T(new THREE.CylinderGeometry(1.1,1.25,.4,12),W,0,y4+.1,0);T(new THREE.CylinderGeometry(.5,.5,1.9,8),OS,0,y4+1.2,0,0,'plain');for(let i=0;i<8;i++){const a=i*PI/4;T(new THREE.CylinderGeometry(.11,.11,1.9,6),W,Math.sin(a)*.78,y4+1.2,Math.cos(a)*.78)}
    T(new THREE.CylinderGeometry(1.05,1.05,.3,12),W,0,y4+2.25,0);T(new THREE.ConeGeometry(.8,3.7,8),RO,0,y4+4.2,0);T(new THREE.SphereGeometry(.17,8,6),'#d9b24a',0,y4+6.1,0,0,'plain');cruz(THREE,T,y4+6.2,.9,'#3b3024');
    const q=fP(e,ts,to);XGLOW.push([q[0],gy+y0+2.5,q[1],0xffd79a,.7]);H.addSolidPoly(K.rp(0,2*hw+.1,-6,.4))}
  for(const q of [3.8,9.5,15.2,21,25])XGLOW.push([...(r=>[r[0],gy+.3,r[1]])(fP(e,q,1.6)),0xffd08a,.5]);
  icon('church',...fP(e,c,-20),s.n);window.__catedral={gy,e:[e.lx,e.lz,e.yaw]}}

/* San Pedro Claver: fachada de piedra dorada de dos cuerpos entre dos torres con campanario y cupulín oscuro, rosetón, frontón curvo con el
   reloj; atrás la nave abovedada, el crucero y la gran cúpula de Lelarge con sus costillas y la linterna */
function claver(H,s,P){const {THREE,fr,fP,minG,band,ring,flatRoof,addSolidPoly,addSpecial,XGLOW,icon,WHITE,colObj,edges,ground,geoInto,place,solidAt}=H;
  const e=fr(-213.5,65.7,-213.5,94,null),gy=minG(P),K=kit(H,e,gy),{kb,kx,mass,cuerpo}=K,L=e.L,c=L/2;
  const OR=cl('#e8bd7c',1.3),OR2='#dcba84',OR3='#c79f63',GR=cl('#d6c6a2',1.35),W='#f7f1e2',CR='#efd9a6',RJ='#6e1f1a',OS='#2a2320',CUP='#6a6050',BO='#d6ccb4',TW=8.2,H1=12,H2=19.6;
  band(P,gy-2,gy+13,'coralS',K.C(GR),gy,5,5,false);ring(P,gy+12.8,gy+13.3,.3,colObj('#d8caa8'),'plain');flatRoof(P,gy+13.1,'roof_flat',colObj('#d9d0ba'),6);addSolidPoly(P);addSpecial(P);
  // ventanas de los costados
  for(const q of edges(P)){if(Math.abs(q.nz)<.9||q.L<9)continue;const f=fr(q.ax,q.az,q.bx,q.bz,P),J=kit(H,f,gy);for(let t=4;t<f.L-2;t+=6.5){const w=fP(f,t,1);if(solidAt(w[0],w[1]))continue;J.kb(t-.95,t+.95,7.4,9.9,.02,.14,OR2);J.kb(t-.7,t+.7,7.65,9.65,.14,.17,RJ,'plain')}}
  // bóveda de la nave, brazos del crucero y la cúpula
  const med=(r,l,s0,o0,ry,ky,col)=>{const g=new THREE.CylinderGeometry(r,r,l,20,1,false,PI/2,PI);g.rotateX(PI/2);return cuerpo(s0,o0)(g,col,0,13,0,ry,null,[1,ky,1])},CO=-41;
  med(6,54,c,-28,0,.8,BO);med(5.6,L-1,c,CO,PI/2,.86,BO);for(const k of [-1,1]){const T=cuerpo(c+k*(L/2-.4),CO);T(new THREE.BoxGeometry(.2,1.6,1.2),OS,k*.05,15.1,0,0,'plain')}
  {const T=cuerpo(c,CO),ex=(sh,d)=>new THREE.ExtrudeGeometry(sh,{depth:d,bevelEnabled:false,curveSegments:10}),y0=17.6;T(new THREE.BoxGeometry(11.4,5,11.4),W,0,15.3,0);T(new THREE.CylinderGeometry(5.9,6.1,.7,24),W,0,y0+.3,0);T(new THREE.CylinderGeometry(4.7,4.7,5,24),CR,0,y0+3,0);
    for(let i=0;i<8;i++){const a=i*PI/4,g=ex(arco(THREE,0,1.5,.9,3),.1);g.translate(0,0,4.68);T(g,'#33424c',0,y0,0,a);const m=ex(marco(THREE,0,1.5,.9,3,.24),.2);m.translate(0,0,4.66);T(m,W,0,y0,0,a);
      for(const d of [-.42,.42]){T(new THREE.CylinderGeometry(.24,.26,4,8),W,Math.sin(a+PI/8)*5.25+Math.cos(a+PI/8)*d,y0+2.6,Math.cos(a+PI/8)*5.25-Math.sin(a+PI/8)*d)}const q=new THREE.BoxGeometry(1.7,.4,1.4);q.translate(0,4.8,5.1);T(q,W,0,y0,0,a+PI/8);
      const v=ex(disco(THREE,0,0,.55),.5);v.translate(0,5.5,4.9);T(v,W,0,y0,0,a+PI/8)}
    T(new THREE.CylinderGeometry(5.35,5.2,.5,24),W,0,y0+5.6,0);const y1=y0+5.8;T(new THREE.SphereGeometry(4.95,28,12,0,TAU,0,PI/2),'#dfb583',0,y1,0,0,null,[1,1.28,1]);costillas(THREE,T,4.98,y1,1.28,8,.22,W);
    for(let i=0;i<8;i++){const a=(i+.5)*PI/4,g=new THREE.TorusGeometry(.5,.14,6,14);g.rotateX(-.42);g.translate(0,2.9,4.55);T(g,W,0,y1,0,a);const d=new THREE.CircleGeometry(.45,14);d.rotateX(-.42);d.translate(0,2.9,4.6);T(d,'#4a4038',0,y1,0,a,'plain')}
    const y2=y1+6.2;T(new THREE.CylinderGeometry(1.35,1.5,.5,12),W,0,y2+.1,0);T(new THREE.CylinderGeometry(.65,.65,2.1,8),OS,0,y2+1.3,0,0,'plain');for(let i=0;i<8;i++){const a=i*PI/4;T(new THREE.CylinderGeometry(.14,.14,2.1,6),W,Math.sin(a)*.95,y2+1.3,Math.cos(a)*.95)}
    T(new THREE.CylinderGeometry(1.25,1.25,.3,12),W,0,y2+2.45,0);T(new THREE.ConeGeometry(1.05,2.6,8),'#dfb583',0,y2+3.9,0);cruz(THREE,T,y2+5.1,1,'#3b3024')}
  // fachada: dos cuerpos con pilastras pareadas y cornisas que se quiebran; las torres salen un poco
  mass(TW-.2,L-TW+.2,-1.4,.1,0,H2,OR,'stoneLit');for(const a of [0,L-TW])mass(a,a+TW,-TW,.5,0,H2,OR,'stoneLit');
  const cor=(y,h)=>{for(const [a,b,o] of [[TW,L-TW,.1],[0,TW,.5],[L-TW,L,.5]]){kb(a-.25,b+.25,y,y+h*.55,o-.4,o+.35,OR3);kb(a-.4,b+.4,y+h*.55,y+h,o-.4,o+.6,OR2)}};
  cor(H1-.6,.9);cor(H2-.5,.9);for(const a of [0,L-TW])for(const y of [H1-.6,H2-.5])kb(a-.35,a+TW+.35,y+.5,y+.9,-TW-.3,.1,OR2);kb(-.15,L+.15,0,1.1,0,.75,OR3);
  for(const [y0,y1] of [[1.1,H1-.6],[H1+.3,H2-.5]])for(const [q,o] of [[.7,.5],[1.75,.5],[TW-1.75,.5],[TW-.7,.5],[TW+.75,.1],[L-TW-.75,.1],[L-TW+.7,.5],[L-TW+1.75,.5],[L-1.75,.5],[L-.7,.5]]){mass(q-.4,q+.4,o-.1,o+.3,y0,y1,OR,'stoneLit');kb(q-.5,q+.5,y1-.5,y1,o,o+.42,OR2)}
  for(const m of [TW/2,L-TW/2]){
    for(const [y,h] of [[2.4,2.1],[16.4,1.7]]){kb(m-.85,m+.85,y-.2,y+h+.2,.5,.62,OR2);kb(m-.62,m+.62,y,y+h,.62,.65,RJ,'plain');kb(m-.03,m+.03,y,y+h,.65,.68,'#3d110e','plain')}
    for(const [y,r] of [[8.2,.95],[14.2,.8]]){kx(disco(THREE,m,y,r),.5,.68,OR2);kx(disco(THREE,m,y,r*.72),.68,.71,RJ);kb(m-.04,m+.04,y-r*.7,y+r*.7,.71,.74,'#3d110e','plain');kb(m-r*.7,m+r*.7,y-.04,y+.04,.71,.74,'#3d110e','plain')}
    // campanario de dos arcos por cara con barandilla blanca, cupulín oscuro y linterna
    const T=cuerpo(m,.5-TW/2),b=3.65,y0=H2+.4,h=5.4;for(let i=0;i<4;i++){const a=i*PI/2,g=K.V(new THREE.ExtrudeGeometry(calada(THREE,b,h,[[-1.25,1.45,.9,3.1],[1.25,1.45,.9,3.1]]),{depth:.7,bevelEnabled:false,curveSegments:10}),.2);g.translate(0,0,b-.7);T(g,OR,0,y0,0,a,'stoneLit');
      for(const k of [-1.25,1.25]){for(let j=-2;j<=2;j++){const q=new THREE.CylinderGeometry(.08,.08,.65,6);q.translate(k+j*.28,1.25,b-.3);T(q,W,0,y0,0,a)}const r=new THREE.BoxGeometry(1.5,.12,.3);r.translate(k,1.64,b-.3);T(r,W,0,y0,0,a);T(new THREE.CylinderGeometry(.22,.48,.7,10,1,true),'#5b4a2e',Math.sin(a)*(b-1.2)+Math.cos(a)*k,y0+2.9,Math.cos(a)*(b-1.2)-Math.sin(a)*k,0,'plain')}
      for(const k of [-1,1]){const q=new THREE.BoxGeometry(.6,h,.25);q.translate(k*(b-.3),h/2,b+.05);T(q,OR2,0,y0,0,a)}}
    T(new THREE.BoxGeometry(2*b,.1,2*b),'#7d6c4e',0,y0+.05,0);T(new THREE.BoxGeometry(2*b+.5,.35,2*b+.5),OR2,0,y0+h,0);T(new THREE.BoxGeometry(2*b+1,.35,2*b+1),OR2,0,y0+h+.35,0);const y1=y0+h+.5;
    for(const i of [-1,1])for(const j of [-1,1])T(new THREE.ConeGeometry(.35,1,4),OR2,i*(b+.05),y1+.5,j*(b+.05),PI/4);
    T(new THREE.CylinderGeometry(3.3,3.5,.4,8),CUP,0,y1+.2,0,PI/8);T(new THREE.SphereGeometry(3.25,16,8,0,TAU,0,PI/2),CUP,0,y1+.4,0,0,null,[1,.8,1]);T(new THREE.CylinderGeometry(.85,1,.4,8),OR2,0,y1+3,0);
    for(let i=0;i<6;i++){const a=i*PI/3;T(new THREE.CylinderGeometry(.12,.12,1.3,6),OR2,Math.sin(a)*.6,y1+3.8,Math.cos(a)*.6)}T(new THREE.CylinderGeometry(.85,.85,.2,8),OR2,0,y1+4.5,0);T(new THREE.ConeGeometry(.75,1.3,8),CUP,0,y1+5.2,0);
    const g=fP(e,m,.5-TW/2);XGLOW.push([g[0],gy+y0+2.5,g[1],0xffd08a,.6])}
  // portada: puerta roja de arco, columnas, frontón partido y la hornacina con el santo
  kx((()=>{const h=poli(THREE,[c-3.4,0,c+3.4,0,c+3.4,8,c-3.4,8]);h.holes.push(arco(THREE,c,3.5,.02,4.9));return h})(),.1,.5,OR,'stoneLit');kx(arco(THREE,c,3.5,0,4.9),.12,.22,RJ);kx(marco(THREE,c,3.5,0,4.9,.35),.5,.68,OR2);kb(c-.05,c+.05,0,6.6,.22,.27,'#3d110e','plain');
  for(let y=.9;y<5;y+=.8)for(const d of [-1.35,-.9,-.45,.45,.9,1.35])kb(c+d-.05,c+d+.05,y,y+.1,.22,.28,'#b98f4a','plain');kb(c-1.7,c+1.7,4.85,5,.22,.3,'#3d110e','plain');
  for(const k of [-1,1])for(const d of [2.55,3.3]){const q=c+k*d;kb(q-.36,q+.36,0,1.4,.45,1.15,OR2);cuerpo(q,.8)(new THREE.CylinderGeometry(.24,.28,5.6,10),OR2,0,4.2,0,0,null);kb(q-.36,q+.36,7,7.35,.45,1.15,OR2)}
  kb(c-3.9,c+3.9,7.35,8.1,.1,1.2,OR3);kb(c-4.1,c+4.1,8.1,8.4,.1,1.4,OR2);
  for(const k of [-1,1]){kx(poli(THREE,k<0?[c-4,8.4,c-1.5,8.4,c-1.5,9.7]:[c+1.5,8.4,c+4,8.4,c+1.5,9.7]),.1,.9,OR2);cuerpo(c+k*3.7,.5)(new THREE.ConeGeometry(.35,1.4,6),OR2,0,9.3,0)}
  kb(c-1.3,c+1.3,8.4,11,.1,.45,OR3);kx(arco(THREE,c,1.3,8.7,10),.45,.48,'#6e5c3e');kx(marco(THREE,c,1.3,8.7,10,.16),.45,.6,OR2);{const T=cuerpo(c,.62);T(new THREE.CylinderGeometry(.17,.3,1.3,10),'#f1ede2',0,9.35,0);T(new THREE.SphereGeometry(.17,10,8),'#f1ede2',0,10.15,0)}
  // rosetón con su reja
  {const y=15.6,r=1.9;kx(disco(THREE,c,y,r+.4),.1,.3,OR2);kx(disco(THREE,c,y,r),.3,.33,'#46545e');for(let i=-2;i<=2;i++){const d=i*.62,q=Math.sqrt(r*r-d*d);kb(c+d-.05,c+d+.05,y-q,y+q,.33,.4,'#d8c79c');kb(c-q,c+q,y+d-.05,y+d+.05,.33,.4,'#d8c79c')}}
  // el frontón curvo crema y blanco con el reloj
  {const y=H2+.4,f=(x)=>x<1.9?4.6:x<2.3?3.4:.7+2.4*Math.pow(1-(x-2.3)/3.6,2),R=[];for(let i=-24;i<=24;i++){const x=i/24*5.9;R.push([c+x,y+f(Math.abs(x))])}
    kx(poli(THREE,[c-5.9,y,...R.flat(),c+5.9,y]),-.7,-.1,CR);const up=R.map(([a,b])=>[a,b+.3]);kx(poli(THREE,[...R.flat(),...up.slice().reverse().flat()]),-.85,.12,W);
    kb(c-5.9,c+5.9,y,y+.3,-.1,.1,W);for(const k of [-1,1]){kb(c+k*1.75-.2,c+k*1.75+.2,y+.3,y+4.5,-.1,.12,W);cuerpo(c+k*5.6,-.4)(new THREE.ConeGeometry(.4,1.5,6),W,0,y+1.7,0)}
    const rel=H.ctex(256,256,(g,w)=>{const m=w/2;g.clearRect(0,0,w,w);g.fillStyle='#24344a';g.beginPath();g.arc(m,m,m-2,0,TAU);g.fill();g.fillStyle='#fbf8ef';g.beginPath();g.arc(m,m,m-16,0,TAU);g.fill();g.fillStyle='#1d1b18';g.textAlign='center';g.textBaseline='middle';g.font='700 26px Georgia,serif';
      ['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'].forEach((t,i)=>{const a=i/12*TAU;g.fillText(t,m+Math.sin(a)*88,m-Math.cos(a)*88)});g.strokeStyle='#1d1b18';g.lineCap='round';for(const [a,l,q] of [[-1.05,48,9],[.95,72,6]]){g.lineWidth=q;g.beginPath();g.moveTo(m,m);g.lineTo(m+Math.sin(a)*l,m-Math.cos(a)*l);g.stroke()}},false);
    H.fmesh(e,gy,c,y+2.5,-.05,2.7,2.7,H.smat(rel,{transparent:true,alphaTest:.4}));cruz(THREE,cuerpo(c,-.4),y+4.9,1.1,'#3b3024')}
  for(const q of [2.5,7,14.1,21,26])XGLOW.push([...(r=>[r[0],gy+.3,r[1]])(fP(e,q,2.4)),0xffd08a,.55]);
  // en la plaza: el bronce de San Pedro Claver con un esclavizado
  {const q=fP(e,22.5,8),y=ground(...q);if(!solidAt(...q)){const B=colObj('#4a3d2c'),put=(g,x,yy,z,ry,sc)=>geoInto('plain',g,B,place(q[0]+x,y+yy,q[1]+z,0,ry||0,0,...(sc||[1,1,1])));H.box(2.4,.35,1.5,'#cdbf9f',q[0],y+.17,q[1],0,'coralS');
    put(new THREE.CylinderGeometry(.17,.38,1.45,12),0,1.07,.3);put(new THREE.SphereGeometry(.16,10,8),0,1.98,.3);put(new THREE.CylinderGeometry(.13,.16,.3,8),0,1.78,.3);put(new THREE.BoxGeometry(.12,.12,.75),.12,1.6,0);
    put(new THREE.CylinderGeometry(.2,.17,.65,10),.05,1.35,-.42);put(new THREE.SphereGeometry(.15,10,8),.05,1.86,-.42);for(const k of [-.1,.1])put(new THREE.CylinderGeometry(.085,.075,.75,8),.05+k,.72,-.42);addSolidPoly(H.rectPts(q[0],q[1],2.4,1.5,0))}}
  icon('church',...fP(e,c,-12),s.n);window.__claver={gy,e:[e.lx,e.lz,e.yaw]}}

/* Plaza de los Coches y Portal de los Dulces. Las casas del costado occidental, de sur a norte como en las fotos (i: puntos del frente en
   FRENTE; m: un punto dentro de su planta; bal: balcones por piso [de, a, techo]); la galería va dentro de las casas, detrás de los arcos */
const FRENTE=[[-65.9,-21.4],[-64.7,-27.4],[-62.9,-34.5],[-61.6,-41.1],[-59.7,-54.6],[-57.1,-64.5],[-56.5,-68.6],[-50,-97.3]],HONDO=3.4;
const VERDE='#2f6b57',CAFE='#5e3a22',BLANCO='#f6f1e4';
const CASAS=[
  {m:[-72,-26],fl:2,col:'#dcae58',mad:VERDE,hoja:VERDE,bal:[[[.02,.98,1]]]},
  {m:[-72,-31],fl:2,col:'#e0b468',mad:CAFE,hoja:CAFE,bal:[[[.18,.9,1]]]},
  {m:[-72,-37],fl:3,col:'#c07aa0',mad:VERDE,hoja:'#6b3a4c',bal:[[[.04,.96,0]],[[.04,.96,1]]]},
  {m:[-72,-46],fl:5,col:'#d6ab62',mad:null,hoja:'#7a4a2a',bal:[0,1,2,3].map(()=>[[.03,.32],[.355,.645],[.68,.97]])},
  {m:[-68,-62],fl:2,col:'#b0664e',mad:CAFE,hoja:CAFE,bal:[[[.06,.94,1]]]},
  {m:[-66,-69],fl:2,col:'#d3a066',mad:VERDE,hoja:VERDE,bal:[[[.1,.9,1]]]},
  {m:[-62,-84],fl:3,col:'#e0bd74',mad:CAFE,hoja:CAFE,bal:[[[.02,.3,0],[.36,.64,0],[.7,.98,0]],[[.02,.3,1],[.36,.64,0],[.7,.98,1]]]}];
// los dos edificios claros del fondo, al norte de la plaza: su frente y sus pisos
const FONDO=[{m:[-25,-109],a:[-21.1,-102.7],b:[-29.5,-103.1],fl:4,col:'#ece3cc',alto:1},{m:[-60,-108],a:[-50.7,-104.7],b:[-73.1,-105.4],fl:4,col:'#e2d5b4',alto:0}];
// puertas de los bares y restaurantes reales que dan a la galería: los puestos no las tapan
const PUERTAS=[[-62.4,-48.2],[-60.1,-60.2],[-58.5,-67.4],[-61.8,-52.5],[-54,-87.8],[-65.7,-31],[-64.2,-37.4],[-67,-24.9]];
const DULCES=[];   // puestos del portal: [x, z] del comprador (los usa ventas)

// que el juego no construya la casa genérica: busca el promedio de los vértices, que en plantas en C cae por fuera de la planta
function saltar(SIT_SKIP,p){let x=0,z=0;const n=p.length/2;for(let i=0;i<p.length;i+=2){x+=p[i]/n;z+=p[i+1]/n}SIT_SKIP.push(p);if(!dentro(p,x,z))SIT_SKIP.push([x-.3,z-.3,x+.3,z-.3,x+.3,z+.3,x-.3,z+.3])}
function dentro(p,x,z){let c=false;for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)if((p[i+1]>z)!==(p[j+1]>z)&&x<(p[j]-p[i])*(z-p[i+1])/(p[j+1]-p[i+1])+p[i])c=!c;return c}
function prepararCoches(MAP,SIT,SIT_SKIP){const casas=[],busca=m=>MAP.buildings.find(b=>dentro(b[3],m[0],m[1]));
  CASAS.forEach((c,i)=>{const bd=busca(c.m);if(!bd)return;const a=FRENTE[i],b=FRENTE[i+1],P=[],en=(x,z,q)=>Math.hypot(x-q[0],z-q[1])<.3;
    // la planta sin quiebres menores entre las dos esquinas del frente
    for(let k=0;k<bd[3].length;k+=2){const x=bd[3][k],z=bd[3][k+1];if(en(x,z,[-58.9,-53.3]))continue;P.push(x,z)}
    const n=P.length/2,ia=[...Array(n).keys()].find(k=>en(P[k*2],P[k*2+1],a)),ib=[...Array(n).keys()].find(k=>en(P[k*2],P[k*2+1],b));if(ia===undefined||ib===undefined)return;
    // planta baja: el frente se corre hacia adentro por las medianeras
    const L=Math.hypot(b[0]-a[0],b[1]-a[1]),nx=(b[1]-a[1])/L,nz=-(b[0]-a[0])/L,R=P.slice();
    for(const [k,o] of [[ia,ib],[ib,ia]]){const j=(k+1)%n===o?(k+n-1)%n:(k+1)%n;let dx=P[j*2]-P[k*2],dz=P[j*2+1]-P[k*2+1];const l=Math.hypot(dx,dz);dx/=l;dz/=l;const t=HONDO/Math.max(.5,Math.abs(dx*nx+dz*nz));R[k*2]+=dx*t;R[k*2+1]+=dz*t}
    casas.push(Object.assign({P,R,a,b},c));saltar(SIT_SKIP,P);saltar(SIT_SKIP,R);bd[3]=R});   // en el mapa queda la planta baja: así las puertas de los locales dan a la galería
  const fondo=[];for(const f of FONDO){const bd=busca(f.m);if(bd){fondo.push(Object.assign({P:bd[3]},f));saltar(SIT_SKIP,bd[3])}}
  const sq=MAP.squares.find(p=>dentro(p,-30,-88));if(sq)sq.propia=1;   // sus árboles van puestos a mano
  if(casas.length)SIT.push({n:'Portal de los Dulces',k:'centro',m:'coches',x:-55,z:-60,casas,fondo,plaza:sq})}

// techos de teja, puertas-ventana y balcones coloniales
function herrajes(H){const {THREE,geoInto,colObj,WHITE,fM}=H;
  const claro=(c,k)=>colObj(c).multiplyScalar(k);
  // techo de teja inclinado: de (o0,y0) a (o1,y1)
  const teja=(e,gy,s0,s1,o0,y0,o1,y1)=>{const k=2.2,sl=Math.hypot(o1-o0,y1-y0)/k,g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([s0,y0,o0,s1,y0,o0,s1,y1,o1,s0,y0,o0,s1,y1,o1,s0,y1,o1],3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute([s0/k,0,s1/k,0,s1/k,sl,s0/k,0,s1/k,sl,s0/k,sl],2));geoInto('roof_tile',g,WHITE,fM(e,gy))};
  // puerta-ventana de balcón: marco, vano y dos hojas abiertas contra el muro
  const puerta=(K,c,y,w,h,hoja,marcoC)=>{K.kb(c-w/2-.13,c+w/2+.13,y,y+h+.14,.05,.12,marcoC);K.kb(c-w/2,c+w/2,y,y+h,.12,.14,'#2c2119','plain');for(const k of [-1,1]){const a=c+k*(w/2+.02+w*.22);K.kb(a-w*.21,a+w*.21,y+.03,y+h,.12,.18,hoja);for(let q=.35;q<h-.2;q+=.3)K.kb(a-w*.16,a+w*.16,y+q,y+q+.07,.18,.2,hoja)}};
  const balcon=(K,s0,s1,y,mad,techo,bal)=>{const V=1.05,f=.06;   // vuelo
    if(mad){K.kb(s0,s1,y-.16,y,f,V,mad);for(let q=s0+.2;q<s1;q+=.9)K.kb(q-.07,q+.07,y-.42,y-.16,f,V-.15,mad);
      for(const [yy,h] of [[.12,.07],[.92,.09]]){K.kb(s0,s1,y+yy,y+yy+h,V-.09,V,mad);for(const q of [s0,s1-.09])K.kb(q,q+.09,y+yy,y+yy+h,f,V,mad)}
      for(let q=s0+.09;q<s1;q+=.19)K.kb(q-.025,q+.025,y+.12,y+.95,V-.07,V-.02,bal||mad);for(const q of [s0+.04,s1-.05])for(let o=.25;o<V-.1;o+=.19)K.kb(q-.025,q+.025,y+.12,y+.95,o-.025,o+.025,bal||mad);
      const m=Math.max(1,Math.round((s1-s0)/2.4));for(let i=0;i<=m;i++){const q=s0+.06+(s1-s0-.12)*i/m;K.kb(q-.06,q+.06,y,y+(techo?2.55:1.08),V-.12,V,mad)}
      if(techo){K.kb(s0,s1,y+2.5,y+2.62,V-.14,V+.02,mad);teja(K.e,K.gy,s0-.15,s1+.15,V+.3,y+2.52,f,y+3.1)}}
    else{K.kb(s0,s1,y-.22,y,f,V,BLANCO);K.kb(s0+.15,s1-.15,y-.42,y-.22,f,V-.25,BLANCO);K.kb(s0,s1,y+.85,y+1,V-.17,V+.02,BLANCO);for(const q of [s0,s1-.16]){K.kb(q,q+.16,y+.85,y+1,f,V,BLANCO);K.kb(q,q+.16,y,y+1.05,V-.17,V,BLANCO)}
      for(let q=s0+.3;q<s1-.2;q+=.27)K.cuerpo(q,V-.08)(new THREE.CylinderGeometry(.06,.09,.85,6),BLANCO,0,y+.43,0);for(const q of [s0+.08,s1-.08])for(let o=.3;o<V-.2;o+=.27)K.cuerpo(q,o)(new THREE.CylinderGeometry(.06,.09,.85,6),BLANCO,0,y+.43,0)}};
  return{claro,teja,puerta,balcon}}

function coches(H,s){const {THREE,fr,fP,fM,ccw,band,ring,flatRoof,flatPoly,geoInto,place,colObj,ground,solidAt,addSolidPoly,addSpecial,fsolid,rectPts,XTREES,XGLOW,LATER,stayAt,WHITE,GF,FL,box,ctex,smat,signAt,icon,hash,roadClear,nearestRoad}=H;
  const {claro,teja,puerta,balcon}=herrajes(H);
  const puestos=[];
  s.casas.forEach((h,i)=>{const P=ccw(h.P),R=ccw(h.R),e=fr(...h.b,...h.a,null),L=e.L,C=colObj(h.col);let gy=1e9;for(let t=0;t<=1;t+=.1)for(const o of [0,-HONDO])gy=Math.min(gy,ground(...fP(e,t*L,o)));
    const K=kit(H,e,gy),{kb,kx}=K,top=GF+(h.fl-1)*FL,n=Math.max(1,Math.round(L/3.3)),p=L/n,AW=Math.min(2.5,p*.74),SP=2.45,alto=h.mad===null;
    band(R,gy-1.5,gy+GF,'plainLit',claro(h.col,.96),gy,5,5,false);band(P,gy+GF,gy+top,'col_up',C,gy+GF,FL,8,true);kb(0,L,GF,top,-.1,.05,h.col);addSolidPoly(R);addSpecial(P);
    // la galería: cielo raso con vigas, piso de ladrillo y un farol por tramo
    cubierto(H,e,0,L,-HONDO,-.3,gy+GF-.8);cubierto(H,e,0,L,-.6,0,gy+SP+AW/2);kb(0,L,GF-.14,GF+.02,-HONDO-.05,-.3,'#e9dfc6');for(let q=.4;q<L;q+=.8)kb(q-.06,q+.06,GF-.28,GF-.14,-HONDO,-.6,CAFE);
    flatPoly([...fP(e,0,-HONDO-.1),...fP(e,L,-HONDO-.1),...fP(e,L,.25),...fP(e,0,.25)],'plaza',.235,2.2,colObj('#f0c0a0'));
    for(let j=0;j<n;j++){const c=(j+.5)*p,a=j*p,b=a+p,sh=new THREE.Shape();sh.moveTo(a,0);sh.lineTo(c-AW/2,0);sh.lineTo(c-AW/2,SP);sh.absarc(c,SP,AW/2,PI,0,true);sh.lineTo(c+AW/2,0);sh.lineTo(b,0);sh.lineTo(b,GF);sh.lineTo(a,GF);sh.lineTo(a,0);
      kx(sh,-.6,.05,h.col);if(alto||h.fl===3)kx(marco(THREE,c,AW,SP,SP,.15),.05,.11,BLANCO);
      if(j%2===0){const f=fP(e,c,-1.7);kb(c-.02,c+.02,3.75,GF-.14,-1.72,-1.68,'#24211e','plain');kb(c-.14,c+.14,3.35,3.75,-1.84,-1.56,'#ffeec2','plain');kb(c-.18,c+.18,3.72,3.8,-1.88,-1.52,'#24211e','plain');XGLOW.push([f[0],gy+3.5,f[1],0xffd79a,.5])}}
    for(let j=0;j<=n;j++){const a=Math.max(0,j*p-(p-AW)/2),b=Math.min(L,j*p+(p-AW)/2);kb(a,b,SP-.16,SP,-.66,.12,alto?BLANCO:claro(h.col,.86));kb(a,b,0,.55,-.64,.09,claro(h.col,.82));fsolid(e,a,b,-.62,.05);if(j>0&&j<n)puestos.push({e,K,s:j*p,gy})}
    // entrepisos, balcones y puertas
    for(let f=0;f<h.fl-1;f++){const y=GF+f*FL;kb(0,L,y-.1,y+.12,.05,.2,alto?BLANCO:claro(h.col,.86));
      for(const [u0,u1,te] of h.bal[f]||[]){const s0=u0*L,s1=u1*L;balcon(K,s0,s1,y+.14,h.mad,te);const m=Math.max(1,Math.round((s1-s0)/2.7));for(let q=0;q<m;q++)puerta(K,s0+(s1-s0)*(q+.5)/m,y+.14,1.1,2.35,h.hoja,alto?BLANCO:claro(h.col,1.12))}}
    // remate: alero de teja, o cornisa y antepecho blancos en el edificio alto
    if(alto){kb(-.05,L+.05,top-.1,top+.3,-.3,.55,BLANCO);ring(P,top+gy-.05,top+gy+.95,0,C,'plain');kb(0,L,top+.3,top+1.1,-.2,.08,h.col);kb(0,L,top+1.1,top+1.25,-.25,.18,BLANCO);flatRoof(P,gy+top+.4,'roof_flat',WHITE,6)}
    else{ring(P,gy+top-.05,gy+top+.3,.2,colObj('#efe6d0'),'plain');flatRoof(P,gy+top+.75,'roof_tile',WHITE,2.2);ring(P,gy+top+.3,gy+top+.76,0,C,'plain');teja(e,gy,-.05,L+.05,.75,top+.05,-.9,top+.85)}
    // arcos de las dos puntas de la galería
    if(i===0)costado(H,K,-.3,0,-HONDO,GF,-HONDO/2-.2,2,SP,h.col);if(i===s.casas.length-1)costado(H,K,L,L+.3,-HONDO,GF,-HONDO/2-.2,2,SP,h.col)});

  // los puestos del Portal de los Dulces: mesa con mantel detrás de un pilar, frascos de vidrio y bandejas, y la vendedora
  const DC=['#f3e2b0','#8d5a2b','#f7f3e8','#d9443a','#e98a2b','#c2185b','#6b3a1e','#f2c230'],MT=['#f6f1e4','#d9443a','#2f6db5','#f2c230','#2e8b57'];let np=0;
  puestos.forEach((q,i)=>{const {e,K,s:c}=q,yo=fP(e,c,-1.95);if(PUERTAS.some(p=>Math.hypot(p[0]-yo[0],p[1]-yo[1])<2.3)||DULCES.some(p=>Math.hypot(p[0]-yo[0],p[1]-yo[1])<3.1))return;const {kb,cuerpo}=K,m=MT[np%MT.length];kb(c-.85,c+.85,.16,.9,-1.3,-.68,m,'plain');kb(c-.9,c+.9,.86,.9,-1.34,-.64,'#e8dfc8','plain');
    for(let k=0;k<5;k++){const x=c-.68+k*.34,cc=DC[(k*3+i)%DC.length];cuerpo(x,-.82)(new THREE.CylinderGeometry(.12,.12,.3,10),cc,0,1.05,0,0,'plain');cuerpo(x,-.82)(new THREE.CylinderGeometry(.09,.12,.07,10),'#b9c4c6',0,1.235,0,0,'plain')}
    for(let k=0;k<3;k++){const x=c-.55+k*.55;kb(x-.24,x+.24,.9,.93,-1.3,-1.02,'#c9ced0','plain');for(let j=0;j<6;j++)kb(x-.2+(j%3)*.15,x-.09+(j%3)*.15,.93,.99,-1.27+(j>2?.13:0),-1.17+(j>2?.13:0),DC[(k*2+i+(j>2?1:0))%DC.length],'plain')}
    fsolid(e,c-.9,c+.9,-1.34,-.62);DULCES.push(fP(e,c,-1.95));np++;const v=fP(e,c+1.25,-1.15);const pal=np%3===1;LATER.push(()=>stayAt(pal?'palenquera':'vendor',v[0],v[1],e.yaw+PI,''))});
  {const h=s.casas[3]||s.casas[0],e=fr(...h.b,...h.a,null),q=fP(e,e.L/2,.14),t=ctex(512,96,(g,w,hh)=>{g.fillStyle='#27356f';g.fillRect(0,0,w,hh);g.fillStyle='#f3ead0';g.fillRect(8,8,w-16,hh-16);g.fillStyle='#1d1b18';g.textAlign='center';g.textBaseline='middle';g.font='700 40px Georgia,serif';g.fillText('PORTAL DE LOS DULCES',w/2,hh/2+2,w-40)});signAt(t,q[0],ground(...q)+GF-.33,q[1],e.yaw,2.2,.4)}

  // los edificios claros del fondo
  for(const h of s.fondo){const P=ccw(h.P),e=fr(...h.a,...h.b,h.P),L=e.L,gy=H.minG(P),K=kit(H,e,gy),{kb,kx}=K,top=GF+(h.fl-1)*FL,n=Math.max(2,Math.round(L/2.9)),p=L/n,C=colObj(h.col),SO=claro(h.col,.8);
    band(P,gy-1.5,gy+GF,'col_gf',C,gy,GF,8,true);band(P,gy+GF,gy+top,'col_up',C,gy+GF,FL,8,true);flatRoof(P,gy+top+.3,'roof_flat',WHITE,6);ring(P,gy+top-.05,gy+top+1,0,C,'plain');addSolidPoly(P);addSpecial(P);kb(0,L,0,top,0,.06,h.col);
    for(let j=0;j<n;j++){const c=(j+.5)*p;kx(arco(THREE,c,1.9,0,2.4),.06,.1,'#3a2c22');kx(marco(THREE,c,1.9,0,2.4,.22),.06,.2,BLANCO);
      for(let f=0;f<h.fl-1;f++){const y=GF+f*FL;if(h.alto){kx(arco(THREE,c,1.25,y+.2,y+1.9),.06,.09,'#33291f');kx(marco(THREE,c,1.25,y+.2,y+1.9,.16),.06,.16,BLANCO);kb(c-1.1,c+1.1,y+.02,y+.16,.06,.55,BLANCO);kb(c-1.1,c+1.1,y+.85,y+.97,.42,.55,BLANCO);for(let q=-.95;q<=1;q+=.24)kb(c+q-.05,c+q+.05,y+.16,y+.85,.44,.53,BLANCO)}
        else{kb(c-.62,c+.62,y+.75,y+2.6,.06,.14,BLANCO);kb(c-.5,c+.5,y+.87,y+2.48,.14,.16,'#33291f','plain');kb(c-.03,c+.03,y+.87,y+2.48,.16,.19,BLANCO);kb(c-.5,c+.5,y+1.65,y+1.7,.16,.19,BLANCO)}}}
    for(let f=0;f<h.fl;f++){const y=GF+f*FL;kb(-.03,L+.03,y-.12,y+.06,.06,.3,f===h.fl-1?BLANCO:SO)}for(const q of [0,L-.45])kb(q,q+.45,0,top,.06,.18,BLANCO);
    if(h.alto){const c=L/2;kx((()=>{const sh=new THREE.Shape();sh.moveTo(.2,top);sh.lineTo(L-.2,top);sh.lineTo(L-.2,top+.8);sh.quadraticCurveTo(c+1.9,top+.9,c+1.6,top+1.9);sh.quadraticCurveTo(c,top+3.1,c-1.6,top+1.9);sh.quadraticCurveTo(c-1.9,top+.9,.2,top+.8);sh.lineTo(.2,top);return sh})(),-.25,.1,BLANCO);kx(disco(THREE,c,top+1.45,.45),.1,.16,SO)}
    else for(let q=.4;q<L;q+=1.7)kb(q-.35,Math.min(L,q+.35),top+.9,top+1.5,-.3,.08,h.col)}

  // la plaza: Pedro de Heredia en su pedestal, bancas, árboles con alcorque y las bolas de piedra del borde de la calle
  const libre=(x,z,r)=>[[0,0],[r,0],[-r,0],[0,r],[0,-r]].every(([a,b])=>!solidAt(x+a,z+b)&&(!s.plaza||dentro(s.plaza,x+a,z+b))&&roadClear(x+a,z+b,.3));
  const LG=[];{const x=-30.5,z=-87.5,y=ground(x,z),yaw=.35,PI1='#b9b2a2',B=colObj('#433b30'),f=(lx,lz)=>[x+Math.cos(yaw)*lx+Math.sin(yaw)*lz,z-Math.sin(yaw)*lx+Math.cos(yaw)*lz],pt=(g,lx,yy,lz,sc,rz,rx)=>{const q=f(lx,lz);geoInto('plain',g,B,place(q[0],y+yy,q[1],rx||0,yaw,rz||0,...(sc||[1,1,1])))};
    box(4.2,.25,4.2,'#a59d8c',x,y+.12,z,yaw,'coralS');box(3.2,.25,3.2,PI1,x,y+.37,z,yaw);box(1.9,2.3,1.9,PI1,x,y+1.65,z,yaw);box(2.3,.2,2.3,'#cdc6b6',x,y+.6,z,yaw);box(2.3,.28,2.3,'#cdc6b6',x,y+2.9,z,yaw);
    const t=ctex(512,128,(g,w,h)=>{g.fillStyle='#8e877a';g.fillRect(0,0,w,h);g.fillStyle='#2a2620';g.textAlign='center';g.textBaseline='middle';g.font='700 52px Georgia,serif';g.fillText('PEDRO DE HEREDIA',w/2,h/2,w-30)}),q=f(0,.97);signAt(t,q[0],y+2.3,q[1],yaw,1.75,.44);
    const Y=3.04;pt(new THREE.BoxGeometry(1.1,.12,1),0,Y+.06,0);for(const k of [-1,1]){pt(new THREE.CylinderGeometry(.15,.11,1.25,10),k*.2,Y+.72,k*.08);pt(new THREE.BoxGeometry(.2,.14,.42),k*.2,Y+.18,k*.08+.1)}
    pt(new THREE.CylinderGeometry(.33,.46,.75,12),0,Y+1.5,0);pt(new THREE.CylinderGeometry(.42,.31,.95,12),0,Y+2.2,0,[1,1,.75]);for(const k of [-1,1])pt(new THREE.SphereGeometry(.22,10,8),k*.42,Y+2.55,0);
    pt(new THREE.CylinderGeometry(.13,.11,.75,8),.58,Y+2.25,.04,null,.25);pt(new THREE.CylinderGeometry(.1,.09,.6,8),.6,Y+1.8,.28,null,0,-1);pt(new THREE.CylinderGeometry(.13,.11,.7,8),-.52,Y+2.25,.12,null,-.2,-.4);pt(new THREE.CylinderGeometry(.1,.09,.55,8),-.4,Y+2.05,.42,null,.5,-1.3);
    pt(new THREE.CylinderGeometry(.42,.72,2.1,12,1,true,PI/2,PI),0,Y+1.65,-.08,[1,1,.8]);pt(new THREE.CylinderGeometry(.14,.16,.25,8),0,Y+2.78,0);pt(new THREE.SphereGeometry(.23,12,10),0,Y+3.05,0,[1,1.2,1]);pt(new THREE.ConeGeometry(.15,.4,8),0,Y+2.82,.16,null,PI);pt(new THREE.CylinderGeometry(.24,.26,.14,12),0,Y+3.26,-.02);
    pt(new THREE.CylinderGeometry(.03,.03,1.7,6),.68,Y+1,.3,null,0,.25);pt(new THREE.BoxGeometry(.36,.05,.05),.68,Y+1.72,.46);
    addSolidPoly(rectPts(x,z,4.2,4.2,yaw));LG.push([x,z,4]);XGLOW.push([...(a=>[a[0],y+.5,a[1]])(f(0,3)),0xffd08a,.6])}
  const e0=fr(...FRENTE[7],...FRENTE[0],null);   // el frente completo del portal, para poner las hileras paralelas
  let nb=0,na=0;for(let t=30;t<80;t+=4.6)for(const o of [12.5,17.5,22.5,27.5,32.5]){const [x,z]=fP(e0,t+(o%10===2.5?0:2.3),o);if(LG.some(q=>Math.hypot(q[0]-x,q[1]-z)<q[2]+1.5)||!libre(x,z,1.7))continue;const y=ground(x,z);
    if((nb+na)%3===1){const q=rectPts(x,z,1.7,1.7,e0.yaw);band(ccw(q),y-.2,y+.28,'coralS',colObj('#d8c9a8'),y,5,5,false);flatRoof(q,y+.24,'plain',colObj('#5a4630'),4);XTREES.push([x,z]);addSolidPoly(q);na++;LG.push([x,z,1.2])}
    else{const yw=e0.yaw+PI/2,dx=Math.cos(yw),dz=-Math.sin(yw);box(2.7,.13,.6,'#a8503a',x,y+.5,z,yw);for(const k of [-1,1])box(.4,.44,.5,'#b9ab95',x+dx*k*.95,y+.22,z+dz*k*.95,yw);addSolidPoly(rectPts(x,z,2.8,.65,yw));nb++;LG.push([x,z,1.4])}}
  let bo=0;for(let t=30;t<80;t+=.5){const [x0,z0]=fP(e0,t,5),r=nearestRoad(x0,z0,12,q=>!q.walk);if(!r||t%2.5)continue;for(let o=6;o<16;o+=.2){const [x,z]=fP(e0,t,o);if(!roadClear(x,z,.35))continue;if(s.plaza&&dentro(s.plaza,x,z)&&!solidAt(x,z)){const y=ground(x,z);geoInto('plain',new THREE.SphereGeometry(.24,10,8),colObj('#8c877c'),place(x,y+.24,z));geoInto('plain',new THREE.CylinderGeometry(.2,.24,.1,10),colObj('#77726a'),place(x,y+.05,z));bo++}break}}
  H.addLM(s.n,...fP(e0,40,2),12,0,...fP(e0,40,1));icon('star',...fP(e0,40,1),s.n);
  window.__coches={gy:ground(...fP(e0,40,2)),e:[e0.lx,e0.lz,e0.yaw],L:e0.L,puestos:np,bancas:nb,arboles:na,bolas:bo}}

// comprar en los puestos de dulces y en la barra del Café del Mar, de 5 p.m. a 2 a.m. (se llama cuando ya existe EX)
function ventas({EX,isTouch,getH,toast}){const abierto=()=>{const h=getH();return h>=17||h<2};
  for(const [x,z] of BARRA)EX.SPOTS.push({x,z,r:2,prompt:()=>abierto()?(isTouch()?'Toca Entrar':'F')+' · pedir en el Café del Mar':'Café del Mar · cerrado (abre a las 5:00 p.m.)',act:()=>abierto()?EX.openMenuAt({label:'Café del Mar',menu:'cafemar'}):toast('El Café del Mar abre a las 5:00 p.m., para ver el atardecer',2000)});
  DULCES.forEach(([x,z],i)=>EX.SPOTS.push({x,z,r:1.15,prompt:()=>(isTouch()?'Toca Entrar':'F')+' · dulces típicos',act:()=>EX.openMenuAt({label:'Portal de los Dulces',menu:'dulces'})}))}

/* Palacio de la Inquisición y Plaza de Bolívar: el palacio blanco con la portada barroca de piedra coralina, las rejas y los balcones largos de
   madera; el parque con su verja de pilares amarillos, los jardines con setos, árboles altos, fuentes, bancas y el Bolívar a caballo */
const PARQUE=[[-267.8,-99.4],[-226.8,-103.6],[-221.2,-59.2],[-270,-65.6]];   // esquinas de la verja: NO, NE, SE, SO
function prepararInquisicion(MAP,SIT,SIT_SKIP){const b=MAP.buildings.find(b=>dentro(b[3],-284,-68));if(!b)return;saltar(SIT_SKIP,b[3]);
  const pq=MAP.parks.find(p=>dentro(p,-246,-82));if(pq)pq.propia=1;
  for(const [n,x,z] of [['Plaza de Bolívar',-245.5,-72.5],['Palacio de la Inquisición',-272.6,-74]]){const l=MAP.landmarks.find(l=>l[0]===n);if(l){l[1]=x;l[2]=z}}
  SIT.push({n:'Palacio de la Inquisición',k:'centro',m:'inquisicion',x:-277,z:-74,p:b[3]})}

function inquisicion(H,s,P){const {THREE,fr,fP,fM,ccw,minG,band,ring,flatRoof,flatPoly,geoInto,place,colObj,ground,solidAt,addSolidPoly,addSpecial,fsolid,rectPts,XTREES,XPALMS,XGLOW,LATER,stayAt,WHITE,GF,FL,box,cyl,ctex,smat,fmesh,hash}=H;
  const {teja,puerta,balcon}=herrajes(H),BL='#e4e0d6',MAD='#4a2c1c',PI1=cl('#e9d8b4',1.5),PI2='#dcc9a0',PI3='#b7a37c',top=GF+FL,gy=Math.max(...[-62,-68,-74,-80,-86,-94,-102].map(z=>ground(-275.6,z)))+.04;   // a ras de la calle de la portada
  band(P,minG(P)-1.5,gy+GF,'col_gf',colObj(BL),gy,GF,8,true);band(P,gy+GF,gy+top,'col_up',colObj(BL),gy+GF,FL,8,true);ring(P,gy+top-.05,gy+top+.3,.25,colObj('#efe9da'),'plain');ring(P,gy+top+.3,gy+top+.8,0,colObj(BL),'plain');flatRoof(P,gy+top+.6,'roof_tile',WHITE,2.2);addSolidPoly(P);addSpecial(P);
  const reja=(K,c,y,w,h)=>{const {kb}=K;kb(c-w/2,c+w/2,y,y+h,.05,.08,'#241a14','plain');kb(c-w/2-.12,c+w/2+.12,y-.2,y,.05,.5,MAD);kb(c-w/2-.12,c+w/2+.12,y+h,y+h+.18,.05,.5,MAD);kb(c-w/2-.04,c+w/2+.04,y-.36,y-.2,.05,.34,MAD);
    for(const yy of [.33,.66])kb(c-w/2,c+w/2,y+h*yy-.04,y+h*yy+.04,.36,.44,MAD);const m=Math.round(w/.2);for(let i=0;i<=m;i++){const q=c-w/2+w*i/m;kb(q-.03,q+.03,y,y+h,.37,.43,MAD)}for(const k of [-1,1])for(const o of [.15,.28])kb(c+k*w/2-.03,c+k*w/2+.03,y,y+h,o-.025,o+.025,MAD)};
  // óvalo de ventilación con su marco de yeso
  const ovalo=(K,c,y)=>{const t=K.cuerpo(c,0),g=new THREE.TorusGeometry(.3,.07,6,20);t(g,'#efebe0',0,y,.07,0,null,[1.3,.85,1]);t(new THREE.CircleGeometry(.29,20),'#2a211b',0,y,.075,0,'plain',[1.3,.85,1]);for(const k of [-1,1])t(new THREE.TorusGeometry(.13,.045,5,10),'#efebe0',k*.52,y+.06,.06);t(new THREE.ConeGeometry(.14,.34,4),'#efebe0',0,y-.45,.04)};
  const muro=(K,L)=>{K.kb(0,L,0,top,-.1,.05,BL);K.kb(0,L,0,.85,.05,.14,'#efebe0');K.kb(0,L,.85,.95,.05,.2,'#efe9da');K.kb(0,L,top-.1,top+.12,.05,.3,'#efe9da');K.kb(0,L,top+.7,top+.85,-.25,.12,'#efe9da')};
  const pinac=(K,c)=>{const t=K.cuerpo(c,-.08);t(new THREE.BoxGeometry(.3,.3,.3),'#efe9da',0,top+1,0);t(new THREE.ConeGeometry(.15,.7,8),'#5d6a5a',0,top+1.5,0);t(new THREE.SphereGeometry(.09,8,6),'#5d6a5a',0,top+1.25,0)};
  // frente principal (de sur a norte): rejas y balcón, la portada, rejas y balcón
  const e=fr(-277.2,-87.2,-279.1,-60.3,null),K=kit(H,e,gy),{kb,kx,cuerpo}=K,L=e.L,c=13.4;muro(K,L);
  for(const q of [2.6,7.4,18.8,23.4]){reja(K,q,2,1.55,1.95);ovalo(K,q,1.38)}
  for(const [a,b] of [[.3,9.6],[17.2,L-.2]]){balcon(K,a,b,GF+.2,MAD,1);const m=3;for(let i=0;i<m;i++)puerta(K,a+(b-a)*(i+.5)/m,GF+.2,1.15,2.35,MAD,'#efe9da')}
  for(let q=1;q<L;q+=3.1)pinac(K,q);
  // la portada
  {const HW=3.35,arc=()=>{const h=poli(THREE,[c-HW,0,c+HW,0,c+HW,5.3,c-HW,5.3]);h.holes.push(arco(THREE,c,2.5,.02,3.1));return h};
    kx(arc(),.05,.42,PI1,'coralLit');kx(arco(THREE,c,2.5,0,3.1),.06,.14,'#5b2f1c');kx(marco(THREE,c,2.5,0,3.1,.3),.42,.56,PI2);kb(c-.03,c+.03,0,4.3,.14,.18,'#2c160d','plain');
    for(let y=.4;y<4;y+=.42)for(let d=-1.05;d<=1.06;d+=.3)if(y<3.1||Math.hypot(d,y-3.1)<1.1)kb(c+d-.045,c+d+.045,y-.045,y+.045,.14,.2,'#2a2320','plain');
    for(const k of [-1,1]){const q=c+k*2.15,cj=(a,b,y0,y1,o0,o1,col)=>kb(Math.min(q+k*a,q+k*b),Math.max(q+k*a,q+k*b),y0,y1,o0,o1,col);
      cj(-.5,.5,0,.35,.42,.72,PI2);cj(-.42,.42,.35,1.45,.42,.62,PI2);cuerpo(q,.63)(new THREE.TorusGeometry(.2,.06,6,14),PI3,0,.92,.02);cj(-.5,.5,1.45,1.62,.42,.72,PI2);cj(-.38,.38,1.62,4.05,.42,.6,PI2);cj(-.2,.2,1.95,3.75,.6,.63,PI3);cj(-.52,.52,4.05,4.2,.42,.72,PI2);cj(-.6,.6,4.2,4.4,.42,.82,PI2);
      // la orla de volutas por fuera
      for(const y of [1.6,2.9,4.1]){cuerpo(q+k*.88,.44)(new THREE.TorusGeometry(.17,.06,6,12),PI2,0,y,.03);cj(.98,1.08,y-1,y-.2,.42,.52,PI2)}}
    kb(c-HW+.1,c+HW-.1,4.75,5.35,.4,.7,PI2);for(let q=-2.6;q<=2.6;q+=.26)kb(c+q-.05,c+q+.05,4.85,5.25,.7,.74,PI3);kb(c-HW-.1,c+HW+.1,5.35,5.55,.05,.95,PI2);kb(c-HW-.25,c+HW+.25,5.55,5.75,.05,1.1,PI2);
    // segundo cuerpo acampanado con el escudo y las volutas, y el remate con la cruz
    const camp=(d)=>{const h=new THREE.Shape(),y=5.75;h.moveTo(c-3-d,y);h.quadraticCurveTo(c-2-d,y+.35,c-1.9-d,y+1.5);h.quadraticCurveTo(c-1.75-d,y+2.9+d,c,y+3.1+d);h.quadraticCurveTo(c+1.75+d,y+2.9+d,c+1.9+d,y+1.5);h.quadraticCurveTo(c+2+d,y+.35,c+3+d,y);h.lineTo(c-3-d,y);return h};
    kb(c-HW,c+HW,5.75,8.35,.02,.2,PI1,'coralLit');kx(camp(.22),.2,.75,PI2);kx(camp(0),.75,.8,PI1,'coralLit');
    const t=cuerpo(c,.8);kx((()=>{const h=new THREE.Shape();h.moveTo(c-.5,7.75);h.lineTo(c+.5,7.75);h.lineTo(c+.5,6.9);h.quadraticCurveTo(c+.45,6.45,c,6.25);h.quadraticCurveTo(c-.45,6.45,c-.5,6.9);h.lineTo(c-.5,7.75);return h})(),.8,.98,PI2);
    kb(c-.05,c+.05,6.5,7.55,.98,1.03,PI3);kb(c-.28,c+.28,7.1,7.2,.98,1.03,PI3);for(let i=-2;i<=2;i++)t(new THREE.ConeGeometry(.09,.3,5),PI2,i*.2,7.98,.08);kb(c-.5,c+.5,7.76,7.86,.8,1,PI2);
    for(const k of [-1,1])for(const [x,y,R] of [[1.05,6.35,.3],[1.0,7.1,.24],[.92,7.75,.18]]){t(new THREE.TorusGeometry(R,.075,6,16),PI2,k*x,y,.04);t(new THREE.SphereGeometry(.1,8,6),PI2,k*x,y,.05)}
    kb(c-.9,c+.9,8.75,8.95,.05,.7,PI2);for(const k of [-1,1])cuerpo(c+k*2.9,.35)(new THREE.ConeGeometry(.2,.9,6),PI2,0,8.8,0);kb(c-.05,c+.05,8.95,9.9,.3,.4,'#3b3024','plain');kb(c-.32,c+.32,9.45,9.55,.3,.4,'#3b3024','plain');
    kb(c-2.5,c+2.5,0,.17,.05,1.15,PI1,'coralLit');kb(c-1.9,c+1.9,.17,.3,.05,.85,PI1,'coralLit');
    const tx=ctex(256,160,(g,w,h)=>{g.clearRect(0,0,w,h);g.fillStyle='#2a2522';g.textBaseline='top';[['PALACIO',22],['DE LA',22],['INQUISICIÓN',22],['Museo Histórico',27],['de Cartagena',27]].reduce((y,[a,z])=>{g.font=`700 ${z}px Georgia,serif`;g.fillText(a,6,y);return y+z+5},8)});
    fmesh(e,gy,9.35,2.35,.09,1.25,.78,smat(tx,{transparent:true,alphaTest:.35}));
    for(const q of [c-2.2,c+2.2])XGLOW.push([...(v=>[v[0],gy+.4,v[1]])(fP(e,q,1.6)),0xffd08a,.55])}
  // la casa siguiente, hacia el norte
  {const e2=fr(-275.3,-102.3,-277.2,-87.2,null),J=kit(H,e2,gy),l=e2.L;muro(J,l);for(const q of [2.2,5.6,12.9]){reja(J,q,2,1.45,1.95);ovalo(J,q,1.38)}
    J.kb(8.2,10.2,.02,3.35,.05,.2,'#efe9da');J.kb(8.5,9.9,.02,3.05,.2,.24,'#5b2f1c');J.kb(8,10.4,3.35,3.6,.05,.4,'#efe9da');J.kx(poli(THREE,[8,3.6,10.4,3.6,9.2,4.05]),.05,.3,'#efe9da');
    balcon(J,.4,l-.4,GF+.2,MAD,1);for(let i=0;i<4;i++)puerta(J,.4+(l-.8)*(i+.5)/4,GF+.2,1.1,2.35,MAD,'#efe9da');for(let q=1.5;q<l;q+=3.1)pinac(J,q);
    const e3=fr(-275.7,-109.2,-275.3,-102.3,null),N=kit(H,e3,gy);muro(N,e3.L);reja(N,3.4,1.75,1.5,2);puerta(N,3.4,GF+.2,1.1,2.3,MAD,'#efe9da')}

  /* el parque: (u,v) de 0 a 1 entre las esquinas, u hacia el oriente y v hacia el sur */
  const Q=(u,v)=>{const [a,b,d,f]=PARQUE,k=i=>(a[i]*(1-u)+b[i]*u)*(1-v)+(f[i]*(1-u)+d[i]*u)*v;return[k(0),k(1)]},AM='#e3b75c',FE='#26231f',red=p=>p.map(v=>Math.round(v*100)/100);
  flatPoly(red(ccw(PARQUE.flat())),'walk',.1,3,colObj('#c9c0b2'));addSpecial(ccw(PARQUE.flat()));
  // verja: murete amarillo con reja de hierro, pilares con jarrones y una entrada en la mitad de cada lado
  const pilar=(x,z,yaw)=>{const y=ground(x,z);box(.85,2.3,.85,AM,x,y+1.15,z,yaw,'plainLit');box(1.05,.3,1.05,'#d3a549',x,y+.15,z,yaw,'plainLit');box(1.1,.2,1.1,'#ecc676',x,y+2.35,z,yaw,'plainLit');cyl(.34,.18,.5,'#ecc676',x,y+2.7,z,10);geoInto('plain',new THREE.SphereGeometry(.42,8,6),colObj('#4f8a3a'),place(x,y+3.1,z,0,0,0,1,.7,1));addSolidPoly(rectPts(x,z,.9,.9,yaw))};
  for(let i=0;i<4;i++){const a=PARQUE[i],b=PARQUE[(i+1)%4],f=fr(...a,...b,null),R=kit(H,f,0),l=f.L,g0=2.6;pilar(...a,f.yaw);
    for(const [s0,s1] of [[.45,l/2-g0],[l/2+g0,l-.45]]){pilar(...fP(f,s0<1?s1:s0,0),f.yaw);const n=Math.round((s1-s0)/3),p=(s1-s0)/n;
      for(let j=0;j<n;j++){const a0=s0+j*p,a1=a0+p,m=fP(f,(a0+a1)/2,0),y=ground(...m);R.kb(a0,a1,y-.2,y+.5,-.18,.18,AM);R.kb(a0,a1,y+.5,y+.56,-.24,.24,'#ecc676');for(const yy of [.72,1.42])R.kb(a0,a1,y+yy,y+yy+.05,-.025,.025,FE,'plain');
        for(let q=a0+.15;q<a1;q+=.3){R.kb(q-.02,q+.02,y+.56,y+1.62,-.02,.02,FE,'plain');R.cuerpo(q,0)(new THREE.ConeGeometry(.05,.16,4),FE,0,y+1.7,0,0,'plain')}}
      fsolid(f,s0,s1,-.2,.2)}
    // las hojas de la entrada, abiertas hacia adentro
    for(const k of [-1,1]){const o=fP(f,l/2+k*(g0-.45),0),o2=fP(f,l/2+k*(g0-.45),1),din=dentro(PARQUE.flat(),o2[0],o2[1])?1:-1;for(let t=.5;t<2.4;t+=.24){const q=fP(f,l/2+k*(g0-.45),din*t),y=ground(...q);box(.04,1.9+Math.sin(t)*.35,.04,FE,q[0],y+1.05,q[1],f.yaw)}for(const yy of [.3,1.2,1.95]){const q=fP(f,l/2+k*(g0-.45),din*1.4),y=ground(...q);box(.05,.05,1.9,FE,q[0],y+yy,q[1],f.yaw)}}}
  // cuatro jardines con seto, fuente, árboles y palmas
  const C0=Q(.5,.5),BAN=[];let nt=0,np=0;
  const seto=(a,b)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(l/3));for(let i=0;i<n;i++){const t=(i+.5)/n,x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t,yw=Math.atan2(-(b[1]-a[1]),b[0]-a[0]),y=ground(x,z);box(l/n+.05,.75,.6,'#7fae5c',x,y+.4,z,yw,'grass');addSolidPoly(rectPts(x,z,l/n,.6,yw))}};
  for(const su of [0,1])for(const sv of [0,1]){const U=u=>su?1-u:u,V=v=>sv?1-v:v,q=(u,v)=>Q(U(u),V(v)),E=[q(.085,.095),q(.42,.095),q(.42,.27),q(.27,.42),q(.085,.42)];
    flatPoly(red(ccw(E.flat())),'grass',.14,5,colObj('#b9d49a'));for(let i=0;i<5;i++)seto(E[i],E[(i+1)%5]);
    // fuente de piedra
    const [x,z]=q(.24,.25),y=ground(x,z);geoInto('coralS',new THREE.CylinderGeometry(1.75,1.85,.7,20,1,true),colObj('#eadcbc'),place(x,y+.35,z));geoInto('plain',new THREE.RingGeometry(1.45,1.9,20).rotateX(-PI/2),colObj('#dccfae'),place(x,y+.7,z));geoInto('plain',new THREE.CircleGeometry(1.5,20).rotateX(-PI/2),colObj('#5fa7ac'),place(x,y+.58,z));
    cyl(.18,.26,1.2,'#dccfae',x,y+1,z,10);cyl(.75,.25,.28,'#dccfae',x,y+1.65,z,16);geoInto('plain',new THREE.CircleGeometry(.66,16).rotateX(-PI/2),colObj('#7cc0c4'),place(x,y+1.8,z));cyl(.03,.09,.7,'#d8eef0',x,y+2.1,z,6);for(let i=0;i<8;i++){const a=i/8*TAU;cyl(.025,.025,1.1,'#cfe8ea',x+Math.sin(a)*.78,y+1.2,z+Math.cos(a)*.78,4)}addSolidPoly(rectPts(x,z,3.4,3.4,0));
    for(const [u,v] of [[.13,.14],[.37,.14],[.13,.37]]){XTREES.push(q(u,v));addSolidPoly(rectPts(...q(u,v),.6,.6,0));nt++}for(const [u,v] of [[.25,.13],[.12,.25],[.31,.31]]){XPALMS.push(q(u,v));np++}
    // bancas de madera y hierro de espaldas al seto, mirando a los senderos y a la glorieta
    const ban=(a,b,t)=>{const x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t,l=Math.hypot(b[0]-a[0],b[1]-a[1]);let nx=(b[1]-a[1])/l,nz=-(b[0]-a[0])/l;if(dentro(E.flat(),x+nx,z+nz)){nx=-nx;nz=-nz}BAN.push([x+nx*.95,z+nz*.95,Math.atan2(nx,nz)])};
    ban(E[1],E[2],.5);ban(E[2],E[3],.28);ban(E[2],E[3],.72);ban(E[3],E[4],.5)}
  let ng=0;for(const [x,z,yw] of BAN){const y=ground(x,z)+.1,fx=Math.sin(yw),fz=Math.cos(yw),dx=Math.cos(yw),dz=-Math.sin(yw);for(const o of [-.16,0,.16])box(1.9,.05,.13,'#8a5430',x+fx*o,y+.45,z+fz*o,yw);for(const h of [.62,.78,.92])box(1.9,.11,.04,'#8a5430',x-fx*.25,y+h,z-fz*.25,yw);
    for(const k of [-.85,.85]){box(.06,.45,.5,FE,x+dx*k,y+.22,z+dz*k,yw);box(.06,.5,.06,FE,x+dx*k-fx*.27,y+.7,z+dz*k-fz*.27,yw)}
    if(hash(Math.round(x*3),Math.round(z*3))<.6){const k=hash(Math.round(z*5),Math.round(x*5))-.5,px=x+dx*k+fx*.05,pz=z+dz*k+fz*.05;ng++;LATER.push(()=>{const p=stayAt(k<0?'local':'tourist',px,pz,yw,'sit');if(p){p.seat=.5;p.noFace=true}})}}
  // las bancas no son macizas para que la gente pueda quedar sentada encima
  for(let i=0;i<8;i++){const a=(i+.5)*PI/4,x=C0[0]+Math.sin(a)*8.4,z=C0[1]+Math.cos(a)*7.8,y=ground(x,z);if(solidAt(x,z))continue;cyl(.16,.22,.5,FE,x,y+.3,z,10);cyl(.06,.09,3.2,FE,x,y+2,z,8);cyl(.2,.13,.5,'#fff1c8',x,y+3.85,z,6);cyl(.03,.27,.25,FE,x,y+4.22,z,6);XGLOW.push([x,y+3.85,z,0xffe2a0,.3])}

  // Bolívar a caballo, con el sombrero en la mano, sobre su pedestal escalonado
  {const [x,z]=C0,y=ground(x,z)+.08,yaw=-PI/2,ca=Math.cos(yaw),sa=Math.sin(yaw),G='#a89a8c',B=colObj('#46403a'),base=place(x,y,z,0,yaw,0);
    const pz=(w,h,d,yy,col)=>box(w,h,d,col||G,x,y+yy+h/2,z,yaw);pz(4.6,.22,6,0,'#94877a');pz(3.9,.22,5.2,.22);pz(3.2,.22,4.5,.44,'#94877a');pz(2.5,.55,3.8,.66);pz(2.2,.25,3.5,1.21,'#b5a798');pz(1.8,2.2,3.1,1.46);pz(2.1,.18,3.4,3.66,'#b5a798');pz(2.4,.2,3.7,3.84);addSolidPoly(rectPts(x,z,4.6,6,yaw));
    for(const k of [-1,1]){const p=[x+ca*k*.92,z-sa*k*.92];geoInto('plain',new THREE.SphereGeometry(.5,12,8),B,place(p[0],y+2.7,p[1],0,yaw,0,.12,1.1,1))}
    const Y=4.1,m=(g,lx,ly,lz,rx,rz,sc)=>geoInto('plain',g,B,base.clone().multiply(place(lx,Y+ly,lz,rx||0,0,rz||0,...(sc||[1,1,1])))),S=()=>new THREE.SphereGeometry(1,14,10),tubo=(r0,r1,a,b)=>{const A=new THREE.Vector3(...a),D=new THREE.Vector3(...b),d=D.clone().sub(A),g=new THREE.CylinderGeometry(r0,r1,d.length(),8),q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.clone().normalize()),M=new THREE.Matrix4().compose(A.add(D).multiplyScalar(.5).add(new THREE.Vector3(0,Y,0)),q,new THREE.Vector3(1,1,1));geoInto('plain',g,B,base.clone().multiply(M))};   // tubo: r0 en b, r1 en a
    m(new THREE.BoxGeometry(1.5,.1,3.2),0,.05,0);
    // caballo: +z es adelante
    m(S(),0,1.75,-.05,0,0,[.44,.5,1.05]);m(S(),0,1.78,.72,0,0,[.42,.55,.5]);m(S(),0,1.85,-.8,0,0,[.46,.55,.52]);tubo(.2,.4,[0,2,.85],[0,2.75,1.45]);tubo(.17,.25,[0,2.7,1.3],[0,2.72,1.6]);tubo(.1,.2,[0,2.75,1.55],[0,2.15,1.95]);m(S(),0,2.12,1.97,0,0,[.12,.13,.15]);for(const k of [-1,1])m(new THREE.ConeGeometry(.05,.2,5),k*.09,2.95,1.48);
    for(let i=0;i<5;i++)m(S(),0,2.35+i*.13,.86+i*.12,0,0,[.07,.17,.16]);
    const pata=(k,p)=>{for(let i=0;i<p.length-1;i++)tubo([.13,.08,.07][i],[.2,.12,.08][i],[k,...p[i]],[k,...p[i+1]]);const f=p[p.length-1];m(new THREE.CylinderGeometry(.08,.12,.14,8),k,f[0],f[1])};
    pata(.24,[[1.6,.85],[.95,.95],[.5,.9],[.16,.95]]);pata(-.24,[[1.6,.85],[1.25,1.4],[.8,1.25],[.62,1.05]]);pata(.26,[[1.6,-.85],[.95,-.95],[.55,-1.15],[.16,-1.05]]);pata(-.26,[[1.6,-.85],[.95,-.7],[.55,-.85],[.16,-.75]]);
    tubo(.13,.09,[0,2.05,-1.25],[0,1.75,-1.6]);tubo(.05,.15,[0,1.8,-1.58],[0,.75,-1.75]);
    // jinete: silla, piernas con botas, casaca, brazo con las riendas y el otro saludando con el sombrero
    m(S(),0,2.2,-.05,0,0,[.42,.13,.5]);for(const k of [-1,1]){tubo(.13,.17,[k*.2,2.35,0],[k*.5,1.95,.35]);tubo(.08,.13,[k*.5,1.95,.35],[k*.52,1.3,.2]);m(new THREE.BoxGeometry(.13,.1,.36),k*.52,1.24,.3)}
    m(new THREE.CylinderGeometry(.25,.27,.5,10),0,2.5,-.03);m(new THREE.CylinderGeometry(.33,.24,.55,10),0,2.95,-.02,0,0,[1,1,.75]);m(S(),0,3.2,-.02,0,0,[.36,.14,.22]);for(const k of [-1,1])m(new THREE.SphereGeometry(.12,8,6),k*.36,3.18,-.02);
    m(new THREE.CylinderGeometry(.08,.1,.18,8),0,3.38,0);m(S(),0,3.6,.03,0,0,[.16,.21,.19]);tubo(.08,.1,[.38,3.15,0],[.48,2.75,.15]);tubo(.06,.08,[.48,2.75,.15],[.12,2.6,.55]);tubo(.08,.1,[-.38,3.15,0],[-.8,3.05,.15]);tubo(.06,.08,[-.8,3.05,.15],[-1.2,3.2,.35]);
    m(new THREE.CylinderGeometry(.27,.27,.04,14),-1.32,3.24,.38,0,.4,[1.3,1,.8]);m(new THREE.CylinderGeometry(.13,.15,.16,10),-1.35,3.32,.38,0,.4);tubo(.1,.24,[0,3.1,-.18],[0,2.1,-.5]);
    for(const a of [.8,3.95])XGLOW.push([x+Math.sin(a)*3.6,y+.4,z+Math.cos(a)*3.6,0xffd08a,.28])}
  window.__inq={gy,e:[e.lx,e.lz,e.yaw],parque:C0,bancas:BAN.length,sentados:ng,arboles:nt,palmas:np}}

/* Café del Mar, sobre el Baluarte de Santo Domingo (su planta real en el anillo de muralla de mapa.js). Es el único baluarte al que se sube:
   por la rampa que viene de la Playa de la Artillería. ALTO da la altura del piso en la rampa y arriba; franja y recorte adelgazan los muros
   macizos de la muralla y abren el pretil en la llegada de la rampa. Así era el café hasta 2024, cuando el Distrito recuperó el baluarte */
const BAL={cara:[[-529.1,-193.1],[-538.7,-187.5],[-536.6,-175.9],[-546,-170.3],[-584.5,-214.4],[-545.6,-260.5],[-537.4,-256.5],[-539.3,-245.6],[-527.9,-241]],
  sur:[-514.5,-241],esq:[-522.3,-216.7],norte:[-513,-193],pie:[-491.4,-214.9],W:4.4,y0:0,y1:null};
BAL.piso=[...BAL.cara,BAL.sur,BAL.esq,BAL.norte].flat();
const aRecta=(x,z,a,b)=>{const ex=b[0]-a[0],ez=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*ex+(z-a[1])*ez)/(ex*ex+ez*ez)));return Math.hypot(a[0]+ex*t-x,a[1]+ez*t-z)};
const aCara=(x,z)=>{let d=1e9;for(let i=0;i<BAL.cara.length-1;i++)d=Math.min(d,aRecta(x,z,BAL.cara[i],BAL.cara[i+1]));return d};
const RAM=(()=>{const [ax,az]=BAL.pie,[bx,bz]=BAL.esq,L=Math.hypot(bx-ax,bz-az);return{L,ux:(bx-ax)/L,uz:(bz-az)/L}})();
function alto(x,z){if(BAL.y1===null||x>-490||x<-586||z>-169||z<-262)return null;
  const dx=x-BAL.pie[0],dz=z-BAL.pie[1],t=dx*RAM.ux+dz*RAM.uz;if(t>=0&&t<RAM.L+3&&Math.abs(-dx*RAM.uz+dz*RAM.ux)<=BAL.W/2+.1)return BAL.y0+(BAL.y1-BAL.y0)*Math.min(1,t/RAM.L);
  return dentro(BAL.piso,x,z)?BAL.y1:null}
// grueso del muro macizo detrás de cada cara de la muralla (0: sin muro, donde llega la rampa)
function franja(x,z,dd){if(x>-512||z>-168||z<-262)return dd;if(Math.hypot(x-BAL.esq[0],z-BAL.esq[1])<3.6)return 0;if(aCara(x,z)<.6)return Math.min(dd,3.4);
  return z>-241&&z<-193&&Math.min(aRecta(x,z,BAL.sur,BAL.esq),aRecta(x,z,BAL.esq,BAL.norte))<1?Math.min(dd,2.6):dd}
// tramo [t0,t1] de pretil que queda en un lado, sin el paso de la rampa
function recorte(ax,az,bx,bz,L){const c=(x,z)=>Math.hypot(x-BAL.esq[0],z-BAL.esq[1])<1,g=(BAL.W/2+.45)/L;return[c(ax,az)?g:0,c(bx,bz)?1-g:1]}
function prepararBaluarte(MAP,SIT){if(!MAP.walls.some(w=>dentro(w,-555,-215)))return;SIT.push({n:'Café del Mar',k:'centro',m:'cafe',x:-540,z:-210});
  const l=MAP.landmarks.find(l=>l[0]==='Café del Mar');if(l){l[1]=BAL.pie[0]+1.6;l[2]=BAL.pie[1]}}

function cafe(H,s){const {THREE,fr,fP,geoInto,place,colObj,ground,flatRoof,addSolidPoly,fsolid,rectPts,XGLOW,LATER,stayAt,box,cyl,hash,icon,ctex,signAt,WALL_RINGS,LM}=H;
  const R=WALL_RINGS.find(q=>dentro(q.p,-555,-215));if(!R)return;const y1=R.y1+.02,y0=ground(...BAL.pie)+.05;
  // la rampa: macizo de piedra, piso de ladrillo, pretiles y bolardos al pie
  const e=fr(...BAL.pie,...BAL.esq,null),inv=Math.hypot(e.lx-BAL.pie[0],e.lz-BAL.pie[1])>.1,L=e.L,K=kit(H,e,0),X=t=>inv?L-t:t,PI1=cl('#d8c9a6',1.35),W=BAL.W/2;
  const perfil=(d0,d1)=>poli(THREE,[X(0),y0+d0,X(L),y1+d0,X(L+3),y1+d0,X(L+3),y1+d1,X(L),y1+d1,X(0),y0+d1]);
  K.kx(poli(THREE,[X(0),y0-1.5,X(L+.4),y0-1.5,X(L+.4),y1-.08,X(L),y1-.08,X(0),y0-.08]),-W-.4,W+.4,PI1,'coralS');K.kx(perfil(-.1,-.01),-W,W,'#c58d72','stone');
  for(let t=1;t<L;t+=1.5){const y=y0+(y1-y0)*t/L;K.kb(Math.min(X(t),X(t+.14)),Math.max(X(t),X(t+.14)),y-.05,y+.035,-W,W,'#a9765f','plain')}
  for(const k of [-1,1]){const o=k*(W+.2);K.kx(perfil(-.1,.85),o-.2,o+.2,PI1,'coralS');K.kx(perfil(.85,1),o-.27,o+.27,'#efe4cc');fsolid(e,Math.min(X(0),X(L+2.4)),Math.max(X(0),X(L+2.4)),o-.2,o+.25)}
  for(const o of [-1.5,0,1.5]){const q=fP(e,X(-.5),o),y=ground(...q);cyl(.15,.18,.85,'#3a3632',q[0],y+.45,q[1],10);cyl(.05,.17,.15,'#3a3632',q[0],y+.95,q[1],10);addSolidPoly(rectPts(q[0],q[1],.32,.32,0))}
  for(const [q,l] of [[W+2.5,H.addSpecial],[W+5,p=>H.NOPALM.push(p)]])l(H.ccw([...fP(e,X(-3),-q),...fP(e,X(L),-q),...fP(e,X(L),q),...fP(e,X(-3),q)]));   // sin locales ni árboles encima
  // muros del paso: lo que franja quitó a los lados de la rampa
  for(const b of [BAL.sur,BAL.norte]){const c=BAL.esq,l=Math.hypot(b[0]-c[0],b[1]-c[1]),ux=(b[0]-c[0])/l,uz=(b[1]-c[1])/l,p=t=>[c[0]+ux*t,c[1]+uz*t],a=p(W+.35),d=p(7);addSolidPoly(H.ccw([...a,...d,d[0]-2.6,d[1],a[0]-2.6,a[1]]))}
  BAL.y0=y0;BAL.y1=y1;
  // vallas de hierro donde el baluarte sigue hacia las cortinas de muralla
  for(const [a,b] of [[BAL.cara[0],BAL.norte],[BAL.cara[8],BAL.sur]]){const f=fr(...a,...b,null),F=kit(H,f,y1);for(let q=.6;q<f.L;q+=.32)F.kb(q-.025,q+.025,0,1.25,-.025,.025,'#26231f','plain');for(const y of [.15,1.12])F.kb(0,f.L,y,y+.07,-.035,.035,'#26231f','plain');fsolid(f,0,f.L,-.25,.25)}

  // el quiosco: pilares de ladrillo, techo de teja a cuatro aguas, la barra con sus botellas
  const cx=-540,cz=-209,hx=7.6,hz=5,LA='#b5705a',MA='#5e3a22',b=(w,h,d,col,x,y,z,yaw,mk)=>box(w,h,d,col,x,y1+y+h/2,z,yaw,mk);
  for(const i of [-1,-.33,.33,1])for(const j of [-1,1]){const x=cx+i*(hx-.4),z=cz+j*(hz-.4);b(.75,2.9,.75,LA,x,0,z,0,'plainLit');b(.95,.25,.95,'#e8dcc2',x,2.75,z,0,'plainLit');addSolidPoly(rectPts(x,z,.75,.75,0))}
  b(2*hx,.3,.35,MA,cx,2.95,cz-hz+.4);b(2*hx,.3,.35,MA,cx,2.95,cz+hz-.4);for(let x=-hx+.4;x<=hx-.3;x+=1.44)b(.16,.22,2*hz,MA,cx+x,3.2,cz);b(2*hx-.8,.08,2*hz-.8,'#8d6a48',cx,3.42,cz);
  {const ex=hx+1.2,ez=hz+1.2,ya=y1+3.2,yb=y1+6,xr=ex-ez,k=2.2,sl=Math.hypot(ez,yb-ya)/k,Pp=[],U=[],T=(...t)=>{for(const [x,y,z,u,v] of t){Pp.push(x+cx,y,z+cz);U.push(u,v)}};
    for(const j of [-1,1])T([-ex,ya,j*ez,-ex/k,0],[ex,ya,j*ez,ex/k,0],[xr,yb,0,xr/k,sl],[-ex,ya,j*ez,-ex/k,0],[xr,yb,0,xr/k,sl],[-xr,yb,0,-xr/k,sl]);for(const i of [-1,1])T([i*ex,ya,-ez,-ez/k,0],[i*ex,ya,ez,ez/k,0],[i*xr,yb,0,0,sl]);
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(Pp,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));geoInto('roof_tile',g,H.WHITE);
    b(2*xr+.4,.25,.35,'#c4562f',cx,5.9,cz);b(2*ex,.12,.1,MA,cx,3.14,cz-ez);b(2*ex,.12,.1,MA,cx,3.14,cz+ez)}
  if(H.techo)H.techo(cx,cz,1,0,hx+1.2,hz+1.2,y1+3);
  // muro del oriente con el nombre y la cocina; barra en U hacia el mar
  b(.3,2.75,2*hz-1.6,'#f1ead9',cx+hx-.4,0,cz,0,'plainLit');addSolidPoly(rectPts(cx+hx-.4,cz,.4,2*hz-1.6,0));
  b(.8,1.08,5.6,MA,cx-1.2,0,cz);b(1.05,.08,5.9,'#ede4d0',cx-1.25,1.08,cz);for(const j of [-1,1]){b(4,1.08,.7,MA,cx+.9,0,cz+j*2.8);b(4.1,.08,.9,'#ede4d0',cx+.9,1.08,cz+j*2.8)}addSolidPoly(rectPts(cx+.6,cz,4.4,6.3,0));
  b(.4,2.3,4.4,MA,cx+4.6,0,cz);{const BT=['#2e7d32','#b7772a','#c62828','#e7e3d4','#1f5fa8','#f0b429','#6a1b9a'];for(let f=0;f<3;f++){b(.5,.06,4.3,'#d8c39a',cx+4.3,.85+f*.5,cz);for(let i=0;i<19;i++)cyl(.045,.055,.3,BT[(i*5+f*3)%7],cx+4.2,y1+1.06+f*.5,cz-2+i*.22,6)}}addSolidPoly(rectPts(cx+4.6,cz,.7,4.4,0));
  for(let i=-2;i<=2;i++){const x=cx-2.35,z=cz+i*1.15;cyl(.2,.2,.07,'#c9a36a',x,y1+.76,z,12);cyl(.03,.03,.74,'#4a4744',x,y1+.37,z,6);cyl(.17,.17,.03,'#4a4744',x,y1+.03,z,10)}
  BARRA.push([cx-3,cz]);LATER.push(()=>stayAt('vendor',cx-.2,cz,-PI/2,''));
  {const t=ctex(512,128,(g,w,h)=>{g.fillStyle='#f6f1e4';g.fillRect(0,0,w,h);g.fillStyle='#1f5f86';g.textAlign='center';g.textBaseline='middle';g.font='italic 700 74px Georgia,serif';g.fillText('Café del Mar',w/2,h*.46,w-40);g.fillRect(90,h*.82,w-180,4)});signAt(t,cx+hx-.22,y1+2.05,cz,PI/2,3.6,.9);signAt(t,cx-hx-.05,y1+3.05,cz,-PI/2,2.6,.62)}
  for(const [i,j] of [[-.66,-1],[.66,1],[-.66,1],[.66,-1],[0,0]])XGLOW.push([cx+i*hx,y1+2.7,cz+j*(hz-1),0xffc983,.45]);

  // banderas de Colombia y de Cartagena
  const asta=(x,z)=>{cyl(.05,.08,7.5,'#d9d9d6',x,y1+3.75,z,8);cyl(.1,.1,.12,'#c9a23a',x,y1+7.55,z,8);cyl(.35,.45,.4,'#cdbf9f',x,y1+.2,z,12);addSolidPoly(rectPts(x,z,.8,.8,0))};
  asta(-571,-214.6);b(2.6,.8,.05,'#fcd116',-572.35,6.5,-214.6);b(2.6,.4,.05,'#003893',-572.35,6.1,-214.6);b(2.6,.4,.05,'#ce1126',-572.35,5.7,-214.6);
  asta(-552,-196);b(2.4,1.6,.04,'#c8102e',-553.25,5.7,-196);b(1.7,1.05,.07,'#fcd116',-553.25,5.97,-196);b(1,.6,.1,'#00843d',-553.25,6.2,-196);b(.22,.22,.13,'#ffffff',-553.25,6.39,-196);
  // cañones de hierro en las troneras de las dos caras que miran al mar
  let nc=0;const ocup=[[cx,cz,10],[-571,-214.6,1.6],[-552,-196,1.6]];
  for(const [a,c] of [[BAL.cara[3],BAL.cara[4]],[BAL.cara[4],BAL.cara[5]]]){const l=Math.hypot(c[0]-a[0],c[1]-a[1]),ux=(c[0]-a[0])/l,uz=(c[1]-a[1])/l;let nx=uz,nz=-ux;if(dentro(BAL.piso,(a[0]+c[0])/2+nx*3,(a[1]+c[1])/2+nz*3)){nx=-nx;nz=-nz}const yw=Math.atan2(nx,nz);
    for(let t=9;t<l-7;t+=9){const x=a[0]+ux*t-nx*5.2,z=a[1]+uz*t-nz*5.2,pt=(g,col,lx,y,lz,rx,rz)=>geoInto('plain',g,colObj(col),place(x+Math.cos(yw)*lx+Math.sin(yw)*lz,y1+y,z-Math.sin(yw)*lx+Math.cos(yw)*lz,rx||0,yw,rz||0));
      pt(new THREE.CylinderGeometry(.14,.23,2.5,12),'#2b2a28',0,.78,.45,PI/2);pt(new THREE.CylinderGeometry(.19,.19,.14,12),'#2b2a28',0,.78,1.65,PI/2);pt(new THREE.SphereGeometry(.13,8,6),'#2b2a28',0,.78,-.9);for(const k of [-1,1]){pt(new THREE.BoxGeometry(.14,.45,1.7),MA,k*.3,.42,-.1);for(const q of [-.65,.5])pt(new THREE.CylinderGeometry(.22,.22,.12,12),'#4a2c1c',k*.44,.22,q,0,PI/2)}
      addSolidPoly(rectPts(x,z,1.1,2.2,yw));ocup.push([x,z,1.7]);nc++}}

  // las mesas mirando al mar: sillas claras, parasoles blancos y salas bajas con cojines hacia la punta
  let nm=0,ng=0;const CO=['#2f86a8','#f0b429','#e4572e','#f6f1e4'];
  for(let x=-575;x<=-526;x+=4.3)for(let z=-250;z<=-176;z+=4.3){const zz=z+(Math.round((x+575)/4.3)%2)*2.1;if(!dentro(BAL.piso,x,zz)||aCara(x,zz)<6.6||x>-549&&Math.abs(zz-cz)<11||x>-534||ocup.some(q=>Math.hypot(q[0]-x,q[1]-zz)<q[2]+1.7))continue;
    const sala=x<-566,h1=hash(Math.round(x*3),Math.round(zz*3));nm++;
    if(sala){b(.9,.36,.9,MA,x,0,zz);b(1,.05,1,'#ede4d0',x,.36,zz);for(const k of [-1,1]){b(.8,.4,1.9,'#f6f1e4',x+.15,0,zz+k*1.55,PI/2);b(1.9,.45,.2,'#f6f1e4',x+.15,.4,zz+k*1.95);b(.4,.36,.14,CO[(nm+k+4)%4],x-.35,.42,zz+k*1.78);b(.4,.36,.14,CO[(nm+k+5)%4],x+.6,.42,zz+k*1.78)}addSolidPoly(rectPts(x,zz,1,1,0))}
    else{cyl(.5,.5,.05,'#ede4d0',x,y1+.74,zz,16);cyl(.05,.05,.72,'#4a4744',x,y1+.36,zz,6);cyl(.3,.3,.04,'#4a4744',x,y1+.02,zz,12);addSolidPoly(rectPts(x,zz,.8,.8,0));
      for(const a of [0,PI/2,PI]){const sa=Math.sin(a+PI/4),ca=Math.cos(a+PI/4),px=x+sa*.95,pz=zz+ca*.95,A=a+PI/4;b(.5,.06,.48,'#f6f1e4',px,.44,pz,A);b(.5,.42,.05,'#f6f1e4',px+sa*.23,.52,pz+ca*.23,A);for(const k of [-1,1])b(.05,.46,.46,'#8a6a48',px+ca*k*.24,0,pz-sa*k*.24,A);
        if(ng<18&&hash(Math.round(px*7),Math.round(pz*7))<.3){ng++;LATER.push(()=>{const p=stayAt(hash(Math.round(px),3)<.65?'tourist':'local',px,pz,A+PI,'sit');if(p){p.seat=.5;p.noFace=true}})}}}
    if(h1<.5||sala){const o=sala?1.1:0;cyl(.035,.035,2.6,'#e9e4d8',x+o,y1+1.3,zz,6);geoInto('plain',new THREE.ConeGeometry(1.9,.65,8,1,true),colObj('#fbf8f0'),place(x+o,y1+2.75,zz,0,PI/8,0))}
    else if(nm%3===0)XGLOW.push([x,y1+.95,zz,0xffc983,.2])}
  for(const [x,z] of [[-550.5,-203],[-550.5,-215],[-530,-219],[-530,-199]]){cyl(.38,.28,.6,'#b5654a',x,y1+.3,z,12);for(let i=0;i<7;i++){const a=i/7*TAU;geoInto('plain',new THREE.ConeGeometry(.13,1.5,4),colObj('#3f7d35'),place(x+Math.sin(a)*.35,y1+1.15,z+Math.cos(a)*.35,Math.cos(a)*.5,0,-Math.sin(a)*.5))}addSolidPoly(rectPts(x,z,.7,.7,0))}
  LATER.push(()=>stayAt('vendor',-551,-209,PI/2,''));
  const l=LM.find(l=>l.name===s.n);if(l&&l.sprite)l.sprite.position.set(cx,y1+13,cz);icon('star',BAL.pie[0],BAL.pie[1],s.n);
  window.__cafe={gy:y1,y0,e:[cx,cz,-PI/2],mesas:nm,sentados:ng,canones:nc}}
const BARRA=[];

/* India Catalina, de Eladio Gil (1974), a partir de fotos de antes y después de la restauración de 2026: de pie, con los pies juntos, los brazos
   abajo y la frente en alto; cinta con una sola pluma, dos trenzas y taparrabo de cordón y flecos. Pedestal octagonal de piedra sobre gradas.
   La llama index.html (INDIA) antes que construirSitios; la plaza de alrededor va en indiaPlaza */
const PED=3.8;   // alto del pedestal con las gradas
function india({THREE,add}){
  // piedra coralina pulida: losas claras con poros y juntas finas
  const c=document.createElement('canvas');c.width=c.height=256;{const g=c.getContext('2d');let sd=5;const R=()=>(sd=(sd*16807)%2147483647)/2147483647;g.fillStyle='#d9c69c';g.fillRect(0,0,256,256);
    for(let i=0;i<60;i++){g.fillStyle=R()<.5?'rgba(255,244,214,.16)':'rgba(150,118,66,.1)';g.beginPath();g.ellipse(R()*256,R()*256,10+R()*34,6+R()*16,R()*3,0,TAU);g.fill()}
    for(let i=0;i<420;i++){g.fillStyle=`rgba(96,72,38,${.15+R()*.4})`;g.beginPath();g.ellipse(R()*256,R()*256,.6+R()*2.2,.5+R()*1.2,R()*3,0,TAU);g.fill()}g.fillStyle='rgba(110,86,48,.55)';g.fillRect(0,0,256,2);g.fillRect(0,0,2,256)}
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;const PIE=new THREE.MeshLambertMaterial({map:t});
  // prisma octagonal de caras planas, con la textura en metros
  const oct=(R,h,y,m)=>{const g=new THREE.CylinderGeometry(R/Math.cos(PI/8),R/Math.cos(PI/8),h,8).toNonIndexed(),P=g.attributes.position,U=g.attributes.uv;g.computeVertexNormals();const N=g.attributes.normal,q=1.35;
    for(let i=0;i<P.count;i++){const nx=N.getX(i),nz=N.getZ(i);if(Math.abs(N.getY(i))>.5)U.setXY(i,P.getX(i)/q,P.getZ(i)/q);else U.setXY(i,(P.getX(i)*nz-P.getZ(i)*nx)/q,P.getY(i)/q)}add(g,PIE,0,y+h/2,0,0,PI/8,0)};
  for(let i=0;i<4;i++)oct(7.6-i*.75,.17,i*.17);oct(1.6,PED-.78,.68);oct(1.66,.1,PED-.1);
  add(new THREE.BoxGeometry(.7,.85,.05),new THREE.MeshPhongMaterial({color:'#5a3526',specular:0x553322}),0,PED-.85,1.62);for(let i=0;i<5;i++)add(new THREE.BoxGeometry(.46-(i%2)*.12,.04,.01),new THREE.MeshLambertMaterial({color:'#c79a62'}),0,PED-.6-i*.125,1.65);
  // la figura mide 1,7 y va a escala 2
  const BR=new THREE.MeshPhongMaterial({color:'#6e4329',specular:0x8a6038,shininess:38}),K=2,FP=[],FN=[],M=new THREE.Matrix4(),Q=new THREE.Quaternion();
  // todas las piezas de la figura se juntan en una sola malla
  const une=(g,x,y,z,rx,ry,rz)=>{M.compose(new THREE.Vector3(x,y,z),Q.setFromEuler(new THREE.Euler(rx||0,ry||0,rz||0)),new THREE.Vector3(1,1,1));const n=g.index?g.toNonIndexed():g;n.applyMatrix4(M);for(const v of n.attributes.position.array)FP.push(v);for(const v of n.attributes.normal.array)FN.push(v)};
  const A=(g,x,y,z,rx,ry,rz)=>{g.scale(K,K,K);une(g,x*K,PED+.1+y*K,z*K,rx,ry,rz)};
  // superficie continua por anillos elípticos [y, x, z, rx, rz], suavizada entre anillo y anillo
  const loft=(R,n)=>{n=n||22;const cr=(a,b,c,d,t)=>.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t),Q=[];
    for(let i=0;i<R.length-1;i++)for(let k=0;k<4;k++){const a=R[Math.max(0,i-1)],b=R[i],c=R[i+1],d=R[Math.min(R.length-1,i+2)];Q.push(b.map((_,j)=>cr(a[j],b[j],c[j],d[j],k/4)))}Q.push(R[R.length-1]);
    const P=[],I=[];for(const [y,x,z,a,b] of Q)for(let k=0;k<n;k++){const t=k/n*TAU;P.push(x+Math.sin(t)*a,y,z+Math.cos(t)*b)}
    for(let i=0;i<Q.length-1;i++)for(let k=0;k<n;k++){const a=i*n+k,b=i*n+(k+1)%n;I.push(a,b,a+n,b,b+n,a+n)}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(P.length/3*2),2));g.setIndex(I);g.computeVertexNormals();return g};
  const S=(a,b,c)=>{const p=Math.max(a,b,c)<.026;return new THREE.SphereGeometry(1,p?8:18,p?6:12).scale(a,b,c)};
  A(S(.2,.05,.2),0,-.01,0);
  for(const k of [-1,1]){
    A(loft([[.02,k*.046,0,.036,.05],[.09,k*.046,-.012,.03,.036],[.2,k*.052,-.014,.038,.044],[.33,k*.058,-.016,.052,.058],[.42,k*.06,-.004,.046,.05],[.49,k*.063,.006,.049,.053],[.62,k*.072,.006,.069,.074],[.76,k*.083,.002,.086,.092],[.88,k*.084,-.004,.088,.1]]),0,0,0);
    A(S(.034,.03,.085),k*.046,.022,.045);
    // brazos
    A(loft([[1.415,k*.15,-.008,.03,.03],[1.385,k*.182,-.008,.047,.05],[1.3,k*.204,-.01,.042,.049],[1.18,k*.216,-.012,.036,.042],[1.09,k*.222,-.006,.033,.037],[1,k*.226,.008,.034,.037],[.89,k*.222,.028,.024,.028],[.85,k*.219,.034,.021,.026]],16),0,0,0);
    A(S(.023,.05,.034),k*.214,.805,.042,-.12,0,k*-.06);A(S(.011,.032,.012),k*.196,.81,.066,-.2);
    // busto apenas insinuado, como parte del torso
    A(S(.066,.062,.05),k*.066,1.255,.056);
    // trenzas por delante de los hombros
    for(let i=0;i<13;i++){const t=i/12,x=k*(.07+.022*Math.sin(t*PI)),y=1.56-t*.3,z=.015+.1*Math.min(1,t*1.5);A(S(.021-.005*t,.02,.02-.004*t),x+(i%2?.006:-.006),y,z,0,0,(i%2?.5:-.5))}
    A(new THREE.CylinderGeometry(.013,.004,.045,8),k*.071,1.235,.117)}
  A(loft([[.8,0,-.004,.13,.09],[.86,0,-.006,.168,.108],[.92,0,-.006,.174,.112],[.99,0,-.002,.155,.099],[1.08,0,.004,.122,.081],[1.17,0,.006,.126,.085],[1.27,0,.008,.144,.094],[1.35,0,.002,.158,.084],[1.4,0,-.006,.15,.066],[1.435,0,-.008,.088,.054],[1.465,0,-.004,.05,.048],[1.53,0,.004,.044,.045],[1.58,0,.01,.045,.048]],28),0,0,0);
  // cabeza levantada: cara, mentón, nariz, labios, cejas, pelo recogido y cinta
  const h=(g,x,y,z,rx,rz)=>{g.scale(K,K,K);const e=-.2,c=Math.cos(e),n=Math.sin(e);une(g,x*K,PED+.1+(1.6+y*c-z*n)*K,(.012+y*n+z*c)*K,(rx||0)+e,0,rz||0)};
  h(S(.07,.094,.082),0,.012,.006);h(S(.046,.045,.05),0,-.05,.03);h(S(.018,.016,.016),0,-.082,.064);h(loft([[-.016,0,0,.013,.01],[0,0,.004,.013,.013],[.03,0,-.002,.007,.007]],10),0,-.008,.084);h(S(.021,.007,.008),0,-.04,.077);
  for(const k of [-1,1]){h(S(.017,.007,.007),k*.028,.022,.076);h(S(.023,.005,.007),k*.028,.04,.079,0,k*-.12);h(S(.02,.018,.014),k*.036,-.018,.062);h(S(.02,.07,.045),k*.066,-.03,-.008)}
  h(S(.078,.09,.088),0,.03,-.014);h(new THREE.TorusGeometry(.081,.0085,8,30).rotateX(PI/2).scale(1,1,1.1),0,.058,-.004,-.06);h(S(.05,.06,.035),0,-.05,-.07);
  {const f=new THREE.Shape();f.moveTo(0,0);f.quadraticCurveTo(.034,.1,.026,.2);f.quadraticCurveTo(.016,.27,0,.3);f.quadraticCurveTo(-.024,.24,-.026,.17);f.quadraticCurveTo(-.028,.08,0,0);
    h(new THREE.ExtrudeGeometry(f,{depth:.008,bevelEnabled:true,bevelSize:.003,bevelThickness:.003,bevelSegments:1,curveSegments:8}),.018,.085,.05,-.12,-.1);h(new THREE.CylinderGeometry(.003,.006,.31,6),.032,.24,.058,-.12,-.1)}
  // taparrabo: cordón trenzado y flecos adelante y atrás
  for(let i=0;i<44;i++){const a=i/44*TAU,x=Math.sin(a)*.172,z=Math.cos(a)*.111-.006;A(S(.0125,.01,.0125),x,.945+.012*Math.abs(Math.sin(a)),z)}
  for(const q of [1,-1])for(let i=-5;i<=5;i++){const x=i*.0165,l=.15-Math.abs(i)*.013;A(loft([[-l,0,-q*l*.16,.004,.005],[-l*.5,0,-q*l*.03,.0095,.008],[0,0,0,.0085,.008]],8),x,.94,q*(.115-Math.abs(i)*.0016)-.006)}
  const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(FP,3));G.setAttribute('normal',new THREE.Float32BufferAttribute(FN,3));G.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(FP.length/3*2),2));add(G,BR,0,0,0)}

function indiaPlaza(H,s){const {THREE,LM,ground,flatPoly,ccw,NOPALM,XPALMS,addSolidPoly,rectPts,box,XGLOW,solidAt,onLand,roadClear}=H,l=LM.find(l=>l.name==='India Catalina');if(!l)return;const {x,z}=l;
  const oct=R=>ccw([...Array(8).keys()].flatMap(i=>{const a=(i+.5)*PI/4,q=R/Math.cos(PI/8);return[x+Math.sin(a)*q,z+Math.cos(a)*q].map(v=>Math.round(v*100)/100)}));
  flatPoly(oct(14.5),'walk',.09,3,H.colObj('#d8cbb0'));flatPoly(oct(14.5).map((v,i)=>i%2?z+(v-z)*.72:x+(v-x)*.72),'plaza',.11,2.6,H.colObj('#e6b79a'));NOPALM.push(oct(14.5));
  let nb=0;for(let i=0;i<8;i++){const a=(i+.5)*PI/4,p=[x+Math.sin(a)*17.5,z+Math.cos(a)*17.5];if(onLand(...p)&&!solidAt(...p)&&roadClear(p[0],p[1],1.5))XPALMS.push(p);
    // bancas de concreto mirando al monumento, menos en el costado por donde se empieza el juego
    const b=i*PI/4,q=[x+Math.sin(b)*12.6,z+Math.cos(b)*12.6];if(i===0||!onLand(...q)||!roadClear(q[0],q[1],1))continue;const y=ground(...q);box(2.6,.14,.6,'#e8ddc2',q[0],y+.52,q[1],b);for(const k of [-1,1])box(.35,.45,.5,'#cfc09c',q[0]+Math.cos(b)*k*.9,y+.24,q[1]-Math.sin(b)*k*.9,b);addSolidPoly(rectPts(q[0],q[1],2.7,.65,b));nb++}
  for(const a of [.6,2.17,3.74,5.31])XGLOW.push([x+Math.sin(a)*4.6,ground(x,z)+1,z+Math.cos(a)*4.6,0xffd08a,.35]);
  window.__india={gy:ground(x,z),e:[x,z,0],bancas:nb}}

/* Teatro Heredia (Teatro Adolfo Mejía), de Luis Felipe Jaspe, 1911, frente a la Plaza de la Merced, a partir de fotos sobre su planta real: tres
   cuerpos con el del centro salido; sillares rosados con esquinas y molduras amarillas, tres puertas de arco, balcones de balaustres, las
   musas de mármol sobre sus pedestales, el ático con el letrero y el frontón curvo de 1911 */
function prepararTeatro(MAP,SIT,SIT_SKIP){const b=MAP.buildings.find(b=>dentro(b[3],-220,-460));if(!b)return;saltar(SIT_SKIP,b[3]);const q=MAP.squares.find(p=>dentro(p,-259,-456));if(q)q.propia=1;
  const l=MAP.landmarks.find(l=>l[0]==='Teatro Adolfo Mejía');if(l){l[0]='Teatro Heredia';l[1]=-248.9;l[2]=-461.6}   // el mismo lugar, con el nombre de la fachada y frente a la puerta
  SIT.push({n:'Teatro Heredia',k:'centro',m:'teatro',x:-220,z:-460,p:b[3]})}

function teatro(H,s,P){const {THREE,fr,fP,minG,band,ring,flatRoof,addSolidPoly,addSpecial,fsolid,edges,colObj,WHITE,solidAt,ground,ctex,smat,fmesh,XGLOW,XPALMS,box,rectPts,addLM,icon,roadClear}=H,{teja}=herrajes(H);
  const e=fr(-245.6,-450.2,-246.9,-463.2,null),gy=Math.max(minG(P),ground(...fP(e,6.5,.6))+.02),K=kit(H,e,gy),{kb,kx,cuerpo}=K,L=e.L,c0=L/2,S0=-6.8,S1=L+6.4,A=-3.8;
  const RS='#d9d2ca',AM='#cdab62',AO='#b8934a',BL='#dcd8ce',GR='#a5a198',MA='#c4c1b9',HL=11.4,HC=13.5;
  band(P,minG(P)-1.5,gy+HL,'sillar',K.C(RS),gy,5,5,false);flatRoof(P,gy+HL,'roof_flat',colObj('#cfc6b4'),6);ring(P,gy+HL,gy+HL+.9,0,colObj('#cdaf9f'),'plainLit');ring(P,gy+HL-.45,gy+HL,.35,colObj(GR),'plainLit');addSolidPoly(P);addSpecial(P);
  // techo de la sala: teja a dos aguas a lo largo
  {const cs=(S0+S1)/2,W=9.5,y0=HL+.7,y1=HL+4.6;K.mass(cs-W,cs+W,-46,-7,HL-.2,y0,RS,'sillar');const g=[];for(const k of [-1,1])for(const t of [[cs+k*(W+.5),-46.5,y0,cs+k*(W+.5),-6.6,y0,cs,-6.6,y1],[cs+k*(W+.5),-46.5,y0,cs,-6.6,y1,cs,-46.5,y1]])g.push(t);
    const PP=[],U=[];for(const t of g)for(let i=0;i<9;i+=3){PP.push(t[i],t[i+2],t[i+1]);U.push(t[i+1]/2.2,Math.abs(t[i]-cs)/2.2)}const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(PP,3));G.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));H.geoInto('roof_tile',G,WHITE,H.fM(e,gy));
    for(const o of [-7,-46.2])kx(poli(THREE,[cs-W,y0,cs+W,y0,cs,y1-.25]),o,o+.2,'#cdaf9f')}
  // piezas repetidas; o es el plano del muro
  const curvo=(c,y,w,al)=>{const h=new THREE.Shape();h.moveTo(c-w/2,y);h.lineTo(c+w/2,y);h.quadraticCurveTo(c,y+2*al,c-w/2,y);return h},
    fronton=(K,c,y,w,al,o,col)=>{K.kb(c-w/2-.08,c+w/2+.08,y-.14,y,o,o+.42,AM);K.kx(curvo(c,y,w,al),o,o+.16,col||AO);const h=curvo(c,y,w+.12,al+.1);h.holes.push(curvo(c,y+.02,w-.3,al-.13));K.kx(h,o,o+.4,AM);K.cuerpo(c,o+.24)(new THREE.SphereGeometry(.17,10,8),AM,0,y+al*.5,0,0,null,[1.3,1,.6])},
    balaustres=(K,s0,s1,y,h,o0,o1,col)=>{K.kb(s0,s1,y,y+.12,o0,o1,col);K.kb(s0,s1,y+h-.13,y+h,o0,o1,col);const n=Math.max(2,Math.round((s1-s0)/.24)),m=(o0+o1)/2;for(let i=0;i<n;i++)K.cuerpo(s0+(s1-s0)*(i+.5)/n,m)(new THREE.CylinderGeometry(.045,.075,h-.25,6),col,0,y+h/2,0)},
    ventana=(K,c,y,w,h,o)=>{K.kb(c-w/2-.2,c+w/2+.2,y-.1,y+h+.18,o,o+.13,AM);K.kb(c-w/2,c+w/2,y,y+h,o+.13,o+.16,BL);K.kb(c-.025,c+.025,y,y+h,o+.16,o+.19,'#c9c5b8','plain');for(let q=.12;q<h-.05;q+=.13)for(const k of [-1,1])K.kb(c+k*w*.25-w*.19,c+k*w*.25+w*.19,y+q,y+q+.03,o+.16,o+.18,'#cfcbbf','plain');
      for(const k of [-1,1]){K.kb(c+k*(w/2+.12)-.13,c+k*(w/2+.12)+.13,y+h-.45,y+h+.2,o+.1,o+.34,AM)}fronton(K,c,y+h+.32,w+.75,.55,o);
      // balcón de balaustres sobre ménsulas
      const a=c-w/2-.32,b=c+w/2+.32;K.kb(a,b,y-.28,y-.1,o,o+.75,AM);balaustres(K,a,b,y-.1,.85,o+.55,o+.75,AM);for(const q of [a,b-.16]){K.kb(q,q+.16,y-.1,y+.75,o,o+.75,AM)}for(let i=0;i<4;i++){const q=a+.2+(b-a-.4)*i/3;K.kb(q-.09,q+.09,y-.62,y-.28,o,o+.5,AO);K.kb(q-.07,q+.07,y-.85,y-.62,o,o+.26,AM)}},
    cadena=(K,s0,s1,y0,y1,o,d)=>{let i=0;for(let y=y0;y<y1-.1;y+=.46,i++){const w=i%2?.62:.4;K.kb(d<0?s0:s1-w,d<0?s0+w:s1,y,Math.min(y1,y+.42),o,o+.07,AM)}},   // sillares de esquina
    cornisa=(K,s0,s1,y,o,q)=>{K.kb(s0-.1,s1+.1,y,y+.28,o,o+.22,GR);K.kb(s0-.3,s1+.3,y+.42,y+.62,o-.1,o+.55,GR);K.kb(s0-.2,s1+.2,y+.28,y+.42,o,o+.34,'#d6d2c6');const n=Math.round((s1-s0)/.34);if(q)for(let i=0;i<=n;i++){const x=s0+(s1-s0)*i/n;K.kb(x-.07,x+.07,y+.28,y+.42,o+.34,o+.46,GR)}},
    hoja=(K,a,b,y1,o)=>{const n=3,w=(b-a);K.kb(a,b,.02,y1,o,o+.05,BL);for(const k of [0,.5])for(let i=0;i<n;i++)for(const q of [0,.25]){const x=a+w*(k+q)+w*.025,y=.25+i*(y1-.35)/n;K.kb(x,x+w*.2,y,y+(y1-.35)/n-.14,o+.05,o+.075,'#dedacd')}K.kb((a+b)/2-.02,(a+b)/2+.02,.02,y1,o+.05,o+.08,'#aaa698','plain')},
    // una musa de mármol con túnica: v cambia el gesto y lo que lleva
    musa=(K,c,o,v)=>{K.kb(c-.5,c+.5,0,.3,o-.5,o+.5,GR);K.kb(c-.4,c+.4,.3,1.75,o-.4,o+.4,MA);K.kb(c-.5,c+.5,1.75,1.93,o-.5,o+.5,GR);const t=K.cuerpo(c,o),k=v%2?1:-1,Y=1.93,m=(g,x,y,z,ry,sc)=>t(g,'#e6e4dc',x,Y+y,z,ry||0,null,sc);
      m(new THREE.CylinderGeometry(.2,.33,1.05,14),0,.52,0,0,[1,1,.85]);for(let i=0;i<9;i++){const a=i/9*TAU;m(new THREE.CylinderGeometry(.03,.055,1,5),Math.sin(a)*.26,.5,Math.cos(a)*.23)}m(new THREE.SphereGeometry(.23,12,8),0,1.05,0,0,[1,.6,.8]);m(new THREE.CylinderGeometry(.23,.18,.42,12),0,1.28,0,0,[1,1,.75]);m(new THREE.SphereGeometry(.22,12,8),0,1.48,0,0,[1.05,.45,.7]);
      m(new THREE.CylinderGeometry(.065,.075,.16,8),0,1.62,0);m(new THREE.SphereGeometry(.125,12,10),0,1.77,.01,0,[1,1.2,1.05]);m(new THREE.SphereGeometry(.14,10,8),0,1.81,-.04,0,[1,.95,1]);
      const br=(x0,y0,z0,x1,y1,z1)=>{const d=new THREE.Vector3(x1-x0,y1-y0,z1-z0),g=new THREE.CylinderGeometry(.05,.062,d.length(),7);g.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.clone().normalize())));m(g,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2)};
      br(k*.24,1.47,0,k*.34,1.2,.05);br(k*.34,1.2,.05,k*.14,1.32,.26);br(-k*.24,1.47,0,-k*.33,1.18,0);br(-k*.33,1.18,0,-k*.24,.93,.17);
      if(v===0)m(new THREE.SphereGeometry(.1,8,6),-k*.24,.9,.24,0,[1,1.3,.5]);if(v===1){m(new THREE.TorusGeometry(.13,.025,6,12),k*.14,1.38,.3);}if(v===2){const g=new THREE.CylinderGeometry(.018,.025,.6,6);g.rotateX(.9);m(g,k*.1,1.48,.4)}if(v===3)m(new THREE.BoxGeometry(.24,.3,.05),k*.12,1.34,.3)};

  /* cuerpo del centro */
  K.mass(0,L,A-.4,.02,0,HC,RS,'sillar');cadena(K,0,L,6.1,HC,.02,-1);cadena(K,0,L,6.1,HC,.02,1);
  const CP=[c0-3.18,c0,c0+3.18];
  for(const c of CP){kx(arco(THREE,c,2.4,0,3.95),.02,.06,BL);hoja(K,c-1.14,c+1.14,3.9,.06);kx(marco(THREE,c,2.4,3.95,3.95,.32),.02,.34,AM);kx(marco(THREE,c,2.16,3.95,3.95,.05),.06,.2,AO);ventana(K,c,8.1,1.35,2.45,.02)}
  for(const [a,b] of [[c0-4.78,c0-4.4],[c0-1.96,c0-1.22],[c0+1.22,c0+1.96],[c0+4.4,c0+4.78]]){kb(a,b,0,3.65,.02,.3,MA);kb(a-.06,b+.06,3.65,3.95,.02,.4,AM);kb(a-.04,b+.04,0,.45,.02,.36,GR)}
  for(const [a,b,v] of [[.05,1.7,0],[L-1.7,L-.05,1]]){kb(a,b,0,5.35,.02,.38,MA);kb(a-.06,b+.06,0,.5,.02,.45,GR);kb(a-.08,b+.08,5.35,5.6,.02,.5,GR);kb(a-.2,b+.2,5.75,6,.02,.68,GR);kb(a-.1,b+.1,5.6,5.75,.02,.55,'#d6d2c6');musa(K,(a+b)/2,.92,v);fsolid(e,(a+b)/2-.5,(a+b)/2+.5,.3,1.42)}
  kb(0,L,5.75,5.95,.02,.12,'#cdaf9f');cornisa(K,0,L,HC-.05,.02,1);
  // ático con pilastras, el letrero, la segunda cornisa, los bustos y el frontón curvo con el año
  const y2=HC+.57,y3=y2+2.15;K.mass(.15,L-.15,-1.6,-.05,y2-.1,y3,RS,'sillar');for(const q of [.55,1.5,3.55,L-3.55,L-1.5,L-.55]){kb(q-.32,q+.32,y2,y3,-.05,.12,AM);kb(q-.17,q+.17,y2+.3,y3-.3,.12,.15,BL)}cornisa(K,.1,L-.1,y3-.05,-.05,1);
  const letrero=(w,h,t,f,bg,fg)=>ctex(w,h,(g,W,HH)=>{g.clearRect(0,0,W,HH);if(bg){g.fillStyle=bg;g.beginPath();g.moveTo(HH*.4,0);g.lineTo(W-HH*.4,0);g.lineTo(W,HH/2);g.lineTo(W-HH*.4,HH);g.lineTo(HH*.4,HH);g.lineTo(0,HH/2);g.fill()}g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';g.font=f;g.fillText(t,W/2,HH*.53,W*.84)});
  fmesh(e,gy,c0,y2+1.15,.02,3.7,.62,smat(letrero(768,128,'TEATRO HEREDIA','700 84px Georgia,serif','#b9b6ad','#fbfaf4'),{transparent:true,alphaTest:.3}));
  const y4=y3+.57;for(const q of [.95,L-.95]){kb(q-.75,q+.75,y4,y4+1.15,-1.3,0,AM);kb(q-.85,q+.85,y4+1.15,y4+1.35,-1.4,.1,'#ecca7c');const t=cuerpo(q,-.65);t(new THREE.CylinderGeometry(.16,.24,.25,10),BL,0,y4+1.47,0);t(new THREE.SphereGeometry(.34,12,8),BL,0,y4+1.78,0,0,null,[1,.75,.6]);t(new THREE.CylinderGeometry(.09,.11,.2,8),BL,0,y4+2.05,0);t(new THREE.SphereGeometry(.19,12,10),BL,0,y4+2.28,.02,0,null,[1,1.2,1.05])}
  for(const [a,b] of [[1.7,3.05],[L-3.05,L-1.7]])balaustres(K,a,b,y4,1.05,-.6,-.35,BL);
  K.mass(3.05,L-3.05,-1.2,-.05,y4-.1,y4+1.65,RS,'sillar');for(const q of [3.3,L-3.3])kb(q-.25,q+.25,y4,y4+1.65,-.05,.08,AM);
  kx(curvo(c0,y4+1.65,L-6.1,1.55),-1.2,-.05,'#d3b5a4');{const w=L-5.7,h=curvo(c0,y4+1.65,w,1.75);h.holes.push(curvo(c0,y4+1.8,w-.9,1.42));kx(h,-1.3,.25,AM);kb(c0-w/2,c0+w/2,y4+1.5,y4+1.75,-1.3,.25,AM)}
  {const t=cuerpo(c0,-.02);t(new THREE.TorusGeometry(.42,.1,8,24),AM,0,y4+.8,.05);for(let i=0;i<4;i++){const a=i*PI/2;t(new THREE.SphereGeometry(.12,8,6),AM,Math.sin(a)*.54,y4+.8+Math.cos(a)*.54,.05)}}fmesh(e,gy,c0,y4+.8,.02,.66,.4,smat(letrero(192,112,'1911','700 74px Georgia,serif',null,'#6d5a34'),{transparent:true,alphaTest:.3}));
  fmesh(e,gy,c0,4.42,.09,1.5,.55,smat(letrero(256,96,'T A M','italic 700 66px Georgia,serif',null,'#b48a35'),{transparent:true,alphaTest:.3}));

  /* cuerpos laterales, 3,8 m más atrás */
  for(const [a,b,d,v] of [[S0,0,-1,2],[L,S1,1,3]]){const c=(a+b)/2-d*.35,ext=d<0?a:b,yb=HL+.17,m0=d<0?a+.85:b-.85;kb(a,b,0,1.75,A,A+.1,MA);kb(a,b,1.75,1.88,A,A+.16,GR);cadena(K,a,b,6.2,HL-.4,A,d);cadena(K,a,b,1.9,HL-.4,A,-d);
    kb(c-.98,c+.98,0,3.35,A,A+.16,AM);hoja(K,c-.8,c+.8,3.2,A+.16);fronton(K,c,3.65,2.3,.6,A);kb(a,b,5.75,6,A,A+.32,GR);ventana(K,c,7.45,1.3,2.2,A);cornisa(K,a,b,HL-.45,A,1);
    // pilar de mármol con su musa en la punta
    kb(m0-.78,m0+.78,0,5.35,A,A+.36,MA);kb(m0-.85,m0+.85,0,.5,A,A+.42,GR);kb(m0-.9,m0+.9,5.35,6.02,A,A+.6,GR);musa(K,m0,A+.92,v);fsolid(e,m0-.5,m0+.5,A,A+1.42);
    // remate: baranda blanca, copa en la esquina y la ventanita con frontón curvo
    const w0=c-1.05,w1=c+1.05;kb(a,b,yb,yb+.75,A-.5,A-.05,'#cdaf9f');for(const [p,q] of [[a+.6,w0],[w1,b-.6]])if(q-p>.5)balaustres(K,p,q,yb+.75,.95,A-.42,A-.18,BL);kb(ext-(d>0?.62:0),ext+(d<0?.62:0),yb,yb+1.9,A-.55,A+.05,AM);
    {const t=cuerpo(ext-d*.31,A-.25);t(new THREE.CylinderGeometry(.24,.12,.4,10),BL,0,yb+2.1,0);t(new THREE.SphereGeometry(.22,10,8),BL,0,yb+2.35,0);t(new THREE.ConeGeometry(.1,.3,8),BL,0,yb+2.65,0)}
    balaustres(K,w0,w1,yb+.05,.8,A+.05,A+.3,AM);for(const q of [w0+.2,w1-.2])kb(q-.22,q+.22,yb+.75,yb+2.6,A-.5,A,AM);kb(w0+.42,w1-.42,yb+.75,yb+2.6,A-.4,A-.3,'#4a4238','plain');kb(w0-.1,w1+.1,yb+2.6,yb+2.8,A-.6,A+.12,AM);kx(curvo(c,yb+2.8,2.1,.62),A-.55,A+.06,AM)}
  // costados y fondo: dos filas de ventanas con marco amarillo
  for(const q of edges(P)){if(q.L<14)continue;const f=fr(q.ax,q.az,q.bx,q.bz,P),J=kit(H,f,gy);for(let t=4;t<f.L-3;t+=5.2){const w=fP(f,t,1);if(solidAt(...w))continue;for(const [y,h] of [[1.6,2.4],[7.3,2.2]]){J.kb(t-.85,t+.85,y-.15,y+h+.15,.02,.12,AM);J.kb(t-.65,t+.65,y,y+h,.12,.15,BL);J.kb(t-.02,t+.02,y,y+h,.15,.17,'#b9b5a8','plain');J.kb(t-1,t+1,y+h+.15,y+h+.35,.02,.32,AM)}}J.kb(0,f.L,5.75,5.95,.02,.2,GR)}
  // gradas bajas frente a las puertas, reflectores
  kb(c0-5,c0+5,-.3,.1,.02,1.25,GR);for(const [q,o] of [[1,2],[c0,1.8],[L-1,2],[S0+3,-1.6],[S1-3,-1.6]])XGLOW.push([...(p=>[p[0],gy+.35,p[1]])(fP(e,q,o)),0xffd08a,.3]);
  // Plaza de la Merced: bordillo amarillo, palmas y bancas
  if(s.plaza!==0){for(const [x,z] of [[-259.8,-462.6],[-258.4,-449.2]])if(roadClear(x,z,.6))XPALMS.push([x,z]);for(const [x,z] of [[-259.3,-458],[-258.9,-453.4]]){if(!roadClear(x,z,.8)||solidAt(x,z))continue;const y=ground(x,z),yw=e.yaw+PI;box(2.3,.12,.55,'#b9ab95',x,y+.5,z,yw);for(const k of [-1,1])box(.3,.44,.45,'#8f8676',x+Math.cos(yw)*k*.8,y+.22,z-Math.sin(yw)*k*.8,yw);addSolidPoly(rectPts(x,z,2.4,.6,yw))}}
  const f=fP(e,c0,2.2);{const l=H.LM.find(l=>l.name===s.n);if(l&&l.sprite)l.sprite.position.set(...(q=>[q[0],gy+y4+7,q[1]])(fP(e,c0,-4)));else if(!l)addLM(s.n,...fP(e,c0,-6),y4+5,1,...f)}icon('star',...fP(e,c0,-4),s.n);{const c=c0,d=fP(e,c,1.9),w=fP(e,c,.1);H.MALL_SHOPS.push({x:d[0],z:d[1],wx:w[0],wz:w[1],nx:e.nx,nz:e.nz,len:2.4,yaw:e.yaw,gy,type:'teatro',name:s.n,custom:true})}   // se entra por la puerta del centro (teatro.js)
  window.__teatro={gy,e:[e.lx,e.lz,e.yaw],alto:+(y4+3.2).toFixed(1),frente:solidAt(...f)}}

/* Plaza de la Aduana, a partir de fotos: la Casa de la Aduana (la Alcaldía), blanca, con su portal de trece arcos sobre columnas de piedra y los
   balcones rojos con banderas; al occidente las casas en su orden (la ocre del balcón largo, la blanca, la naranja, la amarilla de arcos), al
   norte la casona de color tierra; y en el centro el Colón de mármol, las franjas claras del piso y las bolas de piedra */
const ADU={a:[-149.6,83.6],b:[-104.2,22.3],s0:10,s1:49,D:3.5};   // frente de la Aduana, tramo del portal y su fondo
const VECINAS=[['blanca',[-175,77],[-158.4,72.5],[-157.4,82.6]],['amarilla',[-165,67],[-160.6,61.3],[-158.5,71.5]],['dobles',[-163.8,57],[-163,50],[-160.6,61.3]],['ocre',[-172,40],[-168.8,22.9],[-163,50]],['esquina',[-185,16],[-170.7,14.1],[-169,22.1]],
  ['tierra',[-145,0],[-133.1,5.7],[-155.5,8.5]],['tierra2',[-165,0],[-155.6,7.2],[-170.3,9]],['alta',[-119,-3],[-109.8,2.2],[-129.2,4.6]]];
function prepararAduana(MAP,SIT,SIT_SKIP){const busca=m=>MAP.buildings.find(b=>dentro(b[3],m[0],m[1])),b=busca([-125,65]);if(!b)return;
  const [ax,az]=ADU.a,[bx,bz]=ADU.b,L=Math.hypot(bx-ax,bz-az),ux=(ax-bx)/L,uz=(az-bz)/L,nx=(bz-az)/L,nz=-(bx-ax)/L,q=(s,o)=>[bx+ux*s+nx*o,bz+uz*s+nz*o],P=b[3].slice(),R=[];
  // en la planta baja se descuenta el portal: el vértice intermedio del frente se cambia por el entrante
  for(let i=0;i<P.length;i+=2){if(Math.hypot(P[i]+122.4,P[i+1]-46.7)<.5){const k=i>1&&Math.hypot(P[i-2]-ax,P[i-1]-az)<.5,Z=[q(ADU.s1,0),q(ADU.s1,-ADU.D),q(ADU.s0,-ADU.D),q(ADU.s0,0)];(k?Z:Z.reverse()).forEach(v=>R.push(...v))}else R.push(P[i],P[i+1])}
  saltar(SIT_SKIP,P);saltar(SIT_SKIP,R);b[3]=R;const V=[];for(const [t,m,a,c] of VECINAS){const d=busca(m);if(d){V.push({t,a,b:c,P:d[3]});saltar(SIT_SKIP,d[3])}}
  const sq=MAP.squares.find(p=>dentro(p,-138,40));if(sq)sq.propia=1;const l=MAP.landmarks.find(l=>l[0]==='Plaza de la Aduana');if(l){l[1]=-141.5;l[2]=44}
  SIT.push({n:'Casa de la Aduana',k:'centro',m:'aduana',x:-127,z:58,P,R,V,plaza:sq})}

function aduana(H,s){const {THREE,fr,fP,ccw,minG,band,ring,flatRoof,flatPoly,colObj,ground,solidAt,addSolidPoly,addSpecial,fsolid,rectPts,XPALMS,XGLOW,LATER,stayAt,WHITE,GF,FL,box,cyl,ctex,signAt,fmesh,smat,hash,geoInto,place}=H,{teja,puerta,balcon,claro}=herrajes(H);
  const top=GF+FL,BL='#e6e2d8',RJ='#96242c',NEG='#33211a',frente=(a,b)=>{const e=fr(...a,...b,null);let g=-1e9;for(let t=0;t<=1;t+=.1)g=Math.max(g,ground(...fP(e,e.L*t,.6)));return[e,g+.03]};
  // cuerpo de una casa con techo de teja; el frente se dibuja aparte
  const cuerpoC=(P0,gy,fl,col,gfm)=>{const P=ccw(P0),t=GF+(fl-1)*FL,C=colObj(col);band(P,minG(P)-1.5,gy+GF,gfm||'col_gf',C,gy,GF,8,true);if(fl>1)band(P,gy+GF,gy+t,'col_up',C,gy+GF,FL,8,true);ring(P,gy+t-.05,gy+t+.3,.2,colObj('#e2dccd'),'plain');ring(P,gy+t+.3,gy+t+.75,0,C,'plain');flatRoof(P,gy+t+.7,'roof_tile',WHITE,2.2);addSolidPoly(P);addSpecial(P);return t};
  const arcoV=(K,c,y,w,sp,h,m)=>{K.kx(arco(THREE,c,w,y,y+sp),.05,.1,'#2a1d18');K.kx(marco(THREE,c,w,y,y+sp,.13),.05,.17,m);for(const k of [-1,1]){K.kb(c+k*w*.25-w*.22,c+k*w*.25+w*.22,y+.05,y+sp-.1,.1,.15,h);for(const [p,q] of [[.55,1.15],[1.3,sp-.25]])K.kb(c+k*w*.25-w*.14,c+k*w*.25+w*.14,y+p,y+q,.15,.17,'#4d3a36','plain')}},
    vano=(K,c,w,h,m,hoja,y)=>{y=y||0;K.kb(c-w/2-.22,c+w/2+.22,y,y+h+.24,.05,.15,m);K.kb(c-w/2,c+w/2,y+.02,y+h,.15,.18,hoja);K.kb(c-.02,c+.02,y+.02,y+h,.18,.2,'#1d1512','plain');for(const k of [-1,1])for(let i=0;i<3;i++)K.kb(c+k*w*.25-w*.17,c+k*w*.25+w*.17,y+.2+i*h*.31,y+.2+i*h*.31+h*.22,.18,.2,claro(hoja,.8))};
  const bandera=(K,q,y,t)=>{const p=new THREE.CylinderGeometry(.02,.025,2.3,6);p.rotateX(.62);K.cuerpo(q,1.75)(p,'#d9d4c8',0,y+1.35,0);const F=t?[['#c8102e',0,.62],['#fcd116',.14,.48],['#00843d',.26,.36]]:[['#fcd116',0,.31],['#003893',.31,.47],['#ce1126',.47,.62]];F.forEach(([c,a,b],i)=>K.kb(q-.02-(t?i*.006:0),q+.02+(t?i*.006:0),y+.55+(t?i*.13:0)+a*.45,y+2.05-(t?i*.13:0)-.3+b*.35,1.62+a,1.62+b,c))};

  /* la Casa de la Aduana */
  const [e,gy]=frente(ADU.a,ADU.b),K=kit(H,e,gy),{kb,kx,cuerpo}=K,L=e.L,P=ccw(s.P),R=ccw(s.R),C=colObj(BL);
  band(R,minG(P)-1.5,gy+GF,'plainLit',C,gy,5,5,false);band(P,gy+GF,gy+top,'col_up',C,gy+GF,FL,8,true);addSolidPoly(R);addSpecial(P);flatRoof(P,gy+top+.72,'roof_tile',WHITE,2.2);ring(P,gy+top-.05,gy+top+.72,0,C,'plain');ring(P,gy+top-.1,gy+top+.12,.25,colObj('#d9d2c2'),'plain');teja(e,gy,-.1,L+.1,.8,top+.02,-1.1,top+.95);
  for(const [a,b] of [[0,ADU.s0],[ADU.s1,L]]){kb(a,b,-.6,GF,-.1,.05,BL);kb(a,b,-.6,.5,.05,.1,'#cfc8b8')}kb(0,L,GF,top,-.1,.05,BL);K.mass(-.05,.7,-.6,.12,-.6,top-.1,cl('#d9c9a4',1.4));K.mass(ADU.s0-.5,ADU.s0+.35,-.6,.09,-.6,2.75,cl('#d9c9a4',1.4));
  // el portal: trece arcos sobre columnas de piedra coralina
  const N=13,p=(ADU.s1-ADU.s0)/N,AW=2.42,SP=2.45,cx=i=>ADU.s0+(i+.5)*p;for(let i=0;i<N;i++){const c=cx(i),a=ADU.s0+i*p,h=poli(THREE,[a,SP,a,GF,a+p,GF,a+p,SP,c+AW/2,SP]);const q=new THREE.Shape();q.moveTo(a,SP);q.lineTo(c-AW/2,SP);q.absarc(c,SP,AW/2,PI,0,true);q.lineTo(a+p,SP);q.lineTo(a+p,GF);q.lineTo(a,GF);q.lineTo(a,SP);kx(q,-.62,.05,BL);kx(marco(THREE,c,AW+.24,SP,SP,.07),.05,.09,'#d6d0c2');
    if(i%3===1){const f=fP(e,c,-1.8);kb(c-.13,c+.13,3.3,3.7,-1.93,-1.67,'#ffeec2','plain');kb(c-.02,c+.02,3.7,GF,-1.82,-1.78,'#24211e','plain');XGLOW.push([f[0],gy+3.4,f[1],0xffd79a,.24])}}
  for(let i=0;i<=N;i++){const c=ADU.s0+i*p,t=cuerpo(c,-.29),PI1=cl('#e0cfa8',1.45);t(new THREE.CylinderGeometry(.27,.31,1.95,14),PI1,0,1.22,0,0,'coralLit');t(new THREE.CylinderGeometry(.42,.44,.3,14),'#cdbb92',0,.15,0);t(new THREE.CylinderGeometry(.43,.29,.26,14),'#d8c69e',0,2.24,0);t(new THREE.BoxGeometry(.86,.14,.8),'#d8c69e',0,2.4,0);const q=fP(e,c,-.29);addSolidPoly(rectPts(q[0],q[1],.55,.55,0))}
  cubierto(H,e,ADU.s0,ADU.s1,-ADU.D,-.3,gy+GF-.85);cubierto(H,e,ADU.s0,ADU.s1,-.6,0,gy+SP+AW/2);kb(ADU.s0,ADU.s1,0,GF,-ADU.D-.02,-ADU.D+.03,BL);kb(ADU.s0,ADU.s1,GF-.16,GF,-ADU.D,-.55,'#d8cdb4');for(let q=ADU.s0+.4;q<ADU.s1;q+=.85)kb(q-.06,q+.06,GF-.32,GF-.16,-ADU.D,-.6,NEG);
  for(let a=ADU.s0;a<ADU.s1;a+=9.75){const b=Math.min(ADU.s1,a+9.75);flatPoly([...fP(e,a,-ADU.D),...fP(e,b,-ADU.D),...fP(e,b,.5),...fP(e,a,.5)],'walk',.12,3,colObj('#cfc0a8'))}
  {const B=kit(H,e,gy);for(let i=0;i<N;i++){const c=cx(i),o=-ADU.D-.02,m=B.kb;if(i===6){m(c-1,c+1,0,3.05,o,o+.14,'#d8c69e');m(c-.8,c+.8,.02,2.85,o+.14,o+.18,'#3a1c1a')}else if(i%2===0){m(c-.72,c+.72,.05,2.5,o,o+.1,RJ);m(c-.02,c+.02,.05,2.5,o+.1,o+.12,'#4a1216','plain')}else{m(c-.6,c+.6,.95,2.35,o,o+.1,RJ);for(let q=-.45;q<.5;q+=.18)m(c+q-.02,c+q+.02,1.02,2.28,o+.1,o+.14,'#4a1216','plain')}}}
  // los tres balcones rojos de balaustres blancos, con puertas de arco y banderas
  let nb=0;for(const [a,b,n] of [[ADU.s0-.1,24.6,3],[25.8,36.4,2],[37.6,ADU.s1+.2,3]]){balcon(K,a,b,GF+.2,RJ,1,'#e9e4da');for(let i=0;i<n;i++)arcoV(K,a+(b-a)*(i+.5)/n,GF+.2,1.4,1.75,RJ,'#e9e4da');for(let i=0;i<n;i++){const q=a+(b-a)*(i+.98)/n-.6;bandera(K,q,GF+.75,nb++%2)}}
  // el paño ciego de la izquierda y el ala de la derecha, con ventanas y balconcitos
  kb(3,4.9,1.3,3.1,.05,.12,RJ);for(let q=3.15;q<4.9;q+=.27)kb(q-.02,q+.02,1.4,3,.12,.16,'#4a1216','plain');kx(disco(THREE,5.2,6.3,.32),.05,.09,'#2a1d18');for(const q of [51.4,54.4]){kb(q-.5,q+.5,1.3,2.7,.05,.12,RJ);kb(q-.5,q+.5,GF+1,GF+2.4,.05,.12,RJ)}
  for(const [a,b] of [[56.6,63.6],[64.6,71.6]]){balcon(K,a,b,GF+.2,RJ,1,'#e9e4da');for(let i=0;i<2;i++)puerta(K,a+(b-a)*(i+.5)/2,GF+.2,1,2.3,RJ,'#e9e4da');for(const q of [a+1.7,b-1.7])vano(K,q,1.15,2.3,'#d8c69e',RJ)}
  {const t=ctex(512,96,(g,w,h)=>{g.fillStyle='#e6e2d8';g.fillRect(0,0,w,h);g.fillStyle='#5a4a3a';g.textAlign='center';g.textBaseline='middle';g.font='700 34px Georgia,serif';g.fillText('ALCALDÍA DE CARTAGENA',w/2,h*.36,w-30);g.font='400 25px Georgia,serif';g.fillText('Casa de la Aduana',w/2,h*.74,w-30)}),q=fP(e,6.4,.1);signAt(t,q[0],gy+3.45,q[1],e.yaw,2.4,.45)}
  for(let i=0;i<=N;i+=2)XGLOW.push([...(q=>[q[0],gy+.3,q[1]])(fP(e,ADU.s0+i*p,1.6)),0xffd08a,.12]);

  /* las casas de alrededor */
  for(const v of s.V){const [f,g]=frente(v.a,v.b),J=kit(H,f,g),l=f.L,M2='#ece7dc';
    if(v.t==='blanca'){cuerpoC(v.P,g,2,BL);J.kb(0,l,0,top,-.1,.05,BL);balcon(J,.3,l-.3,GF+.2,NEG,1);for(let i=0;i<3;i++){puerta(J,l*(i+.5)/3,GF+.2,1.1,2.3,NEG,'#d8d2c4');i===1?vano(J,l/2,1.3,2.6,'#d8d2c4',NEG):vano(J,l*(i+.5)/3,1.1,1.5,'#d8d2c4',NEG,1)}teja(f,g,-.05,l+.05,.75,top+.05,-.9,top+.85)}
    else if(v.t==='amarilla'){// casa republicana: arcos blancos abajo, loggia con columnas arriba y barandas con materas
      const Y='#dba945';cuerpoC(v.P,g,2,Y);J.kb(0,l,0,top,-.1,.05,Y);const n=3,w=l/n;for(let i=0;i<n;i++){const c=(i+.5)*w;J.kx(arco(THREE,c,2.1,0,2.35),.05,.09,'#2f3a33');J.kx(marco(THREE,c,2.1,0,2.35,.26),.05,.2,M2);J.kx(arco(THREE,c,1.7,GF+.3,GF+2.1),.05,.09,'#3a2f26');J.kx(marco(THREE,c,1.7,GF+.3,GF+2.1,.2),.05,.2,M2);balcon(J,c-1.45,c+1.45,GF+.24,null,0)}
      for(let i=0;i<=n;i++){const c=Math.max(.2,Math.min(l-.2,i*w));J.kb(c-.2,c+.2,0,top+.9,.05,.22,M2);J.kb(c-.3,c+.3,top+.9,top+1.25,-.2,.35,M2);J.cuerpo(c,.05)(new THREE.SphereGeometry(.32,8,6),'#4f8a3a',0,top+1.6,0,0,'plain',[1,1.2,1])}J.kb(0,l,GF-.12,GF+.1,.05,.35,M2);J.kb(-.05,l+.05,top-.15,top+.15,-.1,.5,M2);for(let q=.6;q<l-.4;q+=.27)J.cuerpo(q,.12)(new THREE.CylinderGeometry(.05,.08,.6,6),M2,0,top+.45,0);J.kb(0,l,top+.74,top+.9,0,.26,M2)}
    else if(v.t==='dobles'){cuerpoC(v.P,g,2,'#c9772f');const m=5.2,A='#cc7a30';J.kb(0,l-m,0,top,-.1,.06,A);J.kb(l-m,l,0,top,-.1,.06,BL);const N1=l-m;balcon(J,.35,N1-.35,GF+.2,'#5e3a22',1);for(let i=0;i<2;i++){puerta(J,N1*(i+.5)/2,GF+.2,1.05,2.3,'#5e3a22','#e0a860');vano(J,N1*(i+.5)/2,1.35,2.6,'#8a4a1c','#3f2616')}
      for(let i=0;i<2;i++){const c=N1+m*(i+.5)/2;balcon(J,c-1.05,c+1.05,GF+.2,'#7a2d25',1);puerta(J,c,GF+.2,.95,2.25,'#7a2d25','#d8d2c4');vano(J,c,1.15,2.45,'#d8d2c4','#5a231c')}teja(f,g,-.05,l+.05,.75,top+.05,-.9,top+.85)}
    else if(v.t==='ocre'){const O='#cf8f34',T2=top+.6;cuerpoC(v.P,g,2,O);J.kb(0,l,0,T2,-.1,.05,O);J.kb(0,l,0,.5,.05,.12,M2);const D=[3,7.4,11.4,l/2+.6,18.4,22.4,l-2.4];D.forEach((c,i)=>i===3?(vano(J,c,1.6,3,M2,'#4a2f1e')):vano(J,c,1.5,2.5,M2,'#d8d3c6'));
      balcon(J,8.2,20.4,GF+.35,null,0);for(let q=8.4;q<20.4;q+=2.98)J.kb(q-.05,q+.05,GF+1.2,GF+2.75,.9,1,M2);J.kb(8.2,20.4,GF+2.7,GF+2.8,.05,1.05,M2);teja(f,g,8,20.6,1.35,GF+2.75,.05,GF+3.25);for(let i=0;i<4;i++)puerta(J,9.8+i*3,GF+.35,1.05,2.2,'#e4e0d5','#efeadf');
      for(const c of [2.6,5.9,22.6,25.6]){balcon(J,c-.85,c+.85,GF+.35,null,0);puerta(J,c,GF+.35,1,2.2,'#e4e0d5','#efeadf')}teja(f,g,-.1,l+.1,.8,T2+.02,-1.6,T2+1.35);J.kb(-.05,l+.05,T2-.2,T2,.05,.3,M2)}
    else if(v.t==='esquina'){const Y='#d9a13c';cuerpoC(v.P,g,2,Y);J.kb(0,l,0,top+.9,-.1,.05,Y);for(let i=0;i<2;i++){const c=l*(i+.5)/2;J.kb(c-1.2,c+1.2,.5,3.1,.05,.14,M2);for(let q=-.9;q<=.9;q+=.6)J.kb(c+q-.25,c+q+.25,.7,2.95,.14,.17,'#5a5148','plain');balcon(J,c-1.2,c+1.2,GF+.24,null,0);puerta(J,c,GF+.24,1.2,2.3,'#e4e0d5',M2)}for(const q of [.15,l/2,l-.15])J.kb(q-.16,q+.16,0,top+.9,.05,.18,M2);J.kb(-.05,l+.05,top+.7,top+1,-.1,.35,M2);for(const q of [.3,l/2,l-.3])J.kb(q-.18,q+.18,top+1,top+1.5,-.1,.26,M2)}
    else{// la casona de color tierra del norte; la alta conserva detrás su cuerpo amarillo
      const TR='#a8482c',alta=v.t==='alta';if(alta){const Q=ccw(v.P),A2=colObj('#d6a63e'),t7=GF+5*FL;band(Q,minG(Q)-1.5,g+GF,'col_gf',colObj(TR),g,GF,8,true);band(Q,g+GF,g+top,'col_up',colObj(TR),g+GF,FL,8,true);band(Q,g+top,g+t7,'mod_up',A2,g+top,FL,8,true);ring(Q,g+t7,g+t7+.8,.25,colObj('#e6dfcc'),'plain');flatRoof(Q,g+t7+.4,'roof_flat',WHITE,6);addSolidPoly(Q);addSpecial(Q)}else cuerpoC(v.P,g,2,TR);
      J.kb(0,l,0,top,-.1,.05,TR);const n=Math.max(2,Math.round(l/5.2)),w=l/n;for(let i=0;i<n;i++){const c=(i+.5)*w,gr=(i+(alta?1:0))%3===0;balcon(J,c-(gr?2.1:1.35),c+(gr?2.1:1.35),GF+.2,NEG,1);puerta(J,c,GF+.2,1.2,2.3,NEG,claro(TR,1.15));vano(J,c,1.7,2.7,M2,'#3a261c')}J.kb(0,l,0,.4,.05,.1,claro(TR,.75));teja(f,g,-.05,l+.05,.8,top+.03,-1,top+.95)}}

  /* el piso, las bolas y Colón */
  const PZ=s.plaza,raya=(x0,z0,x1,z1,w)=>{const l=Math.hypot(x1-x0,z1-z0),ux=(x1-x0)/l,uz=(z1-z0)/l;let a=-1;for(let t=0;t<=l+.6;t+=.6){const x=x0+ux*t,z=z0+uz*t,d=t<=l&&PZ&&dentro(PZ,x,z)&&!solidAt(x,z);if(d&&a<0)a=t;if((!d||t>l)&&a>=0){const b=t-.6;if(b-a>1.5)for(let q=a;q<b;q+=8){const m=Math.min(b,q+8),A=[x0+ux*q,z0+uz*q],B=[x0+ux*m,z0+uz*m];flatPoly(ccw([A[0]-uz*w,A[1]+ux*w,B[0]-uz*w,B[1]+ux*w,B[0]+uz*w,B[1]-ux*w,A[0]+uz*w,A[1]-ux*w].map(v=>Math.round(v*100)/100)),'paint',.085,4,colObj('#b9a88c'))}a=-1}}};
  if(PZ){for(const o of [12,24,36,48])raya(...fP(e,-20,o),...fP(e,L+20,o),.28);for(let q=2;q<L;q+=12.4)raya(...fP(e,q,3),...fP(e,q,75),.28)}
  for(let q=ADU.s0;q<L-1;q+=1.25){const a=fP(e,q,2.4),b=fP(e,Math.min(L-1,q+.95),2.4),c=fP(e,Math.min(L-1,q+.95),3.9),d=fP(e,q,3.9);if(solidAt(...a)||solidAt(...c))continue;flatPoly(ccw([...a,...b,...c,...d].map(v=>Math.round(v*100)/100)),'paint',.09,4,colObj('#a39a8a'))}
  let bo=0;for(let q=1.5;q<L-1;q+=1.9){const [x,z]=fP(e,q,4.35);if(solidAt(x,z)||PZ&&!dentro(PZ,x,z))continue;const y=ground(x,z);geoInto('plain',new THREE.SphereGeometry(.25,10,8),colObj('#a09a8c'),place(x,y+.27,z));bo++}
  {const x=-138.5,z=32,y=ground(x,z)+.06,yw=Math.atan2(e.nx,e.nz)+PI,MB='#dcd8ce',M3='#c8c3b6',ca=Math.cos(yw),sa=Math.sin(yw),base=place(x,y,z,0,yw,0),m=(g,c,lx,ly,lz,rx,rz,sc)=>geoInto('plainLit',g,colObj(c),base.clone().multiply(place(lx,ly,lz,rx||0,0,rz||0,...(sc||[1,1,1])))),oct=(R,R1,h,yy,c)=>{const g=new THREE.CylinderGeometry(R1/Math.cos(PI/8),R/Math.cos(PI/8),h,8);g.rotateY(PI/8);m(g,c||MB,0,yy+h/2,0)};
    oct(2.3,2.3,.22,0,M3);oct(1.95,1.95,.22,.22);oct(1.7,1.45,.35,.44,M3);oct(1.3,1.22,1.9,.79);oct(1.45,1.45,.18,2.69,M3);oct(1.15,1.02,1.5,2.87);oct(1.3,1.3,.2,4.37,M3);m(new THREE.CylinderGeometry(.5,.62,.9,16),MB,0,5.02,0);m(new THREE.CylinderGeometry(.85,.55,.35,16),M3,0,5.62,0);
    for(let i=0;i<4;i++){const a=i*PI/2+PI/4;const g=new THREE.CylinderGeometry(.24,.24,.5,14);g.rotateZ(PI/2);g.translate(0,0,1.24);g.rotateY(a);m(g,MB,0,4.05,0);const h=new THREE.CylinderGeometry(.16,.16,.46,12);h.rotateZ(PI/2);h.translate(0,0,1.2);h.rotateY(a);m(h,M3,0,3.1,0);const pr=new THREE.ConeGeometry(.16,.6,8);pr.rotateX(PI/2);pr.translate(0,0,1);pr.rotateY(a);m(pr,MB,0,5.6,0);
      const w=new THREE.TorusGeometry(.3,.07,6,16);w.translate(0,0,1.24);w.rotateY(i*PI/2);m(w,M3,0,1.9,0);const t=new THREE.TorusGeometry(.22,.05,6,14);t.translate(0,0,1.08);t.rotateY(i*PI/2);m(t,M3,0,3.6,0)}
    const Y=5.8,S=(a,b,c)=>new THREE.SphereGeometry(1,14,10).scale(a,b,c),tb=(r0,r1,a,b)=>{const A=new THREE.Vector3(...a),D=new THREE.Vector3(...b),d=D.clone().sub(A),g=new THREE.CylinderGeometry(r0,r1,d.length(),9),M=new THREE.Matrix4().compose(A.add(D).multiplyScalar(.5),new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.clone().normalize()),new THREE.Vector3(1,1,1));g.applyMatrix4(M);m(g,MB,0,Y,0)};
    // Colón de pie, con capa, señalando; a su lado, sentada, la mujer indígena con túnica
    m(S(.8,.12,.62),M3,0,Y,0);for(const k of [-1,1]){tb(.075,.11,[.22+k*.13,.95,0],[.22+k*.15,.1,.03]);m(S(.09,.06,.17),MB,.22+k*.15,Y+.06,.09)}m(new THREE.CylinderGeometry(.24,.31,.5,12),MB,.22,Y+1.1,0);m(new THREE.CylinderGeometry(.27,.23,.55,12),MB,.22,Y+1.55,0,0,0,[1,1,.75]);m(S(.31,.12,.2),MB,.22,Y+1.82,0);m(new THREE.CylinderGeometry(.075,.09,.16,8),MB,.22,Y+1.95,0);m(S(.14,.18,.155),MB,.22,Y+2.13,.02);m(S(.165,.15,.16),MB,.22,Y+2.19,-.04);
    {const g=new THREE.CylinderGeometry(.3,.5,1.7,14,1,true,PI/2,PI);m(g,MB,.22,Y+1,-.06,0,0,[1,1,.8])}tb(.065,.08,[.5,1.78,0],[.72,1.5,.2]);tb(.05,.062,[.72,1.5,.2],[.95,1.72,.45]);tb(.065,.08,[-.06,1.78,0],[-.2,1.4,.12]);tb(.05,.062,[-.2,1.4,.12],[-.3,1.12,.25]);
    m(S(.26,.2,.3),MB,-.42,Y+.32,.12);m(new THREE.CylinderGeometry(.16,.24,.55,12),MB,-.42,Y+.68,.05);m(S(.19,.08,.13),MB,-.42,Y+.94,.05);m(S(.11,.14,.12),MB,-.42,Y+1.15,.08);m(S(.125,.12,.12),MB,-.42,Y+1.2,.04);tb(.09,.12,[-.42,.35,.2],[-.45,.3,.55]);tb(.06,.09,[-.45,.3,.55],[-.45,-.1,.6]);for(const k of [-1,1])tb(.045,.055,[-.42+k*.18,.92,.05],[-.42+k*.2,.5,.28]);
    const t=ctex(256,160,(g,w,h)=>{g.fillStyle='#d3cfc4';g.fillRect(0,0,w,h);g.fillStyle='#6d675a';g.textAlign='center';g.font='700 34px Georgia,serif';['A','CRISTÓBAL','COLÓN'].forEach((q,i)=>g.fillText(q,w/2,46+i*42,w-24))}),q=[x+sa*1.27,z+ca*1.27];signAt(t,q[0],y+1.05,q[1],yw,.95,.6);addSolidPoly(rectPts(x,z,4.2,4.2,yw));for(const a of [.7,3.9])XGLOW.push([x+Math.sin(a)*3,y+.4,z+Math.cos(a)*3,0xffd08a,.3])}
  for(const [x,z] of [[-146,19.5],[-128,19],[-117,20.5]])if(!solidAt(x,z)&&H.roadClear(x,z,.4))XPALMS.push([x,z]);
  for(let i=0;i<5;i++){const [x,z]=fP(e,14+i*7.5,-1.7);if(i%2)LATER.push(()=>stayAt(i>2?'tourist':'local',x,z,e.yaw+(i%3-1)*.6,'hips'))}
  const l=H.LM.find(l=>l.name==='Plaza de la Aduana');H.icon('star',...fP(e,30,2),s.n);window.__aduana={gy,L,e:[e.lx,e.lz,e.yaw],bolas:bo,destino:l&&solidAt(l.mx,l.mz)}}

const M={bovedas,catedral,claver,coches,inquisicion,cafe,aduana,india:indiaPlaza,teatro,getsemani:(H,s)=>window.GETSEMANI&&GETSEMANI.construir(H,s),pegasos:(H,s)=>MUELLE.pegasos(H,s),camellon:(H,s)=>CAMELLON.construir(H,s),convenciones:(H,s,P)=>MUELLE.convenciones(Object.assign({kit},H),s,P)};
return{ventas,sillares,india,alto,franja,recorte,preparar,construir:(H,s,P)=>M[s.m](H,s,P)}})();
