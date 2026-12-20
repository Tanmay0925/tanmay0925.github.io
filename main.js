const $=s=>document.querySelector(s)
const projects=[
 {
  name:'Gridwatch', category:'Energy', method:'Anomaly detection',
  copy:'Find unusual spikes in household power use. Compare hourly readings with the model’s forecast and see how much each spike could cost.',
  detail:'90 days of readings',url:'electricity-waste-detector/index.html',colors:['#9dbdb5','#dce9cb']
 },
 {
  name:'Shelfwise', category:'Retail', method:'Demand forecasting',
  copy:'Plan a grocery order around stock, delivery times and expiry dates. Compare a trained forecast with last week’s sales before exporting your order.',
  detail:'30 store and product pairs',url:'grocery-reorder-planner/index.html',colors:['#edac88','#f9d9ad']
 },
 {
  name:'Notes RAG', category:'Education', method:'Document retrieval',
  copy:'Ask a question about a PDF and jump straight to the pages that answer it. Search is free. Optional AI answers require your own Gemini key.',
  detail:'Page-level citations',url:'https://tanmay0925-notes-rag.static.hf.space/',colors:['#aaa2dc','#e3ddf7'],repo:'notes-rag'
 },
 {
  name:'News classifier', category:'Media', method:'Text classification',
  copy:'Test how closely an article’s writing resembles examples labeled real or fake in WELFake. The model analyzes language and cannot verify facts.',
  detail:'95.27% held-out accuracy',url:'news.html',colors:['#e7acaf','#ffddcc'],repo:'Fake_news_detector'
 }
]
$('#list').innerHTML=projects.map(({name,category,method,copy,detail,url,colors,repo})=>`
<article>
 <a class="preview" aria-label="Launch ${name}" href="${url}" style="--bg:${colors[0]};--shine:${colors[1]}">
  <div class="window" inert aria-hidden="true"><div class="chrome"><b></b><b></b><b></b></div><iframe tabindex="-1" loading="lazy" title="${name} preview" src="${url}"></iframe></div>
  <span class="play" aria-hidden="true">Run project</span>
 </a>
 <div class="summary">
  <div class="category">${category}<span></span>${method}</div>
  <h3>${name}</h3>
  <p>${copy}</p>
  <div class="fact"><svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M3 16V9m5 7V3m5 13v-6m5 6V6"/></svg>${detail}</div>
  <div class="actions"><a class="btn run" href="${url}"><i></i>Run project</a>${repo?'<a class="plain" href="https://github.com/Tanmay0925/'+repo+'">GitHub</a>':''}</div>
 </div>
</article>`).join('')


const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const modal=$('dialog'),live=$('dialog iframe')
const size=new ResizeObserver(items=>items.forEach(({target,contentRect})=>target.style.setProperty('--scale',contentRect.width/1100)))
document.querySelectorAll('article').forEach((article,i)=>{
 const preview=article.querySelector('.preview')
 size.observe(article.querySelector('.window'))
 preview.onpointermove=e=>{
  if(reduced.matches)return
  const r=preview.getBoundingClientRect()
  preview.style.setProperty('--mx',Math.max(72,Math.min(r.width-72,e.clientX-r.left))+'px')
  preview.style.setProperty('--my',Math.max(32,Math.min(r.height-32,e.clientY-r.top))+'px')
 }
 for(const link of article.querySelectorAll('.run,.preview'))link.onclick=e=>{
  if(e.ctrlKey||e.metaKey||e.shiftKey)return
  e.preventDefault()
  $('.toolbar strong').textContent=live.title=projects[i].name
  $('.toolbar a').href=live.src=link.href
  modal.style.transformOrigin=e.detail?e.clientX+'px '+e.clientY+'px':'center'
  modal.showModal()
 }
})
$('.toolbar button').onclick=()=>modal.close()
modal.onclose=()=>live.src='about:blank'
const clock=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit'})
function tick(){$('time').textContent=clock.format(new Date())}
tick();setInterval(tick,10000)

const ranges=$('.ranges'),sun=$('.sun'),cover=$('.cover')
const stars=$('.stars')
const sky=$('.sky')
function toggleSky(){
 const night=cover.classList.toggle('night')
 sky.title=night?'Switch to sunset':'Switch to night'
 sky.setAttribute('aria-label',sky.title)
 if(!reduced.matches)sun.animate([{scale:1},{scale:.74},{scale:1}],{duration:900,easing:'ease-in-out'})
}
sky.onclick=toggleSky
sun.style.pointerEvents='auto'
sun.onclick=toggleSky
const watch=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');watch.unobserve(e.target)}}))
document.querySelectorAll('article,figure,footer h2').forEach(el=>watch.observe(el))

// Draw the ridges once, then move the separate planes with compositor transforms.

const layers=[]
let seed=763
function random(){seed=seed*16807%2147483647;return seed/2147483647}
const knots=Array.from({length:8192},random)
function noise(x){
 let j=Math.floor(x),f=x-j
 return (knots[j%8192]*(1-f)+knots[(j+1)%8192]*f)-.5
}
const starPen=stars.getContext('2d')
stars.width=1800;stars.height=1050
for(let i=0;i<770;i++){
 const x=random()*1800,y=random()*800,r=.4+random()**5*1.8
 starPen.fillStyle='rgba(245,247,255,'+(.25+random()*.74)+')'
 starPen.beginPath();starPen.arc(x,y,r,0,Math.PI*2);starPen.fill()
 if(r>2){starPen.fillRect(x-.5,y-5,1,10);starPen.fillRect(x-5,y-.5,10,1)}
}
seed=873
const colors=['#ee8868','#d06461','#aa5260','#79435a','#4b344e','#2b263c','#151521','#100f18']
for(let k=0;k<colors.length;k++){
 const c=document.createElement('canvas'),g=c.getContext('2d'),w=c.width=2400,h=c.height=800
 const shade=g.createLinearGradient(0,410,0,780)
 shade.addColorStop(0,colors[k]);shade.addColorStop(1,colors[Math.min(7,k+2)])
 g.fillStyle=shade
 let ridge=[]
 for(let x=0;x<=w;x++){
  const u=x/w,s=u-.5,edge=Math.abs(s)*2
  let n=0
  for(let j=0;j<10;j++)n+=noise(7+130*k+u*9*2**j)*.64**j
  const depth=.66+.032*k
  const slope=(.19+.09*Math.sin(k*2.6+s*4))*edge**1.2
  const y=h*(depth-slope+(.015+.032*edge)*n+.024*Math.sin(u*13+k*2.7)+s*(k%2?.049:-.049))
  ridge.push(y)
 }
 g.beginPath();g.moveTo(0,h)
 ridge.forEach((y,x)=>g.lineTo(x,y));g.lineTo(w,h);g.fill()
 if(k>=4){
  for(let x=0;x<w;x+=1+Math.floor(random()*3)){
   const base=ridge[x]+2,th=(k-3)**2*(.25+random()**3*1.55)+3
   g.beginPath();g.moveTo(x,base-th)
   for(let j=1;j<=6;j++)g.lineTo(x+j*th*(.012+random()*.025),base-th+j*th/6)
   for(let j=6;j>0;j--)g.lineTo(x-j*th*(.012+random()*.025),base-th+j*th/6)
   g.fill()
  }
 }
 ranges.append(c);layers.push(c)
}
const fx=$('#effects'),pen=fx.getContext('2d')
let tx=0,ty=0,dx=0,dy=0,scroll=0,active=false,lastX=0,lastY=0,trail=[],sparks=[],pulse=null
function resize(){
 let scale=Math.min(devicePixelRatio,2)
 fx.width=innerWidth*scale;fx.height=innerHeight*scale;pen.setTransform(scale,0,0,scale,0,0)
 wake()
}
function wake(){if(!active){active=true;requestAnimationFrame(frame)}}
function frame(t){
 const disabled=reduced.matches
 const offset=disabled?0:Math.min(scrollY,cover.offsetHeight)
 dx=disabled?0:dx+(tx-dx)*.085
 dy=disabled?0:dy+(ty-dy)*.085
 scroll+=(offset-scroll)*.15
 const age=pulse?(t-pulse.start)/950:2
 const bump=age<1?Math.sin(age*Math.PI*2)*(1-age)**2:0
 layers.forEach((c,k)=>{
  const z=(k+1)/8
  c.style.transform='translate3d('+(-dx*z*32)+'px,'+(scroll*(1-z)*.18-dy*z*14+bump*z*15)+'px,0)'
 })
 stars.style.transform='translate3d('+(dx*9)+'px,'+(dy*6)+'px,0)'
 sun.style.transform='translate3d('+(dx*17)+'px,'+(dy*9+scroll*.24)+'px,0)'
 pen.clearRect(0,0,innerWidth,innerHeight)
 if(disabled){trail=[];sparks=[];pulse=null}
 trail=trail.filter(p=>t-p.t<290)
 for(let i=1;i<trail.length;i++){
  const a=trail[i-1],b=trail[i],f=1-(t-b.t)/290
  pen.beginPath();pen.moveTo(a.x,a.y);pen.lineTo(b.x,b.y);pen.lineWidth=3.2*f;pen.lineCap='round';pen.strokeStyle='rgba(255,101,55,'+f*.8+')';pen.stroke()
 }
 sparks=sparks.filter(s=>t-s.t<680)
 for(const p of sparks){
  let q=(t-p.t)/680,d=p.speed*(1-(1-q)**3)
  pen.globalAlpha=(1-q)**1.5
  pen.fillStyle=p.fill
  pen.save();pen.translate(p.x+d*Math.cos(p.a),p.y+d*Math.sin(p.a)+q*q*25);pen.rotate(p.a);pen.fillRect(0,0,2+10*(1-q),2.1);pen.restore()
 }
 pen.globalAlpha=1
 active=false
 if(trail.length||sparks.length||(!disabled&&(age<1||Math.abs(tx-dx)+Math.abs(ty-dy)>.001||Math.abs(offset-scroll)>.1)))wake()
}
addEventListener('pointermove',e=>{
 if(reduced.matches||modal.open||e.pointerType==='touch')return
 tx=e.clientX/innerWidth*2-1;ty=e.clientY/innerHeight*2-1
 const dist=Math.hypot(e.clientX-lastX,e.clientY-lastY)
 if(dist>140)trail=[]
 if(dist>3){trail.push({x:e.clientX,y:e.clientY,t:performance.now()});lastX=e.clientX;lastY=e.clientY}
 wake()
})
addEventListener('pointerdown',e=>{
 if(reduced.matches||modal.open||e.button!==0)return
 const start=performance.now()
 pulse={start}
 for(let i=0;i<17;i++)sparks.push({t:start,x:e.clientX,y:e.clientY,a:i*2.4,speed:24+random()*65,fill:['#ff6039','#fff7cb','#a77df2'][i%3]})
 wake()
})
document.querySelectorAll('.btn,.resume,.explore').forEach(a=>{
 a.onpointermove=e=>{
  if(reduced.matches||e.pointerType==='touch')return
  const r=a.getBoundingClientRect()
  a.style.transform='translate('+((e.clientX-r.left-r.width/2)*.13)+'px,'+((e.clientY-r.top-r.height/2)*.22)+'px)'
 }
 a.onpointerleave=a.onblur=()=>a.style.transform=''
})
document.documentElement.onpointerleave=()=>{tx=ty=0;wake()}
addEventListener('scroll',wake,{passive:true})
addEventListener('resize',resize)
reduced.onchange=wake
resize()
