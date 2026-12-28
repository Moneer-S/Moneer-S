// The artwork stays fixed. Mouse movement bends a layer of fine particles only.
const $=id=>document.getElementById(id)
const canvas=$('scene'),pen=canvas.getContext('2d',{alpha:true})
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
let frame=0,last=0,t=0,inView=true,place=null,grain=[],mist=[]
const tau=Math.PI*2
let seed=8413
const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
const light=['#fff9e9','#ffc27a','#cddcff'].map(color=>{
 const c=document.createElement('canvas');c.width=c.height=48
 const g=c.getContext('2d'),r=g.createRadialGradient(24,24,0,24,24,24)
 r.addColorStop(0,color);r.addColorStop(.16,color+'d4');r.addColorStop(.38,color+'52');r.addColorStop(1,color+'00')
 g.fillStyle=r;g.fillRect(0,0,48,48);return c
})
// Keep input local. Pen and touch keep the ordinary tap and scroll behavior.
const finePointer=matchMedia('(any-hover: hover) and (any-pointer: fine)')
const aim={live:false,x:0,y:0,sx:0,sy:0,amount:0}
function clearAim(){
 aim.live=false
 if(reduce.matches||document.hidden){aim.amount=0}
}
addEventListener('pointermove',ev=>{
 if(ev.pointerType!=='mouse'||!finePointer.matches||reduce.matches||!place||document.querySelector('dialog[open]'))return
 const box=canvas.getBoundingClientRect(),x=ev.clientX-box.left,y=ev.clientY-box.top
 if(x<0||y<0||x>=box.width||y>=box.height){clearAim();return}
 if(!aim.live&&aim.amount<.04){aim.sx=x;aim.sy=y}
 aim.x=x;aim.y=y;aim.live=true
},{passive:true})
document.documentElement.addEventListener('pointerleave',clearAim)
addEventListener('blur',clearAim)
document.addEventListener('visibilitychange',clearAim)
reduce.addEventListener('change',clearAim)
finePointer.addEventListener('change',clearAim)
function track(dt){
 const a=1-Math.exp(-dt*8.2)
 aim.sx+=(aim.x-aim.sx)*a;aim.sy+=(aim.y-aim.sy)*a
 aim.amount+=((aim.live?1:0)-aim.amount)*(1-Math.exp(-dt*(aim.live?4.8:3.5)))
 if(aim.amount<.003&&!aim.live)aim.amount=0
}
function sample(){
 // Use the real color and density of the full field, from spray to undertow.
 // The low-resolution map only controls how much drifting dust is present.
 const guide=document.createElement('canvas'),w=632,h=316
 guide.width=w;guide.height=h
 const g=guide.getContext('2d',{willReadFrequently:true})
 g.drawImage($('sea'),0,0,w,h)
 const pixels=g.getImageData(0,0,w,h).data
 grain=[];mist=[]
 for(let i=0;i<11400;i++){
  const x=rand(),y=rand(),j=4*(Math.floor(x*w)+w*Math.floor(y*h))
  const red=pixels[j],green=pixels[j+1],blue=pixels[j+2]
  const level=(red*3+green*5+blue*2)/2550
  if(rand()>.019+Math.pow(level,.87)*1.21)continue
  const color=red>blue+15?1:blue>red+7?2:0
  const depth=.48+rand()*.96
  const turn=Math.atan2((y-.547)*.53,x-.43)
  const a=turn+Math.PI/2+(rand()-.5)*.52
  const phase=rand(),rate=(.035+rand()*.055)*depth
  const scale=(.45+rand()**3*2.4)*depth
  const e={x,y,depth,phase,rate,color,scale,level,dx:Math.cos(a),dy:Math.sin(a),shift:rand()*tau}
  grain.push(e)
  if(level>.12&&rand()<.14)mist.push(e)
 }
 syncMotion()
}
function sizeWave(){
 clearAim()
 const w=canvas.clientWidth,h=canvas.clientHeight
 if(!h||!w)return
 const d=Math.min(1.75,devicePixelRatio||1,Math.sqrt(3300000/(w*h)))
 canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);pen.setTransform(d,0,0,d,0,0)
 const W=Math.max(w,2*h),H=W*.5
 const focus=getComputedStyle($('sea')).objectPosition.split(' ').map(parseFloat)
 const ox=(w-W)*focus[0]/100,oy=(h-H)*focus[1]/100
 place={w,h,W,H,ox,oy}
 const set=(name,v)=>document.body.style.setProperty('--'+name,v+'px')
 set('crest-x',ox+.5006*W);set('crest-y',oy+.446*H)
 set('lower-x',ox+.3746*W);set('lower-y',Math.min(h*.716,oy+.705*H))
 if(!reduce.matches)paint()
}
function paint(){
 if(!place||!pen)return
 const {w,h,W,H,ox,oy}=place,u=Math.min(W/1480,1.54)
 pen.clearRect(0,0,w,h);pen.globalCompositeOperation='lighter'
 const inspecting=document.body.classList.contains('inspect')
 const radius=Math.min(255,Math.max(140,w*.15))
 const invRadius=1/(radius*radius)
 // Wide, low-contrast swells scatter through the existing bands of light.
 for(const p of mist){
  const pulse=.5+.5*Math.sin(13*p.x-8*p.y+t*.42+Math.sin(t*.23+p.shift))
  const r=u*(19+18*p.depth),x=ox+p.x*W,y=oy+p.y*H
  pen.globalAlpha=.011+.047*pulse*pulse
  pen.drawImage(light[p.color],x-r,y-r,r*2,r*2)
 }
 // Every mote drifts between depths along the local direction of the curl.
 // Fade well before each path wraps. No stationary pulse or pointer target.
 for(const p of grain){
  const life=(p.phase+p.rate*t)%1,age=life-.5
  const k=1/(1-.27*age*p.depth)
  const dist=age*(.014+.009*p.depth)*W*k
  const bend=age*dist*.18+u*Math.sin(t*.4+p.shift)*1.6
  let x=ox+p.x*W+dist*p.dx-bend*p.dy,y=oy+p.y*H+dist*p.dy+bend*p.dx
  if(x<0||y<0||x>w||y>h)continue
  // A broad pressure gradient. No extra particles, flash, trail, or click animation.
  let field=0
  if(aim.amount&&!inspecting){
   const dx=x-aim.sx,dy=y-aim.sy
   const k=Math.max(0,1-(dx*dx+dy*dy)*invRadius)
   field=aim.amount*k*k*k
   const shift=field*(.12+.22*p.depth)
   x+=(dx-.32*dy)*shift;y+=(dy+.32*dx)*shift
  }
  const alpha=Math.sin(Math.PI*life)**2*(.26+.33*Math.min(1,p.level*3))
  const r=Math.max(.9,u*p.scale*k)*(1+.44*field)
  pen.globalAlpha=Math.min(1,alpha*(1+.6*field))
  pen.drawImage(light[p.color],x-r,y-r,2*r,2*r)
 }
 // Inspection reveals finer divisions in the existing grid under the pointer.
 if(inspecting&&aim.amount>0){
  const x=aim.sx,y=aim.sy,r=radius*1.22
  const grid=pen.createRadialGradient(x,y,0,x,y,r)
  grid.addColorStop(0,'#ffd8999c');grid.addColorStop(.52,'#ffe3a851');grid.addColorStop(1,'#ffde8300')
  pen.globalAlpha=aim.amount;pen.strokeStyle=grid;pen.lineWidth=.78
  pen.beginPath()
  for(let col=Math.floor((x-r)/26)*26;col<x+r;col+=26){
   pen.moveTo(col+.5,y-r);pen.lineTo(col+.5,y+r)
  }
  for(let row=Math.floor((y-r)/26)*26;row<y+r;row+=26){
   pen.moveTo(x-r,row-.5);pen.lineTo(x+r,row-.5)
  }
  pen.stroke()
 }
 pen.globalAlpha=1
}
function tick(now){
 if(now-last>(aim.live?18:39)){
  const dt=Math.min(.08,(now-last)*.001);t+=dt;track(dt);last=now;paint()
 }
 frame=requestAnimationFrame(tick)
}
function syncMotion(){
 cancelAnimationFrame(frame)
 if(!pen)return
 if(reduce.matches){pen.clearRect(0,0,canvas.width,canvas.height);return}
 if(inView&&!document.hidden&&!document.querySelector('dialog[open]')&&grain.length){
   last=performance.now();frame=requestAnimationFrame(tick)
 }
}
new ResizeObserver(sizeWave).observe(canvas)
new IntersectionObserver(([obs])=>{inView=obs.isIntersecting;syncMotion()}).observe(canvas)
document.addEventListener('visibilitychange',syncMotion)
reduce.addEventListener('change',syncMotion)
sizeWave()
$('sea').decode().then(sample).catch(()=>{ /* Plain image remains available. */ })
