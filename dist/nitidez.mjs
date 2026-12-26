// Nitidez del Cap. 5: la escena se dibuja con menos píxeles y FSR 1 la agranda y la afila.
// EASU y RCAS son la adaptación a WebGL2 de AMD FidelityFX Super Resolution 1.0
// (Copyright (c) 2021 Advanced Micro Devices, Inc., licencia MIT: vendor/fsr1-LICENSE).
import * as pc from './vendor/playcanvas.min.mjs'

// De mejor a más liviano. `escena` y `salida` son píxeles por punto de pantalla; `parte` es el
// tope de la escena respecto de la pantalla, para que también alivie en monitores comunes.
export const NIVELES=[
  {escena:1.5,parte:1,salida:3,sombra:1024},
  {escena:1.2,parte:.75,salida:2.4,sombra:1024},
  {escena:1,parte:.6,salida:1.8,sombra:512},
]
export function medidas(nivel,dpr){
  const n=NIVELES[nivel]
  return {escena:Math.min(n.escena,dpr*n.parte),salida:Math.min(n.salida,dpr)}
}

// Decide el nivel mirando el cuadro típico (la mediana) de cada tanda. Si bajar no ayudó,
// el freno no es la placa sino un tope del navegador (30 Hz por ahorro de energía): vuelve y no insiste.
export function vigia(cambiar,{tanda=120,lento=.0205,grave=.037}={}){
  let nivel=0,antes=0,listo=false,saltear=0
  const tiempos=[]
  return dt=>{
    if(listo||dt>.25)return
    if(saltear>0){saltear--;return}
    tiempos.push(dt)
    if(tiempos.length<tanda)return
    const m=tiempos.sort((a,b)=>a-b)[tanda>>1]
    tiempos.length=0
    if(antes&&m>antes*.9&&antes<=grave){listo=true;cambiar(--nivel);return}
    if(m<=lento){antes=0;return}
    if(nivel===NIVELES.length-1){listo=true;return}
    antes=m;saltear=10;cambiar(++nivel)
  }
}

const EASU=`
uniform highp sampler2D fuente;
uniform highp vec2 medida;
uniform highp vec2 destino;
ivec2 tope;
vec3 tomar(ivec2 p){return texelFetch(fuente,clamp(p,ivec2(0),tope),0).rgb;}
float luma(vec3 c){return c.r*.5+c.g+c.b*.5;}
void borde(inout vec2 dir,inout float len,float w,float a,float b,float c,float d,float e){
  float dx=d-b,lx=clamp(abs(dx)/max(max(abs(d-c),abs(c-b)),1./65536.),0.,1.);
  float dy=e-a,ly=clamp(abs(dy)/max(max(abs(e-c),abs(c-a)),1./65536.),0.,1.);
  dir+=vec2(dx,dy)*w;len+=(lx*lx+ly*ly)*w;
}
void sumar(inout vec3 ac,inout float aw,vec2 o,vec2 dir,vec2 len2,float lob,float clp,vec3 c){
  vec2 v=vec2(dot(o,dir),dot(o,vec2(-dir.y,dir.x)))*len2;
  float d2=min(dot(v,v),clp),wb=.4*d2-1.,wa=lob*d2-1.;
  float w=(25./16.*wb*wb-9./16.)*wa*wa;
  ac+=c*w;aw+=w;
}
void main(void){
  tope=ivec2(medida)-1;
  highp vec2 pp=gl_FragCoord.xy*medida/destino-.5,fp=floor(pp);
  vec2 p=pp-fp;ivec2 i=ivec2(fp);
  vec3 f=tomar(i),g=tomar(i+ivec2(1,0)),j=tomar(i+ivec2(0,1)),k=tomar(i+ivec2(1,1));
  vec3 mn=min(min(f,g),min(j,k)),mx=max(max(f,g),max(j,k)),rango=mx-mn;
  // Zona lisa: interpolar da lo mismo y ahorra la mayor parte del trabajo.
  if(max(rango.r,max(rango.g,rango.b))<.024){
    gl_FragColor=vec4(mix(mix(f,g,p.x),mix(j,k,p.x),p.y),1.);return;
  }
  vec3 b=tomar(i+ivec2(0,-1)),c=tomar(i+ivec2(1,-1)),e=tomar(i+ivec2(-1,0)),h=tomar(i+ivec2(2,0));
  vec3 q=tomar(i+ivec2(-1,1)),l=tomar(i+ivec2(2,1)),n=tomar(i+ivec2(0,2)),o=tomar(i+ivec2(1,2));
  float fl=luma(f),gl=luma(g),jl=luma(j),kl=luma(k);
  vec2 dir=vec2(0.);float len=0.;
  borde(dir,len,(1.-p.x)*(1.-p.y),luma(b),luma(e),fl,gl,jl);
  borde(dir,len,p.x*(1.-p.y),luma(c),fl,gl,luma(h),kl);
  borde(dir,len,(1.-p.x)*p.y,fl,luma(q),jl,kl,luma(n));
  borde(dir,len,p.x*p.y,gl,jl,kl,luma(l),luma(o));
  float d2=dot(dir,dir);
  dir=d2<1./32768.?vec2(1.,0.):dir*inversesqrt(d2);
  len*=.5;len*=len;
  float estira=1./max(abs(dir.x),abs(dir.y));
  vec2 len2=vec2(1.+(estira-1.)*len,1.-.5*len);
  float lob=.5-.29*len,clp=1./lob;
  vec3 ac=vec3(0.);float aw=0.;
  sumar(ac,aw,vec2(0.,-1.)-p,dir,len2,lob,clp,b);
  sumar(ac,aw,vec2(1.,-1.)-p,dir,len2,lob,clp,c);
  sumar(ac,aw,vec2(-1.,0.)-p,dir,len2,lob,clp,e);
  sumar(ac,aw,-p,dir,len2,lob,clp,f);
  sumar(ac,aw,vec2(1.,0.)-p,dir,len2,lob,clp,g);
  sumar(ac,aw,vec2(2.,0.)-p,dir,len2,lob,clp,h);
  sumar(ac,aw,vec2(-1.,1.)-p,dir,len2,lob,clp,q);
  sumar(ac,aw,vec2(0.,1.)-p,dir,len2,lob,clp,j);
  sumar(ac,aw,vec2(1.,1.)-p,dir,len2,lob,clp,k);
  sumar(ac,aw,vec2(2.,1.)-p,dir,len2,lob,clp,l);
  sumar(ac,aw,vec2(0.,2.)-p,dir,len2,lob,clp,n);
  sumar(ac,aw,vec2(1.,2.)-p,dir,len2,lob,clp,o);
  gl_FragColor=vec4(clamp(ac/aw,mn,mx),1.);
}`

const RCAS=`
uniform highp sampler2D fuente;
uniform highp vec2 medida;
uniform float filo;
void main(void){
  ivec2 p=ivec2(gl_FragCoord.xy),t=ivec2(medida)-1;
  vec3 e=texelFetch(fuente,p,0).rgb;
  vec3 b=texelFetch(fuente,clamp(p+ivec2(0,-1),ivec2(0),t),0).rgb,d=texelFetch(fuente,clamp(p+ivec2(-1,0),ivec2(0),t),0).rgb;
  vec3 f=texelFetch(fuente,clamp(p+ivec2(1,0),ivec2(0),t),0).rgb,h=texelFetch(fuente,clamp(p+ivec2(0,1),ivec2(0),t),0).rgb;
  vec3 mn=min(min(b,d),min(f,h)),mx=max(max(b,d),max(f,h));
  vec3 bajo=min(mn,e)/max(4.*mx,vec3(1./1024.)),alto=(1.-max(mx,e))/min(4.*mn-4.,vec3(-1./1024.));
  vec3 lob3=max(-bajo,alto);
  float lob=max(-.1875,min(max(lob3.r,max(lob3.g,lob3.b)),0.))*filo;
  gl_FragColor=vec4((lob*(b+d+f+h)+e)/(4.*lob+1.),1.);
}`

export function nitidez(app,camera){
  const device=app.graphicsDevice,scope=device.scope
  const crear=(uniqueName,fragmentGLSL)=>pc.ShaderUtils.createShader(device,{uniqueName,
    attributes:{aPosition:pc.SEMANTIC_POSITION},vertexChunk:'quadVS',fragmentGLSL})
  const easu=crear('QuinchoEasu',EASU),rcas=crear('QuinchoRcas',RCAS)
  const lienzo=(name,opciones)=>new pc.RenderTarget({name,...opciones,colorBuffer:new pc.Texture(device,{name,
    width:4,height:4,format:pc.PIXELFORMAT_RGBA8,mipmaps:false,minFilter:pc.FILTER_NEAREST,magFilter:pc.FILTER_NEAREST,
    addressU:pc.ADDRESS_CLAMP_TO_EDGE,addressV:pc.ADDRESS_CLAMP_TO_EDGE})})
  const escena=lienzo('escena',{depth:true,samples:4}),grande=lienzo('grande',{depth:false})
  camera.camera.renderTarget=escena
  let agranda=false
  const poner=(textura,shader,destino)=>{
    scope.resolve('fuente').setValue(textura)
    scope.resolve('medida').setValue([textura.width,textura.height])
    pc.drawQuadWithShader(device,destino,shader)
  }
  function dibujar(){
    device.setBlendState(pc.BlendState.NOBLEND)
    device.setCullMode(pc.CULLFACE_NONE)
    device.setDepthState(pc.DepthState.NODEPTH)
    let textura=escena.colorBuffer
    if(agranda){
      scope.resolve('destino').setValue([grande.width,grande.height])
      poner(textura,easu,grande)
      textura=grande.colorBuffer
    }
    scope.resolve('filo').setValue(agranda?.87:0) // a tamaño real ya está nítida: afilar de más la aleja del original
    poner(textura,rcas,null)
  }
  app.on('postrender',dibujar)
  return {
    medir(ancho,alto,nivel){
      const m=medidas(nivel,window.devicePixelRatio||1)
      device.maxPixelRatio=m.salida
      app.resizeCanvas(ancho,alto)
      const {width,height}=device,k=m.escena/m.salida
      agranda=k<.995
      escena.resize(agranda?Math.round(width*k):width,agranda?Math.round(height*k):height)
      if(agranda)grande.resize(width,height)
      else grande.resize(4,4)
    },
    destroy(){
      app.off('postrender',dibujar)
      camera.camera.renderTarget=null
      for(const r of [escena,grande]){r.destroyTextureBuffers();r.destroy()}
    },
  }
}
