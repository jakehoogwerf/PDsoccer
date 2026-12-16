const venues=[
 ['Street Football','#474748','#ffe7b0','#ffbb47'],
 ['Broadcast Stadium','#488829','#ffffff','#ffffff'],
 ['Neon Arena','#0d1124','#d6ebff','#d6ecff'],
 ['Premium Tabletop','#085439','#f5efd9','#f5efd9'],
 ['Competitive Minimalist','#193b60','#bee4ff','#bee4ff'],
 ['Champions Arena','#3d8028','#fffdea','#ffdc77']
]
const defaultTags=['Mr H','Rope Boy','Mr P','Jason Pnasky']
function wallTags(){
 return defaultTags.map((fallback,i)=>localStorage['wall'+i]||fallback)
}
const ground=document.createElement('canvas')
ground.width=2000;ground.height=1140
let groundKey=''
document.fonts.load('32px Marker').then(()=>groundKey='')
function stadium(ctx,id,tags){
 const key=JSON.stringify([id,tags,localStorage.adText])
 if(key!==groundKey){
  buildSurface(ground.getContext('2d'),id,tags)
  groundKey=key
 }
 ctx.drawImage(ground,-50,-35,1000,570)
}
function buildSurface(c,id,tags){
 let seed=21
 function rand(){seed=(seed*16807)%2147483647;return seed/2147483647}
 const [name,turf]=venues[id]
 function fill(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
 function frame(x,y,w,h,col,size){c.strokeStyle=col;c.lineWidth=size;c.strokeRect(x,y,w,h)}
 function glow(x,y,r,col){
  const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00')
  fill(x-r,y-r,r*2,r*2,g)
 }
 function label(text,x,y,font,color,max){
  c.font=font;c.textAlign='center';c.fillStyle=color;c.fillText(text,x,y,max)
 }
 function lamp(x,y,col){
  glow(x,y,96,col+'61');glow(x,y,30,col+'bb')
  fill(x-15,y-2,30,4,col);fill(x-11,y-1,22,2,'white')
 }
 function tag(text,x,y,size,color,angle,max){
  c.save();c.translate(x,y);c.rotate(angle)
  c.font=size+'px Marker';c.textAlign='center';c.textBaseline='middle'
  const w=Math.min(max,c.measureText(text).width)
  for(let i=0;i<130;i++){
   const dx=(rand()-.5)*(w+48),dy=(rand()-.5)*(size+17)
   circle(c,dx,dy,rand()**3*2,color+'99')
   if(i%17===0)fill(dx,dy,1,rand()*16,color+'aa')
  }
  path(c,color,[[-w*.6,size*.4],[w*.55,size*.25],[w*.42,size*.36],[-w*.44,size*.56]])
  c.lineJoin='round'
  c.lineWidth=9;c.strokeStyle='#08070e';c.strokeText(text,0,3,max)
  c.lineWidth=4;c.strokeStyle='#191326';c.strokeText(text,0,0,max)
  c.fillStyle=color;c.fillText(text,0,0,max)
  c.restore()
 }
 c.setTransform(2,0,0,2,100,70)
 fill(-50,-35,1000,570,['#19191e','#0b101c','#060615','#693618','#102e4e','#071631'][id])
 if(id===0){
  // Chain mesh, brickwork and two hand-lettered walls.
  for(let i=-590;i<1000;i+=12){
   path(c,'#52535a',[[i,-35],[i+570,535]],1)
   path(c,'#34343a',[[i,535],[i+570,-35]],1)
  }
  for(const y of [-35,477]){
   fill(0,y,900,58,'#28252b')
   for(let j=0;j<5;j++)for(let x=0;x<870;x+=38)fill(x+j%2*19,y+j*12,36,10,rand()<.5?'#171820':'#1e2029')
  }
  for(let x=4;x<900;x+=110)fill(x,-35,4,570,'#070810')
  for(const [x,side] of [[-10,-1],[910,1]]){
   c.save();c.translate(x,250);c.rotate(side*Math.PI/2)
   tag('PD DAYS',-146,0,29,'#e84ac4',-.08,145)
   tag('RECESS',146,0,30,'#33dbcf',.04,145)
   c.restore()
  }
  tag(tags[0],112,-6,37,'#ffb632',-.09,128)
  tag(tags[1],285,-7,32,'#ff70c4',.035,188)
  tag(tags[2],570,-6,37,'#3af4ed',-.08,126)
  tag(tags[3],742,-6,30,'#d6b8ff',.055,210)
  label('×',450,6,'36px title','#fff5e1',50)
  tag('Staff Only',165,505,27,'#fd9c50',-.045,210)
  tag('Class Dismissed!',715,505,28,'#61eaf8',-.02,260)
 }else if(id===1||id===5){
  for(let i=0;i<14000;i++){
   const x=rand()*1000-50,y=rand()*570-35
   if(x>18&&x<882&&y>10&&y<490)continue
   circle(c,x,y,1+rand()*2,['#cdbba4','#1e3157','#93443b','#a0adba','#43649e','#475060'][Math.floor(rand()*6)])
  }
  frame(28,12,844,476,id===5?'#f4c955':'#183362',18)
  frame(28,12,844,476,id===5?'#0d1839':'#2074c5',14)
  if(id===5)for(const x of [-13,913])for(const y of [50,360]){
   path(c,'#d5ab42',[[x-26,y],[x+26,y],[x+26,y+76],[x,y+98],[x-26,y+76]])
   path(c,'#0c1b39',[[x-23,y],[x+23,y],[x+23,y+75],[x,y+94],[x-23,y+75]])
   label('★',x,y+52,'30px sans-serif','#ffd465',44)
  }
 }else if(id===3){
  for(let i=0;i<3200;i++){
   const y=rand()*570-35,x=rand()*1100-150
   path(c,rand()<.5?'#fba4452a':'#1f0a0645',[[x,y],[x+80,y+rand()*3],[x+260,y]],rand()*2)
  }
  frame(23,9,854,482,'#321807',9);frame(23,9,854,482,'#da9748',2)
  for(const x of [-36,897])for(const y of [-25,468]){
   fill(x,y,39,55,'#bc8032');frame(x,y,39,55,'#f9d98a',3)
   for(const cy of [y+12,y+43]){circle(c,x+19,cy,6,'#754520');circle(c,x+19,cy,4,'#ffcf71');path(c,'#462511',[[x+16,cy-2],[x+22,cy+2]],1)}
  }
 }
 fill(40,24,820,452,turf)
 if(id===1||id===5)for(let j=0;j<8;j++)for(let i=0;i<12;i++){
  fill(40+i*820/12,24+j*56.5,820/12,56.5,(i+(id===5?j:0))%2?'#c0ed6236':'#102d1025')
 }
 if(id===2){
  for(let row=0;row<31;row++)for(let col=0;col<47;col++){
   const x=46+col*17.32+row%2*8.66,y=28+row*15
   path(c,'#ffffff0a',Array.from({length:7},(_,k)=>[x+10*Math.sin(k*Math.PI/3),y+10*Math.cos(k*Math.PI/3)]),1)
  }
  for(const [x,col] of [[40,'#00eaff'],[860,'#ff21cb']]){
   glow(x,250,425,col+'29')
   for(const y of [-10,510])for(let j=0;j<3;j++){
    const a=x+(x===40?1:-1)*(42+j*135)
    fill(a-54,y-10,108,20,'#202639');fill(a-40,y-2,80,4,col);glow(a,y,84,col+'66')
   }
  }
 }
 if(id===0){
  for(let x=40;x<860;x+=82)for(let y=24;y<476;y+=90.4){
   fill(x,y,82,90.4,'rgba(0,0,0,'+rand()*.09+')')
   frame(x,y,82,90.4,'#1010184d',1.2)
  }
  for(let i=0;i<1000;i++)glow(40+rand()*820,24+rand()*452,rand()*44,rand()<.5?'#ffffff0e':'#00000021')
  for(let j=0;j<50;j++){
   let x=40+rand()*820,y=24+rand()*452
   for(let i=0;i<10;i++){
    const a=x+rand()*14-4,b=y+rand()*13-6
    path(c,'#15141466',[[x,y],[a,b]],rand());x=a;y=b
   }
  }
 }
 // Grain is generated once per arena and cached outside the animation loop.
 if(id!==4){
  const pixels=c.getImageData(0,0,2000,1140),data=pixels.data
  const strength=[39,46,6,29,0,42][id]
  for(let i=0;i<data.length;i+=4){
   const v=(rand()-.5)*strength
   data[i]+=v;data[i+1]+=v;data[i+2]+=v
  }
  c.putImageData(pixels,0,0)
 }
 c.save();c.beginPath();c.rect(40,24,820,452);c.clip()
 const shade=c.createRadialGradient(450,250,120,450,250,500)
 shade.addColorStop(0,'#ffffff08');shade.addColorStop(1,'#00000055')
 fill(40,24,820,452,shade)
 c.restore()
 if(id!==4&&id!==3)for(const x of [32,868])for(const y of [12,488]){
  lamp(x,y,id===0?(x<450?'#ff9715':'#38edff'):id===2?(x<450?'#11eaff':'#ff0ad6'):'#dcf6ff')
 }
 if(id!==0){
  fill(300,-30,300,39,'#08142ce6')
  label(name.toUpperCase(),450,-4,'21px title',id===5?'#fbce63':'white',280)
 }
 fill(302,488,296,34,'#09101cea')
 label(localStorage.adText||'RECESS LEAGUE   /   PD DAY CUP',450,511,'17px title','#fff',275)
}
function editTags(){
 openPanel('STREET GRAFFITI')
 inside.insertAdjacentHTML('beforeend','<canvas id=wallPreview width=2000 height=1140 style="width:100%"></canvas><div id=tagInputs></div><p>Your street tags are shared in matches you host. Changes apply to new matches.</p><button id=resetTags>Use defaults</button> <button id=saveTags>Save graffiti</button>')
 const inputs=wallTags().map((value,i)=>{
  const label=document.createElement('label')
  label.textContent=['Left name','Left nickname','Right name','Right nickname'][i]
  const input=document.createElement('input')
  input.value=value;input.maxLength=i%2?24:16;label.append(input);tagInputs.append(label)
  input.oninput=refresh
  return input
 })
 function values(){return inputs.map((el,i)=>el.value.trim()||defaultTags[i])}
 function refresh(){
  const cv=wallPreview,ctx=cv.getContext('2d')
  ctx.setTransform(2,0,0,2,100,70);stadium(ctx,0,values())
  framePreview(ctx)
 }
 resetTags.onclick=()=>{inputs.forEach((el,i)=>el.value=defaultTags[i]);refresh()}
 saveTags.onclick=()=>{values().forEach((v,i)=>localStorage['wall'+i]=v);modal.close()}
 refresh()
}
function framePreview(c){
 c.strokeStyle='#ece3d1';c.lineWidth=2;c.strokeRect(40,24,820,452)
 circle(c,450,250,79,'#ece3d1',2)
 path(c,'#ece3d1',[[450,24],[450,476]],2)
 for(const x of [40,733])c.strokeRect(x,120,127,260)
}
wallEdit.onclick=editTags
