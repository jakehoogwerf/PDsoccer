// Run with node tests/engine.cjs
const assert=require('node:assert/strict')
const vm=require('node:vm')
const engine={}
vm.runInNewContext(require('node:fs').readFileSync(__dirname+'/../dist/engine.js','utf8'),engine)
for(const size of [5,11]){
 const lineup=Array.from({length:size},(_,i)=>[80+60*(i%5),60+60*Math.floor(i/5)])
 const state=engine.kickoff(0,[0,0],[lineup,lineup])
 assert.equal(state.pieces.length,1+2*size)
 assert.throws(()=>engine.shoot(state,[size+1,100,2]))
 const next=engine.shoot(state,[size,100,2]).next
 assert.equal(next.turn,1)
 assert.equal(engine.shoot(next,[size*2,-100,2]).next.turn,0)
 const test=structuredClone(state)
 test.pieces[0].x=820
 Object.assign(test.pieces[1],{x:740,y:250})
 const goal=engine.shoot(test,[1,145,0])
 assert.equal(goal.goal,0)
 assert.equal(goal.next.score[0],1)
 assert.equal(JSON.stringify(goal.next.pieces),JSON.stringify(state.pieces))
}

// A shot just inside the old post should now bounce away.
for(const [hash,expected] of [['#room/11',0],['#room/v3/11',-1],['',-1]]){
 const context={location:{hash}}
 vm.runInNewContext(require('node:fs').readFileSync(__dirname+'/../dist/engine.js','utf8'),context)
 const state=context.kickoff()
 state.pieces[0].x=820
 state.pieces[1].x=740
 state.pieces[0].y=state.pieces[1].y=309
 assert.equal(context.shoot(state,[1,100,0],40).goal,expected)
}

for(const n of [5,11]){
 const rows=Array.from({length:n},(_,i)=>[85+60*(i%5),75+75*Math.floor(i/5)])
 const layouts=[rows,rows]
 const chaos=engine.kickoff(0,[0,0],layouts,{mode:'Chaos'})
 assert.equal(chaos.pieces.filter(p=>p.t===-1).length,2)
 Object.assign(chaos.pieces.at(-1),{x:815,y:250})
 Object.assign(chaos.pieces[1],{x:745,y:250})
 const goal=engine.shoot(chaos,[1,145,0])
 assert.equal(goal.scorerBall,2*n+1)
 assert.equal(goal.goal,0)
 const elimination=engine.kickoff(0,[2,1],layouts,{mode:'Elimination',target:7})
 assert.equal(elimination.pieces.filter(p=>p.t===1).length,n-2)
 assert.throws(()=>engine.shoot(elimination,[n,100,5]))
 const pens={mode:'Penalties'}
 const kick=engine.kickoff(0,[0,0],layouts,pens)
 assert.equal(engine.shoot(kick,[1,145,14]).goal,0)
 assert.equal(engine.shoot(kick,[1,145,0]).goal,-1)
 for(const [score,attempts,win] of [[[4,2],9,-1],[[4,4],10,-1],[[5,4],11,-1],[[5,4],12,0]]){
  assert.equal(engine.winner(engine.kickoff(0,score,layouts,pens,attempts)),win)
 }
}

// V4 deterministic rules, extras and clock.
const team=[[80,250],[180,120],[180,380],[340,190],[340,310]]
const start=(mode,options={})=>engine.kickoff(0,[0,0],[team,team],{mode,...options})
for(const mode of ['Draft','Power-ups','Mystery','Golden Goal','Bank Shots','Comeback','Survival','Snooker','Crossbar']){
 const s=start(mode,{spin:true,seed:5})
 const roll=()=>engine.shoot(s,[4,140,30,70]).next
 assert.deepEqual(roll(),roll())
}
const normal=start('Classic',{spin:true})
assert.notEqual(engine.shoot(normal,[4,145,0,100],10).next.pieces[4].y,190)
assert.equal(engine.shoot(normal,[0,0,0]).next.turn,1)
const pass=start('Classic',{pass:true})
Object.assign(pass.pieces[4],{x:370,y:250})
Object.assign(pass.pieces[5],{x:540,y:250})
const passed=engine.shoot(pass,[4,145,0],45)
assert.equal(passed.next.bonus,true)
assert.equal(passed.next.turn,0)
const foul=start('Classic',{fouls:true})
Object.assign(foul.pieces[6],{x:410,y:190})
assert(engine.shoot(foul,[4,145,0],12).next.freeKick)
const out=start('Survival')
Object.assign(out.pieces[1],{x:70,y:110})
assert.equal(engine.shoot(out,[1,-145,0]).next.score[1],1)
const pocket=start('Snooker')
Object.assign(pocket.pieces[1],{x:64,y:90})
assert.equal(engine.shoot(pocket,[1,0,-145]).next.score[1],1)
const draft=start('Draft',{picks:[2,3,4,5]})
assert.equal(engine.attributes(draft,1).name,'Comet')
assert.equal(engine.attributes(draft,6).name,'Drift')
const timed=start('Classic',{minutes:3})
timed.score=[5,4]
assert.equal(engine.winner(timed),-1)
timed.expired=true
assert.equal(engine.winner(timed),0)
assert.equal(engine.winner({...timed,score:[5,5]}),-1)
for(let seed=0;seed<8;seed++){
 const power=start('Power-ups',{seed})
 const item=engine.pickup(power)
 Object.assign(power.pieces[4],{x:item.x,y:item.y})
 const charged=engine.shoot(power,[4,100,0],1).next
 assert.equal(charged.buffs[0],item.name)
 charged.turn=0
 assert(engine.shoot(charged,[4,100,0],20).next)
}
