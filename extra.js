/* Cartagena Libre — vida de calle: locales y centros comerciales con interior, compras, energía,
   salto y golpe, radio del carro, postes con cables, semáforos y grupos de gente (dominó, terrazas). */
window.EXTRA=function(C){
'use strict';
const THREE=C.THREE,TAU=Math.PI*2,{rand,pick,rr,hash,dist2,clamp,lerp,angLerp}=C;
const player=C.player;
const V3=(x,y,z)=>new THREE.Vector3(x,y,z);
const $=id=>document.getElementById(id);

/* =========================================================================================
   1. TIPOS DE LOCAL, MENÚS Y NOMBRES (inventados, sin marcas reales)
   ========================================================================================= */
const TYPES={
  tienda:{label:'Tienda',bg:'#f0b429',fg:'#3b1d0a',names:['Tienda Donde Mañe','Tienda La Bendición','Granero La Esquina','Tienda Doña Chela','Tienda Mi Barrio','Granero El Progreso'],wall:'#f3e2b0',room:[8,9]},
  fritos:{label:'Fritos',bg:'#e4572e',fg:'#fff6d8',names:['Fritos Doña Eufemia','Arepas de Huevo La Negra','Fritanga El Bolsillo','Carimañolas Doña Cleo'],wall:'#f6d27a',room:[7,8]},
  restaurante:{label:'Restaurante',bg:'#2e7d32',fg:'#fff6d8',names:['Restaurante Sabor Costeño','Comedor La Muralla','Pescadería La Bahía','Restaurante El Corralito'],wall:'#f1e7d0',room:[12,12]},
  heladeria:{label:'Heladería',bg:'#f48fb1',fg:'#3b0a24',names:['Heladería Coco Loco','Raspao y Paleta','Heladería La Brisa'],wall:'#fde3ec',room:[8,8]},
  panaderia:{label:'Panadería',bg:'#a0522d',fg:'#fff1d6',names:['Panadería El Trigal','Panadería La Espiga','Panadería Pan de Coco'],wall:'#f6e6c8',room:[8,9]},
  drogueria:{label:'Droguería',bg:'#1565c0',fg:'#ffffff',names:['Droguería La Popa','Droguería San Diego','Droguería El Cabrero','Farmacia Manga'],wall:'#eef3f6',room:[8,9]},
  casa:{label:'Hogar',bg:'#1f9aa6',fg:'#ffffff',names:['Mi casa'],wall:'#f3e9d6',room:[10,11]},
  ropa:{label:'Ropa',bg:'#7b1fa2',fg:'#ffffff',names:['Almacén El Costeño','Boutique Caribe','Moda Getsemaní','Almacén La Moda'],wall:'#f2eef4',room:[12,13]},
  recuerdos:{label:'Artesanías',bg:'#1f9aa6',fg:'#ffffff',names:['Artesanías Las Bóvedas','Recuerdos del Caribe','Artesanías Zenú'],wall:'#f5ead7',room:[9,10]},
  joyeria:{label:'Joyería',bg:'#0b5d3b',fg:'#f6e7a8',names:['Esmeraldas del Corralito','Joyería La Esmeralda'],wall:'#e9efe9',room:[8,8]},
};
const MALLS=['Centro Comercial Los Ejecutivos','Centro Comercial Paseo de La Castellana'];
const COLS={rojo:'#d32f2f',amarillo:'#f0b429',azul:'#1565c0',verde:'#2e7d32',negro:'#1d1d1d',blanco:'#f4f1ea',turquesa:'#1f9aa6',coral:'#e4572e'};
const MENUS={
  tienda:[{n:'Agua en bolsa',p:1000,e:15},{n:'Gaseosa',p:2500,e:22},{n:'Paquete de galletas',p:2000,e:18},{n:'Pan de bono',p:1500,e:15},{n:'Bolis de tamarindo',p:800,e:10},{n:'Jugo de corozo',p:3000,e:28}],
  fritos:[{n:'Arepa de huevo',p:4000,e:45},{n:'Carimañola',p:3000,e:35},{n:'Empanada',p:2500,e:30},{n:'Buñuelo',p:1500,e:18},{n:'Jugo de corozo',p:3000,e:28},{n:'Patacón con queso',p:6000,e:55}],
  restaurante:[{n:'Posta negra con arroz con coco',p:32000,e:100,max:10},{n:'Pescado frito con patacón',p:38000,e:100,max:10},{n:'Mote de queso',p:18000,e:70},{n:'Arroz con camarones',p:35000,e:100,max:8},{n:'Limonada de coco',p:9000,e:30}],
  heladeria:[{n:'Raspao de colores',p:3000,e:20},{n:'Paleta de mango',p:4000,e:22},{n:'Helado de coco',p:6000,e:30},{n:'Cocada',p:3000,e:25},{n:'Copa tropical',p:14000,e:55}],
  panaderia:[{n:'Pan de coco',p:2000,e:20},{n:'Pan de queso',p:1500,e:18},{n:'Tinto (café)',p:1000,e:15},{n:'Pastel de pollo',p:4500,e:40},{n:'Torta de plátano',p:5000,e:42}],
  drogueria:[{n:'Suero oral',p:4000,e:60},{n:'Bloqueador solar',p:25000,msg:'Ya no te vas a quemar con este sol'},{n:'Vitaminas',p:20000,e:30,max:15},{n:'Bebida energizante',p:6000,e:80}],
  ropa:[{n:'Guayabera blanca',p:85000,o:{top:'#f4f1ea',topReg:'guaya'}},{n:'Camiseta roja',p:35000,o:{top:COLS.rojo,topReg:null}},{n:'Camiseta amarilla',p:35000,o:{top:COLS.amarillo,topReg:null}},
        {n:'Camiseta azul',p:35000,o:{top:COLS.azul,topReg:null}},{n:'Camiseta negra',p:35000,o:{top:COLS.negro,topReg:null}},{n:'Pantalón beige',p:60000,o:{bottom:'#c8b89a'}},{n:'Jean',p:70000,o:{bottom:'#2b3a55'}},
        {n:'Pantalón blanco',p:60000,o:{bottom:'#efeae0'}},{n:'Tenis blancos',p:90000,o:{shoes:'#f2f2f2'}},{n:'Gorra roja',p:25000,o:{hat:'cap',hatC:COLS.rojo}},{n:'Gorra negra',p:25000,o:{hat:'cap',hatC:COLS.negro}},{n:'Quitarse el sombrero',p:0,o:{hat:null}}],
  recuerdos:[{n:'Sombrero vueltiao',p:90000,o:{hat:'vueltiao'}},{n:'Mochila wayuu',p:70000,o:{backpack:'#c2185b'}},{n:'Camiseta "Cartagena"',p:30000,o:{top:COLS.turquesa,topReg:null}},{n:'Camiseta coral',p:30000,o:{top:COLS.coral,topReg:null}},{n:'Llavero de chiva',p:5000,msg:'Un recuerdo de La Heroica'},{n:'Cuadro de palenquera',p:45000,msg:'Lo colgarás en tu casa'}],
  joyeria:[{n:'Anillo de esmeralda',p:450000,msg:'¡Una esmeralda colombiana! Ahora eres de la alta'},{n:'Cadena de oro',p:300000,msg:'Brilla bajo el sol del Caribe'},{n:'Aretes de filigrana',p:180000,msg:'Filigrana momposina, todo un clásico'}],
};
// los puestos del Portal de los Dulces (centro.js)
MENUS.dulces=[{n:'Cocada blanca',p:3000,e:25},{n:'Cocada de panela',p:3000,e:25},{n:'Panelitas de leche',p:4000,e:28},{n:'Alegría de coco y anís',p:3000,e:24},{n:'Bolitas de tamarindo',p:2500,e:18},{n:'Cubanitos',p:3500,e:22},{n:'Caballitos de papaya',p:4000,e:24},{n:'Muñequitas de leche',p:4000,e:26}];
MENUS.cafemar=[{n:'Limonada de coco',p:14000,e:30},{n:'Cerveza fría',p:12000,e:8},{n:'Mojito',p:32000,e:10,msg:'¡Salud! Frente al mar sabe mejor'},{n:'Coctel de maracuyá',p:34000,e:12,msg:'¡Salud! Qué atardecer'},{n:'Ceviche de camarón',p:45000,e:60},{n:'Tabla de patacones',p:28000,e:55}];
MENUS.teatro=()=>CUR.def.menu();
MENUS.mall_comidas=MENUS.fritos.concat(MENUS.restaurante.slice(0,2));
// ropa caribeña: camiseta de la Selección, camisa de flores, bermuda, chanclas y gafas de sol
MENUS.ropa.unshift({n:'Camiseta de la Selección',p:120000,o:{pat:'seleccion',top:'#fcd116',topReg:null,sleeve:1}},{n:'Camisa de flores',p:65000,o:{pat:'tropical',patC:'#1f9aa6,#1b5e20,#ff7043',top:'#1f9aa6',topReg:null,sleeve:1}},
  {n:'Bermuda',p:55000,o:{bottom:'#d8c7a3',shorts:true}},{n:'Chanclas',p:25000,o:{shoes:'#8d5a3b'}},{n:'Gafas de sol',p:40000,o:{glasses:true}});
MENUS.recuerdos.splice(2,0,{n:'Camisa de flores amarilla',p:60000,o:{pat:'hawaii',patC:'#f0b429,#2e7d32,#d81b60',top:'#f0b429',topReg:null,sleeve:1}});
MENUS.joyeria[1]={n:'Cadena de oro',p:300000,o:{chain:true},msg:'Brilla bajo el sol del Caribe'};
// una camiseta lisa quita el estampado; un pantalón largo quita la bermuda
for(const k of ['ropa','recuerdos'])for(const it of MENUS[k])if(it.o){if(it.o.top!==undefined&&it.o.pat===undefined)it.o.pat=null;if(it.o.bottom!==undefined&&it.o.shorts===undefined)it.o.shorts=false}
const FILLER=Object.keys(TYPES);   // los locales inventados de relleno solo usan los tipos de arriba
TYPES.teatro={label:'Teatro',bg:'#7a1c1c',fg:'#f6e2b0',names:['Teatro Heredia'],wall:'#efe0bf',room:[26,31],cover:25000,boleta:'la boleta'};   // interior en teatro.js

/* ---------- lugares reales (OpenStreetMap): tipos nuevos, horarios y marcas de los bancos ---------- */
Object.assign(TYPES,{
  banco:{label:'Banco',bg:'#0d47a1',fg:'#ffd54f',names:['Banco'],wall:'#eef1f4',room:[14,12],floor:['#e8e6e1','#dcdad4']},
  bar:{label:'Bar',bg:'#4e342e',fg:'#ffcc80',names:['Bar'],wall:'#7a5444',room:[10,11],floor:['#5d3a24','#6b452c']},
  discoteca:{label:'Discoteca',bg:'#1a0d33',fg:'#ff4fd8',names:['Discoteca'],wall:'#1c1233',room:[16,16],h:4.4,floor:['#151018','#1d1622'],cover:20000},
  taller:{label:'Taller',bg:'#37474f',fg:'#ffeb3b',names:['Taller'],wall:'#cfd8dc',room:[12,12],floor:['#8a8d8f','#7f8284']},
  universidad:{label:'Universidad',bg:'#1b5e20',fg:'#ffffff',names:['Universidad'],wall:'#f1f1ea',room:[14,12],floor:['#d9d4c7','#cfc9bb']},
  hotel:{label:'Hotel',bg:'#5d1a1a',fg:'#f6e7a8',names:['Hotel'],wall:'#f3ead8',room:[14,12],floor:['#d8c8a8','#cdbb98']},
  cafe:{label:'Café',bg:'#4e2c14',fg:'#f6e0b8',names:['Café'],wall:'#f2e3cc',room:[9,10]},
  comidas:{label:'Comidas rápidas',bg:'#d84315',fg:'#fff3e0',names:['Comidas rápidas'],wall:'#fbe3cf',room:[9,10]},
  supermercado:{label:'Supermercado',bg:'#c62828',fg:'#ffffff',names:['Supermercado'],wall:'#f4f4f0',room:[12,14]},
  clinica:{label:'Clínica',bg:'#00838f',fg:'#ffffff',names:['Clínica'],wall:'#f4fbfb',room:[12,10]},
  gimnasio:{label:'Gimnasio',bg:'#212121',fg:'#ff5722',names:['Gimnasio'],wall:'#e0e0e0',room:[14,12],floor:['#2b2b2b','#333333']},
});
// horario de apertura [abre, cierra] en horas del juego; los que no están abren las 24 horas
const HOURS={banco:[8,16],discoteca:[21,4],teatro:[9,23],bar:[16,3],universidad:[6,21],taller:[8,18],gimnasio:[5,22],drogueria:[7,23],supermercado:[7,22],cafe:[6,21],ropa:[9,20],joyeria:[9,19],recuerdos:[8,21],panaderia:[6,21],mall:[9,21]};
const fmtH=h=>(h%12||12)+':00 '+(h<12?'a.m.':'p.m.');
function isOpen(type,h){const r=HOURS[type];if(!r)return true;if(h===undefined)h=C.getH();return r[0]<r[1]?h>=r[0]&&h<r[1]:h>=r[0]||h<r[1]}
const BRANDS=[[/bancolombia/i,'Bancolombia','#fdda24','#1d1d1b'],[/davivienda/i,'Davivienda','#e30613','#ffffff'],[/bbva/i,'BBVA','#004481','#ffffff'],[/bogot/i,'Banco de Bogotá','#003da5','#ffffff'],
  [/occidente/i,'Banco de Occidente','#0057b8','#ffffff'],[/popular/i,'Banco Popular','#00843d','#ffffff'],[/av ?villas/i,'Banco AV Villas','#e4007c','#ffffff'],[/ita[uú]/i,'Itaú','#ec7000','#ffffff'],
  [/scotia|colpatria/i,'Scotiabank Colpatria','#ec111a','#ffffff'],[/caja social/i,'Banco Caja Social','#004b8d','#ffffff'],[/coomeva/i,'Bancoomeva','#009640','#ffffff'],[/agrario|banagrario/i,'Banco Agrario','#007a33','#ffffff'],
  [/pichincha/i,'Banco Pichincha','#ffdd00','#0f265c'],[/santander/i,'Banco Santander','#ec0000','#ffffff'],[/falabella/i,'Banco Falabella','#43b02a','#ffffff'],[/servibanca/i,'Servibanca','#00a0df','#ffffff'],[/aval|\bath\b/i,'Grupo Aval (ATH)','#0033a0','#ffffff']];
function brandOf(name){for(const b of BRANDS)if(b[0].test(name||''))return{name:b[1],bg:b[2],fg:b[3]};return{name:name||'Banco',bg:'#0d47a1',fg:'#ffd54f'}}
// pagar: primero el efectivo; si no alcanza, el celular (Nequi o tarjeta) cuando está disponible
const HOOK={};
function charge(n,quiet){if(n<=0)return true;if(C.getMoney()>=n){C.setMoney(C.getMoney()-n);return true}const via=HOOK.altPay&&HOOK.altPay(n);if(via){if(!quiet)C.toast('Pagaste '+C.fmt(n)+' con '+via,1600);return true}
  C.toast('No te alcanza la plata',1400);return false}
const funds=()=>Math.max(C.getMoney(),HOOK.altFunds?HOOK.altFunds():0);
const curName=()=>CUR.shop?CUR.shop.name:'';
// dormir, estudiar, entrenar: el reloj avanza con un fundido
function sleepHotel(price){if(!charge(price))return;closeMenu();fade('Durmiendo…',()=>{C.setH(7);P.en=P.max;setTimeout(()=>C.toast('Buenos días: son las 7:00 a.m. y tienes toda la energía',2400),500)})}
const CLASES=8;
function attendClass(){const U=P.uni;if(!isOpen('universidad')){C.toast('Ya no hay clases a esta hora',1600);return}if(P.en<15){C.toast('Estás muy cansado para la clase: come algo primero',1800);return}closeMenu();
  fade('En clase…',()=>{C.setH(C.getH()+2);P.en=Math.max(0,P.en-15);U.cred++;if(U.cred>=CLASES){U.grado=true;setTimeout(()=>C.toast('¡Te graduaste de '+U.donde+'! Desde ahora los encargos te pagan 25% más',3200),500)}
    else setTimeout(()=>C.toast('Clase vista: llevas '+U.cred+' de '+CLASES,1800),500)})}
function train(price){if(P.en<25){C.toast('Estás muy cansado para entrenar',1500);return}if(!charge(price))return;closeMenu();
  fade('Entrenando…',()=>{C.setH(C.getH()+1);P.max=Math.min(200,P.max+5);P.en=Math.max(5,P.en-25);setTimeout(()=>C.toast('¡Buen entreno! Tu aguante subió a '+P.max,2000),500)})}
Object.assign(MENUS,{
  bar:[{n:'Cerveza fría',p:5000,e:8},{n:'Michelada',p:9000,e:10},{n:'Ron con Coca-Cola',p:15000,e:6,msg:'¡Salud! Bien frío y con limón'},{n:'Media de aguardiente',p:45000,msg:'Pa’ compartir con los amigos'},
    {n:'Coctel de la casa',p:22000,e:8},{n:'Agua con gas',p:3500,e:12},{n:'Picada costeña',p:32000,e:70}],
  discoteca:[{n:'Cerveza',p:9000,e:8},{n:'Coctel',p:28000,e:8},{n:'Shot de tequila',p:15000,msg:'¡Arriba, abajo, al centro y pa’ dentro!'},{n:'Botella de ron',p:190000,msg:'Llegó la botella a la mesa: ahora sí es la fiesta'},
    {n:'Agua',p:6000,e:14},{n:'Bebida energizante',p:12000,e:60}],
  cafe:[{n:'Tinto',p:2000,e:12},{n:'Capuchino',p:7000,e:20},{n:'Café helado',p:9000,e:22},{n:'Pandebono',p:3500,e:20},{n:'Torta de chocolate',p:8500,e:35},{n:'Jugo natural',p:7000,e:25}],
  comidas:[{n:'Perro caliente',p:9000,e:45},{n:'Hamburguesa',p:18000,e:70},{n:'Salchipapa',p:12000,e:55},{n:'Porción de pizza',p:7000,e:40},{n:'Arepa rellena',p:10000,e:50},{n:'Gaseosa',p:4000,e:20}],
  taller:[{n:'Reparar tu vehículo',p:0,d:'Llega manejando hasta la puerta del taller y presiona F',run:()=>C.toast('Trae el carro o la moto hasta la puerta del taller y presiona F',2200)},
    {n:'Kit de carretera',p:45000,msg:'Por si te varas en la vía'},{n:'Aceite para motor',p:38000,msg:'Motor como nuevo'},{n:'Ambientador de carro',p:8000,msg:'Huele a pino'}],
  hotel:()=>{const hostal=/hostal|hostel|casa|posada|backpack/i.test(curName());const noche=hostal?70000:220000;return[
    {n:'Dormir hasta mañana',p:noche,d:'Recuperas toda la energía y amaneces a las 7:00 a.m.',run:it=>sleepHotel(it.p)},
    {n:'Desayuno típico',p:hostal?15000:32000,e:70},{n:'Limonada de coco',p:hostal?8000:14000,e:30},{n:'Coctel en la piscina',p:hostal?18000:35000,e:10,msg:'Qué rico este calor con un coctel'}]},
  universidad:()=>{const U=P.uni;const caf=[{n:'Tinto de la cafetería',p:2000,e:12},{n:'Empanada de la cafetería',p:2500,e:30}];
    if(U.grado)return[{n:'Tu diploma',p:0,d:'Profesional de '+U.donde+': los encargos te pagan 25% más',run:()=>C.toast('Diploma de '+U.donde+'. ¡Felicitaciones, profe!',2200)}].concat(caf);
    if(!U.mat)return[{n:'Matricularte (semestre)',p:450000,d:'Luego asistes a '+CLASES+' clases para graduarte',run:it=>{if(!charge(it.p))return;U.mat=true;U.donde=curName();C.toast('¡Quedaste matriculado en '+U.donde+'! Ya puedes asistir a clase',2400)}}].concat(caf);
    return[{n:'Asistir a clase (2 horas)',p:0,d:'Clases vistas: '+U.cred+' de '+CLASES+' · gasta energía',run:()=>attendClass()}].concat(caf)},
  clinica:[{n:'Consulta médica',p:45000,d:'El médico te revisa y recuperas toda la energía',run:it=>{if(!charge(it.p))return;closeMenu();fade('En consulta…',()=>{C.setH(C.getH()+1);P.en=P.max;setTimeout(()=>C.toast('Estás como nuevo',1600),500)})}},
    {n:'Suero oral',p:4000,e:60},{n:'Vacuna contra la fiebre amarilla',p:0,msg:'Gratis en la red pública. ¡Quedaste protegido!'}],
  gimnasio:[{n:'Pase del día y entrenar 1 hora',p:25000,d:'Aguante +5 (hasta 200) · gasta energía',run:it=>train(it.p)},{n:'Batido de proteína',p:12000,e:45},{n:'Agua',p:3000,e:15}],
});
const menuItems=k=>{const m=MENUS[k];return typeof m==='function'?m():(m||[])};
// la casa del personaje: la cama (dormir, siesta, guardar) y la nevera (gratis)
MENUS.casa_cama=[{n:'Dormir hasta mañana',p:0,act:'sleep',d:'Recuperas toda la energía · amanece a las 6:00'},{n:'Echar una siesta',p:0,act:'nap',d:'Recuperas toda la energía · pasan 2 horas'},{n:'Guardar partida',p:0,act:'save',d:'Quedas guardado aquí, en tu casa'}];
MENUS.casa_nevera=[{n:'Agua fría',p:0,e:15},{n:'Jugo de corozo',p:0,e:28},{n:'Arroz con coco y pescado',p:0,e:70},{n:'Kumis',p:0,e:24}];

/* =========================================================================================
   2. ESTADO DEL JUGADOR: energía y vestimenta
   ========================================================================================= */
const P={en:100,max:100,spec:Object.assign({},C.heroSpec),cart:[],inv:[],uni:{mat:false,cred:0,grado:false,donde:''}};
// al cansarse sigue trotando hasta recuperar un poco de aire (sin esto arrancaba y frenaba a cada rato)
let tired=false;function canSprint(){if(P.en<=2)tired=true;else if(P.en>=15)tired=false;return !tired}
function rebuildPlayer(){const par=player.mesh.parent;const old=player.mesh;const nc=C.buildCharacter(Object.assign({},P.spec));
  nc.mesh.position.copy(old.position);nc.mesh.rotation.copy(old.rotation);if(par){par.remove(old);par.add(nc.mesh)}player.ch=nc;player.mesh=nc.mesh}

/* =========================================================================================
   3. TEXTURAS DE LETREROS (un atlas para todos los avisos de la calle)
   ========================================================================================= */
const SA=(function(){const W=2048,Hh=2048,c=document.createElement('canvas');c.width=W;c.height=Hh;const g=c.getContext('2d');const slots=[];const cw=512,chh=96;let n=0;
  function fit(t,maxW,size,font){g.font=`800 ${size}px ${font}`;while(g.measureText(t).width>maxW&&size>14){size-=2;g.font=`800 ${size}px ${font}`}return size}
  function sign(text,sub,bg,fg){const i=n++;const x=(i%4)*cw,y=Math.floor(i/4)*chh;g.save();g.translate(x,y);
    g.fillStyle=bg;g.fillRect(0,0,cw,chh);g.fillStyle='rgba(255,255,255,.18)';g.fillRect(0,0,cw,chh*.45);g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=8;g.strokeRect(4,4,cw-8,chh-8);
    g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';fit(text,cw-40,58,'Georgia, serif');g.fillText(text,cw/2,sub?chh*.42:chh/2);
    if(sub){g.font='700 24px sans-serif';g.globalAlpha=.85;g.fillText(sub.toUpperCase(),cw/2,chh*.8)}g.restore();
    const r=[x/W,1-(y+chh)/Hh,cw/W,chh/Hh];slots.push(r);return r}
  function stripes(colA,colB){const i=n++;const x=(i%4)*cw,y=Math.floor(i/4)*chh;for(let k=0;k<16;k++){g.fillStyle=k%2?colA:colB;g.fillRect(x+k*cw/16,y,cw/16,chh)}return[x/W,1-(y+chh)/Hh,cw/W,chh/Hh]}
  const tex=new THREE.CanvasTexture(c);tex.anisotropy=4;return{sign,stripes,tex,canvas:c}})();
const signR={};for(const k of FILLER)for(const nm of TYPES[k].names)signR[nm]=SA.sign(nm,TYPES[k].label,TYPES[k].bg,TYPES[k].fg);
// los lugares reales llevan de lejos el letrero del tipo; de cerca, una placa con su nombre (ver más abajo)
for(const k in TYPES)signR['#'+k]=SA.sign(TYPES[k].label,'',TYPES[k].bg,TYPES[k].fg);signR['#mall']=SA.sign('Centro comercial','','#17130f','#f0b429');
for(const m of MALLS)signR[m]=SA.sign(m,'Centro comercial','#17130f','#f0b429');
const awnR={};for(const k in TYPES)awnR[k]=SA.stripes(TYPES[k].bg,'#f4f1ea');

/* =========================================================================================
   4. UBICAR LOCALES EN LAS FACHADAS QUE DAN A LA CALLE
   ========================================================================================= */
const SHOPS=[];
function typeFor(zn){const r=rand();
    if(zn==='Centro Histórico'||zn==='San Diego')return r<.2?'recuerdos':r<.36?'restaurante':r<.48?'heladeria':r<.58?'ropa':r<.66?'joyeria':r<.76?'fritos':r<.86?'drogueria':'tienda';
    if(zn==='Getsemaní')return r<.3?'restaurante':r<.45?'fritos':r<.6?'tienda':r<.72?'recuerdos':r<.84?'heladeria':'panaderia';
    if(zn==='Bocagrande'||zn==='El Laguito'||zn==='Castillogrande')return r<.25?'restaurante':r<.4?'heladeria':r<.55?'ropa':r<.68?'drogueria':r<.8?'tienda':'recuerdos';
    return r<.3?'tienda':r<.45?'fritos':r<.58?'panaderia':r<.7?'drogueria':r<.82?'ropa':r<.9?'heladeria':'restaurante'}
(function(){const B=C.MAP.buildings;const taken=new Map();const cell=(x,z,s)=>Math.floor(x/s)+','+Math.floor(z/s);
  const order=B.map((b,i)=>i).sort((a,b)=>hash(a,77)-hash(b,77));const mallB=new Set();
  /* lugares reales: la puerta va en la fachada que da a la calle más cercana al punto de OpenStreetMap */
  const BGc=40,BGI=new Map();B.forEach((b,i)=>{if(b[1]&1)return;const p=b[3];let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(let k=0;k<p.length;k+=2){x0=Math.min(x0,p[k]);x1=Math.max(x1,p[k]);z0=Math.min(z0,p[k+1]);z1=Math.max(z1,p[k+1])}
    for(let gx=Math.floor(x0/BGc);gx<=Math.floor(x1/BGc);gx++)for(let gz=Math.floor(z0/BGc);gz<=Math.floor(z1/BGc);gz++){const k=gx+','+gz;let l=BGI.get(k);if(!l){l=[];BGI.set(k,l)}l.push(i)}});
  const DG=new Map(),dkey=(x,z)=>Math.floor(x/25)+','+Math.floor(z/25);
  const near=(x,z,r)=>{const i0=Math.floor(x/25),j0=Math.floor(z/25);for(let i=i0-1;i<=i0+1;i++)for(let j=j0-1;j<=j0+1;j++)for(const d of DG.get(i+','+j)||[])if(Math.hypot(d[0]-x,d[1]-z)<r)return true;return false};
  const addDoor=(x,z)=>{const k=dkey(x,z);let l=DG.get(k);if(!l){l=[];DG.set(k,l)}l.push([x,z])};
  for(const [cat,name,px,pz] of ((window.LUGARES&&LUGARES.lugares)||[])){
    if(cat==='cajero'||(cat!=='mall'&&!TYPES[cat]))continue;
    if(cat==='mall'&&/La Serrezuela/.test(name))continue;   // La Serrezuela tiene modelo propio (index.html) e interior redondo (buildSerrezuela)
    if(window.TIENDAS&&window.MARCAS&&MARCAS.es(name))continue;   // Ara, D1 y Olímpica tienen su modelo de marca (tiendas.js, en index.html)if(cat==='mall'&&!/comercial|mall|plaza/i.test(name))continue;
    const cand=[],seen=new Set(),gx=Math.floor(px/BGc),gz=Math.floor(pz/BGc);
    for(let i=gx-1;i<=gx+1;i++)for(let j=gz-1;j<=gz+1;j++)for(const bi of BGI.get(i+','+j)||[]){if(seen.has(bi))continue;seen.add(bi);const p=B[bi][3];const d=C.inPoly(p,px,pz)?0:polyDist(p,px,pz);if(d<30)cand.push([d,bi])}
    cand.sort((x,y)=>x[0]-y[0]);let door=null;
    for(const [,bi] of cand.slice(0,4)){const ds=doorsOf(B[bi][3],cat==='mall');ds.sort((x,y)=>Math.hypot(x.x-px,x.z-pz)-Math.hypot(y.x-px,y.z-pz));door=ds.find(d=>!near(d.x,d.z,3.4));if(door)break}
    if(!door)continue;addDoor(door.x,door.z);if(cat==='mall')mallB.add(cand[0][1]);
    SHOPS.push(Object.assign(door,{type:cat,name,real:true,mall:cat==='mall'}))}
  const REAL=SHOPS.length;
  // locales de barrio inventados (tiendas, fritos…) donde no hay lugares reales cerca
  for(const i of order){if(SHOPS.length>=REAL+110)break;if(mallB.has(i))continue;const b=B[i];if(b[1]&1)continue;const p=b[3];const a=Math.abs(C.signedArea(p));if(a<60||a>4000)continue;
    let cx=0,cz=0;for(let k=0;k<p.length;k+=2){cx+=p[k];cz+=p[k+1]}cx/=p.length/2;cz/=p.length/2;const zn=C.zoneName(cx,cz);
    const busy=zn==='Centro Histórico'||zn==='San Diego'||zn==='Getsemaní';const sp=busy?32:zn==='Bocagrande'?48:70;
    if(!busy&&hash(i,9)>.45)continue;const k=cell(cx,cz,sp);if(taken.has(k))continue;const d=edgeDoor(p,false);if(!d||near(d.x,d.z,25))continue;taken.set(k,1);addDoor(d.x,d.z);
    const type=typeFor(zn);const nm=TYPES[type].names[Math.floor(hash(i,13)*TYPES[type].names.length)];SHOPS.push(Object.assign(d,{type,name:nm}))}
  function polyDist(p,x,z){let d=1e9;const n=p.length/2;for(let i=0;i<n;i++){const j=(i+1)%n,ax=p[i*2],az=p[i*2+1],dx=p[j*2]-ax,dz=p[j*2+1]-az,l2=dx*dx+dz*dz||1;const t=clamp(((x-ax)*dx+(z-az)*dz)/l2,0,1);d=Math.min(d,Math.hypot(ax+dx*t-x,az+dz*t-z))}return d}
  // todas las puertas posibles de un edificio (en fachadas largas, varias a lo largo de la fachada)
  function doorsOf(p,big){const n=p.length/2,out=[];
    for(let k=0;k<n;k++){const j=(k+1)%n,ax=p[k*2],az=p[k*2+1],bx=p[j*2],bz=p[j*2+1];const L=Math.hypot(bx-ax,bz-az);if(L<(big?10:4.5))continue;
      let nx=(bz-az)/L,nz=-(bx-ax)/L;const mx=(ax+bx)/2,mz=(az+bz)/2;if(C.inPoly(p,mx+nx*.6,mz+nz*.6)){nx=-nx;nz=-nz}const ux=(bx-ax)/L,uz=(bz-az)/L;
      const offs=[0];if(!big)for(let o=4.4;o<L/2-2;o+=4.4)offs.push(o,-o);
      for(const o of offs){const wx=mx+ux*o,wz=mz+uz*o,dx=wx+nx*1.6,dz=wz+nz*1.6;if(!C.onLand(dx,dz)||C.solidAt(dx,dz))continue;if(!C.nearestRoad(dx,dz,big?16:11,s=>!s.walk))continue;
        out.push({x:dx,z:dz,wx,wz,nx,nz,len:big?L:Math.min(L,4.4),yaw:Math.atan2(nx,nz),gy:C.ground(wx,wz)})}}
    return out}
  // which edge of the footprint faces a street: door point on the sidewalk in front of it
  function edgeDoor(p,big){const n=p.length/2;let best=null,bs=-1;
    for(let k=0;k<n;k++){const j=(k+1)%n,ax=p[k*2],az=p[k*2+1],bx=p[j*2],bz=p[j*2+1];const L=Math.hypot(bx-ax,bz-az);if(L<(big?10:4.5))continue;
      let nx=(bz-az)/L,nz=-(bx-ax)/L;const mx=(ax+bx)/2,mz=(az+bz)/2;if(C.inPoly(p,mx+nx*.6,mz+nz*.6)){nx=-nx;nz=-nz}
      const dx=mx+nx*1.6,dz=mz+nz*1.6;if(!C.onLand(dx,dz)||C.solidAt(dx,dz))continue;const r=C.nearestRoad(dx,dz,big?16:11,s=>!s.walk);if(!r)continue;
      const sc=L-Math.hypot(r.x-dx,r.z-dz)*.5;if(sc>bs){bs=sc;best={x:dx,z:dz,wx:mx,wz:mz,nx,nz,len:L,yaw:Math.atan2(nx,nz),gy:C.ground(mx,mz)}}}
    return best}
})();

/* fachada: letrero, toldo de rayas y una puerta oscura — todo en un solo mesh (también para los locales de los barrios que se construyen al acercarse) */
let FM=null,FMD=null;
function buildFacades(list){const P=[],U=[],N=[],Pd=[],Nd=[];
  function quad(arr,nrm,a,b,c,d,uv,r){const pts=[a,b,c,d];const id=[0,1,2,0,2,3];for(const i of id){arr.push(pts[i].x,pts[i].y,pts[i].z);if(nrm)nrm.push(r.n.x,r.n.y,r.n.z);if(uv)U.push(uv[i][0],uv[i][1])}}
  for(const s of list){const n=V3(s.nx,0,s.nz),t=V3(s.nz,0,-s.nx);const w=V3(s.wx,s.gy,s.wz).addScaledVector(n,.06);
    const SW=s.mall?Math.min(14,s.len*.7):3.2,SH=s.mall?2.4:.72,sy=s.mall?7.2:3.35;const r=signR[s.real?'#'+(s.mall?'mall':s.type):s.name]||signR[s.mall?'#mall':'#'+s.type]||signR['#mall'];
    const uv=[[r[0],r[1]],[r[0]+r[2],r[1]],[r[0]+r[2],r[1]+r[3]],[r[0],r[1]+r[3]]];
    const p0=w.clone().addScaledVector(t,-SW/2).setY(s.gy+sy-SH/2),p1=w.clone().addScaledVector(t,SW/2).setY(s.gy+sy-SH/2);
    quad(P,N,p0,p1,p1.clone().setY(s.gy+sy+SH/2),p0.clone().setY(s.gy+sy+SH/2),uv,{n});
    if(!s.mall){// awning
      const ar=awnR[s.type];const auv=[[ar[0],ar[1]],[ar[0]+ar[2],ar[1]],[ar[0]+ar[2],ar[1]+ar[3]],[ar[0],ar[1]+ar[3]]];const AW=3.4,ay=2.95;
      const a0=w.clone().addScaledVector(t,-AW/2).setY(s.gy+ay),a1=w.clone().addScaledVector(t,AW/2).setY(s.gy+ay);const b1=a1.clone().addScaledVector(n,1.1).setY(s.gy+ay-.45),b0=a0.clone().addScaledVector(n,1.1).setY(s.gy+ay-.45);
      const an=V3(0,1,0).addScaledVector(n,.4).normalize();quad(P,N,b0,b1,a1,a0,auv,{n:an});
      const c0=b0.clone().setY(b0.y-.25),c1=b1.clone().setY(b1.y-.25);quad(P,N,c0,c1,b1,b0,auv,{n})}
    // dark doorway
    const DW=s.mall?4:1.5,DH=s.mall?3.4:2.5;const d0=w.clone().addScaledVector(n,.02).addScaledVector(t,-DW/2),d1=w.clone().addScaledVector(n,.02).addScaledVector(t,DW/2);
    const dd=[d0,d1,d1.clone().setY(s.gy+DH),d0.clone().setY(s.gy+DH)];for(const i of [0,1,2,0,2,3]){Pd.push(dd[i].x,dd[i].y,dd[i].z);Nd.push(n.x,n.y,n.z)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));
  if(!FM){FM=new THREE.MeshLambertMaterial({map:SA.tex,emissiveMap:SA.tex,emissive:0x000000,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2});C.nightMats.push(FM)}
  const mesh=new THREE.Mesh(g,FM);mesh.receiveShadow=true;
  const gd=new THREE.BufferGeometry();gd.setAttribute('position',new THREE.Float32BufferAttribute(Pd,3));gd.setAttribute('normal',new THREE.Float32BufferAttribute(Nd,3));
  if(!FMD){FMD=new THREE.MeshLambertMaterial({color:'#2a2018',emissive:0x000000,polygonOffset:true,polygonOffsetFactor:-1});C.nightMats.push(FMD)}
  return[mesh,new THREE.Mesh(gd,FMD)]}
buildFacades(SHOPS).forEach(m=>C.scene.add(m));

/* placas con el nombre real: un grupo fijo de letreros que se reasignan a los lugares reales más cercanos */
const PLATES=[],plateMats=[];
(function(){const geo=new THREE.PlaneGeometry(1,1);for(let i=0;i<40;i++){const c=document.createElement('canvas');c.width=512;c.height=128;const t=new THREE.CanvasTexture(c);t.anisotropy=4;
  const m=new THREE.MeshLambertMaterial({map:t,emissiveMap:t,emissive:0x000000,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-4});const me=new THREE.Mesh(geo,m);me.visible=false;C.scene.add(me);PLATES.push({mesh:me,c,t,shop:null});plateMats.push(m)}})();
function shopColors(s){const T=s.mall?{bg:'#17130f',fg:'#f0b429',label:'Centro comercial'}:TYPES[s.type];if(s.marca&&window.MARCAS){const M=MARCAS.C[s.marca];return{bg:M.bg,fg:M.fg,label:T.label}}if(s.type==='banco'){const b=brandOf(s.name);return{bg:b.bg,fg:b.fg,label:T.label}}return{bg:T.bg,fg:T.fg,label:T.label}}
function drawPlate(pl,s){const g=pl.c.getContext('2d'),W=512,H=128;const K=shopColors(s);
  g.fillStyle=K.bg;g.fillRect(0,0,W,H);g.fillStyle='rgba(255,255,255,.16)';g.fillRect(0,0,W,H*.45);g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=8;g.strokeRect(4,4,W-8,H-8);
  g.fillStyle=K.fg;g.textAlign='center';g.textBaseline='middle';let size=56;g.font=`800 ${size}px Georgia, serif`;while(g.measureText(s.name).width>W-40&&size>16){size-=2;g.font=`800 ${size}px Georgia, serif`}
  g.fillText(s.name,W/2,H*.42);g.font='700 22px sans-serif';g.globalAlpha=.85;g.fillText(K.label.toUpperCase(),W/2,H*.8);g.globalAlpha=1;pl.t.needsUpdate=true;
  const SW=s.mall?Math.min(14,s.len*.7):3.2,SH=s.mall?2.4:.72,sy=s.mall?7.2:3.35;
  pl.mesh.scale.set(SW,SH,1);pl.mesh.position.set(s.wx+s.nx*.1,s.gy+sy,s.wz+s.nz*.1);pl.mesh.rotation.set(0,Math.atan2(s.nx,s.nz),0);pl.mesh.visible=true}
let plT=0;
function updatePlates(dt){plT-=dt;if(plT>0)return;plT=.5;
  const want=SHOPS.filter(s=>s.real&&!s.marca&&Math.abs(s.x-player.x)<90&&Math.abs(s.z-player.z)<90).sort((a,b)=>dist2(a.x,a.z,player.x,player.z)-dist2(b.x,b.z,player.x,player.z)).slice(0,PLATES.length);
  const ws=new Set(want);for(const pl of PLATES)if(pl.shop&&!ws.has(pl.shop)){pl.shop.plate=null;pl.shop=null;pl.mesh.visible=false}
  for(const s of want){if(s.plate)continue;const pl=PLATES.find(q=>!q.shop);if(!pl)break;pl.shop=s;s.plate=pl;drawPlate(pl,s)}
  const nv=C.NIGHT.value;for(const m of plateMats)m.emissive.setRGB(nv*.75,nv*.75,nv*.75)}

/* marcadores de entrada (como los de los juegos de mundo abierto): solo los más cercanos */
const MK=[];{const g=new THREE.CylinderGeometry(.75,.75,1.2,24,1,true);g.translate(0,.6,0);const ring=new THREE.RingGeometry(.55,.75,24);ring.rotateX(-Math.PI/2);ring.translate(0,.06,0);
  for(let i=0;i<6;i++){const grp=new THREE.Group();const m1=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:0xffd23f,transparent:true,opacity:.28,depthWrite:false,side:THREE.DoubleSide,fog:false}));
    const m2=new THREE.Mesh(ring,new THREE.MeshBasicMaterial({color:0xffd23f,transparent:true,opacity:.85,depthWrite:false}));grp.add(m1,m2);grp.visible=false;C.scene.add(grp);MK.push(grp)}}
let nearShop=null,mkT=0;
function updateMarkers(dt,now){mkT-=dt;if(mkT<=0){mkT=.4;const list=SHOPS.map(s=>[s,dist2(s.x,s.z,player.x,player.z)]).filter(q=>q[1]<45).sort((a,b)=>a[1]-b[1]).slice(0,MK.length);
    MK.forEach((m,i)=>{const q=list[i];m.visible=!!q;if(q){m.position.set(q[0].x,C.ground(q[0].x,q[0].z),q[0].z);m.scale.setScalar(q[0].mall?1.6:1)}})}
  for(const m of MK)if(m.visible){m.children[0].material.opacity=.2+.12*Math.sin(now*4);m.rotation.y+=dt}
  nearShop=null;if(!player.car&&!player.ride&&!ENT)for(const s of SHOPS){if(Math.abs(s.x-player.x)<2.6&&Math.abs(s.z-player.z)<2.6&&dist2(s.x,s.z,player.x,player.z)<(s.mall?3:2.1)){nearShop=s;break}}}

/* =========================================================================================
   5. INTERIORES (otra escena; se construyen al entrar y se guardan)
   ========================================================================================= */
const IS=new THREE.Scene();IS.background=new THREE.Color('#1b1712');
const ihemi=new THREE.HemisphereLight(0xfff6e8,0x5b4b3a,.56);IS.add(ihemi);const isun=new THREE.DirectionalLight(0xfff0d8,.3);isun.position.set(3,10,6);IS.add(isun);
function canvasTex(w,h,draw,rep){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;if(rep)t.repeat.set(rep[0],rep[1]);return t}
const tileTex=(a,b,gr)=>canvasTex(256,256,(g,w,h)=>{for(let y=0;y<2;y++)for(let x=0;x<2;x++){g.fillStyle=(x+y)%2?a:b;g.fillRect(x*128,y*128,128,128);for(let k=0;k<300;k++){g.fillStyle=`rgba(${k%2?255:0},${k%2?255:0},${k%2?255:0},.04)`;g.fillRect(x*128+Math.random()*128,y*128+Math.random()*128,3,3)}}
  g.strokeStyle=gr||'rgba(0,0,0,.25)';g.lineWidth=4;for(let i=0;i<=2;i++){g.beginPath();g.moveTo(i*128,0);g.lineTo(i*128,h);g.stroke();g.beginPath();g.moveTo(0,i*128);g.lineTo(w,i*128);g.stroke()}});
const ML={};const lm=c=>ML[c]||(ML[c]=new THREE.MeshLambertMaterial({color:c}));
const glow=c=>new THREE.MeshBasicMaterial({color:c});
function signTex(text,sub,bg,fg){return canvasTex(512,128,(g,w,h)=>{g.fillStyle=bg;g.fillRect(0,0,w,h);g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';let s=56;g.font=`800 ${s}px Georgia,serif`;while(g.measureText(text).width>w-40){s-=2;g.font=`800 ${s}px Georgia,serif`}
  g.fillText(text,w/2,sub?h*.42:h/2);if(sub){g.font='700 22px sans-serif';g.fillText(sub.toUpperCase(),w/2,h*.8)}})}
function boxAt(grp,w,h,d,m,x,y,z,col){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y+h/2,z);grp.add(o);if(col)col.push({x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2});return o}
// many small product boxes in one instanced mesh
function products(grp,list){if(!list.length)return;const g=new THREE.BoxGeometry(1,1,1);const im=new THREE.InstancedMesh(g,new THREE.MeshLambertMaterial({color:'#ffffff'}),list.length);const o=new THREE.Object3D();
  list.forEach((p,i)=>{o.position.set(p[0],p[1]+p[4]/2,p[2]);o.scale.set(p[3],p[4],p[5]);o.rotation.set(0,0,0);o.updateMatrix();im.setMatrixAt(i,o.matrix);im.setColorAt(i,new THREE.Color(p[6]))});grp.add(im)}
const PCOLS=['#d32f2f','#f0b429','#1565c0','#2e7d32','#f28c28','#7b1fa2','#ffffff','#e4572e','#1f9aa6','#fdd835','#8d6e63','#c2185b'];
function shelf(grp,col,x,z,len,rot,prod){// gondola with 4 levels
  const w=rot?.6:len,d=rot?len:.6;boxAt(grp,w,1.7,d,lm('#cfd4d8'),x,0,z,col);
  for(let lv=0;lv<4;lv++){const y=.2+lv*.42;const n=Math.floor(len/.16);for(let k=0;k<n;k++){const t=-len/2+.08+k*len/n;if(Math.random()<.12)continue;const c=pick(PCOLS);const hh=.14+Math.random()*.16;
      for(const side of [-1,1]){const px=rot?x+side*.36:x+t,pz=rot?z+t:z+side*.36;prod.push([px,y+.0,pz,rot?.14:.12,hh,rot?.12:.14,c])}}}}
function fridge(grp,col,x,z,w,rotY,prod){const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=rotY;grp.add(g);boxAt(g,w,2.1,.8,lm('#e8ecef'),0,0,0);
  const glass=new THREE.Mesh(new THREE.PlaneGeometry(w-.15,1.8),new THREE.MeshBasicMaterial({color:'#bfe6ff',transparent:true,opacity:.25}));glass.position.set(0,1.1,.41);g.add(glass);
  const inner=new THREE.Mesh(new THREE.PlaneGeometry(w-.2,1.75),glow('#f4fbff'));inner.position.set(0,1.1,-.3);g.add(inner);
  const c=Math.cos(rotY),s=Math.sin(rotY);for(let lv=0;lv<4;lv++)for(let k=0;k<Math.floor(w/.13);k++){const lx=-w/2+.12+k*.13,ly=.35+lv*.42,lz=.05;prod.push([x+lx*c+lz*s,ly,z-lx*s+lz*c,.08,.26,.08,pick(PCOLS)])}
  const hw=rotY%Math.PI?(.8/2):w/2,hd=rotY%Math.PI?w/2:.4;col.push({x0:x-hw,x1:x+hw,z0:z-hd,z1:z+hd})}
function counter(grp,col,x,z,w,col2){boxAt(grp,w,1.0,.7,lm(col2||'#8a5a36'),x,0,z,col);boxAt(grp,w+.1,.05,.8,lm('#e8e2d4'),x,1.0,z);boxAt(grp,.4,.25,.3,lm('#2b2b2b'),x+w/2-.4,1.05,z)}
function table(grp,col,x,z,chairs){const t=new THREE.Mesh(new THREE.CylinderGeometry(.45,.45,.04,16),lm('#f4f1ea'));t.position.set(x,.74,z);grp.add(t);boxAt(grp,.06,.72,.06,lm('#9aa0a6'),x,0,z);col.push({x0:x-.45,x1:x+.45,z0:z-.45,z1:z+.45});
  const seats=[];for(let k=0;k<(chairs||4);k++){const a=k/(chairs||4)*TAU;const cx=x+Math.sin(a)*.8,cz=z+Math.cos(a)*.8;const ch=plasticChair();ch.position.set(cx,0,cz);ch.rotation.y=a+Math.PI;grp.add(ch);seats.push({x:cx,z:cz,yaw:a+Math.PI})}return seats}
let chairGeo=null;function plasticChair(){if(!chairGeo){const parts=[];const add=(w,h,d,x,y,z,rx)=>{const g=new THREE.BoxGeometry(w,h,d);if(rx)g.rotateX(rx);g.translate(x,y,z);parts.push(g.toNonIndexed())};
    add(.46,.04,.44,0,.45,0);add(.46,.42,.04,0,.7,-.22,-.12);for(const sx of [-.2,.2])for(const sz of [-.19,.19])add(.04,.45,.04,sx,.225,sz);
    const P=[];parts.forEach(g=>P.push(...g.attributes.position.array));chairGeo=new THREE.BufferGeometry();chairGeo.setAttribute('position',new THREE.Float32BufferAttribute(P,3));chairGeo.computeVertexNormals()}
  return new THREE.Mesh(chairGeo,lm('#f4f4f2'))}
function poster(grp,text,bg,fg,x,y,z,rotY,w){const m=new THREE.Mesh(new THREE.PlaneGeometry(w||1.6,(w||1.6)/4),new THREE.MeshBasicMaterial({map:signTex(text,'',bg,fg)}));m.position.set(x,y,z);m.rotation.y=rotY;grp.add(m);return m}
function room(grp,w,d,h,wall,floorT,opts){opts=opts||{};const fl=new THREE.Mesh(new THREE.PlaneGeometry(w,d),new THREE.MeshPhongMaterial({map:floorT,shininess:opts.shiny||30,specular:0x333333}));fl.rotation.x=-Math.PI/2;floorT.repeat.set(w/1.2,d/1.2);grp.add(fl);
  const wm=new THREE.MeshLambertMaterial({color:wall,side:THREE.BackSide});const box=new THREE.Mesh(new THREE.BoxGeometry(w,h+.1,d),wm);box.position.y=h/2-.1;grp.add(box);
  const dado=lm('#'+new THREE.Color(wall).multiplyScalar(.72).getHexString());for(const [bw,bd,bx,bz] of [[w,.03,0,-d/2+.015],[w,.03,0,d/2-.015],[.03,d,-w/2+.015,0],[.03,d,w/2-.015,0]])boxAt(grp,bw,1.1,bd,dado,bx,0,bz);
  for(let k=0;k<Math.floor(w/3);k++){const fr=new THREE.Mesh(new THREE.PlaneGeometry(.9,.65),lm(pick(['#1f9aa6','#e4572e','#f0b429','#2e7d32','#7b1fa2'])));fr.position.set(-w/2+1.8+k*3,2.1,-d/2+.03);if(Math.abs(fr.position.x)>1.9)grp.add(fr)}
  // baseboard and ceiling lights
  for(const [bw,bd,bx,bz] of [[w,.04,0,-d/2+.02],[w,.04,0,d/2-.02],[.04,d,-w/2+.02,0],[.04,d,w/2-.02,0]])boxAt(grp,bw,.12,bd,lm('#6b5b4a'),bx,0,bz);
  for(let x=-w/2+2;x<w/2-1;x+=3.2)for(let z=-d/2+2;z<d/2-1;z+=3.2){const l=new THREE.Mesh(new THREE.BoxGeometry(1.2,.04,.3),glow('#fffdf2'));l.position.set(x,h-.03,z);grp.add(l)}
  // door (back to the street) with daylight behind it
  const door=new THREE.Mesh(new THREE.PlaneGeometry(opts.doorW||1.6,2.5),glow('#fff3cf'));door.position.set(0,1.25,d/2-.01);door.rotation.y=Math.PI;grp.add(door);
  return{w,d,h}}

const CLERK_OUT=[];
/* ---------- autoservicio: productos que se toman (F), canasta, caja y mochila ---------- */
// item: n name, p price, e energy, c display colour; drink/eat = goes to the backpack and is consumed with B; o = clothes worn when paid
const IT=(n,p,e,c,x)=>Object.assign({n,p,e,c},x||{});
const D={cola:IT('Gaseosa cola',2500,22,'#4a1c10',{drink:1}),naranja:IT('Gaseosa naranja',2500,22,'#f28c28',{drink:1}),uva:IT('Gaseosa de uva',2500,22,'#6a1b9a',{drink:1}),
  agua:IT('Botella de agua',1500,15,'#bfe6ff',{drink:1}),mango:IT('Jugo de mango',3000,26,'#f0b429',{drink:1}),corozo:IT('Jugo de corozo',3000,28,'#b71c1c',{drink:1}),
  kumis:IT('Kumis',2800,24,'#f4f1ea',{drink:1}),malta:IT('Malta',2500,25,'#3b1d0a',{drink:1}),energ:IT('Bebida energizante',6000,80,'#2e7d32',{drink:1}),suero:IT('Suero oral',4000,60,'#4fc3f7',{drink:1}),
  limonada:IT('Limonada de coco',5000,30,'#f4f1ea',{drink:1})};
const F=(n,p,e,c)=>IT(n,p,e,c,{eat:1}),G=(n,p,c,msg)=>IT(n,p,0,c,{msg});
const CAT={
  tienda:{fridges:[[D.cola,D.naranja],[D.agua,D.mango],[D.kumis,D.malta]],
    counter:[F('Chupeta',500,6,'#e4572e'),F('Chocolatina',1500,14,'#6b3a1e'),F('Cocada',2000,20,'#f3e2b0'),F('Bolsita de maní',1500,14,'#c8843c')],
    wall:[F('Paquete de papitas',2500,18,'#f0b429'),F('Galletas',2000,18,'#1565c0'),F('Pan tajado',4500,30,'#e3b26a'),G('Libra de arroz',3000,'#f4f1ea','Pa’l almuerzo de la casa'),G('Aceite',9000,'#f2c01e','Para fritar los patacones')],
    gondola:[G('Lata de atún',6000,'#1f9aa6','Pa’l arroz con atún'),G('Panela',3500,'#8d5a2b','Para la aguapanela'),G('Café molido',8000,'#3b1d0a','Tinto pa’ toda la semana'),G('Papel higiénico',5000,'#ffffff','Nunca sobra')]},
  panaderia:{fridges:[[D.kumis,D.mango],[D.cola,D.agua]],
    counter:[F('Pan de coco',2000,20,'#e3b26a'),F('Pan de queso',1500,18,'#f2c14e'),F('Pastel de pollo',4500,40,'#c8843c'),F('Torta de plátano',5000,42,'#a0522d'),F('Tinto (café)',1000,15,'#3b1d0a')],
    wall:[F('Galletas de soda',2500,18,'#f4f1ea'),F('Mantecada',2500,22,'#f2c14e'),F('Roscones',3000,24,'#c8843c')]},
  drogueria:{fridges:[[D.suero,D.energ]],
    counter:[F('Chicles',1000,4,'#81d4fa'),G('Pastillas para la tos',3500,'#c2185b','Ya no vas a toser')],
    wall:[G('Bloqueador solar',25000,'#f0b429','Ya no te vas a quemar con este sol'),F('Vitaminas',20000,30,'#ff7043'),G('Curitas',4000,'#e8b796','Por si te caes corriendo'),G('Acetaminofén',3000,'#1565c0','Para el dolor de cabeza'),G('Crema dental',6000,'#e53935','Sonrisa caribeña')],
    gondola:[G('Pañitos húmedos',7000,'#90caf9','Para el calor'),G('Champú',12000,'#7b1fa2','El pelo bien bonito'),G('Alcohol',5000,'#e0f7fa','Pa’ desinfectar'),G('Tapabocas',2000,'#4fc3f7','Por si acaso')]},
  heladeria:{fridges:[[D.agua,D.cola]],freezer:[F('Paleta de mango',4000,22,'#f0b429'),F('Paleta de coco',4000,22,'#f4f1ea'),F('Paleta de mora',4000,22,'#7b1fa2'),F('Bolis de tamarindo',800,10,'#8d5a2b')]},
  fritos:{fridges:[[D.cola,D.corozo]]},
  restaurante:{fridges:[[D.limonada,D.corozo]]},
};
const SELF=new Set(['tienda','panaderia','drogueria','supermercado']);
CAT.supermercado=CAT.tienda;CAT.comidas=CAT.fritos;CAT.cafe=CAT.panaderia;
let botGeo=null;
function bottles(grp,list){if(!list.length)return;if(!botGeo)botGeo=new THREE.CylinderGeometry(.034,.04,.26,8).translate(0,.13,0);const im=new THREE.InstancedMesh(botGeo,new THREE.MeshLambertMaterial({color:'#ffffff'}),list.length);const o=new THREE.Object3D();
  list.forEach((b,i)=>{o.position.set(b[0],b[1],b[2]);o.updateMatrix();im.setMatrixAt(i,o.matrix);im.setColorAt(i,new THREE.Color(b[3]))});grp.add(im)}
// world position of a point given in a rotated group's local frame
const loc=(x,z,rotY,lx,lz)=>({x:x+lx*Math.cos(rotY)+lz*Math.sin(rotY),z:z-lx*Math.sin(rotY)+lz*Math.cos(rotY)});
// glass-door fridge with two drinks (left / right half); the shopper stands in front of each half
function drinkFridge(grp,col,x,z,rotY,pair,bot,picks){const w=1.4,g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=rotY;grp.add(g);const fm=lm('#e8ecef');boxAt(g,w,2.1,.06,fm,0,0,-.35);for(const e of [-1,1])boxAt(g,.06,2.1,.75,fm,e*(w/2-.03),0,0);boxAt(g,w,.14,.75,fm,0,1.96,0);boxAt(g,w,.22,.75,fm,0,0,0);
  for(let lv=0;lv<4;lv++)boxAt(g,w-.1,.02,.62,lm('#c8d0d6'),0,.26+lv*.42,-.02);
  const inner=new THREE.Mesh(new THREE.PlaneGeometry(w-.2,1.75),glow('#f4fbff'));inner.position.set(0,1.1,-.28);g.add(inner);
  const glass=new THREE.Mesh(new THREE.PlaneGeometry(w-.12,1.8),new THREE.MeshBasicMaterial({color:'#bfe6ff',transparent:true,opacity:.22,depthWrite:false}));glass.position.set(0,1.1,.39);g.add(glass);
  boxAt(g,.03,1.8,.04,lm('#b0b4b8'),0,.2,.39);const top=new THREE.Mesh(new THREE.PlaneGeometry(w-.1,.22),new THREE.MeshBasicMaterial({map:signTex('Bien fría','',  '#d32f2f','#fff')}));top.position.set(0,1.98,.385);g.add(top);
  pair.forEach((it,h)=>{const x0=h?.05:-w/2+.12;for(let lv=0;lv<4;lv++)for(let k=0;k<7;k++){const p=loc(x,z,rotY,x0+k*.085,.05+(k%2)*.07);bot.push([p.x,.28+lv*.42,p.z,it.c])}
    const sp=loc(x,z,rotY,h?w/4:-w/4,1.0);picks.push({x:sp.x,z:sp.z,item:it,where:'la nevera'})});
  const c=Math.abs(Math.sin(rotY))>.5;col.push(c?{x0:x-.4,x1:x+.4,z0:z-w/2,z1:z+w/2}:{x0:x-w/2,x1:x+w/2,z0:z-.4,z1:z+.4})}
// wall shelf along z (side -1 left wall, +1 right wall) split into one zone per item
function wallShelf(grp,col,side,w,z0,z1,items,prod,picks){const x=side*(w/2-.3),L=z1-z0,n=items.length;boxAt(grp,.5,2.2,L,lm('#cfd4d8'),x,0,(z0+z1)/2,col);
  items.forEach((it,i)=>{const za=z0+i*L/n,zb=za+L/n;for(let lv=0;lv<5;lv++)for(let zz=za+.1;zz<zb-.06;zz+=.15)prod.push([side*(w/2-.42),.15+lv*.42,zz,.14,.12+(lv%2)*.08,.11,it.c]);
    picks.push({x:side*(w/2-1.15),z:(za+zb)/2,item:it,where:'el estante'})})}
// gondola along z with two items on each side
function gondola(grp,col,x,z0,z1,items,prod,picks){const L=z1-z0;boxAt(grp,.6,1.6,L,lm('#cfd4d8'),x,0,(z0+z1)/2,col);
  items.forEach((it,i)=>{const side=i<2?-1:1,half=i%2,za=z0+half*L/2,zb=za+L/2;for(let lv=0;lv<4;lv++)for(let zz=za+.1;zz<zb-.06;zz+=.15)prod.push([x+side*.36,.2+lv*.4,zz,.12,.14+(lv%2)*.06,.12,it.c]);
    picks.push({x:x+side*1.0,z:(za+zb)/2,item:it,where:'la góndola'})})}
// glass jars / bread tray on the counter top, picked from in front of the counter
function counterGoods(grp,cx,cz,xs,items,bread,picks){const jar=new THREE.MeshPhongMaterial({color:'#e8f6ff',transparent:true,opacity:.35,shininess:90,depthWrite:false});
  items.forEach((it,i)=>{const x=xs[i];if(bread){boxAt(grp,.42,.04,.32,lm('#c0a070'),x,1.05,cz);for(let k=0;k<5;k++)boxAt(grp,.12,.07,.1,lm(it.c),x-.14+(k%3)*.14,1.09,cz-.08+Math.floor(k/3)*.15)}
    else{boxAt(grp,.2,.18,.2,lm(it.c),x,1.05,cz);const j=new THREE.Mesh(new THREE.CylinderGeometry(.13,.13,.32,12),jar);j.position.set(x,1.21,cz);grp.add(j);boxAt(grp,.28,.04,.28,lm('#c62828'),x,1.37,cz)}
    picks.push({x,z:cz+1.0,item:it,where:'el mostrador'})})}
// chest freezer (along x) with ice pops, one zone per item on the front side
function freezer(grp,col,x0,x1,z,items,prod,picks){const L=x1-x0,n=items.length;boxAt(grp,L,.85,.8,lm('#f4f6f8'),(x0+x1)/2,0,z,col);const lid=new THREE.Mesh(new THREE.BoxGeometry(L-.08,.02,.72),new THREE.MeshPhongMaterial({color:'#d6f0ff',transparent:true,opacity:.35,shininess:90,depthWrite:false}));lid.position.set((x0+x1)/2,.87,z);grp.add(lid);
  items.forEach((it,i)=>{const xa=x0+i*L/n;for(let k=0;k<8;k++)prod.push([xa+.1+(k%4)*(L/n-.2)/3,.72,z-.2+Math.floor(k/4)*.3,.06,.04,.16,it.c]);picks.push({x:xa+L/n/2,z:z+.95,item:it,where:'el congelador'})})}
function hangingClothes(grp,col,x,z,len,rot,cols){boxAt(grp,rot?.05:len,.05,rot?len:.05,lm('#b0b4b8'),x,1.55,z);for(const e of [-1,1])boxAt(grp,.05,1.6,.05,lm('#b0b4b8'),rot?x:x+e*len/2,0,rot?z+e*len/2:z);
  const prod=[];const n=Math.floor(len/.12);for(let k=0;k<n;k++){const t=-len/2+.06+k*len/n;const c=cols?cols[Math.min(cols.length-1,Math.floor((k/n)*cols.length))]:pick(PCOLS);prod.push([rot?x:x+t,.75,rot?z+t:z,rot?.42:.04,.75,rot?.04:.42,c])}products(grp,prod);col.push({x0:x-(rot?.3:len/2),x1:x+(rot?.3:len/2),z0:z-(rot?len/2:.3),z1:z+(rot?len/2:.3)})}
// clothes and souvenirs: each rack half shows one item of the shop's menu in its colour
function rackItems(type){return(MENUS[type]||[]).filter(it=>it.p>0&&it.o&&!it.o.glasses&&!it.o.chain).map(it=>Object.assign({},it,{c:it.o.top||it.o.bottom||it.o.shoes||it.o.hatC||it.o.backpack||(it.o.hat==='vueltiao'?'#efe6cc':'#888')}))}

function buildShop(type){const T=TYPES[type];const grp=new THREE.Group();const col=[];const prod=[],bot=[],picks=[];const [w,d]=T.room;const fl=type==='restaurante'?['#9c5f3a','#ad6f48']:T.floor||['#efe9dc','#e2dccd'];const R=room(grp,w,d,T.h||3.4,T.wall,tileTex(fl[0],fl[1]));
  let menusX=null;const clerks=[],extra={};
  const spots=[],seats=[];let clerk={x:0,z:-d/2+1.0,yaw:0},buy={x:0,z:-d/2+2.1},caja=null;const K=CAT[type]||{};
  const posterM=poster(grp,T.names[0],T.bg,T.fg,0,(T.h||3.4)-.65,-d/2+.02,0,3.2);
  if(SELF.has(type)){const cz=-d/2+1.6;counter(grp,col,0,cz,3.4);caja={x:1.3,z:cz+1.0};buy=caja;
    counterGoods(grp,0,cz,[-1.45,-.95,-.45,.05,.55].slice(0,K.counter.length),K.counter,type==='panaderia',picks);
    if(type==='panaderia'){const v=new THREE.Mesh(new THREE.BoxGeometry(2.6,.45,.5),new THREE.MeshBasicMaterial({color:'#ffe9b8',transparent:true,opacity:.28,depthWrite:false}));v.position.set(-.45,1.3,cz);grp.add(v)}
    const fz=K.fridges.length===3?[-1.7,-.2,1.3]:K.fridges.length===2?[-1.5,0]:[-1.6];
    K.fridges.forEach((pair,i)=>drinkFridge(grp,col,-w/2+.42,fz[i],Math.PI/2,pair,bot,picks));
    const lz0=fz[fz.length-1]+.85;if(type==='drogueria')wallShelf(grp,col,-1,w,lz0,d/2-1.5,[F('Pastillas de menta',1500,6,'#a5d6a7'),G('Repelente',15000,'#ffb74d','Los mosquitos ya no te pican')],prod,picks);
    wallShelf(grp,col,1,w,-d/2+2.3,d/2-1.3,K.wall,prod,picks);
    if(K.gondola)gondola(grp,col,.4,-d/2+3.4,d/2-3.0,K.gondola,prod,picks);
    spots.push([-1.5,1.6],[2,-.4],[-1.8,-1.2],[1.6,2.4])}
  else if(type==='fritos'||type==='comidas'||type==='heladeria'){counter(grp,col,0,-d/2+1.6,4,type==='heladeria'?'#f48fb1':'#e4572e');
    if(type==='heladeria'){for(let k=0;k<10;k++)prod.push([-1.6+k*.36,1.0,-d/2+1.5,.3,.08,.3,pick(['#fff3e0','#f8bbd0','#c8e6c9','#ffe082','#d7ccc8','#b39ddb'])]);
      drinkFridge(grp,col,w/2-.42,-d/2+2.3,-Math.PI/2,K.fridges[0],bot,picks);freezer(grp,col,-w/2+.5,-w/2+3.1,-.75,K.freezer,prod,picks)}
    else{for(let k=0;k<14;k++)prod.push([-1.7+Math.random()*3.4,1.0,-d/2+1.45+Math.random()*.2,.16,.07,.16,pick(['#e3a33a','#c8843c','#f2c14e'])]);const pot=new THREE.Mesh(new THREE.CylinderGeometry(.35,.3,.3,16),lm('#3a3a3a'));pot.position.set(-1.2,-0.0+1.0+.15,-d/2+.7);grp.add(pot);
      drinkFridge(grp,col,-w/2+.42,-.2,Math.PI/2,K.fridges[0],bot,picks)}
    seats.push(...table(grp,col,type==='heladeria'?-1.4:-1.2,1.6,3),...table(grp,col,1.7,1.6,3));spots.push([0,2.6],[1.6,-.4])}
  else if(type==='restaurante'){counter(grp,col,-w/2+2.6,-d/2+1.5,3.6);poster(grp,'Comida típica cartagenera','#2e7d32','#fff8e1',w/2-2.2,2.3,-d/2+.03,0,2.6);
    drinkFridge(grp,col,w/2-.42,-d/2+2.2,-Math.PI/2,K.fridges[0],bot,picks);
    for(const [x,z] of [[-3,-1],[0,-1.2],[3,-.6],[-3,2],[0,2.2],[3,2.4]])seats.push(...table(grp,col,x,z,4));spots.push([0,4.3],[-4.5,.5],[4.5,.5])}
  else if(type==='ropa'||type==='recuerdos'||type==='joyeria'){counter(grp,col,w/2-2.2,-d/2+1.5,2.6,type==='joyeria'?'#0b5d3b':'#6b4a2b');buy={x:w/2-2.2,z:-d/2+2.6};clerk={x:w/2-2.2,z:-d/2+.9,yaw:0};
    if(type==='joyeria'){for(const x of [-2.2,0,2.2]){const v=new THREE.Mesh(new THREE.BoxGeometry(1.6,.35,.7),new THREE.MeshPhongMaterial({color:'#dff7ef',transparent:true,opacity:.35,shininess:90}));v.position.set(x,1.1,.4);grp.add(v);boxAt(grp,1.6,.95,.7,lm('#2b2b2b'),x,0,.4,col);
      for(let k=0;k<8;k++)prod.push([x-.6+k*.17,.97,.4,.06,.04,.06,k%2?'#0f9d58':'#f6d365'])}}
    else{caja=buy;const its=rackItems(type);const racks=type==='ropa'?[[-w/2+.6,-.5,d-4.5,true],[-1.6,1.2,3,false],[1.6,1.2,3,false],[-1.6,3.4,3,false],[1.6,3.4,2.4,false]]:[[-w/2+.6,-.3,d-4.5,true],[-1.4,1.4,2.6,false],[1.4,1.4,2.6,false]];let k=0;
      for(const [x,z,L,r] of racks){const two=its.slice(k,k+2);k+=2;if(!two.length){hangingClothes(grp,col,x,z,L,r);continue}hangingClothes(grp,col,x,z,L,r,two.map(i=>i.c));
        two.forEach((it,h)=>{const off=two.length===1?0:(h?L/4:-L/4);picks.push(r?{x:x+.95,z:z+off,item:it,where:'el exhibidor'}:{x:x+off,z:z+.95,item:it,where:'el exhibidor'})})}
      if(type==='recuerdos'){for(let q=0;q<8;q++){const h=new THREE.Mesh(new THREE.CylinderGeometry(.3,.33,.05,18),lm('#efe6cc'));h.position.set(w/2-.4,.6+q*.25,1.2+(q%4)*.7);h.rotation.z=Math.PI/2;grp.add(h)}}}
    // mirror
    const mir=new THREE.Mesh(new THREE.PlaneGeometry(1.2,2),new THREE.MeshPhongMaterial({color:'#9fb7c4',shininess:120,specular:0xffffff}));mir.position.set(-w/2+.03,1.2,-d/2+1.5);mir.rotation.y=Math.PI/2;grp.add(mir);
    spots.push([0,0],[-.5,2.3],[2,1.8],[-2,-2])}
  else if(type==='banco'){// ventanillas con vidrio al fondo, fila con cintas, asesor a un lado y sillas de espera
    const cz=-d/2+1.5;counter(grp,col,-1.5,cz,7,'#d9d4cc');const gm=new THREE.MeshPhongMaterial({color:'#cfe8f2',transparent:true,opacity:.3,shininess:90});
    for(const x of [-5,-2.7,-.3,2])boxAt(grp,.05,1.0,.65,gm,x,1.05,cz);boxAt(grp,7,.05,.7,lm('#bdb6aa'),-1.5,2.05,cz);
    clerk={x:-1.5,z:-d/2+.8,yaw:0};buy={x:-1.5,z:cz+1.1};clerks.push({x:-3.9,z:-d/2+.8,yaw:0});
    for(let k=0;k<4;k++){const x=-4+k*1.6;const po=new THREE.Mesh(new THREE.CylinderGeometry(.05,.07,1,8),lm('#b0b4b8'));po.position.set(x,.5,1.2);grp.add(po);if(k<3)boxAt(grp,1.5,.06,.02,lm('#c62828'),x+.8,.88,1.2)}
    boxAt(grp,1.8,.75,.8,lm('#6b4a2b'),w/2-2.2,0,.4,col);boxAt(grp,.6,.4,.05,lm('#222'),w/2-2.2,.75,.15);clerks.push({x:w/2-2.2,z:-.4,yaw:0});
    for(let k=0;k<4;k++){const x=-5.2+k*.7,z=3.6;const ch=plasticChair();ch.position.set(x,0,z);ch.rotation.y=Math.PI;grp.add(ch);seats.push({x,z,yaw:Math.PI})}
    boxAt(grp,.8,1.7,.6,lm('#37474f'),w/2-.5,0,-d/2+3.4,col);const sc=new THREE.Mesh(new THREE.PlaneGeometry(.45,.32),glow('#4fc3f7'));sc.position.set(w/2-.81,1.3,-d/2+3.4);sc.rotation.y=-Math.PI/2;grp.add(sc);
    menusX=[{at:buy,menu:'banco_caja',suffix:'Caja'},{at:{x:w/2-2.2,z:1.5},menu:'banco_asesor',suffix:'Asesor'}];spots.push([3,3],[-1,2.6],[1.5,-1.6])}
  else if(type==='bar'){const cz=-d/2+1.5;counter(grp,col,0,cz,5,'#3e2723');
    for(const y of [1.5,1.95])boxAt(grp,5,.05,.35,lm('#5d4037'),0,y,-d/2+.2);
    for(let k=0;k<26;k++)prod.push([-2.4+(k>>1)*.37+(k&1)*.16,1.55+(k&1)*.45,-d/2+.2,.07,.3,.07,pick(['#7a4a12','#2e7d32','#d7ccc8','#b71c1c','#f9a825'])]);
    const ne=new THREE.Mesh(new THREE.PlaneGeometry(2.4,.4),glow('#ff7043'));ne.position.set(-w/2+.03,2.2,0);ne.rotation.y=Math.PI/2;grp.add(ne);
    for(const x of [-2,-1.2,1.2,2]){const st2=new THREE.Mesh(new THREE.CylinderGeometry(.2,.2,.75,10),lm('#8d6e63'));st2.position.set(x,.375,cz+.75);grp.add(st2)}
    for(const [x,z] of [[-2.8,.8],[2.8,.8],[-2.6,3.4],[2.6,3.4]])seats.push(...table(grp,col,x,z,3));extra.dim=.55;spots.push([0,1.2],[0,3.8],[-3.8,2.2],[3.8,2.2])}
  else if(type==='discoteca'){extra.dim=.22;extra.disco=[];extra.floor={x0:-4,x1:4,z0:-3,z1:4};
    for(let i=0;i<8;i++)for(let j=0;j<7;j++){const m=new THREE.MeshBasicMaterial({color:'#222222'});const t=new THREE.Mesh(new THREE.PlaneGeometry(.96,.96),m);t.rotation.x=-Math.PI/2;t.position.set(-3.5+i,.012,-2.5+j);grp.add(t);extra.disco.push(m)}
    boxAt(grp,3.2,1.1,1.1,lm('#202020'),0,0,-d/2+1.2,col);const dj=new THREE.Mesh(new THREE.PlaneGeometry(3,.25),glow('#00e5ff'));dj.position.set(0,1.0,-d/2+1.76);grp.add(dj);
    for(const sx of [-1,1]){boxAt(grp,1,2.2,.9,lm('#111111'),sx*2.6,0,-d/2+.8,col);for(const y of [.6,1.5]){const sp=new THREE.Mesh(new THREE.CircleGeometry(.32,16),lm('#333333'));sp.position.set(sx*2.6,y,-d/2+1.26);grp.add(sp)}}
    counter(grp,col,-5.2,-d/2+1.5,3.6,'#3a1d5c');clerk={x:-5.2,z:-d/2+.8,yaw:0};buy={x:-5.2,z:-d/2+2.6};
    for(let k=0;k<18;k++)prod.push([-6.8+(k>>1)*.36,1.55+(k&1)*.45,-d/2+.2,.07,.3,.07,pick(['#7a4a12','#2e7d32','#d7ccc8','#ff4fd8','#00e5ff'])]);for(const y of [1.5,1.95])boxAt(grp,3.6,.05,.35,lm('#2a1640'),-5.2,y,-d/2+.2);
    for(const z of [-3,0,3]){boxAt(grp,1.2,.45,2.2,lm('#4a148c'),w/2-1,0,z,col);boxAt(grp,.3,.9,2.2,lm('#38006b'),w/2-.3,0,z);boxAt(grp,.8,.5,.8,lm('#111111'),w/2-2.4,0,z,col);seats.push({x:w/2-1,z:z-.5,yaw:-Math.PI/2},{x:w/2-1,z:z+.5,yaw:-Math.PI/2})}
    extra.lights=[];for(const c of [0xff2bd6,0x00e5ff,0xfff200]){const l=new THREE.PointLight(c,1.6,15);l.position.set(0,3.8,0);grp.add(l);extra.lights.push(l)}
    spots.push([-5.5,2],[-5.5,5],[0,6],[4,6]);clerks.push({x:0,z:-d/2+.5,yaw:0})}
  else if(type==='taller'){const cz=-d/2+1.5;counter(grp,col,w/2-2.2,cz,2.6,'#455a64');buy={x:w/2-2.2,z:cz+1.1};clerk={x:w/2-2.2,z:cz-.7,yaw:0};
    for(const sx of [-1,1])boxAt(grp,.3,2.4,.3,lm('#c62828'),-2+sx*1.7,0,-1,col);boxAt(grp,3.4,.12,4.4,lm('#9e9e9e'),-2,1.2,-1);
    boxAt(grp,1.8,.6,4,lm('#1565c0'),-2,1.42,-1);boxAt(grp,1.6,.5,2,lm('#90caf9'),-2,2.02,-1.2);
    for(const [wx,wz] of [[-.95,.4],[.95,.4],[-.95,-2.4],[.95,-2.4]]){const wh=new THREE.Mesh(new THREE.CylinderGeometry(.33,.33,.22,14),lm('#1b1b1b'));wh.rotation.z=Math.PI/2;wh.position.set(-2+wx,1.45,-1+wz);grp.add(wh)}
    for(let k=0;k<5;k++){const t=new THREE.Mesh(new THREE.TorusGeometry(.32,.13,8,16),lm('#1b1b1b'));t.rotation.x=Math.PI/2;t.position.set(-w/2+.7,.13+k*.26,3.2);grp.add(t)}col.push({x0:-w/2+.2,x1:-w/2+1.2,z0:2.7,z1:3.7});
    boxAt(grp,.08,1.4,3,lm('#6d4c41'),w/2-.06,.9,1.8);for(let k=0;k<10;k++)prod.push([w/2-.14,1.1+(k%3)*.4,.6+k*.25,.05,.25,.06,pick(['#b0b4b8','#c62828','#ffb300'])]);
    const oil=new THREE.Mesh(new THREE.CircleGeometry(.9,16),new THREE.MeshBasicMaterial({color:'#2b2b2b',transparent:true,opacity:.45}));oil.rotation.x=-Math.PI/2;oil.position.set(-2,.015,2.4);grp.add(oil);
    spots.push([2,2.5],[-4.5,1],[1,-3])}
  else if(type==='universidad'){const bd=new THREE.Mesh(new THREE.PlaneGeometry(4.5,1.5),lm('#f8f8f4'));bd.position.set(-1.5,1.6,-d/2+.04);grp.add(bd);
    boxAt(grp,1.6,.75,.7,lm('#6b4a2b'),-1.5,0,-d/2+1.8,col);clerk={x:-1.5,z:-d/2+1.0,yaw:0};
    counter(grp,col,w/2-2.2,d/2-3.4,2.4,'#1b5e20');buy={x:w/2-2.2,z:d/2-2.3};clerks.push({x:w/2-2.2,z:d/2-4.1,yaw:0});
    for(let r=0;r<3;r++)for(let c=0;c<4;c++){const x=-5+c*1.9,z=-2+r*1.7;boxAt(grp,.8,.72,.5,lm('#a1887f'),x,0,z,col);const ch=plasticChair();ch.position.set(x,0,z+.55);ch.rotation.y=Math.PI;grp.add(ch);seats.push({x,z:z+.55,yaw:Math.PI})}
    menusX=[{at:buy,menu:'universidad',suffix:'Admisiones'}];spots.push([3,-1],[4.5,1.5],[-6,3.6])}
  else if(type==='hotel'){const cz=-d/2+1.6;counter(grp,col,0,cz,4,'#4e342e');
    for(let k=0;k<12;k++)prod.push([-1.4+(k%6)*.55,1.6+Math.floor(k/6)*.35,-d/2+.08,.12,.18,.04,'#c9a227']);
    const rug=new THREE.Mesh(new THREE.PlaneGeometry(5,4),lm('#8d2f2f'));rug.rotation.x=-Math.PI/2;rug.position.set(0,.01,1.6);grp.add(rug);
    for(const sx of [-1,1]){boxAt(grp,1,.45,2.6,lm('#efe3c8'),sx*(w/2-1.4),0,1.4,col);boxAt(grp,.3,.9,2.6,lm('#e3d5b5'),sx*(w/2-.75),0,1.4);seats.push({x:sx*(w/2-1.4),z:.8,yaw:-sx*Math.PI/2},{x:sx*(w/2-1.4),z:2,yaw:-sx*Math.PI/2})}
    for(const [x,z] of [[-w/2+.6,-d/2+.6],[w/2-.6,-d/2+.6],[-w/2+.6,d/2-1.4],[w/2-.6,d/2-1.4]]){boxAt(grp,.5,.5,.5,lm('#8d6e63'),x,0,z,col);const pl=new THREE.Mesh(new THREE.SphereGeometry(.45,8,6),lm('#3f7d3a'));pl.position.set(x,1.0,z);grp.add(pl)}
    spots.push([0,3],[-2.5,-1.5],[2.5,-1.5])}
  else if(type==='clinica'){counter(grp,col,0,-d/2+1.5,3.4,'#e0f2f1');
    for(const [cw2,ch2] of [[.7,.22],[.22,.7]])boxAt(grp,.04,ch2,cw2,glow('#e53935'),-w/2+.04,1.8-ch2/2,0);
    for(const z of [.8,2.4])for(let k=0;k<5;k++){const x=-4.2+k*.7;const ch=plasticChair();ch.position.set(x,0,z);ch.rotation.y=Math.PI;grp.add(ch);seats.push({x,z,yaw:Math.PI})}
    spots.push([2.5,1],[3,3],[0,-1.2])}
  else if(type==='gimnasio'){counter(grp,col,w/2-2.2,-d/2+1.5,2.4,'#ff5722');buy={x:w/2-2.2,z:-d/2+2.6};clerk={x:w/2-2.2,z:-d/2+.8,yaw:0};
    for(const x of [-5,-3.4,-1.8]){boxAt(grp,.8,.25,1.8,lm('#263238'),x,0,-d/2+1.8,col);boxAt(grp,.8,.9,.12,lm('#37474f'),x,.25,-d/2+.8);const sc=new THREE.Mesh(new THREE.PlaneGeometry(.5,.3),glow('#4fc3f7'));sc.position.set(x,1.2,-d/2+.87);grp.add(sc)}
    for(const [x,z] of [[-3.5,1.4],[0,1.4],[-3.5,3.6],[0,3.6]]){boxAt(grp,.5,.45,1.4,lm('#212121'),x,0,z,col);boxAt(grp,1.8,.05,.05,lm('#9e9e9e'),x,1.1,z-.5);for(const sx of [-1,1]){const pl=new THREE.Mesh(new THREE.CylinderGeometry(.22,.22,.06,14),lm('#111111'));pl.rotation.z=Math.PI/2;pl.position.set(x+sx*.9,1.1,z-.5);grp.add(pl)}}
    const mir=new THREE.Mesh(new THREE.PlaneGeometry(6,2),new THREE.MeshPhongMaterial({color:'#9fb7c4',shininess:120,specular:0xffffff}));mir.position.set(-w/2+.03,1.4,1);mir.rotation.y=Math.PI/2;grp.add(mir);
    spots.push([3,1.5],[3,4],[-5.5,4.5])}
  else if(type==='cafe'){counter(grp,col,0,-d/2+1.6,3.6,'#6d4c41');boxAt(grp,.7,.55,.5,lm('#9e9e9e'),-1.1,1.05,-d/2+1.5);
    for(let k=0;k<6;k++)prod.push([.2+k*.25,1.05,-d/2+1.55,.18,.12,.18,pick(['#6b3a1e','#f3e2b0','#c8843c'])]);
    drinkFridge(grp,col,w/2-.42,-d/2+2.3,-Math.PI/2,CAT.fritos.fridges[0],bot,picks);
    seats.push(...table(grp,col,-1.6,1.4,3),...table(grp,col,1.2,2.6,3));spots.push([0,3.6],[2.6,.4])}
  products(grp,prod);bottles(grp,bot);if(!caja&&picks.length)caja=buy;
  const def=Object.assign({grp,col,R,clerk,buy,spots,seats,menus:menusX||(SELF.has(type)?[]:[{at:buy,menu:type,label:T.names[0]}]),exit:{x:0,z:d/2-.6},picks,caja,poster:posterM,clerks,camH:T.h?3.8:undefined},extra);
  // keep every pick spot reachable (out of furniture and inside the room)
  for(const p of picks){if(!blocked(def,p.x,p.z,.3))continue;let done=false;for(let rad=.15;rad<1.6&&!done;rad+=.15)for(let a=0;a<TAU;a+=TAU/12){const x=p.x+Math.sin(a)*rad,z=p.z+Math.cos(a)*rad;if(!blocked(def,x,z,.3)){p.x=x;p.z=z;done=true;break}}}
  if(caja&&blocked(def,caja.x,caja.z,.3)){caja.z+=.3}
  return def}

/* supermercado de marca (Ara, D1, Olímpica): cuatro pasillos de góndolas altas y repletas con la cenefa amarilla de precios,
   piso blanco brillante, tubos de luz sobre cada pasillo, neveras al fondo, frutas a la entrada, dos cajas y los colores de la marca */
const SUPER_PRECIO={ara:.93,d1:.88,olimpica:1};
function superCatalogo(m){const k=SUPER_PRECIO[m]||1,$=p=>Math.round(p*k/100)*100;
  const g=(n,p,c,msg)=>G(n,$(p),c,msg),f=(n,p,e,c)=>F(n,$(p),e,c),dr=(n,p,e,c)=>IT(n,$(p),e,c,{drink:1});
  return{
    despensa:[g('Libra de arroz',3200,'#f4f1ea','Pa’l arroz con coco'),g('Aceite',9500,'#f2c01e','Para fritar los patacones'),g('Panela',3500,'#8d5a2b','Para la aguapanela'),g('Café molido',8000,'#3b1d0a','Tinto pa’ toda la semana'),
      g('Lentejas',3800,'#9c6b30','Lentejas los lunes'),g('Espaguetis',2600,'#f0b429','Con salsa de tomate'),g('Azúcar',4200,'#fafafa','Pa’l jugo'),g('Lata de atún',5900,'#1f9aa6','Arroz con atún')],
    aseo:[g('Papel higiénico',5200,'#ffffff','Nunca sobra'),g('Detergente',8900,'#1565c0','La ropa bien limpia'),g('Jabón de baño',2900,'#f48fb1','Huele a limpio'),g('Crema dental',5200,'#e53935','Sonrisa caribeña'),
      g('Champú',11900,'#7b1fa2','El pelo bien bonito'),g('Lavaloza',4500,'#43a047','Los platos brillan'),g('Cloro',3800,'#e3f2fd','Pa’ trapear'),g('Pañitos húmedos',6900,'#90caf9','Para el calor')],
    mecato:[f('Paquete de papitas',2500,18,'#f0b429'),f('Galletas',2000,18,'#1565c0'),f('Chocolatina',1500,14,'#6b3a1e'),f('Bolsita de maní',1500,14,'#c8843c'),
      f('Pan tajado',4500,30,'#e3b26a'),f('Rosquitas',2200,16,'#f2c14e'),f('Bocadillo',1200,12,'#a31515'),f('Gomitas',1800,10,'#e91e63')],
    pared:[g('Harina de maíz',3900,'#f6e7a8','Pa’ las arepas'),g('Chocolate de mesa',6500,'#5d2e12','Chocolate con queso'),g('Sal',1500,'#e3f2fd','Pa’l sancocho'),g('Leche en polvo',12900,'#bbdefb','Pa’l tetero')],
    granja:[g('Cubeta de huevos',14000,'#f3e0c0','Para los desayunos'),dr('Leche',4200,22,'#f4f4f4'),f('Queso costeño',7500,40,'#fff8e1'),f('Arepas',3900,30,'#f6d27a')],
    frutas:[f('Mango',1500,16,'#f0a020'),f('Banano',600,12,'#fdd835'),f('Tajada de patilla',2000,20,'#e53935'),g('Libra de tomate',2500,'#d32f2f','Pa’l guiso')],
    neveras:[[D.cola,D.naranja],[D.agua,D.mango],[D.kumis,D.malta],[D.energ,D.uva],[D.corozo,D.limonada]]}}
function buildSuper(m){const K=(window.MARCAS&&MARCAS.C[m])||{bg:'#c62828',fg:'#fff',n:'Supermercado'};const CATS=superCatalogo(m);
  const grp=new THREE.Group(),col=[],prod=[],bot=[],picks=[],spots=[],clerks=[];const w=19,d=27,h=4.6;
  const piso=canvasTex(256,256,(g,W,H)=>{g.fillStyle='#eeeeec';g.fillRect(0,0,W,H);for(let k=0;k<2600;k++){const v=120+Math.random()*90|0;g.fillStyle=`rgba(${v},${v},${v-6},${.25+Math.random()*.4})`;g.fillRect(Math.random()*W,Math.random()*H,1+Math.random()*2.2,1+Math.random()*2.2)}
    g.strokeStyle='rgba(0,0,0,.12)';g.lineWidth=2;for(let i=0;i<=2;i++){g.beginPath();g.moveTo(i*128,0);g.lineTo(i*128,H);g.stroke();g.beginPath();g.moveTo(0,i*128);g.lineTo(W,i*128);g.stroke()}});
  const R=room(grp,w,d,h,'#f4f4f2',piso,{shiny:110,doorW:3});
  // franja de la marca arriba de las paredes y el logo al fondo
  const banda=lm(K.bg);for(const [bw,bd,bx,bz] of [[w,.05,0,-d/2+.05],[w,.05,0,d/2-.05],[.05,d,-w/2+.05,0],[.05,d,w/2-.05,0]])boxAt(grp,bw,.55,bd,banda,bx,h-.95,bz);
  if(window.MARCAS){const lc=MARCAS.canvas(1024,256,(g,W,H)=>{g.fillStyle=K.bg;g.fillRect(0,0,W,H);const c=MARCAS.logo(m,m==='d1'?H-30:W-80,m==='d1'?H-30:H-30,{lema:false});g.drawImage(c,m==='d1'?(W-H+30)/2:40,15)});
    const t=new THREE.CanvasTexture(lc);for(const z of [-d/2+.07]){const lg=new THREE.Mesh(new THREE.PlaneGeometry(6,1.5),new THREE.MeshBasicMaterial({map:t}));lg.position.set(0,h-.95,z);grp.add(lg)}}
  // tubos de luz sobre los pasillos (como en la foto) y una canaleta del aire
  const tubo=glow('#ffffff'),canal=lm('#dfe2e4');
  const XG=[-4.6,0,4.6];   // góndolas: cuatro pasillos entre las paredes y las tres góndolas
  for(const x of [-6.9,-2.3,2.3,6.9])for(let z=-d/2+2;z<4;z+=3.1){const l=new THREE.Mesh(new THREE.BoxGeometry(.16,.06,2.5),tubo);l.position.set(x,h-.05,z);grp.add(l);boxAt(grp,.34,.05,2.6,canal,x,h-.14,z)}
  boxAt(grp,1.3,.5,d-4,lm('#e6e8ea'),w/2-1.4,h-.55,-1);
  // góndola alta de dos caras, cinco niveles bien llenos, cenefa amarilla con precios y tablero de la categoría encima
  const precio=lm('#f6d200'),tag=lm('#ff8a00'),metal=lm('#d4d8db'),Z0=-d/2+3.2,Z1=3.4;
  const repisa=lm('#c4c9cc');
  function gondolaAlta(x,itsL,itsR,rot){const zc=(Z0+Z1)/2,Lg=Z1-Z0;boxAt(grp,.3,2.1,Lg,metal,x,0,zc);boxAt(grp,1.0,.14,Lg,lm('#9aa0a6'),x,0,zc);col.push({x0:x-.5,x1:x+.5,z0:Z0,z1:Z1});
    for(let lv=0;lv<5;lv++)boxAt(grp,.98,.03,Lg,repisa,x,.13+lv*.4,zc);for(const z of [Z0,Z1])boxAt(grp,1.0,2.1,.05,metal,x,0,z);
    for(const [side,its] of [[-1,itsL],[1,itsR]]){const n=its.length,L=(Z1-Z0)/n;
      its.forEach((it,i)=>{const za=Z0+i*L,zb=za+L;const base=new THREE.Color(it.c);
        for(let lv=0;lv<5;lv++){const y=.16+lv*.4;for(let zz=za+.08;zz<zb-.05;zz+=.13){if(Math.random()<.05)continue;const c=base.clone().offsetHSL(0,0,(Math.random()-.5)*.12);
          prod.push([x+side*.3,y,zz,.26,.16+((lv+Math.round(zz*7))%3)*.06,.11,'#'+c.getHexString()])}
          boxAt(grp,.03,.06,zb-za-.02,precio,x+side*.49,y-.06,(za+zb)/2);if((i+lv)%3===0)boxAt(grp,.02,.1,.18,tag,x+side*.5,y-.02,za+.4+lv*.3)}
        picks.push({x:x+side*1.1,z:(za+zb)/2,item:it,where:'el pasillo'})})}
    // tablero colgado con el nombre del pasillo
    const lab=new THREE.Mesh(new THREE.PlaneGeometry(2.6,.55),new THREE.MeshBasicMaterial({map:signTex(rot,'',K.bg,K.fg),side:THREE.DoubleSide}));lab.position.set(x,h-1.05,Z0+1.4);grp.add(lab);
    const lab2=lab.clone();lab2.position.z=Z1-1.4;grp.add(lab2);
    for(const z of [Z0+1.4,Z1-1.4])boxAt(grp,.02,.75,.02,lm('#888'),x,h-.78,z)}
  gondolaAlta(XG[0],CATS.despensa.slice(0,4),CATS.despensa.slice(4,8),'Despensa');
  gondolaAlta(XG[1],CATS.mecato.slice(0,4),CATS.mecato.slice(4,8),'Pasabocas y dulces');
  gondolaAlta(XG[2],CATS.aseo.slice(0,4),CATS.aseo.slice(4,8),'Aseo y hogar');
  // estantes de pared: granja a la izquierda; a la derecha más aseo con la cenefa
  wallShelf(grp,col,-1,w,Z0+5.6,Z1,CATS.granja,prod,picks);wallShelf(grp,col,1,w,Z0,Z1,CATS.pared,prod,picks);
  for(let lv=0;lv<5;lv++)boxAt(grp,.03,.06,Z1-Z0,precio,w/2-.56,.09+lv*.42,(Z0+Z1)/2);
  for(let lv=0;lv<5;lv++)boxAt(grp,.03,.06,Z1-Z0-5.6,precio,-w/2+.56,.09+lv*.42,(Z0+5.6+Z1)/2);
  // neveras al fondo (bebidas, leche, jugos) y en la pared izquierda
  CATS.neveras.forEach((pair,i)=>drinkFridge(grp,col,-6.4+i*3.2,-d/2+.42,0,pair,bot,picks));
  drinkFridge(grp,col,-w/2+.42,Z0+1.3,Math.PI/2,CATS.neveras[1],bot,picks);drinkFridge(grp,col,-w/2+.42,Z0+3.4,Math.PI/2,CATS.neveras[2],bot,picks);
  // frutas y verduras en canastas a la derecha de la entrada
  const fx=w/2-2.4,fz=8.6;boxAt(grp,2.6,.8,1.6,lm('#8d6e63'),fx,0,fz,col);CATS.frutas.forEach((it,i)=>{const cx=fx-.95+(i%2)*1.25,cz=fz-.42+Math.floor(i/2)*.84;boxAt(grp,1.1,.12,.72,lm('#6d4c41'),cx,.8,cz);
    for(let k=0;k<16;k++)prod.push([cx-.42+(k%4)*.28,.92,cz-.25+Math.floor(k/4)*.17,.16,.12,.14,it.c]);picks.push({x:cx+(i%2?.9:-.9)*.2,z:fz+1.35,item:it,where:'las frutas'})});
  // las cajas: dos puestos con banda, el letrero y la fila de carritos
  const cz=7.4;counter(grp,col,-6.6,cz,2.8,K.bg);counter(grp,col,-2.6,cz,2.8,K.bg);
  for(const x of [-6.6,-2.6]){boxAt(grp,1.6,.03,.5,lm('#2b2b2b'),x-.4,1.03,cz);boxAt(grp,.06,.6,.06,lm('#888'),x+1.2,1.05,cz-.2);const sc=new THREE.Mesh(new THREE.PlaneGeometry(.3,.22),glow('#4fc3f7'));sc.position.set(x+1.2,1.6,cz-.16);grp.add(sc)}
  {const cs=new THREE.Mesh(new THREE.PlaneGeometry(2.4,.6),new THREE.MeshBasicMaterial({map:signTex('Cajas','',K.bg,K.fg),side:THREE.DoubleSide}));cs.position.set(-4.6,h-1.1,cz);grp.add(cs)}
  const clerk={x:-2.6,z:cz-.75,yaw:0},caja={x:-2.6,z:cz+1.05};clerks.push({x:-6.6,z:cz-.75,yaw:0});
  for(let k=0;k<5;k++){const c=new THREE.Group();const cm=lm(m==='d1'?'#b9bec3':'#e53228');const b1=new THREE.Mesh(new THREE.BoxGeometry(.56,.42,.85),cm);b1.position.y=.78;const b2=new THREE.Mesh(new THREE.BoxGeometry(.6,.05,.05),cm);b2.position.set(0,1.08,-.5);
    const b3=new THREE.Mesh(new THREE.BoxGeometry(.5,.04,.7),lm('#9aa0a6'));b3.position.y=.25;c.add(b1,b2,b3);c.position.set(w/2-.8,0,d/2-1.6-k*.32);grp.add(c)}
  col.push({x0:w/2-1.15,x1:w/2-.45,z0:d/2-3.3,z1:d/2-1.1});
  for(const x of [-6.9,-2.3,2.3,6.9])spots.push([x,-6],[x,0]);spots.push([3,6],[-4.5,5],[5.5,10]);
  products(grp,prod);bottles(grp,bot);
  const def={grp,col,R,clerk,buy:caja,spots,seats:[],menus:[],exit:{x:0,z:d/2-.6},picks,caja,poster:null,clerks,camH:3.4};
  for(const p of picks){if(!blocked(def,p.x,p.z,.3))continue;let done=false;for(let rad=.15;rad<1.6&&!done;rad+=.15)for(let a=0;a<TAU;a+=TAU/12){const x=p.x+Math.sin(a)*rad,z=p.z+Math.cos(a)*rad;if(!blocked(def,x,z,.3)){p.x=x;p.z=z;done=true;break}}}
  return def}

function buildHome(){const grp=new THREE.Group();const col=[];const w=10,d=11;const R=room(grp,w,d,3.2,'#f3e9d6',tileTex('#d8c3a0','#cdb48c'));
  const wood=lm('#8a5a36'),dark=lm('#3b2a1d');
  // dormitorio: cama doble, mesa de noche con lámpara, ventilador
  boxAt(grp,1.8,.42,2.2,wood,-w/2+1.4,0,-d/2+1.5,col);boxAt(grp,1.7,.16,2.1,lm('#f4f1ea'),-w/2+1.4,.42,-d/2+1.55);boxAt(grp,1.72,.06,1.4,lm('#1f9aa6'),-w/2+1.4,.58,-d/2+1.95);
  for(const sx of [-.45,.45])boxAt(grp,.62,.14,.36,lm('#ffffff'),-w/2+1.4+sx,.58,-d/2+.65);boxAt(grp,1.8,1.0,.08,wood,-w/2+1.4,0,-d/2+.42);
  boxAt(grp,.5,.55,.45,wood,-w/2+2.75,0,-d/2+.6,col);const lamp=new THREE.Mesh(new THREE.ConeGeometry(.16,.24,12,1,true),glow('#ffe7b0'));lamp.position.set(-w/2+2.75,.82,-d/2+.6);grp.add(lamp);
  {const fan=new THREE.Group();fan.position.set(-w/2+1.6,3.05,-d/2+1.8);const hub=new THREE.Mesh(new THREE.CylinderGeometry(.08,.1,.18,10),lm('#e8e2d4'));fan.add(hub);
    for(let k=0;k<4;k++){const b=new THREE.Mesh(new THREE.BoxGeometry(.7,.02,.14),lm('#d9cdb4'));b.position.set(Math.cos(k*TAU/4)*.4,-.06,Math.sin(k*TAU/4)*.4);b.rotation.y=-k*TAU/4;fan.add(b)}grp.add(fan);grp.userData.fan=fan}
  // cocina: mesón, estufa y nevera
  boxAt(grp,3.2,.92,.65,lm('#e8e2d4'),w/2-2.0,0,-d/2+.36,col);boxAt(grp,3.3,.05,.7,lm('#6b5b4a'),w/2-2.0,.92,-d/2+.36);boxAt(grp,.6,.04,.5,dark,w/2-1.2,.97,-d/2+.36);
  boxAt(grp,.75,1.85,.7,lm('#f4f6f8'),w/2-.5,0,-d/2+.4,col);boxAt(grp,.04,.5,.04,lm('#9aa0a6'),w/2-.82,1.1,-d/2+.77);
  // comedor
  const seats=table(grp,col,-1.0,.2,4);
  // sala: sofá, mesa de centro y televisor
  boxAt(grp,.9,.45,2.4,lm('#c0392b'),w/2-.6,0,2.0,col);boxAt(grp,.25,.85,2.4,lm('#a93226'),w/2-.18,0,2.0);for(const z of [.9,3.1])boxAt(grp,.9,.62,.22,lm('#a93226'),w/2-.6,0,z);
  boxAt(grp,.7,.4,1.1,wood,w/2-2.1,0,2.0,col);boxAt(grp,.45,.6,1.6,dark,-w/2+.35,0,2.0,col);
  {const tv=new THREE.Mesh(new THREE.BoxGeometry(.08,.75,1.3),lm('#111214'));tv.position.set(-w/2+.42,1.05,2.0);grp.add(tv);const sc=new THREE.Mesh(new THREE.PlaneGeometry(1.2,.66),glow('#2b6cb0'));sc.position.set(-w/2+.47,1.05,2.0);sc.rotation.y=Math.PI/2;grp.add(sc);grp.userData.tv=sc}
  poster(grp,'Hogar, dulce hogar','#1f9aa6','#ffffff',1.6,2.4,-d/2+.03,0,2.2);
  const spots=[[0,2.5],[-2.5,2.6],[1.8,-1.6]];
  const menus=[{at:{x:-w/2+2.7,z:-d/2+1.9},menu:'casa_cama',label:'Tu cama'},{at:{x:w/2-.6,z:-d/2+1.25},menu:'casa_nevera',label:'La nevera'}];
  return{grp,col,R,clerk:null,buy:null,spots:[],seats:[],menus,exit:{x:0,z:d/2-.6},picks:[],caja:null,home:true}}
function buildMall(name){const grp=new THREE.Group();const col=[];const w=26,d=64,h=11;const R=room(grp,w,d,h,'#f2efe8',tileTex('#ece6da','#e6dfd2','rgba(0,0,0,.12)'),{shiny:90,doorW:4});
  poster(grp,name,'#17130f','#f0b429',0,6.5,d/2-.05,Math.PI,8);
  // second floor gallery along both sides with glass railing
  for(const s of [-1,1]){boxAt(grp,6,.35,d-8,lm('#e0dbd2'),s*(w/2-3),5,0);const rail=new THREE.Mesh(new THREE.PlaneGeometry(d-8,1.0),new THREE.MeshPhongMaterial({color:'#cfe8f0',transparent:true,opacity:.3,side:THREE.DoubleSide}));rail.position.set(s*(w/2-6),5.85,0);rail.rotation.y=Math.PI/2;grp.add(rail)}
  // skylight
  const sky=new THREE.Mesh(new THREE.PlaneGeometry(10,d-6),glow('#d9f1ff'));sky.rotation.x=Math.PI/2;sky.position.y=h-.05;grp.add(sky);
  // storefronts
  const stores=[['ropa','Boutique Caribe'],['recuerdos','Artesanías Zenú'],['joyeria','Esmeraldas del Corralito'],['heladeria','Heladería Coco Loco'],['drogueria','Droguería El Cabrero'],['tienda','Supermercado La Bahía'],['ropa','Moda Getsemaní'],['panaderia','Panadería El Trigal']];
  const menus=[];const prod=[];
  stores.forEach(([type,nm],i)=>{const s=i%2?1:-1,row=Math.floor(i/2);const z=-d/2+9+row*10.5;const T=TYPES[type];const x=s*(w/2-.02);
    const front=new THREE.Mesh(new THREE.PlaneGeometry(8,3.6),new THREE.MeshPhongMaterial({color:'#bfe0ea',transparent:true,opacity:.28,shininess:100}));front.position.set(s*(w/2-3.2),1.8,z);front.rotation.y=-s*Math.PI/2;grp.add(front);
    const back=new THREE.Mesh(new THREE.PlaneGeometry(8,4.2),lm(T.wall));back.position.set(x-s*.01,2.1,z);back.rotation.y=-s*Math.PI/2;grp.add(back);
    const sg=new THREE.Mesh(new THREE.PlaneGeometry(5,1.1),new THREE.MeshBasicMaterial({map:signTex(nm,T.label,T.bg,T.fg)}));sg.position.set(s*(w/2-3.22),4.3,z);sg.rotation.y=-s*Math.PI/2;grp.add(sg);
    for(const e of [-1,1])boxAt(grp,3.2,4.6,.3,lm('#d8d2c8'),s*(w/2-1.6),0,z+e*4.15,col);
    // a few products inside each shop
    if(type==='ropa'||type==='recuerdos')hangingClothes(grp,[],s*(w/2-.7),z,5.5,true);else shelf(grp,[],s*(w/2-.9),z,5.5,true,prod);
    if(type==='joyeria'||type==='heladeria')boxAt(grp,.6,1,3,lm(T.bg),s*(w/2-2.4),0,z-1.5);
    col.push({x0:s>0?w/2-3.3:-w/2,x1:s>0?w/2:-w/2+3.3,z0:z-4,z1:z+4});
    menus.push({at:{x:s*(w/2-4.1),z},menu:type,label:nm})});
  // food court at the far end
  const seats=[];for(const [x,z] of [[-5,-d/2+3.5],[-1.7,-d/2+3.5],[1.7,-d/2+3.5],[5,-d/2+3.5],[-3.4,-d/2+6.3],[0,-d/2+6.6],[3.4,-d/2+6.3]])seats.push(...table(grp,col,x,z,4));
  counter(grp,col,0,-d/2+.8,8,'#e4572e');poster(grp,'Plazoleta de comidas','#e4572e','#fff8e1',0,3.6,-d/2+.03,0,6);menus.push({at:{x:0,z:-d/2+1.9},menu:'mall_comidas',label:'Plazoleta de comidas'});
  // planters with palms and benches down the middle
  for(let z=-d/2+14;z<d/2-6;z+=11){boxAt(grp,1.6,.6,1.6,lm('#8d6e63'),0,0,z,col);const tr=new THREE.Mesh(new THREE.CylinderGeometry(.12,.16,3.2,8),lm('#8a7a5a'));tr.position.set(0,2.2,z);grp.add(tr);
    const cr=new THREE.Mesh(new THREE.SphereGeometry(1.1,10,6),lm('#3f7d3a'));cr.scale.set(1.2,.55,1.2);cr.position.set(0,3.8,z);grp.add(cr);
    for(const e of [-1,1])boxAt(grp,.5,.45,2,lm('#6b4a2b'),e*2.4,0,z,col)}
  // escalator
  const esc=new THREE.Mesh(new THREE.BoxGeometry(1.4,.5,9),lm('#9aa0a6'));esc.position.set(-w/2+7,2.6,d/2-14);esc.rotation.x=-.5;grp.add(esc);col.push({x0:-w/2+6.2,x1:-w/2+7.8,z0:d/2-18.5,z1:d/2-9.5});
  products(grp,prod);
  const spots=[];for(let z=-d/2+9;z<d/2-4;z+=5)for(const x of [-5.5,-3,3,5.5])spots.push([x,z]);
  return{grp,col,R:{w,d,h},clerk:{x:0,z:-d/2+.3,yaw:0},buy:null,spots,seats,menus,exit:{x:0,z:d/2-.8},mall:true,camH:7}}

/* La Serrezuela por dentro, a partir de fotos: la vieja plaza de toros redonda, toda de madera. En el ruedo el piso de piedra clara y brillante
   con la estrella de madera y los chorros de agua donde juegan los niños; alrededor la planta baja de columnas de madera con los locales detrás
   del vidrio; arriba la galería con su baranda de balaustres torneados, los tendidos escalonados de bancas de madera, la galería alta de arcos
   con las ventanas al cielo y el techo de lona blanca con nervios oscuros que sube hasta la claraboya. El salón es un círculo de radio RC con la
   salida al frente (+z) por un zaguán corto */
function buildSerrezuela(name){const grp=new THREE.Group();const col=[];const TA=Math.PI*2;
  const RC=21,RI=12,HG=5.2,RB0=13.4,RB1=18.8,NB=6,RISE=.52,HU=HG+NB*RISE+.3,HA=4.4,EW=2;
  const P=(r,a)=>[Math.sin(a)*r,Math.cos(a)*r];   // a=0 mira a la salida (+z)
  const WD=lm('#4a2c1c'),WD2=lm('#5e3a24'),WDL=lm('#7a5234');
  const dbl=c=>new THREE.MeshLambertMaterial({color:c,side:THREE.DoubleSide});
  const inst=(geo,mat,list)=>{const im=new THREE.InstancedMesh(geo,mat,list.length);const o=new THREE.Object3D();list.forEach((q,i)=>{o.position.set(q[0],q[1],q[2]);o.rotation.set(0,q[3]||0,0);o.scale.set(1,q[4]||1,1);o.updateMatrix();im.setMatrixAt(i,o.matrix)});grp.add(im);return im};
  const band=(r,y0,y1,mat,a0,a1)=>{const g=new THREE.CylinderGeometry(r,r,y1-y0,96,1,true,a0||0,a1||TA);const m=new THREE.Mesh(g,mat);m.position.y=(y0+y1)/2;grp.add(m);return m};
  const disc=(r0,r1,y,mat,down)=>{const g=new THREE.RingGeometry(r0,r1,96,1);g.rotateX(down?Math.PI/2:-Math.PI/2);const m=new THREE.Mesh(g,mat);m.position.y=y;grp.add(m);return m};
  // el piso: piedra clara brillante, la estrella de madera en el centro y el anillo de rombos
  const floorT=canvasTex(1024,1024,(g,w,h)=>{const c=w/2,S=c/(RC+.5);g.fillStyle='#dcc8a6';g.fillRect(0,0,w,h);
    for(let k=0;k<2500;k++){g.fillStyle=`rgba(${k%2?255:90},${k%2?240:60},${k%2?220:30},.05)`;g.fillRect(Math.random()*w,Math.random()*h,4,4)}
    g.save();g.translate(c,c);g.strokeStyle='rgba(110,70,40,.55)';g.lineWidth=3;
    for(let r=6;r<RI;r+=1.5){g.beginPath();g.arc(0,0,r*S,0,TA);g.stroke()}for(let k=0;k<32;k++){const a=k/32*TA;g.beginPath();g.moveTo(Math.cos(a)*6*S,Math.sin(a)*6*S);g.lineTo(Math.cos(a)*RI*S,Math.sin(a)*RI*S);g.stroke()}
    const star=(n,r0,r1,f)=>{g.fillStyle=f;g.beginPath();for(let k=0;k<n*2;k++){const a=k/(n*2)*TA,r=(k%2?r0:r1)*S;k?g.lineTo(Math.cos(a)*r,Math.sin(a)*r):g.moveTo(Math.cos(a)*r,Math.sin(a)*r)}g.closePath();g.fill()};
    g.fillStyle='#8a5a36';g.beginPath();g.arc(0,0,6*S,0,TA);g.fill();g.fillStyle='#e6d6ba';g.beginPath();g.arc(0,0,5.5*S,0,TA);g.fill();
    star(8,2.3,5.4,'#9a6a42');star(8,1.4,3.6,'#c79c6c');g.fillStyle='#6e4528';g.beginPath();g.arc(0,0,1.1*S,0,TA);g.fill();
    g.strokeStyle='#7b5032';g.lineWidth=10;g.beginPath();g.arc(0,0,(RI-.4)*S,0,TA);g.stroke();
    // anillo de rombos bajo las galerías
    g.lineWidth=3;g.strokeStyle='rgba(120,80,50,.5)';for(let k=0;k<64;k++){const a=k/64*TA,b=(k+.5)/64*TA,r0=RI*S,r1=(RI+4.5)*S,r2=RC*S;
      g.beginPath();g.moveTo(Math.cos(a)*r0,Math.sin(a)*r0);g.lineTo(Math.cos(b)*r1,Math.sin(b)*r1);g.lineTo(Math.cos(a+TA/64)*r0,Math.sin(a+TA/64)*r0);g.stroke();
      g.beginPath();g.moveTo(Math.cos(b)*r1,Math.sin(b)*r1);g.lineTo(Math.cos(a+TA/64)*r2,Math.sin(a+TA/64)*r2);g.lineTo(Math.cos(b+TA/64)*r1,Math.sin(b+TA/64)*r1);g.stroke()}
    g.restore()});
  floorT.wrapS=floorT.wrapT=THREE.ClampToEdgeWrapping;
  {const g=new THREE.CircleGeometry(RC+.5,128);g.rotateX(-Math.PI/2);const fl=new THREE.Mesh(g,new THREE.MeshPhongMaterial({map:floorT,shininess:70,specular:0x3a3530}));grp.add(fl);
    const z=new THREE.Mesh(new THREE.PlaneGeometry(EW*2+.4,4),new THREE.MeshPhongMaterial({color:'#d4c09e',shininess:60}));z.rotation.x=-Math.PI/2;z.position.set(0,.005,RC+1.4);grp.add(z)}
  // los chorros de agua: uno alto en el centro y dos anillos alrededor
  const jets=[];{const jg=new THREE.CylinderGeometry(.025,.11,1,7,1,true);jg.translate(0,.5,0);const jm=new THREE.MeshBasicMaterial({color:'#eaf6ff',transparent:true,opacity:.6,depthWrite:false});
    const sg=new THREE.SphereGeometry(.35,10,6);sg.scale(1,.3,1);const sm=new THREE.MeshBasicMaterial({color:'#f4fbff',transparent:true,opacity:.45,depthWrite:false});
    const add=(x,z,h,ph)=>{const m=new THREE.Mesh(jg,jm);m.position.set(x,0,z);m.scale.y=h;grp.add(m);const s=new THREE.Mesh(sg,sm);s.position.set(x,.04,z);grp.add(s);
      const gr=new THREE.Mesh(new THREE.CircleGeometry(.14,10),lm('#3b3b3b'));gr.rotation.x=-Math.PI/2;gr.position.set(x,.012,z);grp.add(gr);jets.push({m,h,ph})};
    add(0,0,9,0);for(let k=0;k<10;k++){const [x,z]=P(2.6,k/10*TA);add(x,z,2.2,k*.9)}for(let k=0;k<14;k++){const [x,z]=P(4.6,(k+.5)/14*TA);add(x,z,1.2,k*1.7)}
    // la lámina de agua que moja el piso
    const wet=new THREE.Mesh(new THREE.CircleGeometry(5.3,48),new THREE.MeshPhongMaterial({color:'#c9d6d6',transparent:true,opacity:.25,shininess:120,depthWrite:false}));wet.rotation.x=-Math.PI/2;wet.position.y=.01;grp.add(wet)}
  grp.userData.jets=jets;
  /* planta baja: los locales detrás del vidrio, contra el muro; el zaguán de la salida queda libre */
  const stores=[['ropa','Boutique La Serrezuela'],['recuerdos','Artesanías San Diego'],['joyeria','Esmeraldas de la Muralla'],['heladeria','Heladería La Brisa'],['restaurante','Restaurante El Ruedo'],
    ['fritos','Plazoleta de comidas'],['drogueria','Droguería San Diego'],['panaderia','Panadería Pan de Coco'],['ropa','Moda Caribe'],['tienda','Tienda La Serrezuela']];
  const menus=[],clerks=[],prod=[],NS=stores.length,gap=.38,span=(TA-2*gap)/NS;
  {const g0=Math.asin((EW+.4)/RC);band(RC,0,HG,new THREE.MeshLambertMaterial({color:'#3d2618',side:THREE.BackSide}),g0,TA-2*g0)}
  stores.forEach(([type,nm],i)=>{const T=TYPES[type],a0=gap+i*span,a1=a0+span,am=(a0+a1)/2;
    // fondo del local, vidrio y marco de madera
    const back=new THREE.Mesh(new THREE.CylinderGeometry(RC-.05,RC-.05,4.3,16,1,true,a0+.02,span-.04),new THREE.MeshLambertMaterial({color:T.wall||'#f3ead8',side:THREE.BackSide}));back.position.y=2.15;grp.add(back);
    const gl=new THREE.Mesh(new THREE.CylinderGeometry(RC-1.4,RC-1.4,3.9,16,1,true,a0+.03,span-.06),new THREE.MeshPhongMaterial({color:'#bfe0ea',transparent:true,opacity:.22,shininess:100,side:THREE.DoubleSide,depthWrite:false}));gl.position.y=1.95;grp.add(gl);
    for(const a of [a0,a1]){const [x,z]=P(RC-.9,a);boxAt(grp,.5,HG,.5,WD,x,0,z)}
    const [sx,sz]=P(RC-1.38,am),sg=new THREE.Mesh(new THREE.PlaneGeometry(Math.min(5.2,span*RC*.7),1.0),new THREE.MeshBasicMaterial({map:signTex(nm,T.label,T.bg,T.fg)}));sg.position.set(sx,4.4,sz);sg.rotation.y=am+Math.PI;grp.add(sg);
    // mercancía detrás del vidrio y el mostrador
    for(let k=-2;k<=2;k++){const a=am+k*span*.16,[x,z]=P(RC-.5,a);const h=1.2+((i+k)&1)*.5;boxAt(grp,.9,h,.5,lm(['#d9534f','#f0b429','#1f9aa6','#7b1fa2','#2e7d32','#f4f1ea'][(i+k+5)%6]),x,0,z).rotation.y=a}
    {const [x,z]=P(RC-2.3,am);const c=boxAt(grp,2.4,1,.6,lm(T.bg),x,0,z);c.rotation.y=am;const t=boxAt(grp,2.5,.05,.7,lm('#e8e2d4'),x,1,z);t.rotation.y=am}
    const [mx,mz]=P(RC-3.3,am),[kx,kz]=P(RC-1.75,am);
    menus.push({at:{x:mx,z:mz},menu:type==='fritos'?'mall_comidas':type,label:nm});clerks.push({x:kx,z:kz,yaw:am+Math.PI});
    {const [x,z]=P(RC-2.3,am);col.push({x0:x-1,x1:x+1,z0:z-1,z1:z+1})}});
  // el muro del zaguán de la salida
  for(const s of [-1,1]){boxAt(grp,.4,HG,3.6,WD2,s*(EW+.2),0,RC+1.4);const [x,z]=P(RC-.9,s*gap);boxAt(grp,.6,HG,.6,WD,x,0,z)}
  {const d=new THREE.Mesh(new THREE.PlaneGeometry(EW*2,3.2),glow('#fff3cf'));d.position.set(0,1.6,RC+3.15);d.rotation.y=Math.PI;grp.add(d);boxAt(grp,EW*2+.8,HG-3.2,.3,WD2,0,3.2,RC+3.3);boxAt(grp,EW*2+.8,.3,3.8,lm('#4b3020'),0,HG-.3,RC+1.5)}
  /* columnas del ruedo con sus riostras, la losa de la galería y su plafón con luces */
  const NCOL=28,cols=[],brace=[];
  for(let i=0;i<NCOL;i++){const a=(i+.5)/NCOL*TA,[x,z]=P(RI,a);cols.push([x,HG/2,z,-a]);col.push({x0:x-.3,x1:x+.3,z0:z-.3,z1:z+.3});
    for(const sd of [-1,1]){const t=[Math.cos(a)*sd,-Math.sin(a)*sd];const b=new THREE.Mesh(new THREE.BoxGeometry(.16,1.9,.16),WD);b.position.set(x+t[0]*.45,HG-.8,z+t[1]*.45);
      b.rotation.set(0,0,0);b.lookAt(x+t[0]*1.6,HG+1.0,z+t[1]*1.6);b.rotateX(Math.PI/2);grp.add(b)}}
  inst(new THREE.BoxGeometry(.42,HG,.42),WD,cols);
  disc(RI-.35,RC,HG,dbl('#6b4630'));disc(RI-.35,RC,HG-.02,lm('#4b3020'),true);band(RI-.35,HG-.55,HG+.05,WD2);
  for(let i=0;i<NCOL;i++){const a=i/NCOL*TA,[x,z]=P((RI+RC)/2,a);const l=new THREE.Mesh(new THREE.BoxGeometry(.5,.05,.5),glow('#fff1cf'));l.position.set(x,HG-.06,z);grp.add(l)}
  // baranda de balaustres torneados en el borde de la galería
  const balu=(r,y,step)=>{const n=Math.round(TA*r/step),list=[];for(let i=0;i<n;i++){const [x,z]=P(r,i/n*TA);list.push([x,y+.5,z])}
    const g=new THREE.CylinderGeometry(.05,.07,1,6);inst(g,WDL,list);for(const yy of [y+.03,y+1.02]){const t=new THREE.Mesh(new THREE.TorusGeometry(r,.07,5,128),WD2);t.rotation.x=Math.PI/2;t.position.y=yy;grp.add(t)}};
  balu(RI-.15,HG+.05,.32);
  // tendidos: bancas de madera oscura sobre gradas de piedra clara, subiendo hacia afuera
  const rowD=(RB1-RB0)/NB;disc(RI-.35,RB0,HG+.06,lm('#cdb894'));
  for(let i=0;i<NB;i++){const r0=RB0+i*rowD,y0=HG+i*RISE,y1=y0+RISE;band(r0,y0,y1,new THREE.MeshLambertMaterial({color:'#c4ad88',side:THREE.BackSide}));
    disc(r0,r0+.42,y1,lm('#4b2d1c'));disc(r0+.42,r0+rowD,y1,lm('#d2bd98'));band(r0+.42,y1,y1+.05,new THREE.MeshLambertMaterial({color:'#3a2216',side:THREE.BackSide}))}
  /* galería alta: piso, baranda, arcos de madera y las ventanas al cielo */
  const yT=HG+NB*RISE;band(RB1,yT,HU,new THREE.MeshLambertMaterial({color:'#5e3a24',side:THREE.BackSide}));disc(RB1,RC,HU,lm('#6b4630'));
  balu(RB1+.2,HU,.36);
  const NA=44,posts=[],arcs=[];for(let i=0;i<NA;i++){const a=i/NA*TA,[x,z]=P(RB1+.25,a);posts.push([x,HU+HA/2,z,-a]);const b=(i+.5)/NA*TA,[ax,az]=P(RB1+.25,b);arcs.push([ax,HU+HA-1.25,az,b])}
  inst(new THREE.BoxGeometry(.28,HA,.28),WD,posts);
  {const w=TA*(RB1+.25)/NA-.28,g=new THREE.TorusGeometry(w/2,.1,5,12,Math.PI);g.rotateY(Math.PI/2);const im=new THREE.InstancedMesh(g,WD,arcs.length),o=new THREE.Object3D();
    arcs.forEach((q,i)=>{o.position.set(q[0],q[1],q[2]);o.rotation.set(0,q[3]+Math.PI/2,0);o.updateMatrix();im.setMatrixAt(i,o.matrix)});grp.add(im)}
  band(RB1+.25,HU+HA-.05,HU+HA+.5,new THREE.MeshLambertMaterial({color:'#4a2c1c',side:THREE.DoubleSide}));
  {const wt=canvasTex(256,256,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#bfe4f7');gr.addColorStop(1,'#e9f6fb');g.fillStyle=gr;g.fillRect(0,0,w,h);g.fillStyle='#3a2216';
      g.fillRect(0,0,w,14);g.fillRect(0,h-14,w,14);g.fillRect(0,0,12,h);g.fillRect(w-12,0,12,h);g.fillRect(w/2-5,0,10,h);g.fillRect(0,h*.55,w,8)});wt.repeat.set(NA,1);
    band(RC-.02,HU,HU+HA+.4,new THREE.MeshBasicMaterial({map:wt,side:THREE.BackSide}))}
  /* techo de lona blanca hasta la claraboya, con sus nervios */
  const YR=HU+HA+.5,RK=4,HK=5.5,prof=[];for(let k=0;k<=14;k++){const t=k/14,r=RC+.3-(RC+.3-RK)*t;prof.push(new THREE.Vector2(r,YR+HK*Math.pow(t,1.7)))}
  grp.add(new THREE.Mesh(new THREE.LatheGeometry(prof,96),new THREE.MeshLambertMaterial({color:'#f6f3ec',emissive:'#8a857a',side:THREE.DoubleSide})));
  for(let k=0;k<8;k++){const a=k/8*TA;for(let j=0;j<prof.length-1;j++){const p0=prof[j],p1=prof[j+1],[x0,z0]=P(p0.x-.08,a),[x1,z1]=P(p1.x-.08,a);
    const d=new THREE.Vector3(x1-x0,p1.y-p0.y,z1-z0),L=d.length();const b=new THREE.Mesh(new THREE.BoxGeometry(.18,.18,L),lm('#2b2a28'));b.position.set((x0+x1)/2,(p0.y+p1.y)/2-.1,(z0+z1)/2);b.lookAt(x1,p1.y-.1,z1);grp.add(b)}}
  {const sk=new THREE.Mesh(new THREE.CircleGeometry(RK,48),glow('#d8eef9'));sk.rotation.x=Math.PI/2;sk.position.y=YR+HK+.02;grp.add(sk);
    const t=new THREE.Mesh(new THREE.TorusGeometry(RK,.12,6,64),lm('#3a3835'));t.rotation.x=Math.PI/2;t.position.y=YR+HK;grp.add(t)}
  /* mesas del café en la planta baja, entre las columnas y los locales */
  const seats=[];for(const a of [Math.PI*.62,Math.PI*.78,Math.PI*1.22,Math.PI*1.38,Math.PI*.95,Math.PI*1.05]){const [x,z]=P((RI+RC)/2-.6,a);seats.push(...table(grp,col,x,z,4))}
  // matas grandes en materas junto a las columnas
  for(let k=0;k<8;k++){const a=(k+.25)/8*TA+.2,[x,z]=P(RI+1.2,a);if(Math.cos(a)>.9)continue;boxAt(grp,.9,.7,.9,lm('#e8e2d6'),x,0,z,col);const c=new THREE.Mesh(new THREE.IcosahedronGeometry(.85,1),lm('#3f7d3a'));c.scale.set(1,1.4,1);c.position.set(x,1.8,z);grp.add(c)}
  products(grp,prod);
  const spots=[];for(let r=3;r<RC-4;r+=3.2)for(let k=0;k<Math.round(TA*r/4.5);k++){const [x,z]=P(r,k/Math.round(TA*r/4.5)*TA+r);if(Math.abs(r-RI)>1)spots.push([x,z])}
  return{grp,col,R:{w:RC*2,d:(RC+3.3)*2,h:YR+HK},circ:RC-1.5,exitHW:EW,clerk:null,clerks,buy:null,spots,seats,menus,exit:{x:0,z:RC+3.3-.8},mall:true,camH:7.5,light:1.45,
    camHf:(x,z)=>Math.hypot(x,z)<RI-.6?8.5:HG-.6}}

/* gente dentro: un grupo de personas reutilizado en cada interior */
const IN=[];let inPool=null;
function poolPeople(){if(inPool)return inPool;inPool=[];for(let i=0;i<24;i++){const ch=C.buildCharacter(C.archetype(i%5===0?'tourist':'local'));inPool.push(ch)}return inPool}
const CUR={def:null,shop:null};const CACHE={};
let inside=false,menuOpen=null;
function enter(shop){const ck=shop.mall?shop.name:shop.marca?'super_'+shop.marca:shop.type;const def=CACHE[ck]||(CACHE[ck]=shop.home?buildHome():shop.mall?(/Serrezuela/.test(shop.name)?buildSerrezuela(shop.name):buildMall(shop.name)):shop.marca?buildSuper(shop.marca):shop.type==='teatro'&&window.TEATRO?TEATRO.construir({THREE,lm,glow,canvasTex,boxAt,C,P,player,anim,seatY,cerrar:closeMenu,luces:k=>{ihemi.intensity=.56*2*k;isun.intensity=.3*2*k}}):buildShop(shop.type));
  // update the poster with this shop's name
  CUR.def=def;CUR.shop=shop;IS.add(def.grp);inside=true;P.cart=[];P.dance=false;
  if(!def.mall){const K=shopColors(shop);if(def.poster){const old=def.poster.material.map;def.poster.material.map=signTex(shop.name,K.label,K.bg,K.fg);def.poster.material.needsUpdate=true;if(old)old.dispose()}
    for(const m of def.menus)m.label=m.suffix?shop.name+' · '+m.suffix:shop.name}
  ihemi.intensity=.56*(def.dim||def.light||1);isun.intensity=.3*(def.dim||def.light||1);IS.background.set(def.dim?'#07050a':'#1b1712');
  C.scene.remove(player.mesh);IS.add(player.mesh);player.ix=def.exit.x;player.iz=def.exit.z-1.2;freeSpot(def);player.yaw=Math.PI;player.cy=Math.PI;player.cp=.35;player.spd=0;
  // people
  const pool=poolPeople();IN.length=0;let k=0;const nC=def.paseo!==undefined?def.paseo:def.mall?(def.clerks?pool.length-def.clerks.length-4:15):def.floor?2:Math.min(4,def.spots.length);
  if(def.clerk){const clerk=pool[k++];IS.add(clerk.mesh);clerk.mesh.position.set(def.clerk.x,0,def.clerk.z);clerk.mesh.rotation.y=0;IN.push({ch:clerk,kind:'clerk',x:def.clerk.x,z:def.clerk.z,yaw:0})}
  if(def.mall&&!def.clerks)for(const m of def.menus.slice(0,-1)){if(k>=pool.length-4)break;const c=pool[k++];const s=m.at.x>0?1:-1;const x=s*(def.R.w/2-2.3);IS.add(c.mesh);IN.push({ch:c,kind:'clerk',x,z:m.at.z,yaw:-s*Math.PI/2})}
  for(let i=0;i<nC&&k<pool.length;i++){const free=def.spots.filter(q=>Math.hypot(q[0]-def.exit.x,q[1]-def.exit.z)>2.6);const c=pool[k++];IS.add(c.mesh);const sp=free[i%free.length];IN.push({ch:c,kind:'walk',x:sp[0],z:sp[1],yaw:rr(0,TAU),tx:sp[0],tz:sp[1],wait:rr(0,3)})}
  for(const q of def.clerks||[]){if(k>=pool.length)break;const c=pool[k++];IS.add(c.mesh);IN.push({ch:c,kind:'clerk',x:q.x,z:q.z,yaw:q.yaw})}
  if(def.floor){const F=def.floor;for(let i=0;i<9&&k<pool.length;i++){const c=pool[k++];IS.add(c.mesh);IN.push({ch:c,kind:'dance',x:rr(F.x0+.5,F.x1-.5),z:rr(F.z0+.5,F.z1-.5),yaw:rr(0,TAU)})}}
  const fs=def.seats.slice().sort(()=>Math.random()-.5);for(let i=0;i<(def.publico||(def.mall?4:def.seats.length>8?5:2))&&k<pool.length&&i<fs.length;i++){const c=pool[k++];IS.add(c.mesh);IN.push({ch:c,kind:'sit',x:fs[i].x,z:fs[i].z,yaw:fs[i].yaw})}
  for(const p of IN){p.ch.mesh.visible=true;p.ch.mesh.rotation.set(0,p.yaw,0);p.ch.mesh.position.set(p.x,0,p.z)}
  C.toast(shop.home?'Llegaste a tu casa · la cama y la nevera tienen menú (F)':shop.name,shop.home?2600:1800);C.chime&&0}
function leave(){const def=CUR.def,shop=CUR.shop;closeMenu();if(def.alSalir)def.alSalir();P.dance=false;ihemi.intensity=.56;isun.intensity=.3;IS.background.set('#1b1712');
  if(P.cart.length){const it=P.cart.slice();P.cart=[];deliver(it,true);setTimeout(()=>C.crime(1,'¡Te fuiste sin pagar! La policía te busca'),400)}IS.remove(def.grp);for(const p of IN)IS.remove(p.ch.mesh);IN.length=0;IS.remove(player.mesh);C.scene.add(player.mesh);inside=false;
  player.x=shop.x+shop.nx*.8;player.z=shop.z+shop.nz*.8;player.yaw=shop.yaw;player.cy=shop.yaw;player.mesh.position.set(player.x,C.standY(player.x,player.z),player.z);player.mesh.rotation.set(0,player.yaw,0)}
// never leave the player standing inside furniture: step toward the nearest free spot
function freeSpot(def){if(!blocked(def,player.ix,player.iz,.36))return;for(let rad=.3;rad<6;rad+=.3)for(let a=0;a<TAU;a+=TAU/16){const x=player.ix+Math.sin(a)*rad,z=player.iz+Math.cos(a)*rad;if(!blocked(def,x,z,.36)){player.ix=x;player.iz=z;return}}}
function blocked(def,x,z,r){const R=def.R;if(x<-R.w/2+r||x>R.w/2-r||z<-R.d/2+r||z>R.d/2-r)return true;
  // salón redondo (La Serrezuela): fuera del círculo solo el zaguán de la salida
  if(def.circ&&Math.hypot(x,z)>def.circ-r&&!(z>0&&Math.abs(x)<def.exitHW-r))return true;for(const b of def.col)if(x>b.x0-r&&x<b.x1+r&&z>b.z0-r&&z<b.z1+r)return true;return false}
/* canasta, caja y mochila */
// with something in the basket, the till wins over a product that is equally close
function nearPick(){const def=CUR.def;if(!def.picks)return null;let best=null,bd=1.05;if(P.cart.length&&def.caja)bd=Math.min(bd,Math.hypot(def.caja.x-player.ix,def.caja.z-player.iz)-.15);for(const p of def.picks){const d=Math.hypot(p.x-player.ix,p.z-player.iz);if(d<bd){bd=d;best=p}}return best}
function nearCaja(){const c=CUR.def.caja;return c&&Math.hypot(c.x-player.ix,c.z-player.iz)<1.4}
const cartTotal=()=>P.cart.reduce((a,it)=>a+it.p,0);
function take(pk){if(P.cart.length>=12){C.toast('La canasta está llena: ve a pagar',1400);return}P.cart.push(pk.item);C.tone&&C.tone(660,.06,'triangle',.04);C.toast('A la canasta: '+pk.item.n.toLowerCase(),1100)}
function pay(){const t=cartTotal();if(funds()<t){C.toast('No te alcanza: te faltan '+C.fmt(t-funds())+' (X para devolver todo)',2000);return}
  const cash=C.getMoney()>=t;if(!charge(t,true))return;C.chime();const it=P.cart.slice();P.cart=[];C.toast('Pagaste '+C.fmt(t)+(cash?'':' con el celular')+'. ¡Gracias, vuelva pronto!',1800);deliver(it,false)}
// paid (or stolen) items: clothes are worn now, food and drinks go to the backpack, the rest are just bought
function deliver(items,stolen){let worn=false;for(const it of items){if(it.o){Object.assign(P.spec,it.o);if(it.o.hat===null)delete P.spec.hat;worn=true}else if(it.drink||it.eat)P.inv.push(it)}
  if(worn){rebuildPlayer();if(inside)IS.add(player.mesh)}
  const msg=items.find(i=>i.msg);if(msg&&!stolen)setTimeout(()=>C.toast(msg.msg,1700),1900)}
function consume(){if(!P.inv.length||menuOpen)return;const i=Math.max(0,P.inv.findIndex(x=>P.en<P.max*.6?x.e>=25:true));const it=P.inv.splice(i,1)[0];
  P.en=Math.min(P.max,P.en+(it.e||0));C.tone&&C.tone(it.drink?520:380,.08,'sine',.05);C.toast((it.drink?'Te tomaste ':'Te comiste ')+it.n.toLowerCase()+' (+'+(it.e||0)+' energía)',1500)}
function dropCart(){if(!P.cart.length)return;P.cart=[];C.toast('Devolviste todo a su lugar',1200)}
window.addEventListener('keydown',e=>{if(e.repeat)return;if(e.code==='KeyB')consume();if(e.code==='KeyX'&&inside)dropCart()});
function nearMenu(){const def=CUR.def;let best=null,bd=1.6;for(const m of def.menus){const d=Math.hypot(m.at.x-player.ix,m.at.z-player.iz);if(d<bd){bd=d;best=m}}return best}
function updateInside(dt,inp){const def=CUR.def;const now=performance.now()/1000;if(def.grp.userData.fan)def.grp.userData.fan.rotation.y+=dt*7;if(def.grp.userData.tv)def.grp.userData.tv.material.color.setHSL(.58,.5,.35+Math.sin(now*3.1)*.06+Math.sin(now*7.7)*.04);
  if(def.grp.userData.jets)for(const j of def.grp.userData.jets)j.m.scale.y=j.h*(.8+.2*Math.sin(now*2.3+j.ph));
  if(!menuOpen){const f=[Math.sin(player.cy),Math.cos(player.cy)],r=[-f[1],f[0]];let mx=f[0]*inp.iz+r[0]*inp.ix,mz=f[1]*inp.iz+r[1]*inp.ix;const m=Math.hypot(mx,mz);let sp=0;
    if(m>.08){sp=(inp.run&&canSprint()?4.6:2.8)*Math.min(1,m);mx/=m;mz/=m;const nx=player.ix+mx*sp*dt,nz=player.iz+mz*sp*dt;
      // if already overlapping something, let any step through so the player can always walk free
      const stuck=blocked(def,player.ix,player.iz,.35);if(stuck||!blocked(def,nx,player.iz,.35))player.ix=nx;if(stuck||!blocked(def,player.ix,nz,.35))player.iz=nz;
      const R0=def.R;player.ix=clamp(player.ix,-R0.w/2+.36,R0.w/2-.36);player.iz=clamp(player.iz,-R0.d/2+.36,R0.d/2-.2);player.yaw=angLerp(player.yaw,Math.atan2(mx,mz),Math.min(1,dt*12))}
    player.spd=lerp(player.spd,sp,Math.min(1,dt*8))}else player.spd=lerp(player.spd,0,Math.min(1,dt*8));
  if(player.spd>.3)P.dance=false;const onFloor=onDanceFloor();if(!onFloor)P.dance=false;
  C.animate(player.ch,player.spd,dt,P.dance?'dance':'');player.mesh.position.set(player.ix,P.dance?Math.abs(Math.sin(now*4.2))*.05:0,player.iz);player.mesh.rotation.y=player.yaw;
  if(P.dance)P.en=Math.max(0,P.en-dt*.4);
  if(def.disco){def.discoT=(def.discoT||0)-dt;if(def.discoT<=0){def.discoT=.42;const pal=['#ff2bd6','#00e5ff','#fff200','#7c4dff','#00e676','#ff6d00','#1a1a1a'];for(const m of def.disco)m.color.set(pick(pal))}
    def.lights.forEach((l,i)=>{const a=now*(.9+i*.35)+i*2.1;l.position.set(Math.sin(a)*4.5,3.8,Math.cos(a*1.3)*4.5)})}
  if(player.iz>def.R.d/2-.45&&Math.abs(player.ix-def.exit.x)<1.6&&!menuOpen&&!FADE.busy){fade('',()=>{leave();ENT={kind:'step',t:0}})}
  // people
  for(const p of IN){let speed=0,pose='';
    if(p.kind==='walk'){if(p.wait>0){p.wait-=dt}else{const dx=p.tx-p.x,dz=p.tz-p.z,dd=Math.hypot(dx,dz);if(dd<.2){p.wait=rr(2,6);const sp=pick(def.spots);p.tx=sp[0]+rr(-.4,.4);p.tz=sp[1]+rr(-.4,.4)}
        else{speed=1.1;const nx=p.x+dx/dd*speed*dt,nz=p.z+dz/dd*speed*dt;if(!blocked(def,nx,nz,.3)){p.x=nx;p.z=nz}else{p.wait=.5;const sp=pick(def.spots);p.tx=sp[0];p.tz=sp[1]}p.yaw=angLerp(p.yaw,Math.atan2(dx,dz),Math.min(1,dt*6))}}}
    else if(p.kind==='clerk'){const d=Math.hypot(player.ix-p.x,player.iz-p.z);if(d<5)p.yaw=angLerp(p.yaw,Math.atan2(player.ix-p.x,player.iz-p.z),Math.min(1,dt*3));pose=menuOpen&&d<4?'talk':''}
    else if(p.kind==='sit')pose='chair';
    else if(p.kind==='dance'){pose='dance';p.yaw+=Math.sin(now*.7+p.x)*dt*.8}
    p.ch.mesh.position.set(p.x,p.kind==='sit'?seatY(p.ch):p.kind==='dance'?Math.abs(Math.sin(now*4.2+p.ch.phase))*.05:0,p.z);p.ch.mesh.rotation.y=p.yaw;anim(p.ch,speed,dt,pose)}
  // camera (stays inside the room)
  const H=def.camHf?def.camHf(player.ix,player.iz):def.camH||3.1,dist=def.mall?6:3.8;const fx=Math.sin(player.cy),fz=Math.cos(player.cy);const cp=clamp(player.cp,.12,.7);
  let cx=player.ix-fx*Math.cos(cp)*dist,cz=player.iz-fz*Math.cos(cp)*dist;const R=def.R;cx=clamp(cx,-R.w/2+.25,R.w/2-.25);cz=clamp(cz,-R.d/2+.25,R.d/2-.25);
  if(def.circ){const d=Math.hypot(cx,cz),m=def.circ+.8;if(d>m&&!(cz>0&&Math.abs(cx)<def.exitHW-.2)){cx*=m/d;cz*=m/d}}
  if(def.camara)[cx,cz]=def.camara(cx,cz,player.ix,player.iz);
  C.camera.position.set(cx,Math.min(H,1.6+Math.sin(cp)*dist+.4),cz);C.camera.lookAt(player.ix,1.3,player.iz);
  // la función del teatro: mientras dura manda en la cámara y en el jugador
  if(def.tick&&def.tick(dt,now,menuOpen?{}:inp,IN)){setPrompt('Camina para levantarte');return}
  // prompt
  const F=C.isTouch()?'Toca el botón':'F',pk=nearPick(),m=nearMenu(),cj=nearCaja()&&P.cart.length;
  setPrompt(menuOpen?'':!pk&&!cj&&!m&&onFloor?(P.dance?'¡A gozar! Muévete para dejar de bailar':F+' · bailar'):pk?F+' · tomar '+pk.item.n.toLowerCase()+' ('+C.fmt(pk.item.p)+')':cj?F+' · pagar '+P.cart.length+(P.cart.length>1?' artículos: ':' artículo: ')+C.fmt(cartTotal()):m?F+(m.verbo?' · '+m.verbo:def.home?' · usar '+m.label.toLowerCase():' · comprar en '+m.label):
    player.iz>def.R.d/2-2.2?(P.cart.length?'Llevas '+P.cart.length+' sin pagar: si sales es robo'+(C.isTouch()?'':' (X: devolver)'):'Sal por la puerta para volver a la calle'):P.cart.length&&def.caja?'Paga en la caja, junto al mostrador':'')}
function seatY(ch){return .46-(ch.model==='f'?.93:1.0)+.1}
function onDanceFloor(){const f=CUR.def&&CUR.def.floor;return !!f&&player.ix>f.x0&&player.ix<f.x1&&player.iz>f.z0&&player.iz<f.z1}

/* menú de compras */
const shopEl=document.createElement('div');shopEl.id='shopUI';shopEl.innerHTML='<div class="sbox"><h3></h3><div class="items"></div><div class="foot"><span class="bal"></span><button class="close">Salir</button></div></div>';document.body.appendChild(shopEl);
const st=document.createElement('style');st.textContent=`#shopUI{position:fixed;inset:0;display:none;align-items:center;justify-content:center;z-index:30;background:rgba(10,8,6,.35)}#shopUI.on{display:flex}
#shopUI .sbox{width:min(460px,calc(100vw - 32px));max-height:calc(100vh - 40px);overflow:auto;background:rgba(23,19,15,.93);border:1px solid rgba(240,180,41,.5);border-radius:10px;padding:16px;color:#f5ead7;font:15px var(--body,system-ui)}
#shopUI h3{margin:0 0 10px;font:600 22px var(--display,Georgia);color:#f0b429}#shopUI .items{display:flex;flex-direction:column;gap:6px}
#shopUI .it{display:flex;justify-content:space-between;gap:10px;align-items:center;padding:10px 12px;border-radius:7px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.08);color:inherit;font:inherit;text-align:left;cursor:pointer}
#shopUI .it:hover,#shopUI .it:focus{background:rgba(240,180,41,.18);outline:none}#shopUI .it b{color:#8ac926;font-variant-numeric:tabular-nums;white-space:nowrap}#shopUI .it small{display:block;opacity:.7;font-size:12px}
#shopUI .it.no b{color:#e4572e}#shopUI .foot{display:flex;justify-content:space-between;align-items:center;margin-top:12px}#shopUI .close{background:#e4572e;color:#fff;border:0;border-radius:6px;padding:10px 20px;font:700 15px inherit;cursor:pointer}
#energy{width:150px;height:8px;background:rgba(0,0,0,.45);border:1px solid rgba(255,255,255,.25);border-radius:5px;overflow:hidden;margin:6px 0 0 auto}#energy i{display:block;height:100%;width:100%;background:linear-gradient(90deg,#3fa34d,#8ac926);transition:width .2s}
#energyL{font:700 10px var(--body,system-ui);letter-spacing:.12em;color:#f5ead7;text-align:right;margin-top:4px;text-shadow:0 1px 2px #000}
#radio{position:fixed;left:50%;top:14px;transform:translateX(-50%);font:700 15px var(--body,system-ui);color:#f0b429;background:rgba(23,19,15,.75);padding:6px 14px;border-radius:16px;display:none;z-index:5}#radio.on{display:block}`;document.head.appendChild(st);
shopEl.querySelector('.close').addEventListener('click',closeMenu);
function effectText(it){if(it.d)return it.d;if(it.o)return 'Ropa';if(it.e)return '+'+it.e+' energía'+(it.max?' · aguante +'+it.max:'');return it.msg?'Recuerdo':''}
function openMenu(m,sub){menuOpen=m;m.sub=sub||null;const items=m.items=sub?sub.items:menuItems(m.menu);shopEl.querySelector('h3').textContent=sub?sub.title:m.label;const box=shopEl.querySelector('.items');box.innerHTML='';
  items.forEach((it,i)=>{const b=document.createElement('button');b.className='it'+(funds()<it.p?' no':'');b.innerHTML=`<span>${i<9?(i+1)+'. ':''}${it.n}<small>${effectText(it)}</small></span><b>${it.tag!==undefined?it.tag:it.p?C.fmt(it.p):it.run||it.go||it.act?'':'Gratis'}</b>`;b.addEventListener('click',()=>buy(it));box.appendChild(b)});
  refreshBal();shopEl.classList.add('on')}
function refreshBal(){const extra=HOOK.balText?HOOK.balText():'';shopEl.querySelector('.bal').textContent='Efectivo '+C.fmt(C.getMoney())+extra;const items=menuOpen.items||[];shopEl.querySelectorAll('.it').forEach((b,i)=>b.classList.toggle('no',!!items[i]&&funds()<items[i].p))}
function closeMenu(){menuOpen=null;shopEl.classList.remove('on')}
function buy(it){const m=menuOpen;if(!m)return;
  if(it.act){closeMenu();if(API.onHome)API.onHome(it.act);return}
  if(it.go){const sub=it.go();if(sub)openMenu(m,sub);return}
  if(it.run){it.run(it);if(menuOpen===m)openMenu(m,m.sub&&m.sub.again?m.sub.again():null);return}
  if(!charge(it.p,true))return;C.chime();
  if(it.e){P.en=Math.min(P.max+(it.max||0),P.en+it.e);if(it.max)P.max+=it.max;P.en=Math.min(P.en,P.max)}
  if(it.o){Object.assign(P.spec,it.o);if(it.o.hat===null)delete P.spec.hat;rebuildPlayer();IS.add(player.mesh)}
  C.toast(it.msg||('Compraste: '+it.n.toLowerCase()),1600);refreshBal()}
window.addEventListener('keydown',e=>{if(!menuOpen)return;if(e.code==='Escape'){if(menuOpen.sub)openMenu(menuOpen);else closeMenu();return}const n=parseInt(e.key,10);if(n>=1&&n<=9){const it=(menuOpen.items||[])[n-1];if(it)buy(it)}});

/* =========================================================================================
   6. POSES EXTRA: salto, golpe, sentado en silla
   ========================================================================================= */
const aim=C.PPL.aim;
C.PPL.POSES.chair=ch=>{aim(ch,'LeftUpLeg',.1,-.05,1);aim(ch,'RightUpLeg',-.1,-.05,1);aim(ch,'LeftLeg',.03,-1,.1);aim(ch,'RightLeg',-.03,-1,.1);
  aim(ch,'LeftArm',.2,-.85,.45);aim(ch,'RightArm',-.2,-.85,.45);aim(ch,'LeftForeArm',-.15,-.15,1);aim(ch,'RightForeArm',.15,-.15,1)};
C.PPL.POSES.dance=(ch,t)=>{const k=t*4.2+ch.phase,s=Math.sin(k),c=Math.cos(k*.5);
  aim(ch,'Spine',.14*s,1,.06,.7);aim(ch,'LeftArm',.55,.25+.55*Math.max(0,s),.35,.9);aim(ch,'RightArm',-.55,.25+.55*Math.max(0,-s),.35,.9);
  aim(ch,'LeftForeArm',.15,.85,.4*c,.85);aim(ch,'RightForeArm',-.15,.85,-.4*c,.85);aim(ch,'LeftUpLeg',.08,-1,.2*Math.max(0,s),.6);aim(ch,'RightUpLeg',-.08,-1,.2*Math.max(0,-s),.6)};
C.PPL.POSES.domino=ch=>{C.PPL.POSES.chair(ch);aim(ch,'LeftArm',.25,-.6,.75);aim(ch,'RightArm',-.25,-.6,.75);aim(ch,'LeftForeArm',-.3,-.05,1);aim(ch,'RightForeArm',.3,-.05,1)};
function anim(ch,speed,dt,pose){C.PPL.animate(ch,speed,dt,pose)}
const ACT={jumpY:0,vy:0,air:false,punchT:0,punchSide:1,hitDone:false};
function jump(){if(player.swim||player.car||player.ride||ENT||inside||ACT.air||menuOpen)return;if(P.en<4){C.toast('Estás muy cansado',900);return}ACT.vy=5.4;ACT.air=true;P.en=Math.max(0,P.en-3)}
function punch(){if(player.swim||player.car||player.ride||ENT||menuOpen||ACT.punchT>0)return;ACT.punchT=.42;ACT.punchSide=-ACT.punchSide;ACT.hitDone=false;C.tone&&C.tone(140,.08,'triangle',.05)}
function footPost(dt,inp){// energy
  const sprinting=inp.run&&player.spd>5;if(sprinting)P.en=Math.max(0,P.en-8*dt);else P.en=Math.min(P.max,P.en+(player.spd<1?5:2.5)*dt);
  if(ACT.air){ACT.vy-=15*dt;ACT.jumpY+=ACT.vy*dt;if(ACT.jumpY<=0){ACT.jumpY=0;ACT.vy=0;ACT.air=false}}
  const ch=player.ch;
  if(ACT.air){const k=clamp(ACT.jumpY/0.5,0,1);aim(ch,'LeftUpLeg',.1,-.6,.8,k);aim(ch,'RightUpLeg',-.1,-.8,.3,k);aim(ch,'LeftLeg',0,-.8,-.6,k);aim(ch,'RightLeg',0,-1,-.3,k);aim(ch,'LeftArm',.6,.3,.3,k*.8);aim(ch,'RightArm',-.6,.3,.3,k*.8)}
  if(ACT.punchT>0){ACT.punchT-=dt;const t=1-ACT.punchT/.42;const k=t<.35?t/.35:Math.max(0,1-(t-.35)/.65);const R=ACT.punchSide>0;
    aim(ch,R?'RightArm':'LeftArm',R?-.12:.12,.05,1,k);aim(ch,R?'RightForeArm':'LeftForeArm',R?-.05:.05,.08,1,k);aim(ch,R?'LeftArm':'RightArm',R?.25:-.25,-.4,.6,k*.7);aim(ch,R?'LeftForeArm':'RightForeArm',R?-.3:.3,.6,.6,k*.7);
    if(t>.3&&!ACT.hitDone){ACT.hitDone=true;hitAt(player.x+Math.sin(player.yaw)*1,player.z+Math.cos(player.yaw)*1)}}
  if(ACT.jumpY>0)player.mesh.position.y+=ACT.jumpY}
function hitAt(x,z){let hit=false;for(const p of C.ALLP){if(!p.vis||p.down>0)continue;if(dist2(p.x,p.z,x,z)<.95){p.down=5;p.skin=true;hit=true}}
  for(const g of GROUPS)for(const p of g.people)if(!p.down&&dist2(p.x,p.z,x,z)<.95){p.down=5;hit=true}
  if(hit){C.crash(.16);if(C.policeNear(player.x,player.z,60))C.crime(1,'¡La policía te vio pegándole a alguien!');else C.toast('¡Pum!',600)}}

/* entrar / salir de un vehículo: la persona rodea el carro hasta la puerta, coge la manija, la abre, mete primero una pierna agachando
   la cabeza, se sienta, mete la otra y cierra la puerta; en moto o cicla pasa la pierna por encima del asiento. Los pies y las manos
   siguen puntos del vehículo (PPL.reach), así no patinan ni atraviesan la lata. Las puertas son las de la carrocería (vehiculos.js) */
const DOORS=[];
const hasDoors=v=>!!v.rig.doorDefs;
function doorKey(v,side,rear){if(!hasDoors(v))return null;const k=side>0?'L':'R',D=v.rig.doorDefs;const d=D.find(d=>d.key===k+(rear?'r':'f'))||D.find(d=>d.key===k+'f');return d?d.key:null}
function doorFor(v,side,rear){const key=doorKey(v,side,rear);if(!key)return null;v.rig.doors=v.rig.doors||{};if(v.rig.doors[key])return v.rig.doors[key];
  const d={key,side,cur:0,tgt:0,v,o:null,def:v.rig.doorDefs.find(q=>q.key===key)};v.rig.doors[key]=d;return d}
function openDoorTo(d,t){if(!d)return;d.tgt=t;if(t>0&&!d.o){d.o=C.VK.openDoor(d.v.rig,d.key);if(!DOORS.includes(d))DOORS.push(d)}}
function updateDoors(dt){for(let i=DOORS.length-1;i>=0;i--){const d=DOORS[i];d.cur=clamp(d.cur+clamp(d.tgt-d.cur,-dt*3,dt*2.4),0,1);const k=d.cur*d.cur*(3-2*d.cur);d.o.g.rotation.y=-d.side*k*1.12;
    if(d.tgt===0&&d.cur===0){C.VK.closeDoor(d.v.rig,d.key);d.o=null;DOORS.splice(i,1);if(C.tone&&dist2(d.v.x,d.v.z,player.x,player.z)<25)C.tone(95,.09,'triangle',.06)}}}
// local (car space) → world
function wpt(v,lx,lz){const c=Math.cos(v.yaw),s=Math.sin(v.yaw);return{x:v.x+lx*c+lz*s,z:v.z-lx*s+lz*c}}
// z of the front or rear seat: cars give their own rear seat (rz) that fits under the roof
function seatZ(v,rear){const s=v.rig.seat;return rear?(s.rz!==undefined?s.rz:s.z-(v.rig.moto?.42:.95)):s.z}
const hipOf=ch=>ch.model==='f'?.93:1.0;
function seatLocal(v,ch,rear){const s=v.rig.seat,m=v.rig.moto;return V3(rear?-(s.rx!==undefined?s.rx:s.x):s.x,s.y-hipOf(ch)+(m?.06:.12)+(rear?(m?.04:s.ry||0):0),seatZ(v,rear))}
// datos del puesto para la pose de sentado (gente.js)
function seatInfo(v,ch,rear){const p=seatLocal(v,ch,rear);return{rig:v.rig,rear:!!rear,x:p.x,z:p.z,hip:p.y+hipOf(ch),aisle:!!v.rig.seat.aisle}}
const SITB=[['LeftUpLeg',.12,-.12,1],['RightUpLeg',-.12,-.12,1],['LeftLeg',.02,-1,.25],['RightLeg',-.02,-1,.25],['LeftArm',.22,-.55,.8],['RightArm',-.22,-.55,.8],['LeftForeArm',-.25,.15,1],['RightForeArm',.25,.15,1]];
function sitBlend(ch,k){if(k<=.01)return;for(const b of SITB)aim(ch,b[0],b[1],b[2],b[3],Math.min(1,k))}
// donde se para la persona para abrir: un poco detrás de la manija, para que la puerta no la golpee al girar
function doorSpot(v,side,rear){const w=v.rig.wid/2,k=doorKey(v,side,rear);if(k){const d=v.rig.doorDefs.find(d=>d.key===k);return{lx:side*(w+.42),lz:d.z0-.12}}
  return{lx:side*(w+(v.rig.moto?.22:.45)),lz:seatZ(v,rear)-(v.rig.moto?.02:.1)}}
function toLocal(v,x,z){const dx=x-v.x,dz=z-v.z,c=Math.cos(v.yaw),s=Math.sin(v.yaw);return{x:dx*c-dz*s,z:dx*s+dz*c}}
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
let ENT=null;
// camino a pie hasta la puerta rodeando el vehículo (en coordenadas del carro), por la trompa o por la cola según quede más cerca
function walkPath(v,a,b){const w=v.rig.wid/2+.42,l=v.rig.len/2+.45,hit=(p,q)=>{for(let i=1;i<12;i++){const t=i/12,x=lerp(p.x,q.x,t),z=lerp(p.z,q.z,t);if(Math.abs(x)<w-.12&&Math.abs(z)<l-.12)return true}return false};
  if(v.rig.moto||!hit(a,b))return[b];const sb=Math.sign(b.x)||1,sa=Math.sign(a.x)||1;let best=null,bd=1e9;
  for(const e of [1,-1])for(const P of [[{x:sb*w,z:e*l},b],[{x:sa*w,z:e*l},{x:sb*w,z:e*l},b]]){let p=a,d=0,ok=true;for(const q of P){if(hit(p,q))ok=false;d+=Math.hypot(q.x-p.x,q.z-p.z);p=q}if(ok&&d<bd){bd=d;best=P}}
  return best||[b]}
function enterCar(v,done,opts){opts=opts||{};const side=opts.rear?-1:1;const sp=doorSpot(v,side,opts.rear);ENT={kind:'in',v,done,opts,side,lx:sp.lx,lz:sp.lz,phase:'walk',t:0,victim:opts.victim||null,path:walkPath(v,toLocal(v,player.x,player.z),{x:sp.lx,z:sp.lz})}}
function exitCar(v,opts,done){opts=opts||{};const free=(s)=>{const sp=doorSpot(v,s,opts.rear),tp=wpt(v,sp.lx,sp.lz);return C.onLand(tp.x,tp.z)&&!C.solidAt(tp.x,tp.z)};
  let side=opts.rear?-1:1;const canSwap=!v.rig.seat.aisle||!opts.rear;if(!free(side)&&free(-side)&&canSwap)side=-side;const sp=doorSpot(v,side,opts.rear),quick=!!opts.quick;
  const d=doorFor(v,side,opts.rear);ENT={kind:'out',v,done,opts,side,phase:'open',t:0,lx:sp.lx,lz:sp.lz,quick,door:d};openDoorTo(d,1);mountOn(ENT,player.ch);boardPose(ENT,player.ch,0,0,1)}
/* ---- la persona cuelga de la carrocería mientras sube o baja: se mueve, se inclina y frena con ella */
function mountOn(e,ch){const v=e.v,B=v.rig.body;ch.sitV=null;if(ch.mesh.parent)ch.mesh.parent.remove(ch.mesh);B.add(ch.mesh);ch.mesh.visible=true;v.rig.root.updateMatrixWorld(true);
  const g=wpt(v,e.lx,e.lz),q=B.worldToLocal(V3(g.x,C.standY(g.x,g.z),g.z));e.gy=q.y;e.seat=seatLocal(v,ch,e.opts.rear);e.info=seatInfo(v,ch,e.opts.rear);
  e.dur=(v.rig.moto?.95:e.info.aisle&&e.opts.rear?2.1:e.v.rig.ctl&&e.v.rig.ctl.fl>.7?1.35:1.1)*(e.quick?.55:1);if(e.kind==='out')e.yaw0=e.side*(v.rig.moto?.25:.5);}
const hump=(k,a,b)=>k<=a||k>=b?0:Math.pow(Math.sin((k-a)/(b-a)*Math.PI),.8),ss=(a,b,k)=>{k=clamp((k-a)/(b-a),0,1);return k*k*(3-2*k)};
// curva suave (Catmull-Rom) por puntos [k,x,y,z]
function along(K,k){let i=0;while(i<K.length-2&&k>K[i+1][0])i++;const a=K[i],b=K[i+1],p=K[i-1]||a,n=K[i+2]||b,h=b[0]-a[0],t=clamp((k-a[0])/h,0,1),t2=t*t,t3=t2*t;
  return[1,2,3].map(j=>{const m0=p===a?0:(b[j]-p[j])/(b[0]-p[0])*h,m1=n===b?0:(n[j]-a[j])/(n[0]-a[0])*h;return(2*t3-3*t2+1)*a[j]+(t3-2*t2+t)*m0+(-2*t3+3*t2)*b[j]+(t3-t2)*m1})}
const _w=V3(0,0,0);
/* pose de subir en el punto k (0: parado junto a la puerta · 1: sentado). Bajar es la misma al revés */
function boardPose(e,ch,k,dt,hand){const v=e.v,R=v.rig,B=R.body,c=R.ctl||{},s=e.side,w=R.wid/2,H=hipOf(ch),S=e.seat,P=C.PPL,hy=S.y+H,g=e.gy,m=ch.mesh,yaw0=e.yaw0;
  const inL=s>0?'RL':'LL',outL=s>0?'LL':'RL',inA=s>0?'RA':'LA',outA=s>0?'LA':'RA',inF=s>0?'RightFoot':'LeftFoot',outF=s>0?'LeftFoot':'RightFoot';
  const W=(x,y,z)=>B.localToWorld(_w.set(x,y,z));P.animate(ch,0,dt,'');
  const cs=Math.cos(yaw0),sn=Math.sin(yaw0),foot=(q)=>[e.lx+q*.1*cs,g+.1,e.lz-q*.1*sn];// pies al arrancar, debajo de la cadera
  const fin=q=>{const r=e.opts.rear;if(r){if(c.rfeet)return c.rfeet[q>0?0:1];return[S.x+q*.12,(c.fl||0)+.1,S.z+(e.info.aisle?.42:.5)]}return c.feet?c.feet[q>0?0:1]:[S.x+q*.15,S.y+.3,S.z+.4]};
  const inQ=-s,outQ=s,f0i=foot(inQ),f0o=foot(outQ),f1i=fin(inQ),f1o=fin(outQ);const aimC=(b,x,y,z,q)=>{const a=m.rotation.y,co=Math.cos(a),si=Math.sin(a);P.aim(ch,b,x*co-z*si,y,x*si+z*co,q)};
  const put=(p,yaw)=>{m.position.set(p[0],p[1]-H,p[2]);m.rotation.set(0,yaw,0);m.updateMatrixWorld(true)};
  if(R.moto){// por encima del asiento: la pierna del lado de la moto pasa por atrás
    const top=c.top||1,zb=S.z-(e.opts.rear?.3:.42);
    put(along([[0,e.lx,g+H,e.lz],[.3,s*.3,Math.max(hy+.03,g+H-.02),S.z-.02],[.68,s*.05,hy+.1,S.z],[1,S.x,hy,S.z]],k),yaw0*(1-ss(0,.35,k)));
    P.straighten(ch,ss(0,.2,k));const L=hump(k,.05,.95);aimC('Spine',s*.22*L,1,lerp(.02,c.lean||.1,ss(.1,.8,k))+.3*L,1);
    let p=along([[0,...f0i],[.18,s*.2,g+.3,S.z-.3],[.4,s*.1,top+.12,zb],[.55,-s*.12,top+.1,zb+.05],[.78,-s*.3,.62,S.z-.12],[1,...f1i]],k);P.reach(ch,inL,W(p[0],p[1],p[2]),-s*.7,.5,.8);aimC(inF,-s*.2,-.3,1,1);
    const st=[s*.3,g+.1,S.z+.06],fd=!e.opts.rear&&s>0?1:0,q=ss(0,.16,k),r=fd?0:ss(.74,1,k);p=[lerp(lerp(f0o[0],st[0],q),f1o[0],r),lerp(lerp(f0o[1],st[1],q)+.05*Math.sin(q*Math.PI),f1o[1],r),lerp(lerp(f0o[2],st[2],q),f1o[2],r)];P.reach(ch,outL,W(p[0],p[1],p[2]),s*.4,.3,1);aimC(outF,s*.15,-.1,1,1);
    if(c.bar&&!e.opts.rear)for(const [a,q,t0] of [[outA,s,.02],[inA,-s,.1]]){const u=ss(t0,t0+.2,k);P.reach(ch,a,W(q*c.bar[0],c.bar[1]+.02,c.bar[2]-.075),q*.9,-.8,-.3,u)}
    else if(e.opts.rear)for(const [a,q] of [[outA,s],[inA,-s]])P.reach(ch,a,W(q*.2,hy+.42,S.z+.36),q*.9,-.8,-.2,hump(k,.02,1.2)*.95);
    if(k>.8)P.seated(ch,e.info,ss(.8,1,k));return}
  if(e.info.aisle&&e.opts.rear){// buseta: sube el escalón, camina por el pasillo y se sienta
    const fl=c.fl,D=e.door?e.door.def:null,dz=D?D.z0+.3:e.lz,wy=g+H;const pts=[[0,e.lx,wy,e.lz],[.14,s*(w+.25),wy,dz],[.3,s*(w-.28),fl+H-.12,dz],[.42,0,fl+H,dz-.15],[.7,0,fl+H,S.z+.36],[.82,S.x*.5,fl+H-.03,S.z+.3],[1,S.x,hy,S.z]];
    const p=along(pts,k),q=along(pts,Math.min(1,k+.02)),yw=Math.atan2(q[0]-p[0],q[2]-p[2]);const back=e.kind==='out'?Math.PI:0;let yaw=k<.02?yaw0:k<.72?yw+back:0;if(e.byaw===undefined)e.byaw=yaw0;e.byaw=angLerp(e.byaw,yaw,Math.min(1,dt*9));
    put(p,e.byaw);if(k<.76){P.animate(ch,1.5,dt,'')}const u=ss(.76,1,k);if(u>0){P.straighten(ch,u);P.seated(ch,e.info,u)}return}
  // carro: cadera hacia el hueco, se sienta de lado y gira hacia adelante
  const D=e.door?e.door.def:null,sill=c.sill||.45,hi=(c.fl||0)>.7,cx=D?s*(w-.02):s*w*.8,zo=D?clamp(S.z+.12,D.z0+.2,D.z1-.3):S.z;
  put(along([[0,e.lx,g+H,e.lz],[.3,s*(w+(hi?.24:.2)),hi?g+H+.12:g+H-.09,zo-.06],[.62,lerp(s*w,S.x,.62),hy+(hi?.16:.1),S.z+.05],[1,S.x,hy,S.z]],k),yaw0*(1-ss(.02,.42,k))+s*.22*hump(k,.2,.9));
  P.straighten(ch,ss(0,.2,k));const duck=hump(k,.1,.92);aimC('Spine',-s*.4*duck,1,lerp(.02,c.lean||0,ss(.6,1,k))+(hi?.38:.55)*duck,1);aimC('Neck',-s*.3*duck,1,.75*duck,1);
  const sy=sill+.2;let p=along(hi?[[0,...f0i],[.2,s*(w+.02),g+.62,zo+.16],[.34,s*(w-.02),g+.62,zo+.16],[.55,s*(w-.2),sy,S.z+.45],[.78,...f1i],[1,...f1i]]:[[0,...f0i],[.12,lerp(f0i[0],s*(w+.2),.5),g+.16,zo+.02],[.32,s*(w-.02),sy,zo+.24],[.55,lerp(s*w,f1i[0],.65),sy-.03,S.z+.5],[.78,...f1i],[1,...f1i]],k);
  P.reach(ch,inL,W(p[0],p[1],p[2]),-s*.1,.6,1);aimC(inF,0,-.12,1,ss(0,.1,k));
  const st=[s*(w+.26),g+.1,zo+.1],u=ss(.02,.2,k),t1=hi?.42:.5;p=k<t1?[lerp(f0o[0],st[0],u),lerp(f0o[1],st[1],u)+.07*Math.sin(u*Math.PI),lerp(f0o[2],st[2],u)]:along([[t1,...st],[lerp(t1,1,.45),s*(w+.02),sy+.02,Math.min(S.z+.42,D?D.z1-.16:9)],[lerp(t1,1,.75),lerp(s*w,f1o[0],.7),sy-.04,S.z+.55],[1,...f1o]],k);
  P.reach(ch,outL,W(p[0],p[1],p[2]),s*.25,.6,1);aimC(outF,s*.1,-.12,1,ss(0,.1,k));
  // la mano de adentro busca el timón; la de afuera se apoya en la puerta
  const wh=c.wheel;if(wh&&!e.opts.rear)P.reach(ch,inA,W(wh.x-s*wh.r*.9,wh.y+.03,wh.z-.05),-s*.5,-.8,-.3,ss(.22,.5,k));else P.reach(ch,inA,W(S.x-s*.16,hy+.08,S.z+.28),-s*.7,-.6,-.4,ss(.3,.7,k));
  if(hand&&e.door&&e.door.o){const o=e.door.o;o.g.updateMatrixWorld(true);P.reach(ch,outA,o.g.localToWorld(_w.set(-s*.03,o.D.out[1]+.17,(o.D.z0-o.D.z1)*.72)),s*.8,-.6,-.2,hump(k,.04,1.02)*.95*hand)}
  if(k>.74)P.seated(ch,e.info,ss(.74,1,k)*.999)}
// la mano de afuera sobre la puerta (por dentro o por fuera)
function handOnDoor(e,ch,out,blend,arm){const d=e.door;if(!d||!d.o||blend<=0)return;d.o.g.updateMatrixWorld(true);const h=out?d.o.hout:d.o.hin;const s=e.side;const p=d.o.g.localToWorld(_w.copy(h));C.PPL.reach(ch,arm||(s>0?'LA':'RA'),p,s*.7,-.8,-.2,blend)}
function syncEnt(e,ch){const p=ch.mesh.getWorldPosition(V3(0,0,0));player.x=p.x;player.z=p.z;player.yaw=e.v.yaw+ch.mesh.rotation.y}
function dropEnt(e,ch){syncEnt(e,ch);if(ch.mesh.parent)ch.mesh.parent.remove(ch.mesh);C.scene.add(ch.mesh);ch.mesh.position.set(player.x,C.standY(player.x,player.z),player.z);ch.mesh.rotation.set(0,player.yaw,0)}
// se corta a medias (arresto, desmayo, cargar partida): la persona vuelve a la calle y la puerta se cierra
function cancelEnt(){const e=ENT;if(!e||!e.v)return;ENT=null;if(e.door)e.door.tgt=0;if(player.ch.mesh.parent===e.v.rig.body)dropEnt(e,player.ch)}
// a pulled-out driver: stumbles out, falls, gets up and runs away shouting
const VICT=[];
function startVictim(e){const ch=e.victim,v=e.v;ch.sitV=null;const p=ch.mesh.getWorldPosition(V3(0,0,0));if(ch.mesh.parent)ch.mesh.parent.remove(ch.mesh);C.scene.add(ch.mesh);ch.mesh.visible=true;ch.mesh.position.copy(p);ch.mesh.rotation.set(0,v.yaw,0);
  const out=wpt(v,e.lx+e.side*1.1,e.lz-.4);VICT.push({ch,t:0,from:p.clone(),to:out,yaw:Math.atan2(out.x-p.x,out.z-p.z),done:e.opts.onVictimDone,x:out.x,z:out.z});
  C.toast(pick(['—¡Oye! ¡Mi carro!','—¡Ladrón! ¡Auxilio!','—¡Ey, ey! ¿Qué te pasa?']),1500);C.crash&&C.crash(.1)}
function updateVictims(dt){for(let i=VICT.length-1;i>=0;i--){const q=VICT[i],ch=q.ch;q.t+=dt;const t=q.t;
    if(t<.6){const k=t/.6,s=k*k*(3-2*k);ch.mesh.position.set(lerp(q.from.x,q.to.x,s),lerp(q.from.y,C.ground(q.to.x,q.to.z),s)+Math.sin(k*Math.PI)*.25,lerp(q.from.z,q.to.z,s));ch.mesh.rotation.set(0,q.yaw,0);
      anim(ch,0,dt,'');sitBlend(ch,1-s);aim(ch,'LeftArm',.5,.6,.3,.8);aim(ch,'RightArm',-.5,.6,.3,.8)}
    else if(t<2.6){const k=t<1.1?(t-.6)/.5:t<2.1?1:1-(t-2.1)/.5;ch.mesh.rotation.set(-Math.PI/2*k*k,q.yaw,0);ch.mesh.position.set(q.x,C.ground(q.x,q.z)+.22*k,q.z);anim(ch,0,dt,'')}
    else if(t<9){if(!q.dir){let dx=q.x-player.x,dz=q.z-player.z;const l=Math.hypot(dx,dz)||1;q.dir=[dx/l,dz/l]}
      const sp=5.2;let nx=q.x+q.dir[0]*sp*dt,nz=q.z+q.dir[1]*sp*dt;if(!C.onLand(nx,nz)||C.solidAt(nx+q.dir[0],nz+q.dir[1])){q.dir=[-q.dir[1],q.dir[0]];nx=q.x;nz=q.z}
      q.x=nx;q.z=nz;ch.mesh.rotation.set(0,angLerp(ch.mesh.rotation.y,Math.atan2(q.dir[0],q.dir[1]),Math.min(1,dt*8)),0);ch.mesh.position.set(q.x,C.ground(q.x,q.z),q.z);anim(ch,sp,dt,'')}
    else{C.scene.remove(ch.mesh);VICT.splice(i,1);q.done&&q.done()}}}
function tween(dt){if(!ENT)return false;const e=ENT,v=e.v,ch=player.ch;e.t+=dt;
  if(e.kind==='shop'){const s=e.shop;const inYaw=Math.atan2(-s.nx,-s.nz);
    if(e.ph==='walk'){const tx=s.wx+s.nx*.85,tz=s.wz+s.nz*.85,dx=tx-player.x,dz=tz-player.z,d=Math.hypot(dx,dz);
      if(d>.12&&e.t<2.6){const sp=Math.min(1.7,d*3+.4);player.x+=dx/d*Math.min(d,sp*dt);player.z+=dz/d*Math.min(d,sp*dt);player.yaw=angLerp(player.yaw,Math.atan2(dx,dz),Math.min(1,dt*10));C.animate(ch,sp,dt,'')}
      else{e.ph='push';e.t=0}}
    if(e.ph==='push'){player.yaw=angLerp(player.yaw,inYaw,Math.min(1,dt*12));C.animate(ch,0,dt,'');const k=Math.min(1,e.t/.3);aim(ch,'RightArm',-.1,.2,1,k);aim(ch,'RightForeArm',0,.1,1,k);C.tone&&e.t<dt*1.5&&C.tone(180,.05,'triangle',.03);
      if(e.t>.42&&fade(s.name,()=>{ENT=null;enter(s)})){e.ph='in';e.t=0}/* si otro fundido sigue en curso, se reintenta en el siguiente cuadro */}
    if(e.ph==='in'){player.yaw=inYaw;player.x-=s.nx*1.1*dt;player.z-=s.nz*1.1*dt;C.animate(ch,1.1,dt,'')}
    player.mesh.position.set(player.x,C.standY(player.x,player.z),player.z);player.mesh.rotation.y=player.yaw;return true}
  if(e.kind==='step'){const sp=e.t<.55?1.8:0;player.x+=Math.sin(player.yaw)*sp*dt;player.z+=Math.cos(player.yaw)*sp*dt;C.animate(ch,sp,dt,'');player.mesh.position.set(player.x,C.standY(player.x,player.z),player.z);player.mesh.rotation.y=player.yaw;if(e.t>.6)ENT=null;return true}
  if(e.kind==='out'){
    if(e.phase==='open'){const T=e.quick||!e.door?0:.42;boardPose(e,ch,1,dt,0);handOnDoor(e,ch,false,ss(0,.12,e.t)*(1-ss(.36,.5,e.t)));if(e.t>=T){e.phase='move';e.t=0}}
    else if(e.phase==='move'){const u=Math.min(1,e.t/e.dur),k=1-(.35*u+.65*u*u*(3-2*u));boardPose(e,ch,k,dt,1);if(u>=1){if(e.quick||!e.door){if(e.door)e.door.tgt=0;ENT=null;dropEnt(e,ch);e.done&&e.done();return true}dropEnt(e,ch);e.phase='shut';e.t=0}}
    else{// de pie: empuja la puerta y la cierra
      const d=e.door;if(e.t>.1)d.tgt=0;player.yaw=angLerp(player.yaw,v.yaw-e.side*.35,Math.min(1,dt*7));C.animate(ch,0,dt,'');player.mesh.position.set(player.x,C.standY(player.x,player.z),player.z);player.mesh.rotation.set(0,player.yaw,0);
      if(d.o)handOnDoor(e,ch,true,ss(0,.12,e.t)*(1-ss(.3,.5,e.t)),e.side>0?'RA':'LA');if(e.t>.5){ENT=null;e.done&&e.done()}return true}
    syncEnt(e,ch);return true}
  // subir: caminar hasta la puerta
  if(e.phase==='walk'){const L=toLocal(v,player.x,player.z),q=e.path[0],tp=wpt(v,q.x,q.z),dx=tp.x-player.x,dz=tp.z-player.z,d=Math.hypot(dx,dz),last=e.path.length===1;
    if(d<(last?.07:.3)&&!last){e.path.shift();return tween(0)}
    if(d>.07&&e.t<6){const want=last?Math.min(4.6,d*4.2+.5):4.6;e.sp=lerp(e.sp===undefined?Math.min(player.spd||0,4.6):e.sp,want,Math.min(1,dt*9));const mv=Math.min(d,e.sp*dt);player.x+=dx/d*mv;player.z+=dz/d*mv;
      const near=last?1-ss(.15,.8,d):0,ty=v.yaw-e.side*(v.rig.moto?.25:Math.PI/2);player.yaw=angLerp(player.yaw,angLerp(Math.atan2(dx,dz),ty,near),Math.min(1,dt*10));C.animate(ch,e.sp,dt,'')}
    else{e.phase='open';e.t=0;e.pulled=false;e.door=doorFor(v,e.side,e.opts.rear);if(!e.door&&!e.victim)e.t=9}}
  if(e.phase==='open'||e.phase==='pull'){const tp=wpt(v,e.lx,e.lz);player.x=lerp(player.x,tp.x,Math.min(1,dt*10));player.z=lerp(player.z,tp.z,Math.min(1,dt*10));
    player.yaw=angLerp(player.yaw,v.yaw-e.side*(v.rig.moto?.25:e.phase==='open'?.95:1.35),Math.min(1,dt*9));C.animate(ch,0,dt,'');player.mesh.position.set(player.x,C.standY(player.x,player.z),player.z);player.mesh.rotation.set(0,player.yaw,0);player.mesh.updateMatrixWorld(true);
    if(e.phase==='open'){// coge la manija y hala
      const arm=e.side>0?'RA':'LA';if(e.door){if(e.t>.2&&!e.pulled){e.pulled=true;openDoorTo(e.door,1);C.tone&&C.tone(260,.04,'square',.025)}
        const D=e.door.def,k=ss(0,.18,e.t)*(1-ss(.42,.62,e.t));if(e.door.o)handOnDoor(e,ch,true,k,arm);else C.PPL.reach(ch,arm,v.rig.body.localToWorld(_w.set(e.side*(D.hx+.02),D.out[1],D.z0+.12)),e.side*.7,-.8,-.2,k);aim(ch,'Spine',0,1,.12*k,1)}
      if(e.t>(e.door?.5:.05)){if(e.victim){e.phase='pull';e.t=0;startVictim(e)}else e.phase='go'}}
    else{const k=Math.sin(Math.min(1,e.t/.6)*Math.PI);aim(ch,'LeftArm',.15,-.1,1,.9);aim(ch,'RightArm',-.15,-.1,1,.9);aim(ch,'LeftForeArm',-.1,-.3,1,k);aim(ch,'RightForeArm',.1,-.3,1,k);aim(ch,'Spine',0,1,-.35*k,.6);if(e.t>.7)e.phase='go'}
    if(e.phase==='go'){e.phase='in';e.t=0;const y=wrap(player.yaw-v.yaw),L=toLocal(v,player.x,player.z);e.lx=L.x;e.lz=L.z;mountOn(e,ch);e.yaw0=y;boardPose(e,ch,0,0,1);syncEnt(e,ch)}return true}
  if(e.phase==='in'){const u=Math.min(1,e.t/e.dur),k=.35*u+.65*u*u*(3-2*u);boardPose(e,ch,k,dt,1);syncEnt(e,ch);if(u>=1){e.phase='shut';e.t=0}return true}
  if(e.phase==='shut'){// ya sentado: hala la puerta y pone las manos en el timón
    boardPose(e,ch,1,dt,0);const d=e.door,walkIn=e.info.aisle&&e.opts.rear;if(d&&!walkIn)handOnDoor(e,ch,false,ss(0,.16,e.t)*(1-ss(.34,.52,e.t)));if(d&&e.t>(walkIn?0:.14))d.tgt=0;syncEnt(e,ch);
    if(!d||walkIn||e.t>.55){if(d)d.tgt=0;ENT=null;e.done()}return true}
  player.mesh.position.set(player.x,C.standY(player.x,player.z),player.z);player.mesh.rotation.set(0,player.yaw,0);return true}
/* fundido a negro (entrar a locales, saltar un viaje) */
const fadeEl=document.createElement('div');fadeEl.id='fade';fadeEl.innerHTML='<span></span>';document.body.appendChild(fadeEl);
{const s2=document.createElement('style');s2.textContent='#fade{position:fixed;inset:0;background:#0d0a07;opacity:0;pointer-events:none;transition:opacity .28s ease;z-index:25;display:flex;align-items:center;justify-content:center}#fade span{font:400 clamp(22px,4.5vw,36px) var(--display,Georgia);color:#f0b429;text-align:center;padding:0 16px}';document.head.appendChild(s2)}
const FADE={busy:false};
function fade(label,mid){if(FADE.busy)return false;FADE.busy=true;fadeEl.firstChild.textContent=label||'';fadeEl.style.opacity='1';
  setTimeout(()=>{try{mid()}catch(err){console.error(err)}setTimeout(()=>{fadeEl.style.opacity='0';setTimeout(()=>{FADE.busy=false},300)},label?420:120)},300);return true}

/* =========================================================================================
   7. GRUPOS DE GENTE EN LA CALLE: dominó, terraza con sillas plásticas, conversación
   ========================================================================================= */
const GROUPS=[];let gPool=null;
const EGRID=new Map();C.GRAPH.edges.forEach((e,i)=>{if(e.ty<2||e.ty>5)return;const A=C.GRAPH.nodes[e.a],B=C.GRAPH.nodes[e.b];const k=Math.floor((A.x+B.x)/2/60)+','+Math.floor((A.z+B.z)/2/60);let l=EGRID.get(k);if(!l){l=[];EGRID.set(k,l)}l.push(i)});
function edgesNear(x,z,r){const out=[];const n=Math.ceil(r/60);const ci=Math.floor(x/60),cj=Math.floor(z/60);for(let i=-n;i<=n;i++)for(let j=-n;j<=n;j++){const l=EGRID.get((ci+i)+','+(cj+j));if(l)out.push(...l)}return out}
function makeGroups(){gPool=[];const n=C.LOWEND?10:18;for(let i=0;i<n;i++)gPool.push(C.buildCharacter(C.archetype(i%6===0?'vendor':'local')));
  const kinds=C.LOWEND?['domino','porch','chat']:['domino','porch','chat','porch','chat','domino'];let k=0;
  for(const kind of kinds){const need=kind==='domino'?4:kind==='porch'?3:3;if(k+need>gPool.length)break;const g={kind,grp:new THREE.Group(),people:[],x:0,z:0,placed:false};
    for(let i=0;i<need;i++)g.people.push({ch:gPool[k++],x:0,z:0,yaw:0,pose:'',down:0});
    if(kind==='domino'){const t=new THREE.Mesh(new THREE.BoxGeometry(.9,.05,.9),lm('#2e7d32'));t.position.y=.74;g.grp.add(t);const leg=new THREE.Mesh(new THREE.BoxGeometry(.06,.72,.06),lm('#6b4a2b'));leg.position.y=.36;g.grp.add(leg);
      for(let q=0;q<10;q++){const d=new THREE.Mesh(new THREE.BoxGeometry(.05,.012,.1),lm('#fafafa'));d.position.set(rr(-.3,.3),.77,rr(-.3,.3));d.rotation.y=rr(0,TAU);g.grp.add(d)}}
    for(let i=0;i<need;i++)if(kind!=='chat'){const c=plasticChair();g.grp.add(c);g.people[i].chair=c}
    C.scene.add(g.grp);for(const p of g.people)C.scene.add(p.ch.mesh);GROUPS.push(g)}}
const grpD=()=>(C.Q&&C.Q.grp)||95;
function placeGroup(g){const gD=grpD();const cand=edgesNear(player.x,player.z,gD+15);if(!cand.length)return false;for(let t=0;t<40;t++){const ei=pick(cand),e=C.GRAPH.edges[ei],A=C.GRAPH.nodes[e.a],B=C.GRAPH.nodes[e.b];const s=rand();const x0=lerp(A.x,B.x,s),z0=lerp(A.z,B.z,s);
    const d=dist2(x0,z0,player.x,player.z);if(d<Math.min(35,gD*.45)||d>gD+15)continue;const L=Math.hypot(B.x-A.x,B.z-A.z)||1;const dx=(B.x-A.x)/L,dz=(B.z-A.z)/L;const side=rand()<.5?1:-1;const o=side*((e.w||C.RW[e.ty])/2+rr(2.8,4));
    const x=x0-dz*o,z=z0+dx*o;if(!C.onLand(x,z)||C.solidAt(x,z)||GROUPS.some(q=>q!==g&&q.placed&&dist2(q.x,q.z,x,z)<12))continue;
    const face=Math.atan2(-dz*-side,dx*-side);// facing the street
    const pts=[];if(g.kind==='domino')for(let i=0;i<4;i++){const a=i/4*TAU+.4;pts.push([x+Math.sin(a)*.75,z+Math.cos(a)*.75,a+Math.PI,'domino'])}
    else if(g.kind==='porch'){const tx=dx,tz=dz;for(let i=0;i<3;i++){const off=(i-1)*.85;const px=x+tx*off,pz=z+tz*off;const yaw=Math.atan2(dz*side,-dx*side)+(i-1)*.35;pts.push([px,pz,i===2?yaw+.5:yaw,'chair'])}}
    else for(let i=0;i<3;i++){const a=i/3*TAU;pts.push([x+Math.sin(a)*.7,z+Math.cos(a)*.7,a+Math.PI,'talk'])}
    // nada en la calzada: ni la mesa ni las sillas pueden quedar sobre una vía (esta, la de la esquina, la otra calzada de una avenida o la de Transcaribe)
    if(C.onCarriage(x,z,1.6)||pts.some(q=>C.solidAt(q[0],q[1])||!C.onLand(q[0],q[1])||C.onCarriage(q[0],q[1],1.1)))continue;if(g.kind==='porch'&&!C.solidAt(x+(-dz*side)*4.5,z+(dx*side)*4.5))continue;
    const gy=C.ground(x,z);g.x=x;g.z=z;g.placed=true;g.grp.position.set(0,0,0);if(g.kind==='domino'){g.grp.children.forEach((c,i)=>{if(!c.userData.off)c.userData.off=c.position.clone()});g.grp.position.set(x,gy,z)}
    g.people.forEach((p,i)=>{const q=pts[i];p.x=q[0];p.z=q[1];p.yaw=q[2];p.pose=q[3];p.down=0;p.ch.mesh.rotation.set(0,p.yaw,0);
      if(p.chair){if(g.kind==='domino'){p.chair.position.set(q[0]-x,0,q[1]-z)}else{g.grp.position.set(0,gy,0);p.chair.position.set(q[0],0,q[1])}p.chair.rotation.y=p.yaw}
      p.ch.mesh.position.set(p.x,gy+(p.pose==='talk'?0:seatY(p.ch)),p.z)});return true}g.placed=false;return false}
let gT=0;
function updateGroups(dt){if(!gPool)return;gT-=dt;if(gT<=0){gT=.7;for(const g of GROUPS){if(!g.placed||dist2(g.x,g.z,player.x,player.z)>grpD()+55)placeGroup(g)}}
  for(const g of GROUPS){const d=dist2(g.x,g.z,player.x,player.z);const gD=grpD();const vis=g.placed&&d<gD&&!((window.__lluvia||0)>.4);g.grp.visible=vis;for(const p of g.people)p.ch.mesh.visible=vis;if(!vis)continue;const far=d>gD*.63;if(far&&(g.fr=(g.fr||0)+1)%4)continue;const gdt=far?dt*4:dt;
    for(const p of g.people){if(p.down>0){p.down-=dt;const k=p.down>1?Math.min(1,(5-p.down)*5):Math.max(0,p.down);p.ch.mesh.rotation.x=-Math.PI/2*k;if(p.down<=0)p.ch.mesh.rotation.x=0;continue}
      anim(p.ch,0,gdt,p.pose)}
    // keep the player out of the furniture
    const r=g.kind==='domino'?1.25:0;if(r&&dist2(g.x,g.z,player.x,player.z)<r){const a=Math.atan2(player.x-g.x,player.z-g.z);player.x=g.x+Math.sin(a)*r;player.z=g.z+Math.cos(a)*r}}}

/* =========================================================================================
   8. POSTES DE LUZ CON CABLES Y SEMÁFOROS
   ========================================================================================= */
(function poles(){const items=[],wires=new Map();const pg=(function(){const parts=[new THREE.CylinderGeometry(.11,.16,9,6).translate(0,4.5,0),new THREE.BoxGeometry(1.8,.1,.1).translate(0,8.5,0),new THREE.CylinderGeometry(.22,.22,.6,8).translate(.5,7.7,0)];
    const P=[];parts.forEach(g=>P.push(...g.toNonIndexed().attributes.position.array));const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.computeVertexNormals();return g})();
  C.MAP.roads.forEach((r,ri)=>{const [ty,ow,lanes,,name,p]=r;if(ty<3||ty>5)return;const rw=C.roadW(ty,ow,lanes,name);let acc=hash(ri,3)*30,prev=null;
    for(let i=0;i<p.length-2;i+=2){const ax=p[i],az=p[i+1],bx=p[i+2],bz=p[i+3],L=Math.hypot(bx-ax,bz-az);if(L<1)continue;const dx=(bx-ax)/L,dz=(bz-az)/L;
      for(let s=acc;s<L;s+=32){const off=rw/2+.5;const x=ax+dx*s-dz*off,z=az+dz*s+dx*off;if(C.inCentro(x,z)||!C.onLand(x,z)||C.solidAt(x,z)||C.realBuiltAt(x,z)||C.onCarriage(x,z,.35)){prev=null;continue}
        const y=C.ground(x,z),yaw=Math.atan2(dx,dz)+Math.PI/2;items.push({x,z,m:C.place(x,y,z,0,yaw,0)});
        const cur={x,y,z,yaw};if(prev&&Math.hypot(prev.x-x,prev.z-z)<45&&![.25,.5,.75].some(t=>{const qx=lerp(prev.x,x,t),qz=lerp(prev.z,z,t);return C.solidAt(qx,qz)||C.realBuiltAt(qx,qz)})){const k=Math.floor(x/C.TILE)+'|'+Math.floor(z/C.TILE);let a=wires.get(k);if(!a){a=[];wires.set(k,a)}
          for(const o of [-.8,0,.8]){const ox=Math.sin(yaw)*o,oz=Math.cos(yaw)*o;const ox0=Math.sin(prev.yaw)*o,oz0=Math.cos(prev.yaw)*o;let lx=prev.x+ox0,ly=prev.y+8.58,lz=prev.z+oz0;
            for(let q=1;q<=6;q++){const t=q/6;const nx=lerp(prev.x+ox0,x+ox,t),nz=lerp(prev.z+oz0,z+oz,t),ny=lerp(prev.y,y,t)+8.58-Math.sin(t*Math.PI)*.55;a.push(lx,ly,lz,nx,ny,nz);lx=nx;ly=ny;lz=nz}}}
        prev=cur}acc=(acc-L)%32;if(acc<0)acc+=32}});
  C.instChunks(pg,lm('#8d8a84'),items,'lamp',false);
  const wm=new THREE.LineBasicMaterial({color:'#1b1b1b'});
  for(const [k,a] of wires){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(a,3));const l=new THREE.LineSegments(g,wm);l.frustumCulled=true;g.computeBoundingSphere();C.scene.add(l);const [tx,tz]=k.split('|').map(Number);C.tiles.push({m:l,x:(tx+.5)*C.TILE,z:(tz+.5)*C.TILE,cat:'lamp'})}})();

const TL={mats:[],t:0,clock:0,occ:new Map(),zeb:new Map(),ped:[]};
/* semáforos: cada cruce reparte sus brazos en dos grupos (los de una vía y los de la que la cruza); ciclo de 36 s por grupo:
   verde 14 s, amarillo 3 s, rojo 19 s (con un segundo en rojo para todos). Los peatones cruzan un brazo mientras sus carros
   tienen rojo: muñeco verde 9 s, verde titilando 6 s (ya no se empieza a cruzar) y rojo 3 s antes de que los carros arranquen. */
const TLC=36;
const tlPh=g=>(TL.t+g*18)%TLC;
(function trafficLights(){const G=C.GRAPH;const deg=new Map();G.edges.forEach((e,i)=>{for(const n of [e.a,e.b]){let l=deg.get(n);if(!l){l=[];deg.set(n,l)}l.push(i)}});
  const groups=[[],[]],pedH=[[],[]];const poles=[],small=[];let count=0;TL.nodes=new Map();const zeb=new Map();
  for(const [n,list] of deg){if(count>3200)break;const main=list.filter(i=>G.edges[i].ty<=2);if(list.length<3||main.length<2)continue;const N=G.nodes[n];
    // in the generated barrios only where avenues cross or an avenue meets a main street (not at every corner)
    if(C.outer&&C.outer(N.x,N.z)&&!list.some(i=>G.edges[i].ty===3)&&main.length<6)continue;
    // the arms of the junction (a two-way street gives two edges per arm), with the real width of each street
    const arms=new Map();for(const i of list){const e=G.edges[i];const o=e.a===n?e.b:e.a;const w=e.w||C.RW[e.ty];const q=arms.get(o);if(!q||w>q.w)arms.set(o,{o,ty:e.ty,w})}
    let wInt=0,sx=0,sz=0;for(const q of arms.values()){wInt=Math.max(wInt,q.w/2);const O=G.nodes[q.o];const L=Math.hypot(O.x-N.x,O.z-N.z)||1;q.dx=(O.x-N.x)/L;q.dz=(O.z-N.z)/L;q.L=L;
      const a=Math.atan2(q.dz,q.dx)*4;sx+=Math.cos(a)*q.w;sz+=Math.sin(a)*q.w}
    // the arms along the main axis of the junction go together, the ones across it in the other group (the axis is the same for
    // the nodes of both carriageways of an avenue, so the whole crossing changes at once; on a grid along x it is the old x/z split)
    const ph=Math.atan2(sz,sx)/4,grp=new Map();for(const q of arms.values()){q.g=Math.abs(Math.cos(Math.atan2(q.dz,q.dx)-ph))>=.7071?0:1;grp.set(q.o,q.g)}
    let any=false;
    for(const q of arms.values()){const {dx,dz,L}=q;if(L<wInt+6)continue;const rx=dz,rz=-dx;const w=q.w/2;
      // zebra crossing on this arm, where the sidewalks of the cross street meet it (cars stop behind it)
      const zd=wInt+1.3,zx=N.x+dx*zd,zz=N.z+dz*zd;if(!C.onLand(zx,zz))continue;any=true;
      const W=Math.max(4,Math.round(q.w));let a2=zeb.get(W);if(!a2){a2=[];zeb.set(W,a2)}a2.push({x:zx,z:zz,m:C.place(zx,C.ground(zx,zz)+C.RLIFT[q.ty]+.018,zz,0,Math.atan2(dx,dz),0)});
      TL.zeb.set(n+'>'+q.o,{d:zd,W:q.w,g:q.g});
      // the car light, on the right of the cars that come in by this arm
      // (on the sidewalk: if that spot falls on a roadway, a bit further from the street or further back along it; if none is free, no pole)
      let x=0,z=0,okP=false;for(const [al,lt] of [[1.5,1.1],[1.5,1.8],[3,1.1],[3,1.8],[5,1.4],[1.5,2.6],[7,1.4]]){x=N.x+dx*(wInt+al)+rx*(w+lt);z=N.z+dz*(wInt+al)+rz*(w+lt);
        if(C.onLand(x,z)&&!C.solidAt(x,z)&&!C.realBuiltAt(x,z)&&!C.onCarriage(x,z,.4)){okP=true;break}}
      if(okP){const y=C.ground(x,z),yaw=Math.atan2(dx,dz);poles.push({x,z,m:C.place(x,y,z,0,yaw,0)});groups[q.g].push({x,z,y,yaw});count++}
      // a pedestrian light at each end of the zebra, facing the people waiting on the other side
      for(const sd of [1,-1]){const off=w+.75,px=zx+dx*1.75+rx*off*sd,pz=zz+dz*1.75+rz*off*sd;if(!C.onLand(px,pz)||C.solidAt(px,pz)||C.realBuiltAt(px,pz)||C.onCarriage(px,pz,.25))continue;
        const py=C.ground(px,pz)+C.RLIFT[q.ty]+.17,yaw=Math.atan2(-rx*sd,-rz*sd);small.push({x:px,z:pz,m:C.place(px,py,pz,0,yaw,0)});pedH[q.g].push({x:px,z:pz,m:C.place(px,py,pz,0,yaw,0)})}}
    if(any)TL.nodes.set(n,{off:wInt+3.2,w:wInt,x:N.x,z:N.z,grp})}
  TL.poleXZ=poles.map(q=>[q.x,q.z]);TL.pedXZ=small.map(q=>[q.x,q.z]);
  const zm=new THREE.MeshLambertMaterial({color:'#f2f0e8',polygonOffset:true,polygonOffsetFactor:-3});
  for(const [W,items] of zeb){const P=[];const n=Math.max(3,Math.round(W/1.05));for(let k=0;k<n;k++){const x=-W/2+(k+.5)*W/n;const g=new THREE.PlaneGeometry(W/n*.52,2.6);g.rotateX(-Math.PI/2);g.translate(x,0,0);P.push(...g.toNonIndexed().attributes.position.array)}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.computeVertexNormals();C.instChunks(g,zm,items,'lamp',false)}
  const merge=parts=>{const P=[];parts.forEach(g=>P.push(...g.toNonIndexed().attributes.position.array));const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.computeVertexNormals();return g};
  const pg=merge([new THREE.CylinderGeometry(.08,.1,4.2,6).translate(0,2.1,0),new THREE.BoxGeometry(.38,1.1,.3).translate(0,4.1,0)]);
  C.instChunks(pg,lm('#2a2c2e'),poles,'lamp',false);
  const bulb=new THREE.SphereGeometry(.11,10,6);const cols=[0xff2a1a,0xffb300,0x2bff6a];
  groups.forEach((list,gi)=>cols.forEach((c,ci)=>{const m=new THREE.MeshBasicMaterial({color:0x222222});TL.mats.push({m,gi,ci,c:new THREE.Color(c)});
    C.instChunks(bulb,m,list.map(q=>{const ox=Math.sin(q.yaw)*.17,oz=Math.cos(q.yaw)*.17;return{x:q.x,z:q.z,m:C.place(q.x+ox,q.y+4.45-ci*.33,q.z+oz)}}),'lamp',false)}));
  // semáforo peatonal: poste delgado, caja negra y dos lentes, arriba el muñeco rojo quieto y abajo el verde caminando
  C.instChunks(merge([new THREE.CylinderGeometry(.045,.055,2.2,6).translate(0,1.1,0),new THREE.BoxGeometry(.3,.64,.2).translate(0,2.48,0),new THREE.BoxGeometry(.3,.04,.14).translate(0,2.64,.15),new THREE.BoxGeometry(.3,.04,.14).translate(0,2.33,.15)]),lm('#1f2123'),small,'lamp',false);
  const man=walk=>{const c=document.createElement('canvas');c.width=c.height=64;const q=c.getContext('2d');q.fillStyle='#000';q.fillRect(0,0,64,64);q.fillStyle='#fff';q.strokeStyle='#fff';q.lineCap='round';q.lineWidth=7;
    q.beginPath();q.arc(32,12,6.5,0,TAU);q.fill();
    if(walk){q.beginPath();q.moveTo(31,22);q.lineTo(28,40);q.stroke();q.beginPath();q.moveTo(28,40);q.lineTo(19,56);q.moveTo(28,40);q.lineTo(38,48);q.lineTo(40,58);q.moveTo(30,25);q.lineTo(20,36);q.moveTo(30,25);q.lineTo(41,33);q.stroke()}
    else{q.beginPath();q.moveTo(32,22);q.lineTo(32,40);q.stroke();q.beginPath();q.moveTo(28,40);q.lineTo(27,58);q.moveTo(36,40);q.lineTo(37,58);q.moveTo(26,24);q.lineTo(23,40);q.moveTo(38,24);q.lineTo(41,40);q.stroke()}
    const t=new THREE.CanvasTexture(c);t.anisotropy=4;return t};
  const lens=new THREE.PlaneGeometry(.24,.24);
  [[0,'stop',0xff3a24,2.64],[1,'walk',0x3dff7a,2.33]].forEach(([k,kind,col,y])=>{const map=man(kind==='walk');const g=lens.clone().translate(0,y,.101);
    for(const gi of [0,1]){const m=new THREE.MeshBasicMaterial({map,color:0x333333});TL.ped.push({m,gi,kind,c:new THREE.Color(col)});C.instChunks(g,m,pedH[gi],'lamp',false)}})})();
// the light a car approaching along edge e sees: the group of the arm it comes in by (by the axis of the street where the junction is unknown)
function tlAt(n){return TL.nodes.get(n)||null}
function armG(n,o){const T=TL.nodes.get(n);if(T&&T.grp.has(o))return T.grp.get(o);const N=C.GRAPH.nodes[n],O=C.GRAPH.nodes[o];return Math.abs(O.x-N.x)>Math.abs(O.z-N.z)?0:1}
function tlColor(e){const t=tlPh(armG(e.b,e.a));return t<14?'G':t<17?'Y':'R'}
// pedestrians crossing the arm n→o: 'walk' (they may start), 'flash' (whoever is crossing finishes) or 'stop'
function pedPhase(n,o){const t=tlPh(armG(n,o));return t>=18&&t<27?'walk':t>=27&&t<33?'flash':'stop'}
function pedGo(n,o){return pedPhase(n,o)==='walk'}
function zebraAt(n,o){return TL.zeb.get(n+'>'+o)||null}
// someone is on the zebra: the cars that would go over it wait at the line
function zebraMark(n,o){TL.occ.set(n+'>'+o,TL.clock)}
function zebraBusy(n,o){const t=TL.occ.get(n+'>'+o);return t!==undefined&&TL.clock-t<.3}
function updateTL(dt){TL.t=(TL.t+dt)%TLC;TL.clock+=dt;if(TL.occ.size>4000)for(const [k,t] of TL.occ)if(TL.clock-t>1)TL.occ.delete(k);
  const ph=g=>{const t=tlPh(g);return t<14?2:t<17?1:0};const dark=new THREE.Color(0x2a2a2a);
  for(const q of TL.mats){const on=ph(q.gi)===q.ci;q.m.color.copy(on?q.c:dark)}
  const blink=(TL.clock%1)<.55;
  for(const q of TL.ped){const t=tlPh(q.gi),k=t>=18&&t<27?'walk':t>=27&&t<33?'flash':'stop';const on=q.kind==='walk'?(k==='walk'||k==='flash'&&blink):k==='stop';q.m.color.copy(on?q.c:dark)}}

/* =========================================================================================
   9. RADIO DEL CARRO: las emisoras de Cartagena en vivo (la señal por internet de cada una) y, de respaldo, las del juego con
      música generada en vivo (champeta, vallenato, salsa, dembow)
   ========================================================================================= */
const STW='https://playerservices.streamtheworld.com/api/livestream-redirect/';
const ST=[{name:'Radio apagada'},{name:'Olímpica Stereo 90.5',live:STW+'OLP_CARTAGENA.mp3'},{name:'La Reina 95.5',live:STW+'RNA_CARTAGENA.mp3'},
  {name:'Tropicana Cartagena',live:STW+'TR_CARTAGENA.mp3'},{name:'Radio Tiempo 88.5',live:STW+'RT_CARTAGENA.mp3'},{name:'Los40 Cartagena',live:STW+'LOS40_CARTAGENA.mp3'},
  {name:'Champeta Caliente 98.3',bpm:104,style:'champeta'},{name:'Vallenato Stereo 101.5',bpm:118,style:'vallenato'},{name:'Salsa del Corralito 93.7',bpm:96,style:'salsa'},{name:'Dembow Caribe 89.1',bpm:94,style:'dembow'}];
const RAD={i:1,out:null,next:0,step:0,bar:0,noise:null,lastCar:null,shown:0};
const N=n=>440*Math.pow(2,(n-69)/12);
function radioInit(){const AC=C.getAC();if(!AC||RAD.out)return!!RAD.out;const g=AC.createGain();g.gain.value=0;const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=5200;g.connect(f);f.connect(C.getOut&&C.getOut()||AC.destination);RAD.out=g;
  const len=AC.sampleRate;const b=AC.createBuffer(1,len,AC.sampleRate),d=b.getChannelData(0);for(let i=0;i<len;i++)d[i]=Math.random()*2-1;RAD.noise=b;return true}
function osc(type,freq,t,dur,vol,opt){const AC=C.getAC();const o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.setValueAtTime(freq,t);if(opt&&opt.to)o.frequency.exponentialRampToValueAtTime(opt.to,t+(opt.tt||dur));
  if(opt&&opt.detune)o.detune.value=opt.detune;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+(opt&&opt.a||.005));g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  let last=g;if(opt&&opt.lp){const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=opt.lp;g.connect(f);last=f}o.connect(g);last.connect(RAD.out);o.start(t);o.stop(t+dur+.05)}
function noise(t,dur,vol,hp,bp){const AC=C.getAC();const s=AC.createBufferSource();s.buffer=RAD.noise;const g=AC.createGain();const f=AC.createBiquadFilter();f.type=bp?'bandpass':'highpass';f.frequency.value=hp;if(bp)f.Q.value=bp;
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);s.connect(f);f.connect(g);g.connect(RAD.out);s.start(t,Math.random()*.5);s.stop(t+dur+.02)}
const kick=(t,v)=>osc('sine',130,t,.32,v||.9,{to:42,tt:.12});
const snare=(t,v)=>{noise(t,.16,(v||.5),1800);osc('triangle',190,t,.08,.25)};
const hat=(t,v)=>noise(t,.04,v||.18,8000);
const clave=t=>osc('sine',2400,t,.06,.35);
const bell=t=>{osc('square',560,t,.12,.08,{lp:3000});osc('square',845,t,.12,.06,{lp:3000})};
const conga=(t,f,v)=>osc('sine',f,t,.22,v||.5,{to:f*.85,tt:.1});
const pluck=(t,f,v,d)=>{osc('triangle',f,t,d||.22,v||.18,{lp:4200});osc('square',f*2,t,(d||.22)*.5,(v||.18)*.25,{lp:2600})};
const bass=(t,f,d,v)=>osc('triangle',f,t,d,v||.5,{lp:600,a:.01});
const accordion=(t,f,d,v)=>{osc('sawtooth',f,t,d,v||.07,{lp:2400,a:.02,detune:-8});osc('square',f,t,d,(v||.07)*.6,{lp:1800,a:.02,detune:7})};
const piano=(t,f,v)=>{osc('triangle',f,t,.35,v||.14,{lp:3500});osc('sine',f*2,t,.25,(v||.14)*.4)};
const pad=(t,fs,d)=>fs.forEach(f=>osc('sawtooth',f,t,d,.025,{lp:900,a:.25}));
// chord progressions (midi roots + chord tones)
const PROG={champeta:[[60,64,67],[65,69,72],[67,71,74],[65,69,72]],vallenato:[[62,66,69],[67,71,74],[69,73,76],[62,66,69]],salsa:[[57,60,64],[62,65,69],[64,68,71],[57,60,64]],dembow:[[57,60,64],[53,57,60],[60,64,67],[55,59,62]]};
function scheduleStep(st,t,s,bar){const ch=PROG[st.style][bar%4];const root=ch[0];const sx=60/st.bpm/4;
  if(st.style==='dembow'){if(s%4===0)kick(t);if([3,6,11,14].includes(s))snare(t,.45);if(s%2===0)hat(t,.1);if(s===0)pad(t,ch.map(N),sx*16);if([0,3,8,11].includes(s))bass(t,N(root-24),sx*2.5,.6);if(s%4===2&&bar%2)pluck(t,N(ch[(s/4|0)%3]+12),.09,.3)}
  if(st.style==='champeta'){if(s%4===0)kick(t,.8);if(s===4||s===12)snare(t,.35);if(s%2===1)hat(t,.12);if([0,3,6,8,11,14].includes(s))bass(t,N(root-24+(s===6||s===14?7:0)),sx*1.6,.55);
    const arp=[0,1,2,1,2,0,2,1];pluck(t,N(ch[arp[s%8]]+12+(s>=8?12:0)),s%4===0?.2:.12,.18);if(s===0)pad(t,ch.map(N),sx*16)}
  if(st.style==='vallenato'){if(s===0||s===8)conga(t,110,.6);if(s===6||s===14)conga(t,150,.45);noise(t,s%2?.05:.09,s%4===0?.16:.09,3200,2.5);
    if(s===0||s===8)bass(t,N(root-24),sx*3,.55);if(s===4||s===12)bass(t,N(ch[2]-24),sx*2,.45);
    if(s%2===0){const mel=[2,1,0,1,2,2,1,0];const nn=ch[mel[(s/2)%8]]+12+((bar+s)%5===0?2:0);accordion(t,N(nn),sx*2.1,.06)}}
  if(st.style==='salsa'){if([0,3,6,10,12].includes(s))clave(t);if(s%4===0)bell(t);if(s===7||s===8)conga(t,s===7?330:260,.45);if(s===14)conga(t,200,.4);
    if(s===6||s===12)bass(t,N(root-24+(s===12?7:0)),sx*3,.55);if([0,3,6,8,10,13].includes(s)){const o=s%2?12:0;for(const n of ch)piano(t,N(n+o),.09)}}}
/* las emisoras en vivo: un solo reproductor que pasa por el mismo volumen y el mismo filtro "dentro del carro" que las del juego.
   Solo descarga la señal mientras se oye (en un carro, con sonido y sin el menú abierto); si una emisora no responde en 12 s o se cae,
   dice "sin señal" y pasa a la siguiente (y por 3 minutos se la salta) */
const LIVE={el:null,url:'',ok:false,t0:0,blocked:false,unlocked:false};
const SILENT='data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=';
function liveInit(){if(LIVE.el)return true;const AC=C.getAC();if(!AC||!radioInit())return false;const el=new Audio();el.crossOrigin='anonymous';el.preload='none';
  try{AC.createMediaElementSource(el).connect(RAD.out)}catch(e){return false}
  el.addEventListener('playing',()=>{if(LIVE.url&&!LIVE.ok){LIVE.ok=true;if(ST[RAD.i].live===LIVE.url&&player.car)showStation()}});
  el.addEventListener('error',()=>{if(LIVE.url)liveFail()});
  el.addEventListener('ended',()=>{if(LIVE.url){LIVE.url='';LIVE.ok=false}});   // se cortó: radioUpdate la vuelve a sintonizar
  LIVE.el=el;return true}
function livePlay(){LIVE.el.play().then(()=>{LIVE.blocked=false},e=>{if(e&&e.name==='NotAllowedError')LIVE.blocked=true})}
function liveStart(url){if(!liveInit())return;LIVE.url=url;LIVE.ok=false;LIVE.blocked=false;LIVE.t0=performance.now();LIVE.el.src=url;livePlay()}
function liveStop(){const el=LIVE.el;if(!el||!LIVE.url)return;LIVE.url='';LIVE.ok=false;el.pause();el.removeAttribute('src');el.load()}
function liveFail(){const st=ST[RAD.i];liveStop();if(!st.live)return;st.down=performance.now();
  radioEl.textContent='📻 '+st.name+' · sin señal';radioEl.classList.add('on');clearTimeout(radT);radT=setTimeout(()=>radioEl.classList.remove('on'),2600)}
// el navegador solo deja sonar audio después de que la persona toca o teclea algo: el primer toque desbloquea el reproductor (con un
// silencio), y si una emisora quedó bloqueada se vuelve a intentar con el siguiente
for(const ev of ['click','touchend','keydown'])window.addEventListener(ev,()=>{if(!C.getAC())return;
  if(!LIVE.unlocked&&liveInit()){LIVE.unlocked=true;if(!LIVE.url){LIVE.el.src=SILENT;LIVE.el.play().catch(()=>{})}}
  if(LIVE.blocked&&LIVE.url){LIVE.t0=performance.now();livePlay()}});
function radioPause(){const AC=C.getAC();if(RAD.out&&AC)RAD.out.gain.setTargetAtTime(0,AC.currentTime,.05);liveStop()}
function radioUpdate(dt){const AC=C.getAC();const inCar=!!player.car&&!inside;
  if(!AC||!radioInit())return;const st=ST[RAD.i];const want=inCar&&!C.isMuted()&&RAD.i>0?(st.live?.34:.42):0;RAD.out.gain.setTargetAtTime(want,AC.currentTime,.25);
  if(player.car!==RAD.lastCar){RAD.lastCar=player.car;if(player.car){if(player.car.type==='chiva')RAD.i=ST.findIndex(s=>s.style==='champeta');showStation()}}
  const down=st.live&&st.down&&performance.now()-st.down<180000;if(want&&down&&performance.now()-st.down>1600){stepStation();showStation()}
  if(want&&st.live&&!down){if(LIVE.url!==st.live)liveStart(st.live);else if(!LIVE.ok&&!LIVE.blocked&&performance.now()-LIVE.t0>12000)liveFail()}else liveStop();
  if(!want||st.live){RAD.next=AC.currentTime+.05;return}
  const sx=60/st.bpm/4;if(RAD.next<AC.currentTime)RAD.next=AC.currentTime+.05;
  while(RAD.next<AC.currentTime+.25){scheduleStep(st,RAD.next,RAD.step,RAD.bar);RAD.next+=sx*(RAD.step%2?.92:1.08);RAD.step=(RAD.step+1)%16;if(RAD.step===0)RAD.bar++}}
// la siguiente emisora (saltándose las que se quedaron sin señal hace menos de 3 minutos)
function stepStation(){let i=RAD.i;for(let k=0;k<ST.length;k++){i=(i+1)%ST.length;if(!ST[i].down||performance.now()-ST[i].down>180000)break}RAD.i=i;RAD.step=0}
function radioNext(){if(!player.car)return;stepStation();showStation()}
const radioEl=document.createElement('div');radioEl.id='radio';document.body.appendChild(radioEl);let radT=0;
function showStation(){const st=ST[RAD.i];radioEl.textContent='📻 '+st.name+(st.live?(LIVE.ok&&LIVE.url===st.live?' · en vivo':' · sintonizando…'):'');radioEl.classList.add('on');clearTimeout(radT);radT=setTimeout(()=>radioEl.classList.remove('on'),2600)}

/* =========================================================================================
   10. HUD: barra de energía, botones táctiles, mapa
   ========================================================================================= */
function setPrompt(msg){const e=$('prompt');if(e.textContent!==msg){e.textContent=msg;e.classList.toggle('on',!!msg)}}
{const r=$('topR');const l=document.createElement('div');l.id='energyL';l.textContent='ENERGÍA';const b=document.createElement('div');b.id='energy';b.innerHTML='<i></i>';r.insertBefore(b,$('stars'));r.insertBefore(l,b)}
const btns=$('btns');const mkBtn=(id,t,fn)=>{const b=document.createElement('button');b.id=id;b.textContent=t;b.addEventListener('pointerdown',e=>{e.preventDefault();fn()});btns.insertBefore(b,btns.firstChild);return b};
const bJump=mkBtn('bJump','Saltar',jump),bPunch=mkBtn('bPunch','Golpe',punch),bRadio=mkBtn('bRadio','Radio',radioNext),bCam=mkBtn('bCam','Cámara',()=>C.camNext()),bEat=mkBtn('bEat','Tomar',()=>consume());bEat.style.display='none';bCam.style.display='none';
const cartEl=document.createElement('div');cartEl.id='cartHud';cartEl.style.cssText='display:none;font:700 15px var(--body,system-ui);color:#f5ead7;background:rgba(23,19,15,.76);border:1px solid rgba(243,230,196,.24);border-radius:6px;padding:5px 10px;text-align:right';$('topR').appendChild(cartEl);
let hudMode='';
function hud(){const en=$('energy').firstChild;const w=Math.round(P.en/P.max*100)+'%';if(en.style.width!==w)en.style.width=w;$('energy').style.width=Math.round(150*P.max/100)+'px';
  {const on=player.car||player.ride&&!player.ride.tc?'':'none';if(bCam.style.display!==on)bCam.style.display=on}
  const mode=inside?'in':player.car?'car':'foot';if(mode!==hudMode){hudMode=mode;bJump.style.display=bPunch.style.display=mode==='foot'?'':'none';bRadio.style.display=mode==='car'?'':'none';$('bHorn').style.display=mode==='car'?'':'none';$('bRun').style.display=mode==='in'?'none':''}
  if(inside){const pk=nearPick(),m=nearMenu(),cj=nearCaja()&&P.cart.length;$('bAct').textContent=pk?'Tomar':cj?'Pagar':m?(CUR.def.home?'Usar':'Comprar'):'Entrar';$('bAct').style.visibility=pk||cj||m?'visible':'hidden'}else $('bAct').style.visibility='visible';
  const txt=(inside&&P.cart.length?'🛒 '+P.cart.length+' · '+C.fmt(cartTotal()):'')+(P.inv.length?(inside&&P.cart.length?'   ':'')+'🎒 '+P.inv.length+(C.isTouch()?'':' · B para tomar'):'');
  if(cartEl.textContent!==txt){cartEl.textContent=txt;cartEl.style.display=txt?'block':'none'}bEat.style.display=P.inv.length?'':'none'}
const SPOTS=[];let nearSpot=null;
function findSpot(){nearSpot=null;if(player.car||player.ride||ENT||inside)return null;let bd=1e9;for(const sp of SPOTS){if(Math.abs(sp.x-player.x)>sp.r||Math.abs(sp.z-player.z)>sp.r)continue;const d=dist2(sp.x,sp.z,player.x,player.z);if(d<sp.r&&d<bd){bd=d;nearSpot=sp}}return nearSpot}
function shopTag(s){const T=TYPES[s.type]||{};const h=HOURS[s.mall?'mall':s.type];if(!isOpen(s.mall?'mall':s.type))return s.name+' · cerrado (abre a las '+fmtH(h[0])+')';
  return(C.isTouch()?'Toca Entrar':'F')+' · entrar: '+s.name+(T.cover?' ('+(T.boleta?'boleta':'cover')+' '+C.fmt(T.cover)+')':'')}
function outPrompt(){const sp=findSpot();if(sp)return sp.prompt();if(nearShop)return shopTag(nearShop);return ''}
// talleres: llegar manejando hasta la puerta para reparar el vehículo
function nearTaller(){const v=player.car;if(!v)return null;for(const s of SHOPS)if(s.type==='taller'&&Math.abs(s.x-v.x)<9&&Math.abs(s.z-v.z)<9&&dist2(s.x,s.z,v.x,v.z)<8.5)return s;return null}
const repairCost=v=>Math.max(20000,Math.round((100-v.hp)*1800/1000)*1000);
function carPrompt(){const s=nearTaller();if(!s)return '';const v=player.car;if(v.hp>=100)return s.name+' · tu vehículo está perfecto';if(!isOpen('taller'))return s.name+' · cerrado (abre a las 8:00 a.m.)';
  return(C.isTouch()?'Toca Bajar':'F')+' · reparar en '+s.name+' ('+C.fmt(repairCost(v))+')'}
function repairAct(){const s=nearTaller();if(!s||player.car.hp>=100||!isOpen('taller')||Math.abs(player.car.speed)>3)return false;const v=player.car,c=repairCost(v);if(!charge(c))return true;
  fade('Reparando en '+s.name+'…',()=>{v.hp=100;C.setH(C.getH()+1);setTimeout(()=>C.toast('Quedó como nuevo · pagaste '+C.fmt(c),2000),500)});return true}
function mini(mg,s){mini0(mg,s);if(HOOK.mini)HOOK.mini(mg,s)}
function mini0(mg,s){mg.font=`bold ${14/s}px sans-serif`;mg.textAlign='center';mg.textBaseline='middle';
  for(const sh of SHOPS){if(Math.abs(sh.x-player.x)>320||Math.abs(sh.z-player.z)>320)continue;const r=(sh.mall?8:4.5)/s;mg.fillStyle=sh.mall?'#f0b429':TYPES[sh.type].bg;mg.strokeStyle='#17130f';mg.lineWidth=2/s;mg.beginPath();mg.arc(sh.x,sh.z,r,0,TAU);mg.fill();mg.stroke()}}
function act(){if(UIS.some(f=>f()))return true;if(menuOpen){closeMenu();return true}
  if(player.car&&repairAct())return true;
  if(inside){const pk=nearPick();if(pk){take(pk);return true}if(nearCaja()&&P.cart.length){pay();return true}const m=nearMenu();if(m){openMenu(m);return true}if(onDanceFloor()){P.dance=!P.dance;return true}return true}
  if(!player.car&&!player.ride&&findSpot()){nearSpot.act();return true}
  if(!player.car&&!player.ride&&nearShop&&!FADE.busy){const s=nearShop;const ty=s.mall?'mall':s.type;
    if(!isOpen(ty)){C.toast(s.name+' está cerrado. Abre a las '+fmtH(HOURS[ty][0]),1800);return true}
    const cv=TYPES[s.type]&&TYPES[s.type].cover;if(cv){if(!charge(cv,true))return true;C.toast('Pagaste '+(TYPES[s.type].boleta||'el cover')+': '+C.fmt(cv),1500)}
    ENT={kind:'shop',shop:s,t:0,ph:'walk'};return true}return false}
const UIS=[];

const API={
  onHome:null,HOME:null,
  get inside(){return inside},get shopDef(){return CUR.def},get shop(){return CUR.shop},IS,SHOPS,seatZ,buildFacades,typeFor,openMenuAt(m){openMenu(m)},
  setSpec(spec){P.spec=Object.assign({},spec);rebuildPlayer();if(inside)IS.add(player.mesh)},
  init(){makeGroups()},
  act,jump,punch,radioNext,radioPause,canSprint,footPost,enterCar,exitCar,cancelEnt,seatLocal,seatInfo,tween,get entering(){return !!ENT},get boarding(){return !!(ENT&&ENT.v)},get busy(){return FADE.busy},fade,tlAt,tlColor,pedPhase,pedGo,zebraAt,zebraMark,zebraBusy,get tlNodes(){return TL.nodes},get tlDbg(){return TL},
  updateInside,outPrompt,carPrompt,mini,TYPES,HOURS,isOpen,fmtH,brandOf,charge,funds,HOOK,SPOTS,
  setMenu(k,fn){MENUS[k]=fn},addUI(f){UIS.push(f)},closeMenu,refreshMenu(){if(menuOpen)openMenu(menuOpen,menuOpen.sub&&menuOpen.sub.again?menuOpen.sub.again():menuOpen.sub)},
  update(dt,now){const nv=C.NIGHT.value;C.nightMats[0].emissive.setRGB(nv*.75,nv*.75,nv*.75);C.nightMats[1].emissive.setRGB(nv*.55,nv*.38,nv*.2);updateMarkers(dt,now);updatePlates(dt);updateGroups(dt);updateTL(dt);updateDoors(dt);updateVictims(dt);radioUpdate(dt);hud()},
  get menu(){return !!menuOpen||UIS.some(f=>f())},
  GROUPS,
  addMoney(n){C.setMoney(C.getMoney()+n)},
  P,
};return API};
