// スマスロ サンダーVのユニメモ用。画像の寸法ではなく見出しと行の間隔を基準にする。
// 数字以外は認識しない。ブラウザの外に画像を出さず、判別できない欄は空けておく。
const ThunderOCR = (() => {
  // 0〜9 の濃淡パターン。5列 × 9行、0が白、9が黒。
  const digits = [
    '16862 67576 93039 92029 92029 92029 93039 67576 26862',
    '25820 36820 02920 02920 02920 02920 02920 34943 99999',
    '28872 74286 00049 00059 00187 01692 06820 49233 99999',
    '58883 32187 00286 04882 03575 00039 00039 63286 48872',
    '00289 00789 05839 27329 76039 99999 22359 00029 00029',
    '99999 94222 92000 99971 43497 00039 00049 53386 78861',
    '06884 58712 93000 97872 95286 92039 93039 57576 27882',
    '99999 22289 00286 00482 00860 02930 04910 05800 06700',
    '37883 75357 92029 66156 27872 55256 92029 65356 37883',
    '47962 94475 91069 94149 69869 01039 00058 63393 69960'
  ].map(s => [...s.replaceAll(' ', '')].map(c => Number(c) / 9))

  function spans(from, to, present, gap = 0) {
    const bands = []
    for (let i = from; i < to; i++) {
      if (!present(i)) continue
      const last = bands.at(-1)
      if (last && i - last[1] <= gap) last[1] = i + 1
      else bands.push([i, i + 1])
    }
    return bands
  }

  function read({width: w, height: h, data}, machine = "thunder") {
    if (w < 270 || h < w * 1.8 || data.length !== w * h * 4) return null
    const orange = (x, y) => {
      const i = 4 * (y * w + x)
      return data[i] > 180 && data[i+1] > 115 && data[i+1] < 217 &&
        data[i+2] < 125 && data[i] - data[i+1] > 24
    }
    const bars = spans(0, h, y => {
      let n = 0
      for (let k = 1; k < 41; k++) if (orange(Math.floor(k*w/41), y)) n++
      if(machine==="thunder") return n>=26
      let l=0
      for(let k=2;k<=11;k++) if(orange(Math.floor(k*w/41),y)) l++
      return n>=17 || l>=7
    }, Math.round(w / 200)).filter(([a,b]) => b-a > w * .038 && b-a < w * .135)

    // 各機種の見出し間の行数。異種画像は入力せず、手入力に戻す。
    const patterns = {
      thunder:[10,13,5],
      versus:[11,18,4,6,4],
      smartHanabi:[13,20,4,4,2],
      hanabi:[11,20,4,4,2],
      alex:[4,18,11,6]
    }
    const primary = patterns[machine]
    if (!primary) return null
    let layout
    const variants = machine==='thunder' ? [primary,[10,13,4]] : [primary]
    for (const lengths of variants) {
    for (let i=0; i+lengths.length<bars.length; i++) {
      const b = bars.slice(i,i+lengths.length+1)
      const steps = lengths.map((n,j)=>(b[j+1][0]-b[j][1])/n)
      const step = steps.reduce((a,b)=>a+b,0)/steps.length
      if (steps.every(t=>Math.abs(t-step)<.055*step) &&
          b.every(([y,z],j)=>(machine!=="thunder"&&j===0)||Math.abs((z-y)/step-1.16)<.17) &&
          step>18 && step<w*.12) {layout={b,step,lengths};break}
    }
    if (layout) break
    }
    if (!layout) return null
    const {b,step,lengths} = layout, u = step/27.8
    const bi = machine==="thunder"?0:1
    const bandY = Math.floor((b[bi][0]+b[bi][1])/2)
    let end = w
    while (end && !orange(end-1,bandY)) end--
    if (end < .75*w) return null
    const right = Math.floor(end - 1.5*u)
    const left = Math.max(0, Math.floor(right - 81*u))
    const dark = (x,y) => data[(y*w+x)*4+1] < 140
    // 双線形補間で拡大・縮小やピクセル境界のずれに対応する。
    function ink(x,y) {
      const i = Math.floor(x), j = Math.floor(y)
      const dx = x-i, dy = y-j, pos = (j*w+i)*4+1
      const a = data[pos]*(1-dx)+data[pos+4]*dx
      const c = data[pos+w*4]*(1-dx)+data[pos+w*4+4]*dx
      return Math.min(1,Math.max(0,(228 - (a*(1-dy)+c*dy))/210))
    }

    function classify(cx,cy) {
      const scores = Array(10).fill(Infinity)
      for (const shift of [0,-.5,.5,-1,1,-1.5,1.5]) {
        const sample = []
        for (let y=-4; y<=4; y++) for(let x=-2; x<=2; x++)
          sample.push(ink(cx+(x+shift)*u,cy+y*u))
        digits.forEach((tpl,d) => {
          let err = 0
          for (let k=0;k<tpl.length;k++) err += (sample[k]-tpl[k])**2
          scores[d] = Math.min(scores[d],err/tpl.length + .005*shift**2)
        })
      }
      const best = Math.min(...scores), digit = scores.indexOf(best)
      scores[digit] = Infinity
      const gap = Math.min(...scores)-best
      return {digit, best, gap}
    }

    // 右端から桁をたどる。「回」と「G」、桁区切りカンマは数に含めない。
    function number(y, games = false) {
      const top = Math.round(y - step*.39), bottom = Math.round(y + step*.39)
      if (top < 1 || bottom >= h-1) return null
      let l=right, r=left, t=bottom, bot=top
      for (let j=top;j<bottom;j++) for(let i=left;i<right;i++) {
        if (!dark(i,j)) continue
        l=Math.min(l,i); r=Math.max(r,i+1); t=Math.min(t,j); bot=Math.max(bot,j+1)
      }
      const width = (r-l)/u
      if (Math.abs((end-r)/u - 5.6)>3 || (bot-t)/u<7 || (bot-t)/u>13) return null
      const unitWidth = games? 8.4:10.45
      const len = Math.round((width - unitWidth - (width > unitWidth+23 ? 3.45 : 0))/6.9)
      if (len < 1 || len > 6 || Math.abs(width-unitWidth-6.9*len-(len>3?3.45:0))>2.3) return null
      const cy = games ? t + 4.5*u - .5 : (t+bot-1)/2
      let value = ''
      for (let k=0;k<len;k++) {
        const cx = r - .5 - u*((games?10.9:14.8) + k*6.9 + (k>=3?4.7:0))
        const {digit,best,gap} = classify(cx,cy)
        if (best > .095 || gap < .012) return null
        value = digit+value
      }
      if (value.length>1 && value[0]==='0') return null
      return Number(value)
    }
    function ratio(y) {
      const top=Math.round(y-step*.39), bottom=Math.round(y+step*.39)
      if(top<1||bottom>=h-1)return null
      const cols=spans(left,right,x=>{for(let j=top;j<bottom;j++)if(dark(x,j))return true;return false})
      if(cols.length<5||cols.length>10)return null
      const boxes=cols.map(([a,b])=>{
        let t=bottom,z=top
        for(let x=a;x<b;x++)for(let j=top;j<bottom;j++)if(dark(x,j)){t=Math.min(t,j);z=Math.max(z,j+1)}
        return {a,b,t,z}
      })
      const tall=boxes.filter(q=>q.z-q.t>=6*u)
      if(tall.length<4)return null
      const cy=(Math.min(...tall.map(q=>q.t))+Math.max(...tall.map(q=>q.z))-1)/2
      let out=''
      for(let i=0;i<boxes.length;i++){
        const q=boxes[i],height=(q.z-q.t)/u
        if(i===1){if(height<6||height>13)return null;out+='/';continue}
        if(height<3.5){out+='.';continue}
        const {digit,best,gap}=classify((q.a+q.b-1)/2,cy)
        if(best>.12||gap<.009)return null
        out+=digit
      }
      if(!/^1\/\d{1,6}\.\d$/.test(out))return null
      const n=Number(out.slice(2))
      return n>=1?n:null
    }
    const values = {}, crops = {}, rates={}
    function take(key,section,line) {
      const y = section<0 ? b[0][0]+(line-3.5)*step : b[section][1]+(line+.5)*step
      if (y < step*.5 || y > h-step*.5) return
      crops[key] = [left,Math.round(y-.4*step),right-left,Math.round(.8*step)]
      const n = number(y,key==='games'||key==='rtAG'||key==='rtBG')
      if (n != null) values[key]=n
      if(machine!=='thunder' && ['rtA','rtB','rbOne','bbBell','bbCherry','bbMiss','bbSlant','bbBirdA','bbBirdB'].includes(key)){
        const ry=y+step
        const d=ratio(ry)
        if(d!=null)rates[key]=d
        crops[key+'Rate']=[left,Math.round(ry-.4*step),right-left,Math.round(.8*step)]
      }
    }
    if (machine==='thunder') {
      take('games',-1,0)
      ;['bellA','bellB','melon','cherryA','cherryB'].forEach((k,i)=>take(k,0,i*2))
      ;['total','bb','vbb','red','rb'].forEach((k,i)=>take(k,1,i*2))
      take('special',1,11)
      ;['bbBellB','bbBellC'].forEach((k,i)=>take(k,2,i*2))
      if(lengths[2]===5)take('reach',2,4)
    } else {
      take('games',0,0)
      if(machine==='smartHanabi'){
        take('rtAG',0,1);take('rtBG',0,2)
        ;['total','bb','vbb','red','rb'].forEach((k,i)=>take(k,0,3+i*2))
        ;['bellA','bellB','bell','melonA','melonB','melon','cherryA1','cherryA2','cherryB','cherry'].forEach((k,i)=>take(k,1,i*2))
        take('rtA',2,0);take('rtB',2,2)
      } else if (machine==='alex') {
        ;['feather','featherA','featherB','bird','grape','cherry','cherryA1','cherryA2','cherryB'].forEach((k,i)=>take(k,1,i*2))
        ;['total','bb','red','vbb','rb'].forEach((k,i)=>take(k,2,i*2))
        ;['bbBirdA','bbBirdB','bbBirdC'].forEach((k,i)=>take(k,3,i*2))
        take('birdBB',4,0)
      } else {
        take('total',0,1);take('bb',0,3);take('vbb',0,5);take('red',0,7);take('rb',0,9)
        const small=machine==='versus'
          ? ['bell','bellA','bellB','melon','melonA','melonB','cherry','cherryA','cherryB']
          : ['bell','bellA','bellB','melon','melonA','melonB','cherry','cherryA1','cherryA2','cherryB']
        small.forEach((k,i)=>take(k,1,i*2))
        take('rtA',2,0);take('rtB',2,2)
        if(machine==='versus') {take('bbBell',3,0);take('bbCherry',3,2);take('bbMiss',3,4)}
        else {take('bbBell',3,0);take('bbSlant',3,2)}
        take('rbOne',4,0)
      }
    }
    // 合計が合わなければ、どの値も推測で補わない。
    const {total,bb,vbb,red,rb} = values
    const warnings = []
    if(machine==='thunder'&&lengths[2]===4)warnings.push('BB中リーチ目の行がない形式です。該当欄は空欄にしました。')
    if (total != null && bb != null && rb != null && total !== bb+rb)
      warnings.push('総ボーナスとBB・RBの合計が一致しません。')
    if (bb != null && vbb != null && red != null && bb !== vbb+red)
      warnings.push('総BBとVBB・赤7BBの合計が一致しません。')
    const checks=[['bell','bellA','bellB'],['melon','melonA','melonB'],['feather','featherA','featherB'],['cherry','cherryA','cherryB'],['cherry','cherryA1','cherryA2','cherryB']]
    for(const [all,...parts] of checks) if(values[all]!=null && parts.every(k=>values[k]!=null) && values[all]!==parts.reduce((n,k)=>n+values[k],0)) {
      warnings.push('小役の内訳と合算が一致しません。原画像と照合してください。')
      for(const k of [all,...parts]) delete values[k]
    }
    for (const key of ['total','vbb','red']) { delete values[key]; delete crops[key] }
    if (Object.keys(values).length < 3) return null
    return {values,crops,warnings,rates}
  }
  return {read}
})()
if (typeof module !== 'undefined') module.exports = ThunderOCR
