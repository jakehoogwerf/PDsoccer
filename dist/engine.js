// Existing invites must replay their shot logs with the original physics.
const classic=typeof location!=="undefined" && !!location.hash && !location.hash.split("/").includes("v3")
const goalHalf=classic?78:67, dragFactor=classic ? .994 : .993, rebound=classic ? .84 : .78
function kickoff(turn=0,score=[0,0],layouts=[]){
 const pieces=[{x:450,y:250,r:13,t:-1}]
 for(let t=0;t<2;t++)for(let [x,y] of layouts[t]||[[87,250],[218,124],[218,376],[346,192],[346,308]])pieces.push({x:t?900-x:x,y,r:layouts[0]?.length===11?17:24,t})
 return {pieces,turn,score,layouts}
}
// Fixed time steps keep a shot independent of browser frame rate.
function shoot(state,[index,dx,dy],limit=1200){
 const frames=[],hits=[],pieces=state.pieces.map(p=>({...p,u:0,v:0}))
 const moving=pieces[index],score=state.score.slice()
 if(!moving||moving.t!==state.turn||!Number.isFinite(Math.hypot(dx,dy)))throw Error('Invalid shot')
 const scale=6/Math.max(145,Math.hypot(dx,dy))
 moving.u=dx*scale;moving.v=dy*scale
 let goal=-1
 for(let tick=0;tick<limit;tick++){
  let speed=0
  for(const p of pieces){
   p.x+=p.u;p.y+=p.v
   p.u*=dragFactor;p.v*=dragFactor
   speed=Math.max(speed,Math.hypot(p.u,p.v))
   const gap=p.t===-1&&Math.abs(p.y-250)<goalHalf-p.r
   for(const [axis,vel,low,high] of [['x','u',gap?0:40+p.r,gap?900:860-p.r],['y','v',24+p.r,476-p.r]]){
    if(p[axis]<low||p[axis]>high){
     p[axis]=Math.max(low,Math.min(high,p[axis]))
     p[vel]*=-rebound
    }
   }
   if(gap&&(p.x<40||p.x>860))goal=+(p.x<40)
  }
  for(let i=0;i<pieces.length;i++)for(let j=i+1;j<pieces.length;j++){
   const b=pieces[j];if(Math.abs(b.x-pieces[i].x)>48||Math.abs(b.y-pieces[i].y)>48)continue
   const a=pieces[i],x=b.x-a.x,y=b.y-a.y,d=Math.hypot(x,y)||.001,over=a.r+b.r-d
   if(over<=0)continue
   const relative=((a.u-b.u)*x+(a.v-b.v)*y)/d
   if(relative>.45)hits.push(tick)
   const push=1.92*Math.max(0,relative),weight=i===0?.75:.5
   for(const [p,k] of [[a,-weight],[b,1-weight]]){
    p.x+=k*over*x/d;p.y+=k*over*y/d
    p.u+=k*push*x/d;p.v+=k*push*y/d
   }
  }
  frames.push(pieces.map(({x,y,r,t})=>({x,y,r,t})))
  if(goal>=0||speed<.035)break
 }
 if(goal>=0)score[goal]++
 const next=goal>=0?kickoff(1-state.turn,score,state.layouts):{layouts:state.layouts,pieces:frames.at(-1),score,turn:1-state.turn}
 return {frames,hits,next,goal}
}
