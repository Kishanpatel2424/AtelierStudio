import { partSettings } from '../parts.mjs'
import { tau, lerp, mix, mul, rgb, range, smooth } from './mesh-builder.mjs'
import { addPanel } from './shell.mjs'

export function addCollarPanels(mesh, top, collarLook) {
  if(collarLook.style==='Spread collar'||collarLook.style==='Notch lapel') {
    mesh.part('collar')
    for(const sign of [-1,1]){
      const points=collarLook.style==='Spread collar'
        ? [[.033,.875],[.18,.966],[.35,.735],[.164,.565],[.126,.786]]
        : [[.06,.64],[.197,.94],[.337,.745],[.245,.640],[.378,.56],[.033,.00]]
      addPanel(mesh,top,points.map(([x,y])=>[sign*x,(y-.93)*collarLook.size/100+.93]),mix(collarLook.base,[.65,.60,.55],.16),collarLook.material,.029)
    }
  }
}

export function addClosure(mesh, closure, body, top, design, { look, collarLook, gold }) {
  if (!closure) return
  const placket=look('placket')
  const split=.035*placket.width/100, bottom=closure.bottomY??body.first+closure.bottomFromHem
  const highest=collarLook.style==='Stand collar'?.94:.79
  if(placket.visible==='Visible'){
    mesh.part('placket')
    const border=design.edge==='Gold piping'&&closure.metallicPiping?gold:mix(placket.base,[.75,.70,.60],.19)
    mesh.surface((u,v)=>top.front(lerp(-split,split,u),lerp(bottom,highest,v),.019),46,6,mix(placket.base,[.56,.51,.40],.11),placket.material)
    for(const sign of [-1,1]) mesh.tube(range(50,f=>top.front(sign*split,lerp(bottom,highest,f),.023)),.005,border,design.edge==='Gold piping'?7:placket.material)
  }
  const buttonEnd=closure.buttonEndY??bottom+.045
  const buttonStart=closure.buttonStartY??highest-.095
  const count=closure.count
  for(let i=0;i<count;i++){
    const id='button-'+i, button=partSettings(design,id)
    if(button.style==='Hidden')continue
    mesh.part(id)
    const p=top.front(.001,lerp(buttonStart,buttonEnd,i/Math.max(1,count-1)),.038)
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

export function addSleeves(mesh, spec, detail, design, { look, edgeStyle, lining, liningColor, gold }) {
  const {span,width: armWidth,shoulderY=.697}=spec
  const arms={}
  for(const sign of [-1,1]) {
    const side=sign===1?'left':'right'
    const sleeve=look(side+'-sleeve')
    const sleeveLength={ 'Short':.36,'Three-quarter':.72,'Full length':1,'Sleeveless':0 }[sleeve.length]
    if(!sleeveLength)continue
    const sleeveWidth=sleeve.width/100
    const edge=edgeStyle(side+'-cuff',sleeve)
    const arm=(a,v,offset=0)=>{
      const dist=sleeveLength*v, bent=span*dist
      const cx=sign*(.445+bent*(.60-.065*dist))
      const cy=shoulderY-bent*(.87+.11*dist)
      const cz=-.014+.028*dist
      const cap=.77+.23*smooth(dist/.19)
      const width=armWidth*cap*(1-.47*dist)*sleeveWidth+.008*Math.sin(dist*25)+offset
      const depth=armWidth*cap*(1-.39*dist)*sleeveWidth+.008*Math.sin(a*6+dist*11)+offset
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
  return arms
}

export function addPockets(mesh, spec, top, look) {
  for(const sign of [-1,1]){
    const id=(sign===1?'left':'right')+'-pocket', pocket=look(id)
    if(pocket.style==='None')continue
    mesh.part(id)
    const w=spec.halfWidth*pocket.width/100, h=.14*pocket.height/100
    const x=Math.min(.49-w,spec.x+pocket.horizontal*.0038)*sign
    const y=spec.y+pocket.vertical*spec.verticalStep
    const draw=(a,b,off=.024)=>top.front(x+a*sign,y+b,off)
    const color=mix(pocket.base,[.62,.55,.42],.16)
    if(pocket.style==='Welt'){
      const points=range(22,f=>draw(lerp(-w,w,f),lerp(-h*.26,h*.26,f)))
      mesh.tube(points,.016+h*.028,mul(color,.56),pocket.material)
      mesh.tube(range(22,f=>draw(lerp(-w,w,f),lerp(-h*.16,h*.38,f),.030)),.006,color,pocket.material)
    }else{
      const outline=pocket.style==='Patch'?[[-w,h*.5],[w,h*.5],[w,-h*.56],[w*.69,-h],[-w*.69,-h],[-w,-h*.56]]
        :[[-w,h*.45],[w,h*.45],[w*.95,-h*.55],[0,-h*.77],[-w*.95,-h*.55]]
      addPanel(mesh,top,outline.map(([dx,dy])=>[x+dx*sign,y+dy]),color,pocket.material,.035)
    }
  }
}
