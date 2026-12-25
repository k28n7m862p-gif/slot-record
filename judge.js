// 機種追加用。収支履歴や既存サンダーの計算は変更しない。
const SlotJudge = (() => {
  const standard=[1,2,5,6]
  const f=(key,label,p)=>({key,label,p})
  const g=(name,fields,trials='games',label='対象G数')=>({name,fields,trials,label})
  const bonus=(bb,rb)=>g('ボーナス',[f('bb','総BB',bb),f('rb','RB',rb)])
  const models={
    hanabi:{name:'新ハナビ',sources:['https://1geki.jp/slot/s_shinhanabi/0/','https://1geki.jp/slot/s_shinhanabi/4/'],groups:[
      bonus([277.7,268.6,256,248.2],[356.2,331,306.2,280.1]),
      g('通常小役',[f('bellA','風鈴A',[15.3,14.9,14.5,14.1]),f('bellB','風鈴B',[15.3,15.6,15.3,15.1]),f('melonA','氷A',[52.9,53.5,49.6,50.8]),f('melonB','氷B',[1638.4,1638.4,1638.4,1638.4]),f('cherryA1','チェリーA1',[99.4,99.4,99.3,99.3]),f('cherryA2','チェリーA2',[21,19.3,20.6,19.9]),f('cherryB','チェリーB',[282.5,281.3,276.5,274.2])]),
      g('花火チャレンジ',[f('rtA','ハズレ',[6,5.8,5.3,5.1])],'rtAG','花火チャレンジG数'),
      g('花火GAME',[f('rtB','ハズレ',[13.4,12.4,10.1,9.5])],'rtBG','花火GAME G数'),
      g('BB中',[f('bbSlant','風鈴斜め揃い',[11,9,11,9]),f('bbBreak','バラケ目',[16384,16384,16384,655.4])],'bbG','BB中の対象G数'),
      g('RB中',[f('rbOne','1枚役',[8,8,7,7]),f('rbMiss','ハズレ',[Infinity,Infinity,376.6,376.6])],'rbG','RB中の対象G数')
    ]},
    versus:{name:'バーサスリヴァイズ',sources:['https://1geki.jp/slot/s_versus_rexse/0/','https://p-town.dmm.com/machines/4033'],groups:[
      bonus([292.6,284.9,275.4,264.3],[374.5,341.3,319.7,292.6]),
      g('通常小役',[f('bellA','ベルA',[10.9,10.7,10.5,10.2]),f('bellB','ベルB',[20.9,21.2,20.3,20.6]),f('melonA','スイカA',[74.5,70.6,72.5,68.8]),f('melonB','スイカB',[218.5,218.5,218.5,218.5]),f('cherryA','チェリーA',[119.2,119.2,119.2,118.9]),f('cherryB','チェリーB',[56.2,57.7,53.1,54.4])]),
      g('VS CHANCE',[f('rtA','ハズレ',[5,4.9,4.6,4.5])],'rtAG','VS CHANCE G数'),
      g('VS GAME',[f('rtB','ハズレ',[10.1,9.4,8.7,8.1])],'rtBG','VS GAME G数'),
      g('BB中',[f('bbCherry','チェリー＋ベル揃い',[11.1,8.9,11.1,8.9]),f('bbMiss','チェリー＋ベルハズレ',[256,128,256,128]),f('bbMiddle','中段チェリー',[16384,16384,16384,897.8])],'bbG','BB中の対象G数'),
      g('RB中',[f('rbOne','1枚役',[8,8,7,7]),f('rbMiss','3連Xハズレ',[Infinity,Infinity,376.6,376.6])],'rbG','RB中の対象G数')
    ]},
    alex:{name:'アレックス ブライト',sources:['https://1geki.jp/slot/lb_arexbright/0/','https://1geki.jp/slot/lb_arexbright/4/','https://seven.noor.jp/judge?s=arex_bright'],groups:[
      bonus([309.1,303.4,295.2,287.4],[428.3,409.6,366.1,312.1]),
      g('通常小役',[f('feather','羽合算',[13.4,13,12.6,12.2]),f('bird','羽鳥（3枚役）',[40.5,38.1,39.2,38.3]),f('cherryA1','チェリーA1',[99.8,99.8,99.8,99.8]),f('cherryA2','チェリーA2',[39.5,39.7,36.3,36]),f('cherryB','チェリーB',[82.6,82.1,78.8,76.7])]),
      g('BB中 前半・鳥BB',[f('bbBirdA','羽鳥A',[4,4,4,4]),f('bbBirdB','羽鳥B',[16.7,20,14.3,16.7]),f('bbBirdC','羽鳥C',[10922.7,372.4,744.7,372.4])],'bbG','BB前半・鳥BB 対象G数')
    ],extra:[{key:'birdBB',label:'鳥BB回数（その他欄）'}]},
    taco:{name:'スマスロ タコスロ',sources:['https://1geki.jp/slot/l_taco/0/'],manual:true,groups:[
      bonus([324.4,318.1,309.1,297.9],[352.3,336.1,312.1,300.6]),
      g('通常小役',[f('plum','プラム',[9.8,9.7,9.4,9]),f('melon','スイカ合算',[60,56.2,53,50]),f('cherry','チェリー合算',[22.9,21.9,21,20.1])])
    ]}
  }
  models.disc={
    name:'ディスクアップ ULTRAREMIX',
    intro:'同じ実戦のクイックマイスロ画像をまとめて選択。重複は加算しません。ゲーム数はボーナス中を除き、DT・DJを含めます。小役はボーナス中を含む別のG数で集計します。画像は端末内で処理します。',
    sources:['https://1geki.jp/slot/l_discup_ur/0/','https://jugg-lab.com/tool/aslot_discup_ur'],
    groups:[
      bonus([287.2,284.3,273.8,260.9],[495.3,477.2,398.6,334.1]),
      g('小役（ボーナス中を含む）',[f('three','3枚役',[13.7,13.4,12.9,12.6]),f('water','スイカ合算',[49.3,49,47.5,45.7])],'roleG','小役対象G数')
    ]
  }
  models.lyco={
    name:'スマスロ リコリス・リコイル',manual:true,settings:[1,2,3,4,5,6],
    intro:'通常時のデータを手入力。ATは初当たりのみ。ATとCZの両方を入力した場合、CZは項目別表示のみです。共通15枚ベルはCZ・AT・ボーナスを除く通常時のみ数え、同じ区間を計測した場合に入力してください。',
    sources:['https://nana-press.com/kaiseki/machine/1166/37201/','https://p.hisshobon.jp/machine/4770/1/116079'],
    groups:[
      g('AT初当たり',[f('at','AT初当たり',[328.8,323.4,312.1,288.3,271.6,256.7])]),
      g('CZ',[f('cz','CZ突入',[198.7,196.9,191.3,183.3,175.9,169.4])]),
      g('通常時の小役',[f('bell','共通15枚ベル',[95.8,95.8,95.8,87.6,83.2,79.1])])
    ]
  }
  models.smartHanabi={
    name:'スマスロ ハナビ',
    intro:'ユニメモの縦長の全体画像を端末内で読み取ります。RTは各区間の合計G数を使用。ハズレ確率はDMMぱちタウン独自調査値（参考資料3）です。計算から外す場合はハズレ回数を空欄にしてください。',
    sources:['https://p.hisshobon.jp/vpage/2749/4','https://hisshobon.com/machineinfo/88904/','https://p-town.dmm.com/specials/4803'],
    groups:[
      bonus([297.9,292.6,284.9,273.1],[394.8,358.1,313.6,282.5]),
      g('小役',[f('bellA','風鈴A',[12.9,12.5,12.1,11.5]),f('bellB','風鈴B',[38.4,38.7,36.2,34.5]),f('melonA','氷A',[46.3,47.3,46.2,47.4]),f('melonB','氷B',[1560.4,1560.4,1560.4,1560.4]),f('cherryA1','チェリーA1',[99.4,99.4,99.3,99.3]),f('cherryA2','チェリーA2',[21,19.4,20.5,19.6]),f('cherryB','チェリーB',[307.7,306.2,300.6,297.9])]),
      g('花火チャレンジ（調査値）',[f('rtA','ハズレ',[4.7,4.5,4.3,4.2])],'rtAG','花火チャレンジ合計G数'),
      g('花火GAME（調査値）',[f('rtB','ハズレ',[6.4,6,5.4,5.4])],'rtBG','花火GAME合計G数')
    ]
  }
  function rounds(probs){
    const a=probs.map(x=>Math.floor(x*1000))
    const order=probs.map((p,i)=>({i,r:p*1000-a[i]})).sort((a,b)=>b.r-a.r||a.i-b.i)
    const rem=1000-a.reduce((x,y)=>x+y,0)
    for(let i=0;i<rem;i++)a[order[i].i]++
    return a.map(x=>x/10)
  }
  function probs(logs){
    const best=Math.max(...logs)
    if(!Number.isFinite(best))return null
    const w=logs.map(x=>Math.exp(x-best)),sum=w.reduce((a,b)=>a+b,0)
    return w.map(x=>x/sum)
  }
  function countTerm(count,p){return count===0?0:p>0?count*Math.log(p):-Infinity}
  // Display-only: compare observed counts with the selected theoretical setting.
  function evidenceStyle(n,k,ds,i){
    if(!Number.isFinite(n)||n<=0||!Number.isFinite(k)||k<0||k>n||!ds||ds.every(d=>d===ds[0]))return ''
    const p=1/ds[i],mu=n*p,sd=Math.sqrt(n*p*(1-p))
    if(k===0&&Math.min(...ds)>=100)return ''
    if(p===0)return k>0?' style="color:#f87171" title="基準値では出現しない項目"':''
    const z=sd>0?(k-mu)/sd:0
    return z>=1?' style="color:#4ade80" title="基準値より多い"':z<=-2&&mu>=5?' style="color:#f87171" title="基準値より大幅に少ない"':''
  }
  function analyze(id,v){
    const model=models[id]
    if(!model)return {error:'機種を選択してください。'}
    for(const n of Object.values(v))if(n!=null&&(!Number.isSafeInteger(n)||n<0||n>999999))return {error:'0〜999,999の整数を入力してください。'}
    if(!v.games)return {error:id==='lyco'?'通常時のG数を入力してください。':'総プレイ数を入力してください。'}
    const settings=model.settings||standard
    if(id==='disc'&&v.roleG!=null&&v.roleG<v.games)return {error:'小役対象G数はゲーム数以上にしてください。'}
    if(id==='smartHanabi'&&(v.rtAG??0)+(v.rtBG??0)>v.games)return {error:'RTの合計G数が総プレイ数を超えています。'}
    const sections=[],skipped=[]
    let used=0
    for(const group of model.groups){
      const reference=id==='lyco'&&group.name==='CZ'&&v.at!=null
      if(reference&&v.cz!=null)skipped.push('CZ（ATと重複するため参考表示）')
      const n=v[group.trials], fields=group.fields.filter(f=>v[f.key]!=null)
      if(!fields.length)continue
      if(n==null){skipped.push(group.name+'（対象G数なし）');continue}
      const total=fields.reduce((s,f)=>s+v[f.key],0)
      if(total>n)return {error:group.name+'の回数合計が対象G数を超えています。'}
      if(!n)continue
      const logs=settings.map((_,i)=>{
        let p=1,log=0
        for(const f of fields){const q=1/f.p[i];p-=q;log+=countTerm(v[f.key],q)}
        return log+countTerm(n-total,p)
      })
      if(!probs(logs))return {error:group.name+'の入力と解析値が一致しません。'}
      const informative=fields.some(f=>new Set(f.p).size>1)
      if(informative)used++
      const max=Math.max(...logs)
      sections.push({...group,n,fields,logs:reference?logs.map(()=>0):logs,scores:logs.map(x=>Math.exp(x-max)*100)})
    }
    if(!used)return {error:'設定差のある項目を1つ以上入力してください。'}
    const overall=probs(settings.map((_,i)=>sections.reduce((a,s)=>a+s.logs[i],0)))
    if(!overall)return {error:'入力された内容の組み合わせを確認してください。'}
    return {percentages:rounds(overall),sections,skipped}
  }
  // 表示確率は小数第1位に丸められるため、逆算時は成立し得る整数Gの範囲も保持。
  function inferTrials(count,rate){
    if(!Number.isSafeInteger(count)||count<=0||!Number.isFinite(rate)||rate<1)return null
    const lo=Math.max(count,Math.ceil(count*(rate-.05)-1e-8))
    const hi=Math.ceil(count*(rate+.05)-1e-8)-1
    if(hi<lo||hi>999999)return null
    return {value:Math.min(hi,Math.max(lo,Math.round(count*rate))),lo,hi}
  }
  function automaticTrials(id,v,rates={}){
    const out={},valid=n=>Number.isSafeInteger(n)&&n>=0&&n<=999999
    const add=(k,value,source)=>{if(valid(value))out[k]={value,source}}
    const fromRate=(key,count)=>{
      const r=inferTrials(v[count],rates[count])
      if(r)add(key,r.value,'表示確率から逆算'+(r.lo===r.hi?'（'+r.lo+'G）':'（'+r.lo+'〜'+r.hi+'G、代表値）'))
      return r
    }
    if(id==='hanabi'||id==='versus'){
      if(valid(v.bb))add('bbG',v.bb*(id==='hanabi'?29:25),'BB完走・通常の手順を前提')
      fromRate('rtAG','rtA');fromRate('rtBG','rtB')
      const r=fromRate('rbG','rbOne')
      if(valid(v.rb)&&valid(v.rbOne)&&(v.rbMiss==null||valid(v.rbMiss))&&(v.rbPank==null||valid(v.rbPank))){
        const miss=v.rbMiss??0,pank=v.rbPank??0
        const n=8*v.rb+v.rbOne+miss-pank
        if(pank<=v.rb&&n>=8*(v.rb-pank)+12*pank&&n<=12*v.rb){
          if(!r||n>=r.lo&&n<=r.hi)add('rbG',n,'8入賞＋1枚役・ハズレ−パンク（'+pank+'回）で推定'+(v.rbMiss==null?'・ハズレ未入力は0扱い':'')+(v.rbPank==null?'・パンク未入力は0扱い':'')+(pank?'・各パンク1入賞不足を仮定':''))
          else out.rbG.source+='・回数からの推定と不一致。要確認'
        }
      }
    }else if(id==='alex'&&valid(v.bb)&&valid(v.birdBB)){
      add('bbG',(v.bb+v.birdBB)*15,'BB前半・鳥BBの完走を前提')
    }
    if(id==='disc'){
      // マイスロの小数第2位までの表示から、表示誤差を±0.01として共通範囲を推定。
      let lo=Math.max(1,v.games||0),hi=999999,seen=false
      for(const k of ['three','water']){
        const d=rates[k],n=v[k]
        if(!valid(n)||!n||!Number.isFinite(d)||d<1)continue
        seen=true
        lo=Math.max(lo,Math.ceil(n*(d-.01)-1e-7))
        hi=Math.min(hi,Math.floor(n*(d+.01)+1e-7))
      }
      if(seen&&lo<=hi)add('roleG',Math.floor((lo+hi)/2),'表示確率から概算（誤差±0.01）'+(lo===hi?'':'（'+lo+'〜'+hi+'G）'))
    }
    return out
  }
  const panels={}
  let selected='thunder',wrapper
  function mount(view){
    if(!wrapper){
      wrapper=document.createElement('div')
      wrapper.innerHTML='<section style="margin-bottom:8px;padding-bottom:6px"><label for="judge-machine">設定推測する機種</label><select id="judge-machine"></select></section><div id="judge-body"></div>'
      const sel=wrapper.querySelector('select')
      sel.innerHTML=[['thunder','スマスロ サンダーV'],...Object.entries(models).map(([k,v])=>[k,v.name])].map(([k,n])=>'<option value="'+k+'">'+n+'</option>').join('')
      sel.onchange=()=>{selected=sel.value;show()}
    }
    view.replaceChildren(wrapper);show()
    function show(){
      const body=wrapper.querySelector('#judge-body')
      if(selected==='thunder')return Thunder.mount(body)
      if(!panels[selected])panels[selected]=createPanel(selected)
      body.replaceChildren(panels[selected])
    }
  }
  async function scan(file,id){
    const url=URL.createObjectURL(file),img=new Image(),canvas=document.createElement('canvas')
    try{
      await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=reject;img.src=url})
      const scale=Math.min(1,1000/img.naturalWidth,7200/img.naturalHeight)
      const w=canvas.width=Math.round(img.naturalWidth*scale),h=canvas.height=Math.round(img.naturalHeight*scale)
      const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0,w,h)
      const r=(id==="disc"?MySlot:ThunderOCR).read(ctx.getImageData(0,0,w,h),id)
      if(!r)return null
      const previews={}
      for(const [k,[x,y,cw,ch]] of Object.entries(r.crops)){
        const cv=document.createElement('canvas');cv.width=cw;cv.height=ch
        cv.getContext('2d').drawImage(canvas,x,y,cw,ch,0,0,cw,ch)
        cv.setAttribute('aria-label','読み取り元の数字');previews[k]=cv
      }
      return {...r,previews}
    }finally{URL.revokeObjectURL(url);img.src='';canvas.width=canvas.height=0}
  }
  function createPanel(id){
    const model=models[id],root=document.createElement('div');root.id='thunder'
    const settings=model.settings||standard
    if(settings.length===6)root.className='tv-six'
    const $=q=>root.querySelector(q)
    const field=(key,label,isG=false)=>'<label class="tv-field" data-key="'+key+'"><span>'+label+'</span><span class="tv-crop"></span><span class="tv-input"><input type="text" name="'+key+'" inputmode="numeric" autocomplete="off" placeholder="—" aria-label="'+label+'"><small>'+(isG?'G':'回')+'</small></span></label>'
    root.innerHTML='<section class="tv-start"><h2>'+model.name+'</h2><p>'+ (model.intro||(model.manual?'手入力で記録を比較できます。画像読み取りは未対応です。':'ユニメモの全体画像を読み取り、入力欄に反映します。画像は端末内で処理します。'))+'</p>'+ (model.manual?'':'<input type="file" accept="image/*" id="judge-file" '+(id==='disc'?'multiple':'')+' hidden><button type="button" id="judge-pick" class="save">'+(id==='disc'?'マイスロ画像を選ぶ（複数可）':'ユニメモ画像を読み取る')+'</button><p id="judge-note" role="status"></p>')+'</section><form novalidate><h2>実測データ</h2><p>未計測は空欄、計測して0回なら0。対象G数が不明な項目は総合判別から除外します。</p>'+field('games',id==='lyco'?'通常時のG数':id==='disc'?'マイスロのゲーム数':'総プレイ数',true)+model.groups.map((gr,i)=>'<h3>'+gr.name+'</h3>'+(gr.trials==='games'?'':field(gr.trials,gr.label,true))+'<div class="grid">'+gr.fields.map(f=>field(f.key,f.label)).join('')+'</div>'+ (id==='alex'&&gr.trials==='bbG'?'<div class="grid">'+model.extra.map(f=>field(f.key,f.label)).join('')+'</div><button type="button" id="judge-alex-g">BB対象G数を計算（完走時）</button><p>総BB＋その他欄の鳥BBを15Gずつで計算。途中終了時は実際のG数に修正してください。</p>':'')).join('')+'<button type="submit" class="save">設定別の割合を計算</button><button type="button" id="judge-clear">入力をクリア</button><p id="judge-error" class="tv-alert" role="alert"></p></form><div id="judge-result" hidden></div><section class="tv-notes"><h3>計算方法と参照値</h3><p>設定'+settings.join('・')+'を均等な事前割合として、公表確率と実測回数を比較します。通常小役・ボーナス・RT等には相関があるため近似値です。実際の設定や将来の結果を保証しません。収支記録とは別で保存されません。</p>'+model.sources.map((url,i)=>'<a href="'+url+'" target="_blank" rel="noopener noreferrer">解析・参考資料 '+(i+1)+'</a><br>').join('')+'</section>'
    const form=$('form'),inputs=[...form.querySelectorAll('input')],result=$('#judge-result'),err=$('#judge-error')
    const get=()=>Object.fromEntries(inputs.map(i=>[i.name,i.value.trim()===''?null:/^\d+$/.test(i.value.trim())?Number(i.value.trim()):NaN]))
    const rates={},automatic=new Map(),manual=new Set()
    const targets=id==='smartHanabi'?[]:model.groups.map(g=>g.trials).filter(k=>k!=='games')
    const hints={}
    function invalidate(){result.hidden=true;err.textContent=''}
    function refreshAuto(){
      const state=get()
      if(form.elements.rbPank)state.rbPank=form.elements.rbPank.value.trim()===''?null:Number(form.elements.rbPank.value)
      const r=automaticTrials(id,state,Object.fromEntries(Object.entries(rates).map(([k,i])=>[k,i.value.trim()===''?NaN:Number(i.value)])))
      for(const key of targets){
        const input=form.elements[key]
        if(!manual.has(key)){
          input.value=r[key]?.value??''
          if(r[key])automatic.set(key,r[key])
          else automatic.delete(key)
        }
        hints[key].textContent=id==='disc'&&!manual.has(key)&&!r[key]?'小役対象G数を入力するか、下の回数と表示確率（小数2桁）を確認してください。':manual.has(key)?'手入力を使用':r[key]?'自動推定：'+r[key].source:'対象G数は手入力できます。'
      }
    }
    if(id==='disc'){
      const grid=document.createElement('div')
      grid.className='grid'
      for(const {key,label} of model.groups[1].fields){
        const item=document.createElement('label')
        item.className='tv-field'
        item.innerHTML='<span>'+label+' 1／</span><span class="tv-input"><input inputmode="decimal" placeholder="例 48.09"></span>'
        rates[key]=item.querySelector('input')
        grid.append(item)
      }
      form.querySelector('button[type=submit]').before(grid)
    }
    const oldButton=$('#judge-alex-g')
    if(oldButton){oldButton.nextElementSibling?.remove();oldButton.remove()}
    for(const key of targets){
      const input=form.elements[key],label=input.closest('label')
      const hint=document.createElement('p');hint.className='tv-auto-note';hints[key]=hint
      const reset=document.createElement('button');reset.type='button';reset.textContent='自動計算に戻す'
      reset.onclick=()=>{manual.delete(key);refreshAuto();invalidate()}
      label.after(hint,reset)
    }
    if(id==='versus'||id==='hanabi'){
      for(const [key,count] of [['rtAG','rtA'],['rtBG','rtB'],['rbG','rbOne']]){
        const label=document.createElement('label');label.className='tv-field tv-rate-field'
        label.innerHTML='<span>'+ (key==='rbG'?'1枚役':'ハズレ')+' の表示確率（1／）</span><span class="tv-crop"></span><span class="tv-input"><input type="text" inputmode="decimal" placeholder="例：6.1" aria-label="表示確率"><small>倍</small></span>'
        const rate=label.querySelector('input');rates[count]=rate
        form.elements[key].closest('label').after(label)
      }
      const label=document.createElement('label');label.className='tv-field'
      label.innerHTML='<span>RBパンク回数（任意）</span><span class="tv-input"><input name="rbPank" type="text" inputmode="numeric" placeholder="0" aria-label="RBパンク回数"><small>回</small></span>'
      form.elements.rbG.closest('label').after(label)
      const note=document.createElement('p');note.textContent='1枚役を獲得しない前提。パンク時は1入賞不足として概算します。実際のG数が分かる場合は上書きしてください。'
      label.after(note)
    }
    form.addEventListener('input',e=>{
      const name=e.target.name
      if(targets.includes(name)){if(e.target.value.trim()==='')manual.delete(name);else manual.add(name)}
      refreshAuto();invalidate()
    })
    function clear(){
      inputs.forEach(i=>i.value='');Object.values(rates).forEach(i=>i.value='')
      if(form.elements.rbPank)form.elements.rbPank.value=''
      manual.clear();automatic.clear()
      root.querySelectorAll('.tv-crop').forEach(c=>c.replaceChildren());refreshAuto();invalidate()
      if($('#judge-note'))$('#judge-note').textContent=''
    }
    $('#judge-clear').onclick=()=>{clear();if($('#judge-file'))$('#judge-file').value=''}
    refreshAuto()
    if(!model.manual){
      const chooser=$('#judge-pick'),file=$('#judge-file'),note=$('#judge-note')
      chooser.onclick=()=>file.click()
      file.onchange=async()=>{
        const selectedFile=file.files[0];if(!selectedFile)return
        chooser.disabled=true;note.textContent='読み取り中…';invalidate()
        try{
          let r
          if(id==='disc'){
            const parts=[]
            for(const image of Array.from(file.files)){
              try{parts.push(await scan(image,id))}catch{parts.push(null)}
            }
            if(parts.some(Boolean))r=MySlot.merge(parts)
          }else r=await scan(selectedFile,id)
          if(!r||!Object.keys(r.values).length){note.textContent='画像を読み取れませんでした。機種と画像の全体表示を確認するか、手入力してください。';return}
          if(inputs.some(i=>i.value.trim()!=='')&&!confirm('設定推測の入力を新しい画像の数字に入れ替えますか？')){note.textContent='前の入力を残しました。';return}
          clear()
          let read=0
          for(const i of inputs){
            const n=r.values[i.name];if(n!=null){i.value=n;read++}
            if(r.previews[i.name])i.closest('label').querySelector('.tv-crop').append(r.previews[i.name])
          }
          for(const [k,i] of Object.entries(rates)){
            if(r.rates?.[k]!=null)i.value=r.rates[k]
            if(r.previews[k+'Rate'])i.closest('label').querySelector('.tv-crop').append(r.previews[k+'Rate'])
          }
          refreshAuto()
          note.textContent=read+'項目を読み取りました。元画像と照合し、誤りや不足を修正してください。'+(r.warnings.length?' '+r.warnings.join(' '):'')
          if(targets.some(k=>form.elements[k].value===''))note.textContent+=' 自動計算できない対象G数は空欄です。'
        }catch(e){note.textContent='画像を開けませんでした。手入力でも利用できます。'}
        finally{chooser.disabled=false;file.value=''}
      }
    }
    form.onsubmit=e=>{
      e.preventDefault();refreshAuto();invalidate()
      const v=get()
      if(form.elements.rbPank&&form.elements.rbPank.value.trim()!==''){
        const p=Number(form.elements.rbPank.value)
        if(!Number.isSafeInteger(p)||p<0||v.rb==null||p>v.rb){err.textContent='RBパンク回数はRB回数以下の整数を入力してください。';return}
      }
      if(Object.values(rates).some(i=>i.value.trim()!==''&&(!Number.isFinite(Number(i.value))||Number(i.value)<1))){err.textContent='表示確率は1以上の数値を入力してください。';return}
      const r=analyze(id,v)
      if(r.error){err.textContent=r.error;return}
      const best=Math.max(...r.percentages)
      const bestIndex=r.percentages.indexOf(best)
      result.innerHTML='<section><h2>設定推測</h2><div class="tv-mode"><button type="button" aria-pressed="true" data-mode="all">総合判別</button><button type="button" aria-pressed="false" data-mode="items">項目別分析</button></div><div data-panel="all"><div class="tv-prob-list">'+settings.map((s,i)=>'<div class="tv-prob-row '+(r.percentages[i]===best?'tv-best':'')+'"><span>設定'+s+'</span><span class="tv-prob-track"><i style="width:'+r.percentages[i]+'%"></i></span><strong>'+r.percentages[i].toFixed(1)+'<small>%</small></strong></div>').join('')+'</div><div class="tv-prob-total"><span>設定別の推定割合</span><b>合計 100.0%</b></div></div><div data-panel="items" hidden>'+r.sections.map(g=>'<h3>'+g.name+'（'+g.n.toLocaleString()+'G）</h3><table class="tv-scores"><thead><tr>'+settings.map(s=>'<th>設定'+s+'</th>').join('')+'</tr></thead><tbody><tr>'+g.scores.map(s=>'<td class="'+(s===100?'tv-best':'')+'">'+s.toFixed(1)+'<span class="tv-track"><i style="width:'+s+'%"></i></span></td>').join('')+'</tr></tbody></table><table class="tv-detail"><thead><tr><th>実測</th><th>回数</th><th>出現率</th></tr></thead><tbody>'+g.fields.map(f=>'<tr><th>'+f.label+'</th><td'+evidenceStyle(g.n,v[f.key],f.p,bestIndex)+'>'+v[f.key]+'</td><td'+evidenceStyle(g.n,v[f.key],f.p,bestIndex)+'>'+(v[f.key]?'1/'+(g.n/v[f.key]).toFixed(1):'0回')+'</td></tr>').join('')+'</tbody></table><details><summary>設定別の基準値</summary><table><thead><tr><th>項目</th>'+settings.map(t=>'<th>'+t+'</th>').join('')+'</tr></thead><tbody>'+g.fields.map(f=>'<tr><th>'+f.label+'</th>'+f.p.map(d=>'<td>'+(Number.isFinite(d)?'1/'+d:'—')+'</td>').join('')+'</tr>').join('')+'</tbody></table></details>').join('')+'<p>色は総合推定の最上位設定（設定'+settings[bestIndex]+'）との比較：緑＝多い、赤＝大幅に少ない、白＝標準・判断保留。希少役の0回は赤にしません。</p><p>各グループの最大尤度を100とした相対値です。</p></div><p>均等な事前割合による近似値。少ないゲーム数では大きく変動します。</p>'+(r.skipped.length?'<p class="tv-alert">判別に未使用：'+r.skipped.join('、')+'</p>':'')+'</section>'
      if(id==='versus'){
        const panel=result.querySelector('[data-panel="all"]')
        const p=r.percentages
        const fmt=n=>n.toFixed(1)+'%'
        panel.insertAdjacentHTML('beforeend','<h3>バーサス詳細判別</h3><table class="tv-detail"><tbody><tr><th>奇数設定（1・5）</th><td>'+fmt(p[0]+p[2])+'</td></tr><tr><th>偶数設定（2・6）</th><td>'+fmt(p[1]+p[3])+'</td></tr><tr><th>設定1・2</th><td>'+fmt(p[0]+p[1])+'</td></tr><tr><th>設定5・6</th><td>'+fmt(p[2]+p[3])+'</td></tr></tbody></table><h3>項目ごとの推定割合</h3><table class="tv-detail"><thead><tr><th>項目</th><th>偶数</th><th>5・6</th></tr></thead><tbody>'+r.sections.flatMap(g=>{const row=(name,q)=>'<tr><th>'+name+'</th><td>'+fmt(100*(q[1]+q[3]))+'</td><td>'+fmt(100*(q[2]+q[3]))+'</td></tr>';const rows=[row(g.name,probs(g.logs))];if(['bbG','rtAG','rtBG','rbG'].includes(g.trials)&&g.fields.length>1)for(const f of g.fields){const q=probs(f.p.map(d=>countTerm(v[f.key],1/d)+countTerm(g.n-v[f.key],1-1/d)));if(q)rows.push(row('・'+f.label,q))}return rows}).join('')+'</tbody></table><p>各項目の割合は均等な事前割合による参考値です。内訳は総合判別に重複加算しません。</p>')
      }
      result.hidden=false
      result.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{
        result.querySelectorAll('[data-mode]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)))
        result.querySelectorAll('[data-panel]').forEach(x=>x.hidden=x.dataset.panel!==b.dataset.mode)
      })
      result.scrollIntoView({behavior:'smooth',block:'start'})
    }
    return root
  }
  return {mount,analyze,models,inferTrials,automaticTrials}
})()
if(typeof module!=='undefined')module.exports=SlotJudge
