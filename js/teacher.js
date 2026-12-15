// 교사 대시보드
import { getDB, isDemo } from './db.js';
import { DEFAULTS } from './config.js';
import { $, h, roomPath, fmtTime, sortPlayers, ranking, toast, beep } from './common.js';
import * as C from './content.js';

const app = $('#app');
let db, code, state = {}, settings = {}, players = {}, answers = {}, results = {}, assign = {}, meta = {}, selfeval = {};
const subs = [];
let ansUnsub = null, resUnsub = null, ansStep = null;

init();
async function init() {
  db = await getDB();
  const qRoom = new URLSearchParams(location.search).get('room');
  if (qRoom && (await db.get(roomPath(qRoom, 'settings')))) localStorage.setItem('mathplan-teacher-room', qRoom);
  code = localStorage.getItem('mathplan-teacher-room');
  if (!code || !(await db.get(roomPath(code, 'settings')))) code = await createRoom(DEFAULTS.players, DEFAULTS.startPieces);
  layout(); listen();
  setInterval(tick, 300);
}
async function createRoom(n, sp) {
  const c = String(Math.floor(1000 + Math.random() * 9000));
  await db.set(roomPath(c), { settings: { players: n, startPieces: sp, createdAt: db.now() }, state: { step: 'lobby', status: 'wait' } });
  localStorage.setItem('mathplan-teacher-room', c);
  return c;
}
function listen() {
  subs.forEach(u => u()); subs.length = 0;
  subs.push(db.on(roomPath(code, 'settings'), v => { settings = v || {}; paint(); }));
  subs.push(db.on(roomPath(code, 'state'), v => { state = v || { step: 'lobby', status: 'wait' }; watchStep(); paint(); }));
  subs.push(db.on(roomPath(code, 'players'), v => { players = v || {}; paint(); }));
  subs.push(db.on(roomPath(code, 'assign'), v => { assign = v || {}; paint(); }));
  subs.push(db.on(roomPath(code, 'meta'), v => { meta = v || {}; paint(); }));
  subs.push(db.on(roomPath(code, 'selfeval'), v => { selfeval = v || {}; }));
}
function watchStep() {
  if (ansStep === state.step) return;
  ansStep = state.step;
  ansUnsub && ansUnsub(); resUnsub && resUnsub();
  ansUnsub = db.on(roomPath(code, `answers/${state.step}`), v => { answers = v || {}; paintPlayers(); });
  resUnsub = db.on(roomPath(code, `results/${state.step}`), v => { results = v || {}; paintPlayers(); });
}

// ---------- 화면 틀 ----------
function layout() {
  app.innerHTML = '';
  const side = h('div', { class: 't-side', id: 'side' });
  const main = h('div', { class: 't-main' },
    h('div', { class: 't-head' },
      h('div', {},
        h('div', { class: 'logo', style: { fontSize: '22px' } }, 'MATH PLAN 교사 대시보드'),
        h('div', { id: 'roominfo', class: 'muted', style: { marginTop: '6px' } })),
      h('div', { class: 'row' },
        h('button', { class: 'btn', onclick: () => window.open(`tv.html?room=${code}`, 'mathplan-tv') }, 'TV 화면 열기'),
        h('button', { class: 'btn', onclick: settingsModal }, '설정'),
        h('button', { class: 'btn', onclick: exportCSV }, '결과 내보내기'))),
    h('div', { class: 'card', style: { marginTop: '14px' } },
      h('div', { class: 'row', style: { justifyContent: 'space-between' } },
        h('div', {}, h('div', { id: 'stepRound', class: 'muted' }), h('h1', { id: 'stepTitle', style: { margin: '4px 0' } })),
        h('div', { class: 'row' }, h('span', { id: 'status', class: 'status' }), h('span', { id: 'ttimer', class: 'timer' }))),
      h('div', { id: 'stepPrompt', style: { fontSize: '17px' } }),
      h('div', { id: 'keyPanel', class: 'keypanel' }),
      h('div', { class: 'ctrl', id: 'ctrl' }),
      h('div', { id: 'special' })),
    h('div', { class: 'row', style: { justifyContent: 'space-between', margin: '16px 0 8px' } },
      h('h3', { style: { margin: 0 } }, '학생'), h('span', { id: 'subcount', class: 'muted' })),
    h('div', { class: 'pgrid', id: 'pgrid' }));
  app.append(h('div', { class: 't-wrap' }, side, main));
}

function paint() {
  if (!$('#side')) return;
  const step = C.stepById[state.step] || C.stepById.lobby;
  // 사이드
  const side = $('#side'); side.innerHTML = '';
  let lastRound = null;
  for (const s of C.STEPS) {
    if (s.round !== lastRound) { lastRound = s.round; if (s.round) side.append(h('div', { class: 'grp' }, `ROUND ${C.ROUNDS[s.round].no < 7 ? C.ROUNDS[s.round].no : 'FINAL'} ${C.ROUNDS[s.round].name}`)); }
    side.append(h('button', { class: 'stepbtn' + (s.id === state.step ? ' cur' : '') + (meta[s.id]?.applied ? ' done' : ''), onclick: () => goStep(s.id) }, s.title));
  }
  const url = new URL('student.html', location.href); url.search = `?room=${code}`;
  $('#roominfo').innerHTML = `방 번호 <b class="gold" style="font-size:22px">${code}</b> · 학생 주소 <b>${url.href.replace(/^https?:\/\//, '')}</b> · 인원 ${settings.players || '?'}명 · 시작 피스 ${settings.startPieces ?? '?'}개 ${isDemo ? '· <span style="color:var(--red)">데모 모드</span>' : ''}`;
  const R = C.ROUNDS[step.round];
  $('#stepRound').textContent = R ? `ROUND ${R.no < 7 ? R.no : 'FINAL'} · ${R.name} · ${R.unit}` : '';
  $('#stepTitle').textContent = step.title;
  $('#stepPrompt').textContent = step.prompt || (step.kind === 'lobby' ? '학생들이 방 번호로 입장하면 아래에 나타납니다. TV 화면을 열고 오프닝으로 넘어가세요.' : step.kind === 'intro' ? 'TV에서 오프닝 영상이 재생됩니다.' : '');
  $('#keyPanel').textContent = step.key ? `정답: ${step.key}` : '';
  $('#keyPanel').classList.toggle('hidden', !step.key);
  const st = $('#status'); st.className = `status ${state.status}`;
  st.textContent = { wait: '대기', open: '진행 중', locked: '마감', reveal: '정답 공개' }[state.status] || state.status;
  paintCtrl(step); paintSpecial(step); paintPlayers();
}
function paintCtrl(step) {
  const c = $('#ctrl'); c.innerHTML = '';
  const s = state.status, applied = meta[step.id]?.applied;
  const B = (txt, fn, cls = '', dis = false) => h('button', { class: `btn ${cls}`, onclick: fn, disabled: dis }, txt);
  if (step.guide) c.append(B('▶ 규칙 안내 영상 TV 재생', () => db.update({ [roomPath(code, 'state/video')]: step.guide, [roomPath(code, 'state/videoAt')]: db.now() })));
  if (step.video) c.append(B(step.guide ? '▶ 오프닝 영상 다시 재생' : '▶ 소개 영상 TV 재생', () => db.update({ [roomPath(code, 'state/video')]: step.video, [roomPath(code, 'state/videoAt')]: db.now() })));
  if (step.dur) {
    c.append(B(`문제 시작 (${Math.round(step.dur / 60 * 10) / 10}분)`, () => openStep(step), 'primary', s !== 'wait'));
    c.append(B('+30초', () => db.update({ [roomPath(code, 'state/endsAt')]: (state.endsAt || db.now()) + 30000, [roomPath(code, 'state/status')]: 'open' }), '', !(s === 'open' || s === 'locked')));
    c.append(B('마감', () => setStatus('locked'), '', s !== 'open'));
    c.append(B(step.kind === 'r6a' ? '설명 공개 (점수 없음)' : step.kind === 'hiloBet' ? '베팅 공개 (넷째 카드는 다음 단계)' : step.kind === 'hiloBuild' ? '수식 공개, 판돈 정산' : '정답 공개, 채점', () => reveal(step), 'primary', !(s === 'open' || s === 'locked')));
    if (applied) c.append(B('채점 취소', () => undo(step), 'red small'));
    if (s !== 'wait') c.append(B('다시 대기로', () => setStatus('wait'), 'small'));
  }
  const i = C.STEPS.findIndex(x => x.id === step.id);
  if (i < C.STEPS.length - 1) c.append(B(`다음: ${C.STEPS[i + 1].title} ▶`, () => goStep(C.STEPS[i + 1].id), 'primary'));
}
function paintSpecial(step) {
  const sp = $('#special'); sp.innerHTML = '';
  if (step.kind === 'r6a' && state.status !== 'wait') {
    sp.append(h('div', { class: 'row' }, h('button', { class: 'btn small', onclick: approveAll }, '제출한 설명 모두 승인'), h('span', { class: 'muted' }, '학생 카드에서 하나씩 승인하거나 다시 쓰기를 요청할 수 있어요.')));
  }
  if (step.kind === 'r4') sp.append(h('div', { class: 'muted' }, '두더지 위치는 TV 화면에 실시간으로 나옵니다. 모두 도착하면 마감하세요.'));
  if (step.kind === 'hiloBet' || step.kind === 'hiloBuild') {
    const carry = meta.hiloCarry?.carry || 0;
    const m = meta[step.id];
    sp.append(h('div', { class: 'muted' }, step.kind === 'hiloBet'
      ? `문제 시작을 누르면 피스 1개 이상인 학생에게 숫자 카드 4장이 나눠집니다 (넷째 카드는 수식 단계에서 공개).${carry ? ` 지난 판에서 넘어온 판돈 ${carry}피스.` : ''}`
      : (m?.applied ? `판돈 ${m.pot}피스 정산 완료.${m.carry ? ` 승자가 없어 ${m.carry}피스는 다음 판으로 넘어갑니다.` : ''}` : `포기하지 않은 학생만 수식을 냅니다.${carry ? ` 넘어온 판돈 ${carry}피스 포함.` : ''}`)));
  }
  if (step.kind === 'revive') {
    const zero = sortPlayers(players).filter(([, p]) => (p.pieces || 0) === 0).map(([, p]) => `${p.num}번 ${p.name}`);
    sp.append(h('div', { class: 'muted' }, zero.length ? `부활 대상: ${zero.join(', ')}` : '피스 0개인 학생이 없어요. 이 단계는 건너뛰어도 됩니다.'));
  }
}
function paintPlayers() {
  const g = $('#pgrid'); if (!g) return;
  const step = C.stepById[state.step] || C.stepById.lobby;
  g.innerHTML = '';
  const list = sortPlayers(players);
  let sub = 0;
  for (const [pid, p] of list) {
    const a = answers[pid];
    const deal = step.hand ? assign[`hilo${step.hand}`]?.[pid] : null;
    const chk = step.dur ? C.check(step, a, { assign: assign.r5m1?.[pid], deal }) : null;
    if (a) sub++;
    const res = results[pid];
    const cls = res ? (res.pts > 0 || res.ok ? 'ok' : 'ng') : a ? 'sub' : '';
    const card = h('div', { class: `pcard ${cls}` },
      h('div', { class: 'top' }, h('span', { class: 'nm' }, h('span', { class: 'dot' + (p.online ? ' on' : '') }), `${p.num}번 ${p.name}`),
        h('span', { class: 'row', style: { gap: '4px' } },
          h('button', { class: 'btn small', onclick: () => adjust(pid, -1) }, '−'),
          h('span', { class: 'pc' }, `${p.pieces ?? 0}`),
          h('button', { class: 'btn small', onclick: () => adjust(pid, 1) }, '+'))),
      step.dur ? h('div', { class: 'ans' }, a ? (chk?.show || '제출') : '미제출') : null,
      chk && a && chk.note && !(step.kind === 'r4' && !(a.traps >= 2)) ? h('div', { class: 'alert' }, '⚠ ', chk.note) : null,
      res ? h('div', { class: 'ans', style: { color: 'var(--gold)' } }, `${res.pts > 0 ? '+' : ''}${res.pts} ${res.why || ''}`) : null);
    if (step.kind === 'r6a') {
      const ok = assign.r6ok?.[pid];
      const ci = assign.r6?.[pid];
      if (ci != null) card.append(h('div', { class: 'ans' }, `카드 ${C.SOLID_CARDS[ci].no} ${C.SOLID_CARDS[ci].solid}`));
      if (a) card.append(h('div', { class: 'row', style: { marginTop: '6px' } },
        h('button', { class: 'btn small', onclick: () => db.set(roomPath(code, `assign/r6ok/${pid}`), true) }, ok === true ? '승인됨 ✓' : '승인'),
        h('button', { class: 'btn small red', onclick: () => db.set(roomPath(code, `assign/r6ok/${pid}`), false) }, ok === false ? '다시 쓰기 요청함' : '다시 쓰기')));
    }
    if (deal) card.append(h('div', { class: 'ans' }, `카드: [${deal[0]}] ${deal[1]}, ${deal[2]}${step.kind === 'hiloBuild' ? ', ' + deal[3] : ''}`));
    else if (step.hand) card.append(h('div', { class: 'ans muted' }, '관전'));
    if (step.kind === 'r5a' && assign.r5m1?.[pid]) card.append(h('div', { class: 'ans' }, assign.r5m1[pid].map(i => C.CIRCLE_CARDS[i].label).join(' / ')));
    g.append(card);
  }
  if (!list.length) g.append(h('div', { class: 'muted' }, '아직 입장한 학생이 없어요.'));
  const sc = $('#subcount'); if (sc) sc.textContent = step.dur ? `제출 ${sub} / ${list.length}` : `입장 ${list.length} / ${settings.players || '?'}`;
}

// ---------- 진행 ----------
async function goStep(id) {
  await db.update({ [roomPath(code, 'state')]: { step: id, status: 'wait' } });
}
async function setStatus(s) { await db.update({ [roomPath(code, 'state/status')]: s }); }
async function openStep(step) {
  const pids = Object.keys(players).sort((a, b) => players[a].num - players[b].num);
  const up = {};
  if (step.kind === 'r5a') {
    const missing = pids.filter(p => !assign.r5m1?.[p]);
    const dealt = C.dealCircleCards(missing);
    for (const p of missing) up[roomPath(code, `assign/r5m1/${p}`)] = dealt[p];
  }
  if (step.kind === 'r6a') {
    const missing = pids.filter(p => assign.r6?.[p] == null);
    const used = Object.values(assign.r6 || {});
    const order = [0, 1, 2, 3, 4, 5].sort((a, b) => used.filter(x => x === a).length - used.filter(x => x === b).length || Math.random() - 0.5);
    missing.forEach((p, i) => up[roomPath(code, `assign/r6/${p}`)] = order[i % 6]);
  }
  if (step.kind === 'hiloBet' && !assign[`hilo${step.hand}`]) {
    const live = pids.filter(p => (players[p].pieces || 0) >= 1);
    up[roomPath(code, `assign/hilo${step.hand}`)] = C.dealHilo(live);
  }
  if (step.kind === 'r6b') {
    const r6a = (await db.get(roomPath(code, 'answers/r6a'))) || {};
    const approved = pids.filter(p => r6a[p] && assign.r6ok?.[p] !== false);
    up[roomPath(code, 'assign/r6b')] = C.dealGuesses(pids, approved);
  }
  up[roomPath(code, 'state/status')] = 'open';
  up[roomPath(code, 'state/endsAt')] = db.now() + step.dur * 1000;
  up[roomPath(code, 'state/openedAt')] = db.now();
  await db.update(up);
  beep('start');
}
async function reveal(step) {
  if (meta[step.id]?.applied) { await setStatus('reveal'); return; }
  const ans = (await db.get(roomPath(code, `answers/${step.id}`))) || {};
  const ps = (await db.get(roomPath(code, 'players'))) || {};
  const asg = (await db.get(roomPath(code, 'assign'))) || {};
  if (step.kind === 'hiloBuild') {
    const deals = asg[`hilo${step.hand}`] || {};
    const bets = (await db.get(roomPath(code, `answers/hl${step.hand}a`))) || {};
    const carryBefore = (await db.get(roomPath(code, 'meta/hiloCarry')))?.carry || 0;
    const out = C.scoreHilo(ans, { deals, bets, players: ps, carry: carryBefore });
    const up = {};
    for (const [pid, r] of Object.entries(out.res)) {
      up[roomPath(code, `results/${step.id}/${pid}`)] = r;
      if (r.pts) up[roomPath(code, `players/${pid}/pieces`)] = Math.max(0, (ps[pid].pieces || 0) + r.pts);
    }
    up[roomPath(code, 'meta/hiloCarry')] = { carry: out.carry };
    up[roomPath(code, `meta/${step.id}`)] = { applied: true, at: db.now(), carryBefore, pot: out.pot, carry: out.carry, high: out.winners.high || null, low: out.winners.low || null };
    up[roomPath(code, 'state/status')] = 'reveal';
    await db.update(up); beep('reveal');
    return;
  }
  if (step.kind === 'r6a' || step.kind === 'hiloBet') { // 점수 없이 공개
    await db.update({ [roomPath(code, 'state/status')]: 'reveal', [roomPath(code, `meta/${step.id}`)]: { applied: true, at: db.now() } });
    return;
  }
  const ctx = { players: ps, assign: asg.r5m1, r6b: asg.r6b, cards: asg.r6 };
  const res = C.score(step, ans, ctx);
  const up = {};
  for (const [pid, r] of Object.entries(res)) {
    up[roomPath(code, `results/${step.id}/${pid}`)] = r;
    if (r.pts) up[roomPath(code, `players/${pid}/pieces`)] = Math.max(0, (ps[pid].pieces || 0) + r.pts);
  }
  up[roomPath(code, `meta/${step.id}`)] = { applied: true, at: db.now() };
  up[roomPath(code, 'state/status')] = 'reveal';
  await db.update(up);
  beep('reveal');
}
async function undo(step) {
  if (!confirm('이 단계의 채점을 취소하고 피스를 되돌릴까요?')) return;
  const res = (await db.get(roomPath(code, `results/${step.id}`))) || {};
  const ps = (await db.get(roomPath(code, 'players'))) || {};
  const up = {};
  for (const [pid, r] of Object.entries(res)) if (r.pts && ps[pid]) up[roomPath(code, `players/${pid}/pieces`)] = Math.max(0, (ps[pid].pieces || 0) - r.pts);
  up[roomPath(code, `results/${step.id}`)] = null;
  if (step.kind === 'hiloBuild' && meta[step.id]) up[roomPath(code, 'meta/hiloCarry')] = { carry: meta[step.id].carryBefore || 0 };
  up[roomPath(code, `meta/${step.id}`)] = null;
  up[roomPath(code, 'state/status')] = 'locked';
  await db.update(up);
  toast('채점을 취소했어요');
}
async function adjust(pid, d) {
  const p = players[pid]; if (!p) return;
  await db.set(roomPath(code, `players/${pid}/pieces`), Math.max(0, (p.pieces || 0) + d));
}
async function approveAll() {
  const up = {};
  for (const pid of Object.keys(answers)) up[roomPath(code, `assign/r6ok/${pid}`)] = true;
  if (Object.keys(up).length) await db.update(up);
}
function tick() {
  const t = $('#ttimer'); if (!t) return;
  if (state.status === 'open' && state.endsAt) {
    const left = state.endsAt - db.now();
    t.textContent = fmtTime(left); t.classList.toggle('warn', left < 15000);
    if (left <= 0 && !tick._locking) { tick._locking = true; setStatus('locked').then(() => { tick._locking = false; beep('end'); }); }
  } else t.textContent = '';
}

// ---------- 설정 ----------
function settingsModal() {
  const n = h('input', { class: 'field num', type: 'number', min: 1, max: 40, value: settings.players || DEFAULTS.players });
  const sp = h('input', { class: 'field num', type: 'number', min: 0, max: 20, value: settings.startPieces ?? DEFAULTS.startPieces });
  const close = () => m.remove();
  const m = h('div', { class: 'modal', onclick: (e) => { if (e.target === m) close(); } }, h('div', { class: 'card col' },
    h('h2', { style: { margin: 0 } }, '설정'),
    h('label', { class: 'row' }, '참가 인원', n, '명'),
    h('label', { class: 'row' }, '시작 피스', sp, '개'),
    h('div', { class: 'row' }, h('button', { class: 'btn primary', onclick: async () => {
      await db.update({ [roomPath(code, 'settings/players')]: Number(n.value), [roomPath(code, 'settings/startPieces')]: Number(sp.value) });
      toast('설정을 저장했어요'); close();
    } }, '저장')),
    h('hr', { style: { borderColor: 'var(--line)', width: '100%' } }),
    h('div', { class: 'muted' }, '게임 초기화: 학생 명단은 그대로 두고 피스, 답, 점수를 처음으로 되돌립니다.'),
    h('button', { class: 'btn red', onclick: async () => {
      if (!confirm('게임을 처음부터 다시 시작할까요? 모든 답과 점수가 지워집니다.')) return;
      const up = { [roomPath(code, 'answers')]: null, [roomPath(code, 'results')]: null, [roomPath(code, 'assign')]: null, [roomPath(code, 'meta')]: null, [roomPath(code, 'selfeval')]: null, [roomPath(code, 'state')]: { step: 'lobby', status: 'wait' } };
      for (const pid of Object.keys(players)) up[roomPath(code, `players/${pid}/pieces`)] = Number(sp.value);
      await db.update(up); toast('초기화했어요'); close();
    } }, '게임 초기화'),
    h('button', { class: 'btn red', onclick: async () => {
      if (!confirm('새 방을 만들까요? 학생들은 새 방 번호로 다시 입장해야 합니다.')) return;
      code = await createRoom(Number(n.value), Number(sp.value)); ansStep = null; listen(); close(); toast(`새 방 ${code}`);
    } }, '새 방 만들기'),
    h('button', { class: 'btn', onclick: close }, '닫기')));
  document.body.append(m);
}

// ---------- 결과 내보내기 ----------
async function exportCSV() {
  const res = (await db.get(roomPath(code, 'results'))) || {};
  const steps = C.GAME_STEPS.filter(s => s.kind !== 'r6a' && s.kind !== 'hiloBet');
  const head = ['번호', '이름', '최종 피스', ...steps.map(s => s.title), '자기평가1', '자기평가2', '자기평가3', '한 줄 소감'];
  const rows = [head];
  for (const [pid, p] of sortPlayers(players)) {
    const se = selfeval[pid] || {};
    rows.push([p.num, p.name, p.pieces ?? 0, ...steps.map(s => { const r = res[s.id]?.[pid]; return r ? `${r.pts}${r.why ? ' (' + r.why + ')' : ''}` : ''; }), se[0] || '', se[1] || '', se[2] || '', se.memo || '']);
  }
  const csv = '﻿' + rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\r\n');
  const a = h('a', { href: URL.createObjectURL(new Blob([csv], { type: 'text/csv' })), download: `매스플랜_결과_${new Date().toISOString().slice(0, 10)}.csv` });
  document.body.append(a); a.click(); a.remove();
}
