import mapped from './mapped.json'
import ground from './ground.json'
export const works=ground
export const groundTypes=[4,5,6]
import columns from './columns.json'
import walls from './walls.json'
import sourceGrid from './grid.json'
import {zones, type Row, palette, statusPalette} from './data'
export const axis=sourceGrid
export const bases=[1,0,-1]
export const elev=(n:number)=>n===1?'−9,000':n===0?'−14,250':'−15,700'
export const heightText=(n:number)=>'−'+(Math.abs(n)/1000).toFixed(3).replace('.',',')
export const at=(l:number)=> (l===1?6.7:l===0?1.45:0)*3.142
export const levelList=(z:typeof zones[number])=>z.parts.map(t=>elev(t.hi)).join(' / ')
export const kinds=['Плита','Пандусы','Колонны','Стены','Стяжка','Гидроизоляция','Подбетонка']
export const tints=['#50b9a2','#9576db','#ec623f','#0087ba','#e89742','#9466c8','#279caa']
export const types=['Фундаментная плита','Пандусы','Колонны','Стены',...ground.slice(0,3).map(w=>w.name)]
export type Layers={show:boolean[],levels:number[],variant:'actual'|'plan'|'both',spread:boolean,stretch:boolean,spots:boolean}
export const initialLayers:Layers={show:[true,true,true,true,false,false,false],spread:true,levels:bases,variant:'actual',stretch:true,spots:false}
export type Piece={
 id:string, type:number, l:number, a:number[], z:string[], rings:number[][][], f:number,
 r:string, h:number, round?:boolean
}
export const slabs:Piece[]=zones.flatMap(z=>z.parts.map(t=>({
 id:z.id,type:z.id.startsWith('Пандус')?1:0,l:t.hi,a:t.a,z:[z.id],
 rings:[t.p],f:0,r:'',h: t.hi===1?1000:t.hi===0?2000:2500
})))
const circle=(x:number,y:number,d:number)=>Array.from({length:20},(_,i)=>[x+d*Math.cos(i*Math.PI/10),y+d*Math.sin(i*Math.PI/10)])
export const uprights:Piece[]=[
 ...columns.map((col,i)=>({
  ...col,id:'К-'+String(i+1).padStart(3,'0'),type:2,round:!!col.d,
  z:[col.z],rings:[col.d?circle(col.a[0],col.a[1],col.d):col.p!]
 })),
 ...walls.map((w,i)=>({id:'Ст-'+String(i+1).padStart(3,'0'),type:3,
  a:w.a,z:w.z,l:w.l,f:w.f,r:'',h:w.h,rings:w.p}))
]
// The three reference surfaces inherit the slab sectors. Only two have mapped progress.
const reference=groundTypes.flatMap(type=>slabs.map((p,i)=>({
 ...p,type,id:'ref-'+type+'-'+i,h:works[type-4].mm!
})))
const mappedWork:Piece[]=mapped.map((p,i)=>({...p,id:'map-'+i,r:'',f:1,h:works[p.type-4].mm!}))
const groundParts:Piece[]=[...reference,...mappedWork]
export const pieces=slabs.concat(uprights,groundParts)
export const byId=new Map([...uprights,...groundParts].map(u=>[u.id,u]))
export const shapeName=(p:Piece)=>p.type===3?'Участок стены':p.round?'Круглая колонна':'Колонна'
export const objectName=(p:Piece)=>p.type>=4?types[p.type]:p.type===3?'Стена '+p.id:'Колонна '+p.id
export const factName=(p:Piece)=>p.type===5?'Справочный контур ФП':p.f===2?'За сутки 21.12':p.f===1?'Факт на 21.12':'Проект'
export function gridRef(p:Piece) {
 const dirs=(points:number[],coord:number,labels:string[])=>{
  const ix=points.map((a,i)=>({a,i})).sort((a,b)=>Math.abs(a.a-coord)-Math.abs(b.a-coord))[0]
  if(Math.abs(ix.a-coord)<2.2)return labels[ix.i]
  const j=points.findIndex((a,k)=>k>0&&(a-coord)*(points[k-1]-coord)<=0)
  return j>0?labels[j-1]+'–'+labels[j]:labels[ix.i]
 }
 return dirs(axis.x,p.a[0],axis.x.map((_,i)=>String(i+1)))+' / '+dirs(axis.y,p.a[1],axis.letters.split(''))
}
export const visible=(layers:Layers,p:Piece)=>layers.show[p.type]&&layers.levels.includes(p.l)&&(
 p.type===5 || (p.type>=4
  ? (p.f?layers.variant!=='plan':layers.variant!=='actual')
  : p.type<2||layers.variant!=='actual'||!!p.f)
)
export const paletteFor=(r:Row,mode:'month'|'done')=>mode==='month'?palette[r.m]:statusPalette[r.status]
export const spotElevations=(id:string)=>Array.from(new Set(axis.marks.filter(m=>m.z===id).map(m=>heightText(m.e))))
export function filterStats(layers:Layers) {
 const shown=pieces.filter(p=>visible(layers,p))
 const nz=new Set(shown.filter(t=>t.type<2).map(t=>t.id)).size
 const nc=shown.filter(t=>t.type===2).length,nw=shown.filter(t=>t.type===3).length
 return {shown,nz,nc,nw}
}
export const visibleMarks=(items:Piece[])=>{
 const ids=new Set(items.flatMap(p=>p.z))
 return axis.marks.filter(m=>ids.has(m.z))
}


const layerCodes=['slab','ramps','columns','walls','screed','water','blind']
const values=['-9.000','-14.250','-15.700']
export function readView(){
 const params=new URLSearchParams(location.hash.slice(1))
 const names=(params.get('layers')||'').split(',')
 const show=layerCodes.map(code=>names.includes(code))
 const level=values.indexOf(params.get('level')||'')
 const variant=params.get('vertical')
 const layers:Layers={...initialLayers,show:show.some(Boolean)?show:initialLayers.show,
  levels:level>=0?[bases[level]]:bases,
  variant:variant==='both'||variant==='plan'?variant:'actual',
  spread:params.get('spread')!=='0',stretch:params.get('z')!=='1',spots:params.get('spots')==='1'}
 return {layers,flat:params.get('view')==='2d'}
}
export function viewLink(layers:Layers,flat:boolean){
 const valuesList:string[]=[]
 if(layers.show.some((v,i)=>v!==initialLayers.show[i]))valuesList.push('layers='+layerCodes.filter((_,i)=>layers.show[i]).join(','))
 if(layers.levels.length===1)valuesList.push('level='+values[bases.indexOf(layers.levels[0])])
 if(layers.variant!=='actual')valuesList.push('vertical='+layers.variant)
 if(!layers.spread)valuesList.push('spread=0')
 if(!layers.stretch)valuesList.push('z=1')
 if(flat)valuesList.push('view=2d')
 if(layers.spots)valuesList.push('spots=1')
 return location.href.split('#')[0]+(valuesList.length?'#'+valuesList.join('&'):'')
}
