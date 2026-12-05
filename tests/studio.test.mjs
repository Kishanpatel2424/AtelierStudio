import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { templates } from '../apps/web/src/garments/templates/catalog.mjs'
import { collections, createDesign, applyCollection, updateDesign, editPart, normalize, createHistory } from '../apps/web/src/garments/model.mjs'
import { garmentMesh } from '../apps/web/src/garments/geometry/garment.mjs'
import { softwareRenderer } from '../apps/web/src/render/software.mjs'
import { partById, partSettings, partState, counterpart, garmentParts } from '../apps/web/src/garments/parts.mjs'
import { pickPart, projectPoint, vertexSize } from '../apps/web/src/render/camera.mjs'

const digest = buffer => createHash('sha256').update(Buffer.from(buffer.buffer)).digest('hex')
const meshSignature = design => digest(garmentMesh(design,.4))

test('all six templates generate distinct finite triangle meshes', () => {
  assert.equal(templates.filter(t=>t.family==='Indian').length,3)
  assert.equal(templates.filter(t=>t.family==='Western').length,3)
  const seen = new Set()
  for(const t of templates){
    const mesh = garmentMesh(createDesign(t.id),.4)
    assert.equal(mesh.length%(vertexSize*3),0)
    assert.ok(mesh.length>30_000)
    assert.ok(mesh.every(Number.isFinite))
    seen.add(digest(mesh))
  }
  assert.equal(seen.size,6)
})

test('the template catalog keeps the layer list and rendered construction in sync', () => {
  const buttonCounts = { kurti:5, sherwani:7, lehenga:0, shirt:7, blazer:2, dress:0 }
  const extraShellParts = ['skirt-front','skirt-back','bodice-hem']
  assert.equal(new Set(templates.map(template=>template.id)).size, templates.length)
  for (const template of templates) {
    const design = createDesign(template.id)
    const layers = garmentParts(design)
    const mesh = garmentMesh(design,.33)
    const visible = new Set()
    for (let i=0; i<mesh.length; i+=vertexSize) visible.add(mesh[i+10])
    const layerNumbers = new Set(layers.map(part=>part.number))
    for (const number of visible) assert.ok(layerNumbers.has(number), `${template.id} mesh part ${number} has a layer`)
    const buttons = layers.filter(part=>part.kind==='button')
    assert.equal(buttons.length, buttonCounts[template.id])
    for (const button of buttons) assert.ok(visible.has(button.number), button.id)
    assert.equal(layers.some(part=>part.id==='placket'), buttons.length>0)
    for (const id of extraShellParts) {
      const expected = template.id==='lehenga'
      assert.equal(layers.some(part=>part.id===id), expected, `${template.id} layer ${id}`)
      assert.equal(visible.has(partById[id].number), expected, `${template.id} mesh ${id}`)
    }
  }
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

function verticesFor(mesh,id){
  const selected=[]
  const part=partById[id].number
  for(let i=0;i<mesh.length;i+=vertexSize){
    if(mesh[i+10]===part)selected.push(...mesh.subarray(i,i+vertexSize))
  }
  return selected
}

test('saved v1 designs retain their appearance settings and upgrade to per-part overrides', () => {
  const legacy={...createDesign('blazer'),version:1,pocket:'Patch',pocketSide:'Both',sleeve:'Short'}
  delete legacy.parts
  const design=normalize(legacy)
  assert.equal(design.version,2)
  assert.deepEqual(design.parts,{})
  assert.equal(partSettings(design,'left-pocket').style,'Patch')
  assert.equal(partSettings(design,'right-pocket').style,'Patch')
  assert.equal(partSettings(design,'right-sleeve').length,'Short')
})

test('a part edit changes its geometry without mutating its counterpart', () => {
  const base=createDesign('blazer')
  const edited=editPart(base,'left-sleeve',{length:'Short',color:'#782f45',width:135})
  const before=garmentMesh(base,.36), after=garmentMesh(edited,.36)
  assert.notDeepEqual(verticesFor(before,'left-sleeve'),verticesFor(after,'left-sleeve'))
  assert.deepEqual(verticesFor(before,'right-sleeve'),verticesFor(after,'right-sleeve'))
  assert.equal(partSettings(edited,'right-sleeve').length,'Full length')
  const copied=editPart(edited,counterpart('left-sleeve'),partSettings(edited,'left-sleeve'))
  assert.equal(partSettings(copied,'right-sleeve').length,'Short')
  assert.equal(partSettings(editPart(copied,'right-sleeve',null),'right-sleeve').length,'Full length')
})

test('selectable IDs cover individual fasteners, trim and independent embroidery zones', () => {
  let design=createDesign('blazer')
  for(const id of ['embroidery-chest','embroidery-back','left-embroidery']){
    design=editPart(design,id,{style:'Geometric',color:'#e8dac0'})
  }
  design=editPart(design,'right-shoulder',{visible:'Visible'})
  const rendered=garmentMesh(design,.33)
  for(const id of ['front','back','collar','placket','button-0','button-1','left-cuff','right-cuff','hem','left-pocket','lining','right-shoulder','embroidery-chest','embroidery-back','left-embroidery']){
    assert.ok(verticesFor(rendered,id).length>0,id+' has tagged triangles')
  }
  assert.equal(verticesFor(rendered,'right-embroidery').length,0)
  const withoutButton=garmentMesh(editPart(design,'button-0',{style:'Hidden'}),.33)
  assert.equal(verticesFor(withoutButton,'button-0').length,0)
  assert.deepEqual(verticesFor(withoutButton,'button-1'),verticesFor(rendered,'button-1'))
})

test('part overrides validate, persist through JSON, support history, and retain styles when a sleeve is off', () => {
  const current=createDesign()
  const history=createHistory(current,'garment')
  let edited=editPart(current,'left-cuff',{finish:'Contrast band',width:500,color:'#AA44FF',unknown:'ignored'})
  edited=editPart(edited,'left-sleeve',{length:'Sleeveless'})
  assert.deepEqual(edited.parts['left-cuff'],{finish:'Contrast band',width:150,color:'#aa44ff'})
  assert.equal(partState(edited,'left-cuff'),'Needs sleeve')
  assert.deepEqual(normalize(JSON.parse(JSON.stringify(edited))),edited)
  assert.equal(history.commit(edited),true)
  assert.equal(history.undo(),true)
  assert.deepEqual(history.current.parts,{})
  assert.equal(history.redo(),true)
  assert.deepEqual(history.current.parts,edited.parts)
  const backOn=editPart(edited,'left-sleeve',{length:'Full length'})
  assert.equal(partState(backOn,'left-cuff'),'Visible')
  assert.equal(partSettings(backOn,'left-cuff').color,'#aa44ff')
})

test('mesh picking resolves front features, rear shell and background at different camera scales', () => {
  const design=createDesign('blazer'), mesh=garmentMesh(design,.5)
  const camera={yaw:0,pitch:.04,zoom:1,target:-.23,scale:1.68}
  const width=680,height=640
  const sample=(xyz,c=camera)=>pickPart(mesh,c,width,height,...projectPoint(xyz,c,width,height))
  assert.equal(sample([.37,-.25,.27]),partById['left-pocket'].number)
  assert.equal(sample([0,.07,.40]),partById['button-0'].number)
  const zoomed={...camera,zoom:1.5,target:.49}
  assert.equal(sample([0,.07,.40],zoomed),partById['button-0'].number)
  assert.equal(sample([.13,.21,-.32],{...camera,yaw:Math.PI}),partById.back.number)
  assert.equal(pickPart(mesh,camera,width,height,7,10),0)
})

test('a selected part tint is applied in the Canvas fallback without changing its mesh', () => {
  let image
  const width=180,height=210
  const canvas={width,height,getContext:()=>({
    createImageData:()=>({width,height,data:new Uint8ClampedArray(width*height*4)}),
    putImageData:next=>{image=next}
  })}
  const view=softwareRenderer(canvas), mesh=garmentMesh(createDesign('shirt'),.35)
  const original=digest(mesh)
  view.setMesh(mesh)
  view.draw({yaw:0})
  const unselected=digest(image.data)
  view.draw({yaw:0},partById.front.number)
  assert.notEqual(digest(image.data),unselected)
  assert.equal(digest(mesh),original)
})
