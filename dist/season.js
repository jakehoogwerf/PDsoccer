// Version 4 shared match controls
let picking=false,clockData={},shapes={},baseShape,crest=localStorage.crest||''
const selectedPicks=()=>players[0]?.rules?.picks||[]
const modeNotes={
 Survival:'Knock every rival disc over the edge. Avoid going out yourself.',
 Snooker:'Pocket all rival discs in the six pockets, then score with the white ball.',
 Crossbar:'Hit the highlighted section of the far goal line. The target shrinks with each hit.',
 Classic:'First to the target wins. Customise the rules before kickoff.',
 Chaos:'Two balls. Score with either one.',
 Elimination:'Concede and lose a disc. Last team standing wins.',
 Penalties:'Five kicks each, then sudden death.',
 Draft:'Alternate picks from the same pool. Compare power, mass and curve. Picks fill your formation in order, starting at the back.',
 'Power-ups':'Hit the glowing pickup with your shooter or the ball to charge your next shot.',
 Mystery:'A new rule takes effect after every goal.',
 'Golden Goal':'The first goal wins. Goals widen every two turns.',
 'Bank Shots':'The ball must hit a wall before a goal counts.',
 Comeback:'Host starts two goals down. First to three wins.'
}
allModes.onclick=()=>{
 openPanel('GAME MODES')
 for(const [name,desc] of Object.entries(modeNotes)){
  const b=document.createElement('button')
  b.className='record'
  b.innerHTML='<strong>'+name+'</strong><br>'+desc
  b.onclick=()=>{chooseMode(name);allModes.lastChild.textContent=Array.from(modeCards.children).some(btn=>btn.dataset.variant===name)?'All modes':name;hint.textContent=desc;modal.close()}
  inside.append(b)
 }
}
for(const b of modeCards.querySelectorAll('[data-variant]'))b.addEventListener('click',()=>{hint.textContent=modeNotes[variant.value];allModes.lastChild.textContent='All modes'})
function draftView(){
 const picks=selectedPicks(),n=players[0].layout.length
 const can=picks.length%2===seat
 const key=picks.join(',')+'-'+round
 if(draftPanel.dataset.key===key)return
 draftPanel.dataset.key=key
 draftPanel.innerHTML='<small>LIVE DRAFT　 /　 '+picks.length+' OF '+n*2+'</small><h2>'+(can?'YOUR PICK':'OPPONENT PICKING…')+'</h2><p>Pick in formation order, starting at the back. P = power · M = mass · C = curve</p>'
 for(let i=0;i<2;i++){
  const row=document.createElement('div')
  row.textContent=players[i].name+' · '+(picks.filter((_,k)=>k%2===i).map(j=>card(j).name).join(' / ')||'No picks yet')
  row.style.color=teamColor(i);draftPanel.append(row)
 }
 const grid=document.createElement('div');grid.className='pool'
 for(let i=0;i<n*2+4;i++){
  if(picks.includes(i))continue
  const b=document.createElement('button'),a=card(i)
  b.disabled=!can
  b.innerHTML='<strong>'+a.name+'</strong><br>P '+a.power+' · M '+a.mass+' · C '+Math.round(a.curve)
  b.onclick=()=>{grid.querySelectorAll('button').forEach(x=>x.disabled=true);draftPanel.dataset.key='';submit('pick',{pick:i,round})}
  grid.append(b)
 }
 draftPanel.append(grid)
}
function shapeFor(s,change){
 if(!change||s.conceded!==change[0])return s
 const [t,k]=change,layouts=s.layouts.slice()
 layouts[t]=(layouts[0].length===11?bigTeams:smallTeams)[k][2]
 return {...s,layouts,pieces:kickoff(s.turn,s.score,layouts,s.rules,s.attempts).pieces}
}
tactic.onchange=()=>{if(tactic.value!=='')submit('shape',{preset:+tactic.value,index,round})}
let waitingDive=false,diveChoice=0
function configure(result){
 const rules=players[0].rules||{}
 waitingDive=!!rules.dive&&!result.defended
 diveChoice=result.dive||0
 if(rules.mode==='Draft')rules.picks=result.picks||[]
 picking=players.length===2&&rules.mode==='Draft'&&rules.picks.length<players[0].layout.length*2
 draftPanel.hidden=!picking
 for(const el of [pitch,$('score'),tools,playbar,banner,matchInfo])el.hidden=picking
 if(picking)draftView()
 shapes=result.shapes||{}
 clockData={start:Date.parse(result.started),last:Date.parse(result.last),offset:Date.parse(result.now)-Date.now()}
}
for(const b of divePanel.children)b.onclick=()=>submit('dive',{round,index,choice:+b.dataset.dive})
function updateControls(){
 const r=state.rules,complete=won()>=0
 if(complete)clocks.textContent=""
 divePanel.hidden=complete||!r.dive||state.turn===seat||!waitingDive||players.length<2
 if(waitingDive&&!complete&&players.length===2)message.textContent=state.turn===seat?'Waiting for keeper…':'Choose your dive'

 curveBox.hidden=!r.spin||complete
 prizes.hidden=!complete
 taunt.hidden=practice||players.length!==2
 tactic.hidden=complete||!r.tactics||state.conceded!==seat||r.mode==='Penalties'
 if(!tactic.hidden){
  const teams=state.layouts[0].length===11?bigTeams:smallTeams
  if(tactic.options.length===1)teams.slice(0,5).forEach(([name],i)=>tactic.add(new Option(name,i)))
  if(document.activeElement!==tactic)tactic.value=shapes[index]?.[1]??''
 }
 const buff=state.buffs?.[seat]
 matchInfo.textContent=state.freeKick?'Free kick · 25% power bonus':state.bonus?'Pass completed · Extra turn':twist(state)||(
  r.mode==='Power-ups'?'Pickup · '+pickup(state).name+'   /   Your effect · '+(buff||'None'):
  r.mode==='Draft'?selectedPicks().filter((_,i)=>i%2===seat).map(i=>card(i).name).join(' · '):
  ['Survival','Snooker','Crossbar'].includes(r.mode)?modeNotes[r.mode]:r.mode==='Bank Shots'?'Bank the ball off a wall to score':r.hardcore?'Hardcore · No aiming aids':'')
 if(picking)message.textContent='Draft in progress'
}
function checkTime(){
 if(!players.length||game.hidden||picking||watching||players.length<2||!clockData.start||won()>=0){clocks.textContent='';return}
 const r=state.rules,now=Date.now()+clockData.offset
 const left=Math.ceil((clockData.start+r.minutes*60000-now)/1000)
 const turnLeft=Math.min(r.clock,Math.ceil((clockData.last+r.clock*1000+(index?4000:0)-now)/1000))
 const lines=[]
 if(r.minutes)lines.push(left>0?Math.floor(left/60)+':'+String(left%60).padStart(2,'0'):'Golden goal')
 if(r.clock)lines.push('Turn '+Math.max(0,turnLeft)+'s')
 clocks.textContent=lines.join('  /  ')
 if(busy||moving)return
 if(r.minutes&&left<=0){
  state.expired=true
  if(won()>=0){aim=null;display(0);archiveMatch();return}
 }
 if(r.clock&&turnLeft<=0){aim=null;sync('timeout',{round,index})}
}
setInterval(checkTime,250)
full.onclick=async()=>{
 if(document.fullscreenElement)await document.exitFullscreen()
 else try{await game.requestFullscreen()}catch{game.classList.toggle('expanded')}
}
document.addEventListener('fullscreenchange',()=>full.textContent=document.fullscreenElement?'Exit fullscreen':'⛶ Fullscreen')
taunt.onclick=()=>{
 const text=localStorage.taunt||'Back to the staffroom!'
 fetch(endpoint,{method:'POST',headers:{apikey:apiKey,'Content-Type':'application/json'},body:JSON.stringify({room,ticket,action:'react',data:{text}})}).then(r=>r.json()).then(r=>notifyReaction(r.reaction))
}

const images=new Map()
function drawCrest(c,x,y,r,src){
 if(!src)return
 if(!images.has(src)){
  const img=new Image()
  img.src=src
  images.set(src,img)
 }
 const img=images.get(src)
 if(!img.naturalWidth)return
 c.save();c.beginPath();c.arc(x,y,r*.7,0,7);c.clip()
 c.drawImage(img,x-r*.72,y-r*.72,r*1.44,r*1.44);c.restore()
}
const flags={France:['#153e90','white','#ed3038'],Italy:['#009246','white','#ce2b37'],Belgium:['black','#ffe936','#ef3340'],Ireland:['#169b62','white','#ff883e'],Germany:['black','#dd0000','#ffce00'],Netherlands:['#ae1c28','white','#21468b'],Argentina:['#74acdf','white','#74acdf'],Ukraine:['#0057b7','#ffd700'],Poland:['white','#dc143c'],Spain:['#aa151b','#f1bf00','#f1bf00','#aa151b'],Japan:['white'],England:['white']}
prefs.onclick=()=>{
 openPanel('SETTINGS')
 inside.insertAdjacentHTML('beforeend',`<div id=options4>
 <label>Badge or flag<select id=flagList><option>Choose flag</option></select></label>
 <label>Upload badge<input type=file id=upload accept="image/png,image/jpeg,image/webp"></label>
 <canvas id=crestPreview width=96 height=96></canvas><button id=clearBadge>Remove badge</button>
 <label>Goal commentary<input id=personalLine maxlength=90 placeholder="That deserves a coffee!"></label>
 <label>Quick taunt<input id=personalTaunt maxlength=24 placeholder="Back to the staffroom!"></label>
 <label><input id=depthFx type=checkbox> 3D stadium</label>
 <label><input id=speech type=checkbox> Commentary</label>
 <label>Wheel choices, comma separated<input id=chores maxlength=160></label>
 <label>Weather<select id=weather><option>Clear<option>Rain<option>Snow</select></label>
 <label>Ball<select id=ballStyle><option>Classic<option>Gold<option>Ice<option>Neon</select></label>
 <label>Stadium banner<input id=adText maxlength=38 placeholder="Your team slogan"></label>
 <label>Escape screen<select id=escapeView><option>Notes<option>Spreadsheet</select></label>
 <label>Meeting ends<input id=meeting type=time></label>
 </div><p>Team badges are shared with your opponent when you join. Settings save on this browser. Host controls are in Match rules.</p>
 <button id=savePrefs>Save settings</button> <button id=wheelOpen>Wheel & awards</button> <button id=bingoOpen>PD Bingo</button> <button id=cupOpen>Bracket</button>`)
 for(const name of Object.keys(flags))flagList.add(new Option(name))
 const cv=crestPreview,c=cv.getContext('2d')
 let selected=crest
 if(crest){const img=new Image();img.onload=()=>c.drawImage(img,0,0,96,96);img.src=crest}
 function encode(){selected=cv.toDataURL('image/jpeg',.78)}
 flagList.onchange=()=>{
  const name=flagList.value,colors=flags[name]
  if(!colors)return
  const vertical=flagList.selectedIndex<=4
  colors.forEach((color,i)=>{
   c.fillStyle=color
   const w=96/colors.length
   if(vertical)c.fillRect(w*i,0,w,96);else c.fillRect(0,w*i,96,w)
  })
  if(name==='Japan')circle(c,48,48,24,'#bc002d')
  if(name==='Argentina')circle(c,48,48,9,'#f6b40e')
  if(name==='England'){c.fillStyle='#ce1124';c.fillRect(40,0,16,96);c.fillRect(0,40,96,16)}
  encode()
 }
 upload.onchange=async()=>{
  const file=upload.files[0]
  if(!file)return
  const button=savePrefs;button.disabled=true
  try{
   const img=await createImageBitmap(file)
   c.fillStyle='#101129';c.fillRect(0,0,96,96)
   const size=Math.min(img.width,img.height)
   c.drawImage(img,(img.width-size)/2,(img.height-size)/2,size,size,0,0,96,96)
   img.close();encode()
  }catch{alert('Choose a valid PNG, JPEG or WebP image.')}finally{button.disabled=false}
 }
 clearBadge.onclick=()=>{selected='';c.clearRect(0,0,96,96);flagList.selectedIndex=0}
 depthFx.checked=localStorage.flat!=='yes';speech.checked=localStorage.quiet!=='yes'
 personalLine.value=localStorage.commentary||'';personalTaunt.value=localStorage.taunt||''
 chores.value=localStorage.tasks||'Coffee run,Bring snacks,Choose the next arena,Refill water bottles'
 weather.value=localStorage.weather||'Clear'
 ballStyle.value=localStorage.ballStyle||'Classic'
 adText.value=localStorage.adText||''
 escapeView.value=localStorage.escapeView||'Notes'
 meeting.value=localStorage.endTime||''
 savePrefs.onclick=()=>{
  localStorage.crest=crest=selected
  localStorage.commentary=personalLine.value;localStorage.taunt=personalTaunt.value
  localStorage.flat=depthFx.checked?'no':'yes';localStorage.quiet=speech.checked?'no':'yes'
  localStorage.weather=weather.value;localStorage.ballStyle=ballStyle.value;localStorage.adText=adText.value
  localStorage.escapeView=escapeView.value
  localStorage.tasks=chores.value;localStorage.endTime=meeting.value
  modal.close()
 }
 wheelOpen.onclick=awards
 bingoOpen.onclick=bingo;cupOpen.onclick=brackets
}
function bingo(){
 openPanel('PD BINGO')
 const grid=document.createElement('div');grid.className='pool';inside.append(grid)
 for(const text of ['Moving forward','Best practice','Student voice','Data driven','Touch base','Action plan','Growth mindset','Engagement','Scaffolding','Collaboration','Quick break','Any questions?']){
  const b=document.createElement('button');b.textContent=text
  b.onclick=()=>{b.classList.toggle('checked');if(grid.querySelectorAll('.checked').length===12)b.textContent='BINGO!'}
  grid.append(b)
 }
}
setInterval(()=>{
 if(!localStorage.endTime)return
 const date=new Date(),[h,m]=localStorage.endTime.split(':')
 date.setHours(+h,+m,0,0)
 document.querySelector('footer span').textContent=Math.max(0,Math.ceil((date-Date.now())/60000))+' MIN UNTIL FREEDOM'
},1000)
function awards(){
 openPanel('PD DAY AWARDS')
 const totals=new Map()
 for(const item of matchLog())item.players.forEach((p,i)=>{
  const t=totals.get(p.name)||{goals:0,own:0,range:0,misses:0}
  t.goals+=item.score[i];t.own+=item.stats[i].own;t.range=Math.max(t.range,item.stats[i].longest)
  t.misses+=item.stats[i].shots-item.stats[i].contacts;totals.set(p.name,t)
 })
 for(const [field,title] of Object.entries({goals:'Golden boot',range:'Longest goal (px)',own:'Most own goals',misses:'Most missed contacts'})){
  const top=[...totals].sort((a,b)=>b[1][field]-a[1][field])[0]
  if(!top||!top[1][field])continue
  const row=document.createElement('div');row.textContent='🏆 '+title+' · '+top[0]+' ('+top[1][field]+')';inside.append(row)
 }
 inside.insertAdjacentHTML('beforeend','<p>Based on saved matches. Spin for the losing player.</p><canvas id=wheel width=360 height=360></canvas><button id=spinWheel>Spin wheel</button><p id=taskResult></p>')
 const options=(localStorage.tasks||'Coffee run,Bring snacks,Pick next arena,Refill water bottles').split(',').map(t=>t.trim()).filter(Boolean).slice(0,10)
 if(!options.length)options.push('Coffee run')
 const c=wheel.getContext('2d'),step=2*Math.PI/options.length
 c.translate(180,180)
 options.forEach((label,i)=>{
  c.save();c.rotate(i*step);c.beginPath();c.moveTo(0,0);c.arc(0,0,170,-step/2,step/2)
  c.fillStyle='hsl('+i*360/options.length+' 80% 74%)';c.fill()
  c.fillStyle='#14142a';c.font='16px body';c.fillText(label,30,5,127);c.restore()
 })
 spinWheel.onclick=()=>{
  const i=Math.floor(Math.random()*options.length)
  const button=spinWheel,result=taskResult
  button.disabled=true;result.textContent='Spinning…'
  wheel.animate([{transform:'rotate(0)'},{transform:'rotate('+(10*Math.PI-i*step)+'rad)'}],{duration:2600,easing:'ease-out',fill:'forwards'}).onfinish=()=>{
   result.textContent=options[i];button.disabled=false
  }
 }
}
prizes.onclick=awards

// The recovery code is a private capability. Never include it in a room URL.
let recordKey=localStorage.recordKey||(localStorage.recordKey=crypto.randomUUID())
async function cloud(entry=null,key=recordKey){
 const r=await fetch(endpoint.replace(/recess_play$/,'recess_record'),{method:'POST',headers:{apikey:apiKey,'Content-Type':'application/json'},body:JSON.stringify({owner_token:key,entry})})
 if(!r.ok)throw Error('Cloud records unavailable')
 return r.json()
}
async function saveCloud(e){
 if(e.practice)return
 const entry={id:e.id,teams:e.players.map(p=>p.name),score:e.score,seat:e.seat,date:e.date}
 localStorage['pending:'+e.id]=JSON.stringify(entry)
 try{await cloud(entry);localStorage.removeItem('pending:'+e.id)}catch{}
}
async function cloudPanel(){
 inside.insertAdjacentHTML('afterbegin','<section id=cloudBox><h2>CLOUD RIVALRIES</h2><p id=cloudText>Loading online results…</p><button id=getKey>Copy private recovery code</button> <button id=restoreKey>Restore</button><p>Keep this code private. Anyone with it can access these records.</p></section>')
 const output=cloudText
 getKey.onclick=async()=>{try{await navigator.clipboard.writeText(recordKey);getKey.textContent='Copied'}catch{prompt('Private recovery code',recordKey)}}
 restoreKey.onclick=async()=>{
  const k=prompt('Enter your private recovery code')
  if(!k)return
  try{
   if(!(await cloud(null,k)).length)throw Error()
   if(confirm('Switch to this record? Save your current recovery code first.')){
    recordKey=localStorage.recordKey=k;records.click()
   }
  }catch{output.textContent='No matching cloud record found.'}
 }
 try{
  for(const key of Object.keys(localStorage).filter(k=>k.startsWith('pending:'))){
   await cloud(JSON.parse(localStorage[key]));localStorage.removeItem(key)
  }
  const data=await cloud(),byTeam=new Map()
  let elo=1200
  for(const item of data){
   const t=item.seat,vs=item.teams[1-t],win=item.score[t]>item.score[1-t]
   const rec=byTeam.get(vs)||[0,0,0,0,1200]
   rec[win?0:1]++;rec[2]+=item.score[t];rec[3]+=item.score[1-t];byTeam.set(vs,rec)
   const delta=Math.round(24*((win?1:0)-1/(1+10**((rec[4]-elo)/400))))
   elo+=delta;rec[4]-=delta
  }
  output.textContent=data.length?'Rating '+elo+' · '+data.length+' online matches':'Finish an online game to start your cloud record.'
  for(const [vs,[w,l,a,b]] of byTeam){
   const line=document.createElement('div');line.textContent='vs '+vs+' · '+w+'W '+l+'L · Goals '+a+' – '+b;output.append(line)
  }
 }catch{output.textContent='Cloud unavailable. Your local records remain below.'}
}
function replayExtras(item){
 const line=document.createElement('div')
 for(const [label,action] of [['Goal highlights',()=>watch(item,true)],['Shot map',()=>heatmap(item)],['Download report',()=>report(item)]]){
  const b=document.createElement('button');b.textContent=label;b.onclick=action;line.append(b)
 }
 inside.append(line)
}
function heatmap(item){
 openPanel('SHOT LOCATIONS')
 inside.insertAdjacentHTML('beforeend','<canvas id=mapCanvas width=900 height=500 style="width:100%;background:#171a39"></canvas><p>Lime = host · Purple = guest · White ring = goal</p>')
 const c=mapCanvas.getContext('2d')
 c.strokeStyle='#fff5';c.strokeRect(40,24,820,452);c.strokeRect(450,24,410,452)
 let s=kickoff(item.round%2,[0,0],item.players.map(p=>p.layout),item.players[0].rules||{})
 for(const move of item.moves){
  s=shapeFor(s,move[4])
  const p=s.pieces[move[0]],shot=shoot(s,move)
  if(move[0]){
   circle(c,p.x,p.y,20,s.turn?'#bf86ff66':'#baff3966')
   if(shot.goal>=0)circle(c,p.x,p.y,20,'white',3)
  }
  s=shot.next
 }
}
function report(item){
 const text=['RECESS LEAGUE',new Date(item.date).toLocaleString(),item.players[0].rules?.mode||'Classic',...item.players.map((p,i)=>p.name+' · '+item.score[i]+' goals · '+item.stats[i].shots+' shots · '+item.stats[i].own+' own goals · '+item.stats[i].longest+' px longest goal')].join('\n')
 const a=document.createElement('a');a.download='Recess-League.txt';a.href=URL.createObjectURL(new Blob([text],{type:'text/plain'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}

// Local knockout bracket. Winners are entered by the organiser.
function brackets(){
 openPanel('KNOCKOUT CUP')
 const rounds=JSON.parse(localStorage.knockout||'[]')
 if(!rounds.length){
  inside.insertAdjacentHTML('beforeend','<p>Enter four or eight teams, separated by commas. Pick each winner after the match.</p><input id=entries placeholder="Team A, Team B, Team C, Team D"><button id=startCup>Create bracket</button>')
  startCup.onclick=()=>{
   const names=entries.value.split(',').map(s=>s.trim()).filter(Boolean)
   if(![4,8].includes(names.length)||new Set(names).size!==names.length){entries.setCustomValidity('Enter four or eight different teams');entries.reportValidity();entries.oninput=()=>entries.setCustomValidity('');return}
   localStorage.knockout=JSON.stringify([names]);brackets()
  }
  return
 }
 const current=rounds.at(-1)
 const matches=current.length<=1||current.includes(null)?rounds.at(-2):current
 const next=matches===current?Array(current.length/2).fill(null):current
 for(const row of rounds){
  if(row.includes(null))continue
  const title=document.createElement('p');title.textContent=row.length===1?'🏆 '+row[0]:row.length+' teams · '+row.join(' / ');inside.append(title)
 }
 if(current.length>1||!current[0])matches.forEach((name,i)=>{
  const button=document.createElement('button')
  button.textContent=name;button.disabled=!!next[i>>1];button.classList.toggle('checked',next[i>>1]===name)
  button.onclick=()=>{next[i>>1]=name;if(next!==current)rounds.push(next);localStorage.knockout=JSON.stringify(rounds);brackets()}
  inside.append(button);if(i%2)inside.append(document.createElement('br'))
 })
 inside.insertAdjacentHTML('beforeend','<p>Select the winners above.</p><button id=clearCup>Reset bracket</button>')
 clearCup.onclick=()=>{if(confirm('Clear this bracket?')){localStorage.removeItem('knockout');brackets()}}
}

function victory(){
 if(notes.open||watching||won()<0)return
 const card=document.createElement('div')
 card.className='champion'
 const name=document.createElement('strong')
 name.textContent=players[won()].name+' wins'
 card.innerHTML='<div>🏆</div>'
 card.append(name)
 const result=document.createElement('div')
 result.textContent=state.score.join('   –   ')
 card.append(result)
 ;(document.fullscreenElement||document.body).append(card)
 setTimeout(()=>card.remove(),2600)
}
