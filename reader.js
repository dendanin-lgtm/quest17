"use strict";
const passages=chapters.flatMap((c,i)=>c.pages.map((text,j)=>({text,i,j,key:i+'.'+j})))
const micIcon=()=>glyph('M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0z M5 10v1a7 7 0 0 0 14 0v-1M12 18v4M8 22h8')
const Recognizer=window.SpeechRecognition||window.webkitSpeechRecognition
const localService=window.QUEST_LOCAL===true
const localCapable=!!(Recognizer&&Recognizer.available&&'processLocally' in Recognizer.prototype)
const localOpts={langs:['ru-RU'],processLocally:true}
const readerGoals=[
 'Палестина лежит у восточного берега Средиземного моря. В атласе это справа.',
 'Как отличить свидетельство о войне от рассказа о чуде?',
 'Кто знал тайну Самсона? Запомни порядок событий.',
 'Праща — ремень с кармашком для метания камня. Рогатки у Давида не было!',
 'У верблюда пропала накладная. Запомни, откуда везли каждый товар.',
 'Заповедь запрещала изображать Яхве. Поклонение одному Богу называют единобожием.',
 'Попробуй угадать решение царя до конца легенды.'
]
let reader=null,engine=localService?'server':null
const approved=(i,j)=>(s.reading[i+'.'+j]?.pct||0)>=70
const complete=i=>chapters[i].pages.every((_,j)=>approved(i,j))
function readingStats(){
 const scores=passages.map(p=>s.reading[p.key]?.pct||0)
 return {count:scores.filter(x=>x>=70).length,avg:Math.floor(scores.reduce((a,b)=>a+b,0)/scores.length),scores}
}
function reportReading(){
 const st=readingStats()
 return '<details class="report"><summary>Чтение вслух · '+st.count+' из '+passages.length+' фрагментов</summary><p>Порог каждого фрагмента — 70%. Среднее по всем фрагментам с учётом непрочитанных — '+st.avg+'%.</p>'+chapters.map((c,i)=>'<p><b>'+c.short+'</b><br>'+c.pages.map((_,j)=>s.reading[i+'.'+j]?.pct!=null?s.reading[i+'.'+j].pct+'%':'—').join(' · ')+'</p>').join('')+'</details>'
}
function readingLines(){
 const st=readingStats()
 return ['Чтение вслух. Зачтено '+st.count+' из '+passages.length+' фрагментов. Порог 70%.',...passages.map((p,i)=>(i+1)+'. '+chapters[p.i].short+' — '+st.scores[i]+'%'+(s.reading[p.key]?' · попыток '+s.reading[p.key].tries:''))]
}
function silence(){
 const r=reader
 if(!r)return
 reader=null;clearTimeout(r.timer)
 try{r.rec?.abort()}catch{}
 r.said='';r.working=false
}
function read(){
 silence()
 const c=chapters[book],last=leaf===c.pages.length-1,review=mode==='review'
 if(!review){s.page=leaf;save()}
 const key=book+'.'+leaf,passage=passages.find(p=>p.key===key),model=ReaderMatch.parse(passage.text)
 const r=reader={key,model,said:'',working:false,passed:approved(book,leaf),rec:null,last,review}
 const count=passages.indexOf(passage)+1
 const caption=passage.text.includes('Скульптура А.')||passage.text.includes('Праща и каменные')||passage.text.includes('Рисунок по находкам')
 const tag='<div class="tag">'+icon(6)+'Этап '+(book+1)+' из 7<span class="number">Текст '+count+' / '+passages.length+'</span></div>'
 const heading='<h2>'+c.short+'</h2>'
 const note=!leaf?'<div class="guide">'+icon(0)+'<span>'+readerGoals[book]+'</span></div>':''
 scene(book,tag+heading+(review?'':note)+'<div class="passage" id="passage">'+model.html+'</div>'+(caption?'<small class="cap">Здесь есть подписи к рисункам из учебника.</small>':'')+'<div id="voiceFoot"></div>','reader')
 paintVoice(r)
}
function paintVoice(r,preview='',message=''){
 if(reader!==r||!$('#voiceFoot'))return
 const result=ReaderMatch.compare(r.model.words,preview||r.said),pct=r.passed?s.reading[r.key].pct:result.pct
 const active=r.working,ok=r.passed||r.review
 const nodes=$('#passage').querySelectorAll('span')
 nodes.forEach((el,k)=>{const [a,b]=r.model.spans[k];let found=true;for(let i=a;i<b;i++)if(!result.hits.has(i))found=false
 el.classList.toggle('heard',found);el.classList.toggle('skipped',!active&&!r.passed&&!!r.said&&!found)})
 const voice=!r.review?'<div class="readmeter"><div><b style="width:'+pct+'%"></b><i></i></div><strong>'+pct+'%</strong></div><div class="prompt '+(ok?'good':active?'listening':'')+'" role="status">'+(ok?'Зачтено! Совпало '+pct+'% слов.':message||(active?'Слушаю. Дочитай и нажми «Готово».':r.said?'Продолжи с пропущенных слов или начни заново. Нужно 70%.':'Прочитай вслух весь текст. Для зачёта нужно 70%.'))+'</div>':''
 const next=r.last?(r.review?'В дневник':'К заданиям'):'Дальше'
 const action=ok?pill('page',next):active?pill('finish',r.stopping?'Проверяю…':'Готово','recording',r.stopping):pill('mic',micIcon()+(r.said?'Продолжить':'Читать вслух'))
 const settings=ok||active?'':'<div class="readerlinks">'+(r.said?btn('retry','Сначала'):'')+btn('micsetup','Настроить микрофон')+'</div>'
 $('#voiceFoot').innerHTML=voice+'<div class="row">'+(leaf&&!active?pill('back','Назад','small'):'')+action+'</div>'+settings
}
function chooseMic(){
 if(!reader)return
 if(localService){pop('Локальное чтение','<p>Звук поступает только в программу распознавания на этом компьютере. Закончив читать, нажми «Готово».</p>'+pill('localserver','Включить микрофон'));return}
 if(!window.isSecureContext||!Recognizer){
  pop('Как включить чтение','<p>Открой игру в отдельной вкладке обновлённого Google Chrome по адресу HTTPS или через localhost. Разреши сайту доступ к микрофону. Встроенное окно предпросмотра может блокировать запись.</p><p>Если браузер не поддерживает распознавание, запусти локальную версию с Vosk на компьютере.</p>'+pill('close','Понятно'));return
 }
 pop('Чтение вслух','<p>Сначала позови взрослого. Включай микрофон только для чтения. После текста нажми «Готово».</p>'+(localCapable?'<div class="row">'+pill('device','На устройстве')+'</div><p class="hint" id="deviceInfo">Если доступен русский языковой пакет, речь обрабатывается на устройстве.</p>':'')+'<p class="hint">В режиме браузера звук может передаваться сервису распознавания браузера. Выбирайте этот режим с разрешения взрослого. Игра не сохраняет голос или расшифровку.</p><div class="row">'+pill('cloud','Разрешить в браузере',localCapable?'':'green')+'</div>')
}
async function deviceMode(install=false){
 const r=reader,el=$('#deviceInfo')
 if(!r||!el)return
 el.textContent=install?'Устанавливаю русский пакет…':'Проверяю русский пакет…'
 try{
  if(install)await Recognizer.install(localOpts)
  const state=await Recognizer.available(localOpts)
  if(reader!==r||!modal.open||$('#deviceInfo')!==el)return
  if(state==='available'){engine='device';modal.close();paintVoice(r,'','Пакет готов. Нажми «Читать вслух».');return}
  if(state==='downloadable'&&Recognizer.install){el.innerHTML='Для чтения без сети нужен русский пакет. '+btn('install','Скачать пакет','minor');return}
  el.textContent=state==='downloading'?'Пакет загружается. Проверь ещё раз чуть позже.':'На этом устройстве нет русского пакета. Выбери другой режим.'
 }catch{el.textContent='Не удалось включить локальное распознавание. Открой игру в отдельной вкладке или выбери другой режим.'}
}
const errors={
 'not-allowed':'Доступ к микрофону закрыт. Разреши его в настройках сайта и открой игру в отдельной вкладке.',
 'service-not-allowed':'Распознавание заблокировано браузером. Открой сайт по HTTPS в отдельной вкладке Chrome.',
 'audio-capture':'Не вижу микрофон. Проверь подключение и выбор устройства.',
 network:'Нет связи со службой речи. Проверь интернет или выбери локальный режим.',
 'no-speech':'Не расслышал. Подойди ближе к микрофону и попробуй ещё раз.',
 'language-not-supported':'Русский язык недоступен. Выбери другой режим распознавания.',
 aborted:'Чтение остановлено. Можно продолжать.',
 busy:'Не удалось включить микрофон. Проверь разрешения и попробуй ещё раз.'
}
function beginVoice(){
 const r=reader
 if(!r||r.working||r.passed||r.review)return
 if(!engine)return chooseMic()
 r.stopping=false;r.working=true;r.err='';r.before=r.said
 const startMsg='Включаю микрофон…'
 paintVoice(r,'',startMsg)
 const mark=()=>{if(reader!==r)return;const old=s.reading[r.key];s.reading[r.key]={pct:old?.pct||0,tries:(old?.tries||0)+1};save()}
 if(engine==='server'){mark();return startVosk(r)}
 let sr
 try{
  sr=new Recognizer();r.rec=sr;sr.lang='ru-RU';sr.continuous=true;sr.interimResults=true;sr.maxAlternatives=1
  if(engine==='device')sr.processLocally=true
  sr.onstart=()=>{if(reader!==r||r.rec!==sr)return;mark();paintVoice(r);r.timer=setTimeout(finishVoice,100000)}
  sr.onresult=e=>{
   if(reader!==r||r.rec!==sr)return
   let committed=[],temp=[]
   for(let i=0;i<e.results.length;i++){const res=e.results[i];(res.isFinal?committed:temp).push(res[0].transcript)}
   r.said=[r.before,...committed].join(' ').trim()
   paintVoice(r,[r.said,...temp].join(' '),r.stopping?'Проверяю…':'')
   if(!r.stopping&&ReaderMatch.compare(r.model.words,r.said).pct===100)finishVoice()
  }
  sr.onerror=e=>{if(reader===r&&r.rec===sr){r.err=errors[e.error]||errors.busy;endVoice(r)}}
  sr.onend=()=>{if(reader===r&&r.rec===sr)endVoice(r)}
  sr.start()
 }catch{r.err=errors.busy;endVoice(r)}
}
function endVoice(r){
 if(reader!==r||!r.working)return
 clearTimeout(r.timer);r.rec=null;r.working=false;r.stopping=false
 const pct=ReaderMatch.compare(r.model.words,r.said).pct,old=s.reading[r.key]
 if(pct>0)s.reading[r.key]={tries:old?.tries||1,pct:Math.max(old?.pct||0,pct)}
 r.passed=pct>=70;save()
 paintVoice(r,'',r.err||(!r.said?errors['no-speech']:''))
 if(r.passed){r.said='';chime([523,784])}
}
function finishVoice(){
 const r=reader
 if(!r?.working||r.stopping)return
 r.stopping=true;clearTimeout(r.timer)
 paintVoice(r,'','Проверяю…')
 r.timer=setTimeout(()=>{if(reader===r&&r.working){r.rec?.abort();r.err='Распознавание задержалось. Попробуй ещё раз.';endVoice(r)}},engine==='server'?30000:8000)
 try{r.rec.stop()}catch{r.err=errors.busy;endVoice(r)}
}
function suspendVoice(){
 const r=reader
 if(!r?.working)return
 const rec=r.rec;r.err='Микрофон выключен. Нажми, чтобы продолжить.';endVoice(r);rec?.abort()
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)suspendVoice()})
window.addEventListener('pagehide',suspendVoice)
// The optional local server sets QUEST_LOCAL in its own copy of index.html.
async function startVosk(r){
 let stream,ctx,source,node,frames=[],count=0,stopped=false
 const controller=new AbortController()
 function close(){
  stopped=true
  stream?.getTracks().forEach(t=>t.stop())
  source?.disconnect();node?.disconnect()
  if(ctx&&ctx.state!=='closed')ctx.close().catch(()=>{})
 }
 const rec={abort(){controller.abort();close();frames=[]},async stop(){
   if(stopped)return
   if(!ctx||count===0){close();r.err=errors['no-speech'];endVoice(r);return}
   const hz=ctx.sampleRate
   close()
   const joined=new Float32Array(count);let offset=0
   for(const f of frames){joined.set(f,offset);offset+=f.length}frames=[]
   const ratio=hz/16000,pcm=new Int16Array(Math.floor(count/ratio))
   for(let i=0;i<pcm.length;i++){
    let from=Math.floor(i*ratio),to=Math.min(count,Math.floor((i+1)*ratio)),v=0
    for(let k=from;k<to;k++)v+=joined[k]
    pcm[i]=Math.round(32767*Math.max(-1,Math.min(1,v/Math.max(1,to-from))))
   }
   try{
    const response=await fetch('./recognize',{method:'POST',headers:{'Content-Type':'application/octet-stream'},body:pcm,signal:controller.signal})
    if(!response.ok)throw Error()
    const result=await response.json()
    if(r.rec!==rec||reader!==r)return
    r.said=(r.before+' '+result.text).trim()
    if(!result.text)r.err=errors['no-speech']
   }catch{if(r.rec!==rec)return;r.err='Проверь, что программа Vosk запущена на этом компьютере.'}
   endVoice(r)
 }}
 r.rec=rec
 try{
  ctx=new AudioContext({sampleRate:16000})
  await ctx.resume()
  if(stopped)return
  stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true},video:false})
  if(stopped||r.rec!==rec||reader!==r){close();return}
  source=ctx.createMediaStreamSource(stream)
  node=ctx.createScriptProcessor(4096,1,1)
  node.onaudioprocess=e=>{
   if(stopped)return
   const frame=new Float32Array(e.inputBuffer.getChannelData(0));frames.push(frame);count+=frame.length
  }
  source.connect(node);node.connect(ctx.destination)
  paintVoice(r,'','Слушаю на этом компьютере. После чтения нажми «Готово».')
  r.timer=setTimeout(finishVoice,100000)
 }catch(e){close();if(r.rec!==rec||reader!==r)return;r.err=e.name==='NotAllowedError'?errors['not-allowed']:errors['audio-capture'];endVoice(r)}
}
