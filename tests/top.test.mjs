// 題名をえらぶページ
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {JSDOM} from 'jsdom';
import {ROOT} from './helper.mjs';

test('公開中の題名だけが押せて、行き先がある', () => {
  const d = new JSDOM(fs.readFileSync(`${ROOT}/dist/index.html`, 'utf8')).window.document, T = JSON.parse(fs.readFileSync(`${ROOT}/content/titles.json`, 'utf8'));
  assert.equal(d.querySelectorAll('.t').length, T.length);
  assert.deepEqual([...d.querySelectorAll('a')].map(a => a.getAttribute('href')), T.filter(t => !t.soon).map(t => t.id + '/'));
  for (const a of d.querySelectorAll('a')) assert.ok(fs.existsSync(`${ROOT}/dist/${a.getAttribute('href')}index.html`));
});
