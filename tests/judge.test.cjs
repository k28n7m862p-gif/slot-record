const {test}=require('node:test'), assert=require('node:assert/strict')
const {models,analyze}=require('../judge.js')
for(const id of Object.keys(models)){
  test(id+'：設定別割合が100%、データ不正を拒否',()=>{
    const r=analyze(id,{games:6000,bb:20,rb:20})
    assert.equal(r.percentages.reduce((n,p)=>n+Math.round(p*10),0),1000)
    assert.equal(r.percentages.length,4)
    assert.ok(r.percentages.every(n=>Number.isFinite(n)&&n>=0))
    assert.ok(analyze(id,{games:10,bb:11}).error)
    assert.ok(analyze(id,{games:0,bb:0}).error)
    assert.ok(analyze(id,{games:100,bb:-1}).error)
    assert.ok(analyze(id,{games:100,bb:1.2}).error)
    assert.ok(analyze(id,{games:100}).error)
    assert.ok(!analyze(id,{games:100,bb:0}).error)
  })
}
test('未入力と0回を区別、対象G数なしのグループを除外',()=>{
 const base=analyze('hanabi',{games:5000,bb:20,rb:20})
 const skip=analyze('hanabi',{games:5000,bb:20,rb:20,rtA:10})
 assert.deepEqual(base.percentages,skip.percentages)
 assert.equal(skip.skipped.length,1)
 const zero=analyze('hanabi',{games:5000,bb:20,rb:20,rtA:0,rtAG:100})
 assert.notDeepEqual(base.percentages,zero.percentages)
})
test('RBハズレ成立で1・2の理論尤度はゼロ、0回なら有限',()=>{
 const a=analyze('versus',{games:5000,rbG:100,rbMiss:1})
 assert.deepEqual(a.percentages.slice(0,2),[0,0])
 const b=analyze('versus',{games:5000,rbG:100,rbMiss:0})
 assert.ok(b.percentages.every(Number.isFinite))
})
test('大規模カウントでも確率を正規化',()=>{
 const r=analyze('alex',{games:900000,bb:3000,rb:2500,feather:70000,bbG:45000,bbBirdC:200})
 assert.equal(r.percentages.reduce((n,p)=>n+Math.round(p*10),0),1000)
})
