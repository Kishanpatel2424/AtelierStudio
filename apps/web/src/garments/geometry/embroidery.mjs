import { partSettings } from '../parts.mjs'
import { tau, lerp, mul, rgb, range } from './mesh-builder.mjs'

export function addEmbroidery(mesh, design, body, top, arms, placketLayout) {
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
      if(placketLayout==='across-bodice'){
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
}
