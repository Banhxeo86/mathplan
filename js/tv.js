// TV 송출 화면 (교사용 컴퓨터에 연결된 교실 TV)
import { getDB } from './db.js';
import { $, h, qs, roomPath, fmtTime, sortPlayers, finalRanking, beep, assetExists, unlockAudio } from './common.js';
import * as C from './content.js';
import { solidSVG, circleBoard, topGridHTML } from './draw.js';
import { cubeView } from './cubes.js';

const app = $('#app');
let db, code, state = {}, settings = {}, players = {}, answers = {}, results = {}, assign = {}, meta = {}, hiloBets = {}, betUnsub;
let viewKey = '', cleanup = [], lastVideoAt = 0, ansUnsub, resUnsub, watchStepId;

unlockAudio();
init();
async function init() {
  db = await getDB();
  code = qs('room') || localStorage.getItem('mathplan-teacher-room');
  if (!code) { app.innerHTML = '<div class="waitbox"><h1>방 번호가 없어요</h1><p>교사 대시보드에서 TV 화면 열기를 눌러 주세요.</p></div>'; return; }
  if (await assetExists('assets/img/bg.jpg')) document.body.style.backgroundImage = 'url("assets/img/bg.jpg")';
  db.on(roomPath(code, 'settings'), v => { settings = v || {}; render(); });
  db.on(roomPath(code, 'players'), v => { players = v || {}; render(true); });
  db.on(roomPath(code, 'assign'), v => { assign = v || {}; render(true); });
  db.on(roomPath(code, 'meta'), v => { meta = v || {}; render(true); });
  db.on(roomPath(code, 'state'), v => {
    state = v || { step: 'lobby', status: 'wait' };
    if (state.video && state.videoAt && state.videoAt > lastVideoAt) { lastVideoAt = state.videoAt; playVideo(state.video); }
    watch(); render();
  });
  setInterval(() => {
    const t = $('#tvtimer'); if (!t) return;
    if (state.status === 'open' && state.endsAt) {
      const left = state.endsAt - db.now(); t.textContent = fmtTime(left); t.classList.toggle('warn', left < 15000);
      const s = Math.ceil(left / 1000); if (left > 0 && s <= 5 && s !== t._last) { t._last = s; beep('tick'); }
    } else t.textContent = state.status === 'locked' ? '마감' : '';
  }, 200);
}
function watch() {
  if (watchStepId === state.step) return;
  watchStepId = state.step;
  ansUnsub && ansUnsub(); resUnsub && resUnsub();
  answers = {}; results = {};
  betUnsub && betUnsub(); betUnsub = null; hiloBets = {};
  const st = C.stepById[state.step];
  if (st?.kind === 'hiloBuild') betUnsub = db.on(roomPath(code, `answers/hl${st.hand}a`), v => { hiloBets = v || {}; render(true); });
  ansUnsub = db.on(roomPath(code, `answers/${state.step}`), v => { answers = v || {}; render(true); });
  resUnsub = db.on(roomPath(code, `results/${state.step}`), v => { results = v || {}; render(true); });
}

// light=true: 학생 칩, 미로 같은 실시간 부분만 다시 그림
function render(light = false) {
  const step = C.stepById[state.step] || C.stepById.lobby;
  const key = `${step.id}|${state.status}`;
  if (light && key === viewKey) { liveUpdate(step); return; }
  if (key === viewKey && !light) { liveUpdate(step); return; }
  viewKey = key;
  cleanup.forEach(f => f()); cleanup = [];
  app.innerHTML = '';
  if (step.kind === 'lobby') return lobby();
  if (step.kind === 'intro') return intro();
  if (step.kind === 'end') return ending();
  if (state.status === 'wait') return roundCover(step);
  if (state.status === 'reveal') return revealView(step);
  return liveView(step);
}

// ---------- 화면들 ----------
function chips() {
  const step = C.stepById[state.step];
  return h('div', { class: 'tv-bottom', id: 'chips' }, sortPlayers(players).map(([pid, p]) =>
    h('div', { class: 'tv-chip' + (step?.dur && answers[pid] && state.status === 'open' ? ' sub' : '') }, `${p.num} ${p.name}`, h('span', { class: 'pc' }, h('span', { class: 'piece' }), p.pieces ?? 0))));
}
function liveUpdate(step) {
  if (state.status === 'reveal' && !liveUpdate._busy) { liveUpdate._busy = true; viewKey = ''; render(); liveUpdate._busy = false; return; }
  const c = $('#chips'); if (c) c.replaceWith(chips());
  const m = $('#livemaze'); if (m && step.kind === 'r4') m.replaceWith(liveMaze(step));
  const ht = $('#hilotable'); if (ht && step.hand) ht.replaceWith(hiloTable(step));
  const lj = $('#lobbyjoin'); if (lj) lj.replaceWith(lobbyJoin());
  const sc = $('#subcount'); if (sc) sc.textContent = `제출 ${Object.keys(answers).length} / ${Object.keys(players).length}`;
  if (step.kind === 'end') { viewKey = ''; render(); }
}
function lobbyJoin() {
  return h('div', { id: 'lobbyjoin', class: 'tv-bottom' }, sortPlayers(players).map(([, p]) => h('div', { class: 'tv-chip sub' }, `${p.num}번 ${p.name}`)));
}
function lobby() {
  const url = new URL('student.html', location.href).href.replace(/^https?:\/\//, '');
  const cov = h('div', { class: 'tv-cover intro-anim' },
    h('div', { class: 'logo big' }, 'MATH PLAN'),
    h('div', { class: 'sub', style: { marginTop: '10px' } }, '6학년 2학기 수학 · 내가 만드는 수학'),
    h('div', { style: { marginTop: '50px', fontSize: '34px' } }, '방 번호'),
    h('div', { style: { fontSize: '140px', fontWeight: 900, letterSpacing: '.15em', color: '#fff' } }, code),
    h('div', { style: { fontSize: '28px', color: 'var(--muted)' } }, url),
    lobbyJoin());
  coverBg(cov, 'assets/img/bg.jpg');
  app.append(cov);
}
async function intro() {
  const cov = h('div', { class: 'tv-cover intro-anim' },
    h('div', { class: 'logo big' }, 'MATH PLAN'),
    h('div', { class: 'sub', style: { margin: '16px 0 40px' } }, '여섯 개의 단원, 여섯 개의 게임'),
    h('div', { class: 'card', style: { fontSize: '30px', lineHeight: 1.8, textAlign: 'left', maxWidth: '1100px' } },
      h('div', {}, h('span', { class: 'piece' }), ` 모두 피스 ${settings.startPieces ?? 3}개로 시작합니다.`),
      h('div', {}, h('span', { class: 'piece' }), ' 미션마다 피스를 얻습니다. 같은 답을 낸 사람과 나눠 갖지 않는 독점 미션도 있습니다.'),
      h('div', {}, h('span', { class: 'piece' }), ' 탈락은 없습니다. 피스가 0개가 되어도 부활 문제로 돌아올 수 있습니다.'),
      h('div', {}, h('span', { class: 'piece' }), ' 최종 결전이 끝났을 때 피스가 가장 많은 사람이 우승합니다.')));
  coverBg(cov, 'assets/img/bg.jpg');
  if (await assetExists('assets/img/host.png')) cov.append(h('img', { class: 'hostimg', src: 'assets/img/host.png' }));
  app.append(cov);
  if (state.status !== 'played' && await assetExists('assets/video/opening.mp4') && lastVideoAt === 0) { lastVideoAt = 1; playVideo('assets/video/opening.mp4'); }
}
function roundCover(step) {
  const R = C.ROUNDS[step.round];
  const cov = h('div', { class: 'tv-cover' },
    h('div', { style: { fontSize: '40px', letterSpacing: '.4em', color: 'var(--muted)', fontWeight: 800 } }, R.no < 7 ? `ROUND ${R.no}` : 'FINAL'),
    h('div', { class: 'big', style: { fontSize: '130px' } }, step.kind === 'revive' ? '부활 문제' : R.name),
    h('div', { class: 'sub' }, R.unit),
    h('div', { style: { marginTop: '40px', fontSize: '44px', fontWeight: 800 } }, step.title),
    step.rule ? h('div', { style: { marginTop: '18px', fontSize: '30px', color: 'var(--gold)' } }, step.rule) : null,
    chips());
  coverBg(cov, `assets/img/${step.round}.jpg`, 'assets/img/bg.jpg');
  app.append(cov);
}
function header(step) {
  const R = C.ROUNDS[step.round];
  return h('div', { class: 'tv-top' },
    h('div', { class: 'rnd' }, `${R.no < 7 ? 'ROUND ' + R.no : 'FINAL'} · ${R.name}`),
    h('div', { class: 'row', style: { gap: '30px' } }, h('span', { id: 'subcount', style: { fontSize: '26px', color: 'var(--muted)' } }, `제출 ${Object.keys(answers).length} / ${Object.keys(players).length}`), h('span', { id: 'tvtimer', class: 'timer' })));
}
function liveView(step) {
  const body = h('div', { class: 'tv-body' });
  body.append(h('div', { class: 'tv-title' }, step.title), h('div', { class: 'tv-prompt' }, step.prompt), h('div', { class: 'tv-rule' }, step.rule || ''));
  const extra = h('div', { style: { marginTop: '24px' } });
  body.append(extra);
  if (step.kind === 'r1') {
    const sl = () => h('span', { class: 'slot', style: { width: '70px', height: '86px' } });
    const fb = () => h('span', { class: 'fracbox' }, sl(), h('span', { class: 'bar', style: { width: '80px' } }), sl());
    extra.append(h('div', { class: 'sentence', style: { fontSize: '42px' } }, '나는 오늘부터 ', fb(), ' 시간 동안 ', fb(), ' km를 달릴 거야.', h('div', { style: { fontSize: '36px', lineHeight: 1.4 } }, '그럼 1시간에 몇 km를 달릴 수 있을까?')),
      h('div', { class: 'tray' }, [2, 3, 4, 5, 6, 7, 8, 9].map(n => h('span', { class: 'ncard' }, String(n)))));
  }
  if (step.kind === 'r2' || step.grid) {
    const box = h('div', { class: 'cube3d', style: { height: '46vh', maxWidth: '900px', margin: '0 auto' } });
    extra.append(box);
    setTimeout(() => { const cv = cubeView(box, step.grid, { autoRotate: true }); cleanup.push(() => cv.dispose()); });
  }
  if (step.kind === 'r3') extra.append(h('div', { class: 'dec-expr', style: { fontSize: '90px' } }, '□.□□ ÷ □.□□'), h('div', { class: 'center muted', style: { fontSize: '26px' } }, '0~9 숫자 카드를 한 번씩만'));
  if (step.kind === 'r4') extra.append(liveMaze(step));
  if (step.kind === 'r5a') extra.append(h('div', { class: 'row', style: { justifyContent: 'center', gap: '16px' } }, C.CIRCLE_CARDS.map(c => h('div', { class: 'ccard', style: { fontSize: '30px' } }, c.label))));
  if (step.kind === 'r6a' || step.kind === 'r6b') extra.append(solidCards());
  if (step.hand) extra.append(hiloTable(step));
  app.append(h('div', { class: 'tv' }, header(step), body, chips()));
  if (state.status === 'locked') app.append(h('div', { class: 'tv-cover', style: { background: 'rgba(10,8,14,.75)' } }, h('div', { class: 'big' }, '마감'), h('div', { class: 'sub' }, '정답 공개를 기다리세요')));
}
function solidCards() {
  return h('div', { class: 'solids', style: { maxWidth: '1300px', margin: '0 auto' } }, C.SOLID_CARDS.map((c, i) => h('div', { class: 'scard', style: { fontSize: '20px' } }, h('div', { html: solidSVG(i, 110) }), h('b', {}, c.no), h('span', {}, c.dims))));
}
function liveMaze(step) {
  const M = C.MAZES[step.maze];
  const pos = {};
  for (const [pid, a] of Object.entries(answers)) { if (!a?.pos) continue; const k = a.pos.join(','); (pos[k] = pos[k] || []).push(players[pid]?.num || '?'); }
  const arrived = Object.entries(answers).filter(([, a]) => a?.arrivedAt).sort((a, b) => a[1].arrivedAt - b[1].arrivedAt).map(([pid]) => players[pid]);
  return h('div', { id: 'livemaze', class: 'row', style: { alignItems: 'flex-start', justifyContent: 'center', gap: '30px' } },
    h('div', { class: 'maze', style: { maxWidth: 'none' } }, M.grid.flatMap((row, r) => row.map((s, c) => {
      const k = `${r},${c}`;
      return h('div', { class: 'mcell' + (s === 'X' ? ' rock' : s === 'S' ? ' start' : s === 'H' ? ' home' : ''), style: { fontSize: '26px' } }, C.cellLabel(s), pos[k] ? h('div', { class: 'moles' }, pos[k].map(n => h('span', { style: { fontSize: '16px' } }, `🐹${n}`))) : null);
    }))),
    h('div', { class: 'card', style: { minWidth: '280px', fontSize: '26px' } }, h('div', { class: 'gold', style: { fontWeight: 900, marginBottom: '8px' } }, '도착 순서'), arrived.length ? arrived.map((p, i) => h('div', {}, `${i + 1}. ${p?.num}번 ${p?.name}`)) : h('div', { class: 'muted' }, '아직 없음')));
}
function revealView(step) {
  const body = h('div', { class: 'tv-body', style: { justifyContent: 'flex-start', paddingTop: '10px' } });
  body.append(h('div', { class: 'tv-title', style: { fontSize: '44px' } }, step.title));
  if (step.key) body.append(h('div', { class: 'keypanel', style: { fontSize: '28px' } }, '정답: ', step.key));
  if (step.hand) {
    body.append(hiloTable(step));
    app.append(h('div', { class: 'tv' }, header(step), body, chips()));
    return;
  }
  if (step.kind === 'r5a') {
    const gal = h('div', { class: 'gallery' });
    for (const [pid, p] of sortPlayers(players)) {
      const a = answers[pid]; if (!a?.circles) continue;
      const cv = h('canvas', { width: 880, height: 420 });
      circleBoard(cv, { cm: 22, circles: a.circles, labels: true });
      const r = results[pid];
      gal.append(h('div', {}, cv, h('div', { class: 'cap' }, h('div', { class: 'nm' }, `${p.num}번 ${p.name} `, h('span', { class: 'gold' }, r ? (r.pts > 0 ? `+${r.pts}` : '0') : '')), h('div', { class: 'why' }, r?.why || ''))));
    }
    body.append(gal);
  } else if (step.kind === 'r6a') {
    body.append(h('div', { class: 'tv-prompt' }, '설명을 모두 받았어요. 다음 단계에서 친구의 설명을 보고 카드를 맞혀 보세요!'), solidCards());
  } else if (step.kind === 'r6b') {
    const list = h('div', { class: 'reveal-list', style: { gridTemplateColumns: '1fr' } });
    db.get(roomPath(code, 'answers/r6a')).then(descs => {
      for (const [pid, p] of sortPlayers(players)) {
        const d = descs?.[pid]; const ci = assign.r6?.[pid]; if (!d || ci == null) continue;
        list.append(h('div', { class: 'it' }, h('div', {}, h('b', {}, `${p.num}번 ${p.name}: `), d.text), h('div', { class: 'pts' }, `${C.SOLID_CARDS[ci].no} ${C.SOLID_CARDS[ci].solid}`)));
      }
    });
    body.append(list);
  }
  const ranked = sortPlayers(players).map(([pid, p]) => ({ pid, p, r: results[pid], a: answers[pid] })).sort((x, y) => (y.r?.pts || 0) - (x.r?.pts || 0) || x.p.num - y.p.num);
  if (step.kind !== 'r6a' && step.kind !== 'r5a') {
    body.append(h('div', { class: 'reveal-list', style: { marginTop: '14px' } }, ranked.map(({ pid, p, r, a }) => {
      const chk = a ? C.check(step, a, { assign: assign.r5m1?.[pid] }) : null;
      return h('div', { class: 'it' + (r?.pts > 0 ? ' plus' : '') },
        h('div', {}, h('b', {}, `${p.num}번 ${p.name}`), h('div', { class: 'why' }, step.kind === 'r5a' || step.kind === 'r6b' ? (r?.why || '') : `${chk?.show || '미제출'}${r?.why ? ' · ' + r.why : ''}`)),
        h('div', { class: 'pts' }, r ? (r.pts > 0 ? `+${r.pts}` : String(r.pts)) : ''));
    })));
  }
  app.append(h('div', { class: 'tv' }, header(step), body, chips()));
}
// ---------- 수식 하이로우 표 ----------
function hiloTable(step) {
  const deals = assign[`hilo${step.hand}`] || {};
  const build = step.kind === 'hiloBuild', rev = state.status === 'reveal';
  const bets = build ? hiloBets : answers;
  const carry = build && rev ? (meta[step.id]?.carryBefore || 0) : (meta.hiloCarry?.carry || 0);
  let pot = carry, known = true;
  const tiles = [];
  for (const [pid, p] of sortPlayers(players)) {
    const d = deals[pid];
    if (!d) { tiles.push(h('div', { class: 'hilo-tile fold' }, h('div', { class: 'nm' }, `${p.num} ${p.name}`), h('div', { class: 'line' }, '관전'))); continue; }
    const b = bets[pid];
    const showBet = build || rev;
    const bet = b ? (b.fold ? 1 : 1 + (Number(b.extra) || 0)) : 1;
    if (showBet) pot += Math.min(p.pieces || 0, bet); else known = false;
    const showHidden = build && rev;
    const cards = [showHidden ? d[0] : '?', d[1], d[2], build ? d[3] : ''];
    const mini = h('div', { class: 'mini' }, cards.map((c, i) => h('span', { class: i === 0 ? 'h' : (c === '' ? 'e' : '') }, c === '' ? '?' : String(c))));
    const r = results[pid];
    let line;
    if (!build) line = rev ? (b?.fold ? '포기' : `베팅 ${bet}`) : (b ? '베팅 완료' : '고민 중…');
    else if (b?.fold) line = '포기';
    else if (!rev) line = answers[pid] ? `베팅 ${bet}, 수식 제출` : `베팅 ${bet}, 수식 만드는 중…`;
    else { const chk = answers[pid] ? C.check(step, answers[pid], { deal: d }) : null; line = chk?.show || '미제출'; }
    tiles.push(h('div', { class: 'hilo-tile' + (b?.fold ? ' fold' : '') + (r?.win ? ' win' : '') },
      h('div', { class: 'nm' }, `${p.num} ${p.name}`, rev && build && r ? h('span', { class: 'gold' }, r.pts > 0 ? `+${r.pts}` : String(r.pts)) : null),
      mini, h('div', { class: 'line' }, line), rev && build && r?.why ? h('div', { class: 'line', style: { fontSize: '16px' } }, r.why) : null));
  }
  const m = meta[step.id];
  const potLine = build && rev && m ? `판돈 ${m.pot}피스${m.carry ? `, 승자 없음, ${m.carry}피스는 다음 판으로` : ''}` : known ? `판돈 ${pot}피스` : `넘어온 판돈 ${carry}피스 + 참가비와 베팅`;
  return h('div', { id: 'hilotable' },
    h('div', { class: 'row', style: { justifyContent: 'center', gap: '40px', marginBottom: '14px' } },
      h('div', { class: 'pot' }, potLine),
      h('div', { style: { fontSize: '28px', color: 'var(--muted)' } }, '하이는 20, 로우는 1에 가깝게')),
    h('div', { class: 'hilo-grid' }, tiles));
}

async function ending() {
  const r = await finalRanking(db, code, players);
  const top = r.slice(0, 3);
  const order = [top[1], top[0], top[2]].filter(Boolean);
  const heights = { 0: 340, 1: 250, 2: 190 };
  const cov = h('div', { class: 'tv-cover' },
    h('div', { class: 'logo', style: { fontSize: '70px', marginBottom: '40px' } }, 'MATH PLAN 최종 결과'),
    h('div', { class: 'podium' }, order.map(([pid, p]) => {
      const i = top.findIndex(x => x[0] === pid);
      return h('div', { class: 'p' }, h('div', { style: { fontSize: '36px', fontWeight: 900 } }, `${p.num}번 ${p.name}`), h('div', { style: { fontSize: '28px', color: 'var(--gold)' } }, `피스 ${p.pieces}`), h('div', { class: 'bar', style: { height: heights[i] + 'px' } }, `${i + 1}`));
    })),
    h('div', { class: 'tv-bottom', style: { marginTop: '30px' } }, r.slice(3).map(([, p], i) => h('div', { class: 'tv-chip' }, `${i + 4}위 ${p.name}`, h('span', { class: 'pc' }, p.pieces)))));
  coverBg(cov, 'assets/img/fin.jpg', 'assets/img/bg.jpg');
  app.append(cov);
  beep('reveal');
}
async function coverBg(el, path, fallback) {
  if (await assetExists(path)) el.style.backgroundImage = `url("${path}")`;
  else if (fallback && await assetExists(fallback)) el.style.backgroundImage = `url("${fallback}")`;
}
async function playVideo(src) {
  if (!(await assetExists(src))) return;
  $('.tv-video')?.remove();
  const v = h('video', { src, autoplay: true, playsinline: true });
  const wrap = h('div', { class: 'tv-video', onclick: () => wrap.remove() }, v);
  v.addEventListener('ended', () => wrap.remove());
  v.addEventListener('error', () => wrap.remove());
  document.body.append(wrap);
  v.play().catch(() => { v.muted = true; v.play().catch(() => wrap.remove()); });
}
