// 全部の画面を開いて、欠けた字や外へのリンクがないか
import test from 'node:test';
import assert from 'node:assert/strict';
import {open} from './helper.mjs';

const BAD = /undefined|NaN|\[object/;

for (const kid of [true, false]) test(kid ? '小学生モード' : '大人モード', async () => {
  const p = open(), {d, tap, go} = p;
  p.$in.setKid(kid);
  for (const m of ['flow', ...Object.keys(p.$in.LENS)]) {
    await go(m);
    assert.ok(p.cards().length > 3, m);
    assert.ok(!BAD.test(d.body.innerHTML), m);
    assert.equal(d.querySelectorAll('#feed a[href]').length, 0, '外へのリンク');
  }
  await go('all');
  for (const b of d.querySelectorAll('#feed [data-more]')) { tap(b); assert.ok(!BAD.test(d.querySelector('#more').innerHTML)); tap('#more [data-mx]') }
  await go('gacha');
  tap('[data-draw]'); await p.tick(60); assert.ok(d.querySelector('.rar')); tap('[data-draw]');
  await go('quiz');
  for (let i = 0; i < 400; i++) {
    const b = d.querySelectorAll('.qs [data-a]');
    assert.ok(b.length > 1); tap(b[0]);
    assert.ok(!BAD.test(d.querySelector('#feed').innerHTML)); tap('[data-nextq]');
  }
  await go('zukan'); p.type('道'); assert.ok(d.querySelector('#zl .tl') || d.querySelector('#zl .hit'));
  assert.deepEqual(p.errs, []);
});

test('諸説は、並べて見せるだけで、選ばせない', async () => {
  const p = open();
  await p.go('leg');
  const all = [...p.d.querySelectorAll('.th')];
  assert.ok(all.length > 5);
  for (const t of all) {
    assert.equal(t.querySelectorAll('button:not([data-w])').length, 0);
    assert.ok(t.querySelectorAll('li').length > 1);
    assert.ok(t.querySelector('.nt').textContent, 'いまどう見られているか');
  }
});
