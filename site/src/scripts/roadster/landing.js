import { controllerScene } from './chase.js'
import { createCar } from './car.js'
import { startExhaust } from './thrust.js'

const one = s => document.querySelector(s)
const spot = one('.scroll')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const air = one('.air')
const drive = one('.drive')
const scene = {one, spot, reduced, liftAt, position: () => scrollScreens}
const demo = controllerScene(scene)
const shots = [...document.querySelectorAll('.shot')]
const picker = one('dialog')
let bounds, stops, distance, limit, height, start, scrollScreens=0
function liftAt(s){
  return 1 - (1-Math.min(1,s/.4032))**3
}
function sync(){
  const y = Math.max(0,Math.min(limit,spot.scrollTop))
  scrollScreens=y/height
  if(!reduced.matches){
    air.style.transform='translateY(calc(var(--rise) * '+liftAt(scrollScreens)+'))'
    for(const {img,top,bottom} of bounds){
      const offset=Math.max(0,y-top)-Math.max(0,bottom-y-height)
      if(y<bottom && y+height>top)img.style.transform='translate3d(0,'+offset*.18+'px,0)'
    }
  }
  if(y>0 && y+height*3.2>=start)demo.prepare()
  demo.setProgress((y-start)/Math.max(1,distance-start))
  let at=0
  while(at<stops.length-1 && y>=(at===0?height*.08:(stops[at]+stops[at+1])/2))at++
  if (+spot.dataset.at !== at)spot.dataset.at=at
}
function measure(){
  height=Math.max(1,spot.clientHeight)
  start=drive.offsetTop
  distance=Math.max(1,start+drive.offsetHeight-height)
  limit=Math.max(distance,spot.scrollHeight-height)
  bounds=shots.map(frame=>({img:frame.querySelector('img'),top:frame.offsetTop,bottom:frame.offsetTop+frame.offsetHeight}))
  stops=[0,.52*height,...bounds.map(({top,bottom},i)=>i ? (top+bottom-height)/2 : top)]
  if(!reduced.matches)stops.push(start,start+.69*(distance-start))
  stops.push(distance)
  if(limit>distance)stops.push(limit)
  if(reduced.matches){
    air.style.removeProperty('transform')
    for(const {img} of bounds)img.style.removeProperty('transform')
  }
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
one('.cue').onclick=()=>jump(1)
one('.stage').addEventListener('click',e=>{
  if(spot.dataset.at==='0' && !e.target.closest('button,a'))jump(1)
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
startExhaust(scene, createCar(scene))
