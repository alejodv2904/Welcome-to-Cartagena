/* Nivel de calidad «Ultra»: solo para computadores con buena tarjeta gráfica (WebGL 2). Los demás niveles se dibujan igual que siempre.
   - parches(THREE): agrega a los sombreadores de three r128 un camino aparte que solo se compila en Ultra (three define TONE_MAPPING cuando
     renderer.toneMapping está puesto, y los demás niveles no lo usan): luz lineal por píxel, relieve sacado de la propia textura, revoque con manchas,
     hojas que dejan pasar el sol y vidrios que reflejan el cielo.
   - crear(...): dibuja la escena en una imagen con rango amplio (HDR) y encima pone sombras de contacto, resplandor, exposición y tono de cine,
     y suaviza los bordes. */
window.ULTRA=(function(){
'use strict';
const LIN='pow(max(',LIN2=',vec3(0.0)),vec3(2.2))';
function parches(THREE){const C=THREE.ShaderChunk,L=THREE.ShaderLib.lambert;
  const cambia=(s,a,b)=>{if(!s.includes(a))throw new Error('ultra.js: no está «'+a+'» en el sombreador');return s.replace(a,()=>b)};
  // normal y posición por píxel
  L.vertexShader='varying vec3 vUP;\nvarying vec3 vUN;\n'+cambia(L.vertexShader,'#include <fog_vertex>','#include <fog_vertex>\nvUP=mvPosition.xyz;vUN=transformedNormal;');
  let f=L.fragmentShader;
  f=cambia(f,'void main() {',`
#ifdef TONE_MAPPING
#define ULTRA_LUZ
varying vec3 vUP;varying vec3 vUN;float uSom=1.;
float uL(vec3 c){return dot(c,vec3(.3,.59,.11));}
float uH1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float uRu(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(uH1(i),uH1(i+vec2(1.,0.)),f.x),mix(uH1(i+vec2(0.,1.)),uH1(i+vec2(1.,1.)),f.x),f.y);}
// relieve (en metros) que se lee de la textura
#ifdef U_RELIEVE
float uAlt(vec2 p){
 #if defined(U_SUELO)
  return uL(texture2D(detail,p/7.).rgb)*U_RELIEVE;
 #elif defined(U_ANTI)
  float n=texture2D(macro,p*U_ANTI*3.7+.37).r;vec2 r=mat2(.8,-.6,.6,.8)*p*.77+vec2(.31,.17);
  return mix(uL(texture2D(map,p).rgb),uL(texture2D(map,r).rgb),smoothstep(.42,.58,n))*U_RELIEVE;
 #else
  return uL(texture2D(map,p).rgb)*U_RELIEVE;
 #endif
}
#endif
#ifdef U_ABANICO
// adoquines en abanico: anillos de bloques alrededor de la puerta. x = altura del bloque, y = número al azar de cada uno
// el mismo dibujo de la textura (16 rayos, anillos a 16, 27 y 38 m y las gradas del centro), pero nítido de cerca
vec3 uFra(vec2 u){vec2 p=vec2((u.x-.5)*92.,u.y*46.);float r=length(p),a=atan(p.x,p.y),w=fwidth(r)+.02,da=.19635,k=abs(fract(a/da+.5)-.5)*da*r;
  float c=1.-smoothstep(.375-w,.375+w,k);c=max(c,1.-smoothstep(.6-w,.6+w,abs(r-16.)));c=max(c,1.-smoothstep(.375-w,.375+w,min(abs(r-27.),abs(r-38.))));
  vec3 o=mix(vec3(.37,.165,.125),vec3(.55,.43,.34),c);if(r<8.){o=mix(vec3(.55,.42,.33),vec3(.45,.33,.25),step(1.,mod(8.-r,2.)));}return o;}
vec2 uAdo(vec2 u){vec2 p=vec2((u.x-.5)*92.,u.y*46.);float r=length(p),k=floor(r/.42),a=atan(p.x,p.y),n=max(6.,floor(6.2832*(k+.5)*.42/.62)),q=a/6.2832*n+.5*mod(k,2.);
  float d=min(min(fract(r/.42),1.-fract(r/.42))*.42,min(fract(q),1.-fract(q))*6.2832*max(r,.4)/n);return vec2(smoothstep(.006,.03,d),uH1(vec2(k,floor(q))));}
#endif
vec3 uRel(vec3 N,vec2 dH){vec3 sx=dFdx(vUP),sy=dFdy(vUP),a=cross(sy,N),b=cross(N,sx);float d=dot(sx,a);return normalize(abs(d)*N-sign(d)*(dH.x*a+dH.y*b));}
vec3 uCielo(vec3 d){
 #if NUM_HEMI_LIGHTS > 0
  vec3 c=hemisphereLights[0].skyColor;return d.y<0.?hemisphereLights[0].groundColor*.35:mix(c*1.25,c*vec3(.42,.6,.95),smoothstep(0.,.55,d.y));
 #else
  return vec3(.5);
 #endif
}
vec3 uLuz(vec3 alb,vec3 emi,float vid){
  vec3 N=normalize(vUN);
 #ifdef DOUBLE_SIDED
  if(!gl_FrontFacing)N=-N;
 #endif
  vec3 V=normalize(-vUP);float dist=length(vUP),cer=1.-smoothstep(25.,110.,dist);
 #if defined(U_RELIEVE)&&defined(USE_MAP)
  if(cer>0.&&vid<.5){float h=uAlt(vUv);N=uRel(N,vec2(uAlt(vUv+dFdx(vUv))-h,uAlt(vUv+dFdy(vUv))-h)*cer);}
 #endif
 #ifdef U_ABANICO
  {vec2 h=uAdo(vUv);float e=1.-smoothstep(14.,45.,dist),gr=uRu(vUv*vec2(92.,46.)*.35)*.6+uRu(vUv*vec2(92.,46.)*3.1)*.4;alb=uFra(vUv)*(.72+.5*gr);alb*=mix(1.,mix(.42,.80+.42*h.y,h.x),max(e,.0));alb=mix(alb,alb*vec3(1.05,.97,.9),h.y*e);
   if(e>0.)N=uRel(N,vec2(uAdo(vUv+dFdx(vUv)).x-h.x,uAdo(vUv+dFdy(vUv)).x-h.x)*.012*e);}
 #endif
 #if defined(U_PARED)||defined(U_MANCHA)
  // revoque pintado: manchas grandes, chorreado de la lluvia y grano fino
  {vec3 wp=((vUP-viewMatrix[3].xyz)*mat3(viewMatrix)),wn=vUN*mat3(viewMatrix);vec3 an=abs(wn);
   vec2 p=an.y>max(an.x,an.z)?wp.xz:vec2(an.x>an.z?wp.z:wp.x,wp.y);
   float g=uRu(p*.45)*.5+uRu(p*1.7)*.3+uRu(p*6.)*.2,ch=an.y>.6?.5:uRu(vec2(p.x*2.6,p.y*.22))*.6+uRu(vec2(p.x*9.,p.y*.5))*.4;
   #ifdef U_PARED
   float m=U_PARED;
   alb*=mix(1.,(.70+.55*g)*(.80+.38*ch),m);alb=mix(alb,vec3(uL(alb))*vec3(1.05,1.,.9),m*.25*smoothstep(.55,.35,g));
   if(cer>0.){vec2 q=p*14.;vec2 dx=dFdx(q),dy=dFdy(q);float fi=1.-smoothstep(.25,.9,max(length(dx),length(dy)));
    if(fi>0.){float h=uRu(q)+.5*uRu(q*2.7);N=uRel(N,vec2(uRu(q+dx)+.5*uRu((q+dx)*2.7)-h,uRu(q+dy)+.5*uRu((q+dy)*2.7)-h)*.0035*fi*m);}}
   #else
   alb*=1.-U_MANCHA+2.*U_MANCHA*(g*.6+ch*.4);
   #endif
  }
 #endif

 #ifdef U_GRIS
  alb=mix(alb,uL(alb)*vec3(1.09,1.,.86),U_GRIS);
 #endif
  vec3 arr=normalize(viewMatrix[1].xyz),luz=ambientLightColor,dir=vec3(0.),bri=vec3(0.);
 #if NUM_HEMI_LIGHTS > 0
  luz+=mix(hemisphereLights[0].groundColor,hemisphereLights[0].skyColor,.5+.5*dot(N,arr));
 #endif
 #if NUM_DIR_LIGHTS > 0
  vec3 S=directionalLights[0].direction,sc=directionalLights[0].color*uSom;float nl=dot(N,S);
  #ifdef U_HOJA
   dir=sc*(max(nl,0.)*.75+.12)+sc*vec3(.95,1.1,.35)*max(-nl,0.)*.55;
  #else
   dir=sc*max(nl,0.);
  #endif
  vec3 H=normalize(S+V);bri=sc*step(0.,nl)*pow(max(dot(N,H),0.),mix(18.,420.,vid))*mix(.025,5.,vid);
 #endif
  // los reflectores de noche alumbran la piedra: se ve su textura, no un color plano
 #if defined(U_MANCHA)||defined(U_PARED)
  emi*=alb*4.5*(.65+.6*max(dot(N,normalize(V-arr*.7)),0.));
 #endif
  vec3 o=alb*(luz+dir)+bri+emi;
  if(vid>0.){vec3 r=reflect(-V,N)*mat3(viewMatrix);float fr=.12+.88*pow(1.-max(dot(N,V),0.),5.);o=mix(o,o*.6+uCielo(r)*fr*1.6,vid);}
  return o;}
#endif
void main() {`);
  f=cambia(f,'* getShadowMask()','* (USOM getShadowMask())');
  f='#ifdef TONE_MAPPING\n#define USOM uSom=\n#else\n#define USOM\n#endif\n'+f;
  f=cambia(f,'#include <envmap_fragment>',`#include <envmap_fragment>
#ifdef TONE_MAPPING
 {float vid=0.;
 #ifdef U_VIDRIO
  vid=smoothstep(.30,.12,uL(texelColor.rgb));
  #if U_VIDRIO==1
   vid*=1.-tintM;
  #endif
 #endif
 outgoingLight=uLuz(${LIN}diffuseColor.rgb${LIN2},${LIN}totalEmissiveRadiance${LIN2}*1.6,vid);}
#endif`);
  L.fragmentShader=f;
  // los demás materiales con luz (carros, agua): color a lineal antes de iluminar
  const lin='#ifdef TONE_MAPPING\n#define ULTRA_LUZ\ndiffuseColor.rgb='+LIN+'diffuseColor.rgb'+LIN2+';totalEmissiveRadiance='+LIN+'totalEmissiveRadiance'+LIN2+';\n#endif\n';
  C.lights_phong_fragment=lin+C.lights_phong_fragment;C.lights_physical_fragment=lin+C.lights_physical_fragment;
  // al final de cada material: los que no llevan luz (cielo, brillos, letreros) pasan a lineal; la bruma se mezcla en lineal y sin el filtro de color de los otros niveles
  C.tonemapping_fragment='#if defined(TONE_MAPPING)&&!defined(ULTRA_LUZ)\ngl_FragColor.rgb='+LIN+'gl_FragColor.rgb'+LIN2+';\n#endif'+`
#if defined(TONE_MAPPING)&&defined(U_BRILLO)
 gl_FragColor.a*=gl_FragColor.a;
#endif
#if defined(TONE_MAPPING)&&defined(U_AGUA)&&NUM_HEMI_LIGHTS>0
 {vec3 aV=normalize(vViewPosition),aR=reflect(-aV,normal)*mat3(viewMatrix),aS=hemisphereLights[0].skyColor;float aF=.02+.98*pow(1.-clamp(dot(normal,aV),0.,1.),5.);
 gl_FragColor.rgb=mix(gl_FragColor.rgb,mix(aS*1.05,aS*vec3(.42,.6,.95),smoothstep(0.,.5,abs(aR.y))),aF*.75);gl_FragColor.a=max(gl_FragColor.a,aF);}
#endif`;
  // letreros flotantes: la transparencia se corrige para que se lean igual que en los otros niveles
  const P=THREE.ShaderLib.sprite;P.fragmentShader=cambia(P.fragmentShader,'#include <fog_fragment>','#include <fog_fragment>\n#ifdef TONE_MAPPING\ngl_FragColor=vec4(gl_FragColor.rgb*1.6,1.-pow(1.-clamp(gl_FragColor.a,0.,1.),2.2));\n#endif');
  C.encodings_fragment='#ifndef TONE_MAPPING\n'+C.encodings_fragment+'\n#endif';
  C.fog_fragment=`#ifdef TONE_MAPPING
#ifdef USE_FOG
 {float uf=smoothstep(fogNear,fogFar,fogDepth);
 #ifdef ULTRA_LUZ
 uf=max(uf,1.-exp(-max(fogDepth-30.,0.)*.0008));
 #endif
 gl_FragColor.rgb=mix(gl_FragColor.rgb,${LIN}fogColor${LIN2}*1.05,uf);}
#endif
#else
`+C.fog_fragment+'\n#endif'}

const VS='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
function crear({THREE,renderer,scene,camera,sun,hemi,cielo}){
  const gl=renderer.getContext(),puede=renderer.capabilities.isWebGL2&&!!gl.getExtension('EXT_color_buffer_float');
  const marcas=[];let activo=false,R=null,W=0,H=0;
  // marcas de cada material: se ponen al entrar a Ultra y se quitan al salir, para que en los otros niveles compile el mismo programa de siempre
  const marcar=(m,d)=>{if(!m)return;const q={m,d};marcas.push(q);if(activo)poner(q)};
  const poner=q=>{q.antes=q.m.defines;q.m.defines=Object.assign({},q.antes,q.d);q.m.needsUpdate=true},quitar=q=>{if(q.antes)q.m.defines=q.antes;else delete q.m.defines;q.m.needsUpdate=true};
  const sh=sun.shadow,s0={bias:sh.bias,normalBias:sh.normalBias,radius:sh.radius,lado:sh.camera.right};
  const sombra=(o)=>{sh.bias=o.bias;sh.normalBias=o.normalBias;sh.radius=o.radius;Object.assign(sh.camera,{left:-o.lado,right:o.lado,top:o.lado,bottom:-o.lado});sh.camera.updateProjectionMatrix()};
  function activar(si){si=si&&puede;if(si===activo)return;activo=si;marcas.forEach(si?poner:quitar);cielo.material.side=si?THREE.BackSide:THREE.FrontSide;cielo.material.needsUpdate=true;sombra(si?{bias:-.00025,normalBias:.09,radius:1.5,lado:95}:s0);if(!si)soltar()}
  function soltar(){if(R){for(const k in R){if(R[k].depthTexture)R[k].depthTexture.dispose();R[k].dispose()}R=null;W=H=0}}
  /* pasos de la imagen */
  const esc=new THREE.Scene(),cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1),pant=new THREE.Mesh(new THREE.PlaneGeometry(2,2));pant.frustumCulled=false;esc.add(pant);
  const paso=(u,fs)=>new THREE.ShaderMaterial({uniforms:u,vertexShader:VS,fragmentShader:'varying vec2 v;\n'+fs,depthTest:false,depthWrite:false,toneMapped:false});
  const V2=()=>({value:new THREE.Vector2()}),T=()=>({value:null}),LEE='uniform sampler2D tZ;uniform vec2 nf;uniform vec2 pr;float zz(vec2 p){float d=texture2D(tZ,p).x;return nf.x*nf.y/(nf.y-d*(nf.y-nf.x));}\n';
  const NF=V2(),PR=V2();
  // sombras de contacto: cuánto tapan los alrededores a cada punto, con la profundidad de la imagen (a media resolución)
  const mAO=paso({tZ:T(),nf:NF,pr:PR,px:V2()},LEE+`uniform vec2 px;
   vec3 P(vec2 p){float z=zz(p);return vec3((p*2.-1.)*pr*z,-z);}
   void main(){float z=zz(v);if(z>140.){gl_FragColor=vec4(1.,1.,0.,1.);return;}
    vec3 c=P(v),l=c-P(v-vec2(px.x,0.)),r=P(v+vec2(px.x,0.))-c,d=c-P(v-vec2(0.,px.y)),u=P(v+vec2(0.,px.y))-c;
    vec3 n=normalize(cross(abs(l.z)<abs(r.z)?l:r,abs(d.z)<abs(u.z)?d:u));
    float g=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))*6.2832,o=0.;
    float rad=mix(.9,3.,smoothstep(8.,90.,z));
    for(int i=0;i<14;i++){float t=(float(i)+.5)/14.,a=g+float(i)*2.39996;vec2 q=v+vec2(cos(a),sin(a))*t*rad/(pr*z*2.);
     if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)continue;vec3 w=P(q)-c;float e=dot(w,w);o+=max(0.,dot(w,n)-.012*z*.25-.01)/(e+.02)*smoothstep(rad*rad*1.6,0.,e)*rad;}
    float ao=clamp(1.-o/14.*1.7,0.,1.);ao=mix(ao,1.,smoothstep(80.,140.,z));gl_FragColor=vec4(ao,min(z/140.,1.),0.,1.);}`);
  const mAB=paso({t:T(),px:V2()},`uniform sampler2D t;uniform vec2 px;void main(){vec2 c=texture2D(t,v).xy;float s=0.,w=0.;
    for(int i=-2;i<2;i++)for(int j=-2;j<2;j++){vec2 q=texture2D(t,v+(vec2(float(i),float(j))+.5)*px).xy;float k=max(.001,1.-abs(q.y-c.y)/(c.y*.05+.0015));s+=q.x*k;w+=k;}gl_FragColor=vec4(s/w,c.y,0.,1.);}`);
  const mBr=paso({t:T(),px:V2(),ex:{value:1}},`uniform sampler2D t;uniform vec2 px;uniform float ex;void main(){vec3 s=vec3(0.);for(int i=0;i<2;i++)for(int j=0;j<2;j++){vec3 c=min(texture2D(t,v+(vec2(float(i),float(j))*2.-1.)*px).rgb*ex,vec3(8.));float l=max(c.r,max(c.g,c.b));s+=c*max(0.,l-1.35)/max(l,.001);}gl_FragColor=vec4(s*.25,1.);}`);
  const mBl=paso({t:T(),d:V2()},`uniform sampler2D t;uniform vec2 d;void main(){vec3 s=texture2D(t,v).rgb*.227;s+=(texture2D(t,v+d*1.385).rgb+texture2D(t,v-d*1.385).rgb)*.316;s+=(texture2D(t,v+d*3.231).rgb+texture2D(t,v-d*3.231).rgb)*.0703;gl_FragColor=vec4(s,1.);}`);
  // exposición y curva de cine (ACES, ajuste de S. Hill)
  const mTo=paso({t:T(),ta:T(),tb:T(),ex:{value:1}},`uniform sampler2D t,ta,tb;uniform float ex;
   const mat3 A=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),B=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);
   void main(){vec3 c=max(texture2D(t,v).rgb,vec3(0.))*ex;float ao=texture2D(ta,v).x,l=dot(c,vec3(.2126,.7152,.0722));
    c*=mix(vec3(ao),vec3(1.),smoothstep(.25,1.6,l)*.55)*mix(vec3(1.05,1.,.94),vec3(1.),ao);c+=texture2D(tb,v).rgb*.16;
    c=A*c;c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.432951)+.238081);c=clamp(B*c,0.,1.);
    l=dot(c,vec3(.2126,.7152,.0722));c=max(mix(vec3(l),c,1.12),0.);c=pow(c,vec3(1./2.2));gl_FragColor=vec4(c,dot(c,vec3(.299,.587,.114)));}`);
  // bordes suaves (FXAA) y un poco de nitidez
  const mFx=paso({t:T(),px:V2()},`uniform sampler2D t;uniform vec2 px;void main(){vec4 m=texture2D(t,v);float a=texture2D(t,v+vec2(-1.,-1.)*px).a,b=texture2D(t,v+vec2(1.,-1.)*px).a,c=texture2D(t,v+vec2(-1.,1.)*px).a,d=texture2D(t,v+px).a;
    float lo=min(m.a,min(min(a,b),min(c,d))),hi=max(m.a,max(max(a,b),max(c,d)));vec3 o=m.rgb;
    if(hi-lo>max(.035,hi*.1)){vec2 k=vec2(-((a+b)-(c+d)),(a+c)-(b+d));float q=1./(min(abs(k.x),abs(k.y))+max((a+b+c+d)*.03125,.0078));k=clamp(k*q,-8.,8.)*px;
     vec3 A=.5*(texture2D(t,v+k*(1./3.-.5)).rgb+texture2D(t,v+k*(2./3.-.5)).rgb),B=A*.5+.25*(texture2D(t,v-k*.5).rgb+texture2D(t,v+k*.5).rgb);float l=dot(B,vec3(.299,.587,.114));o=l<lo||l>hi?A:B;}
    else{vec3 s=texture2D(t,v+vec2(px.x,0.)).rgb+texture2D(t,v-vec2(px.x,0.)).rgb+texture2D(t,v+vec2(0.,px.y)).rgb+texture2D(t,v-vec2(0.,px.y)).rgb;o=clamp(m.rgb+(m.rgb*4.-s)*.10,0.,1.);}
    gl_FragColor=vec4(o,1.);}`);
  const tam=new THREE.Vector2();
  function medidas(){renderer.getDrawingBufferSize(tam);const w=tam.x|0,h=tam.y|0;if(R&&w===W&&h===H)return;soltar();W=w;H=h;const h2=[Math.max(1,w>>1),Math.max(1,h>>1)],h4=[Math.max(1,w>>2),Math.max(1,h>>2)];
    const nuevo=(a,b,o)=>new THREE.WebGLRenderTarget(a,b,Object.assign({minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,format:THREE.RGBAFormat,depthBuffer:false,stencilBuffer:false},o)),HF={type:THREE.HalfFloatType};
    R={esc:nuevo(w,h,{type:THREE.HalfFloatType,depthBuffer:true}),ao:nuevo(...h2,HF),ab:nuevo(...h2,HF),b1:nuevo(...h4,HF),b2:nuevo(...h4,HF),ld:nuevo(w,h)};
    const z=new THREE.DepthTexture(w,h,THREE.UnsignedIntType);z.minFilter=z.magFilter=THREE.NearestFilter;R.esc.depthTexture=z;
    // la codificación distinta a la de la pantalla hace que three use el programa de Ultra sin tener que marcar cada material
    R.esc.texture.encoding=THREE.sRGBEncoding}
  const pasar=(m,o)=>{pant.material=m;renderer.setRenderTarget(o);renderer.render(esc,cam)};
  const c1=new THREE.Color(),c2=new THREE.Color(),c3=new THREE.Color(),c4=new THREE.Color();
  // dia: 1 de día, 0 de noche
  function dibujar(dia){medidas();const U=mTo.uniforms;
    // la luz de este nivel se pone solo mientras se dibuja
    const si=sun.intensity,hi=hemi.intensity;c1.copy(sun.color);c2.copy(hemi.color);c3.copy(hemi.groundColor);c4.copy(cielo.material.color);
    sun.color.convertGammaToLinear(2.2);hemi.color.convertGammaToLinear(2.2);hemi.groundColor.convertGammaToLinear(2.2);hemi.color.r*=1-.22*dia;hemi.color.b*=1+.18*dia;
    sun.intensity=si*(.5+3.5*dia);hemi.intensity=hi*(.42+.83*dia);cielo.material.color.multiplyScalar(1+.25*dia);
    const tm=renderer.toneMapping,bajo=dia*Math.max(0,Math.min(1,(.5-(sun.position.y-sun.target.position.y)/300)/.36)),ex=(1.15-.33*dia)*(1+.75*bajo);renderer.toneMapping=THREE.CustomToneMapping;
    try{renderer.setRenderTarget(R.esc);renderer.render(scene,camera)}
    finally{renderer.toneMapping=tm;sun.intensity=si;hemi.intensity=hi;sun.color.copy(c1);hemi.color.copy(c2);hemi.groundColor.copy(c3);cielo.material.color.copy(c4);renderer.setRenderTarget(null)}
    const ty=Math.tan(camera.fov*Math.PI/360)/camera.zoom;NF.value.set(camera.near,camera.far);PR.value.set(ty*camera.aspect,ty);
    mAO.uniforms.tZ.value=R.esc.depthTexture;mAO.uniforms.px.value.set(1/W,1/H);pasar(mAO,R.ao);
    mAB.uniforms.t.value=R.ao.texture;mAB.uniforms.px.value.set(2/W,2/H);pasar(mAB,R.ab);
    mBr.uniforms.t.value=R.esc.texture;mBr.uniforms.px.value.set(1/W,1/H);mBr.uniforms.ex.value=ex;pasar(mBr,R.b1);
    for(const k of [1,2.2]){mBl.uniforms.t.value=R.b1.texture;mBl.uniforms.d.value.set(4*k/W,0);pasar(mBl,R.b2);mBl.uniforms.t.value=R.b2.texture;mBl.uniforms.d.value.set(0,4*k/H);pasar(mBl,R.b1)}
    U.t.value=R.esc.texture;U.ta.value=R.ab.texture;U.tb.value=R.b1.texture;U.ex.value=ex;pasar(mTo,R.ld);
    mFx.uniforms.t.value=R.ld.texture;mFx.uniforms.px.value.set(1/W,1/H);pasar(mFx,null)}
  return{puede,marcar,activar,dibujar,get activo(){return activo}}}
return{parches,crear}})();
