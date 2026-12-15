// 학생 태블릿 화면
import { getDB, isDemo } from './db.js';
const store = isDemo ? sessionStorage : localStorage;
import { DEFAULTS } from './config.js';
import { $, h, qs, roomPath, fmtTime, finalRanking, beep, unlockAudio, toast, bgImage } from './common.js';
import * as C from './content.js';
import { solidSVG, circleBoard, topGridHTML, pieceSVG } from './draw.js';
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
    step.key ? h('div', { class: 'keybox' }, '정답: ', step.key) : null));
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
    case 'r1': return viewR1(step);
    case 'r2': return viewR2(step);
    case 'r3': return viewR3(step);
    case 'r4': return viewR4(step);
    case 'r5a': return viewR5a(step);
    case 'r5b': return viewR5b(step);
    case 'r6a': return viewR6a(step);
    case 'r6b': return viewR6b(step);
    case 'revive': return viewRevive(step);
    case 'hiloBet': return viewHiloBet(step);
    case 'hiloBuild': return viewHiloBuild(step);
  }
  return { el: h('div') };
}

// ---------- 수 카드 공통 ----------
function cardPicker(nSlots, deck, init = []) {
  const vals = init.length ? init.slice() : Array(nSlots).fill(null);
  let sel = vals.findIndex(v => v == null); if (sel < 0) sel = 0;
  const slots = vals.map((_, i) => h('button', { class: 'slot', onclick: () => { if (vals[i] != null) { vals[i] = null; } sel = i; paint(); } }));
  const cards = deck.map(d => h('button', { class: 'ncard', onclick: () => { vals[sel] = d; const nx = vals.findIndex(v => v == null); sel = nx < 0 ? sel : nx; paint(); beep('tick'); } }, String(d)));
  const tray = h('div', { class: 'tray' }, cards);
  function paint() {
    slots.forEach((s, i) => { s.textContent = vals[i] ?? ''; s.classList.toggle('filled', vals[i] != null); s.classList.toggle('sel', i === sel); });
    cards.forEach((c, i) => c.classList.toggle('used', vals.includes(deck[i])));
    api.onChange && api.onChange(vals);
  }
  const api = { slots, tray, get vals() { return vals.slice(); }, paint };
  setTimeout(paint);
  return api;
}
const fracBox = (top, bot) => h('span', { class: 'fracbox' }, top, h('span', { class: 'bar' }), bot);

// ---------- R1 ----------
function viewR1(step) {
  const d = draft[step.id] || (draft[step.id] = { cards: [], ans: {} });
  const cp = cardPicker(4, [2, 3, 4, 5, 6, 7, 8, 9], d.cards);
  cp.onChange = v => d.cards = v;
  const [s1, s2, s3, s4] = cp.slots;
  const w = numInput('num sm', 'numeric', d.ans.w), n = numInput('num sm', 'numeric', d.ans.n), dd = numInput('num sm', 'numeric', d.ans.d);
  [w, n, dd].forEach(x => x.addEventListener('input', () => d.ans = { w: w.value, n: n.value, d: dd.value }));
  const body = h('div', {},
    h('div', { class: 'sentence' }, '나는 오늘부터 ', fracBox(s1, s2), ' 시간 동안 ', fracBox(s3, s4), ' km를 달릴 거야.'),
    cp.tray,
    h('div', { class: 'card', style: { textAlign: 'center', fontSize: '22px' } },
      h('div', { style: { marginBottom: '10px' } }, '그럼 1시간에 몇 km를 달릴 수 있을까?'),
      h('div', { class: 'mixed' }, w, h('span', { class: 'fr' }, n, h('span', { class: 'bar' }), dd), ' km'),
      h('div', { class: 'muted', style: { fontSize: '14px', marginTop: '8px' } }, '자연수만이면 왼쪽 칸만, 진분수면 오른쪽 칸만, 대분수면 모두 쓰세요. 가분수도 돼요.')));
  const api = frame(step, body, { onSubmit: () => {
    if (cp.vals.some(v => v == null)) return toast('수 카드 4장을 모두 놓으세요');
    if (!w.value && !n.value) return toast('1시간에 달리는 거리를 쓰세요');
    submit(step, { cards: cp.vals, ans: { w: w.value, n: n.value, d: dd.value } }, api);
  } });
  return api;
}

// ---------- R2 ----------
function viewR2(step) {
  const d = draft[step.id] || (draft[step.id] = { colors: null, red: null, blue: null });
  let paintColor = 1, cv = null;
  const box = h('div', { class: 'cube3d' });
  const pr = h('button', { class: 'paint pa on always', onclick: () => { paintColor = 1; pr.classList.add('on'); pb.classList.remove('on'); } }, '보라로 칠하기');
  const pb = h('button', { class: 'paint or always', onclick: () => { paintColor = 2; pb.classList.add('on'); pr.classList.remove('on'); } }, '주황으로 칠하기');
  const clear = h('button', { class: 'btn small', onclick: () => cv && cv.reset() }, '모두 지우기');
  const pickRow = (cls, key, label) => {
    const row = h('div', { class: 'pickrow' }, h('b', { style: { width: '110px' } }, label));
    C.PIECE_NAMES.forEach(nm => {
      const inf = C.PIECE_INFO[nm];
      const b = h('button', { class: `pick piecepick ${cls}${d[key] === nm ? ' on' : ''}`, onclick: () => { d[key] = nm; [...row.querySelectorAll('.pick')].forEach(x => x.classList.toggle('on', x === b)); } },
        h('span', { html: pieceSVG(inf.view || C.PIECES[nm], inf.color, 54) }), inf.label);
      row.append(b);
    });
    return row;
  };
  const count = h('div', { class: 'center muted' });
  const updCount = (cs) => { const r = cs.filter(c => c === 1).length, b = cs.filter(c => c === 2).length; count.textContent = `보라 ${r}개, 주황 ${b}개 (각 4개씩)`; };
  const body = h('div', {},
    h('div', { class: 'muted center', style: { marginBottom: '6px' } }, '한 손가락으로 끌면 돌아가고, 두 손가락으로 벌리면 커져요. 쌓기나무를 톡 누르면 칠해집니다.'),
    box, h('div', { class: 'paintbar' }, pr, pb, clear), count,
    pickRow('r', 'red', '보라 조각은'), pickRow('b', 'blue', '주황 조각은'));
  setTimeout(() => {
    cv = cubeView(box, step.grid, { interactive: true, colors: d.colors, paint: () => paintColor, onChange: cs => { d.colors = cs; updCount(cs); } });
    updCount(cv.colors);
  });
  const api = frame(step, body, {
    onSubmit: () => {
      const cs = cv.colors;
      if (cs.filter(c => c === 1).length !== 4 || cs.filter(c => c === 2).length !== 4) return toast('보라 4개, 주황 4개를 칠하세요');
      if (!d.red || !d.blue) return toast('두 조각을 모두 고르세요');
      submit(step, { colors: cs, redName: d.red, blueName: d.blue }, api);
    },
    dispose: () => cv && cv.dispose()
  });
  return api;
}

// ---------- R3 ----------
function viewR3(step) {
  const d = draft[step.id] || (draft[step.id] = { digits: [], q: '', r: '', q3: '', rd: '' });
  const cp = cardPicker(6, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], d.digits);
  cp.onChange = v => d.digits = v;
  const [a, b, c, e, f, g] = cp.slots;
  const expr = h('div', { class: 'dec-expr' }, a, h('span', { class: 'dot' }, '.'), b, c, h('span', { style: { margin: '0 14px' } }, '÷'), e, h('span', { class: 'dot' }, '.'), f, g);
  const inputs = {};
  const line = (label, k, unit = '') => { inputs[k] = numInput('num', 'decimal', d[k]); inputs[k].addEventListener('input', () => d[k] = inputs[k].value); return h('label', {}, label, inputs[k], unit); };
  let ans;
  if (step.mission === 1) ans = h('div', { class: 'anslines' }, line('몫', 'q'));
  else if (step.mission === 2) ans = h('div', { class: 'anslines' }, line('몫', 'q'), line('남는 수', 'r'));
  else ans = h('div', { class: 'anslines' }, line('몫 (소수 셋째 자리까지)', 'q3'), line('반올림한 값', 'rd'));
  const body = h('div', {}, h('div', { class: 'card' }, expr, cp.tray, h('div', { class: 'muted center', style: { fontSize: '14px' } }, '숫자 카드는 한 번씩만 쓸 수 있어요. 칸을 누르면 지워져요. 계산기는 쓰지 않아요.')), h('div', { class: 'card', style: { marginTop: '12px' } }, ans));
  const api = frame(step, body, { onSubmit: () => {
    if (cp.vals.some(v => v == null)) return toast('숫자 카드 6장을 모두 놓으세요');
    const data = { digits: cp.vals };
    for (const k in inputs) { if (!inputs[k].value) return toast('답을 모두 쓰세요'); data[k] = inputs[k].value; }
    submit(step, data, api);
  } });
  return api;
}

// ---------- R4 ----------
function viewR4(step) {
  const M = C.MAZES[step.maze];
  const n = M.grid.length;
  let start; M.grid.forEach((row, r) => row.forEach((s, c) => { if (s === 'S') start = [r, c]; }));
  const st = draft[step.id] || (draft[step.id] = { pos: start, traps: 0, visited: [start.join(',')], arrivedAt: null, frozenUntil: 0, trapCells: [] });
  const cells = [];
  const grid = h('div', { class: 'maze' });
  M.grid.forEach((row, r) => row.forEach((s, c) => {
    const b = h('button', { class: 'mcell' + (s === 'X' ? ' rock' : s === 'S' ? ' start' : s === 'H' ? ' home' : ''), onclick: () => tryMove(r, c) }, C.cellLabel(s));
    cells.push(b); grid.append(b);
  }));
  const info = h('div', { class: 'center', style: { fontSize: '20px', margin: '12px 0' } });
  const freeze = h('div', { class: 'freeze hidden' }, '함정!', h('b', {}, '5'), '비율이 다른 비예요');
  function paint() {
    M.grid.forEach((row, r) => row.forEach((s, c) => {
      const b = cells[r * n + c]; const k = `${r},${c}`;
      b.classList.toggle('here', st.pos[0] === r && st.pos[1] === c);
      b.classList.toggle('visited', st.visited.includes(k) && s !== 'S' && s !== 'H');
      b.classList.toggle('trap', st.trapCells.includes(k));
      b.querySelector('.mole')?.remove();
      if (st.pos[0] === r && st.pos[1] === c) b.append(h('span', { class: 'mole' }, '🐹'));
      if (M.blanks[k] != null && st.visited.includes(k)) b.firstChild.textContent = s.replace('?', String(M.blanks[k])).replace(':', '：');
    }));
    info.innerHTML = st.arrivedAt ? '<b class="gold">집에 도착했어요!</b>' : `입구 비 <b class="gold">${M.target}</b> · 함정 ${st.traps}번`;
  }
  async function sync() { await db.set(roomPath(code, `answers/${step.id}/${pid}`), { pos: st.pos, traps: st.traps, arrivedAt: st.arrivedAt, t: db.now() }); }
  async function tryMove(r, c) {
    if (state.status !== 'open' || st.arrivedAt) return;
    if (Date.now() < st.frozenUntil) return;
    if (Math.abs(r - st.pos[0]) + Math.abs(c - st.pos[1]) !== 1) { toast('바로 옆 칸(위, 아래, 왼쪽, 오른쪽)만 갈 수 있어요'); return; }
    const s = M.grid[r][c];
    if (s === 'X') { toast('바위는 지나갈 수 없어요'); return; }
    let blankVal;
    const k = `${r},${c}`;
    if (s.includes('?') && !st.visited.includes(k)) {
      blankVal = await askNumber(`${C.cellLabel(s)} — □에 알맞은 수는?`);
      if (blankVal == null) return;
    } else if (s.includes('?')) blankVal = M.blanks[k];
    if (C.cellOK(step.maze, r, c, blankVal)) {
      st.pos = [r, c]; if (!st.visited.includes(k)) st.visited.push(k); beep('tick');
      if (s === 'H') { st.arrivedAt = db.now(); beep('good'); }
    } else {
      st.traps++; if (!st.trapCells.includes(k)) st.trapCells.push(k); beep('bad');
      st.frozenUntil = Date.now() + 5000; freeze.classList.remove('hidden');
      const tick = () => { const left = Math.ceil((st.frozenUntil - Date.now()) / 1000); freeze.querySelector('b').textContent = left; if (left > 0) setTimeout(tick, 200); else freeze.classList.add('hidden'); };
      tick();
    }
    paint(); sync();
  }
  const body = h('div', {}, info, grid, freeze);
  const api = frame(step, body, { noSubmit: true, setStatus: (s) => { if (s === 'open') cells.forEach(b => b.disabled = false); } });
  paint();
  if (state.status === 'open') sync();
  return api;
}
function askNumber(title) {
  return new Promise(res => {
    const inp = numInput('num', 'decimal');
    const close = (v) => { m.remove(); res(v); };
    const m = h('div', { class: 'modal' }, h('div', { class: 'card col center' }, h('h3', {}, title), inp,
      h('div', { class: 'row', style: { justifyContent: 'center' } }, h('button', { class: 'btn always', onclick: () => close(null) }, '취소'), h('button', { class: 'btn primary always', onclick: () => close(inp.value === '' ? null : inp.value) }, '확인'))));
    document.body.append(m); inp.focus();
  });
}

// ---------- R5 ----------
const PALETTE = ['#e05555', '#4f8ff0', '#5cc27a', '#f0b43c', '#b46be0', '#38c3c9'];
function viewR5a(step) {
  const d = draft[step.id] || (draft[step.id] = { r1: '', r2: '', circles: null });
  const wrap = h('div', {}, h('div', { class: 'waitbox' }, '카드를 나눠 주는 중…'));
  let board = null, unsub = null;
  const api = frame(step, wrap, { onSubmit: () => {
    if (!d.r1 || !d.r2) return toast('반지름 2개를 쓰세요');
    submit(step, { r1: d.r1, r2: d.r2, circles: board.state.circles.map(c => ({ x: Math.round(c.x), y: Math.round(c.y), r: c.r, color: c.color })) }, api);
  }, dispose: () => unsub && unsub() });
  unsub = db.on(roomPath(code, `assign/r5m1/${pid}`), asg => {
    if (!asg || wrap.dataset.ready) return; wrap.dataset.ready = 1;
    const [i1, i2] = asg; const c1 = C.CIRCLE_CARDS[i1], c2 = C.CIRCLE_CARDS[i2];
    const cvs = h('canvas', { class: 'circboard', width: 880, height: 420 });
    board = circleBoard(cvs, { interactive: true, cm: 22, circles: d.circles || [{ x: 220, y: 210, r: 0, color: PALETTE[0] }, { x: 620, y: 210, r: 0, color: PALETTE[1] }], onChange: cs => d.circles = cs });
    const row = (card, k, idx) => {
      const inp = numInput('num sm', 'decimal', d[k]);
      inp.addEventListener('input', () => { d[k] = inp.value; const r = Number(inp.value); board.set(idx, { r: r > 0 && r <= 20 ? r : 0 }); d.circles = board.state.circles; });
      const sw = h('div', { class: 'swatches' }, PALETTE.map(col => { const s = h('button', { class: 'swatch always', style: { background: col }, onclick: () => { board.set(idx, { color: col }); [...sw.children].forEach(x => x.classList.toggle('on', x === s)); } }); return s; }));
      if (d[k]) board.set(idx, { r: Number(d[k]) || 0 });
      return h('div', { class: 'row', style: { justifyContent: 'space-between' } }, h('div', { class: 'ccard' }, card.label), h('label', { class: 'row' }, '반지름', inp, 'cm'), sw);
    };
    wrap.innerHTML = '';
    wrap.append(h('div', { class: 'card col' }, row(c1, 'r1', 0), row(c2, 'r2', 1)),
      h('div', { class: 'muted center', style: { margin: '8px 0' } }, '모눈 1칸은 1 cm예요. 원을 손가락으로 끌어 옮기며 모양을 꾸며 보세요.'), cvs);
    api.setStatus(state.status);
  });
  return api;
}
function viewR5b(step) {
  const d = draft[step.id] || (draft[step.id] = {});
  const ins = {};
  const mk = (k, mode) => { ins[k] = numInput('num sm', mode, d[k]); ins[k].addEventListener('input', () => { d[k] = ins[k].value; redraw(); }); return ins[k]; };
  const cvs = h('canvas', { class: 'circboard', width: 880, height: 300 });
  const board = circleBoard(cvs, { cm: 14, circles: [{ x: 250, y: 150, r: 0, color: PALETTE[0] }, { x: 620, y: 150, r: 0, color: PALETTE[1] }] });
  function redraw() { [1, 2].forEach(i => { const r = Number(d['r' + i]); board.set(i - 1, { r: r > 0 && r <= 10 ? r : 0 }); }); }
  const body = h('div', {}, h('div', { class: 'card' },
    h('div', { class: 'anslines' }, h('label', {}, '원 1 반지름', mk('r1', 'numeric'), 'cm'), h('label', {}, '원주', mk('c1', 'decimal'), 'cm')),
    h('div', { class: 'anslines' }, h('label', {}, '원 2 반지름', mk('r2', 'numeric'), 'cm'), h('label', {}, '원주', mk('c2', 'decimal'), 'cm'))), h('div', { style: { marginTop: '10px' } }, cvs));
  redraw();
  const api = frame(step, body, { onSubmit: () => {
    if (['r1', 'r2', 'c1', 'c2'].some(k => !ins[k].value)) return toast('네 칸을 모두 쓰세요');
    submit(step, { r1: ins.r1.value, r2: ins.r2.value, c1: ins.c1.value, c2: ins.c2.value }, api);
  } });
  return api;
}

// ---------- R6 ----------
function viewR6a(step) {
  const d = draft[step.id] || (draft[step.id] = { text: '' });
  const wrap = h('div', {}, h('div', { class: 'waitbox' }, '카드를 나눠 주는 중…'));
  const okMsg = h('div', { class: 'center', style: { fontSize: '18px', fontWeight: 800, marginTop: '8px' } });
  const unsubs2 = [];
  const api = frame(step, h('div', {}, wrap, okMsg), { onSubmit: async () => {
    const t = d.text.trim(); if (!t) return toast('설명을 쓰세요');
    await submit(step, { text: t }, api);
    db.set(roomPath(code, `assign/r6ok/${pid}`), null);
  }, dispose: () => unsubs2.forEach(u => u()) });
  unsubs2.push(db.on(roomPath(code, `assign/r6/${pid}`), idx => {
    if (idx == null || wrap.dataset.ready) return; wrap.dataset.ready = 1;
    const card = C.SOLID_CARDS[idx];
    const ta = h('textarea', { class: 'field', placeholder: '예) 밑면이 1개이고 옆면은 굽은 면이야. …' }, d.text);
    const hints = h('div', { class: 'hints' });
    const upd = () => {
      d.text = ta.value; const c = C.checkR6a({ text: ta.value });
      hints.innerHTML = `<span class="${c.words.length >= 3 ? 'okh' : 'noh'}">보기 낱말 ${c.words.length}개</span><span class="${/\d/.test(ta.value) ? 'okh' : 'noh'}">치수 ${/\d/.test(ta.value) ? '있음' : '없음'}</span>${/원기둥|원뿔/.test(ta.value) ? '<span class="noh">이름을 쓰면 안 돼요!</span>' : ''}`;
    };
    ta.addEventListener('input', upd);
    const words = h('div', { class: 'wordbtns' }, C.WORDS.map(w => h('button', { class: 'pick', onclick: () => { const p = ta.selectionStart ?? ta.value.length; ta.value = ta.value.slice(0, p) + w + ta.value.slice(p); ta.focus(); upd(); } }, w)));
    wrap.innerHTML = '';
    wrap.append(h('div', { class: 'row', style: { alignItems: 'stretch' } },
      h('div', { class: 'card center', style: { minWidth: '220px' } }, h('div', { class: 'muted' }, '나만 보는 카드'), h('div', { html: solidSVG(idx, 160) }), h('b', { class: 'gold', style: { fontSize: '22px' } }, `${card.no} ${card.solid}`), h('div', {}, card.dims)),
      h('div', { class: 'card col', style: { flex: 1 } }, h('div', { class: 'muted' }, '보기 낱말을 누르면 들어가요'), words, ta, hints)));
    upd(); api.setStatus(state.status);
  }));
  unsubs2.push(db.on(roomPath(code, `assign/r6ok/${pid}`), ok => {
    okMsg.innerHTML = ok === true ? '<span style="color:var(--green)">선생님이 설명을 확인했어요 ✓</span>' : ok === false ? '<span style="color:var(--red)">선생님이 다시 써 달래요. 고쳐서 다시 제출하세요.</span>' : '';
  }));
  return api;
}
function viewR6b(step) {
  const d = draft[step.id] || (draft[step.id] = { g: [] });
  const wrap = h('div', {}, h('div', { class: 'waitbox' }, '친구 설명을 나눠 주는 중…'));
  let unsub;
  const api = frame(step, wrap, { onSubmit: () => {
    const n = wrap.querySelectorAll('.desc').length;
    if (d.g.filter(x => x != null).length < n) return toast('설명마다 카드를 하나씩 고르세요');
    submit(step, { g: d.g }, api);
  }, dispose: () => unsub && unsub() });
  unsub = db.on(roomPath(code, `assign/r6b/${pid}`), async targets => {
    if (!targets || wrap.dataset.ready) return; wrap.dataset.ready = 1;
    wrap.innerHTML = '';
    if (!targets.length) { wrap.append(h('div', { class: 'waitbox' }, '이번에는 맞힐 설명이 없어요.')); return; }
    for (let i = 0; i < targets.length; i++) {
      const a = await db.get(roomPath(code, `answers/r6a/${targets[i]}`));
      const grid = h('div', { class: 'solids' });
      C.SOLID_CARDS.forEach((c, j) => {
        const b = h('button', { class: 'scard' + (d.g[i] === j ? ' on' : ''), onclick: () => { d.g[i] = j; [...grid.children].forEach(x => x.classList.toggle('on', x === b)); } }, h('div', { html: solidSVG(j, 80) }), h('b', {}, c.no), h('span', {}, c.dims));
        grid.append(b);
      });
      wrap.append(h('div', { class: 'card col', style: { marginBottom: '14px' } }, h('b', { class: 'gold' }, `친구 설명 ${i + 1}`), h('div', { class: 'desc' }, a?.text || '(설명 없음)'), grid));
    }
    api.setStatus(state.status);
  });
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

