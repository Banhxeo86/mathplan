// 실시간 데이터 연결층
// Firebase 설정이 있으면 Firebase Realtime Database, 없으면 데모 모드(같은 컴퓨터의 탭끼리 연결)
import { firebaseConfig } from './config.js';

const FB_VER = '10.12.2';
export const isDemo = !firebaseConfig.apiKey;

function clone(v) { return v === undefined ? null : JSON.parse(JSON.stringify(v)); }
function parts(p) { return p.split('/').filter(Boolean); }
function getAt(tree, path) {
  let cur = tree;
  for (const k of parts(path)) { if (cur == null || typeof cur !== 'object') return null; cur = cur[k]; }
  return cur === undefined ? null : cur;
}
function setAt(tree, path, val) {
  const ks = parts(path);
  if (!ks.length) return (val && typeof val === 'object') ? val : {};
  let cur = tree;
  for (let i = 0; i < ks.length - 1; i++) {
    if (cur[ks[i]] == null || typeof cur[ks[i]] !== 'object') cur[ks[i]] = {};
    cur = cur[ks[i]];
  }
  const last = ks[ks.length - 1];
  if (val === null || val === undefined) delete cur[last]; else cur[last] = clone(val);
  return tree;
}

// ---------- 데모 모드 ----------
function makeDemo() {
  const KEY = 'mathplan-demo-db';
  const ch = new BroadcastChannel('mathplan-demo');
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } };
  let tree = load();
  const subs = new Set();
  const notify = () => {
    for (const s of subs) {
      const v = getAt(tree, s.path); const j = JSON.stringify(v);
      if (j !== s.last) { s.last = j; s.cb(clone(v)); }
    }
  };
  const write = (ops) => {
    let t = load();
    for (const [p, v] of ops) t = setAt(t, p, v);
    localStorage.setItem(KEY, JSON.stringify(t));
    tree = t; notify(); ch.postMessage('changed');
  };
  ch.onmessage = () => { tree = load(); notify(); };
  window.addEventListener('storage', (e) => { if (e.key === KEY) { tree = load(); notify(); } });
  return {
    mode: 'demo',
    on(path, cb) { const s = { path, cb, last: undefined }; subs.add(s); const v = getAt(tree, path); s.last = JSON.stringify(v); cb(clone(v)); return () => subs.delete(s); },
    async get(path) { tree = load(); return clone(getAt(tree, path)); },
    async set(path, v) { write([[path, v]]); },
    async update(obj) { write(Object.entries(obj)); },
    async remove(path) { write([[path, null]]); },
    now() { return Date.now(); },
    async wipeAll() { localStorage.removeItem(KEY); tree = {}; notify(); ch.postMessage('changed'); }
  };
}

// ---------- Firebase ----------
async function makeFirebase() {
  const appMod = await import(`https://www.gstatic.com/firebasejs/${FB_VER}/firebase-app.js`);
  const dbMod = await import(`https://www.gstatic.com/firebasejs/${FB_VER}/firebase-database.js`);
  const app = appMod.initializeApp(firebaseConfig);
  const db = dbMod.getDatabase(app);
  let offset = 0;
  dbMod.onValue(dbMod.ref(db, '.info/serverTimeOffset'), (s) => { offset = s.val() || 0; });
  return {
    mode: 'firebase',
    on(path, cb) { return dbMod.onValue(dbMod.ref(db, path), (s) => cb(s.val())); },
    async get(path) { const s = await dbMod.get(dbMod.ref(db, path)); return s.val(); },
    async set(path, v) { return dbMod.set(dbMod.ref(db, path), v); },
    async update(obj) { return dbMod.update(dbMod.ref(db), obj); },
    async remove(path) { return dbMod.remove(dbMod.ref(db, path)); },
    now() { return Date.now() + offset; },
    onDisconnectSet(path, v) { dbMod.onDisconnect(dbMod.ref(db, path)).set(v); },
    async wipeAll() {}
  };
}

let _db = null;
export async function getDB() {
  if (_db) return _db;
  _db = isDemo ? makeDemo() : await makeFirebase();
  return _db;
}
