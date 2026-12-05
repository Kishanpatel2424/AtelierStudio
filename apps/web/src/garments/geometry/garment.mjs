import { options } from '../options.mjs'
import { partSettings } from '../parts.mjs'
import { templateById } from '../templates/catalog.mjs'
import { createMeshBuilder, mix, mul, rgb } from './mesh-builder.mjs'
import { buildShell } from './shell.mjs'
import { addCollarPanels, addClosure, addPockets, addSleeves } from './construction.mjs'
import { addEmbroidery } from './embroidery.mjs'

function garmentAppearance(design) {
  const gold=rgb(design.thread)
  const look = id => {
    const settings=partSettings(design,id)
    const base=rgb(settings.color)
    return {...settings,base,fabricColor:mix(base,[.70,.63,.47],.075),material:options.fabric.indexOf(settings.fabric)}
  }
  const lining=look('lining'), collarLook=look('collar')
  const liningColor=design.parts?.lining?.color?lining.fabricColor:mul(lining.base,.42)
  function edgeStyle(id,fabric){
    const {finish,width,color}=partSettings(design,id)
    const trimColor=['Clean finish','Tonal stitch'].includes(finish)&&!design.parts?.[id]?.color
      ?mix(fabric.base,[.75,.70,.60],.19):rgb(color)
    const radius={ 'Clean finish':.006, 'Tonal stitch':.004, 'Gold piping':.008, 'Contrast band':.013 }[finish]*width/100
    return {finish,radius,trimColor,material:['Tonal stitch','Clean finish'].includes(finish)?fabric.material:7}
  }
  return { look, edgeStyle, lining, liningColor, collarLook, gold }
}

export function garmentMesh(design, detail = 1) {
  const template = templateById(design.template)
  const mesh = createMeshBuilder()
  const appearance = garmentAppearance(design)
  const shells = template.shells.map(spec => buildShell(mesh, spec, detail, design, appearance))
  const body = shells[0], top = shells.at(-1)

  addCollarPanels(mesh, top, appearance.collarLook)
  addClosure(mesh, template.closure, body, top, design, appearance)
  const arms = addSleeves(mesh, template.sleeve, detail, design, appearance)
  addPockets(mesh, template.pocket, top, appearance.look)
  addEmbroidery(mesh, design, body, top, arms, template.placketMotifLayout)

  return mesh.mesh()
}
