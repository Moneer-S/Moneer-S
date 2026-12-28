const points=document.querySelector('nav')
const panel=$('router'),inspect=$('inspect'),diagram=$('diagram')
const study=panel.querySelector('.study'),trace=$('trace')
const narrow=matchMedia('(max-width:760px),(max-aspect-ratio:4/5)')
const tasks=Array.from(document.querySelectorAll('.tasks button'))
const picks=[
  ['Refactor this function to use async/await','code_generation','Claude','For a refactor, I usually started with Claude. Here the word “refactor” was enough to pick it.'],
  ['Summarize my inbox from last week','personalized_google_context','Gemini','The prototype picked Gemini for “my inbox.” I also had Gmail connected to Claude and ChatGPT. The rule had no way to tell which assistants could read my mail.'],
  ['Navigate me to my nearest Supercharger.','in_vehicle_context','Grok','In the car, I could just say “I need to charge.” Grok could use the car’s navigation. Picking Grok through an API didn’t give it that same access.'],
  ['Draw an image of a Tesla at dusk','image_generation','GPT','“Draw an image” matched the image rule. Its first choice was GPT, followed by Gemini.'],
  ['Draw an image of the Tesla at dusk','in_vehicle_context','Grok','I changed one word, from “a Tesla” to “the Tesla.” That was enough to trigger the vehicle rule before the prototype even checked for an image request.']
]
function choose(i){
  const [prompt,kind,provider,why]=picks[i]
  trace.classList.toggle('misroute',i===4)
  const phrase=['Refactor','my inbox','Navigate me to','Draw an image','the Tesla'][i]
  const start=prompt.indexOf(phrase)
  const mark=document.createElement('mark')
  mark.textContent=phrase
  $('wording').replaceChildren(prompt.slice(0,start),mark,prompt.slice(start+phrase.length))
  $('resultTitle').textContent=i===4?'A false match':['A coding preference','Access depends on setup','Grok in the car','An image request'][i]
  $('kind').textContent=kind
  $('provider').textContent=provider
  $('why').textContent=why
  tasks.forEach((btn,k)=>{
    btn.setAttribute('aria-pressed',i===k)
    if(k<4)$('n'+k).classList.toggle('on',(i===4?2:i)===k)
  })
}
tasks.forEach((btn,i)=>btn.onclick=e=>{choose(i);if(e.detail>0)btn.blur()})
choose(0)

function connect(){
  const path=$('route')
  if(!narrow.matches){path.removeAttribute('d');return}
  const stars=document.body.classList.contains('inspect')?'.proof .star':'.normal .star'
  const origin=$('track').getBoundingClientRect()
  const [[x,y],[u,v]]=Array.from(points.querySelectorAll(stars),star=>{
    const r=star.getBoundingClientRect()
    return [r.left+r.width/2-origin.left,r.top+r.height/2-origin.top]
  })
  path.setAttribute('d','M'+x+' '+(y+11)+'L'+u+' '+(v-11))
}
function display(active){
  document.body.classList.toggle('inspect',active)
  inspect.setAttribute('aria-pressed',active)
  inspect.querySelector('span').textContent=active?'Back to projects':'View sources'
  connect()
}
let peeking=false
function endPeek(){
  if(peeking){peeking=false; display(false)}
}
inspect.onclick=()=>{
  if(peeking){peeking=false;display(true)}
  else display(!document.body.classList.contains('inspect'))
}
addEventListener('keydown',event=>{
  if(!panel.open&&event.key==='Escape'){peeking=false;display(false)}
  if(event.code!=='Space'||event.altKey||event.ctrlKey||event.metaKey||event.target.closest('button,input,textarea,select,[contenteditable]'))return
  event.preventDefault()
  if(event.repeat)return
  if(panel.open)traceView(trace.hidden)
  else if(!document.body.classList.contains('inspect')){
    peeking=true;display(true)
  }
})
addEventListener('keyup',event=>{if(event.code==='Space')endPeek()})
addEventListener('blur',endPeek)
addEventListener('pagehide',endPeek)
let thesisY=0
function traceView(active){
  if(active)thesisY=panel.scrollTop
  study.hidden=active
  trace.hidden=!active
  panel.classList.toggle('tracing',active)
  diagram.setAttribute('aria-expanded',active)
  diagram.querySelector('span').textContent=active?'Thesis':'Routing examples'
  panel.scrollTop=active?0:thesisY
}
diagram.onclick=()=>traceView(trace.hidden)
function show(){
  if(location.hash==='#router'){
    if(panel.open)return
    clearAim()
    display(false)
    thesisY=0
    traceView(false)
    choose(0)
    panel.showModal()
    panel.scrollTop=0
  }else if(panel.open){
    panel.close()
  }
  syncMotion()
}
function exitPanel(){
  history.replaceState(null,'',location.pathname+location.search)
  show()
}
panel.addEventListener('cancel',event=>{
  event.preventDefault()
  if(trace.hidden)exitPanel()
  else{
    traceView(false)
    diagram.focus({preventScroll:true})
  }
})
panel.querySelector('.back').onclick=event=>{event.preventDefault();exitPanel()}
addEventListener('hashchange',show)
new ResizeObserver(()=>{sizeWave();connect()}).observe(document.querySelector('main'))
new ResizeObserver(connect).observe(points)
narrow.addEventListener('change',connect)
show()
display(false)
setTimeout(()=>document.body.classList.remove('enter'),530)
