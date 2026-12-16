const $=id=>document.getElementById(id)
const message=$('status'),invite=location.hash.slice(1),base=location.href.split('#')[0]
let skin=Number(localStorage.disc)||0, audio, muted=localStorage.muted==='true'
function soundLabel(){sound.textContent=muted?'♫　Off':'♫　On'}
function tone(f,d=.1,delay=0){
 if(muted)return
 audio??=new AudioContext()
 const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime+delay
 o.frequency.value=f;g.gain.setValueAtTime(.08,t);g.gain.exponentialRampToValueAtTime(.001,t+d)
 o.connect(g).connect(audio.destination);o.start(t);o.stop(t+d)
}
soundLabel()
sound.onclick=()=>{muted=!muted;localStorage.muted=muted;soundLabel();tone(660)}
function preview(){
 poster(skin);chosen.textContent=skins[skin][0]
 mini.getContext('2d').clearRect(0,0,120,120);disc(mini.getContext('2d'),60,60,49,skin)
}
preview()
$('close').onclick=()=>modal.close()
help.onclick=()=>{
 inside.innerHTML='<h2>HOW TO PLAY</h2><p>1. Host a match and send the invite link to a friend. The host plays lime and attacks right. Purple attacks left.</p><p>2. Click one of your outlined discs, drag backwards and release to shoot. Pull farther for more power. Release near the centre to cancel.</p><p>3. Bank shots off the walls. Take one shot per turn. Own goals count. First to 3 wins!</p><p>Refresh or reopen your link in the same browser to resume within 24 hours.</p>'
 modal.showModal()
}
choose.onclick=()=>{
 inside.innerHTML='<h2>CHOOSE YOUR DISC</h2><div id=grid></div>'
 skins.forEach(([name,color],i)=>{
  let b=document.createElement('button')
  b.innerHTML='<canvas width=200 height=200></canvas>'+name+'<small>'+['RARE','EPIC','LEGENDARY'][i>>1]+'</small>'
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
if(invite){play.innerHTML='Join match <span>→</span>';hint.textContent='You’ve been invited to a private match.'}
let state=kickoff(),round=-1,index=0,seat,players=[],aim,busy=false,moving=false,online=false
const ids=()=>players.map(p=>p.skin)
const won=()=>state.score.indexOf(3)
const ready=()=>online&&!moving&&players.length===2&&state.turn===seat&&won()<0
function paint(){
 draw(state.pieces,ids().concat([skin===1?0:1]),ready()?seat:-1,aim)
}
function display(votes){
 paint()
 $('score').replaceChildren()
 for(const i of [0,1]){
  const el=document.createElement('span')
  el.style.color=i?purple:lime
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
 message.style.color=seat?purple:lime
}
function animate({frames,hits,goal},replay=false){
 return new Promise(resolve=>{
  let start=performance.now(),last=-1
  const offset=replay?Math.max(0,frames.length-260):0
  function step(t){
   let i=Math.min(frames.length-1,offset+Math.floor((t-start)*(replay?.12:.24)))
   if(i<0)i=0
   if(!replay&&hits.some(h=>h>last&&h<=i))tone(165,.075)
   last=i
   const ball=frames[i][0]
   draw(frames[i],ids(),-1,null,replay?{x:ball.x,y:ball.y,dir:goal?-1:1}:null)
   if(i===frames.length-1)resolve();else requestAnimationFrame(step)
  }
  requestAnimationFrame(step)
 })
}
async function sync(action='read',data={}){
 if(busy)return
 busy=true
 try{
  const response=await fetch(endpoint,{method:'POST',headers:{apikey:apiKey,'Content-Type':'application/json'},body:JSON.stringify({room,ticket,action,data}),signal:AbortSignal.timeout(9000)})
  const result=await response.json()
  if(!response.ok)throw Error(result.message)
  online=true
  const resume=round===-1
  if(resume){
   localStorage[room]=ticket
   history.replaceState(null,'','#'+room);url.value=location.href
   lobby.hidden=true;game.hidden=false
  }
  players=result.players;seat=result.seat
  if(round!==result.round){
   round=result.round;index=0;state=kickoff(round%2);aim=null
  }
  while(index<result.shots.length){
   moving=true;aim=null
   const shot=shoot(state,result.shots[index])
   if(!resume){
    message.textContent='Ball in play';tone(260)
    await animate(shot)
    if(shot.goal>=0){
     message.textContent='GOAL!　'+players[shot.goal].name+'　•　REPLAY'
     ;[440,554,659,880].forEach((n,i)=>tone(n,.4,i*.1))
     await animate(shot,true)
     await new Promise(r=>setTimeout(r,650))
    }
   }
   state=shot.next;index++;moving=false
  }
  display(result.votes)
 }catch(e){
  online=false;moving=false
  if(game.hidden){hint.textContent=e.message;play.disabled=false}
  else {message.textContent='Reconnecting…';console.warn(e)}
 }finally{
  busy=false
  if(!game.hidden){clearTimeout(timer);timer=setTimeout(()=>sync(),1000)}
 }
}
let timer
play.onclick=()=>{
 tone(440);play.disabled=true
 localStorage.player=nick.value.trim()||(invite?'Guest':'Host')
 sync(invite?'join':'host',{name:localStorage.player,skin})
}
nick.onkeydown=e=>{if(e.key==='Enter')play.click()}
copy.onclick=async()=>{
 url.select()
 try{await navigator.clipboard.writeText(url.value);copy.textContent='Copied ✓'}catch{copy.textContent='Press Ctrl+C'}
 setTimeout(()=>copy.textContent='Copy invite',2200)
}
leave.onclick=()=>{if(confirm('Leave this match? You can return using this link.')){location.replace(base);location.reload()}}
async function submit(action,data){
 moving=true
 while(busy)await new Promise(r=>setTimeout(r,40))
 moving=false
 await sync(action,data)
}
again.onclick=()=>submit('again',{round})
function point(e){
 const rect=pitch.getBoundingClientRect()
 return [(e.clientX-rect.left)*900/rect.width,(e.clientY-rect.top)*500/rect.height]
}
pitch.onpointerdown=e=>{
 if(!ready()||e.button!==0)return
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
 if(ready()&&Math.hypot(x,y)>12)submit('shot',{round,index,piece,x,y})
}
if(invite&&localStorage[room])sync()
