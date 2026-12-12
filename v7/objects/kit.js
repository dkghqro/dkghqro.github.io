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
const vb = alt ? alt.view : [0, 0, S.view[0], S.view[1]];
root.innerHTML = `<div class="tabs" role="tablist" aria-label="장면">${plays.map((p, i) => `<button type="button" role="tab" data-i="${i}">${esc(p.t)}</button>`).join('')}</div>
  <svg role="img" aria-label="${esc(S.title)}"></svg>
  <div class="say" aria-live="off"><span class="n"></span><p></p><small class="core"></small></div>
  <p class="key" aria-hidden="true">${(S.key || [['req', '요청'], ['res', '응답']]).map(([c, t]) => `<span><i class="${c}"></i>${esc(t)}</span>`).join('')}${!mini && S.sw ? `<span class="sw">${esc(S.sw.hint)}</span>` : ''}<span class="turn">끌어서 돌려 보기</span></p>`;
const svg = root.querySelector('svg'), say = root.querySelector('.say'), sayN = say.querySelector('.n'), sayP = say.querySelector('p');
const tabs = [...root.querySelectorAll('.tabs button')];
svg.removeAttribute('viewBox');
const gP = mk('g', {}, svg), gL = mk('g', {}, svg), gN = mk('g', {}, svg), gT = mk('g', {}, svg), gB = mk('g', { class: 'labels' }, svg);
const N = Object.fromEntries(S.nodes.filter(n => !alt || alt.pos[n.id]).map(n => [n.id, { ...n, w: n.w || 132, ...(alt ? { x: alt.pos[n.id][0], y: alt.pos[n.id][1], w: alt.w || 112 } : {}) }]));
// 요소는 무대 위에 놓인 입체 블록이다. 종류마다 크기가 다르다: box 상자, pill 낮은 판, db 원통, wall 벽, dot 낮은 원판
Object.values(N).forEach(n => {
  const k = n.k = n.k || 'box';
  if (k === 'db') { n.r = 44; n.bh = n.z || 58; n.bw = n.bd = 88; }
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
const links = S.links.filter(([a, b, dash]) => N[a] && N[b] && !(mini && dash)).map(([a, b, dash, r, act]) => ({ a, b, r: (alt && alt.route && alt.route[a + '>' + b]) || (alt ? null : r), el: mk('polyline', { class: 'link' + (dash ? ' dash' : '') }, gL), act: act && !mini ? mk('text', { class: 'act' }, gB) : null, at: ((alt || S).act || {})[a + '>' + b] }));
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
  n.lab = mk('g', { class: 'lab' + (n.lp === 'on' ? ' on-top' : '') }, gB); n.tt = mk('text', { class: 't' }, n.lab); n.tt.textContent = n.t; n.b = mk('text', { class: 'b' }, n.lab); n.in = !mini && n.s && (n.lp === 'on' && n.k !== 'wall' || n.k === 'db'); if (n.in) { n.sb = mk('text', { class: 'sb' }, n.lab); n.sb.textContent = n.s; }
});
const toks = new Set();
const render = () => {
  drawPlate(plate[0] + plate[2] / 2, plate[1] + plate[3] / 2, plate[2], plate[3], -10, 0);
  zones.forEach(({ z, el, tx }) => { const c = [[z.x, z.y], [z.x + z.w, z.y], [z.x + z.w, z.y + z.h], [z.x, z.y + z.h]].map(p => P(p[0], p[1])); el.setAttribute('points', pts(c)); const t = z.lp ? P(z.lp[0], z.lp[1]) : alt ? P(z.x + z.w - 30, z.y + z.h - 9) : P(z.x + z.w / 2, z.y + z.h - 12); tx.setAttribute('x', t[0]); tx.setAttribute('y', t[1] + 4); });
  links.forEach(l => { const R = route(l); l.el.setAttribute('points', pts(R.map(p => P(p[0], p[1], 1))));
    if (!l.act) return; let m = l.at;
    if (!m) { let best = 0; R.slice(1).forEach((p, i) => { const d = Math.hypot(p[0] - R[i][0], p[1] - R[i][1]); if (d > best) { best = d; m = [(p[0] + R[i][0]) / 2, (p[1] + R[i][1]) / 2 + 20]; } }); }
    const q = P(m[0], m[1]); l.act.setAttribute('x', q[0].toFixed(1)); l.act.setAttribute('y', (q[1] + 4).toFixed(1)); });
  const order = Object.values(N).map(n => {
    const t = P(n.x, n.y, n.bh), b = P(n.x, n.y, 0);
    if (n.r) { const rx = n.r * sc, ry = rx * cam.k; n.tp.setAttribute('cx', t[0]); n.tp.setAttribute('cy', t[1]); n.tp.setAttribute('rx', rx); n.tp.setAttribute('ry', ry);
      n.sd.setAttribute('d', `M${t[0] - rx} ${t[1]}L${b[0] - rx} ${b[1]}A${rx} ${ry} 0 0 0 ${b[0] + rx} ${b[1]}L${t[0] + rx} ${t[1]}Z`); n.top = t[1] - ry; }
    else { n.draw(n.x + n.ox, n.y + n.oy, n.bw, n.bd, 0, n.bh); const h = (Math.abs(n.bw * Math.sin(cam.yaw)) + Math.abs(n.bd * Math.cos(cam.yaw))) / 2 * cam.k * sc; n.top = t[1] - h; }
    const up = n.top - t[1], rx = (n.r || 0) * sc;
    if (n.lp === 'on' && n.k === 'wall') { const f = P(n.x + n.ox, n.y + n.oy, n.bh); n.tt.setAttribute('x', -n.bw / 4 * sc); n.tt.setAttribute('y', 4.5); n.b.setAttribute('x', n.bw / 2 * sc - 12); n.b.setAttribute('y', 4.5); n.b.style.textAnchor = 'end'; n.lab.setAttribute('transform', `translate(${f[0].toFixed(1)},${f[1].toFixed(1)})`); }
    else if (n.lp === 'ft') { const f = P(n.x + n.ox, n.y + n.oy + n.bd / 2 + 16, 0); n.tt.setAttribute('y', 4.5); n.b.setAttribute('y', 22); n.lab.setAttribute('transform', `translate(${f[0].toFixed(1)},${f[1].toFixed(1)})`); }
    else if (n.lp === 'on') { n.tt.setAttribute('y', n.in ? -5 : 4.5); n.in && n.sb.setAttribute('y', 11); n.b.setAttribute('y', up - 8); }
    else if (n.lp === 'dn') { const dn = b[1] - t[1] + rx * cam.k; n.tt.setAttribute('y', dn + 16); n.b.setAttribute('y', dn + 33); n.in && n.sb.setAttribute('y', 4.5); }
    else if (n.lp === 'up') { n.tt.setAttribute('y', up - 9); n.b.setAttribute('y', up - 26); n.in && n.sb.setAttribute('y', 4.5); }
    else { const d = n.lp === 'r' ? 1 : -1; n.tt.setAttribute('x', d * (rx + 8)); n.tt.setAttribute('y', 4.5); n.tt.style.textAnchor = d > 0 ? 'start' : 'end'; n.b.setAttribute('x', -d * (rx + 8)); n.b.setAttribute('y', 4.5); n.b.style.textAnchor = d > 0 ? 'end' : 'start'; }
    if (n.lp !== 'ft' && !(n.lp === 'on' && n.k === 'wall')) n.lab.setAttribute('transform', `translate(${t[0].toFixed(1)},${t[1].toFixed(1)})`); n.dep = P(n.x + n.ox, n.y + n.oy)[2]; return n; }).sort((a, b) => a.dep - b.dep);
  order.forEach(n => gN.appendChild(n.g));
  toks.forEach(k => { const q = P(k.x, k.y, 9); k.g.setAttribute('transform', `translate(${q[0].toFixed(1)},${q[1].toFixed(1)})`); });
};
fit(); render();
new ResizeObserver(() => { fit(); render(); }).observe(svg);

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
const setState = set => { for (const id in set || {}) { const v = set[id], n = N[id]; const c = typeof v === 'string' ? v : v.c; n.g.setAttribute('class', n.kc + (c ?? n.base)); n.lab.classList.toggle('inv', n.lp === 'on' && /ok|done/.test(c ?? n.base)); const t = (typeof v === 'object' && v.n) || ''; if (alt && n.in) { n.sb.textContent = t || n.s; n.sb.classList.toggle('st', !!t); } else { n.b.textContent = t || (n.in ? '' : n.s) || ''; n.b.classList.toggle('s', !t); } } };
const reset = () => { Object.values(N).forEach(n => { n.g.setAttribute('class', n.kc + n.base); n.lab.classList.remove('inv'); n.b.textContent = (n.in ? '' : n.s) || ''; n.b.classList.add('s'); if (n.in) { n.sb.textContent = n.s; n.sb.classList.remove('st'); } }); links.forEach(l => { l.el.classList.remove('on'); l.act && l.act.classList.remove('on'); }); gT.innerHTML = ''; toks.clear(); };
let cur = { n: '', p: '' }, held = null;
const paint = () => { const v = held || cur; sayN.textContent = v.n; sayP.textContent = v.p; say.classList.toggle('hold', !!held); };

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
  reset(); setState(p.start);
  for (let s = 0; s < p.steps.length; s++) {
    const st = p.steps[s];
    links.forEach(l => { l.el.classList.remove('on'); l.act && l.act.classList.remove('on'); });
    cur = { n: own ? `직접 바꿈 ${s + 1} / ${p.steps.length}` : `${s + 1} / ${p.steps.length}`, p: st.say }; paint();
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
tabs.forEach(b => b.addEventListener('click', () => play(+b.dataset.i)));

// 올리거나 초점을 주면 한 줄 설명. 누르면 그 요소가 나오는 장면으로 넘어간다. 무대를 끌면 돌아간다
const uses = (p, id) => JSON.stringify([p.start, p.steps.map(s => [s.go, s.set, s.pre])]).includes('"' + id + '"');
const jump = n => { if (SW && SW.nodes.includes(n.id)) return flip(n); for (let k = 1; k <= plays.length; k++) { const i = (curI + k) % plays.length; if (uses(plays[i], n.id)) return play(i); } };
const byEl = el => { const g = el.closest && el.closest('.node'); return g && Object.values(N).find(n => n.g === g); };
Object.values(N).forEach(n => {
  const g = n.g, tell = on => { held = on ? { n: '설명', p: `${n.t}: ${n.d}` } : null; Object.values(N).forEach(x => { x.g.classList.toggle('pick', on && x === n); x.lab.classList.toggle('pick', on && x === n); }); paint(); };
  n.tell = tell; if (!n.d) return;
  g.addEventListener('pointerenter', ev => ev.pointerType === 'mouse' && !drag && !n.mute && tell(true));
  g.addEventListener('pointerleave', ev => { if (ev.pointerType === 'mouse') { n.mute = false; tell(false); } });
  g.addEventListener('focus', () => tell(true)); g.addEventListener('blur', () => tell(false));
  g.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); jump(n); } else if (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') { ev.preventDefault(); turn(cam.yaw + (ev.key === 'ArrowLeft' ? -.12 : .12)); } });
});
const turn = y => { cam.yaw = Math.max(Y0 - YR, Math.min(Y0 + YR, y)); render(); };
let drag = null;
svg.addEventListener('pointerdown', ev => { drag = { x: ev.clientX, yaw: cam.yaw, n: byEl(ev.target), moved: false, touch: ev.pointerType !== 'mouse' }; svg.setPointerCapture(ev.pointerId); });
svg.addEventListener('pointermove', ev => { if (!drag) return; const dx = ev.clientX - drag.x; if (!drag.moved && Math.abs(dx) < 5) return; drag.moved = true; svg.classList.add('turning'); turn(drag.yaw + dx * .006); });
const up = () => { if (!drag) return; const d = drag; drag = null; svg.classList.remove('turning'); if (d.moved || !d.n) return; jump(d.n); if (!d.touch && d.n.tell) { d.n.mute = true; d.n.tell(false); } if (d.touch && d.n.tell) { d.n.tell(true); setTimeout(() => d.n.tell(false), 2400); } };
svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', () => { drag = null; svg.classList.remove('turning'); });
addEventListener('message', ev => { const t = ev.data && ev.data.type; if (t === 'pause') paused = true; else if (t === 'resume') paused = false; });
document.addEventListener('visibilitychange', () => { if (document.hidden) paused = true; else paused = false; });
play(0);
})();
