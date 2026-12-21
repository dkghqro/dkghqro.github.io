// 입체 오브제 공통 틀. 빌드 없이 쓰는 전역 스크립트다.
// vendor/three/three.bundle.min.js 가 먼저 읽혀 있어야 한다. 내보내는 것은 window.KIT3D
// 나뉜 것: ① 도형 도우미 ② 자리 계산(layout: 기존 SCENE 의 nodes·links·zones·tall 을 3D 좌표로)
// ③ 전시실(Stage: 렌더러, 전시대, 조명, 그림자, 돌려 보기, 이름표 투영, 누르기) ④ 모형(blocks: 상자·낮은 판·원통·벽·원판, 길, 지나가는 물건, 상태)
// ⑤ 장면 진행(mount: 탭, 단계, 키보드, 설명 줄, 안내판, 사이트와 주고받는 메시지) ⑥ start: 작품 폴더의 model.js 가 부르는 입구
// 장면 데이터(SCENE)의 선택 칸 — 없어도 그대로 돈다:
//   상태 메모 {c, n, d}   n 은 그 장치가 하는 일의 이름(이름표 둘째 줄), d 는 한 줄 설명(이름표 셋째 줄. 물건이 그 장치에 있거나 그 단계에서 바뀐 장치에만 보인다. 좁은 화면에서는 판 아래 왼쪽 한 줄)
//   step.hold             그 단계에 머무는 시간의 아래 한계(ms, +1600). 없으면 문장 길이로 정한다(readMs)
(() => {
const THREE = window.THREE, OrbitControls = THREE.OrbitControls;
const Q = new URLSearchParams(location.search);
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const INK = 0x1b1b1a, ACC = 0x0a6b45;
const ease = t => 1 - Math.pow(1 - t, 3);
const easeIO = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
// 정해 둔 곡선 네 개(R01)를 JS 움직임에도 그대로 쓴다
const bez = (x1, y1, x2, y2) => { const f = (t, a, b) => ((1 - 3 * b + 3 * a) * t + (3 * b - 6 * a)) * t * t + 3 * a * t;
  return x => { if (x <= 0) return 0; if (x >= 1) return 1; let lo = 0, hi = 1; for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; f(m, x1, x2) < x ? lo = m : hi = m; } return f((lo + hi) / 2, y1, y2); }; };
const E_MOVE = bez(.2, 0, 0, 1), E_IN = bez(.05, .7, .1, 1), E_OUT = bez(.2, 0, 1, .9), E_SMALL = bez(.23, 1, .32, 1);
// 길 위를 가는 물건의 빠르기: 처음과 끝 25%만 가속·감속하고 가운데는 같은 빠르기(가장 빠를 때도 평균의 1.33배). 위 네 곡선은 처음에 휙 나가서 눈으로 따라가기 어렵다
const glide = t => { const a = .25, c = 2 * a * (1 - a); return t <= 0 ? 0 : t >= 1 ? 1 : t < a ? t * t / c : t > 1 - a ? 1 - (1 - t) * (1 - t) / c : (t - a / 2) / (1 - a); };
const HOP = [560, 800];   // 길 한 구간을 가는 시간(ms): 짧은 길 560, 긴 길 800. 구간이 여럿이면 차례로 잇는다
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/* ───────── ① 도형 도우미 ───────── */
function merge(geoms) {
  const pos = [], nor = [], uv = [], idx = []; let off = 0;
  for (const g0 of geoms) {
    const g = g0.index ? g0 : g0.clone(); if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]);
    const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv;
    for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); uv.push(u ? u.getX(i) : 0, u ? u.getY(i) : 0); }
    for (let i = 0; i < g.index.count; i++) idx.push(g.index.getX(i) + off);
    off += p.count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); out.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); out.setIndex(idx);
  return out;
}
// 바닥에 놓이는 띠: 점 [x,z] 들을 잇는 납작한 막대. dash [선, 틈] 을 주면 점선
function strip(pts, { w = .06, h = .01, dash = null, closed = false, y = 0 } = {}) {
  const P = closed ? [...pts, pts[0]] : pts, out = [], m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  const box = (ax, az, bx, bz, ext) => { const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz); if (len < 1e-4) return;
    const g = new THREE.BoxGeometry(len + ext, h, w); q.setFromAxisAngle(up, -Math.atan2(dz, dx)); m.compose(new THREE.Vector3((ax + bx) / 2, y + h / 2, (az + bz) / 2), q, new THREE.Vector3(1, 1, 1)); g.applyMatrix4(m); out.push(g); };
  if (!dash) { for (let i = 1; i < P.length; i++) box(P[i - 1][0], P[i - 1][1], P[i][0], P[i][1], closed ? 0 : w); }
  else { let on = true, left = dash[0];
    for (let i = 1; i < P.length; i++) { let ax = P[i - 1][0], az = P[i - 1][1]; const bx = P[i][0], bz = P[i][1]; let len = Math.hypot(bx - ax, bz - az); const ux = (bx - ax) / (len || 1), uz = (bz - az) / (len || 1);
      while (len > 1e-4) { const d = Math.min(left, len); if (on) box(ax, az, ax + ux * d, az + uz * d, 0); ax += ux * d; az += uz * d; len -= d; left -= d; if (left <= 1e-4) { on = !on; left = on ? dash[0] : dash[1]; } } } }
  return out.length ? merge(out) : new THREE.BufferGeometry();
}
// 모서리를 살짝 죽인 판. 바닥이 y=0
function slab(w, d, h, r = .03, bev = .012) {
  bev = Math.min(bev, h / 2.2); const x = w / 2 - bev, z = d / 2 - bev, s = new THREE.Shape(); r = Math.max(.001, Math.min(r, x, z));
  s.moveTo(-x + r, -z); s.lineTo(x - r, -z); s.quadraticCurveTo(x, -z, x, -z + r); s.lineTo(x, z - r); s.quadraticCurveTo(x, z, x - r, z); s.lineTo(-x + r, z); s.quadraticCurveTo(-x, z, -x, z - r); s.lineTo(-x, -z + r); s.quadraticCurveTo(-x, -z, -x + r, -z);
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(.001, h - 2 * bev), bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 2, curveSegments: 8 });
  g.rotateX(-Math.PI / 2); g.translate(0, bev, 0); return g;
}
// 윗모서리를 죽인 원기둥. grooves 를 주면 그 수만큼 홈이 파인다(원반을 쌓은 모양)
function drum(r, h, bev = .02, grooves = 0) {
  const p = [new THREE.Vector2(r, 0)], V = (x, y) => p.push(new THREE.Vector2(x, y));
  for (let i = 1; i <= grooves; i++) { const y = h * i / (grooves + 1), g = Math.min(.022, h / 14); V(r, y - g); V(r - g * 1.6, y - g * .4); V(r - g * 1.6, y + g * .4); V(r, y + g); }
  V(r, h - bev); V(r - bev * .35, h - bev * .35); V(r - bev, h); V(0, h);
  return new THREE.LatheGeometry(p, 64);
}
// 판을 여러 장 쌓은 모양(n 장, 사이에 틈)
function stack(w, d, h, n, r = .05) { const gap = Math.min(.035, h / (n * 3)), t = (h - gap * (n - 1)) / n, out = []; for (let i = 0; i < n; i++) { const g = slab(w, d, t, r, .01); g.translate(0, i * (t + gap), 0); out.push(g); } return merge(out); }
const circle = (r, n = 48) => Array.from({ length: n }, (_, i) => [r * Math.cos(i / n * Math.PI * 2), r * Math.sin(i / n * Math.PI * 2)]);
const rect = (w, d) => [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]];
// 닫힌 테두리를 잘게 나눈다(앞쪽 모서리에서 시작). 테두리를 조금씩 그려 나가는 진행 표시에 쓴다
const dense = (pts, max = .06) => { const i0 = pts.reduce((b, p, i) => p[0] + p[1] > pts[b][0] + pts[b][1] ? i : b, 0), P = [...pts.slice(i0), ...pts.slice(0, i0)], out = [];
  P.forEach((a, i) => { const b = P[(i + 1) % P.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / max)); for (let k = 0; k < n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); }); return out; };
// 돌 표면: 잔 점과 옅은 얼룩(색 위에 곱해진다). 선 무늬는 쓰지 않는다
let _sp;
function speckle() {
  if (_sp) return _sp;
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 512, 512);
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 40; i++) { const px = rnd() * 512, py = rnd() * 512, r = 30 + rnd() * 90, g = x.createRadialGradient(px, py, 0, px, py, r), v = rnd() < .5 ? 120 : 255; g.addColorStop(0, `rgba(${v},${v},${v - 6},.028)`); g.addColorStop(1, `rgba(${v},${v},${v},0)`); x.fillStyle = g;
    for (const ox of [-512, 0, 512]) for (const oy of [-512, 0, 512]) { x.setTransform(1, 0, 0, 1, ox, oy); x.fillRect(px - r, py - r, r * 2, r * 2); } }
  x.setTransform(1, 0, 0, 1, 0, 0);
  for (let i = 0; i < 14000; i++) { const v = 130 + rnd() * 110 | 0; x.fillStyle = `rgba(${v},${v},${v - 5},${.05 + rnd() * .1})`; const r = .3 + rnd() * .8; x.beginPath(); x.arc(rnd() * 512, rnd() * 512, r, 0, 7); x.fill(); }
  _sp = new THREE.CanvasTexture(c); _sp.wrapS = _sp.wrapT = THREE.RepeatWrapping; _sp.colorSpace = THREE.SRGBColorSpace; _sp.anisotropy = 8; return _sp;
}
const stone = (color, rough = .93) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0, map: speckle() });

/* ───────── ② 자리 계산 ─────────
   기존 오브제의 평면 좌표(100 = 1)와 블록 크기 규칙(objects/kit.js)을 그대로 쓴다. 좁은 화면에서는 세로 배치(tall) */
function layout(S, narrow) {
  const alt = narrow && S.tall ? S.tall : null, vb = alt ? alt.view : [0, 0, S.view[0], S.view[1]];
  const U = .01, M = 22, cx = vb[0] + vb[2] / 2, cy = vb[1] + vb[3] / 2, wx = x => (x - cx) * U, wz = y => (y - cy) * U;
  const N = {};
  S.nodes.forEach(n => { if (alt && !alt.pos[n.id]) return; const p = alt ? alt.pos[n.id] : [n.x, n.y], k = n.k || 'box', o = { ...n, k, sx: p[0], sy: p[1], x: wx(p[0]), z: wz(p[1]), s: alt && alt.nosub ? '' : n.s };
    if (k === 'db') { o.r = (n.w || 88) / 200; o.bh = (n.z || 58) * U; if (alt) { o.r = .36; o.bh = .34; } o.bw = o.bd = o.r * 2; }
    else if (k === 'dot') { o.r = .26; o.bh = (n.z || 12) * U; o.bw = o.bd = o.r * 2; }
    else if (k === 'wall') { o.bw = alt ? 1.32 : .16; o.bd = alt ? .3 : (n.dp || 190) * U; o.bh = alt ? .18 : (n.z || 84) * U; }
    else { o.bw = (alt ? (alt.ws && alt.ws[n.id]) || alt.w || 112 : n.w || 132) * U; o.bd = (n.dp || (alt ? 54 : 84)) * U; o.bh = (n.z || (k === 'pill' ? 14 : 36)) * U * (alt ? .6 : 1); }
    const sz = alt && alt.size && alt.size[n.id], sh = alt ? alt.shift && alt.shift[n.id] : n.off;
    if (sz) { o.bw = sz[0] * U; o.bd = sz[1] * U; } o.ox = sh ? sh[0] * U : 0; o.oz = sh ? sh[1] * U : 0;
    o.side = k === 'db' ? (alt && p[1] > 100 ? 'dn' : 'up') : k === 'wall' ? (alt ? 'c' : 'dn') : k === 'dot' ? (alt ? (alt.side && alt.side[n.id]) || 'r' : (S.side && S.side[n.id]) || 'up') : 'c';
    N[n.id] = o; });
  const route = (a, b, r) => { const A = N[a], B = N[b], dx = B.sx - A.sx, dy = B.sy - A.sy;
    if (!r && (Math.abs(dx) < 1 || Math.abs(dy) < 1)) return [[A.sx, A.sy], [B.sx, B.sy]];
    if (!r) r = Math.abs(dx) >= Math.abs(dy) ? 's' : 'z';
    if (r === 'h') return [[A.sx, A.sy], [B.sx, A.sy], [B.sx, B.sy]];
    if (r === 'v') return [[A.sx, A.sy], [A.sx, B.sy], [B.sx, B.sy]];
    if (r === 's') return [[A.sx, A.sy], [A.sx + dx / 2, A.sy], [A.sx + dx / 2, B.sy], [B.sx, B.sy]];
    if (r === 'z') return [[A.sx, A.sy], [A.sx, A.sy + dy / 2], [B.sx, A.sy + dy / 2], [B.sx, B.sy]];
    return r[0] === 'x' ? [[A.sx, A.sy], [r[1], A.sy], [r[1], B.sy], [B.sx, B.sy]] : [[A.sx, A.sy], [A.sx, r[1]], [B.sx, r[1]], [B.sx, B.sy]]; };
  const ACT = (alt || S).act || {};
  const links = S.links.filter(([a, b]) => N[a] && N[b]).map(([a, b, dash, r, act, gh]) => ({ a, b, dash: !!dash, ghost: !!gh, act: act || '', at: ACT[a + '>' + b] || null, pts: route(a, b, (alt && alt.route && alt.route[a + '>' + b]) || (alt ? null : r)).map(p => [wx(p[0]), wz(p[1])]) }));
  const along = (a, b) => { const l = links.find(l => (l.a === a && l.b === b) || (l.a === b && l.b === a)); if (!l) return [[N[a].x, N[a].z], [N[b].x, N[b].z]]; return l.a === a ? l.pts : l.pts.slice().reverse(); };
  const zones = ((alt ? alt.zones : S.zones) || []).map(z => ({ t: z.t, x: wx(z.x + z.w / 2), z: wz(z.y + z.h / 2), w: z.w * U, d: z.h * U,
    spots: [z.lp && [wx(z.lp[0]), wz(z.lp[1])], ...[.07, .93, .5, .3, .7].flatMap(f => [[wx(z.x + z.w * f), wz(z.y + z.h - 16)], [wx(z.x + z.w * f), wz(z.y + 16)]])].filter(Boolean) }));
  return { narrow: !!alt, N, links, along, zones, board: { w: (vb[2] + 2 * M) * U, d: (vb[3] + 2 * M) * U } };
}

/* ───────── ③ 전시실 ───────── */
class Stage {
  constructor(host, { board, view, label, fit, form, bare }) {
    const probe = document.createElement('canvas'); if (!(probe.getContext('webgl2') || probe.getContext('webgl'))) throw new Error('no-webgl');
    this.host = host; this.board = board; this.view = view; this.fitMargin = fit || { x: .94, top: .7, bottom: .9 };
    const cv = this.canvas = document.createElement('canvas'); cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', label || ''); host.appendChild(cv);
    this.tagBox = document.createElement('div'); this.tagBox.className = 'o3-tags'; host.appendChild(this.tagBox);
    const R = this.renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance' });
    R.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); R.setClearColor(0x000000, 0); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.toneMapping = THREE.NoToneMapping;
    const sc = this.scene = new THREE.Scene();
    const cam = this.camera = new THREE.PerspectiveCamera(26, 1, .5, 200);
    // 조명: 위 뒤쪽에서 떨어지는 전시 조명 한 줄기(가운데가 밝고 가장자리로 갈수록 어두워진다) + 약한 바탕빛 + 앞쪽 보조광
    const RAD = Math.hypot(board.w, board.d) / 2, LH = Math.max(9, RAD * 1.9);
    sc.add(new THREE.HemisphereLight(0xffffff, 0xd9d5ca, .62));
    const key = this.key = new THREE.SpotLight(0xfff6ea, 3.3, 0, Math.atan(RAD * 1.5 / LH), .9, 0); key.position.set(-RAD * .62, LH, RAD * .38); key.target.position.set(0, 0, 0); sc.add(key.target);
    key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 7; key.shadow.blurSamples = 20; key.shadow.bias = -.0006; key.shadow.normalBias = .02; key.shadow.camera.near = 2; key.shadow.camera.far = LH * 3; sc.add(key);
    const fill = new THREE.DirectionalLight(0xffffff, .5); fill.position.set(3, 2.5, 9); sc.add(fill);
    // 전시대: 흰 받침 덩어리, 어두운 틈, 그 위 돌판(윗면이 y=0)
    const BT = .2, GAP = .05, PH = this.plinthH = 1.2;
    const g = this.root = new THREE.Group(); sc.add(g);
    // 전시대의 생김새(form): 'rect' 네모 덩어리 | 'round' 모서리가 둥근 판과 받침 | 'split' 둘로 갈라진 판(왼쪽이 어둡다) | 'tall' 좁고 높은 받침 | 'layers' 얇은 판을 쌓은 받침 | 'posts' 기둥 여러 개
    const F = this.form = form || 'rect', RR = F === 'round' ? Math.min(board.w, board.d) * (board.w > board.d ? .46 : .16) : .03;
    const bmat = (col, w) => { const m = stone(col); m.map = m.map.clone(); m.map.needsUpdate = true; m.map.repeat.set(w / 2.2, board.d / 2.2); return m; };
    const put = (geo, mat, x, y, sh = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, 0); m.castShadow = m.receiveShadow = sh; g.add(m); return m; };
    const dark = new THREE.MeshStandardMaterial({ color: 0x4f4d48, roughness: 1 }), white = () => new THREE.MeshStandardMaterial({ color: 0xf4f1e9, roughness: 1 });
    if (F === 'tall') this.plinthH = 2.1;
    const P = this.plinthH;
    if (F === 'split') { const SG = .16, V = board.d > board.w, len = (V ? board.d : board.w) * .5 - SG / 2;   // 긴 쪽을 가운데에서 가른다
      [[-1, 0xc9c1b1], [1, 0xdad3c5]].forEach(([sgn, col]) => { const o = sgn * (len / 2 + SG / 2), w = V ? board.w : len, d = V ? len : board.d;
        const at = m => { if (V) { m.position.z = o; m.position.x = 0; } return m; };
        const b = at(put(slab(w, d, BT, .03, .014), bmat(col, w), o, -BT)); if (sgn < 0) this.boardMesh = b;
        at(put(new THREE.BoxGeometry(w - .24, GAP, d - .24), dark, o, -BT - GAP / 2, false)); at(put(slab(w - .1, d - .1, P, .012, .008), white(), o, -BT - GAP - P)); });
    } else {
      this.boardMesh = put(slab(board.w, board.d, BT, RR, .014), bmat(0xdad3c5, board.w), 0, -BT);
      if (F === 'round') { put(slab(board.w - .24, board.d - .24, GAP, RR, .001), dark, 0, -BT - GAP, false); put(slab(board.w - .1, board.d - .1, P, RR, .008), white(), 0, -BT - GAP - P); }
      else if (F === 'tall') { put(new THREE.BoxGeometry(board.w * .56, GAP, board.d * .56), dark, 0, -BT - GAP / 2, false); put(slab(board.w * .6, board.d * .6, P, .012, .008), white(), 0, -BT - GAP - P); }
      else if (F === 'layers') { const n = 6, lg = .045, lh = (P + GAP - lg * n) / n;
        for (let k = 0; k < n; k++) { const inset = k % 2 ? .34 : .1; put(slab(board.w - inset, board.d - inset, lh, .012, .008), white(), 0, -BT - (k + 1) * (lh + lg)); } }
      else if (F === 'posts') { const V = board.d > board.w, LN = V ? board.d : board.w, SH = V ? board.w : board.d, nx = 4, r = Math.min(SH * .16, LN / nx * .2);
        for (let a = 0; a < nx; a++) for (let c = 0; c < 2; c++) { const m = put(drum(r, P + GAP, .012), white(), 0, -BT - GAP - P), u = (a - (nx - 1) / 2) * (LN - r * 3.2) / (nx - 1), v = (c - .5) * (SH - r * 3.2); m.position.x = V ? v : u; m.position.z = V ? u : v; } }
      else { put(new THREE.BoxGeometry(board.w - .24, GAP, board.d - .24), dark, 0, -BT - GAP / 2, false); put(slab(board.w - .1, board.d - .1, P, .012, .008), white(), 0, -BT - GAP - P); }
    }
    const fy = this.floorY = -BT - GAP - P;
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), new THREE.ShadowMaterial({ opacity: .3 })); floor.rotation.x = -Math.PI / 2; floor.position.y = fy; floor.receiveShadow = true; floor.visible = !bare; sc.add(floor);
    { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), gr = x.createRadialGradient(128, 128, 30, 128, 128, 128); gr.addColorStop(0, 'rgba(40,36,28,.42)'); gr.addColorStop(.5, 'rgba(40,36,28,.16)'); gr.addColorStop(1, 'rgba(40,36,28,0)'); x.fillStyle = gr; x.fillRect(0, 0, 256, 256);
      const t = new THREE.CanvasTexture(c), m = new THREE.Mesh(new THREE.PlaneGeometry(board.w * 1.45, board.d * 1.9), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = fy + .004; m.visible = !bare; sc.add(m); }
    /* 사이트 안에 실렸을 때 그냥 굴린 휠은 화면을 내리는 데 쓰고, Ctrl(맥은 ⌘)과 함께 굴릴 때만 확대한다 */
    if (parent !== window) addEventListener('wheel', ev => { if (ev.target === cv && !ev.ctrlKey && !ev.metaKey) ev.stopPropagation(); }, { capture: true, passive: true });
    const C = this.controls = new OrbitControls(cam, cv); C.enableDamping = !RM; C.dampingFactor = .2; C.enablePan = false; C.rotateSpeed = .6; C.zoomSpeed = .8; C.minPolarAngle = .12; C.maxPolarAngle = 1.32; C.target.set(0, -.15, 0);
    C.addEventListener('change', () => { this.dirty = true; }); C.addEventListener('start', () => { this.touched = true; this._intro = false; host.classList.add('turning'); this.onTurn && this.onTurn(true); }); C.addEventListener('end', () => { host.classList.remove('turning'); this.onTurn && this.onTurn(false); });
    this.tweens = new Set(); this.gen = 0; this.tags = []; this.obst = []; this.picks = []; this.dirty = true; this.touched = false;
    this.ray = new THREE.Raycaster(); this._p2 = new THREE.Vector2(); this._v = new THREE.Vector3(); this._f = new THREE.Vector3();
    new ResizeObserver(() => this.resize()).observe(host); this.resize();
    cv.addEventListener('webglcontextrestored', () => { this.dirty = true; });   // 그래픽 장치가 다시 살아나면 한 번 다시 그린다(빈 화면으로 남지 않게)
    this._press(); this._tilt(); requestAnimationFrame(t => this._loop(t));
  }
  // 처음 각도와 거리: 돌판이 화면에 다 들어오는 가장 가까운 거리. 내려다보는 각도를 정하지 않았으면 무대 비율에 맞춘다(넓고 낮은 무대일수록 눕힌다)
  _home() {
    const cam = this.camera, b = this.board, t = this.controls.target, pts = [], yaw = this.view.yaw;
    const polar = this.view.polar != null ? this.view.polar : Math.max(.8, Math.min(1.1, .78 + .19 * (this.W / this.H - 1.3)));
    for (const i of [-1, 1]) for (const j of [-1, 1]) { pts.push(new THREE.Vector3(i * b.w / 2, .75, j * b.d / 2), new THREE.Vector3(i * b.w / 2, this.fitMargin.low || -.3, j * b.d / 2)); }
    // 무대 폭이 1100px 아래로 좁아질수록 좌우를 더 비운다(xs: 받침 옆면과 그림자가 무대 끝에서 잘리지 않게). 좁은 화면은 아래 띠(padB: 설명 상자와 「처음 각도로」 단추 자리)만큼 판을 올린다
    const dir = new THREE.Vector3().setFromSphericalCoords(1, polar, yaw), m0 = this.fitMargin,
      m = { x: m0.x - (m0.xs || 0) * Math.max(0, Math.min(1, (1100 - this.W) / 340)), top: m0.top, bottom: this.padB ? Math.min(m0.bottom, 1 - 2 * this.padB / this.H) : m0.bottom };
    let lo = 3, hi = 90;
    for (let k = 0; k < 26; k++) { const d = (lo + hi) / 2; cam.position.copy(t).addScaledVector(dir, d); cam.lookAt(t); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
      let ok = true; for (const p of pts) { const q = this._v.copy(p).project(cam); if (Math.abs(q.x) > m.x || q.y > m.top || q.y < -m.bottom) { ok = false; break; } } ok ? hi = d : lo = d; }
    return { d: hi, pos: t.clone().addScaledVector(dir, hi) };
  }
  resize() {
    const w = this.host.clientWidth || 600, h = this.host.clientHeight || 400; this.W = w; this.H = h;
    this.renderer.setSize(w, h, false); this.camera.aspect = w / h;
    // 아래 띠(padB)를 비울 때는 그 절반만큼 그림을 위로 올려, 판이 띠 위 남은 자리의 가운데에 오게 한다
    if (this.padB) this.camera.setViewOffset(w, h, 0, this.padB / 2, w, h); else if (this.camera.view) this.camera.clearViewOffset();
    this.camera.updateProjectionMatrix();
    const hm = this._home(); this.home = hm; this.controls.minDistance = hm.d * .42; this.controls.maxDistance = hm.d * (w < 640 ? 1.9 : 1.35);
    if (!this.touched) { this.camera.position.copy(hm.pos); this.camera.lookAt(this.controls.target); }
    const tight = w < 760; if (tight !== this.tight) { this.tight = tight; this.host.classList.toggle('tight', tight); (this.tags || []).forEach(t => { t.dirty = true; }); }
    this.controls.update(); this.dirty = true;
  }
  // 움직임. 장면이 바뀌면(cancel) 진행 중이던 것은 멈춘다. keep 은 시점 이동처럼 장면과 무관한 것
  tween(ms, fn, { keep = false, e = ease } = {}) {
    if (RM || ms <= 0) { fn(1); this.dirty = true; return Promise.resolve(true); }
    return new Promise(res => this.tweens.add({ t0: performance.now(), ms, fn, e, res, gen: keep ? -1 : this.gen }));
  }
  wait(ms) { return this.tween(ms, () => {}, { e: t => t }); }
  cancel() { this.gen++; for (const t of this.tweens) if (t.gen !== -1) { this.tweens.delete(t); t.res(false); } return this.gen; }
  _loop(now) {
    requestAnimationFrame(t => this._loop(t));
    for (const t of this.tweens) { const k = Math.min(1, (now - t.t0) / t.ms); t.fn(t.e(k)); this.dirty = true; if (k >= 1) { this.tweens.delete(t); t.res(true); } }
    const T = this.tl, dt = now - (T.t || now); T.t = now;
    if (Math.abs(T.tx - T.x) > .002 || Math.abs(T.ty - T.y) > .002) { const k = 1 - Math.exp(-dt / 120); T.x += (T.tx - T.x) * k; T.y += (T.ty - T.y) * k; this.scene.rotation.set(T.y * .052, T.x * .052, 0); this.scene.updateMatrixWorld(true); this.dirty = true; }
    this.controls.update();
    if (this.dirty) { this.dirty = false; this.renderer.render(this.scene, this.camera); this._tags(); }
  }
  goHome(ms = 520) {
    const cam = this.camera, t = this.controls.target, a = new THREE.Spherical().setFromVector3(cam.position.clone().sub(t)), b = new THREE.Spherical().setFromVector3(this.home.pos.clone().sub(t));
    let dth = b.theta - a.theta; dth = Math.atan2(Math.sin(dth), Math.cos(dth)); const s = new THREE.Spherical(); this.controls.enabled = false;
    return this.tween(ms, k => { s.set(a.radius + (b.radius - a.radius) * k, a.phi + (b.phi - a.phi) * k, a.theta + dth * k); cam.position.setFromSpherical(s).add(t); cam.lookAt(t); if (k >= 1) { this.controls.enabled = true; this.touched = false; this.controls.update(); } }, { keep: true, e: easeIO });
  }
  // 처음 한 번: 옆에서 돌아 들어온다(돌려 볼 수 있다는 귀띔). 만지면 멈춘다
  intro(ms = 1300, turn = .45) {
    if (RM) return; const cam = this.camera, t = this.controls.target, s = new THREE.Spherical(); this._intro = true;
    this.tween(ms, k => { if (!this._intro || this.touched) return; const hb = new THREE.Spherical().setFromVector3(this.home.pos.clone().sub(t)); s.set(hb.radius, hb.phi, hb.theta + turn * (1 - k)); cam.position.setFromSpherical(s).add(t); cam.lookAt(t); }, { keep: true });
  }
  /* 이름표: 3D 위의 자리를 화면 좌표로 옮겨 HTML 글자를 놓는다. 상자 없이 글자만, 위쪽 이름표는 가는 지시선으로 요소와 잇는다.
     box: 요소가 차지하는 상자 {x0,x1,z0,z1,h()} — 이름표는 이 상자의 화면 테두리 밖(up·dn·r·l)이나 윗면 가운데(c)에 놓인다.
     cands: 후보 자리를 직접 주는 이름표(구역, 길 위 동작) */
  tag({ name, sub = '', box = null, side = 'up', prio = 1, cls = '', cands = null, onClick }) {
    const el = document.createElement('button'); el.type = 'button'; el.className = 'o3-tag ' + cls; el.innerHTML = `<b></b><i></i><em></em><s></s>`; this.tagBox.appendChild(el);
    const it = { el, box, side, prio, cands, name, sub, st: '', ds: '', dirty: true, onClick };
    it.text = () => { el.children[0].textContent = it.name; el.children[1].textContent = it.st || it.sub; el.children[2].textContent = it.ds; el.classList.toggle('has-st', !!it.st); el.classList.toggle('has-ds', !!it.ds); el.classList.toggle('one', !(it.st || it.sub)); it.dirty = true; this.dirty = true; };
    // st: 그 장치가 하는 일의 이름, ds: 한 줄 설명(물건이 거기 있거나 이번 단계에서 바뀐 장치에만 보인다)
    it.set = (st, ds) => { if (it.st === (st || '') && it.ds === (ds || '')) return; it.st = st || ''; it.ds = ds || ''; it.text(); };
    it.flag = (c, on) => { if (el.classList.contains(c) === !!on) return; el.classList.toggle(c, !!on); if (it.ds) { it.dirty = true; this.dirty = true; } };
    it.text();
    // 이름표 위에서 끌기 시작해도 모형이 돌아가게 캔버스로 넘긴다. 끌지 않고 떼면 누른 것
    el.addEventListener('pointerdown', ev => { if (ev.button !== 0) return; this._tagDown = { it, x: ev.clientX, y: ev.clientY };
      this.canvas.dispatchEvent(new PointerEvent('pointerdown', { pointerId: ev.pointerId, pointerType: ev.pointerType, isPrimary: ev.isPrimary, clientX: ev.clientX, clientY: ev.clientY, button: 0, buttons: 1, bubbles: true })); });
    if (onClick) el.addEventListener('click', () => { if (performance.now() - (this._tagAt || 0) > 500) onClick(it); });   // 키보드로 누른 경우
    this.tags.push(it); return it;
  }
  px(x, y, z) { const v = this._v.set(x, y, z).applyMatrix4(this.scene.matrixWorld).project(this.camera); return [(v.x * .5 + .5) * this.W, (-v.y * .5 + .5) * this.H]; }
  // 상자의 화면 테두리 [x0,y0,x1,y1] 와 윗면 가운데 [cx,cy]
  rectOf(b) { const h = b.h(); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const x of [b.x0, b.x1]) for (const z of [b.z0, b.z1]) for (const y of [0, h]) { const p = this.px(x, y, z); x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
    const c = this.px((b.x0 + b.x1) / 2, h, (b.z0 + b.z1) / 2); let t0 = 1e9, t1 = -1e9, u0 = 1e9, u1 = -1e9; for (const x of [b.x0, b.x1]) for (const z of [b.z0, b.z1]) { const p = this.px(x, h, z); t0 = Math.min(t0, p[1]); t1 = Math.max(t1, p[1]); u0 = Math.min(u0, p[0]); u1 = Math.max(u1, p[0]); }
    return { r: [x0, y0, x1, y1], c, top: t1 - t0, tw: u1 - u0 }; }   // top·tw: 윗면이 화면에서 차지하는 높이와 폭
  // 화면의 한 점에 보이는 덩어리(요소)의 id. 없으면 null
  bodyAt(x, y, top) { this.ray.setFromCamera(this._p2.set(x / this.W * 2 - 1, -(y / this.H) * 2 + 1), this.camera); const h = this.ray.intersectObjects(this.picks, false)[0]; return !h ? null : top && !(h.face && h.face.normal.y > .5) ? '' : h.object.userData.id; }
  // 이름표 자리 r 이 다른 덩어리(벽 포함)에 얹히거나 가려지는가. own 을 주면 그 요소 윗면에 놓이는 이름표: 가운데에서 그 요소가 보여야 한다
  covered(r, own) { const y = (r[1] + r[3]) / 2, w = r[2] - r[0];
    // 윗면 이름표는 글자의 위아래 끝이 모두 그 요소의 윗면 안에 있어야 한다(눕혀 보면 옆면으로 흘러내린다)
    if (own && !this.host.classList.contains('flat')) for (const [f, yy] of [[.5, r[1] - 1], [.5, r[3] + 2], [.22, r[3] - 2], [.78, r[3] - 2]]) if (this.bodyAt(r[0] + w * f, yy, true) !== own) return true;
    for (const f of [.5, .12, .88]) { const id = this.bodyAt(r[0] + w * f, y); if (own ? (f === .5 ? id !== own : id && id !== own) : id) return true; }
    // 세 줄짜리(한 줄 설명이 붙은) 이름표는 높아서 가운데 줄만 봐서는 얇은 벽이나 모서리를 놓친다. 위아래 줄도 본다
    if (!own && r[3] - r[1] > 44) for (const yy of [r[1] + 7, r[3] - 7]) for (const f of [.08, .3, .5, .7, .92]) if (this.bodyAt(r[0] + w * f, yy)) return true;
    return false; }
  _tags() {
    const hb = this.avoid && this.host.getBoundingClientRect(), top = this.safeTop || 2;
    // 무대 위에 겹쳐 둔 글(장면 탭, 범례와 안내) 자리는 이름표가 피한다
    const placed = (this.avoid || []).map(el => { const a = el.getBoundingClientRect(); return [a.left - hb.left, a.top - hb.top, a.right - hb.left, a.bottom - hb.top]; }).filter(r => r[2] > r[0]), W = this.W, H = this.H;
    const lap = (a, b, m = 0) => a[0] < b[2] + m && a[2] > b[0] - m && a[1] < b[3] + m && a[3] > b[1] - m;
    const hit = r => placed.some(o => lap(r, o, 3)), inside = r => r[0] > 2 && r[2] < W - 2 && r[1] > top && r[3] < H - 2;
    const obs = this.obst.map(b => { const o = this.rectOf(b); o.b = b; return o; });
    const blocked = (r, own) => obs.some(o => o.b !== own && lap(r, o.r, -2));
    // 판 윗면(네 모서리를 이은 볼록 사각형) 안에 상자 r 의 네 귀가 모두 들어가는가
    const bq = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => this.px(i * this.board.w / 2, 0, j * this.board.d / 2));
    const inQuad = (x, y) => { let s = 0; for (let k = 0; k < 4; k++) { const a = bq[k], b = bq[(k + 1) % 4], c = (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]); if (Math.abs(c) < 1e-6) continue; if (s && Math.sign(c) !== s) return false; s = Math.sign(c); } return true; };
    const onBoard = r => inQuad(r[0], r[1]) && inQuad(r[2], r[1]) && inQuad(r[2], r[3]) && inQuad(r[0], r[3]);
    // 판 모서리에 걸친 자리는 판 가운데 쪽으로(위나 아래로) 40px 까지 당겨 본다. 그 자리가 막혀 있으면 좌우로 60px 까지 옮겨 다시 당겨 본다
    const bcy = (bq[0][1] + bq[1][1] + bq[2][1] + bq[3][1]) / 4, nudge = r => { const sg = (r[1] + r[3]) / 2 > bcy ? -1 : 1; for (let d = 2; d <= 40; d += 2) { const n = [r[0], r[1] + sg * d, r[2], r[3] + sg * d]; if (onBoard(n)) return n; } return null; };
    for (const it of this.tags) if (it.dirty) { const c = it.el.classList; c.remove('compact', 'nod'); it.w = it.el.offsetWidth; it.hh = it.el.offsetHeight; it.w1 = Math.min(it.w, it.el.firstChild.offsetWidth + 2); it.h1 = it.el.firstChild.offsetHeight;
      it.full = !!it.ds && it.el.children[2].offsetHeight > 0; if (it.full) { c.add('nod'); it.w0 = it.el.offsetWidth; it.h0 = it.el.offsetHeight; c.remove('nod'); } else { it.w0 = it.w; it.h0 = it.hh; } it.dirty = false; }
    const dist = it => { if (!it.box) return 0; const b = it.box; return this._f.set((b.x0 + b.x1) / 2, 0, (b.z0 + b.z1) / 2).distanceTo(this.camera.position); };
    const list = this.tags.map(it => ({ it, d: dist(it) })).sort((a, b) => b.it.prio - a.it.prio || a.d - b.d);
    const G = 15;   // 위쪽 이름표와 요소 사이(지시선 길이)
    for (const { it } of list) {
      let got = null, compact = false, side = it.side, nod = false;
      if (it.el.classList.contains('gone')) { it.el.classList.add('off'); continue; }
      // 길 위 동작·구역 이름표: 무대 폭이 1100px 아래면 판 윗면 안에 다 들어가는 자리를 먼저 고른다(판 모서리에 걸치면 글자가 흐려 보인다). 그런 자리가 없으면 예전처럼 첫 빈자리
      if (it.cands) { let alt = null; const free = r => inside(r) && !hit(r) && !blocked(r, null) && !this.covered(r);
        for (const r of it.cands(this, it)) { if (W >= 1100) { if (free(r)) { got = r; break; } continue; }   // 넓은 무대는 예전 그대로 첫 빈자리
          if (onBoard(r)) { if (free(r)) { got = r; break; } continue; }
          for (const dx of [0, -20, 20, -40, 40, -60, 60]) { const n = nudge([r[0] + dx, r[1], r[2] + dx, r[3]]); if (n && free(n)) { got = n; break; } } if (got) break; if (!alt && free(r)) alt = r; } got = got || alt; }
      else { const o = obs.find(o => o.b === it.box) || this.rectOf(it.box), R = o.r, c = o.c;
        const at = (sd, w, h) => sd === 'c' ? [c[0] - w / 2, c[1] - h / 2, c[0] + w / 2, c[1] + h / 2] : sd === 'up' ? [c[0] - w / 2, R[1] - G - h, c[0] + w / 2, R[1] - G] : sd === 'dn' ? [c[0] - w / 2, R[3] + 6, c[0] + w / 2, R[3] + 6 + h] : sd === 'r' ? [R[2] + 8, (R[1] + R[3]) / 2 - h / 2, R[2] + 8 + w, (R[1] + R[3]) / 2 + h / 2] : [R[0] - 8 - w, (R[1] + R[3]) / 2 - h / 2, R[0] - 8, (R[1] + R[3]) / 2 + h / 2];
        const ok = (r, strict, sd) => inside(r) && !hit(r) && (sd === 'c' ? !this.covered(r, it.id) : !this.covered(r) && (!strict || !blocked(r, it.box)));
        const others = ['up', 'r', 'l', 'dn'].filter(s => s !== it.side);
        // 윗면에 놓는 이름표는 윗면이 글자 높이만큼 보일 때만(눕혀 보면 옆면으로 흘러내린다). 두 줄이 안 들어가면 이름만
        const flat = this.host.classList.contains('flat'), fits = (h, w, loose) => it.side !== 'c' || (flat ? (loose ? w <= R[2] - R[0] + 6 : w <= o.tw - 6 && h <= o.top - 2) : o.top >= h - 4);   // 내려다보는 좁은 화면에서는 윗면(상태 테 안쪽)에 폭과 높이가 다 들어갈 때만. 아니면 요소 바깥에 놓는다
        const tryAll = (strict, w, h, small) => { let r = at(it.side, w, h); if (fits(h, w) && ok(r, strict, it.side)) return r;
          if (small && (it.st ? flat : it.sub)) { r = at(it.side, it.w1, it.h1); if (fits(it.h1, it.w1) && ok(r, strict, it.side)) { compact = true; return r; } }
          for (const sd of others) { r = at(sd, w, h); if (ok(r, strict, sd)) { side = sd; return r; } } return null; };
        // 한 줄 설명까지 놓을 자리가 없으면 설명 없이, 그래도 없으면 이름만
        if (it.full) got = tryAll(true, it.w, it.hh) || tryAll(false, it.w, it.hh);
        if (!got) { nod = it.full; side = it.side; got = tryAll(true, it.w0, it.h0, true) || tryAll(false, it.w0, it.h0, true); }
        // 좁은 화면에서 바깥에도 자리가 없으면 숨기지 않고 이름만 윗면 가운데에 둔다
        if (!got && flat && it.side === 'c') { const r = at('c', it.w1, it.h1); if (fits(it.h1, it.w1, true) && ok(r, false, 'c')) { got = r; side = 'c'; compact = !!(it.st || it.sub); } } }
      it.el.classList.toggle('nod', nod); it.el.classList.toggle('compact', compact);
      // 자리가 바뀌거나 새로 나타날 때는 200ms 로 나타난다(끌어 돌리는 동안에는 바로)
      { const key = got ? side + (nod ? 'n' : '') + (compact ? 'c' : '') + (it.full ? 'f' : '') : ''; if (key && it.key != null && key !== it.key && !this.host.classList.contains('turning')) { it.el.classList.remove('pop'); void it.el.offsetWidth; it.el.classList.add('pop'); } it.key = key; } it.el.classList.toggle('off', !got); it.el.classList.toggle('lead', !!got && side === 'up' && !it.cands); if (it.side === 'c') it.el.classList.toggle('moved', !!got && side !== 'c');
      if (got) { placed.push(got); it.el.style.transform = `translate(${Math.round(got[0])}px,${Math.round(got[1])}px)`; }
    }
    this.onTags && this.onTags();
  }
  // 끌지 않을 때는 마우스 위치를 따라 장면이 3도까지 기운다. 터치와 움직임 줄임에서는 쓰지 않는다
  _tilt() {
    const T = this.tl = { x: 0, y: 0, tx: 0, ty: 0, t: 0 }, h = this.host; if (RM || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    h.addEventListener('pointermove', ev => { if (ev.pointerType !== 'mouse') return; const b = h.getBoundingClientRect(), on = !ev.buttons; T.tx = on ? ((ev.clientX - b.left) / b.width - .5) * 2 : 0; T.ty = on ? ((ev.clientY - b.top) / b.height - .5) * 2 : 0; });
    h.addEventListener('pointerleave', () => { T.tx = T.ty = 0; });
  }
  _press() {
    const cv = this.canvas; let d = null;
    const at = ev => { const b = cv.getBoundingClientRect(); this.ray.setFromCamera(new THREE.Vector2((ev.clientX - b.left) / b.width * 2 - 1, -((ev.clientY - b.top) / b.height) * 2 + 1), this.camera); const h = this.ray.intersectObjects(this.picks, false)[0]; return h ? h.object.userData.id : null; };
    cv.addEventListener('pointerdown', ev => { d = { x: ev.clientX, y: ev.clientY, t: performance.now() }; });
    cv.addEventListener('pointerup', ev => { const td = this._tagDown; if (td) { this._tagDown = null; d = null; this._tagAt = performance.now(); if (Math.hypot(ev.clientX - td.x, ev.clientY - td.y) <= 5 && td.it.onClick) td.it.onClick(td.it); return; } if (!d) return; const moved = Math.hypot(ev.clientX - d.x, ev.clientY - d.y) > 5 || performance.now() - d.t > 600; d = null; if (!moved && this.onPick) this.onPick(at(ev)); });
    cv.addEventListener('pointermove', ev => { if (ev.pointerType !== 'mouse' || ev.buttons) return; const id = at(ev); if (id !== this._hov) { this._hov = id; cv.style.cursor = id ? 'pointer' : ''; this.onHover && this.onHover(id); } });
    cv.addEventListener('pointerleave', () => { if (this._hov) { this._hov = null; cv.style.cursor = ''; this.onHover && this.onHover(null); } });
    cv.addEventListener('wheel', () => { this.touched = true; this._intro = false; }, { passive: true });
  }
}

/* ───────── ④ 모형 ─────────
   style 로 작품마다 생김새를 바꾼다:
     token   'page' 종이 | 'cube' 상자 | 'ball' 구슬
     paper   true 면 가는 물건(req)이 흰 종이(아니면 먹색)
     rest    물건이 상자 곁에서 쉬는 자리: 'top' | 'back' | 'path' | 없으면 앞
     scale   좁은 화면에서 요소를 줄이는 비율
     shape(n) 요소마다 {k:'drum'|'box', r, w, d, h, stack, grooves, color} 를 덮어쓴다
     zoneH   구역 단의 두께
   물건이 장치에 닿으면: 바닥의 초록 테가 한 바퀴 그려진다(sweep). 하는 일이 적힌 장치에서는 물건이 안으로 들어가고(work),
   일이 진행되는 동안 테가 그려졌다 지워지기를 되풀이한다(한 번에 560ms). 다음 단계에서 물건이 다시 나와 길을 간다.
   물건이 쉬는 자리(style.rest): 원통·벽은 늘 위. 상자는 'top' 위 | 'back' 뒤 | 'path' 들어온 길 위, 장치에 붙은 자리(나갈 때는 장치를 지나 반대편으로 나간다) | 없으면 앞 */
function blocks(style = {}) { return (stage, L) => {
  const g = stage.root, N = {}, links = [], toks = [], marks = [], tags = {}, K = L.narrow ? (style.scale || 1) : 1;
  const STONE = style.stone || 0xf3f1ea, OFF = 0xa5a299, WALL = 0x8b887f, ME = 0xd9e7dc, PATH = 0xf5f3ec, PATH_DASH = 0x77746c;
  L.zones.forEach(z => { const m = new THREE.Mesh(slab(z.w, z.d, style.zoneH || .014, .03, .004), stone(0xeae4d8)); m.position.set(z.x, 0, z.z); m.receiveShadow = true; m.castShadow = (style.zoneH || 0) > .03; g.add(m); });
  const ZH = (style.zoneH || .014);
  // 길: 판에 박은 띠. 지금 단계에서 지나가는 길은 먹색. 「없을 때의 길」(ghost)은 그 단계에서만 보인다
  L.links.forEach(l => { const col = l.dash ? PATH_DASH : PATH, mat = new THREE.MeshStandardMaterial({ color: col, roughness: .9 });
    const m = new THREE.Mesh(strip(l.pts, { w: l.dash ? .03 : .075, h: .008, y: ZH + (l.dash ? .001 : 0), dash: l.ghost ? [.035, .075] : l.dash ? [.09, .075] : null }), mat); m.receiveShadow = true; m.visible = !l.ghost; g.add(m);
    links.push({ ...l, mat, mesh: m, base: new THREE.Color(col), on: false }); });
  const tkind = style.token || 'ball', TS = L.narrow ? Math.max(.75, K) : 1;
  // 요소
  Object.values(L.N).forEach(n => {
    const o = Object.assign({ k: n.k === 'db' || n.k === 'dot' ? 'drum' : 'box', r: n.r, w: n.bw, d: n.bd, h: n.bh * (L.narrow ? 1 : n.k === 'box' ? 1.3 : n.k === 'wall' ? 1.5 : n.k === 'db' ? 1.15 : 1), grooves: n.k === 'db' ? 2 : 0 }, style.shape ? style.shape(n, L) || {} : {});
    const round = o.k === 'drum'; if (K !== 1) { o.r *= K; o.w *= K; o.d *= K; o.h *= K; } if (round) o.w = o.d = o.r * 2;
    const cx = n.x + n.ox, cz = n.z + n.oz, wall = n.k === 'wall', me = n.c === 'me';
    const y0 = L.zones.some(z => Math.abs(cx - z.x) < z.w / 2 && Math.abs(cz - z.z) < z.d / 2) ? ZH : 0;   // 구역 단 위에 있으면 그만큼 올라간다
    const grp = new THREE.Group(); grp.position.set(cx, y0, cz); g.add(grp);
    const base = new THREE.Color(o.color != null ? o.color : wall ? WALL : me ? ME : STONE), mat = stone(base.getHex());
    const geo = round ? drum(o.r, o.h, .02, o.grooves) : o.stack ? stack(o.w, o.d, o.h, o.stack, n.k === 'pill' ? Math.min(o.w, o.d) * .3 : .05) : slab(o.w, o.d, o.h, n.k === 'pill' ? Math.min(o.w, o.d) * .32 : wall ? .02 : .05, .016);
    const body = new THREE.Mesh(geo, mat); body.castShadow = body.receiveShadow = true; body.userData.id = n.id; grp.add(body); stage.picks.push(body);
    const top = new THREE.Group(); top.position.y = o.h; grp.add(top);
    const line = round ? circle(o.r - .045) : rect(o.w - .1, o.d - .1), ink = new THREE.MeshStandardMaterial({ color: INK, roughness: .85 });
    const ring = new THREE.Mesh(strip(line, { w: .026, h: .008, closed: true }), ink), dash = new THREE.Mesh(strip(line, { w: .026, h: .008, closed: true, dash: [.075, .06] }), ink);
    const k = Math.min(o.w, o.d) * .2, cross = new THREE.Mesh(merge([strip([[-k, -k], [k, k]], { w: .03, h: .008 }), strip([[-k, k], [k, -k]], { w: .03, h: .008 })]), ink);
    [ring, dash, cross].forEach(m => { m.visible = false; top.add(m); });
    const out = (m) => round ? circle(o.r + m, 64) : rect(o.w + m * 2, o.d + m * 2);
    // 「지금」 물건이 있는 자리: 바닥의 초록 테. 「제가 한 일」 블록은 늘 초록 테를 두른다
    const nowMat = new THREE.MeshBasicMaterial({ color: ACC, transparent: true, opacity: 0 }), nowPts = dense(out(.085)), now = new THREE.Mesh(strip(nowPts, { w: .038, h: .004, closed: true }), nowMat); now.position.y = .002; grp.add(now);
    if (me) { const m = new THREE.Mesh(strip(line, { w: .026, h: .008, closed: true }), new THREE.MeshBasicMaterial({ color: ACC })); top.add(m); }
    const pick = new THREE.Mesh(strip(out(.155), { w: .014, h: .004, closed: true }), new THREE.MeshBasicMaterial({ color: INK })); pick.position.y = .002; pick.visible = false; grp.add(pick);
    // 물건이 머무는 자리: 원통·벽·작은 받침은 위, 상자는 앞
    const onTop = round || wall || style.rest === 'top';
    N[n.id] = { n, o, round, wall, grp, body, top, mat, ring, dash, cross, now, nowMat, nowN: nowPts.length, pick, base, c: n.c || '', c0: n.c || '', note: '', sy: 1, tid: 0, col: base.clone(), onTop, cx, cz, y0,
      box: { x0: cx - o.w / 2, x1: cx + o.w / 2, z0: cz - o.d / 2, z1: cz + o.d / 2, h: () => y0 + o.h * N[n.id].sy } };
  });
  // 지나가는 물건
  const sheet = kind => { const c = document.createElement('canvas'); c.width = 120; c.height = 160; const x = c.getContext('2d'), dark = kind === 'req' && !style.paper; x.fillStyle = dark ? '#1b1b1a' : '#fff'; x.fillRect(0, 0, 120, 160);
    x.fillStyle = dark ? '#77746c' : '#8f8c84'; x.fillRect(16, 22, 46, 7); x.fillStyle = dark ? '#55524c' : '#cfcbc1'; [48, 64, 80].forEach((y, i) => x.fillRect(16, y, [88, 88, 60][i], 4));
    if (kind === 'res') { x.strokeStyle = '#151515'; x.lineWidth = 10; x.strokeRect(5, 5, 110, 150); }
    if (kind === 'bad') { x.strokeStyle = '#151515'; x.lineWidth = 8; x.setLineDash([14, 10]); x.strokeRect(5, 5, 110, 150); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const tmat = {}, tokMat = kind => tmat[kind] || (tmat[kind] = tkind === 'page' ? (() => { const s = new THREE.MeshStandardMaterial({ color: kind === 'req' && !style.paper ? INK : 0xffffff, roughness: .8 }), f = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .8, map: sheet(kind) }); return [s, s, f, s, s, s]; })()
    : new THREE.MeshStandardMaterial({ color: kind === 'res' ? 0xffffff : kind === 'bad' ? 0x9a978e : INK, roughness: kind === 'res' ? .6 : .5 }));
  const tgeo = tkind === 'page' ? new THREE.BoxGeometry(.34 * TS, .008, .45 * TS) : tkind === 'cube' ? new THREE.BoxGeometry(.2 * TS, .2 * TS, .2 * TS) : new THREE.SphereGeometry(.105 * TS, 32, 20);
  const TH = tkind === 'page' ? .03 : tkind === 'cube' ? .1 * TS + .004 : .105 * TS + .004;   // 놓였을 때 바닥에서 물건 중심까지
  // 쉬는 자리. 'path' 일 때는 dirs[id] (장치 가운데에서 쉬는 자리 쪽을 가리키는 축 방향)에 따라 들어온 길 위, 장치 바로 앞에 놓인다
  const dirs = {}, GAPR = (tkind === 'page' ? .32 : .17) * TS;
  const rest = id => { const o = N[id]; if (o.onTop) return new THREE.Vector3(o.n.x, o.y0 + o.o.h * o.sy + TH, o.n.z);
    if (style.rest === 'path') { const d = dirs[id] || [0, 1]; return d[0] ? new THREE.Vector3(o.cx + d[0] * (o.o.w / 2 + GAPR), o.y0 + TH, o.n.z) : new THREE.Vector3(o.n.x, o.y0 + TH, o.cz + d[1] * (o.o.d / 2 + GAPR)); }
    return new THREE.Vector3(o.cx, o.y0 + TH, o.cz + (style.rest === 'back' ? -1 : 1) * (o.o.d / 2 + GAPR)); };
  const axis = (p, q) => Math.abs(q[0] - p[0]) >= Math.abs(q[1] - p[1]) ? [Math.sign(q[0] - p[0]) || 1, 0] : [0, Math.sign(q[1] - p[1]) || 1];
  // b 에 닿을 물건이 쉴 쪽: a 에서 오는 길의 마지막 구간 쪽. 떠날 물건(out)은 b 로 가는 길의 첫 구간 쪽
  const face = (id, other, out) => { if (!N[id] || !N[other]) return; const P = L.along(id, other); dirs[id] = axis(P[0], P[1]); if (out) return; const Q = L.along(other, id), n = Q.length; dirs[id] = axis(Q[n - 1], Q[n - 2]); };
  // 장치 안쪽 자리: 하는 일이 진행되는 동안 물건이 들어가 있는 곳
  const inner = id => { const o = N[id], r = rest(id); return o.onTop ? r.clone().setY(r.y - 2 * TH - .05) : r.clone().lerp(new THREE.Vector3(o.cx, r.y, o.cz), style.rest === 'path' ? .5 : .6); };
  const size = (p, s) => { p.s = s; p.m.scale.setScalar(Math.max(.001, s)); p.m.visible = s > .02; };
  const addTok = (id, kind) => { const m = new THREE.Mesh(tgeo, tokMat(kind)); m.castShadow = true; const p = { m, at: id, kind, s: 1 }; m.position.copy(rest(id)); g.add(m); toks.push(p); return p; };
  const dropTok = p => { g.remove(p.m); const i = toks.indexOf(p); if (i >= 0) toks.splice(i, 1); };
  const clearToks = () => { toks.forEach(p => g.remove(p.m)); toks.length = 0; marks.forEach(m => g.remove(m)); marks.length = 0; };
  /* 「지금」 테. rp 가 0→1 이면 앞에서부터 그려지고, 1→2 이면 앞에서부터 지워진다(다 지워지면 0 으로 돌아간다).
     물건이 닿으면 한 바퀴 그려지고(560ms), 그 장치가 일하는 동안에는 그려졌다 지워지기를 되풀이하며, 물건이 떠나면 200ms 로 사라진다 */
  const ring = (o, p) => { const n = o.nowN, g = o.now.geometry; o.rp = p; if (p <= 1) g.setDrawRange(0, p >= 1 ? Infinity : 36 * Math.round(p * n)); else { const s = Math.min(n, Math.round((p - 1) * n)); g.setDrawRange(36 * s, 36 * (n - s)); } };
  const ringTo = (o, ms = 560) => { const my = o.sid = (o.sid || 0) + 1, from = o.rp >= 2 ? 0 : o.rp || 0; o.nowMat.opacity = 1; if (RM || from === 1) return ring(o, 1); return stage.tween(Math.max(120, ms * Math.abs(1 - from)), k => { if (o.sid === my) ring(o, from + (1 - from) * k); }, { e: glide }); };
  const sweep = id => { const o = N[id]; if (o) ringTo(o); };
  const spin = async id => { const o = N[id]; if (!o || RM) return; const my = o.sid = (o.sid || 0) + 1; o.nowMat.opacity = 1; o.spin = true;
    while (o.sid === my) { const from = o.rp >= 2 ? 0 : o.rp || 0, to = from < 1 ? 1 : 2;
      if (!await stage.tween(Math.max(120, 560 * (to - from)), k => { if (o.sid === my) ring(o, from + (to - from) * k); }, { e: glide })) break;
      if (o.sid !== my) return; if (to === 2) ring(o, 0);
      if (!await stage.wait(to === 1 ? 400 : 160)) break; }
    if (o.sid === my) o.spin = false; };
  const syncNow = (animate, later) => { Object.values(N).forEach(o => { const want = toks.some(p => p.at === o.n.id && !p.dead) ? 1 : 0, was = o.nowOn || 0; o.nowOn = want; tags[o.n.id] && tags[o.n.id].flag('now', !!want);
    if (!animate || RM) { o.sid = (o.sid || 0) + 1; o.spin = false; o.nowMat.opacity = want; ring(o, 1); return; }
    if (want && !was) { ring(o, 0); return ringTo(o); } if (want) { if (!(later && later.has(o.n.id)) && later) ringTo(o, 320); return; } if (!o.nowMat.opacity) return;
    const from = o.nowMat.opacity, my = o.sid = (o.sid || 0) + 1; stage.tween(200, k => { if (o.sid === my) o.nowMat.opacity = from * (1 - k); }, { e: E_OUT }); }); stage.dirty = true; };
  // 길 위의 점(막히는 요청은 블록 앞에서 멈춘다)
  const pathOf = (a, b, drop) => { const A = N[a], B = N[b], ra = [rest(a).x, rest(a).z], rb = [rest(b).x, rest(b).z], P = L.along(a, b).slice(), dot = (o, p, q) => (p[0] - o[0]) * (q[0] - o[0]) + (p[1] - o[1]) * (q[1] - o[1]);
    // 쉬는 자리가 길 위에 있으면 장치 가운데까지 갔다가 되돌아오지 않는다
    if (P.length > 1 && dot(P[0], ra, P[1]) > 1e-6) P.shift(); if (!drop && P.length > 1 && dot(P[P.length - 1], rb, P[P.length - 2]) > 1e-6) P.pop();
    const R = [ra, ...P, ...(drop ? [] : [rb])];
    const seg = R.slice(1).map((q, i) => Math.hypot(q[0] - R[i][0], q[1] - R[i][1])), len = Math.max(.001, seg.reduce((x, y) => x + y, 0));
    let stop = 1; if (drop) { const last = R[R.length - 1], prev = R[R.length - 2], alongX = Math.abs(last[0] - prev[0]) > Math.abs(last[1] - prev[1]); stop = Math.max(0, 1 - ((alongX ? B.o.w : B.o.d) / 2 + .2) / len); }
    const at = u => { let d = u * stop * len, i = 0; while (i < seg.length - 1 && d > seg[i]) d -= seg[i++]; const t = seg[i] ? d / seg[i] : 0; return [R[i][0] + (R[i + 1][0] - R[i][0]) * t, R[i][1] + (R[i + 1][1] - R[i][1]) * t]; };
    return { at, y0: rest(a).y, y1: drop ? ZH + TH + .06 : rest(b).y }; };
  const xMark = (x, y, z, animate) => { const k = .11 * TS, m = new THREE.Mesh(merge([strip([[-k, -k], [k, k]], { w: .035, h: .012 }), strip([[-k, k], [k, -k]], { w: .035, h: .012 })]), new THREE.MeshBasicMaterial({ color: INK })); m.position.set(x, y, z); m.rotation.x = -.9; g.add(m); marks.push(m); stage.dirty = true;
    if (animate && !RM) { m.scale.setScalar(.001); stage.tween(200, s => m.scale.setScalar(Math.max(.001, s)), { e: E_IN }); } };
  const paint = o => { o.mat.color.copy(o.col); o.mat.roughness = .93 - .38 * Math.max(0, 1 - o.col.r * 1.3); o.body.scale.y = o.sy; o.top.position.y = o.o.h * o.sy; toks.forEach(p => { if (p.at === o.n.id && !p.moving && !p.in) p.m.position.copy(rest(o.n.id)); }); };
  const colorOf = (o, c) => c === 'ok' || c === 'done' ? new THREE.Color(INK) : c === 'off' ? new THREE.Color(OFF) : o.wall && c === 'ng' ? new THREE.Color(INK) : o.wall && c === 'on' ? new THREE.Color(0x66625a) : c === 'me' ? new THREE.Color(ME) : o.base.clone();
  const api = {
    tags, N,
    box: id => N[id].box,
    reset() { Object.values(N).forEach(o => { o.rp = 1; o.c = o.c0; o.note = ''; o.tid++; o.busy = false; o.col.copy(o.base); o.sy = 1; o.ring.visible = o.dash.visible = o.cross.visible = false; paint(o); if (tags[o.n.id]) { tags[o.n.id].set(''); tags[o.n.id].el.classList.remove('inv'); } }); api.linksOff(); clearToks(); syncNow(false); stage.dirty = true; },
    // 상태를 바꾼다. 움직여 바꿀 때(animate) 이미 그 상태면 건드리지 않는다(단계가 바뀔 때 판을 다시 칠하지 않는다)
    setState(id, v, animate, ms = 200) { const o = N[id]; if (!o) return; const c = (v && typeof v === 'object' ? v.c : v) || o.c0, nm = (v && typeof v === 'object' && v.n) || '', ds = (v && typeof v === 'object' && v.d) || '', note = nm + '\n' + ds;
      if (animate && !RM && o.c === c && o.note === note && !o.busy) return;
      o.c = c; o.note = note; const t = tags[id]; if (t) { t.set(nm, ds); t.el.classList.toggle('inv', t.side === 'c' && (c === 'ok' || c === 'done' || (o.wall && (c === 'on' || c === 'ng')))); }
      o.ring.visible = c === 'on' && !o.wall; o.dash.visible = c === 'ng'; o.cross.visible = c === 'ng' && o.n.side !== 'c';   // 이름표가 윗면에 놓인 요소는 × 없이 점선 테만
      const to = colorOf(o, c), sy = c === 'off' ? .38 : 1, from = o.col.clone(), sy0 = o.sy, my = ++o.tid;
      if (!animate || RM) { o.busy = false; o.col.copy(to); o.sy = sy; paint(o); stage.dirty = true; return; }
      o.busy = true; stage.tween(ms, k => { if (o.tid !== my) return; o.col.copy(from).lerp(to, k); o.sy = sy0 + (sy - sy0) * k; paint(o); if (k >= 1) o.busy = false; }, { e: glide }); },
    note: id => N[id] ? N[id].note : '',
    linksOff() { links.forEach(l => { l.on = false; l.mat.color.copy(l.base); if (l.ghost) l.mesh.visible = false; l.tag && l.tag.el.classList.remove('on'); l.tag && l.tag.el.classList.toggle('gone', L.narrow); }); stage.dirty = true; },
    linkOn(a, b) { links.forEach(l => { if ((l.a === a && l.b === b) || (l.a === b && l.b === a)) { l.on = true; l.mat.color.set(INK); l.mesh.visible = true; if (l.tag) { l.tag.el.classList.add('on'); l.tag.el.classList.remove('gone'); } } }); stage.dirty = true; },
    links,
    setTokens(ids, kind) { clearToks(); ids.forEach(id => N[id] && addTok(id, kind)); syncNow(false); stage.dirty = true; },
    // 막힌 요청이 멈춘 자리에 × 를 둔다
    setDrops(list) { list.forEach(([a, b]) => { if (!N[a] || !N[b]) return; const p = pathOf(a, b, true), q = p.at(1); xMark(q[0], p.y1, q[1]); }); },
    settle() { const seen = new Set(); for (let i = toks.length - 1; i >= 0; i--) { const p = toks[i]; if (p.at == null) continue; if (seen.has(p.at)) { g.remove(p.m); toks.splice(i, 1); } else seen.add(p.at); } syncNow(true); },
    /* 물건을 ids 자리에 맞춘다(단계가 바뀔 때). 이미 그 자리에 있는 것은 그대로 두고(장치 안에 들어가 있는 것도), 남는 것은 200ms 로 사라지고, 없던 자리에는 320ms 로 나타난다.
       그래서 한 바퀴가 끝나 처음으로 돌아갈 때도 물건이 건너뛰지 않는다. 종류가 바뀌는 물건(요청→응답)은 제자리에서 바뀐다. later: 이번 단계에 일을 이어 갈 장치(테를 건드리지 않는다).
       돌려주는 값: 이 전환에 걸리는 시간(ms) */
    syncTokens(ids, kind, later) { let ms = 0; const want = new Set(ids.filter(id => N[id])), fade = p => { p.at = null; p.dead = true; const s0 = p.m.visible ? p.s : 0; if (s0 < .1) return dropTok(p); ms = Math.max(ms, 200); stage.tween(200, k => size(p, s0 * (1 - k)), { e: E_OUT, keep: true }).then(() => dropTok(p)); };
      marks.splice(0).forEach(m => stage.tween(200, k => m.scale.setScalar(Math.max(.001, 1 - k)), { e: E_OUT, keep: true }).then(() => g.remove(m)));
      toks.slice().forEach(p => { if (p.dead) return; if (p.moving || p.at == null || !want.has(p.at) || (!p.in && p.s < 1)) return fade(p); want.delete(p.at);
        if (p.kind === kind) return; p.kind = kind; if (p.in && !p.m.visible) { p.m.material = tokMat(kind); return; }
        ms = Math.max(ms, 320); stage.tween(120, k => size(p, 1 - k), { e: E_OUT }).then(ok => { p.m.material = tokMat(kind); if (ok) stage.tween(200, k => size(p, k), { e: E_IN }); else size(p, 1); }); });
      want.forEach(id => { const p = addTok(id, kind); size(p, 0); ms = Math.max(ms, 320); stage.tween(320, k => size(p, k), { e: E_IN }); });
      syncNow(true, later || new Set()); stage.dirty = true; return RM ? 0 : ms; },
    has: id => toks.some(p => p.at === id && !p.moving && !p.dead),
    sweep, spin,
    /* 그 장치가 일을 시작한다(work): 물건이 장치 안으로 들어가고(200ms) 테가 돌기 시작한다. 벽(방화벽)은 물건이 위에 선 채로 테만 돈다.
       leave 는 그 반대: 테가 멈추고 물건이 다시 나온다(320ms). 끝나면 true, 장면이 바뀌어 멈추면 false */
    async work(id) { const o = N[id], ps = toks.filter(p => p.at === id && !p.moving && !p.dead); if (!o || RM || !ps.length) return true;
      spin(id); const go = ps.filter(p => !(p.in && !p.m.visible)); if (o.wall || !go.length) return true;
      const b = inner(id), from = go.map(p => ({ p, a: p.m.position.clone(), s: p.s })); go.forEach(p => { p.in = true; });
      if (!await stage.tween(200, k => from.forEach(f => { f.p.m.position.lerpVectors(f.a, b, k); size(f.p, f.s + (.06 - f.s) * k); }), { e: E_OUT })) return false;
      go.forEach(p => { p.m.visible = false; }); return true; },
    async leave(id) { const o = N[id], ps = toks.filter(p => p.at === id && p.in && !p.dead); if (!o) return true; if (o.spin) { o.sid++; o.spin = false; } if (RM || !ps.length) return true;
      const a = rest(id), from = ps.map(p => ({ p, b: p.m.position.clone(), s: p.m.visible ? p.s : .06 })); ps.forEach(p => { p.m.visible = true; });
      const ok = await stage.tween(320, k => from.forEach(f => { f.p.m.position.lerpVectors(f.b, a, k); size(f.p, f.s + (1 - f.s) * k); }), { e: E_IN });
      if (ok) ps.forEach(p => { p.in = false; size(p, 1); p.m.position.copy(rest(id)); }); return ok; },
    hopLen(a, b, drop) { if (!N[a] || !N[b]) return 0; const P = pathOf(a, b, drop); let len = 0, q0 = P.at(0); for (let i = 1; i <= 16; i++) { const q = P.at(i / 16); len += Math.hypot(q[0] - q0[0], q[1] - q0[1]); q0 = q; } return len; },
    // 물건이 a 에서 b 로 길을 따라 간다. set(0..1) 로 자리를 옮기고 end() 로 마친다
    face,
    hopBegin(a, b, kind, drop) { if (!N[a] || !N[b]) return { set() {}, end() {} }; if (!drop) face(b, a);
      let p = toks.find(p => p.at === a && !p.moving && !p.dead); if (!p) p = addTok(a, kind); p.in = false; p.m.position.copy(rest(a)); if (p.kind !== kind || p.swap) { p.kind = kind; p.swap = false; p.m.material = tokMat(kind); } size(p, 1); p.moving = true; p.at = null; syncNow(true);
      const path = pathOf(a, b, drop), lift = tkind === 'page' ? .22 : .12; let done = false;
      return { set: k => { const q = path.at(k); p.m.position.set(q[0], path.y0 + (path.y1 - path.y0) * k + lift * Math.sin(Math.PI * k), q[1]); if (tkind === 'page') p.m.rotation.x = -.22 * Math.sin(Math.PI * k); },
        end: () => { if (done) return; done = true; p.moving = false; p.m.rotation.set(0, 0, 0); if (drop) { const q = path.at(1); dropTok(p); xMark(q[0], path.y1, q[1], true); } else { p.at = b; p.m.position.copy(rest(b)); } stage.dirty = true; } }; },
    tokens: () => toks.filter(p => !p.dead).map(p => p.at),
    // 처음 쓰는 재질을 미리 한 번 그려 둔다(단계 도중에 처음 그리면 그 순간 화면이 멈칫한다)
    warm() { const id = Object.keys(N)[0]; ['req', 'res', 'bad'].forEach(k => addTok(id, k)); xMark(0, .1, 0); Object.values(N).forEach(o => { o.ring.visible = o.dash.visible = o.cross.visible = true; o.nowMat.opacity = .5; ring(o, .5); ring(o, 1.5); }); links.forEach(l => { l.mesh.visible = true; }); stage.renderer.render(stage.scene, stage.camera); api.reset(); },
    select(id) { Object.values(N).forEach(o => { o.pick.visible = o.n.id === id; }); stage.dirty = true; },
    hover(id) { Object.values(N).forEach(o => { o.grp.position.y = o.y0 + (o.n.id === id ? .018 : 0); }); stage.dirty = true; },
  };
  return api;
}; }

/* ───────── ⑤ 장면 진행 ─────────
   사이트 안(iframe)에 실리면 기존 오브제와 같은 약속을 지킨다: 주소 ?embed=1, 밖으로 obj-core·obj-step, 안으로 pause·resume */
function mount(root, S, makeModel, opt = {}) {
  const emb = parent !== window || Q.has('embed'), thumb = Q.has('thumb'), post = m => { if (parent === window) return; try { parent.postMessage(m, location.origin); } catch (e) {} };
  const narrow = innerWidth < 640, plays = S.plays, H = document.documentElement;
  root.classList.add('o3'); if (emb) H.classList.add('emb', 'wall'); if (narrow) H.classList.add('narrow'); if (thumb) H.classList.add('thumb');
  const tk = opt.style && opt.style.token || 'ball', paper = opt.style && opt.style.paper;
  root.innerHTML = `<header class="o3-hd"><h1>${esc(S.title)}</h1></header>
  <div class="o3-tabs" role="tablist" aria-label="장면">${plays.map((p, i) => `<button type="button" role="tab" data-i="${i}">${esc(p.t)}</button>`).join('')}</div>
  <div class="o3-main">
    <div class="o3-stage">
      <p class="o3-key k-${tk}${paper ? ' k-paper' : ''}">${(S.key || []).map(([c, t]) => `<span><i class="${c}"></i>${esc(t)}</span>`).join('')}${S.sw ? `<span class="sw">${esc(S.sw.hint)}</span>` : ''}</p>
      <div class="o3-ctl"><span class="turn">끌어서 돌려 보기</span>${parent !== window ? '<span class="zk">Ctrl + 휠로 크게 보기</span>' : ''}<button type="button" class="home">처음 각도로</button></div>
    </div>
    <div class="o3-say"><span class="n"><span class="t"></span><i class="bar"></i></span><div class="tx"><p class="p" aria-live="polite"></p><div class="info" hidden></div></div>
      <div class="nav"><button type="button" class="prev" aria-label="이전 단계">이전</button><button type="button" class="next" aria-label="다음 단계">다음</button><button type="button" class="auto" aria-pressed="false">자동으로 넘기기</button></div></div>
    <aside class="o3-card"><h2></h2><p class="gist"></p><h3>핵심 개념</h3><dl></dl></aside>
  </div>`;
  if (narrow) root.querySelector('.o3-say').append(root.querySelector('.o3-key'));   // 좁은 화면: 범례는 무대 밖, 단계 문장과 넘김 단추 아래
  else if (emb && !thumb) { const c = document.createElement('div'); c.className = 'o3-corner'; root.querySelector('.o3-stage').append(c); c.append(root.querySelector('.o3-key'), root.querySelector('.o3-ctl')); }   // 사이트 안: 범례, 돌려 보기 안내, 「처음 각도로」 단추를 위 오른쪽 한곳에 모은다
  const $ = s => root.querySelector(s), stageEl = $('.o3-stage'), tabs = [...root.querySelectorAll('.o3-tabs button')];
  const sayN = $('.o3-say .n .t'), bar = $('.o3-say .n .bar'), sayP = $('.o3-say .p'), infoEl = $('.o3-say .info'), card = $('.o3-card');
  const L = layout(S, narrow);
  // 물건이 오가는 장치(받침을 둘 곳)
  { const v = L.visit = new Set(), eat = sts => (sts || []).forEach(st => (st.go || []).forEach(g => (Array.isArray(g[0]) ? g : [g]).forEach(h => { v.add(h[0]); v.add(h[1]); }))); plays.forEach(p => eat(p.steps)); if (S.sw) Object.values(S.sw.cases || {}).forEach(c => eat(c.steps)); }
  if (opt.side && !L.narrow) for (const id in opt.side) if (L.N[id]) L.N[id].side = opt.side[id];
  const view = thumb ? { yaw: -.62, polar: 1.02 } : (narrow ? opt.viewNarrow : opt.view) || (narrow ? { yaw: -.08, polar: .4 } : { yaw: -.27 });
  const fit = thumb ? { x: .78, top: .8, bottom: .6 } : narrow ? (opt.fit && opt.fit.narrow) || { x: .97, top: .9, bottom: .84, low: -.2 } : (opt.fit && opt.fit.wide) || { x: .95, xs: emb ? .11 : 0, top: emb ? .74 : .8, bottom: emb ? .98 : .9, low: emb ? -.3 : -.9 };
  const stage = new Stage(stageEl, { board: L.board, label: S.title, view, fit, form: opt.form, bare: thumb });   // 목록의 작은 그림은 바닥 그림자 없이 물체만
  if (narrow) { stage.canvas.style.touchAction = 'pan-y'; stageEl.classList.add('flat'); stage.avoid = [root.querySelector('.o3-ctl')]; }   // 좁은 화면은 위에서 내려다보는 배치라 윗면 이름표를 요소 폭에 맞추지 않는다   // 좁은 화면: 세로로 미는 것은 페이지 스크롤에 넘긴다
  if (emb && !narrow && !thumb) { stage.safeTop = 48; stage.avoid = [root.querySelector('.o3-tabs'), root.querySelector('.o3-corner')]; }
  const model = makeModel(stage, L);
  // 좁은 무대(폭 760px 아래): 장치 옆에 한 줄 설명을 놓을 자리가 없어, 판 아래 왼쪽에 「장치 · 하는 일」과 설명을 적는다
  let cap = null; if (!thumb) { cap = document.createElement('p'); cap.className = 'o3-cap'; cap.hidden = true; stageEl.append(cap); stage.avoid = [...(stage.avoid || []), cap]; }
  // 넓은 무대에서도 이름표 옆에 설명을 놓을 자리가 없으면(nod) 이 줄이 대신 보여 준다
  let capId = null;
  const capSync = () => { if (!cap) return; const t = capId && model.tags[capId], on = !!t && (stage.tight || t.el.classList.contains('nod') || t.el.classList.contains('off')); if (cap.hidden === on) { cap.hidden = !on; stage.dirty = true; } };
  const capSet = (id, v) => { if (!cap) return; capId = id && v && v.d && L.N[id] ? id : null; if (capId) cap.innerHTML = `<b>${esc(L.N[id].t)} · ${esc(v.n || '')}</b><span>${esc(v.d)}</span>`; capSync(); };
  stage.onTags = capSync;
  // 좁은 화면: 내용 높이를 바깥 화면에 알려 무대 띠가 그 높이에 맞게 한다
  if (emb && narrow && 'ResizeObserver' in window) new ResizeObserver(() => post({ type: 'obj-size', h: Math.ceil(root.getBoundingClientRect().height) })).observe(root);
  /* 좁은 화면(단계 문장 아래에 넘김 단추가 놓이는 폭): 단계마다 문장 줄 수가 달라도 높이와 단추 자리가 바뀌지 않게, 가장 긴 문장의 높이만큼 자리를 미리 잡는다.
     판 아래 설명 상자(.o3-cap)도 가장 긴 것의 높이를 재어, 무대 아래쪽에 그만큼의 띠를 비우고 판을 그 위에 맞춘다(설명 상자와 「처음 각도로」 단추가 모형을 가리지 않게) */
  const reserve = () => { if (thumb || !(narrow || (emb && innerWidth < 860))) return;
    const tx = $('.o3-say .tx'), sts = [...plays, ...(SW ? Object.values(SW.cases || {}) : [])], probe = (el, host) => { const c = el.cloneNode(false); c.removeAttribute('aria-live'); c.setAttribute('aria-hidden', 'true'); c.hidden = false; c.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none'; host.append(c); return c; };
    if (!root.classList.contains('info-open')) { tx.style.position = 'relative'; const c = probe(sayP, tx); c.style.left = c.style.right = '0'; let h = 0; sts.forEach(p => p.steps.forEach(st => { c.textContent = st.say; h = Math.max(h, c.getBoundingClientRect().height); })); c.remove(); if (h) tx.style.minHeight = Math.ceil(h) + 'px'; }
    if (cap && narrow) { const c = probe(cap, stageEl); let h = 0; const eat = set => { for (const id in set || {}) { const v = set[id]; if (v && v.d && L.N[id]) { c.innerHTML = `<b>${esc(L.N[id].t)} · ${esc(v.n || '')}</b><span>${esc(v.d)}</span>`; h = Math.max(h, c.offsetHeight); } } };
      sts.forEach(p => { eat(p.start); p.steps.forEach(st => { eat(st.pre); eat(st.set); }); }); c.remove(); h = Math.max(h, 44) + 6;
      if (stage.padB !== h) { stage.padB = h; stageEl.style.setProperty('--o3-band', h + 'px'); stage.resize(); } } };

  let lastMs = 0, pi = 0, si = 0, auto = false, timer = 0, open = null, token = 0, paused = false, own = null, cardKey = null, barA = null;
  const trace = [], holds = new Set();
  // 머무는 시간: 문장을 읽는 데 걸리는 시간(1.2초 + 글자당 75ms, 3.2~9초). 남은 시간은 단계 번호 아래 가는 줄로 보인다
  const readMs = say => Math.max(3200, Math.min(9000, 1200 + 75 * String(say || '').length));
  const barRun = ms => { if (barA) barA.cancel(); barA = null; if (!auto || paused || RM || !bar.animate || ms <= 0) return; barA = bar.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: ms, easing: 'linear', fill: 'forwards' }); };
  const SW = S.sw || null, down = new Set(), now = () => own || plays[pi];
  const INFO = S.info || {};
  const infoHtml = (k, head) => { const v = INFO[k]; return `${head ? `<p><b>${esc(v.t || k)}</b>${esc(v.d)}</p>` : ''}${v.why ? `<p class="why"><b>왜 쓰나</b>${v.why.map(x => `<span>${esc(x)}</span>`).join('')}</p>` : ''}${v.no ? `<dl><div><dt>없을 때</dt><dd>${esc(v.no)}</dd></div><div><dt>있을 때</dt><dd>${esc(v.yes)}</dd></div></dl>` : ''}`; };
  const mark = f => stage.tags.forEach(t => t.el.classList.toggle('pick', f(t)));
  const closeInfo = () => { if (!open) return; open = null; infoEl.hidden = true; root.classList.remove('info-open'); model.select(null); mark(() => false); paintN(); };
  const paintN = () => { sayN.textContent = open ? '설명' : `${own ? '직접 바꿈' : '단계'} ${si + 1} / ${now().steps.length}`; };
  const show = (key, html) => { setAuto(false); open = key; infoEl.innerHTML = html + '<button type="button" class="x">닫기</button>'; infoEl.hidden = false; root.classList.add('info-open'); paintN(); };
  // 요소를 누르면 그 요소의 설명. 따로 풀이가 있는 요소(S.info)는 왜 쓰는지도 함께 보인다
  const showNode = id => { const n = L.N[id]; if (!n || !(n.d || n.ik)) return; if (open === 'n:' + id) return closeInfo(); closeInfo();
    show('n:' + id, `<p><b>${esc(n.t)}</b>${esc(n.d || '')}</p>${n.ik ? infoHtml(n.ik, n.ik !== n.t || !n.d) : ''}`); model.select(id); mark(t => t.id === id); };
  const showInfo = k => { if (!INFO[k]) return; if (open === 'i:' + k) return closeInfo(); closeInfo(); show('i:' + k, infoHtml(k, true)); mark(t => t.info === k); };
  infoEl.addEventListener('click', ev => ev.target.closest('.x') && closeInfo());
  // 직접 바꿔 보기(S.sw): 정해진 요소를 누르면 멈추거나 다시 켜지고, 멈춘 조합에 맞는 장면(sw.cases)이 돈다
  const flip = id => { down.has(id) ? down.delete(id) : down.add(id); const on = SW.nodes.filter(x => down.has(x)); own = on.length ? SW.cases[on.join(',')] || SW.cases[on[0]] : null; setAuto(false); enter(pi, 0, true); };
  const press = id => { const n = L.N[id]; if (!n) return; if (!n.ik && SW && SW.nodes.includes(id)) return flip(id); showNode(id); };
  stage.onPick = id => id ? press(id) : closeInfo();
  stage.onHover = id => { model.hover(id); stage.tags.forEach(t => t.el.classList.toggle('hov', !!id && t.id === id)); hold('hover', !!id); };
  // 이름표: 요소, 길 위의 동작, 구역
  Object.values(L.N).forEach(n => { n.ik = INFO[n.info] ? n.info : INFO[n.t] ? n.t : null; const b = model.box(n.id); stage.obst.push(b);
    const t = stage.tag({ name: n.t, sub: n.s, box: b, side: n.side, prio: 3, cls: (n.side === 'c' ? 'on-top' : '') + (n.ik ? ' has-info' : ''), onClick: () => press(n.id) }); t.id = n.id; if (SW && SW.nodes.includes(n.id) && !n.ik) t.el.setAttribute('aria-pressed', 'false'); t.el.setAttribute('aria-label', `${n.t}. ${n.d || ''}`); model.tags[n.id] = t; });
  model.links.forEach(l => { if (!l.act) return; const has = !!INFO[l.act];
    const t = stage.tag({ name: l.act, prio: 2, cls: 'act' + (has ? ' has-info' : ''), onClick: () => showInfo(l.act), cands: (st, it) => { const out = [], w = it.w, h = it.hh, put = (x, y) => out.push([x - w / 2, y - h / 2, x + w / 2, y + h / 2]);
      if (l.at && L.N[l.at[0]]) { const o = st.rectOf(model.box(l.at[0])), e = (l.at[2] || 0) * .5; l.at[1] === 'up' ? put(o.c[0] + (l.at[3] || 0), o.r[1] - 8 - h / 2 - e) : put(o.c[0] + (l.at[3] || 0), o.r[3] + 8 + h / 2 + e); }
      const segs = l.pts.slice(1).map((p, i) => [l.pts[i], p, Math.hypot(p[0] - l.pts[i][0], p[1] - l.pts[i][1])]).sort((a, b) => b[2] - a[2]);
      for (const [a, b] of segs) for (const f of [.5, .3, .7]) { const p = st.px(a[0] + (b[0] - a[0]) * f, .02, a[1] + (b[1] - a[1]) * f); for (const e of [14, 28, 46, 66]) { put(p[0], p[1] - e); put(p[0], p[1] + e); put(p[0] + w / 2 + e - 4, p[1]); put(p[0] - w / 2 - e + 4, p[1]); } }
      return out; } }); t.info = l.act; l.tag = t; if (!has) t.el.tabIndex = -1; });
  L.zones.forEach(z => { const has = !!INFO[z.t]; const t = stage.tag({ name: z.t, prio: 1, cls: 'zone' + (has ? ' has-info' : ''), onClick: () => showInfo(z.t), cands: (st, it) => z.spots.map(s => { const p = st.px(s[0], .02, s[1]); return [p[0] - it.w / 2, p[1] - it.hh / 2, p[0] + it.w / 2, p[1] + it.hh / 2]; }) }); t.info = z.t; if (!has) t.el.tabIndex = -1; });

  // 한 줄 설명은 가장 최근에 바뀐 장치에만 보인다(cur). 여러 장치의 설명이 한꺼번에 떠 있지 않게
  const apply = (set, animate, ms) => { if (Object.keys(set || {}).some(id => L.N[id] && set[id] && set[id].d)) { stage.tags.forEach(t => t.flag('cur', false)); }
    for (const id in set || {}) if (L.N[id]) { model.setState(id, set[id], animate, ms); model.tags[id] && model.tags[id].flag('cur', true); if (set[id] && set[id].d) capSet(id, set[id]); } };
  const memo = v => !!(v && typeof v === 'object' && v.n);
  // 한 단계의 이동: 차례로 가는 묶음들, 묶음 안은 동시에. 막히는 요청(drop)은 도착하지 않는다
  const hopsOf = st => (st.go || []).map((g, gi, all) => (Array.isArray(g[0]) ? g : [g]).map(h => ({ a: h[0], b: h[1], drop: (h[2] || (st.end && gi === all.length - 1 ? st.end : '')) === 'drop' })));
  const dests = grp => [...new Set(grp.filter(h => !h.drop).map(h => h.b))], srcs = grp => [...new Set(grp.map(h => h.a))], drops = gs => gs.flat().filter(h => h.drop).map(h => [h.a, h.b]);
  const paintCard = () => { const p = plays[pi], A = (S.at || {})[p.t] || {}; root.classList.toggle('own', !!own);
    card.querySelector('h2').textContent = p.q || p.t; card.querySelector('.gist').textContent = p.gist || '';
    card.querySelector('dl').innerHTML = (p.flow || []).map(([n, t]) => `<div data-at="${(A[n] || []).join(',')}"><dt>${esc(n)}</dt><dd>${esc(t)}</dd></div>`).join(''); card.querySelector('h3').hidden = !(p.flow || []).length;
    const D = S.defs || {}, df = n => D[n] || (INFO[n] && INFO[n].d) || '';
    post({ type: 'obj-core', play: p.t, q: p.q, gist: own ? '' : p.gist, work: p.work, flow: (p.flow || []).map(([n, t]) => [n, t, A[n] || []]), more: (p.more || []).map(n => [n, df(n)]), core: own ? [] : (p.core || []).map(x => { const k = x.indexOf(': '), nm = !D[x] && !INFO[x] && k > 0 ? x.slice(0, k) : x; return [nm, df(nm), A[nm] || []]; }) }); };
  const paintStep = () => { const p = now(), st = p.steps[si]; paintN(); sayP.textContent = st.say;
    tabs.forEach((b, j) => b.setAttribute('aria-selected', !own && j === pi));
    if (SW) SW.nodes.forEach(id => model.tags[id] && model.tags[id].el.hasAttribute('aria-pressed') && model.tags[id].el.setAttribute('aria-pressed', down.has(id)));
    card.querySelectorAll('dl > div').forEach(d => d.classList.toggle('now', d.dataset.at.split(',').includes(String(si + 1))));
    $('.prev').disabled = si === 0 && (pi === 0 || !!own); post({ type: 'obj-step', step: si + 1 }); };

  /* 단계에 들어간다. 앞 단계까지의 모습을 만들고 지금 단계를 움직여 보여 준다.
     움직일 때(animate)는 판을 다시 칠하지 않는다: 지금 모습에서 달라지는 장치와 물건만 바꾼다(R17).
     한 단계의 차례: 설명 문장이 바뀜 → ① 출발하는 장치가 하는 일(pre) → ② 길 한 구간씩 이동(구간마다 560~800ms) → ③ 도착한 장치가 하는 일(set) → 읽을 시간만큼 머묾(R19) */
  async function enter(p, s, animate = true) {
    clearTimeout(timer); stage.cancel(); barRun(0); const my = ++token; pi = p; si = s; const play = now(); if (open) closeInfo();
    if (cardKey !== play) { cardKey = play; paintCard(); }
    const B = {}, put = set => { for (const id in set || {}) B[id] = set[id]; }; put(play.start); let at = [], kind = 'req';
    const came = {};   // 물건이 어느 장치에서 와서 거기 있는가(쉬는 쪽을 정한다)
    for (let k = 0; k < s; k++) { const st = play.steps[k], gs = hopsOf(st); put(st.pre); if (gs.length) { at = dests(gs[gs.length - 1]); kind = st.tok || 'req'; gs[gs.length - 1].forEach(h => { if (!h.drop) came[h.b] = h.a; }); } put(st.set); }
    const st = play.steps[s], gs = hopsOf(st);
    if (gs.length) { at = srcs(gs[0]); kind = st.tok || 'req'; }
    at.forEach(id => { if (came[id]) model.face(id, came[id]); else if (!model.has(id)) { const h = gs.length && gs[0].find(h => h.a === id); if (h) model.face(id, h.b, true); } });
    const lit = () => gs.flat().forEach(h => model.linkOn(h.a, h.b));
    stage.tags.forEach(t => t.flag('cur', false)); capSet(null);
    if (!animate || RM) { model.reset(); apply(B); stage.tags.forEach(t => t.flag('cur', false)); capSet(null); model.linksOff(); model.setTokens(at, kind); paintStep(); apply(st.pre); lit(); if (gs.length) { gs[gs.length - 1].forEach(h => { if (!h.drop) model.face(h.b, h.a); }); model.setTokens(dests(gs[gs.length - 1]), kind); model.setDrops(drops(gs)); } apply(st.set); }
    else {
      const T0 = performance.now(), ok = v => v && my === token, all = (ids, f) => Promise.all(ids.map(f)).then(a => a.every(Boolean));
      const pre = Object.keys(st.pre || {}).filter(id => L.N[id] && memo(st.pre[id]) && at.includes(id));   // 물건이 있는 장치가 하는 일
      const last = gs.length ? dests(gs[gs.length - 1]) : at, post = last.filter(id => L.N[id] && (memo((st.set || {})[id]) || (memo((st.pre || {})[id]) && !pre.includes(id))));   // 물건이 닿은 장치가 하는 일
      const hops = gs.map(grp => Math.round(Math.max(HOP[0], Math.min(HOP[1], 420 * Math.max(...grp.map(h => model.hopLen(h.a, h.b, h.drop)))))));
      for (const id in L.N) model.setState(id, id in B ? B[id] : '', true, 320);   // 앞 단계까지의 모습: 달라진 장치만 320ms 로 바뀐다
      model.linksOff(); paintStep(); lit();   // 문장과 길 표시는 움직임과 같은 순간에 바뀐다
      const swapMs = model.syncTokens(at, kind, new Set(gs.length ? pre : [...pre, ...post]));
      // 머무는 시간을 먼저 정해 둔다: 문장을 읽는 시간과 움직임이 끝난 뒤 0.9초 가운데 긴 쪽. 출발하는 장치의 일은 그 시간의 4할쯤 보여 준 뒤 길을 떠난다
      const read = readMs(st.say), lead = pre.length && gs.length ? Math.max(1200, Math.min(3000, read * .4)) : 0;
      const motion = swapMs + lead + (gs.length ? 320 + hops.reduce((a, b) => a + b, 0) : 0) + (post.length ? 760 : 0);
      const total = Math.max(read, motion + 900, st.hold ? st.hold + 1600 : 0); barRun(total);
      if (swapMs && !ok(await stage.wait(swapMs))) return;
      apply(st.pre, true);
      if (pre.length) { if (!ok(await all(pre, id => model.work(id)))) return; if (lead && !ok(await stage.wait(lead - 200))) return; }
      if (gs.length && !ok(await all(srcs(gs[0]), id => model.leave(id)))) return;
      for (let gi = 0; gi < gs.length; gi++) { const hs = gs[gi].map(h => model.hopBegin(h.a, h.b, kind, h.drop)), t1 = performance.now();
        const done = await stage.tween(hops[gi], k => hs.forEach(h => h.set(k)), { e: glide }); if (!ok(done)) return;
        hs.forEach(h => h.end()); model.settle(); trace.push({ k: 'hop', a: gs[gi][0].a, b: gs[gi][0].b, plan: hops[gi], ms: Math.round(performance.now() - t1) }); if (trace.length > 400) trace.shift(); }
      apply(st.set, true);
      if (post.length && !ok(await all(post, id => model.work(id)))) return;
      lastMs = Math.round(performance.now() - T0);
      if (auto && !paused && my === token) timer = setTimeout(() => { if (my !== token || !auto) return; step(1, true); }, Math.max(900, T0 + total - performance.now()));
    }
  }
  // 자동 넘김은 지금 장면 안에서만 돈다(읽고 있는 글이 저절로 다른 장면으로 바뀌지 않게)
  const step = (d, byAuto) => { if (!byAuto) setAuto(false); const n = now().steps.length; let s = si + d, p = pi;
    if (byAuto || (own && s >= n)) s = (s + n) % n; else if (own && s < 0) return; else if (s >= n) { p = (pi + 1) % plays.length; s = 0; } else if (s < 0) { if (pi === 0) return; p = pi - 1; s = plays[p].steps.length - 1; }
    return enter(p, s, d > 0); };
  const setAuto = on => { auto = on && !RM; clearTimeout(timer); if (!auto) barRun(0); const b = $('.auto'); b.setAttribute('aria-pressed', auto); if (RM) b.hidden = true; };
  tabs.forEach(b => b.addEventListener('click', () => { setAuto(false); down.clear(); own = null; enter(+b.dataset.i, 0); }));
  $('.prev').addEventListener('click', () => step(-1)); $('.next').addEventListener('click', () => step(1));
  $('.auto').addEventListener('click', () => { const on = !auto; setAuto(on); if (on) { barRun(900); timer = setTimeout(() => step(1, true), 900); } });
  $('.home').addEventListener('click', () => stage.goHome());
  addEventListener('keydown', ev => { if (ev.altKey || ev.ctrlKey || ev.metaKey || /^(INPUT|TEXTAREA|SELECT)$/.test(ev.target.tagName)) return;
    if (ev.key === 'ArrowRight') { ev.preventDefault(); step(1); } else if (ev.key === 'ArrowLeft') { ev.preventDefault(); step(-1); } else if (ev.key === 'Escape') closeInfo(); });
  // 자동 넘김을 잠시 세운다. 까닭(why)이 하나라도 남아 있으면 넘어가지 않는다: 화면 밖(host), 탭이 가려짐(hidden), 장치나 설명 위에 마우스(hover), 판을 돌리는 중(turn)
  const hold = (why, on) => { on ? holds.add(why) : holds.delete(why); const p = holds.size > 0; if (p === paused) return; paused = p; clearTimeout(timer); barRun(0); if (!p && auto) { barRun(1500); timer = setTimeout(() => step(1, true), 1500); } };
  document.addEventListener('visibilitychange', () => hold('hidden', document.hidden));
  addEventListener('message', ev => { const t = ev.data && ev.data.type; if (t === 'pause') hold('host', true); else if (t === 'resume') hold('host', false); });
  stage.onTurn = on => hold('turn', on);
  { const say = $('.o3-say .tx'); say.addEventListener('pointerenter', ev => ev.pointerType === 'mouse' && hold('hover-say', true)); say.addEventListener('pointerleave', () => hold('hover-say', false)); }
  let wasNarrow = narrow, wasW = innerWidth; addEventListener('resize', () => { if ((innerWidth < 640) !== wasNarrow) return location.reload(); if (innerWidth !== wasW) { wasW = innerWidth; reserve(); } });
  reserve(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(reserve);

  setAuto(opt.auto !== false && !Q.has('still') && !thumb);
  model.warm(); enter(0, 0, false); if (!thumb && !Q.has('still')) stage.intro();
  if (auto) { barRun(1500); timer = setTimeout(() => enter(0, 0, true), 1500); }
  return { stage, model, L, enter, step, flip, trace, get state() { return { pi, si, auto, paused, lastMs, own: !!own, steps: now().steps.length }; } };
}

/* ───────── ⑥ 입구 ─────────
   작품 폴더의 model.js 가 KIT3D.start({ style, side, view, ... }) 한 줄로 부른다. 3D 를 그릴 수 없으면 index.html 의 o3Fallback 이 기존 평면 그림으로 바꾼다 */
function start(opt = {}) {
  if (window.__o3flat) return null;
  try { const ui = mount(document.getElementById('o'), window.SCENE, blocks(opt.style || {}), opt); window.__o3 = ui; return ui; }
  catch (e) { console.warn('3D 모형을 그릴 수 없어 평면 그림으로 바꿉니다.', e && e.message); window.o3Fallback && window.o3Fallback(); return null; }
}
window.KIT3D = { RM, INK, ACC, ease, easeIO, bez, glide, HOP, merge, strip, slab, drum, stack, circle, rect, speckle, stone, layout, Stage, blocks, mount, start };
})();
