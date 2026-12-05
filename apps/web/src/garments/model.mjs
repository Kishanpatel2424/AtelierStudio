import { options } from './options.mjs'
import { normalizePartEdits } from './parts.mjs'
import { templateById } from './templates/catalog.mjs'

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
export const limits = { length:[80,120], pocketSize:[70,130], motifPosition:[-60,60], motifScale:[65,145] }
export function createDesign(id = 'kurti') {
  const { id: template, name, defaults } = templateById(id)
  return {
    version:2, parts:{}, template, name, color:defaults.color, thread:'#d4b981', sleeve:defaults.sleeve, edge:defaults.edge,
    pocket:defaults.pocket, pocketSide:'Left', shoulder:'None', collar:defaults.collar, fabric:defaults.fabric,
    motif:defaults.motif, placement:defaults.placement, length:100, pocketSize:100, motifPosition:0, motifScale:100,
    collection:defaults.collection ?? null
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
