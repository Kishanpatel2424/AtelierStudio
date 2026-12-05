import { templateById } from './model.mjs'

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
  const put = (p,n,c,m) => data.push(...p,...n,...c,m)
  return {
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
  const t=templateById(design.template), mesh=builder(), base=rgb(design.color), gold=rgb(design.thread)
  const material=['Raw silk','Cotton','Velvet','Wool twill','Linen'].indexOf(design.fabric)
  const seam=mul(base,.73), lightSeam=mix(base,[.75,.70,.60],.19)
  const fabric=mix(base,[.70,.63,.47],.075), dark=mul(base,.42)
  const edge=design.edge==='Tonal stitch'?lightSeam:gold
  const trimRadius=design.edge==='Tonal stitch'?.004:design.edge==='Contrast band'?.013:.008
  const set=t.kind==='set', tailored=t.kind==='shirt'||t.kind==='jacket'
  const flow=t.kind==='dress'||set
  const bodice=[[.29,.425,.244],[.41,.445,.268],[.61,.544,.323],[.77,.52,.274],[.9,.389,.221],[.965,.221,.158]]
  const partitions=set?[t.profiles,bodice]:[t.profiles]
  function shell(profiles, index) {
    const first=profiles[0][0], last=profiles.at(-1)[0], length=index===1?1:design.length/100
    const neck=index===1||!set
    const neckDrop={ 'Round neck':.20,'V neck':.32,'Notch lapel':.12,'Stand collar':.026,'Spread collar':.075 }[design.collar]
    const radial = (angle,originalY,offset=0) => {
      const low=1-clamp((originalY-first)/(last-first),0,1)
      const face=Math.max(0,Math.cos(angle))
      const fold=(flow&&index===0?.055:.023)*low**1.15
      const wave=Math.cos(angle*(flow&&index===0?12:9)+low*1.4)+.42*Math.sin(angle*17-low*3.2)
      const width=interpolate(profiles,originalY,1)+fold*wave+offset
      const depth=interpolate(profiles,originalY,2)+fold*wave+offset
      let y=last+(originalY-last)*length
      if(neck && originalY>last-.32) {
        const center=design.collar==='V neck'?face**11:face**3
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
    mesh.surface((u,v)=>radial(u*tau,lerp(first,last,v)),rows,columns,fabric,material)
    mesh.surface((u,v)=>{
      const p=radial(u*tau,lerp(first,first+.135,v))
      return [p[0]*.974,p[1]+v*.012,p[2]*.955]
    },10,columns,dark,material,true)
    mesh.tube(range(columns,f=>radial(f*tau,first+.015,.002)),.007,seam,material)
    if(design.edge!=='Clean finish') {
      for(const offset of design.edge==='Contrast band'?[.025,.048,.072]:[.031])
        mesh.tube(range(columns,f=>radial(f*tau,first+offset,.006)),trimRadius,edge,design.edge==='Tonal stitch'?material:7)
      if(design.edge==='Gold piping') mesh.tube(range(columns,f=>radial(f*tau,first+.071,.005)),.0035,mul(edge,.84),7)
    }
    if(flow&&index===0) {
      for(let i=0;i<10;i++) {
        const angle=i*tau/10
        mesh.tube(range(35,f=>radial(angle,lerp(first+.08,set?last-.035:-.08,f),.003)),.0037,lightSeam,material)
      }
    }
    if(neck) {
      mesh.surface((u,v)=>{
        const p=radial(u*tau,last-v*.12)
        return [p[0]*(.97-.10*v),p[1]-.006,p[2]*(.95-.20*v)]
      },13,columns,dark,material,true)
      mesh.tube(range(columns,f=>radial(f*tau,last,.002)),.009,seam,material)
      if(design.collar==='Stand collar') {
        const collar=(u,v)=>{
          const p=radial(.105+u*(tau-.21),last,.005)
          return [p[0]*(1+.07*v),p[1]+v*.115,p[2]*(1-.095*v)]
        }
        mesh.surface(collar,10,82,fabric,material)
        mesh.surface((u,v)=>{const p=collar(u,v);return [p[0]*.93,p[1]-.004,p[2]*.93]},10,82,dark,material,true)
        mesh.tube(range(82,f=>collar(f,.97)),.008,design.edge==='Gold piping'?gold:lightSeam,design.edge==='Gold piping'?7:material)
      }
      if(design.collar==='Round neck'||design.collar==='V neck') {
        mesh.tube(range(columns,f=>radial(f*tau,last-.04,.006)),.01,design.edge==='Gold piping'?gold:lightSeam,design.edge==='Gold piping'?7:material)
      }
    }
    return { radial,front,first,last }
  }

  const bodies=partitions.map(shell), body=bodies[0], top=bodies.at(-1)
  function panel(outline, color, surface=top, depth=.018, back=false) {
    const center=outline.reduce((v,p)=>add(v,p),[0,0]).map(x=>x/outline.length)
    const edgeAt=u=>{
      const k=(u%1+1)%1*outline.length, i=Math.floor(k)
      return mix(outline[i],outline[(i+1)%outline.length],k-i)
    }
    mesh.surface((u,v)=>{
      const [x,y]=mix(center,edgeAt(u),v)
      return surface.front(x,y,depth,back)
    },6,outline.length*6,color,material,true)
    mesh.tube(range(outline.length*6,f=>surface.front(...edgeAt(f),depth+.004,back)),.0045,lightSeam,material)
  }
  if(design.collar==='Spread collar'||design.collar==='Notch lapel') {
    for(const sign of [-1,1]){
      const points=design.collar==='Spread collar'
        ? [[.033,.875],[.18,.966],[.35,.735],[.164,.565],[.126,.786]]
        : [[.06,.64],[.197,.94],[.337,.745],[.245,.640],[.378,.56],[.033,.00]]
      panel(points.map(([x,y])=>[sign*x,y]),mix(base,[.65,.60,.55],.16),top,.029)
    }
  }
  if(!set && t.kind!=='dress'){
    const split=t.kind==='jacket'?.035:.035, bottom=tailored||t.id==='sherwani'?body.first+.16:.12
    const highest=design.collar==='Stand collar'?.94:.79
    const placket=design.edge==='Gold piping'&&t.kind==='tunic'?gold:lightSeam
    mesh.surface((u,v)=>top.front(lerp(-split,split,u),lerp(bottom,highest,v),.019),46,6,mix(base,[.56,.51,.40],.11),material)
    for(const sign of [-1,1]) mesh.tube(range(50,f=>top.front(sign*split,lerp(bottom,highest,f),.023)),.005,placket,design.edge==='Gold piping'?7:material)
    const buttonEnd=t.kind==='jacket'?-.29:bottom+.045
    const buttonStart=t.kind==='jacket'?.07:highest-.095
    const count=t.kind==='jacket'?2:t.id==='kurti'?5:7
    for(let i=0;i<count;i++){
      const p=top.front(.001,lerp(buttonStart,buttonEnd,i/(count-1)),.034)
      mesh.surface((u,v)=>{
        const a=u*tau, b=(v-.5)*Math.PI, rad=tailored?.022:.023
        return [p[0]+Math.sin(a)*Math.cos(b)*rad,p[1]+Math.sin(b)*rad,p[2]+Math.cos(a)*Math.cos(b)*.011]
      },10,18,design.edge==='Gold piping'?gold:mix(base,[.78,.71,.57],.60),7)
      mesh.tube(range(16,f=>[p[0]+Math.sin(f*tau)*.011,p[1]+Math.cos(f*tau)*.011,p[2]+.01]),.0026,seam,material)
    }
  }

  const sleeveLength={ 'Short':.36,'Three-quarter':.72,'Full length':1,'Sleeveless':0 }[design.sleeve]
  const arms=[]
  for(const sign of [-1,1]) {
    const isLeft=sign===1
    if(!sleeveLength)continue
    const arm=(a,v,offset=0)=>{
      const dist=sleeveLength*v, bent=t.arm*dist
      const cx=sign*(.445+bent*(.60-.065*dist))
      const cy=(set ? .725 : .697)-bent*(.87+.11*dist)
      const cz=-.014+.028*dist
      const cap=.77+.23*smooth(dist/.19)
      const width=t.armWidth*cap*(1-.47*dist)+.008*Math.sin(dist*25)+offset
      const depth=t.armWidth*cap*(1-.39*dist)+.008*Math.sin(a*6+dist*11)+offset
      return [cx+sign*.844*Math.sin(a)*width,cy+.536*Math.sin(a)*width,cz+Math.cos(a)*depth]
    }
    arms.push(arm)
    mesh.surface((u,v)=>arm(u*tau,v),Math.round(44*detail),Math.round(65*detail),fabric,material,sign===1)
    mesh.surface((u,v)=>{
      const a=u*tau, p=arm(a,1-v*.13,-.010)
      return p
    },10,52,dark,material,sign!==1)
    mesh.tube(range(57,f=>arm(f*tau,.995)),.008,seam,material)
    if(design.edge!=='Clean finish'){
      const widths=design.edge==='Contrast band'?[.90,.93,.96]:[.94]
      for(const v of widths) mesh.tube(range(64,f=>arm(f*tau,v,.005)),trimRadius,edge,design.edge==='Tonal stitch'?material:7)
      if(design.edge==='Gold piping') mesh.tube(range(64,f=>arm(f*tau,.884,.005)),.004,gold,7)
    }
    if(design.shoulder==='Both'||design.shoulder===(isLeft?'Left':'Right')){
      const patch=(u,v)=>arm(lerp(-.79,1.99,u),lerp(.10,.36,v),.019)
      mesh.surface(patch,15,28,mix(base,gold,.39),material,sign===1)
      for(const v of [0,1]) mesh.tube(range(20,f=>patch(f,v)),.0055,gold,7)
      for(const u of [0,1]) mesh.tube(range(12,f=>patch(u,f)),.0055,gold,7)
    }
  }

  if(design.pocket!=='None'){
    const side=design.pocketSide==='Both'?[-1,1]:[design.pocketSide==='Left'?1:-1]
    const size=design.pocketSize/100
    for(const sign of side){
      const chest=t.kind==='shirt'||set
      const x=(chest?.30:.36)*sign, y=chest?.45:(t.id==='kurti'?-.28:-.25)
      const w=(chest?.12:.135)*size, h=.14*size
      const draw=(a,b,off=.024)=>top.front(x+a*sign,y+b,off)
      if(design.pocket==='Welt'){
        const points=range(22,f=>draw(lerp(-w,w,f),lerp(-.036,.036,f)))
        mesh.tube(points,.020,mul(base,.50),material)
        mesh.tube(range(22,f=>draw(lerp(-w,w,f),lerp(-.022,.050,f),.030)),.0055,lightSeam,material)
      }else{
        const outline=design.pocket==='Patch'?[[-w,.066],[w,.066],[w,-h*.56],[w*.69,-h],[-w*.69,-h],[-w,-h*.56]]
          :[[-w,.063],[w,.063],[w*.95,-.035],[0,-.064],[-w*.95,-.035]]
        panel(outline.map(([dx,dy])=>[x+dx*sign,y+dy]),mix(base,[.62,.55,.42],.16),top,.027)
      }
    }
  }

  const stitch=design.motifScale/100
  const shift=design.motifPosition/100
  const thread=gold
  const mutedThread=mul(thread,.78)
  function motif(at, scale=1, style=design.motif){
    const s=stitch*scale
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
  if(design.motif!=='None'){
    if(design.placement==='Sleeve cuffs'){
      for(const arm of arms) {
        for(let i=0;i<8;i++){
          const a=i*tau/8+shift
          motif((x,y)=>arm(a+x*5,.83+y*.65,.012),.76)
        }
      }
    }else if(design.placement==='Hem'){
      for(let i=0;i<24;i++) {
        const a=i*tau/24
        motif((x,y)=>body.radial(a+x*1.23,body.first+.235+y+shift*.19,.014),1)
      }
    }else if(design.placement==='Back'||design.placement==='Chest'){
      const back=design.placement==='Back'
      const cx=back?shift*.45:.24+shift*.38, cy=back?.46:.55
      for(const [dx,dy,sc] of [[0,0,1.8],[-.123,-.081,1],[.123,-.081,1],[-.104,.117,.83],[.104,.117,.83]]){
        motif((x,y)=>top.front(cx+dx+x,cy+dy+y,.02,back),sc)
      }
    }else{
      if(set) {
        for(let i=0;i<5;i++) motif((x,y)=>top.front((i-2)*.115+x,.55+y+shift*.16,.020),.82)
      } else {
        for(const sign of [-1,1]){
          for(let i=0;i<7;i++){
            const y=.758-i*.101+shift*.23
            motif((x,dy)=>top.front(sign*(.10+x),y+dy,.019),.64)
          }
        }
      }
    }
  }
  return mesh.mesh()
}
function smooth(x){const t=clamp(x,0,1);return t*t*(3-2*t)}
