const venues=[
 ['Neon District','#191936','#353366','#8d80da'],
 ['Frozen Fortress','#123853','#255776','#96eaff'],
 ['Inferno','#451522','#692031','#ff9460'],
 ['Miami Nights','#32104c','#692568','#ff87db'],
 ['Zero Gravity','#080d23','#182043','#8caffa'],
 ['Staffroom Showdown','#214138','#36574a','#ffdc94']
]
for(const [name] of venues)arena.add(new Option(name))
squad.onchange=()=>prepare(practice)
kit.value=localStorage.kit||(location.hash?'#bf86ff':'#baff39')
kit.oninput=()=>{localStorage.kit=kit.value;drawSetup(board,layout)}
const teamColor=i=>players[i]?.color||(i?purple:lime)
let matchStats,prior=[],lastReaction,hideToast
function resetStats(){matchStats=[0,1].map(()=>({shots:0,contacts:0,own:0,longest:0}))}
function countShot(shot){
 if(shot.timeout)return
 const stat=matchStats[state.turn],ball=state.pieces[shot.scorerBall]
 stat.shots++
 stat.passes=(stat.passes||0)+Number(!!shot.next.bonus)
 stat.fouls=(stat.fouls||0)+Number(!!shot.next.freeKick)
 stat.touches=(stat.touches||0)+(shot.touches?.[state.turn]||0)
 const rival=matchStats[1-state.turn]
 rival.touches=(rival.touches||0)+(shot.touches?.[1-state.turn]||0)
 if(shot.frames.some(f=>f.some((p,i)=>p.t===-1&&(p.x!==state.pieces[i].x||p.y!==state.pieces[i].y))))stat.contacts++
 if(shot.goal===state.turn)stat.longest=Math.max(stat.longest,Math.round(Math.hypot(ball.x-(shot.goal?40:860),ball.y-250)))
 else if(shot.goal>=0)stat.own++
}
function results(){
 const a=players[seat].name,b=players[1-seat]?.name
 const key=JSON.stringify(['rivalry',practice,a,b])
 const record=JSON.parse(localStorage[key]||'{}')
 if(won()>=0&&!record[room+'-'+round]){
  record[room+'-'+round]=[state.score[seat],state.score[1-seat]]
  localStorage[key]=JSON.stringify(record)
 }
 return Object.values(record)
}
function standings(){
 const type=players[0].series||'1',target=type==='cup'?5:Math.ceil(Number(type)/2)
 let wins=[0,0]
 for(const i of prior){
  if(wins.includes(target))wins=[0,0]
  wins[i]++
 }
 if(wins.includes(target))wins=[0,0]
 if(won()>=0)wins[won()]++
 const champion=wins.indexOf(target)
 const title=type==='cup'?'PD Day Cup · First to 5':type==='1'?'Single game':'Best of '+type
 const format=['Snooker','Survival'].includes(state.rules.mode)?state.rules.mode:state.rules.mode==='Penalties'?'Penalties · Kick '+(state.attempts+(won()<0?1:0)):(state.rules.mode||'Classic')+' · First to '+(state.rules.mode==='Elimination'?Math.min(state.rules.target,players[0].layout.length):state.rules.target||3)
 banner.textContent=[state.rules.minutes?state.rules.mode+' · '+state.rules.minutes+' min':state.rules.mode==='Golden Goal'?'Golden Goal':state.rules.mode==='Comeback'?'Comeback · First to 3':format,venues[players[0].arena||0][0],(players[0].layout?.length||5)+'-a-side',practice?difficulty.value:'Online',title,type==='1'?'':wins.join(' – ')].filter(Boolean).join('   /   ')
 if(won()>=0){
  results()
  if(!again.disabled&&type==='1'&&!practice&&again.textContent==='Rematch')again.textContent='Revenge match'
  if(type!=='1'){
   if(champion>=0)message.textContent='🏆 '+players[champion].name+' wins the '+(type==='cup'?'Cup!':'series!')
   if(!again.disabled)again.textContent=champion>=0?'New series':'Next match'
  }
 }
 reactions.hidden=practice||players.length<2
}
stats.onclick=()=>{
 const rows=results(),wins=rows.filter(([a,b])=>a>b).length
 inside.innerHTML='<h2>MATCH STATS</h2>'
 for(const [i,p] of players.entries()){
  const line=document.createElement('p'),s=matchStats[i]
  line.textContent=p.name+' · '+state.score[i]+' goals · '+s.shots+' shots · '+(s.passes||0)+' bonus passes · '+(s.fouls||0)+' fouls · '+Math.round(100*(s.touches||0)/Math.max(1,matchStats.reduce((n,t)=>n+(t.touches||0),0)))+'% possession by touches · '+Math.round(100*s.contacts/(s.shots||1))+'% ball contact · '+s.own+' own goals · Longest goal '+s.longest+' px'
  inside.append(line)
 }
 inside.insertAdjacentHTML('beforeend','<small>YOUR RIVALRY · THIS BROWSER</small><p>'+wins+' wins · '+(rows.length-wins)+' losses · Goals '+[0,1].map(i=>rows.reduce((sum,r)=>sum+r[i],0)).join(' – ')+'</p>')
 modal.showModal()
}
function notifyReaction(r){
 if(!r||lastReaction===r.id)return
 lastReaction=r.id
 toast.textContent=players[r.seat].name+'   '+r.text;toast.hidden=false
 clearTimeout(hideToast);hideToast=setTimeout(()=>toast.hidden=true,3000)
}
for(const text of ['😂','🥶','🤫','Nice shot!','Lucky!','GG']){
 const b=document.createElement('button');b.textContent=text
 b.onclick=async()=>{
  b.disabled=true
  try{
   const response=await fetch(endpoint,{method:'POST',headers:{apikey:apiKey,'Content-Type':'application/json'},body:JSON.stringify({room,ticket,action:'react',data:{text}})})
   notifyReaction((await response.json()).reaction)
  }finally{b.disabled=false}
 }
 reactions.append(b)
}
function celebrate(){
 const box=document.createElement('div');box.id='goalFx';box.textContent='GOAL!'
 for(let i=0;i<44;i++){
  const bit=document.createElement('div')
  bit.style.background=teamColor(i%2);box.append(bit)
  bit.animate([{transform:'translate(0,0)'},{transform:'translate('+(Math.random()*80-40)+'vw,'+(Math.random()*76-38)+'vh) rotate(540deg)',opacity:0}],1100)
 }
 (document.fullscreenElement||document.body).append(box);setTimeout(()=>box.remove(),1050)
 ;[220,330,440,660,880,990].forEach((f,i)=>tone(f,.65,i*.1))
}
const notes=document.createElement('dialog')
notes.id='notes'
notes.innerHTML='<h1>Professional learning</h1><p>Reflection notes　 /　 '+new Date().toLocaleDateString()+'</p><textarea placeholder="Key takeaways and next steps"></textarea>'
document.body.append(notes)
let savedTitle
notes.oncancel=e=>e.preventDefault()
document.addEventListener('keydown',e=>{
 if(e.key!=='Escape'||e.repeat)return
 e.preventDefault()
 if(notes.open){notes.close();document.title=savedTitle;return}
 savedTitle=document.title;document.title='Professional learning'
 if(localStorage.escapeView==='Spreadsheet'){
  if(!notes.querySelector('table')){
   const table=document.createElement('table')
   table.contentEditable=true;table.style.cssText='width:100%;border-collapse:collapse;color:#303642'
   const values=['Workshop','Focus','Action','Owner','Due date','Review']
   for(let i=0;i<17;i++){
    const row=table.insertRow()
    for(let j=0;j<6;j++){
     const cell=row.insertCell();cell.style.cssText='padding:8px;border:1px solid #b5bec9'
     cell.textContent=i===0?values[j]:j===0?'Session '+i:''
    }
   }
   notes.append(table)
  }
 }
 notes.querySelector('textarea').hidden=localStorage.escapeView==='Spreadsheet'
 if(notes.querySelector('table'))notes.querySelector('table').hidden=!notes.querySelector('textarea').hidden
 notes.showModal()
})
badge.value=localStorage.badge||''
badge.oninput=()=>{localStorage.badge=badge.value;drawSetup(board,layout)}
arena.onchange=()=>drawSetup(board,layout)
