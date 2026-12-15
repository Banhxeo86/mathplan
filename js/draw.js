// 입체도형 그림(SVG), 원 그리기(캔버스), 위에서 본 모양 표
// ---------- R2 삼투영도 (위·앞·옆) ----------
export function viewsHTML(puzzle, cell = 34) {
  const topRows = puzzle.top.map(row => `<tr>${row.map(v => `<td class="${v ? 'on' : ''}" style="width:${cell}px;height:${cell}px"></td>`).join('')}</tr>`).join('');
  const maxH = 3;
  const colBars = (arr) => {
    let rows = '';
    for (let z = maxH; z >= 1; z--) {
      rows += `<tr>${arr.map(h => `<td class="${h >= z ? 'on' : 'off'}" style="width:${cell}px;height:${cell}px"></td>`).join('')}</tr>`;
    }
    return rows;
  };
  return `<div class="views3">
    <div class="vitem"><div class="vlbl">위에서 본 모양</div><table class="vgrid">${topRows}<tr><td colspan="3" class="front">앞</td></tr></table></div>
    <div class="vitem"><div class="vlbl">앞에서 본 모양</div><table class="vgrid">${colBars(puzzle.front)}</table></div>
    <div class="vitem"><div class="vlbl">오른쪽 옆에서 본 모양</div><table class="vgrid">${colBars(puzzle.side)}</table></div>
  </div>`;
}

// ---------- R5 복합 도형 영토 SVG ----------
export function landSVG(land, w = 140) {
  const st = 'fill="rgba(244,213,141,.22)" stroke="#f4d58d" stroke-width="3"';
  const hole = 'fill="#18151f" stroke="#f4d58d" stroke-width="2.5" stroke-dasharray="4 3"';
  let body = '';
  if (land.shape === 'circle') {
    body = `<circle cx="70" cy="70" r="46" ${st}/><line x1="70" y1="70" x2="116" y2="70" stroke="#fff" stroke-width="2"/><text x="93" y="64" fill="#fff" font-size="13" text-anchor="middle">${land.r}cm</text>`;
  } else if (land.shape === 'diam') {
    body = `<circle cx="70" cy="70" r="52" ${st}/><line x1="18" y1="70" x2="122" y2="70" stroke="#fff" stroke-width="2"/><text x="70" y="63" fill="#fff" font-size="13" text-anchor="middle">지름 ${land.d}cm</text>`;
  } else if (land.shape === 'semi') {
    body = `<path d="M18 90 A52 52 0 0 1 122 90 Z" ${st}/><line x1="70" y1="90" x2="122" y2="90" stroke="#fff" stroke-width="2"/><text x="95" y="108" fill="#fff" font-size="13" text-anchor="middle">반지름 ${land.r}cm</text>`;
  } else if (land.shape === 'donut') {
    body = `<circle cx="70" cy="70" r="52" ${st}/><circle cx="70" cy="70" r="34" ${hole}/><text x="70" y="134" fill="#f4d58d" font-size="12" text-anchor="middle">R=${land.R}, r=${land.r}</text>`;
  } else if (land.shape === 'sqcircle') {
    body = `<rect x="22" y="22" width="96" height="96" fill="rgba(255,255,255,.06)" stroke="#aaa" stroke-width="2"/><circle cx="70" cy="70" r="48" ${st}/><text x="70" y="134" fill="#fff" font-size="12" text-anchor="middle">한 변 ${land.s}cm</text>`;
  } else if (land.shape === 'quarter') {
    body = `<path d="M26 114 L26 24 A90 90 0 0 1 116 114 Z" ${st}/><text x="64" y="132" fill="#fff" font-size="12" text-anchor="middle">반지름 ${land.r}cm (1/4)</text>`;
  } else if (land.shape === 'combo') {
    body = `<path d="M12 88 A36 36 0 0 1 84 88 Z" ${st}/><circle cx="106" cy="74" r="24" ${st}/><text x="48" y="108" fill="#fff" font-size="11" text-anchor="middle">r=${land.r1} 반원</text><text x="106" y="114" fill="#fff" font-size="11" text-anchor="middle">r=${land.r2} 원</text>`;
  }
  return `<svg viewBox="0 0 140 140" width="${w}" height="${w}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
}

// ---------- R6 회전체 SVG ----------
export function rotSVG(w = 220) {
  return `<svg viewBox="0 0 220 180" width="${w}" height="${Math.round(w * 0.82)}" xmlns="http://www.w3.org/2000/svg">
    <line x1="90" y1="15" x2="90" y2="165" stroke="#e05555" stroke-width="3" stroke-dasharray="6 4"/>
    <path d="M72 24 C72 16, 108 16, 108 24" fill="none" stroke="#e05555" stroke-width="2.5"/>
    <polygon points="90,35 90,145 165,145" fill="rgba(244,213,141,.24)" stroke="#f4d58d" stroke-width="3"/>
    <rect x="90" y="133" width="12" height="12" fill="none" stroke="#f4d58d" stroke-width="2"/>
    <text x="58" y="95" fill="#fff" font-size="15" font-weight="bold">7 cm</text>
    <text x="128" y="164" fill="#fff" font-size="15" font-weight="bold" text-anchor="middle">4 cm</text>
    <text x="115" y="22" fill="#ff9e9e" font-size="12">회전축</text>
  </svg>`;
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
