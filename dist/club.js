let moves=[],watching=false
const matchLog=()=>JSON.parse(localStorage.recessLibrary||'[]')
function archiveMatch(){
 const list=matchLog(),id=room+'-'+round
 if(list.some(m=>m.id===id))return
 const entry={id,players,round,seat,score:state.score,stats:matchStats,moves,practice,date:Date.now()}
 try{localStorage.recessLibrary=JSON.stringify([entry,...list].slice(0,100))}
 catch{message.textContent+=' · Storage full, replay unsaved'}
}
function readRules(){
 return {mode:variant.value,target:+targetGoals.value,keepers:keepers.selectedIndex===0,width:+mouth.value,
  power:+strength.value,friction:+surface.value,guide:+guideLength.value}
}
customRules.onclick=()=>ruleBox.showModal()
saveRules.onclick=()=>ruleBox.close()
variant.onchange=()=>{
 const pens=variant.value==='Penalties'
 keepers.disabled=targetGoals.disabled=pens
 if(pens)keepers.selectedIndex=0
 presets.hidden=pens
 setup.querySelector("h2").textContent=pens?"PENALTY SHOOTOUT":"CHOOSE YOUR FORMATION"
 setup.querySelector('p').textContent=pens?'Five kicks each against an active keeper. Tied after five? Sudden death.':variant.value==='Elimination'?'Lose one disc per goal conceded. An empty squad loses.':variant.value==='Chaos'?'Two balls in play. Score with either one.':'Drag any disc to customise your starting positions.'
}
function chooseMode(name){
 variant.value=name
 for(const b of modeCards.children)b.setAttribute('aria-pressed',b.dataset.variant===name)
 variant.onchange()
}
for(const b of modeCards.children)b.onclick=()=>chooseMode(b.dataset.variant)
chooseMode(Array.from(variant.options).find(o=>location.hash.split('/').includes(o.value))?.value||'Classic')
locker.onclick=openStudio
function openPanel(title){
 inside.replaceChildren()
 const heading=document.createElement('h2');heading.textContent=title;inside.append(heading)
 modal.showModal()
}
records.onclick=()=>{
 openPanel('RIVALRIES')
 let count=0
 for(const key of Object.keys(localStorage)){
  if(!key.startsWith('["rivalry",'))continue
  const [,cpu,a,b]=JSON.parse(key),games=Object.values(JSON.parse(localStorage[key]))
  if(!games.length)continue
  count++
  const wins=games.filter(([x,y])=>x>y).length
  let streak=0,margin=-Infinity
  for(const [x,y] of games){streak=x>y?Math.max(0,streak)+1:Math.min(0,streak)-1;margin=Math.max(margin,x-y)}
  const row=document.createElement('section')
  row.className='record'
  const title=document.createElement('strong')
  title.textContent=a+'  '+wins+' – '+(games.length-wins)+'  '+b
  const summary=document.createElement('p')
  summary.textContent=(cpu?'Practice':'Online')+' · Goals '+[0,1].map(i=>games.reduce((n,r)=>n+r[i],0)).join(' – ')+' · '+Math.abs(streak)+(streak>0?streak===1?' win':' wins':streak===-1?' loss':' losses')+' in a row'+(margin>0?' · Best win by '+margin:'')
  row.append(title,summary);inside.append(row)
 }
 inside.insertAdjacentHTML('beforeend','<p>'+(count?'':'Finish a match to start your record. ')+'Records stay in this browser. Use the same team names each time.</p>')
}
library.onclick=()=>{
 openPanel('MATCH REPLAYS')
 inside.insertAdjacentHTML('beforeend','<p>Your last 100 completed games on this browser. Select one to watch.</p>')
 for(const item of matchLog()){
  const button=document.createElement('button')
  button.className='record'
  button.textContent='▶  '+item.players[0].name+'  '+item.score.join(' – ')+'  '+item.players[1].name+'  ·  '+(item.players[0].rules?.mode||'Classic')+'  ·  '+new Date(item.date).toLocaleDateString()
  button.onclick=()=>watch(item)
  inside.append(button)
 }
}
function watch(item){
 modal.close();watching=true
 lobby.hidden=true;game.hidden=false
 const original=players,old=state
 players=item.players
 const controls=document.querySelector('.controls'),oldTools=tools.hidden
 controls.hidden=tools.hidden=true
 const panel=document.createElement('div')
 panel.innerHTML='<button id=returnHome>← Replays</button> <button id=pauseFilm>Pause</button> <button id=nextShot>Next shot →</button>'
 game.append(panel)
 let cursor=0,shot,elapsed=0,last=0,paused=false,raf
 function start(){
  state=kickoff(item.round%2,[0,0],players.map(p=>p.layout),players[0].rules||{})
  cursor=0;load()
 }
 function load(){
  elapsed=0
  shot=cursor<item.moves.length?shoot(state,item.moves[cursor]):null
  $('score').textContent=players[0].name+'  '+state.score.join(' – ')+'  '+players[1].name
  banner.textContent=shot?'REPLAY   /   Shot '+(cursor+1)+' of '+item.moves.length:'FULL TIME'
  if(!shot){paused=true;pauseFilm.textContent='Watch again'}
 }
 function advance(){if(shot){state=shot.next;cursor++;load()}}
 function frame(now){
  if(!paused&&!notes.open)elapsed+=Math.min(now-last,80)
  last=now;discTime=now/1000
  if(shot&&elapsed*.32>shot.frames.length+60)advance()
  const i=shot?Math.min(shot.frames.length-1,Math.floor(elapsed*.32)):0
  draw(shot?shot.frames[i]:state.pieces,ids(),-1,null,null,shot?.frames[Math.max(0,i-9)])
  raf=requestAnimationFrame(frame)
 }
 pauseFilm.onclick=()=>{if(!shot)start();paused=!paused;pauseFilm.textContent=paused?'Play':'Pause'}
 nextShot.onclick=advance
 returnHome.onclick=()=>{
  cancelAnimationFrame(raf);panel.remove();controls.hidden=false;tools.hidden=oldTools
  game.hidden=true;lobby.hidden=false;players=original;state=old;watching=false;library.click()
 }
 start();raf=requestAnimationFrame(frame)
}
let speechTimer
function comment(shot){
 const own=shot.goal>=0&&shot.goal!==state.turn
 const lines=own?['An outstanding contribution to the other team.','A bold approach to collaboration.']:
 shot.goal>=0?['Learning objective achieved!','Straight into the meeting minutes.','That deserves a certificate.']:
 state.rules.mode==='Penalties'?['That one needs a follow-up session.']:
 shot.hits.length===0?['The ball has declined the invitation.','That could have been an email.']:
 shot.hits.length>=5?['A very productive group discussion.']:[]
 if(!lines.length)return
 toast.textContent=lines[index%lines.length];toast.hidden=false
 clearTimeout(speechTimer);speechTimer=setTimeout(()=>toast.hidden=true,1750)
}
function ripple(shot){
 return new Promise(resolve=>{
  const start=performance.now()
  function frame(t){
   const f=Math.min(1,(t-start)/360)
   draw(shot.frames.at(-1),ids(),-1,null,null,null,(shot.goal?1:-1)*16*Math.abs(Math.sin(f*7))*(1-f))
   if(f<1)requestAnimationFrame(frame);else resolve()
  }
  requestAnimationFrame(frame)
 })
}
