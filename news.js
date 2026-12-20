const field=document.querySelector('textarea'),out=document.querySelector('output')
document.querySelector('.plain').onclick=()=>{field.value="The city council voted on Tuesday to approve funding for a new public library. Officials said construction would begin in June and the building would open the following year.";out.textContent=''}
let model
function predict(text,{lemma,weights,stop,bias}){
 const tokens=text.toLowerCase().replace(/[^a-z\s]/g,' ').split(/\s+/).filter(x=>x.length>2&&!stop.includes(x)).map(x=>Object.hasOwn(lemma,x)?lemma[x]:x).filter(x=>x.length>=2)
 if(tokens.length<5)return 'Please add a few more sentences in English.'
 const counts=new Map()
 tokens.forEach((x,i)=>{for(const key of [x,x+' '+tokens[i+1]])if(Object.hasOwn(weights,key))counts.set(key,(counts.get(key)||0)+1)})
 let sum=0,norm=0
 for(const [key,n] of counts){const [idf,w]=weights[key],v=idf*n;sum+=v*w;norm+=v*v}
 if(!norm)return 'No matching vocabulary. Try a longer passage.'
 const p=1/(1+Math.exp(-bias-sum/Math.sqrt(norm)))
 return (p>.6?'Closer to articles labeled fake':p<.4?'Closer to articles labeled real':'Unclear')+' · Model confidence '+(100*Math.max(p,1-p)).toFixed(1)+'%'
}
document.querySelector('.btn').onclick=async()=>{
 out.textContent='Loading model…'
 try{model??=await (await fetch('news.json')).json();out.textContent=predict(field.value,model)}
 catch{out.textContent='Could not load the model. Check your connection and try again.'}
}
field.oninput=()=>out.textContent=''
