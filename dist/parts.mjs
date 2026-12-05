const fabrics=['Raw silk','Cotton','Velvet','Wool twill','Linen']
const finishes=['Clean finish','Tonal stitch','Gold piping','Contrast band']
const sleeveLengths=['Sleeveless','Short','Three-quarter','Full length']
const collarShapes=['Stand collar','Spread collar','Notch lapel','Round neck','V neck']
const pocketStyles=['None','Welt','Patch','Flap']
const motifs=['None','Botanical','Geometric','Scattered florals']
export const partFields={
  color:{label:'Part color',color:true},
  fabric:{label:'Material',values:fabrics},
  style:{label:'Style'},
  finish:{label:'Finish',values:finishes},
  visible:{label:'Visibility',values:['Visible','Hidden']},
  length:{label:'Length',values:sleeveLengths},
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
const definitions=[
  ['front','Front panel','panel',surface],
  ['back','Back panel','panel',surface],
  ['skirt-front','Front skirt panel','panel',surface],
  ['skirt-back','Back skirt panel','panel',surface],
  ['left-sleeve','Left sleeve','sleeve',['length','width',...surface]],
  ['right-sleeve','Right sleeve','sleeve',['length','width',...surface]],
  ['collar','Collar / neckline','collar',['style','size',...surface],collarShapes],
  ['left-cuff','Left cuff','edge',edgeFields],
  ['right-cuff','Right cuff','edge',edgeFields],
  ['hem','Hem trim','edge',edgeFields],
  ['bodice-hem','Bodice hem trim','edge',edgeFields],
  ['left-pocket','Left pocket','pocket',['style','width','height','horizontal','vertical',...surface],pocketStyles],
  ['right-pocket','Right pocket','pocket',['style','width','height','horizontal','vertical',...surface],pocketStyles],
  ['left-shoulder','Left shoulder patch','shoulder',['visible','width','height',...surface]],
  ['right-shoulder','Right shoulder patch','shoulder',['visible','width','height',...surface]],
  ['lining','Lining','lining',['visible',...surface]],
  ['placket','Placket','placket',['visible','width',...surface]],
  ...Array.from({length:7},(_,i)=>['button-'+i,'Button '+(i+1),'button',['style','size','color'],['Round','Square','Hidden']]),
  ['embroidery-placket','Placket embroidery','embroidery',embroideryFields,motifs],
  ['embroidery-chest','Chest embroidery','embroidery',embroideryFields,motifs],
  ['embroidery-back','Back embroidery','embroidery',embroideryFields,motifs],
  ['left-embroidery','Left cuff embroidery','embroidery',embroideryFields,motifs],
  ['right-embroidery','Right cuff embroidery','embroidery',embroideryFields,motifs],
  ['embroidery-hem','Hem embroidery','embroidery',embroideryFields,motifs]
]
export const parts=definitions.map(([id,label,kind,fields,styles],index)=>({id,label,kind,fields,styles,number:index+1}))
export const partById=Object.fromEntries(parts.map(part=>[part.id,part]))
export const buttonCount=design=>({kurti:5,sherwani:7,shirt:7,blazer:2}[design.template]??0)
export function garmentParts(design) {
  const twoPiece=design.template==='lehenga'
  return parts.filter(part=>{
    if(['skirt-front','skirt-back','bodice-hem'].includes(part.id))return twoPiece
    if(part.kind==='button')return Number(part.id.slice(7))<buttonCount(design)
    if(part.kind==='placket')return buttonCount(design)>0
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
