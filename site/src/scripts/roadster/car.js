import { unpackMesh } from './mesh.js'

export function createCar({one, reduced, position}) {
  const canvas=one('.model')
  const image=one('.silver')
  if(image.naturalWidth)image.style.removeProperty('background-image')
  const vehicle=one('.craft')
  const gl=canvas.getContext('webgl2',{
    alpha:true, antialias:true, premultipliedAlpha:true, powerPreference:'low-power'
  })
  const vertex=`#version 300 es
  precision highp float;
  in vec3 position, normal;
  in vec4 info;
  uniform mat3 view;
  uniform vec2 spin, droop;
  out vec3 P, N, base;
  out float ao;
  flat out int surface;
  flat out int part;
  void main(){
    P=position*.0001;
    N=normal;
    base=P;
    surface=int(info.x);
    part=int(info.y);
    ao=info.z/255.;
    if(part>0){
      bool front=part==2 || part==4;
      vec2 hub=front?vec2(1.3418,.3425):vec2(-1.4832,.3670);
      if(part<3){
        float a=front?spin.y:spin.x;
        mat2 rotation=mat2(cos(a),sin(a),-sin(a),cos(a));
        P.xy=rotation*(P.xy-hub)+hub;
        N.xy=rotation*N.xy;
      }
      P.y-=front?droop.y:droop.x;
    }
    vec3 cam=view*(P-vec3(.05458,.59668,0.));
    N=view*N;
    gl_Position=vec4(cam.xy*2./(4.78*vec2(1.12,.50)),-cam.z*.25,1.);
  }`
  const fragment=`#version 300 es
  precision highp float;
  in vec3 P, N, base;
  in float ao;
  flat in int surface;
  flat in int part;
  uniform sampler2D studio;
  uniform mat3 view;
  uniform float throttle;
  out vec4 pixel;
  float outlet(vec3 tip){
    vec3 d=view*(P-tip);
    float h=-d.y;
    if(d.z>0. || h<-.008 || h>.38)return 0.;
    float x=d.x-h*view[0].y;
    float width=.021+.11*max(0.,h);
    return exp(-x*x/(width*width))*smoothstep(-.008,.013,h);
  }
  float peak(float x){return exp(-x*x);}
  float sat(float x){return clamp(x,0.,1.);}
  void main(){
    vec3 n=normalize(N);
    vec3 r=reflect(vec3(0.,0.,-1.),n);
    vec3 side=transpose(view)*n;
    float edge=pow(1.-sat(n.z),3.);
    float top=smoothstep(-.23,.92,n.y);
    float strip=peak((r.y+.12*r.x-.39)*5.4);
    float key=peak((r.y-.09*r.x-.81)*6.);
    float reflectors=.2*strip+.19*key;
    float lip=peak((r.y+.31-.09*r.x)*9.);
    float spec=.17*lip+reflectors+.35*edge;
    float keyLight=sat(dot(n,normalize(vec3(-.65,1.,.60))));
    float bounce=throttle*(peak((P.x+.0- .90)*5.)+peak((P.x+1.947)*5.))*peak((P.y-.14)*9.);
    vec3 cool=vec3(.69,.84,1.);
    vec3 col;
    if(surface==1 || surface==2 || surface==3){
      vec2 uv=vec2(.5)+vec2(1.,-3.)*(base.xy-vec2(.05458,.59668))/4.78;
      vec4 tex=texture(studio,uv);
      float mask=smoothstep(.12,.5,side.z)*smoothstep(.08,.55,P.z)*tex.a;
      if(surface==1){
        vec3 alloy=vec3(.955,.968,1.);
        float light=.39+.24*top+.11*keyLight+.16*strip+.12*key+.07*lip+.15*edge;
        vec3 lit=alloy*light;
        vec3 baked=clamp(tex.rgb,vec3(.22),vec3(.978));
        col=mix(lit,baked,.82*mask);
        col+=alloy*(.046*strip-.022+.015*keyLight);
      }else if(surface==2){
        vec3 tint=vec3(.074,.081,.098)+vec3(.057*top+.032*strip+.042*edge);
        col=mix(tint,clamp(tex.rgb,vec3(.025),vec3(.182)),.72*mask);
        col+=vec3(.7,.8,.91)*(.024*key+.015*lip);
      }else{
        vec3 weave=vec3(.090,.095,.104)+.102*keyLight+.074*spec;
        col=mix(weave,clamp(tex.rgb,vec3(.035),vec3(.32)),.66*mask);
      }
    }else if(surface==4){
      col=vec3(.255,.265,.28)+.17*keyLight+spec;
    }else if(surface==5){
      col=vec3(1.,.091,.057)+vec3(.4,.13,.15)*keyLight;
    }else if(surface==6){
      col=vec3(.82,.90,1.);
    }else if(surface==7){
      col=vec3(.33,.34,.36)+spec+.21*keyLight+.23*top;
    }else if(surface==8){
      col=vec3(.56,.58,.605)+.18*keyLight+.13*top+.08*strip+.085*edge;
    }else if(surface==9){
      col=vec3(.066,.07,.078)+.067*keyLight+.022*top-.029*edge;
    }else if(surface==10){
      col=vec3(.42,.025,.014)+vec3(.4,.078,.057)*keyLight+.09*strip;
    }else if(surface==11){
      col=vec3(.91);
    }else if(surface==12){
      float dist=length(base.xy-(part==2?vec2(1.3418,.3425):vec2(-1.4832,.367)));
      col=vec3(.30,.30,.29)+.14*keyLight+.16*reflectors+.04*cos(630.*dist);
    }else if(surface==13){
      col=vec3(.115,.12,.13)+.154*keyLight+.62*spec;
    }else if(surface==14){
      col=vec3(.041,.044,.056)+.051*keyLight+.31*spec;
    }else if(surface==15){
      col=vec3(.57,.39,.195)+.33*spec+.18*keyLight;
    }else{
      col=vec3(.045,.047,.056)+.076*keyLight+.035*top;
    }
    if(part>0 && part<3 && base.z>.91 && (surface==8 || surface==7 || surface==13 || surface==14)){
      vec2 uv=vec2(.5)+vec2(1.,-3.)*(base.xy-vec2(.05458,.59668))/4.78;
      vec3 hub=texture(studio,uv).rgb;
      col=mix(col,hub,.66);
    }
    if(part!=0){
      col*=mix(.18,1.,smoothstep(.64,.877,P.z));
      col*=1.-.45*smoothstep(.565,.735,P.y);
    }
    col*=.45+.55*sqrt(ao);
    col+=cool*bounce*(surface==4?.18:.119);
    if(P.y<.225){
      float gas=outlet(vec3(-1.9473,.1988,.7456))+outlet(vec3(.9015,.1643,.9664));
      col=mix(col,vec3(.86,.935,1.),min(1.,gas*throttle));
    }
    pixel=vec4(clamp(col,0.,1.),1.);
  }`

  let draw=null
  function build(bytes){
    const program=gl.createProgram()
    for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
      const shader=gl.createShader(type)
      gl.shaderSource(shader,src)
      gl.compileShader(shader)
      gl.attachShader(program,shader)
      gl.deleteShader(shader)
    }
    gl.linkProgram(program)
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
    gl.useProgram(program)
    const [vertexCount,indexCount]=new Uint32Array(bytes,0,2)
    const indexType=vertexCount<65536?gl.UNSIGNED_SHORT:gl.UNSIGNED_INT
    const put=(target,start,size)=>{
      gl.bindBuffer(target,gl.createBuffer())
      gl.bufferData(target,new Uint8Array(bytes,start,size),gl.STATIC_DRAW)
    }
    put(gl.ARRAY_BUFFER,8,16*vertexCount)
    put(gl.ELEMENT_ARRAY_BUFFER,8+16*vertexCount)
    function attr(name,num,type,offset,normalized=false){
      const a=gl.getAttribLocation(program,name)
      gl.enableVertexAttribArray(a)
      gl.vertexAttribPointer(a,num,type,normalized,16,offset)
    }
    attr('position',3,gl.SHORT,0)
    attr('normal',3,gl.SHORT,6,true)
    attr('info',4,gl.UNSIGNED_BYTE,12)
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE)
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image)
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
    gl.enable(gl.DEPTH_TEST)
    gl.enable(gl.CULL_FACE)
    gl.clearColor(0,0,0,0)
    const loc=name=>gl.getUniformLocation(program,name)
    const view=loc('view'), spin=loc('spin'), travel=loc('droop'),power=loc('throttle')
    return (matrix,angle,compression,pitch,thrust)=>{
      gl.viewport(0,0,canvas.width,canvas.height)
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
      gl.uniformMatrix3fv(view,false,matrix)
      gl.uniform2f(spin,angle,angle*1.071)
      gl.uniform2f(travel,compression-pitch,compression+pitch)
      gl.uniform1f(power,thrust)
      gl.drawElements(gl.TRIANGLES,indexCount,indexType,0)
    }
  }
  function refresh(){vehicle.dispatchEvent(new Event('modelchange'))}
  async function load(){
    try{
      const file=import.meta.env.DEV?'roadster.mesh.gz':'roadster.delta.gz'
      const response=await fetch('/roadster-racing/assets/'+file)
      if(!response.ok)throw Error('No mesh')
      const raw=response.headers.get('content-encoding')==='gzip'
        ?response.body:response.body.pipeThrough(new DecompressionStream('gzip'))
      const data=await new Response(raw).arrayBuffer()
      const bytes=import.meta.env.DEV?data:unpackMesh(data)
      await image.decode()
      if(image.naturalWidth>gl.getParameter(gl.MAX_TEXTURE_SIZE))throw Error('Texture too large')
      draw=build(bytes)
      if(gl.getError()!==gl.NO_ERROR)throw Error('Mesh upload failed')
    }catch(error){
      console.warn('Using Blender side profile.',error)
      draw=null
    }
    refresh()
  }
  if(gl){
    new ResizeObserver(([{contentRect:r}])=>{
      if(!r.width)return
      const w=Math.min(3500,Math.round(r.width*1.12*Math.max(1.2,devicePixelRatio)))
      if(canvas.width!==w){
        canvas.width=w
        canvas.height=Math.round(w*.50/1.12)
        refresh()
      }
    }).observe(vehicle)
    canvas.addEventListener('webglcontextlost',event=>{
      event.preventDefault()
      draw=null
      refresh()
    })
    canvas.addEventListener('webglcontextrestored',load)
    load()
  }
  function spring(k,drag){
    let value=0,speed=0
    return (target,dt)=>{
      const steps=Math.ceil(dt*120)
      for(let i=0;i<steps;i++){
        speed+=(k*(target-value)-drag*speed)*dt/steps
        value+=speed*dt/steps
      }
      return value
    }
  }
  const swivel=spring(39,10),bank=spring(42,11),liftSpring=spring(70,10)
  let pointerX=0,pointerY=0,angle=0
  const stage=one('.stage')
  stage.addEventListener('pointermove',e=>{
    if(e.pointerType!=='mouse'||(!e.movementX&&!e.movementY)||e.target.closest('button,a'))return
    const rect=stage.getBoundingClientRect()
    pointerX=2*(e.clientX-rect.left)/rect.width-1
    pointerY=2*(e.clientY-rect.top)/rect.height-1
  })
  stage.addEventListener('pointerleave',()=>{pointerX=pointerY=0})
  const matrix=new Float32Array(9)
  const near=new Float32Array(4),far=new Float32Array(4)
  const state={near,far,thrust:0,pitch:0}
  const deg=Math.PI/180
  const {sin,cos}=Math
  function pose(t,dt,lift,car,base){
    const mode3d=draw
    const motion=reduced.matches?0:1
    const res=reduced.matches ? 0 : liftSpring(lift,dt)-lift
    const kick=Math.max(-.56,Math.min(.56,-res))
    const wave=sin(1.72*t+.8)+.37*sin(2.87*t-.75)
    const x=motion*(.0043*sin(t*.81)+.0027*sin(t*1.29))
    const y=motion*(.011*wave+.0022*sin(3.91*t)+.014*kick)
    const pitch=deg*(.42+motion*(.91*sin(t*1.47-.42)+.40*sin(t*2.7)-.23*sin(t*.85)+kick*3.2))
    const turn=swivel(6.3*pointerX+5.6*lift,dt)
    const banked=bank(1.7*pointerY,dt)
    const yaw=mode3d?deg*Math.max(-17,Math.min(17,motion*(turn+3.48*sin(.79*t-.58)+1.07*sin(1.15*t)))):0
    const roll=mode3d?deg*Math.max(-.5,Math.min(3.4,motion*(banked+.7*sin(1.4*t+.82)+1.39))):0
    const thrust=1+motion*(.079*wave+.33*kick)
    const c=cos(yaw),s=sin(yaw),u=cos(roll),v=sin(roll),a=cos(pitch),b=sin(pitch)
    matrix[0]=a*c;matrix[1]=b*c;matrix[2]=s
    matrix[3]=-a*s*v-b*u;matrix[4]=-b*s*v+a*u;matrix[5]=c*v
    matrix[6]=-a*s*u+b*v;matrix[7]=-b*s*u-a*v;matrix[8]=c*u
    const shift='translate3d('+(100*x)+'%,'+(300*y)+'%,0)'
    if(mode3d){
      if(!reduced.matches)angle-=dt*6*Math.PI/30
      if(position()<1.11)draw(matrix,angle,.013+motion*(.006*wave+.014*kick),.005*motion*sin(1.8*t-.4),thrust)
      vehicle.style.transform=shift
    }else{
      vehicle.style.transform=shift+' rotate('+(-pitch)+'rad)'
    }
    if(vehicle.classList.contains('live')!==!!mode3d)vehicle.classList.toggle('live',!!mode3d)
    const project=(out,i,h,j,z)=>{
      const dx=h-.05458,dy=j-.59668
      out[i]=car*(x+(matrix[0]*dx+matrix[3]*dy+matrix[6]*z)/4.78)
      out[i+1]=base+car*(y-(matrix[1]*dx+matrix[4]*dy+matrix[7]*z)/4.78)
    }
    for(let side=1;side>=-1;side-=2){
      const out=side===1?near:far
      project(out,0,-1.9473,.1988,.7456*side)
      project(out,2,.9015,.1643,.9664*side)
    }
    state.thrust=thrust
    state.pitch=pitch
    return state
  }
  return {pose}
}
