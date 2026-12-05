import { templates, templateById } from './templates/catalog.mjs'
import { options } from './options.mjs'

export const partFields={
  color:{label:'Part color',color:true},
  fabric:{label:'Material',values:options.fabric},
  style:{label:'Style'},
  finish:{label:'Finish',values:options.edge},
  visible:{label:'Visibility',values:['Visible','Hidden']},
  length:{label:'Length',values:options.sleeve},
  size:{label:'Size',range:[60,145]},
  width:{label:'Width',range:[55,150]},
  height:{label:'Height',range:[55,150]},
  horizontal:{label:'Horizontal offset',range:[-45,45]},
  vertical:{label:'Vertical offset',range:[-55,55]},
  offset:{label:'Placement offset',range:[-60,60]},
  scale:{label:'Motif size',range:[65,145]}
}
const surface=['fabric','color']
const edgeFields=['finish','width','color']
const embroideryFields=['style','offset','scale','color']
const shellPartIds = template => template.shells.flatMap(({frontId,backId,hemId})=>[frontId,backId,hemId])
const allShellParts = new Set(templates.flatMap(shellPartIds))
const maxButtonCount = Math.max(...templates.map(template=>template.closure?.count??0))
const definitions=[
  ['front','Front panel','panel',surface],
  ['back','Back panel','panel',surface],
  ['skirt-front','Front skirt panel','panel',surface],
  ['skirt-back','Back skirt panel','panel',surface],
  ['left-sleeve','Left sleeve','sleeve',['length','width',...surface]],
  ['right-sleeve','Right sleeve','sleeve',['length','width',...surface]],
  ['collar','Collar / neckline','collar',['style','size',...surface],options.collar],
  ['left-cuff','Left cuff','edge',edgeFields],
  ['right-cuff','Right cuff','edge',edgeFields],
  ['hem','Hem trim','edge',edgeFields],
  ['bodice-hem','Bodice hem trim','edge',edgeFields],
  ['left-pocket','Left pocket','pocket',['style','width','height','horizontal','vertical',...surface],options.pocket],
  ['right-pocket','Right pocket','pocket',['style','width','height','horizontal','vertical',...surface],options.pocket],
  ['left-shoulder','Left shoulder patch','shoulder',['visible','width','height',...surface]],
  ['right-shoulder','Right shoulder patch','shoulder',['visible','width','height',...surface]],
  ['lining','Lining','lining',['visible',...surface]],
  ['placket','Placket','placket',['visible','width',...surface]],
  ...Array.from({length:maxButtonCount},(_,i)=>['button-'+i,'Button '+(i+1),'button',['style','size','color'],['Round','Square','Hidden']]),
  ['embroidery-placket','Placket embroidery','embroidery',embroideryFields,options.motif],
  ['embroidery-chest','Chest embroidery','embroidery',embroideryFields,options.motif],
  ['embroidery-back','Back embroidery','embroidery',embroideryFields,options.motif],
  ['left-embroidery','Left cuff embroidery','embroidery',embroideryFields,options.motif],
  ['right-embroidery','Right cuff embroidery','embroidery',embroideryFields,options.motif],
  ['embroidery-hem','Hem embroidery','embroidery',embroideryFields,options.motif]
]
export const parts=definitions.map(([id,label,kind,fields,styles],index)=>({id,label,kind,fields,styles,number:index+1}))
export const partById=Object.fromEntries(parts.map(part=>[part.id,part]))
export function garmentParts(design) {
  const template = templateById(design.template)
  const shellParts = new Set(shellPartIds(template))
  const buttons = template.closure?.count ?? 0
  return parts.filter(part=>{
    if(allShellParts.has(part.id))return shellParts.has(part.id)
    if(part.kind==='button')return Number(part.id.slice(7))<buttons
    if(part.kind==='placket')return Boolean(template.closure)
    return true
  })
}

export function normalizePartEdits(design,source) {
  const result={}
  for(const part of garmentParts(design)){
    const candidate=source?.[part.id]
    if(!candidate||typeof candidate!=='object')continue
    const values={}
    for(const key of part.fields){
      const field=partFields[key], value=candidate[key]
      if(field.color){
        if(typeof value==='string'&&/^#[0-9a-f]{6}$/i.test(value))values[key]=value.toLowerCase()
      }else if(field.range){
        if(Number.isFinite(value))values[key]=Math.round(Math.min(field.range[1],Math.max(field.range[0],value)))
      }else if((field.values??part.styles).includes(value)){
        values[key]=value
      }
    }
    if(Object.keys(values).length)result[part.id]=values
  }
  return result
}
const locations={
  'embroidery-placket':'Placket','embroidery-chest':'Chest','embroidery-back':'Back',
  'left-embroidery':'Sleeve cuffs','right-embroidery':'Sleeve cuffs','embroidery-hem':'Hem'
}
export function partSettings(design,id) {
  const part=partById[id], side=id.startsWith('left-')?'Left':'Right'
  const textile={color:design.color,fabric:design.fabric}
  const trim={color:design.thread,width:100,finish:design.edge}
  let defaults
  switch(part.kind){
    case 'panel': defaults=textile; break
    case 'sleeve': defaults={...textile,length:design.sleeve,width:100}; break
    case 'collar': defaults={...textile,style:design.collar,size:100}; break
    case 'edge': defaults=trim; break
    case 'pocket':
      defaults={...textile,style:design.pocketSide==='Both'||design.pocketSide===side?design.pocket:'None',
        width:design.pocketSize,height:design.pocketSize,horizontal:0,vertical:0}
      break
    case 'shoulder':
      defaults={...textile,visible:design.shoulder==='Both'||design.shoulder===side?'Visible':'Hidden',width:100,height:100}
      break
    case 'lining': defaults={...textile,visible:'Visible'};break
    case 'placket': defaults={...textile,visible:'Visible',width:100};break
    case 'button': defaults={style:'Round',size:100,color:design.thread};break
    case 'embroidery':
      defaults={style:design.placement===locations[id]?design.motif:'None',offset:design.motifPosition,scale:design.motifScale,color:design.thread}
      break
  }
  return {...defaults,...design.parts?.[id]}
}

export function counterpart(id) {
  if(id.startsWith('left-'))return id.replace('left-','right-')
  if(id.startsWith('right-'))return id.replace('right-','left-')
  return null
}

export function partState(design,id) {
  const part=partById[id], values=partSettings(design,id)
  if(['left-cuff','right-cuff','left-shoulder','right-shoulder','left-embroidery','right-embroidery'].includes(id)){
    const side=id.split('-')[0]
    if(partSettings(design,side+'-sleeve').length==='Sleeveless')return 'Needs sleeve'
  }
  if(values.visible==='Hidden'||values.style==='Hidden'||values.style==='None'||values.length==='Sleeveless')return 'Off'
  if(part.kind==='edge'&&values.finish==='Clean finish')return 'Clean'
  return 'Visible'
}
