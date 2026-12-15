// 오브제 공통 틀. 각 오브제는 window.SCENE 에 요소(nodes), 길(links), 장면(plays)을 적는다.
// 장면은 저절로 차례로 돈다. 요소에 올리면 한 줄 설명이 아래에 나오고, 누르면 그 요소가 나오는 장면으로 넘어간다. 무대를 끌면 돌려 볼 수 있다.
(() => {
const S = window.SCENE, Q = new URLSearchParams(location.search), mini = Q.has('mini') && S.mini;
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const NS = 'http://www.w3.org/2000/svg';
const mk = (n, a = {}, p) => { const x = document.createElementNS(NS, n); for (const k in a) x.setAttribute(k, a[k]); p && p.appendChild(x); return x; };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
if (mini) document.documentElement.classList.add('mini');
if (S.cls) document.documentElement.classList.add(S.cls);
if (S.sw && !mini) document.documentElement.classList.add('has-sw');
const root = document.getElementById('o');
// 좁은 화면에서는 세로 배치(tall)를 쓴다
const alt = mini ? S.mini : (S.tall && innerWidth < 560 ? S.tall : null);
const plays = mini ? S.mini.plays : S.plays;
if (alt && !mini) document.documentElement.classList.add('narrow');
const vb = alt ? alt.view : [0, 0, S.view[0], S.view[1]];
root.innerHTML = `<div class="tabs" role="tablist" aria-label="장면">${plays.map((p, i) => `<button type="button" role="tab" data-i="${i}">${esc(p.t)}</button>`).join('')}</div>
  <svg role="img" aria-label="${esc(S.title)}"></svg>
  <div class="say" aria-live="off"><span class="n"></span><p></p><small class="core"></small><div class="info" hidden></div></div>
  <p class="key" aria-hidden="true">${(S.key || [['req', '요청'], ['res', '응답']]).map(([c, t]) => `<span><i class="${c}"></i>${esc(t)}</span>`).join('')}<b class="br"></b>${!mini && S.sw ? `<span class="sw">${esc(S.sw.hint)}</span>` : ''}${!mini && S.info ? '<span class="tip">밑줄 친 이름을 누르면 설명</span>' : ''}<span class="turn">끌어서 돌려 보기</span></p>`;
const svg = root.querySelector('svg'), say = root.querySelector('.say'), sayN = say.querySelector('.n'), sayP = say.querySelector('p');
const tabs = [...root.querySelectorAll('.tabs button')];
// 장면 탭이 두 줄 이상으로 꺾일 때 마지막 줄에 하나만 떨어지지 않게 줄마다 수를 고르게 나눈다
{ const box = root.querySelector('.tabs'); const even = () => { box.querySelectorAll('i.br').forEach(x => x.remove());
    const rows = new Set(tabs.map(b => b.offsetTop)).size; if (rows < 2) return;
    const per = Math.ceil(tabs.length / rows); tabs.forEach((b, i) => { if (i && i % per === 0) { const br = document.createElement('i'); br.className = 'br'; br.style.cssText = 'flex-basis:100%;height:0'; box.insertBefore(br, b); } });
    if (new Set(tabs.map(b => b.offsetTop)).size > rows) box.querySelectorAll('i.br').forEach(x => x.remove()); };
  even(); addEventListener('resize', even); document.fonts && document.fonts.ready.then(even); }
svg.removeAttribute('viewBox');
const gP = mk('g', {}, svg), gL = mk('g', {}, svg), gN = mk('g', {}, svg), gT = mk('g', {}, svg), gB = mk('g', { class: 'labels' }, svg);
const N = Object.fromEntries(S.nodes.filter(n => !alt || alt.pos[n.id]).map(n => [n.id, { ...n, w: n.w || 132, ...(alt ? { x: alt.pos[n.id][0], y: alt.pos[n.id][1], w: (alt.ws && alt.ws[n.id]) || alt.w || 112 } : {}) }]));
// 요소는 무대 위에 놓인 입체 블록이다. 종류마다 크기가 다르다: box 상자, pill 낮은 판, db 원통, wall 벽, dot 낮은 원판
Object.values(N).forEach(n => {
  const k = n.k = n.k || 'box';
  if (k === 'db') { n.r = (n.w || 88) / 2; n.bh = n.z || 58; n.bw = n.bd = n.r * 2; }
  else if (k === 'dot') { n.r = mini ? 20 : 26; n.bh = n.z || 12; n.bw = n.bd = n.r * 2; }
  else if (k === 'wall') { n.bw = alt ? 132 : 16; n.bd = alt ? 30 : (n.dp || 190); n.bh = alt ? 18 : (n.z || 84); }
  else { n.bw = n.w; n.bd = n.dp || (alt ? 54 : 84); n.bh = (n.z || (k === 'pill' ? 14 : 36)) * (alt ? .6 : 1); }
  if (alt && !mini && alt.nosub) n.s = '';   // 좁은 화면에서 이름표가 겹치는 오브제는 보조 글자를 숨기고 이름만 남긴다
  if (alt && k === 'db') { n.r = 36; n.bh = 34; }
  // 그리는 자리와 크기를 길이 지나는 점과 따로 둘 수 있다(긴 벽)
  const sz = alt && alt.size && alt.size[n.id], sh = alt ? alt.shift && alt.shift[n.id] : n.off;
  if (sz) { n.bw = sz[0]; n.bd = sz[1]; } n.ox = sh ? sh[0] : 0; n.oy = sh ? sh[1] : 0;
  // 이름표 자리: on 윗면 위, up 블록 위, l·r 옆
  n.lp = k === 'db' ? (alt && n.y > 100 ? 'dn' : 'up') : k === 'wall' ? (alt ? 'on' : 'ft') : k === 'dot' ? (alt && !mini ? (alt.side && alt.side[n.id]) || 'r' : (!alt && S.side && S.side[n.id]) || 'up') : 'on';
});
// 시점: 끌면 돌아간다(yaw). k 는 내려다보는 정도
const cam = { yaw: 0, k: alt && !mini ? .8 : .55 }, Y0 = S.yaw ?? (mini ? -.2 : alt ? -.12 : -.42), YR = alt && !mini ? .4 : .6;
cam.yaw = Y0;
const cx = vb[0] + vb[2] / 2, cy = vb[1] + vb[3] / 2, KZ = .86;
let W = 0, H = 0, sc = 1, ox = 0, oy = 0;
const raw = (x, y, z, yaw) => { const X = x - cx, Y = y - cy, c = Math.cos(yaw), s = Math.sin(yaw); return [X * c - Y * s, (X * s + Y * c) * cam.k - z * KZ, X * s + Y * c]; };
const P = (x, y, z = 0) => { const q = raw(x, y, z, cam.yaw); return [ox + q[0] * sc, oy + q[1] * sc, q[2]]; };
const M = mini ? 4 : 20, plate = [vb[0] - M, vb[1] - M, vb[2] + 2 * M, vb[3] + 2 * M];
const fit = () => {
  W = svg.clientWidth || 600; H = svg.clientHeight || 360;
  const box = yaw => { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; const put = (x, y, z) => { const q = raw(x, y, z, yaw); a = Math.min(a, q[0]); b = Math.max(b, q[0]); c = Math.min(c, q[1]); d = Math.max(d, q[1]); };
    [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([i, j]) => { put(plate[0] + plate[2] * i, plate[1] + plate[3] * j, 0); put(plate[0] + plate[2] * i, plate[1] + plate[3] * j, -10); });
    Object.values(N).forEach(n => put(n.x, n.y, n.bh)); return [a, b, c, d]; };
  const pt = 46, pb = 8, px = 8; sc = 9;
  (alt ? [Y0] : [Y0 - YR * .4, Y0, Y0 + YR * .4]).forEach(y => { const q = box(y); sc = Math.min(sc, (W - 2 * px) / (q[1] - q[0]), (H - pt - pb) / (q[3] - q[2])); });
  const q = box(Y0); ox = W / 2 - (q[0] + q[1]) / 2 * sc; oy = pt + (H - pt - pb) / 2 - (q[2] + q[3]) / 2 * sc;
  solve();
};
const pts = a => a.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ');
// 직육면체: 윗면과 네 옆면. 보이는 옆면만 그린다
const prism = (g, cls) => { const sd = [0, 1, 2, 3].map(i => mk('polygon', { class: (i < 2 ? 'sx ' : 'sy ') + cls }, g)), top = mk('polygon', { class: 'top ' + cls }, g);
  return (x, y, w, d, z0, z1) => { const x0 = x - w / 2, x1 = x + w / 2, y0 = y - d / 2, y1 = y + d / 2, s = Math.sin(cam.yaw), c = Math.cos(cam.yaw);
    const F = [[[x1, y0], [x1, y1], s], [[x0, y1], [x0, y0], -s], [[x0, y1], [x1, y1], c], [[x1, y0], [x0, y0], -c]];
    F.forEach(([p, q, v], i) => { sd[i].style.display = v > .001 ? '' : 'none'; if (v > .001) sd[i].setAttribute('points', pts([P(p[0], p[1], z1), P(q[0], q[1], z1), P(q[0], q[1], z0), P(p[0], p[1], z0)])); });
    top.setAttribute('points', pts([P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)])); }; };
const drawPlate = prism(mk('g', { class: 'plate' }, gP), '');
const zones = (alt ? alt.zones || [] : S.zones || []).map(z => ({ z, el: mk('polygon', { class: 'zone' }, gP), tx: mk('text', { class: 'zt' }, gB) }));
zones.forEach(o => o.tx.textContent = o.z.t);
// 길은 바닥에 가로·세로로만 긋는다. r: 'h' 가로 먼저, 'v' 세로 먼저, 's' 가운데서 세로로 꺾기, 'z' 가운데서 가로로 꺾기, ['x'|'y', 값] 그 줄을 지나가기
const links = S.links.filter(([a, b, dash]) => N[a] && N[b] && !(mini && dash)).map(([a, b, dash, r, act, gh]) => ({ a, b, r: (alt && alt.route && alt.route[a + '>' + b]) || (alt ? null : r), el: mk('polyline', { class: 'link' + (dash ? ' dash' : '') + (gh ? ' ghost' : '') }, gL), act: act && !mini ? mk('text', { class: 'act' }, gB) : null, at: ((alt || S).act || {})[a + '>' + b] }));
links.forEach(l => { if (l.act) l.act.textContent = S.links.find(x => x[0] === l.a && x[1] === l.b)[4]; });
const route = l => {
  const A = N[l.a], B = N[l.b], dx = B.x - A.x, dy = B.y - A.y; let r = l.r;
  if (!r && (Math.abs(dx) < 1 || Math.abs(dy) < 1)) return [[A.x, A.y], [B.x, B.y]];
  if (!r) r = Math.abs(dx) >= Math.abs(dy) ? 's' : 'z';
  if (r === 'h') return [[A.x, A.y], [B.x, A.y], [B.x, B.y]];
  if (r === 'v') return [[A.x, A.y], [A.x, B.y], [B.x, B.y]];
  if (r === 's') return [[A.x, A.y], [A.x + dx / 2, A.y], [A.x + dx / 2, B.y], [B.x, B.y]];
  if (r === 'z') return [[A.x, A.y], [A.x, A.y + dy / 2], [B.x, A.y + dy / 2], [B.x, B.y]];
  return r[0] === 'x' ? [[A.x, A.y], [r[1], A.y], [r[1], B.y], [B.x, B.y]] : [[A.x, A.y], [A.x, r[1]], [B.x, r[1]], [B.x, B.y]];
};
const along = (a, b) => { const l = links.find(l => (l.a === a && l.b === b) || (l.a === b && l.b === a)); if (!l) return [[N[a].x, N[a].y], [N[b].x, N[b].y]]; const p = route(l); return l.a === a ? p : p.reverse(); };
Object.values(N).forEach(n => {
  const g = n.g = mk('g', { class: `node k-${n.k}` + (n.c ? ' ' + n.c : ''), tabindex: 0, role: 'button', 'aria-label': `${n.t}. ${n.d || ''}` }, gN); if (!mini && S.sw && S.sw.nodes.includes(n.id)) g.setAttribute('aria-pressed', false);
  n.kc = `node k-${n.k} `; n.base = n.c || '';
  if (n.r) { n.sd = mk('path', { class: 'sy' }, g); n.tp = mk('ellipse', { class: 'top' }, g); } else n.draw = prism(g, '');
  n.lab = mk('g', { class: 'lab' + (n.lp === 'on' ? ' on-top' : '') }, gB); n.tt = mk('text', { class: 't' }, n.lab); n.tt.textContent = n.t; n.b = mk('text', { class: 'b' }, n.lab); n.in0 = n.in = !!(!mini && n.s && (n.lp === 'on' && n.k !== 'wall' || n.k === 'db')); if (n.in) { n.sb = mk('text', { class: 'sb' }, n.lab); n.sb.textContent = n.s; }
});

// 이름표 자리 잡기. 기본 각도에서 글자가 블록·길·다른 글자와 겹치지 않는 자리를 후보 가운데 고른다.
// 고른 자리는 요소에 붙은 점(a)과 거기서 떨어진 거리로 적어 두고, 돌려 볼 때는 그 점을 따라간다.
const clip = (poly, r) => { let p = poly;   // 볼록 다각형이나 선분을 사각형으로 잘라 남는 것이 있으면 겹친다
  for (const [ax, v, d] of [[0, r[0], 1], [0, r[2], -1], [1, r[1], 1], [1, r[3], -1]]) { const o = [];
    for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], ia = (a[ax] - v) * d >= 0, ib = (b[ax] - v) * d >= 0;
      if (ia) o.push(a); if (ia !== ib) { const u = (v - a[ax]) / (b[ax] - a[ax]); o.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]); } }
    p = o; if (!p.length) return false; }
  return true; };
const hull = pp => { const p = pp.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), h = [];
  for (const q of p) { while (h.length > 1 && cr(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop(); h.push(q); }
  const lo = h.length + 1; for (let i = p.length - 2; i >= 0; i--) { const q = p[i]; while (h.length >= lo && cr(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop(); h.push(q); }
  h.pop(); return h; };
const tw = (el, t, bold) => { if (!t) return 0; const o = el.textContent; el.textContent = t; const w = el.getComputedTextLength(); el.textContent = o; return w * (bold ? 1.1 : 1); };
const LH = 17, stT = {};
{ const scan = p => [p.start, ...p.steps.flatMap(x => [x.pre, x.set])].forEach(o => { for (const id in o || {}) if (o[id] && o[id].n) (stT[id] = stT[id] || new Set()).add(o[id].n); });
  plays.forEach(scan); if (!mini && S.sw) Object.values(S.sw.cases).forEach(scan); }
function solve() {
  const yaw = cam.yaw; cam.yaw = Y0;
  const obs = [], rect = (cx, y, w) => [cx - w / 2 - 3, y - 11, cx + w / 2 + 3, y + 3];
  const hits = (rs, skip, soft) => { let c = 0; for (const r of rs) { if (r[0] < 2 || r[2] > W - 2 || r[1] < 2 || r[3] > H - 2) c += 4; for (const o of obs) { if (o.soft && !soft) continue; if (o.p !== skip && clip(o.p, o.pad ? [r[0] - o.pad, r[1] - o.pad, r[2] + o.pad, r[3] + o.pad] : r)) c += o.soft ? .01 : 1; } } return c; };
  // mem: 지난번에 고른 자리가 아직 비어 있으면 그대로 둔다(화면 크기가 조금 바뀔 때 이름표가 옮겨 다니지 않게)
  const pick = (cs, dry, mem, key) => { let best = null; const soft = key === 'pz' || key === 'pa', was = mem && cs[mem[key]]; if (was && !hits(was.rs, was.skip, soft)) { was.h = 0; best = was; } else for (const c of cs) { c.h = hits(c.rs, c.skip, soft); if (!best || c.h < best.h) best = c; if (!c.h) break; } if (mem) mem[key] = cs.indexOf(best); if (!dry) best.rs.forEach(r => obs.push({ p: [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]] })); return best; };
  const ns = Object.values(N);
  ns.forEach(n => { const x = n.x + n.ox, y = n.y + n.oy, pp = [];
    if (n.r) for (let k = 0; k < 16; k++) { const a = k / 8 * Math.PI; pp.push(P(n.x + n.r * Math.cos(a), n.y + n.r * Math.sin(a), 0), P(n.x + n.r * Math.cos(a), n.y + n.r * Math.sin(a), n.bh)); }
    else [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([i, j]) => pp.push(P(x + i * n.bw / 2, y + j * n.bd / 2, 0), P(x + i * n.bw / 2, y + j * n.bd / 2, n.bh)));
    n.H = hull(pp); obs.push({ p: n.H });
    n.F = n.r ? null : [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => P(x + i * n.bw / 2, y + j * n.bd / 2, n.bh)); });
  links.forEach(l => { const R = route(l).map(p => P(p[0], p[1], 1)), pad = (parseFloat(getComputedStyle(l.el).strokeWidth) || 1.5) / 2 + 2; R.slice(1).forEach((p, i) => obs.push({ p: [R[i], p], pad })); });
  // 구역 테두리와 판 가장자리: 길 이름과 구역 이름은 되도록 이 선을 밟지 않는 자리를 고른다(막지는 않고 덜 좋은 자리로만 친다)
  { const edge = (a, b) => obs.push({ p: [P(a[0], a[1]), P(b[0], b[1])], pad: 2, soft: 1 }), box4 = (x, y, w, h) => { const c = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]; c.forEach((p, i) => edge(p, c[(i + 1) % 4])); };
    zones.forEach(o => box4(o.z.x, o.z.y, o.z.w, o.z.h)); box4(plate[0], plate[1], plate[2], plate[3]); }
  // 블록 이름표
  ns.forEach(n => {
    const st = [...(stT[n.id] || [])], top = n.lp === 'on', A = top ? P(n.x + n.ox, n.y + n.oy, n.bh) : P(n.x, n.y, n.bh), wt = tw(n.tt, n.t, 1), ws = tw(n.b, n.s), wst = Math.max(0, ...st.map(t => tw(n.b, t, 1)));
    const X = n.H.map(p => p[0]), Y = n.H.map(p => p[1]), L = Math.min(...X), R = Math.max(...X), T = Math.min(...Y), B = Math.max(...Y), cx = (L + R) / 2, cy = (T + B) / 2;
    const L0 = n.L = { a: top ? [n.x + n.ox, n.y + n.oy, n.bh] : [n.x, n.y, n.bh], t: [0, 4.5], b: [0, 0], sb: [0, 4.5] };
    const put = (k, v) => { const el = k === 't' ? n.tt : k === 'b' ? n.b : n.sb; if (!el) return; el.setAttribute('x', v[0].toFixed(1)); el.setAttribute('y', v[1].toFixed(1)); };
    const was = n.in, show = () => { if (n.in0 && was !== n.in) { n.sb.textContent = n.in ? n.s : ''; n.sb.classList.remove('st'); } if (n.b.classList.contains('s') || !n.b.textContent) { n.b.textContent = sub(n); n.b.classList.add('s'); } };
    n.noS = n.noB = false;
    if (n.lp === 'on') {                                             // 윗면 안에 이름(과 보조 글자)을 넣는다. 윗면이 비스듬하므로 줄마다 가로로 밀어 안에 들인다
      const cross = y => { const xs = []; n.F.forEach((a, i) => { const b = n.F[(i + 1) % 4]; if ((a[1] - y) * (b[1] - y) <= 0 && a[1] !== b[1]) xs.push(a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1])); }); return xs.length ? [Math.min(...xs), Math.max(...xs)] : null; };
      const fitIn = lines => { for (const d of [0, -1, 1, -2, 2, -3, 3, -4, 4, -6, 6]) { const r = lines.map(([k, y, w]) => { const a = cross(A[1] + y + d - 10), b = cross(A[1] + y + d + 1.5); if (!a || !b) return null; const lo = Math.max(a[0], b[0]) + w / 2 + 3, hi = Math.min(a[1], b[1]) - w / 2 - 3; const dx = Math.max(lo, Math.min(hi, A[0])) - A[0]; return lo > hi || Math.abs(dx) > (lines.length > 1 ? 8 : 40) ? null : [k, [dx, y + d]]; }); if (r.every(Boolean)) return r; } return null; };
      // 두 줄이 윗면에 다 들어가면 안에 적고, 아니면 이름만 적는다(보조 글자는 올렸을 때 나오는 설명에 있다)
      let got = n.in0 && fitIn([['t', -5, wt], ['sb', 11, Math.max(ws, alt ? wst : 0)]]); n.in = !!got;
      if (!got) got = fitIn([['t', 4.5, wt]]) || [['t', [0, 4.5]]];
      got.forEach(([k, v]) => { L0[k] = v; put(k, v); obs.push({ p: (r => [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]])(rect(A[0] + v[0], A[1] + v[1], k === 't' ? wt : ws)) }); });
      const one = w => (x, y) => ({ rs: [rect(x, y, w)], b: [x, y] });
      const ring = w => [0, 16, 32].flatMap(e => [0, -18, 18, -36, 36, -54, 54].flatMap(j => [one(w)(cx + j, T - 6 - e), one(w)(cx + j, B + 14 + e)]).concat([0, -14, 14, -28, 28].flatMap(j => [one(w)(R + 8 + e + w / 2, cy + 4 + j), one(w)(L - 8 - e - w / 2, cy + 4 + j)])));
      let wb = n.in && alt ? 0 : Math.max(n.in ? 0 : ws, wst);
      if (!n.in && ws) { n.noS = true; wb = wst; }
      // 긴 벽은 윗면 안의 빈 곳부터 본다
      const inner = w => n.k !== 'wall' ? [] : [.84, .16, .7, .3].map(f => { const q = P(n.x + n.ox + (f - .5) * n.bw, n.y + n.oy, n.bh), a = cross(q[1] - 6), b = cross(q[1] + 6); return a && b && Math.max(a[0], b[0]) <= q[0] - w / 2 - 3 && Math.min(a[1], b[1]) >= q[0] + w / 2 + 3 ? { ...one(w)(q[0], q[1] + 4.5), skip: n.H } : null; }).filter(Boolean);
      n.late = () => { if (wb) { const c = pick(inner(wb).concat(ring(wb)), 1, n, 'pb'); if (c.h) n.noB = true; else { pick([c]); L0.b = [c.b[0] - A[0], c.b[1] - A[1]]; put('b', L0.b); } } show(); }; return;   // 상태 글자는 동작 이름표를 놓은 뒤에 자리를 잡고, 빈 자리가 없으면 적지 않는다(블록 색으로는 보인다)
    }
    if (n.in0) { const rx = n.r * sc, ry = rx * cam.k; n.in = Math.max(ws, alt ? wst : 0) / 2 + 3 <= rx * Math.sqrt(Math.max(0, 1 - 49 / (ry * ry))); put('sb', L0.sb); }
    const wb = n.in && alt ? 0 : Math.max(n.in ? 0 : ws, wst);
    const wm = Math.max(wt, wb), two = (x, ty, by, a, A1) => ({ rs: wb ? [rect(x, ty, wt), rect(x, by, wb)] : [rect(x, ty, wt)], t: [x, ty], b: [x, by], a, A: A1 || A });
    let cs;
    if (n.lp === 'ft') { const fa = [n.x + n.ox, n.y + n.oy + n.bd / 2, 0], ha = [n.x + n.ox, n.y + n.oy - n.bd / 2, n.bh], F = P(...fa), Hd = P(...ha);
      cs = [0, -14, 14, -28, 28, -42, 42].map(j => two(F[0] + j, F[1] + 27, F[1] + 27 + LH, fa, F)).concat([0, -14, 14, -28, 28, -42, 42].map(j => two(Hd[0] + j, Hd[1] - 9, Hd[1] - 9 - LH, ha, Hd))); }
    else { const up = d => [0, -16, 16, -32, 32, -48, 48].map(j => two(cx + j, T - 7 - d, T - 7 - d - LH)), dn = d => [0, -16, 16, -32, 32, -48, 48].map(j => two(cx + j, B + 15 + d, B + 15 + d + LH));
      const side = d => [0, -14, 14, -28, 28].map(j => { const y = wb ? [cy - 4 + j, cy + 13 + j] : [cy + 4.5 + j, 0]; return two(cx + d * ((R - L) / 2 + 8 + wm / 2), y[0], y[1]); }), rt = side(1), lf = side(-1);
      cs = (n.lp === 'dn' ? [...dn(0), ...rt, ...lf, ...up(0)] : n.lp === 'r' ? [...rt, ...lf, ...up(0), ...dn(0)] : n.lp === 'l' ? [...lf, ...rt, ...up(0), ...dn(0)] : [...up(0), ...rt, ...lf, ...dn(0)]).concat(up(12), dn(12), up(26), dn(26)); }
    const c = pick(cs, 0, n, 'pg'); if (c.a) L0.a = c.a;
    L0.t = [c.t[0] - c.A[0], c.t[1] - c.A[1]]; L0.b = [c.b[0] - c.A[0], c.b[1] - c.A[1]]; put('t', L0.t); put('b', L0.b); show();
  });
  // 길에 붙는 동작 이름표: 길 옆으로 비켜 놓는다
  links.forEach(l => { if (!l.act) return; l.act.classList.remove('no'); const R = route(l), w = tw(l.act, l.act.textContent, 1), cs = [];
    const add = (m, x, y) => cs.push({ rs: [rect(x, y, w)], m, x, y });
    // 블록을 정해 준 이름표는 그 블록 바로 위나 아래에 둔다
    if (l.at && N[l.at[0]]) { const n = N[l.at[0]], X = n.H.map(p => p[0]), Y = n.H.map(p => p[1]), x = (Math.min(...X) + Math.max(...X)) / 2 + (l.at[3] || 0), e = l.at[2] || 0, y = l.at[1] === 'up' ? Math.min(...Y) - 8 - e : Math.max(...Y) + 15 + e, q = P(n.x, n.y, 1);
      l.L = { a: [n.x, n.y, 1], d: [x - q[0], y - q[1]] }; obs.push({ p: (r => [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]])(rect(x, y, w)) }); return; }
    const far = [];
    R.slice(1).map((p, i) => [R[i], p, Math.hypot(p[0] - R[i][0], p[1] - R[i][1])]).sort((a, b) => b[2] - a[2]).forEach(([a, b], si) => [.5, .3, .7, .15, .85, 0, 1].forEach((f, fi) => [0, 12, 24, 38, 54, 72].forEach((e, ei) => {
      const m = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f], q = P(m[0], m[1], 1), qa = P(a[0], a[1], 1), qb = P(b[0], b[1], 1), dx = Math.abs(qb[0] - qa[0]), dy = Math.abs(qb[1] - qa[1]), rank = ei * 100 + si * 10 + fi;
      if (dx >= dy) { const o = (w / 2 + 3) * dy / (dx || 1) + 7 + e; far.push([rank, m, q[0], q[1] + o + 11], [rank, m, q[0], q[1] - o - 3]); }
      else { const o = w / 2 + 9 + 7 * dx / dy + e; far.push([rank, m, q[0] + o, q[1] + 4], [rank, m, q[0] - o, q[1] + 4]); } })));
    far.sort((a, b) => a[0] - b[0]).forEach(c => add(c[1], c[2], c[3]));
    const c = pick(cs, 0, l, 'pa'), q = P(c.m[0], c.m[1], 1); l.act.classList.toggle('no', c.h >= 1); l.L = { a: [c.m[0], c.m[1], 1], d: [c.x - q[0], c.y - q[1]] }; });
  ns.forEach(n => { if (n.late) { n.late(); n.late = null; } });
  // 구역 이름: 구역 안쪽 가장자리에서 빈 자리를 찾는다
  zones.forEach(o => { o.tx.classList.remove('no'); const z = o.z, w = tw(o.tx, z.t), cs = [];
    const add = (x, y) => { const q = P(x, y); cs.push({ rs: [rect(q[0], q[1] + 4, w)], m: [x, y, 0] }); };
    if (z.lp) add(z.lp[0], z.lp[1]);
    [.5, .25, .75, .1, .9].forEach(f => add(z.x + z.w * f, z.y + z.h - 13)); [.5, .25, .75, .1, .9].forEach(f => add(z.x + z.w * f, z.y + 13)); [.5, .6, .4, .3, .7, .2, .8, .1, .9].forEach(g => [.5, .2, .8, .35, .65, .08, .92].forEach(f => add(z.x + z.w * f, z.y + z.h * g)));
    [.5, .25, .75, .1, .9].forEach(f => { add(z.x + z.w * f, z.y + z.h + 15); add(z.x + z.w * f, z.y - 15); });   // 안에 빈 자리가 없으면 테두리 바로 바깥
    const c = pick(cs, 0, o, 'pz'); o.L = c.m; o.tx.classList.toggle('no', c.h >= 1); });
  cam.yaw = yaw;
}
const sub = n => (n.in || n.noS ? '' : n.s) || '';
const toks = new Set();
const render = () => {
  drawPlate(plate[0] + plate[2] / 2, plate[1] + plate[3] / 2, plate[2], plate[3], -10, 0);
  zones.forEach(({ z, el, tx }) => { const c = [[z.x, z.y], [z.x + z.w, z.y], [z.x + z.w, z.y + z.h], [z.x, z.y + z.h]].map(p => P(p[0], p[1])); el.setAttribute('points', pts(c)); });
  zones.forEach(o => { const t = P(...o.L); o.tx.setAttribute('x', t[0].toFixed(1)); o.tx.setAttribute('y', (t[1] + 4).toFixed(1)); });
  links.forEach(l => { const R = route(l); l.el.setAttribute('points', pts(R.map(p => P(p[0], p[1], 1))));
    if (!l.act) return; const q = P(...l.L.a); l.act.setAttribute('x', (q[0] + l.L.d[0]).toFixed(1)); l.act.setAttribute('y', (q[1] + l.L.d[1]).toFixed(1)); });
  const order = Object.values(N).map(n => {
    const t = P(n.x, n.y, n.bh), b = P(n.x, n.y, 0);
    if (n.r) { const rx = n.r * sc, ry = rx * cam.k; n.tp.setAttribute('cx', t[0]); n.tp.setAttribute('cy', t[1]); n.tp.setAttribute('rx', rx); n.tp.setAttribute('ry', ry);
      n.sd.setAttribute('d', `M${t[0] - rx} ${t[1]}L${b[0] - rx} ${b[1]}A${rx} ${ry} 0 0 0 ${b[0] + rx} ${b[1]}L${t[0] + rx} ${t[1]}Z`); n.top = t[1] - ry; }
    else { n.draw(n.x + n.ox, n.y + n.oy, n.bw, n.bd, 0, n.bh); const h = (Math.abs(n.bw * Math.sin(cam.yaw)) + Math.abs(n.bd * Math.cos(cam.yaw))) / 2 * cam.k * sc; n.top = t[1] - h; }
    { const q = P(...n.L.a); n.lab.setAttribute('transform', `translate(${q[0].toFixed(1)},${q[1].toFixed(1)})`); }
    n.dep = P(n.x + n.ox, n.y + n.oy)[2]; return n; }).sort((a, b) => a.dep - b.dep);
  order.forEach(n => gN.appendChild(n.g));
  toks.forEach(k => { const q = P(k.x, k.y, 9); k.g.setAttribute('transform', `translate(${q[0].toFixed(1)},${q[1].toFixed(1)})`); });
};
fit(); render();
new ResizeObserver(() => { fit(); render(); }).observe(svg);
document.fonts && document.fonts.ready.then(() => { fit(); render(); });

// 시간: 멈춤(화면 밖, 탭 숨김)일 때는 흐르지 않는다
let paused = false, run = 0;
const frame = () => new Promise(r => requestAnimationFrame(r));
const sleep = async (ms, my) => { let t = 0, last = performance.now(); while (t < ms) { const now = await frame(); if (my !== run) return false; if (!paused) t += Math.min(50, now - last); last = now; } return true; };
const ease = t => 1 - Math.pow(1 - t, 3);
async function hop(a, b, kind, my, end) {
  const B = N[b];
  links.forEach(l => { if ((l.a === a && l.b === b) || (l.a === b && l.b === a)) { l.el.classList.add('on'); l.act && l.act.classList.add('on'); } });
  if (RM) return true;
  const g = mk('g', { class: 'tok ' + (kind || 'req') }, gT); S.tok === 'page' ? mk('rect', { class: 'sh', x: -6, y: -8, width: 12, height: 16 }, g) : S.tok === 'cube' ? mk('rect', { class: 'sh', x: -6.5, y: -6.5, width: 13, height: 13 }, g) : mk('circle', { class: 'sh', r: 7 }, g); mk('path', { d: 'M-6 -6 6 6M6 -6-6 6' }, g);
  const k = { g, x: N[a].x, y: N[a].y }; toks.add(k);
  const D = 560; let t = 0, last = performance.now();
  // 막히는 요청은 블록 앞에서 멈춘다
  const R = along(a, b), seg = R.slice(1).map((p, i) => Math.hypot(p[0] - R[i][0], p[1] - R[i][1])), len = Math.max(1, seg.reduce((x, y) => x + y, 0));
  const lastH = Math.abs(R[R.length - 1][1] - R[R.length - 2][1]) < 1;
  const stop = end === 'drop' ? Math.max(0, 1 - ((lastH ? B.bw : B.bd) / 2 + 18) / len) : 1;
  const at = u0 => { let d = u0 * len, i = 0; while (i < seg.length - 1 && d > seg[i]) d -= seg[i++]; const u = seg[i] ? d / seg[i] : 0; return [R[i][0] + (R[i + 1][0] - R[i][0]) * u, R[i][1] + (R[i + 1][1] - R[i][1]) * u]; };
  const put = () => { const q = P(k.x, k.y, 9); g.setAttribute('transform', `translate(${q[0].toFixed(1)},${q[1].toFixed(1)})`); };
  const end_ = () => { toks.delete(k); g.remove(); };
  while (t < D) { const q = at(ease(t / D) * stop); k.x = q[0]; k.y = q[1]; put();
    const now = await frame(); if (my !== run) { end_(); return false; } if (!paused) t += Math.min(50, now - last); last = now; }
  if (end === 'drop') { g.classList.add('x'); await sleep(560, my); }
  end_(); return my === run;
}
const setState = set => { for (const id in set || {}) { const v = set[id], n = N[id]; const c = typeof v === 'string' ? v : v.c; n.g.setAttribute('class', n.kc + (c ?? n.base)); n.lab.classList.toggle('inv', n.lp === 'on' && /ok|done/.test(c ?? n.base)); const t = (!n.noB && typeof v === 'object' && v.n) || ''; if (alt && n.in) { n.sb.textContent = t || n.s; n.sb.classList.toggle('st', !!t); } else { n.b.textContent = t || sub(n); n.b.classList.toggle('s', !t); } } };
const reset = () => { Object.values(N).forEach(n => { n.g.setAttribute('class', n.kc + n.base); n.lab.classList.remove('inv'); n.b.textContent = sub(n); n.b.classList.add('s'); if (n.in) { n.sb.textContent = n.s; n.sb.classList.remove('st'); } }); links.forEach(l => { l.el.classList.remove('on'); l.act && l.act.classList.remove('on'); }); gT.innerHTML = ''; toks.clear(); };
let cur = { n: '', p: '' }, held = null;
const emb = !mini && parent !== window, post = m => { try { parent.postMessage(m, location.origin); } catch (e) {} };
const paint = () => { const v = held || cur; sayN.textContent = v.n; sayP.textContent = v.p; say.classList.toggle('hold', !!held); emb && post({ type: 'obj-step', step: +(/\d+/.exec(cur.n) || [0])[0] }); };

let curI = 0;
// 직접 바꿔 보기: sw.nodes 의 요소를 누르면 켜고 끌 수 있고, 지금 꺼진 조합에 맞는 장면(sw.cases)이 돈다
const SW = !mini && S.sw, down = new Set();
const swPlay = () => { const on = SW.nodes.filter(id => down.has(id)); SW.nodes.forEach(id => N[id] && N[id].g.setAttribute('aria-pressed', down.has(id))); if (!on.length) return play(curI); play(curI, SW.cases[on.join(',')] || SW.cases[on[0]]); };
const flip = n => { down.has(n.id) ? down.delete(n.id) : down.add(n.id); swPlay(); };
async function play(i, own) {
  const my = ++run, p = own || plays[i]; curI = i;
  if (!own && down.size) { down.clear(); SW.nodes.forEach(id => N[id] && N[id].g.setAttribute('aria-pressed', false)); }
  tabs.forEach((b, j) => b.setAttribute('aria-selected', !own && j === i));
  say.classList.toggle('own', !!own);
  { const c = say.querySelector('.core'), cs = plays[i].core; if (c) c.innerHTML = cs ? '<b>핵심 개념</b>' + cs.map(x => `<span>${esc(x)}</span>`).join('') : ''; }
  // 사이트 안에 들어가 있을 때는 개념 이름과 설명을 바깥 화면에 넘긴다. 바깥이 판 아래에 목록으로 보여 준다
  if (emb) { const D = S.defs || {}, I = S.info || {}, A = (S.at || {})[plays[i].t] || {}; const pl = plays[i], df = n => D[n] || (I[n] && I[n].d) || ''; post({ type: 'obj-core', play: pl.t, q: pl.q, gist: own ? '' : pl.gist, work: pl.work, flow: (pl.flow || []).map(([n, t]) => [n, t, A[n] || []]), more: (pl.more || []).map(n => [n, df(n)]), core: own ? [] : (plays[i].core || []).map(x => { const k = x.indexOf(': '), nm = !D[x] && !I[x] && k > 0 ? x.slice(0, k) : x; return [nm, D[nm] || (I[nm] && I[nm].d) || '', A[nm] || []]; }) }); }
  reset(); setState(p.start);
  for (let s = 0; s < p.steps.length; s++) {
    const st = p.steps[s];
    links.forEach(l => { l.el.classList.remove('on'); l.act && l.act.classList.remove('on'); });
    cur = { n: own ? `직접 바꿈 ${s + 1} / ${p.steps.length}` : `단계 ${s + 1} / ${p.steps.length}`, p: st.say }; paint();
    setState(st.pre);
    for (const group of st.go || []) {
      const par = Array.isArray(group[0]) ? group : [group];
      const ok = await Promise.all(par.map(h => hop(h[0], h[1], st.tok, my, h[2] || (st.end && group === st.go[st.go.length - 1] ? st.end : ''))));
      if (ok.includes(false)) return;
    }
    setState(st.set);
    if (!await sleep(st.hold || 1500, my)) return;
  }
  if (!await sleep(own ? 2400 : 1200, my)) return;
  own ? play(i, own) : play((i + 1) % plays.length);
}
tabs.forEach(b => b.addEventListener('click', () => { closeInfo(); play(+b.dataset.i); }));

// 올리거나 초점을 주면 한 줄 설명. 누르면 그 요소가 나오는 장면으로 넘어간다. 무대를 끌면 돌아간다
const uses = (p, id) => JSON.stringify([p.start, p.steps.map(s => [s.go, s.set, s.pre])]).includes('"' + id + '"');
const jump = n => { if (n.ik) return openInfo(n.ik, n.g); if (SW && SW.nodes.includes(n.id)) return flip(n); for (let k = 1; k <= plays.length; k++) { const i = (curI + k) % plays.length; if (uses(plays[i], n.id)) return play(i); } };
const byEl = el => { const g = el.closest && el.closest('.node'); return g && Object.values(N).find(n => n.g === g); };
Object.values(N).forEach(n => {
  const g = n.g, tell = on => { held = on ? { n: '설명', p: `${n.t}: ${n.d}` } : null; Object.values(N).forEach(x => { x.g.classList.toggle('pick', on && x === n); x.lab.classList.toggle('pick', on && x === n); }); paint(); };
  n.tell = tell; if (!n.d) return;
  g.addEventListener('pointerenter', ev => ev.pointerType === 'mouse' && !drag && !n.mute && tell(true));
  g.addEventListener('pointerleave', ev => { if (ev.pointerType === 'mouse') { n.mute = false; tell(false); } });
  g.addEventListener('focus', () => tell(true)); g.addEventListener('blur', () => tell(false));
  g.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); jump(n); } else if (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') { ev.preventDefault(); turn(cam.yaw + (ev.key === 'ArrowLeft' ? -.12 : .12)); } });
});
// 눌러서 여는 설명(S.info): 밑줄 친 이름표나 블록을 누르면 아래 설명 칸에 열리고, 다시 누르거나 다른 곳을 누르면 닫힌다. 열려 있는 동안 장면은 멈춘다
const INFO = !mini && S.info || {}, infoEl = say.querySelector('.info'); let infoKey = null;
const closeInfo = () => { if (!infoKey) return; infoKey = null; infoEl.hidden = true; say.classList.remove('info-open'); paused = false; svg.querySelectorAll('[aria-expanded]').forEach(x => x.setAttribute('aria-expanded', false)); };
const openInfo = (k, src) => { if (infoKey === k) return closeInfo(); closeInfo(); const v = INFO[k]; if (!v) return; infoKey = k; paused = true; held = null; paint();
  infoEl.innerHTML = `<p><b>${esc(v.t || k)}</b>${esc(v.d)}</p>${v.why ? `<p class="why"><b>왜 쓰나</b>${v.why.map(x => `<span>${esc(x)}</span>`).join('')}</p>` : ''}${v.no ? `<dl><div><dt>없을 때</dt><dd>${esc(v.no)}</dd></div><div><dt>있을 때</dt><dd>${esc(v.yes)}</dd></div></dl>` : ''}`;
  infoEl.hidden = false; say.classList.add('info-open'); src && src.setAttribute('aria-expanded', true); };
const tag = (el, k) => { if (!INFO[k]) return; el.dataset.info = k; el.classList.add('has-info'); el.setAttribute('tabindex', 0); el.setAttribute('role', 'button'); el.setAttribute('aria-expanded', false); el.setAttribute('aria-label', k + ' 설명 열기');
  el.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); openInfo(k, el); } else if (ev.key === 'Escape') closeInfo(); }); };
links.forEach(l => l.act && tag(l.act, l.act.textContent)); zones.forEach(o => tag(o.tx, o.z.t));
Object.values(N).forEach(n => { n.ik = INFO[n.info] ? n.info : INFO[n.t] ? n.t : null; if (n.ik && !(SW && SW.nodes.includes(n.id))) { n.lab.classList.add('has-info'); n.g.setAttribute('aria-expanded', false); } else n.ik = null; });
addEventListener('keydown', ev => ev.key === 'Escape' && closeInfo());
const turn = y => { cam.yaw = Math.max(Y0 - YR, Math.min(Y0 + YR, y)); render(); };
let drag = null;
svg.addEventListener('pointerdown', ev => { drag = { x: ev.clientX, yaw: cam.yaw, n: byEl(ev.target), info: ev.target.dataset && ev.target.dataset.info, src: ev.target, moved: false, touch: ev.pointerType !== 'mouse' }; svg.setPointerCapture(ev.pointerId); });
svg.addEventListener('pointermove', ev => { if (!drag) return; const dx = ev.clientX - drag.x; if (!drag.moved && Math.abs(dx) < 5) return; drag.moved = true; svg.classList.add('turning'); turn(drag.yaw + dx * .006); });
const up = () => { if (!drag) return; const d = drag; drag = null; svg.classList.remove('turning'); if (d.moved) return; if (d.info) return openInfo(d.info, d.src); if (!d.n) return closeInfo(); if (!d.n.ik) closeInfo(); jump(d.n); if (d.n.ik) return; if (!d.touch && d.n.tell) { d.n.mute = true; d.n.tell(false); } if (d.touch && d.n.tell) { d.n.tell(true); setTimeout(() => d.n.tell(false), 2400); } };
svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', () => { drag = null; svg.classList.remove('turning'); });
addEventListener('message', ev => { const t = ev.data && ev.data.type; if (t === 'pause') paused = true; else if (t === 'resume') paused = false; });
document.addEventListener('visibilitychange', () => { if (document.hidden) paused = true; else paused = false; });
// 처음 한 번: 잠깐 멈춰 있다가 한쪽으로 살짝 돌았다 제자리로 돌아온다(끌어서 돌려 볼 수 있다는 귀띔). 만지면 바로 멈춘다
if (emb && !RM) addEventListener('load', () => { const A = alt ? .12 : .18; let stop = false; svg.addEventListener('pointerdown', ev => { if (ev.isTrusted) stop = true; }, { once: true, capture: true });
  setTimeout(() => { const t0 = performance.now(); const tick = now => { if (stop) return; const k = Math.min(1, (now - t0) / 800); turn(Y0 + A * Math.sin(Math.PI * k)); if (k < 1) requestAnimationFrame(tick); }; requestAnimationFrame(tick); }, 600); }, { once: true });
play(0);
})();
