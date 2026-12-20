const $=s=>document.querySelector(s)
const projects=[
 ['Gridwatch','Energy · Anomaly detection','Explore 90 days of household electricity readings or import an hourly CSV. Compare predicted use with actual readings and investigate unusual spikes. A flagged hour needs a closer look.','electricity-waste-detector/index.html','#123b35','#b8f6c9'],
 ['Shelfwise','Retail · Forecasting','Change stock, delivery times and shelf life to plan a grocery order. Repeating last week’s sales beat my trained model on the test week, so the planner defaults to that simpler forecast. Switch between both to see the difference.','grocery-reorder-planner/index.html','#652f20','#ffc884'],
 ['Notes RAG','NLP · Document retrieval','Search the sample lecture notes or bring a PDF. Check each result against its source page. Search works without a key. Optional generated answers use your own Gemini key.','https://tanmay0925-notes-rag.static.hf.space/','#212c4a','#cfc5ff','notes-rag'],
 ['News classifier','NLP · Text classification','Paste an article to see which writing patterns the model recognizes. It reached 95.27% accuracy on 12,736 held-out WELFake articles. It cannot verify factual claims.','news.html','#362539','#ffb2bc','Fake_news_detector']]
const series=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
function drawing(k){
 const {sin,cos,PI}=Math
 return series(66,i=>{
 const t=i/65
 let path=''
 for(let j=0;j<=200;j++){
 const u=j/200,a=u*PI*2
 const [x,y]=[
 ()=>[u*620-10,180+55*cos(a+t*4)+95*sin(a*4-3*t)*Math.exp(-18*(u-.5)**2)+75*(t-.5)],
 ()=>[305+(115+62*t)*cos(a+t*1.7)+35*sin(3*a),180+(105+30*cos(t*6))*sin(a)+37*cos(2*a+t*4)],
 ()=>[300+128*cos(a)*Math.sign(cos(a))*Math.sign(cos(a))+90*(t-.5),180+100*sin(a+t*.9)+76*(t-.5)+28*cos(a*2+t*6)],
 ()=>[300+162*cos(a+t*2)*cos(2*a)+24*sin(9*t),180+133*sin(a+t*2)*cos(2*a)]
 ][k]()
 path+=(j?'L':'M')+x.toFixed(1)+' '+y.toFixed(1)
 }
 return '<path d="'+path+'" stroke-width=".85" stroke="currentColor" fill="none"/>'
 })
}
$('#list').innerHTML=projects.map(([name,type,copy,url,bg,fg,repo],i)=>`<article><div class="poster" style="background:${bg};color:${fg}"><svg viewBox="0 0 600 360" fill="currentColor" aria-hidden="true">${drawing(i)}</svg></div><div><div class="mono">${type}</div><h3>${name}</h3><p>${copy}</p><div class="actions"><a class="btn run" href="${url}"><i></i>Run project</a>${repo?'<a class="plain" href="https://github.com/Tanmay0925/'+repo+'">GitHub</a>':''}</div></div></article>`).join('')
const modal=$('dialog')
document.querySelectorAll('.run').forEach((a,i)=>a.onclick=e=>{
 if(e.ctrlKey||e.metaKey||e.shiftKey)return
 e.preventDefault()
 $('.toolbar strong').textContent=$('iframe').title=projects[i][0]
 $('.toolbar a').href=$('iframe').src=a.href
 modal.showModal()
})
$('.toolbar button').onclick=()=>modal.close()
modal.onclose=()=>$('iframe').src='about:blank'
const c=$('canvas'),ctx=c.getContext('2d'),motion=matchMedia('(prefers-reduced-motion: reduce)')

const clock=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit'})
function tick(){$('time').textContent=clock.format(new Date())}
tick();setInterval(tick,10000)
let px=0,py=0,tx=0,ty=0,last=-100
$('.cover').onpointermove=e=>{tx=e.clientX/innerWidth-.5;ty=e.clientY/innerHeight-.5}
function paint(ms){
 const w=c.clientWidth,h=c.clientHeight,d=Math.min(devicePixelRatio,2)
 if(c.width!==Math.round(w*d)||c.height!==Math.round(h*d)){c.width=Math.round(w*d);c.height=Math.round(h*d)}
 ctx.setTransform(d,0,0,d,0,0)
 ctx.clearRect(0,0,w,h)
 px+=(tx-px)*.045;py+=(ty-py)*.045
 let time=ms*.00029
 for(let i=0;i<82;i++){
 const v=i/82
 ctx.beginPath()
 for(let j=0;j<=165;j++){
 const u=j/165
 const y=.76-.42*u+.175*Math.sin(u*8.1+v*2+time*.75+px)+.19*Math.cos(u*5.1-v*2.6+time+py)+.32*(v-.5)
 ctx.lineTo(u*w,h*y)
 }
 ctx.strokeStyle='rgba(217,180,118,'+(.12+.34*Math.sin(v*3.14)**2)+')'
 ctx.lineWidth=.72;ctx.stroke()
 }
}
function frame(t){
 if(t-last>32&&scrollY<c.clientHeight&&!modal.open){paint(t);last=t}
 if(!motion.matches)requestAnimationFrame(frame)
}
window.onresize=()=>paint(0)
motion.onchange=()=>frame(performance.now())
frame(0)
const observer=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');observer.unobserve(e.target)}}))
document.querySelectorAll('article,#about,footer h2').forEach(el=>observer.observe(el))

