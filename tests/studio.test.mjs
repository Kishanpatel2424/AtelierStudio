import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { templates, collections, createDesign, applyCollection, updateDesign, createHistory } from '../dist/model.mjs'
import { garmentMesh } from '../dist/garment.mjs'
import { softwareRenderer } from '../dist/software.mjs'

const digest = buffer => createHash('sha256').update(Buffer.from(buffer.buffer)).digest('hex')
const meshSignature = design => digest(garmentMesh(design,.4))

test('all six templates generate distinct finite triangle meshes', () => {
  assert.equal(templates.filter(t=>t.family==='Indian').length,3)
  assert.equal(templates.filter(t=>t.family==='Western').length,3)
  const seen = new Set()
  for(const t of templates){
    const mesh = garmentMesh(createDesign(t.id),.4)
    assert.equal(mesh.length%30,0)
    assert.ok(mesh.length>30_000)
    assert.ok(mesh.every(Number.isFinite))
    seen.add(digest(mesh))
  }
  assert.equal(seen.size,6)
})

test('construction, material, and embroidery controls change the actual mesh', () => {
  const base=createDesign()
  const patches=[
    { sleeve:'Short' },{ edge:'Contrast band' },{ shoulder:'Both' },{ pocket:'Flap' },
    { pocketSide:'Both' },{ pocketSize:130 },{ collar:'V neck' },{ length:120 },
    { color:'#782f45' },{ fabric:'Velvet' },{ thread:'#a5b6cb' },{ motif:'Geometric' },
    { placement:'Back' },{ motifPosition:35 },{ motifScale:140 }
  ]
  const initial=meshSignature(base)
  for(const patch of patches) assert.notEqual(meshSignature(updateDesign(base,patch)),initial,Object.keys(patch)[0])
})

test('invalid accessory combinations and slider values are normalized', () => {
  const d=updateDesign(createDesign(),{ sleeve:'Sleeveless',placement:'Sleeve cuffs',shoulder:'Both',length:250 })
  assert.equal(d.placement,'Hem')
  assert.equal(d.shoulder,'None')
  assert.equal(d.length,120)
})

test('palette application preserves construction and embroidery choices', () => {
  const d=updateDesign(createDesign('blazer'),{ edge:'Contrast band',pocket:'Patch',motif:'Geometric',placement:'Back' })
  const after=applyCollection(d,collections[0])
  assert.equal(after.name,d.name)
  assert.equal(after.template,'blazer')
  assert.equal(after.edge,'Contrast band')
  assert.equal(after.pocket,'Patch')
  assert.equal(after.motif,'Geometric')
  assert.equal(after.placement,'Back')
  assert.equal(after.color,collections[0].colors[0])
  assert.equal(after.thread,collections[0].colors[1])
})

test('undo preserves saved design identity when switching templates', () => {
  const history=createHistory(createDesign(),'first')
  assert.equal(history.commit(createDesign()),false)
  assert.equal(history.commit(createDesign('blazer'),'second'),true)
  assert.equal(history.undo(),true)
  assert.equal(history.current.template,'kurti')
  assert.equal(history.id,'first')
  assert.equal(history.redo(),true)
  assert.equal(history.current.template,'blazer')
  assert.equal(history.id,'second')
  history.undo()
  history.commit(updateDesign(history.current,{ name:'Evening kurti' }))
  assert.equal(history.canRedo,false)
})

test('the software viewport renders an opaque, orbitable garment', () => {
  let image
  const context={
    createImageData(width,height) { return {width,height,data:new Uint8ClampedArray(width*height*4)} },
    putImageData(pixels) { image=pixels }
  }
  const canvas={width:180,height:220,getContext:()=>context}
  const r=softwareRenderer(canvas)
  r.setMesh(garmentMesh(createDesign(),.4))
  r.draw({yaw:0})
  const front=digest(image.data)
  assert.ok(image.data.some((n,i)=>i%4===3&&n===255))
  r.draw({yaw:Math.PI/2})
  assert.notEqual(digest(image.data),front)
})
