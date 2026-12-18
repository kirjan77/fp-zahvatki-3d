import {calc,initial,zones,type Book} from './data'

export const STORAGE_KEY='fp-zahvatki-3d-v1'

export function readBook():{rev:number,book:Book}{
 const raw=localStorage.getItem(STORAGE_KEY)
 if(!raw)return {rev:0,book:initial}
 const value=JSON.parse(raw)
 if(!Number.isSafeInteger(value?.rev)||value.rev<0||!value.book||!Array.isArray(value.book.entries))throw Error('Повреждены данные журнала в браузере.')
 calc(value.book)
 return value
}

export function writeBook(book:Book,rev:number):{rev:number,book:Book}{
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
