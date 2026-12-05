import { normalizePartEdits } from './parts.mjs'

export const templates = [
  { id:'kurti', name:'Classic Kurti', family:'Indian', fit:'Straight fit', color:'#31584c', kind:'tunic',
    profiles:[[-1.36,.63,.28],[-1.12,.61,.29],[-.65,.57,.30],[-.26,.51,.29],[.12,.54,.325],[.47,.61,.345],[.72,.60,.30],[.86,.46,.25],[.95,.25,.19],[.98,.205,.165]],
    arm:.88, armWidth:.228, collar:'Stand collar', sleeve:'Three-quarter', edge:'Gold piping', pocket:'Welt', motif:'Botanical', placement:'Placket', fabric:'Raw silk' },
  { id:'sherwani', name:'Ceremonial Sherwani', family:'Indian', fit:'Structured fit', color:'#986343', kind:'tunic',
    profiles:[[-1.52,.66,.29],[-1.13,.61,.29],[-.63,.56,.31],[-.20,.51,.31],[.19,.58,.34],[.54,.64,.35],[.77,.62,.32],[.90,.44,.24],[1,.22,.175]],
    arm:1.03, armWidth:.23, collar:'Stand collar', sleeve:'Full length', edge:'Gold piping', pocket:'Welt', motif:'Geometric', placement:'Placket', fabric:'Velvet' },
  { id:'lehenga', name:'Panelled Lehenga', family:'Indian', fit:'Two-piece set', color:'#854251', kind:'set',
    profiles:[[-1.53,.98,.60],[-1.28,.88,.53],[-.85,.73,.45],[-.42,.58,.36],[.01,.43,.265],[.13,.405,.25]],
    arm:.73, armWidth:.173, collar:'Round neck', sleeve:'Short', edge:'Gold piping', pocket:'None', motif:'Botanical', placement:'Hem', fabric:'Raw silk' },
  { id:'shirt', name:'Tailored Shirt', family:'Western', fit:'Classic fit', color:'#b7ad98', kind:'shirt',
    profiles:[[-.94,.58,.285],[-.76,.59,.30],[-.24,.53,.298],[.13,.57,.328],[.51,.62,.349],[.73,.61,.302],[.87,.445,.24],[.98,.22,.167]],
    arm:.99, armWidth:.223, collar:'Spread collar', sleeve:'Full length', edge:'Tonal stitch', pocket:'Patch', motif:'None', placement:'Chest', fabric:'Cotton' },
  { id:'blazer', name:'Tailored Blazer', family:'Western', fit:'Single-breasted', color:'#333642', kind:'jacket',
    profiles:[[-1,.615,.305],[-.74,.62,.32],[-.26,.54,.318],[.16,.58,.35],[.54,.66,.36],[.77,.65,.325],[.9,.47,.25],[.99,.225,.17]],
    arm:1.04, armWidth:.25, collar:'Notch lapel', sleeve:'Full length', edge:'Tonal stitch', pocket:'Flap', motif:'None', placement:'Chest', fabric:'Wool twill' },
  { id:'dress', name:'A-Line Dress', family:'Western', fit:'Flared fit', color:'#5b617e', kind:'dress',
    profiles:[[-1.51,.83,.48],[-1.24,.74,.44],[-.81,.62,.37],[-.43,.48,.30],[-.04,.40,.263],[.27,.48,.335],[.56,.53,.335],[.77,.51,.28],[.89,.405,.233],[.94,.235,.164]],
    arm:.89, armWidth:.196, collar:'Round neck', sleeve:'Sleeveless', edge:'Clean finish', pocket:'None', motif:'None', placement:'Hem', fabric:'Raw silk' }
]
export const palette = [
  ['Forest','#31584c'],['Oxblood','#782f45'],['Midnight','#333642'],['Sand','#b7ad98'],
  ['Ivory','#e1d5bc'],['Indigo','#404f78'],['Saffron','#a96535'],['Rosewood','#854251']
]
export const threads = [['Antique gold','#d4b981'],['Ivory','#e8dac0'],['Silver','#a5b6cb'],['Copper','#c68864'],['Tonal green','#718d79']]
export const collections = [
  { id:'heritage', name:'Royal Heritage', description:'Forest silk, antique gold and deep wine.', colors:['#31584c','#d4b981','#782f45'], template:'kurti', fabric:'Raw silk' },
  { id:'midnight', name:'Midnight Formal', description:'Ink wool, cool silver and evening blue.', colors:['#333642','#a5b6cb','#404f78'], template:'blazer', fabric:'Wool twill' },
  { id:'botanical', name:'Botanical Study', description:'Sage, dusty rose and soft lavender.', colors:['#638271','#dbaeb6','#8b80a6'], template:'dress', fabric:'Cotton' },
  { id:'bridal', name:'Bridal Trousseau', description:'Rosewood, old gold and warm ivory.', colors:['#854251','#ceac72','#e1d5bc'], template:'lehenga', fabric:'Raw silk' }
]
export const options = {
  sleeve:['Sleeveless','Short','Three-quarter','Full length'],
  edge:['Clean finish','Tonal stitch','Gold piping','Contrast band'],
  pocket:['None','Welt','Patch','Flap'],
  shoulder:['None','Left','Right','Both'],
  collar:['Stand collar','Spread collar','Notch lapel','Round neck','V neck'],
  fabric:['Raw silk','Cotton','Velvet','Wool twill','Linen'],
  motif:['None','Botanical','Geometric','Scattered florals'],
  placement:['Placket','Chest','Sleeve cuffs','Hem','Back']
}
export const limits = { length:[80,120], pocketSize:[70,130], motifPosition:[-60,60], motifScale:[65,145] }
export const templateById = id => templates.find(template => template.id === id) ?? templates[0]
export function createDesign(id = 'kurti') {
  const t = templateById(id)
  return {
    version:2, parts:{}, template:t.id, name:t.name, color:t.color, thread:'#d4b981', sleeve:t.sleeve, edge:t.edge,
    pocket:t.pocket, pocketSide:'Left', shoulder:'None', collar:t.collar, fabric:t.fabric,
    motif:t.motif, placement:t.placement, length:100, pocketSize:100, motifPosition:0, motifScale:100,
    collection:t.id === 'kurti' ? 'heritage' : null
  }
}
export function normalize(input) {
  const d = createDesign(input?.template)
  for (const [key, values] of Object.entries(options)) {
    if (values.includes(input?.[key])) d[key] = input[key]
  }
  for (const [key, [min,max]] of Object.entries(limits)) {
    if (Number.isFinite(input?.[key])) d[key] = Math.max(min, Math.min(max, Math.round(input[key])))
  }
  for (const key of ['color','thread']) if (/^#[0-9a-f]{6}$/i.test(input?.[key])) d[key] = input[key].toLowerCase()
  if (['Left','Right','Both'].includes(input?.pocketSide)) d.pocketSide = input.pocketSide
  if (input?.collection === null || collections.some(c => c.id === input?.collection)) d.collection = input.collection
  if (typeof input?.name === 'string') d.name = input.name.trim().slice(0,48) || d.name
  d.parts = normalizePartEdits(d,input?.parts)
  return d
}
export function editPart(design, id, patch) {
  const parts = {...design.parts}
  if (patch === null) delete parts[id]
  else parts[id] = {...parts[id],...patch}
  return normalize({...design,parts})
}
export function updateDesign(design, patch) {
  const next = normalize({...design,...patch})
  if (next.sleeve === 'Sleeveless') {
    if (next.placement === 'Sleeve cuffs') next.placement = 'Hem'
    next.shoulder = 'None'
  }
  return next
}
export function applyCollection(design, collection) {
  return updateDesign(design, { collection:collection.id, color:collection.colors[0], thread:collection.colors[1], fabric:collection.fabric })
}
export function createHistory(initial, id) {
  const past = []
  const future = []
  let current = {design:normalize(initial),id}
  return {
    get current() { return current.design },
    get id() { return current.id },
    get canUndo() { return past.length > 0 },
    get canRedo() { return future.length > 0 },
    commit(next, id = current.id) {
      if (id === current.id && JSON.stringify(next) === JSON.stringify(current.design)) return false
      past.push(current)
      if (past.length > 80) past.shift()
      current = {design:next,id}
      future.length = 0
      return true
    },
    undo() {
      if (!past.length) return false
      future.push(current)
      current = past.pop()
      return true
    },
    redo() {
      if (!future.length) return false
      past.push(current)
      current = future.pop()
      return true
    }
  }
}
