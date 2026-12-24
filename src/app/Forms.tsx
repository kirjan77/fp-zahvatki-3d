import {GroundSources} from './Layers'
'use client'
import React,{useEffect,useRef,useState} from 'react'
import {X,Plus,Trash2,Check,TriangleAlert,FileText,BookOpen,Minus,Maximize2,RotateCcw} from 'lucide-react'
import {type Book,type Entry,type Row,type Summary,label,vol,fmt,readNum,names,adjusted,issue,calc,canon,base,target,today,date,months,sourceDone,legend,sum,zones,round} from '@/lib/data'
import {axis,slabs,uprights,levelList} from '@/lib/model'
import {palette} from '@/lib/data'
import {rdRegister} from '@/lib/rd-register'
export type Save=(next:Book,msg:string)=>Promise<boolean>
export type Popup='add'|'settings'|'edit'|'source'|'audit'|'export'|'guide'|''
export function Dialog({title,children,close,wide=false}:{title:string,children:React.ReactNode,close:()=>void,wide?:boolean}){
 const ref=useRef<HTMLDialogElement>(null)
 useEffect(()=>{const d=ref.current!;if(!d.open)d.showModal();return()=>{d.close()}},[])
 return <dialog ref={ref} aria-label={title} className={wide?'wide':''} onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===ref.current)close()}}>
  <section><div className="dialogHead"><h2>{title}</h2><button className="icon" title="Закрыть" onClick={close}><X/></button></div><div className="inside">{children}</div></section>
 </dialog>
}
function amount(t:string,empty=0){return t.trim()?readNum(t):empty}
export const field={inputMode:'decimal' as const,maxLength:14,placeholder:'0,00',autoComplete:'off'}
export function Warn({children}:{children:React.ReactNode}){return <div className="warn"><TriangleAlert size={18}/><span>{children}</span></div>}
export function EntryForm({b,s,row,save,edit,busy}:{b:Book,s:Summary,row?:Row,save:Save,edit?:Entry,busy:boolean}){
 const [id,setId]=useState(edit?.z||row?.id||''),[d,day]=useState(edit?.d||today()),[shift,sh]=useState(edit?.shift||'День'),[q,qty]=useState(edit?String(edit.qty):''),[a,accepted]=useState(edit?.accepted?String(edit.accepted):''),[team,t]=useState(edit?.team||''),[doc,ref]=useState(edit?.doc||''),[note,n]=useState(edit?.note||''),[error,err]=useState(''),[remove,del]=useState(false),[ack,confirm]=useState(false)
 const r=s.rows.find(z=>z.id===id),v=amount(q),ac=amount(a)
 const prev=round((r?.fact||0)-(id===edit?.z?edit.qty:0))
 const dupe=b.entries.some(e=>e.id!==edit?.id&&e.z===id&&e.qty===v&&e.shift===shift&&e.d===d)
 const exceeds=r?.plan&&v>0&&round(prev+v)>r.plan
 const repeated=b.useBase&&v>0&&(d<='2026-12-21'||!!r?.opening&&r.opening>=Number(r.plan))
 async function submit(e:React.FormEvent){
  e.preventDefault()
  if(!id||!d||d>today())return err('Укажите захватку и дату выполнения не позднее сегодняшней.')
  if(!(v>0&&v<=9999999)||!(ac>=0&&ac<=v))return err('Объём должен быть положительным, принято не больше уложенного. До 3 знаков после запятой.')
  if((dupe||exceeds||repeated)&&!ack)return err('Сначала подтвердите дополнительный объём ниже.')
  const record={id:edit?.id||crypto.randomUUID(),z:id,qty:v,accepted:ac,shift,d,team:team.trim(),doc:doc.trim(),note:note.trim()}
  await save({...b,entries:edit?b.entries.map(x=>x.id===edit.id?record:x):[record,...b.entries]},edit?'Запись изменена':(r?.alias+' · добавлено '+vol(v)))
 }
 if(remove&&edit)return <div className="stack"><p>Удалить запись по захватке {r?.alias} за {date(edit.d)} на {vol(edit.qty)}? Накопительная будет пересчитана.</p><div className="row"><button className="secondary" onClick={()=>del(false)}>Отмена</button><button className="danger" disabled={busy} onClick={()=>save({...b,entries:b.entries.filter(e=>e.id!==edit.id)},'Запись удалена')}>Удалить запись</button></div></div>
 return <form className="stack" onSubmit={submit} onChange={()=>{err('');confirm(false)}}>
  <label>Захватка<select required value={id} onChange={e=>setId(e.target.value)}><option value="" disabled>Выберите на плане или из списка</option>{s.rows.map(z=><option key={z.id} value={z.id}>{z.alias} · {vol(z.plan)} · {names[z.m]}</option>)}</select></label>
  {r&&<div className="soft fine split"><span>Уже учтено <b>{vol(prev)}</b></span><span>{r.plan==null?'План не задан':<>Остаток <b>{vol(round(r.plan-prev))}</b></>}</span></div>}
  <div className="two"><label>Дата работ<input type="date" required value={d} max={today()} onChange={e=>day(e.target.value)}/></label><label>Смена<select value={shift} onChange={e=>sh(e.target.value)}><option>День</option><option>Ночь</option></select></label></div>
  <div className="two"><label>За смену, м³<input {...field} required value={q} onChange={e=>qty(e.target.value)}/></label><label>Из них принято, м³<input {...field} value={a} onChange={e=>accepted(e.target.value)}/></label></div>
  <p className="fine">Вносите только новый объём бетона. Принятый объём входит в уложенный. Его можно уточнить позже в журнале.</p>
  <div className="two"><label>Подрядчик<input placeholder="Организация" value={team} maxLength={100} onChange={e=>t(e.target.value)}/></label><label>Основание<input value={doc} placeholder="№ акта или ТТН" maxLength={100} onChange={e=>ref(e.target.value)}/></label></div>
  <label>Комментарий<textarea placeholder="Например, марка бетона или участок в осях" rows={2} maxLength={480} value={note} onChange={e=>n(e.target.value)}/></label>
  {(dupe||exceeds||repeated)?<><Warn>{dupe?'В журнале уже есть такой объём за эту смену. ':''}{repeated?'Дата или захватка может входить в стартовый объём на 21.12.2026. ':''}{exceeds?'Превышение плана на '+vol(round(prev+v-r!.plan!))+'.':''}</Warn>
  <label className="check"><input type="checkbox" checked={ack} onClick={e=>e.stopPropagation()} onChange={e=>{e.stopPropagation();confirm(e.target.checked)}}/>Подтверждаю дополнительный объём</label></>:null}
  {error&&<Warn>{error}</Warn>}
  <div className="row actions">{edit&&<button type="button" className="icon red" title="Удалить запись" onClick={()=>del(true)}><Trash2/></button>}<button disabled={busy} className="primary" type="submit"><Check/>{busy?'Сохранение…':edit?'Сохранить изменения':'Записать объём'}</button></div>
 </form>
}
export function ZoneForm({z,b,save,busy}:{z:Row,b:Book,save:Save,busy:boolean}){
 const stored=adjusted(z,b)
 const [alias,setAlias]=useState(stored.alias),[plan,setPlan]=useState(String(stored.plan??'')),[start,setStart]=useState(String(stored.opening)),[m,setM]=useState(stored.m),[error,err]=useState('')
 const unassigned=round(calc({...b,useBase:true}).unassigned+stored.opening-amount(start))
 async function go(e:React.FormEvent){e.preventDefault()
  const v=plan.trim()?readNum(plan):null,op=amount(start)
  if(!alias.trim()||b.zones&&calc(b).rows.some(x=>x.id!==z.id&&canon(x.alias)===canon(alias)))return err('Укажите уникальное обозначение.')
  if(v!==null&&!(v>0)||!(op>=0))return err('Проверьте объёмы. Допустимо до 3 знаков после запятой.')
  if(unassigned<0)return err('Сумма по захваткам выше общего старта. Сначала уточните его в настройках.')
  await save({...b,zones:{...b.zones,[z.id]:{alias:alias.trim(),m,plan:v,opening:op}}},'Карточка обновлена')
 }
 return <form className="stack" onSubmit={go}>
 <div className="soft fine">На исходной схеме · {z.id} · {vol(z.v)} · {names[z.m]}</div>
 {issue(z)&&<Warn>{issue(z)}</Warn>}
 <label>Обозначение<input required maxLength={28} value={alias} onChange={e=>setAlias(e.target.value)}/></label>
 <label>Группа на модели<select value={m} onChange={e=>setM(Number(e.target.value))}>{names.map((n,i)=><option value={i} key={n}>{n}</option>)}</select></label>
 <div className="two"><label>План, м³<input {...field} value={plan} placeholder="Нет данных" onChange={e=>setPlan(e.target.value)}/></label><label>На старте, м³<input {...field} disabled={!b.useBase} value={start} onChange={e=>setStart(e.target.value)}/></label></div>
 <p className="fine">{b.useBase?'Старт входит в общий объём '+vol(b.base)+'. После распределения останется '+vol(unassigned)+'.':'Сейчас включён учёт с нуля. Стартовые объёмы отключены.'} Изменение карточки не меняет контрольные суммы сводки.</p>
 {error&&<Warn>{error}</Warn>}
 <div className="row actions"><button type="button" className="secondary" onClick={()=>{setAlias(z.id);setPlan(String(z.v??''));setStart(String(z.m===0?z.v??0:0));setM(z.m);err('')}}><RotateCcw/>По листу</button><button disabled={busy} className="primary">Сохранить</button></div>
 </form>
}
export function Config({b,save,busy}:{b:Book,save:Save,busy:boolean}){
 const [use,toggle]=useState(b.useBase),[q,setQ]=useState(String(b.base)),[p,setP]=useState(String(b.target)),[error,err]=useState('')
 const allocated=sum(calc({...b,useBase:true}).rows.map(r=>r.opening))
 return <form className="stack" onSubmit={e=>{e.preventDefault();const start=amount(q),goal=amount(p)
 if(!(start>=allocated)||!(goal>0))return err('Старт должен покрывать распределённые объёмы, ориентир должен быть больше нуля.')
 save({...b,base:start,target:goal,useBase:use},'Параметры учёта сохранены')}}>
 <label className="check"><input type="checkbox" checked={use} onChange={e=>toggle(e.target.checked)}/>Учитывать выполненное до начала журнала</label>
 <p className="fine">Отключите, если будете заносить всю историю с нуля. Записи в журнале сохранятся. График по листу останется доступен.</p>
 <label>Начальный объём по ФП, м³<input {...field} disabled={!use} value={q} onChange={e=>setQ(e.target.value)}/></label>
 <p className="fine">По сводке за июль–декабрь {vol(base)}. На захватки отнесено {vol(allocated)}. Для изменения распределения откройте нужную захватку и выберите «Изменить».</p>
 <label>Общий ориентир, м³<input {...field} required value={p} onChange={e=>setP(e.target.value)}/></label>
 <p className="fine">По умолчанию {vol(target)}. Это сумма исходного выполнения и четырёх плановых объёмов из легенды. Уточните по утверждённой ведомости.</p>
 {error&&<Warn>{error}</Warn>}
 <div className="row actions"><button type="button" className="secondary" onClick={()=>{setQ(String(base));setP(String(target));toggle(true)}}>По листу</button><button className="primary" disabled={busy}>Сохранить</button></div></form>
}
export function Audit({s,open}:{s:Summary,open:(v:Popup)=>void}){
 return <div className="stack audit">
 <h3>План ФП от 21.12.2026</h3>
 <p>73 контура с пандусами. Захватка 26 единая. Захватка 27 разделена на 27/1 и 27/2.</p>
 <div className="brief">{legend.map((v,i)=><div className="split" key={i}><span>{names[i]}</span><b>{vol(v)}</b></div>)}
 <div className="split"><strong>Всего по легенде</strong><strong>{vol(target)}</strong></div></div>
 <p>Суммы по контурам каждого из четырёх плановых месяцев совпадают с легендой. По выполненным контурам читается 79 322,5 м³. Разница с 83 392 м³ составляет 4 069,5 м³.</p>
 <Warn>Для 10, 12 и 14 нужна разбивка. Даже если отнести 3 866 м³ на границе 10 и 12 к этим захваткам, останется расхождение 203,5 м³. Его нельзя автоматически приписать захватке 14.</Warn>
 <p>В текущих настройках без распределения осталось <b>{vol(s.unassigned)}</b>. Объём уже входит в общий итог. При уточнении корректируйте начальное значение захватки.</p>
 <p>На плане два участка В3. В модели западный участок обозначен В3а, восточный — В3б.</p>
 <h3>Вертикальные конструкции</h3><p>Колонны и стены дают 1 685,53 м³ по отдельной схеме. Объём за сутки 7,75 м³ показан справочно. Итоги по вертикальным конструкциям не включены в журнал плиты.</p>
 <button className="secondary" onClick={()=>open('source')}><FileText/>План и источники</button>
 </div>
}
export function Source({r}:{r?:Row}){
 const [scale,zoom]=useState(1),[show,toggle]=useState(true)
 return <div className="sourcePlan">
 <div className="sourceBody">
 <div className="sourceTools"><button aria-label="Уменьшить план" className="icon" onClick={()=>zoom(Math.max(1,scale-.5))}><Minus/></button><button className="textBtn" onClick={()=>zoom(1)}>{Math.round(scale*100)}%</button><button aria-label="Увеличить план" className="icon" onClick={()=>zoom(Math.min(5,scale+.5))}><Plus/></button><label className="check"><input type="checkbox" checked={show} onChange={()=>toggle(!show)}/>Факт</label></div>
 <div className="sourceViewport"><svg viewBox="32 55 820 1080" style={{width:scale*100+'%',display:'block'}} xmlns="http://www.w3.org/2000/svg">
 {zones.map(z=><polygon key={z.id} fill={palette[z.m]} stroke={z.id===r?.id?'#162b97':'white'} strokeWidth={z.id===r?.id?4:1.6} opacity={r && r.id!==z.id ? 0.3 : 1} points={z.p.map(a=>a.join(',')).join(' ')}/>)}
 <g fontSize="12" textAnchor="middle" fill="#435872">
 {axis.x.map((x,i)=><g key={x}><path d={'M '+x+' 91 v1010'} stroke="#16386344" strokeDasharray="4 5"/><text x={x} y="83">{i+1}</text></g>)}
 {axis.y.map((y,i)=><g key={y}><path d={'M 65 '+y+' h676'} stroke="#16386344" strokeDasharray="4 5"/><text x="50" y={y+4}>{axis.letters[i]}</text></g>)}
 </g>
 {show&&uprights.filter(u=>u.f).map(u=><polygon key={u.id} points={u.rings[0].map(a=>a.join(',')).join(' ')} fill={u.type===3?'#0071ba':u.f===2?'#ffb211':'#db3d22'} stroke={u.type===3?'#0071ba':'#ca5031'} strokeWidth={u.type===3?2:.4}/>)}
 {zones.map(z=><text x={z.a[0]} y={z.a[1]} key={z.id} fill="#162745" textAnchor="middle" fontSize="10" fontWeight="bold" stroke="white" strokeWidth="2" paintOrder="stroke">{z.id.replace('Пандус ','П')}</text>)}
 </svg></div></div>
 <div className="sourceNotes stack"><h3>План ФП · 21.12.2026</h3>
 {r&&<b>{label(r.alias)} · {levelList(r)} м</b>}
 <p>Векторная схема по листу «ПЛАН захваток - ФП 211226 (1)». Красным показаны колонны, синим стены, жёлтым метка за сутки по схеме «План-факт Верт. Конст.» от 21.12.2026.</p>
 <p>За основу взяты оси 1–13 / А–С. Локальное понижение на −15,700 показано по КЖ5, л. 15–16. Для верхней группы принята отметка основания −9,000 по схеме ФП и схемам КЖ8 и КЖ9. В заголовках комплектов и штампе л. 2 КЖ8 фигурирует −8,550. Привязку уточняйте по разрезам.</p>
 <GroundSources/><h3>Реестр комплектов КЖ</h3><div className="rdList">{rdRegister.map(x=><div key={x.code}><b>{x.code}</b><span>{x.scope}</span></div>)}</div><p>Перекрытия перечислены справочно. Исходная рабочая документация в модель не включена.</p></div>
 </div>
}
export function Guide(){
 return <div className="stack audit"><h3>Слои, отметки и выбор</h3>
 <p>Нажмите глаз, чтобы скрыть конструкцию. «Отдельно» оставляет один тип. Выберите отметку основания или нажмите «Все». Сброс возвращает исходный вид.</p>
 <p>В разделе колонн и стен «Факт» показывает цветные метки на 21 декабря. «Проект» показывает контуры с плана плиты. «Вместе» выделяет выполненные участки на сером фоне остальных конструкций. Отсутствие метки не подтверждает отсутствие бетона.</p>
 <p>Опоры и участки стен считаются как объекты схемы. Соседние и переходящие через уровни контуры могут быть разделены. Эти числа не заменяют спецификацию. Код элемента присвоен для поиска в модели.</p>
 <p>Вращайте модель пальцем, масштабируйте двумя пальцами или колесом мыши. Перемещайте с помощью кнопки с ладонью. Коснитесь элемента, чтобы открыть карточку. На телефоне раскройте её внизу экрана.</p>
 <GroundSources/><h3>Как читать высоты</h3><p>Основные уровни показаны укрупнённо. Размеры взяты из графики плана. Высоты колонн подобраны по осям и сечениям из КЖ, где удалось сопоставление. Остальные высоты, толщина плиты и стен, границы перепадов условны. Пандусы показаны по контуру без продольного уклона. Для наглядности ось Z можно увеличить в 2,45 раза.</p>
 <p>«Подписи отметок» выводит надписи внутри контура ФП, в том числе у приямков. Приблизьте для детализации. Привязку каждой отметки проверяйте на разрезах. Для разбивки, расчёта объёмов и приёмки используйте РД и исполнительные документы.</p>
 <h3>Журнал плиты и пандусов</h3>
 <p>Начальный объём по легенде составляет 83 392 м³. Добавляйте только новые объёмы. В принятом объёме указывайте часть уложенного. Статус бетонирования и документальная приёмка учитываются отдельно.</p>
 <p>Журнал хранится в браузере. В разделе выгрузки доступны копия JSON и таблицы CSV. Предыдущий журнал сохранён отдельно, если его вели на этом устройстве.</p>
 </div>
}
