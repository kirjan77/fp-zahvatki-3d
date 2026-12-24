import {BufferGeometry, Float32BufferAttribute, MeshBasicMaterial, Mesh, DoubleSide, Camera, Scene, ShapeUtils, Vector2, WebGLRenderer, Color, LineBasicMaterial, LineSegments} from 'three'
import {type Piece, at,works} from './model'
export type V=[number,number]
export type View={k:number,ox:number,oy:number,sin:number,cos:number,sq:number,zz:number,w:number,h:number}
export type Solid={p:Piece,base:number,top:number,fill:string,selected:boolean,quiet:boolean}
const triangles=new WeakMap<Piece,number[][]>()
const pathCache=new WeakMap<Piece,Path2D>()
export function path(p:Piece) {
 let s=pathCache.get(p)
 if(!s){
  s=new Path2D()
  for (const ring of p.rings){
   ring.forEach(([x,y],i)=>i?s!.lineTo(x,y):s!.moveTo(x,y))
   s.closePath()
  }
  pathCache.set(p,s)
 }
 return s
}
const triangulate=(p:Piece)=>{
 let indices=triangles.get(p)
 if(!indices){
  const rings=p.rings.map(pts=>pts.map(([x,y])=>new Vector2(x,y)))
  indices=ShapeUtils.triangulateShape(rings[0],rings.slice(1))
  triangles.set(p,indices)
 }
 return indices
}
export const project=(v:View,x:number,y:number,z:number):V=>[
 v.ox+(x*v.cos-y*v.sin)*v.k,v.oy+((x*v.sin+y*v.cos)*v.sq-z*v.zz)*v.k]
export function matrix(v:View,z:number){
 return new DOMMatrix([v.cos*v.k,v.sin*v.sq*v.k,-v.sin*v.k,v.cos*v.sq*v.k,v.ox,v.oy-v.k*z*v.zz])
}
export const dim=(fill:string,m:number)=>new Color(fill).multiplyScalar(m).getStyle()
// The orthographic projection and hit-testing use the same PDF coordinates and Z levels.
// Bundle the visible surfaces in two draws. Changing the camera does not rebuild geometry.
export function gpu(){
 const canvas=document.createElement('canvas')
 const context=canvas.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true,preserveDrawingBuffer:false})
 if(!context)return
 const renderer=new WebGLRenderer({canvas,context,alpha:true,antialias:true})
 const scene=new Scene(), camera=new Camera()
 const mat=new MeshBasicMaterial({side:DoubleSide,vertexColors:true,polygonOffset:true,polygonOffsetUnits:1,polygonOffsetFactor:1})
 const wire=new LineBasicMaterial({vertexColors:true})
 const mesh=new Mesh(new BufferGeometry(),mat),lines=new LineSegments(new BufferGeometry(),wire)
 mesh.frustumCulled=lines.frustumCulled=false
 scene.add(mesh,lines)
 function update(items:Solid[]){
  const xyz:number[]=[],rgb:number[]=[],outline:number[]=[],inks:number[]=[]
  for(const {p,fill,top,base,quiet,selected} of items){
   const color=new Color(fill),light=color.clone().lerp(new Color('#ffffff'),quiet?.04:.09)
   const edge=p.type<2?new Color(selected?'#193896':quiet?'#aab8ca':'#f3ffff'):color.clone().multiplyScalar(.48)
   const vertex=(x:number,y:number,z:number,c:Color)=>{
    xyz.push(x,y,z);rgb.push(c.r,c.g,c.b)
   }
   const all=p.rings.flat()
   for(const tri of triangulate(p))for(const i of tri)vertex(all[i][0],all[i][1],top,light)
   for(const ring of p.rings){
    const sign=ShapeUtils.isClockWise(ring.map(([x,y])=>new Vector2(x,y)))?-1:1
    for(let i=0;i<ring.length;i++){
     const [x,y]=ring[i],[u,w]=ring[(i+1)%ring.length]
     const d=Math.hypot(u-x,w-y)||1
     const m=.56+.27*sign*((w-y)*.57+(u-x)*.82)/d
     const side=color.clone().multiplyScalar(m),lower=side.clone().multiplyScalar(.72)
     vertex(x,y,base,lower);vertex(u,w,base,lower);vertex(x,y,top,side)
     vertex(x,y,top,side);vertex(u,w,base,lower);vertex(u,w,top,side)
     if(p.type!==2||selected){
      outline.push(x,y,top,u,w,top)
      inks.push(edge.r,edge.g,edge.b,edge.r,edge.g,edge.b)
     }
    }
   }
  }
  for(const [object,pos,col] of [[mesh,xyz,rgb],[lines,outline,inks]] as const){
   object.geometry.dispose()
   object.geometry=new BufferGeometry()
   object.geometry.setAttribute('position',new Float32BufferAttribute(pos,3))
   object.geometry.setAttribute('color',new Float32BufferAttribute(col,3))
  }
 }
 let prev:Solid[]=[]
 return {
  paint(ctx:CanvasRenderingContext2D,v:View,items:Solid[],dpi:number){
   if(context.isContextLost())return false
   if(prev!==items){update(items);prev=items}
   const {w,h,k,ox,oy,cos,sin,sq,zz}=v
   if(canvas.width!==Math.round(w*dpi)||canvas.height!==Math.round(h*dpi))renderer.setSize(Math.round(w*dpi),Math.round(h*dpi),false)
   camera.projectionMatrix.set(2*k*cos/w,-2*k*sin/w,0,2*ox/w-1,
    -2*k*sin*sq/h,-2*k*cos*sq/h,2*k*zz/h,1-2*oy/h,
    -sin*zz/2200,-cos*zz/2200,-sq/2200,0,
    0,0,0,1)
   renderer.render(scene,camera)
   ctx.drawImage(canvas,0,0,w,h)
   return true
  },
  dispose(){
   mesh.geometry.dispose();lines.geometry.dispose();mat.dispose();wire.dispose();renderer.dispose();renderer.forceContextLoss()
  }
 }
}
// A software renderer keeps the geometry usable with WebGL disabled and in print previews.
export function paintSoftware(ctx:CanvasRenderingContext2D,v:View,items:Solid[],flat:boolean){
 const depth=(p:Piece)=>p.a[0]*v.sin+p.a[1]*v.cos
 for(const {p,fill,base,top,selected} of items.slice().sort((a,b)=>a.top-b.top||depth(a.p)-depth(b.p))){
  const surface=new Path2D()
  surface.addPath(path(p),matrix(v,top))
  if(!flat){
   for(const ring of p.rings){
    const direction=ShapeUtils.isClockWise(ring.map(([x,y])=>new Vector2(x,y)))?-1:1
    ring.forEach(([x,y],i)=>{
     const [u,w]=ring[(i+1)%ring.length]
     if(((u-x)*v.cos-(w-y)*v.sin)*direction>=0)return
     const d=Math.hypot(u-x,w-y)||1
     const m=.56+.27*direction*((w-y)*.57+(u-x)*.82)/d
     ctx.beginPath();ctx.moveTo(...project(v,x,y,base));ctx.lineTo(...project(v,u,w,base))
     ctx.lineTo(...project(v,u,w,top));ctx.lineTo(...project(v,x,y,top));ctx.closePath()
     ctx.fillStyle=dim(fill,m);ctx.fill()
     ctx.lineWidth=.4;ctx.strokeStyle=ctx.fillStyle;ctx.stroke()
    })
   }
  }
  ctx.fillStyle=fill;ctx.fill(surface,'evenodd')
  ctx.lineWidth=selected?2:p.type<2?1:flat?1.2:.5
  ctx.strokeStyle=p.type<2?'#f7ffff':dim(fill,.75);ctx.stroke(surface)
 }
}
export function geometry(p:Piece,stretch:boolean,spread=true){
 const k=stretch?2.45:1
 const z=at(p.l)*k,delta=p.h*.003142*k
 if(p.type>=4){
  const slab=p.l===1?1000:p.l===0?2000:2500
  // Diagrammatic separation independent of Z magnification. Ignore omitted interlayers.
  const above=works.slice(0,p.type-4).reduce((n,w)=>n+w.mm!,0)
  const plane=z-(slab+above)*.003142*k-(spread?(p.type-3)*191:0)
  const top=plane+(p.f ? .002 : 0)
  return {top,base:top-delta}
 }
 return p.type<2?{base:z-delta,top:z}:{base:z,top:z+delta}
}

