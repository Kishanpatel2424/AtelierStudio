const vertex = `
attribute vec3 aPosition, aNormal, aColor;
attribute float aMaterial;
uniform vec3 uEye, uRight, uUp, uTarget;
uniform vec2 uScale;
varying vec3 position, normal, color;
varying float material;
void main(){
  vec3 p = aPosition - uTarget;
  gl_Position = vec4(dot(p,uRight)*uScale.x,dot(p,uUp)*uScale.y,-dot(p,uEye)*.20,1.);
  position=aPosition; normal=aNormal; color=aColor; material=aMaterial;
}`
const fragment = `
precision highp float;
uniform vec3 uEye;
varying vec3 position, normal, color;
varying float material;
float hash(vec3 p){return fract(sin(dot(p,vec3(13.143,43.137,39.329)))*43758.5);}
void main(){
  vec3 n=normalize(normal), sun=normalize(vec3(-.54,.78,1.2)), fill=normalize(vec3(1.,.42,-1.));
  float key=max(dot(n,sun),0.), rim=max(dot(n,fill),0.), facing=max(dot(n,uEye),0.);
  float spec=max(dot(n,normalize(sun+uEye)),0.);
  float weave=.5+.5*sin((position.x+position.z)*755.)*sin(position.y*790.);
  float grain=hash(floor(position*1100.))-.5;
  float bands=.5+.5*sin((position.x+position.z)*260.+sin(position.y*22.)*.8);
  float yShade=.94+.06*smoothstep(-1.8,.9,position.y);
  float gloss=.042;
  float texture=.024;
  if(material<.5){gloss=.075;texture=.067;}
  else if(material<1.5){gloss=.018;texture=.067;}
  else if(material<2.5){gloss=.05;texture=.03;}
  else if(material<3.5){gloss=.025;texture=.08;}
  else if(material<4.5){gloss=.024;texture=.093;}
  else if(material>6.5){gloss=.105;texture=.17;}
  if(material>1.5 && material<2.5){gloss*=1.+2.*pow(1.-facing,2.);}
  vec3 base=color*((.57+.39*key+.18*rim)*yShade+(grain+weave*.5+bands*.32-.41)*texture);
  float sheen=pow(spec,material<.5?16.:28.)*gloss+.027*pow(1.-facing,2.)*(.35+rim);
  if(material>6.5){base*=.94+.17*key;sheen*=1.5;}
  gl_FragColor=vec4(clamp(base+sheen*vec3(1.,.93,.82),0.,1.),1.);
}`
const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const unit = v => { const l = Math.hypot(...v) || 1; return v.map(n => n/l) }
export function renderer(canvas, {preserve=false} = {}) {
  const gl = canvas.getContext('webgl', { alpha:true, antialias:true, preserveDrawingBuffer:preserve, powerPreference:'low-power' })
  if (!gl) return null
  const program = gl.createProgram()
  for (const [type, code] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
    const shader = gl.createShader(type)
    gl.shaderSource(shader,code)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader))
    gl.attachShader(program,shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program))
  gl.useProgram(program)
  const buffer = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
  for (const [name,size,offset] of [['aPosition',3,0],['aNormal',3,3],['aColor',3,6],['aMaterial',1,9]]) {
    const location = gl.getAttribLocation(program,name)
    gl.enableVertexAttribArray(location)
    gl.vertexAttribPointer(location,size,gl.FLOAT,false,40,offset*4)
  }
  gl.enable(gl.DEPTH_TEST)
  gl.clearColor(0,0,0,0)
  const uniforms = Object.fromEntries(['uEye','uRight','uUp','uTarget','uScale'].map(name=>[name,gl.getUniformLocation(program,name)]))
  let count = 0
  return {
    setMesh(mesh) {
      gl.bufferData(gl.ARRAY_BUFFER,mesh,gl.STATIC_DRAW)
      count = mesh.length/10
    },
    draw({ yaw=-.18, pitch=.065, zoom=1, target=-.23, scale=1.73 } = {}) {
      if (!canvas.width || !canvas.height) return
      const eye=[Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)]
      const right=unit(cross([0,1,0],eye))
      const up=cross(eye,right)
      const aspect = canvas.width/canvas.height
      const size = scale * Math.max(1,.73/aspect) / zoom
      gl.viewport(0,0,canvas.width,canvas.height)
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
      gl.uniform3fv(uniforms.uEye,eye)
      gl.uniform3fv(uniforms.uRight,right)
      gl.uniform3fv(uniforms.uUp,up)
      gl.uniform3f(uniforms.uTarget,0,target,0)
      gl.uniform2f(uniforms.uScale,1/(size*aspect),1/size)
      gl.drawArrays(gl.TRIANGLES,0,count)
    },
    dispose() {
      gl.deleteBuffer(buffer)
      gl.deleteProgram(program)
    }
  }
}
