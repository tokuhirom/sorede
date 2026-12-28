// メニュー、切り口えらび、戻る操作
import test from 'node:test';
import assert from 'node:assert/strict';
import {open} from './helper.mjs';

test('はじめての人が、迷わず1枚目に着く', async () => {
  const p = open({reduced: false}), {d, tap, see, cards, w} = p;
  await p.tick(); assert.equal(p.mode(), 'menu');
  assert.ok(d.querySelector('#sp'), 'はじめだけ年表が縮む'); tap('#sp'); await p.tick(450); assert.ok(!d.querySelector('#sp'));
  tap('.op.main'); assert.ok(d.querySelector('#lv').open, 'モードを聞く'); tap('#lv [data-kid="1"]'); await p.tick(60);
  assert.equal(p.mode(), 'pick'); tap('.ln[data-go=flow]'); await p.tick(60);
  assert.equal(cards()[0].dataset.era, '0'); see(cards()[0]); see(cards()[4]);
  w.history.back(); await p.tick(60); assert.equal(p.mode(), 'pick');
  w.history.back(); await p.tick(60); assert.equal(p.mode(), 'menu');
  assert.ok(d.querySelector('.op.main').textContent.startsWith('つづきから')); assert.deepEqual(p.errs, []);
});

test('つづきから始め、切り口をえらび直し、メニューへ戻る', async () => {
  const p = open(), {d, tap, see, cards, w} = p, lens = Object.keys(p.$in.LENS)[3];
  p.$in.setKid(false);
  tap('.op[data-play=pick]'); await p.tick(60); tap(`.ln[data-go=${lens}]`); await p.tick(60);
  assert.equal(p.mode(), 'lens'); const i = cards()[2].dataset.i; see(cards()[2]);
  w.history.go(-2); await p.tick(120); assert.equal(p.mode(), 'menu'); tap('.op.main'); await p.tick(60);
  see(cards().find(c => c.dataset.i === i));
  tap('#home'); assert.ok(d.querySelector('#sheet').open); tap('#list [data-repick]'); await p.tick(60); assert.equal(p.mode(), 'pick');
  w.history.back(); await p.tick(60); assert.equal(p.mode(), 'menu');
  tap('.op.main'); await p.tick(60); see(cards()[2]); tap(cards()[2].querySelector('.hk .hm')); await p.tick(80); see(cards()[0]);
  tap('#home'); tap('#list [data-menu]'); await p.tick(420); assert.equal(p.mode(), 'menu'); assert.equal(p.hash(), '#menu');
  tap('[data-play=zukan]'); await p.tick(60); p.type(p.$in.EV[5].t.slice(0, 2)); tap('.tl'); await p.tick(60); assert.equal(p.mode(), 'lens');
  w.history.back(); await p.tick(60); assert.equal(p.mode(), 'zukan'); assert.ok(d.querySelector('#zq').value, '検索も残る');
  assert.deepEqual(p.errs, []);
});

test('題名をえらぶページへ戻れる', async () => {
  const p = open({referrer: 'https://example.com/sorede/'});
  await p.tick();
  assert.equal(p.d.documentElement.dataset.top, '../');
  assert.equal(p.d.querySelector('#home').getAttribute('aria-label'), '題名をえらぶ画面へ');
  let n = 0; p.w.history.back = () => n++; p.tap('#home'); assert.equal(n, 1);
});
