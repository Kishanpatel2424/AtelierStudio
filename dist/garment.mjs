import { templateById } from './model.mjs'
import { partById, partSettings, buttonCount } from './parts.mjs'

const tau = 2*Math.PI
const clamp = (x,min,max) => Math.max(min,Math.min(max,x))
const lerp = (a,b,t) => a+(b-a)*t
const mix = (a,b,t) => a.map((x,i)=>lerp(x,b[i],t))
const add = (a,b) => a.map((x,i)=>x+b[i])
const sub = (a,b) => a.map((x,i)=>x-b[i])
const mul = (a,k) => a.map(x=>x*k)
const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const unit = v => mul(v,1/(Math.hypot(...v)||1))
const rgb = h => h.slice(1).match(/../g).map(n=>parseInt(n,16)/255)

function builder() {
  const data = []
  let partNumber = 0
  const put = (p,n,c,m) => data.push(...p,...n,...c,m,partNumber)
  return {
    part(id) { partNumber=partById[id].number },
    surface(fn, rows, columns, color, material, flip=false) {
      const nodes = []
      for (let row=0; row<=rows; row++) {
        for(let col=0;col<=columns;col++) {
          const u=col/columns, v=row/rows, d=.0002
          const p=fn(u,v)
          const du=sub(fn(u+d,v),fn(u-d,v))
          const dv=sub(fn(u,v+d),fn(u,v-d))
          const n=unit(mul(cross(du,dv),flip?-1:1))
          nodes.push([p,n,typeof color==='function'?color(u,v):color,material])
        }
      }
      for(let row=0;row<rows;row++) {
        for(let col=0;col<columns;col++) {
          const i=row*(columns+1)+col, j=i+columns+1
          for(const k of [i,i+1,j,j,i+1,j+1]) put(...nodes[k])
        }
      }
    },
    tube(points,radius,color,material,sides=6) {
      if (points.length<2) return
      const rings=points.map((point,i)=>{
        const tangent=unit(sub(points[Math.min(i+1,points.length-1)],points[Math.max(0,i-1)]))
        const ref=Math.abs(tangent[2])>.87?[1,0,0]:[0,0,1]
        const a=unit(cross(tangent,ref)), b=cross(tangent,a)
        return Array.from({length:sides},(_,j)=>{
          const t=j*tau/sides, n=add(mul(a,Math.cos(t)),mul(b,Math.sin(t)))
          return [add(point,mul(n,radius)),n,color,material]
        })
      })
      for(let i=0;i<rings.length-1;i++){
        for(let j=0;j<sides;j++){
          const k=(j+1)%sides
          for(const vertex of [rings[i][j],rings[i][k],rings[i+1][j],rings[i+1][j],rings[i][k],rings[i+1][k]]) put(...vertex)
        }
      }
    },
    mesh() { return new Float32Array(data) }
  }
}
const range = (n,fn) => Array.from({length:n+1},(_,i)=>fn(i/n,i))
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

export function garmentMesh(design, detail=1) {
  const t=templateById(design.template), mesh=builder(), gold=rgb(design.thread)
  const materialOf = name => ['Raw silk','Cotton','Velvet','Wool twill','Linen'].indexOf(name)
  const look = id => {
    const settings=partSettings(design,id)
    const base=rgb(settings.color)
    return {...settings,base,fabricColor:mix(base,[.70,.63,.47],.075),material:materialOf(settings.fabric)}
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
  const set=t.kind==='set', tailored=t.kind==='shirt'||t.kind==='jacket'
  const flow=t.kind==='dress'||set
  const bodice=[[.29,.425,.244],[.41,.445,.268],[.61,.544,.323],[.77,.52,.274],[.9,.389,.221],[.965,.221,.158]]
  const partitions=set?[t.profiles,bodice]:[t.profiles]
  function shell(profiles, index) {
    const first=profiles[0][0], last=profiles.at(-1)[0], length=index===1?1:design.length/100
    const neck=index===1||!set
    const frontId=neck?'front':'skirt-front', backId=neck?'back':'skirt-back'
    const shellFront=look(frontId), shellBack=look(backId)
    const shellSeam=mix(shellFront.base,[.75,.70,.60],.19)
    const hemId=set&&neck?'bodice-hem':'hem'
    const edge=edgeStyle(hemId,shellFront)
    const collarSize=collarLook.size/100
    const neckDrop={ 'Round neck':.20,'V neck':.32,'Notch lapel':.12,'Stand collar':.026,'Spread collar':.075 }[collarLook.style]*collarSize
    const radial = (angle,originalY,offset=0) => {
      const low=1-clamp((originalY-first)/(last-first),0,1)
      const face=Math.max(0,Math.cos(angle))
      const fold=(flow&&index===0?.055:.023)*low**1.15
      const wave=Math.cos(angle*(flow&&index===0?12:9)+low*1.4)+.42*Math.sin(angle*17-low*3.2)
      const width=interpolate(profiles,originalY,1)+fold*wave+offset
      const depth=interpolate(profiles,originalY,2)+fold*wave+offset
      let y=last+(originalY-last)*length
      if(neck && originalY>last-.32) {
        const center=collarLook.style==='V neck'?face**11:face**3
        y-=smooth((originalY-last+.32)/.32)*neckDrop*center
      }
      if(originalY<first+.20) y+=(1-clamp((originalY-first)/.20,0,1))*(tailored?.047*Math.cos(angle*2):.012*Math.sin(angle*7))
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
    if(flow&&index===0) {
      for(let i=0;i<10;i++) {
        const angle=i*tau/10
        const onFront=Math.cos(angle)>=0
        mesh.part(onFront?frontId:backId)
        const style=onFront?shellFront:shellBack
        mesh.tube(range(35,f=>radial(angle,lerp(first+.08,set?last-.035:-.08,f),.003)),.0037,mix(style.base,[.75,.70,.60],.19),style.material)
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

  const bodies=partitions.map(shell), body=bodies[0], top=bodies.at(-1)
  function panel(outline, color, material, depth=.018) {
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
  if(collarLook.style==='Spread collar'||collarLook.style==='Notch lapel') {
    mesh.part('collar')
    for(const sign of [-1,1]){
      const points=collarLook.style==='Spread collar'
        ? [[.033,.875],[.18,.966],[.35,.735],[.164,.565],[.126,.786]]
        : [[.06,.64],[.197,.94],[.337,.745],[.245,.640],[.378,.56],[.033,.00]]
      panel(points.map(([x,y])=>[sign*x,(y-.93)*collarLook.size/100+.93]),mix(collarLook.base,[.65,.60,.55],.16),collarLook.material,.029)
    }
  }
  if(buttonCount(design)){
    const placket=look('placket')
    const split=.035*placket.width/100, bottom=tailored||t.id==='sherwani'?body.first+.16:.12
    const highest=collarLook.style==='Stand collar'?.94:.79
    if(placket.visible==='Visible'){
      mesh.part('placket')
      const border=design.edge==='Gold piping'&&t.kind==='tunic'?gold:mix(placket.base,[.75,.70,.60],.19)
      mesh.surface((u,v)=>top.front(lerp(-split,split,u),lerp(bottom,highest,v),.019),46,6,mix(placket.base,[.56,.51,.40],.11),placket.material)
      for(const sign of [-1,1]) mesh.tube(range(50,f=>top.front(sign*split,lerp(bottom,highest,f),.023)),.005,border,design.edge==='Gold piping'?7:placket.material)
    }
    const buttonEnd=t.kind==='jacket'?-.29:bottom+.045
    const buttonStart=t.kind==='jacket'?.07:highest-.095
    const count=buttonCount(design)
    for(let i=0;i<count;i++){
      const id='button-'+i, button=partSettings(design,id)
      if(button.style==='Hidden')continue
      mesh.part(id)
      const p=top.front(.001,lerp(buttonStart,buttonEnd,i/(count-1)),.038)
      const radius=.023*button.size/100
      const color=rgb(button.color)
      if(button.style==='Square'){
        const corners=[[-1,-1],[1,-1],[1,1],[-1,1],[-1,-1]]
        const perimeter=range(4,(f,j)=>[p[0]+corners[j][0]*radius,p[1]+corners[j][1]*radius,p[2]])
        mesh.surface((u,v)=>[p[0]+(2*u-1)*radius,p[1]+(2*v-1)*radius,p[2]],2,2,color,7)
        mesh.tube(perimeter,radius*.24,color,7)
      }else{
        mesh.surface((u,v)=>{
          const a=u*tau, b=(v-.5)*Math.PI
          return [p[0]+Math.sin(a)*Math.cos(b)*radius,p[1]+Math.sin(b)*radius,p[2]+Math.cos(a)*Math.cos(b)*radius*.51]
        },10,18,color,7)
      }
    }
  }

  const arms={}
  for(const sign of [-1,1]) {
    const side=sign===1?'left':'right'
    const sleeve=look(side+'-sleeve')
    const sleeveLength={ 'Short':.36,'Three-quarter':.72,'Full length':1,'Sleeveless':0 }[sleeve.length]
    if(!sleeveLength)continue
    const sleeveWidth=sleeve.width/100
    const edge=edgeStyle(side+'-cuff',sleeve)
    const arm=(a,v,offset=0)=>{
      const dist=sleeveLength*v, bent=t.arm*dist
      const cx=sign*(.445+bent*(.60-.065*dist))
      const cy=(set ? .725 : .697)-bent*(.87+.11*dist)
      const cz=-.014+.028*dist
      const cap=.77+.23*smooth(dist/.19)
      const width=t.armWidth*cap*(1-.47*dist)*sleeveWidth+.008*Math.sin(dist*25)+offset
      const depth=t.armWidth*cap*(1-.39*dist)*sleeveWidth+.008*Math.sin(a*6+dist*11)+offset
      return [cx+sign*.844*Math.sin(a)*width,cy+.536*Math.sin(a)*width,cz+Math.cos(a)*depth]
    }
    arms[side]=arm
    mesh.part(side+'-sleeve')
    mesh.surface((u,v)=>arm(u*tau,v),Math.round(44*detail),Math.round(65*detail),sleeve.fabricColor,sleeve.material,sign===1)
    if(lining.visible==='Visible'){
      mesh.part('lining')
      mesh.surface((u,v)=>arm(u*tau,1-v*.13,-.010),10,52,liningColor,lining.material,sign!==1)
    }
    mesh.part(side+'-cuff')
    const bands=edge.finish==='Contrast band'?[.90,.93,.96]:edge.finish==='Gold piping'?[.884,.94]:[.983]
    for(const v of bands)mesh.tube(range(64,f=>arm(f*tau,v,.006)),v===.884?edge.radius*.48:edge.radius,edge.trimColor,edge.material)
    const shoulder=look(side+'-shoulder')
    if(shoulder.visible==='Visible'){
      mesh.part(side+'-shoulder')
      const width=shoulder.width/100, height=shoulder.height/100
      const patch=(u,v)=>arm(.60+(u-.5)*2.78*width,.22+(v-.5)*.26*height,.019)
      const color=design.parts?.[side+'-shoulder']?.color?shoulder.fabricColor:mix(shoulder.base,gold,.39)
      mesh.surface(patch,15,28,color,shoulder.material,sign===1)
      for(const v of [0,1]) mesh.tube(range(20,f=>patch(f,v)),.0055,mul(color,.88),shoulder.material)
      for(const u of [0,1]) mesh.tube(range(12,f=>patch(u,f)),.0055,mul(color,.88),shoulder.material)
    }
  }

  for(const sign of [-1,1]){
    const id=(sign===1?'left':'right')+'-pocket', pocket=look(id)
    if(pocket.style==='None')continue
    mesh.part(id)
    const chest=t.kind==='shirt'||set
    const w=(chest?.12:.135)*pocket.width/100, h=.14*pocket.height/100
    const x=Math.min(.49-w,(chest?.30:.36)+pocket.horizontal*.0038)*sign
    const y=(chest?.48:(t.id==='kurti'?-.28:-.25))+pocket.vertical*(set?.0013:.0045)
    const draw=(a,b,off=.024)=>top.front(x+a*sign,y+b,off)
    const color=mix(pocket.base,[.62,.55,.42],.16)
    if(pocket.style==='Welt'){
      const points=range(22,f=>draw(lerp(-w,w,f),lerp(-h*.26,h*.26,f)))
      mesh.tube(points,.016+h*.028,mul(color,.56),pocket.material)
      mesh.tube(range(22,f=>draw(lerp(-w,w,f),lerp(-h*.16,h*.38,f),.030)),.006,color,pocket.material)
    }else{
      const outline=pocket.style==='Patch'?[[-w,h*.5],[w,h*.5],[w,-h*.56],[w*.69,-h],[-w*.69,-h],[-w,-h*.56]]
        :[[-w,h*.45],[w,h*.45],[w*.95,-h*.55],[0,-h*.77],[-w*.95,-h*.55]]
      panel(outline.map(([dx,dy])=>[x+dx*sign,y+dy]),color,pocket.material,.035)
    }
  }

  function motif(at, scale, settings){
    const {style}=settings, s=settings.scale/100*scale
    const thread=rgb(settings.color), mutedThread=mul(thread,.78)
    const pt=(x,y)=>at(x*s,y*s)
    const line=(path,r=.006,color=thread)=>mesh.tube(path.map(([x,y])=>pt(x,y)),r,color,7)
    const oval=(x,y,a,b,rotation=0)=>range(24,f=>{
      const u=Math.cos(f*tau)*a,v=Math.sin(f*tau)*b
      return [x+u*Math.cos(rotation)-v*Math.sin(rotation),y+u*Math.sin(rotation)+v*Math.cos(rotation)]
    })
    if(style==='Geometric'){
      for(const ratio of [.48,1]) line([[0,.087*ratio],[.053*ratio,0],[0,-.087*ratio],[-.053*ratio,0],[0,.087*ratio]],.0055,ratio===1?thread:mutedThread)
      line([[-.028,0],[.028,0]],.004)
    }else if(style==='Scattered florals'){
      for(let i=0;i<5;i++){
        const a=i*tau/5
        line(oval(Math.cos(a)*.026,Math.sin(a)*.026,.029,.011,a),.0045)
      }
      line(oval(0,0,.010,.010),.0057)
    }else{
      line(range(20,f=>[Math.sin(f*4.4)*.018,lerp(-.091,.088,f)]),.0058)
      for(const [y,sign] of [[-.045,-1],[-.008,1],[.032,-1],[.066,1]]){
        line(oval(sign*.027,y,.029,.010,sign*.62),.0053)
      }
      line(oval(.002,.084,.012,.022,-.18),.0048)
    }
  }
  const motifLayouts={
    'left-embroidery': settings=>cuffMotifs('left',settings),
    'right-embroidery': settings=>cuffMotifs('right',settings),
    'embroidery-hem': settings=>{
      for(let i=0;i<24;i++){
        const a=i*tau/24
        motif((x,y)=>body.radial(a+x*1.23,body.first+.235+y+settings.offset*.0019,.014),1,settings)
      }
    },
    'embroidery-back': settings=>centeredMotifs(settings,true),
    'embroidery-chest': settings=>centeredMotifs(settings,false),
    'embroidery-placket': settings=>{
      if(set){
        for(let i=0;i<5;i++) motif((x,y)=>top.front((i-2)*.115+x,.55+y+settings.offset*.0016,.023),.82,settings)
      }else{
        for(const sign of [-1,1]){
          for(let i=0;i<7;i++){
            const y=.758-i*.101+settings.offset*.0023
            motif((x,dy)=>top.front(sign*(.10+x),y+dy,.023),.64,settings)
          }
        }
      }
    }
  }
  function cuffMotifs(side,settings){
    const arm=arms[side]
    if(!arm)return
    for(let i=0;i<8;i++){
      const a=i*tau/8+settings.offset*.01
      motif((x,y)=>arm(a+x*5,.80+y*.65,.014),.76,settings)
    }
  }
  function centeredMotifs(settings,back){
    const cx=back?settings.offset*.0045:.24+settings.offset*.0038,cy=back?.46:.55
    for(const [dx,dy,sc] of [[0,0,1.8],[-.123,-.081,1],[.123,-.081,1],[-.104,.117,.83],[.104,.117,.83]]){
      motif((x,y)=>top.front(cx+dx+x,cy+dy+y,.027,back),sc,settings)
    }
  }
  for(const [id,layout] of Object.entries(motifLayouts)){
    const settings=partSettings(design,id)
    if(settings.style==='None')continue
    mesh.part(id)
    layout(settings)
  }
  return mesh.mesh()
}
function smooth(x){const t=clamp(x,0,1);return t*t*(3-2*t)}
