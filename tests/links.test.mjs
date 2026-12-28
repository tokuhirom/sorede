// カードのつながり: 行き止まりがなく、どこからでも来られ、最後まで行けるか
import test from 'node:test';
import assert from 'node:assert/strict';
import {open} from './helper.mjs';

const p = open(), {EV, TERMS} = p.$in, by = Object.fromEntries(EV.map(v => [v.i, v]));

test('そのままめくって止まっても、まだ通っていない筋が残っている', () => {
  const stuck = EV.filter(v => {
    const seen = [v.i];
    for (;;) {
      const x = by[seen.at(-1)].n.find(x => !seen.includes(x[0]));
      if (!x) break;
      if (!x[0]) return false;
      seen.push(x[0]);
    }
    return !seen.some(i => by[i].n.some(x => x[0] && !seen.includes(x[0])));
  });
  assert.deepEqual(stuck.map(v => v.t), []);
});

test('どのカードからも、最後のカードへ行ける', () => {
  const back = {};
  EV.forEach(v => v.n.forEach(x => (back[x[0]] ??= []).push(v.i)));
  const ok = new Set([0]), q = [0];
  while (q.length) for (const i of back[q.pop()] || []) if (!ok.has(i)) { ok.add(i); q.push(i) }
  assert.deepEqual(EV.filter(v => !ok.has(v.i)).map(v => v.t), []);
});

test('最初のカードから、どのカードへも行ける', () => {
  const a = EV[0].i, ok = new Set([a]), q = [a];
  while (q.length) for (const x of by[q.pop()].n) if (x[0] && !ok.has(x[0])) { ok.add(x[0]); q.push(x[0]) }
  assert.deepEqual(EV.filter(v => !ok.has(v.i)).map(v => v.t), []);
});

test('カードのどのことばを押しても、つながる先がある', async () => {
  await p.go('all');
  const none = new Set();
  for (const c of p.cards()) for (const k of c.querySelectorAll('.kw')) {
    p.tap(k);
    if (!p.d.querySelector('#word [data-w],#word [data-wn]')) none.add(k.textContent);
    p.tap('#word [data-wx]');
  }
  assert.deepEqual([...none], []);
  assert.ok(TERMS.length);
});
