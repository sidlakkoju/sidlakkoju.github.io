import assert from 'node:assert/strict'
import {applyAssets} from '../src/scripts/roadster/installers.js'
const manual = {hidden:true}
const links = ['macOS','Windows-x86_64','Linux-x86_64'].map(platform=>({
  dataset:{platform}, href:'manual.zip', querySelector(){return this},
}))
const dialog = {querySelectorAll:()=>links,querySelector:()=>manual}
applyAssets(dialog, [])
assert.equal(manual.hidden,true)
applyAssets(dialog, [
  {name:'Roadster-Setup-macOS.zip',state:'uploaded',size:100},
  {name:'Roadster-Setup-Windows-x86_64.exe',state:'starter',size:0},
  {name:'Roadster-Setup-Linux-x86_64.tar.gz',state:'uploaded',size:200},
])
assert.equal(manual.hidden,false)
assert.match(links[0].href,/installers\/Roadster-Setup-macOS.zip$/)
assert.equal(links[1].href,'manual.zip')
assert.match(links[2].href,/installers\/Roadster-Setup-Linux-x86_64.tar.gz$/)
