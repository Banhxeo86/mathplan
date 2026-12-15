// 매스 플랜 6-2 — 데블스 플랜 스타일 문항, 채점, 전략 로직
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
  r1: { no: 1, name: '블라인드 유일 입찰', unit: '1. 분수의 나눗셈', color: '#e0b04a' },
  r2: { no: 2, name: '삼투영도 블록 추리', unit: '2. 공간과 입체', color: '#5fa8e8' },
  r3: { no: 3, name: '소수 금고 털기', unit: '3. 소수의 나눗셈', color: '#8fd16b' },
  r4: { no: 4, name: '탐욕의 비례배분', unit: '4. 비례식과 비례배분', color: '#d98a5b' },
  r5: { no: 5, name: '원형 영토 땅따먹기', unit: '5. 원의 둘레와 넓이', color: '#c77de0' },
  r6: { no: 6, name: '전개도와 회전체', unit: '6. 원기둥, 원뿔, 구', color: '#5fd1c5' },
  fin: { no: 7, name: '최종 결전', unit: '수식 하이로우 (데블스 플랜 시즌1 변형)', color: '#e05555' }
};

// ---------- R1. 블라인드 가치 & 유일 입찰 경매 ----------
// 보상은 숨겨져 있으며, 분수 나눗셈 결과가 클수록 보상이 높음!
export const R1_AUCTIONS = {
  r1m1: {
    unit: 'km',
    askLabel: '1시간 동안 갈 수 있는 거리',
    cards: [
      { id: 'A', name: '자전거', desc: '2/3시간 동안 4/5 km', ans: [6, 5], reward: 4 },
      { id: 'B', name: '킥보드', desc: '3/4시간 동안 9/10 km', ans: [6, 5], reward: 4 },
      { id: 'C', name: '인라인', desc: '5/6시간 동안 1과 1/4 km', ans: [3, 2], reward: 7 },
      { id: 'D', name: '달리기', desc: '1/2시간 동안 7/10 km', ans: [7, 5], reward: 5 },
      { id: 'E', name: '걷기', desc: '4/5시간 동안 4/5 km', ans: [1, 1], reward: 2 }
    ]
  },
  r1m2: {
    unit: '만원',
    askLabel: '1 kg당 가격',
    cards: [
      { id: 'A', name: '루비', desc: '3/4 kg에 3과 3/4만 원', ans: [5, 1], reward: 5 },
      { id: 'B', name: '다이아', desc: '2/3 kg에 4만 원', ans: [6, 1], reward: 7 },
      { id: 'C', name: '에메랄드', desc: '5/6 kg에 3과 1/3만 원', ans: [4, 1], reward: 4 },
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
    front: [2, 2, 1],
    side: [2, 2, 1],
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

// ---------- R3. 소수 금고 털기 (3명 이상 몰리면 폭파!) ----------
export const R3_VAULTS = {
  r3m1: [
    { id: 'A', name: 'A금고 (기초)', reward: 4, q: '4.8 ÷ 0.6 의 값은?', unit: '', check: (a) => near(num(a.v1), 8), ansText: '8' },
    { id: 'B', name: 'B금고 (가성비)', reward: 7, q: '1.8 kg에 4500원, 2.4 kg에 5520원인 사과 중 1 kg당 더 싼 쪽의 1 kg 가격은?', unit: '원', check: (a) => near(num(a.v1), 2300), ansText: '2300원' },
    { id: 'C', name: 'C금고 (심화)', reward: 10, q: '9.24 ÷ 2.8 의 값은?', unit: '', check: (a) => near(num(a.v1), 3.3), ansText: '3.3' }
  ],
  r3m2: [
    { id: 'A', name: 'A금고 (기초)', reward: 4, two: true, q: '5.2 m 끈을 1.5 m씩 자를 때, 최대 도막 수와 남는 끈의 길이(m)는?', l1: '도막 수', l2: '남는 길이(m)', check: (a) => near(num(a.v1), 3) && near(num(a.v2), 0.7), ansText: '3도막, 0.7 m' },
    { id: 'B', name: 'B금고 (보통)', reward: 7, two: true, q: '8.3 L 주스를 2.5 L 병에 가득 담을 때, 병 수와 남는 주스(L)는?', l1: '병 수', l2: '남는 양(L)', check: (a) => near(num(a.v1), 3) && near(num(a.v2), 0.8), ansText: '3병, 0.8 L' },
    { id: 'C', name: 'C금고 (함정)', reward: 10, two: true, q: '10.7 kg 쌀을 1.8 kg씩 봉지에 담을 때, 봉지 수와 남는 쌀(kg)은?', l1: '봉지 수', l2: '남는 쌀(kg)', check: (a) => near(num(a.v1), 5) && near(num(a.v2), 1.7), ansText: '5봉지, 1.7 kg' }
  ]
};

// ---------- R4. 비례식과 탐욕의 비례배분 ----------
export const R4_PROPS = {
  r4m1: { eq: '0.6 : 1.5 = □ : 10', ans: 4, potPerPlayer: 3, limitPerPlayer: 3.5 },
  r4m2: { eq: '3/4 : 1/2 = 9 : □', ans: 6, potPerPlayer: 3, limitPerPlayer: 3.5 }
};

// ---------- R5. 원형 영토 땅따먹기 (5×5 격자판, 1칸 = 1 cm) ----------
export const R5_BOARDS = {
  r5m1: {
    grid: [
      [2, 0, 1, 0, 2],
      [0, 1, 2, 1, 0],
      [1, 2, 4, 2, 1],
      [0, 1, 2, 1, 0],
      [2, 0, 1, 0, 2]
    ],
    circles: [
      { id: 'S', name: '작은 원', clue: '원주 6.28 cm', r: 1 },
      { id: 'L', name: '큰 원', clue: '넓이 12.56 cm²', r: 2 }
    ]
  },
  r5m2: {
    grid: [
      [2, 1, 0, 1, 2],
      [1, -2, 3, -2, 1],
      [0, 3, 4, 3, 0],
      [1, -2, 3, -2, 1],
      [2, 1, 0, 1, 2]
    ],
    circles: [
      { id: 'S', name: '작은 원', clue: '넓이 3.14 cm²', r: 1 },
      { id: 'L', name: '큰 원', clue: '원주 12.56 cm', r: 2 }
    ]
  }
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
  { id: 4, label: '옆면 ㅁ', w: 15.7, h: 15, matchBase: -1, reward: 0 }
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
  { id: 'r1m1', round: 'r1', kind: 'r1auc', dur: 180, title: '1판. 블라인드 이동수단 경매',
    prompt: '보상은 숨겨져 있어요! 1시간당 거리를 계산해 높은 가치의 카드를 찾고, 남과 겹치지 않는 입찰가를 내세요.',
    rule: '계산 오답 시 입찰 피스 몰수! 같은 카드에 같은 입찰가는 서로 상쇄되며, 유일한 최고 입찰자만 [보상 - 입찰가]를 얻습니다.',
    key: '인라인(C) 1과 1/2 km/h (보상 7), 달리기(D) 1과 2/5 km/h (보상 5)', video: 'assets/video/r1.mp4' },
  { id: 'r1m2', round: 'r1', kind: 'r1auc', dur: 180, title: '2판. 블라인드 보석 가치 경매',
    prompt: '1 kg당 가격을 계산해 보석의 실제 가치를 파악하고, 눈치껏 유일 입찰을 성공시키세요.',
    rule: '중복 입찰가는 무효! 유일한 최고 입찰자만 낙찰! (계산 오답 시 입찰 피스 몰수)',
    key: '다이아(B) 6만 원/kg (보상 7), 루비(A) 5만 원/kg (보상 5)' },
  { id: 'r2p1', round: 'r2', kind: 'r2view', dur: 180, title: '문제 1. 삼투영도 추리 (기본)',
    prompt: '위·앞·옆에서 본 모양을 보고 쌓기나무의 최소·최대 개수를 구해 피스를 베팅하세요.',
    rule: '정답 시 [기본 +1 + 베팅], 노힌트 정답 시 [+1 추가], 오답 시 [-베팅]. 1피스로 3D 힌트 구매 가능.',
    key: '최소 8개, 최대 10개', video: 'assets/video/r2.mp4' },
  { id: 'r2p2', round: 'r2', kind: 'r2view', dur: 210, title: '문제 2. 삼투영도 추리 (심화)',
    prompt: '3층이 포함된 모양의 최소 개수와 최대 개수를 추론하고 베팅하세요.',
    rule: '정답 시 [기본 +1 + 베팅], 노힌트 정답 시 [+1 추가], 오답 시 [-베팅]. 1피스로 3D 힌트 구매 가능.',
    key: '최소 11개, 최대 15개' },
  { id: 'r3m1', round: 'r3', kind: 'r3vault', dur: 180, title: '1판. 소수 나눗셈 금고 털기',
    prompt: '세 금고 중 하나만 골라 비밀번호를 푸세요. 단, 3명 이상 같은 금고에 몰리면 경보로 폭파됩니다!',
    rule: '1명 독식(전체 보상), 2명 분배(절반씩), 3명 이상 폭파(0피스)! 틀리면 0피스.',
    key: 'A: 8 / B: 2300원 / C: 3.3', video: 'assets/video/r3.mp4' },
  { id: 'r3m2', round: 'r3', kind: 'r3vault', dur: 200, title: '2판. 몫과 남는 양 함정 금고',
    prompt: '소수 나눗셈의 몫과 남는 양을 구해 금고를 여세요. 3명 이상 몰리면 폭파됩니다!',
    rule: '1명 독식, 2명 절반 분배, 3명 이상 폭파(0피스)!',
    key: 'A: 3도막, 0.7m / B: 3병, 0.8L / C: 5봉지, 1.7kg' },
  { id: 'r4m1', round: 'r4', kind: 'r4greedy', dur: 180, title: '1판. 비례식 관문 & 지분 배분',
    prompt: '비례식을 풀고, 희망 지분(1~10)을 선택하세요. 합이 한도를 넘으면 폭발하지만 최소 숫자 제출자는 살아남습니다!',
    rule: '합 ≤ 한도면 비율대로 비례배분. 초과 시 최대 숫자 제출자 -2, 최소 숫자(1~2) 제출자 +2!',
    key: '□ = 4', video: 'assets/video/r4.mp4' },
  { id: 'r4m2', round: 'r4', kind: 'r4greedy', dur: 180, title: '2판. 분수 비례식 & 탐욕 배분',
    prompt: '분수 비례식을 풀고 눈치껏 지분(1~10)을 내세요. 배신과 협상의 시간입니다!',
    rule: '합 ≤ 한도면 비율대로 비례배분. 초과 시 최대 숫자 제출자 -2, 최소 숫자(1~2) 제출자 +2!',
    key: '□ = 6' },
  { id: 'r5m1', round: 'r5', kind: 'r5terr', dur: 200, title: '1판. 원형 영토 땅따먹기',
    prompt: '원주/넓이 단서로 반지름을 계산해 보드 위에 원을 설치하세요. 다른 친구의 원과 겹친 칸은 상쇄됩니다!',
    rule: '반지름 계산이 맞아야 설치 성공! 나만 단독으로 덮은 칸의 보물을 모두 획득합니다.',
    key: '원주 6.28 → r=1 cm / 넓이 12.56 → r=2 cm', video: 'assets/video/r5.mp4' },
  { id: 'r5m2', round: 'r5', kind: 'r5terr', dur: 220, title: '2판. 함정 보드 땅따먹기',
    prompt: '이번 보드에는 -2피스 함정이 숨어 있습니다! 반지름을 계산하고 함정을 피해 보물을 독점하세요.',
    rule: '겹친 칸은 상쇄! 단독으로 덮은 칸의 보물과 함정(-2)을 합산합니다.',
    key: '넓이 3.14 → r=1 cm / 원주 12.56 → r=2 cm' },
  { id: 'r6a', round: 'r6', kind: 'r6net', dur: 180, title: '1단계. 원기둥 전개도 조립',
    prompt: '밑면(원) 1개와 옆면(직사각형) 1개를 짝지어 원기둥을 완성하세요. (원주율 3.14)',
    rule: '혼자만 그 원기둥을 조립하면 보상 + 독점 보너스(+2)! 여럿이 만들면 N분의 1로 나눕니다.',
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
      case 'r5terr': return checkR5Terr(step, a);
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

export function coveredCells(r, c, radius) {
  const out = [];
  for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) {
    if ((i - r) ** 2 + (j - c) ** 2 <= radius ** 2) out.push(`${i},${j}`);
  }
  return out;
}
function checkR5Terr(step, a) {
  const bd = R5_BOARDS[step.id];
  const cir = bd.circles.find(x => x.id === a.circleId);
  if (!cir) return { ok: false, show: '원 미선택', note: '원 종류를 고르세요' };
  const rad = num(a.radius);
  const cr = Number(a.r), cc = Number(a.c);
  const validPos = Number.isInteger(cr) && Number.isInteger(cc) && cr >= 0 && cr < 5 && cc >= 0 && cc < 5;
  const show = `${cir.name}(r=${a.radius ?? '?'}) · 위치 (${cr + 1},${cc + 1})`;
  if (rad == null || !validPos) return { ok: false, show: '미완성', note: '반지름과 중심 칸을 모두 고르세요' };
  const ok = near(rad, cir.r);
  return { ok, show, note: ok ? '' : (near(rad, cir.r * 2) ? '지름이 아니라 반지름!' : `반지름 오답 (정답 ${cir.r} cm)`), cells: ok ? coveredCells(cr, cc, cir.r) : [] };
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

// ---------- 채점 ----------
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
    case 'r1auc': {
      // 유일 입찰: 같은 카드에서 중복되지 않은 입찰가 중 최고가 1명만 낙찰!
      const byCard = {};
      for (const p of pids) {
        if (!answers[p]) continue;
        const c = chk[p];
        const bet = Math.min(ctx.players[p].pieces || 0, c.bet || 0);
        if (!c.ok) {
          if (bet > 0) res[p] = { pts: -bet, ok: false, why: `${c.note} (입찰가 -${bet})` };
          continue;
        }
        (byCard[c.card.id] = byCard[c.card.id] || []).push({ pid: p, bet, reward: c.card.reward });
      }
      for (const list of Object.values(byCard)) {
        const cnt = {};
        list.forEach(x => { cnt[x.bet] = (cnt[x.bet] || 0) + 1; });
        const uniques = list.filter(x => cnt[x.bet] === 1).sort((a, b) => b.bet - a.bet);
        if (uniques.length) {
          const win = uniques[0];
          res[win.pid] = { pts: win.reward - win.bet, ok: true, why: `유일 입찰 낙찰! (보상 ${win.reward} − 입찰 ${win.bet})` };
          for (const x of list) {
            if (x.pid === win.pid) continue;
            res[x.pid] = { pts: 0, ok: true, why: cnt[x.bet] > 1 ? `입찰가(${x.bet}) 중복 상쇄 (반환)` : '차순위 유찰 (반환)' };
          }
        } else {
          for (const x of list) res[x.pid] = { pts: 0, ok: true, why: `입찰가(${x.bet}) 중복 상쇄 (유찰)` };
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
          const noHintBonus = c.hint ? 0 : 1;
          const net = 1 + bet + noHintBonus - hCost;
          res[p] = { pts: net, ok: true, why: `정답 +1${bet ? `, 베팅 +${bet}` : ''}${noHintBonus ? ', 노힌트 +1' : ', 힌트 -1'}` };
        } else {
          res[p] = { pts: -bet - hCost, ok: false, why: `${c.note}${bet ? `, 베팅 -${bet}` : ''}${hCost ? ', 힌트 -1' : ''}` };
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
        if (list.length >= 3) {
          for (const item of list) res[item.pid] = { pts: 0, ok: false, why: `${list.length}명 몰림! 경보 폭파 0` };
        } else {
          const share = Math.floor(list[0].reward / list.length);
          for (const item of list) res[item.pid] = { pts: share, ok: true, why: list.length === 1 ? `단독 성공! 독식 +${share}` : `2명 분배 +${share}` };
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
          const sh = chk[p].share;
          if (sh === maxShare) res[p] = { pts: -2, ok: false, why: `폭발! (합 ${sum}>${limit}) 최대 지분 -2` };
          else if (sh <= 2) res[p] = { pts: 2, ok: true, why: `폭발 생존! 최소 지분(${sh}) 안전 보너스 +2` };
          else res[p] = { pts: 0, ok: false, why: `폭발! (합 ${sum}>${limit}) 0` };
        }
      }
      break;
    }
    case 'r5terr': {
      const bd = R5_BOARDS[step.id];
      const cellOwners = {};
      for (const p of pids) {
        if (!answers[p] || !chk[p].ok) continue;
        for (const k of chk[p].cells) (cellOwners[k] = cellOwners[k] || []).push(p);
      }
      for (const p of pids) {
        if (!answers[p] || !chk[p].ok) continue;
        let pts = 0, solo = 0, clash = 0;
        for (const k of chk[p].cells) {
          if (cellOwners[k].length === 1) {
            const [r, c] = k.split(',').map(Number);
            pts += bd.grid[r][c]; solo++;
          } else clash++;
        }
        res[p] = { pts, ok: pts > 0, why: `단독 ${solo}칸${clash ? `, 겹침 상쇄 ${clash}칸` : ''} → ${pts >= 0 ? '+' : ''}${pts}` };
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
        if (list.length === 1) {
          const got = list[0].reward + 2;
          res[list[0].pid] = { pts: got, ok: true, why: `단독 조립! 독식 +${list[0].reward} + 보너스 +2` };
        } else {
          const share = Math.floor(list[0].reward / list.length);
          for (const item of list) res[item.pid] = { pts: share, ok: true, why: `${list.length}명 분배 +${share}` };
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
