#!/usr/bin/env node
'use strict';
/* 《湘語入門指南》產生器 — 只讀 xiang-wiki 語料，不修改任何舊檔 */
const fs = require('fs');
const path = require('path');
const OUT = process.env.GUIDE_OUT || path.join(__dirname, '..', 'docs');
const SRC = process.env.WIKI_DATA || path.join(__dirname, '..', 'data', 'pages.json');
const raw = JSON.parse(fs.readFileSync(SRC, 'utf8'));
const pages = raw.map(p => ({ ...p, short: p.title.replace(/^Wp\/hsn\//, '') }));
const byShort = Object.fromEntries(pages.map(p => [p.short, p]));
const all = pages.map(p => p.content).join('\n');
const cnt = w => all.split(w).length - 1;
const urlOf = s => (byShort[s] || {}).url || 'https://incubator.wikimedia.org/wiki/Wp/hsn';
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------- 詞卡資料 ---------- */
const CATS = { fun: '功能詞', pro: '代詞', q: '疑問詞', place: '時間方位', talk: '動詞／會話' };
const vocab = [
  { w: '亇', cat: 'fun', term: '亇', n: cnt('亇'), mean: '的／之（結構助詞）', ex: '湘語是漢藏語系漢語亇一隻', gl: '＝ 湘語是漢藏語系漢語的一支', src: '湘語' },
  { w: '噠', cat: 'fun', term: '噠', n: cnt('噠'), mean: '了（完成或變化）', ex: '長沙開始有噠村落。', gl: '＝ 長沙開始有了村落。', src: '長沙' },
  { w: '跟噠', cat: 'fun', term: '跟／跟噠', n: cnt('跟'), mean: '和、同（並列）', ex: '今日分成三隻大派系，就是公教、新教跟噠正教', gl: '＝ 今日分成三大派系：公教、新教和正教', src: '基督敎' },
  { w: '隻', cat: 'fun', term: '隻', n: cnt('隻'), mean: '量詞：個、隻', ex: '地球是太陽系肚裡亇一隻行星。', gl: '＝ 地球是太陽系裡面的一顆行星。', src: '地球' },
  { w: '箇', cat: 'fun', term: '箇', n: cnt('箇'), mean: '這、那（指示）', ex: '箇隻頁面還冇翻譯嘎。', gl: '＝ 這個頁面還沒有翻譯。', src: '長沙' },
  { w: '啲', cat: 'fun', term: '啲', n: cnt('啲'), mean: '的、些', ex: '英國本土落於歐陸西北啲不列顛群島', gl: '＝ 英國本土位於歐洲大陸西北的不列顛群島', src: '英國' },
  { w: '冇', cat: 'fun', term: '冇（冇得）', n: cnt('冇'), mean: '沒有', ex: '是世界上最大亇冇得廣告亇網站', gl: '＝ 是世界上最大的沒有廣告的網站', src: '維基百科' },
  { w: '唔', cat: 'fun', term: '唔', n: cnt('唔'), mean: '不', ex: '但已經唔屬于湘語。', gl: '＝ 但已經不屬於湘語。', src: '湘語' },
  { w: '其', cat: 'pro', term: '其', n: cnt('其'), mean: '他／它／牠', ex: '地球像一隻球，其平均亇半徑有6732公里。', gl: '＝ 地球像一個球，它的平均半徑有6732公里。', src: '地球' },
  { w: '我裡', cat: 'pro', term: '我裡／我里', n: cnt('我裡') + cnt('我里'), mean: '我們（城區亦講「我們」）', ex: '我裡講亇「世界」一般就是地球。', gl: '＝ 我們講的「世界」一般就是地球。', src: '地球' },
  { w: '爾', cat: 'pro', term: '爾／汝／爾郎家', n: cnt('爾'), mean: '你／你們', ex: '湘語版亇維基勞爲汝！', gl: '＝ 湘語版的維基謝謝你！', src: '主頁' },
  { w: '麼子', cat: 'q', term: '麼子', n: cnt('麼子'), mean: '什麼', ex: '維基媒體基金會現在還有麼子維基詞典', gl: '＝ 維基媒體基金會現在還有什麼維基詞典', src: '維基百科' },
  { w: '哪個', cat: 'q', term: '哪個', n: cnt('哪個'), mean: '誰；哪個', ex: '是一隻哪個夥能寫亇自由亇網上百科全書', gl: '＝ 是一個誰都能寫的自由網上百科全書', src: '維基百科' },
  { w: '幾多', cat: 'q', term: '幾多', n: cnt('幾多'), mean: '多少（同粵語一樣！）', ex: '古楚語是只跟中原個華夏語有幾多差異個語言。', gl: '＝ 古楚語是與中原華夏語有多少差異的語言。', src: '長沙話' },
  { w: '而今', cat: 'place', term: '而今', n: cnt('而今'), mean: '現在（粵語：而家）', ex: '而今城址一路來冇變。', gl: '＝ 現在城址一直沒有變。', src: '長沙' },
  { w: '高頭', cat: 'place', term: '高頭', n: cnt('高頭'), mean: '上面', ex: '台灣跟福建沿海幾隻小島高頭', gl: '＝ 台灣和福建沿海幾個小島上面', src: '中國' },
  { w: '肚裡', cat: 'place', term: '肚裡', n: cnt('肚裡'), mean: '裡面', ex: '地球是太陽系肚裡亇一隻行星。', gl: '＝ 地球是太陽系裡面的一顆行星。', src: '地球' },
  { w: '箇當', cat: 'place', term: '箇當', n: cnt('箇當'), mean: '這裡', ex: '箇當是用湘語書寫得畀用戶看亇維基百科。', gl: '＝ 這裡是用湘語書寫給用戶看的維基百科。', src: '頭面' },
  { w: '該塊子', cat: 'place', term: '該塊子', n: cnt('該塊子'), mean: '這裡、這個地方', ex: '開始有人類在長沙該塊子活動。', gl: '＝ 開始有人類在長沙這個地方活動。', src: '長沙' },
  { w: '跍得', cat: 'talk', term: '跍得', n: cnt('跍得'), mean: '在、位於、待', ex: '跍得湘東偏北亇位置', gl: '＝ 位於湘東偏北的位置', src: '長沙' },
  { w: '勞慰', cat: 'talk', term: '勞爲／勞慰', n: cnt('勞爲') + cnt('勞慰') + cnt('勞為'), mean: '謝謝、感謝', ex: '湘語人，湘語長益片版亇維基百科勞慰爾郎家！', gl: '＝ 湘語人，湘語長益片版的維基百科謝謝你們！', src: '頭面' },
  { w: '喊噠做', cat: 'talk', term: '喊做／喊噠做', n: cnt('喊噠做') + cnt('喊做'), mean: '叫做', ex: '長沙又喊噠做「星城」', gl: '＝ 長沙又叫做「星城」', src: '長沙' }
];
// 箇當 drop? keep; 我裡/我里 count via cnt('我裡')+cnt('我里') = 2

function vocabCard(v, i) {
  return `<div class="vcard" data-cat="${v.cat}" role="button" tabindex="0" aria-label="${esc(v.term)}，撳一下睇解釋">
  <span class="vcnt">${v.n} 次</span>
  <span class="vcat">${CATS[v.cat]}</span>
  <span class="vw">${esc(v.term)}</span>
  <span class="vhint">撳一下睇意思同例句</span>
  <span class="vbody">
    <b class="vmean">${esc(v.mean)}</b>
    <span class="vex">「${esc(v.ex)}」</span>
    <span class="vgl">${esc(v.gl)}</span>
    <a class="vsrc" href="${urlOf(v.src)}" target="_blank" rel="noopener">語料出處：${esc(v.src)} ↗</a>
  </span>
</div>`;
}
const vocabHtml = vocab.map(vocabCard).join('\n');

/* ---------- 聲調資料 ---------- */
const tones = [
  { name: '陰平', val: '33', sym: 'ˉ', lmd: '長音符', ex: '媽 mō', contour: [3, 3], desc: '平而略高' },
  { name: '陽平', val: '13', sym: '¨', lmd: '分音符', ex: '麻 mä', contour: [1, 3], desc: '由低升到中' },
  { name: '上聲', val: '42（一說 41）', sym: 'ˋ', lmd: '鈍音符', ex: '馬 mò', contour: [4, 2], desc: '由中高降到中低' },
  { name: '陰去', val: '45', sym: 'ˊ', lmd: '銳音符', ex: '怕 phó', contour: [4, 5], desc: '高而再向上' },
  { name: '陽去', val: '21', sym: 'ˇ', lmd: '短音符', ex: '罵 mǒ', contour: [2, 1], desc: '低而下降' },
  { name: '入聲', val: '24', sym: 'h', lmd: '音節後加 h', ex: '抹 moh', contour: [2, 4], desc: '低升；冇塞音韻尾' }
];
function contourSvg(c) {
  const pts = [];
  const mid = c.length === 2 ? [(c[0] + c[1]) / 2] : [];
  const allp = c.length === 2 ? [c[0], mid[0], c[1]] : c;
  allp.forEach((lv, i) => {
    const x = 4 + i * (92 / (allp.length - 1));
    const y = 30 - (lv - 1) * 6.3;
    pts.push(x.toFixed(1) + ',' + y.toFixed(1));
  });
  return `<svg viewBox="0 0 100 34" preserveAspectRatio="none" aria-hidden="true"><line x1="4" y1="30" x2="96" y2="30" stroke="#e3d8c7" stroke-width="1"/><polyline points="${pts.join(' ')}" fill="none" stroke="#c1440e" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${pts[pts.length - 1].split(',')[0]}" cy="${pts[pts.length - 1].split(',')[1]}" r="2.4" fill="#c1440e"/></svg>`;
}
const toneHtml = tones.map((t, i) => `<button type="button" class="tone" data-i="${i}" aria-label="${t.name}，調值 ${t.val}，${t.desc}，撳聽音高示意">
  <div class="tone-top"><span class="tname">${t.name}</span><span class="sym">${t.sym}</span></div>
  ${contourSvg(t.contour)}
  <div class="tex">${t.ex}</div>
  <div class="tval">${t.desc}・${t.lmd}</div>
</button>`).join('\n');

/* ---------- 句型拆解 ---------- */
const sents = [
  {
    orig: '湘語是漢藏語系漢語亇一隻',
    parts: [['湘語', '湘語（主語）'], ['是', '是'], ['漢藏語系', '漢藏語系'], ['漢語', '漢語'], ['亇', '＝嘅／的'], ['一隻', '一支（量詞）']],
    gloss: '湘語是漢藏語系漢語的一支。',
    focus: '句型 ①：「A 是 B 亇 C」＝ A 是 B 的 C。',
    src: '湘語'
  },
  {
    orig: '長沙開始有噠村落。',
    parts: [['長沙', '長沙'], ['開始', '開始'], ['有', '有'], ['噠', '＝了（完成／變化）'], ['村落', '村落（名詞）']],
    gloss: '長沙開始有了村落。',
    focus: '句型 ②：「有噠＋名詞」＝ 有了……；「噠」放喺動詞後面。',
    src: '長沙'
  },
  {
    orig: '箇隻頁面還冇翻譯嘎。',
    parts: [['箇隻', '＝這個'], ['頁面', '頁面'], ['還', '還'], ['冇', '＝沒有'], ['翻譯', '翻譯（動詞）'], ['嘎', '語氣詞']],
    gloss: '這個頁面還沒有翻譯。',
    focus: '句型 ③：否定用「冇」（沒有）；「箇隻」＝ 這個。',
    src: '長沙'
  },
  {
    orig: '我裡講亇「世界」一般就是地球。',
    parts: [['我裡', '＝我們'], ['講', '講'], ['亇', '＝的'], ['「世界」', '「世界」'], ['一般', '一般'], ['就是', '就是'], ['地球', '地球']],
    gloss: '我們講的「世界」一般就是地球。',
    focus: '句型 ④：「我裡」＝ 我們；「…講亇 X」＝ …講的 X。',
    src: '地球'
  },
  {
    orig: '地球是太陽系肚裡亇一隻行星。',
    parts: [['地球', '地球'], ['是', '是'], ['太陽系', '太陽系'], ['肚裡', '＝裡面'], ['亇', '＝的'], ['一隻', '一顆（量詞）'], ['行星', '行星']],
    gloss: '地球是太陽系裡面的一顆行星。',
    focus: '方位詞放喺名詞後面：「太陽系肚裡」＝ 太陽系裡面。',
    src: '地球'
  },
  {
    orig: '其俚個言語還是講做「吳語」。',
    parts: [['其俚', '＝他們'], ['個', '＝的（另一種寫法）'], ['言語', '語言'], ['還是', '還是'], ['講做', '叫做'], ['「吳語」', '「吳語」']],
    gloss: '他們的語言還是叫做「吳語」。',
    focus: '人稱複數「其俚」＝ 他們；「講做」＝ 叫做。',
    src: '吳語'
  }
];
const sentHtml = sents.map(s => `<div class="sent">
  <div class="orig">${esc(s.orig)}</div>
  <div class="parts">${s.parts.map(([a, b]) => `<span class="part"><b>${esc(a)}</b><span>${esc(b)}</span></span>`).join('')}</div>
  <div class="gloss">＝ ${esc(s.gloss)}</div>
  <div class="sfocus">${esc(s.focus)}</div>
  <div class="src">語料出處：<a href="${urlOf(s.src)}" target="_blank" rel="noopener">${esc(s.src)}</a>（Wikimaindia Incubator Wp/hsn）</div>
</div>`).join('\n').replace(/Wikimaindia/g, 'Wikimedia');

/* ---------- 會話卡 ---------- */
const talk = [
  { o: '勞慰爾郎家！', m: '謝謝你們！', note: '「勞慰／勞爲」＝多謝；「爾郎家」＝你們。', src: '頭面' },
  { o: '箇隻頁面還冇翻譯嘎。', m: '這個頁面還沒有翻譯。', note: '「箇隻」＝這個；「還冇」＝還沒。', src: '長沙' },
  { o: '長沙又喊噠做「星城」。', m: '長沙又叫做「星城」。', note: '「喊噠做／喊做」＝叫做；「星城」係長沙別名。', src: '長沙' },
  { o: '我裡講亇「世界」一般就是地球。', m: '我們講的「世界」一般就是地球。', note: '「我裡」＝我們；「講亇」＝講的。', src: '地球' },
  { o: '地球是太陽系肚裡亇一隻行星。', m: '地球是太陽系裡面的一顆行星。', note: '「肚裡」＝裡面；量詞用「隻」。', src: '地球' },
  { o: '其俚個言語還是講做「吳語」。', m: '他們的語言還是叫做「吳語」。', note: '「其俚」＝他們。', src: '吳語' },
  { o: '而今城址一路來冇變。', m: '現在城址一直沒有變。', note: '「而今」＝現在；「一路來」＝一直以來。', src: '長沙' },
  { o: '開始有人類在長沙該塊子活動。', m: '開始有人類在長沙這個地方活動。', note: '「該塊子」＝這裡、這個地方。', src: '長沙' }
];
const talkHtml = talk.map(t => `<div class="quote">
  <div class="qo">${esc(t.o)}</div>
  <div class="qm">＝ ${esc(t.m)}</div>
  <div class="qnote">${esc(t.note)}</div>
  <div class="qs">語料出處：<a href="${urlOf(t.src)}" target="_blank" rel="noopener">${esc(t.src)}</a></div>
</div>`).join('\n');

/* ---------- 小測驗 ---------- */
const quiz = [
  { q: '「亇」喺湘語入面係咩意思？', o: ['的／之', '了', '沒有', '什麼'], a: 0, e: '「亇」係湘語最常見嘅結構助詞，相當於粵語「嘅」、普通話「的」；單係語料就出現 698 次。' },
  { q: '「噠」主要表示咩語法意義？', o: ['完成或變化（相當於「了」）', '正在進行', '將來', '被動'], a: 0, e: '湘語正字頁將「(盡)噠」對應普通話「了」，表示完成或變化，例如「長沙開始有噠村落」。' },
  { q: '「勞慰爾郎家！」最接近邊個意思？', o: ['對不起！', '謝謝你們！', '你們好嗎？', '再見！'], a: 1, e: '「勞慰／勞爲」係語料嘅感謝語，「爾郎家」＝你們，所以係「謝謝你們」。' },
  { q: '「箇隻頁面還冇翻譯嘎」入面嘅「冇」係咩意思？', o: ['有', '沒有', '不', '正在'], a: 1, e: '「冇」＝沒有；「還冇翻譯嘎」＝還沒有翻譯。' },
  { q: '「高頭」喺語料入面係咩意思？', o: ['上面', '下面', '裡面', '外面'], a: 0, e: '「高頭」＝上面；「肚裡／裡頭」＝裡面。' },
  { q: '長沙話（新湘語）連埋入聲，一共有幾多個聲調？', o: ['4 個', '5 個', '6 個', '8 個'], a: 2, e: '長沙話有「四聲六調」之稱：陰平、陽平、上聲、陰去、陽去、入聲，共 6 個調類。' },
  { q: '長沙話嘅入聲有咩特點？', o: ['保留 -p/-t/-k 塞音韻尾', '只保留獨立調類，冇塞音韻尾', '完全消失', '變成輕聲'], a: 1, e: '長沙話入聲係獨立調類（調值約 24），但韻尾 -p/-t/-k 已經脫落，讀起上嚟同舒聲一樣係開音節。' },
  { q: '「麼子」係咩意思？', o: ['什麼', '為什麼', '何時', '誰'], a: 0, e: '「麼子」＝什麼，例如「現在還有麼子維基詞典」；長沙話亦會講「麼家」。' },
  { q: '湘語同粵語嘅關係，以下邊句最準確？', o: ['兩者可以直接互通', '同屬漢語族，但通常唔互通', '湘語係粵語嘅一支', '湘語同普通話只係口音唔同'], a: 1, e: '湘語同粵語都屬於漢語族，但語音、詞彙、語法差距大，通常唔能夠直接互通；湘語亦唔係普通話嘅「湖南口音」。' }
];

/* ---------- 高頻表 ---------- */
const freq = [
  ['亇', '的／之'], ['噠', '了'], ['跟', '和、同'], ['個', '的／個'], ['隻', '量詞'], ['其', '他／它'], ['箇', '這／那'], ['冇', '沒有'],
  ['啲', '的／些'], ['高頭', '上面'], ['跍', '在／待'], ['唔', '不'], ['裡頭', '裡面'], ['而今', '現在'], ['自家', '自己'], ['麼子', '什麼'], ['勞爲／勞慰', '謝謝']
];
const freqHtml = freq.map(([w, m]) => { const fcnt = w.includes('／') ? w.split('／').reduce((a, x) => a + cnt(x), 0) : cnt(w); return `<tr><td class="x">${esc(w)}</td><td>${esc(m)}</td><td class="r">${fcnt.toLocaleString()}</td></tr>`; }).join('\n');

/* ---------- 題目字形音合成資料 ---------- */
const toneData = tones.map(t => ({ name: t.name, contour: t.contour }));

/* ---------- HTML ---------- */
const html = `<!DOCTYPE html>
<html lang="zh-Hant">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#123d38">
<title>湘語入門指南 · 寫畀講粵語嘅你</title>
<style>
  :root{ --bg:#f4eee2; --paper:#fffdf8; --ink:#25211b; --muted:#6d6558; --line:#ded4c2; --accent:#c1440e; --accent2:#0f6b63; --gold:#c58a12; }
  *{ box-sizing:border-box; -webkit-tap-highlight-color:transparent; }
  html{ scroll-behavior:smooth; }
  body{ margin:0; background:var(--bg); color:var(--ink); font:15px/1.85 "Noto Sans CJK TC","PingFang TC","Microsoft JhengHei",system-ui,sans-serif; }
  a{ color:#2f5d8a; text-decoration:none; } a:hover{ text-decoration:underline; }
  .hero{ position:relative; overflow:hidden; background:radial-gradient(120% 140% at 85% 0%,#1d5a52 0%,#123d38 45%,#0a2623 100%); color:#f7eedf; }
  .hero::before{ content:"湘"; position:absolute; right:-30px; bottom:-70px; font:700 260px/1 "Noto Serif CJK TC","Songti TC",serif; color:rgba(255,255,255,.045); pointer-events:none; }
  .hero-inner{ position:relative; max-width:980px; margin:0 auto; padding:42px 20px 80px; display:flex; gap:24px; align-items:flex-start; }
  .seal{ flex:none; width:78px; height:78px; border-radius:16px; display:grid; place-items:center; background:linear-gradient(145deg,#d4551b,#a5370a); color:#ffe9cd; font:700 42px/1 "Noto Serif CJK TC","Songti TC",serif; border:2px solid rgba(255,220,180,.55); transform:rotate(-3deg); box-shadow:0 8px 22px rgba(0,0,0,.28); }
  .eyebrow{ font-size:11.5px; letter-spacing:.26em; color:#f1c58e; margin-bottom:8px; text-transform:uppercase; }
  .hero h1{ font:600 clamp(28px,5.8vw,44px)/1.28 "Noto Serif CJK TC","Songti TC",serif; margin:0 0 10px; letter-spacing:.04em; }
  .hero .lede{ font-size:14.5px; line-height:1.95; color:#e9dfd0; margin:0; max-width:660px; }
  .chips{ display:flex; flex-wrap:wrap; gap:7px; margin-top:16px; }
  .chips span{ font-size:11.5px; letter-spacing:.05em; border:1px solid rgba(255,255,255,.24); background:rgba(255,255,255,.08); border-radius:999px; padding:4px 11px; color:#f6ead6; }
  .wave{ position:absolute; left:0; right:0; bottom:-1px; height:34px; color:#f4eee2; }
  @media (max-width:600px){ .hero-inner{ padding:30px 16px 64px; gap:14px; } .seal{ width:54px; height:54px; font-size:28px; border-radius:12px; } .hero .lede{ font-size:13.5px; } }
  .tocbar{ position:sticky; top:0; z-index:30; background:rgba(244,238,226,.94); -webkit-backdrop-filter:blur(10px); backdrop-filter:blur(10px); border-bottom:1px solid var(--line); overflow-x:auto; scrollbar-width:none; }
  .tocbar::-webkit-scrollbar{ display:none; }
  .tocbar .inner{ display:flex; gap:7px; padding:10px 16px; max-width:980px; margin:0 auto; white-space:nowrap; }
  .tocbar a{ font-size:12.5px; color:#3c362e; border:1px solid var(--line); background:#fffaf0; border-radius:999px; padding:5px 12px; }
  .tocbar a b{ color:var(--accent); font-weight:700; margin-right:4px; }
  main{ max-width:980px; margin:0 auto; padding:6px 16px 10px; }
  .chapter{ position:relative; overflow:hidden; background:var(--paper); border:1px solid var(--line); border-radius:18px; padding:26px 28px 30px; margin:18px 0; box-shadow:0 2px 12px rgba(90,65,35,.05); scroll-margin-top:62px; }
  .chnum{ position:absolute; right:16px; top:0; font:700 78px/1 "Noto Serif CJK TC","Songti TC",serif; color:rgba(193,68,14,.085); pointer-events:none; }
  .kicker{ font-size:11px; letter-spacing:.22em; color:var(--accent); text-transform:uppercase; margin-bottom:4px; }
  .chapter h2{ font:600 clamp(20px,4.4vw,27px)/1.38 "Noto Serif CJK TC","Songti TC",serif; margin:0 0 6px; padding-right:60px; letter-spacing:.03em; }
  h3{ font:600 16.5px/1.5 "Noto Serif CJK TC","Songti TC",serif; margin:24px 0 8px; color:#2b2721; }
  p{ margin:9px 0; color:#322d26; line-height:1.9; }
  ul,ol{ margin:8px 0; padding-left:1.3em; } li{ margin:5px 0; line-height:1.8; color:#322d26; }
  .muted{ color:var(--muted); font-size:12.5px; }
  .grid2{ display:grid; grid-template-columns:1fr 1fr; gap:12px; margin:12px 0; }
  .grid3{ display:grid; grid-template-columns:repeat(3,1fr); gap:10px; margin:12px 0; }
  @media (max-width:640px){ .grid2,.grid3{ grid-template-columns:1fr; } }
  .fact{ background:#f8f1e4; border:1px solid var(--line); border-radius:12px; padding:12px 14px; }
  .fact b{ display:block; font:600 13.5px/1.5 "Noto Sans CJK TC",sans-serif; color:var(--accent2); margin-bottom:2px; }
  .fact span{ display:block; font-size:13px; line-height:1.75; color:#463f36; }
  .note{ border-left:4px solid var(--accent); background:#fbf1e5; border-radius:0 10px 10px 0; padding:10px 14px; font-size:13.5px; line-height:1.85; margin:14px 0; color:#3c352c; }
  .note.teal{ border-left-color:var(--accent2); background:#edf5f3; }
  .note.warn{ border-left-color:var(--gold); background:#fbf4e0; }
  .note b{ font-weight:600; }
  .tablewrap{ overflow-x:auto; -webkit-overflow-scrolling:touch; margin:12px 0; }
  table.tbl{ width:100%; border-collapse:collapse; font-size:13px; background:#fff; border:1px solid var(--line); border-radius:10px; overflow:hidden; min-width:520px; }
  table.tbl th{ background:#f0e7d8; text-align:left; padding:8px 10px; font-weight:600; color:#403a31; border-bottom:1px solid var(--line); white-space:nowrap; }
  table.tbl td{ padding:8px 10px; border-bottom:1px solid #ece4d5; vertical-align:top; line-height:1.7; color:#332e27; }
  table.tbl tr:last-child td{ border-bottom:0; }
  table.tbl td.r, table.tbl th.r{ text-align:right; font-variant-numeric:tabular-nums; white-space:nowrap; }
  .x{ font-family:"Noto Serif CJK TC","Songti TC",serif; font-weight:600; color:#9e3d12; }
  .tbl .cn{ color:#2f5d8a; }
  .tones{ display:grid; grid-template-columns:repeat(3,1fr); gap:10px; margin:12px 0; }
  @media (max-width:560px){ .tones{ grid-template-columns:repeat(2,1fr); } }
  .tone{ appearance:none; text-align:left; border:1px solid var(--line); background:#fffaf1; border-radius:12px; padding:10px 12px 11px; cursor:pointer; font-family:inherit; color:inherit; transition:transform .12s,border-color .15s,box-shadow .15s; }
  .tone:active{ transform:scale(.975); }
  .tone.playing{ border-color:var(--accent); background:#fff2e2; box-shadow:0 0 0 3px rgba(193,68,14,.14); }
  .tone-top{ display:flex; justify-content:space-between; align-items:baseline; }
  .tname{ font:600 14.5px/1.4 "Noto Serif CJK TC",serif; }
  .sym{ font:700 16px/1 serif; color:var(--accent); }
  .tone svg{ display:block; width:100%; height:32px; margin:3px 0 2px; }
  .tex{ font:600 17px/1.4 "Noto Serif CJK TC",serif; color:#2f2a22; }
  .tval{ font-size:11px; color:var(--muted); line-height:1.5; margin-top:2px; }
  .vfilters{ display:flex; flex-wrap:wrap; gap:6px; margin:12px 0 10px; }
  .vf{ appearance:none; border:1px solid var(--line); background:#fffaf0; color:#4a4339; border-radius:999px; padding:5px 12px; font:12.5px/1.4 "Noto Sans CJK TC",sans-serif; cursor:pointer; }
  .vf.on{ background:var(--accent2); border-color:var(--accent2); color:#fff; }
  .vgrid{ display:grid; grid-template-columns:repeat(auto-fill,minmax(155px,1fr)); gap:10px; }
  .vcard{ position:relative; display:flex; flex-direction:column; justify-content:space-between; gap:6px; min-height:92px; border:1px solid var(--line); background:linear-gradient(180deg,#fffdf8,#faf3e6); border-radius:12px; padding:12px 12px 10px; cursor:pointer; transition:border-color .15s,box-shadow .15s; outline:none; }
  .vcard:focus-visible,.vcard:hover{ border-color:#d0a477; box-shadow:0 2px 8px rgba(120,80,30,.08); }
  .vcard.open{ grid-column:span 2; background:#fff7ea; border-color:#dba97c; }
  @media (max-width:520px){ .vcard.open{ grid-column:span 2; } }
  .vcnt{ position:absolute; top:8px; right:9px; font-size:10.5px; color:#9a8f7e; background:#f3ead9; border-radius:99px; padding:1px 6px; font-variant-numeric:tabular-nums; }
  .vcat{ font-size:10px; letter-spacing:.14em; color:var(--accent2); font-weight:600; }
  .vw{ font:600 19px/1.35 "Noto Serif CJK TC","Songti TC",serif; color:#8e3a11; padding-right:44px; }
  .vhint{ font-size:11px; color:var(--muted); }
  .vbody{ display:none; flex-direction:column; gap:4px; border-top:1px dashed #e0cfb6; padding-top:7px; margin-top:2px; }
  .vcard.open .vbody{ display:flex; }
  .vcard.open .vhint{ display:none; }
  .vmean{ font:600 15px/1.6 "Noto Sans CJK TC",sans-serif; color:#2b2721; }
  .vex{ font-family:"Noto Serif CJK TC","Songti TC",serif; font-size:14.5px; line-height:1.8; color:#3a332b; }
  .vgl{ font-size:12.5px; color:#5a5144; line-height:1.7; }
  .vsrc{ font-size:11px; color:#2f5d8a; }
  .sent{ border:1px solid var(--line); border-radius:12px; padding:12px 14px; background:#fffaf1; margin:10px 0; }
  .sent .orig{ font:600 16.5px/1.9 "Noto Serif CJK TC","Songti TC",serif; color:#2a231b; }
  .parts{ display:flex; flex-wrap:wrap; gap:6px; margin:8px 0 6px; }
  .part{ background:#f0e6d5; border-radius:8px; padding:4px 8px; font-size:11.5px; line-height:1.5; }
  .part b{ display:block; font:600 14.5px/1.4 "Noto Serif CJK TC",serif; color:#8e3a11; }
  .part span{ color:#6b6152; }
  .sent .gloss{ font-size:13.5px; color:#363028; }
  .sfocus{ font-size:12.5px; color:var(--accent2); margin-top:4px; line-height:1.7; }
  .sent .src{ font-size:11px; color:var(--muted); margin-top:4px; }
  .quotes{ display:grid; grid-template-columns:1fr 1fr; gap:10px; margin:12px 0; }
  @media (max-width:640px){ .quotes{ grid-template-columns:1fr; } }
  .quote{ border:1px solid var(--line); border-radius:12px; padding:12px 14px; background:#fffdf8; }
  .qo{ font:600 16px/1.85 "Noto Serif CJK TC","Songti TC",serif; color:#29221a; }
  .qm{ font-size:13px; color:#4f473d; margin-top:4px; }
  .qnote{ font-size:12px; color:var(--accent2); line-height:1.7; margin-top:3px; }
  .qs{ font-size:11px; color:var(--muted); margin-top:6px; }
  .quiz{ border:1px solid var(--line); border-radius:14px; background:#fffaf1; padding:16px; margin:12px 0; }
  .qmeta{ font-size:11.5px; letter-spacing:.12em; color:var(--muted); }
  .qq{ font:600 16px/1.7 "Noto Serif CJK TC","Songti TC",serif; margin:6px 0 10px; }
  .opts{ display:grid; gap:8px; }
  .opt{ appearance:none; text-align:left; border:1px solid var(--line); background:#fff; border-radius:10px; padding:10px 12px; font:14px/1.55 "Noto Sans CJK TC",sans-serif; cursor:pointer; color:#2b2620; }
  .opt:hover{ border-color:#c9a37e; }
  .opt.good{ background:#e8f4ee; border-color:#1c7a5c; color:#123d31; }
  .opt.bad{ background:#f9e8e5; border-color:#b3432c; color:#5c1e12; }
  .opt:disabled{ cursor:default; }
  .qfb{ font-size:13px; line-height:1.8; margin-top:10px; color:#3d372e; min-height:1.5em; }
  .qnext,.qrestart{ appearance:none; border:1px solid var(--accent); background:var(--accent); color:#fff7ec; border-radius:999px; padding:8px 18px; font:13.5px/1.4 "Noto Sans CJK TC",sans-serif; cursor:pointer; margin-top:10px; }
  .qnext:hover,.qrestart:hover{ background:#a7380b; }
  .qnext[hidden]{ display:none; }
  .weeks{ display:grid; grid-template-columns:1fr 1fr; gap:10px; margin:12px 0; }
  @media (max-width:640px){ .weeks{ grid-template-columns:1fr; } }
  .week{ border:1px solid var(--line); border-radius:12px; padding:12px 14px; background:#fffaf1; }
  .wk{ font-size:11px; letter-spacing:.14em; color:var(--accent); font-weight:600; }
  .week h4{ margin:3px 0 6px; font:600 15px/1.5 "Noto Serif CJK TC",serif; }
  .week ul{ margin:4px 0; padding-left:1.15em; }
  .week li{ font-size:12.5px; line-height:1.75; margin:3px 0; }
  .reslist li{ font-size:13.5px; margin:6px 0; line-height:1.8; }
  .warnline{ background:#f9e8e5; border:1px solid #e3bdb4; border-radius:10px; padding:9px 12px; font-size:12.5px; color:#6d2a1a; line-height:1.8; margin:12px 0; }
  footer{ max-width:980px; margin:0 auto; padding:6px 16px 44px; color:#6d6558; font-size:11.5px; line-height:1.95; }
  footer a{ color:#4a6f9c; }
  .backtop{ float:right; font-size:11px; color:var(--muted); font-weight:400; }
  @media (max-width:700px){ .chapter{ padding:18px 15px 24px; border-radius:14px; margin:12px 0; } .chnum{ font-size:56px; right:10px; } main{ padding:4px 9px 8px; } footer{ padding:4px 14px 34px; } }
</style>
</head>
<body>
<header class="hero">
  <div class="hero-inner">
    <div class="seal">湘</div>
    <div>
      <div class="eyebrow">Xiang Chinese · 湘語入門指南 · 寫畀講粵語嘅你</div>
      <h1>由零開始識湘語</h1>
      <p class="lede">你識講粵語，想知湘語係點樣嘅語言？呢本指南用粵語做對照，配搭湘語維基孵化場嘅真實語料，帶你認識湘語嘅來歷、六個聲調、核心詞彙同基礎文法。讀完之後，你可以睇明維基湘語版短條目嘅大意，講幾句似模似樣嘅湘語。</p>
      <div class="chips"><span>完全新手</span><span>粵語對照</span><span>約 20 分鐘讀完</span><span>22 張詞卡</span><span>9 題小測驗</span></div>
    </div>
  </div>
  <svg class="wave" viewBox="0 0 1440 40" preserveAspectRatio="none" aria-hidden="true"><path fill="currentColor" d="M0,22 C180,4 300,36 480,20 C660,4 780,36 960,22 C1140,8 1260,34 1440,18 L1440,40 L0,40 Z"/></svg>
</header>

<nav class="tocbar"><div class="inner">
  <a href="#ch1"><b>01</b>湘語係乜</a>
  <a href="#ch2"><b>02</b>粵語對照</a>
  <a href="#ch3"><b>03</b>發音與聲調</a>
  <a href="#ch4"><b>04</b>核心詞彙</a>
  <a href="#ch5"><b>05</b>文法速成</a>
  <a href="#ch6"><b>06</b>會話卡</a>
  <a href="#ch7"><b>07</b>自學路線＋測驗</a>
  <a href="#ch8"><b>附錄</b>高頻表與來源</a>
</div></nav>

<main>

<section class="chapter" id="ch1">
  <div class="chnum">01</div>
  <div class="kicker">First things first</div>
  <h2>湘語係乜嘢？三分鐘認清佢個樣 <a class="backtop" href="#ch1">↑</a></h2>
  <p><b>湘語</b>（英文 Xiang Chinese／Hunanese）係漢藏語系漢語族嘅一支，主要分佈喺中國湖南省嘅湘江、資江流域同洞庭湖濱，亦分佈喺廣西東北部（全州、興安、灌陽、資源、龍勝等），喺四川、陝西、安徽、貴州亦有零星方言島。使用人口約 <b>3,600 萬至 4,000 萬</b>，佔漢族人口大約 3%。國際標準化組織嘅語言代碼係 <b>hsn</b>。</p>
  <div class="grid3">
    <div class="fact"><b>語系</b><span>漢藏語系 › 漢語族 › 湘語。同普通話、粵語、吳語、閩語、客家語、贛語並列。</span></div>
    <div class="fact"><b>使用人口</b><span>約 3,600–4,000 萬（不同年份估算）；世界使用人口排名約第 30 多位。</span></div>
    <div class="fact"><b>代表音</b><span>新湘語以<b>長沙話</b>為代表；老湘語以<b>雙峰話／婁底話</b>為代表。</span></div>
  </div>
  <h3>五大分片</h3>
  <div class="tablewrap"><table class="tbl">
    <tr><th>方言片</th><th>主要地區</th><th>備註</th></tr>
    <tr><td><b>長益片</b></td><td>長沙、益陽、湘潭、株洲、岳陽部分</td><td>使用人口最多；<b>新湘語</b>代表（長沙話）</td></tr>
    <tr><td><b>衡州片</b></td><td>衡陽、衡東一帶</td><td>由長益片析出</td></tr>
    <tr><td><b>婁邵片</b></td><td>婁底、邵陽、雙峰一帶</td><td>傳統上所講嘅<b>老湘語</b>，保留較多古音特徵，最唔接近官話</td></tr>
    <tr><td><b>辰漵片</b></td><td>辰溪、漵浦一帶（湘西）</td><td>靠近西南官話區</td></tr>
    <tr><td><b>永全片（永州片）</b></td><td>永州、廣西全州一帶</td><td>省外湘語代表喺廣西全州</td></tr>
  </table></div>
  <h3>新湘語 vs 老湘語</h3>
  <div class="grid2">
    <div class="fact"><b>新湘語（長益片，長沙話）</b><span>古全濁聲母清化，多數讀不送氣清音；受官話影響較大；因為省會同媒體效應，成為最多人認識嘅湘語代表音。</span></div>
    <div class="fact"><b>老湘語（婁邵片，雙峰／婁底話）</b><span>保留更多中古音特徵，一般被認為最唔似官話；同新湘語嘅互通度可以好低。</span></div>
  </div>
  <div class="note warn"><b>重要糾正：</b>湖南唔止講湘語！湘西、湘北部分地區（例如常德、張家界、懷化、吉首市區等）日常主要講<b>西南官話</b>；湘東、湘南部分地區講<b>贛語</b>或<b>客家話</b>；湘南鄉村仲有各種「湘南土話」；另外亦有土家語、苗語、侗語、瑤語等少數民族語言。所以「湖南話」唔等於「湘語」。</div>
  <h3>三個常見誤解</h3>
  <ul>
    <li><b>「湘語咪即係普通話帶湖南口音？」</b>唔係。湘語同普通話、粵語都唔能夠直接互通，係一個獨立嘅漢語分支／語言。</li>
    <li><b>「識聽長沙話就聽得明全部湘語？」</b>唔係。新湘語同老湘語、各片區之間差異好大，長沙話只係代表音。</li>
    <li><b>「湘語有標準正字？」</b>目前冇官方統一標準。維基湘語測試版用「亇、噠、隻、跟、箇」等寫法，同一個詞往往有幾個版本。</li>
  </ul>
  <p class="muted">資料來源：中文維基百科〈湘语〉〈长沙话〉；Wikimedia Incubator〈Wp/hsn/湘語〉。點擊頁尾連結可以自己核對。</p>
</section>

<section class="chapter" id="ch2">
  <div class="chnum">02</div>
  <div class="kicker">Cantonese → Xiang</div>
  <h2>粵語人速懂：三個「見面熟」同一個陷阱 <a class="backtop" href="#ch2">↑</a></h2>
  <p>好消息：粵語人學湘語有幾個親切位——湘語同粵語都有 <b>ng- 聲母</b>（粵語「我」ngo5；湘語「我」ngò）；兩者都有<b>入聲</b>概念（不過長沙話冇 -p/-t/-k 韻尾）；「冇」「唔」「幾多」等詞兩邊都有。壞消息係：<b>千祈唔好照粵語讀音去讀湘語漢字</b>，兩者嘅聲母、韻母對應可以差好遠，而且通常唔能夠直接對話。</p>
  <div class="tablewrap"><table class="tbl">
    <tr><th>意思</th><th>粵語</th><th>湘語（語料寫法）</th><th>例句／備註</th></tr>
    <tr><td>的／之</td><td>嘅</td><td class="x">亇</td><td>湘語正字建議寫「亇」，讀 kóu／ke；粵語人最易上手嘅一個字。</td></tr>
    <tr><td>了（完成）</td><td>咗</td><td class="x">噠</td><td>「長沙開始有噠村落」＝長沙開始有了村落。</td></tr>
    <tr><td>不</td><td>唔</td><td class="x">唔</td><td>「唔屬于湘語」＝不屬於湘語。</td></tr>
    <tr><td>沒有</td><td>冇</td><td class="x">冇／冇得</td><td>「冇得廣告亇網站」＝沒有廣告的網站。</td></tr>
    <tr><td>什麼</td><td>乜嘢</td><td class="x">麼子</td><td>長沙話亦講「麼家」。</td></tr>
    <tr><td>誰</td><td>邊個</td><td class="x">哪個</td><td>「哪個夥能寫」＝誰都能寫。</td></tr>
    <tr><td>多少</td><td>幾多</td><td class="x">幾多</td><td>同粵語一樣！語料：「有幾多差異」。</td></tr>
    <tr><td>現在</td><td>而家</td><td class="x">而今</td><td>「而今城址一路來冇變」＝現在城址一直沒有變。</td></tr>
    <tr><td>這裡</td><td>呢度</td><td class="x">箇當／該塊子</td><td>「箇當」常見於維基主頁；「該塊子」見於長沙條目。</td></tr>
    <tr><td>和、同</td><td>同／同埋</td><td class="x">跟／跟噠</td><td>「新教跟噠正教」＝新教和正教。</td></tr>
    <tr><td>叫做</td><td>叫做</td><td class="x">喊做／喊噠做</td><td>「長沙又喊噠做星城」。</td></tr>
    <tr><td>謝謝</td><td>多謝／唔該</td><td class="x">勞爲／勞慰</td><td>「勞慰爾郎家！」＝謝謝你們！</td></tr>
    <tr><td>你／你們</td><td>你／你哋</td><td class="x">汝／爾、爾郎家</td><td>長沙城區口語用「你」「你們」；郊區同維基語料多用「汝／爾」。</td></tr>
    <tr><td>我們</td><td>我哋</td><td class="x">我裡／我里（郊區：我俚）</td><td>城區口語亦講「我們」；語料：「我裡講亇世界…」</td></tr>
  </table></div>
  <div class="note"><b>粵語陷阱：</b>粵語講「係」，但湘語語料幾乎全部用「是」（471 次），「係」得好少（5 次）。同湘語人講「係」好容易被當成粵語或書面語；記住呢邊嘅「是」就係粵語嘅「係」。</div>
</section>

<section class="chapter" id="ch3">
  <div class="chnum">03</div>
  <div class="kicker">Sounds &amp; tones</div>
  <h2>發音入門：六個聲調，同埋「識睇唔識讀」嘅羅馬字 <a class="backtop" href="#ch3">↑</a></h2>
  <p>以下以<b>新湘語長沙話</b>為準。長沙話有「四聲六調」之稱：<b>陰平、陽平、上聲、陰去、陽去、入聲</b>六個調類（輕聲另計）。同粵語最大嘅分別係：長沙話嘅<b>入聲冇 -p/-t/-k 塞音韻尾</b>，只保留獨立聲調；換句話講，好似「家 kɑ33」同「夾 kɑ24」韻母一樣，只係聲調唔同。另外長沙話嘅鼻音韻尾 -n／-ng 多數混同，好多時讀成鼻化元音。</p>
  <div class="note teal"><b>點樣用呢個表：</b>撳任何一張聲調卡，會用合成音高「唱」出嗰個調形（只係音高示意，唔係真人發音）。先感受高低升降，再對照粵語九聲嘅感覺會易明好多。</div>
  <div class="tones">
${toneHtml}
  </div>
  <p class="muted">調值以五度標記法表示（1 最低、5 最高）；長沙城區一般記作陰平 33、陽平 13、上聲 41（語料嘅羅馬字方案記 42）、陰去 45、陽去 21、入聲 24。周邊地區同新派口音會有差異；例如益陽、婁底等嘅調值就唔同。</p>

  <h3>湘語羅馬字（LMD）一分鐘版</h3>
  <p>湘語本身冇通行嘅拼音方案。維基湘語測試版用一套叫 <b>湘語羅馬字</b>（Hsiang Loumodzr，簡稱 LMD）嘅社群方案，用拉丁字母拼讀長沙話，並用<b>附加符號</b>標聲調：</p>
  <div class="tablewrap"><table class="tbl">
    <tr><th>調類</th><th>符號</th><th>LMD 例字</th><th>調值</th></tr>
    <tr><td>陰平</td><td>長音符 ˉ（ā）</td><td>媽 <b>mō</b></td><td>33</td></tr>
    <tr><td>陽平</td><td>分音符 ¨（ä）</td><td>麻 <b>mä</b></td><td>13</td></tr>
    <tr><td>上聲</td><td>鈍音符 ˋ（à）</td><td>馬 <b>mò</b></td><td>42</td></tr>
    <tr><td>陰去</td><td>銳音符 ˊ（á）</td><td>怕 <b>phó</b></td><td>45</td></tr>
    <tr><td>陽去</td><td>短音符 ˇ（ǎ）</td><td>罵 <b>mǒ</b></td><td>21</td></tr>
    <tr><td>入聲</td><td>音節後加 <b>h</b></td><td>抹 <b>moh</b></td><td>24</td></tr>
  </table></div>
  <p>用 LMD 寫「湘語」就係 <b>Shiāen'ỳ</b>，「湘語羅馬字」係 <b>Shiāen'ỳ Löu-mò-zr</b>。聲母方面：<b>ph／th／kh／tsh</b> 係送氣音（類似粵語 p／t／k／ch 嘅送氣版本）；<b>ng</b> 係鼻音聲母（粵語「我」都有）；<b>h</b> 係喉音。韻母用 a、i、u、y 等基本字母；<b>h</b> 喺韻尾唔代表喉音，而係入聲記號（例如 moh）。</p>
  <div class="note warn"><b>誠實聲明：</b>LMD 只係維基社群方案，唔係官方標準，識嘅人唔多；本指南引用佢係為咗幫你理解「調類＋拼寫」嘅概念。想學到似樣嘅口音，始終要聽真人講（見第 7 章資源）。</div>
</section>

<section class="chapter" id="ch4">
  <div class="chnum">04</div>
  <div class="kicker">Core vocabulary</div>
  <h2>核心詞彙：22 張詞卡，撳開睇意思同例句 <a class="backtop" href="#ch4">↑</a></h2>
  <p>以下詞語按實用度同語料出現次數揀出；數字係喺湘語維基測試版 158 頁語料入面嘅出現次數；例句全部取自 Wp/hsn 原文（已去掉 wikitext 標記，原文出處有連結）。先用「功能詞」打好底，再睇代詞、疑問詞、方位同會話詞。</p>
  <div class="vfilters" id="vfilters">
    <button type="button" class="vf on" data-f="all">全部</button>
    <button type="button" class="vf" data-f="fun">功能詞</button>
    <button type="button" class="vf" data-f="pro">代詞</button>
    <button type="button" class="vf" data-f="q">疑問詞</button>
    <button type="button" class="vf" data-f="place">時間方位</button>
    <button type="button" class="vf" data-f="talk">動詞／會話</button>
  </div>
  <div class="vgrid" id="vgrid">
${vocabHtml}
  </div>
  <div class="note"><b>正字法溫馨提示：</b>呢啲寫法只係「語料寫法」。同一個詞喺其他頁面可能寫成「個／个／啲」、「裡／裡頭」、「爾／汝」，第一次見唔好以為係另一個詞。例如「的」喺 158 頁入面就出現過「亇」698 次、「的」108 次、「個」191 次、「个」179 次、「啲」24 次。</div>
</section>

<section class="chapter" id="ch5">
  <div class="chnum">05</div>
  <div class="kicker">Grammar in 6 patterns</div>
  <h2>文法速成：六個句型，睇明大半篇維基短文 <a class="backtop" href="#ch5">↑</a></h2>
  <p>湘語基本語序同普通話、粵語一樣係主語—動詞—賓語（SVO），修飾語放喺名詞前面。學識以下幾個功能詞，就捉到湘語句子嘅骨架。</p>
${sentHtml}

  <h3>人稱代詞：城區口語 vs 維基語料</h3>
  <div class="tablewrap"><table class="tbl">
    <tr><th>人稱</th><th>長沙城區口語（中文維基）</th><th>維基語料常見寫法</th></tr>
    <tr><td>我</td><td>我</td><td class="x">我</td></tr>
    <tr><td>你</td><td>你</td><td class="x">汝／爾</td></tr>
    <tr><td>他／她／它</td><td>他</td><td class="x">其</td></tr>
    <tr><td>我們</td><td>我們</td><td class="x">我裡／我里／我俚</td></tr>
    <tr><td>你們</td><td>你們</td><td class="x">爾郎家／爾俚</td></tr>
    <tr><td>他們</td><td>他們</td><td class="x">其俚</td></tr>
  </table></div>
  <p class="muted">長沙城區嘅人稱代詞受普通話影響較大，郊區保留「汝、我俚、其俚」等講法；湘語其他片區又會有自己嘅版本。所以「你」喺維基語料寫「爾」，但喺長沙街頭用「你」都冇問題。</p>

  <h3>語法小貼士：長沙話嘅「子尾」</h3>
  <div class="note teal">長沙話嘅「子」尾比普通話發達得多，唔止名詞可以用，形容詞、副詞、數量詞後面都可以加「子」。例如：<b>老鼠子、麻雀子、螞蟻子、指甲子、今年子、慢慢子、一兩天子</b>。形容詞加「子」可以表示「微微」嘅感覺：<b>黃黃子色</b>＝微微泛黃；數量詞加「子」表示唔確定：<b>斤把子</b>＝一斤上下。<br><span class="muted">來源：中文維基百科〈长沙话〉。</span></div>
  <h3>照住句型自己試</h3>
  <ul>
    <li>A 是 B 亇 C：試下將「地球是太陽系肚裡亇一隻行星」改成「長沙是湖南亇一隻城市」。</li>
    <li>…有噠…：模仿「長沙開始有噠村落」，講「今日有噠太陽」？（唔肯定嘅話，最好先模仿語料原句，唔好亂砌！）</li>
    <li>…冇（得）…：模仿「冇得廣告亇網站」，試下講「冇得時間」。</li>
  </ul>
  <p class="muted">提醒：以上「自己試」句子係根據語料句型嘅練習示範，唔係語料原文；口語實際講法各地有差異。</p>
</section>

<section class="chapter" id="ch6">
  <div class="chnum">06</div>
  <div class="kicker">Phrasebook from the corpus</div>
  <h2>會話卡：八句由語料揀出嚟、即刻用得著嘅湘語 <a class="backtop" href="#ch6">↑</a></h2>
  <p>呢八句全部係 Wp/hsn 嘅原文（部分稍作截短），意思係我按上下文翻譯。記住佢哋嘅節奏同關鍵詞，試下大聲讀；遇到唔明嘅字，返去第 4 章嘅詞卡查。</p>
  <div class="quotes">
${talkHtml}
  </div>
  <div class="note"><b>點解冇標晒全句拼音？</b>因為湘語冇一套通行到人人識嘅拼音，而語料各頁嘅口語同書面語混用；與其畀你一套唔可靠嘅拼法，不如先學識逐個字嘅聲調同核心詞，再配合第 7 章嘅真人節目資源練耳。咁樣學，會穩陣過死背一套假拼音。</div>
</section>

<section class="chapter" id="ch7">
  <div class="chnum">07</div>
  <div class="kicker">Study plan &amp; quiz</div>
  <h2>30 日自學路線圖同九題小測驗 <a class="backtop" href="#ch7">↑</a></h2>
  <div class="weeks">
    <div class="week"><div class="wk">WEEK 1</div><h4>聲調＋十個功能詞</h4><ul>
      <li>每日撳三次聲調卡，跟住哼一次 33／13／42／45／21／24。</li>
      <li>記熟：亇、噠、隻、跟、箇、啲、冇、唔、其、麼子。</li>
      <li>用粵語對照表自我測驗：見「嘅」要即刻聯想到「亇」。</li>
    </ul></div>
    <div class="week"><div class="wk">WEEK 2</div><h4>讀三篇短條目</h4><ul>
      <li>去 Wp/hsn 讀〈地球〉〈維基百科〉〈湘語〉，每篇只求睇明大意。</li>
      <li>每篇抄低三個生詞，加入自己嘅生字簿。</li>
      <li>試下靠「亇」「噠」「是」「冇」定位句子骨幹。</li>
    </ul></div>
    <div class="week"><div class="wk">WEEK 3</div><h4>人稱＋方位＋長沙入門</h4><ul>
      <li>練熟：我／爾（汝）／其／我裡／爾郎家／其俚。</li>
      <li>記方位詞：高頭（上）、肚裡／裡頭（裡）、箇當／該塊子（這裡）。</li>
      <li>讀〈長沙〉條目，搵出至少三句含「噠」嘅句子。</li>
    </ul></div>
    <div class="week"><div class="wk">WEEK 4</div><h4>聽真人口語＋輸出</h4><ul>
      <li>喺網上搵湖南經視《越策越開心》《一家老小向前衝》《逗吧逗把街》等節目聽長沙話（多數夾雜普通話）。</li>
      <li>每日用「勞慰爾郎家」「箇隻頁面還冇翻譯嘎」等句自言自語。</li>
      <li>返去 Wp/hsn，幫手改一個錯字或者補一個標點，邊做邊學。</li>
    </ul></div>
  </div>

  <h3>小測驗：九題，睇你識咗幾多</h3>
  <div class="quiz" id="quiz">
    <div class="qmeta" id="qmeta"></div>
    <div class="qq" id="qq"></div>
    <div class="opts" id="qopts"></div>
    <div class="qfb" id="qfb"></div>
    <button type="button" class="qnext" id="qnext" hidden>下一題 ▸</button>
    <button type="button" class="qrestart" id="qrestart" hidden>再測一次 ↻</button>
  </div>
</section>

<section class="chapter" id="ch8">
  <div class="chnum">08</div>
  <div class="kicker">Appendix</div>
  <h2>附錄：語料高頻詞表、延伸資源同注意事項 <a class="backtop" href="#ch8">↑</a></h2>
  <h3>語料高頻詞 Top 17</h3>
  <div class="tablewrap"><table class="tbl">
    <tr><th>湘語寫法</th><th>意思</th><th class="r">出現次數</th></tr>
${freqHtml}
  </table></div>
  <p class="muted">統計自 Wikimedia Incubator Wp/hsn 共 158 頁、304,291 字元 wikitext（2026-12-19 快照）。語料質素參差、頁面主題偏重日本天皇小作品，數字只反映呢批文本，唔代表整個湘語口語。</p>
  <h3>延伸資源</h3>
  <ul class="reslist">
    <li><b>湘語維基孵化場 Wp/hsn</b>：<a href="https://incubator.wikimedia.org/wiki/Wp/hsn" target="_blank" rel="noopener">incubator.wikimedia.org/wiki/Wp/hsn</a>（本指南語料來源；入面有〈湘語〉〈湘語正字〉〈湘語羅馬字〉〈長沙〉〈長沙話〉等頁）</li>
    <li><b>中文維基百科</b>：<a href="https://zh.wikipedia.org/wiki/%E6%B9%98%E8%AF%AD" target="_blank" rel="noopener">湘语</a>｜<a href="https://zh.wikipedia.org/wiki/%E9%95%BF%E6%B2%99%E8%AF%9D" target="_blank" rel="noopener">长沙话</a>（人口、分片、聲調、詞彙同文化資料）</li>
    <li><b>本地語料體檢報告</b>：<a href="./report.html">report.html</a>（同一位資料來源嘅詳細分析）</li>
    <li><b>聽力素材</b>：湖南經視《越策越開心》《一家老小向前衝》《逗吧逗把街》；長沙饒舌組合 C-Block 嘅《就是咯里》等（網上搜尋；內容多數夾雜普通話或只部分用長沙話）</li>
    <li><b>原始語料</b>：<code>data/corpus.jsonl</code>、<code>data/pages.json</code>、<code>data/histories.json</code>（158 頁 wikitext、純文字、修訂史）</li>
  </ul>
  <h3>使用限制與誠實聲明</h3>
  <ul>
    <li>本指南以<b>新湘語長沙話</b>同維基測試版語料為基礎；湘語各片區差異好大，實際講法要喺當地或母語者身上再核對。</li>
    <li>語料只有 158 頁，而且質素不一（有啲係短小作品、有啲混雜書面中文、有巨型表格頁），所以詞頻同例句只可以當學習參考，唔係語言學抽樣。</li>
    <li>LMD 羅馬字同「湘語正字」都係維基社群方案，未經官方標準化；聲調合成音只係音高示意。</li>
    <li>部分詞義同例句翻譯係編者按上下文所作，唔排除有偏差；遇到唔肯定嘅地方，請對照原文或請教母語者。</li>
  </ul>
</section>

</main>

<footer>
  <b>《湘語入門指南》</b>由 DSH 喺 2026-12-19 為你起草，寫畀講粵語、未學過湘語嘅讀者。<br>
  資料來源：Wikimedia Incubator <a href="https://incubator.wikimedia.org/wiki/Wp/hsn" target="_blank" rel="noopener">Wp/hsn</a>（CC BY-SA 4.0，經 MediaWiki API 採集嘅 158 頁語料）；中文維基百科<a href="https://zh.wikipedia.org/wiki/%E6%B9%98%E8%AF%AD" target="_blank" rel="noopener">〈湘语〉</a>、<a href="https://zh.wikipedia.org/wiki/%E9%95%BF%E6%B2%99%E8%AF%9D" target="_blank" rel="noopener">〈长沙话〉</a>（CC BY-SA 4.0）。<br>
  本指南檔案：<code>docs/guide.html</code>；產生器 <code>scripts/build_guide.js</code>。
</footer>

<script>
window.__TONES = ${JSON.stringify(toneData)};
window.__QUIZ = ${JSON.stringify(quiz)};
(function(){
  /* 聲調示意音 */
  var actx = null;
  function playTone(i){
    var T = window.__TONES[i];
    if (!T) return;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      actx = actx || new AC();
      if (actx.state === 'suspended') actx.resume();
      var t0 = actx.currentTime + 0.03;
      var osc = actx.createOscillator(), g = actx.createGain();
      osc.type = 'triangle';
      var toF = function(l){ return 92 * Math.pow(2, (l - 1) * 0.22); };
      var pts = T.contour, N = 24, curve = new Float32Array(N);
      for (var k = 0; k < N; k++){
        var p = k / (N - 1), seg = p * (pts.length - 1);
        var idx = Math.min(pts.length - 2, Math.floor(seg)), f = seg - idx;
        var lv = pts[idx] + (pts[idx + 1] - pts[idx]) * f;
        curve[k] = toF(lv);
      }
      var dur = T.name === '入聲' ? 0.38 : 0.62;
      osc.frequency.setValueCurveAtTime(curve, t0, dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.16, t0 + 0.04);
      g.gain.setValueAtTime(0.16, t0 + dur * 0.72);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g); g.connect(actx.destination);
      osc.start(t0); osc.stop(t0 + dur + 0.03);
      var cards = document.querySelectorAll('.tone');
      for (var j = 0; j < cards.length; j++) cards[j].classList.remove('playing');
      var el = document.querySelector('.tone[data-i="' + i + '"]');
      if (el) el.classList.add('playing');
    } catch (e) {}
  }
  var toneEls = document.querySelectorAll('.tone');
  for (var ti = 0; ti < toneEls.length; ti++){
    (function(el){
      el.addEventListener('click', function(){ playTone(Number(el.getAttribute('data-i'))); });
    })(toneEls[ti]);
  }

  /* 詞卡揭曉 + 篩選 */
  var cards = document.querySelectorAll('.vcard');
  function toggleCard(c){ c.classList.toggle('open'); }
  for (var ci = 0; ci < cards.length; ci++){
    (function(c){
      c.addEventListener('click', function(e){
        if (e.target && e.target.closest && e.target.closest('a')) return;
        toggleCard(c);
      });
      c.addEventListener('keydown', function(e){
        if (e.key === 'Enter' || e.key === ' '){ e.preventDefault(); toggleCard(c); }
      });
    })(cards[ci]);
  }
  var vfs = document.querySelectorAll('.vf');
  for (var vi = 0; vi < vfs.length; vi++){
    vfs[vi].addEventListener('click', function(){
      var f = this.getAttribute('data-f');
      for (var k = 0; k < vfs.length; k++) vfs[k].classList.remove('on');
      this.classList.add('on');
      for (var c2 = 0; c2 < cards.length; c2++){
        var cat = cards[c2].getAttribute('data-cat');
        cards[c2].style.display = (f === 'all' || f === cat) ? '' : 'none';
      }
    });
  }

  /* 小測驗 */
  var Q = window.__QUIZ, qi = 0, score = 0, answered = false;
  var elMeta = document.getElementById('qmeta'), elQ = document.getElementById('qq'),
      elOpts = document.getElementById('qopts'), elFb = document.getElementById('qfb'),
      elNext = document.getElementById('qnext'), elRestart = document.getElementById('qrestart');
  function renderQ(){
    answered = false;
    elNext.hidden = true;
    elFb.textContent = '';
    var q = Q[qi];
    elMeta.textContent = '第 ' + (qi + 1) + ' / ' + Q.length + ' 題';
    elQ.textContent = q.q;
    elOpts.innerHTML = '';
    elOpts.style.display = 'grid';
    for (var i = 0; i < q.o.length; i++){
      (function(i){
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'opt'; b.textContent = q.o[i];
        b.addEventListener('click', function(){
          if (answered) return;
          answered = true;
          var btns = elOpts.querySelectorAll('.opt');
          for (var j = 0; j < btns.length; j++){
            btns[j].disabled = true;
            if (j === q.a) btns[j].classList.add('good');
            if (j === i && i !== q.a) btns[j].classList.add('bad');
          }
          if (i === q.a) { score++; elFb.textContent = '✅ 啱！' + q.e; }
          else { elFb.textContent = '❌ 正確答案係「' + q.o[q.a] + '」。' + q.e; }
          if (qi < Q.length - 1) elNext.hidden = false;
          else showResult();
        });
        elOpts.appendChild(b);
      })(i);
    }
  }
  function showResult(){
    elMeta.textContent = '測驗完成';
    elQ.textContent = '你答啱咗 ' + score + ' / ' + Q.length + ' 題！';
    elOpts.innerHTML = '';
    elOpts.style.display = 'none';
    elFb.textContent = score >= 8 ? '勁！你已經掌握湘語入門嘅核心概念，可以去 Wp/hsn 讀短條目啦。' :
      score >= 5 ? '唔錯！返去第 3、4 章再溫一次聲調同核心詞，好快就上手。' :
      '唔緊要，湘語係新語言，慢慢嚟。由第 1 章重新睇一次，再試多次！';
    elNext.hidden = true;
    elRestart.hidden = false;
  }
  elNext.addEventListener('click', function(){ qi++; renderQ(); });
  elRestart.addEventListener('click', function(){
    qi = 0; score = 0; elRestart.hidden = true; renderQ();
  });
  renderQ();
})();
</script>
</body>
</html>`;

fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'guide.html'), html);

console.log('guide written', html.length, 'chars');
console.log('vocab cards', vocab.length, 'tones', tones.length, 'quiz', quiz.length);
console.log('counts sample:', ['亇', '噠', '跟', '隻', '箇', '啲', '冇', '唔', '其', '兩', '我裡', '我里', '爾', '麼子', '哪個', '幾多', '而今', '高頭', '肚裡', '箇當', '該塊子', '跍得', '勞爲', '勞慰', '喊噠做', '喊做'].map(w => w + ':' + cnt(w)).join(' '));
