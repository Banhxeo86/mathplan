// R2 쌓기나무 3D 보기 (손가락으로 돌리기, 눌러서 색칠)
import * as THREE from './vendor/three.module.js';
import { OrbitControls } from './vendor/OrbitControls.js';
import { cubesFromGrid } from './content.js';

const COLORS = [0xe8dcc2, 0x8e44ad, 0xf57c00]; // 기본, 보라, 주황

export function cubeView(container, grid, opts = {}) {
  const cubes = cubesFromGrid(grid);
  const colors = opts.colors ? opts.colors.slice() : cubes.map(() => 0);
  const W = () => container.clientWidth || 400, H = () => container.clientHeight || 300;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(W(), H());
  container.append(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, W() / H(), 0.1, 100);
  scene.add(new THREE.AmbientLight(0xffffff, 0.75));
  const dl = new THREE.DirectionalLight(0xffffff, 1.4); dl.position.set(5, 10, 7); scene.add(dl);
  const dl2 = new THREE.DirectionalLight(0xffffff, 0.4); dl2.position.set(-6, 4, -5); scene.add(dl2);

  const cols = Math.max(...grid.map(r => r.length)), rows = grid.length;
  const cx = (cols - 1) / 2, cz = (rows - 1) / 2;
  const geo = new THREE.BoxGeometry(0.96, 0.96, 0.96);
  const edges = new THREE.EdgesGeometry(geo);
  const meshes = cubes.map(([c, r, z], i) => {
    const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: COLORS[colors[i]] }));
    m.position.set(c - cx, z + 0.5, r - cz);
    m.add(new THREE.LineSegments(edges, new THREE.LineBasicMaterial({ color: 0x3b2f22 })));
    m.userData.i = i; scene.add(m); return m;
  });
  // 바닥 판과 '앞' 표시
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(cols + 1.2, rows + 1.2), new THREE.MeshLambertMaterial({ color: 0x2a2530, transparent: true, opacity: 0.6 }));
  floor.rotation.x = -Math.PI / 2; scene.add(floor);
  const lbl = makeLabel('앞'); lbl.position.set(0, 0.02, rows / 2 + 0.9); scene.add(lbl);

  const maxZ = Math.max(...cubes.map(c => c[2])) + 1;
  const size = Math.max(cols, rows, maxZ, 3);
  const dir = new THREE.Vector3(0.6, 0.75, 1).normalize();
  camera.position.copy(dir.multiplyScalar(size * 2.3)).add(new THREE.Vector3(0, maxZ / 2, 0));
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, maxZ / 2, 0); controls.enablePan = false; controls.enableDamping = true;
  controls.minDistance = 3; controls.maxDistance = 20;
  controls.autoRotate = !!opts.autoRotate; controls.autoRotateSpeed = 1.2;

  // 눌러서 색칠 (드래그와 구분)
  const ray = new THREE.Raycaster(), p = new THREE.Vector2();
  let down = null;
  renderer.domElement.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
  renderer.domElement.addEventListener('pointerup', e => {
    if (!opts.interactive || !down) return;
    if (Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 8) return;
    const rect = renderer.domElement.getBoundingClientRect();
    p.x = ((e.clientX - rect.left) / rect.width) * 2 - 1; p.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    ray.setFromCamera(p, camera);
    const hit = ray.intersectObjects(meshes, false)[0];
    if (!hit) return;
    const i = hit.object.userData.i;
    colors[i] = opts.paint ? (colors[i] === opts.paint() ? 0 : opts.paint()) : (colors[i] + 1) % 3;
    hit.object.material.color.setHex(COLORS[colors[i]]);
    opts.onChange && opts.onChange(colors.slice());
  });
  let alive = true;
  const resize = () => { renderer.setSize(W(), H()); camera.aspect = W() / H(); camera.updateProjectionMatrix(); };
  const ro = new ResizeObserver(resize); ro.observe(container);
  (function loop() { if (!alive) return; controls.update(); renderer.render(scene, camera); requestAnimationFrame(loop); })();
  return {
    get colors() { return colors.slice(); },
    setColors(cs) { cs.forEach((c, i) => { colors[i] = c; meshes[i].material.color.setHex(COLORS[c]); }); },
    reset() { this.setColors(cubes.map(() => 0)); opts.onChange && opts.onChange(colors.slice()); },
    dispose() { alive = false; ro.disconnect(); renderer.dispose(); renderer.domElement.remove(); }
  };
}
function makeLabel(text) {
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 64;
  const g = cv.getContext('2d'); g.fillStyle = '#f4d58d'; g.font = 'bold 44px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 64, 34);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.5), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true }));
  m.rotation.x = -Math.PI / 2; return m;
}
