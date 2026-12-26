/* Cinemática de inicio: logo de DV STUDIOS y luego pantallas de carga con ilustraciones de Cartagena (la Torre del Reloj, el Castillo
   de San Felipe, una palenquera, una calle de Getsemaní, la chiva rumbera y Bocagrande de noche) y el nombre del juego.
   Se carga antes que la ciudad: las ilustraciones se pintan aquí una vez y todo lo que se mueve es animación CSS de opacidad y
   transformación, que el navegador sigue mostrando aunque esté ocupado armando la ciudad. Cuando la ciudad está lista, index.html
   pone la clase «ready» en #start y aparece el botón Jugar. */
(function(){
const W=1280,H=720,TAU=Math.PI*2;
let seed=7;const R=()=>(seed=(seed*16807)%2147483647)/2147483647;
const mk=()=>{const c=document.createElement('canvas');c.width=W;c.height=H;return[c,c.getContext('2d')]};
const lin=(g,x0,y0,x1,y1,st)=>{const q=g.createLinearGradient(x0,y0,x1,y1);st.forEach(([o,c])=>q.addColorStop(o,c));return q};
const rad=(g,x,y,r0,r1,st)=>{const q=g.createRadialGradient(x,y,r0,x,y,r1);st.forEach(([o,c])=>q.addColorStop(o,c));return q};
const rect=(g,x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
const poly=(g,pts,c)=>{g.fillStyle=c;g.beginPath();g.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1]);g.closePath();g.fill()};
const circ=(g,x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,TAU);g.fill()};
const ell=(g,x,y,rx,ry,c,rot)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,rx,ry,rot||0,0,TAU);g.fill()};
function sky(g,st,h){g.fillStyle=lin(g,0,0,0,h||H,st);g.fillRect(0,0,W,h||H)}
function sun(g,x,y,r,core,glow){g.fillStyle=rad(g,x,y,r*.2,r*3.2,[[0,glow],[1,'rgba(0,0,0,0)']]);g.fillRect(0,0,W,H);circ(g,x,y,r,core)}
function cloud(g,x,y,s,c){g.fillStyle=c;g.beginPath();[[0,0,1],[.9,-.35,.8],[1.8,0,.95],[.9,.2,.9],[-.8,.15,.7],[2.6,.2,.6]].forEach(([a,b,r])=>{g.moveTo(x+a*s*40+r*s*40,y+b*s*40);g.arc(x+a*s*40,y+b*s*40,r*s*40,0,TAU)});g.fill()}
// palmera: tronco curvo por segmentos y hojas en arco
function palm(g,x,y,h,lean,c,frond){g.strokeStyle=c;g.lineCap='round';const tx=x+lean,ty=y-h;
  for(let i=0;i<12;i++){const t0=i/12,t1=(i+1)/12;const px=(t)=>x+lean*t*t,py=(t)=>y-h*t;g.lineWidth=h*.06*(1-t0*.45);g.beginPath();g.moveTo(px(t0),py(t0));g.lineTo(px(t1),py(t1));g.stroke()}
  g.fillStyle=frond||c;for(let k=0;k<9;k++){const a=-Math.PI/2+(k-4)*.42+(k%2?.08:-.05),L=h*(.42+(k%3)*.07),ex=tx+Math.cos(a)*L,ey=ty+Math.sin(a)*L*.55+L*.38*Math.abs(Math.cos(a));
    const nx=-Math.sin(a),ny=Math.cos(a),mx=(tx+ex)/2,my=Math.min(ty,ey)-L*.25;g.beginPath();g.moveTo(tx,ty);g.quadraticCurveTo(mx+nx*L*.16,my+ny*L*.16,ex,ey);g.quadraticCurveTo(mx-nx*L*.04,my-ny*L*.04+L*.08,tx,ty);g.fill()}
  circ(g,tx,ty,h*.035,c)}
function stars(g,n,h){for(let i=0;i<n;i++){g.fillStyle='rgba(255,255,240,'+(.3+R()*.7)+')';const s=R()<.08?2.2:1.2;g.fillRect(R()*W,R()*h,s,s)}}
// textura de pintura: grano fino y un poco de viñeta
function finish(g){for(let i=0;i<9000;i++){const v=R()<.5?255:0;g.fillStyle='rgba('+v+','+v+','+v+','+(R()*.05)+')';g.fillRect(R()*W,R()*H,2,2)}
  g.fillStyle=rad(g,W/2,H/2,H*.35,W*.75,[[0,'rgba(0,0,0,0)'],[1,'rgba(0,0,0,.45)']]);g.fillRect(0,0,W,H)}

/* 1. La Torre del Reloj al atardecer */
function torre(g){sky(g,[[0,'#2b1846'],[.38,'#a8386a'],[.62,'#f0864a'],[.78,'#ffd27a'],[1,'#ffd27a']]);sun(g,880,470,95,'#fff1b8','rgba(255,214,120,.55)');
  cloud(g,120,150,1.1,'rgba(255,170,150,.35)');cloud(g,980,110,.9,'rgba(255,170,150,.3)');
  // murallas
  const wy=480;rect(g,0,wy,W,170,'#c79a5e');for(let x=-10;x<W;x+=46)rect(g,x,wy-26,28,28,'#c79a5e');rect(g,0,wy,W,10,'#e5bd7f');
  g.strokeStyle='rgba(90,55,25,.25)';g.lineWidth=2;for(let y=wy+28;y<650;y+=26){g.beginPath();for(let x=(y/26%2)*30;x<W;x+=60){g.moveTo(x,y);g.lineTo(x+52,y)}g.stroke()}
  // la torre
  const cx=640,body='#f4cf78',lite='#fff0c4',shade='#c9963f',dark='#3a2014';
  rect(g,cx-170,300,340,350,body);rect(g,cx+90,300,80,350,shade);rect(g,cx-180,290,360,16,lite);rect(g,cx-180,640,360,12,lite);
  [[cx-105,62],[cx,82],[cx+105,62]].forEach(([x,w],i)=>{const top=i===1?400:440;g.fillStyle=dark;g.beginPath();g.moveTo(x-w/2,650);g.lineTo(x-w/2,top);g.arc(x,top,w/2,Math.PI,0);g.lineTo(x+w/2,650);g.fill();rect(g,x-6,top-w/2-12,12,14,lite)});
  rect(g,cx-120,190,240,105,body);rect(g,cx+60,190,60,105,shade);rect(g,cx-130,182,260,12,lite);rect(g,cx-128,292,256,8,lite);
  circ(g,cx,243,40,'#fbf4e2');g.strokeStyle=dark;g.lineWidth=4;g.beginPath();g.arc(cx,243,40,0,TAU);g.stroke();
  for(let k=0;k<12;k++){const a=k/12*TAU;g.beginPath();g.moveTo(cx+Math.cos(a)*32,243+Math.sin(a)*32);g.lineTo(cx+Math.cos(a)*37,243+Math.sin(a)*37);g.stroke()}
  g.lineWidth=5;g.beginPath();g.moveTo(cx,243);g.lineTo(cx,214);g.moveTo(cx,243);g.lineTo(cx+20,252);g.stroke();
  rect(g,cx-70,110,140,72,body);rect(g,cx+35,110,35,72,shade);rect(g,cx-78,104,156,10,lite);
  [cx-35,cx+10].forEach(x=>{g.fillStyle=dark;g.beginPath();g.moveTo(x,182);g.lineTo(x,138);g.arc(x+12,138,12,Math.PI,0);g.lineTo(x+24,182);g.fill()});
  g.fillStyle=body;g.beginPath();g.moveTo(cx-60,104);g.quadraticCurveTo(cx,30,cx+60,104);g.fill();g.fillStyle=shade;g.beginPath();g.moveTo(cx+10,48);g.quadraticCurveTo(cx+48,70,cx+60,104);g.lineTo(cx+20,104);g.fill();
  rect(g,cx-3,8,6,46,dark);rect(g,cx-14,22,28,5,dark);
  // plaza, coche de caballos y palmeras en contraluz
  g.fillStyle=lin(g,0,650,0,H,[[0,'#4a2433'],[1,'#1c0f1c']]);g.fillRect(0,650,W,70);
  const sil='#1d0e1d';ell(g,1010,662,20,20,sil);ell(g,1100,662,20,20,sil);rect(g,990,600,130,48,sil);poly(g,[995,600,1010,570,1090,570,1110,600],sil);
  rect(g,1125,618,70,10,sil);ell(g,1205,606,42,20,sil);rect(g,1170,618,8,46,sil);rect(g,1228,618,8,46,sil);poly(g,[1230,596,1262,560,1272,566,1246,606],sil);ell(g,1268,560,14,9,sil,-.5);
  [[300,640],[340,640],[860,640]].forEach(([x,y],i)=>{circ(g,x,y-58,9,sil);poly(g,[x-12,y-48,x+12,y-48,x+9,y,x-9,y],sil)});
  palm(g,80,700,430,60,'#25122a');palm(g,1240,700,360,-50,'#25122a');finish(g)}

/* 2. El Castillo de San Felipe de Barajas */
function castillo(g){sky(g,[[0,'#2f8fcf'],[.55,'#92d0ee'],[.8,'#fde7b4'],[1,'#fde7b4']]);sun(g,1080,130,48,'#fffbe6','rgba(255,250,210,.5)');
  cloud(g,150,120,1.2,'rgba(255,255,255,.9)');cloud(g,700,80,.8,'rgba(255,255,255,.8)');cloud(g,420,200,.6,'rgba(255,255,255,.7)');
  // el cerro
  g.fillStyle='#6d8f45';g.beginPath();g.moveTo(80,640);g.bezierCurveTo(260,420,420,300,640,280);g.bezierCurveTo(880,300,1040,430,1220,640);g.fill();
  // terrazas del castillo: muros inclinados de piedra
  const st='#cfae7c',face='#a9865a',top='#e7cc9b';
  [[230,1050,560,470],[330,950,470,390],[430,850,390,322],[520,760,322,276]].forEach(([x0,x1,yb,yt])=>{const k=(yb-yt)*.32;poly(g,[x0,yb,x0+k,yt,x1-k,yt,x1,yb],st);poly(g,[x1-k-60,yt,x1-k,yt,x1,yb,x1-60,yb],face);rect(g,x0+k-4,yt-8,x1-x0-2*k+8,10,top);
    g.strokeStyle='rgba(90,60,30,.25)';g.lineWidth=2;for(let y=yt+18;y<yb;y+=18){g.beginPath();g.moveTo(x0+k*(yb-y)/(yb-yt),y);g.lineTo(x1-k*(yb-y)/(yb-yt),y);g.stroke()}
    [x0+k,x1-k].forEach(x=>{rect(g,x-11,yt-36,22,30,top);g.fillStyle=face;g.beginPath();g.arc(x,yt-36,12,Math.PI,0);g.fill();rect(g,x-3,yt-26,6,10,'#4a3420')})});
  // bandera de Colombia
  rect(g,636,150,6,128,'#3b3b3b');const fw=(y,c,h)=>{g.fillStyle=c;g.beginPath();g.moveTo(642,y);for(let x=0;x<=110;x+=10)g.lineTo(642+x,y+Math.sin(x/22)*7);for(let x=110;x>=0;x-=10)g.lineTo(642+x,y+h+Math.sin(x/22)*7);g.fill()};
  fw(152,'#fcd116',30);fw(182,'#003893',15);fw(197,'#ce1126',15);
  // la ciudad al pie y palmeras
  for(let x=0;x<W;x+=58){const h=30+R()*60;rect(g,x,640-h,52,h+10,['#f2efe6','#f0c35a','#e98a5c','#7fc6d8'][Math.floor(R()*4)]);rect(g,x,640-h,52,6,'#b4532c')}
  rect(g,0,648,W,72,'#5c6670');g.fillStyle='#e8e2cf';for(let x=0;x<W;x+=80)g.fillRect(x,682,44,5);
  palm(g,60,720,400,40,'#3e3424','#2f5a22');palm(g,1200,720,440,-60,'#3e3424','#2f5a22');finish(g)}

/* 3. Palenquera con su ponchera de frutas */
function palenquera(g){g.fillStyle='#ffb51c';g.fillRect(0,0,W,H);const cx=640,cy=300;
  for(let k=0;k<24;k++){const a0=k/24*TAU,a1=(k+.5)/24*TAU;poly(g,[cx,cy,cx+Math.cos(a0)*1500,cy+Math.sin(a0)*1500,cx+Math.cos(a1)*1500,cy+Math.sin(a1)*1500],'#ffd146')}
  g.fillStyle=rad(g,cx,cy,40,520,[[0,'rgba(255,250,220,.75)'],[1,'rgba(255,250,220,0)']]);g.fillRect(0,0,W,H);
  // falda con los colores de la bandera, blusa con vuelos
  g.fillStyle='#fcd116';g.beginPath();g.moveTo(cx-90,430);g.bezierCurveTo(cx-170,560,cx-260,680,cx-300,H);g.lineTo(cx+300,H);g.bezierCurveTo(cx+260,680,cx+170,560,cx+90,430);g.fill();
  [[600,'#003893'],[655,'#ce1126'],[700,'#003893']].forEach(([y,c])=>{g.fillStyle=c;g.beginPath();g.moveTo(cx-300+(H-y)*.25,y);g.quadraticCurveTo(cx,y+24,cx+300-(H-y)*.25,y);g.lineTo(cx+300-(H-y-20)*.25,y+20);g.quadraticCurveTo(cx,y+44,cx-300+(H-y-20)*.25,y+20);g.fill()});
  const skin='#7a4428',skin2='#5c311c';
  g.fillStyle='#d6243a';g.beginPath();g.moveTo(cx-95,330);g.quadraticCurveTo(cx,315,cx+95,330);g.lineTo(cx+90,440);g.quadraticCurveTo(cx,452,cx-90,440);g.fill();
  for(let i=0;i<9;i++){circ(g,cx-88+i*22,332,13,'#fff8ec')}
  // brazos arriba sosteniendo la ponchera
  g.strokeStyle=skin;g.lineCap='round';g.lineWidth=30;g.beginPath();g.moveTo(cx-92,340);g.quadraticCurveTo(cx-170,270,cx-120,190);g.stroke();g.beginPath();g.moveTo(cx+92,340);g.quadraticCurveTo(cx+170,270,cx+120,190);g.stroke();
  circ(g,cx-118,186,17,skin2);circ(g,cx+118,186,17,skin2);
  rect(g,cx-17,278,34,40,skin2);ell(g,cx,250,40,46,skin);
  // pañoleta y aretes
  g.fillStyle='#ce1126';g.beginPath();g.ellipse(cx,226,46,30,0,Math.PI,0);g.fill();g.fillStyle='#fff';for(let i=0;i<6;i++)circ(g,cx-34+i*14,214+(i%2)*8,4,'#fff');
  circ(g,cx-41,268,7,'#f7c948');circ(g,cx+41,268,7,'#f7c948');
  // ponchera y frutas
  ell(g,cx,182,150,26,'#c9ccd0');g.fillStyle=lin(g,0,160,0,210,[[0,'#f4f6f8'],[1,'#9aa1a8']]);g.beginPath();g.ellipse(cx,178,150,26,0,0,Math.PI);g.fill();
  const fr=[[-110,150,26,'#ff7a1a'],[-70,138,30,'#ffb11a'],[-20,128,32,'#e8442e'],[35,132,30,'#7bbf3a'],[85,142,28,'#ff9a2e'],[120,155,22,'#f4d03f'],[-40,100,26,'#9b2d5a'],[20,96,28,'#ffcf2e'],[70,108,24,'#e8442e'],[-90,118,20,'#5aa832']];
  fr.forEach(([x,y,r,c])=>{circ(g,cx+x,y,r,c);circ(g,cx+x-r*.35,y-r*.35,r*.3,'rgba(255,255,255,.35)')});
  g.strokeStyle='#f6d33c';g.lineWidth=18;g.beginPath();g.arc(cx+10,40,70,.55,1.25);g.stroke();
  for(let i=0;i<6;i++){g.fillStyle='#2f8a2a';g.beginPath();g.moveTo(cx-10+i*4,82);g.quadraticCurveTo(cx-40+i*16,40,cx-30+i*14,20);g.quadraticCurveTo(cx-20+i*12,50,cx-4+i*4,82);g.fill()}
  finish(g)}

/* 4. Una calle de Getsemaní: fachadas de colores, balcones de madera y buganvilias */
function calle(g){sky(g,[[0,'#3a98d6'],[1,'#a9dcf2']],200);
  const cols=['#f2c14e','#3d8fd1','#e4572e','#79c4a2'],wd='#6b3f1f',wl='#8a5a33';
  for(let b=0;b<4;b++){const x=b*320,top=90+(b%2)*40;rect(g,x,top,320,520-top+90,cols[b]);rect(g,x,top,320,18,'#b4532c');rect(g,x,top+18,320,8,'rgba(0,0,0,.15)');rect(g,x+316,top,4,600,'rgba(0,0,0,.12)');
    // planta baja: portón y ventana con reja
    rect(g,x+40,430,90,180,wd);rect(g,x+48,438,74,172,wl);rect(g,x+84,438,2,172,wd);
    rect(g,x+180,450,100,110,'#2c2218');g.strokeStyle='#1a1410';g.lineWidth=4;for(let k=0;k<6;k++){g.beginPath();g.moveTo(x+188+k*17,450);g.lineTo(x+188+k*17,560);g.stroke()}rect(g,x+172,560,116,10,'#e9e2d0');
    // segundo piso: puertas y balcón corrido con techo de teja
    for(let k=0;k<2;k++){rect(g,x+50+k*130,top+80,80,150,'#2c2218');rect(g,x+56+k*130,top+86,32,138,wl);rect(g,x+92+k*130,top+86,32,138,wl)}
    rect(g,x+20,top+50,280,18,'#b4532c');rect(g,x+20,top+225,280,14,wd);rect(g,x+20,top+165,280,8,wd);g.strokeStyle=wd;g.lineWidth=5;for(let k=0;k<=20;k++){g.beginPath();g.moveTo(x+24+k*13.6,top+170);g.lineTo(x+24+k*13.6,top+226);g.stroke()}
    rect(g,x+26,top+68,8,160,wd);rect(g,x+286,top+68,8,160,wd);
    // buganvilias que cuelgan del balcón
    if(b!==1){const bx=x+(b%2?40:190);for(let i=0;i<70;i++){const t=R(),px=bx+R()*120,py=top+60+t*t*260;circ(g,px,py,6+R()*7,R()<.25?'#3f8a32':R()<.5?'#d61f84':'#ef4fa6')}}}
  // calle empedrada y andén
  rect(g,0,610,W,14,'#e9e2d0');rect(g,0,624,W,6,'#b9b0a0');g.fillStyle='#8c7a64';g.fillRect(0,630,W,90);
  for(let y=636;y<H;y+=16)for(let x=(y/16%2)*14;x<W;x+=28)ell(g,x,y,12,6,['#a3907a','#9a8670','#b09c84'][Math.floor(R()*3)]);
  // un taxi
  const tx=760,ty=600;rect(g,tx,ty-52,320,46,'#f2c01e');poly(g,[tx+70,ty-52,tx+110,ty-100,tx+230,ty-100,tx+270,ty-52],'#f2c01e');poly(g,[tx+86,ty-56,tx+116,ty-92,tx+166,ty-92,tx+166,ty-56],'#3c5a6b');poly(g,[tx+176,ty-56,tx+176,ty-92,tx+224,ty-92,tx+254,ty-56],'#3c5a6b');
  rect(g,tx+140,ty-114,60,14,'#fff8e1');g.fillStyle='#17130f';g.font='bold 13px Arial';g.textAlign='center';g.fillText('TAXI',tx+170,ty-102);rect(g,tx,ty-30,320,6,'#17130f');
  [[tx+70],[tx+250]].forEach(([x])=>{circ(g,x,ty-6,30,'#17130f');circ(g,x,ty-6,13,'#b9bcc0')});rect(g,tx+306,ty-48,14,12,'#fff4c0');finish(g)}

/* 5. La chiva rumbera por la avenida del mar */
function chiva(g){sky(g,[[0,'#45a6dc'],[1,'#c9ecf7']],430);cloud(g,200,110,1,'rgba(255,255,255,.9)');cloud(g,900,150,1.3,'rgba(255,255,255,.85)');
  g.fillStyle=lin(g,0,430,0,520,[[0,'#2bb3c0'],[1,'#7fe0d8']]);g.fillRect(0,430,W,90);g.strokeStyle='rgba(255,255,255,.7)';g.lineWidth=3;for(let i=0;i<30;i++){const x=R()*W,y=440+R()*70;g.beginPath();g.moveTo(x,y);g.lineTo(x+30+R()*40,y);g.stroke()}
  rect(g,0,520,W,40,'#f1dca8');rect(g,0,560,W,160,'#5e6770');g.fillStyle='#f3ecd8';for(let x=0;x<W;x+=90)g.fillRect(x,640,50,6);
  palm(g,90,560,330,30,'#4a3a26','#2f6b26');palm(g,1190,560,300,-30,'#4a3a26','#2f6b26');
  // la chiva de lado
  const x0=230,x1=1050,yb=600;const stripes=['#e4572e','#f6c026','#2e9a4c','#1f6fbf','#e4572e'];
  rect(g,x0,yb-70,x1-x0-150,40,'#2b2b2b');
  rect(g,x0,yb-290,x1-x0-150,220,'#f6c026');stripes.forEach((c,i)=>rect(g,x0,yb-290+i*12,x1-x0-150,8,c));
  for(let k=0;k<6;k++){const wx=x0+20+k*108;rect(g,wx,yb-210,88,90,'#2a1d14');circ(g,wx+44,yb-178,16,['#7a4428','#c98a5a','#5c311c'][k%3]);rect(g,wx+28,yb-160,32,40,['#ce1126','#1f9aa6','#f0b429','#ffffff','#2e9a4c','#e4572e'][k]);rect(g,wx-6,yb-214,6,98,'#7a3f1a')}
  for(let k=0;k<26;k++){poly(g,[x0+k*26,yb-112,x0+k*26+13,yb-96,x0+k*26+26,yb-112],k%2?'#e4572e':'#1f6fbf')}rect(g,x0,yb-96,x1-x0-150,26,'#2e9a4c');
  // capó, parachoques y techo con equipaje
  poly(g,[x1-150,yb-250,x1-60,yb-210,x1-20,yb-150,x1-10,yb-70,x1-150,yb-70],'#e4572e');rect(g,x1-14,yb-120,18,46,'#c9ccd0');circ(g,x1-30,yb-140,14,'#fff4c0');rect(g,x1-150,yb-74,160,12,'#c9ccd0');
  rect(g,x0-10,yb-306,x1-x0-130,16,'#7a3f1a');g.fillStyle='#f6c026';g.font='900 30px Arial';g.textAlign='center';
  rect(g,x0+170,yb-350,340,40,'#1f6fbf');g.fillText('CHIVA RUMBERA',x0+340,yb-319);
  [[x0+40,'#e4572e',60,36],[x0+130,'#2e9a4c',70,30],[x0+560,'#f6c026',56,34],[x0+620,'#8e44ad',44,26]].forEach(([x,c,w,h])=>rect(g,x,yb-306-h,w,h,c));
  [[x0+100],[x0+420],[x1-120]].forEach(([x])=>{circ(g,x,yb-26,42,'#1b1b1b');circ(g,x,yb-26,18,'#e4572e');circ(g,x,yb-26,6,'#f6c026')});finish(g)}

/* 6. Bocagrande de noche */
function boca(g){sky(g,[[0,'#070b24'],[.45,'#24195a'],[.68,'#6a2f6e'],[.72,'#6a2f6e']],500);stars(g,220,330);sun(g,1040,140,40,'#fff6dc','rgba(210,200,255,.35)');
  const base=470;let x=60;const towers=[];while(x<1220){const w=50+R()*70,h=120+R()*260;towers.push([x,w,h]);x+=w+6+R()*14}
  towers.forEach(([x,w,h])=>{rect(g,x,base-h,w,h,'#161a38');rect(g,x+w-10,base-h,10,h,'#10132a');for(let y=base-h+10;y<base-8;y+=14)for(let wx=x+6;wx<x+w-12;wx+=12)if(R()<.45){g.fillStyle=R()<.8?'rgba(255,214,120,.9)':'rgba(170,220,255,.85)';g.fillRect(wx,y,6,7)}
    if(R()<.4)circ(g,x+w/2,base-h-4,3,'#ff3b30')});
  g.fillStyle=lin(g,0,base,0,640,[[0,'#1d1a4a'],[1,'#070b24']]);g.fillRect(0,base,W,170);
  towers.forEach(([x,w,h])=>{for(let k=0;k<10;k++){g.fillStyle='rgba(255,200,110,'+(.08+R()*.18)+')';g.fillRect(x+R()*w,base+6+k*14+R()*6,10+R()*w*.6,3)}});
  for(let k=0;k<40;k++){g.fillStyle='rgba(230,225,255,'+(.15+R()*.3)+')';g.fillRect(1000+(R()-.5)*90,base+8+R()*150,6+R()*30,2)}
  g.fillStyle=lin(g,0,640,0,H,[[0,'#1b1424'],[1,'#07050b']]);g.fillRect(0,640,W,80);
  palm(g,70,720,420,70,'#05040a');palm(g,1210,720,380,-60,'#05040a');palm(g,1120,720,300,-20,'#05040a');finish(g)}

const SCENES=[[torre,'La Torre del Reloj · Centro Histórico','-2%','1%'],[castillo,'Castillo de San Felipe de Barajas','2%','-1%'],[palenquera,'Palenqueras y sus frutas','0%','2%'],
  [calle,'Calles de Getsemaní','-2%','-1%'],[chiva,'La chiva rumbera','2%','1%'],[boca,'Bocagrande de noche','-1%','-2%']];
const host=document.querySelector('#load .slides');if(!host)return;
SCENES.forEach(([fn,cap,kx,ky],i)=>{const [c,g]=mk();try{fn(g)}catch(e){console.error(e)}const d=document.createElement('div');d.className='slide';d.style.setProperty('--i',i);d.style.setProperty('--kx',kx);d.style.setProperty('--ky',ky);
  d.appendChild(c);const p=document.createElement('div');p.className='cap';p.textContent=cap;d.appendChild(p);host.appendChild(d)});
// los scripts de la ciudad (unos 8 MB) se cargan cuando la intro ya está en pantalla: mientras el navegador los arma, la animación sigue
window.__boot=function(srcs){const start=()=>requestAnimationFrame(()=>requestAnimationFrame(()=>setTimeout(()=>{let last=null;
    srcs.forEach(src=>{const sc=document.createElement('script');sc.src=src;sc.async=false;sc.onerror=()=>{const l=document.querySelector('#load .lbl');if(l)l.textContent='NO SE PUDO CARGAR '+src.split('?')[0].toUpperCase()+' · REVISA TU CONEXIÓN Y RECARGA'};document.body.appendChild(sc);last=sc});
    if(last)last.addEventListener('load',()=>{if(window.__loadCity)window.__loadCity()})},60)));
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start()};
// el logo se quita del todo cuando ya pasó (por si el navegador estuvo ocupado y no lo alcanzó a esconder)
setTimeout(()=>{const s=document.getElementById('start');if(s)s.classList.add('past')},5200);
// tocar o hacer clic durante el logo lo salta
const st=document.getElementById('start');const skip=()=>{if(st)st.classList.add('skip')};
const studio=document.getElementById('studio');if(studio)studio.addEventListener('pointerdown',skip);
window.addEventListener('keydown',function k(e){if(e.code==='Space'||e.code==='Enter'||e.code==='Escape'){skip();window.removeEventListener('keydown',k)}});
})();
