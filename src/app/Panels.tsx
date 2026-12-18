'use client'
import React from 'react'
import {X,SlidersHorizontal,ClipboardCheck,Pencil,FileText,TriangleAlert,ScanSearch,Plus,ChevronRight,Clock3,Layers3,Info,Check,ChartNoAxesCombined,MapPinned,ClipboardList} from 'lucide-react'
import {Book,Entry,Summary,Row,calc,vol,fmt,pct,sum,round,names,palette,statusPalette,statusNames,issue,legend,label,date,months} from '@/lib/data'
import {Popup,Warn} from './Forms'
export function Ring({n}:{n:number}){
 return <div className="ring"><svg viewBox="0 0 110 110" width="100%" aria-hidden>
  <circle r="47" cx="55" cy="55" fill="none" stroke="#E9EEF6" strokeWidth="9"/>
  <circle r="47" cx="55" cy="55" fill="none" stroke={n>1?'#F66F58':'#2AC199'} strokeWidth="9" strokeLinecap="round" strokeDasharray={Math.min(1,n)*295.31+' 310'} transform="rotate(-90 55 55)"/>
 </svg><b>{pct(n)}</b></div>
}
export function Overview({b,s,mark,mode,highlight,open,view}:{b:Book,s:Summary,mark:number,mode:'month'|'done',highlight:(k:number)=>void,open:(x:Popup)=>void,view:(filter:string)=>void}){
 const month=mode==='month'
 const groups=(month?names:statusNames).map((name,i)=>{
  const rows=s.rows.filter(z=>(month?z.m:z.status)===i)
  const v=month?sum(rows.map(z=>z.plan||0)):rows.length
  return {name,count:rows.length,v,idx:i,color:(month?palette:statusPalette)[i]}
 })
 const max=Math.max(...groups.map(x=>x.v))
 return <>
 <div className="panelPart progressSummary">
 <div className="split"><h2>Сводка по объекту</h2><button className="icon" aria-label="Настроить учёт" title="Настроить учёт" onClick={()=>open('settings')}><SlidersHorizontal/></button></div>
 <div className="overview">
 <Ring n={s.fraction}/><div><div className="muted">Накоплено</div><div className="major">{fmt(s.fact)} <small>м³</small></div><div className="fine">из {vol(b.target)} по ориентиру</div></div></div>
 <div className="stats"><div><span>На старте</span><strong>{vol(s.opening)}</strong></div><div><span>В журнале</span><strong className="blue">{vol(s.inc)}</strong></div><div><span>Остаток</span><strong className={s.remaining<0?'red':''}>{vol(s.remaining)}</strong></div></div>
 </div>
 <div className="panelPart groups">
 <div className="split"><h3>{month?'Захватки по этапам':'Готовность захваток'}</h3><span className="units">{month?'м³':'шт.'}</span></div>
 <div className="bands">{groups.map(g=><button key={g.idx} className={'band '+(mark===g.idx?'picked':'')} onClick={()=>highlight(mark===g.idx?-1:g.idx)}>
 <span className="bandA"><i className="swatch" style={{background:g.color}}/>{g.name}{month&&<small>{g.count}</small>}</span><b>{fmt(g.v)}{month&&g.idx===0&&s.rows.some(z=>z.m===0&&!z.plan)?'*':''}</b>
 <span className="track"><i style={{width:100*g.v/max+'%',background:g.color}}/></span>
 </button>)}</div>
 <p className="fine">{month?'По подписям контуров и уточнениям. '+(s.rows.some(z=>z.m===0&&!z.plan)?'* Без разбивки 10, 12 и 14.':''):'По начальному объёму и внесённым сменам. Выберите строку для подсветки.'}</p>
 </div>
 <div className="panelEnd"><button className="attention" onClick={()=>open('audit')}><span className="amberIcon"><TriangleAlert/></span><div><b>Сверка с листом</b><span>Расхождение декабря · 2 050 м³</span></div><ChevronRight/></button>
 <button className="textBtn" onClick={()=>open('source')}><FileText/>Исходный чертёж</button></div>
 </>
}
export function Detail({z,b,close,open,locate,edit,showLog}:{z:Row,b:Book,close:()=>void,open:(v:Popup)=>void,locate:()=>void,edit:(v:Entry)=>void,showLog:()=>void}){
 const entries=b.entries.filter(e=>e.z===z.id).sort((a,b)=>b.d.localeCompare(a.d))
 return <>
 <div className="panelPart detailTop"><div className="split"><h2>{label(z.alias)}</h2><button className="icon" title="К сводке" onClick={close}><X/></button></div>
 <div className="row"><span className="chip"><i className="swatch" style={{background:palette[z.m]}}/>{names[z.m]}</span><button className="textBtn" onClick={()=>open('edit')}><Pencil/>Изменить</button></div>
 <div className="overview"><Ring n={z.fraction}/><div><div className="muted">{z.plan?statusNames[z.status]:'Объём не задан'}</div><div className="major">{!z.plan&&!z.fact?'—':fmt(z.fact)} <small>м³</small></div><div className="fine">{z.plan?'из '+vol(z.plan)+' по плану':'Уточните план захватки'}</div></div></div>
 <div className="stats"><div><span>На старте</span><strong>{!z.plan&&!z.opening?'—':vol(z.opening)}</strong></div><div><span>В журнале</span><strong className="blue">{vol(z.inc)}</strong></div><div><span>Остаток</span><strong className={z.status===3?'red':''}>{vol(z.balance)}</strong></div></div>
 <button className="primary full" onClick={()=>open('add')}><Plus/>Внести объём</button>
 </div>
 <div className="panelPart stack"><h3>Данные захватки</h3>
 <div className="brief"><div className="split"><span>Код на схеме</span><b>{z.id}</b></div><div className="split"><span>Ближайшие оси</span><b>{z.axes}</b></div><div className="split"><span>Объём по подписи</span><b>{vol(z.v)}</b></div>{z.labelMonth>0&&<div className="split"><span>Месяц по подписи</span><b>{months[z.labelMonth]} 2026</b></div>}</div>
 {issue(z)&&<Warn>{issue(z)}</Warn>}
 <div className="row"><button className="secondary" onClick={locate}><ScanSearch/>Крупнее</button><button className="secondary" onClick={()=>open('source')}><FileText/>Чертёж</button></div>
 </div>
 <div className="panelPart stack"><div className="split"><h3>Смены · {entries.length}</h3>{entries.length>0&&<button className="textBtn" onClick={showLog}>Журнал</button>}</div>
 {entries.length?<><p className="fine">Принято {vol(z.accepted)} из {vol(z.inc)} по журналу</p>{entries.slice(0,5).map(e=><button className="recent" key={e.id} onClick={()=>edit(e)}><div><b>{date(e.d)} · {e.shift}</b><span>{e.doc||e.team||'Без документа'}</span></div><b>{vol(e.qty)}</b><Pencil size={15}/></button>)}</>:<p className="fine">По этой захватке пока нет записей в журнале.</p>}
 </div></>
}
