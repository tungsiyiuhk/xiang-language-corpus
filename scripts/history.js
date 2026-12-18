#!/usr/bin/env node
'use strict';
const fs = require('fs');
const path = require('path');
const OUT = process.env.OUT_DIR || path.join(__dirname, '..', 'data');
const API = 'https://incubator.wikimedia.org/w/api.php';
const UA = { 'User-Agent': 'DSH-xiang-wiki-research/1.0 (educational corpus study; contact: local)' };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const HF = path.join(OUT, 'histories.json');
let histories = {};
try { histories = JSON.parse(fs.readFileSync(HF, 'utf8')); } catch (e) {}

async function api(params) {
  const u = new URL(API);
  for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v);
  u.searchParams.set('format', 'json'); u.searchParams.set('formatversion', '2'); u.searchParams.set('maxlag', '5');
  for (let attempt = 0; attempt < 8; attempt++) {
    let r;
    try { r = await fetch(u, { headers: UA }); }
    catch (e) { await sleep(2000 * (attempt + 1)); continue; }
    if (r.status === 429 || r.status === 503) {
      const ra = Number(r.headers.get('retry-after') || 0);
      const wait = Math.max(ra * 1000, 5000 * (attempt + 1));
      console.log('rate limited', r.status, 'waiting', Math.round(wait / 1000) + 's');
      await sleep(wait);
      continue;
    }
    if (!r.ok) { await sleep(2000 * (attempt + 1)); continue; }
    const j = await r.json();
    if (j.error && /maxlag|ratelimit/.test(j.error.code || '')) { await sleep(5000 * (attempt + 1)); continue; }
    return j;
  }
  throw new Error('api failed after retries');
}

async function main() {
  const titles = JSON.parse(fs.readFileSync(path.join(OUT, 'titles.json'), 'utf8')).map(x => x.title);
  let done = 0;
  for (const t of titles) {
    if (histories[t]) { done++; continue; }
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
      await sleep(300);
    } while (rcont);
    histories[t] = revs.map(r => ({ id: r.revid, ts: r.timestamp, user: r.user || '(hidden)', comment: r.comment || '', size: r.size, minor: !!r.minor }));
    fs.writeFileSync(HF + '.tmp', JSON.stringify(histories));
    fs.renameSync(HF + '.tmp', HF);
    done++;
    if (done % 10 === 0) { console.log('history', done, '/', titles.length, 'revs', Object.values(histories).reduce((a, b) => a + b.length, 0)); }
    await sleep(350);
  }
  console.log('DONE', Object.keys(histories).length, 'pages, total revs', Object.values(histories).reduce((a, b) => a + b.length, 0));
}
main().catch(e => { console.error('FATAL', e); process.exit(1); });
