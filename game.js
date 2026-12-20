"use strict";
const $=q=>document.querySelector(q), stage=$('#stage'), modal=$('#modal'), storage='lev-quest-17-voice-v2'
const initial=()=>({level:0,page:0,reading:{},answers:[],fixed:[],sound:true,claimed:false})
let s=initial(),available=true
try{const old=JSON.parse(localStorage.getItem(storage));if(old?.reading&&Array.isArray(old.answers)&&old.level>=0&&old.level<=8)s=old}catch{available=false}
const save=()=>{try{localStorage.setItem(storage,JSON.stringify(s))}catch{available=false}}
const points=()=>s.answers.filter(a=>a.ok).length
const coins=()=>(s.level===7?s.answers.slice(0,14).filter(a=>a.ok).length:points())*10+(s.claimed?30:0)
const gems=()=>Math.min(s.level,7)
const icon=n=>'<i aria-hidden="true" class="icon" style="background-position:'+n%3*50+'% '+Math.floor(n/3)*50+'%"></i>'
const glyph=(d)=>'<svg class="glyph" viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>'
const toolsIcon={full:'M8 3H3v5M16 3h5v5M3 16v5h5M21 16v5h-5',sound:'M3 9h4l5-5v16l-5-5H3z M16 8q4 4 0 8M19 4q7 8 0 16',mute:'M3 9h4l5-5v16l-5-5H3z M16 9l6 6M22 9l-6 6',see:'M2 12Q12 -3 22 12Q12 27 2 12Z M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',close:'M6 6l12 12M6 18L18 6'}
const btn=(a,t,cl='',attrs='')=>'<button type="button" class="'+cl+'" data-act="'+a+'" '+attrs+'>'+t+'</button>'
const square=(a,t,ic)=>btn(a,glyph(toolsIcon[ic]),'square '+a,'aria-label="'+t+'" title="'+t+'"')
const pill=(a,t,cl='green',dis=false)=>btn(a,t,'pill '+cl,dis?'disabled':'')
let noticeTimer,audio,mode='map',book=0,leaf=0,idx=0,choices=[],target=0,feedback=null,corrections=[],answersOrder=[],drag=false
const portrait=matchMedia('(max-aspect-ratio:1/1)'), reduced=matchMedia('(prefers-reduced-motion:reduce)')
function toast(t){clearTimeout(noticeTimer);$('#toast').textContent=t;$('#toast').className='on';noticeTimer=setTimeout(()=>$('#toast').className='',2600)}
function chime(notes=[523,659,784]){
 if(!s.sound)return
 try{audio??=new AudioContext();if(audio.state==='suspended')audio.resume()
 notes.forEach((f,i)=>{const a=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime+i*.095;a.type='sine';a.frequency.value=f;g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(.075,t+.013);g.gain.exponentialRampToValueAtTime(.0001,t+.4);a.connect(g).connect(audio.destination);a.start(t);a.stop(t+.41)})}catch{}
}
function confetti(){if(reduced.matches)return;const d=document.createElement('div');d.className='confetti';d.innerHTML=Array.from({length:42},(_,i)=>'<i style="left:'+Math.random()*100+'%;background:'+['#ffb405','#6beb55','#42caff','#ff6677','#ffef66'][i%5]+';animation-delay:'+Math.random()*.55+'s"></i>').join('');stage.append(d);setTimeout(()=>d.remove(),2300)}
function tools(scene=false){return '<div class="tools">'+(scene?square('see','Показать или скрыть текст',stage.classList.contains('artonly')?'close':'see'):'')+square('sound',s.sound?'Выключить звук':'Включить звук',s.sound?'sound':'mute')+(document.fullscreenEnabled?square('full','Полный экран','full'):'')+'</div>'}
function hud(){return '<div class="hud"><div class="profile">'+btn('help',icon(0)+'<b class="paint">Ур. '+Math.min(7,s.level+1)+'</b>','portrait','aria-label="Как играть"')+'<div class="stats">'+[coins(),gems()].map((n,i)=>btn(i?'chest':'results','<em style="width:'+Math.min(100,n/(i?7:230)*100)+'%"></em>'+icon(i+1)+'<b>'+n+(i?' / 7':'')+'</b>','bar','aria-label="'+(i?'Кристаллы':'Монеты')+' '+n+'"')).join('')+'</div></div><div class="heading"><h1 class="paint">Древнееврейское царство</h1><p class="paint">§ 17　•　5 класс　•　Читаем вслух</p></div>'+tools()+btn('chest',icon(5)+'<span class="paint">Сундук</span>'+(!s.claimed?'<b class="badge">1</b>':''),'chest')+'</div>'}
const tall=[[54,81],[42,71],[62,61],[35,52],[65,42],[49,33],[62,19]]
const roads=['C 320 680 168 622 305 490','C 422 387 422 333 420 300','C 543 247 586 475 490 570','C 439 638 427 815 590 730','C 685 714 575 576 715 590','C 583 595 562 381 655 240']
const verticalRoads=['C 293 792 220 750 420 710','C 636 679 731 642 620 610','C 509 568 20 613 350 520','C 650 517 926 439 650 420','C 430 395 310 352 490 330','C 908 275 72 218 620 190']
function map(fly=false){
 silence();mode='map';modal.close();stage.className='';$('#toast').className=''
 const isTall=portrait.matches,coords=isTall?tall:chapters.map(c=>c.xy),active=Math.min(6,s.level)
 const paths=(isTall?verticalRoads:roads).map((cmd,i)=>'<path class="'+(i<active?'walked':'')+'" d="M'+coords[i][0]*10+' '+coords[i][1]*10+' '+cmd+'"/>').join('')
 const nodes=chapters.map((c,i)=>{
 const done=s.level>i,live=active===i,txt=live?(s.level===8?'Итоги':s.level===7?'Финал':s.page||s.answers.length>2*i?'Продолжить':i?'Открыть':'В путь!'):c.short
 return btn('node-'+i,'<span class="medal">'+(done?'✓':i===6&&!live?icon(7):i+1)+'</span>'+(live?'<span class="pin">'+icon(0)+'</span><span class="go pill green">'+txt+'</span>':'<span class="loc paint">'+txt+'</span>'),'stop '+(live?'live ':done?'done ':i===6?'final ':'locked '),'aria-label="'+(i+1)+'. '+c.short+' — '+txt+'" style="left:'+coords[i][0]+'%;top:'+coords[i][1]+'%"')}).join('')
 stage.innerHTML='<div id="ocean"><div id="land"><svg class="route" viewBox="0 0 1000 1000" preserveAspectRatio="none">'+paths+'</svg>'+nodes+'</div></div>'+hud()+'<nav class="dock" aria-label="Меню">'+['Карта','Дневник','Атлас','Итоги'].map((t,i)=>btn(['center','journal','atlas','results'][i],icon([3,4,8,7][i])+'<span class="paint">'+t+'</span>')).join('')+'</nav>'
 const ocean=$('#ocean'),cur=$('.live')
 let start
 ocean.onpointerdown=e=>{drag=false;if(e.pointerType==='mouse')start=[e.clientX,e.clientY,ocean.scrollLeft,ocean.scrollTop]}
 ocean.onpointermove=e=>{if(!start||!e.buttons)return;const x=e.clientX-start[0],y=e.clientY-start[1];if(Math.abs(x)+Math.abs(y)>6){drag=true;ocean.setPointerCapture(e.pointerId);ocean.scrollTo(start[2]-x,start[3]-y)}}
 ocean.onpointerup=()=>start=null
 if(fly&&active>0&&!reduced.matches){
 const prev=$('.stop[data-act="node-'+(active-1)+'"]'),dx=prev.offsetLeft-cur.offsetLeft,dy=prev.offsetTop-cur.offsetTop
 center(prev,false)
 $('.pin').animate([{translate:dx+'px '+dy+'px'},{translate:dx/2+'px '+(dy/2-50)+'px'},{translate:'0px 0px'}],{duration:880,easing:'ease-in-out'})
 requestAnimationFrame(()=>center(cur,true))
 }else center(cur,false)
}
function center(el=$('.live'),smooth=true){const o=$('#ocean');if(!o||!el)return;o.scrollTo({left:el.offsetLeft-o.clientWidth*.5,top:el.offsetTop-o.clientHeight*.55,behavior:smooth&&!reduced.matches?'smooth':'instant'})}
portrait.addEventListener('change',()=>{if(mode==='map'&&!modal.open)map()})
function pop(title,body){modal.innerHTML=btn('close','×','close square','aria-label="Закрыть"')+'<h2>'+title+'</h2>'+body;if(!modal.open)modal.showModal();modal.scrollTop=0;modal.querySelector('.close').focus({preventScroll:true})}
function scene(i,body,cl=''){
 modal.close();$('#toast').className='';stage.className='play'+(i===0?' first':'')
 stage.innerHTML='<img class="art" src="art/'+i+'.webp" alt="'+chapters[i].alt+'"><div class="hud">'+btn('map',icon(3)+'Карта','home')+tools(true)+'</div><section class="panel '+cl+'" aria-live="polite">'+body+'</section>'
}
function dots(n,k){return '<span class="steps">'+Array.from({length:n},(_,i)=>'<i class="'+(i<=k?'on':'')+'"></i>').join('')+'</span>'}
function openLevel(i,review=false){
 if(i>s.level)return toast('Сначала пройди этап «'+chapters[s.level].short+'»')
 if(i===6&&s.level>=7&&!review)return s.level===8?results():finalIntro()
 book=i;mode=review||i<s.level?'review':'read';leaf=mode==='review'?0:s.page
 if(mode==='read'){
 const missing=chapters[i].pages.findIndex((_,j)=>!approved(i,j))
 if(missing>=0)leaf=Math.min(leaf,missing)
 if(leaf>=chapters[i].pages.length)return ask(s.answers.length)
 }
 read()
}
function atlas(interactive=false){
 return '<div class="atlas"><svg viewBox="0 0 360 285" role="img" aria-label="Схема восточного берега Средиземного моря. Север вверху."><rect width="360" height="285" fill="#ffe6aa"/><path d="M217 0L216 20 206 47 200 68 185 70 180 84 162 95 166 109 155 140 151 161 143 186 134 210 119 236 91 267 65 285H0V0Z" fill="#57bee1" stroke="#fff9df" stroke-width="5"/><path d="M270 0Q250 47 261 88T252 148T253 223" stroke="#178fca" stroke-width="5" fill="none"/><g fill="#33a7dc"><ellipse cx="263" cy="93" rx="8" ry="15"/><path d="M254 208q-19 6-16 51l7 14 9-28 7-20z"/></g><g font-family="Quest" font-size="16"><g text-anchor="middle" fill="#103863"><text x="79" y="106">Средиземное</text><text x="79" y="126">море</text></g><text x="270" y="142" fill="#105d99">Иордан</text><text x="266" y="244" fill="#105d99">Мёртвое</text><text x="266" y="263" fill="#105d99">море</text><text x="315" y="28">С</text><path d="M320 37l-7 21 7-4 7 4z" fill="#754021"/><text x="171" y="149" font-size="13" fill="#88551d">Палестина</text></g></svg>'+['Иерусалим','Иерихон','Тир'].map((c,i)=>btn('city-'+i,c,'city'+(interactive&&choices[0]===i?' sel':''),'style="left:'+[52.5,65,57][i]+'%;top:'+[74,61,14][i]+'%" '+(interactive?'aria-pressed="'+(choices[0]===i)+'"':''))).join('')+'</div>'
}
function journal(){pop('Дневник пути','<p>Здесь можно перечитать открытые эпизоды.</p>'+chapters.map((c,i)=>btn('read-'+i,'<strong>'+(i+1)+'</strong>'+c.short+'<small>'+(i<s.level?'Пройдено':i===s.level?'В пути':'Закрыто')+'</small>','entry',i>s.level?'disabled':'')).join('')+(s.level>=7?pill(s.level===8?'results':'exam',s.level===8?'Итоги':'К проверке'):'')+btn('help','О квесте и правилах','minor'))}
function chest(){pop('Сундук летописца','<div class="center">'+icon(5).replace('icon','icon loot')+'<div class="reward">'+icon(1)+coins()+icon(2)+gems()+' / 7</div></div><p>За каждую главу летописи ты получаешь кристалл. Каждый верный ответ с первой попытки приносит 10 монет.</p>'+(s.claimed?'<p>Стартовая награда получена. '+(s.level===8?'Твой титул — царский летописец!':'Собери семь кристаллов, чтобы открыть финальную проверку.')+'</p>':'<div class="row">'+pill('claim','Забрать 30 монет','gold')+'</div>'))}
function help(){pop('Путь летописца','<p>Нажми на метку с портретом Льва. Прочитай вслух каждый фрагмент. Нажми «Читать вслух», дождись сигнала «Слушаю» и в конце нажми «Готово». После совпадения 70% слов откроется переход. После паузы можно продолжить. Зелёный цвет отмечает совпавшие слова. По значку глаза можно рассмотреть всю картину.</p><p>Игра хранит проценты и число попыток без аудиозаписей. В режиме браузера звук может обрабатывать внешний сервис. На каждой остановке два задания. В конце тебя ждут ещё шесть без подсказок. Исправляй ошибки после игры, исходный балл сохранится.</p><p>Дорога на игровой карте показывает порядок эпизодов. Для географии открой «Атлас».</p><p>По § 17 «Древнееврейское царство», с. 81–85 учебника «Всеобщая история. История Древнего мира. 5 класс». А. А. Вигасин, Г. И. Годер, И. С. Свенцицкая. Текст предоставлен пользователем. Подсказки Льва в проверку чтения не входят. Иллюстрации художественные.</p><p>'+(available?'Прогресс остаётся в этом браузере.':'Сохранение в этом браузере недоступно.')+'</p>'+btn('reset','Начать заново','minor'))}
function scramble(a){const b=[...a];for(let j=b.length-1;j>0;j--){const k=Math.floor(Math.random()*(j+1));[b[j],b[k]]=[b[k],b[j]]}return b}
function ask(n,repair=false){
 silence()
 if(!repair&&n<14&&!complete(Math.floor(n/2)))return openLevel(Math.floor(n/2))
 if(!repair&&n>=14&&!chapters.every((_,i)=>complete(i)))return map()

 mode=repair?'repair':n>=14?'exam':'quiz';idx=n;choices=[];feedback=null;target=0
 const q=tests[n];answersOrder=scramble(q.a.map((_,i)=>i))
 if(['match','order'].includes(q.type)&&answersOrder.every((v,i)=>v===i))answersOrder.push(answersOrder.shift())
 renderQ()
}
function answerText(q,a){return a.map((v,k)=>(q.rows?q.rows[k]+' — ':'')+q.a[v]).join(q.type==='order'?' → ':', ')}
function selected(v){
 const q=tests[idx]
 if(feedback)return
 if(q.type==='match'){
 const old=choices.indexOf(v);if(old!==-1)choices[old]=undefined
 choices[target]=v
 const empty=q.rows.findIndex((_,i)=>choices[i]===undefined)
 target=empty===-1?(target+1)%q.rows.length:empty
 }else if(['many','order'].includes(q.type)){
 if(choices.includes(v))choices=choices.filter(t=>t!==v)
 else if(choices.length<q.key.length)choices.push(v)
 else return toast('Сними выделение, чтобы заменить ответ')
 }else choices=[v]
 renderQ(true)
}
function renderQ(keep=false){
 const q=tests[idx],kind=q.type,train=mode==='repair',final=mode==='exam'
 const hints={one:'Выбери один ответ.',many:'Отметь два варианта.',order:'Нажимай по порядку. Повторный клик снимает номер.',match:'Выбери страну, затем груз для неё.',geo:'Север вверху. Схема без масштаба.'}
 let html='<div class="tag">'+icon(final?7:4)+(train?'Работа над ошибками':final?'Финал · '+(idx-13)+' из 6':'Задание '+(idx%2+1)+' из 2')+'</div><h2 class="ask">'+q.title+'</h2>'
 if(!feedback){
 html+='<p class="hint">'+hints[kind]+'</p>'
 if(kind==='geo')html+=atlas(true)
 else if(kind==='match'){
 html+='<div class="opts">'+q.rows.map((r,i)=>btn('target-'+i,r+'<b>'+(q.a[choices[i]]||'Выбери груз')+'</b>','match'+(target===i?' sel':''),'aria-pressed="'+(target===i)+'"')).join('')+'</div><div class="match-grid">'+answersOrder.map(i=>btn('pick-'+i,q.a[i],'opt '+(choices.includes(i)?'used':''))).join('')+'</div>'
 }else html+='<div class="opts">'+answersOrder.map((i,k)=>{
 const sel=choices.indexOf(i),symbol=kind==='order'?(sel<0?'·':sel+1):sel<0?'АБВГ'[k]:'✓'
 return btn('pick-'+i,'<strong>'+symbol+'</strong><span>'+q.a[i]+'</span>','opt'+(sel>=0?' sel':''),'aria-pressed="'+(sel>=0)+'"')
 }).join('')+'</div>'
 html+='<div class="row">'+pill('check',final?(idx===19?'Завершить':'Ответить'):'Проверить','green',choices.filter(x=>x!==undefined).length!==q.key.length)+'</div>'
 if(!final&&!train)html+=btn('reread','Перечитать эпизод','minor')
 }else{
 html+='<div class="feedback '+(feedback.ok?'':'miss')+'"><strong>'+(feedback.ok?train?'Теперь верно!':'Верно! '+icon(1)+'+10':'Разберёмся вместе')+'</strong><p>'+(feedback.ok?'':'Твой ответ — '+answerText(q,feedback.a)+'.</p><p><b>Верный ответ</b> — '+answerText(q,q.key)+'.</p><p>')+q.why+'</p></div><div class="row">'+pill('next',train?(corrections.length>1?'Дальше':'К итогам'):idx%2?'Забрать кристалл':'Дальше',idx%2&&!train?'gold':'green')+'</div>'
 }
 const panel=$('.panel')
 if(keep&&panel){const y=panel.scrollTop;panel.innerHTML=html;panel.scrollTop=y}
 else scene(Math.min(6,Math.floor(idx/2)),html,'quiz')
}
function check(){
 if(feedback)return
 const q=tests[idx]
 if(choices.filter(x=>x!==undefined).length!==q.key.length)return
 const a=[...choices];if(q.type==='many')a.sort((x,y)=>x-y)
 const ok=q.key.every((x,i)=>x===a[i]);feedback={a,ok}
 if(mode==='repair'){
 if(ok&&!s.fixed.includes(idx))s.fixed.push(idx)
 }else{
 if(s.answers.length!==idx)return map()
 s.answers.push(feedback)
 if(idx<14&&idx%2){s.level++;s.page=0}
 if(idx===19)s.level=8
 }
 save()
 if(mode==='exam'){
 if(idx===19){map();results();chime([392,523,659,784,1046]);confetti()}else ask(idx+1)
 }else{chime(ok?[523,659,784]:[349,294]);renderQ()}
}
function finalIntro(){
 pop('Финальная проверка','<div class="center">'+icon(7).replace('icon','icon loot')+'</div><p>Все семь страниц собраны! Теперь ответь на шесть вопросов по всему параграфу. Разбор появится после последнего ответа.</p><div class="row">'+pill('exam',s.answers.length>14?'Продолжить проверку':'Начать проверку','gold')+'</div>')
}
const missed=()=>s.answers.map((a,i)=>!a.ok&&!s.fixed.includes(i)?i:-1).filter(i=>i>=0)
function results(){
 const n=s.answers.length,end=s.level===8,k=s.level===7?s.answers.slice(0,14).filter(a=>a.ok).length:points(),total=tests.length,errors=missed()
 const lead=end?(k===20?'Все ответы верны!':k>=17?'Ты хорошо знаешь историю царства.':k>=12?'Основные события знакомы. Повтори детали по дневнику.':'Перечитай эпизоды в дневнике и попробуй ещё раз.'):'Пройдено этапов — '+gems()+' из 7. Ответов — '+n+' из 20.'
 const report=s.answers.map((a,i)=>{
 if(i>=14&&!end)return ''
 const q=tests[i]
 return '<details class="report"><summary class="'+(a.ok?'right':'wrong')+'">'+(i+1)+'. '+(i<14?chapters[Math.floor(i/2)].short:'Финал')+' · '+(a.ok?'Верно':s.fixed.includes(i)?'Исправлено':'Повторить')+'</summary><p>'+q.title+'</p><p><b>Твой ответ</b> — '+answerText(q,a.a)+'</p>'+(!a.ok?'<p><b>Верно</b> — '+answerText(q,q.key)+'</p>':'')+'<p>'+q.why+'</p></details>'
 }).join('')
 pop(end?'Царский летописец':'Твои результаты','<div class="tally"><div><b>'+k+' / '+(end?total:s.level===7?14:n)+'</b>Сразу верно</div><div><b>'+s.answers.slice(0,14).filter(a=>a.ok).length+' / 14</b>Эпизоды</div><div><b>'+(end?s.answers.slice(14).filter(a=>a.ok).length+' / 6':'—')+'</b>Финал</div></div>'+reportReading()+'<p>'+lead+'</p>'+(end&&s.fixed.length?'<p>Исправлено после игры — '+s.fixed.length+' из '+(total-k)+'. Первый результат сохранён.</p>':'')+(end&&errors.length?'<div class="row">'+pill('repair','Повторить ошибки ('+errors.length+')')+'</div>':!end?'<div class="row">'+pill('continue',n?'Продолжить':'В путь!')+'</div>':'')+(end?btn('download','Сохранить отчёт','minor'):'')+(report?'<h3 style="margin-top:16px">Разбор ответов</h3>'+report:'')+btn('reset','Начать заново','minor'))
}
function download(){
 const data=['§ 17. Древнееврейское царство',...readingLines(),'','Верно с первой попытки — '+points()+' из 20','В том числе финал — '+s.answers.slice(14).filter(a=>a.ok).length+' из 6','Исправлено при повторении — '+s.fixed.length,'',...s.answers.map((a,i)=>{const q=tests[i];return [(i+1)+'. '+q.title,'Первый ответ — '+answerText(q,a.a),'Результат — '+(a.ok?'верно':s.fixed.includes(i)?'ошибка, исправлено позже':'ошибка'),'Правильный ответ — '+answerText(q,q.key),q.why,''].join('\r\n')})].join('\r\n')
 const link=document.createElement('a');link.download='История-17-результат.txt';link.href=URL.createObjectURL(new Blob(['\ufeff'+data],{type:'text/plain;charset=utf-8'}));link.click();setTimeout(()=>URL.revokeObjectURL(link.href),2000)
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button[data-act]');if(!b||b.disabled)return
 const [action,v]=b.dataset.act.split('-'),n=Number(v)
 if(drag&&action==='node'){drag=false;return}
 switch(action){
 case 'node':openLevel(n);break
 case 'center':center();break
 case 'map':map();break
 case 'help':help();break
 case 'journal':journal();break
 case 'read':openLevel(n,n<s.level);break
 case 'results':results();break
 case 'close':modal.close();break
 case 'continue':openLevel(Math.min(s.level,6));break
 case 'chest':chest();break
 case 'claim':s.claimed=true;save();map();chime();confetti();toast('В копилке ещё 30 монет!');break
 case 'atlas':pop('Атлас царства',atlas()+'<p id="place">Нажми на город, чтобы узнать о нём. Север вверху. Схема без масштаба.</p>');break
 case 'city':if(modal.open){$('#place').textContent=['Иерусалим — столица при Давиде. При Соломоне здесь построили храм.','Иерихон — древний город в долине Иордана, севернее Мёртвого моря.','Тир — город Финикии на берегу Средиземного моря. Из Финикии привозили кедр.'][n]}else selected(n);break
 case 'back':leaf=Math.max(0,leaf-1);read();break
 case 'mic':beginVoice();break
 case 'micsetup':chooseMic();break
 case 'finish':finishVoice();break
 case 'retry':if(reader&&!reader.working){reader.said='';paintVoice(reader)}break
 case 'device':deviceMode();break
 case 'install':deviceMode(true);break
 case 'cloud':engine='browser';modal.close();beginVoice();break
 case 'localserver':engine='server';modal.close();beginVoice();break
 case 'page':
 if(mode!=='review'&&!approved(book,leaf))return
 silence()
 if(++leaf<chapters[book].pages.length)read()
 else if(mode==='review'){map();journal()}
 else{s.page=leaf;save();ask(s.answers.length)}break
 case 'reread':openRead();break
 case 'target':target=n;renderQ(true);break
 case 'pick':selected(n);break
 case 'check':check();break
 case 'next':
 if(mode==='repair'){corrections.shift();if(corrections.length)ask(corrections[0],true);else{map();results()}}
 else if(idx%2===0)ask(idx+1)
 else{map(s.level<7);chime([523,784,988]);confetti();if(s.level===7)finalIntro();else toast('Кристалл получен! Открыт этап «'+chapters[s.level].short+'»')}
 break
 case 'exam':ask(s.answers.length);break
 case 'repair':corrections=missed();ask(corrections[0],true);break
 case 'download':download();break
 case 'reset':pop('Начать заново?','<p>Прогресс и ответы этого прохождения будут удалены.</p><div class="row">'+pill('close','Отмена','')+pill('confirm','Начать заново','gold')+'</div>');break
 case 'confirm':s={...initial(),sound:s.sound};save();map();break
 case 'sound':s.sound=!s.sound;save();$('.tools').outerHTML=tools(mode!=='map');if(s.sound)chime();break
 case 'full':(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>toast('Разверни окно средствами браузера'));break
 case 'see':suspendVoice();stage.classList.toggle('artonly');$('.tools').outerHTML=tools(true);break
 }
})
function openRead(){book=s.level;mode='read';leaf=0;read()}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!modal.open){if(stage.classList.contains('artonly'))$('.see').click();else if(mode!=='map')map()}})
modal.addEventListener('click',e=>{if(e.target===modal){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()}})
map()
if(!available)toast('Браузер не разрешил сохранять прогресс')
