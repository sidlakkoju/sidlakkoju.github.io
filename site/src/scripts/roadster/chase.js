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
const duet = {
  one:[
    [8.3,0,100],[8.2,0,100],[8.1,0,100],[8,0,100],[7.9,0,100],[7.8,0,100],[7.7,0,100],[7.6,0,100],
    [7.6,0,100],[7.5,0,100],[7.4,0,100],[7.4,0,100],[7.3,0,100],[7.2,0,100],[7.1,0,100],[7,0,100],
    [6.8,0,100],[6.7,0,100],[6.4,0,100],[6.2,0,100],[5.9,0,100],[5.6,0,100],[5.2,0,100],[4.2,0,100],
    [3,0,100],[2,0,100],[1.1,0,100],[0.5,0,100],[0.1,0,100],[-0.3,0,100],[-0.6,0,100],[-0.8,0,100],
    [-1,0,100],[-1,0,100],[-0.9,0,100],[-0.7,0,100],[-0.4,0,100],[-0.1,0,100],[0.2,0,100],[0.6,0,100],
    [1.3,0,100],[2.1,0,100],[3,0,100],[4,0,100],[5.1,0,100],[5.4,0,100],[5.7,0,100],[5.9,0,100],
    [6.1,0,100],[6.2,0,100],[6.3,0,100],[6.3,0,100],[6.2,0,100],[6.1,0,100],[5.9,0,100],[5.6,0,100],
    [5.2,0,100],[3.9,0,100],[2.4,0,100],[1.1,0,100],[0.1,0,100],[-0.8,0,100],[-2.1,0,100],[-3.6,0,100],
    [-5.1,0,100],[-5.5,0,100],[-5.8,0,100],[-6,0,100],[-6.1,0,100],[-6.2,0,100],[-6.1,0,100],[-5.9,0,100],
    [-5.7,0,100],[-5.5,0,100],[-5.2,0,100],[-4.6,0,100],[-3.8,0,100],[-3.1,0,100],[-2.5,0,100],[-2.1,0,100],
    [-1.8,0,100],[-1.6,0,100],[-1.4,0,100],[-1.4,0,100],[-1.4,0,100],[-1.6,0,100],[-1.8,0,100],[-2.2,0,100],
    [-2.9,0,100],[-3.9,0,100],[-5.2,0,100],[-5.7,0,100],[-6.4,0,100],[-7.1,0,100],[-7.9,0,99],[-8.7,0,99],
    [-9.5,0,97],[-10.3,0,95],[-11,0,93],[-11.5,0,90],[-11.9,0,87],[-12.1,0,86],[-12,0,86],[-11.8,0,87],
    [-11.3,0,90],[-10.6,0,92],[-9.6,0,95],[-8.5,0,97],[-7.3,0,98],[-5.8,0,99],[-2.4,0,100],[0.6,0,100],
    [4.6,0,100],[6.4,0,100],[7.6,0,100],[8.7,0,99],[9.7,0,99],[10.6,0,98],[11.4,0,97],[12.1,0,95],
    [12.8,0,93],[13.5,0,90],[14,0,87],[14.5,0,85],[14.8,0,82]
  ],
  two:[
    [6.9,0,100,0],[7.3,0,100,0],[7.5,0,100,0],[7.7,0,100,0],[7.7,0,100,0],[7.8,0,100,0],[7.7,0,100,0],[7.6,0,100,0],
    [7.5,0,100,0],[7.4,0,99,0],[7.2,0,98,1],[7.1,0,96,1],[6.9,0,93,1],[6.8,0,88,1],[6.6,0,83,1],[6.5,0,78,0],
    [6.4,0,74,0],[6.3,0,72,0],[6.2,0,72,0],[6,0,74,0],[5.9,0,77,0],[5.7,0,81,0],[5.6,0,85,0],[5.4,0,89,0],
    [5.3,0,92,0],[5.1,0,94,0],[4.7,0,94,0],[4.2,0,93,0],[3.8,0,90,0],[3.4,0,84,0],[3,0,78,0],[2.7,0,73,0],
    [2.5,0,69,0],[2.3,0,68,0],[2.2,0,70,0],[2.2,0,73,0],[2.2,0,77,0],[2.4,0,80,0],[2.7,0,81,0],[3.2,0,79,0],
    [3.8,0,74,0],[4.7,0,67,1],[5.3,0,59,0],[5.6,0,54,0],[6,0,52,0],[6.3,0,54,0],[6.7,0,57,0],[7.1,0,63,0],
    [7.4,0,69,0],[7.7,0,75,0],[8,0,79,0],[8.3,0,83,0],[8.5,0,84,0],[8.7,0,81,0],[8.8,0,76,0],[8.8,0,69,1],
    [8.8,0,61,0],[8.8,0,54,0],[8.6,0,50,0],[8.4,0,50,0],[8.2,0,52,0],[7.9,0,56,0],[7.6,0,60,0],[7.2,0,65,0],
    [6.7,0,69,0],[6.3,0,73,0],[5.8,0,77,0],[5.2,0,80,0],[3.8,0,83,0],[2.3,0,85,0],[1.2,0,87,0],[0.3,0,88,0],
    [-0.3,0,89,0],[-1,0,89,0],[-1.8,0,88,0],[-2.6,0,87,0],[-3.5,0,83,0],[-4.3,0,77,0],[-5,0,70,0],[-5.3,0,61,0],
    [-5.4,0,52,0],[-5.6,0,45,0],[-5.7,0,40,0],[-5.9,0,38,0],[-6,0,37,0],[-6.2,0,37,0],[-6.4,0,38,0],[-6.6,0,39,0],
    [-6.8,0,39,0],[-7,0,39,0],[-7.3,0,38,0],[-7.6,0,37,0],[-7.8,0,36,0],[-8.1,0,34,0],[-8.4,0,31,0],[-8.6,0,29,0],
    [-8.8,0,27,0],[-8.9,0,25,0],[-9,0,23,0],[-9,0,20,0],[-8.9,0,16,0],[-8.7,0,12,0],[-8.5,0,10,0],[-8.2,0,9,0],
    [-7.8,0,10,0],[-7.2,0,11,0],[-6.6,0,11,0],[-5.9,0,10,0],[-5.1,0,8,0],[-2.3,0,7,0],[-0.3,0,5,0],[1.4,0,5,0],
    [4.4,0,7,0],[5.9,0,9,0],[6.9,0,12,0],[7.9,0,15,0],[8.7,0,18,0],[9.6,0,20,0],[10.3,0,23,0],[11,0,25,0],
    [11.6,0,27,0],[12.1,0,28,0],[12.6,0,30,0],[12.9,0,31,0],[13.1,0,31,0]
  ]
}
const lead = 2.14, encore = 2.7
const paused = driving.at(-1)
const clamp = v => Math.min(1,Math.max(0,v))
const mix = (a,b,v) => a+(b-a)*v
function smooth(lo,hi,t){
  const v=clamp((t-lo)/(hi-lo))
  return v*v*(3-2*v)
}
function sample(track,at){
  const i=Math.floor(at)
  const next=track[Math.min(i+1,track.length-1)]
  return track[i].map((a,n)=>mix(a,next[n],at-i))
}
function scrubber(film,length,sheet,reduced){
  let frame=0,started=false,strip
  function showStrip(){
    if(strip || reduced.matches)return
    strip=new Image()
    strip.alt=''
    strip.className='sequence'
    const box=document.createElement('div')
    box.className=film.className
    strip.onload=()=>{
      box.style.cssText=film.style.cssText+';overflow:hidden;position:absolute;inset:0'
      film.replaceWith(box)
    }
    strip.src=sheet
    box.append(strip)
    result.view=box
    seek(frame)
  }
  function seek(next){
    frame=next
    if(strip){
      const f=Math.round(frame*35/(length-1))
      strip.style.transform='translate('+(-100*(f%6)/6)+'%,'+(-100*Math.floor(f/6)/6)+'%)'
      return
    }
    if(film.readyState<1 || film.seeking || film.error)return
    const time=(frame+.1)/30
    if(Math.abs(film.currentTime-time)>.01)film.currentTime=time
  }
  async function prepare(){
    if(started||reduced.matches)return
    started=true
    if(!film.canPlayType('video/mp4; codecs="avc1.640032"'))return showStrip()
    const src=film.dataset.src
    film.preload='auto'
    try{
      const response=await fetch(src)
      if(!response.ok)throw new Error('Missing film')
      film.src=URL.createObjectURL(await response.blob())
    }catch{
      film.src=src
    }
    film.load()
  }
  film.addEventListener('error',showStrip)
  film.addEventListener('loadedmetadata',()=>seek(frame))
  film.addEventListener('seeked',()=>seek(frame))
  const result={view:film,seek,prepare}
  return result
}
function handset(phone){
  const one=s=>phone.querySelector(s)
  const text=one('.angle-value'),indicator=one('.angle-dot')
  const brake=one('.brake-bar'),gas=one('.gas-bar'),boost=one('.boost')
  const brakeText=one('.brake-value'),gasText=one('.gas-value'),gasLabel=one('.gas-label')
  function write(node,value){
    if(node.textContent!==value)node.textContent=value
  }
  return {phone,controls([tilt,b,g,push=0]){
    const angle=tilt*Math.PI/90
    indicator.setAttribute('cx',437+65*Math.sin(angle))
    indicator.setAttribute('cy',54-34*Math.cos(angle))
    write(text,(tilt<0?'−':'+')+Math.abs(tilt).toFixed(1)+'°')
    write(brakeText,Math.round(b)+'%')
    write(gasText,Math.round(g)+'%')
    gasText.setAttribute('fill',g>75?'#1a1206':'white')
    gasLabel.setAttribute('fill',g>10?'#1a1206':'white')
    brake.setAttribute('y',b<.5?388:362-b*2.61)
    gas.setAttribute('y',g<.5?388:362-g*2.61)
    boost.setAttribute('fill',push>.5?'#ffb000':'#242424')
  }}
}
export function controllerScene({one, reduced, spot}){
  const film=one('.solo'),pair=one('.duel')
  const solo=scrubber(film,driving.length,'/roadster-racing/assets/sequence.webp',reduced)
  const duel=scrubber(pair,duet.one.length,'/roadster-racing/assets/duet-sequence.webp',reduced)
  const laptop=one('.laptop')
  const notch=one('.notch')
  const host=handset(one('.handset')),guest=handset(one('.guest'))
  const finish=one('.finish')
  const lines=[...document.querySelectorAll('.lines h2')]
  const pause=one('.paused'),invite=one('.invite')
  const card=one('.card'),joined=one('.joined')
  const finder=one('.finder'),found=one('.found'),aim=one('.aim'),ok=one('.paired')
  let ready=false
  const end=1+encore/lead
  const still=100
  let target=-.455,t=-.455,raf=0,last=0
  let w,h,spread,full,phoneWidth,finalWidth,restWidth,stack,pairWidth,duoWidth
  function posters(){
    const blur=invite.querySelector('img')
    if(!blur.hasAttribute('src')){
      blur.src=blur.dataset.src
      const preview=one('.guest image')
      preview.setAttribute('href',preview.dataset.src)
    }
    for(const video of [film,pair]){
      const src=reduced.matches?video.dataset.apex:video.dataset.poster
      if(video.getAttribute('poster')!==src)video.poster=src
    }
  }
  async function prepare(){
    if(ready||reduced.matches)return
    ready=true
    posters()
    await solo.prepare()
    duel.prepare()
  }
  function pose(phone,x,y,scale,turn,lean=2){
    phone.style.transform='translate3d('+x+'px,'+y+'px,0) perspective('+(phoneWidth*3.6)+'px) rotateZ('+turn+'deg) rotateX('+lean+'deg) scale('+scale+')'
  }
  function draw(){
    const q=clamp((t-1)*lead/encore)
    const reveal=smooth(.035,.48,t)
    const bring=smooth(.245,.495,t)
    const settle=smooth(.82,.99,t)
    const caption=smooth(.86,.976,t)
    const split=smooth(.03,.17,q)
    const scan=smooth(.37,.42,q)
    const accept=smooth(.43,.47,q)
    const turn=smooth(.48,.6,q)
    const resume=smooth(.57,.62,q)
    const first=mix(full,restWidth,reveal)
    const width=mix(mix(first,finalWidth,settle),duoWidth,split)
    const cy=mix(mix(.5,mix(.303+.072*spread,.265+.055*spread,settle),reveal),.29+.035*spread,split)
    const shift=mix(.137,.124,settle)*spread
    const cx=(-h*shift*smooth(.15,.5,t)+full*.039*stack*(1-smooth(-.455,-.12,t)))*(1-split)
    const x=h*mix(.342,.294,settle)*spread
    const y=h*mix(1.4,mix(.74-.095*spread-.116*stack,.606-.038*spread-.048*stack,settle),bring)
    const time=t<.28 ? .28*(t+.455)/.735 : t
    const filmT=reduced.matches&&!q ? .71 : clamp(time/.982)
    const pos=filmT*(driving.length-1)
    solo.seek(Math.round(pos))

    const played=reduced.matches ? (q?still:0) : clamp((q-.6)/.36)*(duet.one.length-1)
    duel.seek(Math.round(played))
    const hands=q ? sample(duet.one,played) : sample(driving,pos)
    const held=split*(1-resume)
    const inputs=q ? hands.map((v,i)=>mix(i<3?mix(paused[i],v,split):v,0,held)) : hands

    laptop.style.transform='translate3d('+cx+'px,'+cy*h+'px,0) scale('+width/full+')'
    notch.style.opacity=smooth(.15,.245,t)
    solo.view.style.transform='translate3d('+split*-25+'%,0,0)'
    duel.view.style.opacity=smooth(.3,.34,q)
    pause.style.opacity=smooth(.1,.17,q)*(1-resume)
    invite.style.transform='translate3d('+(1-split)*100+'%,0,0)'
    invite.style.opacity=q>0 ? 1-smooth(.52,.61,q) : 0
    card.style.transform='scale('+(.92+.08*smooth(.1,.2,q)-.1*accept)+')'
    card.style.opacity=smooth(.1,.19,q)*(1-accept)
    joined.style.opacity=accept*(1-smooth(.56,.6,q))
    joined.style.transform='scale('+(.9+.1*accept)+')'

    const scale=1.23-.23*bring-.1*settle
    const tilt=inputs[0]*bring
    const half=width*.29
    const slot=h*(.535+(h<530?.055:.078)*spread)
    const small=pairWidth/phoneWidth
    const arc=Math.sin(Math.PI*split)
    pose(host.phone,mix(x,-half,split),mix(y,slot,split)+h*.045*arc,mix(scale,small,split),tilt,28*(1-bring)+2)
    host.controls([tilt,inputs[1],inputs[2]])

    const rise=smooth(.18,.33,q)
    const other=q ? sample(duet.two,played) : [0,0,0,0]
    const drive=other.map((v,i)=>i===3?v*resume:mix(0,v,resume))
    const hover=h*(cy+.09+.02*spread)+pairWidth*.12
    const besides=Math.min(width*.43,w*.5-pairWidth*.27)
    const guestX=mix(mix(w*.5+pairWidth*.6,besides,rise),half,turn)
    const guestY=mix(hover+h*.1*(1-rise),slot,turn)-h*.012*Math.sin(Math.PI*clamp((q-.33)/.15))
    guest.phone.style.opacity=q>.17 ? 1 : 0
    pose(guest.phone,guestX,guestY,small,mix(90+26*(1-rise),drive[0],turn),mix(20,2,rise))
    guest.controls(drive)
    finder.style.opacity=1-smooth(.5,.56,q)
    found.style.transform='translate('+(1-scan)*26+'px,'+(1-scan)*-34+'px)'
    aim.style.transform='scale('+(1.13-.13*scan)+')'
    aim.setAttribute('stroke',accept>.3?'#39d98a':'#ffb000')
    ok.style.opacity=accept

    finish.style.transform='translateY('+((1-caption)*65)+'%)'
    finish.style.opacity=caption
    finish.inert=caption<.5
    const shown=[1-smooth(.03,.08,q),smooth(.11,.16,q)*(1-smooth(.47,.52,q)),smooth(.56,.62,q)]
    lines.forEach((line,i)=>{
      line.style.opacity=shown[i]
      line.style.transform='translate3d(0,'+(1-shown[i])*(i?14:-14)+'px,0)'
    })
  }
  function tick(now){
    const dt=Math.min(80,now-last)
    last=now
    t=mix(t,target,1-Math.exp(-dt/50))
    if(Math.abs(target-t)<.00015)t=target
    draw()
    raf=t===target?0:requestAnimationFrame(tick)
  }
  function setProgress(screens){
    const p=screens/lead
    target=reduced.matches ? (screens>.5?end:1) : Math.max(-.455,Math.min(end,p))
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
    for(const {phone} of [host,guest])phone.style.width=phoneWidth+'px'
    restWidth=Math.min(w*.78,h*(.735+.213*spread))
    finalWidth=Math.min(w*.78,h*((h<530?.63:.675)+.129*spread))
    duoWidth=Math.min(w*.84,h*((h<530?.63:.675)+.129*spread))
    pairWidth=Math.min(w*.47,h*(.36+.05*spread))
    if(ready||reduced.matches)posters()
    draw()
  }
  function stops(){
    return reduced.matches ? [0,1] : [0,.69*lead,lead,lead+.35*encore,lead+encore]
  }
  return {prepare,setProgress,resize,stops}
}
