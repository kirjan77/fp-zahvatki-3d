import {Layers3, X, Eye, EyeOff, ScanSearch, ChevronsUpDown, MapPinned, ChevronRight, CalendarCheck, FileText, RotateCcw, BoxSelect} from 'lucide-react'
import {kinds,tints,types,bases,elev,objectName,factName,gridRef,shapeName,initialLayers,filterStats,type Layers,type Piece} from '@/lib/model'
import {fmt,vol} from '@/lib/data'

type Change=(l:Layers)=>void
export function Levels({l,set}:{l:Layers,set:Change}){
 return <div className="levels">{[2,...bases].map(n=>{
  const active=n===2?l.levels.length===3:l.levels.length===1&&l.levels[0]===n
  return <button key={n} className={active?'active':''} aria-pressed={active} onClick={()=>set({...l,levels:n===2||active?bases:[n]})}>{n===2?'Все':elev(n)}</button>
 })}</div>
}
export function LayerPanel({l,set,close,more,open,share}:{l:Layers,set:Change,close?:()=>void,more?:React.ReactNode,share?:React.ReactNode,open:()=>void}){
 const {nz,nc,nw}=filterStats(l)
 return <section className="layerPanel">
  <div className="split"><h2><Layers3/>Слои модели</h2><div className="row"><button title="Сбросить все фильтры" className="textBtn" onClick={()=>set(initialLayers)}><RotateCcw/>Сбросить</button>{close&&<button className="icon" title="Закрыть" onClick={close}><X/></button>}</div></div>
  <div className="miniTitle">Конструкции<span>Показать</span></div>
  <div className="typeRows">{types.map((s,i)=><div className={'typeRow '+(l.show[i]?'':'off')} key={i}>
    <button className="showType" aria-pressed={l.show[i]} aria-label={s} onClick={()=>set({...l,show:l.show.map((v,k)=>i===k?!v:v)})}>
     {l.show[i]?<Eye/>:<EyeOff/>}<i className={'swatch s'+i} style={{background:tints[i]}}/>{s}
    </button>
    <button className="alone" aria-label={'Только '+s.toLowerCase()} onClick={()=>set({...l,show:types.map((_,j)=>i===j)})}><BoxSelect/>Отдельно</button>
  </div>)}</div>
  <div className="miniTitle">Отметка основания, м</div>
  <Levels l={l} set={set}/>
  <div className="miniTitle">Колонны и стены<span>21.12.2026</span></div>
  <div className="levels variants">{(['actual','plan','both'] as const).map((v,i)=><button key={v} title={['Выполнено по схеме','Все контуры с плана','Факт поверх серых контуров плана'][i]} className={l.variant===v?'active':''} aria-pressed={l.variant===v} onClick={()=>set({...l,variant:v,show:l.show.some((s,j)=>s&&j>1)?l.show:[l.show[0],l.show[1],true,true]})}>{['Факт','По плану','Вместе'][i]}</button>)}</div>
  <div className="layerNote">{l.variant==='both'?'Серым показаны участки без отметки о выполнении. ':l.variant==='plan'?'Все контуры по плану ФП. ':''}{l.variant!=='plan'&&l.show[2]&&l.levels.includes(1)&&<><i/>Жёлтым выделена метка за сутки. </>}Высоты ориентировочные.</div>
  <div className="countbar"><span>Захватки <b>{nz}</b></span><span>Опоры <b>{nc}</b></span><span>Стены* <b>{nw}</b></span></div>
  {share}
  {more||<button className="refNote" onClick={open}>* Участки на схеме. Как читать модель <ChevronRight/></button>}
 </section>
}
export function UprightDetail({u,close,locate,go,source}:{u:Piece,close:()=>void,locate:()=>void,go:(id:string)=>void,source:()=>void}){
 const isCol=u.type===2
 return <>
 <div className="panelPart stack detailTop">
  <div className="split"><h2>{objectName(u)}</h2><button className="icon" title="Назад к слоям" onClick={close}><X/></button></div>
  <div className="row"><span className="chip"><i className="swatch" style={{background:u.f?tints[u.type]:'#9aaac0'}}/>{factName(u)}</span></div>
  <h3>{shapeName(u)}</h3>
  <div className="brief">
   <div className="split"><span>Отметка основания</span><b>{elev(u.l)} м</b></div>
   <div className="split"><span>{isCol?'Оси':'Оси у метки'}</span><b>{gridRef(u)}</b></div>
   <div className="split"><span>Высота на схеме</span><b>≈ {fmt(u.h/1000)} м</b></div>
   <div className="split"><span>Ориентир</span><b>{u.r||'Условная высота'}</b></div>
  </div>
  <button className="secondary" onClick={locate}><ScanSearch/>Крупнее</button>
  <p className="fine">{u.f? 'Цветная метка на схеме вертикальных конструкций от 21.12.2026.':'На плане ФП есть контур. Выполнение на 21.12.2026 по этой схеме не подтверждено.'} {u.f===2&&'В легенде за сутки указано 7,75 м³. '}{u.r&&'Высота подобрана по осям и сечению на листах КЖ. '}Код элемента условный. Марку, габариты, высоту бетонирования и приёмку нужно сверить с РД и исполнительными документами.</p>
 </div>
 <div className="panelPart stack"><h3>Участки плиты под элементом</h3>
 {u.z.map(id=><button key={id} className="recent" onClick={()=>go(id)}><div><b>{id.startsWith('Пандус')?id:'Захватка '+id}</b></div><ChevronRight/></button>)}
 <button className="textBtn" onClick={source}><FileText/>План и источники</button></div>
 </>
}

