const clamp=v=>Math.min(1,Math.max(0,v))
const mix=(a,b,v)=>a+(b-a)*v
const smooth=(lo,hi,v)=>{const x=clamp((v-lo)/(hi-lo));return x*x*(3-2*x)}

const matches={
  wide:[[[.510,.641],[.723,.652]],[[.372,.505],[.541,.533]],[[.318,.373],[.548,.422]]],
  square:[[[.510,.583],[.754,.581]],[[.354,.501],[.546,.524]],[[.297,.417],[.553,.449]]],
}
const pans={wide:[[.5,.5],[.5,.5],[.5,.5]],square:[[.34,.6],[.45,.45],[.4,.47]]}
const cuts=[[1.55,1.95],[2.45,2.85]]
const landing=[3.3,3.85]
const captions=[[1.2,1.42,1.5,1.62],[1.9,2.05,2.4,2.52],[2.8,2.95,3.22,3.34]]
export const reelStops=[1.48,2.2,3.08]

export function stillsReel({reduced}){
  const shots=[...document.querySelectorAll('.shot')].map(el=>({el,img:el.querySelector('img'),text:el.querySelector('figcaption')}))
  const veil=document.querySelector('.veil')
  const square=matchMedia('(max-aspect-ratio: 3/2)')
  let w=1,h=1,sizes=[],points,pan
  let target=0,u=0,raf=0,last=0
  function rest(i,at){
    const [iw,ih]=sizes[i]
    const from=i?cuts[i-1][1]:1.3
    const to=i<2?cuts[i][0]:landing[0]
    const p=clamp((at-from)/(to-from))
    const k=(i?1:1.1-.1*smooth(0,1.3,at))+.05*p
    const cx=mix(...pan[i],p*p*(3-2*p))
    return {k,x:w/2-cx*iw*k,y:(h-ih*k)/2}
  }
  function pair(i,{k,x,y}){
    const [iw,ih]=sizes[i]
    const [a,b]=points[i].map(([px,py])=>[x+px*iw*k,y+py*ih*k])
    return {x:(a[0]+b[0])/2,y:(a[1]+b[1])/2,d:Math.hypot(b[0]-a[0],b[1]-a[1])}
  }
  function onto(i,goal){
    const base=pair(i,{k:1,x:0,y:0})
    const k=Math.max(1,goal.d/base.d)
    return {k,x:goal.x-base.x*k,y:goal.y-base.y*k}
  }
  function place(i,{k,x,y},opacity,caption){
    const {el,img,text}=shots[i]
    const [iw,ih]=sizes[i]
    el.style.visibility=opacity>0?'visible':'hidden'
    if(!opacity)return
    x=Math.min(0,Math.max(w-iw*k,x))
    y=Math.min(0,Math.max(h-ih*k,y))
    img.style.transform='translate3d('+x+'px,'+y+'px,0) scale('+k+')'
    img.style.opacity=opacity
    text.style.opacity=caption
    text.style.transform='translate3d(0,'+(1-caption)*12+'px,0)'
  }
  function draw(){
    const poses=[0,1,2].map(i=>rest(i,u)),alpha=[1,0,0]
    cuts.forEach(([from,to],i)=>{
      const v=clamp((u-from)/(to-from))
      if(v===1)alpha[i]=0
      if(v>0)alpha[i+1]=smooth(.3,.7,v)
      if(v===0||v===1)return
      const e=smooth(0,1,v)
      const a=pair(i,rest(i,from)),b=pair(i+1,rest(i+1,to))
      const goal={x:mix(a.x,b.x,e),y:mix(a.y,b.y,e),d:mix(a.d,b.d,e)+Math.sin(Math.PI*v)*sizes[i][0]*.055}
      poses[i]=onto(i,goal)
      poses[i+1]=onto(i+1,goal)
    })
    const fall=clamp((u-landing[0])/(landing[1]-landing[0]))
    if(fall>0){
      const a=pair(2,rest(2,landing[0])),e=fall*fall
      poses[2]=onto(2,{x:mix(a.x,w*.5,e),y:mix(a.y,h*.72,e),d:a.d*(1+.5*e)})
      alpha[2]=1-smooth(.2,.62,fall)
    }
    poses.forEach((pose,i)=>{
      const [a,b,c,d]=captions[i]
      place(i,pose,alpha[i],smooth(a,b,u)*(1-smooth(c,d,u)))
    })
    veil.style.opacity=1-smooth(.5,1,fall)
  }
  function tick(now){
    const dt=Math.min(80,now-last)
    last=now
    u=mix(u,target,1-Math.exp(-dt/50))
    if(Math.abs(target-u)<.0004)u=target
    draw()
    raf=u===target?0:requestAnimationFrame(tick)
  }
  let warmed=0
  function prepare(position){
    if(reduced.matches)return
    while(warmed<shots.length && (!warmed || position>cuts[warmed-1][0]-1.5)){
      const {el,img}=shots[warmed++]
      el.removeAttribute('data-cold')
      img.loading='eager'
      img.decode().catch(()=>{})
    }
  }
  function setPosition(next){
    if(reduced.matches)return
    target=Math.min(4.9,Math.max(0,next))
    if(raf || target===u)return
    if((target===0&&u===0)||(u>landing[1]&&target>landing[1])){
      u=target
      draw()
      return
    }
    last=performance.now()-10
    raf=requestAnimationFrame(tick)
  }
  function resize(width,height){
    if(reduced.matches){
      cancelAnimationFrame(raf)
      raf=0
      for(const {el,img,text} of shots)for(const node of [el,img,text])node.removeAttribute('style')
      return
    }
    w=width
    h=height
    const mode=square.matches?'square':'wide'
    const ratio=square.matches?1:16/9
    points=matches[mode]
    pan=pans[mode]
    const iw=Math.max(w,h*ratio)
    sizes=shots.map(()=>[iw,iw/ratio])
    for(const {img} of shots){
      img.style.width=iw+'px'
      img.style.height=iw/ratio+'px'
    }
    draw()
  }
  return {prepare,setPosition,resize}
}
