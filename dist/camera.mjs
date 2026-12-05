export const vertexSize=11
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
export function cameraFrame({yaw=-.18,pitch=.065,zoom=1,target=-.23,scale=1.73}={},width,height){
  const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch)
  const aspect=width/height
  const vertical=scale*Math.max(1,.73/aspect)/zoom
  return {eye:[sy*cp,sp,cy*cp],right:[cy,0,-sy],up:[-sy*sp,cp,-cy*sp],target,vertical,horizontal:vertical*aspect}
}

export function projectPoint(point,camera,width,height){
  const frame=cameraFrame(camera,width,height)
  const p=[point[0],point[1]-frame.target,point[2]]
  return [(1+dot(p,frame.right)/frame.horizontal)*width/2,(1-dot(p,frame.up)/frame.vertical)*height/2]
}

// Orthographic picking with the same projection and depth ordering as both renderers.
export function pickPart(mesh,camera,width,height,x,y){
  if(!mesh||x<0||y<0||x>=width||y>=height)return 0
  const {eye,right,up,target,vertical,horizontal}=cameraFrame(camera,width,height)
  const sx=(2*x/width-1)*horizontal, sy=(1-2*y/height)*vertical
  const a=new Float64Array(3),b=new Float64Array(3),c=new Float64Array(3)
  function project(index,p){
    const px=mesh[index],py=mesh[index+1]-target,pz=mesh[index+2]
    p[0]=px*right[0]+py*right[1]+pz*right[2]
    p[1]=px*up[0]+py*up[1]+pz*up[2]
    p[2]=px*eye[0]+py*eye[1]+pz*eye[2]
  }
  let best=-Infinity,id=0
  for(let i=0;i<mesh.length;i+=vertexSize*3){
    project(i,a);project(i+vertexSize,b);project(i+vertexSize*2,c)
    if(sx<Math.min(a[0],b[0],c[0])||sx>Math.max(a[0],b[0],c[0])||
       sy<Math.min(a[1],b[1],c[1])||sy>Math.max(a[1],b[1],c[1]))continue
    const det=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
    if(Math.abs(det)<1e-10)continue
    const u=((b[1]-c[1])*(sx-c[0])+(c[0]-b[0])*(sy-c[1]))/det
    const v=((c[1]-a[1])*(sx-c[0])+(a[0]-c[0])*(sy-c[1]))/det
    const w=1-u-v
    if(Math.min(u,v,w)<-1e-8)continue
    const depth=u*a[2]+v*b[2]+w*c[2]
    if(depth>best){
      best=depth
      id=mesh[i+10]
    }
  }
  return id
}
