// 매스 플랜 6-2 — 문항, 채점, 오답 알림
// 근거: 6-2 수학 각 단원 마지막 차시 '내가 만드는 수학'

// ---------- 공통 수 계산 ----------
export function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; }
export function frac(n, d) { if (d < 0) { n = -n; d = -d; } const g = gcd(n, d); return [n / g, d / g]; }
export function fracEq(a, b) { return a[0] * b[1] === b[0] * a[1]; }
export function fracStr([n, d]) {
  if (d === 1) return String(n);
  const w = Math.floor(n / d), r = n % d;
  return w ? `${w}과 ${r}/${d}` : `${n}/${d}`;
}
const num = (v) => (v === '' || v == null || isNaN(Number(v))) ? null : Number(v);
const near = (a, b, eps = 1e-6) => a != null && Math.abs(a - b) < eps;
// 학생이 입력한 대분수 {w,n,d} → 분수
export function mixedToFrac(m) {
  if (!m) return null;
  const w = num(m.w) || 0, n = num(m.n), d = num(m.d);
  if (n == null && d == null) return (num(m.w) == null) ? null : [w, 1];
  if (!d || n == null) return null;
  return frac(w * d + n, d);
}

// ---------- 라운드 정보 ----------
export const ROUNDS = {
  r1: { no: 1, name: '목표 속력', unit: '1. 분수의 나눗셈', color: '#e0b04a' },
  r2: { no: 2, name: '블록 해체', unit: '2. 공간과 입체', color: '#5fa8e8' },
  r3: { no: 3, name: '조건 나눗셈', unit: '3. 소수의 나눗셈', color: '#8fd16b' },
  r4: { no: 4, name: '두더지 미로', unit: '4. 비례식과 비례배분', color: '#d98a5b' },
  r5: { no: 5, name: '원 과녁', unit: '5. 원의 둘레와 넓이', color: '#c77de0' },
  r6: { no: 6, name: '설명 블라인드', unit: '6. 원기둥, 원뿔, 구', color: '#5fd1c5' },
  fin: { no: 7, name: '최종 결전', unit: '수식 하이로우 (데블스 플랜 시즌1 변형)', color: '#e05555' }
};

// ---------- R2 쌓기나무 ----------
// 교과서 6-2 2단원 '내가 만드는 수학'(수학 59쪽)의 쌓기나무 4개로 만든 모양 4가지
export const PIECES = {
  '번개': [[0, 0, 0], [1, 0, 0], [1, 1, 0], [2, 1, 0]],
  'ㄴ자': [[0, 0, 0], [1, 0, 0], [2, 0, 0], [0, 1, 0]],
  '세 갈래': [[0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]],
  '비틀린': [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 0, 1]]
};
export const PIECE_INFO = {
  '번개': { color: '#43a047', label: '초록 조각', desc: '평평하게 엇갈린 모양' },
  'ㄴ자': { color: '#f2c230', label: '노랑 조각', desc: '평평한 ㄴ자 모양' },
  '세 갈래': { color: '#e53935', label: '빨강 조각', desc: '모서리 위에 1개', view: [[1, 1, 0], [0, 1, 0], [1, 0, 0], [1, 1, 1]] },
  '비틀린': { color: '#1e88e5', label: '파랑 조각', desc: '끝 위에 1개' }
};
export const PIECE_NAMES = Object.keys(PIECES);
const ROTS = (() => { // 돌리기와 뒤집기 48가지
  const out = [];
  const perms = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
  perms.forEach((p) => {
    for (let s = 0; s < 8; s++) {
      const sg = [s & 1 ? -1 : 1, s & 2 ? -1 : 1, s & 4 ? -1 : 1];
      out.push((v) => [sg[0] * v[p[0]], sg[1] * v[p[1]], sg[2] * v[p[2]]]);
    }
  });
  return out;
})();
function normKey(cells) {
  const mn = [0, 1, 2].map(i => Math.min(...cells.map(c => c[i])));
  return cells.map(c => c.map((v, i) => v - mn[i]).join(',')).sort().join('|');
}
const PIECE_KEYS = Object.fromEntries(Object.entries(PIECES).map(([k, cells]) => [k, new Set(ROTS.map(R => normKey(cells.map(R))))]));
export function pieceKind(cells) {
  if (!cells || cells.length !== 4) return null;
  const k = normKey(cells);
  for (const [name, set] of Object.entries(PIECE_KEYS)) if (set.has(k)) return name;
  return null;
}
// 위에서 본 모양의 수 (행 0 = 뒤쪽, 마지막 행 = 앞쪽)
export function cubesFromGrid(grid) {
  const cubes = [];
  grid.forEach((row, r) => row.forEach((h, c) => { for (let z = 0; z < h; z++) cubes.push([c, r, z]); }));
  return cubes;
}
const R2 = {
  r2p1: { grid: [[0, 1, 1, 1], [1, 1, 0, 1], [0, 1, 1, 0]], answer: ['ㄴ자', '번개'] },
  r2p2: { grid: [[0, 2, 0], [1, 1, 1], [2, 1, 0]], answer: ['비틀린', '세 갈래'] },
  r2p3: { grid: [[0, 1, 0], [1, 2, 0], [0, 3, 1]], answer: ['세 갈래', 'ㄴ자'] }
};

// ---------- R4 미로 ----------
// 칸: 'S' 입구, 'H' 집, 'X' 바위, 'a:b' 비, '?' 빈칸
export const MAZES = {
  r4m1: {
    target: '3：4', tv: [3, 4],
    grid: [['S', '4:3', '1.5:2', '?:16', '4½:6'],
           ['6:8', '1/3:1/4', '15:20', '6:9', '0.6:0.8'],
           ['0.3:0.4', '9:?', '1/4:1/3', '0.3:4', '3/8:1/2'],
           ['9:16', '8:6', 'X', '12:15', '2.4:3.2'],
           ['X', '7:8', '5:6', '3:5', 'H']],
    blanks: { '0,3': 12, '2,1': 12 }
  },
  r4m2: {
    target: '2：5', tv: [2, 5],
    grid: [['2/3:5/3', '0.8:2', '10:?', '5:2', 'S'],
           ['14:35', '4:5', '1.2:3', '1/2:1/5', '4:10'],
           ['3:7.5', '0.2:5', '1/5:1/2', '?:15', '0.4:1'],
           ['1.6:4', '6:10', 'X', '10:4', '4:12'],
           ['H', '6:12', '2:3', '3:8', 'X']],
    blanks: { '0,2': 25, '2,3': 6 }
  }
};
function termVal(s) {
  if (s.endsWith('½')) return [Number(s.slice(0, -1)) * 2 + 1, 2];
  if (s.includes('/')) { const [a, b] = s.split('/').map(Number); return [a, b]; }
  const [i, f = ''] = s.split('.');
  return [Number(i + f), 10 ** f.length];
}
export function cellOK(maze, r, c, blankVal) {
  const s = MAZES[maze].grid[r][c];
  if (s === 'S' || s === 'H') return true;
  if (s === 'X') return false;
  let [a, b] = s.split(':');
  if (a === '?') a = String(blankVal); if (b === '?') b = String(blankVal);
  const A = termVal(a), B = termVal(b);
  const [x, y] = MAZES[maze].tv;
  return A[0] * B[1] * y === B[0] * A[1] * x;
}
export function cellLabel(s) {
  if (s === 'S') return '입구'; if (s === 'H') return '집'; if (s === 'X') return '바위';
  return s.replace('?', '□').replace(':', '：');
}

// ---------- R5, R6 카드 ----------
export const CIRCLE_CARDS = [
  { kind: '넓이', label: '넓이 113.04 cm²', r: 6 },
  { kind: '넓이', label: '넓이 200.96 cm²', r: 8 },
  { kind: '넓이', label: '넓이 28.26 cm²', r: 3 },
  { kind: '원주', label: '원주 31.4 cm', r: 5 },
  { kind: '원주', label: '원주 25.12 cm', r: 4 },
  { kind: '원주', label: '원주 43.96 cm', r: 7 }
];
export const SOLID_CARDS = [
  { no: '①', solid: '원기둥', dims: '밑면의 반지름 3 cm, 높이 8 cm', r: 3, h: 8 },
  { no: '②', solid: '원기둥', dims: '밑면의 반지름 4 cm, 높이 5 cm', r: 4, h: 5 },
  { no: '③', solid: '원뿔', dims: '밑면의 지름 10 cm, 높이 12 cm, 모선의 길이 13 cm', r: 5, h: 12 },
  { no: '④', solid: '원뿔', dims: '밑면의 지름 12 cm, 높이 8 cm, 모선의 길이 10 cm', r: 6, h: 8 },
  { no: '⑤', solid: '구', dims: '반지름 5 cm', r: 5 },
  { no: '⑥', solid: '구', dims: '반지름 3 cm', r: 3 }
];
export const WORDS = ['밑면', '옆면', '평면', '굽은 면', '높이', '모선', '모서리', '꼭짓점', '중심', '반지름'];

// ---------- 단계 ----------
export const STEPS = [
  { id: 'lobby', kind: 'lobby', title: '입장 대기' },
  { id: 'intro', kind: 'intro', title: '오프닝', video: 'assets/video/opening.mp4', guide: 'assets/video/guide.mp4' },
  { id: 'r1m1', round: 'r1', kind: 'r1', dur: 240, title: '미션 1. 목표 속력 10 km',
    prompt: '1시간에 달리는 거리가 10 km에 가장 가까운 문장을 만드세요.',
    rule: '가장 가까운 학생 +2, 두 번째로 가까운 학생 +1 (계산이 틀리면 0)',
    key: '10과 1/2 km: 2/7시간 9/3 km, 2/9시간 7/3 km, 3/7시간 9/2 km, 3/9시간 7/2 km. 다음은 9와 1/3 km', video: 'assets/video/r1.mp4' },
  { id: 'r1m2', round: 'r1', kind: 'r1', dur: 240, title: '미션 2. 딱 3 km (독점 규칙)',
    prompt: '1시간에 정확히 3 km를 달리는 문장을 만드세요. 다른 학생과 같은 문장이면 둘 다 0점!',
    rule: '혼자 낸 정답 +2, 겹친 정답 0',
    key: '12가지: 2/3h 8/4, 2/4h 9/6, 2/8h 3/4, 2/9h 4/6, 4/3h 8/2, 4/8h 3/2, 4/8h 9/6, 4/9h 8/6, 6/4h 9/2, 6/8h 9/4, 6/9h 4/2, 6/9h 8/4' },
  { id: 'r2p1', round: 'r2', kind: 'r2', dur: 120, pts: 1, title: '문제 1. 1층 모양',
    prompt: '교과서의 쌓기나무 4개 조각 중 어떤 두 조각으로 만들었는지 찾아, 두 조각을 서로 다른 색(보라, 주황)으로 칠하고 조각을 고르세요.',
    rule: '정답 +1, 가장 먼저 맞힌 학생 +1', key: '노랑(ㄴ자) + 초록(번개)', video: 'assets/video/r2.mp4' },
  { id: 'r2p2', round: 'r2', kind: 'r2', dur: 180, pts: 1, title: '문제 2. 2층 모양',
    prompt: '교과서의 쌓기나무 4개 조각 중 어떤 두 조각으로 만들었는지 찾아, 두 조각을 서로 다른 색(보라, 주황)으로 칠하고 조각을 고르세요.',
    rule: '정답 +1, 가장 먼저 맞힌 학생 +1', key: '파랑(비틀린) + 빨강(세 갈래)' },
  { id: 'r2p3', round: 'r2', kind: 'r2', dur: 240, pts: 2, title: '문제 3. 3층 모양',
    prompt: '교과서의 쌓기나무 4개 조각 중 어떤 두 조각으로 만들었는지 찾아, 두 조각을 서로 다른 색(보라, 주황)으로 칠하고 조각을 고르세요.',
    rule: '정답 +2, 가장 먼저 맞힌 학생 +1', key: '빨강(세 갈래) + 노랑(ㄴ자)' },
  { id: 'r3m1', round: 'r3', kind: 'r3', mission: 1, dur: 180, title: '미션 1. 1보다 작은 몫',
    prompt: '몫이 1보다 작고, 몫이 소수 한 자리 수로 나누어떨어지는 나눗셈을 만들고 몫을 쓰세요.',
    rule: '정답 +1, 가장 먼저 맞힌 2명 +1', key: '예: 0.64÷1.28=0.5, 0.43÷2.15=0.2 (228가지)', video: 'assets/video/r3.mp4' },
  { id: 'r3m2', round: 'r3', kind: 'r3', mission: 2, dur: 180, title: '미션 2. 몫 3, 남는 수 0.5',
    prompt: '몫을 자연수까지 구했을 때 몫이 3이고 남는 수가 0.5인 나눗셈을 만들고, 몫과 남는 수를 쓰세요.',
    rule: '정답 +1, 가장 먼저 맞힌 2명 +1', key: '예: 2.18÷0.56=3…0.5, 3.56÷1.02=3…0.5 (36가지)' },
  { id: 'r3m3', round: 'r3', kind: 'r3', mission: 3, dur: 240, title: '미션 3. 반올림하면 1.23',
    prompt: '몫을 반올림하여 소수 둘째 자리까지 나타내면 1.23이 되는 나눗셈을 만드세요. 몫을 소수 셋째 자리까지 쓰고, 반올림한 값을 쓰세요.',
    rule: '정답 +1, 1.23에 가장 가까운 학생 +1', key: '예: 2.30÷1.87=1.229…, 2.40÷1.95=1.230… 가장 가까운 식 7.54÷6.13' },
  { id: 'r4m1', round: 'r4', kind: 'r4', maze: 'r4m1', dur: 180, title: '미로 1. 3：4',
    prompt: '입구의 비와 비율이 같은 비만 밟아 집까지 가세요. 틀린 칸은 5초 멈춤!',
    rule: '1등 +3, 2~3등 +2, 도착 +1', key: '6:8 → 0.3:0.4 → 9:□(12) → 1/4:1/3 → 15:20 → 1.5:2 → □(12):16 → 4½:6 → 0.6:0.8 → 3/8:1/2 → 2.4:3.2', video: 'assets/video/r4.mp4' },
  { id: 'r4m2', round: 'r4', kind: 'r4', maze: 'r4m2', dur: 240, title: '미로 2. 2：5',
    prompt: '입구의 비와 비율이 같은 비만 밟아 집까지 가세요. 틀린 칸은 5초 멈춤!',
    rule: '1등 +3, 2~3등 +2, 도착 +1', key: '4:10 → 0.4:1 → □(6):15 → 1/5:1/2 → 1.2:3 → 10:□(25) → 0.8:2 → 2/3:5/3 → 14:35 → 3:7.5 → 1.6:4' },
  { id: 'r5m1', round: 'r5', kind: 'r5a', dur: 300, title: '미션 1. 내 카드로 원 그리기',
    prompt: '내 카드 2장의 원의 반지름을 구해 원을 그리고, 두 원으로 모양을 꾸미세요. (원주율 3.14)',
    rule: '반지름 2개 모두 정답 +1, 가장 먼저 맞힌 3명 +1', key: '113.04→6, 200.96→8, 28.26→3, 31.4→5, 25.12→4, 43.96→7', video: 'assets/video/r5.mp4' },
  { id: 'r5m2', round: 'r5', kind: 'r5b', dur: 240, title: '미션 2. 원주의 합 62.8 cm (독점 규칙)',
    prompt: '반지름이 자연수(cm)인 원 2개의 원주의 합이 62.8 cm가 되게 하세요. 다른 학생과 같은 반지름 짝이면 둘 다 0점!',
    rule: '혼자 낸 정답 +2, 겹친 정답 0', key: '반지름 합 10: (1,9) (2,8) (3,7) (4,6) (5,5)' },
  { id: 'r6a', round: 'r6', kind: 'r6a', dur: 240, title: '1단계. 설명 쓰기',
    prompt: '내 카드의 입체도형을 이름을 쓰지 않고 설명하세요. 보기 낱말 3개 이상, 치수 1개 이상.',
    rule: '점수는 2단계에서', key: '', video: 'assets/video/r6.mp4' },
  { id: 'r6b', round: 'r6', kind: 'r6b', dur: 240, title: '2단계. 맞히기',
    prompt: '친구의 설명을 읽고 어떤 카드인지 고르세요.',
    rule: '맞히면 +1, 내 설명을 친구가 맞히면 +1 (최대 +2)', key: '' },
  { id: 'revive', round: 'fin', kind: 'revive', dur: 90, title: '부활 문제',
    prompt: '5.2 ÷ 1.5의 몫을 자연수까지 구하고 남는 수를 쓰세요.',
    rule: '피스 0개인 학생만. 맞히면 피스 2개로 부활해 최종 결전에 참가', key: '몫 3, 남는 수 0.7', video: 'assets/video/final.mp4' },
  { id: 'hl1a', round: 'fin', kind: 'hiloBet', hand: 1, dur: 40, title: '수식 하이로우 1판. 베팅',
    prompt: '내 숫자 카드 3장(숨긴 카드 1장, 공개 카드 2장)을 보고 이번 판에 걸 피스를 정하세요.',
    rule: '참가비 1피스는 자동. 더 걸기 0~5 (가진 피스 안에서), 포기하면 참가비만 잃음', key: '' },
  { id: 'hl1b', round: 'fin', kind: 'hiloBuild', hand: 1, dur: 90, title: '수식 하이로우 1판. 수식 만들기',
    prompt: '넷째 카드가 공개됐어요. 숫자 4장과 기호 3장(+, −, ×, ÷ 중 3개)으로 수식을 만들고, 하이(20) 또는 로우(1)를 고르세요.',
    rule: '하이는 20에, 로우는 1에 가장 가까운 사람이 판돈을 나눠 가짐. 계산값을 틀리게 쓰면 탈락', key: '' },
  { id: 'hl2a', round: 'fin', kind: 'hiloBet', hand: 2, dur: 40, title: '수식 하이로우 2판. 베팅',
    prompt: '내 숫자 카드 3장(숨긴 카드 1장, 공개 카드 2장)을 보고 이번 판에 걸 피스를 정하세요.',
    rule: '참가비 1피스는 자동. 더 걸기 0~5 (가진 피스 안에서), 포기하면 참가비만 잃음', key: '' },
  { id: 'hl2b', round: 'fin', kind: 'hiloBuild', hand: 2, dur: 90, title: '수식 하이로우 2판. 수식 만들기',
    prompt: '넷째 카드가 공개됐어요. 숫자 4장과 기호 3장(+, −, ×, ÷ 중 3개)으로 수식을 만들고, 하이(20) 또는 로우(1)를 고르세요.',
    rule: '하이는 20에, 로우는 1에 가장 가까운 사람이 판돈을 나눠 가짐. 계산값을 틀리게 쓰면 탈락', key: '' },
  { id: 'hl3a', round: 'fin', kind: 'hiloBet', hand: 3, dur: 40, title: '수식 하이로우 3판. 베팅',
    prompt: '내 숫자 카드 3장(숨긴 카드 1장, 공개 카드 2장)을 보고 이번 판에 걸 피스를 정하세요.',
    rule: '참가비 1피스는 자동. 더 걸기 0~5 (가진 피스 안에서), 포기하면 참가비만 잃음', key: '' },
  { id: 'hl3b', round: 'fin', kind: 'hiloBuild', hand: 3, dur: 90, title: '수식 하이로우 3판. 수식 만들기',
    prompt: '넷째 카드가 공개됐어요. 숫자 4장과 기호 3장(+, −, ×, ÷ 중 3개)으로 수식을 만들고, 하이(20) 또는 로우(1)를 고르세요.',
    rule: '하이는 20에, 로우는 1에 가장 가까운 사람이 판돈을 나눠 가짐. 계산값을 틀리게 쓰면 탈락', key: '' },
  { id: 'end', kind: 'end', title: '최종 결과와 스스로 평가해요' }
];
for (const s of STEPS) if (R2[s.id]) s.grid = R2[s.id].grid;
export const stepById = Object.fromEntries(STEPS.map(s => [s.id, s]));
export const GAME_STEPS = STEPS.filter(s => !['lobby', 'intro', 'end'].includes(s.kind));

// ---------- 답 검사 (한 학생) ----------
// 결과: { ok, valid, note, key, metric, show }
export function check(step, a, ctx = {}) {
  if (!a) return { ok: false, note: '미제출' };
  try {
    switch (step.kind) {
      case 'r1': return checkR1(step, a);
      case 'r2': return checkR2(step, a);
      case 'r3': return checkR3(step, a);
      case 'r4': { const tn = a.traps >= 2 ? '함정에 두 번 이상: 앞항과 뒤항이 바뀐 비 확인' : ''; return a.arrivedAt ? { ok: true, show: `도착 (함정 ${a.traps || 0}번)`, note: tn } : { ok: false, show: `이동 중 (함정 ${a.traps || 0}번)`, note: tn || '아직 도착하지 못함' }; }
      case 'r5a': return checkR5a(step, a, ctx.assign);
      case 'r5b': return checkR5b(a);
      case 'r6a': return checkR6a(a);
      case 'r6b': return { ok: true, show: (a.g || []).map(i => SOLID_CARDS[i]?.no || '?').join(', ') };
      case 'revive': { const q = num(a.q), r = num(a.r); const ok = q === 3 && near(r, 0.7); return { ok, show: `몫 ${a.q ?? ''}, 남는 수 ${a.r ?? ''}`, note: ok ? '' : (near(r, 7) ? '남는 수의 소수점 위치' : '') }; }
      case 'hiloBet': return { ok: true, show: a.fold ? '포기 (참가비 1)' : `베팅 ${1 + (Number(a.extra) || 0)}피스` };
      case 'hiloBuild': return checkHilo(a, ctx.deal);
    }
  } catch (e) { return { ok: false, note: '검사 오류' }; }
  return { ok: false };
}

function checkR1(step, a) {
  const [t1, t2, d1, d2] = (a.cards || []).map(Number);
  const cards = [t1, t2, d1, d2];
  if (cards.some(v => !(v >= 2 && v <= 9)) || new Set(cards).size !== 4) return { ok: false, valid: false, note: '수 카드를 4장 모두 다르게 채우지 않음', show: '미완성' };
  const q = frac(d1 * t2, d2 * t1);
  const show = `${t1}/${t2}시간 동안 ${d1}/${d2} km → ${mixedStr(a.ans)} km`;
  const ans = mixedToFrac(a.ans);
  if (!ans) return { ok: false, show, note: '거리를 입력하지 않음' };
  const calcOk = fracEq(ans, q);
  let note = '';
  if (!calcOk) note = fracEq(ans, [q[1], q[0]]) ? '거리÷시간 순서를 거꾸로 계산' : `계산 실수 (정답 ${fracStr(q)})`;
  if (step.id === 'r1m1') return { ok: calcOk, show, note, metric: Math.abs(q[0] / q[1] - 10), val: q };
  const is3 = q[0] === 3 && q[1] === 1;
  if (calcOk && !is3) note = `1시간에 ${fracStr(q)} km (3 km가 아님)`;
  return { ok: calcOk && is3, show, note, key: cards.join('-') };
}
export function mixedStr(m) {
  if (!m) return '?';
  const w = m.w || '', n = m.n || '', d = m.d || '';
  if (!n && !d) return String(w || '?');
  return `${w && Number(w) !== 0 ? w + '과 ' : ''}${n}/${d}`;
}
function checkR2(step, a) {
  const cubes = cubesFromGrid(step.grid);
  const colors = a.colors || [];
  const red = [], blue = [];
  cubes.forEach((c, i) => { if (colors[i] === 1) red.push(c); else if (colors[i] === 2) blue.push(c); });
  const nm = (k) => k ? `${PIECE_INFO[k]?.label || k}(${k})` : '?';
  const show = `보라 ${nm(a.redName)}, 주황 ${nm(a.blueName)}`;
  if (red.length !== 4 || blue.length !== 4) return { ok: false, show, note: `색칠 개수 (보라 ${red.length}, 주황 ${blue.length})` };
  const kr = pieceKind(red), kb = pieceKind(blue);
  if (!kr || !kb) return { ok: false, show, note: '칠한 4개가 조각 모양으로 이어지지 않음' };
  if (kr !== a.redName || kb !== a.blueName) return { ok: false, show, note: `색칠은 맞지만 조각을 잘못 고름 (보라는 ${nm(kr)}, 주황은 ${nm(kb)})` };
  return { ok: true, show };
}
function checkR3(step, a) {
  const d = (a.digits || []).map(Number);
  if (d.length !== 6 || d.some(v => isNaN(v)) || new Set(d).size !== 6) return { ok: false, valid: false, show: '미완성', note: '숫자 카드 6장을 모두 다르게 채우지 않음' };
  const A = d[0] * 100 + d[1] * 10 + d[2], B = d[3] * 100 + d[4] * 10 + d[5];
  const expr = `${d[0]}.${d[1]}${d[2]} ÷ ${d[3]}.${d[4]}${d[5]}`;
  if (!B) return { ok: false, show: expr, note: '0으로 나눌 수 없음' };
  if (step.mission === 1) {
    const cond = A < B && (A * 10) % B === 0;
    const q = A / B; const show = `${expr} = ${a.q ?? '?'}`;
    if (!cond) return { ok: false, show, note: A >= B ? '몫이 1보다 큼' : '몫이 소수 한 자리에서 나누어떨어지지 않음' };
    return { ok: near(num(a.q), q), show, note: near(num(a.q), q) ? '' : `계산 실수 (몫 ${q})` };
  }
  if (step.mission === 2) {
    const n = Math.floor(A / B), r = A - n * B;
    const show = `${expr} = ${a.q ?? '?'} … ${a.r ?? '?'}`;
    if (!(n === 3 && r === 50)) return { ok: false, show, note: `실제 몫 ${n}, 남는 수 ${r / 100}` };
    const rr = num(a.r);
    if (rr === 50 || rr === 5) return { ok: false, show, note: '남는 수의 소수점 위치' };
    return { ok: num(a.q) === 3 && near(rr, 0.5), show, note: '' };
  }
  // mission 3
  const r2 = Math.floor((2 * A * 100 + B) / (2 * B)); // A/B*100 반올림
  const trunc3 = Math.floor(A * 1000 / B) / 1000, round3 = Math.floor((2 * A * 1000 + B) / (2 * B)) / 1000;
  const show = `${expr} = ${a.q3 ?? '?'} → ${a.rd ?? '?'}`;
  if (r2 !== 123) return { ok: false, show, note: `반올림하면 ${(r2 / 100).toFixed(2)}` };
  const q3 = num(a.q3);
  const ok = (near(q3, trunc3) || near(q3, round3)) && near(num(a.rd), 1.23);
  return { ok, show, note: ok ? '' : `계산 실수 (몫 ${trunc3}…)`, metric: Math.abs(A / B - 1.23) };
}
function checkR5a(step, a, assign) {
  if (!assign) return { ok: false, note: '카드 미배정' };
  const c1 = CIRCLE_CARDS[assign[0]], c2 = CIRCLE_CARDS[assign[1]];
  const r1 = num(a.r1), r2 = num(a.r2);
  const show = `${c1.label} → ${a.r1 ?? '?'} cm, ${c2.label} → ${a.r2 ?? '?'} cm`;
  const notes = [];
  [[c1, r1], [c2, r2]].forEach(([c, r]) => {
    if (r === c.r) return;
    if (r === c.r * 2) notes.push(`${c.label}: 지름과 반지름 혼동`);
    else if (c.kind === '넓이' && r === c.r * c.r) notes.push(`${c.label}: 반지름×반지름 단계 누락`);
    else if (r != null) notes.push(`${c.label}: 오답`);
  });
  return { ok: r1 === c1.r && r2 === c2.r, show, note: notes.join(', ') };
}
function checkR5b(a) {
  const r1 = num(a.r1), r2 = num(a.r2), c1 = num(a.c1), c2 = num(a.c2);
  const show = `반지름 ${a.r1 ?? '?'}, ${a.r2 ?? '?'} / 원주 ${a.c1 ?? '?'}, ${a.c2 ?? '?'}`;
  if (![r1, r2].every(v => Number.isInteger(v) && v >= 1)) return { ok: false, show, note: '반지름은 자연수' };
  let note = '';
  if (r1 + r2 !== 10) note = (r1 + r2 === 5) ? '원주=지름×3.14 (반지름의 2배 확인)' : `원주의 합이 ${(6.28 * (r1 + r2)).toFixed(2)} cm`;
  const cOk = near(c1, 6.28 * r1, 0.001) && near(c2, 6.28 * r2, 0.001);
  if (!note && !cOk) note = (near(c1, 3.14 * r1, 0.001) || near(c2, 3.14 * r2, 0.001)) ? '원주를 반지름×3.14로 계산' : '원주 계산 실수';
  return { ok: r1 + r2 === 10 && cOk, show, note, key: [r1, r2].sort((x, y) => x - y).join('-') };
}
const NAME_RE = /원기둥|원뿔|(^|[\s,.!?])구(는|의|이|야|를|에|와|가|\s|[,.!?]|$)/;
export function checkR6a(a) {
  const t = (a.text || '').trim();
  const used = WORDS.filter(w => t.includes(w));
  const hasNum = /\d/.test(t);
  const notes = [];
  if (NAME_RE.test(t)) notes.push('입체도형 이름이 들어감');
  if (used.length < 3) notes.push(`보기 낱말 ${used.length}개`);
  if (!hasNum) notes.push('치수 없음');
  return { ok: notes.length === 0, show: t || '(빈칸)', note: notes.join(', '), words: used };
}
// ---------- 수식 하이로우 ----------
export const OPS = ['+', '−', '×', '÷'];
export function hiloEval(nums, ops) {
  if (nums.length !== 4 || ops.length !== 3) return null;
  let sum = [0, 1], sign = 1, cur = [nums[0], 1];
  for (let i = 0; i < 3; i++) {
    const o = ops[i], n = nums[i + 1];
    if (o === '×') cur = frac(cur[0] * n, cur[1]);
    else if (o === '÷') cur = frac(cur[0], cur[1] * n);
    else { sum = frac(sum[0] * cur[1] + sign * cur[0] * sum[1], sum[1] * cur[1]); if (sum[0] < 0) return [-1, 1]; sign = o === '+' ? 1 : -1; cur = [n, 1]; }
  }
  return frac(sum[0] * cur[1] + sign * cur[0] * sum[1], sum[1] * cur[1]); // 앞에서부터 더하고 빼는 중간에 0보다 작아지면 [-1,1]
}
export function hiloExprStr(nums, ops) { return nums.map((n, i) => i < 3 ? `${n} ${ops[i]} ` : n).join(''); }
function checkHilo(a, deal) {
  if (!deal) return { ok: false, note: '카드 없음' };
  const idx = (a.idx || []).map(Number);
  if (idx.length !== 4 || new Set(idx).size !== 4 || idx.some(i => !(i >= 0 && i < 4))) return { ok: false, show: '미완성', note: '숫자 카드 4장을 모두 쓰지 않음' };
  const ops = a.ops || [];
  if (ops.length !== 3 || new Set(ops).size !== 3 || ops.some(o => !OPS.includes(o))) return { ok: false, show: '미완성', note: '기호 카드 3장을 서로 다르게 쓰지 않음' };
  const nums = idx.map(i => deal[i]);
  const v = hiloEval(nums, ops);
  const side = a.side === 'low' ? '로우' : '하이';
  const claimed = mixedToFrac(a.val);
  const show = `${hiloExprStr(nums, ops)} = ${mixedStr(a.val)} (${side})`;
  if (v[0] < 0) return { ok: false, show, note: '계산 중간이나 결과가 0보다 작음' };
  if (!claimed || !fracEq(claimed, v)) return { ok: false, show, note: `계산 실수 (실제 값 ${fracStr(v)})`, val: v };
  return { ok: true, show, val: v, side: a.side === 'low' ? 'low' : 'high' };
}
export function dealHilo(pids) {
  const out = {};
  for (const p of pids) out[p] = [0, 0, 0, 0].map(() => 1 + Math.floor(Math.random() * 10));
  return out;
}
export function hiloMaxExtra(pieces) { return Math.max(0, Math.min(5, (pieces || 0) - 1)); }
// 정산: {res, carry, pot}
export function scoreHilo(answers, ctx) {
  const deals = ctx.deals || {}, bets = ctx.bets || {}, players = ctx.players || {};
  const res = {}; let pot = ctx.carry || 0;
  const info = {};
  for (const pid of Object.keys(players)) {
    if (!deals[pid]) { res[pid] = { pts: 0, ok: false, why: '관전' }; continue; }
    const b = bets[pid];
    const fold = b ? !!b.fold : false;
    const bet = Math.min(players[pid].pieces || 0, fold ? 1 : 1 + Math.min(hiloMaxExtra(players[pid].pieces), Number(b?.extra) || 0));
    pot += bet;
    const c = fold ? null : checkHilo(answers[pid] || {}, deals[pid]);
    info[pid] = { bet, fold, c, t: answers[pid]?.t || Infinity };
    res[pid] = { pts: -bet, ok: false, why: fold ? `포기 -${bet}` : (!answers[pid] ? `수식 미제출 -${bet}` : (c.ok ? '' : `${c.note} -${bet}`)) };
  }
  const contenders = Object.keys(info).filter(p => info[p].c?.ok);
  const sides = { high: contenders.filter(p => info[p].c.side === 'high'), low: contenders.filter(p => info[p].c.side === 'low') };
  const dist = (p, target) => Math.abs(info[p].c.val[0] / info[p].c.val[1] - target);
  const winners = {};
  for (const [side, target] of [['high', 20], ['low', 1]]) {
    const L = sides[side]; if (!L.length) continue;
    const best = Math.min(...L.map(p => dist(p, target)));
    winners[side] = L.filter(p => Math.abs(dist(p, target) - best) < 1e-9).sort((x, y) => info[x].t - info[y].t);
  }
  let carry = 0;
  const shares = {};
  if (winners.high && winners.low) { shares.high = Math.ceil(pot / 2); shares.low = Math.floor(pot / 2); }
  else if (winners.high) shares.high = pot;
  else if (winners.low) shares.low = pot;
  else carry = pot;
  for (const side of ['high', 'low']) {
    const W = winners[side]; if (!W) continue;
    const each = Math.floor(shares[side] / W.length); let rem = shares[side] - each * W.length;
    W.forEach((p, i) => {
      const got = each + (i < rem ? 1 : 0);
      res[p].pts += got; res[p].ok = true; res[p].win = side;
      res[p].why = `${side === 'high' ? '하이' : '로우'} 승리 +${got} (베팅 ${info[p].bet})`;
    });
  }
  for (const p of contenders) if (!res[p].ok) res[p].why = `${info[p].c.side === 'high' ? '하이' : '로우'} 패배 -${info[p].bet}`;
  return { res, carry, pot, winners };
}

// ---------- 채점 (정답 공개 때 교사 화면에서 실행) ----------
// answers: {pid: answer}, ctx: {players, assign, r6assign, r6descs}
// 결과: {pid: {pts, ok, why}}
export function score(step, answers, ctx) {
  const res = {};
  const pids = Object.keys(ctx.players || {});
  const chk = {};
  for (const pid of pids) chk[pid] = check(step, answers[pid], { assign: ctx.assign?.[pid] });
  const okBy = (pid) => answers[pid] && chk[pid].ok;
  const firstN = (n) => pids.filter(okBy).sort((x, y) => answers[x].t - answers[y].t).slice(0, n);
  const put = (pid, pts, why) => { res[pid] = { pts: (res[pid]?.pts || 0) + pts, ok: chk[pid].ok, why: [res[pid]?.why, why].filter(Boolean).join(', ') }; };
  for (const pid of pids) res[pid] = { pts: 0, ok: !!chk[pid].ok, why: answers[pid] ? (chk[pid].ok ? '' : (chk[pid].note || '오답')) : '미제출' };

  switch (step.kind) {
    case 'r1':
      if (step.id === 'r1m1') {
        const ok = pids.filter(okBy);
        const vals = [...new Set(ok.map(p => chk[p].metric.toFixed(6)))].sort((a, b) => a - b);
        for (const p of ok) {
          const m = chk[p].metric.toFixed(6);
          if (m === vals[0]) put(p, 2, '가장 가까움 +2'); else if (m === vals[1]) put(p, 1, '두 번째 +1');
        }
      } else uniqueAward(pids.filter(okBy), chk, 2, put);
      break;
    case 'r2':
      for (const p of pids.filter(okBy)) put(p, step.pts, `정답 +${step.pts}`);
      for (const p of firstN(1)) put(p, 1, '가장 먼저 +1');
      break;
    case 'r3':
      for (const p of pids.filter(okBy)) put(p, 1, '정답 +1');
      if (step.mission === 3) {
        const ok = pids.filter(okBy);
        if (ok.length) { const best = Math.min(...ok.map(p => chk[p].metric)); for (const p of ok) if (Math.abs(chk[p].metric - best) < 1e-12) put(p, 1, '가장 가까움 +1'); }
      } else for (const p of firstN(2)) put(p, 1, '먼저 맞힘 +1');
      break;
    case 'r4': {
      const arr = pids.filter(p => answers[p]?.arrivedAt).sort((x, y) => answers[x].arrivedAt - answers[y].arrivedAt);
      arr.forEach((p, i) => put(p, i === 0 ? 3 : i < 3 ? 2 : 1, `${i + 1}등 도착`));
      break;
    }
    case 'r5a':
      for (const p of pids.filter(okBy)) put(p, 1, '정답 +1');
      for (const p of firstN(3)) put(p, 1, '먼저 맞힘 +1');
      break;
    case 'r5b': uniqueAward(pids.filter(okBy), chk, 2, put); break;
    case 'r6b': {
      // ctx.r6b: {pid: [describerPid, describerPid]}, ctx.cards: {pid: cardIdx}
      const bonus = {}; const hit = {};
      for (const p of pids) {
        const targets = ctx.r6b?.[p] || []; const g = answers[p]?.g || [];
        let c = 0;
        targets.forEach((dp, i) => {
          if (g[i] != null && g[i] !== '' && Number(g[i]) === ctx.cards?.[dp]) { c++; bonus[dp] = (bonus[dp] || 0) + 1; }
        });
        hit[p] = c;
      }
      for (const p of pids) {
        res[p] = { pts: 0, ok: hit[p] > 0, why: answers[p] ? '' : '미제출' };
        if (hit[p]) put(p, hit[p], `맞힘 ${hit[p]}개 +${hit[p]}`);
        const b = Math.min(2, bonus[p] || 0);
        if (b) put(p, b, `내 설명을 ${bonus[p]}명이 맞힘 +${b}`);
        res[p].ok = hit[p] > 0;
      }
      break;
    }
    case 'revive':
      for (const p of pids.filter(okBy)) if ((ctx.players[p].pieces || 0) === 0) put(p, 2, '부활 +2');
      break;
    case 'hiloBuild': {
      const out = scoreHilo(answers, ctx);
      Object.assign(res, out.res); ctx.hiloOut = out;
      return res;
    }
  }
  for (const pid of pids) if (res[pid].ok && !res[pid].pts && !res[pid].why) res[pid].why = '정답 (점수 순위 밖)';
  return res;
}
function _unused() {}
function uniqueAward(okPids, chk, pts, put) {
  const cnt = {};
  for (const p of okPids) cnt[chk[p].key] = (cnt[chk[p].key] || 0) + 1;
  for (const p of okPids) {
    if (cnt[chk[p].key] === 1) put(p, pts, `독점 +${pts}`);
    else put(p, 0, `${cnt[chk[p].key]}명과 겹침 0`);
  }
}

// R5 카드 나누기: 넓이 1장 + 원주 1장
export function dealCircleCards(pids) {
  const out = {};
  const combos = [];
  for (let i = 0; i < 3; i++) for (let j = 3; j < 6; j++) combos.push([i, j]);
  const shuffled = combos.sort(() => Math.random() - 0.5);
  pids.forEach((p, i) => out[p] = shuffled[i % shuffled.length]);
  return out;
}
export function dealSolidCards(pids) {
  const order = [0, 1, 2, 3, 4, 5].sort(() => Math.random() - 0.5);
  const out = {};
  pids.forEach((p, i) => out[p] = order[i % 6]);
  return out;
}
// R6 2단계: 공개된 설명 중 자기 것이 아닌 2개
export function dealGuesses(pids, approved) {
  const out = {};
  const ds = approved.slice();
  pids.forEach((p) => {
    const others = ds.filter(d => d !== p);
    if (!others.length) { out[p] = []; return; }
    const idx = ds.indexOf(p);
    const start = idx >= 0 ? idx : Math.floor(Math.random() * ds.length);
    const pick = [];
    for (let k = 1; k <= ds.length && pick.length < 2; k++) {
      const d = ds[(start + k) % ds.length];
      if (d !== p && !pick.includes(d)) pick.push(d);
    }
    out[p] = pick;
  });
  return out;
}
