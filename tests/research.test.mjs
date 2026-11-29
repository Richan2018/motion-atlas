import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import {researchEditions} from '../research-data.mjs';

test('new articles use a stable section and do not alter the main material',()=>{
  const data={days:[{date:'2026-11-30',fullText:'# New\n## UI 动效\n**[作品](https://example.com/work)**\n## 延伸阅读（不计入案例）\n### 新论文\n原文：[论文](https://example.com/paper)\n发现：文字。\n## 其它\n[忽略](https://example.com/ignore)'},{date:'2026-11-29',fullText:'# No research'}]};
  const editions=researchEditions(data);
  assert.deepEqual(editions.map(d=>d.articles.length),[1,0]);
  const [entry]=editions[0].articles;
  assert.equal(entry.title,'新论文');
  assert.deepEqual(entry.links,[{label:'论文',url:'https://example.com/paper'}]);
  assert.match(entry.description,/发现/);
});

test('supports historical inline, sibling headers and historical appendix boundaries',()=>{
  const db=JSON.parse(fs.readFileSync(new URL('../data.json',import.meta.url)));
  const entries=new Map(researchEditions(db).map(x=>[x.date,x.articles]));
  const d=date=>entries.get(date);
  assert.equal(d('2026-11-07').length,5);
  assert.equal(d('2026-11-10').length,3);
  assert.equal(d('2026-11-12').length,4);
  assert.equal(d('2026-11-21').length,5);
  assert.equal(d('2026-11-29').length,2);
  assert.equal(d('2026-11-14').length,0);
  assert.ok(d('2026-11-16').find(a=>a.links[0].url.startsWith('https://developer.apple.com/')));
  assert.ok(d('2026-11-29').some(a=>a.links[0].url==='https://zzm.blue/assets/thesis/thesis-paper.pdf'));
});

test('URLs are deduplicated and credential-bearing links are not shown',()=>{
  const [d]=researchEditions({days:[{date:'2026-11-30',fullText:'## 延伸阅读\n**[Source](https://example.com/read)**\n[Repeat](https://example.com/read) and https://alice:secret@example.org/path'}]});
  assert.equal(d.articles.length,1);
  assert.equal(d.articles[0].links.length,1);
});
