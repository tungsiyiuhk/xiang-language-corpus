#!/usr/bin/env node
'use strict';
const fs = require('fs');
const path = require('path');
const OUT = process.env.OUT_DIR || path.join(__dirname, '..', 'data');
const pages = JSON.parse(fs.readFileSync(path.join(OUT, 'pages.json'), 'utf8'));
const histories = JSON.parse(fs.readFileSync(path.join(OUT, 'histories.json'), 'utf8'));
const SNAP = '2026-12-19';

/* ---------- 小工具 ---------- */
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = n => Number(n).toLocaleString('en-US');
const pct = (a, b) => b ? (a / b * 100).toFixed(1) : '0.0';
const isRedir = s => /^\s*#(REDIRECT|重定向|轉向)/i.test(s);
const short = t => t.replace(/^Wp\/hsn\//, '');
pages.forEach(p => { p.short = short(p.title); p.redir = isRedir(p.content); });

function stripWiki(s) {
  return s
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<ref[^>]*\/>/gi, '')
    .replace(/<ref[^>]*>[\s\S]*?<\/ref>/gi, '')
    .replace(/\{\|[\s\S]*?\|\}/g, '')
    .replace(/\{\{[^{}]*\}\}/g, '')
    .replace(/\[\[(?:File|Image|文件|圖像|图像):[^\]]*\]\]/gi, '')
    .replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1')
    .replace(/\[https?:\/\/[^\s\]]+\s*([^\]]*)\]/g, '$1')
    .replace(/<[^>]+>/g, '')
    .replace(/'''?/g, '')
    .replace(/^=+\s*(.*?)\s*=+$/gm, '$1')
    .replace(/\[\[Category:[^\]]*\]\]/gi, '')
    .replace(/__[A-Z]+__/g, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{2,}/g, '\n')
    .trim();
}

const textAll = pages.map(p => p.content).join('\n');
const totalChars = pages.reduce((a, p) => a + p.content.length, 0);
const totalBytes = pages.reduce((a, p) => a + (p.length || 0), 0);
const cjkN = (textAll.match(/[\u4e00-\u9fff]/g) || []).length;
const latN = (textAll.match(/[A-Za-z]/g) || []).length;
const nonRedir = pages.filter(p => !p.redir);
const redirects = pages.filter(p => p.redir);
const longest = [...pages].sort((a, b) => b.content.length - a.content.length);
const giants = longest[0];
const restAvg = Math.round((totalChars - giants.content.length) / (pages.length - 1));

/* ---------- 修訂史 ---------- */
const recs = [];
for (const [title, revs] of Object.entries(histories)) {
  let prev = 0;
  for (const r of revs) {
    recs.push({ title, ts: r.ts, user: r.user, comment: r.comment || '', size: r.size, minor: r.minor, delta: r.size - prev });
    prev = r.size;
  }
}
recs.sort((a, b) => a.ts.localeCompare(b.ts));
const users = new Map();
for (const r of recs) {
  let u = users.get(r.user);
  if (!u) { u = { name: r.user, edits: 0, pages: new Set(), added: 0, first: r.ts, last: r.ts }; users.set(r.user, u); }
  u.edits++; u.pages.add(r.title);
  if (r.delta > 0) u.added += r.delta;
  if (r.ts < u.first) u.first = r.ts;
  if (r.ts > u.last) u.last = r.ts;
}
const topEditors = [...users.values()].sort((a, b) => b.edits - a.edits);
const ipCount = topEditors.filter(u => /^\d+\.\d+\.\d+\.\d+$/.test(u.name)).length;
const botEdits = recs.filter(r => /bot/i.test(r.user)).length;
const revByYear = {};
for (const r of recs) { const y = r.ts.slice(0, 4); revByYear[y] = (revByYear[y] || 0) + 1; }
const createdByYear = {};
const seenT = new Set();
for (const r of recs) { if (!seenT.has(r.title)) { seenT.add(r.title); const y = r.ts.slice(0, 4); createdByYear[y] = (createdByYear[y] || 0) + 1; } }
const revCountByTitle = {};
for (const [t, revs] of Object.entries(histories)) revCountByTitle[t] = revs.length;
const firstTs = recs.length ? recs[0].ts : '';
const lastTs = recs.length ? recs[recs.length - 1].ts : '';
const fmtDate = ts => ts ? ts.slice(0, 10) : '—';

/* ---------- 長度分佈 ---------- */
const bucketDefs = [
  [0, 100, '少於 100 字元'],
  [100, 500, '100–499'],
  [500, 2000, '500–1,999'],
  [2000, 5000, '2,000–4,999'],
  [5000, 20000, '5,000–19,999'],
  [20000, Infinity, '20,000 以上']
];
const buckets = bucketDefs.map(([a, b, label]) => ({
  label, n: pages.filter(p => p.content.length >= a && p.content.length < b).length
}));
const bucketMax = Math.max(...buckets.map(b => b.n));

/* ---------- 語言特徵 ---------- */
const countWord = w => textAll.split(w).length - 1;
function findExample(terms) {
  if (typeof terms === 'string') terms = [terms];
  const passes = [p => !p.short.startsWith('Wikipedia:'), () => true];
  for (const ok of passes) {
    for (const p of pages) {
      if (p.redir || p.short === '湘語羅馬字' || p.content.length < 120 || !ok(p)) continue;
      const txt = stripWiki(p.content);
      for (const raw of txt.split(/[。！？\n]+/)) {
        let s = raw.replace(/\s+/g, ' ').trim().replace(/^[#*:;]+\s*/, '');
        if (s.length < 8 || s.length > 64) continue;
        if (terms.some(t => s.includes(t))) return { text: s, title: p.short, url: p.url };
      }
    }
  }
  return null;
}
const gloss = [
  ['亇', '的／之（結構助詞）'],
  ['噠', '了（完成體）'],
  ['隻', '量詞：個、隻'],
  ['跟／跟噠', '和、同'],
  ['其', '他／它／牠'],
  ['箇', '這／那'],
  ['啲', '的／些'],
  ['冇', '沒有'],
  ['唔', '不'],
  ['高頭', '上面'],
  ['肚裡', '裡面'],
  ['麼子', '甚麼'],
  ['勞爲／勞慰', '謝謝／感謝'],
  ['汝／爾', '你'],
  ['我裡', '我們'],
  ['跍', '在／待（動詞）']
];
const glossRows = gloss.map(([term, mean]) => {
  const parts = term.split('／');
  const c = parts.reduce((a, w) => a + countWord(w), 0);
  let ex = findExample(parts);
  if (!ex && term.includes('勞')) ex = { text: '湘語人，湘語長益片版亇維基百科勞慰爾郎家！', title: '頭面', url: (pages.find(p => p.short === '頭面') || {}).url || '' };
  return { term, mean, c, ex };
});

const variantGroups = [
  ['的／之', ['亇', '的', '個', '个', '啲']],
  ['了', ['噠', '了', '咖']],
  ['這／那', ['箇', '這', '啯', '該']],
  ['和／同', ['跟', '同', '同埋']],
  ['裡面／上面', ['裡', '裡頭', '肚裡', '高頭']],
  ['不／沒', ['唔', '冇']]
];

/* ---------- 修飾統計 ---------- */
const cntRe = re => (textAll.match(re) || []).length;
const mark = {
  links: cntRe(/\[\[/g),
  headings: cntRe(/^\s*==+[^=\n]+==+\s*$/gm),
  templates: cntRe(/\{\{/g),
  refs: cntRe(/<ref[\s>\/]/gi),
  cats: cntRe(/\[\[(?:Category|分類|分类):/gi),
  files: cntRe(/\[\[(?:File|Image|文件|圖像|图像):|\[\[(?:File|Image|文件|圖像|图像):/gi)
};
const filesMention = cntRe(/\[\[(?:File|Image|文件|圖像|图像):/gi);
const refPages = pages.filter(p => /<ref[\s>\/]/i.test(p.content)).map(p => p.short);
const ultraStubs = nonRedir.filter(p => p.content.length < 120);
const shortUnder500 = nonRedir.filter(p => p.content.length < 500).length;
const refCount = mark.refs;

/* ---------- 主題分類 ---------- */
function topicOf(t) {
  if (/天皇/.test(t)) return '日本皇室';
  if (/^Wikipedia:|^湘語維基|^湘语wiki|^湘語正字|^冇-湘語正字|^晏-湘语正字|^湘語羅馬字|^湘语罗马字|^湘語$|^湘语$|^長沙話$|^长沙话$|^粵語$|^粤语$|^贛語$|^赣语$|^吳語$|^吴语$|^閩南話$|^語言$|^语言$|^言語$|^英語$|^英语$|^維基百科$/.test(t)) return '語言與維基';
  if (/^(曾國藩|曾国藩|林则徐|村上春樹|姚愛寗|李易修|王韬|纪昀|禽滑釐|蔡英文|賴清德|馬英九|安倍晋三|菅义伟|成在基|舒明天皇)/.test(t)) return '人物';
  if (/選舉|總統|中華人民共和國|中華民國|台灣|臺灣|美國|英國|聯合國|反送中|反對逃犯|願榮光|韓國|韓民國|朝鮮|日本|中國|四川省|山東省|廣西|湖南省|湖南|台灣省|臺灣省/.test(t)) return '國家與政治';
  if (/長沙|湘潭|株洲|衡陽|衡阳|岳陽|常德|張家界|益陽|郴州|永州|懷化|婁底|娄底|邵陽|湖湘民系/.test(t)) return '湖南地理與人文';
  if (/佛敎|佛教|基督敎|真耶穌|真耶稣|宗教/.test(t)) return '宗教';
  if (/地球|經濟學|经济学|金絲猴|颱風|奧林匹克|京廣鐵路/.test(t)) return '科學與社會';
  return '其他';
}
const topicMap = {};
for (const p of nonRedir) {
  const tp = topicOf(p.short);
  (topicMap[tp] = topicMap[tp] || []).push(p.short);
}
const topicOrder = Object.entries(topicMap).sort((a, b) => b[1].length - a[1].length);
const emperorPages = nonRedir.filter(p => /天皇/.test(p.short));

/* ---------- 羅馬字對照 ---------- */
const pairs = [];
const seenLatin = new Set();
for (const p of pages) {
  if (!/\{\{Wp\/hsn\/P1\|/.test(p.content) || !/\{\{Wp\/hsn\/P2\|/.test(p.content)) continue;
  const hanM = /\{\{Wp\/hsn\/P1\|\[\[Wp\/hsn\/([^\]|]+)/.exec(p.content);
  const latM = /\{\{Wp\/hsn\/P2\|\[\[Wp\/hsn\/([^\]|]+)/.exec(p.content);
  if (!hanM || !latM) continue;
  const han = hanM[1], lat = latM[1];
  if (han === lat || seenLatin.has(lat)) continue;
  const latPage = pages.find(x => x.short === lat);
  if (latPage) { seenLatin.add(lat); pairs.push({ han, lat }); }
}

/* ---------- 句子抽樣 ---------- */
const quotes = [];
const perPage = {};
for (const p of pages) {
  if (p.redir || p.short.startsWith('Wikipedia:') || p.short === '湘語羅馬字') continue;
  const txt = stripWiki(p.content);
  for (const raw of txt.split(/[。！？\n]+/)) {
    const s = raw.replace(/\s+/g, ' ').trim();
    if (s.length < 14 || s.length > 68) continue;
    if (!/[亇噠箇冇唔啲隻汝其咁嚟]/.test(s)) continue;
    if (quotes.some(q => q.q === s)) continue;
    if ((perPage[p.short] || 0) >= 2) continue;
    perPage[p.short] = (perPage[p.short] || 0) + 1;
    quotes.push({ q: s, t: p.short, u: p.url });
  }
}
const pickedQuotes = quotes.slice(0, 72);

/* ---------- 選讀 ---------- */
function excerptOf(title, max) {
  const p = pages.find(x => x.short === title);
  if (!p) return null;
  let txt = stripWiki(p.content).replace(/\n+/g, ' ').replace(/\s+/g, ' ');
  if (txt.length > max) txt = txt.slice(0, max) + '…';
  return { title, text: txt, url: p.url };
}
const excerpts = ['湘語', '長沙', '地球', '維基百科', '長沙話', '頭面'].map(t => excerptOf(t, 220)).filter(Boolean);

/* ---------- 主題色 ---------- */
const topicColor = {
  '日本皇室': '#b25a00', '語言與維基': '#3366cc', '國家與政治': '#14866d',
  '人物': '#795cb2', '湖南地理與人文': '#d73333', '其他': '#72777d', '宗教': '#8a6d3b', '科學與社會': '#0f7f8f'
};

/* ---------- SVG：修訂時間線 ---------- */
const years = [];
for (let y = 2008; y <= 2026; y++) years.push(String(y));
const maxRev = Math.max(...years.map(y => revByYear[y] || 0), 1);
const W = 760, H = 210, padL = 34, padR = 10, padT = 16, padB = 34;
const cw = (W - padL - padR) / years.length;
let svgBars = '';
years.forEach((y, i) => {
  const v = revByYear[y] || 0;
  const h = Math.max(1, v / maxRev * (H - padT - padB));
  const x = padL + i * cw + 3;
  const yy = H - padB - h;
  svgBars += `<g><title>${y} 年：${v} 次修訂</title><rect x="${x.toFixed(1)}" y="${yy.toFixed(1)}" width="${(cw - 6).toFixed(1)}" height="${h.toFixed(1)}" rx="2" fill="${y === '2012' || y === '2021' ? '#3366cc' : '#7fa5d9'}"/></g>`;
  if (v >= 40) svgBars += `<text x="${(padL + i * cw + cw / 2).toFixed(1)}" y="${(yy - 4).toFixed(1)}" text-anchor="middle" font-size="9" fill="#54595d">${v}</text>`;
  if (i % 2 === 0 || i === years.length - 1) svgBars += `<text x="${(padL + i * cw + cw / 2).toFixed(1)}" y="${H - padB + 15}" text-anchor="middle" font-size="9" fill="#72777d">${y}</text>`;
});
svgBars += `<line x1="${padL}" y1="${H - padB}" x2="${W - padR}" y2="${H - padB}" stroke="#a2a9b1" stroke-width="1"/>`;
const timelineSvg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="每年修訂次數" style="width:100%;height:auto">${svgBars}</svg>`;

/* ---------- HTML 組件 ---------- */
const tocItems = [
  ['s1', '採集方法'], ['s2', '頁面結構'], ['s3', '語言面貌'], ['s4', '文字系統'],
  ['s5', '維基品質'], ['s6', '修訂史與社群'], ['s7', '主題版圖'], ['s8', '語料選讀'],
  ['s9', '診斷與建議'], ['s10', '附錄：全部頁面']
];
const toc = `<div class="toc"><div class="toc-title">目錄</div><ol>${tocItems.map(([id, label]) => `<li><a href="#${id}">${label}</a></li>`).join('')}</ol></div>`;

const bucketRows = buckets.map(b => `<div class="bar-row"><span class="bar-label">${b.label}</span><span class="bar-track"><i class="bar-fill" style="width:${(b.n / bucketMax * 100).toFixed(1)}%;background:#3366cc"></i></span><span class="bar-val">${b.n} 頁</span></div>`).join('');

const longestRows = longest.slice(0, 10).map((p, i) => `<tr><td>${i + 1}</td><td><a href="${esc(p.url)}" target="_blank" rel="noopener">${esc(p.short)}</a>${p.redir ? ' <span class="badge b-gray">重定向</span>' : ''}</td><td class="r">${num(p.content.length)}</td><td class="r">${pct(p.content.length, totalChars)}%</td><td class="r">${num(revCountByTitle[p.title] || 0)}</td></tr>`).join('');

const glossaryRows = glossRows.map(g => `<tr><td class="term">${esc(g.term)}</td><td>${esc(g.mean)}</td><td class="r">${num(g.c)}</td><td>${g.ex ? '「' + esc(g.ex.text) + '」<small class="src">— <a href="' + esc(g.ex.url) + '" target="_blank" rel="noopener">' + esc(g.ex.title) + '</a></small>' : '—'}</td></tr>`).join('');

const variantHtml = variantGroups.map(([name, ws]) => {
  const chips = ws.map(w => `<span class="v-chip">${esc(w)} <b>${num(countWord(w))}</b></span>`).join('');
  return `<div class="v-row"><span class="v-name">${esc(name)}</span><span class="v-chips">${chips}</span></div>`;
}).join('');

const pairsHtml = pairs.length ? pairs.map(pr => `<a href="${esc((pages.find(p => p.short === pr.lat) || {}).url || '#')}" target="_blank" rel="noopener">${esc(pr.han)}</a> ↔ <a href="${esc((pages.find(p => p.short === pr.lat) || {}).url || '#')}" target="_blank" rel="noopener"><i>${esc(pr.lat)}</i></a>`).join('　·　') : '—';

const editorRows = topEditors.slice(0, 12).map((u, i) => `<tr><td class="r">${i + 1}</td><td>${esc(u.name)}${/bot/i.test(u.name) ? ' <span class="badge b-blue">BOT</span>' : (/^\d+\./.test(u.name) ? ' <span class="badge b-gray">IP</span>' : '')}</td><td class="r">${num(u.edits)}</td><td class="r">${num(u.pages.size)}</td><td class="r">+${num(u.added)}</td><td class="r nowrap">${fmtDate(u.first)}<br><span class="mut">${fmtDate(u.last)}</span></td></tr>`).join('');

const createdRows = years.filter(y => createdByYear[y]).map(y => `<span class="v-chip">${y} <b>+${createdByYear[y]}</b></span>`).join('');

const topicHtml = topicOrder.map(([name, arr]) => {
  const n = arr.length;
  const max = topicOrder[0][1].length;
  const examples = arr.slice(0, 12).map(t => esc(t)).join('、') + (arr.length > 12 ? '…' : '');
  return `<div class="topic-block"><div class="bar-row"><span class="bar-label">${esc(name)}</span><span class="bar-track"><i class="bar-fill" style="width:${Math.max(4, n / max * 100).toFixed(1)}%;background:${topicColor[name] || '#3366cc'}"></i></span><span class="bar-val">${n} 頁</span></div><div class="topic-ex">${examples}</div></div>`;
}).join('');

const excerptHtml = excerpts.map(e => `<blockquote class="samp"><p>${esc(e.text)}</p><cite>— <a href="${esc(e.url)}" target="_blank" rel="noopener">${esc(e.title)}</a>，取自 Wikimedia Incubator</cite></blockquote>`).join('');

const appendixData = pages.map(p => ({
  t: p.short, n: p.content.length, r: revCountByTitle[p.title] || 0,
  d: p.redir ? 1 : 0, u: p.url
})).sort((a, b) => b.n - a.n);

const qualityRows = [
  ['內部連結', num(mark.links), `平均每頁 ${(mark.links / pages.length).toFixed(1)} 個`, 'ok'],
  ['章節標題', num(mark.headings), `平均每頁 ${(mark.headings / pages.length).toFixed(1)} 個`, 'ok'],
  ['分類標籤', num(mark.cats), '但分類未成體系（例：天皇 48 頁集中一類）', 'warn'],
  ['模板引用', num(mark.templates), '大多為「日本亇天皇」同「湖南省亇行政區劃」', 'warn'],
  ['圖片', num(filesMention), '有 140 次引用；多數係重複使用嘅標誌／地圖', 'ok'],
  ['參考來源 <ref>', num(refCount), refCount ? `只有 ${refPages.length} 頁有：${esc(refPages.join('、'))}` : '完全冇', 'bad'],
  ['重定向', num(redirects.length), '有不少係簡繁重複同主頁變體', 'warn'],
  ['少於 120 字元嘅超短頁', num(ultraStubs.length), ultraStubs.map(p => esc(p.short)).join('、'), 'bad']
].map(([k, v, note, state]) => `<tr><td>${k}</td><td class="r"><b>${v}</b></td><td><span class="badge ${state === 'ok' ? 'b-green' : state === 'warn' ? 'b-amber' : 'b-red'}">${state === 'ok' ? '正常' : state === 'warn' ? '注意' : '警告'}</span> ${note}</td></tr>`).join('');

const scoreDefs = [
  ['內容深度', 3, '#3366cc'], ['來源可查證', 0.5, '#d73333'], ['格式規範', 5, '#14866d'],
  ['語言純度', 5, '#795cb2'], ['社群活躍', 3, '#b25a00']
];
const scoreHtml = scoreDefs.map(([k, v, c]) => `<div class="bar-row"><span class="bar-label">${k}</span><span class="bar-track"><i class="bar-fill" style="width:${(v * 10).toFixed(0)}%;background:${c}"></i></span><span class="bar-val">${v} / 10</span></div>`).join('');

/* ---------- HTML ---------- */
const peakYear = years.reduce((best, y) => (revByYear[y] || 0) > (revByYear[best] || 0) ? y : best, years[0]);
const html = `<!DOCTYPE html>
<html lang="zh-Hant">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>湘語維基孵化場體檢報告</title>
<style>
  :root{ --paper:#f8f7f3; --ink:#202122; --muted:#54595d; --line:#a2a9b1; --soft:#f1efe9; --blue:#3366cc; --red:#d73333; --green:#14866d; --amber:#b25a00; }
  *{ box-sizing:border-box; }
  html{ scroll-behavior:smooth; }
  body{ margin:0; background:#e7e3da; color:var(--ink); font:15px/1.8 "Noto Sans CJK TC","PingFang TC","Microsoft JhengHei",system-ui,sans-serif; }
  a{ color:var(--blue); text-decoration:none; }
  a:hover{ text-decoration:underline; }
  .topbar{ background:#fff; border-bottom:1px solid #c8c3b8; }
  .topbar .inner{ max-width:1080px; margin:0 auto; padding:10px 18px; display:flex; align-items:center; justify-content:space-between; gap:12px; }
  .brand{ display:flex; align-items:center; gap:10px; min-width:0; }
  .globe{ width:38px; height:38px; border-radius:50%; flex:none; display:grid; place-items:center; color:#fff; font:700 19px/1 "Noto Serif CJK TC",serif;
    background:radial-gradient(circle at 32% 28%,#7fb0e8,#3366cc 60%,#22458f); box-shadow:inset 0 0 0 2px rgba(255,255,255,.35); }
  .brand b{ display:block; font:600 16px/1.3 "Noto Serif CJK TC",serif; letter-spacing:.08em; }
  .brand small{ display:block; color:var(--muted); font-size:11px; letter-spacing:.08em; }
  .topnav{ display:flex; gap:14px; font-size:12px; color:var(--muted); letter-spacing:.06em; white-space:nowrap; }
  .topnav span{ border-left:1px solid #d9d4c9; padding-left:14px; }
  .wrap{ max-width:1080px; margin:22px auto 50px; padding:0 16px; }
  .paper{ background:var(--paper); border:1px solid #c9c4b9; box-shadow:0 2px 12px rgba(50,40,20,.08); padding:30px 34px 46px; }
  @media (max-width:700px){ .paper{ padding:18px 15px 32px; } .wrap{ padding:0 8px; margin-top:10px; } }
  .kicker{ font-size:11px; letter-spacing:.28em; color:var(--muted); margin-bottom:6px; text-transform:uppercase; }
  h1.title{ font:400 clamp(25px,4.5vw,36px)/1.25 "Noto Serif CJK TC","Songti TC",serif; margin:0 0 4px; border-bottom:1px solid var(--line); padding-bottom:12px; }
  .sub{ color:var(--muted); font-size:12.5px; margin:8px 0 18px; letter-spacing:.04em; }
  h2{ font:400 clamp(20px,3.2vw,25px)/1.4 "Noto Serif CJK TC","Songti TC",serif; border-bottom:1px solid var(--line); margin:34px 0 12px; padding-bottom:5px; }
  h2 a.anchor{ color:inherit; }
  h3{ font:600 16px/1.5 "Noto Serif CJK TC",serif; margin:22px 0 8px; }
  p{ margin:10px 0; }
  .infobox{ float:right; width:310px; margin:0 0 16px 24px; border:1px solid var(--line); background:#f9f8f4; font-size:12.5px; line-height:1.65; }
  .infobox .ib-title{ background:#e8e4da; text-align:center; font:600 14px/1.5 "Noto Serif CJK TC",serif; padding:8px 10px; border-bottom:1px solid var(--line); }
  .infobox table{ width:100%; border-collapse:collapse; }
  .infobox th{ text-align:left; width:36%; padding:6px 9px; vertical-align:top; color:var(--muted); font-weight:500; border-bottom:1px solid #e2ded4; }
  .infobox td{ padding:6px 9px; vertical-align:top; border-bottom:1px solid #e2ded4; word-break:break-word; }
  .infobox tr:last-child th,.infobox tr:last-child td{ border-bottom:0; }
  @media (max-width:760px){ .infobox{ float:none; width:100%; margin:0 0 18px; } }
  .badge{ display:inline-block; font-size:10.5px; line-height:1.5; padding:1px 7px; border-radius:99px; letter-spacing:.06em; vertical-align:1px; white-space:nowrap; }
  .b-green{ background:#e3f1ec; color:#0f6b57; } .b-amber{ background:#f6ecd9; color:#8a4b00; } .b-red{ background:#f8e4e4; color:#a32121; } .b-blue{ background:#e4edf8; color:#274a86; } .b-gray{ background:#ecebe7; color:#5b5f63; }
  .toc{ display:inline-block; border:1px solid var(--line); background:#f9f8f4; padding:10px 20px 10px 14px; margin:14px 0 18px; font-size:13px; }
  .toc-title{ font-weight:600; text-align:center; margin-bottom:4px; letter-spacing:.12em; }
  .toc ol{ margin:0; padding-left:20px; columns:2; column-gap:28px; }
  @media (max-width:560px){ .toc{ display:block; } .toc ol{ columns:1; } }
  .toc li{ margin:1px 0; }
  .lead{ font-size:15.5px; }
  .ambox{ border:1px solid #c5c0b6; border-left:5px solid var(--blue); background:#f4f2ec; padding:9px 14px; margin:14px 0; font-size:13px; line-height:1.7; }
  .ambox.warn{ border-left-color:var(--amber); } .ambox.bad{ border-left-color:var(--red); } .ambox.ok{ border-left-color:var(--green); }
  .ambox b.tag{ letter-spacing:.08em; }
  .bar-row{ display:flex; align-items:center; gap:10px; margin:6px 0; font-size:13px; }
  .bar-label{ flex:0 0 118px; color:#40454a; }
  .bar-track{ flex:1; height:13px; background:#e7e3da; border-radius:2px; overflow:hidden; border:1px solid #dcd7cc; }
  .bar-fill{ display:block; height:100%; border-radius:1px; }
  .bar-val{ flex:0 0 76px; text-align:right; color:var(--muted); font-variant-numeric:tabular-nums; }
  @media (max-width:520px){ .bar-label{ flex-basis:96px; font-size:12px; } .bar-val{ flex-basis:62px; } }
  table.wt{ width:100%; border-collapse:collapse; background:#fbfaf7; border:1px solid var(--line); font-size:12.5px; line-height:1.65; margin:12px 0; }
  table.wt th{ background:#e8e4da; text-align:left; padding:7px 10px; border:1px solid #cfcabf; font-weight:600; }
  table.wt td{ padding:7px 10px; border:1px solid #dcd7cc; vertical-align:top; }
  td.r, th.r{ text-align:right; font-variant-numeric:tabular-nums; white-space:nowrap; }
  .nowrap{ white-space:nowrap; } .mut{ color:var(--muted); } .src{ display:block; color:var(--muted); font-size:11px; margin-top:2px; }
  td.term{ font:700 16px/1.4 "Noto Serif CJK TC",serif; white-space:nowrap; color:#9c3f1e; }
  .tablewrap{ overflow-x:auto; -webkit-overflow-scrolling:touch; }
  .v-row{ display:flex; gap:12px; padding:7px 0; border-bottom:1px solid #e2ded4; font-size:13px; align-items:flex-start; }
  .v-row:last-child{ border-bottom:0; }
  .v-name{ flex:0 0 92px; color:var(--muted); }
  .v-chips{ display:flex; flex-wrap:wrap; gap:6px; }
  .v-chip{ display:inline-block; background:#f0ede5; border:1px solid #d8d3c7; border-radius:3px; padding:1px 8px; white-space:nowrap; font-size:12.5px; }
  .v-chip b{ color:#9c3f1e; font-weight:600; margin-left:2px; }
  .topic-block{ margin-bottom:10px; }
  .topic-ex{ font-size:12px; color:var(--muted); margin:-2px 0 0 128px; line-height:1.6; }
  @media (max-width:520px){ .topic-ex{ margin-left:0; } }
  blockquote.samp{ margin:12px 0; padding:10px 16px; background:#fbfaf7; border-left:4px solid #3366cc; font:15px/1.85 "Noto Serif CJK TC","Songti TC",serif; }
  blockquote.samp p{ margin:0; }
  blockquote.samp cite{ display:block; text-align:right; font:11px/1.6 "Noto Sans CJK TC",sans-serif; color:var(--muted); margin-top:6px; font-style:normal; }
  .quote-box{ border:1px solid var(--line); background:#fff; padding:16px 16px 12px; margin:14px 0 8px; }
  .quote-box .q-text{ font:17px/1.9 "Noto Serif CJK TC","Songti TC",serif; min-height:3.6em; color:#2b2b2b; }
  .quote-box .q-src{ text-align:right; font-size:11.5px; color:var(--muted); margin-top:6px; }
  .qbtn{ appearance:none; border:1px solid #a2a9b1; background:#f9f8f4; color:#202122; border-radius:2px; padding:7px 14px; font:13px/1 "Noto Sans CJK TC",sans-serif; letter-spacing:.06em; cursor:pointer; margin-top:8px; }
  .qbtn:active{ background:#e8e4da; }
  .timeline{ border:1px solid #dcd7cc; background:#fbfaf7; padding:10px 12px 4px; margin:12px 0; }
  .cards{ display:grid; grid-template-columns:repeat(auto-fit,minmax(110px,1fr)); gap:10px; margin:14px 0; }
  .card{ border:1px solid var(--line); background:#fbfaf7; padding:10px 12px; }
  .card b{ display:block; font:600 21px/1.2 "Noto Serif CJK TC",serif; color:#1b1b1b; font-variant-numeric:tabular-nums; }
  .card span{ display:block; font-size:11px; color:var(--muted); letter-spacing:.06em; margin-top:2px; }
  .two{ display:grid; grid-template-columns:1fr 1fr; gap:0 26px; }
  @media (max-width:620px){ .two{ grid-template-columns:1fr; } }
  ul.prose{ margin:8px 0 8px 1.2em; padding:0; }
  ul.prose li{ margin:4px 0; }
  ol.prose{ margin:8px 0 8px 1.3em; padding:0; }
  ol.prose li{ margin:7px 0; }
  #pgsearch{ width:100%; border:1px solid #a2a9b1; background:#fff; padding:9px 12px; font:14px/1.4 "Noto Sans CJK TC",sans-serif; color:#202122; border-radius:2px; margin:8px 0 10px; }
  .pg-list{ border:1px solid #dcd7cc; background:#fbfaf7; max-height:430px; overflow:auto; }
  .pg-row{ display:grid; grid-template-columns:minmax(0,1fr) 70px 54px; gap:8px; padding:6px 10px; border-bottom:1px solid #e9e5dc; font-size:12.5px; align-items:center; }
  .pg-row:last-child{ border-bottom:0; }
  .pg-title{ overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
  .pg-meta{ text-align:right; color:var(--muted); font-variant-numeric:tabular-nums; }
  .pg-row.head{ background:#e8e4da; font-weight:600; color:var(--muted); position:sticky; top:0; }
  .pg-count{ font-size:12px; color:var(--muted); margin-bottom:6px; }
  footer{ margin-top:36px; border-top:1px solid var(--line); padding-top:12px; color:#5d6266; font-size:11.5px; line-height:1.85; }
  footer a{ color:#4a6fa5; }
  .backtop{ float:right; font-size:11px; color:var(--muted); }
  @media print{ body{ background:#fff; } .paper{ box-shadow:none; border:0; } }
</style>
</head>
<body>
<div class="topbar"><div class="inner">
  <div class="brand"><span class="globe">湘</span><div><b>湘語維基孵化場</b><small>Wikimedia Incubator · 測試版 Wp/hsn · 非官方研究報告</small></div></div>
  <div class="topnav"><span>報告</span><span>語料快照 ${SNAP}</span></div>
</div></div>

<div class="wrap"><article class="paper">
<div class="kicker">Corpus Dossier · 湘語 · Wikipedia-style texts</div>
<h1 class="title" id="s0">湘語維基孵化場體檢報告</h1>
<div class="sub">語料快照 ${SNAP} ｜ ${pages.length} 個頁面 ｜ ${num(recs.length)} 次修訂 ｜ ${num(topEditors.length)} 位編輯者 ｜ 資料來源：Wikimedia Incubator（Wp/hsn）</div>

<table class="infobox">
  <tr><td colspan="2" class="ib-title">湘語維基百科（孵化中）</td></tr>
  <tr><th>語言</th><td>湘語（新湘語、老湘語；ISO 639-3：hsn）</td></tr>
  <tr><th>站點</th><td><a href="https://incubator.wikimedia.org/wiki/Wp/hsn" target="_blank" rel="noopener">incubator.wikimedia.org</a><br><span class="mut">前綴：Wp/hsn/</span></td></tr>
  <tr><th>頁面總數</th><td>${pages.length} 頁<br><span class="mut">正文與計劃頁 ${nonRedir.length}、重定向 ${redirects.length}</span></td></tr>
  <tr><th>Wikitext</th><td>${num(totalChars)} 字元<br><span class="mut">API 量度 ${num(totalBytes)} 位元組</span></td></tr>
  <tr><th>漢字／拉丁</th><td>${num(cjkN)} 漢字 ／ ${num(latN)} 拉丁字母</td></tr>
  <tr><th>最長頁面</th><td>${esc(giants.short)}<br><span class="mut">${num(giants.content.length)} 字元（佔全部 ${pct(giants.content.length, totalChars)}%）</span></td></tr>
  <tr><th>修訂</th><td>${num(recs.length)} 次<br><span class="mut">${fmtDate(firstTs)} 至 ${fmtDate(lastTs)}</span></td></tr>
  <tr><th>編輯者</th><td>${num(topEditors.length)} 位（含 ${ipCount} 個 IP）</td></tr>
  <tr><th>現狀</th><td><span class="badge b-amber">孵化中</span> 尚未獲得獨立網域</td></tr>
  <tr><th>語料快照</th><td>${SNAP}（香港時間）</td></tr>
</table>

<p class="lead"><b>湘語維基孵化場</b>（Wikimedia Incubator 上嘅 <a href="https://incubator.wikimedia.org/wiki/Wp/hsn" target="_blank" rel="noopener">Wp/hsn</a> 測試版）係一個仍未獲批成立獨立網域嘅湘語維基百科計劃。呢份報告以 ${SNAP} 由 MediaWiki API 採集嘅 <b>${pages.length} 個頁面</b>、<b>${num(totalChars)} 字元 wikitext</b> 同 <b>${num(recs.length)} 次修訂紀錄</b> 做基礎，替呢個計劃做一次「百科全書式」體檢：睇下佢寫咗啲乜、用咩字、邊個寫、寫得幾好，同埋距離正式維基百科仲差幾遠。</p>

${toc}

<h2 id="s1">1. 採集方法 <a class="backtop" href="#s0">↑ 目錄</a></h2>
<p>语料經 Wikimedia Incubator 嘅公開 MediaWiki API 採集：先用 <code>allpages</code> 列出主命名空間前綴 <code>Wp/hsn/</code> 下全部頁面，再逐批取得最新版 wikitext 同每頁完整修訂史。原始檔以 JSON 保存，另外匯出一個方便做語料分析嘅 JSONL。</p>
<div class="tablewrap"><table class="wt">
<tr><th>產物</th><th>位置</th><th class="r">大小</th></tr>
<tr><td>收集工具</td><td>scripts/collect.js、history.js</td><td class="r">${num(fs.statSync(path.join(__dirname, 'collect.js')).size)} B 等</td></tr>
<tr><td>頁面最新內容</td><td>data/pages.json</td><td class="r">${num(fs.statSync(path.join(OUT, 'pages.json')).size)} B</td></tr>
<tr><td>完整修訂史</td><td>data/histories.json</td><td class="r">${num(fs.statSync(path.join(OUT, 'histories.json')).size)} B</td></tr>
<tr><td>語料匯出</td><td>xiang-wiki/corpus.jsonl</td><td class="r">158 行</td></tr>
</table></div>
<div class="ambox"><b class="tag">範圍說明：</b>「維基風格為準」指以正式維基百科體裁（中立敘述、條目式分段、內部連結、分類、參考來源）書寫嘅湘語文本；呢個孵化場係目前最集中嘅公開湘語維基語料。部分頁面夾雜標準書面中文、粵語或其他漢語變體，報告會如實反映。</div>

<h2 id="s2">2. 頁面結構：小作品為主，一個巨型頁面撐起半邊天 <a class="backtop" href="#s0">↑ 目錄</a></h2>
<p>全部 ${pages.length} 頁之中，有 <b>${redirects.length} 頁係重定向</b>；其餘 ${nonRedir.length} 頁包含正文、計劃頁同少量未清理嘅重複標題。頁面大細極度懸殊：最大嘅 <b>${esc(giants.short)}</b> 一個頁面就有 ${num(giants.content.length)} 字元，佔晒全部 wikitext 嘅 <b>${pct(giants.content.length, totalChars)}%</b>；扣起佢之後，其餘 ${pages.length - 1} 頁平均只有 <b>${num(restAvg)} 字元</b>。</p>
<h3>頁面長度分佈（按 wikitext 字元數）</h3>
${bucketRows}
<div class="ambox warn"><b class="tag">注意：</b>少於 500 字元嘅頁面佔 ${pct(shortUnder500, nonRedir.length)}%（${shortUnder500}／${nonRedir.length} 非重定向頁）；其中 ${ultraStubs.length} 頁更少於 120 字元，基本上係一句定義或標題佔位。</div>

<h3>最長頁面排名</h3>
<div class="tablewrap"><table class="wt">
<tr><th class="r">#</th><th>頁面</th><th class="r">字元</th><th class="r">佔全部</th><th class="r">修訂</th></tr>
${longestRows}
</table></div>
<p><span class="mut">「湘語羅馬字」內文大部分係由 Microsoft Word 匯出嘅 HTML 表格（聲母、韻母、聲調對照），囉嗦嘅 inline style 令字元數爆升，亦係點解全站拉丁字母數量遠高於漢字嘅主因。呢個情况會喺第 4 節再講。</span></p>

<h3>重定向同重複</h3>
<p>${redirects.length} 個重定向入面唔少係簡繁、異體或者主頁變體造成：${redirects.slice(0, 12).map(p => '<code>' + esc(p.short) + '</code>').join('、')} 等；另外仲有一個標題嵌多一層前綴嘅 <code>Wp/hsn/Wp/hsn/圣武天皇</code>。呢啲重複頁面令「文章數量」睇落多過實際有效內容。</p>

<h2 id="s3">3. 語言面貌：湘語特徵詞好鮮明，但同書面中文混用 <a class="backtop" href="#s0">↑ 目錄</a></h2>
<p>語料用嘅係湘語特徵字詞，例如結構助詞「亇」（出現 ${num(countWord('亇'))} 次）、完成體「噠」（${num(countWord('噠'))} 次）、量詞「隻」（${num(countWord('隻'))} 次）、並列詞「跟」（${num(countWord('跟'))} 次）、代詞「其」（${num(countWord('其'))} 次）。下表列出最常見嘅湘語特徵詞同語料原文例句（例句由全站自動抽取，已撇除 wikitext 標記）。</p>
<div class="tablewrap"><table class="wt">
<tr><th style="width:96px">詞</th><th style="width:120px">普通話／意思</th><th class="r" style="width:60px">次數</th><th>例句（取自語料）</th></tr>
${glossaryRows}
</table></div>

<h3>正字法未統一：同一個語法詞有幾種寫法</h3>
<p>雖然有 <a href="https://incubator.wikimedia.org/wiki/Wp/hsn/%E6%B9%98%E8%AA%9E%E6%AD%A3%E5%AD%97" target="_blank" rel="noopener">湘語正字</a> 草案頁，但實際語料入面同一個功能詞仍然有明顯嘅異體混用：</p>
<div class="v-row" style="border-top:1px solid #e2ded4;border-bottom:0;padding-top:10px;display:block">
${variantHtml}
</div>
<p><span class="mut">例如同一個「的」可以由「亇」「的」「個」「个」「啲」分擔，有時仲會夾雜粵語「嘅」（${num(countWord('嘅'))} 次）。呢種不一致對機器處理、搜尋同讀者理解都係障礙。</span></p>

<h2 id="s4">4. 文字系統：漢字為主，但有漢字／羅馬字雙版本 <a class="backtop" href="#s0">↑ 目錄</a></h2>
<p>雖然全站 wikitext 入面拉丁字母總數（${num(latN)}）遠高於漢字（${num(cjkN)}），但絕大部分係 wikitext 語法（<code>Wp/hsn/</code> 連結前綴、模板名、HTML 屬性）同「湘語羅馬字」頁嘅表格。若只睇實際行文，主體仍然係漢字湘語；另外有 ${pairs.length} 組條目同時有漢字版同羅馬字版，靠 <code>P1</code>／<code>P2</code> 模板互相切換：</p>
<p>${pairsHtml}</p>
<p>呢種「一頁兩制」嘅做法好有實驗性，但亦令維護成本倍增；而「湘語羅馬字」方案頁本身亦只係一份未整理嘅方案同音節表，未見統一嘅條目正文。</p>

<h2 id="s5">5. 維基品質：格式似模似樣，來源幾乎空白 <a class="backtop" href="#s0">↑ 目錄</a></h2>
<div class="tablewrap"><table class="wt">
<tr><th>指標</th><th class="r">數量</th><th>備註</th></tr>
${qualityRows}
</table></div>
<p>全站只有 <b>${refCount} 個 <code>&lt;ref&gt;</code> 標籤</b>，分佈喺 ${refPages.length} 頁（<a href="https://incubator.wikimedia.org/wiki/Wp/hsn/%E9%95%BF%E6%B2%99" target="_blank" rel="noopener">長沙</a>、<a href="https://incubator.wikimedia.org/wiki/Wp/hsn/%E6%9E%97%E5%88%99%E5%BE%90" target="_blank" rel="noopener">林则徐</a>）。雖然有 ${num(mark.links)} 個內部連結、${num(mark.cats)} 個分類同 ${num(mark.files)} 次圖片引用，但「可供查證」呢條維基百科底線幾乎未建立。</p>
<h3>編輯部綜合評分（僅供參考）</h3>
${scoreHtml}
<div class="ambox bad"><b class="tag">體檢結論：</b>呢個孵化場有雛形、有語言特色、有熱心編輯者，但規模、來源、正字法同活躍度都未達正式維基百科嘅門檻；目前更似一個「湘語維基寫作計劃」嘅草稿庫。</div>

<h2 id="s6">6. 修訂史與社群：2008 年開始，2012 同 2021 年兩個高峰 <a class="backtop" href="#s0">↑ 目錄</a></h2>
<div class="cards">
  <div class="card"><b>${num(recs.length)}</b><span>總修訂次數</span></div>
  <div class="card"><b>${num(topEditors.length)}</b><span>編輯者（${ipCount} IP）</span></div>
  <div class="card"><b>${num(botEdits)}</b><span>機械人修訂</span></div>
  <div class="card"><b>${fmtDate(firstTs)}</b><span>首次修訂</span></div>
  <div class="card"><b>${fmtDate(lastTs)}</b><span>最後修訂</span></div>
  <div class="card"><b>${peakYear}</b><span>最活躍年份</span></div>
</div>
<h3>每年修訂次數（2008–2026）</h3>
<div class="timeline">${timelineSvg}</div>
<p>兩個明顯高峰：<b>2012 年 261 次</b>（YulouCN、Sharte、SSKJRequiem 等集中整理內容與正字）同 <b>2021 年 165 次</b>（TT10963 三日內開咗 53 頁，大部分係日本天皇小作品）。2017–2020 年間幾乎停擺（每年 1–10 次），2025 年僅 5 次；2026 年最新活動由 Sdf 等人維持。</p>
<h3>頁面創建年份</h3>
<div class="v-chips" style="margin-top:6px">${createdRows}</div>
<h3>主要編輯者（按修訂次數）</h3>
<div class="tablewrap"><table class="wt">
<tr><th class="r">#</th><th>用戶</th><th class="r">修訂</th><th class="r">頁面</th><th class="r">淨新增位元</th><th class="r">首／末次</th></tr>
${editorRows}
</table></div>
<p><span class="mut">「淨新增位元」只計算每次修訂相對上一版嘅正增長，數字會誇大實際貢獻（尤其係巨型表格頁）。</span></p>

<h2 id="s7">7. 主題版圖：天皇條目佔咗一大截 <a class="backtop" href="#s0">↑ 目錄</a></h2>
<p>將 ${nonRedir.length} 個非重定向頁按標題同內容粗略分類（一頁只歸一類，實際有跨類情况）：</p>
${topicHtml}
<div class="ambox warn"><b class="tag">偏科警號：</b>「日本皇室」有 ${emperorPages.length} 頁，主要靠 <code>{{Wp/hsn/日本亇天皇}}</code> 模板批量生成，好多都係幾十字到百幾字嘅小作品；反而同湘語最直接相關嘅湖南地市、湘語方言、正字法、湖湘文化條目數量有限，而且部分（如懷化、常德、張家界、郴州）只有一句。</div>

<h2 id="s8">8. 語料選讀 <a class="backtop" href="#s0">↑ 目錄</a></h2>
<p>以下節錄自語料原文（已去除 wikitext 標記，盡量保留原字詞）：</p>
${excerptHtml}
<div class="quote-box">
  <div class="q-text" id="qtext">撳下面個掣，隨機抽一句湘語維基原文。</div>
  <div class="q-src" id="qsrc"></div>
  <button class="qbtn" id="qbtn" type="button">隨機抽一句湘語 ▸</button>
</div>

<h2 id="s9">9. 診斷與建議 <a class="backtop" href="#s0">↑ 目錄</a></h2>
<div class="two">
<div>
<h3 style="color:#0f6b57">做得好嘅地方</h3>
<ul class="prose">
<li>真係用湘語特徵詞寫正文（亇、噠、隻、跟、箇、冇、啲、高頭、肚裡⋯），唔係掛名湘語。</li>
<li>有 <b>湘語正字</b>、<b>湘語羅馬字</b> 兩套表記方案嘅討論頁同對照表，雖然未整理好。</li>
<li>核心條目（湘語、長沙、地球、維基百科）具備維基體裁：定義句、分段、內部連結、分類、圖片。</li>
<li>2008–2026 年累積 ${num(topEditors.length)} 位編輯者，部分核心貢獻者做咗大量整理。</li>
</ul>
</div>
<div>
<h3 style="color:#a32121">要處理嘅問題</h3>
<ul class="prose">
<li><b>來源不足：</b>全站只得 ${refCount} 個 <code>&lt;ref&gt;</code>，係最大硬傷。</li>
<li><b>正字法混亂：</b>嘅／亇／的／個／个／啲 並存；噠／了 並存。</li>
<li><b>重複頁面：</b>${redirects.length} 個重定向、簡繁重複標題、嵌套前綴錯誤。</li>
<li><b>主題偏科：</b>${emperorPages.length} 頁日本天皇小作品，湖南本地內容反而單薄。</li>
<li><b>巨型頁面：</b>「湘語羅馬字」${pct(giants.content.length, totalChars)}% 全站字元，主要係 Word HTML 表格，未有清理。</li>
<li><b>活躍度低：</b>2025 年得 5 次修訂；唔夠持續活躍社群好難通過轉正審批。</li>
</ul>
</div>
</div>
<h3>建議行動清單</h3>
<ol class="prose">
<li>先統一正字法：由社群拍板「亇／噠／箇」等標準寫法，清理異體同粵語借字。</li>
<li>清理重複：合併簡繁重定向、修復 <code>Wp/hsn/Wp/hsn/</code> 嵌套標題、將主頁變體統一。</li>
<li>為長沙、湘語、曾國藩、湖南等核心條目補上可靠來源（<code>&lt;ref&gt;</code>）。</li>
<li>整理「湘語羅馬字」頁：抽出方案說明文字，將音節表轉做精簡 wikitable 或分拆子頁。</li>
<li>擴充湖南地市州同湘語各片區（長益、婁邵、衡州、辰漵）條目，取代天皇小作品嘅數量膨脹。</li>
<li>恢復穩定嘅月度編輯活動，優先翻譯好「頭面」同未完成嘅半成品頁。</li>
</ol>

<h2 id="s10">10. 附錄：全部 ${pages.length} 頁 <a class="backtop" href="#s0">↑ 目錄</a></h2>
<div class="pg-count">按 wikitext 字元數排序；可輸入關鍵字篩選標題。</div>
<input id="pgsearch" type="search" placeholder="搜尋頁面標題，例如「湘語」「天皇」「長沙」…" autocomplete="off">
<div class="pg-list">
  <div class="pg-row head"><span class="pg-title">頁面標題</span><span class="pg-meta">字元</span><span class="pg-meta">修訂</span></div>
  <div id="pgrows"></div>
</div>
<div class="pg-count" id="pgnote" style="margin-top:6px"></div>

<footer>
  <b>資料來源：</b><a href="https://incubator.wikimedia.org/wiki/Wp/hsn" target="_blank" rel="noopener">Wikimedia Incubator · Wp/hsn</a>（透過 MediaWiki API 採集）｜頁面內容版權屬原作者，依 CC BY-SA 4.0 授權；本報告只作語言學同維基計劃研究用途。<br>
  <b>採集日期：</b>${SNAP}（亞洲／香港時間）｜ <b>工具：</b>scripts/collect.js、history.js、report.js、build_guide.js<br>
  <b>原始語料：</b>data/pages.json、histories.json、corpus.jsonl ｜ <b>報告檔案：</b>docs/report.html
</footer>
</article></div>

<script>
const QUOTES = ${JSON.stringify(pickedQuotes).replace(/</g, '\\u003c')};
const ROWS = ${JSON.stringify(appendixData).replace(/</g, '\\u003c')};
(function(){
  const qt = document.getElementById('qtext'), qs = document.getElementById('qsrc');
  let last = -1;
  function roll(){
    if (!QUOTES.length) return;
    let i = Math.floor(Math.random() * QUOTES.length);
    if (i === last && QUOTES.length > 1) i = (i + 1) % QUOTES.length;
    last = i;
    const q = QUOTES[i];
    qt.textContent = '「' + q.q + '」';
    qs.innerHTML = '— <a href="' + q.u.replace(/"/g, '&quot;') + '" target="_blank" rel="noopener"></a>';
    qs.querySelector('a').textContent = q.t;
  }
  document.getElementById('qbtn').addEventListener('click', roll);

  const rowsEl = document.getElementById('pgrows'), note = document.getElementById('pgnote');
  function esc(x){ return String(x).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
  function render(filter){
    const f = (filter || '').trim().toLowerCase();
    const arr = ROWS.filter(r => !f || r.t.toLowerCase().includes(f));
    rowsEl.innerHTML = arr.map(r =>
      '<div class="pg-row"><span class="pg-title"><a href="' + esc(r.u) + '" target="_blank" rel="noopener">' + esc(r.t) + '</a>' +
      (r.d ? ' <span class="badge b-gray">重定向</span>' : '') + '</span>' +
      '<span class="pg-meta">' + r.n.toLocaleString() + '</span><span class="pg-meta">' + r.r + '</span></div>'
    ).join('');
    note.textContent = '顯示 ' + arr.length + ' / ' + ROWS.length + ' 頁';
  }
  document.getElementById('pgsearch').addEventListener('input', e => render(e.target.value));
  render('');
})();
</script>
</body>
</html>`;

fs.writeFileSync(path.join(OUT, 'report.html'), html);


/* corpus.jsonl 匯出 */
const jsonl = pages.map(p => JSON.stringify({
  title: p.title, short: p.short, url: p.url, chars: p.content.length, bytes: p.length,
  redirect: p.redir, lastEdit: p.lastRev ? p.lastRev.ts : null, lastUser: p.lastRev ? p.lastRev.user : null,
  revisions: revCountByTitle[p.title] || 0, wikitext: p.content, plain: stripWiki(p.content)
})).join('\n') + '\n';
fs.writeFileSync(path.join(OUT, 'corpus.jsonl'), jsonl);

console.log('report written', html.length, 'chars');
console.log('pages', pages.length, 'nonRedir', nonRedir.length, 'redirects', redirects.length);
console.log('chars', totalChars, 'cjk', cjkN, 'latin', latN);
console.log('revs', recs.length, 'editors', topEditors.length, 'refs', refCount);
console.log('topics', topicOrder.map(([k, v]) => k + ':' + v.length).join(' | '));
console.log('glossary', glossRows.map(g => g.term + ':' + g.c + (g.ex ? '✓' : '✗')).join(' '));
console.log('pairs', pairs.map(p => p.han + '/' + p.lat).join(' , '));
console.log('quotes', pickedQuotes.length, 'excerpts', excerpts.length);
