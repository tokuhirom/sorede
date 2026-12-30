// 「このころ日本では?」: 同じころの、別の題材のカードへ行って、戻る
import test from 'node:test';
import assert from 'node:assert/strict';
import {open, ID} from './helper.mjs';

const N = open().$in.PAIRS.near, skip = N ? false : 'この題材では使わない';

test('全部のカードに札があり、押すと、時代とカードが出る', {skip}, async () => {
  const p = open(), {d, tap} = p; p.$in.setKid(false); await p.go('all');
  const C = p.cards().filter(c => c.dataset.i); assert.equal(C.length, p.$in.EV.length);
  for (const c of C) {
    const v = p.$in.EV.find(x => String(x.i) === c.dataset.i), b = c.querySelector('[data-near]');
    assert.ok(b, v.t); tap(b); const w = d.querySelector('#word');
    assert.ok(w.open); assert.ok(w.textContent.includes(v.y), v.t); assert.equal(w.querySelectorAll('[data-out]').length, v.j[2].length);
    assert.ok(v.j[2].length || w.textContent.includes(N.none), v.t); // カードがないなら、理由が出る
    for (const [i, same] of v.j[2]) { assert.ok(N.c[i], v.t); if (same) assert.equal(N.c[i][0].match(/\d+/)[0], v.y.match(/\d+/)[0], v.t) }
    tap('#word [data-wx]');
  }
  assert.deepEqual(p.errs, []);
});

test('切り口の途中から行って、戻ると、同じカードから', {skip}, async () => {
  const p = open(); p.$in.setKid(false); await p.go('pol'); const c = p.cards()[20]; p.see(c); p.tap(c.querySelector('[data-near]'));
  const out = p.d.querySelector('#word [data-out]').dataset.out; try { p.tap('#word [data-out]') } catch {}
  const f = JSON.parse(p.w.sessionStorage.getItem('sorede-from')); assert.deepEqual([f.t, f.i, `${N.t}.${f.to}`], [ID, +c.dataset.i, out]); assert.ok(!p.d.querySelector('#word').open);
  const b = open({url: `https://example.com/sorede/${ID}/${p.hash()}`, session: {...p.w.sessionStorage}, local: {...p.w.localStorage}}); await b.tick(80);
  assert.equal(b.hash(), p.hash()); assert.equal(b.$in.Sv().at.pol, +c.dataset.i);
});

test('来た先のはじめのカードにだけ、もどるボタンが出る', async () => {
  const q = open(), me = q.$in.EV[40].i, t = q.$in.PAIRS.ids.find(x => x !== ID), url = `https://example.com/sorede/${ID}/#c${me}`;
  const p = open({url, session: {'sorede-from': JSON.stringify({t, i: 5, to: me})}}); await p.tick(80);
  const C = p.cards(); assert.equal(C[0].querySelector('[data-ret]').textContent, `${p.$in.PAIRS.names[t]}へもどる`);
  p.see(C[0]); p.tap(C[0].querySelector('[data-hk]')); await p.tick(80); assert.equal(p.d.querySelectorAll('[data-ret]').length, 1);
  p.tap('[data-ret]'); await p.tick(20); assert.deepEqual(p.errs, []); p.w.dispatchEvent(new p.w.Event('pagehide'));
  for (const s of [{}, {'sorede-from': JSON.stringify({t, i: 5, to: me + 1})}, {'sorede-from': JSON.stringify({t: ID, i: 5, to: me})}, {'sorede-from': 'x'}]) {
    const n = open({url, session: s}); await n.tick(80); assert.ok(!n.d.querySelector('[data-ret]')); assert.deepEqual(n.errs, []);
  }
});
