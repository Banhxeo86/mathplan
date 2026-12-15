// 매스 플랜 6-2 — 데블스 플랜 스타일 문항, 채점, 오답 알림
// 근거: 6-2 수학 1~6단원 핵심 성취기준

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
const near = (a, b, eps = 1e-4) => a != null && Math.abs(a - b) < eps;

// 학생이 입력한 대분수 {w,n,d} → 분수
export function mixedToFrac(m) {
  if (!m) return null;
  const w = num(m.w) || 0, n = num(m.n), d = num(m.d);
  if (n == null && d == null) return (num(m.w) == null) ? null : [w, 1];
  if (!d || n == null) return null;
  return frac(w * d + n, d);
}
export function mixedStr(m) {
  if (!m) return '?';
  const w = m.w || '', n = m.n || '', d = m.d || '';
  if (!n && !d) return String(w || '?');
  return `${w && Number(w) !== 0 ? w + '과 ' : ''}${n}/${d}`;
}

// ---------- 라운드 정보 ----------
export const ROUNDS = {
  r1: { no: 1, name: '단위량 가치 경매', unit: '1. 분수의 나눗셈', color: '#e0b04a' },
  r2: { no: 2, name: '삼투영도 블록 추리', unit: '2. 공간과 입체', color: '#5fa8e8' },
  r3: { no: 3, name: '소수 금고 털기', unit: '3. 소수의 나눗셈', color: '#8fd16b' },
  r4: { no: 4, name: '탐욕의 비례배분', unit: '4. 비례식과 비례배분', color: '#d98a5b' },
  r5: { no: 5, name: '복합 도형 영토 경매', unit: '5. 원의 둘레와 넓이', color: '#c77de0' },
  r6: { no: 6, name: '전개도와 회전체', unit: '6. 원기둥, 원뿔, 구', color: '#5fd1c5' },
  fin: { no: 7, name: '최종 결전', unit: '수식 하이로우 (데블스 플랜 시즌1 변형)', color: '#e05555' }
};

// ---------- R1. 단위량 가치 경매 ----------
export const R1_AUCTIONS = {
  r1m1: {
    unit: 'km',
    askLabel: '1시간 동안 갈 수 있는 거리',
    cards: [
      { id: 'A', name: '자전거', desc: '2/3시간 동안 4/5 km', ans: [6, 5], reward: 3 },
      { id: 'B', name: '킥보드', desc: '3/4시간 동안 9/10 km', ans: [6, 5], reward: 3 },
      { id: 'C', name: '인라인', desc: '5/6시간 동안 1과 1/4 km', ans: [3, 2], reward: 6 },
      { id: 'D', name: '달리기', desc: '1/2시간 동안 7/10 km', ans: [7, 5], reward: 4 },
      { id: 'E', name: '걷기', desc: '4/5시간 동안 4/5 km', ans: [1, 1], reward: 2 }
    ]
  },
  r1m2: {
    unit: '만원',
    askLabel: '1 kg당 가격',
    cards: [
      { id: 'A', name: '루비', desc: '3/4 kg에 3과 3/4만 원', ans: [5, 1], reward: 4 },
      { id: 'B', name: '다이아', desc: '2/3 kg에 4만 원', ans: [6, 1], reward: 6 },
      { id: 'C', name: '에메랄드', desc: '5/6 kg에 3과 1/3만 원', ans: [4, 1], reward: 3 },
      { id: 'D', name: '사파이어', desc: '1과 1/2 kg에 4와 1/2만 원', ans: [3, 1], reward: 2 },
      { id: 'E', name: '자수정', desc: '4/5 kg에 2와 2/5만 원', ans: [3, 1], reward: 2 }
    ]
  }
};

// ---------- R2. 삼투영도 최소·최대 블록 추리 ----------
export function cubesFromGrid(grid) {
  const cubes = [];
  grid.forEach((row, r) => row.forEach((h, c) => { for (let z = 0; z < h; z++) cubes.push([c, r, z]); }));
  return cubes;
}
export const R2_PUZZLES = {
  r2p1: {
    top: [[1, 1, 0], [1, 1, 1], [0, 1, 0]],
    front: [2, 2, 1], // 왼쪽 열 → 오른쪽 열 최대 층수
    side: [2, 2, 1],  // 뒤쪽 행 → 앞쪽 행 최대 층수
    min: 8, max: 10,
    hintGrid: [[2, 1, 0], [1, 2, 1], [0, 1, 0]]
  },
  r2p2: {
    top: [[1, 0, 1], [1, 1, 1], [0, 1, 1]],
    front: [3, 2, 2],
    side: [2, 3, 2],
    min: 11, max: 15,
    hintGrid: [[1, 0, 2], [3, 1, 1], [0, 2, 1]]
  }
};

// ---------- R3. 소수 금고 털기 ----------
export const R3_VAULTS = {
  r3m1: [
    { id: 'A', name: 'A금고 (기초)', reward: 4, q: '4.8 ÷ 0.6 의 값은?', unit: '', check: (a) => near(num(a.v1), 8), ansText: '8' },
    { id: 'B', name: 'B금고 (가성비)', reward: 6, q: '1.8 kg에 4500원, 2.4 kg에 5520원인 사과 중 1 kg당 더 싼 쪽의 1 kg 가격은?', unit: '원', check: (a) => near(num(a.v1), 2300), ansText: '2300원' },
    { id: 'C', name: 'C금고 (심화)', reward: 9, q: '9.24 ÷ 2.8 의 값은?', unit: '', check: (a) => near(num(a.v1), 3.3), ansText: '3.3' }
  ],
  r3m2: [
    { id: 'A', name: 'A금고 (기초)', reward: 4, two: true, q: '5.2 m 끈을 1.5 m씩 자를 때, 최대 도막 수와 남는 끈의 길이(m)는?', l1: '도막 수', l2: '남는 길이(m)', check: (a) => near(num(a.v1), 3) && near(num(a.v2), 0.7), ansText: '3도막, 0.7 m' },
    { id: 'B', name: 'B금고 (보통)', reward: 6, two: true, q: '8.3 L 주스를 2.5 L 병에 가득 담을 때, 병 수와 남는 주스(L)는?', l1: '병 수', l2: '남는 양(L)', check: (a) => near(num(a.v1), 3) && near(num(a.v2), 0.8), ansText: '3병, 0.8 L' },
    { id: 'C', name: 'C금고 (함정)', reward: 9, two: true, q: '10.7 kg 쌀을 1.8 kg씩 봉지에 담을 때, 봉지 수와 남는 쌀(kg)은?', l1: '봉지 수', l2: '남는 쌀(kg)', check: (a) => near(num(a.v1), 5) && near(num(a.v2), 1.7), ansText: '5봉지, 1.7 kg' }
  ]
};

// ---------- R4. 비례식과 탐욕의 비례배분 ----------
export const R4_PROPS = {
  r4m1: { eq: '0.6 : 1.5 = □ : 10', ans: 4, potPerPlayer: 3, limitPerPlayer: 3.5 },
  r4m2: { eq: '3/4 : 1/2 = 9 : □', ans: 6, potPerPlayer: 3, limitPerPlayer: 3.5 }
};

// ---------- R5. 복합 도형 영토 경매 (원주율 3.14) ----------
export const R5_LANDS = {
  r5m1: [
    { id: 'A', name: '땅 A (원)', shape: 'circle', r: 6, desc: '반지름 6 cm인 원', area: 113.04, reward: 4 },
    { id: 'B', name: '땅 B (반원)', shape: 'semi', r: 8, desc: '반지름 8 cm인 반원', area: 100.48, reward: 3 },
    { id: 'C', name: '땅 C (도넛)', shape: 'donut', R: 10, r: 8, desc: '큰 반지름 10 cm, 작은 반지름 8 cm인 도넛', area: 113.04, reward: 4 },
    { id: 'D', name: '땅 D (지름 원)', shape: 'diam', d: 14, desc: '지름 14 cm인 원', area: 153.86, reward: 6 }
  ],
  r5m2: [
    { id: 'A', name: '땅 A (정사각형 속 원)', shape: 'sqcircle', s: 10, desc: '한 변 10 cm 정사각형 안의 가장 큰 원', area: 78.5, reward: 3 },
    { id: 'B', name: '땅 B (사분원)', shape: 'quarter', r: 10, desc: '반지름 10 cm인 원의 1/4', area: 78.5, reward: 3 },
    { id: 'C', name: '땅 C (쌍둥이)', shape: 'combo', r1: 6, r2: 4, desc: '반지름 6 cm 반원 + 반지름 4 cm 원', area: 106.76, reward: 4 },
    { id: 'D', name: '땅 D (도넛)', shape: 'donut', R: 9, r: 6, desc: '큰 반지름 9 cm, 작은 반지름 6 cm인 도넛', area: 141.3, reward: 6 }
  ]
};

// ---------- R6. 전개도와 회전체 (원주율 3.14) ----------
export const R6_BASES = [
  { id: 0, label: '밑면 ①', desc: '반지름 3 cm', circ: 18.84, r: 3 },
  { id: 1, label: '밑면 ②', desc: '지름 8 cm', circ: 25.12, r: 4 },
  { id: 2, label: '밑면 ③', desc: '반지름 5 cm', circ: 31.4, r: 5 },
  { id: 3, label: '밑면 ④', desc: '지름 4 cm', circ: 12.56, r: 2 }
];
export const R6_SIDES = [
  { id: 0, label: '옆면 ㄱ', w: 12.56, h: 6, matchBase: 3, reward: 4 },
  { id: 1, label: '옆면 ㄴ', w: 18.84, h: 8, matchBase: 0, reward: 5 },
  { id: 2, label: '옆면 ㄷ', w: 25.12, h: 10, matchBase: 1, reward: 7 },
  { id: 3, label: '옆면 ㄹ', w: 31.4, h: 12, matchBase: 2, reward: 9 },
  { id: 4, label: '옆면 ㅁ', w: 15.7, h: 15, matchBase: -1, reward: 0 } // 불량품
];
export const R6_ROT = {
  solid: '원뿔',
  diam: 8,
  height: 7,
  desc: '밑변 4 cm, 높이 7 cm인 직각삼각형을 높이(7 cm) 변을 축으로 1회전'
};

// ---------- 단계 목록 ----------
export const STEPS = [
  { id: 'lobby', kind: 'lobby', title: '입장 대기' },
  { id: 'intro', kind: 'intro', title: '오프닝', video: 'assets/video/opening.mp4', guide: 'assets/video/guide.mp4' },
  { id: 'r1m1', round: 'r1', kind: 'r1auc', dur: 180, title: '1판. 가장 빠른 이동수단 경매',
    prompt: '분수의 나눗셈으로 1시간 동안 가는 거리를 계산해, 가장 가치 있는 카드에 피스를 입찰하세요.',
    rule: '계산을 틀리면 입찰 피스 몰수! 카드별 최고 입찰자가 [보상 - 입찰가]를 가져갑니다. (유찰 시 반환)',
    key: '인라인(C) 1과 1/2 km/h (보상 6), 달리기(D) 1과 2/5 km/h (보상 4)', video: 'assets/video/r1.mp4' },
  { id: 'r1m2', round: 'r1', kind: 'r1auc', dur: 180, title: '2판. 1 kg당 최고가 보석 경매',
    prompt: '1 kg당 가격(만원)을 정확히 계산해, 가장 비싼 보석 카드를 낙찰받으세요.',
    rule: '계산이 맞은 유효 입찰 중 카드별 최고 입찰자만 낙찰! (보상 - 입찰가)',
    key: '다이아(B) 6만 원/kg (보상 6), 루비(A) 5만 원/kg (보상 4)' },
  { id: 'r2p1', round: 'r2', kind: 'r2view', dur: 180, title: '문제 1. 삼투영도 추리 (기본)',
    prompt: '위·앞·옆에서 본 모양을 보고 필요한 쌓기나무의 최소 개수와 최대 개수를 구해 피스를 베팅하세요.',
    rule: '정답 시 [기본 +1 + 베팅×1], 오답 시 [-베팅]. 1피스로 3D 힌트 구매 가능.',
    key: '최소 8개, 최대 10개', video: 'assets/video/r2.mp4' },
  { id: 'r2p2', round: 'r2', kind: 'r2view', dur: 210, title: '문제 2. 삼투영도 추리 (심화)',
    prompt: '3층이 포함된 모양의 최소 개수와 최대 개수를 추론하고 베팅하세요.',
    rule: '정답 시 [기본 +1 + 베팅×1], 오답 시 [-베팅]. 1피스로 3D 힌트 구매 가능.',
    key: '최소 11개, 최대 15개' },
  { id: 'r3m1', round: 'r3', kind: 'r3vault', dur: 180, title: '1판. 소수 나눗셈 금고 털기',
    prompt: '세 금고 중 하나만 골라 비밀번호를 푸세요. 같은 금고에 몰리면 피스를 나눠 가집니다!',
    rule: '금고별 정답자끼리 보상 N분의 1 분배 (혼자 맞히면 독식, 틀리면 0)',
    key: 'A: 8 / B: 2300원 / C: 3.3', video: 'assets/video/r3.mp4' },
  { id: 'r3m2', round: 'r3', kind: 'r3vault', dur: 200, title: '2판. 몫과 남는 양 함정 금고',
    prompt: '소수의 나눗셈에서 몫과 남는 양의 소수점 위치를 정확히 구해 금고를 여세요.',
    rule: '금고별 정답자끼리 보상 N분의 1 분배 (혼자 맞히면 독식, 틀리면 0)',
    key: 'A: 3도막, 0.7m / B: 3병, 0.8L / C: 5봉지, 1.7kg' },
  { id: 'r4m1', round: 'r4', kind: 'r4greedy', dur: 180, title: '1판. 비례식 관문 & 지분 배분',
    prompt: '비례식을 풀고, 공동 상금을 나눌 희망 지분(1~10)을 내세요. 전체 합이 한도를 넘으면 폭발합니다!',
    rule: '비례식 정답자만 참가. 합 ≤ (인원×3.5)이면 비율대로 비례배분, 초과 시 0피스 (최대 숫자 제출자 -2)',
    key: '□ = 4', video: 'assets/video/r4.mp4' },
  { id: 'r4m2', round: 'r4', kind: 'r4greedy', dur: 180, title: '2판. 분수 비례식 & 탐욕 배분',
    prompt: '분수 비례식을 풀고, 눈치껏 지분(1~10)을 선택해 비례배분을 받으세요.',
    rule: '비례식 정답자만 참가. 합 ≤ (인원×3.5)이면 비율대로 비례배분, 초과 시 0피스 (최대 숫자 제출자 -2)',
    key: '□ = 6' },
  { id: 'r5m1', round: 'r5', kind: 'r5land', dur: 210, title: '1판. 원과 도넛 영토 경매',
    prompt: '네 영토 중 하나를 골라 실제 넓이(원주율 3.14)를 계산하고 피스를 입찰하세요.',
    rule: '계산이 맞아야 유효 입찰! (틀리면 입찰가 몰수) 땅별 최고 입찰자가 [보상 - 입찰가] 획득.',
    key: 'A: 113.04 / B: 100.48 / C: 113.04 / D: 153.86 cm²', video: 'assets/video/r5.mp4' },
  { id: 'r5m2', round: 'r5', kind: 'r5land', dur: 240, title: '2판. 복합 도형 영토 경매',
    prompt: '정사각형 속 원, 사분원, 도넛의 실제 넓이를 구해 가장 알짜배기 땅을 낙찰받으세요.',
    rule: '계산이 맞아야 유효 입찰! (틀리면 입찰가 몰수) 땅별 최고 입찰자가 [보상 - 입찰가] 획득.',
    key: 'A: 78.5 / B: 78.5 / C: 106.76 / D: 141.3 cm²' },
  { id: 'r6a', round: 'r6', kind: 'r6net', dur: 180, title: '1단계. 원기둥 전개도 조립',
    prompt: '밑면(원) 1개와 옆면(직사각형) 1개를 짝지어 원기둥을 완성하세요. (원주율 3.14)',
    rule: '밑면의 원주와 옆면 가로가 같아야 완성! 같은 원기둥을 만든 사람끼리 보상을 나눠 가집니다.',
    key: '①-ㄴ(18.84), ②-ㄷ(25.12), ③-ㄹ(31.4), ④-ㄱ(12.56), ㅁ은 불량품', video: 'assets/video/r6.mp4' },
  { id: 'r6b', round: 'r6', kind: 'r6rot', dur: 150, title: '2단계. 회전체 치수 베팅',
    prompt: '평면도형을 회전축 중심으로 1회전 했을 때 생기는 입체도형과 지름, 높이를 맞히고 베팅하세요.',
    rule: '모두 맞히면 [기본 +1 + 베팅×1], 하나라도 틀리면 [-베팅]',
    key: '원뿔, 밑면의 지름 8 cm, 높이 7 cm' },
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
export const stepById = Object.fromEntries(STEPS.map(s => [s.id, s]));
export const GAME_STEPS = STEPS.filter(s => !['lobby', 'intro', 'end'].includes(s.kind));

// ---------- 답 검사 (한 학생) ----------
export function check(step, a, ctx = {}) {
  if (!a) return { ok: false, note: '미제출' };
  try {
    switch (step.kind) {
      case 'r1auc': return checkR1Auc(step, a);
      case 'r2view': return checkR2View(step, a);
      case 'r3vault': return checkR3Vault(step, a);
      case 'r4greedy': return checkR4Greedy(step, a);
      case 'r5land': return checkR5Land(step, a);
      case 'r6net': return checkR6Net(a);
      case 'r6rot': return checkR6Rot(a);
      case 'revive': {
        const q = num(a.q), r = num(a.r);
        const ok = q === 3 && near(r, 0.7);
        return { ok, show: `몫 ${a.q ?? ''}, 남는 수 ${a.r ?? ''}`, note: ok ? '' : (near(r, 7) ? '남는 수의 소수점 위치' : '') };
      }
      case 'hiloBet': return { ok: true, show: a.fold ? '포기 (참가비 1)' : `베팅 ${1 + (Number(a.extra) || 0)}피스` };
      case 'hiloBuild': return checkHilo(a, ctx.deal);
    }
  } catch (e) { return { ok: false, note: '검사 오류' }; }
  return { ok: false };
}

function checkR1Auc(step, a) {
  const cfg = R1_AUCTIONS[step.id];
  const card = cfg.cards.find(c => c.id === a.cardId);
  if (!card) return { ok: false, show: '카드 미선택', note: '카드를 고르세요' };
  const bet = Math.max(0, Math.min(3, Number(a.bet) || 0));
  const val = mixedToFrac(a.ans);
  const show = `${card.id}(${card.name}) · ${mixedStr(a.ans)} ${cfg.unit} · 입찰 ${bet}피스`;
  if (!val) return { ok: false, show, note: '단위량 계산을 입력하지 않음', bet };
  const ok = fracEq(val, card.ans);
  return { ok, show, note: ok ? '' : `계산 실수 (정답 ${fracStr(card.ans)})`, bet, card };
}

function checkR2View(step, a) {
  const pz = R2_PUZZLES[step.id];
  const mn = num(a.min), mx = num(a.max);
  const bet = Math.max(0, Math.min(2, Number(a.bet) || 0));
  const hint = !!a.hint;
  const show = `최소 ${a.min ?? '?'}개, 최대 ${a.max ?? '?'}개 · 베팅 ${bet}${hint ? ' (힌트 사용)' : ''}`;
  if (mn == null || mx == null) return { ok: false, show, note: '최소·최대 개수를 모두 입력하세요', bet, hint };
  const ok = mn === pz.min && mx === pz.max;
  return { ok, show, note: ok ? '' : `정답은 최소 ${pz.min}, 최대 ${pz.max}`, bet, hint };
}

function checkR3Vault(step, a) {
  const vs = R3_VAULTS[step.id];
  const v = vs.find(x => x.id === a.vaultId);
  if (!v) return { ok: false, show: '금고 미선택', note: '금고를 고르세요' };
  const ok = v.check(a);
  const ansStr = v.two ? `${a.v1 ?? '?'}, ${a.v2 ?? '?'}` : `${a.v1 ?? '?'}${v.unit}`;
  return { ok, show: `${v.id}금고 · 답: ${ansStr}`, note: ok ? '' : `오답 (정답 ${v.ansText})`, vault: v };
}

function checkR4Greedy(step, a) {
  const pr = R4_PROPS[step.id];
  const x = num(a.eqAns);
  const share = Math.max(1, Math.min(10, Number(a.share) || 1));
  const ok = near(x, pr.ans);
  const show = `□=${a.eqAns ?? '?'} · 희망 지분 ${share}`;
  return { ok, show, note: ok ? '' : `비례식 오답 (정답 ${pr.ans})`, share };
}

function checkR5Land(step, a) {
  const land = R5_LANDS[step.id].find(l => l.id === a.landId);
  if (!land) return { ok: false, show: '영토 미선택', note: '영토를 고르세요' };
  const bet = Math.max(0, Math.min(3, Number(a.bet) || 0));
  const area = num(a.area);
  const show = `${land.name} · 넓이 ${a.area ?? '?'} cm² · 입찰 ${bet}피스`;
  if (area == null) return { ok: false, show, note: '넓이를 입력하지 않음', bet };
  const ok = near(area, land.area, 0.05);
  return { ok, show, note: ok ? '' : `넓이 오답 (정답 ${land.area} cm²)`, bet, land };
}

function checkR6Net(a) {
  const b = R6_BASES.find(x => x.id === Number(a.baseId));
  const s = R6_SIDES.find(x => x.id === Number(a.sideId));
  if (!b || !s) return { ok: false, show: '짝 미선택', note: '밑면과 옆면을 모두 고르세요' };
  const ok = s.matchBase === b.id;
  const show = `${b.label} + ${s.label}`;
  return { ok, show, note: ok ? '' : (s.matchBase < 0 ? '불량품 옆면 선택' : `원주 불일치 (밑면 ${b.circ} ≠ 옆면 ${s.w})`), side: s };
}

function checkR6Rot(a) {
  const bet = Math.max(0, Math.min(3, Number(a.bet) || 0));
  const d = num(a.diam), h = num(a.height);
  const show = `${a.solid || '?'} · 지름 ${a.diam ?? '?'} cm, 높이 ${a.height ?? '?'} cm · 베팅 ${bet}`;
  if (!a.solid || d == null || h == null) return { ok: false, show, note: '도형과 치수를 모두 입력하세요', bet };
  const ok = a.solid === R6_ROT.solid && near(d, R6_ROT.diam) && near(h, R6_ROT.height);
  let note = '';
  if (!ok) {
    if (a.solid !== R6_ROT.solid) note = '입체도형 종류 확인';
    else if (near(d, R6_ROT.diam / 2)) note = '반지름이 아니라 지름을 써야 해요';
    else note = `정답: ${R6_ROT.solid}, 지름 ${R6_ROT.diam}, 높이 ${R6_ROT.height}`;
  }
  return { ok, show, note, bet };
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
  return frac(sum[0] * cur[1] + sign * cur[0] * sum[1], sum[1] * cur[1]);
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
export function score(step, answers, ctx) {
  const res = {};
  const pids = Object.keys(ctx.players || {});
  const chk = {};
  for (const pid of pids) chk[pid] = check(step, answers[pid], {});
  const put = (pid, pts, why, okOverride) => {
    const ok = okOverride !== undefined ? okOverride : chk[pid].ok;
    res[pid] = { pts: (res[pid]?.pts || 0) + pts, ok, why: [res[pid]?.why, why].filter(Boolean).join(', ') };
  };
  for (const pid of pids) res[pid] = { pts: 0, ok: !!chk[pid].ok, why: answers[pid] ? (chk[pid].ok ? '' : (chk[pid].note || '오답')) : '미제출' };

  switch (step.kind) {
    case 'r1auc':
    case 'r5land': {
      // 유효 입찰(계산 정답) 중 타겟별 최고 입찰자(동점 시 빠른 제출)만 낙찰!
      const isR1 = step.kind === 'r1auc';
      const byTarget = {};
      for (const p of pids) {
        if (!answers[p]) continue;
        const c = chk[p];
        const bet = Math.min(ctx.players[p].pieces || 0, c.bet || 0);
        if (!c.ok) {
          if (bet > 0) res[p] = { pts: -bet, ok: false, why: `${c.note} (입찰가 -${bet})` };
          continue;
        }
        const key = isR1 ? c.card.id : c.land.id;
        (byTarget[key] = byTarget[key] || []).push({ pid: p, bet, t: answers[p].t || Infinity, reward: isR1 ? c.card.reward : c.land.reward });
      }
      for (const list of Object.values(byTarget)) {
        list.sort((a, b) => b.bet - a.bet || a.t - b.t);
        const win = list[0];
        const net = win.reward - win.bet;
        res[win.pid] = { pts: net, ok: true, why: `낙찰! (보상 ${win.reward} − 입찰 ${win.bet})` };
        for (let i = 1; i < list.length; i++) {
          res[list[i].pid] = { pts: 0, ok: true, why: '유찰 (입찰 피스 반환)' };
        }
      }
      break;
    }
    case 'r2view': {
      for (const p of pids) {
        if (!answers[p]) continue;
        const c = chk[p];
        const bet = Math.min(ctx.players[p].pieces || 0, c.bet || 0);
        const hCost = c.hint ? 1 : 0;
        if (c.ok) {
          const net = 1 + bet - hCost;
          res[p] = { pts: net, ok: true, why: `정답 +1${bet ? `, 베팅 +${bet}` : ''}${hCost ? ', 힌트 -1' : ''}` };
        } else {
          const net = -bet - hCost;
          res[p] = { pts: net, ok: false, why: `${c.note}${bet ? `, 베팅 -${bet}` : ''}${hCost ? ', 힌트 -1' : ''}` };
        }
      }
      break;
    }
    case 'r3vault': {
      const byV = {};
      for (const p of pids) {
        if (answers[p] && chk[p].ok) {
          const v = chk[p].vault;
          (byV[v.id] = byV[v.id] || []).push({ pid: p, reward: v.reward });
        }
      }
      for (const list of Object.values(byV)) {
        const share = Math.floor(list[0].reward / list.length);
        for (const item of list) {
          res[item.pid] = { pts: share, ok: true, why: list.length === 1 ? `단독 성공! 독식 +${share}` : `${list.length}명 분배 +${share}` };
        }
      }
      break;
    }
    case 'r4greedy': {
      const pr = R4_PROPS[step.id];
      const n = pids.length || 1;
      const limit = Math.floor(n * pr.limitPerPlayer);
      const pot = n * pr.potPerPlayer;
      const valid = pids.filter(p => answers[p] && chk[p].ok);
      const sum = valid.reduce((s, p) => s + chk[p].share, 0);
      if (valid.length === 0) break;
      if (sum <= limit) {
        for (const p of valid) {
          const got = Math.round(pot * (chk[p].share / sum));
          res[p] = { pts: got, ok: true, why: `분배 성공 (합 ${sum}/${limit}, ${chk[p].share}/${sum} → +${got})` };
        }
      } else {
        const maxShare = Math.max(...valid.map(p => chk[p].share));
        for (const p of valid) {
          if (chk[p].share === maxShare) res[p] = { pts: -2, ok: false, why: `한도 초과 폭발! (합 ${sum}>${limit}) 최대 지분 -2` };
          else res[p] = { pts: 0, ok: false, why: `한도 초과 폭발! (합 ${sum}>${limit}) 0` };
        }
      }
      break;
    }
    case 'r6net': {
      const bySide = {};
      for (const p of pids) {
        if (answers[p] && chk[p].ok) {
          const s = chk[p].side;
          (bySide[s.id] = bySide[s.id] || []).push({ pid: p, reward: s.reward });
        }
      }
      for (const list of Object.values(bySide)) {
        const share = Math.floor(list[0].reward / list.length);
        for (const item of list) {
          res[item.pid] = { pts: share, ok: true, why: list.length === 1 ? `단독 조립! 독식 +${share}` : `${list.length}명 분배 +${share}` };
        }
      }
      break;
    }
    case 'r6rot': {
      for (const p of pids) {
        if (!answers[p]) continue;
        const c = chk[p];
        const bet = Math.min(ctx.players[p].pieces || 0, c.bet || 0);
        if (c.ok) res[p] = { pts: 1 + bet, ok: true, why: `정답 +1${bet ? `, 베팅 +${bet}` : ''}` };
        else res[p] = { pts: -bet, ok: false, why: `${c.note}${bet ? `, 베팅 -${bet}` : ''}` };
      }
      break;
    }
    case 'revive':
      for (const p of pids) if (answers[p] && chk[p].ok && (ctx.players[p].pieces || 0) === 0) put(p, 2, '부활 +2');
      break;
    case 'hiloBuild': {
      const out = scoreHilo(answers, ctx);
      Object.assign(res, out.res); ctx.hiloOut = out;
      return res;
    }
  }
  return res;
}
