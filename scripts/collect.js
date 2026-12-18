#!/usr/bin/env node
'use strict';
/* 湘語維基孵化場（Incubator Wp/hsn）語料收集器 */
const fs = require('fs');
const path = require('path');
const OUT = process.env.OUT_DIR || path.join(__dirname, '..', 'data');
const API = 'https://incubator.wikimedia.org/w/api.php';
const UA = { 'User-Agent': 'DSH-xiang-wiki-research/1.0 (educational corpus study; phone)' };

const sleep = ms => new Promise(r => setTimeout(r, ms));

async function api(params) {
  const u = new URL(API);
  for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v);
  u.searchParams.set('format', 'json');
  u.searchParams.set('formatversion', '2');
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const r = await fetch(u, { headers: UA });
      if (!r.ok) throw new Error('http ' + r.status);
      return await r.json();
    } catch (e) {
      if (attempt === 3) throw e;
      await sleep(1500 * (attempt + 1));
    }
  }
}

async function main() {
  const titles = [];
  let cont = null;
  do {
    const p = { action: 'query', list: 'allpages', apprefix: 'Wp/hsn/', apnamespace: '0', aplimit: '500' };
    if (cont) p.apcontinue = cont;
    const j = await api(p);
    for (const pg of j.query.allpages) titles.push(pg.title);
    cont = j.continue ? j.continue.apcontinue : null;
  } while (cont);
  console.log('pages found:', titles.length);
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, 'titles.json'), JSON.stringify(titles.map(t => ({ title: t })), null, 1));

  // 1) 最新內容 + 基本資料
  const pages = [];
  for (let i = 0; i < titles.length; i += 40) {
    const batch = titles.slice(i, i + 40);
    const lp = { action: 'query', prop: 'info|revisions', titles: batch.join('|'),
                 rvprop: 'content|timestamp|user|comment|ids|size', rvslots: 'main',
                 inprop: 'url|displaytitle' };
    let j = await api(lp);
    for (const pg of j.query.pages) {
      const rev = pg.revisions && pg.revisions[0];
      pages.push({
        title: pg.title, pageid: pg.pageid, ns: pg.ns, length: pg.length,
        touched: pg.touched, url: pg.fullurl,
        content: rev && rev.slots ? (rev.slots.main.content || '') : '',
        lastRev: rev ? { id: rev.revid, ts: rev.timestamp, user: rev.user, comment: rev.comment, size: rev.size } : null
      });
    }
    console.log('content batch', Math.min(i + 40, titles.length), '/', titles.length);
    await sleep(400);
  }
  fs.writeFileSync(path.join(OUT, 'pages.json'), JSON.stringify(pages));

  // 2) 完整修訂史
  const histories = {};
  let done = 0;
  for (const t of titles) {
    const revs = [];
    let rcont = null;
    do {
      const p = { action: 'query', prop: 'revisions', titles: t, rvprop: 'ids|timestamp|user|comment|size|flags',
                  rvlimit: '500', rvdir: 'newer', rvslots: 'main' };
      if (rcont) p.rvcontinue = rcont;
      const j = await api(p);
      const pg = j.query.pages[0];
      if (pg.revisions) revs.push(...pg.revisions);
      rcont = j.continue ? j.continue.rvcontinue : null;
    } while (rcont);
    histories[t] = revs.map(r => ({ id: r.revid, ts: r.timestamp, user: r.user || '(hidden)', comment: r.comment || '', size: r.size, minor: !!r.minor }));
    done++;
    if (done % 20 === 0) console.log('history', done, '/', titles.length);
    await sleep(250);
  }
  fs.writeFileSync(path.join(OUT, 'histories.json'), JSON.stringify(histories));

  // 3) 站點資料
  const si = await api({ action: 'query', meta: 'siteinfo', siprop: 'general|statistics' });
  fs.writeFileSync(path.join(OUT, 'siteinfo.json'), JSON.stringify(si.query || si, null, 1));
  console.log('done. pages', pages.length, 'total bytes', pages.reduce((a, p) => a + (p.length || 0), 0));
}
main().catch(e => { console.error('FATAL', e); process.exit(1); });
