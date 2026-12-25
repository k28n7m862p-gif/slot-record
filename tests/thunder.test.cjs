// node --test tests/thunder.test.cjs
const {test} = require('node:test')
const assert = require('node:assert/strict')
const {analyze,rate} = require('../thunder.js')
const ocr = require('../thunder-ocr.js')

test('ボーナス合算から特殊赤7を除き、BB中にだけ加える',()=>{
  const r=analyze({games:3000,bb:11,rb:9,special:1,bbBellC:6})
  assert.equal(r.total,20)
  assert.equal(rate(3000,r.total),'1/150.0')
  assert.equal(r.bbGames,180)
  assert.equal(rate(r.bbGames,6),'1/30.0')
  assert.equal(analyze({games:3000,bb:11,special:1,override:177}).bbGames,177)
})
test('0回、未入力、対象ゲーム数不明を区別する',()=>{
  assert.equal(rate(3000,0),'0回')
  assert.equal(rate(3000,null),'—')
  assert.equal(analyze({games:3000,bb:11}).total,null)
  assert.equal(analyze({games:3000,bb:11}).bbGames,null)
  assert.equal(analyze({games:3000,bb:11,special:0}).bbGames,165)
  assert.match(analyze({games:3000,bb:11,reach:1}).error,/対象G数/)
  assert.equal(analyze({games:3000,bb:0,rb:0}).total,0)
})
test('不整合な回数では計算しない',()=>{
  for(const v of [{games:0,bb:1},{bb:1.2},{rb:-1},{bb:NaN},{games:3,bb:2,rb:2},
    {games:2,bellA:2,bellB:1},{bb:0,special:1},{bb:1,special:0,bbBellB:14,reach:2},
    {cherryA:1},{}]) assert.ok(analyze({games:100,...v}).error)
})
test('未計測の項目と設定差のない役は判定に含めない',()=>{
  const v={games:4000,bb:16,rb:8,bellA:250}
  const a=analyze(v),b=analyze({...v,cherryA:24})
  assert.deepEqual(a.sections[1].score,b.sections[1].score)
  assert.equal(a.sections[2].score,null)
  assert.notDeepEqual(a.sections[0].score,analyze({...v,rb:0}).sections[0].score)
  assert.deepEqual(a.sections[0].score,analyze({...v,bellA:2}).sections[0].score)
  assert.deepEqual(a.sections[1].score,analyze({...v,rb:0}).sections[1].score)
})
test('RBのみの相対尤度は二項分布と一致し、最上位を100とする',()=>{
  const score=analyze({games:1000,rb:4}).sections[0].score
  const p=[434,394.8,344.9,313.6].map(d=>(1/d)**4*(1-1/d)**996)
  for (let i=0;i<4;i++) assert.ok(Math.abs(score[i]-100*p[i]/Math.max(...p))<1e-9)
  assert.equal(Math.max(...score),100)
})
test('BB中の対象G数に通常ゲーム数を足さない。設定差が同じ組は同点',()=>{
  const v={games:5000,bb:10,special:0,bbBellB:40}
  const s=analyze(v).sections[2].score
  assert.deepEqual(s,analyze({...v,games:1000}).sections[2].score)
  assert.equal(s[0],s[2])
  assert.equal(s[1],s[3])
  assert.equal(s[1],100)
})
test('対応外の画像を0回として取り込まない',()=>{
  assert.equal(ocr.read({width:350,height:1300,data:new Uint8ClampedArray(350*1300*4).fill(255)}),null)
})
test('ユニメモ形式の見出しと数字を検出。読めない欄は空欄にする',()=>{
  // 実際の画像・遊技データは含めず、色帯と数字だけの検査用データを組み立てる。
  const width=360,height=1300,data=new Uint8ClampedArray(width*height*4).fill(255)
  const rect=(x,y,w,h,r=0,g=0,b=0)=>{
    for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++) data.set([r,g,b],(j*width+i)*4)
  }
  for(const y of [260,570,964,1135])rect(8,y,344,32,230,163,46)
  const digit=['.###.','#...#','#...#','#...#','#...#','#...#','#...#','#...#','.###.']
  for(const y of [306,362,417,473,529]){
    rect(335,y-5,11,11)
    digit.forEach((row,j)=>[...row].forEach((c,i)=>{if(c==='#')rect(329+i,y-4+j,1,1)}))
  }
  const result=ocr.read({width,height,data})
  assert.deepEqual(result.values,{bellA:0,bellB:0,melon:0,cherryA:0,cherryB:0})
  assert.equal(result.values.rb,undefined)
})

test('総合判別は均等な事前割合と各グループの尤度から100%を計算する',()=>{
  const r=analyze({games:3000,bb:11,rb:9,special:1,bellA:180,bellB:60,bbBellC:6})
  const weights=[0,1,2,3].map(i=>r.sections.reduce((p,s)=>p*(s.score?s.score[i]/100:1),1))
  const sum=weights.reduce((a,b)=>a+b,0)
  weights.forEach((w,i)=>assert.ok(Math.abs(r.probabilities[i]-100*w/sum)<1e-9))
  assert.equal(r.percentages.reduce((a,b)=>a+Math.round(b*10),0),1000)
  assert.ok(r.percentages.every(p=>p>=0&&p<=100))
})
test('BB中の設定差がない組は同じ推定割合、未入力の役は中立',()=>{
  const a=analyze({games:1000,override:100,reach:1})
  assert.equal(a.sections[0].score,null)
  assert.equal(a.sections[1].score,null)
  assert.equal(a.probabilities[0],a.probabilities[1])
  assert.equal(a.probabilities[2],a.probabilities[3])
  assert.deepEqual(a.probabilities,analyze({games:1000,override:100,reach:1,cherryA:5}).probabilities)
})
test('大きな試行数でも数値が消失せず丸め後の合計は100%',()=>{
  for (const v of [
    {games:999999,rb:0,bellA:0},
    {games:999999,rb:999999},
    {games:1,rb:0},
    {games:10000,bb:40,rb:30,special:0,bbBellB:101,bbBellC:21,reach:2}
  ]) {
    const r=analyze(v)
    assert.ok(r.probabilities.every(Number.isFinite))
    assert.ok(Math.abs(r.probabilities.reduce((a,b)=>a+b,0)-100)<1e-9)
    assert.equal(r.percentages.reduce((a,b)=>a+Math.round(b*10),0),1000)
  }
})

test('BB中リーチ目の行が省略された形式も読み取る',()=>{
 const width=360,height=1300,data=new Uint8ClampedArray(width*height*4).fill(255)
 const rect=(x,y,w,h,r=0,g=0,b=0)=>{for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)data.set([r,g,b],(j*width+i)*4)}
 for(const y of [260,570,964,1107])rect(8,y,344,32,230,163,46)
 const digit=['.###.','#...#','#...#','#...#','#...#','#...#','#...#','#...#','.###.']
 for(const y of [306,362,417,473,529]){
  rect(335,y-5,11,11)
  digit.forEach((row,j)=>[...row].forEach((c,i)=>{if(c==='#')rect(329+i,y-4+j,1,1)}))
 }
 const r=ocr.read({width,height,data})
 assert.equal(r.values.bellA,0)
 assert.equal(r.values.reach,undefined)
 assert.match(r.warnings.join(' '),/行がない形式/)
})
