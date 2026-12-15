// 입체도형 그림(SVG), 원 그리기(캔버스), 위에서 본 모양 표
import { SOLID_CARDS } from './content.js';

export function solidSVG(idx, w = 150) {
  const c = SOLID_CARDS[idx];
  const st = 'fill="rgba(244,213,141,.15)" stroke="#f4d58d" stroke-width="3"';
  const dash = 'fill="none" stroke="#f4d58d" stroke-width="2" stroke-dasharray="6 5"';
  let body = '';
  if (c.solid === '원기둥') body = `<path d="M30 40 L30 120 A45 14 0 0 0 120 120 L120 40" ${st}/><ellipse cx="75" cy="40" rx="45" ry="14" ${st}/><path d="M30 120 A45 14 0 0 1 120 120" ${dash}/>`;
  if (c.solid === '원뿔') body = `<path d="M75 20 L30 125 A45 14 0 0 0 120 125 Z" ${st}/><path d="M30 125 A45 14 0 0 1 120 125" ${dash}/><line x1="75" y1="20" x2="75" y2="125" ${dash}/>`;
  if (c.solid === '구') body = `<circle cx="75" cy="78" r="52" ${st}/><ellipse cx="75" cy="78" rx="52" ry="14" ${dash}/><circle cx="75" cy="78" r="3" fill="#f4d58d"/>`;
  return `<svg viewBox="0 0 150 150" width="${w}" height="${w}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
}

// 원 그리기 판: 1칸 = 1 cm
export function circleBoard(canvas, opts = {}) {
  const g = canvas.getContext('2d');
  const CM = opts.cm || 22;
  const state = { circles: opts.circles ? opts.circles.map(c => ({ ...c })) : [] };
  let drag = null;
  function draw() {
    const W = canvas.width, H = canvas.height;
    g.clearRect(0, 0, W, H);
    g.fillStyle = '#fbf6ea'; g.fillRect(0, 0, W, H);
    g.strokeStyle = '#e3d8bd'; g.lineWidth = 1;
    for (let x = 0; x <= W; x += CM) { g.beginPath(); g.moveTo(x + .5, 0); g.lineTo(x + .5, H); g.stroke(); }
    for (let y = 0; y <= H; y += CM) { g.beginPath(); g.moveTo(0, y + .5); g.lineTo(W, y + .5); g.stroke(); }
    for (const c of state.circles) {
      if (!(c.r > 0)) continue;
      g.beginPath(); g.arc(c.x, c.y, c.r * CM, 0, Math.PI * 2);
      g.fillStyle = (c.color || '#e05555') + '66'; g.fill();
      g.lineWidth = 3; g.strokeStyle = c.color || '#e05555'; g.stroke();
      g.beginPath(); g.arc(c.x, c.y, 3, 0, Math.PI * 2); g.fillStyle = '#333'; g.fill();
      if (opts.labels !== false) {
        g.beginPath(); g.moveTo(c.x, c.y); g.lineTo(c.x + c.r * CM, c.y); g.strokeStyle = '#333'; g.lineWidth = 1.5; g.setLineDash([5, 4]); g.stroke(); g.setLineDash([]);
        g.fillStyle = '#222'; g.font = 'bold 15px sans-serif'; g.fillText(`${c.r} cm`, c.x + 6, c.y - 6);
      }
    }
  }
  const pos = (e) => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) * canvas.width / r.width, (e.clientY - r.top) * canvas.height / r.height]; };
  if (opts.interactive) {
    canvas.addEventListener('pointerdown', e => {
      const [x, y] = pos(e);
      for (let i = state.circles.length - 1; i >= 0; i--) {
        const c = state.circles[i];
        if (c.r > 0 && Math.hypot(x - c.x, y - c.y) <= c.r * CM) { drag = { i, dx: x - c.x, dy: y - c.y }; canvas.setPointerCapture(e.pointerId); break; }
      }
    });
    canvas.addEventListener('pointermove', e => {
      if (!drag) return; const [x, y] = pos(e);
      const c = state.circles[drag.i];
      c.x = Math.round((x - drag.dx) / (CM / 2)) * (CM / 2); c.y = Math.round((y - drag.dy) / (CM / 2)) * (CM / 2);
      draw(); opts.onChange && opts.onChange(state.circles);
    });
    canvas.addEventListener('pointerup', () => { drag = null; });
  }
  draw();
  return {
    state, draw,
    set(i, patch) { state.circles[i] = { ...(state.circles[i] || { x: canvas.width / 2, y: canvas.height / 2, color: '#e05555', r: 0 }), ...patch }; draw(); }
  };
}

export function topGridHTML(grid) {
  return `<table class="topgrid">${grid.map(row => `<tr>${row.map(v => `<td class="${v ? 'on' : ''}">${v || ''}</td>`).join('')}</tr>`).join('')}<tr><td colspan="${grid[0].length}" class="front">앞</td></tr></table>`;
}

// 쌓기나무 조각 그림 (등각 투영 SVG)
export function pieceSVG(cells, color = '#e8dcc2', size = 90) {
  const s = 16;
  const shade = (hex, f) => { const n = parseInt(hex.slice(1), 16); const r = Math.min(255, Math.round(((n >> 16) & 255) * f)), g = Math.min(255, Math.round(((n >> 8) & 255) * f)), b = Math.min(255, Math.round((n & 255) * f)); return `rgb(${r},${g},${b})`; };
  const P = (x, y, z) => [(x * 1.0 - y * 0.5) * s, (x * 0.28 + y * 0.42) * s - z * s];
  const sorted = cells.slice().sort((a, b) => (a[0] + a[1] + a[2]) - (b[0] + b[1] + b[2]) || a[2] - b[2]);
  let polys = '', minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
  const poly = (pts, fill) => { pts.forEach(([x, y]) => { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y); }); polys += `<polygon points="${pts.map(p => p.map(v => v.toFixed(1)).join(',')).join(' ')}" fill="${fill}" stroke="#2b2116" stroke-width="1"/>`; };
  for (const [x, y, z] of sorted) {
    poly([P(x, y, z + 1), P(x + 1, y, z + 1), P(x + 1, y + 1, z + 1), P(x, y + 1, z + 1)], shade(color, 1.15));
    poly([P(x + 1, y, z), P(x + 1, y + 1, z), P(x + 1, y + 1, z + 1), P(x + 1, y, z + 1)], shade(color, 0.8));
    poly([P(x, y + 1, z), P(x + 1, y + 1, z), P(x + 1, y + 1, z + 1), P(x, y + 1, z + 1)], shade(color, 0.95));
  }
  const pad = 3;
  return `<svg viewBox="${minX - pad} ${minY - pad} ${maxX - minX + 2 * pad} ${maxY - minY + 2 * pad}" width="${size}" height="${size * 0.75}" xmlns="http://www.w3.org/2000/svg">${polys}</svg>`;
}
