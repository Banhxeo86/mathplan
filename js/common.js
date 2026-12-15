// 공통 도우미
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export function h(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(e.style, v);
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'html') e.innerHTML = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const k of kids.flat()) if (k != null && k !== false) e.append(k.nodeType ? k : document.createTextNode(String(k)));
  return e;
}
export const qs = (k) => new URLSearchParams(location.search).get(k);
export const roomPath = (code, sub = '') => `rooms/${code}${sub ? '/' + sub : ''}`;
export function fracHTML(str) {
  const esc = String(str ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  return esc.replace(/(?:(\d+)\s*과\s*)?(\d+)\/(\d+)/g, (_, w, n, d) =>
    `<span class="sfrac">${w ? `<span class="w">${w}</span>` : ''}<span class="f"><span>${n}</span><span class="b"></span><span>${d}</span></span></span>`);
}
export function fmtTime(ms) {
  if (ms == null) return '';
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
export function sortPlayers(players) {
  return Object.entries(players || {}).sort((a, b) => (a[1].num || 0) - (b[1].num || 0));
}
export function ranking(players) {
  return Object.entries(players || {}).sort((a, b) => (b[1].pieces || 0) - (a[1].pieces || 0) || (a[1].num - b[1].num));
}
// 파일이 있으면 경로, 없으면 null
const assetCache = {};
export async function assetExists(path) {
  if (path in assetCache) return assetCache[path];
  try { const r = await fetch(path, { method: 'HEAD', cache: 'no-store' }); assetCache[path] = r.ok; }
  catch { assetCache[path] = false; }
  return assetCache[path];
}
export async function bgImage(el, path) {
  if (await assetExists(path)) el.style.backgroundImage = `url("${path}")`;
}

// 효과음 (Web Audio, 파일 없이)
let actx = null;
export function beep(kind = 'tick') {
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const t = actx.currentTime;
    const tone = (f, d, type = 'sine', g = 0.15, at = 0) => {
      const o = actx.createOscillator(), v = actx.createGain();
      o.type = type; o.frequency.value = f; v.gain.setValueAtTime(g, t + at); v.gain.exponentialRampToValueAtTime(0.001, t + at + d);
      o.connect(v).connect(actx.destination); o.start(t + at); o.stop(t + at + d);
    };
    if (kind === 'tick') tone(880, 0.08, 'square', 0.05);
    if (kind === 'start') { tone(392, 0.25, 'sawtooth', 0.08); tone(587, 0.4, 'sawtooth', 0.08, 0.2); }
    if (kind === 'end') { tone(330, 0.3, 'square', 0.1); tone(220, 0.6, 'square', 0.1, 0.25); }
    if (kind === 'good') { tone(660, 0.12, 'triangle', 0.15); tone(990, 0.25, 'triangle', 0.15, 0.1); }
    if (kind === 'bad') tone(140, 0.35, 'sawtooth', 0.12);
    if (kind === 'reveal') { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.3, 'triangle', 0.1, i * 0.09)); }
    if (kind === 'submit') tone(740, 0.1, 'sine', 0.12);
  } catch { }
}
export function unlockAudio() {
  const f = () => { beep('submit'); window.removeEventListener('pointerdown', f); };
  window.addEventListener('pointerdown', f);
}
export function toast(msg, ms = 2200) {
  let t = $('#toast');
  if (!t) { t = h('div', { id: 'toast' }); document.body.append(t); }
  t.textContent = msg; t.classList.add('show');
  clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), ms);
}

// 최종 순위: 피스 → 수식 하이로우에서 이긴 판 수 → 번호
export async function finalRanking(db, code, players) {
  const wins = {};
  for (const id of ['hl1b', 'hl2b', 'hl3b']) {
    const res = await db.get(roomPath(code, `results/${id}`));
    for (const [pid, v] of Object.entries(res || {})) if (v.win) wins[pid] = (wins[pid] || 0) + 1;
  }
  return Object.entries(players || {}).sort((a, b) => (b[1].pieces || 0) - (a[1].pieces || 0) || (wins[b[0]] || 0) - (wins[a[0]] || 0) || a[1].num - b[1].num);
}
