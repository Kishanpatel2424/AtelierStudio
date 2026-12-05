import { partById } from '../parts.mjs'

export const tau = 2*Math.PI
export const clamp = (x,min,max) => Math.max(min,Math.min(max,x))
export const lerp = (a,b,t) => a+(b-a)*t
export const mix = (a,b,t) => a.map((x,i)=>lerp(x,b[i],t))
export const add = (a,b) => a.map((x,i)=>x+b[i])
const sub = (a,b) => a.map((x,i)=>x-b[i])
export const mul = (a,k) => a.map(x=>x*k)
const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const unit = v => mul(v,1/(Math.hypot(...v)||1))
export const rgb = h => h.slice(1).match(/../g).map(n=>parseInt(n,16)/255)
export const range = (n,fn) => Array.from({length:n+1},(_,i)=>fn(i/n,i))
export function smooth(x){const t=clamp(x,0,1);return t*t*(3-2*t)}

export function createMeshBuilder() {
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
