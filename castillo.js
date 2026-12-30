/* Castillo de San Felipe: la subida a pie. El castillo lo levanta castle() en index.html con su forma real; aquí están los caminos que unen sus
   terrazas (la rampa de la entrada, la puerta, las rampas y la escalera del caballero), la altura del piso en cada punto para poder caminarlo, los
   muros que no dejan caerse, los cañones y la gente. El trazado de las rampas de adentro es aproximado */
window.CASTILLO=(function(){
const PI=Math.PI,H1=8,H2=22,H3=27,H4=34,H5=39.5;
// caminos: de A a B, con la altura en cada punta, medio ancho W, tramo plano extra después de B (e1), nivel del que arrancan sus muros (base),
// tapa al comienzo (cap) y llano: sus barandas sobran donde ya hay terraza
const C=[
  {A:[989.4,34.6],B:[1012.2,38.2],yA:0,yB:H1-.3,W:3.2,e1:0,dib:0},
  {A:[1011.6,38.1],B:[1016.4,37.6],yA:H1-.3,yB:H1,W:1.45,e1:0,base:2,llano:'F',puerta:1},
  {A:[1016.3,38.8],B:[1017.2,23],yA:H1,yB:H1,W:1.6,e1:0,base:2,llano:'F',cap:1},
  {A:[1041,8],B:[1041,-62],yA:H1,yB:H2,W:2,e1:1.6,base:H1-.5},
  {A:[1038.6,-64.2],B:[1061,-66.5],yA:H2,yB:H2,W:2.2,e1:0,base:H1-.5,llano:'R2',cap:1},
  {A:[1067.2,47],B:[1067.2,22],yA:H2,yB:H3,W:1.6,e1:1.4,base:H2-.5},
  {A:[1065.2,20],B:[1075,20],yA:H3,yB:H3,W:1.7,e1:0,base:H2-.5,llano:'SU',cap:1},
  {A:[1077,30.5],B:[1077,-4],yA:H3,yB:H4,W:1.5,e1:2.6,base:H2-.5},
  {A:[1078.1,-9.2],B:[1078.1,-15.6],yA:H4,yB:H5,W:.8,e1:0,dib:0,fino:1},
  {A:[1077,-16.6],B:[1082.6,-16.6],yA:H5,yB:H5,W:.95,e1:0,dib:0,llano:'CB',cap:1,fino:1}];
for(const c of C){c.L=Math.hypot(c.B[0]-c.A[0],c.B[1]-c.A[1]);c.u=[(c.B[0]-c.A[0])/c.L,(c.B[1]-c.A[1])/c.L]}
const NIV=[],IN={};   // terrazas de arriba hacia abajo: {p, y}; IN: contorno por dentro del pretil
const dentro=(p,x,z)=>{let c=false;for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)if((p[i+1]>z)!==(p[j+1]>z)&&x<(p[j]-p[i])*(z-p[i+1])/(p[j+1]-p[i+1])+p[i])c=!c;return c};
// ¿(x,z) está en el camino c, con m metros de más a los lados? devuelve la distancia recorrida, o -1
const en=(c,x,z,m)=>{const dx=x-c.A[0],dz=z-c.A[1],t=dx*c.u[0]+dz*c.u[1];return t>=-.3&&t<=c.L+c.e1&&Math.abs(dz*c.u[0]-dx*c.u[1])<=c.W+(m||0)?Math.max(0,t):-1};
let listo=false;
function alto(x,z){if(!listo||x<985||x>1205||z<-185||z>142)return null;for(const c of C){const t=en(c,x,z,.15);if(t>=0)return c.yA+(c.yB-c.yA)*Math.min(1,t/c.L)}for(const n of NIV)if(dentro(n.p,x,z))return n.y;return null}
const hueco=(x,z)=>C.some(c=>en(c,x,z,.1)>=0);
// terraza: contorno de abajo (p) y contorno por dentro del pretil (q); lo de en medio es macizo, menos donde pasa un camino
function terraza(n,p,q,y,solido){NIV.push({n,p,y});IN[n]=q;NIV.sort((a,b)=>b.y-a.y);const m=p.length/2;
  for(let i=0;i<m;i++){const j=(i+1)%m,P=t=>[p[i*2]+(p[j*2]-p[i*2])*t,p[i*2+1]+(p[j*2+1]-p[i*2+1])*t],Q=t=>[q[i*2]+(q[j*2]-q[i*2])*t,q[i*2+1]+(q[j*2+1]-q[i*2+1])*t],L=Math.hypot(p[j*2]-p[i*2],p[j*2+1]-p[i*2+1]);
    // por tramos de 3 m; los que quedan cerca de un camino se parten en pedazos chicos, a lo largo y a lo hondo, y solo se quitan los que lo tocan
    const N=Math.max(1,Math.ceil(L/3)),M=(t,v)=>{const a=P(t),b=Q(t);return[a[0]+(b[0]-a[0])*v,a[1]+(b[1]-a[1])*v]},cerca=(x,z)=>C.some(c=>en(c,x,z,2.6)>=0);
    for(let s=0;s<N;s++){const t0=s/N,t1=(s+1)/N;if(![0,.5,1].some(t=>[0,.5,1].some(v=>cerca(...M(t0+(t1-t0)*t,v))))){solido([...M(t0,0),...M(t1,0),...M(t1,1),...M(t0,1)]);continue}
      const k=Math.ceil((t1-t0)*L/.25),h=Math.max(2,Math.ceil(Math.hypot(Q(t0)[0]-P(t0)[0],Q(t0)[1]-P(t0)[1])/.5));for(let a=0;a<k;a++)for(let b=0;b<h;b++){const u0=t0+(t1-t0)*a/k,u1=t0+(t1-t0)*(a+1)/k;if(!hueco(...M((u0+u1)/2,(b+.5)/h)))solido([...M(u0,b/h),...M(u1,b/h),...M(u1,(b+1)/h),...M(u0,(b+1)/h)])}}}}

function construir(H){const {THREE,geoInto,place,colObj,addSolidPoly,ground,hash,garita}=H;C[0].yA=ground(...C[0].A)+.12;
  const PAR=colObj('#e2d8c4').multiplyScalar(1.15),FLO=colObj('#d3c7b0'),SIDE=colObj('#c9bca4').multiplyScalar(1.3),FE=colObj('#24221f'),MA=colObj('#5a3d24'),caja=(w,h,d,col,x,y,z,yaw,rx,mk)=>{const g=new THREE.BoxGeometry(w,h,d);if(rx)g.rotateX(rx);geoInto(mk||'coralS',g,col,place(x,y,z,0,yaw,0))},rp=(x,z,w,d,yaw)=>{const c=Math.cos(yaw),s=Math.sin(yaw);return[[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]].flatMap(([a,b])=>[x+c*a+s*b,z-s*a+c*b])};
  C.forEach((c,i)=>{const n=[-c.u[1],c.u[0]],yaw=Math.atan2(c.u[0],c.u[1]),at=(t,o)=>[c.A[0]+c.u[0]*t+n[0]*o,c.A[1]+c.u[1]*t+n[1]*o],Y=t=>c.yA+(c.yB-c.yA)*Math.min(1,Math.max(0,t)/c.L),LT=c.L+c.e1;
    // macizo y piso de ladrillo
    if(c.dib!==0){const pr=(pts,o0,o1,mk,col)=>{const s=new THREE.Shape();pts.forEach((p,k)=>k?s.lineTo(...p):s.moveTo(...p));s.closePath();const g=new THREE.ExtrudeGeometry(s,{depth:o1-o0,bevelEnabled:false}),u=g.attributes.uv.array;for(let k=0;k<u.length;k++)u[k]*=.25;g.translate(0,0,o0);
        const m=new THREE.Matrix4().set(c.u[0],0,n[0],c.A[0],0,1,0,0,c.u[1],0,n[1],c.A[1],0,0,0,1);geoInto(mk,g,col,m)};const b=c.base,w=c.W+.45;
      pr([[-.3,b],[LT,b],[LT,c.yB-.06],[c.L,c.yB-.06],[0,c.yA-.06],[-.3,c.yA-.06]],-w,w,'stone',SIDE);pr([[-.3,c.yA-.06],[0,c.yA-.06],[c.L,c.yB-.06],[LT,c.yB-.06],[LT,c.yB+.03],[c.L,c.yB+.03],[0,c.yA+.03],[-.3,c.yA+.03]],-c.W,c.W,'coralS',FLO);
      if(c.yB-c.yA>1)for(let t=1.5;t<c.L;t+=2.4){const p=at(t,0);caja(c.W*2,.05,.16,colObj('#a3634e'),p[0],Y(t)+.04,p[1],yaw,-Math.atan2(c.yB-c.yA,c.L),'stone')}}
    // barandas de piedra por tramos de 1 m, sin tapar los otros caminos ni las terrazas
    const paso=c.fino?.4:1,g=c.fino?.12:.4;for(const s of [-1,1])for(let t=i===0?.9:0;t<LT-.05;t+=paso){const l=Math.min(paso,LT-t),p=at(t+l/2,s*(c.W+g/2+.03));if(C.some((d,k)=>k!==i&&en(d,p[0],p[1],-.05)>=0))continue;if(c.llano&&IN[c.llano]&&dentro(IN[c.llano],p[0],p[1]))continue;
      const ex=c.fino||c.llano||i===0?0:.5,p2=at(t+l/2,s*(c.W+(g+ex)/2+.03));addSolidPoly(rp(p2[0],p2[1],g+ex,l+.04,yaw));if(c.dib===0||c.puerta)continue;const in0=-Math.atan2(Y(t+l)-Y(t),l);caja(.42,1,l+.12,PAR,p[0],Y(t+l/2)+.47,p[1],yaw,in0);caja(.54,.12,l+.12,colObj('#e4dbc6'),p[0],Y(t+l/2)+1.02,p[1],yaw,in0)}
    if(c.cap){const p=at(-.55,0);addSolidPoly(rp(p[0],p[1],c.W*2+1,.45,yaw));if(c.dib!==0&&!c.puerta){caja(c.W*2+.9,1,.42,PAR,p[0],c.yA+.47,p[1],yaw);caja(c.W*2+1,.12,.54,colObj('#e4dbc6'),p[0],c.yA+1.02,p[1],yaw)}}});
  // la puerta: arco de piedra abierto, con su remate, la reja recogida y el letrero
  {const c=C[1],yaw=Math.atan2(c.u[0],c.u[1]),x=c.A[0]+c.u[0]*1.5,z=c.A[1]+c.u[1]*1.5,y=H1-.4,r=1.5,s=new THREE.Shape();s.moveTo(-4.6,0);s.lineTo(-r,0);s.lineTo(-r,2.5);s.absarc(0,2.5,r,PI,0,true);s.lineTo(r,0);s.lineTo(4.6,0);s.lineTo(4.6,5);s.lineTo(-4.6,5);s.closePath();const g=new THREE.ExtrudeGeometry(s,{depth:2.6,bevelEnabled:false,curveSegments:10}),u=g.attributes.uv.array;for(let k=0;k<u.length;k++)u[k]*=.25;g.translate(0,0,-1.3);geoInto('coral',g,PAR,place(x,y,z,0,yaw,0));
    const pz=(w,h,d,Y,o)=>caja(w,h,d,colObj('#e8dfca'),x+Math.sin(yaw)*(o||0),y+Y,z+Math.cos(yaw)*(o||0),yaw);pz(9.7,.35,3.1,5.1);pz(3.4,1,2.2,5.7);pz(3.8,.25,2.5,6.3);for(const o of [-1.32,1.32])for(let k=0;k<11;k++){const a=k/10*PI;const lx=Math.cos(a)*(r+.18),ly=2.5+Math.sin(a)*(r+.18);geoInto('coral',new THREE.BoxGeometry(.42,.42,.16),colObj('#eee6d2'),place(x+Math.cos(yaw)*lx+Math.sin(yaw)*o,y+ly,z-Math.sin(yaw)*lx+Math.cos(yaw)*o,0,yaw,a))}
    for(const k of [-1,1])addSolidPoly(rp(x+Math.cos(yaw)*k*3.1,z-Math.sin(yaw)*k*3.1,3,2.6,yaw));H.techo(x,z,Math.cos(yaw),-Math.sin(yaw),1.5,1.4,y+2.5,1.5);
    H.letrero(x-Math.sin(yaw)*1.42,y+4.35,z-Math.cos(yaw)*1.42,yaw+PI)}
  // rincón en cuña entre el pretil de la terraza del sur y la rampa del caballero
  addSolidPoly([1072.6,8,1075.4,6.5,1075.4,13.2,1074.2,13.2]);
  // ranura entre la segunda rampa y el muro de la terraza del sur
  addSolidPoly([1068.5,22.3,1070.9,22.3,1071.6,47.4,1068.5,47.4]);
  // bolardos de la entrada: pasa la gente, no los carros
  {const c=C[0],n=[-c.u[1],c.u[0]];for(const o of [-2.6,-.9,.9,2.6])addSolidPoly(rp(c.A[0]-c.u[0]*.9+n[0]*o,c.A[1]-c.u[1]*.9+n[1]*o,.3,.3,0));for(const s of [-1,1])addSolidPoly(rp(c.A[0]+n[0]*s*3.9,c.A[1]+n[1]*s*3.9,1.5,1.5,Math.atan2(c.u[0],c.u[1])))}
  // cañones de hierro en sus cureñas, detrás de los pretiles y apuntando hacia afuera
  listo=true;let nc=0;const libre=(x,z,r)=>[[0,0],[r,0],[-r,0],[0,r],[0,-r]].every(([a,b])=>!H.solidAt(x+a,z+b)&&!C.some(c=>en(c,x+a,z+b,.6)>=0));
  for(const [k,sep,min] of [['R2',10.5,11],['SU',9.5,9],['AL',7.5,7]]){const p=IN[k],y=NIV.find(n=>n.n===k).y,m=p.length/2;for(let i=0;i<m;i++){const j=(i+1)%m,dx=p[j*2]-p[i*2],dz=p[j*2+1]-p[i*2+1],L=Math.hypot(dx,dz);if(L<min)continue;const nn=Math.max(1,Math.floor(L/sep)),ox=dz/L,oz=-dx/L;
      for(let s=0;s<nn;s++){const t=(s+.5)/nn,x=p[i*2]+dx*t-ox*1.5,z=p[i*2+1]+dz*t-oz*1.5,a=Math.atan2(ox,oz);if(!libre(x,z,1.2)||[2.5,3.5,4.6].some(r=>[-.8,.8].some(g=>{const X=x-ox*r+oz*g,Z=z-oz*r-ox*g;return H.solidAt(X,Z)||alto(X,Z)!==y}))||alto(x,z)!==y||NIV.some(v=>v.y>y&&dentro(v.p,x+ox*3,z+oz*3)))continue;const q=(g,c,lx,ly,lz,rx,rz)=>geoInto('plain',g,c,place(x+Math.cos(a)*lx+Math.sin(a)*lz,y+ly,z-Math.sin(a)*lx+Math.cos(a)*lz,rx||0,a,rz||0));
        q(new THREE.CylinderGeometry(.15,.25,2.7,10),FE,0,.95,.55,PI/2);q(new THREE.CylinderGeometry(.21,.21,.16,10),FE,0,.95,1.86,PI/2);q(new THREE.SphereGeometry(.14,8,6),FE,0,.95,-.9);for(const e of [-1,1]){q(new THREE.BoxGeometry(.15,.5,1.9),MA,e*.33,.55,-.1);for(const w of [-.7,.55])q(new THREE.CylinderGeometry(.27,.27,.13,10),colObj('#4a2f1c'),e*.47,.27,w,0,PI/2)}addSolidPoly(rp(x,z,1.2,2.2,a));nc++}}}
  window.__castillo={canones:nc,caminos:C.map(c=>[c.A,c.B,c.yA,c.yB]),niveles:NIV.map(n=>[n.n,n.y])}}
// visitantes en cada terraza (después, cuando ya se puede poner gente)
const GENTE=[['tourist',1024,2,1],['local',1030,-20,2],['tourist',1057,-40,-1.6],['tourist',1060,15,-1.6],['tourist',1062,62,2.6],['police',1074,27,0],['tourist',1096,28,.6],['tourist',1070,-50,-1.6],['tourist',1073,-52,-1.8],['local',1084,-30,1.6],['tourist',1083.5,-12,-1.6]];
function gente(stayAt,solidAt){for(const [k,x,z,a] of GENTE)if(!solidAt(x,z)&&alto(x,z)!==null)stayAt(k,x,z,a,k==='tourist'?'hips':'')}
return{alto,hueco,terraza,construir,gente,C,H5}})();
