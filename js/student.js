// 학생 태블릿 화면
import { getDB, isDemo } from './db.js';
const store = isDemo ? sessionStorage : localStorage;
import { DEFAULTS } from './config.js';
import { $, h, qs, roomPath, fmtTime, finalRanking, beep, unlockAudio, toast, bgImage, fracHTML } from './common.js';
import * as C from './content.js';
import { viewsHTML, rotSVG } from './draw.js';
import { cubeView } from './cubes.js';

const app = $('#app');
let db, code, pid, me = {}, state = {}, settings = {}, players = {};
let view = null, viewKey = '', myResult = null, timerH = null;
const unsubs = [];
const draft = {}; // 단계별 입력 임시 저장

bgImage(document.body, 'assets/img/bg.jpg');
unlockAudio();
init();

async function init() {
  db = await getDB();
  const saved = JSON.parse(store.getItem('mathplan-student') || 'null');
  const qRoom = qs('room');
  if (saved && (!qRoom || qRoom === saved.code) && !qs('new')) {
    const p = await db.get(roomPath(saved.code, `players/${saved.pid}`));
    if (p) { code = saved.code; pid = saved.pid; return start(); }
  }
  joinScreen(qRoom || saved?.code || '');
}

function joinScreen(prefill) {
  app.innerHTML = '';
  const codeIn = h('input', { class: 'field', inputmode: 'numeric', maxlength: 6, placeholder: '방 번호', value: prefill, style: { textAlign: 'center', fontSize: '30px', letterSpacing: '.2em' } });
  const numSel = h('div', { class: 'pickrow' });
  const nameIn = h('input', { class: 'field', placeholder: '이름', maxlength: 10, style: { textAlign: 'center' } });
  let num = null;
  const loadNums = async () => {
    numSel.innerHTML = '';
    const c = codeIn.value.trim(); if (c.length < 4) return;
    const st = await db.get(roomPath(c, 'settings'));
    if (!st) { numSel.append(h('span', { class: 'muted' }, '없는 방 번호예요.')); return; }
    const ps = (await db.get(roomPath(c, 'players'))) || {};
    for (let i = 1; i <= (st.players || DEFAULTS.players); i++) {
      const taken = ps['p' + i];
      const b = h('button', { class: 'pick', onclick: () => { num = i; [...numSel.children].forEach(x => x.classList.remove('on', 'g')); b.classList.add('on', 'g'); if (taken && !nameIn.value) nameIn.value = taken.name; } }, `${i}번${taken ? ' ✓' : ''}`);
      numSel.append(b);
    }
  };
  codeIn.addEventListener('input', loadNums);
  app.append(h('div', { class: 'waitbox', style: { maxWidth: '640px', margin: '0 auto' } },
    h('div', { class: 'logo', style: { fontSize: '54px' } }, 'MATH PLAN', h('small', {}, '6-2 수학')),
    h('div', { class: 'card col', style: { marginTop: '30px', textAlign: 'center' } },
      h('div', { class: 'muted' }, 'TV에 나온 방 번호를 입력하세요'), codeIn,
      h('div', { class: 'muted' }, '내 번호를 누르세요'), numSel,
      nameIn,
      h('button', {
        class: 'btn primary big', onclick: async () => {
          const c = codeIn.value.trim(), nm = nameIn.value.trim();
          if (!num || !nm) return toast('번호와 이름을 입력하세요');
          const st = await db.get(roomPath(c, 'settings')); if (!st) return toast('방 번호를 확인하세요');
          code = c; pid = 'p' + num;
          const old = await db.get(roomPath(code, `players/${pid}`));
          await db.update({ [roomPath(code, `players/${pid}`)]: { num, name: nm, pieces: old ? old.pieces : (st.startPieces ?? DEFAULTS.startPieces), online: true, seen: db.now() } });
          store.setItem('mathplan-student', JSON.stringify({ code, pid }));
          start();
        }
      }, '입장하기'))));
  if (prefill) loadNums();
}

function start() {
  app.innerHTML = '';
  const top = h('div', { class: 'stu-top' },
    h('div', { class: 'who', id: 'who' }),
    h('div', { class: 'timer', id: 'timer' }),
    h('div', { class: 'pieces', id: 'pieces' }));
  const main = h('div', { class: 'stu-main', id: 'main' });
  app.append(top, main);
  db.onDisconnectSet && db.onDisconnectSet(roomPath(code, `players/${pid}/online`), false);
  db.update({ [roomPath(code, `players/${pid}/online`)]: true });
  unsubs.push(db.on(roomPath(code, 'settings'), v => { settings = v || {}; }));
  unsubs.push(db.on(roomPath(code, 'players'), v => {
    players = v || {}; me = players[pid] || me;
    if (!players[pid] && state.step) { store.removeItem('mathplan-student'); location.href = 'student.html?new=1&room=' + code; return; }
    $('#who').textContent = `${me.num || ''}번 ${me.name || ''}`;
    $('#pieces').innerHTML = `<span class="piece"></span> ${me.pieces ?? 0}`;
    if (view?.onPlayers) view.onPlayers();
  }));
  unsubs.push(db.on(roomPath(code, 'state'), v => { state = v || { step: 'lobby', status: 'wait' }; render(); }));
  clearInterval(timerH);
  timerH = setInterval(() => {
    const t = $('#timer'); if (!t) return;
    if (state.status === 'open' && state.endsAt) {
      const left = state.endsAt - db.now(); t.textContent = fmtTime(left); t.classList.toggle('warn', left < 15000);
    } else t.textContent = state.status === 'locked' ? '마감' : '';
  }, 250);
}

let resultUnsub = null;
function render() {
  const step = C.stepById[state.step] || C.stepById.lobby;
  const phase = state.status === 'wait' ? 'wait' : 'live';
  const key = `${step.id}|${phase}`;
  if (key !== viewKey) {
    viewKey = key;
    if (view?.dispose) view.dispose();
    view = null; myResult = null;
    if (resultUnsub) { resultUnsub(); resultUnsub = null; }
    const main = $('#main'); main.innerHTML = '';
    if (step.kind === 'lobby' || step.kind === 'intro') { main.append(waitBox('잠시 기다려 주세요', step.kind === 'intro' ? 'TV를 보세요!' : '선생님이 게임을 시작하면 화면이 바뀝니다.')); return; }
    if (step.kind === 'end') { view = endView(); main.append(view.el); return; }
    if (phase === 'wait') { const R = C.ROUNDS[step.round]; main.append(waitBox(`ROUND ${R.no < 7 ? R.no : 'FINAL'} · ${R.name}`, step.title, R.unit)); return; }
    view = buildStep(step);
    main.append(view.el);
    resultUnsub = db.on(roomPath(code, `results/${step.id}/${pid}`), r => { myResult = r; showResult(step); });
    if (state.status === 'open') beep('start');
  }
  if (view?.setStatus) view.setStatus(state.status);
  showResult(step);
}
function waitBox(t1, t2, t3) {
  return h('div', { class: 'waitbox' }, h('div', { class: 'logo', style: { fontSize: '26px' } }, 'MATH PLAN'), h('h1', {}, t1), h('p', { style: { fontSize: '22px' } }, t2 || ''), t3 ? h('p', { class: 'muted' }, t3) : null);
}
function showResult(step) {
  if (!view?.resultBox) return;
  const box = view.resultBox; box.innerHTML = '';
  if (state.status !== 'reveal') return;
  if (step.kind === 'hiloBet') { box.append(h('div', { class: 'result ok' }, h('div', { style: { fontSize: '20px', fontWeight: 800 } }, '베팅이 모두 공개됐어요. TV를 보세요!'), h('div', { class: 'muted' }, '넷째 카드는 다음 단계에서 열려요.'))); return; }
  const r = myResult;
  const pts = r?.pts || 0;
  box.append(h('div', { class: `result ${r?.ok ? 'ok' : 'no'}` },
    h('div', { class: 'pts', style: { color: pts > 0 ? 'var(--gold)' : pts < 0 ? 'var(--red)' : 'var(--muted)' } }, pts > 0 ? `+${pts}` : String(pts)),
    h('div', { style: { fontSize: '20px', fontWeight: 800 } }, r ? (step.kind === 'hiloBuild' ? (r.win ? (r.win === 'high' ? '하이 승리!' : '로우 승리!') : (r.why === '관전' ? '관전' : '이번 판은 졌어요')) : (r.ok ? '정답!' : '아쉬워요')) : '채점 중…'),
    r?.why ? h('div', { class: 'muted', style: { marginTop: '6px' } }, r.why) : null,
    step.key ? h('div', { class: 'keybox', html: '정답: ' + fracHTML(step.key) }) : null));
  if (r && !box._beeped) { box._beeped = true; beep(pts > 0 ? 'good' : 'bad'); }
}

// ---------- 단계 화면 공통 틀 ----------
function frame(step, body, opts = {}) {
  const R = C.ROUNDS[step.round];
  const submitBtn = h('button', { class: 'btn primary big', onclick: () => opts.onSubmit && opts.onSubmit() }, opts.submitText || '제출하기');
  const subMsg = h('span', { class: 'submitted' });
  const resultBox = h('div');
  const el = h('div', {},
    h('div', { class: 'step-head' },
      h('div', { class: 'rnd' }, `ROUND ${R.no < 7 ? R.no : 'FINAL'} · ${R.name} · ${R.unit}`),
      h('h2', {}, step.title), h('p', {}, step.prompt), h('div', { class: 'rule' }, step.rule || '')),
    body,
    opts.noSubmit ? null : h('div', { class: 'submitbar' }, subMsg, submitBtn),
    resultBox);
  const api = {
    el, resultBox,
    setStatus(st) {
      const live = st === 'open';
      el.querySelectorAll('input,textarea,button:not(.always)').forEach(x => { if (!x.closest('.cube3d')) x.disabled = !live; });
      el.classList.toggle('locked', !live);
      opts.setStatus && opts.setStatus(st);
    },
    markSubmitted() { subMsg.textContent = '제출했어요 ✓ (마감 전까지 다시 낼 수 있어요)'; beep('submit'); },
    dispose: opts.dispose
  };
  return api;
}
async function submit(step, data, api) {
  if (state.status !== 'open') return toast('지금은 제출할 수 없어요');
  await db.set(roomPath(code, `answers/${step.id}/${pid}`), { ...data, t: db.now() });
  api.markSubmitted();
}
function numInput(cls = 'num', mode = 'decimal', val = '') { return h('input', { class: `field ${cls}`, inputmode: mode, value: val ?? '' }); }

function buildStep(step) {
  switch (step.kind) {
    case 'r1auc': return viewR1Auc(step);
    case 'r2view': return viewR2View(step);
    case 'r3vault': return viewR3Vault(step);
    case 'r4greedy': return viewR4Greedy(step);
    case 'r5terr': return viewR5Terr(step);
    case 'r6net': return viewR6Net(step);
    case 'r6rot': return viewR6Rot(step);
    case 'revive': return viewRevive(step);
    case 'hiloBet': return viewHiloBet(step);
    case 'hiloBuild': return viewHiloBuild(step);
  }
  return { el: h('div') };
}

function betPicker(maxBet, cur, onPick, label = '베팅 피스') {
  const cap = Math.min(maxBet, Math.max(0, me.pieces || 0));
  const row = h('div', { class: 'bets', style: { flexWrap: 'wrap', marginTop: '8px' } });
  for (let i = 0; i <= cap; i++) {
    const b = h('button', {
      class: 'bet' + (cur === i ? ' on' : ''),
      style: { width: '64px', height: '54px', fontSize: '24px' },
      onclick: () => {
        onPick(i);
        [...row.children].forEach((x, idx) => x.classList.toggle('on', idx === i));
        beep('tick');
      }
    }, String(i));
    row.append(b);
  }
  return h('div', { class: 'card center', style: { marginTop: '12px' } },
    h('div', { style: { fontWeight: 800 } }, `${label} (내 피스 ${me.pieces ?? 0}개, 최대 ${cap}개)`), row);
}

// ---------- R1. 단위량 가치 경매 ----------
function viewR1Auc(step) {
  const cfg = C.R1_AUCTIONS[step.id];
  const d = draft[step.id] || (draft[step.id] = { cardId: null, ans: {}, bet: 0 });
  const grid = h('div', { class: 'auc-grid' });
  cfg.cards.forEach(c => {
    const btn = h('button', {
      class: 'auc-card' + (d.cardId === c.id ? ' on' : ''),
      onclick: () => { d.cardId = c.id; [...grid.children].forEach(x => x.classList.remove('on')); btn.classList.add('on'); beep('tick'); }
    }, h('span', { class: 'badge' }, `카드 ${c.id} · 보상 비공개`), h('div', { class: 'title' }, c.name), h('div', { class: 'desc', html: fracHTML(c.desc) }));
    grid.append(btn);
  });
  const w = numInput('num sm', 'numeric', d.ans.w), n = numInput('num sm', 'numeric', d.ans.n), dd = numInput('num sm', 'numeric', d.ans.d);
  [w, n, dd].forEach(x => x.addEventListener('input', () => d.ans = { w: w.value, n: n.value, d: dd.value }));
  const body = h('div', {},
    grid,
    h('div', { class: 'card center', style: { fontSize: '20px' } },
      h('div', { style: { marginBottom: '10px', fontWeight: 800 } }, `고른 카드의 ${cfg.askLabel}`),
      h('div', { class: 'mixed' }, w, h('span', { class: 'fr' }, n, h('span', { class: 'bar' }), dd), ` ${cfg.unit}`),
      h('div', { class: 'muted', style: { fontSize: '14px', marginTop: '8px' } }, '자연수면 왼쪽 칸만, 대분수/진분수면 오른쪽 칸까지 쓰세요.')),
    betPicker(3, d.bet, v => d.bet = v, '입찰 피스'));
  const api = frame(step, body, { onSubmit: () => {
    if (!d.cardId) return toast('입찰할 카드를 고르세요');
    if (!w.value && !n.value) return toast('계산한 값을 쓰세요');
    submit(step, { cardId: d.cardId, ans: d.ans, bet: d.bet }, api);
  } });
  return api;
}

// ---------- R2. 삼투영도 추리 & 베팅 ----------
function viewR2View(step) {
  const pz = C.R2_PUZZLES[step.id];
  const d = draft[step.id] || (draft[step.id] = { min: '', max: '', bet: 0, hint: false });
  const mn = numInput('num sm', 'numeric', d.min), mx = numInput('num sm', 'numeric', d.max);
  mn.addEventListener('input', () => d.min = mn.value);
  mx.addEventListener('input', () => d.max = mx.value);
  const hintBox = h('div', { class: 'cube3d', style: { display: d.hint ? 'block' : 'none', height: '240px', marginTop: '10px' } });
  let cv = null;
  const openHint = () => {
    if (d.hint) return;
    if ((me.pieces || 0) < 1) return toast('피스가 부족해 힌트를 살 수 없어요');
    d.hint = true; hintBtn.disabled = true; hintBtn.textContent = '3D 힌트 사용 중 (-1피스)';
    hintBox.style.display = 'block';
    cv = cubeView(hintBox, pz.hintGrid, { autoRotate: true });
    beep('tick');
  };
  const hintBtn = h('button', { class: 'btn', disabled: d.hint, onclick: openHint }, d.hint ? '3D 힌트 사용 중 (-1피스)' : '1피스로 3D 힌트 보기');
  if (d.hint) setTimeout(() => { cv = cubeView(hintBox, pz.hintGrid, { autoRotate: true }); });
  const body = h('div', {},
    h('div', { class: 'card', html: viewsHTML(pz, 38) }),
    h('div', { class: 'card center', style: { marginTop: '12px' } }, hintBtn, hintBox),
    h('div', { class: 'card', style: { marginTop: '12px' } },
      h('div', { class: 'anslines' }, h('label', {}, '최소 개수', mn, '개'), h('label', {}, '최대 개수', mx, '개'))),
    betPicker(2, d.bet, v => d.bet = v, '확신 베팅'));
  const api = frame(step, body, {
    onSubmit: () => {
      if (!mn.value || !mx.value) return toast('최소 개수와 최대 개수를 모두 쓰세요');
      submit(step, { min: mn.value, max: mx.value, bet: d.bet, hint: d.hint }, api);
    },
    dispose: () => cv && cv.dispose()
  });
  return api;
}

// ---------- R3. 소수 금고 털기 ----------
function viewR3Vault(step) {
  const vs = C.R3_VAULTS[step.id];
  const d = draft[step.id] || (draft[step.id] = { vaultId: null, v1: '', v2: '' });
  const grid = h('div', { class: 'vault-grid' });
  const ansWrap = h('div', { class: 'card', style: { marginTop: '12px' } });
  const renderAns = () => {
    ansWrap.innerHTML = '';
    const v = vs.find(x => x.id === d.vaultId);
    if (!v) { ansWrap.append(h('div', { class: 'muted center' }, '위에서 털 금고를 하나 고르면 비밀번호 문제가 나타납니다.')); return; }
    const i1 = numInput('num', 'decimal', d.v1);
    i1.addEventListener('input', () => d.v1 = i1.value);
    if (v.two) {
      const i2 = numInput('num', 'decimal', d.v2);
      i2.addEventListener('input', () => d.v2 = i2.value);
      ansWrap.append(h('div', { style: { fontSize: '20px', fontWeight: 800, marginBottom: '12px' } }, v.q),
        h('div', { class: 'anslines' }, h('label', {}, v.l1, i1), h('label', {}, v.l2, i2)));
    } else {
      ansWrap.append(h('div', { style: { fontSize: '20px', fontWeight: 800, marginBottom: '12px' } }, v.q),
        h('div', { class: 'anslines' }, h('label', {}, '비밀번호', i1, v.unit)));
    }
    api.setStatus(state.status);
  };
  vs.forEach(v => {
    const b = h('button', {
      class: 'vault-card' + (d.vaultId === v.id ? ' on' : ''),
      onclick: () => { d.vaultId = v.id; d.v1 = ''; d.v2 = ''; [...grid.children].forEach(x => x.classList.remove('on')); b.classList.add('on'); renderAns(); beep('tick'); }
    }, h('div', { class: 'rew' }, `보상 ${v.reward}피스 (N분의 1)`), h('b', { style: { fontSize: '22px' } }, v.name));
    grid.append(b);
  });
  const body = h('div', {}, grid, ansWrap);
  const api = frame(step, body, { onSubmit: () => {
    const v = vs.find(x => x.id === d.vaultId);
    if (!v) return toast('금고를 하나 고르세요');
    if (!d.v1 || (v.two && !d.v2)) return toast('비밀번호를 모두 입력하세요');
    submit(step, { vaultId: d.vaultId, v1: d.v1, v2: d.v2 }, api);
  } });
  renderAns();
  return api;
}

// ---------- R4. 비례식 관문 & 탐욕의 비례배분 ----------
function viewR4Greedy(step) {
  const pr = C.R4_PROPS[step.id];
  const n = Math.max(1, Object.keys(players).length || settings.players || 8);
  const limit = Math.floor(n * pr.limitPerPlayer), pot = n * pr.potPerPlayer;
  const d = draft[step.id] || (draft[step.id] = { eqAns: '', share: null });
  const eqIn = numInput('num sm', 'decimal', d.eqAns);
  eqIn.addEventListener('input', () => d.eqAns = eqIn.value);
  const sRow = h('div', { class: 'bets', style: { flexWrap: 'wrap', marginTop: '10px' } });
  for (let i = 1; i <= 10; i++) {
    const b = h('button', {
      class: 'bet' + (d.share === i ? ' on' : ''),
      style: { width: '58px', height: '54px', fontSize: '24px' },
      onclick: () => { d.share = i; [...sRow.children].forEach((x, idx) => x.classList.toggle('on', idx + 1 === i)); beep('tick'); }
    }, String(i));
    sRow.append(b);
  }
  const body = h('div', {},
    h('div', { class: 'card center' },
      h('div', { class: 'muted' }, '1단계. 비례식을 풀어야 배분에 참가할 수 있어요'),
      h('div', { style: { fontSize: '34px', fontWeight: 900, margin: '10px 0', color: 'var(--gold)' }, html: fracHTML(pr.eq) }),
      h('label', { class: 'row', style: { justifyContent: 'center', fontSize: '22px' } }, '□ =', eqIn)),
    h('div', { class: 'card center', style: { marginTop: '12px' } },
      h('div', { style: { fontWeight: 800, fontSize: '20px' } }, `2단계. 공동 상금 ${pot}피스 (폭발 한도: 합 ${limit} 이하)`),
      h('div', { class: 'muted', style: { marginTop: '4px' } }, '내가 원하는 지분 숫자(1~10)를 고르세요. 합이 한도를 넘으면 전원 0피스!'),
      sRow));
  const api = frame(step, body, { onSubmit: () => {
    if (!eqIn.value) return toast('비례식의 □ 값을 쓰세요');
    if (!d.share) return toast('희망 지분 숫자(1~10)를 고르세요');
    submit(step, { eqAns: eqIn.value, share: d.share }, api);
  } });
  return api;
}

// ---------- R5. 원형 영토 땅따먹기 ----------
function viewR5Terr(step) {
  const bd = C.R5_BOARDS[step.id];
  const d = draft[step.id] || (draft[step.id] = { circleId: null, radius: '', r: null, c: null });
  const cRow = h('div', { class: 'choices', style: { maxWidth: '640px', margin: '0 auto 12px' } });
  const radIn = numInput('num sm', 'decimal', d.radius);
  const cells = [];
  const board = h('div', { class: 'ter-board' });
  const paintBoard = () => {
    const rad = Number(d.radius);
    const cov = (d.r != null && d.c != null && rad > 0 && rad <= 4) ? new Set(C.coveredCells(d.r, d.c, rad)) : new Set();
    cells.forEach((b, idx) => {
      const r = Math.floor(idx / 5), c = idx % 5;
      b.classList.toggle('in', cov.has(`${r},${c}`));
      b.classList.toggle('ctr', d.r === r && d.c === c);
    });
  };
  bd.circles.forEach(cir => {
    const b = h('button', {
      class: 'choice' + (d.circleId === cir.id ? ' on' : ''),
      onclick: () => { d.circleId = cir.id; [...cRow.children].forEach(x => x.classList.toggle('on', x === b)); beep('tick'); }
    }, `${cir.name} (${cir.clue})`);
    cRow.append(b);
  });
  radIn.addEventListener('input', () => { d.radius = radIn.value; paintBoard(); });
  bd.grid.forEach((row, r) => row.forEach((v, c) => {
    const cls = v > 0 ? ' gem' : v < 0 ? ' bomb' : '';
    const b = h('button', {
      class: 'ter-cell' + cls,
      onclick: () => { d.r = r; d.c = c; paintBoard(); beep('tick'); }
    }, v > 0 ? `+${v}` : v < 0 ? String(v) : '·');
    cells.push(b); board.append(b);
  }));
  const body = h('div', {},
    h('div', { class: 'card center' },
      h('div', { style: { fontWeight: 800, marginBottom: '8px' } }, '1단계. 사용할 원과 반지름 계산 (원주율 3.14, 1칸 = 1 cm)'),
      cRow,
      h('label', { class: 'row', style: { justifyContent: 'center', fontSize: '20px' } }, '반지름', radIn, 'cm')),
    h('div', { class: 'card center', style: { marginTop: '12px' } },
      h('div', { style: { fontWeight: 800 } }, '2단계. 보드에서 원의 중심 칸을 누르세요 (남과 겹친 칸은 상쇄!)'),
      board));
  paintBoard();
  const api = frame(step, body, { onSubmit: () => {
    if (!d.circleId) return toast('사용할 원을 고르세요');
    if (!radIn.value) return toast('반지름을 입력하세요');
    if (d.r == null || d.c == null) return toast('보드에서 중심 칸을 누르세요');
    submit(step, { circleId: d.circleId, radius: radIn.value, r: d.r, c: d.c }, api);
  } });
  return api;
}

// ---------- R6. 전개도 짝짓기 & 회전체 베팅 ----------
function viewR6Net(step) {
  const d = draft[step.id] || (draft[step.id] = { baseId: null, sideId: null });
  const bCol = h('div', { class: 'net-col' }, h('b', { class: 'gold center' }, '밑면 (원)'));
  const sCol = h('div', { class: 'net-col' }, h('b', { class: 'gold center' }, '옆면 (직사각형)'));
  C.R6_BASES.forEach(b => {
    const btn = h('button', {
      class: 'auc-card' + (d.baseId === b.id ? ' on' : ''),
      onclick: () => { d.baseId = b.id; [...bCol.querySelectorAll('button')].forEach(x => x.classList.remove('on')); btn.classList.add('on'); beep('tick'); }
    }, h('div', { class: 'title' }, b.label), h('div', { class: 'desc' }, b.desc));
    bCol.append(btn);
  });
  C.R6_SIDES.forEach(s => {
    const btn = h('button', {
      class: 'auc-card' + (d.sideId === s.id ? ' on' : ''),
      onclick: () => { d.sideId = s.id; [...sCol.querySelectorAll('button')].forEach(x => x.classList.remove('on')); btn.classList.add('on'); beep('tick'); }
    }, h('span', { class: 'badge' }, s.reward ? `보상 ${s.reward}피스 (N분의 1)` : '불량?'), h('div', { class: 'title' }, s.label), h('div', { class: 'desc' }, `가로 ${s.w} cm × 세로 ${s.h} cm`));
    sCol.append(btn);
  });
  const body = h('div', { class: 'net-wrap' }, bCol, sCol);
  const api = frame(step, body, { onSubmit: () => {
    if (d.baseId == null || d.sideId == null) return toast('밑면과 옆면을 하나씩 고르세요');
    submit(step, { baseId: d.baseId, sideId: d.sideId }, api);
  } });
  return api;
}

function viewR6Rot(step) {
  const d = draft[step.id] || (draft[step.id] = { solid: null, diam: '', height: '', bet: 0 });
  const sRow = h('div', { class: 'choices', style: { maxWidth: '600px', margin: '0 auto' } },
    ['원기둥', '원뿔', '구'].map(nm => {
      const b = h('button', { class: 'choice' + (d.solid === nm ? ' on' : ''), onclick: () => { d.solid = nm; [...sRow.children].forEach(x => x.classList.toggle('on', x === b)); beep('tick'); } }, nm);
      return b;
    }));
  const di = numInput('num sm', 'decimal', d.diam), hi = numInput('num sm', 'decimal', d.height);
  di.addEventListener('input', () => d.diam = di.value);
  hi.addEventListener('input', () => d.height = hi.value);
  const body = h('div', {},
    h('div', { class: 'card center' }, h('div', { html: rotSVG(240) }), h('div', { class: 'muted' }, C.R6_ROT.desc)),
    h('div', { class: 'card', style: { marginTop: '12px' } }, sRow,
      h('div', { class: 'anslines', style: { marginTop: '14px' } }, h('label', {}, '밑면의 지름', di, 'cm'), h('label', {}, '높이', hi, 'cm'))),
    betPicker(3, d.bet, v => d.bet = v, '베팅 피스'));
  const api = frame(step, body, { onSubmit: () => {
    if (!d.solid || !di.value || !hi.value) return toast('입체도형, 지름, 높이를 모두 입력하세요');
    submit(step, { solid: d.solid, diam: di.value, height: hi.value, bet: d.bet }, api);
  } });
  return api;
}

// ---------- 부활, 결전 ----------
function viewRevive(step) {
  if ((me.pieces || 0) > 0) return { el: waitBox('부활 문제', '피스가 0개인 친구가 부활 문제를 푸는 중이에요.', '잠시 기다려 주세요'), resultBox: null };
  const q = numInput('num', 'numeric'), r = numInput('num', 'decimal');
  const body = h('div', { class: 'card' }, h('div', { class: 'anslines' }, h('label', {}, '몫', q), h('label', {}, '남는 수', r)));
  const api = frame(step, body, { onSubmit: () => { if (!q.value || !r.value) return toast('몫과 남는 수를 쓰세요'); submit(step, { q: q.value, r: r.value }, api); } });
  return api;
}
// ---------- 최종 결전: 수식 하이로우 ----------
function hiloCard(n, opts = {}) {
  return h('div', { class: 'hcard' + (opts.hidden ? ' hidden-card' : '') + (opts.unknown ? ' unknown' : '') }, opts.unknown ? '?' : String(n), opts.label ? h('small', {}, opts.label) : null);
}
function viewHiloBet(step) {
  const d = draft[step.id] || (draft[step.id] = { fold: false, extra: null });
  const wrap = h('div', {}, h('div', { class: 'waitbox' }, '카드를 나눠 주는 중…'));
  let unsub;
  const api = frame(step, wrap, { onSubmit: () => {
    if (!d.fold && d.extra == null) return toast('걸 피스를 고르거나 포기를 누르세요');
    submit(step, d.fold ? { fold: true } : { extra: d.extra }, api);
  }, dispose: () => unsub && unsub() });
  unsub = db.on(roomPath(code, `assign/hilo${step.hand}/${pid}`), deal => {
    if (wrap.dataset.ready) return;
    if (!deal) { if (state.status !== 'wait') { wrap.innerHTML = ''; wrap.append(waitBox('관전', '피스가 없어서 이번 판은 관전해요.')); } return; }
    wrap.dataset.ready = 1; wrap.innerHTML = '';
    const maxExtra = C.hiloMaxExtra(me.pieces);
    const bets = h('div', { class: 'bets', style: { flexWrap: 'wrap' } });
    const opts = [{ label: '포기', fold: true }, ...Array.from({ length: maxExtra + 1 }, (_, e) => ({ label: `${1 + e}`, extra: e }))];
    opts.forEach(o => {
      const b = h('button', { class: 'bet' + ((o.fold && d.fold) || (!o.fold && !d.fold && d.extra === o.extra) ? ' on' : ''), style: o.fold ? { width: '110px', fontSize: '26px', borderColor: 'var(--red)', color: '#ffb3b3' } : {}, onclick: () => { d.fold = !!o.fold; d.extra = o.fold ? null : o.extra; [...bets.children].forEach(x => x.classList.toggle('on', x === b)); } }, o.label);
      bets.append(b);
    });
    wrap.append(
      h('div', { class: 'card center' }, h('div', { class: 'muted', style: { marginBottom: '10px' } }, '내 카드 (숨긴 카드는 나만 볼 수 있어요)'),
        h('div', { class: 'hcards' }, hiloCard(deal[0], { hidden: true, label: '숨긴 카드' }), hiloCard(deal[1], { label: '공개' }), hiloCard(deal[2], { label: '공개' }), hiloCard(0, { unknown: true, label: '다음 공개' }))),
      h('div', { class: 'card center', style: { marginTop: '12px' } },
        h('div', { style: { fontWeight: 800, marginBottom: '10px' } }, `이번 판에 걸 피스 (참가비 포함, 내 피스 ${me.pieces ?? 0}개)`), bets,
        h('div', { class: 'muted', style: { marginTop: '10px', fontSize: '15px' } }, '포기하면 참가비 1피스만 잃어요. 많이 걸수록 이겼을 때 판돈을 많이 가져가요.')));
    api.setStatus(state.status);
  });
  return api;
}
function viewHiloBuild(step) {
  const d = draft[step.id] || (draft[step.id] = { idx: [null, null, null, null], ops: [null, null, null], side: null, val: {} });
  const wrap = h('div', {}, h('div', { class: 'waitbox' }, '카드를 불러오는 중…'));
  let unsub;
  const api = frame(step, wrap, { onSubmit: () => {
    if (d.idx.some(v => v == null) || d.ops.some(v => v == null)) return toast('숫자 4장과 기호 3장을 모두 놓으세요');
    if (!d.side) return toast('하이 또는 로우를 고르세요');
    if (!d.val.w && !d.val.n) return toast('계산한 값을 쓰세요');
    submit(step, { idx: d.idx, ops: d.ops, side: d.side, val: d.val }, api);
  }, dispose: () => unsub && unsub() });
  (async () => {
    const [deal, bet] = await Promise.all([db.get(roomPath(code, `assign/hilo${step.hand}/${pid}`)), db.get(roomPath(code, `answers/hl${step.hand}a/${pid}`))]);
    wrap.innerHTML = '';
    if (!deal) { wrap.append(waitBox('관전', '이번 판은 관전해요.')); return; }
    if (bet?.fold) { wrap.append(waitBox('포기', '이번 판은 포기했어요. TV로 결과를 지켜보세요.')); return; }
    const nSlots = [0, 1, 2, 3].map(i => h('button', { class: 'slot', onclick: () => { d.idx[i] = null; paint(); } }));
    const oSlots = [0, 1, 2].map(i => h('button', { class: 'slot op', onclick: () => { d.ops[i] = null; paint(); } }));
    const expr = h('div', { class: 'dec-expr', style: { gap: '10px' } }, nSlots[0], oSlots[0], nSlots[1], oSlots[1], nSlots[2], oSlots[2], nSlots[3]);
    const cardBtns = deal.map((n, i) => h('button', { class: 'ncard', onclick: () => { const k = d.idx.indexOf(null); if (k >= 0 && !d.idx.includes(i)) { d.idx[k] = i; paint(); beep('tick'); } } }, String(n)));
    const opBtns = C.OPS.map(o => h('button', { class: 'ncard opcard', onclick: () => { const k = d.ops.indexOf(null); if (k >= 0 && !d.ops.includes(o)) { d.ops[k] = o; paint(); beep('tick'); } } }, o));
    const sideRow = h('div', { class: 'choices', style: { maxWidth: '640px', margin: '0 auto' } },
      ['high', 'low'].map(sd => { const b = h('button', { class: 'choice' + (d.side === sd ? ' on' : ''), onclick: () => { d.side = sd; [...sideRow.children].forEach(x => x.classList.toggle('on', x === b)); } }, sd === 'high' ? '하이 (20에 가깝게)' : '로우 (1에 가깝게)'); return b; }));
    const w = numInput('num sm', 'numeric', d.val.w), n = numInput('num sm', 'numeric', d.val.n), dd = numInput('num sm', 'numeric', d.val.d);
    [w, n, dd].forEach(x => x.addEventListener('input', () => d.val = { w: w.value, n: n.value, d: dd.value }));
    function paint() {
      nSlots.forEach((s, i) => { s.textContent = d.idx[i] == null ? '' : deal[d.idx[i]]; s.classList.toggle('filled', d.idx[i] != null); });
      oSlots.forEach((s, i) => { s.textContent = d.ops[i] || ''; s.classList.toggle('filled', !!d.ops[i]); });
      cardBtns.forEach((b, i) => b.classList.toggle('used', d.idx.includes(i)));
      opBtns.forEach((b, i) => b.classList.toggle('used', d.ops.includes(C.OPS[i])));
    }
    wrap.append(
      h('div', { class: 'card' }, expr,
        h('div', { class: 'tray' }, cardBtns, h('span', { style: { width: '24px' } }), opBtns),
        h('div', { class: 'muted center', style: { fontSize: '14px' } }, '숫자 4장은 모두, 기호는 4장 중 3장을 한 번씩 써요. ×, ÷를 먼저 계산해요. 칸을 누르면 지워져요.')),
      h('div', { class: 'card', style: { marginTop: '12px' } }, sideRow,
        h('div', { class: 'row', style: { justifyContent: 'center', marginTop: '14px', fontSize: '20px' } }, '계산한 값', h('span', { class: 'mixed' }, w, h('span', { class: 'fr' }, n, h('span', { class: 'bar' }), dd)))));
    paint(); api.setStatus(state.status);
  })();
  return api;
}

// ---------- 끝 ----------
function endView() {
  const el = h('div', {});
  const rank = h('div', { class: 'card' });
  const paintRank = async () => {
    const r = await finalRanking(db, code, players); const myRank = r.findIndex(([p]) => p === pid) + 1;
    rank.innerHTML = `<div class="center"><div class="muted">나의 최종 순위</div><div style="font-size:64px;font-weight:900;color:var(--gold)">${myRank}위</div><div style="font-size:22px">피스 ${me.pieces ?? 0}개</div></div>`;
  };
  paintRank();
  const Q = ['단원에서 배운 개념을 이용해 조건에 맞는 문제를 만들 수 있었나요?', '내가 푼 방법을 친구에게 설명할 수 있나요?', '문제를 끝까지 포기하지 않고 해결했나요?'];
  const ans = {};
  const qs2 = Q.map((q, i) => {
    const row = h('div', { class: 'pickrow', style: { justifyContent: 'flex-start' } });
    ['잘함', '보통', '노력 필요'].forEach(v => { const b = h('button', { class: 'pick', onclick: () => { ans[i] = v; [...row.children].forEach(x => x.classList.toggle('on', x === b)); [...row.children].forEach(x => x.classList.add('g')); } }, v); row.append(b); });
    return h('div', { style: { margin: '10px 0' } }, h('div', { style: { fontSize: '19px', fontWeight: 700 } }, `${i + 1}. ${q}`), row);
  });
  const memo = h('textarea', { class: 'field', placeholder: '오늘 가장 어려웠던 문제와 그 까닭을 한 줄로 써 보세요.', style: { minHeight: '80px' } });
  el.append(h('div', { class: 'step-head' }, h('div', { class: 'rnd' }, 'MATH PLAN'), h('h2', {}, '게임 종료')), rank,
    h('div', { class: 'card', style: { marginTop: '14px' } }, h('h3', { style: { marginTop: 0 } }, '스스로 평가해요'), qs2, memo,
      h('div', { class: 'submitbar' }, h('button', { class: 'btn primary big always', onclick: async () => {
        if (Object.keys(ans).length < 3) return toast('세 문항을 모두 고르세요');
        await db.set(roomPath(code, `selfeval/${pid}`), { ...ans, memo: memo.value, t: db.now() }); toast('제출했어요. 수고했어요!'); beep('good');
      } }, '제출'))));
  return { el, onPlayers: paintRank };
}

