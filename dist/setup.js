const smallTeams=[
 ['1-2-2','Balanced',[[87,250],[218,124],[218,376],[346,192],[346,308]]],
 ['1-3-1','Defensive',[[87,250],[185,100],[185,250],[185,400],[355,250]]],
 ['1-1-3','Attacking',[[87,250],[200,250],[350,100],[350,250],[350,400]]],
 ['2-2-1','Counter',[[100,165],[100,335],[245,120],[245,380],[365,250]]],
 ['1-1-2-1','Diamond',[[87,250],[175,250],[255,120],[255,380],[370,250]]],
 ['Custom','Free drag',JSON.parse(localStorage.custom||'null')]
]
const bigTeams=['4-4-2','5-4-1','4-3-3','3-5-2','4-1-2-1-2'].map((label,i)=>{
 const points=[[82,250]],rows=label.split('-').map(Number)
 rows.forEach((count,j)=>{
  for(let k=1;k<=count;k++)points.push([145+Math.round(j*235/(rows.length-1)),Math.round(35+430*k/(count+1))])
 })
 return [label,smallTeams[i][1],points]
})
bigTeams.push(['Custom','Free drag',JSON.parse(localStorage.custom11||'null')])
let formations=smallTeams
let layout=formations[0][2],practice=false,drag=-1
function drawSetup(canvas,points){
 const c=canvas.getContext('2d'),scale=canvas.width/450
 c.setTransform(scale,0,0,scale,0,0)
 const team=kit.value
 if(canvas===board&&variant.value==="Penalties")points=[[65,250],[340,250]]
 c.fillStyle=venues[arena.selectedIndex][1];c.fillRect(0,0,450,500)
 if(invite){c.translate(450,0);c.scale(-1,1)}
 c.strokeStyle='#7775a6';c.lineWidth=canvas===board?3:6
 c.strokeRect(40,24,409,452);c.strokeRect(40,120,127,260)
 circle(c,450,250,79,c.strokeStyle,c.lineWidth)
 path(c,team,[[40,250-goalHalf],[40,250+goalHalf]],10)
 for(const [x,y] of points){
  if(canvas===board)disc(c,x,y,points.length===11?17:24,skin,1,0,team,badge.value.toUpperCase())
  else circle(c,x,y,points.length===11?17:24,team)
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
 wallEdit.hidden=!!invite||arena.selectedIndex!==0
 matchRules.hidden=!!invite
 difficulty.parentElement.hidden=!practice
 for(const el of [squad,arena,series])el.parentElement.hidden=!!invite
 if(invite)squad.value=location.hash.endsWith('/11')?'11':'5'
 formations=squad.value==='11'?bigTeams:smallTeams
 presets.replaceChildren()
 formations.forEach(([label,style],i)=>{
  const b=document.createElement('button')
  b.innerHTML='<canvas width=180 height=200></canvas>'+label+'<small>'+style+'</small>'
  b.onclick=()=>selectFormation(i)
  presets.append(b)
 })
 selectFormation(0)
 variant.onchange()
}
function position(e){
 const r=board.getBoundingClientRect(),x=(e.clientX-r.left)*450/r.width
 return [Math.round(invite?450-x:x),Math.round((e.clientY-r.top)*500/r.height)]
}
board.onpointerdown=e=>{
 if(variant.value==="Penalties")return
 const [x,y]=position(e)
 drag=layout.findIndex(([a,b])=>Math.hypot(a-x,b-y)<30)
 if(drag>=0)board.setPointerCapture(e.pointerId)
}
board.onpointermove=e=>{
 if(drag<0)return
 const [x,y]=position(e)
 if(x<64||x>410||y<48||y>452||layout.some(([a,b],i)=>i!==drag&&Math.hypot(a-x,b-y)<(layout.length===11?35:49)))return
 formations[5][2]=layout.map((p,i)=>i===drag?[x,y]:p)
 selectFormation(5)
}
board.onlostpointercapture=()=>{drag=-1;localStorage[layout.length===11?'custom11':'custom']=JSON.stringify(formations[5][2])}

// Compare direct shots and glancing contacts using the match physics.
function computerMove(state){
 const balls=state.pieces.filter(p=>p.t===(['Snooker','Survival'].includes(state.rules.mode)&&state.pieces.some(p=>p.t===0)?0:-1))
 let best=-Infinity,move
 const count=state.layouts[0].length,level=difficulty.selectedIndex
 const offsets=[[0],[-20,0,20],[-25,-12,0,12,25],[-29,-21,-14,-7,0,7,14,21,29]][level]
 if(state.rules.mode==='Penalties'&&level>0)offsets.push(-10,10)
 for(const ball of balls)for(let i=count+1;i<=count*2;i++){
  if(state.pieces[i].t!==1)continue
  const p=state.pieces[i],dx=ball.x-p.x,dy=ball.y-p.y
  for(const offset of offsets){
   const angle=Math.atan2(dy,dx)+Math.asin(offset/Math.max(30,Math.hypot(dx,dy)))+(Math.random()-.5)*[.38,.09,.025,0][level]
   const power=[88,110,122,145][level]+Math.random()*20
   const candidate=[i,Math.cos(angle)*power,Math.sin(angle)*power]
   const {next,goal}=shoot(state,candidate)
   const [target]=next.pieces
   const value=['Snooker','Survival'].includes(state.rules.mode)&&goal<0?
    (next.score[1]-next.score[0])*1000-Math.hypot(next.pieces[i].x-450,next.pieces[i].y-250):goal===1?2000:goal===0?-2000:
    -Math.hypot(target.x-40,target.y-250)-.1*Math.hypot(next.pieces[i].x-target.x,next.pieces[i].y-target.y)+Math.random()*[200,90,40,0][level]
   if(value>best){best=value;move=candidate}
  }
 }
 return move
}
