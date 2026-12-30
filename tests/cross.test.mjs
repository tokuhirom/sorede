// 題材どうしの行き来と、場所の切り口
import test from 'node:test';
import assert from 'node:assert/strict';
import {open, ID} from './helper.mjs';

test('#c番号 で開くと、そのカードから始まり、続きもめくれる', async () => {
  const i = open().$in.EV[40].i, p = open({url: `https://example.com/sorede/${ID}/#c${i}`}), {see, cards} = p;
  await p.tick(80); assert.equal(p.ids()[0], String(i)); assert.equal(p.mode(), 'trail');
  see(cards()[0]); assert.ok(cards().length > 1); assert.equal(p.hash(), `#c${i}`);
  p.tap('#home'); p.tap('#list [data-menu]'); await p.tick(420); assert.equal(p.mode(), 'menu'); assert.deepEqual(p.errs, []);
});

test('ない番号なら、メニューを開く', async () => {
  const p = open({url: `https://example.com/sorede/${ID}/#c99999`}); await p.tick(60); assert.equal(p.mode(), 'menu');
});

test('別の題材へ行って戻ると、クイズは答えのあとから、たどった道は同じ所から', async () => {
  const p = open(); p.$in.setKid(false); await p.go('quiz'); p.$in.streak(6);
  while (!p.d.querySelector('.ds')) { p.tap('.qs [data-a]'); if (!p.d.querySelector('.ds')) p.tap('[data-nextq]') }
  const q = p.d.querySelector('.qq').textContent, k = p.$in.Sv(), t = p.$in.PAIRS.ids.find(x => x !== ID);
  try { p.$in.leaveFor(t, 1) } catch {}
  const s = Object.fromEntries(Object.entries({...p.w.sessionStorage})), b = open({url: `https://example.com/sorede/${ID}/#quiz`, session: s}); await b.tick(60);
  assert.ok(k); assert.equal(b.d.querySelector('.qq').textContent, q); assert.ok(b.d.querySelector('.an')); b.tap('[data-nextq]'); assert.ok(!b.d.querySelector('.an'));

  const r = open(); await r.go('all'); const c = r.cards()[10]; r.see(c); r.tap(c.querySelector('.hm')); await r.tick(80); r.see(r.cards()[0]); r.see(r.cards()[1]);
  const ids = r.ids().slice(0, 2); try { r.$in.leaveFor(t, 1) } catch {}
  const u = open({url: `https://example.com/sorede/${ID}/#trail`, session: Object.fromEntries(Object.entries({...r.w.sessionStorage}))}); await u.tick(80);
  assert.deepEqual(u.ids().slice(0, 2), ids); assert.equal(u.mode(), 'trail');
});

test('小学生モードと大人モードは、題材どうしでそろう', () => {
  assert.equal(open({local: {'sorede-kid': '1'}}).$in.Sv().kid, true);
  const p = open(); p.$in.setKid(false); assert.equal(p.w.localStorage.getItem('sorede-kid'), '0');
});

test('場所でえらぶと、その場所のカードだけが出る', async () => {
  const p = open(), P = Object.keys(p.$in.PLACE);
  await p.go('pick'); assert.equal(p.d.querySelectorAll('.lns').length, P.length ? 2 : 1);
  for (const k of P) { await p.go(k); assert.ok(p.ids().filter(Boolean).every(i => p.$in.EV.find(v => String(v.i) === i).at[0].includes(k)), k) }
  if (P.length) assert.ok(p.$in.EV.every(v => v.at?.[0].length && v.at[0].every(k => P.includes(k)) && v.at[1]));
  assert.deepEqual(p.errs, []);
});
