'use client'
import {levelList} from '@/lib/model'
import {checkBook,previousBook} from '@/lib/storage'
import React,{useState} from 'react'
import {Plus,Search,Download,Pencil,FileSpreadsheet,Database,Upload,ChevronRight,Printer,X,CalendarRange,ClipboardList} from 'lucide-react'
import {type Book,type Entry,type Row,type Summary,calc,label,today,date,fmt,vol,sum,pct,canon,names,statusNames,statusPalette,palette,interval,round} from '@/lib/data'
import {Warn,type Save} from './Forms'
export type Filter={from:string,to:string,q:string,group:string,exact:string}
export const emptyFilter={from:'',to:'',q:'',group:'',exact:''}
function data(b:Book,f:Filter) {
 const s=calc(b,f.from,f.to)
 const q=canon(f.q)
 const selected=s.rows.filter(z=>(f.exact?f.exact===z.id:!q||[z.alias,z.id].some(t=>canon(t).includes(q)))&&(!f.group||(f.group==='warn'?z.warn:f.group==='work'?z.inc>0:z.m===Number(f.group))))
 const list=b.entries.filter(e=>selected.some(z=>z.id===e.z)&&interval(e,f.from,f.to)).sort((a,b)=>b.d.localeCompare(a.d)||b.shift.localeCompare(a.shift))
 const all=selected.length===s.rows.length
 const start=all?s.before:sum(selected.map(z=>z.before)),plus=sum(selected.map(z=>z.inc)),total=round(start+plus),accepted=sum(selected.map(z=>z.accepted))
 return {s,selected,list,all,start,plus,total,accepted}
}
export const per=(f:Filter)=>(f.from?'с '+date(f.from):'С начала учёта')+(f.to?' по '+date(f.to):'')
export function Reports({b,tab,f,set,choose,edit,add,exp}:{b:Book,tab:string,f:Filter,set:(f:Filter)=>void,choose:(z:string)=>void,edit:(v:Entry)=>void,add:(z?:string)=>void,exp:()=>void}){
 const journal=tab==='log'
 const {s,selected,list,all,start,plus,total,accepted}=data(b,f)
 const fields=(p:Partial<Filter>)=>set({...f,...p})
 const error=f.from&&f.to&&f.from>f.to
 return <div className="reports">
 <div className="split title"><div><h1>{journal?'Журнал бетонирования ФП':'Накопительная по ФП'}</h1><p className="fine">{per(f)} · {journal?list.length+' зап.':selected.length+' из '+s.rows.length+' захваток'} · м³</p></div>
 <div className="row noPrint"><button className="secondary" onClick={exp}><Download/>Выгрузить</button></div></div>
 <div className="filters noPrint">
 <div className="searchInput"><Search/><input placeholder="Найти захватку" value={f.q} onChange={e=>fields({q:e.target.value,exact:''})}/></div>
 <select aria-label="Группа" value={f.group} onChange={e=>fields({group:e.target.value})}><option value="">Все захватки</option><option value="warn">На сверку</option><option value="work">С новыми объёмами</option>{names.map((n,i)=><option value={i} key={i}>{n}</option>)}</select>
 <label>С<input aria-label="Начало периода" type="date" max={f.to||today()} value={f.from} onChange={e=>fields({from:e.target.value})}/></label>
 <label>По<input aria-label="Конец периода" type="date" min={f.from} max={today()} value={f.to} onChange={e=>fields({to:e.target.value})}/></label>
 <button className="textBtn" onClick={()=>set(emptyFilter)}>Сбросить</button>
 </div>
 {error?<Warn>Дата начала позже даты окончания. Исправьте период.</Warn>:<>
 <div className="totals">{(journal?[['Записей',list.length],['Уложено',plus],['Принято',accepted],['Осталось принять',round(plus-accepted)]]:[['До периода',start],['За период',plus],['Принято за период',accepted],['Накоплено',total]]).map(([k,v])=><div key={k}><span>{k}</span><b>{fmt(Number(v))}</b></div>)}</div>
 <div className="sheet">
 {journal?<table><thead><tr>{['Дата работ','Смена','Захватка','Уложено','Принято','Подрядчик','Основание','Комментарий',''].map(n=><th key={n}>{n}</th>)}</tr></thead><tbody>
 {list.map(e=><tr key={e.id} onClick={()=>edit(e)}><td>{date(e.d)}</td><td>{e.shift}</td><td><b>{s.rows.find(r=>r.id===e.z)?.alias}</b></td><td>{fmt(e.qty)}</td><td>{fmt(e.accepted)}</td><td className="wrap">{e.team||'—'}</td><td className="wrap">{e.doc||'—'}</td><td className="wrap">{e.note||'—'}</td><td><button className="icon" title="Изменить запись"><Pencil/></button></td></tr>)}</tbody></table>:
 <table className="ledger"><thead><tr>{['Захватка','Этап','План','До периода','За период','Принято¹','Накоплено','Остаток','Готовность',''].map(n=><th key={n}>{n}</th>)}</tr></thead><tbody>
 {selected.map(z=><tr key={z.id} onClick={()=>choose(z.id)}><td><button className="linkCell">{z.alias}{z.warn&&<span className="smallAlert" title="На сверку">!</span>}</button></td>
 <td><span className="swatch" style={{background:palette[z.m]}}/>{names[z.m]}</td><td>{fmt(z.plan)}</td><td>{fmt(z.before)}</td><td className={z.inc?'blue':''}>{fmt(z.inc)}</td><td>{fmt(z.accepted)}</td><td><b>{!z.opening&&!z.plan&&!z.fact?'—':fmt(z.fact)}</b></td><td className={z.status===3?'red':''}>{fmt(z.balance)}</td><td><div className="progressCell"><span className="track"><i style={{width:Math.min(z.fraction*100,100)+'%',background:statusPalette[z.status]}}/></span>{z.plan?pct(z.fraction):'—'}</div></td><td><button className="icon" title={'Внести объём · '+z.alias} onClick={e=>{e.stopPropagation();add(z.id)}}><Plus/></button></td></tr>)}
 {all&&s.unassigned>0&&<tr className="remainder"><td colSpan={3}>Старт без разбивки</td><td>{fmt(s.unassigned)}</td><td>—</td><td>—</td><td><b>{fmt(s.unassigned)}</b></td><td colSpan={3}/></tr>}
 </tbody><tfoot><tr><td colSpan={2}>{all?'Плита и пандусы':'По выборке'}</td><td>{all?fmt(b.target):selected.some(r=>!r.plan)?'—':fmt(sum(selected.map(z=>z.plan!)))}</td><td>{fmt(start)}</td><td>{fmt(plus)}</td><td>{fmt(accepted)}</td><td>{fmt(total)}</td><td>{all?fmt(s.remaining):'—'}</td><td colSpan={2}>{all?pct(s.fraction):''}</td></tr></tfoot></table>}
 {!(journal?list:selected).length&&<div className="empty"><ClipboardList size={34}/><h3>{journal&&!b.entries.length?'Журнал пока пуст':'Нет записей по фильтрам'}</h3>{journal&&!b.entries.length?<><p>Здесь появятся внесённые смены. Начальный объём учитывается в ведомости.</p><button className="primary" onClick={()=>add()}><Plus/>Внести объём</button></>:<button className="secondary" onClick={()=>set(emptyFilter)}>Сбросить фильтры</button>}</div>}
 </div>
 <div className="fine foot">{journal?'Откройте запись, чтобы уточнить принятый объём, реквизиты документа или исправить ошибку.':'¹ Приёмка в записях за период. В начале учёта использованы '+(b.useBase?'данные листа с учётом корректировок. Без разбивки по захваткам осталось '+vol(s.unassigned)+'.':'нулевые остатки.')+' Итоговый план по ФП — общий ориентир. Суммы подписей и легенды расходятся. Отрицательный остаток показывает превышение плана.'}</div>
 </>}
 </div>
}
function download(name:string,blob:Blob){const url=URL.createObjectURL(blob),el=document.createElement('a');el.href=url;el.download=name;document.body.appendChild(el);el.click();el.remove();setTimeout(()=>URL.revokeObjectURL(url),20000)}
type Cell=string|number|null
function serialize(v:Cell){
 if(typeof v==='number')return String(v).replace('.',',')
 const s=(v??'').replace(/[\r\n\t]/g,' ')
 const safe=/^\s*[=@+\-]/.test(s)?"'"+s:s
 return '"'+safe.replace(/"/g,'""')+'"'
}
export function csv(b:Book,f:Filter,journal:boolean){
 const {s,selected,list,all,start,plus,total,accepted}=data(b,f)
 // Prefix identifiers so common Excel importers preserve slash-separated labels.
 const id=(t:string)=>'Захв. '+t
 const out:Cell[][]=journal?[['Дата работ','Смена','Захватка','Код на схеме','Уложено, м³','Из них принято, м³','Подрядчик','Основание','Комментарий'],
 ...list.map(e=>[date(e.d),e.shift,id(s.rows.find(z=>z.id===e.z)!.alias),id(e.z),e.qty,e.accepted,e.team,e.doc,e.note])]:
 [['Захватка','Код на схеме','Этап','План, м³','Старт, м³','До периода со стартом, м³','За период, м³','Принято за период, м³','Накоплено, м³','Остаток, м³','Готовность','Подпись на листе, м³','Нужна сверка','Уровни на модели, м','Оси'],
 ...selected.map(z=>[id(z.alias),id(z.id),names[z.m],z.plan,z.opening,z.before,z.inc,z.accepted,!z.plan&&!z.fact?null:z.fact,z.balance,z.plan?pct(z.fraction):null,z.v,z.warn?'Да':'',levelList(z),z.axes])]
 if(!journal){
   if(all&&s.unassigned>0)out.push(['Без разбивки',null,null,null,s.unassigned,s.unassigned,0,0,s.unassigned])
   out.push([all?'Плита и пандусы':'По выборке',null,null,all?b.target:null,all?s.opening:sum(selected.map(z=>z.opening)),start,plus,accepted,total,all?s.remaining:null,all?pct(s.fraction):null])
   out.push([per(f)],['Общий ориентир по ФП задаётся отдельно. Подписи захваток расходятся с легендой. Старт учитывается один раз.'])
 }
 return '\uFEFF'+out.map(row=>row.map(serialize).join(';')).join('\r\n')
}
export function Export({b,f,save,busy,onPrint}:{b:Book,f:Filter,save:Save,busy:boolean,onPrint:()=>void}){
 const [imported,imp]=useState<Book>(),[error,err]=useState(''),[all,allSet]=useState(false)
 const filter=all?emptyFilter:f,old=previousBook()
 const invalid=!!filter.to&&filter.from>filter.to
 function dump(log:boolean){download((log?'Журнал_':'Накопительная_')+today()+'.csv',new Blob([csv(b,filter,log)],{type:'text/csv;charset=utf-8'}))}
 return <div className="stack">
 {Object.values(f).some(Boolean)&&<label className="check"><input type="checkbox" checked={all} onChange={e=>allSet(e.target.checked)}/>Выгрузить все даты и захватки</label>}
 <p className="fine">{per(filter)} · {data(b,filter).selected.length} захв. · {data(b,filter).list.length} зап.</p>
 {invalid&&<Warn>Укажите корректные даты или выгрузите все данные.</Warn>}
 <button disabled={invalid} className="secondary left" onClick={()=>dump(false)}><FileSpreadsheet/>Накопительная для Excel · CSV</button>
 <button disabled={invalid} className="secondary left" onClick={()=>dump(true)}><FileSpreadsheet/>Журнал для Excel · CSV</button>
 <button disabled={invalid} className="secondary left" onClick={onPrint}><Printer/>Печать текущего вида / PDF</button>
 <hr/>{old&&<><Warn>В браузере остался журнал предыдущего плана. Он хранится отдельно. Проверьте даты и новые границы перед переносом записей, чтобы избежать двойного учёта.</Warn><button className="secondary" onClick={()=>download('ФП_прежний_журнал.json',new Blob([JSON.stringify({format:'fp-v1',book:old})],{type:'application/json'}))}>Скачать прежний журнал</button></>}<h3>Резервная копия</h3><p className="fine">Записи хранятся только в этом браузере и не синхронизируются между устройствами. Сохраните JSON-копию, чтобы перенести журнал или восстановить его после очистки браузера.</p>
 <div className="row"><button className="secondary" onClick={()=>download('ФП_'+today()+'.json',new Blob([JSON.stringify({format:'fp-211226',book:b})],{type:'application/json'}))}><Database/>Скачать JSON</button>
 <label className="secondary file"><Upload/>Загрузить<input type="file" accept=".json,application/json" hidden onChange={async e=>{
 const file=e.target.files?.[0];if(!file)return
 try{if(file.size>2000000)throw Error();const v=JSON.parse(await file.text());if(v.format!=='fp-211226'||!Array.isArray(v.book.entries))throw Error();checkBook(v.book);calc(v.book);imp(v.book);err('')}catch{err('Нужна корректная копия журнала для схемы от 21.12.2026. Старые границы и объёмы требуют сверки.');imp(undefined)}
 }}/></label></div>
 {error&&<Warn>{error}</Warn>}{imported&&<><Warn>Заменить текущий журнал и настройки данными из копии? В ней {imported.entries.length} зап. Объём с учётом старта {vol(calc(imported).fact)}.</Warn><button className="danger" disabled={busy} onClick={()=>save(imported,'Резервная копия восстановлена')}>Подтвердить замену</button></>}
 </div>
}
