import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const data=name=>JSON.parse(readFileSync(new URL('./src/lib/'+name+'.json',import.meta.url),'utf8'))
const zones=data('zones'),columns=data('columns'),walls=data('walls'),grid=data('grid')
const ids=new Set(zones.map(z=>z.id))
assert.equal(zones.length,73)
assert.equal(ids.size,73)
assert.ok(ids.has('26')&&!ids.has('26/1')&&ids.has('27/1')&&ids.has('27/2'))
const totals=[0,0,0,0,0]
const area=p=>Math.abs(p.reduce((a,[x,y],i)=>{const [u,v]=p[(i+1)%p.length];return a+x*v-y*u},0))/2
for(const z of zones){
 totals[z.m]+=z.v||0
 assert.ok(Math.abs(area(z.p)-z.parts.reduce((n,t)=>n+area(t.p),0))<3,z.id)
}
assert.deepEqual(totals,[79322.5,10050,24920,11870,16446])
assert.equal(83392+totals.slice(1).reduce((a,b)=>a+b),146678)
for(const obj of [...columns,...walls]){
 assert.ok([-1,0,1].includes(obj.l)&&obj.h>0&&obj.a.every(Number.isFinite))
 for(const id of [obj.z].flat())assert.ok(zones.some(z=>z.id===id&&z.parts.some(t=>t.hi===obj.l)),id)
}
assert.equal(columns.filter(u=>u.f>0).length,235)
assert.equal(columns.filter(u=>u.f===2).length,1)
assert.equal(walls.filter(u=>u.f>0).length,6)
assert.equal(grid.x.length,13)
assert.equal(grid.y.length,15)
for(const s of grid.marks)assert.ok(ids.has(s.z)&&s.e<0)
console.log('Проверены контуры, отметки, оси, метки выполнения и суммы 5 этапов.')
