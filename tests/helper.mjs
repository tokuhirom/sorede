// dist/ のページを jsdom で開く。実機のブラウザの動きそのものではない
import {JSDOM} from 'jsdom';
import fs from 'node:fs';
import path from 'node:path';

export const ROOT = path.resolve(import.meta.dirname, '..');
export const ID = process.env.TITLE || 'japan';
const DIR = path.join(ROOT, 'dist', ID);
export const file = f => fs.readFileSync(path.join(DIR, f), 'utf8');
const INNER = 'openNear,BY,EV,ERAS,TERMS,QUIZ,LENS,PLACE,TITLE,PAIRS,QS,fit,enter,setKid,openWord,ruby,leaveFor,Sv:()=>S,Qz:()=>Qz,streak:n=>{streak=n}';

export function open({reduced = true, url = `https://example.com/sorede/${ID}/`, referrer, session = {}, local = {}} = {}) {
  const errs = [], html = file('index.html').replace(/<script src.*?<\/script>|<link rel.*?>/g, '');
  const dom = new JSDOM(html, {runScripts: 'outside-only', url, referrer, pretendToBeVisual: true}), w = dom.window, d = w.document;
  let io, watched = new Set();
  w.matchMedia = () => ({matches: reduced});
  w.IntersectionObserver = class { constructor(f) { io = f; watched = new Set() } observe(e) { watched.add(e) } unobserve(e) { watched.delete(e) } disconnect() { watched.clear() } };
  w.HTMLDialogElement.prototype.showModal = function () { this.open = true };
  w.HTMLDialogElement.prototype.close = function () { this.open = false };
  w.HTMLElement.prototype.scrollIntoView = () => {};
  w.HTMLElement.prototype.scrollTo = () => {};
  for (const [k, v] of Object.entries(session)) w.sessionStorage.setItem(k, v);
  for (const [k, v] of Object.entries(local)) w.localStorage.setItem(k, v);
  w.addEventListener('error', e => errs.push(e.message));
  w.eval(['data.js', 'art.js', 'app.js'].map(file).join('\n').replace(/\}\s*$/, `window.$in={${INNER}};}`));
  const tick = (n = 40) => new Promise(r => setTimeout(r, n));
  const click = e => e.dispatchEvent(new w.MouseEvent('click', {bubbles: true, cancelable: true}));
  const tap = e => { const x = typeof e === 'string' ? d.querySelector(e) : e; if (!x) throw Error('ない: ' + e); click(x) };
  /** 画面を直に開く(切り口えらびのボタンと同じ印のボタンを押す) */
  const go = async m => { const b = d.createElement('button'); b.dataset.go = m; d.body.append(b); click(b); b.remove(); await tick() };
  const see = c => { if (!watched.has(c)) throw Error('見張っていないカード'); io([{isIntersecting: true, intersectionRatio: 1, target: c}]) };
  const cards = () => [...d.querySelectorAll('#feed .c')];
  const type = v => { const q = d.querySelector('#zq'); q.value = v; q.dispatchEvent(new w.Event('input', {bubbles: true})) };
  return {w, d, errs, tick, tap, go, see, cards, type, $in: {...w.$in, EV: [...w.$in.EV], TERMS: [...w.$in.TERMS]}, // 配列は、こちら側の Array にうつす
     ids: () => cards().map(c => c.dataset.i), mode: () => d.body.dataset.m, hash: () => w.location.hash, close: () => w.close()};
}
