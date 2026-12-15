// Firebase 설정
// Firebase 콘솔 > 프로젝트 설정 > 내 앱(웹)에서 복사한 값을 아래에 붙여 넣으세요.
// apiKey가 비어 있으면 '데모 모드'로 동작합니다(한 컴퓨터의 여러 탭끼리만 연결).
export const firebaseConfig = {
  apiKey: "AIzaSyDorAuPKogKWFui1KIKDZCyLnWESjg8-MM",
  authDomain: "mathplan-6-2.firebaseapp.com",
  databaseURL: "https://mathplan-6-2-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "mathplan-6-2",
  storageBucket: "mathplan-6-2.firebasestorage.app",
  messagingSenderId: "580503011726",
  appId: "1:580503011726:web:4da33a0a64b009996e24df"
};

// 기본 설정 (교사 대시보드의 설정에서 바꿀 수 있음)
export const DEFAULTS = {
  players: 8,      // 참가 인원
  startPieces: 5,  // 시작 피스
  title: "매스 플랜 6-2"
};
