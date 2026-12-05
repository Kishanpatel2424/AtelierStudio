import { cameraFrame, vertexSize } from './camera.mjs'

// Canvas 2D fallback shares the garment mesh and camera with the WebGL renderer.
const unit = v => { const l=Math.hypot(...v)||1; return v.map(n=>n/l) }
const sun = unit([-.54,.78,1.2])
const fill = unit([1,.42,-1])
const highlight=[.36,.69,.92]

export function softwareRenderer(canvas) {
  const context=canvas.getContext('2d')
  if(!context)return null
  let mesh, projected, pixels, depth
  return {
    software:true,
    setMesh(vertices){
      mesh=vertices
      projected=new Float32Array(mesh.length/vertexSize*6)
    },
    draw(camera,selected=0){
      const width=canvas.width,height=canvas.height
      if(!mesh||!width||!height)return
      if(!pixels||pixels.width!==width||pixels.height!==height){
        pixels=context.createImageData(width,height)
        depth=new Float32Array(width*height)
      }
      pixels.data.fill(0)
      depth.fill(-100)
      const {eye,right,up,target,vertical}=cameraFrame(camera,width,height)
      const half=unit(sun.map((x,i)=>x+eye[i]))
      const step=height/(2*vertical)
      const size=mesh.length/vertexSize
      for(let i=0,j=0,k=0;i<size;i++,j+=vertexSize,k+=6){
        const x=mesh[j],y=mesh[j+1]-target,z=mesh[j+2]
        const nx=mesh[j+3],ny=mesh[j+4],nz=mesh[j+5]
        const key=Math.max(0,nx*sun[0]+ny*sun[1]+nz*sun[2])
        const rim=Math.max(0,nx*fill[0]+ny*fill[1]+nz*fill[2])
        const facing=Math.max(0,nx*eye[0]+ny*eye[1]+nz*eye[2])
        const spec=Math.max(0,nx*half[0]+ny*half[1]+nz*half[2])
        const mat=mesh[j+9]
        let gloss=mat>6?.16:mat===0?.075:mat===2?.06+(1-facing)**2*.095:mat===1?.018:.026
        gloss=spec**(mat===0?16:28)*gloss+.027*(1-facing)**2*(.35+rim)
        const tint=(.57+.39*key+.18*rim)*(.94+.06*Math.min(1,Math.max(0,(y+1.6)/2.7)))*(mat>6?.94+.17*key:1)
        projected[k]=width*.5+(x*right[0]+z*right[2])*step
        projected[k+1]=height*.5-(x*up[0]+y*up[1]+z*up[2])*step
        projected[k+2]=x*eye[0]+y*eye[1]+z*eye[2]
        const selectedMix=selected===mesh[j+10] ? .53 : 0
        for(let channel=0;channel<3;channel++){
          const shaded=mesh[j+6+channel]*tint+gloss*(1-channel*.08)
          projected[k+3+channel]=(shaded*(1-selectedMix)+highlight[channel]*selectedMix)*255
        }
      }
      for(let i=0;i<projected.length;i+=18) {
        const ax=projected[i],ay=projected[i+1], bx=projected[i+6],by=projected[i+7], cx=projected[i+12],cy=projected[i+13]
        const left=Math.max(0,Math.floor(Math.min(ax,bx,cx))), right=Math.min(width-1,Math.ceil(Math.max(ax,bx,cx)))
        const top=Math.max(0,Math.floor(Math.min(ay,by,cy))), bottom=Math.min(height-1,Math.ceil(Math.max(ay,by,cy)))
        if(left>right||top>bottom)continue
        const det=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy)
        if(Math.abs(det)<.0001)continue
        const da=(by-cy)/det, db=(cy-ay)/det, dyA=(cx-bx)/det, dyB=(ax-cx)/det
        const az=projected[i+2], bz=projected[i+8], cz=projected[i+14]
        for(let y=top;y<=bottom;y++){
          let index=y*width+left
          const byRow=y+.5-cy
          let a=da*(left+.5-cx)+dyA*byRow,b=db*(left+.5-cx)+dyB*byRow
          for(let x=left;x<=right;x++,a+=da,b+=db,index++){
            const c=1-a-b
            if(a<-.000001||b<-.000001||c<-.000001)continue
            const z=a*az+b*bz+c*cz
            if(z<=depth[index])continue
            depth[index]=z
            const p=index*4
            const noise=((x*11+y*17+(x^y)*9)%17-8)*.21
            for(let channel=0;channel<3;channel++){
              const v=i+3+channel
              pixels.data[p+channel]=projected[v]*a+projected[v+6]*b+projected[v+12]*c+noise
            }
            pixels.data[p+3]=255
          }
        }
      }
      context.putImageData(pixels,0,0)
    },
    dispose(){ mesh=null;projected=null;pixels=null;depth=null }
  }
}
