export function startExhaust({one, spot, reduced, position, liftAt}, roadster) {
  const pool=one('.mist')
  const vehicle=one('.craft')
  const canvas=pool.querySelector('canvas')
  const clamp=x=>Math.max(0,Math.min(1,x))
  const smooth=(lo,hi,x)=>{const a=clamp((x-lo)/(hi-lo));return a*a*(3-2*a)}
  const vs=`attribute vec2 pt;
varying vec2 v;
uniform float aspect;
void main(){
 v=vec2(pt.x*aspect*.5,.91-pt.y*.77);
 gl_Position=vec4(pt,0.,1.);
}`
  const noise=`precision highp float;
uniform sampler2D noiseTex;
uniform float t,aspect,haze,arrival,dive;
uniform vec4 nozzle;
uniform vec2 foot;
float g(float x){return exp(-x*x);}
float n(vec2 p){
  vec2 f=fract(p);
  return texture2D(noiseTex,(floor(p)+f*f*(3.-2.*f)+.5)/256.).r*2.-1.;
}
float fog(vec2 p){
  const mat2 rot=mat2(1.61,1.27,-1.27,1.61);
  float a=.56*n(p);
  p=rot*p+12.2;
  a+=.29*n(p);
  p=rot*p-2.9;
  return a+.15*n(p);
}`
  const fs=noise+`
varying vec2 v;
uniform float size,power,opened,tilt;
uniform vec4 opposite;
void main(){
 float s=step(.5*(nozzle.x+nozzle.z),v.x);
 vec2 tip=mix(nozzle.xy,nozzle.zw,s);
 float away=(s-.5)*2.;
 float seed=s*63.2;
 float h=max(0.,v.y-tip.y);
 float fall=foot.y-tip.y;
 float u=h/fall;
 float x=v.x-tip.x-h*(away*.044+tilt);
 float z=v.y-foot.y;
 float dist=abs(x);
 float d=dist/size;
 float spread=0.;
 vec3 col=vec3(0.);
 if (v.y>tip.y-.01 && u<1.09 && dist<.24*size){
    float flow=7.7*t;
    vec2 uv=vec2(x*38./size+seed,h*17./size-flow);
    float eddy=fog(uv*.74+vec2(.62*t,0.));
    float f=fog(uv*2.4+vec2(eddy*1.8,.4*t));
    float fine=fog(uv*5.1+f*2.1);
    float jitter=.96+.042*sin(t*8.1+seed)+.03*n(vec2(t*8.,seed));
    float mixdown=smoothstep(.035,.68,u);
    float width=.0041*size+.127*h+.034*mixdown*size*u*u;
    float center=x-width*mixdown*(.43*eddy+.18*f);
    float r=center/(width*(1.+mixdown*(.41*eddy+.185*f+.122*fine)));
    float cone=g(r*.95)*(.94+.10*eddy+.08*f);
    float hot=g(r*1.85)*(.53+.10*f)*exp(-u*3.);
    float veil=g(r*.52)*mixdown*max(.0,.33+.30*eddy+.36*f+.21*fine);
    float start=smoothstep(tip.y-.004*size,tip.y+.006*size,v.y);
    float jet=(cone+hot+veil)*jitter*start*(1.-smoothstep(.48,1.06,u))*power*(1.-.69*opened*smoothstep(.08,.60,u));
    float halo=g(x/(width*2.4+.008))*g((u-.42)*1.75)*.21*power*start;
    float alpha=min(1.,jet+halo);
    vec3 tint=mix(vec3(.57,.72,.90),vec3(.88,.949,1.),clamp(jet,0.,1.));
    col=tint*alpha;
    spread=alpha;
 }
 vec2 other=mix(opposite.xy,opposite.zw,s);
 float alt=v.y-other.y;
 float crossFlow=v.x-other.x-alt*(away*.044+tilt);
 float exposed=smoothstep(.003,.052,abs(other.x-tip.x)/size);
 if(exposed>0. && alt>0. && alt<foot.y-other.y && abs(crossFlow)<.17*size){
    float u2=alt/(foot.y-other.y);
    float plume=fog(vec2(crossFlow*41./size+seed,alt*18./size-8.2*t));
    float radius=(.0048*size+alt*.16)*(1.+u2*.34*plume);
    float alpha=.69*power*exposed*g(crossFlow/radius+.31*plume*u2);
    alpha*=1.-smoothstep(.3,1.,u2);
    alpha*=1.-.76*opened*smoothstep(.06,.69,u2);
    col+=vec3(.66,.76,.89)*alpha*(1.-spread);
    spread+=alpha*(1.-spread);
 }
 if(abs(z)<.25*size){
    float q=fog(vec2(14.*d-1.36*t+seed,z*68./size));
    float punch=g(d*9.)*g(z*23./size);
    float sheen=g(d*3.5)*g(z*41./size);
    float soft=g(d*2.6)*g((z/size+.03)*11.);
    float wash=smoothstep(.0,.1,z/size)*g(d*8.)*g(z*16./size)*(.12+.065*n(vec2(v.x*29.,v.y*780.+t*.84)));
    float a=min(.98,(.40*punch+.21*sheen+.24*soft+wash)*(.97+q*.28)*power*(1.-.75*opened));
    col+=vec3(.72,.84,.99)*a*(1.-spread);
    spread+=a*(1.-spread);
 }
 if(arrival>.001 && abs(v.y-1.)<.56){
    vec2 uv=vec2(v.x*3.1,v.y*4.2+1.67*dive);
    float a=fog(uv+vec2(0.,-.19*t));
    float b=fog(uv*2.7+vec2(-.28*t,a*2.));
    float radius=.083+.201*haze;
    float cover=1.-smoothstep(.012,radius*(1.+.4*a+.24*b),abs(v.y-1.));
    cover*=smoothstep(.04,.65,arrival);
    float lit=.10+.24*haze+.18*a+.09*b;
    vec3 base=mix(vec3(.76,.86,1.),vec3(1.,.94,.86),smoothstep(.88,1.38,v.y)*dive);
    col=mix(col,base*lit,cover);
    spread=mix(spread,1.,cover);
 }
 gl_FragColor=vec4(col,spread);
}`
  const particleVS=`precision highp float;
attribute vec4 data;
attribute vec4 style;
uniform float aspect;
varying vec2 st,w;
varying vec4 look;
void main(){
 w=data.xy;
 st=data.zw;
 look=style;
 gl_Position=vec4(w.x*2./aspect,(.91-w.y)/.77,0.,1.);
}`
  const particleFS=noise+`
uniform sampler2D shapes;
varying vec2 st,w;
varying vec4 look;
void main(){
 vec2 p=st-.5;
 if(dot(p,p)>.25)discard;
 float id=floor(abs(look.x));
 float seed=id*7.9;
 float time=t*.58+look.w;
 vec2 warp=vec2(n(st*4.9+vec2(time,seed)),n(st*5.3+vec2(seed,time)));
 vec2 q=st*13.2+vec2(seed,-time*1.43)+warp*1.55;
 vec2 deflect=warp*.052+vec2(n(q),n(q+31.))*.021;
 vec2 uv=st+deflect;
 vec2 ofs=vec2(mod(id,4.),floor(id*.25));
 vec3 m=texture2D(shapes,(ofs+clamp(uv,.003,.997))*.25).rgb;
 float fall=look.y*(1.-smoothstep(.175,.248,dot(p,p)));
 vec2 dx=w.x-nozzle.xz;
 if (look.x<0.) {
   float h=w.y-mix(nozzle.y,nozzle.w,step(abs(dx.y),abs(dx.x)));
   float impact=smoothstep(.025,.21,h);
   float axis=min(abs(dx.x),abs(dx.y));
   fall*=1.-(.94-.36*impact)*g(axis/(.022+.24*max(0.,h)));
 }
 float a=m.r*fall;
 float lamps=.05*g(dx.x*5.)+.074*g(dx.y*5.);
 float rim=.14+.218*look.z+.085*warp.x;
 float shade=.05*m.r+.73*m.g+rim*m.b;
 float lum=look.z*shade+lamps*m.r;
 float chill=.28+.69*smoothstep(.19,.86,lum);
 vec3 rgb=mix(vec3(.59,.69,.83),vec3(.96,.98,1.),chill);
 rgb+=vec3(.176,.006,.014)*g(dx.x*4.8)*g((w.y-.63)*5.2);
 rgb=mix(rgb,vec3(1.,.915,.833),dive*smoothstep(.92,1.39,w.y)*.83);
 gl_FragColor=vec4(rgb*(min(.988*m.r,lum+.042*m.r)*fall),a);
}`
  const gl=canvas.getContext('webgl',{alpha:true,antialias:false,premultipliedAlpha:true,depth:false,stencil:false,powerPreference:'low-power'})
  const atlas=new Image()
  let raf=0,active=true,render,aspect=1,car=1,viewHeight=1,live=false
  function program(vertex,fragment){
    const prog=gl.createProgram()
    for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
      const shader=gl.createShader(type)
      gl.shaderSource(shader,source);gl.compileShader(shader)
      gl.attachShader(prog,shader);gl.deleteShader(shader)
    }
    gl.linkProgram(prog)
    if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog))
    const u={}
    const count=gl.getProgramParameter(prog,gl.ACTIVE_UNIFORMS)
    for(let i=0;i<count;i++){
      const name=gl.getActiveUniform(prog,i).name
      u[name]=gl.getUniformLocation(prog,name)
    }
    return {prog,u}
  }
  function setup(){
    const backdrop=program(vs,fs),plumes=program(particleVS,particleFS)
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
    let seed=282689
    const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
    const pixels=new Uint8Array(65536)
    for(let i=0;i<pixels.length;i++)pixels[i]=rnd()*256
    gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE,256,256,0,gl.LUMINANCE,gl.UNSIGNED_BYTE,pixels)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
    gl.activeTexture(gl.TEXTURE1)
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE)
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,atlas)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
    for(const side of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,side,gl.CLAMP_TO_EDGE)
    const quad=gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER,quad)
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW)
    const groundCount=104, bankCount=33, wakeCount=20
    const wakeStart=groundCount+bankCount, total=wakeStart+wakeCount
    const puffBuffer=gl.createBuffer(), verts=new Float32Array(48*total)
    const pt=gl.getAttribLocation(backdrop.prog,'pt')
    const data=gl.getAttribLocation(plumes.prog,'data'),style=gl.getAttribLocation(plumes.prog,'style')
    const clouds=Array.from({length:total},()=>({id:Math.floor(rnd()*16),seed:rnd(),p:rnd(),q:rnd(),r:rnd(),v:rnd()}))
    const corners=[-1,-1,1,-1,1,1,-1,-1,1,1,-1,1]
    let count=0,top=0
    function puff(c,x,y,rx,ry,angle,opacity,light,swirl,behind=false){
      if(opacity<.003||x+rx<-.5*aspect||x-rx>.5*aspect||y-ry>top+1.14||y+ry<Math.max(.14,top-.11))return
      const cos=Math.cos(angle),sin=Math.sin(angle)
      const flip=c.p>.5?1:-1
      for(let i=0;i<12;i+=2){
        const a=corners[i],b=corners[i+1]
        verts[count++]=x+rx*(a*cos-b*sin)
        verts[count++]=y+ry*(b*cos+a*sin)
        verts[count++]=(1+flip*a)*.5
        verts[count++]=(1+b)*.5
        verts[count++]=(c.id+.5)*(behind?-1:1)
        verts[count++]=opacity
        verts[count++]=light
        verts[count++]=swirl+c.seed*29
      }
    }
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
    gl.clearColor(0,0,0,0)
    function prepare({prog,u},clock,ar,ends,base,punch,weight,amount,dive){
      gl.useProgram(prog)
      gl.uniform1f(u.aspect,ar);gl.uniform1f(u.t,clock)
      gl.uniform4fv(u.nozzle,ends)
      gl.uniform1f(u.dive,dive)
      if(u.foot){
        gl.uniform2f(u.foot,0,base)
        gl.uniform1f(u.power,punch)
        gl.uniform1f(u.size,Math.min(1.4,Math.max(.76,car)))
        gl.uniform1f(u.haze,weight);gl.uniform1f(u.arrival,amount)
      }
      if(u.shapes)gl.uniform1i(u.shapes,1)
    }
    render=(s,t,lift,pose)=>{
      const ends=pose.near
      const floor=aspect<1?.70:.787
      const surge=smooth(.42,1.01,s)
      const dive=smooth(.55,1.51,s)
      const clear=1-smooth(1.24,1.52,s)
      const weight=surge*clear
      const amount=smooth(.29,.51,s)*clear
      const expose=smooth(.012,.293,s)*(1-smooth(.57,.99,s))
      const punch=(1+.17*Math.sin(lift*Math.PI)-.11*lift+.1*surge)*pose.thrust
      const unit=Math.min(1.4,Math.max(.72,car/.8))
      top=Math.max(0,s-.52)
      gl.disable(gl.SCISSOR_TEST)
      gl.clear(gl.COLOR_BUFFER_BIT)
      if(s>=1.518)return
      const px=canvas.height/1.54
      gl.enable(gl.SCISSOR_TEST)
      gl.scissor(0,Math.floor((.58-top)*px),canvas.width,Math.ceil(1.21*px))
      prepare(backdrop,t,aspect,ends,floor,punch,weight,amount,dive)
      gl.uniform1f(backdrop.u.opened,expose)
      gl.uniform1f(backdrop.u.tilt,pose.pitch)
      gl.uniform4fv(backdrop.u.opposite,pose.far)
      gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.vertexAttribPointer(pt,2,gl.FLOAT,false,0,0);gl.enableVertexAttribArray(pt)
      gl.drawArrays(gl.TRIANGLES,0,3);gl.disableVertexAttribArray(pt)
      count=0
      const impact=i=>ends[i]*.72+pose.far[i]*.28+pose.pitch*(floor-ends[i+1])
      for(let i=wakeStart;i<total;i++){
        const c=clouds[i],side=i%2?1:-1
        const age=(t/(3.8+1.61*c.v)+c.seed)%1
        const drift=1-(1-age)**2
        const x=impact(side>0?2:0)+side*(.012+drift*(.11+.255*c.q))*unit
                    +side*expose*drift*aspect*.061
        const y=floor-(.017+(.145+.24*c.r)*Math.pow(drift,1.72))*unit
        const r=(.066+drift*(.084+.172*c.p))*unit
        const opacity=smooth(0,.24,age)*(1-smooth(.4,.98,age))*(.24+.17*c.v)*(1-.45*expose)
        const light=(.39+.41*(1-drift)+.23*c.q)*(1-.41*expose)
        puff(c,x,y,r*1.12,r*(.83+.28*c.r),side*(c.q-2.5*age),opacity,light,age*1.4,true)
      }
      for(let i=0;i<groundCount;i++){
        const c=clouds[i],source=(i%2)*2,sign=((i>>1)%2)?1:-1
        const far=i<40,outer=(sign===1)===(source===2)
        const t0=(t/((far?4.7:2.24)+c.q*1.44)+c.seed)%1
        const u=1-(1-t0)**2.24
        const dx=(.23+c.p*.305)*(outer?1.05:.72)*(far?1.09:.78)
        const x=impact(source)+(source===2?1:-1)*(.010+expose*.144*aspect*(.25+.75*u))+sign*(.006+u*dx)*(unit+.36*surge)
        const grow=(far?1.23:.93)*(.73+.60*c.v)*(1+.15*lift)
        const r=(.04+.192*Math.pow(t0,.59))*unit*grow
        const y=floor+expose*.075-unit*(.008+(.023+c.r*.12)*(far?1.36:.65)*u)+Math.sin(c.p*53+t0*4)*r*.13
        const op=smooth(0,.092,t0)*(1-smooth(.18,1,t0))*(far?.28:.61)*(.63+c.r*.37)*(1-.29*expose)
        const light=((far?.66:.89)+.18*c.p-.38*u+.10*surge)*(1-.51*expose)*(1-.18*weight)
        puff(c,x,y,r*(1.08+.4*c.r),r*(far?.88:.56),sign*(c.v*.4-t0*2.44),op,light,t0*2.)
      }
      if(s>.24){
        for(let i=groundCount;i<wakeStart;i++){
          const c=clouds[i],j=i-groundCount
          const off=j<13?0:j<22?-1:1
          const k=off===0?j/12:off<0?(j-13)/8:(j-22)/10
          const seed=c.seed
          const age=(t/(6.5+3*c.q)+seed)%1
          const expansion=(.208+.266*surge)*(.65+.51*age+.28*c.r)
          const x=aspect*((k-.5)*1.26+(c.v-.5)*.092)+Math.sin(seed*28+age)*(.032+surge*.108)+(k-.5)*.33*dive
          const y=1+off*(.064+.098*surge)+(c.p-.5)*(.13+surge*.14)-age*.046-.035*dive
          const fade=smooth(0,.16,age)*(1-smooth(.77,1,age))
          const opacity=(off===0?.88:.69)*fade*amount
          const l=.156+.399*surge+.317*c.q+.08*off
          const r=expansion*(.62+c.p*.64)
          puff(c,x,y,r*1.19,r*(.62+.24*c.v),1.2*(c.r-.5)+(age+dive*.45)*(c.v-.5)*2,opacity,l,age*.78+dive*1.06)
        }
      }
      prepare(plumes,t,aspect,ends,floor,punch,weight,amount,dive)
      gl.bindBuffer(gl.ARRAY_BUFFER,puffBuffer)
      gl.bufferData(gl.ARRAY_BUFFER,verts.subarray(0,count),gl.DYNAMIC_DRAW)
      gl.enableVertexAttribArray(data);gl.enableVertexAttribArray(style)
      gl.vertexAttribPointer(data,4,gl.FLOAT,false,32,0);gl.vertexAttribPointer(style,4,gl.FLOAT,false,32,16)
      gl.drawArrays(gl.TRIANGLES,0,count/8)
      gl.disableVertexAttribArray(data);gl.disableVertexAttribArray(style)
    }
    live=true
    pool.classList.add('gpu')
  }
  let quality=1, previous=0, slow=0
  function sizeCanvas(){
    const px=quality*Math.min(devicePixelRatio,1350/(aspect*viewHeight),1350/(viewHeight*1.54))
    const width=Math.round(aspect*viewHeight*px)
    const height=Math.round(viewHeight*px*1.54)
    if(width>0&&height>0&&(canvas.width!==width||canvas.height!==height)){
      canvas.width=width
      canvas.height=height
      gl.viewport(0,0,width,height)
    }
  }
  let clock=0
  function paint(dt=0){
    const s=reduced.matches?0:position()
    const tall=aspect<1
    const lift=liftAt(s)
    const base=(tall?.42:.415)-lift*(tall?.12:.095)
    const pose=roadster.pose(clock,dt,lift,car,base)
    if(live)render(s,clock,lift,pose)
  }
  function frame(now){
    if(live && previous && quality>.5){
      slow=Math.max(0,slow+(now-previous>36?1:-.55))
      if(slow>9){
        quality=Math.max(.5,quality*.74)
        slow=0
        sizeCanvas()
      }
    }
    const dt=previous?Math.min(.1,(now-previous)/1000):0
    previous=now
    clock+=dt
    paint(dt)
    raf=requestAnimationFrame(frame)
  }
  function update(){
    cancelAnimationFrame(raf)
    previous=0
    const moving=active&&!reduced.matches&&!document.hidden
    if(moving)raf=requestAnimationFrame(frame)
    else if(active||position()>1.51)paint()
    const jets=one('.jets')
    if(!moving||live)jets.pauseAnimations()
    else jets.unpauseAnimations()
  }
  new IntersectionObserver(([entry])=>{
    active=entry.isIntersecting && entry.intersectionRatio>.001
    update()
  },{root:spot,threshold:[0,.001]}).observe(one('.origin'))
  const resize=new ResizeObserver(()=>{
    if(!spot.clientHeight)return
    viewHeight=spot.clientHeight
    aspect=spot.clientWidth/viewHeight
    car=vehicle.clientWidth/viewHeight
    if(gl)sizeCanvas()
    paint()
  })
  resize.observe(spot)
  resize.observe(vehicle)
  vehicle.addEventListener('modelchange',update)
  if(gl){
    atlas.onload=()=>{
      try{setup();update()}catch(e){console.error(e)}
    }
    atlas.onerror=()=>{
      atlas.onerror=null
      atlas.src='/roadster-racing/assets/vapor.webp'
    }
    atlas.src='/roadster-racing/assets/vapor.avif'
    canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();live=false;pool.classList.remove('gpu');update()})
    canvas.addEventListener('webglcontextrestored',()=>{setup();update()})
  }
  document.addEventListener('visibilitychange',update)
  reduced.addEventListener('change',update)
  update()
}
