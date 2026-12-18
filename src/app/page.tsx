'use client'
import React,{useEffect,useRef,useState} from 'react'
import {Box,Sun,Moon,Layers,Boxes,TableProperties,BookOpen,CalendarDays,Search,Plus,Minus,Maximize2,Minimize2,RotateCw,Scan,Hand,Play,Pause,ChevronDown,X,Settings2,FileText,Download,HelpCircle,ClipboardList,Check,ChartNoAxesCombined,Cloud,RefreshCw,Info,ChevronRight,View,SlidersHorizontal,Map as MapIcon,PanelRightOpen} from 'lucide-react'
import {Book,Entry,initial,calc,canon,vol,fmt,names,short,palette,legend,sum,pct,label,Row} from '@/lib/data'
import {Scene,type Viewer} from './Scene'
import {Dialog,EntryForm,ZoneForm,Audit,Source,Config,Guide,type Popup} from './Forms'
import {Overview,Detail} from './Panels'
import {Reports,Export,emptyFilter} from './Reports'
import {readBook,writeBook,STORAGE_KEY} from '../lib/storage'
type ViewMode='month'|'done'
type Tab='model'|'book'|'log'
const tabList:[Tab,string,typeof Box][]=[['model','3D-модель',Box],['book','Накопительная',TableProperties],['log','Журнал',BookOpen]]
const titles={add:'Внести объём',settings:'Параметры учёта',edit:'Карточка захватки',source:'Исходный чертёж',audit:'Сверка с листом',export:'Выгрузка данных',guide:'Как вести учёт'}
function Tool({name,click,on=false,children}:{name:string,click:()=>void,on?:boolean,children:React.ReactNode}){return <button title={name} aria-label={name} onClick={click} className={'icon '+(on?'on':'')}>{children}</button>}
export default function Page(){
 const [night,setNight]=useState(false)
 const [tab,setTab]=useState<Tab>('model'),[mode,setMode]=useState<ViewMode>('month'),[flat,setFlat]=useState(false),[pan,setPan]=useState(false),[full,setFull]=useState(false),[labels,setLabels]=useState(true),[texture,setTexture]=useState(true),[axes,setAxes]=useState(true),[options,setOptions]=useState(false)
 const [selected,select]=useState(''),[mark,highlight]=useState(-1),[step,time]=useState(-1),[playing,play]=useState(false),[search,query]=useState(''),[searching,showSearch]=useState(false)
 const [modal,popup]=useState<Popup>(''),[record,setRecord]=useState<Entry>(),[filter,setFilter]=useState(emptyFilter),[addId,entryFor]=useState(''),[toast,msg]=useState(''),[mobile,expanded]=useState(false)
 const [book,setBook]=useState<Book>(initial),[ready,readySet]=useState(false),[busy,setBusy]=useState(false),[problem,problemSet]=useState(''),[saveError,fail]=useState('')
 const version=useRef(-1),model=useRef<Viewer>(null),input=useRef<HTMLInputElement>(null),panel=useRef<HTMLElement>(null),working=useRef(false),timer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined)
 const s=calc(book),row=s.rows.find(z=>z.id===selected),key=canon(search),matches=s.rows.filter(z=>canon(z.alias).includes(key)||canon(z.id).includes(key)).sort((a,b)=>Number(canon(b.alias)===key)-Number(canon(a.alias)===key))
 function toastMsg(text:string){msg(text);clearTimeout(timer.current);timer.current=setTimeout(()=>msg(''),3500)}
 function load(){
  if(working.current)return
  try{const data=readBook()
   if(!working.current&&data.rev>version.current){setBook(data.book);version.current=data.rev}
   readySet(true);problemSet('')
  }catch{problemSet('Не удалось прочитать журнал в этом браузере. Восстановите доступ к локальному хранилищу.');readySet(false)}
 }
 useEffect(()=>{load();const changed=(e:StorageEvent)=>{if(e.key===STORAGE_KEY)load()};window.addEventListener('storage',changed);return()=>window.removeEventListener('storage',changed)},[])
 useEffect(()=>{
  if(!playing)return
  const t=setTimeout(()=>{if(step>=5){play(false);time(-1)}else time(step+1)},1850)
  return()=>clearTimeout(t)
 },[step,playing])
 useEffect(()=>{
  function keydown(e:KeyboardEvent){
   if(modal)return
   if(e.key==='Escape'){if(searching)showSearch(false);else if(options)setOptions(false);else if(full)setFull(false);else{select('');expanded(false);stop()}}
   else if(e.key==='/'&&tab==='model'&&!['INPUT','TEXTAREA'].includes((e.target as Element).tagName)){e.preventDefault();input.current?.focus()}
  }
  window.addEventListener('keydown',keydown);return()=>window.removeEventListener('keydown',keydown)
 },[modal,tab,full,searching,options])
 useEffect(()=>{if(panel.current)panel.current.scrollTop=0},[selected,tab])
 function stop(){play(false);time(-1);highlight(-1)}
 function choose(id:string,locate=false){
  if(playing||step!==-1)stop()
  select(id);showSearch(false);query('');setOptions(false);expanded(false)
  if(id&&full)setFull(false)
  if(locate&&id){setTab('model');setTimeout(()=>model.current?.locate(id),65)}
 }
 function setMark(v:number){stop();highlight(v);select('');expanded(false);setOptions(false)}
 function change(t:Tab){setTab(t);choose('');stop();setFull(false);setFilter(emptyFilter)}
 function open(v:Popup){fail('');popup(v);setOptions(false);showSearch(false);play(false)
  if(v==='add'){entryFor(tab==='model'?selected:'');setRecord(undefined)}
 }
 function newEntry(id?:string){open('add');entryFor(id||'')}
 function edit(e:Entry){open('add');setRecord(e)}
 function showError(text:string){fail(text);document.querySelector('.inside')?.scrollTo(0,0)}
 async function save(next:Book,message:string){
  if(!ready){showError('Журнал не загружен. Установите соединение и повторите попытку.');load();return false}
  if(working.current)return false
  setBusy(true);working.current=true;fail('')
  try{
   const data=writeBook(next,version.current)
   setBook(data.book);version.current=data.rev
   if(modal==='add'&&tab==='model'&&next.entries.length>book.entries.length){choose(next.entries[0].z);setMode('done');stop()}
   popup('');toastMsg(message);return true
  }catch(e){showError(e instanceof Error?e.message:'Запись не сохранена. Проверьте доступность хранилища браузера.');return false}finally{working.current=false;setBusy(false)}
 }
 function doPlay(){
  if(playing){play(false);return}
  if(step<0||step===5)time(0)
  select('');setMode('month');highlight(-1);play(true)
 }
 const toolbar=<div className="topTools">
  <div className="viewSwitch glass"><button className={!flat?'active':''} onClick={()=>setFlat(false)}><Box/>3D</button><button className={flat?'active':''} onClick={()=>setFlat(true)}><MapIcon/>2D</button></div>
  <div className="searchBox">
   <div className="searchInput glass"><Search/><input placeholder="Найти захватку" ref={input} value={search} onFocus={()=>{setOptions(false);showSearch(true)}} onChange={e=>{query(e.target.value);showSearch(true)}} onKeyDown={e=>{if(e.key==='Enter'&&matches.length){choose(matches[0].id,true);input.current?.blur()}}}/>{searching?<button aria-label="Закрыть поиск" className="icon" onClick={()=>{query('');showSearch(false)}}><X/></button>:<kbd>/</kbd>}</div>
   {searching&&<div className="results glass">{matches.length?matches.map(r=><button key={r.id} onClick={()=>choose(r.id,true)}><span><i className="swatch" style={{background:palette[r.m]}}/>{r.alias}</span><small>{vol(r.plan)}</small></button>):<p>Захватка не найдена</p>}</div>}
  </div>
  <div className="layerWrap"><div className="glass"><Tool name="Слои модели" on={options} click={()=>{showSearch(false);setOptions(!options)}}><Layers/></Tool></div>
  {options&&<div className="layers glass"><h3>Слои модели</h3>{[['Номера захваток',labels,setLabels],['Линии чертежа',texture,setTexture],['Оси',axes,setAxes]].map(([text,val,set])=><label key={String(text)} className="check"><input type="checkbox" checked={!!val} onChange={()=>{(set as typeof setAxes)(!val)}}/>{String(text)}</label>)}<button className="textBtn" onClick={()=>open('source')}><FileText/>Исходный лист</button></div>}</div>
  <div className="modes glass"><button className={mode==='month'?'active':''} onClick={()=>{stop();setMode('month')}}>По месяцам</button><button className={mode==='done'?'active':''} onClick={()=>{stop();setMode('done')}}>Готовность</button></div>
 </div>
 const controls=<div className="camTools">
 <div className="glass"><Tool name="Увеличить" click={()=>model.current?.zoom(1.3)}><Plus/></Tool><Tool name="Уменьшить" click={()=>model.current?.zoom(1/1.3)}><Minus/></Tool></div>
 <div className="glass"><Tool name="Перемещение" on={pan} click={()=>setPan(!pan)}><Hand/></Tool><Tool name="Поворот на 90°" click={()=>model.current?.turn()}><RotateCw/></Tool><Tool name="Вписать модель" click={()=>{model.current?.home();setPan(false)}}><Scan/></Tool></div>
 <div className="glass"><Tool name={night?'Светлый фон':'Тёмный фон'} on={night} click={()=>setNight(!night)}>{night?<Sun/>:<Moon/>}</Tool><Tool name={full?'Вернуть сводку':'Развернуть модель'} click={()=>{setFull(!full);select('');expanded(false)}}>{full?<Minimize2/>:<Maximize2/>}</Tool></div>
 </div>
 const timeline=<div className="timeline">
 {step>=0&&<div className="playRead glass"><b>{names[step]}</b><span>{step===0?'Старт по легенде':'Накопительно по плану'} · {vol(sum(legend.slice(0,step+1)))}</span><Tool name="Завершить показ" click={stop}><X/></Tool></div>}
 {mode==='month'?<div className="timeBox glass">
 <button className="play" title={playing?'Пауза':'Воспроизвести план по месяцам'} aria-label={playing?'Пауза':'Воспроизвести план по месяцам'} onClick={doPlay}>{playing?<Pause fill="currentColor"/>:<Play fill="currentColor"/>}</button>
 <button className={'timeAll '+(step===-1&&mark===-1?'active':'')} onClick={()=>setMark(-1)}>Все</button>
 {short.slice(0,6).map((text,i)=>{
 const active=(step>=0?i<=step:i===mark)
 return <button key={i} title={names[i]} onClick={()=>setMark(i===mark?-1:i)} className={'time '+(active?'active':'')}><i style={{background:palette[i]}}/>{text}{i!==0&&<small> ’{i<3?'26':'27'}</small>}</button>})}
 </div>:<div className="statusBox glass">{['Без записей','В работе','Готово','Сверх плана','Нет объёма'].map((t,i)=><button key={i} className={mark===i?'active':''} onClick={()=>setMark(mark===i?-1:i)}><i className="swatch" style={{background:['#BCC8DA','#FFB543','#3BCCA1','#FB7F6C','#8E92BA'][i]}}/>{t}</button>)}</div>}
 </div>
 return <main className={(full?'expanded ':'')+(night?'night':'')}>
 <header>
 <div className="brand"><img src={import.meta.env.BASE_URL+'favicon.svg'} width="38" height="40" alt=""/><div><h1>Фундаментная плита</h1><p>Оси А–С / 1–13 <span>·</span> 73 захватки</p></div></div>
 <nav>{tabList.map(([v,t,Icon])=><button key={v} className={tab===v?'active':''} onClick={()=>change(v)}><Icon/>{t}</button>)}</nav>
 <div className="headerTools">
 <Tool name="Как вести учёт" click={()=>open('guide')}><HelpCircle/></Tool>
 <Tool name="Скачать и распечатать" click={()=>open('export')}><Download/></Tool>
 <button className="primary" onClick={()=>open('add')}><Plus/><span>Внести объём</span><em>Объём</em></button>
 </div>
 </header>
 {problem&&<div className="problem">{problem}<button onClick={load}><RefreshCw size={16}/> Загрузить</button></div>}
 {tab==='model'?<div className={'work '+(mobile?'mobileUp':'')}>
 <section className="stage" onPointerDown={e=>{if(!(e.target as Element).closest('.searchBox,.layerWrap')){showSearch(false);setOptions(false)}}}>
 {toolbar}
 <div className="canvasWrap">
 <Scene ref={model} rows={s.rows} selected={selected} mode={mode} mark={mark} step={step} flat={flat} labels={labels} texture={texture} axes={axes} night={night} pan={pan} onPick={choose}/>
 </div>
 {controls}
 <div className="stageCaption"><button onClick={()=>open('guide')}><Info/>Условная 3D-схема</button><span>−14,250 / −9,000</span></div>
 {timeline}
 </section>
 {!full&&<><button className="mobileToggle" onClick={()=>expanded(!mobile)}><span>{row?label(row.alias):'Сводка по объекту'}<b>{vol(row?row.fact:s.fact)} · {pct(row?row.fraction:s.fraction)}</b></span><ChevronDown/></button>
 <aside ref={panel} className={row?'detail':''}>
 {row?<Detail z={row} b={book} close={()=>choose('')} open={open} locate={()=>{model.current?.locate(row.id);expanded(false)}} edit={edit} showLog={()=>{change('log');setFilter({...emptyFilter,q:row.alias,exact:row.id})}}/>:<Overview s={s} b={book} mark={mark} mode={mode} highlight={v=>{setMark(v);expanded(false)}} open={open} view={group=>{change('book');setFilter({...emptyFilter,group})}}/>}
 </aside></>}
 </div>:<Reports tab={tab} b={book} f={filter} set={setFilter} choose={id=>{setTab('model');choose(id,true);setFilter(emptyFilter)}} add={newEntry} edit={edit} exp={()=>open('export')}/>}
 {modal&&<Dialog title={modal==='add'&&record?'Изменить запись':titles[modal]} close={()=>{if(!busy)popup('')}} wide={modal==='source'}>
 {saveError&&<div className="saveError" role="alert">{saveError}</div>}
 {modal==='add'&&<EntryForm b={book} s={s} row={s.rows.find(r=>r.id===addId)} save={save} edit={record} busy={busy}/>}
 {modal==='settings'&&<Config b={book} save={save} busy={busy}/>}
 {modal==='edit'&&row&&<ZoneForm z={row} b={book} save={save} busy={busy}/>}
 {modal==='audit'&&<Audit s={s} open={open}/>}
 {modal==='source'&&<Source r={row}/>}
 {modal==='guide'&&<Guide/>}
 {modal==='export'&&<Export b={book} f={filter} save={save} busy={busy} onPrint={()=>{popup('');setTimeout(()=>window.print(),230)}}/>}
 </Dialog>}
 {toast&&<div role="status" className="toast"><Check/>{toast}</div>}
 </main>
}
