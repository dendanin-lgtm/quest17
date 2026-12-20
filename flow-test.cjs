// Test the speech events and the progression logic without recording audio.
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict')
const files=['data','match','reader','game'].map(n=>fs.readFileSync(n+'.js','utf8')).join('\n')
const events={},elements={},localStorage={getItem:k=>localStorage[k],setItem:(k,v)=>localStorage[k]=v}
const node=()=>({addEventListener(){},classList:{contains:()=>false},querySelectorAll:()=>[],querySelector:node,focus(){},scrollTo(){},close(){this.open=false},showModal(){this.open=true},innerHTML:''})
class SpeechRecognition{
 start(){this.onstart()}
 stop(){this.onend()}
 abort(){this.onend()}
 send(transcript,isFinal=true){
   const word=[{transcript}];word.isFinal=isFinal
   this.onresult({results:[word]})
 }
}
const context={assert,console,window:{SpeechRecognition,isSecureContext:true,addEventListener(){}},localStorage,
 document:{addEventListener:(k,fn)=>events[k]=fn,querySelector:q=>elements[q]??=node()},
 matchMedia:()=>({matches:true,addEventListener(){}}),setTimeout(){},clearTimeout(){},
 click:act=>events.click({target:{closest:()=>({dataset:{act}})}})}
vm.runInNewContext(files+String.raw`
s.sound=false
openLevel(0)
click("page")
assert.equal(leaf,0)
click('mic')
assert.ok(modal.open)
click('cloud')
reader.rec.onerror({error:'not-allowed'})
assert.equal(reader.working,false)
assert.equal(approved(0,0),false)
click('mic')
reader.rec.send(reader.model.words.join(' '),false)
assert.equal(approved(0,0),false)
click('finish')
assert.equal(approved(0,0),false)
for(let i=0;i<7;i++){
 openLevel(i)
 for(let j=0;j<chapters[i].pages.length;j++){
  const w=reader.model.words,cut=Math.ceil(w.length*.7)
  assert.equal(leaf,j)
  click('mic')
  reader.rec.send(w.slice(0,cut-1).join(' '))
  click('finish')
  assert.equal(approved(i,j),false)
  click('page')
  assert.equal(leaf,j)
  click('mic')
  reader.rec.send(w.slice(cut-1).join(' '))
  assert.equal(approved(i,j),true)
  click('page')
 }
 assert.equal(mode,'quiz')
 for(let j=0;j<2;j++){
  assert.equal(idx,2*i+j)
  choices=[...tests[idx].key];check();click('next')
 }
 assert.equal(s.level,i+1)
}
click('exam')
for(let i=14;i<20;i++){assert.equal(idx,i);choices=[...tests[idx].key];check()}
assert.equal(points(),20)
assert.equal(readingStats().count,28)
assert.equal(readingStats().avg,100)
assert.ok(modal.innerHTML.includes('28 из 28'))
assert.ok(!localStorage[storage].includes('трубы'))
console.log('Голосовой сценарий до финала пройден. Проверены паузы, отказ доступа, неподтверждённые фразы, порог, 28 зачётов и 20 ответов.')
`,context)
