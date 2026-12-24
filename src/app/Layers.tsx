import {Layers3, X, Eye, EyeOff, ScanSearch, ChevronsUpDown, MapPinned, ChevronRight, CalendarCheck, FileText, RotateCcw, BoxSelect} from 'lucide-react'
import {works,groundTypes,kinds,tints,types,bases,elev,objectName,factName,gridRef,shapeName,initialLayers,filterStats,type Layers,type Piece} from '@/lib/model'
import {fmt,vol} from '@/lib/data'

export const amount=(i:number)=>fmt(works[i-4].fact)+' '+works[i-4].unit
export function GroundInfo({i}:{i:number}){
 const w=works[i-4]
 return <div className="groundInfo">
  <div className="split"><strong>{i===5?'Под плитой':w.name}</strong><b>{amount(i)}</b></div>
  <div>{w.source} {w.code&&' · '+w.code}</div>
  {w.target&&<div>План СУИД {fmt(w.target)} {w.unit} · {fmt(Math.round(w.fact/w.target*10000)/100)} %</div>}
  {i===6&&<div>Схема 21.12 · {fmt(w.sheet)} м³</div>}
  {i===5&&<><div className="split wallLine"><strong>Стены · отдельно</strong><b>{amount(7)}</b></div><div>{works[3].source} · {works[3].code}</div><div>План СУИД {fmt(works[3].target)} м² · {fmt(Math.round(works[3].fact/works[3].target!*10000)/100)} %</div></>}
 </div>
}
export function GroundSources(){
 return <><h3>Основание ФП · объёмы по объекту</h3>
 {groundTypes.map(i=><GroundInfo key={i} i={i}/>)}
 <p>Схемы «Графическое представление бетонных работ» по подбетонке и стяжке от 21.12.2026 совмещены с осями плиты. Цветные заливки оцифрованы приближённо и обрезаны по границам ФП. Суммы взяты из легенд и выгрузки СУИД № 6 от 24.12.2026, лист «Работы», графа «Фактический прогресс (объем)». Для стяжки отдельной строки в выгрузке нет.</p>
 <p>В СУИД объём подбетонки на 3,94 м³ больше, чем на схеме. Объёмы из разных источников не суммируются. У гидроизоляции нет карты факта. В модели показан справочный контур под плитой. По стенам приведён только объём.</p>
 <p>НВО1, стр. 9–10 PDF и НВО2. Для трёх слоёв приняты типовые толщины из разреза НВО1. Промежуточные материалы, дренаж и локальные узлы опущены. Границы в режиме «Проект» повторяют контуры ФП и пандусов. Раздвижка условная. Фильтры меняют графику, все объёмы относятся к объекту в целом. Приёмку проверяйте по ИД.</p></>
}
type Change=(l:Layers)=>void
export function Levels({l,set}:{l:Layers,set:Change}){
 return <div className="levels">{[2,...bases].map(n=>{
  const active=n===2?l.levels.length===3:l.levels.length===1&&l.levels[0]===n
  return <button key={n} className={active?'active':''} aria-pressed={active} onClick={()=>set({...l,levels:n===2||active?bases:[n]})}>{n===2?'Все':elev(n)}</button>
 })}</div>
}
export function LayerPanel({l,set,close,more,open,share}:{l:Layers,set:Change,close?:()=>void,more?:React.ReactNode,share?:React.ReactNode,open:()=>void}){
 const {nz,nc,nw}=filterStats(l)
 const active=groundTypes.filter(i=>l.show[i])
 return <section className="layerPanel">
  <div className="split"><h2><Layers3/>Слои модели</h2><div className="row"><button title="Сбросить все фильтры" className="textBtn" onClick={()=>set(initialLayers)}><RotateCcw/>Сбросить</button>{close&&<button className="icon" title="Закрыть" onClick={close}><X/></button>}</div></div>
  <div className="miniTitle">Конструкции<span>Показать</span></div>
  <div className="typeRows">{types.map((s,i)=><div key={i}>
    {i===4&&<div className="miniTitle groundTitle">Основание ФП · факт<button className="textBtn" onClick={()=>set({...l,spread:true,show:types.map((_,j)=>j>=4)})}>Три слоя</button></div>}
    <div className={'typeRow '+(l.show[i]?'':'off')}>
    <button className="showType" aria-pressed={l.show[i]} aria-label={s} onClick={()=>set({...l,show:l.show.map((v,k)=>i===k?!v:v)})}>
     {l.show[i]?<Eye/>:<EyeOff/>}<i className={'swatch s'+i} style={{background:i===5&&l.variant!=='plan'?'#a3b2cc':tints[i]}}/><span>{s}{i>=4&&<small>{i===5?'Под ФП · ':''}{amount(i)} · {works[i-4].source.split(' · ')[1].slice(0,5)}</small>}</span>
    </button>
    <button className="alone" aria-label={'Только '+s.toLowerCase()} onClick={()=>set({...l,show:types.map((_,j)=>i===j)})}><BoxSelect/>Отдельно</button>
  </div></div>)}</div>
  {active.length>0&&<label className="check spread"><input type="checkbox" checked={l.spread} onChange={()=>set({...l,spread:!l.spread})}/>Раздвинуть слои в 3D</label>}
  <div className="miniTitle">Отметка ФП, м</div>
  <Levels l={l} set={set}/>
  <div className="miniTitle">Отображение<span>Вертикали и основание</span></div>
  <div className="levels variants">{(['actual','plan','both'] as const).map((v,i)=><button key={v} title={['Выполнено по схеме','Проектные контуры','Факт поверх серых контуров плана'][i]} className={l.variant===v?'active':''} aria-pressed={l.variant===v} onClick={()=>set({...l,variant:v,show:l.show.some((s,j)=>s&&j>1)?l.show:l.show.map((v,k)=>v||k===2||k===3)})}>{['Факт','Проект','Вместе'][i]}</button>)}</div>
  <div className="layerNote">{l.variant==='both'?'Серый фон — без разметки факта. ':l.variant==='plan'?'Контуры по схеме ФП. ':''}{l.variant!=='plan'&&l.show[2]&&l.levels.includes(1)&&<><i/>Жёлтым выделена метка за сутки. </>}{active.length?'Схемы на 21.12.2026. Суммы по объекту, без разбивки по отметкам.':'Высоты ориентировочные.'}</div>
  {l.show[5]&&<div className="waterNote">Гидроизоляция под ФП показана условно. Нет карты факта. По стенам отдельно {amount(7)}.</div>}
  {active.length>0&&<details className="groundTotals"><summary>Факт по объекту и источники</summary>{active.map(i=><GroundInfo key={i} i={i}/>)}<button className="textBtn" onClick={open}>Подробнее об объёмах <ChevronRight/></button></details>}
  {l.show.slice(0,4).some(Boolean)&&<div className="countbar"><span>Захватки <b>{nz}</b></span><span>Опоры <b>{nc}</b></span><span>Стены* <b>{nw}</b></span></div>}
  {share}
  {more||<button className="refNote" onClick={open}>Как читать модель и объёмы <ChevronRight/></button>}
 </section>
}
export function UprightDetail({u,close,locate,go,source}:{u:Piece,close:()=>void,locate:()=>void,go:(id:string)=>void,source:()=>void}){
 if(u.type>=4)return <div className="panelPart stack detailTop">
  <div className="split"><h2>{objectName(u)}</h2><button className="icon" title="Назад к слоям" onClick={close}><X/></button></div>
  <div className="row"><span className="chip">{factName(u)}</span></div>
  <div className="brief"><div className="split"><span>Отметка ФП</span><b>{elev(u.l)} м</b></div>
  <div className="split"><span>Типовой разрез НВО1</span><b>{u.h} мм</b></div></div>
  <button className="secondary" onClick={locate}><ScanSearch/>Крупнее</button>
  <h3>Факт по объекту</h3><GroundInfo i={u.type}/>
  <p className="fine">{works[u.type-4].note} {u.type===5?'Границы выполнения неизвестны.':'Цветные участки оцифрованы по схеме от 21.12.2026.'} Общий объём не распределён по захваткам. Приёмка по ИД не проверена.</p>
  <button className="recent" onClick={()=>go(u.z[0])}><b>Перейти к ФП · {u.z[0]}</b><ChevronRight/></button>
  <button className="textBtn" onClick={source}><FileText/>План и источники</button>
 </div>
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

