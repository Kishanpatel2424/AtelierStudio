import { tau, clamp, lerp, mix, add, mul, range, smooth } from './mesh-builder.mjs'

function interpolate(profiles,y,column) {
  if(y<=profiles[0][0]) return profiles[0][column]
  if(y>=profiles.at(-1)[0]) return profiles.at(-1)[column]
  const i=profiles.findIndex(p=>p[0]>y)-1, p=profiles[i], q=profiles[i+1]
  const a=profiles[Math.max(0,i-1)], b=profiles[Math.min(profiles.length-1,i+2)]
  const dy=q[0]-p[0], t=(y-p[0])/dy
  const m1=(q[column]-a[column])/(q[0]-a[0])*dy
  const m2=(b[column]-p[column])/(b[0]-p[0])*dy
  return (2*t**3-3*t*t+1)*p[column]+(t**3-2*t*t+t)*m1+(-2*t**3+3*t*t)*q[column]+(t**3-t*t)*m2
}

export function buildShell(mesh, spec, detail, design, appearance) {
  const { look, edgeStyle, lining, liningColor, collarLook, gold } = appearance
  const { profiles, hasNeck: neck, frontId, backId, hemId } = spec
  const first=profiles[0][0], last=profiles.at(-1)[0], length=spec.lengthAdjustable?design.length/100:1
  const shellFront=look(frontId), shellBack=look(backId)
  const shellSeam=mix(shellFront.base,[.75,.70,.60],.19)
  const edge=edgeStyle(hemId,shellFront)
  const collarSize=collarLook.size/100
  const neckDrop={ 'Round neck':.20,'V neck':.32,'Notch lapel':.12,'Stand collar':.026,'Spread collar':.075 }[collarLook.style]*collarSize
  const radial = (angle,originalY,offset=0) => {
    const low=1-clamp((originalY-first)/(last-first),0,1)
    const face=Math.max(0,Math.cos(angle))
    const fold=spec.foldAmplitude*low**1.15
    const wave=Math.cos(angle*spec.foldFrequency+low*1.4)+.42*Math.sin(angle*17-low*3.2)
    const width=interpolate(profiles,originalY,1)+fold*wave+offset
    const depth=interpolate(profiles,originalY,2)+fold*wave+offset
    let y=last+(originalY-last)*length
    if(neck && originalY>last-.32) {
      const center=collarLook.style==='V neck'?face**11:face**3
      y-=smooth((originalY-last+.32)/.32)*neckDrop*center
    }
    if(originalY<first+.20) y+=(1-clamp((originalY-first)/.20,0,1))*(spec.tailoredHem?.047*Math.cos(angle*2):.012*Math.sin(angle*7))
    return [Math.sin(angle)*width,y,Math.cos(angle)*depth]
  }
  const front=(x,y,offset=.014,back=false)=>{
    const width=interpolate(profiles,y,1)
    const a=Math.asin(clamp(x/width,-.92,.92))
    return radial(back?Math.PI-a:a,y,offset)
  }
  const rows=Math.round(85*detail), columns=Math.round(108*detail)
  for(const [id, angle, style] of [[frontId,-Math.PI/2,shellFront],[backId,Math.PI/2,shellBack]]){
    mesh.part(id)
    mesh.surface((u,v)=>radial(angle+u*Math.PI,lerp(first,last,v)),rows,Math.max(18,Math.round(columns/2)),style.fabricColor,style.material)
  }
  if(lining.visible==='Visible'){
    mesh.part('lining')
    mesh.surface((u,v)=>{
      const p=radial(u*tau,lerp(first,first+.135,v))
      return [p[0]*.974,p[1]+v*.012,p[2]*.955]
    },10,columns,liningColor,lining.material,true)
  }
  mesh.part(hemId)
  const hemPositions=edge.finish==='Contrast band'?[.025,.048,.072]:
    edge.finish==='Gold piping'?[.031,.071]:[.021]
  for(const offset of hemPositions){
    mesh.tube(range(columns,f=>radial(f*tau,first+offset,.006)),offset===.071?edge.radius*.46:edge.radius,edge.trimColor,edge.material)
  }
  if(spec.panelSeamEnd!==null) {
    for(let i=0;i<10;i++) {
      const angle=i*tau/10
      const onFront=Math.cos(angle)>=0
      mesh.part(onFront?frontId:backId)
      const style=onFront?shellFront:shellBack
      mesh.tube(range(35,f=>radial(angle,lerp(first+.08,spec.panelSeamEnd,f),.003)),.0037,mix(style.base,[.75,.70,.60],.19),style.material)
    }
  }
  if(neck) {
    if(lining.visible==='Visible'){
      mesh.part('lining')
      mesh.surface((u,v)=>{
        const p=radial(u*tau,last-v*.12)
        return [p[0]*(.97-.10*v),p[1]-.006,p[2]*(.95-.20*v)]
      },13,columns,liningColor,lining.material,true)
    }
    mesh.part('collar')
    const collarTrim=design.parts?.collar?.color?collarLook.fabricColor:design.edge==='Gold piping'?gold:shellSeam
    mesh.tube(range(columns,f=>radial(f*tau,last,.004)),.009*collarSize,collarTrim,collarLook.material)
    if(collarLook.style==='Stand collar') {
      const collar=(u,v)=>{
        const p=radial(.105+u*(tau-.21),last,.005)
        return [p[0]*(1+.07*v),p[1]+v*.115*collarSize,p[2]*(1-.095*v)]
      }
      mesh.surface(collar,10,82,collarLook.fabricColor,collarLook.material)
      mesh.tube(range(82,f=>collar(f,.97)),.008,collarTrim,collarLook.material)
      if(lining.visible==='Visible'){
        mesh.part('lining')
        mesh.surface((u,v)=>{const p=collar(u,v);return [p[0]*.93,p[1]-.004,p[2]*.93]},10,82,liningColor,lining.material,true)
      }
    }
    if(collarLook.style==='Round neck'||collarLook.style==='V neck') {
      mesh.tube(range(columns,f=>radial(f*tau,last-.04,.008)),.01*collarSize,collarTrim,collarLook.material)
    }
  }
  return { radial,front,first,last }
}

export function addPanel(mesh, top, outline, color, material, depth=.018) {
  const center=outline.reduce((v,p)=>add(v,p),[0,0]).map(x=>x/outline.length)
  const edgeAt=u=>{
    const k=(u%1+1)%1*outline.length, i=Math.floor(k)
    return mix(outline[i],outline[(i+1)%outline.length],k-i)
  }
  mesh.surface((u,v)=>{
    const [x,y]=mix(center,edgeAt(u),v)
    return top.front(x,y,depth)
  },6,outline.length*6,color,material,true)
  mesh.tube(range(outline.length*6,f=>top.front(...edgeAt(f),depth+.004)),.0045,mul(color,.78),material)
}
