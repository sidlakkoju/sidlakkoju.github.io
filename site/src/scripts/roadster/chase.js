const driving = [
  [24,0,3],[22.4,0,2],[20.6,0,2],[18.7,0,2],[16.8,0,1],[15,0,2],
  [13.2,0,2],[11.5,0,3],[10,0,5],[8.6,0,9],[7.4,0,13],[6.2,0,20],
  [5.2,0,29],[2.4,0,40],[0.6,0,52],[-0.5,0,64],[-1.9,0,75],[-3.6,0,83],
  [-5.1,0,89],[-5.5,0,93],[-5.7,0,95],[-5.7,0,96],[-5.4,0,96],[-3.9,0,96],
  [-1.4,0,96],[0.5,0,96],[3.6,0,96],[6,0,97],[7.2,0,97],[8.2,0,97],
  [9,0,97],[9.6,0,97],[10.1,0,97],[10.4,0,98],[10.5,0,98],[10.6,0,99],
  [10.5,0,99],[10.3,0,99],[10,0,100],[9.5,0,99],[9,0,99],[8.2,0,99],
  [7.3,0,99],[6.2,0,100],[4.3,0,100],[0.7,0,100],[-1.8,0,100],[-5.4,0,100],
  [-6.7,0,100],[-7.8,0,100],[-8.7,0,100],[-9.4,0,100],[-10,0,100],[-10.4,0,100],
  [-10.6,0,100],[-10.7,0,100],[-10.6,0,99],[-10.4,0,98],[-10.1,0,96],[-9.6,0,91],
  [-9.1,1,83],[-8.5,2,71],[-7.8,4,57],[-7.1,7,41],[-6.4,11,27],[-5.8,17,16],
  [-5.2,23,8],[-3.8,30,4],[-2.6,36,2],[-1.9,43,0],[-1.5,48,0],[-1.3,53,0],
  [-1.3,58,0],[-1.5,61,0],[-2.1,63,0],[-3,65,0],[-4.4,65,0],[-5.5,65,0],
  [-6.1,65,0],[-6.9,64,0],[-7.6,62,0],[-8.4,61,0],[-9.2,59,0],[-9.9,57,0],
  [-10.7,55,0],[-11.4,53,0],[-12.2,51,0],[-12.9,49,0],[-13.6,46,0],[-14.3,44,0],
  [-15.1,42,0],[-15.9,40,0],[-16.7,38,0],[-17.5,36,0],[-18.4,35,0],[-19.3,33,0],
  [-20.2,31,0],[-21.1,28,0],[-21.9,25,0],[-22.8,21,0],[-23.5,18,0],[-24.3,15,0],
  [-25,12,0],[-25.8,10,0],[-26.6,8,0],[-27.5,7,0],[-28.4,6,0],[-29.4,5,0],
  [-30.5,4,0],[-31.6,3,0],[-32.6,2,0],[-33.6,1,0],[-34.5,1,0],[-35.2,0,0],
  [-35.8,0,0],[-36.2,0,1],[-36.5,0,1],[-36.6,0,2],[-36.7,0,5],[-36.6,0,8],
  [-36.5,0,12],[-36.3,0,18],[-36.1,0,24],[-35.9,0,30],[-35.6,0,36],[-35.4,0,41],
  [-35.2,0,45],[-35.1,0,47],[-34.9,0,49],[-34.8,0,50],[-34.6,0,51],[-34.5,0,52],
  [-34.4,0,53],[-34.3,0,54],[-34.2,0,55],[-34.1,0,55],[-34,0,53],[-33.9,0,49],
  [-33.8,0,43],[-33.7,0,34],[-33.6,0,25],[-33.5,0,18],[-33.4,0,14],[-33.3,0,12],
  [-33.1,0,14],[-33,0,19],[-32.9,0,25],[-32.7,0,32],[-32.5,0,38],[-32.3,0,42],
  [-31.8,0,45],[-31.2,0,46],[-30.3,0,46],[-29,0,45],[-27.4,0,45],[-25.5,0,44],
  [-23.2,0,45],[-20.7,0,48],[-18.1,0,53],[-15.4,0,60],[-12.7,0,68],[-10.1,0,77],
  [-7.5,0,85],[-4.6,0,91],[0.5,0,95],[5.1,0,98],[6.5,0,99],[7.4,0,100],
  [8,0,100],[8.4,0,100],[8.6,0,100],[8.7,0,100],[8.8,0,100],[8.8,0,100],
  [8.7,0,100],[8.7,0,100],[8.6,0,100],[8.5,0,100],[8.4,0,100],[8.3,0,100]
]
export function controllerScene({one, reduced, spot}){
  const film=one('.display video')
  const laptop=one('.laptop')
  const notch=one('.notch')
  const phone=one('.handset')
  const finish=one('.finish')
  const text=one('.angle-value')
  const indicator=one('.angle-dot')
  const brake=one('.brake-bar'),gas=one('.gas-bar')
  const brakeText=one('.brake-value'),gasText=one('.gas-value'),gasLabel=one('.gas-label')
  const poster=film.poster
  const limit=v=>Math.min(1,Math.max(0,v))
  const mix=(a,b,v)=>a+(b-a)*v
  function smooth(lo,hi,t){
    const v=limit((t-lo)/(hi-lo))
    return v*v*(3-2*v)
  }
  let target=-.455,t=-.455,frame=0,raf=0,started=false,last=0
  let strip
  let w,h,spread,full,phoneWidth,finalWidth,restWidth,stack
  function showStrip(){
    if(strip || reduced.matches)return
    strip=new Image()
    strip.alt=''
    strip.className='sequence'
    strip.onload=()=>{film.style.visibility='hidden'}
    strip.src='/roadster-racing/assets/sequence.webp'
    film.parentNode.append(strip)
    seek()
  }
  function seek(){
    if(strip){
      const f=Math.round(frame*35/(driving.length-1))
      strip.style.transform='translate('+(-100*(f%6)/6)+'%,'+(-100*Math.floor(f/6)/6)+'%)'
      return
    }
    if(film.readyState<1 || film.seeking || film.error)return
    const next=(frame+.1)/30
    if(Math.abs(film.currentTime-next)>.01)film.currentTime=next
  }
  film.addEventListener('error',showStrip)
  film.addEventListener('loadedmetadata',seek)
  film.addEventListener('seeked',seek)
  async function prepare(){
    if(started||reduced.matches)return
    started=true
    if(!film.canPlayType('video/mp4; codecs="avc1.640032"'))return showStrip()
    const src=film.dataset.src
    film.preload='auto'
    try{
      const response=await fetch(src)
      if(!response.ok)throw new Error('Missing chase film')
      film.src=URL.createObjectURL(await response.blob())
    }catch{
      film.src=src
    }
    film.load()
  }
  function controls(tilt,b,g){
    const angle=tilt*Math.PI/90
    indicator.setAttribute('cx',437+65*Math.sin(angle))
    indicator.setAttribute('cy',54-34*Math.cos(angle))
    text.textContent=(tilt<0?'−':'+')+Math.abs(tilt).toFixed(1)+'°'
    brakeText.textContent=Math.round(b)+'%'
    gasText.textContent=Math.round(g)+'%'
    gasText.setAttribute('fill',g>75?'#1a1206':'white')
    gasLabel.setAttribute('fill',g>10?'#1a1206':'white')
    brake.setAttribute('y',b<.5?388:362-b*2.61)
    gas.setAttribute('y',g<.5?388:362-g*2.61)
  }
  function draw(){
    const reveal=smooth(.035,.48,t)
    const bring=smooth(.245,.495,t)
    const settle=smooth(.82,.99,t)
    const caption=smooth(.86,.976,t)
    const first=mix(full,restWidth,reveal)
    const width=mix(first,finalWidth,settle)
    const cy=mix(.5,mix(.303+.072*spread,.265+.055*spread,settle),reveal)
    const shift=mix(.137,.124,settle)*spread
    const cx=-h*shift*smooth(.15,.5,t)+full*.039*stack*(1-smooth(-.455,-.12,t))
    const x=h*mix(.342,.294,settle)*spread
    const y=h*mix(1.4,mix(.74-.095*spread-.116*stack,.606-.038*spread-.048*stack,settle),bring)
    const time=t<.28 ? .28*(t+.455)/.735 : t
    const filmT=reduced.matches ? .71 : limit(time/.982)
    const pos=filmT*(driving.length-1)
    const i=Math.floor(pos)
    const [angle,b,g]=driving[i].map((a,n)=>mix(a,driving[Math.min(i+1,driving.length-1)][n],pos-i))
    frame=Math.round(pos)
    seek()
    laptop.style.transform='translate3d('+cx+'px,'+cy*h+'px,0) scale('+width/full+')'
    notch.style.opacity=smooth(.15,.245,t)
    const scale=1.23-.23*bring-.1*settle
    const tilt=angle*bring
    phone.style.transform='translate3d('+x+'px,'+y+'px,0) perspective('+(phoneWidth*3.6)+'px) rotateZ('+tilt+'deg) rotateX('+(28*(1-bring)+2)+'deg) rotateY('+tilt*.12+'deg) scale('+scale+')'
    controls(tilt,b,g)
    finish.style.transform='translateY('+((1-caption)*65)+'%)'
    finish.style.opacity=caption
    finish.inert=caption<.5
  }
  function tick(now){
    const dt=Math.min(80,now-last)
    last=now
    t=mix(t,target,1-Math.exp(-dt/50))
    if(Math.abs(target-t)<.00015)t=target
    draw()
    raf=t===target?0:requestAnimationFrame(tick)
  }
  function setProgress(p){
    target=reduced.matches ? 1 : Math.max(-.455,Math.min(1,p))
    if(reduced.matches||p<-.455){
      if(target!==t || raf){
        cancelAnimationFrame(raf)
        raf=0
        t=target
        draw()
      }
    }else if(!raf && t!==target){
      last=performance.now()-10
      raf=requestAnimationFrame(tick)
    }
  }
  function resize(){
    w=spot.clientWidth
    h=spot.clientHeight
    spread=smooth(1.05,1.62,w/h)
    stack=1-smooth(.47,.97,w/h)
    full=Math.max(w,h*1600/1036)*1.032
    laptop.style.width=full+'px'
    phoneWidth=Math.min(w*.77,h*(.492+.117*spread))
    phone.style.width=phoneWidth+'px'
    restWidth=Math.min(w*.78,h*(.735+.213*spread))
    finalWidth=Math.min(w*.78,h*((h<530?.63:.675)+.129*spread))
    film.poster=reduced.matches?film.dataset.apex:poster
    draw()
  }
  return {prepare,setProgress,resize}
}
