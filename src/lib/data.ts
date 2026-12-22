import sheet from './zones.json'
export type Zone = (typeof sheet)[number]
export const zones:Zone[]=sheet
export const names=['Выполнено по листу','Декабрь 2026','Январь 2027','Февраль 2027','Март 2027','Без срока']
export const short=['Факт','Дек','Янв','Фев','Мар']
export const palette=['#64D2B0','#8CA4FA','#69D3EB','#EF93BC','#C3AE78','#9DADC4']
export const statusPalette=['#BCC8DA','#FFB543','#3BCCA1','#FB7F6C','#8E92BA']
export const statusNames=['Без записей','В работе','Выполнено','Сверх плана','Нет объёма']
export const months=['','','','','','','','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь']
export const sourceDone=[1584,4489,18895,23118,24600,10706]
export const base=sourceDone.reduce((a,b)=>a+b,0)
export const legend=[base,10050,24920,11870,16446]
export const target=legend.reduce((a,b)=>a+b,0)
export type Entry={id:string,z:string,d:string,shift:string,qty:number,accepted:number,team:string,doc:string,note:string}
export type Adjust={alias:string,plan:number|null,opening:number,m:number}
export type Book={entries:Entry[],zones:Record<string,Adjust>,base:number,target:number,useBase:boolean}
export const initial:Book={entries:[],zones:{},base,target,useBase:true}
export const fmt=(n:number|null|undefined)=>n==null?'—':Number(n).toLocaleString('ru-RU',{maximumFractionDigits:3}).replace(/(\d)(?=(\d{3})+(?!\d))/g,'$1\u00a0')
export const vol=(n:number|null|undefined)=>n==null?'—':fmt(n)+' м³'
export const pct=(n:number)=>fmt(Math.round(n*1000)/10)+'%'
export const round=(n:number)=>Math.round(n*1000)/1000
export const sum=(arr:number[])=>round(arr.reduce((a,b)=>a+b,0))
export const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Moscow',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())
export const date=(iso:string)=>iso?iso.split('-').reverse().join('.'):'—'
export const readNum=(t:string)=>t.trim() && /^\d{1,7}([.,]\d{1,3})?$/.test(t.trim().replace(/\s/g,''))?Number(t.replace(/\s/g,'').replace(',','.')):NaN
export const canon=(s:string)=>s.toLowerCase().replace(/\s+/g,'').replace(/[bв]/g,'в').replace(/[yuу]/g,'у').replace(/f/g,'ф').replace(/[-–‑]/g,'')
export const adjusted=(z:Zone,b:Book):Adjust=>b.zones[z.id]??{alias:z.id,plan:z.v,opening:z.m===0?(z.v||0):0,m:z.m}
export function calc(b:Book,from='',to='') {
 const entries=b.entries.filter(e=>!to||e.d<=to)
 const byZone=new Map<string,Entry[]>()
 for(const e of entries){if(!byZone.has(e.z))byZone.set(e.z,[]);byZone.get(e.z)!.push(e)}
 const rows=zones.map(z=>{
   const a=adjusted(z,b), opening=b.useBase?a.opening:0,log=byZone.get(z.id)||[]
   const before=round(opening+sum(log.filter(e=>e.d<from).map(e=>e.qty)))
   const list=log.filter(e=>!from||e.d>=from)
   const inc=sum(list.map(e=>e.qty)), accepted=sum(list.map(e=>e.accepted)),fact=round(before+inc)
   const balance=a.plan==null?null:round(a.plan-fact)
   const fraction=a.plan?fact/a.plan:0
   const status=balance==null?4:balance<0?3:balance===0?2:fact>0?1:0
   const warn=z.id.startsWith('В3')||a.m===5||a.plan==null||status===3
   return {...z,...a,opening,before,inc,accepted,fact,balance,fraction,status,warn}
 })
 const opening=b.useBase?b.base:0
 const unassigned=round(opening-sum(rows.map(z=>z.opening)))
 const before=round(unassigned+sum(rows.map(z=>z.before))), inc=sum(rows.map(z=>z.inc))
 const fact=round(before+inc),accepted=sum(rows.map(z=>z.accepted))
 return {rows,opening,unassigned,before,inc,fact,accepted,fraction:fact/b.target,remaining:round(b.target-fact)}
}
export type Summary=ReturnType<typeof calc>
export type Row=Summary['rows'][number]
export function issue(z:Zone){
 if(['10','12','14'].includes(z.id))return 'Выполнено по цвету на плане. На границе 10 и 12 указано 3 866 м³. Отдельные объёмы захваток 10, 12 и 14 требуют сверки.'
 if(z.id.startsWith('В3'))return 'На плане два контура В3. Буквы «а» и «б» добавлены в модели для различения участков по 1 376,5 и 1 050 м³.'
 return ''
}
export function interval(e:Entry,from:string,to:string){return(!from||e.d>=from)&&(!to||e.d<=to)}
export const label=(s:string)=>s.toLowerCase().startsWith('пандус')?s:'Захватка '+s
