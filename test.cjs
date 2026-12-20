const assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm')
const match=require('./match.js')
const {chapters,tests}=vm.runInNewContext(fs.readFileSync('data.js','utf8')+'\n;({chapters,tests})')
assert.equal(chapters.length,7);assert.equal(tests.length,20)
let total=0
for(const c of chapters)for(const text of c.pages){
 const {words}=match.parse(text)
 assert.ok(words.length>=20&&words.length<=55)
 assert.equal(match.compare(words,text).pct,100)
 const threshold=Math.ceil(words.length*.7)
 const run=n=>match.compare(words,words.slice(0,n).join(' ')).pct
 assert.ok(run(threshold)>=70)
 assert.ok(run(threshold-1)<70)
 assert.equal(run(0),0)
 assert.ok(match.compare(words,Array(50).fill(words[0]).join(' ')).pct<30)
 assert.ok(match.compare(words,[...words].reverse().join(' ')).pct<50)
 assert.ok(match.compare(words,'Все корабли плывут за горизонт').pct<40)
 total++
}
const score=(a,b)=>match.compare(match.parse(a).words,b).pct
assert.equal(score('Раз два три четыре пять шесть семь восемь девять десять','раз два три четыре пять шесть семь'),70)
assert.equal(score('Иерусалим, ёлка. В X (10-м) веке до н. э.','Иерусалем елка в десятом веке до нашей эры'),100)
assert.equal(score('кот кот кот кот','кот'),25)
console.log(total,'фрагментов, порог 70%, повторы, даты, пропуски и перестановки проверены.')
