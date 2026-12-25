// スマスロ サンダーVの実測比較。収支履歴と分離し、保存や外部送信はしない。
const Thunder = (() => {
  const settings = [1, 2, 5, 6]
  const groups = [
    {label:'ボーナス', keys:['bb','rb']},
    {label:'通常小役', keys:['bellA','bellB','melon','cherryA','cherryB']},
    {label:'BB中', keys:['bbBellB','bbBellC','reach']}
  ]
  const labels = {
    games:'総プレイ数', bb:'総BB回数', rb:'RB回数', special:'特殊赤7BB回数',
    bellA:'ベルA', bellB:'ベルB', melon:'スイカ', cherryA:'チェリーA', cherryB:'チェリーB',
    bbBellB:'BB中ベルB', bbBellC:'BB中ベルC', reach:'BB中リーチ目', override:'BB中の対象G数'
  }
  // 設定1・2・5・6の順。公表値の分母。スイカは合算。参照先は画面下のリンク。
  const denominators = {
    bb:[277.7,275.4,270.8,264.3], rb:[434,394.8,344.9,313.6],
    combined:[169.3,162.2,151.7,143.4],
    bellA:[16.3,15.8,15.3,14.8], bellB:[52.9,62.1,53.9,47.1],
    melon:[81.1,82.2,74.6,76.3], cherryA:[99.8,99.8,99.8,99.8],
    cherryB:[13.2,12.1,12.5,12.2],
    bbBellB:[7,5.8,7,5.8], bbBellC:[36,36,24.3,24.3], reach:[10922.7,10922.7,436.9,436.9]
  }
  const fmt = n => n.toLocaleString('ja-JP')
  function rate(trials, count) {
    if (!trials || count == null) return '—'
    return count === 0 ? '0回' : '1/' + (Math.round(trials*10/count)/10).toFixed(1)
  }
  const autoGames = v => v.bb == null || v.special == null ? null : (v.bb + v.special)*15

  // 同じ抽選内の各役と「その他」をまとめて多項分布で比較する。
  // 未入力の役は「その他」に含む。通常小役とボーナスは相関があるため、総合判別は近似。
  function relativeLogs(keys, n, v) {
    const measured = keys.filter(k => v[k] != null && k !== 'cherryA')
    if (!n || !measured.length) return null
    return settings.map((_,i) => {
      let other = n, pOther = 1, score = 0
      for (const k of measured) {
        const p = 1/denominators[k][i]
        score += v[k] * Math.log(p)
        pOther -= p
        other -= v[k]
      }
      return score + other * Math.log(pOther)
    })
  }
  function relative(logs) {
    if (!logs) return null
    const best = Math.max(...logs)
    return logs.map(x => Math.exp(x-best)*100)
  }

  // 全設定の事前割合を均等とした近似。通常小役とボーナスを独立とみなし、
  // 各グループの対数尤度を加算する。BB中は専用の対象G数を使う。
  function combinedProbabilities(logGroups) {
    const logs = settings.map((_,i)=>logGroups.reduce((sum,g)=>sum+(g ? g[i] : 0),0))
    const best = Math.max(...logs)
    const weights = logs.map(x=>Math.exp(x-best))
    const sum = weights.reduce((a,b)=>a+b,0)
    return weights.map(x=>x/sum*100)
  }

  // 最大剰余法で小数第1位まで表示し、合計を必ず100.0%にそろえる。
  function roundedPercentages(probabilities) {
    const tenths = probabilities.map(x=>x*10)
    const floor = tenths.map(Math.floor)
    const order = tenths.map((x,i)=>({i,rem:x-floor[i]})).sort((a,b)=>b.rem-a.rem||a.i-b.i)
    const remain = 1000-floor.reduce((a,b)=>a+b,0)
    for(let i=0;i<remain;i++) floor[order[i].i]++
    return floor.map(x=>x/10)
  }
  // Display-only: compare observed counts with the selected theoretical setting.
  function evidenceStyle(n,k,ds,i){
    if(!Number.isFinite(n)||n<=0||!Number.isFinite(k)||k<0||k>n||!ds||ds.every(d=>d===ds[0]))return ''
    const p=1/ds[i],mu=n*p,sd=Math.sqrt(n*p*(1-p))
    if(k===0&&Math.min(...ds)>=100)return ''
    if(p===0)return k>0?' style="color:#f87171" title="基準値では出現しない項目"':''
    const z=sd>0?(k-mu)/sd:0
    return z>=1?' style="color:#4ade80" title="基準値より多い"':z<=-2&&mu>=5?' style="color:#f87171" title="基準値より大幅に少ない"':''
  }
  function analyze(v) {
    for (const [k,n] of Object.entries(v)) {
      if (n != null && (!Number.isSafeInteger(n) || n < 0 || n > 999999))
        return {error:labels[k]+'を0〜999,999の整数で入力してください。'}
    }
    if (!v.games) return {error:'総プレイ数を1G以上で入力してください。'}
    const bbGames = v.override ?? autoGames(v)
    const total = v.bb != null && v.rb != null ? v.bb+v.rb : null
    if (v.bb===0 && (v.special>0 || bbGames>0)) return {error:'総BBが0回です。特殊赤7BBとBB中の対象G数を確認してください。'}
    const sections = groups.map(({label,keys},i) => {
      const trials = i===2 ? bbGames : v.games
      const used = keys.filter(k=>v[k]!=null)
      const sum = used.reduce((s,k)=>s+v[k],0)
      return {label,keys,used,trials,sum}
    })
    for (const g of sections) {
      if (g.trials!=null && g.sum>g.trials) return {error:g.label+'の合計回数が対象G数を超えています。'}
    }
    if (sections[2].used.length && bbGames==null)
      return {error:'BB中の比較には、総BBと特殊赤7BBの両方（0回も入力）、またはBB中の対象G数が必要です。'}
    if (!sections.some(g=>g.trials && g.used.some(k=>k!=='cherryA')))
      return {error:'総BB回数やRB回数など、設定差のある項目を1つ以上入力してください。'}
    const logGroups = sections.map(g=>relativeLogs(g.keys,g.trials,v))
    sections.forEach((g,i)=>g.score=relative(logGroups[i]))
    const probabilities = combinedProbabilities(logGroups)
    return {total,bbGames,sections,probabilities,percentages:roundedPercentages(probabilities)}
  }

  // どの画像も端末内でデコード。数字の照合用に小さな切り抜きだけを残す。
  async function scan(file) {
    const url = URL.createObjectURL(file)
    const img = new Image(), canvas = document.createElement('canvas')
    try {
      await new Promise((resolve,reject)=>{
        img.onload = resolve
        img.onerror = reject
        img.src = url
      })
      const scale = Math.min(1, 1000/img.naturalWidth, 6200/img.naturalHeight)
      const w = canvas.width = Math.round(img.naturalWidth*scale)
      const h = canvas.height = Math.round(img.naturalHeight*scale)
      const ctx = canvas.getContext('2d',{willReadFrequently:true})
      ctx.drawImage(img,0,0,w,h)
      const result = ThunderOCR.read(ctx.getImageData(0,0,w,h))
      if (!result) return null
      const previews = {}
      for (const [key,[x,y,width,height]] of Object.entries(result.crops)) {
        const part = document.createElement('canvas')
        part.width=width
        part.height=height
        part.getContext('2d').drawImage(canvas,x,y,width,height,0,0,width,height)
        part.setAttribute('aria-label',labels[key]+'の元画像')
        previews[key]=part
      }
      return {...result,previews}
    } finally {
      URL.revokeObjectURL(url)
      img.src=''
      canvas.width=canvas.height=0
    }
  }

  // タブを行き来しても、この画面を閉じるまでは入力値を保つ。
  let panel
  function mount(view) {
    if (!panel) panel = createPanel()
    view.replaceChildren(panel)
  }
  function createPanel() {
    const root = document.createElement('div')
    root.id = 'thunder'
    const find = selector => root.querySelector(selector)
    const icon = '<svg viewBox="0 0 24 24" width="21" height="21" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8V5a2 2 0 0 1 2-2h3m8 0h3a2 2 0 0 1 2 2v3m0 8v3a2 2 0 0 1-2 2h-3m-8 0H5a2 2 0 0 1-2-2v-3M3 12h18M8 8h8M8 16h5"/></svg>'
    const field = k => `
      <label class="tv-field" data-key="${k}">
        <span>${labels[k]}</span>
        <span class="tv-crop"></span>
        <span class="tv-input">
          <input type="text" name="${k}" inputmode="numeric" autocomplete="off" placeholder="—" aria-label="${labels[k]}">
          <small>${k==='games'||k==='override'?'G':'回'}</small>
        </span>
      </label>`
    root.innerHTML = `
      <section class="tv-start">
        <div class="row"><h2>スマスロ サンダーV</h2><small class="tv-badge">β版</small></div>
        <p>ユニメモの遊技履歴を読み込むか、下の欄に回数を入力してください。</p>
        <button type="button" class="save" id="tv-choose">${icon}ユニメモ画像を選ぶ</button>
        <input type="file" accept="image/*" hidden id="tv-photo" aria-label="ユニメモ画像">
        <small>「基本情報」から「リーチ目スコア」まで入った縦長の画像に対応。画像は端末内だけで処理します。</small>
        <p role="status" id="tv-message"></p>
      </section>
      <form novalidate>
        <div class="row"><h2>実戦データ</h2><button type="button" id="tv-clear">クリア</button></div>
        <p>空欄は集計から除外。出なかった役は 0 を入力。</p>
        <div class="tv-primary">${field('games')}<div class="tv-sum">ボーナス合算<strong id="tv-total">—</strong></div></div>
        <div class="grid">${field('bb')}${field('rb')}</div>
        <h3>通常時の小役</h3>
        <div class="grid">${groups[1].keys.map(field).join('')}</div>
        <h3>BB中の小役</h3>
        <div class="grid">${field('special')}${groups[2].keys.map(field).join('')}</div>
        <details class="tv-formula"><summary>BB中の対象G数 <strong id="tv-trials">—</strong></summary>
          <p>（総BB回数 ＋ 特殊赤7BB回数）× 15G で計算します。特殊赤7BBはボーナス合算には加えません。</p>
          ${field('override')}<small>実際の対象G数が違うときだけ入力。空欄に戻すと自動計算します。</small>
        </details>
        <p id="tv-error" role="alert"></p>
        <button class="save" type="submit">数値を確認して比較する</button>
        <small>入力内容は収支に加算されません。再読み込みで消えます。</small>
      </form>
      <div id="tv-result" tabindex="-1" hidden></div>
      <details class="tv-notes">
        <summary>計算方法と参照先</summary>
        <p>設定1・2・5・6の公表値を使い、各グループで入力した役とそれ以外の回数を多項分布で比較します。最も尤度の高い設定を100として、ほかの設定の尤度を相対表示します。</p>
        <p>総合判別は設定1・2・5・6を等しく仮定し、3グループの尤度を掛け合わせた値を合計100%にします。通常小役とボーナスは同時成立するため、独立とみなした近似です。設定配分や役の相関は反映していません。ボーナス合算と設定差のないチェリーAは表示のみです。実測の分母は小数第1位まで表示します。</p>
        <p><a href="https://1geki.jp/slot/l_thunder_v/0/" target="_blank" rel="noopener noreferrer">一撃 ｜ 設定別のボーナス・小役確率</a><br>
        <a href="https://nana-press.com/kaiseki/machine/1106/34188/" target="_blank" rel="noopener noreferrer">ななプレス ｜ ボーナス・通常小役確率</a><br>
        <a href="https://seven.noor.jp/judge?s=thunderv_sm" target="_blank" rel="noopener noreferrer">セブンノア ｜ BB中の対象G数</a></p>
      </details>`

    const f = find('form'), file = find('#tv-photo'), choose = find('#tv-choose')
    const result = find('#tv-result'), message = find('#tv-message'), error = find('#tv-error')
    const fieldKeys = Object.keys(labels)
    function values() {
      return Object.fromEntries(fieldKeys.map(k=>{
        const s = f.elements[k].value.normalize('NFKC').trim()
        return [k, s==='' ? null : /^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(s) ? Number(s.replaceAll(',','')) : NaN]
      }))
    }
    function preview() {
      const v = values()
      result.hidden = true
      error.textContent = ''
      const n = v.override ?? autoGames(v)
      find('#tv-trials').textContent = n!=null && Number.isSafeInteger(n) ? fmt(n)+'G'+(v.override!=null?'（手動）':'') : '—'
      const total = v.bb+v.rb
      find('#tv-total').textContent = v.bb!=null && v.rb!=null && total<=v.games && v.games>0 ? rate(v.games,total) : '—'
    }
    function clearForm() {
      f.reset()
      find('.tv-formula').open = false
      message.textContent = ''
      root.querySelectorAll('.tv-crop').forEach(node=>node.replaceChildren())
      root.querySelectorAll('.tv-missing').forEach(node=>node.classList.remove('tv-missing'))
      file.value = ''
      result.replaceChildren()
      preview()
    }
    const filled = () => fieldKeys.some(k=>f.elements[k].value!=='')
    find('#tv-clear').onclick = () => {
      if (!filled() || confirm('設定推測の入力だけを消去しますか？')) clearForm()
    }
    f.oninput = e => {
      const input = e.target
      if (/^0+\d/.test(input.value)) input.value=input.value.replace(/^0+(?=\d)/,'')
      const label = input.closest('.tv-field')
      if (label) label.classList.toggle('tv-missing',!input.value && !!label.querySelector('canvas'))
      preview()
    }
    choose.onclick = () => file.click()
    file.onchange = async () => {
      const image = file.files[0]
      if (!image) return
      file.value = ''
      choose.disabled = true
      message.textContent='端末内で数字を読み取っています…'
      message.className=''
      try {
        const result = await scan(image)
        if (!result) {
          message.className = 'tv-alert'
          message.textContent='この画像では表を確認できませんでした。サンダーVの縦長の遊技履歴を選ぶか、手入力してください。入力済みの数字はそのままです。'
          return
        }
        if (filled() && !confirm('設定推測の入力を新しい画像の数字に入れ替えますか？')) {
          message.textContent='前の入力を残しました。'
          return
        }
        clearForm()
        const {values,previews,warnings} = result
        const keys = fieldKeys.filter(k=>k!=='override')
        for (const k of keys) {
          const row = find('[data-key="'+k+'"]')
          f.elements[k].value = values[k] ?? ''
          if (previews[k]) row.querySelector('.tv-crop').append(previews[k])
          if (values[k]==null) row.classList.add('tv-missing')
        }
        const missing = keys.filter(k=>values[k]==null)
        message.className = missing.length || warnings.length ? 'tv-alert' : 'tv-ok'
        message.textContent = [
          Object.keys(values).length+' / '+keys.length+' 項目を読み取りました。',
          ...warnings,
          missing.length ? '未読取り：'+missing.map(k=>labels[k]).join('、')+'。' : '',
          '元画像と照らし合わせて、違う数字を直してください。'
        ].join('')
        preview()
      } catch {
        message.className='tv-alert'
        message.textContent='読み取れませんでした。PNG・JPEGで再度試すか、手入力してください。'
      } finally {
        choose.disabled=false
      }
    }
    f.onsubmit = e => {
      e.preventDefault()
      const v = values(), data=analyze(v)
      if (data.error) {
        result.hidden=true
        error.textContent=data.error
        return
      }
      error.textContent=''
      renderResult(result,v,data)
      result.hidden=false
      result.focus({preventScroll:true})
      result.scrollIntoView({block:'start'})
    }
    return root
  }

  function renderResult(result,v,{sections,total,bbGames,probabilities,percentages}) {
    function scoreCell(group,i) {
      if (!group.score) return '<td>—</td>'
      const n = group.score[i]
      const text = n===100 ? '100' : n<1 ? '&lt;1' : n>=99.5 ? '&gt;99' : Math.round(n)
      return `<td class="${n===100?'tv-best':''}">${text}<span class="tv-track"><i style="width:${n.toFixed(3)}%"></i></span></td>`
    }
    const meta = [fmt(v.games)+'G', total==null ? null : '合算 '+rate(v.games,total),
      bbGames && sections[2].used.length ? 'BB中 '+fmt(bbGames)+'G' : null].filter(Boolean)
    const best = Math.max(...probabilities)
    result.innerHTML = `
      <section class="tv-result-heading">
        <div class="row"><h2>設定推測結果</h2><button type="button" class="tv-edit">修正する</button></div>
        <p class="tv-meta">${meta.join(' ・ ')}</p>
        <div class="tv-mode" role="group" aria-label="表示切替">
          <button type="button" aria-pressed="true" aria-controls="tv-overall">総合判別</button>
          <button type="button" aria-pressed="false" aria-controls="tv-items">項目別分析</button>
        </div>
        <div id="tv-overall">
          <div class="tv-prob-list" aria-label="各設定の推定割合">
            ${settings.map((s,i)=>`<div class="tv-prob-row${probabilities[i]===best?' tv-best':''}">
              <span>設定${s}</span>
              <span class="tv-prob-track" aria-hidden="true"><i style="width:${probabilities[i].toFixed(4)}%"></i></span>
              <strong>${percentages[i].toFixed(1)}<small>%</small></strong>
            </div>`).join('')}
          </div>
          <div class="tv-prob-total"><span>合計</span><strong>100.0%</strong></div>
          <p>全設定を均等と仮定した推定割合です。小役とボーナスの同時成立は考慮していない近似値のため、実際の設定を保証しません。丸めで0%・100%になる場合もあります。</p>
        </div>
        <div id="tv-items" hidden>
          <h3>設定別の近さ</h3>
          <table class="tv-scores" aria-label="項目別の相対尤度">
          <thead><tr><th>設定</th>${sections.map(s=>'<th>'+s.label+'</th>').join('')}</tr></thead>
          <tbody>${settings.map((s,i)=>'<tr><th scope="row">'+s+'</th>'+sections.map(g=>scoreCell(g,i)).join('')+'</tr>').join('')}</tbody>
        </table>
          <p>列ごとに実測と最も合う設定が <em>100</em>。近い値が並ぶほど区別がつきにくく、短い実戦ほど結果はぶれます。数値は設定の確率や勝率を表しません。</p>
        </div>
      </section>
      <section id="tv-detail-section" hidden>
        <h2>実測と公表値</h2>
        <div class="tv-ref" role="group" aria-label="比較する設定">
          ${settings.map(s=>'<button type="button">設定'+s+'</button>').join('')}
        </div>
        <table class="tv-detail"></table>
        <p>緑＝比較設定より多い、赤＝大幅に少ない、白＝標準・判断保留。希少役の0回は赤にしません。「—」は対象外・未入力。チェリーAは設定差なし。合算は総BBとRBの両方を入力したときに表示します。</p>
        <button type="button" class="tv-edit">入力に戻る</button>
      </section>`
    result.querySelectorAll('.tv-edit').forEach(btn=>btn.onclick=()=>panel.querySelector('form').scrollIntoView({block:'start'}))
    const modes = result.querySelectorAll('.tv-mode button')
    function switchMode(detail) {
      modes.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===Number(detail))))
      result.querySelector('#tv-overall').hidden=detail
      result.querySelector('#tv-items').hidden=!detail
      result.querySelector('#tv-detail-section').hidden=!detail
    }
    modes.forEach((b,i)=>b.onclick=()=>switchMode(i===1))
    switchMode(false)
    const buttons = result.querySelectorAll('.tv-ref button')
    function show(i) {
      buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)))
      const row = (name,k,trials,n) => `<tr><th scope="row">${name}</th><td${evidenceStyle(trials,n,denominators[k],i)}>${rate(trials,n)}</td><td>1/${denominators[k][i].toFixed(1)}</td></tr>`
      result.querySelector('.tv-detail').innerHTML =
        '<thead><tr><th>項目</th><th>実測</th><th>設定'+settings[i]+'</th></tr></thead><tbody>'+
        sections.map((s,j)=>'<tr class="tv-sub"><th colspan="3">'+s.label+'　'+(s.trials!=null?fmt(s.trials)+'G':'—')+'</th></tr>'+
          s.keys.map(k=>row(labels[k].replace('BB中','').replace('回数',''),k,s.trials,v[k])).join('')+
          (j===0?row('合算','combined',v.games,total):'')).join('')+'</tbody>'
    }
    buttons.forEach((b,i)=>b.onclick=()=>show(i))
    show(probabilities.indexOf(best))
  }
  return {mount,analyze,rate,scan}
})()
if (typeof module !== 'undefined') module.exports = Thunder
