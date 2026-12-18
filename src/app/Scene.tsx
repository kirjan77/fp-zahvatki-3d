'use client'
import React,{useEffect,useRef,useState,forwardRef,useImperativeHandle} from 'react'
import {Row,palette,statusPalette,vol,names,pct,statusNames} from '@/lib/data'

type Params={rows:Row[],selected:string,mode:'month'|'done',mark:number,step:number,flat:boolean,labels:boolean,texture:boolean,axes:boolean,night:boolean,pan:boolean,onPick:(id:string)=>void,onHover?:(id:string)=>void}
export type Viewer={zoom:(factor:number)=>void,home:()=>void,turn:()=>void,locate:(id:string)=>void}
const clamp=(v:number,lo:number,hi:number)=>Math.min(Math.max(v,lo),hi)
const rad=Math.PI/180
type V=[number,number]
type Cam={angle:number,tilt:number,k:number,dx:number,dy:number}
function shade(hex:string,mul:number,white=0){
 const n=parseInt(hex.slice(1),16)
 return 'rgb('+[16,8,0].map(i=>clamp(Math.round(((n>>i)&255)*mul*(1-white)+255*white),0,255)).join(',')+')'
}
type Hit={id:string,path:Path2D,bounds?:number[]}
const axisX=[59.6,102.9,159.55,216.25,272.95,329.65,386.35,443.05,499.75,556.45,613.15,667,725.95]
const axisY=[1110.1,1025.1,940.1,855.1,798.4,770.1,685.2,600.3,515.5,430.45,345.65,260.7,175.65,135.3,102]
const letters='АБВГДЕЖИКЛМНПРС'
const paths=new Map<string,Path2D>()
function draw(canvas:HTMLCanvasElement,W:number,H:number,D:number,cam:Cam,p:Params,hover:string,texture:HTMLImageElement,frame:number,lift:Record<string,number>){
 const c=canvas.getContext('2d')!,hits:Hit[]=[]
 c.setTransform(D,0,0,D,0,0);c.clearRect(0,0,W,H)
 const small=W<600,a=cam.angle*rad, sin=Math.sin(a),cos=Math.cos(a),flat=p.flat,sq=Math.sin(cam.tilt*rad),zz=flat?0:Math.cos(cam.tilt*rad)
 const raw=(x:number,y:number):V=>[(x-415)*cos-(y-591)*sin,((x-415)*sin+(y-591)*cos)*sq]
 let minx=Infinity,maxx=-Infinity,miny=Infinity,maxy=-Infinity
 for(const r of p.rows) for(const [x,y] of r.p){
   const [u,v]=raw(x,y)
   minx=Math.min(minx,u);maxx=Math.max(maxx,u);miny=Math.min(miny,v-(r.hi*21+28)*zz);maxy=Math.max(maxy,v)
 }
 const pad=small?19:57,ay=small?23:34
 const k=Math.max(.08,Math.min((W-2*pad)/(maxx-minx),(H-2*ay)/(maxy-miny)))*cam.k
 const ox=W/2-(maxx+minx)/2*k+cam.dx-(small?0:13),oy=H/2-(maxy+miny)/2*k+cam.dy
 const project=(x:number,y:number,z=0):V=>{const [u,v]=raw(x,y);return [ox+u*k,oy+(v-z*zz)*k]}
 const transform=(height:number)=>{const [x,y]=project(0,0,height);return new DOMMatrix([cos*k,sin*k*sq,-sin*k,cos*k*sq,x,y])}
 const line=(u:V,v:V)=>{c.moveTo(...u);c.lineTo(...v)}
 const plot=(points:number[][])=>{const path=new Path2D();points.forEach(([x,y],i)=>i?path.lineTo(x,y):path.moveTo(x,y));path.closePath();return path}
 const circ=(x:number,y:number,r:number)=>{c.beginPath();c.arc(x,y,r,0,2*Math.PI)}
 const grad=(x1:number,y1:number,x2:number,y2:number,a:string,b:string)=>{const g=c.createLinearGradient(x1,y1,x2,y2);g.addColorStop(0,a);g.addColorStop(1,b);return g}
 // A world-space drawing grid stays registered to the vertices as the camera moves.
 c.lineWidth=.85;c.beginPath()
 const spacing=k>.95?24: k<.44?72:42
 for(let i=-1e2;i<=1e2;i++){
  const q=i*spacing;line(project(q,-4500),project(q,5000));line(project(-4500,q),project(5000,q))
 }
 c.strokeStyle=p.night?'rgba(130,171,226,.14)':'rgba(99,129,161,.12)';c.stroke()
 c.beginPath()
 for(let i=-20;i<=20;i++){const q=i*spacing*5;line(project(q,-4500),project(q,5000));line(project(-4500,q),project(5000,q))}
 c.strokeStyle=p.night?'rgba(126,161,216,.18)':'rgba(97,129,170,.10)';c.stroke()
 const items=p.rows.map(r=>{
   const focus=p.selected===r.id,over=hover===r.id,idx=p.mode==='month'?r.m:r.status
   const passive=(p.step>=0?(r.m>p.step||r.m===6):p.mark>=0&&p.mark!==idx)&&!focus
   const color=passive?(p.night?'#53698C':'#D9E1ED'):(p.mode==='month'?palette:statusPalette)[idx]
   const rising=lift[r.id]??1
   const level=flat?0:((r.hi?21:0)+(focus?28:over?8:0))
   const t=flat?0:(passive?3:25)
   const top=(passive?3:level+t)*rising*frame
   const bottom=passive?0:Math.max(0,level*rising*frame-9)
   let local=paths.get(r.id);if(!local){local=plot(r.p);paths.set(r.id,local)}
   const path=new Path2D();path.addPath(local,transform(top))
   const [x,y]=project(r.a[0],r.a[1],top)
   return {r,focus,over,passive,color,top,bottom,path,x,y,depth:raw(r.a[0],r.a[1])[1]}
 }).sort((a,b)=>a.top-b.top||a.depth-b.depth)
 c.lineJoin='round'
 if(!flat){
  const blob=new Path2D()
  p.rows.forEach(r=>blob.addPath(paths.get(r.id)!,transform(-4)))
  c.save();c.shadowColor=p.night?'rgba(45,180,255,.52)':'rgba(31,59,101,.36)';c.shadowBlur=22*D;c.shadowOffsetX=4*D;c.shadowOffsetY=11*D;c.fillStyle=p.night?'#32527d':'#A2B0C7';c.fill(blob)
  c.shadowBlur=6*D;c.shadowOffsetY=4*D;c.shadowColor='rgba(30,53,91,.38)';c.fill(blob);c.restore()
 }
 // Draw vertical faces before the top surfaces at each level, to keep concave pour boundaries visible.
 const heights=[...new Set(items.map(o=>o.top))]
 for(const h of heights){
  const group=items.filter(o=>o.top===h)
  if(!flat){
   for(const {r,top,bottom,color,focus,passive} of group){
    if(focus){c.save();c.shadowColor='#1829568c';c.shadowBlur=18*D;c.shadowOffsetY=5*D;c.fillStyle='#354c6d88';const foot=new Path2D();foot.addPath(paths.get(r.id)!,transform(bottom-12));c.fill(foot);c.restore()}
    const edges=r.p.map(([x,y],i)=>{
     const [u,v]=r.p[(i+1)%r.p.length],p1=project(x,y,top),p2=project(u,v,top)
     const face=plot([p1,p2,project(u,v,bottom),project(x,y,bottom)])
     const slope=(p2[1]-p1[1])/(p2[0]-p1[0]||.01)
     return {face,p1,p2,slope}
    }).sort((a,b)=>a.p1[1]+a.p2[1]-b.p1[1]-b.p2[1])
    for(const {face,p1,p2,slope} of edges){
     const shadeAmt=passive?.92:(slope>0?.61:.79)
     const x=(p1[0]+p2[0])/2,y=(p1[1]+p2[1])/2
     c.fillStyle=grad(x,y,x,y+Math.max(2,(top-bottom)*zz*k),shade(color,shadeAmt+.035),shade(color,shadeAmt-.08))
     c.fill(face);c.strokeStyle=shade(color,shadeAmt-.11);c.lineWidth=.6;c.stroke(face)
     if(!passive)hits.push({id:r.id,path:face})
    }
   }
  }
  for(const item of group){
   const {r,path,color,passive,focus,over,x,y,top}=item
   c.fillStyle=grad(x-60*k,y-55*k,x+45*k,y+60*k,shade(color,1,passive?.56:focus?.37:over?.48:.23),shade(color,1,passive?.25:.015));c.fill(path)
   c.strokeStyle=shade(color,.64);c.lineWidth=clamp(2*k,1.15,3.8);c.stroke(path)
   c.save();c.clip(path)
   c.strokeStyle=passive?'#ffffffb0':'#ffffffdf';c.lineWidth=clamp(4.5*k,2.1,6.2);c.stroke(path)
   if(r.m===6&&p.mode==='month'&&!passive){
    c.strokeStyle='#5363804a';c.lineWidth=2;c.beginPath()
    for(let i=-H;i<W;i+=9)line([i,0],[i+H,H]);c.stroke()
   }
   if(p.texture&&!passive&&texture.naturalWidth){
    c.save();const m=transform(top);c.transform(m.a,m.b,m.c,m.d,m.e,m.f)
    c.globalCompositeOperation='multiply';c.globalAlpha=clamp(.29+.085*k,.30,.55);c.drawImage(texture,0,0,842,1191);c.restore()
   }
   if(p.mode==='done'&&r.status===1&&!passive){
    const ys=r.p.map(a=>a[1]),end=Math.max(...ys),start=Math.min(...ys)
    c.save();const m=transform(top);c.transform(m.a,m.b,m.c,m.d,m.e,m.f);c.fillStyle='#26c291cc';c.fillRect(0,end-(end-start)*r.fraction,900,end);c.restore()
   }
   c.restore()
   if(focus||over){
    c.strokeStyle='#fff';c.lineWidth=focus?5:3;c.stroke(path)
    c.strokeStyle=focus?'#244BF4':'#14294b';c.lineWidth=focus?2.7:1.75;c.stroke(path)
   }
   hits.push({id:r.id,path})
  }
 }
 if(p.axes){
  const step=Math.max(1,Math.ceil(24/(Math.min(1,sq+.28)*k*60)))
  const taken:V[]=[]
  const axis=(v:V,t:string)=>{
   const [x,y]=v
   if(x<11||x>W-11||y<12||y>H-12||taken.some(([u,v])=>Math.hypot(u-x,v-y)<(small?17:21)))return
   taken.push([x,y])
   circ(x,y,small?8:10);c.fillStyle='#f9fbfeeb';c.fill();c.strokeStyle='#9facbe';c.lineWidth=.85;c.stroke()
   c.fillStyle='#5e7189';c.font=(small?'10':'11')+'px Inter, Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(t,x,y+.5)
  }
  c.save();c.setLineDash([3,5]);c.lineWidth=.9;c.strokeStyle='#8799b097';c.beginPath()
  const centers:Array<[V,string]>=[]
  function leader(x:number,y:number,nx:number,ny:number,z:number,name:string){
   const [u,v]=project(x,y,z),dist=(small?18:27)/Math.hypot(nx,ny)
   const end:V=[u+nx*dist,v+ny*dist]
   line([u,v],end);centers.push([end,name])
  }
  axisX.forEach((v,i)=>{if(i%step===0||i===12)leader(v,1110,-sin*sq,cos,cos<0?46:0,String(i+1))})
  axisY.forEach((v,i)=>{if(i%step===0||i===14)leader(59,v,-cos*sq,-sin,sin>0?46:0,letters[i])})
  c.stroke();c.setLineDash([])
  centers.forEach(([pos,id])=>axis(pos,id))
  c.restore()
 }
 // Prioritise the selected identifier and declutter small screens. All polygons remain selectable.
 const busy:number[][]=[]
 for(const {r,focus,over,x,y,passive} of items.slice().sort((a,b)=>Number(b.focus)-Number(a.focus)||Number(b.over)-Number(a.over)||Number(a.passive)-Number(b.passive)||(b.r.plan||0)-(a.r.plan||0))){
  if((!p.labels||passive)&&!focus&&!over)continue
  if(x<-30||x>W+30||y<-12||y>H+12)continue
  let text=r.alias.replace('Пандус ','П')
  if(text.length>10)text=text.slice(0,9)+'…'
  const size=focus?14:clamp(k*15.3,small?10.5:11.5,16)
  c.font='700 '+size+'px Inter, Arial';c.textAlign='center';c.textBaseline='middle'
  const tw=c.measureText(text).width+8,th=size+5
  if(!focus&&!over&&busy.some(([bx,by,bw,bh])=>Math.abs(x-bx)<(tw+bw)*.5&&Math.abs(y-by)<(th+bh)*.5))continue
  busy.push([x,y,tw,th])
  if(focus||over){c.fillStyle=focus?'#244BF4':'#152641';c.beginPath();c.roundRect(x-tw/2-3,y-th/2-1,tw+6,th+2,5);c.fill()}
  else {c.strokeStyle='rgba(255,255,255,.55)';c.lineWidth=2.2;c.strokeText(text,x,y+.5)}
  c.fillStyle=focus||over?'white':'#152941';c.fillText(text,x,y+.5)
  hits.push({id:r.id,path:new Path2D(),bounds:[x,y,tw,th]})
 }
 return {hits,project,k}
}
export const Scene=forwardRef<Viewer,Params>(function Scene(props,ref){
 const el=useRef<HTMLCanvasElement>(null),latest=useRef(props)
 latest.current=props
 const controls=useRef<Viewer|null>(null),redraw=useRef<()=>void>(()=>{})
 const [tip,setTip]=useState<{x:number,y:number,id:string}|null>(null)
 useImperativeHandle(ref,()=>({zoom:f=>controls.current?.zoom(f),turn:()=>controls.current?.turn(),home:()=>controls.current?.home(),locate:id=>controls.current?.locate(id)}))
 useEffect(()=>{
  const canvas=el.current!,ctx=canvas.getContext('2d')!,tex=new Image()
  let w=0,h=0,D=1,raf=0,hover='',flat=latest.current.flat
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
  let scene:ReturnType<typeof draw>|undefined,enter=performance.now(),anim=0
  const home=():Cam=>({angle:flat?0:(w/h<.96?13:59),tilt:flat?90:(w/h<.96?56:39),k:1,dx:0,dy:0})
  let cam=home(),lastStep=-1
  const lift:Record<string,number>={}
  function paint(){
   raf=0
   if(h<=0||w<=0)return
   if(flat!==latest.current.flat){flat=latest.current.flat;cam=home()}
   const step=latest.current.step
   if(step!==lastStep){
    if(step>=0&&!reduce)latest.current.rows.forEach(z=>{if(z.m===step)lift[z.id]=0})
    lastStep=step
   }
   const progress=reduce?1:clamp((performance.now()-enter)/620,0,1)
   let motion=false
   Object.keys(lift).forEach(id=>{lift[id]+=(1-lift[id])*.15;if(lift[id]>.995)delete lift[id];else motion=true})
   scene=draw(canvas,w,h,D,cam,latest.current,hover,tex,1-(1-progress)**3,lift)
   if(progress<1||motion)invalidate()
  }
  function invalidate(){if(!raf)raf=requestAnimationFrame(paint)}
  redraw.current=invalidate
  function resize(){
   const b=canvas.getBoundingClientRect();const reset=w===0||(w/h<.96)!==(b.width/b.height<.96)
   w=b.width;h=b.height
   D=clamp(window.devicePixelRatio||1,1,2.4)
   canvas.width=Math.round(w*D);canvas.height=Math.round(h*D)
   if(reset)cam=home()
   invalidate()
  }
  const obs=new ResizeObserver(resize);obs.observe(canvas);resize();tex.onload=invalidate;tex.src=import.meta.env.BASE_URL+'lines.png'
  document.fonts.ready.then(invalidate)
  function pick(x:number,y:number){
   const hits=scene?.hits||[]
   ctx.save();ctx.resetTransform()
   for(let i=hits.length-1;i>=0;i--){
    const {bounds:b,path,id}=hits[i]
    if(b?Math.abs(x-b[0])<b[2]/2&&Math.abs(y-b[1])<b[3]/2:ctx.isPointInPath(path,x,y)){ctx.restore();return id}
   }
   ctx.restore();return ''
  }
  function zoom(factor:number,x=w/2,y=h/2){
   const m=clamp(cam.k*factor,.48,7)/cam.k
   cam.dx=(cam.dx+w/2-x)*m+x-w/2;cam.dy=(cam.dy+h/2-y)*m+y-h/2
   cam.k*=m;invalidate()
  }
  function fly(to:Cam){
   cancelAnimationFrame(anim)
   const start=performance.now(),src={...cam}
   while(to.angle-src.angle>180)to.angle-=360
   while(to.angle-src.angle< -180)to.angle+=360
   function tick(t:number){
    const val=reduce?1:clamp((t-start)/370,0,1),e=1-(1-val)**3
    for(const key of Object.keys(cam) as (keyof Cam)[])cam[key]=src[key]+(to[key]-src[key])*e
    invalidate();if(val<1)anim=requestAnimationFrame(tick)
   }
   anim=requestAnimationFrame(tick)
  }
  controls.current={zoom,home:()=>fly(home()),turn:()=>fly({...cam,angle:cam.angle+90,dx:0,dy:0}),locate:id=>{
   const r=latest.current.rows.find(z=>z.id===id)
   if(!r||!scene)return
   const [x,y]=scene.project(...(r.a as V),(r.hi*21+25))
   const k=w<600?2.7:1.85,ratio=k/cam.k
   fly({...cam,k,dx:ratio*(cam.dx+w/2-x),dy:ratio*(cam.dy+h/2-y)})
  }}
  let moved=false,origin:V=[0,0],drag=false
  const points=new Map<number,V>()
  function rel(e:MouseEvent):V{const b=canvas.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top]}
  function down(e:PointerEvent){
   cancelAnimationFrame(anim)
   canvas.setPointerCapture(e.pointerId);const pos=rel(e);points.set(e.pointerId,pos)
   origin=pos;moved=points.size>1;drag=e.shiftKey||e.button!==0||latest.current.pan||flat
   canvas.style.cursor='grabbing';hover='';setTip(null);invalidate()
  }
  function move(e:PointerEvent){
   const [x,y]=rel(e),pt=points.get(e.pointerId)
   if(!pt){
    if(e.pointerType!=='mouse'||points.size)return
    const id=pick(x,y)
    if(hover!==id){hover=id;invalidate()}
    canvas.style.cursor=id?'pointer':'grab'
    setTip(id?{x:clamp(x+14,6,Math.max(6,w-232)),y:y>110?y-98:y+18,id}:null)
    return
   }
   if(!moved&&Math.hypot(origin[0]-x,origin[1]-y)<4)return
   moved=true
   const dx=x-pt[0],dy=y-pt[1]
   if(points.size>=2){
    const pair=Array.from(points.entries()).find(([i])=>i!==e.pointerId)![1]
    const len=Math.max(2,Math.hypot(pair[0]-pt[0],pair[1]-pt[1]))
    zoom(Math.hypot(pair[0]-x,pair[1]-y)/len,(pt[0]+pair[0])/2,(pt[1]+pair[1])/2)
    cam.dx+=dx/2;cam.dy+=dy/2
   }else if(drag||e.shiftKey){cam.dx+=dx;cam.dy+=dy}
   else{cam.angle+=dx*.32;cam.tilt=clamp(cam.tilt+dy*.18,16,85)}
   points.set(e.pointerId,[x,y]);invalidate()
  }
  function up(e:PointerEvent){if(!points.has(e.pointerId))return
   if(!moved&&e.type==='pointerup'&&e.button===0)latest.current.onPick(pick(...rel(e)))
   points.delete(e.pointerId);canvas.style.cursor='grab'
  }
  function leave(){hover='';setTip(null);invalidate()}
  function wheel(e:WheelEvent){e.preventDefault();cancelAnimationFrame(anim);zoom(Math.exp(-clamp(e.deltaY,-150,150)*.002),...rel(e));leave()}
  function block(e:MouseEvent){e.preventDefault()}
  canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointermove',move);canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);canvas.addEventListener('pointerleave',leave);canvas.addEventListener('wheel',wheel,{passive:false});canvas.addEventListener('contextmenu',block)
  return ()=>{obs.disconnect();cancelAnimationFrame(raf);cancelAnimationFrame(anim);tex.onload=null;canvas.removeEventListener('wheel',wheel);canvas.removeEventListener('pointerdown',down);canvas.removeEventListener('pointermove',move);canvas.removeEventListener('pointerup',up);canvas.removeEventListener('pointercancel',up);canvas.removeEventListener('pointerleave',leave);canvas.removeEventListener('contextmenu',block)}
 },[])
 useEffect(()=>{redraw.current()})
 const row=tip&&props.rows.find(r=>r.id===tip.id)
 return <><canvas className="scene" ref={el} aria-label="Интерактивная модель захваток. Перетащите для вращения, используйте колесо или два пальца для увеличения. Все данные доступны в накопительной ведомости."/>
 {tip&&row&&<div className="hint" style={{left:tip.x,top:tip.y}}><b>{row.alias} · {vol(row.plan)}</b><span>{names[row.m]}</span><span>{row.plan?pct(row.fraction)+' · ':''}{statusNames[row.status]}</span></div>}</>
})
