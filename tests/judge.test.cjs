const {test}=require('node:test'), assert=require('node:assert/strict')
const {models,analyze}=require('../judge.js')
for(const id of Object.keys(models).filter(id=>id!=='lyco')){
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

const {inferTrials,automaticTrials}=require('../judge.js')
test('表示確率の丸め幅を考慮し、0回からはG数を逆算しない',()=>{
 assert.deepEqual(inferTrials(34,4.9),{value:167,lo:165,hi:168})
 assert.deepEqual(inferTrials(10,16.9),{value:169,lo:169,hi:169})
 assert.equal(inferTrials(0,5),null)
 assert.equal(inferTrials(10,0),null)
})
test('BBとRB完走、パンク、RTの総ゲーム数を推定する',()=>{
 const r=automaticTrials('versus',{bb:12,rb:11,rbOne:11,rtA:34,rtB:30},{rtA:4.9,rtB:6.1,rbOne:9})
 assert.deepEqual([r.bbG.value,r.rbG.value,r.rtAG.value,r.rtBG.value],[300,99,167,183])
 assert.equal(automaticTrials('hanabi',{bb:9,rb:1,rbOne:5,rbPank:1}).rbG.value,12)
 assert.equal(automaticTrials('hanabi',{bb:9,rb:11,rbOne:10}).bbG.value,261)
 assert.equal(automaticTrials('alex',{bb:12,birdBB:2}).bbG.value,210)
 assert.equal(automaticTrials('alex',{bb:12}).bbG,undefined)
 assert.equal(automaticTrials('versus',{rb:1,rbOne:6,rbPank:1}).rbG,undefined)
 assert.equal(automaticTrials('taco',{bb:12,rb:11}).bbG,undefined)
})

test('リコリコ：6設定、CZとATは重複加算しない',()=>{
 const base={games:3200,at:12,bell:39}
 const r=analyze('lyco',base)
 assert.equal(r.percentages.length,6)
 assert.equal(r.percentages.reduce((a,b)=>a+Math.round(b*10),0),1000)
 const both=analyze('lyco',{...base,cz:20})
 assert.deepEqual(both.percentages,r.percentages)
 assert.equal(both.sections.length,3)
 assert.equal(both.skipped.length,1)
 assert.ok(analyze('lyco',{games:3200,cz:15}).percentages)
 assert.ok(analyze('lyco',{games:2,at:3}).error)
})
test('スマスロ ハナビは新ハナビと独立',()=>{
 const v={games:3000,bb:12,rb:10,bellA:250,bellB:82}
 assert.notDeepEqual(analyze('smartHanabi',v).percentages,analyze('hanabi',v).percentages)
})
test('マイスロ：順序と重複で数値が変わらず、矛盾は除外',()=>{
 const {merge}=require('../myslot.js')
 const a={values:{games:3000,three:240,bb:10}},b={values:{three:240,water:70},rates:{three:14}}
 assert.deepEqual(merge([a,b]),merge([b,a,b]))
 assert.equal(merge([a,b]).values.three,240)
 const c=merge([a,b,{values:{three:241}}])
 assert.equal(c.values.three,undefined)
 assert.ok(c.warnings.length)
})
test('ディスク：ボーナスと小役の分母を分ける',()=>{
 const v={games:3000,bb:10,rb:7,three:240,water:70}
 const roleG=automaticTrials('disc',v,{three:14,water:48}).roleG.value
 assert.equal(roleG,3360)
 assert.deepEqual(analyze('disc',{...v,roleG}).sections.map(g=>g.n),[3000,3360])
 assert.equal(automaticTrials('disc',v,{three:14,water:52}).roleG,undefined)
 assert.equal(analyze('disc',v).skipped.length,1)
 assert.ok(analyze('disc',{...v,roleG:999}).error)
})
test('スマスロ ハナビ：前後半のRTを各合計Gで扱い、総G超過を拒否',()=>{
 const v={games:500,bb:2,rb:1,rtAG:31,rtBG:40,rtA:6,rtB:7}
 assert.deepEqual(analyze('smartHanabi',v).sections.map(g=>g.n),[500,31,40])
 assert.ok(analyze('smartHanabi',{...v,rtAG:470}).error)
})
