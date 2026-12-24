'use client'
import React,{useEffect,useRef,useState} from 'react'
import {Link2,Box,Sun,Moon,Layers,Boxes,TableProperties,BookOpen,CalendarDays,Search,Plus,Minus,Maximize2,Minimize2,RotateCw,Scan,Hand,Play,Pause,ChevronDown,X,Settings2,FileText,Download,HelpCircle,ClipboardList,Check,ChartNoAxesCombined,Cloud,RefreshCw,Info,ChevronRight,View,SlidersHorizontal,Map as MapIcon,PanelRightOpen} from 'lucide-react'
import {Book,Entry,initial,calc,canon,vol,fmt,names,short,palette,legend,sum,pct,label,Row} from '@/lib/data'
import {amount,LayerPanel,Levels,UprightDetail} from './Layers'
import {kinds,tints,groundTypes,readView,viewLink,initialLayers,filterStats,objectName,factName,byId,elev,bases,uprights,type Layers as LayerState} from '@/lib/model'
import {Scene,type Viewer} from './Scene'
import {Dialog,EntryForm,ZoneForm,Audit,Source,Config,Guide,type Popup} from './Forms'
import {Overview,Detail} from './Panels'
import {Reports,Export,emptyFilter} from './Reports'
import {readBook,writeBook,STORAGE_KEY} from '../lib/storage'
type ViewMode='month'|'done'
type Tab='model'|'book'|'log'
const tabList:[Tab,string,typeof Box][]=[['model','3D-модель',Box],['book','Накопительная',TableProperties],['log','Журнал',BookOpen]]
const titles={add:'Внести объём по ФП',settings:'Параметры учёта',edit:'Карточка захватки',source:'План и источники',audit:'Сверка с листом',export:'Выгрузка данных',guide:'Работа с моделью'}
function Tool({name,click,on=false,children}:{name:string,click:()=>void,on?:boolean,children:React.ReactNode}){return <button title={name} aria-label={name} onClick={click} className={'icon '+(on?'on':'')}>{children}</button>}
export default function Page(){
 const [night,setNight]=useState(false),[dates,setDates]=useState(false),[layers,setLayers]=useState<LayerState>(()=>readView().layers)
 const [tab,setTab]=useState<Tab>('model'),[mode,setMode]=useState<ViewMode>('month'),[flat,setFlat]=useState(()=>readView().flat),[pan,setPan]=useState(false),[full,setFull]=useState(false),[labels,setLabels]=useState(true),[axes,setAxes]=useState(true),[options,setOptions]=useState(false)
 const [selected,select]=useState(''),[mark,highlight]=useState(-1),[step,time]=useState(-1),[playing,play]=useState(false),[search,query]=useState(''),[searching,showSearch]=useState(false)
 const [modal,popup]=useState<Popup>(''),[record,setRecord]=useState<Entry>(),[filter,setFilter]=useState(emptyFilter),[addId,entryFor]=useState(''),[toast,msg]=useState(''),[mobile,expanded]=useState(false)
 const [book,setBook]=useState<Book>(initial),[ready,readySet]=useState(false),[busy,setBusy]=useState(false),[problem,problemSet]=useState(''),[saveError,fail]=useState('')
 const version=useRef(-1),model=useRef<Viewer>(null),input=useRef<HTMLInputElement>(null),panel=useRef<HTMLElement>(null),working=useRef(false),timer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined)
 const s=calc(book),row=s.rows.find(z=>z.id===selected),key=canon(search),matches=s.rows.filter(z=>canon(z.alias).includes(key)||canon(z.id).includes(key)).sort((a,b)=>Number(canon(b.alias)===key)-Number(canon(a.alias)===key))
 const {shown,nz,nc,nw}=filterStats(layers),unit=byId.get(selected)
 const ground=groundTypes.filter(i=>layers.show[i])
 const verticalMatches=key?uprights.filter(u=>canon(u.id)===key||canon(u.id).startsWith(key)&&key.length>1).slice(0,20):[]
 useEffect(()=>{
  const onHash=()=>{const v=readView();applyLayers(v.layers);setFlat(v.flat);setTab('model')}
  window.addEventListener('hashchange',onHash)
  return ()=>window.removeEventListener('hashchange',onHash)
 },[])
 async function copyView(){
  const url=viewLink(layers,flat)
  try{await navigator.clipboard.writeText(url);toastMsg('Ссылка на слои и отметку скопирована')}
  catch{window.prompt('Скопируйте ссылку на выбранные слои',url)}
 }
 const share=location.protocol.startsWith('http')&&shown.length>0?<button className="shareView" onClick={copyView}><Link2/>Скопировать ссылку на вид</button>:null
 function applyLayers(next:LayerState){
  stop();setLayers(next);select('');expanded(false)
  if(next===initialLayers){setMode('month');setPan(false);model.current?.home()}
 }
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
  const t=setTimeout(()=>{if(step>=4){play(false);time(-1)}else time(step+1)},1850)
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
  if(playing||step!==-1||locate)stop()
  if(locate&&id&&!shown.some(p=>p.id===id)){
   const up=byId.get(id)
   const kind=up?.type??(id.startsWith('Пандус')?1:0)
   setLayers({...layers,show:layers.show.map((v,i)=>i===kind||v),levels:bases,variant:up&&!up.f?'both':layers.variant})
  }
  select(id);showSearch(false);query('');setOptions(false);expanded(false)
  if(id&&full)setFull(false)
  if(locate&&id){setTab('model');setTimeout(()=>model.current?.locate(id),65)}
 }
 function setMark(v:number){stop();highlight(v);select('');expanded(false);setOptions(false)}
 function change(t:Tab){setTab(t);choose('');stop();setFull(false);setFilter(emptyFilter)}
 function open(v:Popup){fail('');popup(v);setOptions(false);showSearch(false);play(false)
  if(v==='add'){entryFor(tab==='model'&&row?row.id:'');setRecord(undefined)}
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
  if(nz===0)setLayers({...layers,show:layers.show.map((v,i)=>i<2||v)})
  if(step<0||step===4)time(0)
  select('');setMode('month');highlight(-1);play(true)
 }
 const more=<div className="settingsStack">
  {[['Номера захваток',labels,setLabels],['Оси',axes,setAxes],['Даты бетонирования',dates,setDates]].map(([text,val,set])=><label key={String(text)} className="check"><input type="checkbox" checked={!!val} onChange={()=>{(set as typeof setAxes)(!val)}}/>{String(text)}</label>)}
  <label className="check"><input type="checkbox" checked={layers.stretch} onChange={()=>setLayers({...layers,stretch:!layers.stretch})}/>Увеличить высоту ×2,45</label>
  <label className="check"><input type="checkbox" checked={layers.spots} onChange={()=>setLayers({...layers,spots:!layers.spots,show:nz?layers.show:layers.show.map((v,i)=>i<2||v)})}/>Подписи отметок ФП</label>
  <button className="textBtn" onClick={()=>open('source')}><FileText/>План и источники</button>
 </div>
 const toolbar=<div className="topTools">
  <div className="viewSwitch glass"><button className={!flat?'active':''} onClick={()=>setFlat(false)}><Box/>3D</button><button className={flat?'active':''} onClick={()=>setFlat(true)}><MapIcon/>2D</button></div>
  <div className="searchBox">
   <div className="searchInput glass"><Search/><input placeholder="Захватка или код" ref={input} value={search} onFocus={()=>{setOptions(false);showSearch(true)}} onChange={e=>{query(e.target.value);showSearch(true)}} onKeyDown={e=>{if(e.key==='Enter'&&(matches.length||verticalMatches.length)){choose((matches[0]||verticalMatches[0]).id,true);input.current?.blur()}}}/>{searching?<button aria-label="Закрыть поиск" className="icon" onClick={()=>{query('');showSearch(false)}}><X/></button>:<kbd>/</kbd>}</div>
   {searching&&<div className="results glass">{matches.length>0&&matches.map(r=><button key={r.id} onClick={()=>choose(r.id,true)}><span><i className="swatch" style={{background:palette[r.m]}}/>{r.alias}</span><small>{vol(r.plan)}</small></button>)} {verticalMatches.map(u=><button key={u.id} onClick={()=>choose(u.id,true)}>{objectName(u)}<small>{elev(u.l)}</small></button>)}{!matches.length&&!verticalMatches.length&&<p>Элемент не найден</p>}</div>}
  </div>
  <div className="layerWrap"><button aria-label="Слои модели" aria-expanded={options} className={'layerButton glass '+(options?'active':'')} onClick={()=>{showSearch(false);setOptions(!options)}}><Layers/>Слои<ChevronDown/></button>
  {options&&<div className="layerPop glass"><LayerPanel l={layers} set={applyLayers} close={()=>setOptions(false)} more={more} share={share} open={()=>open('guide')}/></div>}</div>
  {!nz?<div className="modes glass modelModes">{(['actual','plan','both'] as const).map((variant,i)=><button key={variant} aria-pressed={layers.variant===variant} className={layers.variant===variant?'active':''} onClick={()=>applyLayers({...layers,variant})}>{['Факт','Проект','Вместе'][i]}</button>)}</div>:<div className="modes glass"><button className={mode==='month'?'active':''} onClick={()=>{stop();setMode('month')}}>По месяцам</button><button className={mode==='done'?'active':''} onClick={()=>{stop();setMode('done')}}>Готовность</button></div>}
 </div>
 const controls=<div className="camTools">
 <div className="glass"><Tool name="Увеличить" click={()=>model.current?.zoom(1.3)}><Plus/></Tool><Tool name="Уменьшить" click={()=>model.current?.zoom(1/1.3)}><Minus/></Tool></div>
 <div className="glass"><Tool name="Перемещение" on={pan} click={()=>setPan(!pan)}><Hand/></Tool><Tool name="Поворот на 90°" click={()=>model.current?.turn()}><RotateCw/></Tool><Tool name="Вписать модель" click={()=>{model.current?.home();setPan(false)}}><Scan/></Tool></div>
 <div className="glass"><Tool name={night?'Светлый фон':'Тёмный фон'} on={night} click={()=>setNight(!night)}>{night?<Sun/>:<Moon/>}</Tool><Tool name={full?'Вернуть сводку':'Развернуть модель'} click={()=>{setFull(!full);select('');expanded(false)}}>{full?<Minimize2/>:<Maximize2/>}</Tool></div>
 </div>
 const timeline=<div className="timeline">
 {step>=0&&<div className="playRead glass"><b>{names[step]}</b><span>{step===0?'Старт по легенде':'Накопительно по проекту'} · {vol(sum(legend.slice(0,step+1)))}</span><Tool name="Завершить показ" click={stop}><X/></Tool></div>}
 {mode==='month'?<div className="timeBox glass">
 <button className="play" title={playing?'Пауза':'Воспроизвести план по месяцам'} aria-label={playing?'Пауза':'Воспроизвести план по месяцам'} onClick={doPlay}>{playing?<Pause fill="currentColor"/>:<Play fill="currentColor"/>}</button>
 <button className={'timeAll '+(step===-1&&mark===-1?'active':'')} onClick={()=>setMark(-1)}>Все</button>
 {short.map((text,i)=>{
 const active=(step>=0?i<=step:i===mark)
 return <button key={i} title={names[i]} onClick={()=>setMark(i===mark?-1:i)} className={'time '+(active?'active':'')}><i style={{background:palette[i]}}/>{text}{i!==0&&<small> ’{i<2?'26':'27'}</small>}</button>})}
 </div>:<div className="statusBox glass">{['Без записей','В работе','Готово','Сверх плана','Нет объёма'].map((t,i)=><button key={i} className={mark===i?'active':''} onClick={()=>setMark(mark===i?-1:i)}><i className="swatch" style={{background:['#BCC8DA','#FFB543','#3BCCA1','#FB7F6C','#8E92BA'][i]}}/>{t}</button>)}</div>}
 </div>
 return <main className={(full?'expanded ':'')+(night?'night':'')}>
 <header>
 <div className="brand"><img src={import.meta.env.BASE_URL+'favicon.svg'} width="38" height="40" alt=""/><div><h1>НЦ «Россия»</h1><p>Подземная часть · 21–24.12.2026</p></div></div>
 <nav>{tabList.map(([v,t,Icon])=><button key={v} className={tab===v?'active':''} onClick={()=>change(v)}><Icon/>{t}</button>)}</nav>
 <div className="headerTools">
 <Tool name="Как читать модель" click={()=>open('guide')}><HelpCircle/></Tool>
 <Tool name="Скачать и распечатать" click={()=>open('export')}><Download/></Tool>
 <button className="primary" onClick={()=>open('add')}><Plus/><span>Внести объём</span><em>Объём</em></button>
 </div>
 </header>
 {problem&&<div className="problem">{problem}<button onClick={load}><RefreshCw size={16}/> Загрузить</button></div>}
 {tab==='model'?<div className={'work '+(mobile?'mobileUp':'')}>
 <section className="stage" onPointerDown={e=>{if(!(e.target as Element).closest('.searchBox,.layerWrap')){showSearch(false);setOptions(false)}}}>
 {toolbar}
 <div className="canvasWrap">
 <Scene ref={model} rows={s.rows} selected={selected} mode={mode} mark={mark} step={step} flat={flat} labels={labels} axes={axes} dates={dates} layers={layers} items={shown} night={night} pan={pan} onPick={choose}/>
 </div>
 {controls}
 {!shown.length&&<div className="emptyStage glass"><Layers/><b>Нет видимых конструкций</b><span>Измените отметку или состав слоёв.</span><button className="primary" onClick={()=>applyLayers(initialLayers)}>Вернуть исходный вид</button></div>}
 <div className="stageCaption"><button onClick={()=>open('guide')}><Info/>Схема {flat?'2D':ground.length&&layers.spread?'3D · Раздвижка':layers.stretch?'3D · Z ×2,45':'3D · Z ×1'}</button>
 <span className={ground.length||layers.levels.length!==3||layers.variant!=='actual'?'currentFilter':''}>{layers.levels.length===3?'Все отметки':elev(layers.levels[0])+' м'} · {layers.variant==='plan'?'Проект':layers.show[5]?'ГИ без карты факта':layers.variant==='actual'?'Факт 21.12':'Проект и факт'}</span></div>
  {nz>0?timeline:ground.length?<div className="timeline"><div className="onlyLegend glass groundLegend">
 {ground.map(i=><button key={i} onClick={()=>applyLayers({...layers,show:layers.show.map((_,k)=>i===k)})}><b><i className="swatch" style={{background:i===5&&layers.variant!=='plan'?'#a3b2cc':tints[i]}}/>{i===5?'ГИ под ФП':kinds[i]}</b><span>{layers.variant==='plan'?'Проект':amount(i)}</span></button>)}
 <button className="textBtn" onClick={()=>applyLayers(initialLayers)}>К ФП</button></div></div>:<div className="timeline"><div className="onlyLegend glass">{nc>0&&<b><i className="swatch" style={{background:'#ec623f'}}/>Опоры · {nc}</b>}{nw>0&&<b><i className="swatch" style={{background:'#0087ba'}}/>Участки стен · {nw}</b>}<button className="textBtn" onClick={()=>applyLayers(initialLayers)}>К ФП</button></div></div>}
 </section>
 {!full&&<><button className="mobileToggle" onClick={()=>expanded(!mobile)}><span>{row?label(row.alias):unit?objectName(unit):ground.length?'Основание · факт по объекту':'Слои и сводка'}<b>{unit?elev(unit.l)+' · '+factName(unit):row?(row.plan?vol(row.fact)+' · '+pct(row.fraction):'Сверить объём'):ground.length?(ground.length===1?kinds[ground[0]]+' · '+amount(ground[0]):'Открыть слои и объёмы'):nz+' захв. · '+nc+' опор · '+nw+' уч. стен'}</b></span><ChevronDown/></button>
 <aside ref={panel} className={row||unit?'detail':''}>
 {unit?<UprightDetail u={unit} close={()=>choose('')} go={id=>choose(id,true)} locate={()=>{model.current?.locate(unit.id);expanded(false)}} source={()=>open('source')}/>:row?<Detail z={row} b={book} close={()=>choose('')} open={open} locate={()=>{model.current?.locate(row.id);expanded(false)}} edit={edit} showLog={()=>{change('log');setFilter({...emptyFilter,q:row.alias,exact:row.id})}}/>:<><LayerPanel l={layers} set={applyLayers} share={share} open={()=>open('guide')}/><Overview s={s} b={book} mark={mark} mode={mode} highlight={v=>{setMark(v);expanded(false)}} open={open} view={group=>{change('book');setFilter({...emptyFilter,group})}}/></>}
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
