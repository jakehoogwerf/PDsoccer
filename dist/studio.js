const mythics=[
 ['Dragon','#73ff9a','M-60 55Q-30 12 -44 -50L-12 -27L35 -64L24 -26L62 19L31 28L0 4L21 54Z M0 -14L10 -2L17 -15Z'],
 ['Galaxy','#af93ff','M0 -54L12 -12L54 0L12 12L0 54L-12 12L-54 0L-12 -12Z'],
 ['Thunder','#60daff',skins[0][2]],
 ['Black Hole','#ef87ff','M-45 0A45 45 0 1 1 45 0A45 45 0 1 1 -45 0M-36 0A36 36 0 1 0 36 0A36 36 0 1 0 -36 0'],
 ['Phoenix','#ff9942','M0 66L-26 4L0 -38L26 4Z'],
 ['Absolute Zero','#b7f8ff','M0 -40L34 -20L34 20L0 40L-34 20L-34 -20Z'],
 ['Prism','#ff8cec','M0 -56L53 39H-53ZM0 -22L-22 21H22Z'],
 ['Reactor','#ccff31','M0 -23A23 23 0 1 0 1 -23Z'],
 ['Phantom','#a6acff','M-46 45V-9A46 46 0 0 1 46 -9V45L23 24L0 47L-23 24ZM-28 -16V4H-10V-16ZM10 -16V4H28V-16Z'],
 ['Magma','#ff5429',skins[3][2]]
]
let design=JSON.parse(localStorage.design||'null')||{symbol:1,pattern:1,effect:1,speed:2,color:'#6deaff'}
skins.push(...mythics,['Custom',design.color,skins[design.symbol][2]])
function effects(c,id,ink,config){
 const time=discTime*(id===16?config.speed:1)
 c.save()
 c.beginPath();c.arc(0,0,82,0,7);c.clip()
 c.strokeStyle=ink;c.lineWidth=4;c.shadowColor=ink;c.shadowBlur=5
 const wave=Math.sin(time*4)
 if(id===16){
  c.save();c.rotate(time*.35);c.globalAlpha=.52
  for(let i=-4;i<=4;i++){
   if(config.pattern===1)path(c,ink,[[20*i,-90],[20*i,90]],7)
   if(config.pattern===2&&i>=0)circle(c,0,0,14+i*16,ink,5)
   if(config.pattern===3){c.rotate(.7);path(c,ink,[[0,0],[90,-20],[90,10]])}
  }
  c.restore()
 }
 if(id===7||id===9){
  c.rotate(time*.65)
  for(let i=0;i<4;i++){
   c.beginPath();c.ellipse(0,0,76,18+i*5,i*.32,time,time+4.6);c.stroke()
  }
 }
 if(id===10)for(const side of [-1,1]){
  c.save();c.scale(side,1)
  for(let i=0;i<4;i++)path(c,i%2?ink:'#ffda44',[[0,26],[74-i*7,-55+wave*19+i*24],[30,26+i*4]])
  c.restore()
 }
 if(id===11||id===13||id===12){
  c.rotate(time)
  const n=id===11?6:id===13?3:24
  for(let i=0;i<n;i++){
   c.rotate(2*Math.PI/n)
   if(id===11){
    const tip=64+wave*11
    path(c,ink,[[0,0],[0,tip]],5)
    path(c,ink,[[-13,tip-24],[0,tip-10],[13,tip-24]],4)
   }else path(c,id===12?'hsl('+i*15+' 98% 60%)':ink,[[35,0],[79,-20],[79,20]])
  }
 }
 if(id===14)for(let i=1;i<4;i++){
  c.save();c.globalAlpha=.25;c.translate(Math.sin(time*3-i*.4)*i*12,i*6);c.fillStyle=ink;c.fill(new Path2D(skins[id][2]));c.restore()
 }
 if(id===8||id===15||id===16&&config.effect===2){
  for(let i=0;i<6;i++){
   c.rotate(1.047)
   const bend=Math.sin(i*5+Math.floor(time*10))*16
   path(c,id===15?'#ff741e':'#ddfbff',[[0,21],[bend,47],[bend-12,53],[0,85]],3+wave)
  }
 }
 if(id===6||id===9||id===16&&config.effect===1)for(let i=0;i<24;i++){
  const f=(time*.6+i/24)%1
  c.rotate(2.4)
  circle(c,id===9?80*(1-f):65+10*Math.sin(i+time),Math.sin(time*4+i)*9,2+4*f,id===6&&i%2?'#ffbe3d':ink)
 }
 if(id===6){
  c.rotate(time*2);c.beginPath();c.arc(0,0,66,0,4.8);c.stroke()
  path(c,ink,[[48,5],[74,-22],[80,8],[66,26]])
 }
 if(id===16&&config.effect===3)circle(c,0,0,80*(time%1),ink,6)
 c.restore()
}
function openStudio(){
 inside.innerHTML='<h2>DISC STUDIO</h2><canvas id=sample width=320 height=320></canvas><div id=sliders></div><button id=equip>Save & equip</button>'
 const temp={...design}
 for(const [key,items] of Object.entries({color:null,symbol:skins.slice(0,6).map(s=>s[0]),pattern:['Plain','Stripes','Rings','Rays'],effect:['None','Sparks','Lightning','Pulse'],speed:['Slow','Medium','Fast']})){
  const label=document.createElement('label')
  label.textContent=key.toUpperCase()
  const input=document.createElement(items?'select':'input')
  if(items)items.forEach((v,i)=>input.add(new Option(v,i+(key==='speed'?1:0))))
  else input.type='color'
  input.value=temp[key]
  input.oninput=()=>temp[key]=items?+input.value:input.value
  label.append(input);sliders.append(label)
 }
 const canvas=sample
 function show(){
  if(!canvas.isConnected||!modal.open)return
  const c=canvas.getContext('2d');c.clearRect(0,0,320,320)
  disc(c,160,160,130,16,1,0,null,null,temp)
  requestAnimationFrame(show)
 }
 equip.onclick=()=>{
  design=temp;localStorage.design=JSON.stringify(temp);skins[16][1]=temp.color
  skin=16;localStorage.disc=skin;preview();modal.close()
 }
 if(!modal.open)modal.showModal()
 show()
}
