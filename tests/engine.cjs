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
