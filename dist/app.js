const $=id=>document.getElementById(id)
const message=$('status'),invite=location.hash.slice(1).split('/')[0],base=location.href.split('#')[0]
let skin=Number(localStorage.disc)||0, audio, muted=localStorage.muted==='true'
function soundLabel(){sound.textContent=muted?'♫　Off':'♫　On'}
function tone(f,d=.1,delay=0){
 if(muted||notes.open)return
 audio??=new AudioContext()
 const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime+delay
 o.frequency.value=f;g.gain.setValueAtTime(.08,t);g.gain.exponentialRampToValueAtTime(.001,t+d)
 o.connect(g).connect(audio.destination);o.start(t);o.stop(t+d)
}
soundLabel()
sound.onclick=()=>{muted=!muted;localStorage.muted=muted;soundLabel();tone(660)}
function preview(){
 poster(skin);chosen.textContent=skins[skin][0]
 animateMini()
}
function animateMini(){
 mini.getContext('2d').clearRect(0,0,120,120);disc(mini.getContext('2d'),60,60,49,skin)
}
preview()
$('close').onclick=()=>modal.close()
help.onclick=()=>{
 inside.innerHTML='<h2>HOW TO PLAY</h2><p>1. Choose Vs Computer to practise, or choose a formation and press Ready to host a match and send the invite link to a friend. Host attacks right, guest attacks left. Choose 5 or 11 players per side. The PD Day Cup goes to the first team with five match wins. Press Escape to toggle notes.</p><p>2. Click one of your outlined discs, drag backwards and release to shoot. Pull farther for more power. Release near the centre to cancel.</p><p>3. Bank shots off the walls. Take one shot per turn. Own goals count. The host sets the goal target in Match rules. In Penalties drag your single shooter to take a kick against an automatic keeper.</p><p>Refresh or reopen your link in the same browser to resume within 24 hours, or seven days for the Cup.</p>'
 modal.showModal()
}
choose.onclick=()=>{
 inside.innerHTML='<h2>DISC LOCKER</h2><button id=buildDisc>Create a disc</button><div id=grid></div>'
 buildDisc.onclick=openStudio
 skins.forEach(([name,color],i)=>{
  let b=document.createElement('button')
  b.innerHTML='<canvas width=200 height=200></canvas>'+name+'<small>'+(i===16?'CUSTOM':i>=6?'MYTHIC':['RARE','EPIC','LEGENDARY'][i>>1])+'</small>'
  if(i===skin)b.style.borderColor=color
  b.lastChild.style.color=color
  disc(b.firstChild.getContext('2d'),100,100,81,i)
  b.onclick=()=>{localStorage.disc=skin=i;preview();modal.close();tone(520)}
  $('grid').append(b)
 })
 modal.showModal()
}
let room=invite||crypto.randomUUID(),ticket=localStorage[room]||crypto.randomUUID()
nick.value=localStorage.player||''
if(invite){modeCards.hidden=true;play.innerHTML='Join match <span>→</span>';hint.textContent='Private invite · '+variant.value+' · '+(location.hash.endsWith('/11')?'11':'5')+' a side'}
let state=kickoff(),round=-1,index=0,seat,players=[],aim,busy=false,moving=false,online=false
const ids=()=>players.map(p=>p.skin)
const won=()=>winner(state)
const ready=()=>online&&!moving&&players.length===2&&state.turn===seat&&won()<0
function paint(){
 draw(state.pieces,ids().concat([skin===1?0:1]),ready()?seat:-1,aim)
}
let trajectoryEnabled=localStorage.trajectory!=='off'
const showTrajectory=()=>trajectoryEnabled&&state.rules.guide!==0
const trajectoryButton=$('trajectory')
function updateTrajectory(){
 const locked=state.rules.guide===0
 trajectoryButton.disabled=locked
 trajectoryButton.textContent=locked?'Trajectory off (rules)':showTrajectory()?'Trajectory on':'Trajectory off'
 trajectoryButton.setAttribute('aria-pressed',String(showTrajectory()))
 trajectoryButton.title=locked?'Disabled for everyone in Match rules':'Show or hide predicted paths on this device'
}
trajectoryButton.onclick=()=>{
 trajectoryEnabled=!trajectoryEnabled
 localStorage.trajectory=trajectoryEnabled?'on':'off'
 updateTrajectory()
 if(aim)paint()
}
function display(votes){
 updateTrajectory()
 paint()
 $('score').replaceChildren()
 for(const i of [0,1]){
  const el=document.createElement('span')
  el.style.color=teamColor(i)
  el.textContent=(players[i]?.name||'Waiting…')+(i===seat?' (you)':'')
  if(i)$('score').append(state.score.join('  :  '))
  $('score').append(el)
 }
 const waiting=players.length===1
 copy.hidden=url.hidden=!waiting
 again.hidden=won()<0
 again.disabled=!!(votes&(1<<seat))
 again.textContent=again.disabled?'Requested ✓':votes?'Accept rematch':'Rematch'
 message.textContent=waiting?'Waiting for a friend…':won()>=0?(won()===seat?'You win!':players[won()].name+' wins!'):ready()?'Your turn · Attack '+(seat?'←':'→'):players[state.turn].name+' is aiming…'
 message.style.color=teamColor(seat);standings()
}
function animate({frames,hits,goal,scorerBall},replay=false){
 return new Promise(resolve=>{
  let start=performance.now(),last=-1
  const offset=replay?Math.max(0,frames.length-260):0
  function step(t){
   let i=Math.min(frames.length-1,offset+Math.floor((t-start)*(replay?.12:.24)))
   if(i<0)i=0
   if(!replay&&hits.some(h=>h>last&&h<=i))tone(130+Math.random()*150,.12)
   last=i
   const ball=frames[i][scorerBall]
   draw(frames[i],ids(),-1,null,replay?{x:ball.x,y:ball.y,dir:goal?-1:1}:null,frames[Math.max(0,i-10)])
   if(i===frames.length-1)resolve();else requestAnimationFrame(step)
  }
  requestAnimationFrame(step)
 })
}
let localMatch
function practiceTurn(action,data){
 if(action==='host'||action==='again'){
  const human=action==='host'?data:localMatch.players[0]
  localMatch={history:action==='host'?[]:[...prior,data.winner],round:round+1,seat:0,votes:0,shots:[],players:[human,
   {name:'Computer',skin:human.skin===1?0:1,layout:formations[Math.floor(Math.random()*5)][2]}]}
 }else if(action==='shot')localMatch.shots.push([data.piece,data.x,data.y])
 else if(state.turn===1&&won()<0)localMatch.shots.push(computerMove(state))
 return localMatch
}
async function sync(action='read',data={}){
 if(busy)return
 busy=true
 try{
  let result
  if(practice)result=practiceTurn(action,data)
  else {
  const response=await fetch(endpoint,{method:'POST',headers:{apikey:apiKey,'Content-Type':'application/json'},body:JSON.stringify({room,ticket,action,data}),signal:AbortSignal.timeout(9000)})
  result=await response.json()
  if(!response.ok)throw Error(result.message)
  }
  online=true
  const resume=round===-1
  if(resume){
   if(!practice){
   localStorage[room]=ticket
   history.replaceState(null,'','#'+room+(classic?'':'/v3')+(result.players[0].rules?'/'+result.players[0].rules.mode:'')+(result.players[0].layout?.length===11?'/11':''));url.value=location.href
   }
   setup.hidden=lobby.hidden=true;game.hidden=false
  }
  players=result.players;seat=result.seat;prior=result.history||[]
  if(players[1]&&teamColor(1)===teamColor(0))players[1].color=teamColor(0)===purple?lime:purple
  if(resume)lastReaction=result.reaction?.id
  else notifyReaction(result.reaction)
  if(round!==result.round){
   moves=[];resetStats();round=result.round;index=0;aim=null
  }
  if(!index)state=kickoff(round%2,[0,0],players.map(p=>p.layout),players[0].rules||{})
  while(index<result.shots.length){
   moving=true;aim=null
   const shot=shoot(state,result.shots[index])
   countShot(shot)
   moves.push(result.shots[index])
   if(!resume){
    message.textContent='Ball in play';tone(260)
    await animate(shot)
    comment(shot)
    if(shot.goal>=0){
     message.textContent='GOAL!　'+players[shot.goal].name+'　•　REPLAY'
     celebrate()
     await ripple(shot)
     await animate(shot,true)
     await new Promise(r=>setTimeout(r,650))
    }
   }
   state=shot.next;index++;moving=false
  }
  display(result.votes)
  if(won()>=0)archiveMatch()
 }catch(e){
  online=false;moving=false
  if(game.hidden){setup.hidden=true;lobby.hidden=false;hint.textContent=e.message;lock.disabled=false;back.disabled=false}
  else {message.textContent='Reconnecting…';console.warn(e)}
 }finally{
  busy=false
  if(!game.hidden&&(!practice||(state.turn===1&&won()<0))){clearTimeout(timer);timer=setTimeout(()=>sync(),1000)}
 }
}
let timer
cpu.hidden=!!invite
cpu.onclick=()=>prepare(true)
play.onclick=()=>prepare(false)
back.onclick=()=>{chooseMode(variant.value);setup.hidden=true;lobby.hidden=false}
lock.onclick=()=>{
 tone(440);lock.disabled=back.disabled=true
 localStorage.player=nick.value.trim()||(practice?'Player':invite?'Guest':'Host')
 sync(invite?'join':'host',{name:localStorage.player,skin,layout,rules:readRules(),design,badge:badge.value.toUpperCase(),color:kit.value,arena:arena.selectedIndex,series:series.value})
}
nick.onkeydown=e=>{if(e.key==='Enter')play.click()}
copy.onclick=async()=>{
 url.select()
 try{await navigator.clipboard.writeText(url.value);copy.textContent='Copied ✓'}catch{copy.textContent='Press Ctrl+C'}
 setTimeout(()=>copy.textContent='Copy invite',2200)
}
leave.onclick=()=>{if(confirm(practice?'End practice?':'Leave this match? You can return using this link.')){location.replace(base);location.reload()}}
async function submit(action,data){
 moving=true
 while(busy)await new Promise(r=>setTimeout(r,40))
 moving=false
 await sync(action,data)
}
again.onclick=()=>submit('again',{round,winner:won()})
function point(e){
 const rect=pitch.getBoundingClientRect()
 return [(e.clientX-rect.left)*900/rect.width,(e.clientY-rect.top)*500/rect.height]
}
pitch.onpointerdown=e=>{
 if(watching||!ready()||e.button!==0)return
 const [x,y]=point(e),piece=state.pieces.findIndex(p=>p.t===seat&&Math.hypot(p.x-x,p.y-y)<=30)
 if(piece<0)return
 pitch.setPointerCapture(e.pointerId)
 aim={piece,p:state.pieces[piece],dx:0,dy:0}
}
pitch.onpointermove=e=>{
 if(!aim)return
 const [x,y]=point(e)
 aim.dx=Math.round(aim.p.x-x);aim.dy=Math.round(aim.p.y-y);paint()
}
pitch.onpointercancel=()=>{aim=null;paint()}
pitch.onpointerup=e=>{
 if(!aim)return
 pitch.onpointermove(e)
 const {piece,dx:x,dy:y}=aim;aim=null;paint()
 if(!watching&&!notes.open&&ready()&&Math.hypot(x,y)>12)submit('shot',{round,index,piece,x,y})
}
if(invite&&localStorage[room])sync()


// Shots and replays already redraw the pitch on every frame.
function animateDiscs(ms){
 requestAnimationFrame(animateDiscs)
 if(watching||notes.open||ms-discTime*1000<40)return
 discTime=ms/1000
 if(modal.open){
  document.querySelectorAll('#grid canvas').forEach((canvas,id)=>{
   const c=canvas.getContext('2d')
   c.clearRect(0,0,200,200)
   disc(c,100,100,81,id)
  })
 }else if(ruleBox.open){return
 }else if(!lobby.hidden){
  posterFront(skin)
  animateMini()
 }else if(!setup.hidden){
  drawSetup(board,layout)
 }else if(!moving&&!aim&&players.length){
  paint()
 }
}
requestAnimationFrame(animateDiscs)
