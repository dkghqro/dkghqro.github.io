// 입체 오브제 공통 틀. 빌드 없이 쓰는 전역 스크립트다.
// vendor/three/three.bundle.min.js 가 먼저 읽혀 있어야 한다. 내보내는 것은 window.KIT3D
// 나뉜 것: ① 도형 도우미 ② 자리 계산(layout: 기존 SCENE 의 nodes·links·zones·tall 을 3D 좌표로)
// ③ 전시실(Stage: 렌더러, 전시대, 조명, 그림자, 돌려 보기, 이름표 투영, 누르기) ④ 모형(blocks: 상자·낮은 판·원통·벽·원판, 길, 지나가는 물건, 상태)
// ⑤ 장면 진행(mount: 탭, 단계, 키보드, 설명 줄, 안내판, 사이트와 주고받는 메시지) ⑥ start: 작품 폴더의 model.js 가 부르는 입구
(() => {
const THREE = window.THREE, OrbitControls = THREE.OrbitControls;
const Q = new URLSearchParams(location.search);
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const INK = 0x1b1b1a, ACC = 0x0a6b45;
const ease = t => 1 - Math.pow(1 - t, 3);
const easeIO = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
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
  constructor(host, { board, view, label, fit }) {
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
    const bm = stone(0xdad3c5); bm.map = bm.map.clone(); bm.map.needsUpdate = true; bm.map.repeat.set(board.w / 2.2, board.d / 2.2);
    const boardM = this.boardMesh = new THREE.Mesh(slab(board.w, board.d, BT, .03, .014), bm); boardM.position.y = -BT; boardM.castShadow = boardM.receiveShadow = true; g.add(boardM);
    const gap = new THREE.Mesh(new THREE.BoxGeometry(board.w - .24, GAP, board.d - .24), new THREE.MeshStandardMaterial({ color: 0x4f4d48, roughness: 1 })); gap.position.y = -BT - GAP / 2; g.add(gap);
    const pl = new THREE.Mesh(slab(board.w - .1, board.d - .1, PH, .012, .008), new THREE.MeshStandardMaterial({ color: 0xf4f1e9, roughness: 1 })); pl.position.y = -BT - GAP - PH; pl.castShadow = pl.receiveShadow = true; g.add(pl);
    const fy = this.floorY = -BT - GAP - PH;
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), new THREE.ShadowMaterial({ opacity: .3 })); floor.rotation.x = -Math.PI / 2; floor.position.y = fy; floor.receiveShadow = true; sc.add(floor);
    { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), gr = x.createRadialGradient(128, 128, 30, 128, 128, 128); gr.addColorStop(0, 'rgba(40,36,28,.42)'); gr.addColorStop(.5, 'rgba(40,36,28,.16)'); gr.addColorStop(1, 'rgba(40,36,28,0)'); x.fillStyle = gr; x.fillRect(0, 0, 256, 256);
      const t = new THREE.CanvasTexture(c), m = new THREE.Mesh(new THREE.PlaneGeometry(board.w * 1.45, board.d * 1.9), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = fy + .004; sc.add(m); }
    const C = this.controls = new OrbitControls(cam, cv); C.enableDamping = !RM; C.dampingFactor = .2; C.enablePan = false; C.rotateSpeed = .85; C.zoomSpeed = .8; C.minPolarAngle = .12; C.maxPolarAngle = 1.46; C.target.set(0, -.15, 0);
    C.addEventListener('change', () => { this.dirty = true; }); C.addEventListener('start', () => { this.touched = true; this._intro = false; host.classList.add('turning'); }); C.addEventListener('end', () => host.classList.remove('turning'));
    this.tweens = new Set(); this.gen = 0; this.tags = []; this.obst = []; this.picks = []; this.dirty = true; this.touched = false;
    this.ray = new THREE.Raycaster(); this._p2 = new THREE.Vector2(); this._v = new THREE.Vector3(); this._f = new THREE.Vector3();
    new ResizeObserver(() => this.resize()).observe(host); this.resize();
    this._press(); this._tilt(); requestAnimationFrame(t => this._loop(t));
  }
  // 처음 각도와 거리: 돌판이 화면에 다 들어오는 가장 가까운 거리. 내려다보는 각도를 정하지 않았으면 무대 비율에 맞춘다(넓고 낮은 무대일수록 눕힌다)
  _home() {
    const cam = this.camera, b = this.board, t = this.controls.target, pts = [], yaw = this.view.yaw;
    const polar = this.view.polar != null ? this.view.polar : Math.max(.8, Math.min(1.1, .78 + .19 * (this.W / this.H - 1.3)));
    for (const i of [-1, 1]) for (const j of [-1, 1]) { pts.push(new THREE.Vector3(i * b.w / 2, .75, j * b.d / 2), new THREE.Vector3(i * b.w / 2, this.fitMargin.low || -.3, j * b.d / 2)); }
    const dir = new THREE.Vector3().setFromSphericalCoords(1, polar, yaw), m = this.fitMargin;
    let lo = 3, hi = 90;
    for (let k = 0; k < 26; k++) { const d = (lo + hi) / 2; cam.position.copy(t).addScaledVector(dir, d); cam.lookAt(t); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
      let ok = true; for (const p of pts) { const q = this._v.copy(p).project(cam); if (Math.abs(q.x) > m.x || q.y > m.top || q.y < -m.bottom) { ok = false; break; } } ok ? hi = d : lo = d; }
    return { d: hi, pos: t.clone().addScaledVector(dir, hi) };
  }
  resize() {
    const w = this.host.clientWidth || 600, h = this.host.clientHeight || 400; this.W = w; this.H = h;
    this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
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
    const el = document.createElement('button'); el.type = 'button'; el.className = 'o3-tag ' + cls; el.innerHTML = `<b></b><i></i><s></s>`; this.tagBox.appendChild(el);
    const it = { el, box, side, prio, cands, name, sub, st: '', dirty: true, onClick };
    it.text = () => { el.children[0].textContent = it.name; el.children[1].textContent = it.st || it.sub; el.classList.toggle('has-st', !!it.st); el.classList.toggle('one', !(it.st || it.sub)); it.dirty = true; this.dirty = true; };
    it.set = st => { if (it.st === (st || '')) return; it.st = st || ''; it.text(); };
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
    const c = this.px((b.x0 + b.x1) / 2, h, (b.z0 + b.z1) / 2); let t0 = 1e9, t1 = -1e9; for (const x of [b.x0, b.x1]) for (const z of [b.z0, b.z1]) { const p = this.px(x, h, z); t0 = Math.min(t0, p[1]); t1 = Math.max(t1, p[1]); }
    return { r: [x0, y0, x1, y1], c, top: t1 - t0 }; }   // top: 윗면이 화면에서 차지하는 높이
  // 화면의 한 점에 보이는 덩어리(요소)의 id. 없으면 null
  bodyAt(x, y, top) { this.ray.setFromCamera(this._p2.set(x / this.W * 2 - 1, -(y / this.H) * 2 + 1), this.camera); const h = this.ray.intersectObjects(this.picks, false)[0]; return !h ? null : top && !(h.face && h.face.normal.y > .5) ? '' : h.object.userData.id; }
  // 이름표 자리 r 이 다른 덩어리(벽 포함)에 얹히거나 가려지는가. own 을 주면 그 요소 윗면에 놓이는 이름표: 가운데에서 그 요소가 보여야 한다
  covered(r, own) { const y = (r[1] + r[3]) / 2, w = r[2] - r[0];
    // 윗면 이름표는 글자의 위아래 끝이 모두 그 요소의 윗면 안에 있어야 한다(눕혀 보면 옆면으로 흘러내린다)
    if (own && !this.host.classList.contains('flat')) for (const [f, yy] of [[.5, r[1] - 1], [.5, r[3] + 2], [.22, r[3] - 2], [.78, r[3] - 2]]) if (this.bodyAt(r[0] + w * f, yy, true) !== own) return true;
    for (const f of [.5, .12, .88]) { const id = this.bodyAt(r[0] + w * f, y); if (own ? (f === .5 ? id !== own : id && id !== own) : id) return true; } return false; }
  _tags() {
    const hb = this.avoid && this.host.getBoundingClientRect(), top = this.safeTop || 2;
    // 무대 위에 겹쳐 둔 글(장면 탭, 범례와 안내) 자리는 이름표가 피한다
    const placed = (this.avoid || []).map(el => { const a = el.getBoundingClientRect(); return [a.left - hb.left, a.top - hb.top, a.right - hb.left, a.bottom - hb.top]; }).filter(r => r[2] > r[0]), W = this.W, H = this.H;
    const lap = (a, b, m = 0) => a[0] < b[2] + m && a[2] > b[0] - m && a[1] < b[3] + m && a[3] > b[1] - m;
    const hit = r => placed.some(o => lap(r, o, 3)), inside = r => r[0] > 2 && r[2] < W - 2 && r[1] > top && r[3] < H - 2;
    const obs = this.obst.map(b => { const o = this.rectOf(b); o.b = b; return o; });
    const blocked = (r, own) => obs.some(o => o.b !== own && lap(r, o.r, -2));
    for (const it of this.tags) if (it.dirty) { it.el.classList.remove('compact'); it.w = it.el.offsetWidth; it.hh = it.el.offsetHeight; it.w1 = Math.min(it.w, it.el.firstChild.offsetWidth + 2); it.h1 = it.el.firstChild.offsetHeight; it.dirty = false; }
    const dist = it => { if (!it.box) return 0; const b = it.box; return this._f.set((b.x0 + b.x1) / 2, 0, (b.z0 + b.z1) / 2).distanceTo(this.camera.position); };
    const list = this.tags.map(it => ({ it, d: dist(it) })).sort((a, b) => b.it.prio - a.it.prio || a.d - b.d);
    const G = 15;   // 위쪽 이름표와 요소 사이(지시선 길이)
    for (const { it } of list) {
      let got = null, compact = false, side = it.side;
      if (it.el.classList.contains('gone')) { it.el.classList.add('off'); continue; }
      if (it.cands) { for (const r of it.cands(this, it)) if (inside(r) && !hit(r) && !blocked(r, null) && !this.covered(r)) { got = r; break; } }
      else { const o = obs.find(o => o.b === it.box) || this.rectOf(it.box), R = o.r, c = o.c;
        const at = (sd, w, h) => sd === 'c' ? [c[0] - w / 2, c[1] - h / 2, c[0] + w / 2, c[1] + h / 2] : sd === 'up' ? [c[0] - w / 2, R[1] - G - h, c[0] + w / 2, R[1] - G] : sd === 'dn' ? [c[0] - w / 2, R[3] + 6, c[0] + w / 2, R[3] + 6 + h] : sd === 'r' ? [R[2] + 8, (R[1] + R[3]) / 2 - h / 2, R[2] + 8 + w, (R[1] + R[3]) / 2 + h / 2] : [R[0] - 8 - w, (R[1] + R[3]) / 2 - h / 2, R[0] - 8, (R[1] + R[3]) / 2 + h / 2];
        const ok = (r, strict, sd) => inside(r) && !hit(r) && (sd === 'c' ? !this.covered(r, it.id) : !this.covered(r) && (!strict || !blocked(r, it.box)));
        const others = ['up', 'r', 'l', 'dn'].filter(s => s !== it.side);
        // 윗면에 놓는 이름표는 윗면이 글자 높이만큼 보일 때만(눕혀 보면 옆면으로 흘러내린다). 두 줄이 안 들어가면 이름만
        const flat = this.host.classList.contains('flat'), fits = (h, w) => it.side !== 'c' || (flat ? w <= R[2] - R[0] + 6 : o.top >= h - 4);   // 내려다보는 좁은 화면에서는 요소 폭 안에 들어갈 때만
        const tryAll = strict => { let r = at(it.side, it.w, it.hh); if (fits(it.hh, it.w) && ok(r, strict, it.side)) return r;
          if (!it.st && it.sub) { r = at(it.side, it.w1, it.h1); if (fits(it.h1, it.w1) && ok(r, strict, it.side)) { compact = true; return r; } }
          for (const sd of others) { r = at(sd, it.w, it.hh); if (ok(r, strict, sd)) { side = sd; return r; } } return null; };
        got = tryAll(true) || tryAll(false); }
      it.el.classList.toggle('compact', compact); it.el.classList.toggle('off', !got); it.el.classList.toggle('lead', !!got && side === 'up' && !it.cands); if (it.side === 'c') it.el.classList.toggle('moved', !!got && side !== 'c');
      if (got) { placed.push(got); it.el.style.transform = `translate(${Math.round(got[0])}px,${Math.round(got[1])}px)`; }
    }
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
     scale   좁은 화면에서 요소를 줄이는 비율
     shape(n) 요소마다 {k:'drum'|'box', r, w, d, h, stack, grooves, color} 를 덮어쓴다
     zoneH   구역 단의 두께 */
function blocks(style = {}) { return (stage, L) => {
  const g = stage.root, N = {}, links = [], toks = [], marks = [], tags = {}, K = L.narrow ? (style.scale || 1) : 1;
  const STONE = style.stone || 0xf3f1ea, OFF = 0xa5a299, WALL = 0x8b887f, ME = 0xd9e7dc, PATH = 0xf5f3ec, PATH_DASH = 0x77746c;
  L.zones.forEach(z => { const m = new THREE.Mesh(slab(z.w, z.d, style.zoneH || .014, .03, .004), stone(0xeae4d8)); m.position.set(z.x, 0, z.z); m.receiveShadow = true; m.castShadow = (style.zoneH || 0) > .03; g.add(m); });
  const ZH = (style.zoneH || .014);
  // 길: 판에 박은 띠. 지금 단계에서 지나가는 길은 먹색. 「없을 때의 길」(ghost)은 그 단계에서만 보인다
  L.links.forEach(l => { const col = l.dash ? PATH_DASH : PATH, mat = new THREE.MeshStandardMaterial({ color: col, roughness: .9 });
    const m = new THREE.Mesh(strip(l.pts, { w: l.dash ? .03 : .075, h: .008, y: ZH + (l.dash ? .001 : 0), dash: l.ghost ? [.035, .075] : l.dash ? [.09, .075] : null }), mat); m.receiveShadow = true; m.visible = !l.ghost; g.add(m);
    links.push({ ...l, mat, mesh: m, base: new THREE.Color(col), on: false }); });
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
    const nowMat = new THREE.MeshBasicMaterial({ color: ACC, transparent: true, opacity: 0 }), now = new THREE.Mesh(strip(out(.085), { w: .034, h: .004, closed: true }), nowMat); now.position.y = .002; grp.add(now);
    if (me) { const m = new THREE.Mesh(strip(line, { w: .026, h: .008, closed: true }), new THREE.MeshBasicMaterial({ color: ACC })); top.add(m); }
    const pick = new THREE.Mesh(strip(out(.155), { w: .014, h: .004, closed: true }), new THREE.MeshBasicMaterial({ color: INK })); pick.position.y = .002; pick.visible = false; grp.add(pick);
    // 물건이 머무는 자리: 원통·벽·작은 받침은 위, 상자는 앞
    const onTop = round || wall || style.rest === 'top';
    N[n.id] = { n, o, round, wall, grp, body, top, mat, ring, dash, cross, now, nowMat, pick, base, c: n.c || '', c0: n.c || '', sy: 1, col: base.clone(), onTop, cx, cz, y0,
      box: { x0: cx - o.w / 2, x1: cx + o.w / 2, z0: cz - o.d / 2, z1: cz + o.d / 2, h: () => y0 + o.h * N[n.id].sy } };
  });
  // 지나가는 물건
  const tkind = style.token || 'ball', TS = L.narrow ? Math.max(.75, K) : 1;
  const sheet = kind => { const c = document.createElement('canvas'); c.width = 120; c.height = 160; const x = c.getContext('2d'), dark = kind === 'req' && !style.paper; x.fillStyle = dark ? '#1b1b1a' : '#fff'; x.fillRect(0, 0, 120, 160);
    x.fillStyle = dark ? '#77746c' : '#8f8c84'; x.fillRect(16, 22, 46, 7); x.fillStyle = dark ? '#55524c' : '#cfcbc1'; [48, 64, 80].forEach((y, i) => x.fillRect(16, y, [88, 88, 60][i], 4));
    if (kind === 'res') { x.strokeStyle = '#151515'; x.lineWidth = 10; x.strokeRect(5, 5, 110, 150); }
    if (kind === 'bad') { x.strokeStyle = '#151515'; x.lineWidth = 8; x.setLineDash([14, 10]); x.strokeRect(5, 5, 110, 150); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const tmat = {}, tokMat = kind => tmat[kind] || (tmat[kind] = tkind === 'page' ? (() => { const s = new THREE.MeshStandardMaterial({ color: kind === 'req' && !style.paper ? INK : 0xffffff, roughness: .8 }), f = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .8, map: sheet(kind) }); return [s, s, f, s, s, s]; })()
    : new THREE.MeshStandardMaterial({ color: kind === 'res' ? 0xffffff : kind === 'bad' ? 0x9a978e : INK, roughness: kind === 'res' ? .6 : .5 }));
  const tgeo = tkind === 'page' ? new THREE.BoxGeometry(.34 * TS, .008, .45 * TS) : tkind === 'cube' ? new THREE.BoxGeometry(.2 * TS, .2 * TS, .2 * TS) : new THREE.SphereGeometry(.105 * TS, 32, 20);
  const TH = tkind === 'page' ? .03 : tkind === 'cube' ? .1 * TS + .004 : .105 * TS + .004;   // 놓였을 때 바닥에서 물건 중심까지
  const rest = id => { const o = N[id]; return o.onTop ? new THREE.Vector3(o.n.x, o.y0 + o.o.h * o.sy + TH, o.n.z) : new THREE.Vector3(o.cx, o.y0 + TH, o.cz + (style.rest === 'back' ? -1 : 1) * (o.o.d / 2 + (tkind === 'page' ? .32 : .2) * TS)); };
  const addTok = (id, kind) => { const m = new THREE.Mesh(tgeo, tokMat(kind)); m.castShadow = true; const p = { m, at: id, kind }; m.position.copy(rest(id)); g.add(m); toks.push(p); return p; };
  const clearToks = () => { toks.forEach(p => g.remove(p.m)); toks.length = 0; marks.forEach(m => g.remove(m)); marks.length = 0; };
  const syncNow = animate => { Object.values(N).forEach(o => { const want = toks.some(p => p.at === o.n.id) ? 1 : 0; tags[o.n.id] && tags[o.n.id].el.classList.toggle('now', !!want); if (o.nowMat.opacity === want) return;
    if (!animate || RM) { o.nowMat.opacity = want; return; } const from = o.nowMat.opacity; stage.tween(150, k => { o.nowMat.opacity = from + (want - from) * k; }); }); stage.dirty = true; };
  // 길 위의 점(막히는 요청은 블록 앞에서 멈춘다)
  const pathOf = (a, b, drop) => { const A = N[a], B = N[b], R = [[rest(a).x, rest(a).z], ...L.along(a, b), ...(drop ? [] : [[rest(b).x, rest(b).z]])];
    const seg = R.slice(1).map((q, i) => Math.hypot(q[0] - R[i][0], q[1] - R[i][1])), len = Math.max(.001, seg.reduce((x, y) => x + y, 0));
    let stop = 1; if (drop) { const last = R[R.length - 1], prev = R[R.length - 2], alongX = Math.abs(last[0] - prev[0]) > Math.abs(last[1] - prev[1]); stop = Math.max(0, 1 - ((alongX ? B.o.w : B.o.d) / 2 + .2) / len); }
    const at = u => { let d = u * stop * len, i = 0; while (i < seg.length - 1 && d > seg[i]) d -= seg[i++]; const t = seg[i] ? d / seg[i] : 0; return [R[i][0] + (R[i + 1][0] - R[i][0]) * t, R[i][1] + (R[i + 1][1] - R[i][1]) * t]; };
    return { at, y0: rest(a).y, y1: drop ? ZH + TH + .06 : rest(b).y }; };
  const xMark = (x, y, z) => { const k = .11 * TS, m = new THREE.Mesh(merge([strip([[-k, -k], [k, k]], { w: .035, h: .012 }), strip([[-k, k], [k, -k]], { w: .035, h: .012 })]), new THREE.MeshBasicMaterial({ color: INK })); m.position.set(x, y, z); m.rotation.x = -.9; g.add(m); marks.push(m); stage.dirty = true; };
  const paint = o => { o.mat.color.copy(o.col); o.mat.roughness = .93 - .38 * Math.max(0, 1 - o.col.r * 1.3); o.body.scale.y = o.sy; o.top.position.y = o.o.h * o.sy; toks.forEach(p => { if (p.at === o.n.id && !p.moving) p.m.position.copy(rest(o.n.id)); }); };
  const colorOf = (o, c) => c === 'ok' || c === 'done' ? new THREE.Color(INK) : c === 'off' ? new THREE.Color(OFF) : o.wall && c === 'ng' ? new THREE.Color(INK) : o.wall && c === 'on' ? new THREE.Color(0x66625a) : c === 'me' ? new THREE.Color(ME) : o.base.clone();
  const api = {
    tags, N,
    box: id => N[id].box,
    reset() { Object.values(N).forEach(o => { o.c = o.c0; o.col.copy(o.base); o.sy = 1; o.ring.visible = o.dash.visible = o.cross.visible = false; paint(o); if (tags[o.n.id]) { tags[o.n.id].set(''); tags[o.n.id].el.classList.remove('inv'); } }); api.linksOff(); clearToks(); syncNow(false); stage.dirty = true; },
    setState(id, v, animate, ms = 150) { const o = N[id]; if (!o) return; const c = (typeof v === 'string' ? v : v.c) || o.c0, nm = (typeof v === 'object' && v.n) || '';
      o.c = c; const t = tags[id]; if (t) { t.set(nm); t.el.classList.toggle('inv', t.side === 'c' && (c === 'ok' || c === 'done' || (o.wall && (c === 'on' || c === 'ng')))); }
      o.ring.visible = c === 'on' && !o.wall; o.dash.visible = c === 'ng'; o.cross.visible = c === 'ng' && o.n.side !== 'c';   // 이름표가 윗면에 놓인 요소는 × 없이 점선 테만
      const to = colorOf(o, c), sy = c === 'off' ? .38 : 1, from = o.col.clone(), sy0 = o.sy;
      if (!animate || RM) { o.col.copy(to); o.sy = sy; paint(o); stage.dirty = true; return; }
      stage.tween(ms, k => { o.col.copy(from).lerp(to, k); o.sy = sy0 + (sy - sy0) * k; paint(o); }); },
    linksOff() { links.forEach(l => { l.on = false; l.mat.color.copy(l.base); if (l.ghost) l.mesh.visible = false; l.tag && l.tag.el.classList.remove('on'); l.tag && l.tag.el.classList.toggle('gone', L.narrow); }); stage.dirty = true; },
    linkOn(a, b) { links.forEach(l => { if ((l.a === a && l.b === b) || (l.a === b && l.b === a)) { l.on = true; l.mat.color.set(INK); l.mesh.visible = true; if (l.tag) { l.tag.el.classList.add('on'); l.tag.el.classList.remove('gone'); } } }); stage.dirty = true; },
    links,
    setTokens(ids, kind) { clearToks(); ids.forEach(id => N[id] && addTok(id, kind)); syncNow(false); stage.dirty = true; },
    // 막힌 요청이 멈춘 자리에 × 를 둔다
    setDrops(list) { list.forEach(([a, b]) => { if (!N[a] || !N[b]) return; const p = pathOf(a, b, true), q = p.at(1); xMark(q[0], p.y1, q[1]); }); },
    settle() { const seen = new Set(); for (let i = toks.length - 1; i >= 0; i--) { const p = toks[i]; if (p.at == null) continue; if (seen.has(p.at)) { g.remove(p.m); toks.splice(i, 1); } else seen.add(p.at); } syncNow(true); },
    // 물건이 a 에서 b 로 길을 따라 간다. set(0..1) 로 자리를 옮기고 end() 로 마친다
    hopBegin(a, b, kind, drop) { if (!N[a] || !N[b]) return { set() {}, end() {} };
      let p = toks.find(p => p.at === a && !p.moving); if (!p) p = addTok(a, kind); p.moving = true; p.at = null; syncNow(true);
      const path = pathOf(a, b, drop), lift = tkind === 'page' ? .22 : .12; let done = false;
      return { set: k => { const q = path.at(k); p.m.position.set(q[0], path.y0 + (path.y1 - path.y0) * k + lift * Math.sin(Math.PI * k), q[1]); if (tkind === 'page') p.m.rotation.x = -.22 * Math.sin(Math.PI * k); },
        end: () => { if (done) return; done = true; p.moving = false; p.m.rotation.set(0, 0, 0); if (drop) { const q = path.at(1); g.remove(p.m); toks.splice(toks.indexOf(p), 1); xMark(q[0], path.y1, q[1]); } else { p.at = b; p.m.position.copy(rest(b)); } stage.dirty = true; } }; },
    tokens: () => toks.map(p => p.at),
    // 처음 쓰는 재질을 미리 한 번 그려 둔다(단계 도중에 처음 그리면 그 순간 화면이 멈칫한다)
    warm() { const id = Object.keys(N)[0]; ['req', 'res', 'bad'].forEach(k => addTok(id, k)); xMark(0, .1, 0); Object.values(N).forEach(o => { o.ring.visible = o.dash.visible = o.cross.visible = true; o.nowMat.opacity = .5; }); links.forEach(l => { l.mesh.visible = true; }); stage.renderer.render(stage.scene, stage.camera); api.reset(); },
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
      <div class="o3-ctl"><span class="turn">끌어서 돌려 보기</span><button type="button" class="home">처음 각도로</button></div>
    </div>
    <div class="o3-say"><span class="n"></span><div class="tx"><p class="p" aria-live="polite"></p><div class="info" hidden></div></div>
      <div class="nav"><button type="button" class="prev" aria-label="이전 단계">이전</button><button type="button" class="next" aria-label="다음 단계">다음</button><button type="button" class="auto" aria-pressed="false">자동으로 넘기기</button></div></div>
    <aside class="o3-card"><h2></h2><p class="gist"></p><h3>핵심 개념</h3><dl></dl></aside>
  </div>`;
  if (narrow) root.querySelector('.o3-say').append(root.querySelector('.o3-key'));   // 좁은 화면: 범례는 무대 밖, 단계 문장과 넘김 단추 아래
  else if (emb && !thumb) { const c = document.createElement('div'); c.className = 'o3-corner'; root.querySelector('.o3-stage').append(c); c.append(root.querySelector('.o3-key'), root.querySelector('.o3-ctl')); }   // 사이트 안: 범례, 돌려 보기 안내, 「처음 각도로」 단추를 위 오른쪽 한곳에 모은다
  const $ = s => root.querySelector(s), stageEl = $('.o3-stage'), tabs = [...root.querySelectorAll('.o3-tabs button')];
  const sayN = $('.o3-say .n'), sayP = $('.o3-say .p'), infoEl = $('.o3-say .info'), card = $('.o3-card');
  const L = layout(S, narrow);
  if (opt.side && !L.narrow) for (const id in opt.side) if (L.N[id]) L.N[id].side = opt.side[id];
  const view = (narrow ? opt.viewNarrow : opt.view) || (narrow ? { yaw: -.08, polar: .4 } : { yaw: -.27 });
  const fit = thumb ? { x: .96, top: .9, bottom: .9 } : narrow ? (opt.fit && opt.fit.narrow) || { x: .97, top: .9, bottom: .84, low: -.2 } : (opt.fit && opt.fit.wide) || { x: .95, top: emb ? .74 : .8, bottom: emb ? .98 : .9, low: emb ? -.3 : -.9 };
  const stage = new Stage(stageEl, { board: L.board, label: S.title, view, fit });
  if (narrow) { stage.canvas.style.touchAction = 'pan-y'; stageEl.classList.add('flat'); }   // 좁은 화면은 위에서 내려다보는 배치라 윗면 이름표를 요소 폭에 맞추지 않는다   // 좁은 화면: 세로로 미는 것은 페이지 스크롤에 넘긴다
  if (emb && !narrow && !thumb) { stage.safeTop = 48; stage.avoid = [root.querySelector('.o3-tabs'), root.querySelector('.o3-corner')]; }
  const model = makeModel(stage, L);
  // 좁은 화면: 내용 높이를 바깥 화면에 알려 무대 띠가 그 높이에 맞게 한다
  if (emb && narrow && 'ResizeObserver' in window) new ResizeObserver(() => post({ type: 'obj-size', h: Math.ceil(root.getBoundingClientRect().height) })).observe(root);

  let lastMs = 0, pi = 0, si = 0, auto = false, timer = 0, open = null, token = 0, paused = false, own = null, cardKey = null;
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
  stage.onHover = id => { model.hover(id); stage.tags.forEach(t => t.el.classList.toggle('hov', !!id && t.id === id)); };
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

  const apply = (set, animate, ms) => { for (const id in set || {}) if (L.N[id]) model.setState(id, set[id], animate, ms); };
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

  // 단계에 들어간다. 앞 단계까지는 바로 반영하고, 지금 단계만 움직여 보여 준다
  async function enter(p, s, animate = true) {
    clearTimeout(timer); stage.cancel(); const my = ++token; pi = p; si = s; const play = now(); if (open) closeInfo();
    if (cardKey !== play) { cardKey = play; paintCard(); }
    model.reset(); apply(play.start); let at = [], kind = 'req';
    for (let k = 0; k < s; k++) { const st = play.steps[k], gs = hopsOf(st); apply(st.pre); if (gs.length) { at = dests(gs[gs.length - 1]); kind = st.tok || 'req'; } apply(st.set); }
    const st = play.steps[s], gs = hopsOf(st);
    if (gs.length) { at = srcs(gs[0]); kind = st.tok || 'req'; }
    model.linksOff(); model.setTokens(at, kind); paintStep();
    const lit = () => gs.flat().forEach(h => model.linkOn(h.a, h.b));
    if (!animate || RM) { apply(st.pre); lit(); if (gs.length) { model.setTokens(dests(gs[gs.length - 1]), kind); model.setDrops(drops(gs)); } apply(st.set); }
    else {
      // 한 단계의 움직임은 800ms 안에 끝난다: 이동 한 구간 380(여러 구간이면 모두 합쳐 440) + 상태 바뀜 120. 화면이 느린 기기를 위해 240ms 를 남긴다. 이동은 시계 하나로 재서 화면이 느려도 끝나는 때가 밀리지 않는다
      const T0 = performance.now(), MOVE = !gs.length ? 0 : gs.length === 1 ? 380 : 440; apply(st.pre, true, 120); lit();
      if (gs.length) { let gi = -1, cur = [];
        const fin = () => { cur.forEach(h => h.end()); model.settle(); };
        const ok = await stage.tween(MOVE, K => { const f = Math.min(gs.length - 1e-6, K * gs.length), i = Math.floor(f); while (gi < i) { fin(); gi++; cur = gs[gi].map(h => model.hopBegin(h.a, h.b, kind, h.drop)); } const k = K >= 1 ? 1 : f - i; cur.forEach(h => h.set(easeIO(k))); if (K >= 1) fin(); }, { e: t => t });
        if (!ok || my !== token) return; }
      // 화면이 느려 이동이 예정보다 늦게 끝났으면 상태는 바로 바꾼다
      const left = Math.min(120, T0 + MOVE + 120 - performance.now());
      if (left < 50) apply(st.set); else { apply(st.set, true, left); if (!await stage.wait(left) || my !== token) return; }
      lastMs = Math.round(performance.now() - T0);
    }
    if (auto && !paused && my === token) timer = setTimeout(() => { if (my !== token || !auto) return; step(1, true); }, (st.hold || 1500) + 1600);
  }
  // 자동 넘김은 지금 장면 안에서만 돈다(읽고 있는 글이 저절로 다른 장면으로 바뀌지 않게)
  const step = (d, byAuto) => { if (!byAuto) setAuto(false); const n = now().steps.length; let s = si + d, p = pi;
    if (byAuto || (own && s >= n)) s = (s + n) % n; else if (own && s < 0) return; else if (s >= n) { p = (pi + 1) % plays.length; s = 0; } else if (s < 0) { if (pi === 0) return; p = pi - 1; s = plays[p].steps.length - 1; }
    return enter(p, s, d > 0); };
  const setAuto = on => { auto = on && !RM; clearTimeout(timer); const b = $('.auto'); b.setAttribute('aria-pressed', auto); if (RM) b.hidden = true; };
  tabs.forEach(b => b.addEventListener('click', () => { setAuto(false); down.clear(); own = null; enter(+b.dataset.i, 0); }));
  $('.prev').addEventListener('click', () => step(-1)); $('.next').addEventListener('click', () => step(1));
  $('.auto').addEventListener('click', () => { const on = !auto; setAuto(on); if (on) timer = setTimeout(() => step(1, true), 900); });
  $('.home').addEventListener('click', () => stage.goHome());
  addEventListener('keydown', ev => { if (ev.altKey || ev.ctrlKey || ev.metaKey || /^(INPUT|TEXTAREA|SELECT)$/.test(ev.target.tagName)) return;
    if (ev.key === 'ArrowRight') { ev.preventDefault(); step(1); } else if (ev.key === 'ArrowLeft') { ev.preventDefault(); step(-1); } else if (ev.key === 'Escape') closeInfo(); });
  const hold = on => { paused = on; clearTimeout(timer); if (!on && auto) timer = setTimeout(() => step(1, true), 1500); };
  document.addEventListener('visibilitychange', () => hold(document.hidden));
  addEventListener('message', ev => { const t = ev.data && ev.data.type; if (t === 'pause') hold(true); else if (t === 'resume') hold(false); });
  let wasNarrow = narrow; addEventListener('resize', () => { if ((innerWidth < 640) !== wasNarrow) location.reload(); });

  setAuto(opt.auto !== false && !Q.has('still') && !thumb);
  model.warm(); enter(0, 0, false); if (!thumb && !Q.has('still')) stage.intro();
  if (auto) timer = setTimeout(() => enter(0, 0, true), 1500);
  return { stage, model, L, enter, step, flip, get state() { return { pi, si, auto, lastMs, own: !!own, steps: now().steps.length }; } };
}

/* ───────── ⑥ 입구 ─────────
   작품 폴더의 model.js 가 KIT3D.start({ style, side, view, ... }) 한 줄로 부른다. 3D 를 그릴 수 없으면 index.html 의 o3Fallback 이 기존 평면 그림으로 바꾼다 */
function start(opt = {}) {
  if (window.__o3flat) return null;
  try { const ui = mount(document.getElementById('o'), window.SCENE, blocks(opt.style || {}), opt); window.__o3 = ui; return ui; }
  catch (e) { console.warn('3D 모형을 그릴 수 없어 평면 그림으로 바꿉니다.', e && e.message); window.o3Fallback && window.o3Fallback(); return null; }
}
window.KIT3D = { RM, INK, ACC, ease, easeIO, merge, strip, slab, drum, stack, circle, rect, speckle, stone, layout, Stage, blocks, mount, start };
})();
