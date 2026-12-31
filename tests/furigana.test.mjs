// ふりがな: 全部の画面の漢字に付いているか。文ごとの正しい読み(build/<題材>/truth.json)とも合うか
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {open, file, ROOT, ID} from './helper.mjs';

const TRUE = JSON.parse(fs.readFileSync(`${ROOT}/build/${ID}/truth.json`, 'utf8')), KANJI = /[一-龥々]/;
const plain = n => { const c = n.cloneNode(true); c.querySelectorAll('rt').forEach(e => e.remove()); return c.textContent };

for (const kid of [true, false]) test(kid ? '小学生モード' : '大人モード', async () => {
  const p = open(), {d, tap, tick} = p, miss = new Set(), wrong = new Set(); let n = 0;
  p.$in.setKid(kid); p.w.eval(file('kana.js')); await tick();
  const check = root => {
    const W = d.createTreeWalker(root, 4);
    while (W.nextNode()) {
      const t = W.currentNode; if (!KANJI.test(t.data) || t.parentElement.closest('script,style,noscript,svg,ruby,.gl,input')) continue;
      const near = (t.previousSibling ? plain(t.previousSibling) : '') + t.data + (t.nextSibling?.textContent || '');
      for (const m of t.data.matchAll(/[一-龥々ヶ]+/g)) if (!/^[(「『]*[ぁ-んー、・ ]+[)」]/.test(t.data.slice(m.index + m[0].length)) && !/[(][ぁ-んー、・ ]+[)]/.test(near)) miss.add(m[0] + ' ← ' + near.slice(0, 40)); // 漢字(よみ) と書いてある所は、二重に付けない
    }
    for (const e of root.querySelectorAll('.tx,dd,dt,h2,h3,small,b,span,p,summary,button')) {
      const t = !e.closest('noscript') && TRUE[plain(e)]; if (!t) continue; n++;
      const got = new Set(); let i = 0;
      const walk = x => { for (const c of x.childNodes) if (c.nodeName === 'RUBY') { const b = plain(c); got.add([i, b.length, c.querySelector('rt').textContent].join()); i += b.length } else if (c.nodeType === 3) i += c.data.length; else walk(c) };
      walk(e);
      // 押せることばで切れると、分け方だけが変わることがある。読みを1字ずつの並びにして比べる
      const flat = a => [...a].map(x => typeof x === 'string' ? x.split(',') : x).sort((a, b) => a[0] - b[0]).map(x => x[2]).join('');
      if (flat(got) !== flat(t)) wrong.add(`${plain(e).slice(0, 60)}\n  画面 ${flat(got)}\n  正解 ${flat(t)}`);
    }
  };
  for (const m of ['flow', 'all', 'leg', 'old']) {
    if (m !== 'all' && m !== 'flow' && !p.$in.LENS[m]) continue;
    await p.go(m);
    for (const c of p.cards()) p.$in.enter(c); // 近くのカードにだけ付くので、全部を通る
    await tick(); check(d.body);
    if (m === 'flow' || m === 'all') for (const b of [...d.querySelectorAll('#feed [data-more]')]) { tap(b); await tick(0); check(d.querySelector('#more')) }
  }
  d.querySelector('#more').innerHTML = '';
  await p.go('all');
  for (let j = 0; j < p.$in.TERMS.length; j++) { p.$in.openWord(j, p.cards()[0]); await tick(0); check(d.querySelector('#word')) }
  d.querySelector('#word').innerHTML = '';
  await p.go('quiz');
  for (let i = 0; i < 120; i++) { tap('.qs [data-a]'); await tick(0); check(d.querySelector('#feed')); tap('[data-nextq]') }
  p.$in.Sv().seen[p.$in.EV[0].i] = 1; // 「まだ見てない」が出るように
  for (const m of ['menu', 'pick', 'zukan', 'gacha']) { await p.go(m); check(d.body) }
  assert.ok(n > 3000, `比べた文 ${n}`);
  assert.deepEqual([...miss], [], 'ふりがながない');
  assert.deepEqual([...wrong], [], '読みがちがう');
  assert.deepEqual(p.errs, []);
});

test('読みは、全部ひらがな', () => {
  const bad = Object.entries(TRUE).filter(([s]) => !s.includes('龥')).flatMap(([s, g]) => g.filter(x => !/^[ぁ-んー]+$/.test(x[2])).map(x => `${s.slice(x[0], x[0] + x[1])} ${x[2]} ← ${s.slice(0, 30)}`));
  assert.deepEqual(bad, []);
});
