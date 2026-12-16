// Existing invites must replay their shot logs with the original physics.
const classic=typeof location!=="undefined" && !!location.hash && !location.hash.split("/").includes("v3")
const goalHalf=classic?78:67, dragFactor=classic ? .994 : .993, rebound=classic ? .84 : .78
function kickoff(turn=0,score=[0,0],layouts=[],rules={},attempts=0){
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
function shoot(state,[index,dx,dy],limit=1200){
 const frames=[],hits=[],pieces=state.pieces.map(p=>({...p,u:0,v:0}))
 const moving=pieces[index],score=state.score.slice()
 if(!moving||moving.t!==state.turn||!Number.isFinite(Math.hypot(dx,dy)))throw Error('Invalid shot')
 const {rules}=state, penalty=rules.mode==="Penalties"
 const scale=(rules.power||6)/Math.max(145,Math.hypot(dx,dy))
 moving.u=dx*scale;moving.v=dy*scale
 let goal=-1,scorerBall=0
 const balls=pieces.filter(p=>p.t===-1)
 const keepers=[0,1].map(t=>pieces.find(p=>p.t===t))
 const reach=[0,0]
 const friction=rules.friction||dragFactor
 for(let tick=0;tick<limit;tick++){
  let speed=0
  if(rules.keepers||penalty)for(const [t,k] of keepers.entries()){
   if(!k||k===moving||Math.abs(k.x-(t?860:40))>95||Math.abs(k.y-250)>110)continue
   const threat=balls.find(b=>(t?b.u:-b.u)>.4&&Math.abs(b.x-k.x)<175)
   if(threat&&reach[t]<(penalty?8:24)){
    const step=Math.max(-.62,Math.min(.62,threat.y-k.y))
    k.y+=step;reach[t]+=Math.abs(step)
   }
  }
  for(const p of pieces){
   if(p.t===-2)continue
   p.x+=p.u;p.y+=p.v
   p.u*=friction;p.v*=friction
   speed=Math.max(speed,Math.hypot(p.u,p.v))
   const gap=p.t===-1&&Math.abs(p.y-250)<(rules.width||goalHalf)-p.r
   for(const [axis,vel,low,high] of [['x','u',gap?0:40+p.r,gap?900:860-p.r],['y','v',24+p.r,476-p.r]]){
    if(p[axis]<low||p[axis]>high){
     p[axis]=Math.max(low,Math.min(high,p[axis]))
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
   const relative=((a.u-b.u)*x+(a.v-b.v)*y)/d
   if(relative>.45)hits.push(tick)
   const push=1.92*Math.max(0,relative),weight=a.t===b.t?.5:a.t===-1?.75:b.t===-1?.25:.5
   for(const [p,k] of [[a,-weight],[b,1-weight]]){
    p.x+=k*over*x/d;p.y+=k*over*y/d
    p.u+=k*push*x/d;p.v+=k*push*y/d
   }
  }
  frames.push(pieces.map(({x,y,r,t})=>({x,y,r,t})))
  if(goal>=0||speed<.035)break
 }
 if(penalty&&goal!==state.turn)goal=-1
 if(goal>=0)score[goal]++
 const next=goal>=0||penalty?kickoff(1-state.turn,score,state.layouts,rules,state.attempts+1):{...state,pieces:frames.at(-1),score,turn:1-state.turn}
 return {frames,hits,next,goal,scorerBall}
}
function winner(s){
 if(s.rules.mode==='Penalties'){
  if(s.attempts<10||s.attempts%2||s.score[0]===s.score[1])return -1
  return +(s.score[1]>s.score[0])
 }
 const target=s.rules.target||3
 return s.score.findIndex(n=>n>=(s.rules.mode==='Elimination'?Math.min(target,s.layouts[0]?.length||5):target))
}
