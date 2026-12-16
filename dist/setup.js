const formations=[
 ['1-2-2','Balanced',[[87,250],[218,124],[218,376],[346,192],[346,308]]],
 ['1-3-1','Defensive',[[87,250],[185,100],[185,250],[185,400],[355,250]]],
 ['1-1-3','Attacking',[[87,250],[200,250],[350,100],[350,250],[350,400]]],
 ['2-2-1','Counter',[[100,165],[100,335],[245,120],[245,380],[365,250]]],
 ['1-1-2-1','Diamond',[[87,250],[175,250],[255,120],[255,380],[370,250]]],
 ['Custom','Free drag',JSON.parse(localStorage.custom||'null')]
]
let layout=formations[0][2],practice=false,drag=-1
function drawSetup(canvas,points){
 const c=canvas.getContext('2d'),scale=canvas.width/450
 c.setTransform(scale,0,0,scale,0,0)
 const team=invite?purple:lime
 c.fillStyle='#191936';c.fillRect(0,0,450,500)
 if(invite){c.translate(450,0);c.scale(-1,1)}
 c.strokeStyle='#7775a6';c.lineWidth=canvas===board?3:6
 c.strokeRect(40,24,409,452);c.strokeRect(40,120,127,260)
 circle(c,450,250,79,c.strokeStyle,c.lineWidth)
 path(c,team,[[40,172],[40,328]],10)
 for(const [x,y] of points){
  if(canvas===board)disc(c,x,y,24,skin,1,0,team)
  else circle(c,x,y,24,team)
 }
}
function selectFormation(i){
 layout=formations[i][2]||layout
 if(i===5)formations[i][2]=layout
 drawSetup(board,layout)
 Array.from(presets.children).forEach((b,j)=>{
  b.setAttribute('aria-pressed',i===j)
  drawSetup(b.firstChild,formations[j][2]||layout)
 })
}
function prepare(vsCPU){
 practice=vsCPU
 lobby.hidden=true;setup.hidden=false
 setup.style.setProperty('--team',invite?purple:lime)
 mode.textContent=practice?'VS COMPUTER':invite?'GUEST · ATTACK LEFT':'HOST · READY TO CREATE INVITE'
 presets.replaceChildren()
 formations.forEach(([label,style],i)=>{
  const b=document.createElement('button')
  b.innerHTML='<canvas width=180 height=200></canvas>'+label+'<small>'+style+'</small>'
  b.onclick=()=>selectFormation(i)
  presets.append(b)
 })
 selectFormation(0)
}
function position(e){
 const r=board.getBoundingClientRect(),x=(e.clientX-r.left)*450/r.width
 return [Math.round(invite?450-x:x),Math.round((e.clientY-r.top)*500/r.height)]
}
board.onpointerdown=e=>{
 const [x,y]=position(e)
 drag=layout.findIndex(([a,b])=>Math.hypot(a-x,b-y)<30)
 if(drag>=0)board.setPointerCapture(e.pointerId)
}
board.onpointermove=e=>{
 if(drag<0)return
 const [x,y]=position(e)
 if(x<64||x>410||y<48||y>452||layout.some(([a,b],i)=>i!==drag&&Math.hypot(a-x,b-y)<49))return
 formations[5][2]=layout.map((p,i)=>i===drag?[x,y]:p)
 selectFormation(5)
}
board.onlostpointercapture=()=>{drag=-1;localStorage.custom=JSON.stringify(formations[5][2])}

// Compare direct shots and glancing contacts using the match physics.
function computerMove(state){
 const ball=state.pieces[0]
 let best=-Infinity,move
 for(let i=6;i<=10;i++){
  const p=state.pieces[i],dx=ball.x-p.x,dy=ball.y-p.y
  for(const offset of [-28,-14,0,14,28]){
   const angle=Math.atan2(dy,dx)+Math.asin(offset/Math.max(37,Math.hypot(dx,dy)))
   const power=100+Math.random()*45
   const candidate=[i,Math.cos(angle)*power,Math.sin(angle)*power]
   const {next,goal}=shoot(state,candidate)
   const [target]=next.pieces
   const value=goal===1?2000:goal===0?-2000:
    -Math.hypot(target.x-40,target.y-250)-.1*Math.hypot(next.pieces[i].x-target.x,next.pieces[i].y-target.y)+Math.random()*65
   if(value>best){best=value;move=candidate}
  }
 }
 return move
}
