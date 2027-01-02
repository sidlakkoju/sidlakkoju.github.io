import { controllerScene } from './chase.js'
import { reelStops, stillsReel } from './reel.js'
import { createCar } from './car.js'
import { startExhaust } from './thrust.js'

const one = s => document.querySelector(s)
const spot = one('.scroll')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const air = one('.air')
const drive = one('.drive')
const scene = {one, spot, reduced, liftAt, position: () => scrollScreens}
const demo = controllerScene(scene)
const gallery = one('.gallery')
const reel = stillsReel(scene)
const rig = one('.rig')
const shots = [...document.querySelectorAll('.shot')]
const picker = one('dialog')
const named = document.documentElement.dataset.hero==='b'
let stops, distance, limit, height, start, reelStart, scrollScreens=0
function liftAt(s){
  return named ? 1 : 1 - (1-Math.min(1,s/.4032))**3
}
function sync(){
  const y = Math.max(0,Math.min(limit,spot.scrollTop))
  scrollScreens=y/height
  if(!reduced.matches){
    air.style.transform='translateY(calc(var(--rise) * '+liftAt(scrollScreens)+'))'
    rig.style.opacity=1-.7*Math.min(1,Math.max(0,(y-distance)/(height*.6)))
  }
  const progress=(y-reelStart)/height
  if(y>0)reel.prepare(progress)
  reel.setPosition(progress)
  if(y>0 && y+height*3.2>=start)demo.prepare()
  demo.setProgress((y-start)/height)
  let at=0
  while(at<stops.length-1 && y>=(at===0?height*.08:(stops[at]+stops[at+1])/2))at++
  if (+spot.dataset.at !== at)spot.dataset.at=at
}
function measure(){
  height=Math.max(1,spot.clientHeight)
  reelStart=gallery.offsetTop
  start=drive.offsetTop+(reduced.matches?0:height*.5)
  distance=Math.max(1,drive.offsetTop+drive.offsetHeight-height)
  limit=Math.max(distance,spot.scrollHeight-height)
  const stills=reduced.matches
    ? shots.map((frame,i)=>i ? frame.offsetTop+(frame.offsetHeight-height)/2 : frame.offsetTop)
    : reelStops.map(at=>reelStart+at*height)
  stops=[0,.52*height,...stills,...demo.stops().map(at=>start+at*height)]
  if(limit>distance)stops.push(limit)
  if(reduced.matches){
    air.style.removeProperty('transform')
    rig.style.removeProperty('opacity')
  }
  reel.resize(spot.clientWidth,height)
  demo.resize()
  sync()
}
function jump(i){
  spot.scrollTo({top:stops[i],behavior:reduced.matches?'instant':'smooth'})
}
reduced.addEventListener('change',measure)
measure()
new ResizeObserver(measure).observe(spot)
spot.addEventListener('scroll',sync,{passive:true})
const next=named ? 2 : 1
one('.cue').onclick=()=>jump(next)
one('.stage').addEventListener('click',e=>{
  if(spot.dataset.at==='0' && !e.target.closest('button,a'))jump(next)
})
document.addEventListener('keydown',e=>{
  if(e.target.closest('dialog,input,select,summary') || (e.key===' ' && e.target.closest('button,a')) || e.altKey || e.metaKey || e.ctrlKey || picker.open)return
  if(['ArrowDown','PageDown',' ','ArrowUp','PageUp','Home','End'].includes(e.key)){
    e.preventDefault()
    const dir=['ArrowUp','PageUp'].includes(e.key)||e.shiftKey?-1:1
    const end=stops.length-1
    jump(e.key==='Home'?0:e.key==='End'?end:Math.max(0,Math.min(end,+spot.dataset.at+dir)))
  }
})
let checked = false
document.querySelectorAll('.download').forEach(b=>b.onclick=()=>{
  picker.showModal()
  if(!checked){
    checked = true
    import('./installers.js').then(({offerInstallers})=>offerInstallers(picker)).catch(()=>{})
  }
})
picker.onclick=e=>{if(e.target===picker)picker.close()}
const profile=one('.silver')
profile.decode().catch(()=>{}).then(()=>{
  requestAnimationFrame(()=>requestAnimationFrame(()=>startExhaust(scene,createCar(scene))))
})
