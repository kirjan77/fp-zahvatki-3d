'use client'
import React,{useEffect,useRef,useState} from 'react'
import {X,Plus,Trash2,Check,TriangleAlert,FileText,BookOpen,Minus,Maximize2,RotateCcw} from 'lucide-react'
import {type Book,type Entry,type Row,type Summary,label,vol,fmt,readNum,names,adjusted,issue,calc,canon,base,target,today,date,months,sourceDone,legend,sum,zones,round} from '@/lib/data'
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
 const repeated=b.useBase&&!!r?.opening&&v>0&&r.opening>=Number(r.plan)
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
  {(dupe||exceeds||repeated)?<><Warn>{dupe?'В журнале уже есть такой объём за эту смену. ':''}{repeated?'Захватка уже учтена в начальном объёме. ':''}{exceeds?'Превышение плана на '+vol(round(prev+v-r!.plan!))+'.':''}</Warn>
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
 <label>Начальный объём по объекту, м³<input {...field} disabled={!use} value={q} onChange={e=>setQ(e.target.value)}/></label>
 <p className="fine">По сводке за июль–ноябрь {vol(base)}. На захватки отнесено {vol(allocated)}. Для изменения распределения откройте нужную захватку и выберите «Изменить».</p>
 <label>Общий ориентир, м³<input {...field} required value={p} onChange={e=>setP(e.target.value)}/></label>
 <p className="fine">По умолчанию {vol(target)}. Это сумма исходного выполнения и пяти плановых объёмов из легенды. Уточните по утверждённой ведомости.</p>
 {error&&<Warn>{error}</Warn>}
 <div className="row actions"><button type="button" className="secondary" onClick={()=>{setQ(String(base));setP(String(target));toggle(true)}}>По листу</button><button className="primary" disabled={busy}>Сохранить</button></div></form>
}
export function Audit({s,open}:{s:Summary,open:(v:Popup)=>void}){
 return <div className="stack audit">
 <div className="fine">План ФП до марта 2027 г. · первая редакция · оси А–С / 1–13</div>
 <h3>Как посчитан старт</h3>
 <div className="brief">{sourceDone.map((v,i)=><div className="split" key={v}><span>{months[i+7]} 2026</span><b>{vol(v)}</b></div>)}<div className="split"><b>По месяцам</b><b>{vol(base)}</b></div></div>
 <p>В легенде итог округлён до ≈59 330 м³. 26 из 29 зелёных участков имеют индивидуальные подписи на 53 923 м³. Для 10, 12 и 14 нужна разбивка. Подпись «= 3866 м³» у границы 10 и 12 не распределена.</p>
 <p className="soft">Текущий нераспределённый старт — <b>{vol(s.unassigned)}</b>. Он уже входит в сводку. Уточняйте начальные объёмы через «Изменить» в карточке. Повторно вносить их за смену не нужно.</p>
 <h3>План по исходному листу, м³</h3>
 <div className="brief"><div className="auditGrid fine"><span>Месяц</span><span>Легенда</span><span>Подписи</span></div>{legend.map((v,i)=>{const a=sum(zones.filter(z=>z.m===i).map(z=>z.v||0));return i===0?null:<div className={'auditGrid '+(a!==v?'amber':'')} key={i}><span>{names[i]}</span><b>{fmt(v)}</b><b>{fmt(a)}</b></div>})}<div className="auditGrid"><b>Всего</b><b>{fmt(sum(legend.slice(1)))}</b><b>{fmt(sum(zones.filter(z=>z.m>0&&z.m<6).map(z=>z.v||0)))}</b></div></div>
 <Warn>Декабрь отличается на 2 050 м³. Это объём 24/1. Причину расхождения нужно проверить. У В3 зелёная заливка и синяя граница, 1 050 м³ не отнесены к отдельному месяцу.</Warn>
 <p>У-01–У-06 — рабочие коды шести контуров без однозначного номера. В модели сохранены очертания захваток. Разделение на уровни −14,250 и −9,000 показано условно, толщина увеличена для наглядности. Объёмы взяты из подписей, вычислять их по 3D-геометрии нельзя.</p>
 <div className="row"><button className="secondary" onClick={()=>open('source')}><FileText/>Чертёж</button><button className="primary" onClick={()=>open('settings')}>Настроить учёт</button></div></div>
}
export function Source({r}:{r?:Row}){
 const holder=useRef<HTMLDivElement>(null),[scale,setScale]=useState(r?2:1)
 useEffect(()=>{if(!holder.current)return
 const h=holder.current
 if(!r){h.scrollTo(0,0);return}
 const frame=requestAnimationFrame(()=>h.scrollTo(h.scrollWidth*r.a[0]/842-h.clientWidth/2,h.scrollHeight*r.a[1]/1191-h.clientHeight/2))
 return ()=>cancelAnimationFrame(frame)
 },[r,scale])
 return <div className="stack"><div className="split"><div className="fine">{r?r.alias+' · '+vol(r.v):'Схема захваток · первая редакция'}</div><div className="row"><button title="Уменьшить" className="icon" onClick={()=>setScale(Math.max(1,scale-1))}><Minus/></button>{scale}×<button title="Увеличить" className="icon" onClick={()=>setScale(Math.min(7,scale+1))}><Plus/></button></div></div>
 <div className="sourceScroll" ref={holder}><svg viewBox="0 0 842 1191" style={{width:(scale*100)+'%',display:'block'}}><image href={import.meta.env.BASE_URL+'plan.webp'} width="842" height="1191"/>{r&&<polygon points={r.p.map(p=>p.join(',')).join(' ')} fill="#ffb40025" stroke="#f43f36" strokeWidth="2" strokeLinejoin="round"/>}</svg></div></div>
}
export function Guide(){
 return <div className="stack audit"><h3>От обхода до отчёта</h3><p><b>1. Сверьте старт.</b> В «Сверке с листом» проверьте начальные 59 328 м³. При необходимости переключитесь на учёт с нуля. Уточняйте номер, план, месяц и начальный объём в карточке.</p><p><b>2. Выберите участок.</b> Нажмите на контур или найдите номер поиском. «Чертёж» откроет исходную схему с подсветкой контура. Для вращения потяните модель, для переноса используйте режим руки или Shift. Масштаб меняют колесо и два пальца.</p><p><b>3. Внесите смену.</b> Введите только прибавку. Например, 80 и 120 м³ за две смены дадут 200 м³. Если принято 170 м³, это часть двух записей. Редактируйте принятую часть в журнале.</p><p><b>4. Закройте период.</b> На вкладке «Накопительная» выберите даты. К объёму до начала периода прибавится факт за период. Приёмка выводится отдельно. Выгрузите ведомость или журнал через меню скачивания.</p><p><b>5. Покажите ход работ.</b> «По месяцам» показывает график, кнопка воспроизведения — его последовательность. «Готовность» показывает учтённый объём. Цветовое заполнение отражает долю объёма, а не физическую границу бетонирования.</p></div>
}
