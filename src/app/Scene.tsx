import React,{useEffect,useRef,useState,forwardRef,useImperativeHandle} from 'react'
import {Row,vol,names,pct,statusNames,label} from '@/lib/data'
import {milestones} from '@/lib/milestones'
import {Piece,Layers,axis,elev,heightText,gridRef,objectName,factName,paletteFor,tints,byId,visibleMarks} from '@/lib/model'
import {View,Solid,geometry,project,gpu,path,paintSoftware,matrix,V} from '@/lib/solid'

type Params={rows:Row[],selected:string,mode:'month'|'done',mark:number,step:number,flat:boolean,labels:boolean,axes:boolean,dates:boolean,layers:Layers,items:Piece[],night:boolean,pan:boolean,onPick:(id:string)=>void}
export type Viewer={zoom:(factor:number)=>void,home:()=>void,turn:()=>void,locate:(id:string)=>void}
const clamp=(v:number,lo:number,hi:number)=>Math.min(Math.max(v,lo),hi)
const rad=Math.PI/180
type Cam={angle:number,tilt:number,k:number,dx:number,dy:number}
function surfaces(p:Params){
 const rows=new Map(p.rows.map(z=>[z.id,z]))
 return p.items.map(t=>{
  const r=rows.get(t.z[0])!,selected=p.selected===t.id
  const idx=p.mode==='month'?r.m:r.status
  const quiet=t.type<2&&(p.step>=0?r.m>p.step:p.mark>=0&&p.mark!==idx)
  let fill=t.type<2?(quiet?(p.night?'#475974':'#d6e0ed'):paletteFor(r,p.mode)):tints[t.type]
  if(t.type>=2&&p.layers.variant==='both'&&!t.f)fill=p.night?'#7488a4':'#a1afc5'
  if(t.type===5&&p.layers.variant!=='plan')fill=p.night?'#879ab8':'#a3b2cc'
  if(t.type===2&&t.f===2&&p.layers.variant!=='plan')fill='#ffb211'
  if(selected)fill='#355ffc'
  return {p:t,selected,quiet,fill,...geometry(t,p.layers.stretch,p.layers.spread)}
 })
}
function draw(canvas:HTMLCanvasElement,W:number,H:number,D:number,cam:Cam,p:Params,hover:string,items:Solid[],graphics:ReturnType<typeof gpu>){
 const c=canvas.getContext('2d')!
 c.setTransform(D,0,0,D,0,0);c.clearRect(0,0,W,H)
 c.lineJoin='round';c.lineCap='round'
 const small=W<600,a=cam.angle*rad,sin=Math.sin(a),cos=Math.cos(a),flat=p.flat,sq=flat?1:Math.sin(cam.tilt*rad),zz=flat?0:Math.cos(cam.tilt*rad)
 let minx=Infinity,maxx=-Infinity,miny=Infinity,maxy=-Infinity
 let xmin=Infinity,xmax=-Infinity,ymin=Infinity,ymax=-Infinity
 for(const {p:{rings},top,base} of items)for(const [x,y] of rings[0]){
  const u=x*cos-y*sin,v=(x*sin+y*cos)*sq
  xmin=Math.min(xmin,x);xmax=Math.max(xmax,x);ymin=Math.min(ymin,y);ymax=Math.max(ymax,y)
  minx=Math.min(minx,u);maxx=Math.max(maxx,u);miny=Math.min(miny,v-top*zz);maxy=Math.max(maxy,v-base*zz)
 }
 const pad=small?19:44,right=small?0:38,ay=small?21:30
 const k=Math.max(.02,Math.min(7,(W-2*pad-right)/Math.max(1,maxx-minx),(H-2*ay)/Math.max(1,maxy-miny)))*cam.k
 const ox=(W-right)/2-(maxx+minx)/2*k+cam.dx,oy=H/2-(maxy+miny)/2*k+cam.dy
 const v:View={k,ox,oy,sin,cos,sq,zz,w:W,h:H}
 const pos=(x:number,y:number,z=0)=>project(v,x,y,z)
 const line=(u:V,t:V)=>{c.moveTo(...u);c.lineTo(...t)}
 const center=(q:Solid)=>pos(q.p.a[0],q.p.a[1],(q.top+q.base)/2)
 const labelHits:{x:number,y:number,w:number,h:number,id:string}[]=[]
 const hasBase=items.some(j=>j.p.type<2)
 const lowest=Math.min(...items.map(q=>q.base))
 const floor=flat?0:lowest-1
 const step=k>2.8?7.07:k>1.3?14.14:k>.65?28.28:56.56
 c.lineWidth=.68;c.beginPath()
 for(let n=-Math.ceil(2200/step);n<=Math.ceil(2200/step);n++){
  const t=n*step
  line(pos(axis.x[0]+t,-4000,floor),pos(axis.x[0]+t,4700,floor))
  line(pos(-4000,axis.y[0]+t,floor),pos(4700,axis.y[0]+t,floor))
 }
 c.strokeStyle=p.night?'#8497bf27':'#7491b424';c.stroke()
 if(!flat){
  const area=new Path2D()
  for(const {p:t,base} of items)if(t.type<2||!hasBase)area.addPath(path(t),matrix(v,base))
  c.save();c.shadowColor=p.night?'#010b20ed':'#31456940';c.shadowBlur=15*D;c.shadowOffsetY=8*D
  c.fillStyle=p.night?'#152942':'#647b9c50';c.fill(area);c.restore()
 }
 const ticks:{point:V,t:string}[]=[]
 if(p.axes){
  const xs=axis.x,ys=axis.y
  c.save();c.lineWidth=.9;c.strokeStyle=p.night?'#b4d7fb65':'#7186a467';c.beginPath();c.setLineDash([6,5])
  const tick=(x:number,y:number,nx:number,ny:number,t:string)=>{
   const [u,j]=pos(x,y,floor),f=(small?15:23)/Math.hypot(nx,ny)
   const end:V=[u+nx*f,j+ny*f];line([u,j],end);ticks.push({point:end,t})
  }
  xs.forEach((x,i)=>{
   if(x<xmin-8||x>xmax+8)return
   line(pos(x,ymin-6,floor),pos(x,ymax+6,floor))
   const flip=cos<-.12?-1:1
   tick(x,flip>0?ymax:ymin,-sin*flip,cos*sq*flip,String(i+1))
  })
  ys.forEach((y,i)=>{
   if(y<ymin-8||y>ymax+8)return
   line(pos(xmin-5,y,floor),pos(xmax+5,y,floor))
   const flip=p.layers.spread&&p.layers.show.slice(4).some(Boolean)&&!flat?(sin<0?-1:1):(sin<-.15?1:-1)
   tick(flip<0?xmin:xmax,y,cos*flip,sin*sq*flip,axis.letters[i])
  })
  c.stroke();c.restore()
 }
 if(flat||!graphics?.paint(c,v,items,D))paintSoftware(c,v,items,flat)
 // Projecting the bounding boxes is inexpensive and keeps small elements selectable by touch.
 const boxes=items.map(q=>{
  let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity,d=0
  for(const [x,y] of q.p.rings[0]){
   const [u,j]=pos(x,y,q.top)
   x0=Math.min(x0,u);x1=Math.max(x1,u);y0=Math.min(y0,j);y1=Math.max(y1,j+(q.top-q.base)*zz*k)
  }
  d=(q.p.a[0]*sin+q.p.a[1]*cos)*zz+q.top*sq
  return {q,x0,x1,y0,y1,d}
 }).filter(t=>t.x1>=-10&&t.x0<W+10&&t.y1>=-10&&t.y0<H+10)
 const projected=(q:Solid)=>{
  const t=new Path2D()
  t.addPath(path(q.p),matrix(v,q.top));return t
 }
 for(const {q,x0,y0,x1,y1} of boxes){
  const focused=q.selected||hover===q.p.id
  if(q.p.type===2&&k<1.5&&x1-x0<3.8){
   c.beginPath();line([(x0+x1)/2,y0],[(x0+x1)/2,y1])
   c.lineWidth=flat?2.5:Math.max(1.65,x1-x0)
   c.strokeStyle=q.fill;c.stroke()
  }
  if(!focused)continue
  if(q.p.type<2||q.p.type>=4){
   c.strokeStyle=q.selected?'#1e41b0':'#123c65';c.lineWidth=q.selected?2.8:1.9
   c.stroke(projected(q))
  }else{
   const [x,y]=center(q)
   c.beginPath();c.arc(x,y,Math.max(9,Math.min(22,(x1-x0)*.7+4)),0,2*Math.PI)
   c.strokeStyle='#fff';c.lineWidth=4;c.stroke()
   c.strokeStyle='#244ff0';c.lineWidth=2;c.stroke()
  }
 }
 const taken:number[][]=[]
 const free=(x:number,y:number,w:number,h:number)=>!taken.some(([u,j,tw,th])=>Math.abs(u-x)<(tw+w)/2+1&&Math.abs(j-y)<(th+h)/2+1)
 c.textBaseline='middle';c.textAlign='center'
 for(const {point:[x,y],t} of ticks){
  const r=small?7:9
  if(x<=r||x>=W-r||y<=r||y>=H-r||!free(x,y,2*r,2*r))continue
  taken.push([x,y,2*r,2*r])
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=p.night?'#253c59':'#f8fcff';c.fill()
  c.strokeStyle='#8c9fb9';c.lineWidth=.85;c.stroke()
  c.fillStyle=p.night?'#e7f2ff':'#435b78';c.font=(small?'9':'10.5')+'px Inter, Arial';c.fillText(t,x,y+.5)
 }
 function tag(x:number,y:number,text:string,bg:string,fg:string,size:number,id='',force=false){
  c.font='700 '+size+'px Inter,Arial'
  const w=c.measureText(text).width+8,h=size+5
  if(x<0||x>W||y<0||y>H||(!force&&!free(x,y,w,h)))return false
  taken.push([x,y,w,h])
  if(bg){
   c.beginPath();c.roundRect(x-w/2,y-h/2,w,h,4)
   c.fillStyle=bg;c.fill()
  }else{
   c.strokeStyle='rgba(255,255,255,.82)';c.lineWidth=2.9;c.strokeText(text,x,y+.5)
  }
  c.fillStyle=fg;c.fillText(text,x,y+.5)
  if(id)labelHits.push({id,x,y,w,h})
  return true
 }
 const rowBy=new Map(p.rows.map(r=>[r.id,r]))
 const once=new Set<string>()
 const tops=items.filter(q=>q.p.type<2)
 if(p.layers.spots){
  c.save();c.resetTransform()
  for(const s of visibleMarks(p.items)){
   const part=tops.find(q=>q.p.id===s.z&&c.isPointInPath(path(q.p),s.a[0],s.a[1]))
   if(!part)continue
   const [x,y]=pos(s.a[0],s.a[1],part.top)
   tag(x,y,heightText(s.e),'#16355cea','white',small?9:11,s.z)
  }
  c.restore()
 }
 for(const q of tops.slice().sort((a,b)=>+b.selected-+a.selected||+(b.p.id===hover)-+(a.p.id===hover)||+a.quiet-+b.quiet)){
  const id=q.p.id,r=rowBy.get(id)!
  const focus=q.selected||id===hover
  if(once.has(id)||(!focus&&(!p.labels||q.quiet||p.layers.spots)))continue
  const [x,y]=pos(q.p.a[0],q.p.a[1],q.top)
  const text=r.alias.replace('Пандус ','П')
  const ok=tag(x,y,text.length>12?text.slice(0,11)+'…':text,focus?'#203f99':'',focus?'white':'#152b46',focus?14:clamp(k*14,small?10:11.5,16),id,focus)
  if(ok)once.add(id)
  if(ok&&p.dates&&p.step<0&&milestones[id]&&id!=='36/1')tag(x,y-20,milestones[id].short,'#935414','#fff',10.5,id)
 }
 function pick(x:number,y:number,touch=false){
  const allowance=touch?6:2
  c.save();c.resetTransform()
  try{
   const labelHit=labelHits.find(t=>Math.abs(t.x-x)<=t.w/2&&Math.abs(t.y-y)<=t.h/2)
   let best='',depth=-Infinity
   for(const {q,x0,y0,x1,y1,d} of boxes){
    if(x<x0-allowance||x>x1+allowance||y<y0-allowance||y>y1+allowance)continue
    if(q.p.type===2&&x1-x0<12&&q.p.rings[0].length<=21){
     if(d+3000>depth){depth=d+3000;best=q.p.id}
     continue
    }
    const t=projected(q)
    c.lineWidth=(q.p.type>1&&q.p.type<4?2*allowance+1:1)
    let hit=c.isPointInPath(t,x,y,'evenodd')||c.isPointInStroke(t,x,y)
    if(!hit&&!flat){
     const down=(q.top-q.base)*zz*k
     for(const ring of q.p.rings)for(let i=0;i<ring.length&&!hit;i++){
      const [x1,y1]=pos(ring[i][0],ring[i][1],q.top),next=ring[(i+1)%ring.length],[x2,y2]=pos(next[0],next[1],q.top)
      if(x<Math.min(x1,x2)||x>Math.max(x1,x2)||x1===x2)continue
      const yy=y1+(x-x1)*(y2-y1)/(x2-x1)
      if(y>=yy&&y<=yy+down)hit=true
     }
    }
    const near=(q.p.type>=2&&q.p.type<4?3000:0)+q.top
    if(hit&&near>=depth){best=q.p.id;depth=near}
   }
   return labelHit?.id||best
  }finally{c.restore()}
 }
 return {pick,center,k,items}
}

export const Scene=forwardRef<Viewer,Params>(function Scene(props,ref){
 const el=useRef<HTMLCanvasElement>(null),latest=useRef(props)
 latest.current=props
 const controls=useRef<Viewer|null>(null),redraw=useRef<()=>void>(()=>{})
 const [tip,setTip]=useState<{x:number,y:number,id:string}|null>(null)
 useImperativeHandle(ref,()=>({zoom:f=>controls.current?.zoom(f),turn:()=>controls.current?.turn(),home:()=>controls.current?.home(),locate:id=>controls.current?.locate(id)}))
 useEffect(()=>{
  const canvas=el.current!
  let graphics:ReturnType<typeof gpu>
  try{graphics=gpu()}catch{}
  let w=0,h=0,D=1,raf=0,hover='',flat=latest.current.flat
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
  let scene:ReturnType<typeof draw>|undefined,anim=0,last='',oldSet='',dead=false,mesh:Solid[]=[]
  const home=():Cam=>({angle:flat?0:(w/h<.96?12:64),tilt:flat?90:latest.current.layers.spread&&latest.current.layers.show.slice(4).filter(Boolean).length>1?(w/h<.96?31:21):(w/h<.96?57:37),k:1,dx:0,dy:0})
  let cam=home()
  function paint(){
   raf=0
   if(h<=0||w<=0||dead)return
   const p=latest.current
   const key=JSON.stringify([p.layers.spread,p.layers.show,p.layers.levels,p.layers.variant])
   if(flat!==p.flat||oldSet!==key){
    flat=p.flat;cam=home();oldSet=key;hover='';setTip(null);cancelAnimationFrame(anim)
   }
   const next=JSON.stringify([key,p.layers.stretch,p.mode,p.mark,p.step,p.selected,p.night,p.rows.map(r=>[r.m,r.status])])
   if(last!==next){mesh=surfaces(p);last=next}
   if(!mesh.length){canvas.getContext('2d')!.clearRect(0,0,canvas.width,canvas.height);scene=undefined;return}
   scene=draw(canvas,w,h,D,cam,p,hover,mesh,graphics)
  }
  function invalidate(){if(!dead&&!raf)raf=requestAnimationFrame(paint)}
  redraw.current=invalidate
  function resize(){
   const b=canvas.getBoundingClientRect();const reset=w===0||(w/h<.96)!==(b.width/b.height<.96)
   w=b.width;h=b.height
   D=clamp(window.devicePixelRatio||1,1,2.4)
   canvas.width=Math.round(w*D);canvas.height=Math.round(h*D)
   if(reset)cam=home()
   invalidate()
  }
  const obs=new ResizeObserver(resize);obs.observe(canvas);resize()
  document.fonts.ready.then(invalidate)
  const pick=(x:number,y:number,touch=false)=>scene?.pick(x,y,touch)||''
  function zoom(factor:number,x=w/2,y=h/2){
   const m=clamp(cam.k*factor,.45,30)/cam.k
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
   const q=scene?.items.find(s=>s.p.id===id)
   if(!q||!scene)return
   const [x,y]=scene.center(q)
   const k=q.p.type>=2&&q.p.type<4?Math.min(20,Math.max(1.4,8*cam.k/scene.k)):w<600?3:2.25,ratio=k/cam.k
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
   if(!moved&&e.type==='pointerup'&&e.button===0)latest.current.onPick(pick(...rel(e),e.pointerType!=='mouse'))
   points.delete(e.pointerId);canvas.style.cursor='grab'
  }
  function leave(){hover='';setTip(null);invalidate()}
  function wheel(e:WheelEvent){e.preventDefault();cancelAnimationFrame(anim);zoom(Math.exp(-clamp(e.deltaY,-150,150)*.002),...rel(e));leave()}
  function block(e:MouseEvent){e.preventDefault()}
  canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointermove',move);canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);canvas.addEventListener('pointerleave',leave);canvas.addEventListener('wheel',wheel,{passive:false});canvas.addEventListener('contextmenu',block)
  return ()=>{obs.disconnect();cancelAnimationFrame(raf);cancelAnimationFrame(anim);dead=true;graphics?.dispose();canvas.removeEventListener('wheel',wheel);canvas.removeEventListener('pointerdown',down);canvas.removeEventListener('pointermove',move);canvas.removeEventListener('pointerup',up);canvas.removeEventListener('pointercancel',up);canvas.removeEventListener('pointerleave',leave);canvas.removeEventListener('contextmenu',block)}
 },[])
 useEffect(()=>{redraw.current()})
 const row=tip&&props.rows.find(r=>r.id===tip.id),u=tip&&byId.get(tip.id)
 return <><canvas className="scene" ref={el} aria-label="Интерактивная модель подземной части. Перетащите для вращения, используйте колесо или два пальца для увеличения."/>
 {tip&&(row||u)&&<div className="hint" style={{left:tip.x,top:tip.y}}>{row?<><b>{label(row.alias)} · {vol(row.plan)}</b><span>{names[row.m]} · {row.parts.map(t=>elev(t.hi)).join(' / ')}</span>{milestones[row.id]&&<span>Проект · {milestones[row.id].date}</span>}<span>{row.plan?pct(row.fraction)+' · ':''}{statusNames[row.status]}</span></>:u?<><b>{objectName(u)}</b><span>{factName(u)} · {elev(u.l)} м</span><span>Оси {gridRef(u)} · ФП {u.z.join(', ')}</span></>:null}</div>}</>
})
