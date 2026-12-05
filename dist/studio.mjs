import { templates, templateById, palette, threads, options, limits, collections, createDesign, normalize, updateDesign, editPart, applyCollection, createHistory } from './model.mjs'
import { garmentMesh } from './garment.mjs'
import { renderer } from './render.mjs'
import { softwareRenderer } from './software.mjs'
import { parts, partById, partFields, partSettings, partState, garmentParts, counterpart } from './parts.mjs'
import { pickPart } from './camera.mjs'

const $ = id => document.getElementById(id)
const paths = {
  lock:'<rect x="6" y="10" width="12" height="10" rx="2"/><path d="M9 10V7a3 3 0 0 1 6 0v3m-3 4v2"/>',
  save:'<path d="M6 4h12v16l-6-3.4L6 20z"/>',
  edit:'<path d="m6 16-.8 3.8L9 19l10-10-3-3L6 16zm8-8 3 3"/>',
  undo:'<path d="M9 6 4 11l5 5m-5-5h10a5 5 0 0 1 5 5v2"/>',
  redo:'<path d="m15 6 5 5-5 5m5-5H10a5 5 0 0 0-5 5v2"/>',
  download:'<path d="M12 3v12m-4-4 4 4 4-4M5 16v4h14v-4"/>',
  cube:'<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3zm0 9v9m-8-13.5 8 4.5 8-4.5"/>',
  tune:'<path d="M4 7h8m4 0h4M4 12h3m4 0h9M4 17h10m4 0h2"/><circle cx="14" cy="7" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="16" cy="17" r="2"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  minus:'<path d="M5 12h14"/>',
  reset:'<path d="M6 8a7 7 0 1 1-.4 7m.4-7V4m0 4h4"/>',
  fullscreen:'<path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5"/>',
  camera:'<rect x="3" y="7" width="18" height="13" rx="2"/><path d="m8 7 1.5-3h5L16 7"/><circle cx="12" cy="13.5" r="3"/>',
  check:'<path d="m5 12 4 4 10-9"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/>',
  layers:'<path d="m12 3 9 5-9 5-9-5 9-5zm9 9-9 5-9-5m18 4-9 5-9-5"/>'
}
const icon = key => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${paths[key]}</svg>`
const escape = text => String(text).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))

function read(key) {
  try { return JSON.parse(localStorage.getItem('atelier-studio:v1:'+key)) } catch { return null }
}
function write(key,value) {
  try { localStorage.setItem('atelier-studio:v1:'+key,JSON.stringify(value));return true } catch { return false }
}
const draft = read('draft')
let saved = read('designs')
if(!Array.isArray(saved)) saved=[]
saved=saved.filter(item=>item?.id && item?.design).slice(0,32)
const history = createHistory(updateDesign(normalize(draft?.design),{}), typeof draft?.id==='string'?draft.id:makeId())
let localOK = true
let filter = 'All'
let libraryView = 'parts'
let selectedPart = null
let currentMesh
let activeTab = 'construction'
let page = 'studio'
let selectedView = 'Orbit'
let toastTimeout
let previewFrame
const thumbnailCache = new Map()
const tabs = [
  ['construction','Construction'],['fabric','Fabric'],['embroidery','Embroidery']
]
const presets = {
  Front:{yaw:0,pitch:.04}, Side:{yaw:Math.PI/2,pitch:.06},
  Back:{yaw:Math.PI,pitch:.04}, Detail:{yaw:-.27,pitch:.05,zoom:1.54,target:.49}
}
const camera={yaw:-.22,pitch:.065,zoom:1,target:-.23,scale:1.68}
let canvas=$('garment-view')
let live
try { live=renderer(canvas) } catch(error) { console.warn('WebGL initialization failed.',error) }
if(!live){
  const fallback=canvas.cloneNode()
  canvas.replaceWith(fallback)
  canvas=fallback
  live=softwareRenderer(canvas)
}
let thumbCanvas,thumbRenderer
if(live){
  thumbCanvas=document.createElement('canvas')
  thumbCanvas.width=320;thumbCanvas.height=360
  thumbRenderer=live.software?softwareRenderer(thumbCanvas):renderer(thumbCanvas,{preserve:true})
}
$('stage-error').hidden=Boolean(live)
canvas.hidden=!live
$('stage-tools').hidden=!live
$('view-buttons').hidden=!live
$('view-hint').hidden=!live

function makeId() {
  return globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)
}
function saveDraft() {
  localOK=write('draft',{id:history.id,design:history.current})
}
function toast(message) {
  const el=$('toast')
  el.textContent=message
  el.hidden=false
  clearTimeout(toastTimeout)
  toastTimeout=setTimeout(()=>{el.hidden=true},3500)
}
function thumbnail(d, cacheKey) {
  if(!thumbRenderer)return ''
  if(thumbnailCache.has(cacheKey))return thumbnailCache.get(cacheKey)
  thumbRenderer.setMesh(garmentMesh(d,.44))
  thumbRenderer.draw({yaw:-.29,pitch:.086,target:-.18,scale:1.62})
  const url=thumbCanvas.toDataURL()
  if(thumbnailCache.size>=70)thumbnailCache.clear()
  thumbnailCache.set(cacheKey,url)
  return url
}
function themeImage(d,key) {
  const url=thumbnail(d,key)
  return url?`<img src="${url}" alt="" decoding="async">`:''
}
function setView(name) {
  Object.assign(camera,{zoom:1,target:-.23},presets[name])
  selectedView=name
  drawCamera()
  syncCameraText()
}
function drawCamera() { if (live)live.draw(camera,selectedPart?.number) }
function syncCameraText() {
  for(const button of $('view-buttons').querySelectorAll('button')) button.setAttribute('aria-pressed',String(button.dataset.view===selectedView))
  $('stage-angle').textContent=selectedView==='Orbit'?'Free orbit':selectedView+' view'
}
function updateMesh(design) {
  if (!live) return
  currentMesh=garmentMesh(design,live.software ? .63 : 1)
  live.setMesh(currentMesh)
  drawCamera()
}
function resize() {
  if(!live) return
  const box=canvas.getBoundingClientRect()
  if(!box.width||!box.height)return
  const pixel=live.software?Math.min(1.35,850/Math.max(box.width,box.height)):Math.min(window.devicePixelRatio||1,2.5)
  const width=Math.round(box.width*pixel),height=Math.round(box.height*pixel)
  if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
  drawCamera()
}
new ResizeObserver(resize).observe($('stage'))

function renderTemplates() {
  $('template-filters').innerHTML=['All','Indian','Western'].map(name=>`<button data-filter="${name}" aria-pressed="${filter===name}">${name}</button>`).join('')
  const list=templates.filter(t=>filter==='All'||t.family===filter)
  if(libraryView==='templates')$('template-count').textContent=`${list.length} styles`
  $('template-list').innerHTML=list.map(t=>`<button class="template" data-template="${t.id}" aria-pressed="${history.current.template===t.id}"><span class="template-image">${themeImage(createDesign(t.id),t.id)}</span><span class="template-text"><strong>${t.name}</strong><small>${t.fit}</small></span></button>`).join('')
}
function renderLayers(){
  const d=history.current, available=garmentParts(d)
  const useLayers=libraryView==='parts'
  $('template-filters').hidden=useLayers
  $('template-list').hidden=useLayers
  $('part-list').hidden=!useLayers
  $('template-count').textContent=useLayers?`${available.length} parts`:`${$('template-list').children.length} styles`
  for(const button of $('library-switch').querySelectorAll('button')){
    button.setAttribute('aria-pressed',String(button.dataset.library===libraryView))
  }
  const item=part=>{
    const status=partState(d,part.id)
    return `<button type="button" class="part-button" data-part="${part.id}" aria-pressed="${selectedPart?.id===part.id}"><span>${part.label}</span>${status==='Visible'?'':`<small>${status}</small>`}</button>`
  }
  $('part-list').innerHTML=`<button type="button" class="part-button all-parts" data-part="" aria-pressed="${!selectedPart}">${icon('layers')} Whole garment</button>
    <h3>Construction</h3>${available.filter(p=>p.kind!=='embroidery').map(item).join('')}
    <h3>Embroidery</h3>${available.filter(p=>p.kind==='embroidery').map(item).join('')}`
}

function selectPart(id,{layerFocus=false}={}){
  selectedPart=partById[id]??null
  if(selectedPart)libraryView='parts'
  renderLayers()
  renderInspector()
  drawCamera()
  const item=$('part-list').querySelector(`[data-part="${selectedPart?.id??''}"]`)
  if(layerFocus)item?.focus({preventScroll:true})
  if(selectedPart&&item){
    const list=$('part-list')
    if(item.offsetTop<list.scrollTop)list.scrollTop=item.offsetTop
    if(item.offsetTop+item.offsetHeight>list.scrollTop+list.clientHeight){
      list.scrollTop=item.offsetTop+item.offsetHeight-list.clientHeight
    }
  }
}

function selectedControls(part,design){
  const values=partSettings(design,part.id)
  const state=partState(design,part.id)
  const side=part.id.split('-')[0]
  const fields=part.fields.map(key=>{
    const spec=partFields[key]
    if(spec.range)return rangeField(key,spec.label,values[key],'%',spec.range)
    if(spec.color){
      const colors=['edge','button','embroidery'].includes(part.kind)?threads:palette
      return swatchField(key,part.kind==='embroidery'?'Thread color':spec.label,colors,values[key])
    }
    const label={pocket:'Pocket style',collar:'Collar style',embroidery:'Motif',button:'Button shape'}
    return selectField(key,key==='style'?label[part.kind]??spec.label:spec.label,values[key],spec.values??part.styles)
  }).join('')
  const mirror=counterpart(part.id)
  return `<div class="part-title"><h3 id="part-title">${part.label}</h3>
    <button type="button" class="icon-button" data-clear-part aria-label="Return to whole garment" title="Return to whole garment">${icon('layers')}</button></div>
    ${state==='Needs sleeve'?`<p class="part-note">Add the ${side} sleeve to show this layer. <button type="button" data-part-jump="${side}-sleeve">Edit sleeve</button></p>`:''}
    ${fields}
    <div class="part-actions">${mirror?`<button type="button" class="button secondary" data-mirror-part>Copy to ${mirror.split('-')[0]} side</button>`:''}
    ${design.parts?.[part.id]?`<button type="button" class="button secondary" data-reset-part>Reset part</button>`:''}</div>`
}
function selectField(key,label,current,values=options[key]){
  return '<div class="control"><label for="field-'+key+'">'+label+'</label><select id="field-'+key+'" data-key="'+key+'">'+values.map(v=>`<option${v===current?' selected':''}>${v}</option>`).join('')+'</select></div>'
}
function rangeField(key,label,current,suffix='%',bounds=limits[key]) {
  const [min,max]=bounds
  return `<div class="control"><div class="range-label"><label for="field-${key}">${label}</label><output for="field-${key}" id="output-${key}">${current}${suffix}</output></div><input type="range" min="${min}" max="${max}" value="${current}" data-key="${key}" data-unit="${suffix}" id="field-${key}"></div>`
}
function swatchField(key,label,colors,current){
  const name=colors.find(pair=>pair[1]===current)?.[0]??'Custom'
  return `<div class="control"><span class="control-label">${label}</span><div class="swatches" role="group" aria-label="${label} swatches">${colors.map(([name,value])=>`<button class="swatch" data-swatch="${key}" data-value="${value}" aria-label="${name}" title="${name}" aria-pressed="${value===current}" style="--swatch:${value}">${value===current?icon('check'):''}</button>`).join('')}</div></div>
  <div class="control color-line"><label for="field-${key}">${name} <span class="short-help">${current.toUpperCase()}</span></label><input type="color" id="field-${key}" data-key="${key}" value="${current}" aria-label="Custom ${label.toLowerCase()} color"></div>`
}
function renderInspector() {
  const d=history.current, panel=$('inspector-body')
  const label=$('stage-selection')
  label.hidden=!selectedPart
  label.textContent=selectedPart?.label??''
  $('inspector-tabs').hidden=Boolean(selectedPart)
  if(selectedPart){
    panel.setAttribute('role','region')
    panel.setAttribute('aria-labelledby','part-title')
    panel.innerHTML=selectedControls(selectedPart,d)
    return
  }
  panel.setAttribute('role','tabpanel')
  $('inspector-tabs').innerHTML=tabs.map(([id,name])=>`<button role="tab" id="tab-${id}" data-tab="${id}" aria-controls="inspector-body" aria-selected="${id===activeTab}" tabindex="${id===activeTab?0:-1}">${name}</button>`).join('')
  panel.setAttribute('aria-labelledby','tab-'+activeTab)
  if(activeTab==='construction'){
    panel.innerHTML=selectField('sleeve','Sleeve length',d.sleeve)
      +selectField('collar','Neckline / collar',d.collar)
      +selectField('edge','Edge finish',d.edge)
      +`<div class="settings-divider">${selectField('pocket','Pocket style',d.pocket)}
      ${d.pocket==='None'?'':`<div class="settings-row">${selectField('pocketSide','Pocket side',d.pocketSide,['Left','Right','Both'])}${rangeField('pocketSize','Pocket size',d.pocketSize)}</div>`}
      ${d.sleeve==='Sleeveless'?'':selectField('shoulder','Shoulder patches',d.shoulder)}
      </div>${rangeField('length','Garment length',d.length)}`
  }else if(activeTab==='fabric'){
    panel.innerHTML=selectField('fabric','Material',d.fabric)
      +swatchField('color','Fabric color',palette,d.color)
      +swatchField('thread','Trim color',threads,d.thread)
  }else{
    const placements=d.sleeve==='Sleeveless'?options.placement.filter(p=>p!=='Sleeve cuffs'):options.placement
    panel.innerHTML=selectField('motif','Motif',d.motif)
      +(d.motif==='None'?'<p class="short-help">Select a motif to place embroidery on the garment.</p>'
        :selectField('placement','Placement',d.placement,placements)
          +rangeField('motifPosition','Placement offset',d.motifPosition)
          +rangeField('motifScale','Motif size',d.motifScale)
          +swatchField('thread','Thread color',threads,d.thread))
  }
}
function renderHeader() {
  const d=history.current, t=templateById(d.template), theme=collections.find(c=>c.id===d.collection)
  $('design-title').textContent=d.name
  $('breadcrumb-family').textContent=t.family+' wear'
  $('draft-status').innerHTML=localOK?icon('check')+' Local draft':icon('info')+' Draft in memory'
  $('undo').disabled=!history.canUndo
  $('redo').disabled=!history.canRedo
  $('garment-summary').textContent=`${t.name}  ·  ${d.fabric}${theme?'  ·  '+theme.name:''}`
  $('render-summary').innerHTML=live?icon('cube')+' Live 3D · 2160 × 2700 PNG':'Preview unavailable'
}
function renderCollections() {
  const d=history.current
  $('collection-grid').innerHTML=collections.map(c=>{
    const featured=applyCollection(createDesign(c.template),c)
    return `<article class="collection-card${d.collection===c.id?' current':''}"><div class="collection-visual" style="--backdrop:${c.colors[1]}">${themeImage(featured,'theme:'+c.id)}</div>
      <div class="collection-palette" aria-label="Collection palette">${c.colors.map(color=>`<span style="background:${color}"></span>`).join('')}</div>
      <div class="collection-copy"><h2>${c.name}</h2><p>${c.description}</p>
      <div class="collection-actions"><button class="button primary" data-apply="${c.id}" aria-label="Apply ${c.name} palette">Apply palette</button><button class="button secondary" data-featured="${c.id}" aria-label="Start with ${c.name} featured garment">Start with look</button></div></div></article>`
  }).join('')
  $('saved-grid').innerHTML=saved.length?saved.map(item=>{
    const d=normalize(item.design), t=templateById(d.template)
    return `<button class="saved-card" data-open="${escape(item.id)}"><span class="template-image">${themeImage(d,'saved:'+item.id+':'+item.updated)}</span><span><strong>${escape(d.name)}</strong><small>${t.family} · ${t.name}</small></span></button>`
  }).join(''):'<p class="empty">Save a design from the studio to add it here.</p>'
}
function commit(next,focus,id) {
  cancelAnimationFrame(previewFrame)
  const originalId=history.id
  if(!history.commit(next,id)){
    updateMesh(history.current)
    return
  }
  if(history.id!==originalId)selectedPart=null
  saveDraft()
  renderHeader()
  renderTemplates()
  renderLayers()
  renderInspector()
  updateMesh(history.current)
  if(focus)document.getElementById(focus)?.focus({preventScroll:true})
}
function navigate(next) {
  page=next
  const studio=page==='studio'
  $('workspace').hidden=!studio
  $('collection-page').hidden=studio
  for(const [id,active] of [['studio-nav',studio],['collections-nav',!studio]]){
    if(active)$(id).setAttribute('aria-current','page')
    else $(id).removeAttribute('aria-current')
  }
  if(studio)requestAnimationFrame(resize)
  else renderCollections()
}
function restore(action) {
  const originalId=history.id
  if(!history[action]())return
  if(history.id!==originalId)selectedPart=null
  saveDraft();renderHeader();renderTemplates();renderLayers();renderInspector();updateMesh(history.current)
  if(page==='collections')renderCollections()
  toast(action==='undo'?'Change undone.':'Change restored.')
}
function saveDesign() {
  const design=history.current
  const next=[{id:history.id,design,updated:Date.now()},...saved.filter(item=>item.id!==history.id)].slice(0,32)
  if(write('designs',next)){
    saved=next;saveDraft();renderHeader()
    if(page==='collections')renderCollections()
    toast('Design saved to your collection on this browser.')
  }else toast('Storage is unavailable. Export the design to keep a copy.')
}
function filename(){
  return history.current.name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'atelier-design'
}
function download(blob, extension){
  if(!blob){toast('The file could not be created.');return}
  const link=document.createElement('a')
  const url=URL.createObjectURL(blob)
  link.href=url
  link.download=filename()+'.'+extension
  link.click()
  setTimeout(()=>URL.revokeObjectURL(url),1200)
}
function exportPNG() {
  if(!live)return
  const button=$('hd-export')
  button.disabled=true
  button.setAttribute('aria-busy','true')
  toast('Rendering high-definition preview…')
  requestAnimationFrame(()=>{
    let output
    try{
      const source=document.createElement('canvas')
      source.width=2160;source.height=2700
      const render=live.software?softwareRenderer(source):renderer(source,{preserve:true})
      if(!render)throw Error('WebGL is unavailable')
      render.setMesh(garmentMesh(history.current,1.45))
      render.draw(camera)
      output=document.createElement('canvas')
      output.width=source.width;output.height=source.height
      const ctx=output.getContext('2d'), w=output.width,h=output.height
      const gradient=ctx.createRadialGradient(w*.49,h*.39,w*.12,w*.49,h*.47,h*.69)
      gradient.addColorStop(0,'#eee7db')
      gradient.addColorStop(.62,'#e7dece')
      gradient.addColorStop(1,'#c6b8a1')
      ctx.fillStyle=gradient;ctx.fillRect(0,0,w,h)
      if(camera.zoom<1.24){
        ctx.save();ctx.filter='blur(38px)';ctx.fillStyle='#6c5f4740';ctx.beginPath()
        ctx.ellipse(w*.5,h*.86,w*.25,h*.025,0,0,Math.PI*2);ctx.fill();ctx.restore()
      }
      ctx.drawImage(source,0,0)
      render.dispose()
      output.toBlob(blob=>{download(blob,'png');if(blob)toast('2160 × 2700 PNG exported.')},'image/png')
    }catch(error){console.error(error);toast('Unable to export the 3D preview in this browser.')}
    finally{button.disabled=false;button.removeAttribute('aria-busy')}
  })
}

$('privacy').innerHTML=icon('lock')+' Private studio'
$('save-design').innerHTML=icon('save')+' Save design'
$('rename').innerHTML=icon('edit')
$('undo').innerHTML=icon('undo')
$('redo').innerHTML=icon('redo')
$('export-config').innerHTML=icon('download')+' Export design'
$('stage-title').innerHTML=icon('cube')+' Live 3D'
$('inspector-icon').innerHTML=icon('tune')
function stageButton(id,label,symbol){
  return `<button class="icon-button" id="${id}" aria-label="${label}" title="${label}">${icon(symbol)}</button>`
}
$('stage-tools').innerHTML = stageButton('zoom-in','Zoom in','plus')+stageButton('zoom-out','Zoom out','minus')
  +stageButton('reset-view','Reset camera','reset')+stageButton('fullscreen','Fullscreen preview','fullscreen')+stageButton('hd-export','Download HD PNG','camera')
$('view-buttons').innerHTML=Object.keys(presets).map(name=>`<button data-view="${name}" aria-pressed="false">${name}</button>`).join('')
document.querySelector('.brand').addEventListener('click',event=>{event.preventDefault();navigate('studio')})
$('studio-nav').addEventListener('click',()=>navigate('studio'))
$('collections-nav').addEventListener('click',()=>navigate('collections'))
$('save-design').addEventListener('click',saveDesign)
$('undo').addEventListener('click',()=>restore('undo'))
$('redo').addEventListener('click',()=>restore('redo'))
$('rename').addEventListener('click',()=>{
  $('design-name').value=history.current.name
  $('rename-dialog').showModal()
  $('design-name').select()
})
$('cancel-rename').addEventListener('click',()=>$('rename-dialog').close())
$('rename-form').addEventListener('submit',event=>{
  event.preventDefault()
  const name=$('design-name').value.trim()
  if(!name)return
  commit(updateDesign(history.current,{name}))
  $('rename-dialog').close()
})
$('export-config').addEventListener('click',()=>{
  const json=JSON.stringify(history.current,null,2)
  download(new Blob([json],{type:'application/json'}),'json')
  toast('Design configuration exported.')
})
$('library-switch').addEventListener('click',event=>{
  const button=event.target.closest('[data-library]')
  if(!button)return
  libraryView=button.dataset.library
  renderLayers()
})
$('part-list').addEventListener('click',event=>{
  const button=event.target.closest('[data-part]')
  if(!button)return
  const id=button.dataset.part
  if(id==='back'||id==='skirt-back'||id==='embroidery-back')setView('Back')
  else if(id&&selectedView==='Back')setView('Front')
  selectPart(id,{layerFocus:true})
})
function changeField(key,value) {
  if(selectedPart)return editPart(history.current,selectedPart.id,{[key]:value})
  return updateDesign(history.current,{[key]:value})
}
$('template-filters').addEventListener('click',event=>{
  const button=event.target.closest('[data-filter]')
  if(!button)return
  filter=button.dataset.filter
  renderTemplates()
  $('template-filters').querySelector(`[data-filter="${filter}"]`)?.focus()
})
$('template-list').addEventListener('click',event=>{
  const button=event.target.closest('[data-template]')
  if(!button||button.dataset.template===history.current.template)return
  const selected=button.dataset.template
  commit(createDesign(selected),undefined,makeId())
  setView('Front')
  $('template-list').querySelector(`[data-template="${selected}"]`)?.focus({preventScroll:true})
})
function openTab(id) {
  activeTab=id
  renderInspector()
  $('tab-'+id).focus()
}
$('inspector-tabs').addEventListener('click',event=>{
  const button=event.target.closest('[data-tab]')
  if(button)openTab(button.dataset.tab)
})
$('inspector-tabs').addEventListener('keydown',event=>{
  const index=tabs.findIndex(([id])=>id===activeTab)
  if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return
  const next={ArrowLeft:(index+2)%3,ArrowRight:(index+1)%3,Home:0,End:2}[event.key]
  event.preventDefault()
  openTab(tabs[next][0])
})
$('inspector-body').addEventListener('change',event=>{
  const field=event.target
  if(!field.dataset.key)return
  const key=field.dataset.key
  commit(changeField(key,field.type==='range'?Number(field.value):field.value),field.id)
  if(key==='placement'){
    if(field.value==='Back')setView('Back')
    else if(field.value==='Chest'||field.value==='Placket')setView('Front')
  }
})
$('inspector-body').addEventListener('input',event=>{
  const field=event.target, key=field.dataset.key
  if(!key||!['range','color'].includes(field.type))return
  const value=field.type==='range'?Number(field.value):field.value
  const output=$('output-'+key)
  if(output)output.textContent=value+field.dataset.unit
  cancelAnimationFrame(previewFrame)
  previewFrame=requestAnimationFrame(()=>updateMesh(changeField(key,value)))
})
$('inspector-body').addEventListener('click',event=>{
  const target=event.target
  if(target.closest('[data-clear-part]')){
    selectPart(null)
    $('tab-'+activeTab).focus()
    return
  }
  const jump=target.closest('[data-part-jump]')
  if(jump){selectPart(jump.dataset.partJump,{layerFocus:true});return}
  if(selectedPart&&target.closest('[data-reset-part]')){
    commit(editPart(history.current,selectedPart.id,null))
    $('part-title').scrollIntoView({block:'nearest'})
    $('inspector-body').focus({preventScroll:true})
    return
  }
  if(selectedPart&&target.closest('[data-mirror-part]')){
    const other=counterpart(selectedPart.id)
    commit(editPart(history.current,other,partSettings(history.current,selectedPart.id)))
    $('inspector-body').querySelector('[data-mirror-part]')?.focus({preventScroll:true})
    toast('Settings copied to the '+other.split('-')[0]+' side.')
    return
  }
  const button=target.closest('[data-swatch]')
  if(!button)return
  const key=button.dataset.swatch,value=button.dataset.value
  commit(changeField(key,value))
  $('inspector-body').querySelector(`[data-swatch="${key}"][data-value="${value}"]`)?.focus({preventScroll:true})
})
$('collection-grid').addEventListener('click',event=>{
  const button=event.target.closest('[data-apply],[data-featured]')
  if(!button)return
  const c=collections.find(c=>c.id===(button.dataset.apply??button.dataset.featured))
  if(!c)return
  commit(applyCollection(button.dataset.featured?createDesign(c.template):history.current,c),undefined,button.dataset.featured?makeId():undefined)
  navigate('studio')
  if(button.dataset.featured)setView('Front')
  $('studio-nav').focus()
  toast(c.name+' palette applied.')
})
$('saved-grid').addEventListener('click',event=>{
  const button=event.target.closest('[data-open]')
  const item=saved.find(s=>s.id===button?.dataset.open)
  if(!item)return
  commit(updateDesign(normalize(item.design),{}),undefined,item.id)
  saveDraft()
  navigate('studio')
  setView('Front')
  $('studio-nav').focus()
  toast('Saved design opened.')
})
function zoom(factor){
  camera.zoom=Math.max(.65,Math.min(2.75,camera.zoom*factor))
  drawCamera()
}
$('view-buttons').addEventListener('click',event=>{
  const button=event.target.closest('[data-view]')
  if(button)setView(button.dataset.view)
})
$('zoom-in').addEventListener('click',()=>zoom(1.17))
$('zoom-out').addEventListener('click',()=>zoom(1/1.17))
$('reset-view').addEventListener('click',()=>setView('Front'))
$('hd-export').addEventListener('click',exportPNG)
$('fullscreen').addEventListener('click',async()=>{
  try {
    if(document.fullscreenElement)await document.exitFullscreen()
    else await $('stage').requestFullscreen()
  }catch{toast('Fullscreen is unavailable in this browser.')}
})
let pointer
const dragThreshold=5
canvas.addEventListener('pointerdown',event=>{
  if(event.button!==0||pointer)return
  pointer={id:event.pointerId,x:event.clientX,y:event.clientY,moved:false}
  canvas.focus({preventScroll:true})
  canvas.setPointerCapture(event.pointerId)
})
canvas.addEventListener('pointermove',event=>{
  if(pointer?.id!==event.pointerId)return
  const dx=event.clientX-pointer.x,dy=event.clientY-pointer.y
  if(!pointer.moved&&Math.hypot(dx,dy)<dragThreshold)return
  pointer.moved=true
  rotate(dx*.009,dy*.006)
  pointer.x=event.clientX;pointer.y=event.clientY
})
canvas.addEventListener('pointerup',event=>{
  if(pointer?.id!==event.pointerId)return
  const {moved,x,y}=pointer
  pointer=null
  if(moved||Math.hypot(event.clientX-x,event.clientY-y)>=dragThreshold)return
  const box=canvas.getBoundingClientRect()
  const id=pickPart(currentMesh,camera,box.width,box.height,event.clientX-box.left,event.clientY-box.top)
  selectPart(parts[id-1]?.id)
})
for(const name of ['lostpointercapture','pointercancel'])canvas.addEventListener(name,event=>{
  if(pointer?.id===event.pointerId)pointer=null
})
function rotate(yaw,pitch){
  if(!yaw&&!pitch)return
  camera.yaw=(camera.yaw+yaw)%(2*Math.PI)
  camera.pitch=Math.max(-1.18,Math.min(1.18,camera.pitch+pitch))
  selectedView='Orbit'
  syncCameraText()
  drawCamera()
}
canvas.addEventListener('wheel',event=>{
  event.preventDefault()
  zoom(Math.exp(-Math.max(-150,Math.min(150,event.deltaY))*.0018))
},{passive:false})
canvas.addEventListener('keydown',event=>{
  const actions={
    ArrowLeft:()=>rotate(-.17,0),ArrowRight:()=>rotate(.17,0),ArrowUp:()=>rotate(0,.12),ArrowDown:()=>rotate(0,-.12),
    '+':()=>zoom(1.17),'=':()=>zoom(1.17),'-':()=>zoom(1/1.17),Home:()=>setView('Front'),Escape:()=>selectPart(null)
  }
  if(!actions[event.key])return
  event.preventDefault()
  actions[event.key]()
})
document.addEventListener('keydown',event=>{
  if(!(event.ctrlKey||event.metaKey)||event.key.toLowerCase()!=='z'||event.target.closest('input,textarea,select,[contenteditable]'))return
  event.preventDefault()
  restore(event.shiftKey?'redo':'undo')
})
canvas.addEventListener('webglcontextlost',event=>{
  event.preventDefault()
  $('stage-error').textContent='The 3D preview lost its graphics context. Reload the page to restore it.'
  $('stage-error').hidden=false
})
renderHeader()
renderTemplates()
renderLayers()
renderInspector()
syncCameraText()
updateMesh(history.current)
resize()
