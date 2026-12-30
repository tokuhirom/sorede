// ヒキとことばで飛び、たどった道から元の場所へ戻る
import test from 'node:test';
import assert from 'node:assert/strict';
import {open} from './helper.mjs';

const back = async p => { p.tap('#home'); p.tap('#list [data-back]'); await p.tick(400) };

test('ヒキでつながり、分かれ、終わりまで行って、戻る', async () => {
  const p = open(), {d, tap, see, cards} = p;
  await p.go('all');
  const v = p.$in.EV.find(v => v.n.length > 2 && v.n.every(x => x[0])), c = d.querySelector(`[data-i="${v.i}"]`);
  see(c); tap(c.querySelector('.hm')); await p.tick(80);
  assert.equal(p.hash(), '#trail');
  assert.deepEqual(p.ids().slice(0, 2), [v.i, v.n[0][0]].map(String));
  assert.ok(cards()[1].querySelector('.ans').textContent.includes(v.n[0][2]), '答えが頭に出る');
  see(cards()[0]); see(cards()[1]); see(cards()[2]);
  tap('#home'); assert.equal(d.querySelectorAll('#list .pth button').length, 3); d.querySelector('#sheet').close();
  tap(cards()[0].querySelector('.ho button')); assert.equal(cards()[1].dataset.i, String(v.n[1][0]), '分かれ道');
  see(cards()[1]);
  for (let g = 0; cards().at(-1).dataset.end == null && g < 900; g++) see(cards().at(-1));
  assert.ok(cards().at(-1).dataset.end != null, '終わりのカード');
  see(cards().at(-1)); await back(p);
  assert.equal(p.hash(), '#all'); assert.deepEqual(p.errs, []);
});

test('ガチャ、クイズ、時代のカードからも飛んで戻れる', async () => {
  const p = open(), {d, tap, see, cards} = p;
  await p.go('gacha'); tap('[data-draw]'); await p.tick(60); tap('#feed .hm'); await p.tick(80); await back(p);
  assert.ok(d.querySelector('.gone')); assert.equal(p.mode(), 'gacha');
  await p.go('quiz'); tap('.qs [data-a]'); tap('#feed .hm:not([data-out])'); await p.tick(80); await back(p); assert.ok(d.querySelector('.an'));
  await p.go('flow'); see(cards()[3]); tap(cards()[3].querySelector('[data-eh]')); await p.tick(80);
  assert.ok(cards()[0].querySelector('.ans')); see(cards()[0]); await back(p); assert.equal(p.hash(), '#flow');
  assert.deepEqual(p.errs, []);
});

test('ことばを押すと説明が出て、そこからカードへ飛べる', async () => {
  const p = open(), {d, tap, see, cards} = p;
  await p.go('all');
  const c = cards().find(c => { const k = c.querySelector('.kw'); return k && p.$in.TERMS[k.dataset.t][2].some(i => String(i) !== c.dataset.i) });
  see(c); tap(c.querySelector('.kw')); assert.ok(d.querySelector('#word').open); tap('#word [data-w]'); await p.tick(80);
  assert.ok(!d.querySelector('#word').open); assert.equal(p.hash(), '#trail'); assert.equal(cards()[0].dataset.i, c.dataset.i);
  see(cards()[0]); await back(p); assert.equal(p.hash(), '#all');
  await p.go('flow'); see(cards()[0]); tap(cards()[7].querySelector('[data-more]')); tap('#more .kw'); tap('#word [data-w]');
  assert.ok(!d.querySelector('#more').open, '下から出た画面は閉じる'); assert.deepEqual(p.errs, []);
});
