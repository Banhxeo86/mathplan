// TV 송출 화면 (교사용 컴퓨터에 연결된 교실 TV)
import { getDB } from './db.js';
import { $, h, qs, roomPath, fmtTime, sortPlayers, finalRanking, beep, assetExists, unlockAudio, fracHTML } from './common.js';
import * as C from './content.js';
import { viewsHTML, rotSVG } from './draw.js';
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
      h('div', {}, h('span', { class: 'piece' }), ` 모두 피스 ${settings.startPieces ?? 5}개로 시작합니다.`),
      h('div', {}, h('span', { class: 'piece' }), ' 피스를 경매·베팅에 투자하고, 정확한 수학 계산과 심리전으로 피스를 모읍니다.'),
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
  if (step.kind === 'r1auc') {
    const cfg = C.R1_AUCTIONS[step.id];
    extra.append(h('div', { class: 'auc-grid' }, cfg.cards.map(c =>
      h('div', { class: 'auc-card' }, h('span', { class: 'badge' }, `카드 ${c.id} · 보상 비공개`), h('div', { class: 'title' }, c.name), h('div', { class: 'desc', html: fracHTML(c.desc) })))));
  }
  if (step.kind === 'r2view') {
    extra.append(h('div', { html: viewsHTML(C.R2_PUZZLES[step.id], 54) }));
  }
  if (step.kind === 'r3vault') {
    extra.append(h('div', { class: 'vault-grid' }, C.R3_VAULTS[step.id].map(v =>
      h('div', { class: 'vault-card' }, h('div', { class: 'rew' }, `보상 ${v.reward}피스 (N분의 1)`), h('b', { style: { fontSize: '28px' } }, v.name), h('div', { style: { fontSize: '22px', marginTop: '6px' } }, v.q)))));
  }
  if (step.kind === 'r4greedy') {
    const pr = C.R4_PROPS[step.id];
    const n = Math.max(1, Object.keys(players).length || settings.players || 8);
    extra.append(h('div', { class: 'card center', style: { maxWidth: '1000px', margin: '0 auto', padding: '26px' } },
      h('div', { style: { fontSize: '58px', fontWeight: 900, color: 'var(--gold)' }, html: fracHTML(pr.eq) }),
      h('div', { style: { fontSize: '30px', marginTop: '14px' } }, `공동 상금 ${n * pr.potPerPlayer}피스 · 폭발 한도: 합 ${Math.floor(n * pr.limitPerPlayer)} 이하`)));
  }
  if (step.kind === 'r5terr') {
    const bd = C.R5_BOARDS[step.id];
    extra.append(h('div', { class: 'row', style: { justifyContent: 'center', gap: '40px', alignItems: 'center' } },
      h('div', { class: 'ter-board', style: { margin: 0, width: '440px' } }, bd.grid.flatMap(row => row.map(v =>
        h('div', { class: 'ter-cell' + (v > 0 ? ' gem' : v < 0 ? ' bomb' : '') }, v > 0 ? `+${v}` : v < 0 ? String(v) : '·')))),
      h('div', { class: 'card col', style: { minWidth: '340px', fontSize: '26px' } },
        h('b', { class: 'gold', style: { fontSize: '28px' } }, '선택 가능한 원 (1칸 = 1 cm)'),
        bd.circles.map(c => h('div', {}, `• ${c.name}: ${c.clue}`)),
        h('div', { class: 'muted', style: { fontSize: '20px', marginTop: '8px' } }, '다른 친구의 원과 겹친 칸은 상쇄됩니다!'))));
  }
  if (step.kind === 'r6net') {
    extra.append(h('div', { class: 'row', style: { justifyContent: 'center', gap: '30px', alignItems: 'flex-start' } },
      h('div', { class: 'card', style: { minWidth: '340px' } }, h('b', { class: 'gold', style: { fontSize: '26px' } }, '밑면 (원)'),
        C.R6_BASES.map(b => h('div', { style: { fontSize: '24px', marginTop: '10px' } }, `${b.label}: ${b.desc}`))),
      h('div', { class: 'card', style: { minWidth: '460px' } }, h('b', { class: 'gold', style: { fontSize: '26px' } }, '옆면 (직사각형)'),
        C.R6_SIDES.map(s => h('div', { style: { fontSize: '24px', marginTop: '10px' } }, `${s.label}: 가로 ${s.w} × 세로 ${s.h} cm (${s.reward ? '보상 ' + s.reward : '불량?'})`)))));
  }
  if (step.kind === 'r6rot') {
    extra.append(h('div', { class: 'center' }, h('div', { html: rotSVG(300) }), h('div', { style: { fontSize: '26px', marginTop: '10px' } }, C.R6_ROT.desc)));
  }
  if (step.hand) extra.append(hiloTable(step));
  app.append(h('div', { class: 'tv' }, header(step), body, chips()));
  if (state.status === 'locked') app.append(h('div', { class: 'tv-cover', style: { background: 'rgba(10,8,14,.75)' } }, h('div', { class: 'big' }, '마감'), h('div', { class: 'sub' }, '정답 공개를 기다리세요')));
}
function revealView(step) {
  const body = h('div', { class: 'tv-body', style: { justifyContent: 'flex-start', paddingTop: '10px' } });
  body.append(h('div', { class: 'tv-title', style: { fontSize: '44px' } }, step.title));
  if (step.key) body.append(h('div', { class: 'keypanel', style: { fontSize: '28px' }, html: '정답: ' + fracHTML(step.key) }));
  if (step.hand) {
    body.append(hiloTable(step));
    app.append(h('div', { class: 'tv' }, header(step), body, chips()));
    return;
  }
  const ranked = sortPlayers(players).map(([pid, p]) => ({ pid, p, r: results[pid], a: answers[pid] })).sort((x, y) => (y.r?.pts || 0) - (x.r?.pts || 0) || x.p.num - y.p.num);
  body.append(h('div', { class: 'reveal-list', style: { marginTop: '14px' } }, ranked.map(({ pid, p, r, a }) => {
    const chk = a ? C.check(step, a, {}) : null;
    return h('div', { class: 'it' + (r?.pts > 0 ? ' plus' : '') },
      h('div', {}, h('b', {}, `${p.num}번 ${p.name}`), h('div', { class: 'why' }, `${chk?.show || '미제출'}${r?.why ? ' · ' + r.why : ''}`)),
      h('div', { class: 'pts' }, r ? (r.pts > 0 ? `+${r.pts}` : String(r.pts)) : ''));
  })));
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
