const perks=['Rocket','Freeze','Magnet','Ghost','Shield','Bomb','Black Hole','Rewind']
const surprises=['Ice rink','Turbo','Tight goals','Heavy turf','Wide goals','No guide']
const playersPool='Atlas Bolt Comet Drift Ember Falcon Ghost Halo Iris Jet Kite Lynx Mako Nova Onyx Pulse Quill Rush Sol Tide Uno Volt Wolf Xen Yara Zen'.split(' ')
function card(i){
 return {name:playersPool[i],power:80+(i*17%43),mass:75+(i*29%56),curve:150-(i*17%43)-(i*29%56)*.5}
}
function attributes(s,i){
 const n=s.layouts[0]?.length||5,slot=(i-1)%n,t=Math.floor((i-1)/n)
 const pick=s.rules.picks?.[2*slot+t]
 if(pick!=null)return card(pick)
 if(!s.rules.roles)return {mass:100,power:100,curve:100}
 const x=s.layouts[t]?.[slot]?.[0]||0
 return x<190?{name:'Back',mass:130,power:92,curve:80}:x<300?{name:'Mid',mass:93,power:100,curve:145}:{name:'Forward',mass:90,power:119,curve:95}
}
function twist(s){
 if(s.rules.mode!=='Mystery')return ''
 const count=s.score[0]+s.score[1]
 return surprises[((s.rules.seed||0)+count*5+Math.floor(count/4)*2)%surprises.length]
}
function goalSize(s){
 const w=s.rules.width||goalHalf
 return s.rules.mode==='Golden Goal'?Math.min(170,w+6*Math.floor((s.steps||0)/2)):twist(s)==='Tight goals'?52:twist(s)==='Wide goals'?90:w
}
function pickup(s){
 const id=(s.rules.seed||0)+Math.floor((s.steps||0)/2)
 return {x:450+((id%3)-1)*60,y:250+((id*7%5)-2)*40,name:perks[id%8]}
}
// Existing invites must replay their shot logs with the original physics.
const classic=typeof location!=="undefined" && !!location.hash && !location.hash.split("/").includes("v3")
const goalHalf=classic?78:67, dragFactor=classic ? .994 : .993, rebound=classic ? .84 : .78
function kickoff(turn=0,score=[0,0],layouts=[],rules={},attempts=0){
 if(rules.mode==="Comeback"&&!attempts)score=[0,2]
 const pieces=[{x:450,y:250,r:13,t:-1}]
 for(let t=0;t<2;t++)for(let [x,y] of layouts[t]||[[87,250],[218,124],[218,376],[346,192],[346,308]])pieces.push({x:t?900-x:x,y,r:layouts[0]?.length===11?17:24,t})
 const n=(pieces.length-1)/2
 if(rules.mode==='Chaos'){
  pieces[0].y=190
  pieces.push({x:450,y:310,r:13,t:-1})
 }
 for(let i=1;i<=2*n;i++){
  const p=pieces[i],slot=(i-1)%n
  if(rules.mode==='Elimination'&&slot>=n-score[1-p.t])p.t=-2
  if(rules.mode==='Penalties'){
   const sign=turn?-1:1
   pieces[0].x=450+sign*195
   if(slot)p.t=-2
   else Object.assign(p,{x:450+sign*(p.t===turn?95:390),y:p.t===turn?250:250+[0,16,-16,8,-8][Math.floor(attempts/2)%5],r:p.t===turn?22:18})
  }
 }
 return {pieces,turn,score,layouts,rules,attempts}
}
// Fixed time steps keep a shot independent of browser frame rate.
function targetY(s){return 250+Math.sin((s.steps||0)*2.12+1)*60}
function targetRadius(s){return Math.max(10,34-5*s.score[s.turn])}
function shoot(state,[index,dx,dy,spin=0,,dive=0],limit=1200){
 const steps=(state.steps||0)+1
 if(index===0){
  const next=state.rules.mode==='Penalties'?kickoff(1-state.turn,state.score,state.layouts,state.rules,state.attempts+1):{...state,turn:1-state.turn,steps}
  return {next,goal:-1,hits:[],frames:[state.pieces],scorerBall:0,timeout:true}
 }
 const effect=state.buffs?.[state.turn],item=pickup(state),modifier=twist(state)
 const attr=attributes(state,index),widthNow=goalSize(state)
 const buffs=state.buffs?.slice()||[null,null]
 buffs[state.turn]=null
 let bank=false,contact=false,acquired=false,blasted=false
 const source=effect==='Rewind'&&state.before?state.before:state.pieces
 const frames=[],hits=[],pieces=source.map((p,i)=>({...p,u:0,v:0,mass:p.t===-1?100/3:p.t<0?100:attributes(state,i).mass}))
 const moving=pieces[index],score=state.score.slice()
 if(!moving||moving.t!==state.turn||!Number.isFinite(Math.hypot(dx,dy)))throw Error('Invalid shot')
 const {rules}=state, penalty=rules.mode==="Penalties"
 const survival=rules.mode==='Survival',snooker=rules.mode==='Snooker',cross=rules.mode==='Crossbar'
 const touches=[0,0]
 let first=null,passed=false
 const scale=(state.freeKick?1.25:1)*(rules.power||6)*attr.power/100*(effect==="Rocket"?2:modifier==="Turbo"?1.3:1)/Math.max(145,Math.hypot(dx,dy))
 moving.u=dx*scale;moving.v=dy*scale
 let goal=-1,scorerBall=0
 const balls=pieces.filter(p=>p.t===-1)
 const keepers=[0,1].map(t=>pieces.find(p=>p.t===t))
 const reach=[0,0]
 const friction=modifier==='Ice rink'?.995:modifier==='Heavy turf'?.990:rules.friction||dragFactor
 const bend=rules.spin?spin*.000032*attr.curve/100:0
 const frozen=effect==='Freeze'?pieces.filter(p=>p.t===1-state.turn).sort((a,b)=>Math.abs(a.x-450)-Math.abs(b.x-450))[0]:null
 for(let tick=0;tick<limit;tick++){
  let speed=0
  if(rules.dive&&penalty&&tick<24)keepers[1-state.turn].y+=dive/24
  if(!survival&&!snooker&&!cross&&!rules.dive&&(rules.keepers||penalty))for(const [t,k] of keepers.entries()){
   if(!k||k===moving||Math.abs(k.x-(t?860:40))>95||Math.abs(k.y-250)>110)continue
   const threat=balls.find(b=>(t?b.u:-b.u)>.4&&Math.abs(b.x-k.x)<175)
   if(threat&&reach[t]<(penalty?8:24)){
    const step=Math.max(-.62,Math.min(.62,threat.y-k.y))
    k.y+=step;reach[t]+=Math.abs(step)
   }
  }
  for(const p of pieces){
   if(p.t===-2)continue
   if(p===frozen){p.u=p.v=0;continue}
   if(bend&&(p===moving||p.t===-1&&contact)){
    const omega=bend*(p===moving?.4:1)*Math.exp(-tick/190)
    const u=p.u
    p.u-=p.v*omega;p.v+=u*omega
   }
   if(tick<75&&p!==moving&&(effect==='Black Hole'||effect==='Magnet'&&p.t===-1)){
    const dx=moving.x-p.x,dy=moving.y-p.y,d=Math.max(35,Math.hypot(dx,dy))
    p.u+=dx/d*.042;p.v+=dy/d*.042
   }
   if(!acquired&&rules.mode==='Power-ups'&&(p===moving||p.t===-1)&&Math.hypot(p.x-item.x,p.y-item.y)<p.r+22){
    buffs[state.turn]=item.name;acquired=true
   }
   p.x+=p.u;p.y+=p.v
   p.u*=friction;p.v*=friction
   speed=Math.max(speed,Math.hypot(p.u,p.v))
   if(p.t>=0&&(survival&&(p.x<40||p.x>860||p.y<24||p.y>476)||snooker&&[55,450,845].some(x=>Math.hypot(p.x-x,Math.min(Math.abs(p.y-39),Math.abs(p.y-461)))<28))){
    p.t=-2;p.u=p.v=0;continue
   }
   const shield=state.buffs?.[1-state.turn]==='Guard'&&((p.x>450)===(state.turn===0))
   const gap=!survival&&p.t===-1&&!shield&&(cross?Math.abs(p.y-targetY(state))<targetRadius(state):Math.abs(p.y-250)<widthNow-p.r)
   const open=survival&&p.t>=0
   for(const [axis,vel,low,high] of [['x','u',open||gap?0:40+p.r,open||gap?900:860-p.r],['y','v',open?0:24+p.r,open?500:476-p.r]]){
    if(p[axis]<low||p[axis]>high){
     p[axis]=Math.max(low,Math.min(high,p[axis]))
     if(p.t===-1)bank=true
     p[vel]*=-rebound
    }
   }
   if(gap&&(p.x<40||p.x>860)){
    goal=+(p.x<40);scorerBall=pieces.indexOf(p)
   }
  }
  for(let i=0;i<pieces.length;i++)for(let j=i+1;j<pieces.length;j++){
   const b=pieces[j];if(b.t===-2||pieces[i].t===-2||Math.abs(b.x-pieces[i].x)>48||Math.abs(b.y-pieces[i].y)>48)continue
   const a=pieces[i],x=b.x-a.x,y=b.y-a.y,d=Math.hypot(x,y)||.001,over=a.r+b.r-d
   if(over<=0)continue
   if(effect==='Ghost'&&(a===moving&&b.t===1-state.turn||b===moving&&a.t===1-state.turn))continue
   if(a.t===-1||b.t===-1)contact=true
   if(effect==='Bomb'&&!blasted&&(a===moving||b===moving)){
    blasted=true
    for(const q of pieces){
     const dx=q.x-moving.x,dy=q.y-moving.y,d=Math.hypot(dx,dy)
     if(d>0&&d<175){q.u+=dx/d*4;q.v+=dy/d*4}
    }
   }
   const relative=((a.u-b.u)*x+(a.v-b.v)*y)/d
   if(relative>.1){
    if(a.t===-1&&b.t>=0)touches[b.t]++
    if(b.t===-1&&a.t>=0)touches[a.t]++
    if(first===null&&(a===moving||b===moving))first=a===moving?b.t:a.t
    if(first===-1&&(a.t===-1&&b.t===state.turn&&b!==moving||b.t===-1&&a.t===state.turn&&a!==moving))passed=true
   }
   if(relative>.45)hits.push(tick)
   const push=1.92*Math.max(0,relative),weight=a===frozen?0:b===frozen?1:rules.roles||rules.mode==="Draft"?b.mass/(a.mass+b.mass):a.t===b.t?.5:a.t===-1?.75:b.t===-1?.25:.5
   for(const [p,k] of [[a,-weight],[b,1-weight]]){
    p.x+=k*over*x/d;p.y+=k*over*y/d
    p.u+=k*push*x/d;p.v+=k*push*y/d
   }
  }
  frames.push(pieces.map(({x,y,r,t})=>({x,y,r,t})))
  if(goal>=0||speed<.035)break
 }
 if(survival||snooker){
  const left=[0,1].map(t=>pieces.filter(p=>p.t===t).length),size=state.layouts[0]?.length||5
  for(const t of [0,1])score[t]=size-left[1-t]
  if(snooker&&goal>=0&&left[1-goal]){frames.at(-1)[scorerBall].x=goal?54:846;goal=-1}
 }
 if(cross&&goal!==state.turn)goal=-1
 if(goal>=0&&rules.mode==='Bank Shots'&&!bank){
  const ball=frames.at(-1)[scorerBall];ball.x=goal?54:846;goal=-1
 }
 if(penalty&&goal!==state.turn)goal=-1
 if(goal>=0)score[goal]++
 const next=goal>=0||penalty||cross?kickoff(1-state.turn,score,state.layouts,rules,state.attempts+1):{...state,pieces:frames.at(-1),score,turn:1-state.turn}
 if(rules.fouls&&first===1-state.turn&&goal<0)next.freeKick=true
 else next.freeKick=false
 next.bonus=!!(rules.pass&&passed&&!state.bonus&&goal<0&&!next.freeKick)
 if(next.bonus)next.turn=state.turn
 next.conceded=goal<0?null:1-goal
 next.steps=steps
 if(rules.mode==='Power-ups'){
  if(buffs[1-state.turn]==='Guard')buffs[1-state.turn]=null
  if(effect==='Shield')buffs[state.turn]='Guard'
  next.buffs=buffs
  if(goal<0)next.before=state.pieces
 }
 return {frames,hits,next,goal,scorerBall,acquired,touches}
}
function winner(s){
 if(s.rules.mode==='Penalties'){
  if(s.attempts<10||s.attempts%2||s.score[0]===s.score[1])return -1
  return +(s.score[1]>s.score[0])
 }
 if(['Survival','Snooker'].includes(s.rules.mode)){
  const goal=(s.layouts[0]?.length||5)+(s.rules.mode==='Snooker'?1:0)
  return s.score.findIndex(n=>n>=goal)
 }
 if(s.rules.minutes)return s.expired&&s.score[0]!==s.score[1]?+(s.score[1]>s.score[0]):-1
 const target=s.rules.mode==='Golden Goal'?1:s.rules.mode==='Comeback'?3:s.rules.target||3
 return s.score.findIndex(n=>n>=(s.rules.mode==='Elimination'?Math.min(target,s.layouts[0]?.length||5):target))
}
