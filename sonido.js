/* Cartagena Libre — sonido ambiente por zonas, todo generado en vivo con Web Audio (sin archivos de audio).
   Lo que se oye depende de dónde estás, la hora y el clima:
   - el mar Caribe que revienta en Bocagrande, Marbella, Crespo y La Boquilla, y el chapoteo de la bahía y la Ciénaga;
   - el tráfico de verdad: el retumbo de los carros y buses que tienes cerca, cada moto que pasa (con su cambio de tono
     al acercarse y alejarse), los pitos (más en los trancones), el «pi-pi» de los mototaxis que te ofrecen carrera,
     la chiva con su pito musical y los cascos de los coches de caballos;
   - el gentío y los pregones («¡aguacate!», «¡agua fría!», «¡cocadas!», el voceador de la buseta) en Bazurto, la playa,
     el Centro y los barrios;
   - los picós de champeta en los barrios populares (de noche y los fines de semana) y la música de los bares y discotecas
     abiertos (también adentro); de lejos solo llega el bajo;
   - las campanas: la Torre del Reloj da la hora y las iglesias tocan el Ángelus (6, 12 y 18) y a misa los domingos;
   - las maríamulatas, los bichofué, los loros, las tortolitas, los gallos al amanecer, las chicharras del mediodía,
     los grillos, las ranas y los perros de noche; el viento en La Popa y los truenos de los aguaceros.
   Adentro de un local o de un carro cerrado, lo de afuera se oye apagado. */
window.SONIDO=function(C){
'use strict';
const TAU=Math.PI*2,clamp=(v,a,b)=>v<a?a:v>b?b:v,rr=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.floor(Math.random()*a.length)];
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const att=(d,ref)=>1/(1+(d/ref)*(d/ref)),attL=(d,ref)=>1/(1+d/ref),lpD=(d,k)=>500+17000*Math.exp(-d/k);
function hash(a,b,c){let h=Math.imul(a|0,374761393)^Math.imul(b|0,668265263)^Math.imul((c|0)+977,-2048144789);h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296}
// volumen de cada capa (todo se suma en el bus del ambiente)
const K={sea:.4,roar:.2,bay:.22,rum:.45,hum:.045,moto:.14,horn:.16,bab:1,bed:.1,preg:.7,mus:.6,bell:.25,bird:.22,night:.45,wind:.09,thunder:.7,room:.06,hoof:.18};
const VOLS=[1,.6,.3,0];let volI=0;try{volI=clamp(+localStorage.getItem('cl_amb_vol')||0,0,3)}catch(e){}
const MOTO=new Set(['moto','mototaxi','police','motocarro']);
const HEAVY={bus:2.4,busart:2.8,camion:2.4,buseta:1.8,chiva:2,camioneta:1.2,car:1,taxi:1,police:.5,moto:.45,mototaxi:.45,motocarro:.55,bici:0,coche:.1};
// estilo de las zonas del área detallada (en el juego todas cuentan como «centro» para la gente en la calle)
const INNER={'Centro Histórico':'centro','San Diego':'centro','Getsemaní':'centro','La Matuna':'avenida','Manga':'medio','Bocagrande':'alto','El Laguito':'alto','Castillogrande':'alto','Pie de la Popa':'medio','El Cabrero':'medio',
  'Torices':'popular','Chambacú':'popular','Cerro de La Popa':'popular','Pie del Cerro':'popular','Marbella':'playa','Lo Amador':'popular','Bazurto':'popular','El Bosque':'popular','Alto Bosque':'popular'};
// (los barrios de OpenStreetMap del área detallada, como Barrio Chino o el Espinal, no traen estilo: se toman como de clase media)
const styleOf=(zone,x,z)=>{if(C.inCentro(x,z))return'centro';if(INNER[zone])return INNER[zone];const s=C.zoneStyle(zone);return s==='centro'?'medio':s};
const CLOSED=new Set(['car','taxi','camioneta','buseta','bus','busart','camion']);
let AC=null,G=null,failed=false;

/* ---------- piezas de Web Audio ---------- */
const gain=v=>{const g=AC.createGain();g.gain.value=v===undefined?1:v;return g};
const filt=(type,f,q)=>{const b=AC.createBiquadFilter();b.type=type;b.frequency.value=f;if(q!==undefined)b.Q.value=q;return b};
const panner=p=>{if(AC.createStereoPanner){const s=AC.createStereoPanner();s.pan.value=p||0;return s}const g=gain(1);const fake={value:0,setValueAtTime(){},setTargetAtTime(){},linearRampToValueAtTime(){}};g.pan=fake;return g};
const chain=(...n)=>{for(let i=0;i<n.length-1;i++)n[i].connect(n[i+1]);return n[0]};
const to=(p,v,tc)=>p.setTargetAtTime(v,AC.currentTime,tc||.3);
function noiseBuf(sec,kind){const n=Math.floor(AC.sampleRate*sec),b=AC.createBuffer(1,n,AC.sampleRate),d=b.getChannelData(0);let l=0,b0=0,b1=0,b2=0;
  for(let i=0;i<n;i++){const w=Math.random()*2-1;if(kind==='brown'){l=(l+.02*w)/1.02;d[i]=l*3.5}else if(kind==='pink'){b0=.99765*b0+w*.099046;b1=.963*b1+w*.2965164;b2=.57*b2+w*1.0526913;d[i]=(b0+b1+b2+w*.1848)*.11}else d[i]=w}
  // el final empalma con el principio: el lazo no hace clic
  const j=d[n-1]-d[0];for(let i=0;i<n;i++)d[i]-=j*i/(n-1);return b}
let WHITE,BROWN,PINK;
const loop=buf=>{const s=AC.createBufferSource();s.buffer=buf;s.loop=true;s.start(0,Math.random()*buf.duration);return s};
// un sonido suelto: volumen, paneo y filtro de distancia, hacia el bus de afuera (o el que se diga)
function spot(vol,pn,lp,dst){const g=gain(Math.max(0,vol)),f=filt('lowpass',lp||18000,.5),p=panner(pn||0);chain(g,f,p,dst||G.bus);return{i:g,f,p}}
const sp=(vol,pn,lp,dst)=>spot(vol,pn,lp,dst).i;
function tn(dst,type,f,t,dur,vol,o){o=o||{};vol=Math.max(vol,.0002);const s=AC.createOscillator();s.type=type;s.frequency.setValueAtTime(f,t);if(o.to)s.frequency.exponentialRampToValueAtTime(o.to,t+(o.tt||dur));
  const g=AC.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+(o.a||.006));if(o.hold)g.gain.setValueAtTime(vol,t+o.hold);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  s.connect(g);g.connect(dst);s.start(t);s.stop(t+dur+.03)}
function nz(dst,t,dur,vol,type,f,q){const s=AC.createBufferSource();s.buffer=WHITE;const b=filt(type,f,q);const g=AC.createGain();g.gain.setValueAtTime(Math.max(vol,.0002),t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  chain(s,b,g,dst);s.start(t,Math.random()*2);s.stop(t+dur+.03)}
function fm(dst,t,dur,fc,fmHz,dev,vol){const c=AC.createOscillator(),m=AC.createOscillator(),mg=gain(dev),g=AC.createGain();c.frequency.value=fc;m.frequency.value=fmHz;m.connect(mg);mg.connect(c.frequency);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+dur);c.connect(g);g.connect(dst);c.start(t);m.start(t);c.stop(t+dur+.02);m.stop(t+dur+.02)}
// una sílaba de voz: diente de sierra por tres formantes de la vocal
const FORM={a:[730,1090,2440],e:[530,1840,2480],i:[300,2250,3000],o:[570,840,2410],u:[320,870,2240]};
function voz(dst,t,f0,v,dur,vol,o){o=o||{};const s=AC.createOscillator();s.type='sawtooth';s.frequency.setValueAtTime(f0,t);if(o.to)s.frequency.linearRampToValueAtTime(o.to,t+dur*.9);
  if(o.vib){const l=AC.createOscillator(),lg=gain(f0*.025);l.frequency.value=o.vib;l.connect(lg);lg.connect(s.frequency);l.start(t+dur*.25);l.stop(t+dur+.05)}
  const k=o.k||(f0>170?1.15:1),F=FORM[v]||FORM.a,m=gain(1);
  for(let i=0;i<3;i++){const b=filt('bandpass',F[i]*k,F[i]*k/[90,110,160][i]);const gg=gain([2.2,2,1.4][i]);chain(s,b,gg,m)}
  const g=gain(0);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+(o.a||.025));g.gain.setValueAtTime(vol,t+dur*.72);g.gain.linearRampToValueAtTime(0,t+dur);
  chain(m,g,dst);s.start(t);s.stop(t+dur+.05)}

/* ---------- la mezcla ---------- */
function init(){if(G)return true;if(failed)return false;AC=C.getAC();if(!AC)return false;
  try{WHITE=noiseBuf(3,'white');BROWN=noiseBuf(4,'brown');PINK=noiseBuf(3,'pink');
    const out=gain(0);out.connect(AC.destination);                          // volumen del ambiente y silencio
    const muf=filt('lowpass',18000,.5),outd=gain(1),bus=gain(1);chain(bus,outd,muf,out);   // lo de afuera (se apaga adentro)
    const inn=gain(1);inn.connect(out);                                     // lo de adentro, sin filtrar
    const dual=()=>{const i=gain(1),o=gain(1),n=gain(0);i.connect(o);o.connect(bus);i.connect(n);n.connect(inn);return{i,o,n}};
    // mar Caribe: olas que suben y revientan, y el rumor de fondo
    const sea={lp:filt('lowpass',500,.3),env:gain(.2),lvl:gain(0),p:panner(),rl:gain(0),next:0};
    chain(loop(WHITE),sea.lp,sea.env,sea.lvl,sea.p,bus);chain(loop(BROWN),filt('lowpass',320,.4),sea.rl,sea.p);
    // bahía y ciénaga: chapoteo contra la orilla
    const bay={bp:filt('bandpass',650,1.1),env:gain(.3),lvl:gain(0),p:panner(),next:0};chain(loop(WHITE),bay.bp,bay.env,bay.lvl,bay.p,bus);
    // tráfico: retumbo de los vehículos cercanos y rumor lejano de la ciudad
    const rum={lp:filt('lowpass',240,.5),lvl:gain(0),p:panner()};chain(loop(BROWN),rum.lp,rum.lvl,rum.p,bus);
    const hum={lvl:gain(0)};chain(loop(BROWN),filt('lowpass',420,.4),hum.lvl,bus);
    // motos que pasan: tres voces de motor que siguen a las motos más cercanas
    const motos=[0,1,2].map(()=>{const o1=AC.createOscillator(),o2=AC.createOscillator(),wob=AC.createOscillator(),wg=gain(1.5),m=gain(1),bp=filt('bandpass',900,.8),lp=filt('lowpass',3000,.5),g=gain(0),p=panner();
      o1.type='sawtooth';o2.type='square';o1.frequency.value=30;o2.frequency.value=15;wob.frequency.value=rr(6,11);wob.connect(wg);wg.connect(o1.frequency);
      const g2=gain(.35);o1.connect(m);o2.connect(g2);g2.connect(m);chain(m,bp,lp,g,p,bus);o1.start();o2.start();wob.start();return{o1,o2,lp,g,p,v:null}});
    // gentío: murmullo de fondo y las voces de los que hablan cerca
    const bed={lvl:gain(0)};chain(loop(PINK),filt('bandpass',700,.7),bed.lvl,bus);
    const bab=dual(),babF=filt('lowpass',2600,.5),babG=gain(K.bab);chain(babF,babG,bab.i);
    // viento en las alturas y la costa
    const wind={bp:filt('bandpass',600,.8),env:gain(.5),lvl:gain(0),next:0};chain(loop(WHITE),wind.bp,wind.env,wind.lvl,bus);
    // tono de interior: aire acondicionado y nevera
    const room={lvl:gain(0)};chain(loop(BROWN),filt('lowpass',230,.5),room.lvl,inn);{const o=AC.createOscillator();o.frequency.value=120;const g=gain(.08);chain(o,g,room.lvl);o.start()}
    // música de picós, bares y discotecas (el sintetizador de la radio): el bajo llega lejos, los agudos no
    const mus={inp:gain(1),shelf:filt('lowshelf',140),lp:filt('lowpass',8000,.5),g:gain(0),p:panner(),d:dual(),cur:null,style:null,step:0,bar:0,next:0};
    chain(mus.inp,mus.shelf,mus.lp,mus.g,mus.p,mus.d.i);
    G={out,muf,outd,bus,inn,sea,bay,rum,hum,motos,bed,bab,babF,babG,wind,room,mus};
    PARKS=C.icons.filter(m=>m.k==='park');CHURCHES=C.icons.filter(m=>m.k==='church');BEACHES=C.icons.filter(m=>m.k==='beach');
    MARKET=C.icons.find(m=>m.k==='market'&&/bazurto/i.test(m.name||''))||null;
    BARS=(C.EX.SHOPS||[]).filter(s=>s.type==='bar'||s.type==='discoteca');
    return true}catch(e){console.error('sonido',e);failed=true;G=null;return false}}
let PARKS=[],CHURCHES=[],BEACHES=[],MARKET=null,BARS=[];

/* ---------- dónde está el que oye ---------- */
let LX=0,LZ=0,FX=0,FZ=-1,INSIDE=false;const _v=C.THREE?new C.THREE.Vector3():null;
const panOf=(x,z)=>{if(INSIDE)return 0;const dx=x-LX,dz=z-LZ,d=Math.hypot(dx,dz)||1;return clamp((dx*-FZ+dz*FX)/d*.85,-.85,.85)};
const panDir=(dx,dz)=>{const d=Math.hypot(dx,dz);if(INSIDE||d<1e-3)return 0;return clamp((dx*-FZ+dz*FX)/d*.85,-.85,.85)};
const L={sea:0,bay:0,traffic:0,hum:0,crowd:0,market:0,music:0,musicSrc:'',green:0,wind:0,night:0,zone:'',style:''};   // para depurar

// agua alrededor: qué tan cerca está el mar abierto, la bahía o la ciénaga, y hacia dónde
const DIRS=[];for(let k=0;k<12;k++){const a=k/12*TAU;DIRS.push([Math.sin(a),Math.cos(a)])}const RADII=[10,25,45,75,115,170,250,340,450];
function water(){const r={sea:1e9,bay:1e9,cie:1e9,sx:0,sz:0,bx:0,bz:0};
  if(C.isWater(LX,LZ)){const n=C.waterName(LX,LZ);if(n==='Mar Caribe')r.sea=0;else if(n==='Ciénaga de la Virgen')r.cie=0;else r.bay=0}
  for(const [dx,dz] of DIRS)for(const R of RADII){const x=LX+dx*R,z=LZ+dz*R;if(!C.isWater(x,z))continue;const n=C.waterName(x,z),w=1/(1+R/30);
    if(n==='Mar Caribe'){if(R<r.sea)r.sea=R;r.sx+=dx*w;r.sz+=dz*w}else{if(n==='Ciénaga de la Virgen'){if(R<r.cie)r.cie=R}else if(R<r.bay)r.bay=R;r.bx+=dx*w;r.bz+=dz*w}break}
  return r}

/* ---------- tráfico ---------- */
let TR={near:[],jam:0,n:0};
function traffic(){let rum=0,rx=0,rz=0,jam=0,n=0;const near=[],motos=[],P=C.player;
  for(const v of C.vehicles){if(v===P.car||v.off)continue;const dx=v.x-LX,dz=v.z-LZ;if(dx>170||dx<-170||dz>170||dz<-170)continue;const d=Math.hypot(dx,dz);if(d>170)continue;
    const s=Math.abs(v.speed||0),ty=v.type;if(MOTO.has(ty)&&d<75)motos.push({v,d,dx,dz});
    const w=(HEAVY[ty]===undefined?1:HEAVY[ty])*(.25+.75*Math.min(1,s/12))*att(d,22);rum+=w;rx+=dx/(d+1)*w;rz+=dz/(d+1)*w;
    if(d<95){n++;if(s<.8)jam++;near.push({v,d,dx,dz})}}
  if(P.ride&&MOTO.has(P.ride.type))motos.unshift({v:P.ride,d:1.2,dx:0,dz:0,own:true});
  motos.sort((a,b)=>a.d-b.d);TR={near,jam:n?jam/n:0,n,motos};return{rum:1-Math.exp(-rum*1.1),pan:panDir(rx,rz)}}
function motoVoices(){const used=new Set(),ms=TR.motos.slice(0,3);
  for(const V of G.motos){const m=V.v&&ms.find(o=>o.v===V.v);if(m)used.add(m.v);else V.v=null}
  for(const V of G.motos)if(!V.v){const m=ms.find(o=>!used.has(o.v));if(m){V.v=m.v;used.add(m.v)}}
  for(const V of G.motos){const m=V.v&&ms.find(o=>o.v===V.v);if(!m){to(V.g.gain,0,.25);continue}const v=m.v,s=Math.abs(v.speed||0);
    const gear=Math.min(4,Math.floor(s/5.5)),frac=(s-gear*5.5)/5.5;let f=s<.5?24:32+frac*44+gear*6;
    if(!m.own&&m.d>1){const vx=Math.sin(v.yaw)*(v.speed||0),vz=Math.cos(v.yaw)*(v.speed||0),vr=clamp(-(vx*m.dx+vz*m.dz)/m.d,-40,40);f*=343/(343-vr)}   // Doppler
    to(V.o1.frequency,f,.12);to(V.o2.frequency,f*.5,.12);to(V.lp.frequency,m.own?2600:lpD(m.d,28),.2);to(V.p.pan,m.own?0:panDir(m.dx,m.dz),.15);
    to(V.g.gain,K.moto*(m.own?.6:att(m.d,9))*(s<.5?.25:1),.2)}}
// pitos: cada tipo de vehículo suena distinto
function pito(v,d,dx,dz,kind){const dst=sp(K.horn*att(d,25),panDir(dx,dz),lpD(d,90)),t=AC.currentTime+.03,ty=v.type;
  if(kind==='ofrece'||MOTO.has(ty)){const f=rr(620,780),n=kind==='ofrece'?2:1+(Math.random()<.5?1:0);for(let i=0;i<n;i++)tn(dst,'square',f,t+i*.17,.12,.18,{hold:.08});return}
  if(ty==='chiva'){const b=rr(300,360);[0,4,7,12,7,12].forEach((s,i)=>tn(dst,'sawtooth',b*Math.pow(2,s/12),t+i*.15,.16,.16,{hold:.11}));return}
  if(ty==='bus'||ty==='busart'||ty==='camion'||ty==='buseta'){const du=rr(.45,.9);for(const f of [220,277,330])tn(dst,'sawtooth',f*rr(.97,1.03),t,du,.12,{hold:du-.08});return}
  const n=1+Math.floor(Math.random()*3);for(let i=0;i<n;i++){const du=i===n-1?rr(.25,.5):.14;tn(dst,'square',415,t+i*.22,du,.12,{hold:du-.05});tn(dst,'square',520,t+i*.22,du,.1,{hold:du-.05})}}
let hornT=0;
function horns(dtT,onFoot,night){const now=AC.currentTime;if(!TR.n||now<hornT)return;
  // en los trancones pitan más; de noche, menos
  if(Math.random()<dtT*(.03+.35*TR.jam)*Math.min(6,TR.n)*(night>.5?.35:1)){const o=pick(TR.near);if(o.v.type!=='bici'&&o.v.type!=='coche'){pito(o.v,o.d,o.dx,o.dz);hornT=now+rr(.4,1.5);return}}
  // el mototaxi (o el taxi) que pasa despacio al lado te ofrece la carrera
  if(onFoot){const o=TR.near.find(o=>o.d<24&&(o.v.type==='mototaxi'||o.v.type==='taxi')&&Math.abs(o.v.speed||0)>.5&&!(o.v.pax&&o.v.pax.length));
    if(o&&Math.random()<dtT*.3){pito(o.v,o.d,o.dx,o.dz,o.v.type==='mototaxi'?'ofrece':'');hornT=now+rr(1.5,3)}}}
// cascos de los coches de caballos del Centro
function hooves(){const now=AC.currentTime;for(const o of TR.near){const v=o.v;if(v.type!=='coche'||o.d>45)continue;const s=Math.abs(v.speed||0);if(s<.4)continue;
  if(!v._clop||v._clop<now)v._clop=now+.05;if(v._clop>now+.3)continue;const dst=sp(K.hoof*att(o.d,10),panDir(o.dx,o.dz),lpD(o.d,40)),gap=clamp(1.1/(s/2.2),.28,.7);
  for(let i=0;i<4;i++){const t=v._clop+i*gap/4+(i%2?.03:0);tn(dst,'sine',rr(620,760),t,.05,.5,{to:rr(330,400)});nz(dst,t,.03,.25,'bandpass',rr(1500,2200),2)}v._clop+=gap}}

/* ---------- gentío y pregones ---------- */
const SPK=[];
function babble(crowd){const now=AC.currentTime,want=Math.round(clamp(crowd,0,1)*7);
  while(SPK.length<want)SPK.push({f0:Math.random()<.5?rr(95,140):rr(175,240),pn:rr(-.8,.8),vol:rr(.3,1),next:now+rr(0,1.5)});if(SPK.length>want)SPK.length=want;
  for(const s of SPK){if(s.next>now+1)continue;let t=Math.max(s.next,now+.02);
    if(Math.random()<.04){for(let i=0;i<4;i++){voz(G.babF,t,s.f0*1.35*(1-i*.05),'a',.09,.13*s.vol,{a:.01});t+=.14}}   // risa: ja ja ja
    else{const n=2+Math.floor(Math.random()*7);for(let i=0;i<n;i++){const du=rr(.07,.17)*(i===n-1?1.8:1),f=s.f0*(1-.12*i/n)*(1+rr(-.06,.1));voz(G.babF,t,f,pick('aeiouaeo'),du,.13*s.vol,{to:f*rr(.92,1.06),a:.015});t+=du+rr(.01,.05)}}
    s.next=t+rr(.3,2.2);if(Math.random()<.15){s.pn=rr(-.8,.8);s.vol=rr(.3,1)}}}
// [vocal, semitonos, duración]: la melodía del pregón (la voz es sintetizada, se oye el canto, no las palabras)
const PREG={
  agua:[['a',0,.13],['u',2,.1],['a',2,.26],['a',0,.13],['u',2,.1],['a',2,.22],['i',5,.16],['a',0,.6]],     // ¡agua, agua fría!
  aguacate:[['a',0,.12],['u',2,.1],['a',4,.14],['a',4,.14],['e',0,.65]],                                   // ¡aguacateee!
  bolis:[['o',4,.2],['i',0,.32],['o',4,.2],['i',0,.5]],                                                   // ¡bolis, bolis!
  cocadas:[['o',0,.12],['o',2,.12],['a',5,.2],['a',0,.62]],                                               // ¡cocadas!
  alegria:[['a',0,.12],['e',2,.12],['i',4,.18],['i',4,.14],['a',0,.6]],                                   // ¡alegría! (la palenquera)
  cerveza:[['e',0,.12],['e',3,.2],['a',0,.4],['i',3,.14],['a',0,.5]],                                     // ¡cerveza fría!
  masajes:[['a',0,.12],['a',4,.22],['e',0,.5]],                                                           // ¡masajes!
  minutos:[['i',0,.12],['u',3,.22],['o',0,.3],['a',0,.12],['o',3,.12],['e',3,.12],['o',0,.4]],           // ¡minutos a doscientos!
  pescado:[['e',0,.12],['a',4,.24],['o',0,.5]],                                                           // ¡pescado!
  platano:[['a',4,.26],['a',2,.12],['o',0,.5]],                                                           // ¡plátano!
  voceador:[['e',4,.12],['o',4,.28],['a',0,.14],['u',2,.12],['o',4,.28],['o',0,.12],['a',4,.12],['e',0,.4]],// ¡Centro, Bazurto, Bocagrande!
};
const PSET={market:['aguacate','platano','pescado','agua','minutos','bolis'],beach:['cocadas','cerveza','masajes','agua','bolis'],centro:['alegria','cocadas','agua','minutos'],barrio:['aguacate','bolis','platano','agua'],bus:['voceador']};
let pregT=0;
function pregon(kind,d,pn){const ph=PREG[pick(PSET[kind])],woman=Math.random()<.4,f0=rr(150,195)*(woman?1.5:1);const dst=sp(K.preg*att(d,18),pn,lpD(d,60));let t=AC.currentTime+.05;
  for(const [v,st,du] of ph){const f=f0*Math.pow(2,st/12),D=du*1.15,long=D>.38;voz(dst,t,f,v,D,.16,{vib:long?5.5:0,to:long?f*.94:0});t+=D+.015}pregT=AC.currentTime+(t-AC.currentTime)+rr(1.5,4)}

/* ---------- música ---------- */
const CELL=260,PICO=new Map();
function picoAt(i,j){const k=i*100003+j;let p=PICO.get(k);if(p!==undefined)return p;p=null;
  if(hash(i,j,7)<.32){const x=(i+.2+.6*hash(i,j,8))*CELL,z=(j+.2+.6*hash(i,j,9))*CELL;
    if(!C.isWater(x,z)&&styleOf(C.zoneName(x,z),x,z)==='popular'){const s=hash(i,j,10);p={i,j,x,z,kind:'pico',style:s<.68?'champeta':s<.85?'dembow':'salsa',vol:.6,ref:60,shelf:9,from:16+Math.floor(hash(i,j,11)*4),to:1+Math.floor(hash(i,j,12)*3)}}}
  PICO.set(k,p);return p}
// los picós suenan casi todos los viernes, sábados y domingos; entre semana, algunos
function picoOn(p,h){const wd=new Date().getDay(),fin=wd===5||wd===6||wd===0,day=Math.floor(Date.now()/864e5);if(!fin&&hash(p.i,p.j,day)>.45)return false;
  return h>=p.from||h<p.to||(fin&&h>=11&&hash(p.i,p.j,13)<.3)}
function barMus(s){if(!s._mus){const h=hash(s.name?s.name.length*131+s.name.charCodeAt(0):1,Math.round(s.x),Math.round(s.z)),disco=s.type==='discoteca';
  s._mus={kind:s.type,name:s.name,style:disco?['champeta','dembow','salsa'][Math.floor(h*3)]:['salsa','vallenato','champeta','salsa'][Math.floor(h*4)],vol:disco?.45:.3,ref:disco?26:16,shelf:disco?6:3}}return s._mus}
function musicPick(h){const ex=C.EX;
  if(ex.inside){const s=ex.shop;if(s&&(s.type==='bar'||s.type==='discoteca')&&ex.isOpen(s.type))return{src:barMus(s),d:0,in:true,x:LX,z:LZ}}
  let best=null,bs=.015;
  for(const s of BARS){const dx=s.x-LX,dz=s.z-LZ;if(dx>170||dx<-170||dz>170||dz<-170)continue;const d=Math.hypot(dx,dz);if(d>170||!ex.isOpen(s.type))continue;const m=barMus(s),sc=m.vol*att(d,m.ref);if(sc>bs){bs=sc;best={src:m,d,x:s.x,z:s.z}}}
  const ci=Math.floor(LX/CELL),cj=Math.floor(LZ/CELL);
  for(let i=ci-1;i<=ci+1;i++)for(let j=cj-1;j<=cj+1;j++){const p=picoAt(i,j);if(!p||!picoOn(p,h))continue;const d=Math.hypot(p.x-LX,p.z-LZ);if(d>320)continue;const sc=p.vol*att(d,p.ref);if(sc>bs){bs=sc;best={src:p,d,x:p.x,z:p.z}}}
  // en Bazurto, de día, los puestos tienen su equipo con champeta
  if(MARKET&&h>=7&&h<17){const d=Math.hypot(MARKET.x-LX,MARKET.z-LZ);if(d<240){const m=MKT_MUS,sc=m.vol*att(d,m.ref);if(sc>bs){bs=sc;best={src:m,d,x:MARKET.x,z:MARKET.z}}}}
  return best}
const MKT_MUS={kind:'mercado',name:'Bazurto',style:'champeta',vol:.3,ref:40,shelf:5};
function music(h){const M=G.mus,b=musicPick(h);
  if(b&&b.src!==M.cur){if(!M.cur||M.g.gain.value<.004){M.cur=b.src;M.style=b.src.style;M.step=0;M.bar=0;M.next=AC.currentTime+.05}else to(M.g.gain,0,.2)}
  if(!b){if(M.cur){to(M.g.gain,0,.4);if(M.g.gain.value<.004)M.cur=null}L.music=0;L.musicSrc='';return}
  if(b.src!==M.cur){L.music=0;return}
  const s=b.src,d=b.d,v=K.mus*s.vol*(b.in?1.2:att(d,s.ref));to(M.g.gain,v,.4);to(M.lp.frequency,b.in?16000:280+12000*Math.exp(-d/35),.3);M.shelf.gain.value=b.in?3:s.shelf;to(M.p.pan,b.in?0:panOf(b.x,b.z),.2);
  to(M.d.o.gain,b.in?0:1,.2);to(M.d.n.gain,b.in?1:0,.2);L.music=v;L.musicSrc=s.kind+' '+(s.name||'')+' ('+s.style+', '+Math.round(d)+' m)'}
function musicSchedule(){const M=G.mus;if(!M.cur||!C.musicStep)return;const now=AC.currentTime;if(M.next<now)M.next=now+.03;
  while(M.next<now+.6){const dur=C.musicStep(M.style,M.next,M.step,M.bar,M.inp);if(!dur)break;M.next+=dur;M.step=(M.step+1)%16;if(M.step===0)M.bar++}}

/* ---------- campanas ---------- */
const BELLP=[[.5,.45,6],[1,1,4],[1.19,.5,3],[1.5,.3,2.6],[2,.55,2.2],[2.52,.25,1.7],[2.67,.2,1.5],[3.01,.14,1.2],[4.07,.07,.8]];
function bell(dst,t,f,vol){for(const [r,a,dc] of BELLP)tn(dst,'sine',f*r,t,dc*rr(.9,1.1),a*vol,{a:.003});nz(dst,t,.04,vol*.25,'highpass',2500)}
function ring(kind,hr){const now=AC.currentTime;
  if(kind==='hora'){const T=C.torre;if(!T)return;const d=Math.hypot(T[0]-LX,T[1]-LZ);if(d>1500)return;const dst=sp(K.bell*.8*attL(d,120),panOf(T[0],T[1]),lpD(d,500));const n=hr%12||12;for(let i=0;i<n;i++)bell(dst,now+.1+i*1.7,196,1);return}
  const near=CHURCHES.map(m=>({m,d:Math.hypot(m.x-LX,m.z-LZ)})).filter(o=>o.d<1600).sort((a,b)=>a.d-b.d).slice(0,2);
  near.forEach((o,k)=>{const dst=sp(K.bell*attL(o.d,140),panOf(o.m.x,o.m.z),lpD(o.d,450)),f=[294,262][k];let t=now+.1+k*rr(2,6);
    if(kind==='angelus'){for(let g=0;g<3;g++){for(let i=0;i<3;i++){bell(dst,t,f,1);t+=1.8}t+=2.5}for(let i=0;i<20;i++){bell(dst,t,i%2?f*1.335:f,.7);t+=.42}}
    else for(let i=0;i<30;i++){bell(dst,t,[f,f*1.25,f*1.5][i%3],.65);t+=.38}})}
let lastH=null;
function bells(h){if(lastH!==null){const a=Math.floor(lastH),b=Math.floor(h),dh=((h-lastH)%24+24)%24;
  if(a!==b&&dh<.25){const sunday=new Date().getDay()===0;if(b>=6&&b<=21)ring('hora',b);if(b===6||b===12||b===18)ring('angelus');else if(sunday&&(b===7||b===9||b===11))ring('misa')}}lastH=h}

/* ---------- naturaleza ---------- */
const birdDst=(d,lpk)=>spot(K.bird*att(d,25),rr(-.85,.85),lpD(d,lpk||70));
function mariamulata(dst){const t=AC.currentTime+.03,k=Math.random();
  if(k<.45){tn(dst,'sine',rr(900,1300),t,.5,.5,{to:rr(3800,4800),tt:.42,hold:.36});tn(dst,'sine',rr(1800,2600),t,.45,.1,{to:rr(7000,8500),tt:.4,hold:.3})}   // el silbido que sube
  else if(k<.8){const n=5+Math.floor(Math.random()*6);for(let i=0;i<n;i++)nz(dst,t+i*.045,.02,.9,'bandpass',rr(2200,3200),4)}                       // la matraca
  else for(let i=0;i<2;i++)tn(dst,'triangle',rr(2600,3200),t+i*.18,.1,.25,{to:rr(5000,6000)})}
function bichofue(dst){const t=AC.currentTime+.03,b=rr(2300,2700);tn(dst,'triangle',b,t,.1,.35,{to:b*1.05});tn(dst,'triangle',b*1.25,t+.16,.14,.4,{to:b*1.32});tn(dst,'triangle',b*1.32,t+.36,.42,.45,{to:b*.95,tt:.4,hold:.12})}
function loros(S){const t0=AC.currentTime+.05,a=rr(-.9,-.3)*(Math.random()<.5?1:-1);S.p.pan.setValueAtTime(a,t0);S.p.pan.linearRampToValueAtTime(-a,t0+3.5);   // la bandada pasa volando
  const n=3+Math.floor(Math.random()*4);for(let b=0;b<n;b++){let t=t0+rr(0,.6);const m=4+Math.floor(Math.random()*5),fc=rr(2000,3000);for(let i=0;i<m;i++){fm(S.i,t,rr(.06,.12),fc*rr(.9,1.1),rr(150,320),rr(800,1600),.25);t+=rr(.12,.35)}}}
function tortolita(dst){let t=AC.currentTime+.05;const n=3+Math.floor(Math.random()*4),f=rr(480,600);for(let i=0;i<n;i++){tn(dst,'sine',f,t,.16,.35,{to:f*1.08,tt:.1});tn(dst,'sine',f*.92,t+.2,.26,.35,{to:f*.85});t+=rr(.8,1.1)}}
function gallo(dst){let t=AC.currentTime+.05;const f=rr(480,560);for(const [v,k,du] of [['i',1,.1],['i',1.05,.1],['e',1.15,.14],['o',1.3,.6]]){voz(dst,t,f*k,v,du,.22,{to:f*k*(du>.3?.86:1.02),vib:du>.3?7:0,k:1.8});t+=du+.02}}
function perros(dst){let t=AC.currentTime+.05;const n=2+Math.floor(Math.random()*3),f=rr(300,520);for(let i=0;i<n;i++){voz(dst,t,f,'a',rr(.09,.14),.3,{to:f*.75,a:.008,k:1.3});nz(dst,t,.05,.1,'bandpass',1200,1.5);t+=rr(.25,.5)}}
function chicharra(dst){const t=AC.currentTime+.05,dur=rr(4,9),s=AC.createBufferSource();s.buffer=WHITE;s.loop=true;const b=filt('bandpass',rr(4500,6000),7),am=gain(.5),g=AC.createGain(),l=AC.createOscillator(),lg=gain(.5);
  l.type='square';l.frequency.value=rr(45,90);l.connect(lg);lg.connect(am.gain);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(2.5,t+dur*.35);g.gain.setValueAtTime(2.5,t+dur*.8);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  chain(s,b,am,g,dst);s.start(t,Math.random());l.start(t);s.stop(t+dur+.05);l.stop(t+dur+.05)}
function grillo(dst,t,f){for(let i=0;i<3;i++)tn(dst,'sine',f,t+i*.055,.03,.3,{a:.004})}
function rana(dst,t){if(Math.random()<.55){const o=AC.createOscillator(),l=AC.createOscillator(),lg=gain(.5),am=gain(.5),b=filt('bandpass',rr(500,800),2),g=gain(0),du=rr(.2,.45);   // croac
    o.type='sawtooth';o.frequency.value=rr(180,320);l.type='square';l.frequency.value=rr(16,26);l.connect(lg);lg.connect(am.gain);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.6,t+.03);g.gain.linearRampToValueAtTime(0,t+du);
    chain(o,b,am,g,dst);o.start(t);l.start(t);o.stop(t+du+.03);l.stop(t+du+.03)}
  else{const f=rr(1500,2400);tn(dst,'sine',f,t,.07,.3,{to:f*1.12});if(Math.random()<.5)tn(dst,'sine',f,t+.18,.07,.25,{to:f*1.12})}}   // tink
// grillos y ranas: unos cuantos «animales» fijos alrededor, cada uno a su ritmo
const CRIT=[];
function critters(nG,nR,lvl){const now=AC.currentTime;
  const need=(kind,n)=>{let c=CRIT.filter(e=>e.kind===kind&&!e.dead);for(let i=c.length;i<n;i++){const d=rr(6,40),S=spot(0,rr(-.85,.85),lpD(d,30));CRIT.push({kind,d,S,f:rr(4200,5000),next:now+rr(0,2)})}
    c=CRIT.filter(e=>e.kind===kind&&!e.dead);for(let i=n;i<c.length;i++)c[i].dead=true};
  need('grillo',nG);need('rana',nR);
  for(let i=CRIT.length-1;i>=0;i--){const e=CRIT[i];if(e.dead){to(e.S.i.gain,0,.5);if(e.S.i.gain.value<.001){e.S.i.disconnect();CRIT.splice(i,1)}continue}
    to(e.S.i.gain,K.night*lvl*att(e.d,12)*(e.kind==='rana'?1.4:1),.8);if(lvl<.02||e.next>now+1)continue;const t=Math.max(now+.02,e.next);
    if(e.kind==='grillo'){grillo(e.S.i,t,e.f);e.next=t+rr(.45,1.1)}else{rana(e.S.i,t);e.next=t+rr(.5,2.4)}}}

/* ---------- truenos ---------- */
function trueno(){const d=rr(250,3000),t=AC.currentTime+.05+d/343;C.flash&&C.flash(clamp(1.3-d/2500,.25,1));const io=sp(K.thunder*clamp(1.4-d/2600,.25,1),rr(-.6,.6),d<900?4000:900);
  if(d<900)nz(io,t,.25,.8,'highpass',1200);
  const s=AC.createBufferSource();s.buffer=BROWN;s.loop=true;const f=filt('lowpass',d<900?500:260,.7),g=AC.createGain(),dur=rr(4,8);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(1,t+rr(.08,.4));
  let tt=t+.4;while(tt<t+dur-.5){g.gain.setTargetAtTime(rr(.3,1),tt,.15);tt+=rr(.3,.9)}g.gain.setTargetAtTime(.0001,tt,.8);chain(s,f,g,io);s.start(t,rr(0,1));s.stop(tt+4)}

/* ---------- cada cuarto de segundo: dónde estoy y qué debería sonar ---------- */
let tick=0,wtick=0,W={sea:1e9,bay:1e9,cie:1e9,sx:0,sz:0,bx:0,bz:0},beepT=0;
function analyze(dtT){const P=C.player,ex=C.EX,now=AC.currentTime;INSIDE=!!ex.inside;LX=P.x;LZ=P.z;
  if(_v){C.camera.getWorldDirection(_v);const l=Math.hypot(_v.x,_v.z)||1;FX=_v.x/l;FZ=_v.z/l}
  const h=C.getH(),day=C.dayK(),night=1-smooth(.15,.45,day),rain=C.rain()||0,wet=C.wet()||0,car=P.car,closed=!!car&&CLOSED.has(car.type),onFoot=!car&&!P.ride;
  to(G.muf.frequency,INSIDE?520:closed?1500:18000,.2);to(G.outd.gain,INSIDE?.45:closed?.7:1,.2);
  const zone=C.zoneName(LX,LZ),style=styleOf(zone,LX,LZ),centro=style==='centro';L.zone=zone;L.style=style;
  // agua (cada medio segundo)
  if((wtick-=dtT)<=0){wtick=.5;W=water()}
  const seaL=W.sea<1e8?1/(1+Math.pow(Math.max(0,W.sea-12)/50,2)):0,bayL=W.bay<1e8?1/(1+Math.pow(Math.max(0,W.bay-6)/22,2)):0,cieL=W.cie<1e8?1/(1+Math.pow(Math.max(0,W.cie-6)/30,2)):0;
  to(G.sea.lvl.gain,K.sea*seaL,.6);to(G.sea.rl.gain,K.roar*(W.sea<1e8?1/(1+Math.pow(W.sea/150,2)):0),.6);to(G.sea.p.pan,panDir(W.sx,W.sz),.5);
  to(G.bay.lvl.gain,K.bay*Math.max(bayL,cieL*.7),.5);to(G.bay.p.pan,panDir(W.bx,W.bz),.5);L.sea=seaL;L.bay=Math.max(bayL,cieL);
  // tráfico
  const T=traffic();to(G.rum.lvl.gain,K.rum*T.rum,.4);to(G.rum.p.pan,T.pan,.3);L.traffic=T.rum;
  const HUM={alto:.8,centro:.9,avenida:.9,medio:.6,popular:.6,playa:.35,industrial:.55,relleno:.5};
  const gy=C.ground(LX,LZ),hum=(HUM[style]||.6)*(.45+.55*day)*(C.isWater(LX,LZ)?.5:1)*(1-.4*clamp((gy-25)/60,0,1));to(G.hum.lvl.gain,K.hum*hum,.8);L.hum=hum;
  motoVoices();horns(dtT,onFoot,night);hooves();
  // gente: los peatones de verdad que tienes cerca, más el mercado, la playa y el Centro
  let pc=0;for(const p of C.peds){if(!p.inScene&&!p.vis)continue;const dx=p.x-LX,dz=p.z-LZ;if(dx>40||dx<-40||dz>40||dz<-40)continue;pc+=att(Math.hypot(dx,dz),10)}
  const dayOpen=smooth(6,8,h)*(1-smooth(18,20,h));
  const mkt=MARKET?clamp(1-Math.hypot(MARKET.x-LX,MARKET.z-LZ)/260,0,1)*dayOpen:0;
  let beach=0;for(const b of BEACHES){const d=Math.hypot(b.x-LX,b.z-LZ);if(d<300)beach=Math.max(beach,1-d/300)}if(style==='playa'&&seaL>.3)beach=Math.max(beach,.5);beach*=smooth(8,10,h)*(1-smooth(17,19,h));
  const cen=centro?(h>=8||h<1.5?1:0)*(h>=8&&h<10?smooth(8,10,h):1):0;
  let crowd=Math.max(1-Math.exp(-pc*.35),mkt*.95,beach*.45,cen*.35);
  if(INSIDE){const ty=ex.shop&&ex.shop.type,m=ex.shop&&ex.shop.mall;crowd={bar:.5,discoteca:.65,supermercado:.25,restaurante:.35,cafe:.25}[ty]||(m?.4:.12)}
  crowd*=1-.5*rain*(INSIDE?0:1);L.crowd=crowd;L.market=mkt;
  to(G.bed.lvl.gain,K.bed*Math.pow(crowd,1.4)*(INSIDE?.5:1),.6);to(G.bab.o.gain,INSIDE?0:1,.2);to(G.bab.n.gain,INSIDE?1:0,.2);
  if(!C.isMuted())babble(crowd);
  // pregones
  if(!INSIDE&&now>pregT&&!C.isMuted()){const ws={market:mkt*.4,beach:beach*.18,centro:cen*.08,barrio:(style==='popular'?.03:0)*dayOpen*(1-rain)};
    const tot=ws.market+ws.beach+ws.centro+ws.barrio;if(Math.random()<dtT*tot){let r=Math.random()*tot,k='barrio';for(const q in ws){if((r-=ws[q])<=0){k=q;break}}pregon(k,rr(8,45),rr(-.8,.8))}
    else if(onFoot){const b=TR.near.find(o=>o.v.type==='buseta'&&o.d<30&&Math.abs(o.v.speed||0)<1);if(b&&Math.random()<dtT*.12)pregon('bus',b.d,panDir(b.dx,b.dz))}}
  // música
  music(h);
  // campanas
  bells(h);
  // naturaleza
  let green={popular:.3,playa:.45,medio:.35,alto:.15,industrial:.2,centro:.2,avenida:.15,relleno:.3}[style];if(green===undefined)green=.3;
  for(const m of PARKS){const d=Math.hypot(m.x-LX,m.z-LZ);if(d<160)green=Math.max(green,.5+.5*(1-d/160))}
  if(gy>15)green=Math.max(green,.1+.9*clamp((gy-15)/40,0,1));L.green=green;L.night=night;
  if(!INSIDE&&!C.isMuted()){const dawn=smooth(5,5.8,h)*(1-smooth(7.2,8.5,h)),q=(1-.85*rain);
    if(day>.35&&Math.random()<dtT*(.25+1.1*green)*day*q*(1+dawn)){const w={mm:centro?2.5:.9,bf:.5+.5*green,lo:.35*green,to:.4*green*(h<10?1.5:1)};let r=Math.random()*(w.mm+w.bf+w.lo+w.to);const d=rr(15,80),S=birdDst(d);
      if((r-=w.mm)<0)mariamulata(S.i);else if((r-=w.bf)<0)bichofue(S.i);else if((r-=w.lo)<0)loros(S);else tortolita(S.i)}
    if(h>=4.5&&h<7.5&&(style==='popular'||style==='playa'||green>.4)&&Math.random()<dtT*.06)gallo(birdDst(rr(40,160),50).i);
    if(h>=10&&h<16&&green>.35&&rain<.1&&Math.random()<dtT*.03)chicharra(birdDst(rr(15,50)).i);
    if(night>.5&&(style==='popular'||style==='playa')&&Math.random()<dtT*.02)perros(spot(K.bird*.8*att(rr(60,200),40),rr(-.85,.85),1400).i)}
  const frogs=night>.5&&(bayL+cieL>.1||green>.45||wet>.3);
  critters(night>.5?Math.round(1+3*green):0,frogs?Math.round(2+3*Math.max(cieL,wet,green-.3)):0,INSIDE?.4:(1-.6*rain)*night);
  // viento: en las alturas (La Popa) y en la orilla del mar
  const wl=clamp((gy-30)/70,0,1)+seaL*.35+rain*.25;to(G.wind.lvl.gain,K.wind*Math.min(1,wl),.8);L.wind=wl;
  // truenos en los aguaceros fuertes
  if(rain>.55&&Math.random()<dtT*.035)trueno();
  // adentro: aire acondicionado, y el pitido del lector en las cajas
  to(G.room.lvl.gain,INSIDE?K.room:0,.3);
  if(INSIDE&&ex.shop&&/supermercado|drogueria|ropa/.test(ex.shop.type||'')&&now>beepT){beepT=now+rr(1.5,4.5);tn(sp(.08,rr(-.5,.5),18000,G.inn),'sine',2950,now+.02,.08,.5,{hold:.06})}}
// lo que se programa por adelantado (cada cuadro)
function schedule(){const now=AC.currentTime,S=G.sea,B=G.bay,Wd=G.wind;
  if(S.next<now+.8&&L.sea>.003){const t=Math.max(now+.02,S.next),rise=rr(1.4,2.4),fall=rr(2.5,4.5),peak=rr(.7,1);   // una ola
    S.env.gain.setTargetAtTime(peak,t,rise/2.5);S.env.gain.setTargetAtTime(.18,t+rise,fall/3);S.lp.frequency.setTargetAtTime(rr(1800,3000),t,rise/2.5);S.lp.frequency.setTargetAtTime(480,t+rise,fall/3);S.next=t+rise+fall*rr(.7,1.2)}
  if(B.next<now+.8&&L.bay>.003){const t=Math.max(now+.02,B.next);B.env.gain.setTargetAtTime(rr(.7,1),t,.04);B.env.gain.setTargetAtTime(rr(.12,.3),t+rr(.08,.18),.1);B.bp.frequency.setTargetAtTime(rr(450,950),t,.05);B.next=t+rr(.22,.7)}
  if(Wd.next<now+.8&&L.wind>.01){const t=Math.max(now+.02,Wd.next);Wd.env.gain.setTargetAtTime(rr(.3,1),t,rr(.5,1.5));Wd.bp.frequency.setTargetAtTime(rr(300,1000),t,1);Wd.next=t+rr(1.5,4)}
  musicSchedule()}

function update(dt){if(!G&&!init())return;const vol=C.isMuted()?0:VOLS[volI]*1.2;to(G.babG.gain,K.bab,.2);to(G.out.gain,vol,.15);
  if((tick-=dt)>0){if(vol>0)schedule();return}const dtT=.25;tick=dtT;
  try{analyze(dtT);if(vol>0)schedule()}catch(e){console.error('sonido',e);failed=true;to(G.out.gain,0,.1)}}
function cycleVol(){volI=(volI+1)%VOLS.length;try{localStorage.setItem('cl_amb_vol',volI)}catch(e){}return volLabel()}
const volLabel=()=>'Sonido ambiente: '+(VOLS[volI]?Math.round(VOLS[volI]*100)+'%':'apagado');
// para probar desde la consola: __SND.test('angelus'), __SND.levels()
function test(k){if(!init())return;const S=()=>birdDst(25);({angelus:()=>ring('angelus'),misa:()=>ring('misa'),hora:()=>ring('hora',Math.floor(C.getH())||12),trueno,pregon:()=>pregon('market',12,0),voceador:()=>pregon('bus',10,.3),
  gallo:()=>gallo(S().i),loros:()=>loros(S()),mariamulata:()=>mariamulata(S().i),bichofue:()=>bichofue(S().i),tortolita:()=>tortolita(S().i),chicharra:()=>chicharra(S().i),perros:()=>perros(S().i),
  pito:()=>pito({type:pick(['car','taxi','bus','chiva','mototaxi'])},12,5,0)}[k]||(()=>{}))()}
// picós sonando cerca (para probar)
function picos(x,z,h){const r=[],ci=Math.floor(x/CELL),cj=Math.floor(z/CELL);for(let i=ci-4;i<=ci+4;i++)for(let j=cj-4;j<=cj+4;j++){const p=picoAt(i,j);if(p&&picoOn(p,h===undefined?C.getH():h))r.push([Math.round(p.x),Math.round(p.z),p.style,Math.round(Math.hypot(p.x-x,p.z-z))])}return r.sort((a,b)=>a[3]-b[3])}
return{K,picos,update,bus:()=>init()?G.bus:null,cycleVol,volLabel,test,levels:()=>Object.assign({},L,{vol:VOLS[volI],ok:!!G})}};
