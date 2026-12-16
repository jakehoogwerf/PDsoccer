const skins=[
 ['Voltage','#c0ff38','M10 -74 L-52 8 L-12 8 L-26 73 L54 -14 L13 -14 L32 -74Z'],
 ['Nova','#b478ff','M0 -76 L19 -23 L75 -23 L30 11 L47 65 L0 32 L-47 65 L-30 11 L-75 -23 L-19 -23Z'],
 ['Tidal','#48ecff','M-70 35 Q-10 -90 65 -36 Q16 -40 14 10 Q25 42 69 6 Q40 75 -70 35'],
 ['Blaze','#ff7649','M-5 -72 Q74 4 38 47 Q0 85 -42 39 Q-60 22 -32 -27 L-26 9 Q7 -18 -5 -72'],
 ['Viper','#ff488a','M-70 -50 L-28 -50 L0 9 L28 -50 L70 -50 L0 68Z'],
 ['Crown','#ffcf42','M-65 -38 L-25 -8 L0 -61 L25 -8 L65 -38 L49 34 L-49 34Z M-47 44 H47 V56 H-47Z']
]
function path(c,color,pts,width=0){
 c.beginPath();pts.forEach(([x,y])=>c.lineTo(x,y))
 if(width){c.strokeStyle=color;c.lineWidth=width;c.stroke()}else{c.fillStyle=color;c.fill()}
}
function circle(c,x,y,r,color,w=0){
 c.beginPath();c.arc(x,y,r,0,7)
 if(w){c.strokeStyle=color;c.lineWidth=w;c.stroke()}else{c.fillStyle=color;c.fill()}
}
function gradient(c,...colors){
 const g=c.createLinearGradient(-100,-100,90,80)
 colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g
}
// The visual clock is separate from the fixed-step match simulation.
let discTime=0
function lightRing(c,id,ink,rim){
 c.save()
 c.rotate(discTime*(id%2?-1:1)*(id>=4?2.5:1.8))
 c.lineCap='round'
 const count=[2,3,2,3,2,4][id]
 for(let n=0;n<count;n++){
  c.rotate(2*Math.PI/count)
  for(let k=0;k<6;k++){
   c.globalAlpha=(6-k)/6
   c.strokeStyle=k===0?'white':rim
   c.lineWidth=10-k
   c.beginPath();c.arc(0,0,90,-.22*(k+1),-.22*k);c.stroke()
  }
  c.globalAlpha=1
  circle(c,90,0,6,'white')
  if(id>=4){
   c.save();c.translate(84,0);c.rotate(-discTime*4)
   const size=16+6*Math.sin(discTime*7+n)
   path(c,'white',[[0,-size],[4,-4],[size,0],[4,4],[0,size],[-4,4],[-size,0],[-4,-4]])
   c.restore()
  }
 }
 if(id>=4){
  c.rotate(-discTime*4)
  for(let i=0;i<12;i++){
   c.rotate(Math.PI/6)
   circle(c,67,0,3+2*Math.sin(i+discTime*5),ink)
  }
 }
 c.restore()
}
function disc(c,x,y,r,id,squash=1,angle=0,team,letters,config=design){
 const ink=id===16?config.color:skins[id][1],logo=skins[id===16?config.symbol:id][2],rim=team||ink
 c.save();c.translate(x,y);c.rotate(angle);c.scale(r/100,r/100*squash)
 c.shadowColor=rim;c.shadowBlur=r*.24
 circle(c,0,0,98,rim);c.shadowBlur=0
 const metal=gradient(c,'#fff','#414769','#0b0b19','#848da8','#121226','#050714','#8689ae')
 if(squash<.96)for(let i=r>80?37:24;i>0;i-=r>80?1:4)circle(c,0,i,99,i<21&&i>13?rim:metal)
 circle(c,0,0,100,metal);circle(c,0,0,94,rim,6)
 circle(c,0,0,89,'#080919');circle(c,0,0,83,gradient(c,'#646785','#17182e','#080919','#363856'))
 circle(c,0,0,81,ink,1)
 for(let i=0;i<48;i++){c.rotate(Math.PI/24);path(c,ink,[[0,74],[0,i%4?77:80]],1)}
 if(id>=6)effects(c,id,ink,config)
 const pulse=(1+Math.sin(discTime*4+id))/2
 c.save()
 const zoom=.88+.16*pulse
 c.scale(zoom,zoom)
 c.shadowColor=ink;c.shadowBlur=r*(.06+.21*pulse);c.fillStyle=gradient(c,'white',ink,ink);if(letters){
  c.font='82px title';c.textAlign='center';c.fillText(letters,0,28,126)
 }else c.fill(new Path2D(logo))
 c.restore();lightRing(c,id,ink,rim)
 c.shadowBlur=0;c.beginPath();c.arc(0,0,87,3.45,5.7);c.strokeStyle='#ffffff88';c.lineWidth=1.5;c.stroke()
 c.restore()
}
function ball(c,x,y,r){
 c.save();c.translate(x,y);c.scale(r/100,r/100)
 let g=c.createRadialGradient(-44,-55,10,0,0,105)
 ;['white','#eef4ff','#a4adca','#4a4974','#121330'].forEach((v,i)=>g.addColorStop(i/4,v))
 circle(c,0,0,100,g);c.clip()
 for(let i=0;i<5;i++){
  c.rotate(Math.PI*.4)
  path(c,'#474969',[[0,-37],[0,-73]],2)
  path(c,'#111429',[[-28,-100],[-28,-83],[0,-67],[28,-83],[26,-110]])
  path(c,'#565976',[[28,-83],[66,-61],[73,-68]],2)
 }
 path(c,'#121529',Array.from({length:5},(_,i)=>[38*Math.sin(i*1.257),-38*Math.cos(i*1.257)]));c.restore()
}
const posterLayer=document.createElement('canvas')
posterLayer.width=art.width;posterLayer.height=art.height
function poster(id){
 const c=art.getContext('2d'),ink=skins[id][1]
 c.clearRect(0,0,1500,1250)
 c.save()
 const fade=c.createRadialGradient(770,610,250,770,610,725)
 fade.addColorStop(0,'#7040f655');fade.addColorStop(1,'#18094c00')
 c.fillStyle=fade;c.fillRect(0,0,1500,1250)
 c.translate(779,654);c.rotate(-.29);c.scale(1,.61)
 for(let j=0;j<10;j++){
  for(let k=-6;k<7;k++)path(c,'#ac85ff20',[[k*112,-520],[k*112,540]],2)
  path(c,'#ac85ff22',[[-700,j*112-520],[700,j*112-520]],2);break
 }
 for(let j=-5;j<=5;j++)path(c,'#ac85ff22',[[-700,j*105],[700,j*105]],2)
 c.shadowColor='#8243ff';c.shadowBlur=26
 for(let w of [16,4]){
  c.strokeStyle=w===4?'#e0d0ff':'#7232fc';c.lineWidth=w;c.strokeRect(-610,-415,1220,830)
  circle(c,0,0,190,c.strokeStyle,w);path(c,c.strokeStyle,[[0,-415],[0,415]],w)
  c.strokeRect(425,-200,185,400)
 }
 c.restore()
 c.save()
 let seed=12;function rand(){seed=seed*16807%2147483647;return seed/2147483647}
 for(let i=0;i<210;i++){
  let x=200+rand()*1170,y=185+rand()*740,l=rand()**5*360+4
  c.globalAlpha=rand()*.85;path(c,i%3?'#ba97ff':ink,[[x,y],[x+l,y-l*.48]],rand()*5)
 }
 c.restore()
 disc(c,1050,334,128,id===1?2:1,.67,.14)
 for(let i=0;i<46;i++){
  let y=406+rand()*395
  const g=c.createLinearGradient(670,y,1300,y-300);g.addColorStop(0,ink);g.addColorStop(1,ink+'00')
  path(c,g,[[630,y],[1380,y-370]],rand()*10)
 }
 c.save();c.globalCompositeOperation='destination-in'
 let mask=c.createRadialGradient(780,600,385,780,600,710);mask.addColorStop(0,'white');mask.addColorStop(1,'transparent')
 c.fillStyle=mask;c.fillRect(0,0,1500,1250);c.restore()
 // Keep the stadium artwork cached while the foreground disc animates.
 posterLayer.getContext('2d').clearRect(0,0,art.width,art.height)
 posterLayer.getContext('2d').drawImage(art,0,0)
 posterFront(id)
}
function posterFront(id){
 const c=art.getContext('2d')
 c.clearRect(0,0,art.width,art.height)
 c.drawImage(posterLayer,0,0)
 disc(c,678,594,301,id,.79,-.36)
 c.shadowBlur=42;c.shadowColor='#9272ff';ball(c,1022,808,143);c.shadowBlur=0
}
const lime='#baff39',purple='#bf86ff'
function groundPoint(x,y){return [x-50,y-35]}
function draw(pieces,ids,turn,aim,replay,previous,net=0){
 const width=goalSize(state)
 const c=pitch.getContext('2d');c.setTransform(2,0,0,2,100,70)
 const id=players[0]?.arena||0
 const [venue,turf,lineColor,accent]=venues[id]
 stadium(c,id,players[0]?.tags||defaultTags)
 function line(points,color=lineColor,w=2){path(c,color,points,w)}
 function project(x,y){return [x,y,1]}
 line([[450,24],[450,476]])
 circle(c,450,250,79,lineColor,2)
 circle(c,450,250,3,lineColor)
 for(const [x,k,color] of [[40,1,id===2?'#00f3ff':lineColor],[860,-1,id===2?'#ff35d9':lineColor]]){
  c.shadowColor=color;c.shadowBlur=id===2?16:0
  const paint=id===0?accent:color
  line([[x,250-width],[x,24],[450,24]],color,3);line([[x,250+width],[x,476],[450,476]],color,3)
  line([[x,250-width],[x-32*k,250-width],[x-32*k,250+width],[x,250+width]],color,4)
  for(let j=258-width;j<250+width;j+=9){
   const bend=net*k>0?Math.abs(net)*Math.cos((j-250)/width*1.57):0
   line([[x,j],[x-(15+bend)*k,j+(250-j)*bend*.012],[x-32*k,j]],color+'aa',1)
  }
  for(let j=1;j<=3;j++)line([[x-8*j*k,250-width],[x-(8*j+(net*k>0?Math.abs(net):0))*k,250],[x-8*j*k,250+width]],color+'aa',1)
  line([[x,120],[x+127*k,120],[x+127*k,380],[x,380]],paint)
  line([[x,167],[x+53*k,167],[x+53*k,333],[x,333]],paint)
  circle(c,x+97*k,250,3,paint)
  c.shadowBlur=0
 }
 if(state.rules.mode==='Snooker')for(const x of [55,450,845])for(const y of [39,461]){
  const [a,b]=project(x,y)
  circle(c,a,b,24,'#02020c');circle(c,a,b,24,'#caaf78',2)
 }
 if(state.rules.mode==='Crossbar'){
  const x=state.turn?40:860,y=targetY(state),r=targetRadius(state)
  line([[x,y-r],[x,y+r]],'#ffda44',12)
 }
 if(state.rules.mode==='Power-ups'){
  const item=pickup(state);[item.x,item.y]=project(item.x,item.y)
  circle(c,item.x,item.y,22+Math.sin(discTime*4)*3,'#ffda4455')
  circle(c,item.x,item.y,19,'#ffda44',3)
  c.save();c.fillStyle='#ffda44';c.font='28px title';c.textAlign='center';c.fillText('ϟ',item.x,item.y+9);c.restore()
 }
 if(net){
  const source=pieces.find(p=>p.t===-1&&(p.x<40||p.x>860))
  if(source)for(let i=0;i<36;i++){
   const a=i*2.4,len=Math.abs(net)*(2+i%7)
   line([[source.x,source.y],[source.x+Math.cos(a)*len,source.y+Math.sin(a)*len]],i%2?'#ffffff':teamColor(net>0?0:1),2)
  }
 }
 if(previous)pieces.forEach((p,i)=>{
  const old=previous[i]
  if(p.t===-2||Math.hypot(p.x-old.x,p.y-old.y)<6)return
  const tint=p.t<0?'#ffffff':teamColor(p.t)
  line([[old.x,old.y],[p.x,p.y]],tint+'44',p.r)
  line([[old.x,old.y],[p.x,p.y]],tint+'99',3)
 })
 for(const p of pieces){
  if(p.t===-2)continue
  let [x,y,s]=project(p.x,p.y,p.r*.5)
  if(s<=0||s>4)continue
  {
   const [bx,by]=project(p.x,p.y)
   c.beginPath();c.ellipse(bx+3,by+3,p.r*s,p.r*s*.82,0,0,7)
   c.fillStyle='#020312a8';c.fill()
  }
  if(p.t<0){
   ball(c,x,y,p.r*s)
   const tint={Gold:'#ffb500',Ice:'#42f6ff',Neon:'#a8ff20'}[localStorage.ballStyle]
   if(tint)circle(c,x,y,p.r*s,tint+'99')
   continue
  }
  const color=teamColor(p.t)
  if(turn===p.t)circle(c,x,y,(p.r+5)*s,color,1.5)
  const index=pieces.indexOf(p),person=attributes(state,index)
  {
   circle(c,x,y+4,p.r*s,'#070716ad')
   circle(c,x,y+2,p.r*s,color)
  }
  disc(c,x,y,p.r*s,ids[p.t],1,0,color,players[p.t]?.badge,players[p.t]?.design)
  drawCrest(c,x,y,p.r*s,players[p.t]?.crest)
  if(person.name&&!replay){
   c.save();c.fillStyle='white';c.font='11px body';c.textAlign='center';c.fillText(person.name,x,y+p.r+13);c.restore()
  }
 }
 if(replay)labelReplay(c)
 const weather=localStorage.weather
 if(weather==='Rain'||weather==='Snow')for(let i=0;i<95;i++){
  const x=(i*137+discTime*25)%900,y=(i*93+discTime*(weather==='Rain'?355:47))%500
  if(weather==='Rain')path(c,'#b8edff55',[[x,y],[x+2,y+10]],1)
  else circle(c,x,y,1+i%2,'#ffffff99')
 }
 if(aim&&!state.rules.hardcore){
  const {p,dx,dy}=aim,a=Math.atan2(dy,dx),length=Math.min(145,Math.hypot(dx,dy))
  if(length>12&&showTrajectory()){
   const {frames}=shoot(state,[aim.piece,dx,dy,+curve.value],state.rules.guide||115)
   for(let j=0;j<frames.length;j+=6){
    const disc=frames[j][aim.piece]
    circle(c,...project(disc.x,disc.y).slice(0,2),2,'#ffffff99')
    frames[j].forEach((b,i)=>{
     if(b.t===-1&&(b.x!==state.pieces[i].x||b.y!==state.pieces[i].y))circle(c,...project(b.x,b.y).slice(0,2),3,'#ffd464')
    })
   }
  }
  if(length>12){
   c.fillStyle='#414157';c.fillRect(360,525,180,9)
   c.fillStyle=length>120?'#ff5964':length>80?'#ffcc50':lime;c.fillRect(360,525,180*length/145,9)
  }
  const [px,py,k]=project(p.x,p.y,p.r*.5)
  c.save();c.translate(px,py);c.rotate(a)
  path(c,'#fff9',[[-26,0],[-length,0]],2)
  path(c,lime,[[27,-4],[27+length,-4],[27+length,-10],[45+length,0],[27+length,10],[27+length,4],[27,4]])
  c.restore()
 }
}

function labelReplay(c){
 c.save();c.fillStyle='#11152a';c.fillRect(382,26,136,24)
 c.font='16px title';c.textAlign='center';c.fillStyle='white'
 c.fillText('SLOW MOTION',450,44);c.restore()
}
