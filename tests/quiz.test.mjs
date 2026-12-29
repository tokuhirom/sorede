// 対比クイズ: 答えが1つに決まるか、両方の題材のカードへ行けるか
import test from 'node:test';
import assert from 'node:assert/strict';
import {open, ID} from './helper.mjs';

const p = open(), {PAIRS, QS} = p.$in, side = x => x.a.t === ID ? [x.a, x.b] : [x.b, x.a];

test('出来事の年は、近いものどうしで、説明の「〇年ちがい」とも合う', () => {
  for (const {a, b, w} of PAIRS.same) {
    const g = Math.abs(a.q - b.q);
    assert.ok(g <= 25 || a.q < 0 && g <= 150, `${a.n} / ${b.n}`);
    if (/^どちらも\d+年。/.test(w)) assert.equal(a.q, b.q, w);
    const m = w.match(/^(\d+)年ちがい/); if (m) assert.equal(g, +m[1], w);
  }
});

for (const kid of [true, false]) test(`${kid ? '小学生' : '大人'}モード: 選択肢が重ならず、正しい答えが1つだけ`, () => {
  p.$in.setKid(kid);
  for (const n of [0, 5, 8, 20]) for (const k of Object.keys(QS)) for (let i = 0; i < 150; i++) {
    p.$in.streak(n);
    const z = QS[k](), o = z.o.map(x => x.t);
    assert.equal(new Set(o).size, o.length, z.q); assert.ok(z.a >= 0 && z.a < o.length, z.q);
    assert.ok(z.two ? o.length === 2 : o.length >= 2, z.q + o); assert.ok(z.why, z.q);
    const [x, y] = z.two2 || [];
    if (/」のころ、.+では\?$/.test(z.q) && !z.two) {
      const me = z.q.startsWith(`「${x.n}」`) ? x : y, gap = z.o.map(e => Math.abs(e.x.q - me.q));
      assert.equal(o.length, 3); assert.equal(Math.min(...gap), gap[z.a], z.q);
      gap.forEach((g, j) => j === z.a || assert.ok(g - gap[z.a] >= 25, `${z.q} ${o} ${gap}`));
    }
    if (z.q === 'どっちが先?') { const [s, t] = z.o.map(e => e.x); assert.equal(z.a, s.q < t.q ? 0 : 1); assert.notEqual(s.t, t.t) }
    if (/何時代/.test(z.q)) { const e = PAIRS.eras.find(e => e.name === o[z.a]), w = z.two2[1].q; assert.ok(e.a <= w && w < e.b, z.q + o[z.a]) }
    if (kid && z.two2) assert.ok([...PAIRS.same, ...PAIRS.like, ...PAIRS.tf].some(q => q.k && [q.a.i, q.b.i].includes(x.i)));
  }
});

test('答えのあとに、両方のカードへの入口が出る', async () => {
  p.$in.setKid(false); await p.go('quiz');
  let n = 0, both = 0;
  for (let i = 0; i < 200; i++) {
    p.tap('.qs [data-a]'); n++;
    if (p.d.querySelector('.ds')) { both++; assert.ok(p.d.querySelector('.ds [data-own]')); assert.ok(p.d.querySelector('.ds [data-out]')) } else assert.ok(p.d.querySelector('#feed .hk'));
    p.tap('[data-nextq]');
  }
  assert.ok(both / n > .75, `対比の割合 ${both}/${n}`);
  p.tap('.qs [data-a]'); while (!p.d.querySelector('.ds')) { p.tap('[data-nextq]'); p.tap('.qs [data-a]') }
  const b = p.d.querySelector('[data-own]'), i = b.dataset.own; p.tap(b); await p.tick(80);
  assert.equal(p.ids()[0], i); assert.equal(p.hash(), '#trail'); assert.deepEqual(p.errs, []);
});

test('どの組も、両方の題材から出る', () => {
  for (const x of [...PAIRS.same, ...PAIRS.like, ...PAIRS.tf]) { const [me, you] = side(x); assert.ok(p.$in.EV.some(v => v.i === me.i)); assert.ok(you.c && you.m) }
});
