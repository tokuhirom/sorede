// 指の動き: 押す、少しずれて押す、めくる。大きさは仮の値
import test from 'node:test';
import assert from 'node:assert/strict';
import {open} from './helper.mjs';

const H = 560, VIEW = 400;

function phone(kid) {
  const p = open({reduced: false}), {w, d} = p, P = w.HTMLElement.prototype, s = {long: false, turned: []}, top = new WeakMap;
  const cards = p.cards;
  P.scrollTo = function (o) { if (this.id === 'feed') { const n = Math.round(o.top / H); s.turned.push(n); p.$in.enter(cards()[n]) } else this.scrollTop = o.top };
  Object.defineProperty(P, 'offsetTop', {get() { return this.matches('#feed .c') ? cards().indexOf(this) * H : 0 }});
  Object.defineProperty(P, 'clientHeight', {get() { return VIEW }});
  Object.defineProperty(P, 'scrollHeight', {get() { return s.long ? 700 : VIEW }});
  Object.defineProperty(P, 'scrollTop', {get() { return top.get(this) || 0 }, set(v) { top.set(this, Math.max(0, Math.min(v, this.id === 'feed' ? 1e9 : this.scrollHeight - VIEW))) }});
  let clicks = 0; d.addEventListener('click', e => { if (e.target.closest('button')) clicks++ });
  const pe = (t, el, x, y) => { const e = new w.MouseEvent(t, {bubbles: true, clientX: x, clientY: y}); for (const [k, v] of [['pointerId', 1], ['pointerType', 'touch'], ['isPrimary', true]]) Object.defineProperty(e, k, {value: v}); el.dispatchEvent(e) };
  p.$in.setKid(kid);
  return {...p, s,
    at(sel, long = false) { s.long = long; const c = typeof sel === 'string' ? d.querySelector(sel) : sel; p.$in.enter(c); c.querySelector('.in').scrollTop = 0; p.$in.fit(c); return c },
    async drag(el, dx, dy, native = false) {
      await p.tick(420); clicks = 0; s.turned = []; pe('pointerdown', el, 100, 300);
      for (let i = 1; i <= 6; i++) pe('pointermove', el, 100 + dx * i / 6, 300 + dy * i / 6);
      pe('pointerup', el, 100 + dx, 300 + dy); if (native) p.tap(el); await p.tick(130);
      const m = d.querySelector('#more'), r = {clicks, opened: m.open, turned: s.turned.length}; m.open = false; return r;
    }};
}

for (const kid of [true, false]) test(kid ? '小学生モード' : '大人モード', async () => {
  const p = phone(kid), pushed = {clicks: 1, opened: true, turned: 0}, still = {clicks: 0, opened: false, turned: 0}, turn = {clicks: 0, opened: false, turned: 1};
  await p.go('all');
  const card = p.$in.EV.find(v => (v.mo || v.kd === 'd') && v.i !== p.$in.EV[0].i), sel = `[data-i="${card.i}"]`;
  for (const long of [false, true]) {
    for (const [dx, dy, native] of [[0, 0, true], [0, 12], [3, -20], [8, -29], [2, -9, true]]) assert.deepEqual(await p.drag(p.at(sel, long).querySelector('[data-more]'), dx, dy, native), pushed, `${dx},${dy} ずれて押す`);
    let c = p.at(sel, long); assert.deepEqual(await p.drag(c.querySelector('[data-more]'), 0, -90), long ? still : turn, 'ボタンの上からめくる');
    if (long) assert.ok(c.querySelector('.in').scrollTop > 0, '長いカードは、先に中が動く');
    c = p.at(sel, long); assert.deepEqual(await p.drag(c.querySelector('.hk .hm'), 0, -90), long ? still : turn, 'ヒキの上からめくる');
    if (long) { c = p.at(sel, true); c.querySelector('.in').scrollTop = 300; assert.deepEqual(await p.drag(c.querySelector('.hk .hm'), 0, -90), turn, '終わりまで読んだら、次へ') }
  }
  await p.go('flow');
  assert.deepEqual(await p.drag(p.at(p.cards()[5]).querySelector('[data-more]'), 0, -20), pushed);
  assert.equal((await p.drag(p.at(p.cards()[5]).querySelector('.rc button'), 0, -15)).clicks, 1);
  assert.deepEqual(p.errs, []);
});
