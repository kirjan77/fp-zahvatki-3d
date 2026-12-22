import {calc,initial,zones,type Book} from './data'

export const STORAGE_KEY='fp-zahvatki-3d-211226-v2'
export function previousBook(){
 try{return JSON.parse(localStorage.getItem('fp-zahvatki-3d-v1')||'null')?.book as Book|undefined}
 catch{return undefined}
}
export function checkBook(b:Book){
 const ids=new Set(zones.map(z=>z.id))
 if(!b||!b.zones||typeof b.zones!=='object'||!Array.isArray(b.entries)||!Number.isFinite(b.target)||b.target<=0||!Number.isFinite(b.base)||b.base<0||typeof b.useBase!=='boolean')throw Error('Проверьте параметры журнала.')
 for(const [id,z] of Object.entries(b.zones)){
  if(!ids.has(id)||typeof z?.alias!=='string'||!Number.isInteger(z.m)||z.m<0||z.m>5||!Number.isFinite(z.opening)||z.opening<0||z.plan!==null&&(!Number.isFinite(z.plan)||z.plan<=0))throw Error('Данные захватки не соответствуют плану от 21.12.2026.')
 }
 if(!b.entries.every(e=>ids.has(e.z)&&[e.d,e.id,e.team,e.note,e.doc,e.shift].every(t=>typeof t==='string')&&Number.isFinite(e.qty)&&e.qty>0&&Number.isFinite(e.accepted)&&e.accepted>=0&&e.accepted<=e.qty))throw Error('Некорректная запись журнала.')
}

export function readBook():{rev:number,book:Book}{
 const raw=localStorage.getItem(STORAGE_KEY)
 if(!raw)return {rev:0,book:initial}
 const value=JSON.parse(raw)
 if(!Number.isSafeInteger(value?.rev)||value.rev<0||!value.book||!Array.isArray(value.book.entries))throw Error('Повреждены данные журнала в браузере.')
 checkBook(value.book)
 return value
}

export function writeBook(book:Book,rev:number):{rev:number,book:Book}{
 checkBook(book)
 const current=readBook()
 if(current.rev!==rev)throw Error('Журнал изменён в другой вкладке. Обновите страницу и повторите ввод.')
 if(!Array.isArray(book.entries)||!book.zones||typeof book.target!=='number')throw Error('Некорректные данные журнала.')
 if(new Set(book.entries.map(e=>e.id)).size!==book.entries.length)throw Error('Повтор идентификатора записи.')
 const result=calc(book)
 if(result.rows.length!==zones.length||result.unassigned<0)throw Error('Проверьте объёмы и обозначения захваток.')
 const next={rev:rev+1,book}
 try{localStorage.setItem(STORAGE_KEY,JSON.stringify(next))}
 catch{throw Error('Браузер не сохранил журнал. Проверьте свободное место и настройки хранения данных.')}
 return next
}
