// Units used internally: feet, square feet, cubic feet and US dollars.
const tools=[
['soil','Soil','Garden','Find how much soil you need in bags or cubic yards.','Measure only the area that needs new soil. For a top-up, enter the added depth rather than the full depth of the bed.',1.5,6,6],
['mulch','Mulch','Garden','Estimate mulch coverage and the number of bags to buy.','Measure open planting areas separately from paths. Use the depth you plan to add after accounting for any existing mulch.',2,4,3],
['gravel','Gravel','Landscaping','Convert your project dimensions into cubic yards and tons.','Ask your supplier for the density of the exact stone you plan to order. Moisture and compaction can change the weight. Use US short tons.',1.4,50,3],
['bed','Raised Bed','Garden','Plan the soil needed to fill one or more raised beds.','Measure the inside of the frame. Use the desired soil height and subtract the settled soil already in place. Group beds of the same size.',1.5,6,12],
['seed','Grass Seed','Lawn','Calculate seed weight and bags for your lawn.','Use the rate on the seed label. Choose the new lawn or overseeding rate for your project, since the same mix can have different rates.'],
['sod','Sod','Lawn','Work out how many sod rolls to order and what they cost.','Measure the actual coverage per roll from your supplier. Allow extra for curved edges and cuts. The price here is per roll.'],
['compost','Compost','Garden','Estimate compost for a fresh layer on your beds.','Use the thickness of the compost layer alone. If you are making a blend, multiply the total depth by the compost fraction first.',1,5,1],
['paver','Paver','Landscaping','Count pavers and packs for a path or patio.','Use the installed module size including the joint. For mixed patterns, use the dimensions of one complete repeating unit and count units per pack.'],
['sand','Sand','Landscaping','Calculate sand volume and bag quantities for a project.','Enter the finished layer thickness. Use the volume on the bag, since a weight alone does not specify how much space the sand fills.',.5,5,2],
['lawn','Lawn Area','Lawn','Measure lawn space in square feet and acres.','Break a complex lawn into simple shapes. Leave out the driveway, patio and beds. Use the combined area when pricing lawn work.']
]
function fields([id,,,,,size,price,depth],circle){
let a=circle?[['Diameter','ft',10]]:[['Length','ft',id==='bed'?8:20],['Width','ft',id==='bed'?4:10]]
let extra={
seed:[['Seeding rate','lb / 1,000 ft²',5],['Bag weight','lb',3],['Price per bag','$',24,0]],
sod:[['Coverage per roll','ft²',10],['Extra for cuts','%',5,0],['Price per roll','$',7,0]],
paver:[['Paver length','in',8],['Paver width','in',4],['Extra for cuts','%',10,0],['Pavers per pack','pcs',20,1],['Price per pack','$',18,0]],
lawn:[['Area to exclude','ft²',0,0],['Cost per 1,000 ft²','$',40,0]]
}
return [...a,...(extra[id]||[['Depth','in',depth],...(id==='bed'?[['Existing depth','in',0,0],['Identical beds','beds',1,1]]:[]),...(id==='gravel'?[['Density','tons / yd³',size],['Price per ton','$',price,0]]:[['Bag volume','ft³',size],['Price per bag','$',price,0]])])]
}
function calculate(tool,circle,values){
let [id]=tool,defs=fields(tool,circle)
if(defs.length!==values.length||defs.some(([name,,,min],i)=>!Number.isFinite(values[i])||values[i]>1e7||(min===0?values[i]<0:values[i]<.000001)||(min===1&&!Number.isInteger(values[i]))))throw Error('Check the highlighted fields.')
let [length,width]=values,area=circle?Math.PI*(length/2)**2:length*width
let [a,b,c,d,f]=values.slice(circle?1:2)
let qty,unit,rows,cost
const ceil=x=>Math.ceil(x-Number.EPSILON*x*4)
if(id==='lawn'){
if(a>area)throw Error('Excluded area exceeds total area.')
qty=area-a;unit='ft²';rows=[['Acres',qty/43560],['Square yards',qty/9]];cost=qty*b/1000
}else if(id==='seed'){
let lb=area*a/1000;qty=ceil(lb/b);unit='bags';rows=[['Seed needed (lb)',lb],['Area (ft²)',area]];cost=qty*c
}else if(id==='sod'){
qty=ceil(area*(1+b/100)/a);unit='rolls';rows=[['Area (ft²)',area],['Ordered coverage (ft²)',qty*a]];cost=qty*c
}else if(id==='paver'){
let pcs=ceil(area*144/(a*b)*(1+c/100));qty=ceil(pcs/d);unit='packs';rows=[['Pavers with extra',pcs],['Pavers purchased',qty*d]];cost=qty*f
}else{
if(id==='bed'&&b>a)throw Error('Existing soil exceeds the target depth.')
let vol=area*(id==='bed'?(a-b)*c:a)/12
if(id==='gravel'){qty=vol/27*b;unit='tons';cost=qty*c}
else{qty=ceil(vol/(id==='bed'?d:b));unit='bags';cost=qty*(id==='bed'?f:c)}
rows=[['Cubic feet',vol],['Cubic yards',vol/27]]
}
if([qty,cost,...rows.map(x=>x[1])].some(n=>n>Number.MAX_SAFE_INTEGER/100))throw Error('Please use smaller measurements.')
return {qty,unit,rows,cost}
}
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)]
$('#help').onclick=()=>$('dialog').showModal()
let saved=new Set()
try{saved=new Set(JSON.parse(localStorage.yardSaved||'[]'))}catch{}
$('#count').textContent=saved.size
const tool=tools.find(t=>t[0]===document.body.dataset.tool)
if(!tool){
let category='All'
function filter(){
let only=location.hash==='#saved',n=0
$('.saved').classList.toggle('on',only)
all('[data-cat]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.cat===category))
for(let card of all('article')){
let {id,group}=card.dataset,active=saved.has(id)
card.querySelector('button').setAttribute('aria-pressed',active)
card.hidden=(only&&!active)||(category!=='All'&&category!==group)||!(card.textContent+' '+group).toLowerCase().includes($('#query').value.toLowerCase().trim())
if(!card.hidden)n++
}
$('#total').textContent=n+(only?' saved':'')+' calculator'+(n===1?'':'s')
$('#empty').hidden=!!n
$('#count').textContent=saved.size
}
all('.pin').forEach(b=>b.onclick=()=>{
let id=b.parentElement.dataset.id
if(saved.has(id))saved.delete(id);else saved.add(id)
try{localStorage.yardSaved=JSON.stringify([...saved])}catch{}
filter()
})
all('[data-cat]').forEach(b=>b.onclick=()=>{category=b.dataset.cat;if(category==='All')history.replaceState(null,'',location.pathname.split('/').pop()||'./');filter()})
$('#query').oninput=filter
window.onhashchange=()=>{category='All';$('#query').value='';filter()}
filter()
}else{
let params=new URLSearchParams(location.search),circle=params.get('shape')==='circle'
const val=()=>all('#inputs input').map(i=>i.valueAsNumber)
const fmt=x=>x>0&&x<.0001?'&lt;0.0001':x.toLocaleString('en-US',{maximumFractionDigits:4})
function update(){
$('#copy').textContent=location.protocol==='file:'?'Copy estimate':'Copy estimate link'
let out=$('#answer')
try{
const {qty,unit,rows,cost}=calculate(tool,circle,val())
out.innerHTML='<small>Estimated quantity</small><strong>'+fmt(qty)+' '+(qty===1&&unit.endsWith('s')?unit.slice(0,-1):unit)+'</strong>'+rows.map(([k,v])=>'<div class="row">'+k+'<b>'+fmt(v)+'</b></div>').join('')+'<div class="row">Estimated cost<b>'+cost.toLocaleString('en-US',{style:'currency',currency:'USD'})+'</b></div>'
$('#copy').disabled=false
}catch(err){out.textContent=err.message;$('#copy').disabled=true}
}
function draw(initial=[]){
$('#rect').setAttribute('aria-pressed',!circle)
$('#circ').setAttribute('aria-pressed',circle)
$('#inputs').innerHTML=fields(tool,circle).map(([k,u,v,m],i)=>'<label>'+k+'<span><input type="number" required max="10000000" min="'+(m===0?0:m===1?1:.000001)+'" step="'+(m===1?1:'any')+'" value="'+(Number.isFinite(initial[i])?initial[i]:v)+'">'+u+'</span></label>').join('')
update()
}
function change(next){
if(next===circle)return
let rest=val().slice(circle?1:2)
circle=next;draw([...(next?[10]:[20,10]),...rest])
}
$('#rect').onclick=()=>change(false)
$('#circ').onclick=()=>change(true)
$('#inputs').oninput=update
$('#reset').onclick=()=>{circle=false;draw()}
$('#copy').onclick=async()=>{
let url=new URL(location.href);url.search=new URLSearchParams({shape:circle?'circle':'rect',v:val().join(',')})
const share=location.protocol==='file:'?[tool[1]+' Calculator',circle?'Circle':'Rectangle',...fields(tool,circle).map(([k,u],i)=>k+' '+val()[i]+' '+u),$('#answer').innerText].join('\n'):url.href
try{await navigator.clipboard.writeText(share);$('#copy').textContent='Copied!'}catch{prompt('Copy your estimate',share)}
}
draw(params.get('v')?.split(',').map(Number))
}
