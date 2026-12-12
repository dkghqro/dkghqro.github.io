// 오브제 공통 틀. 각 오브제는 window.SCENE 에 요소(nodes), 길(links), 장면(plays)을 적는다.
// 장면은 저절로 차례로 돈다. 요소에 올리거나 누르면 그 요소의 한 줄 설명이 아래에 나오고, 요소는 끌어서 옮길 수 있다.
(() => {
const S = window.SCENE, Q = new URLSearchParams(location.search), mini = Q.has('mini') && S.mini;
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const NS = 'http://www.w3.org/2000/svg';
const mk = (n, a = {}, p) => { const x = document.createElementNS(NS, n); for (const k in a) x.setAttribute(k, a[k]); p && p.appendChild(x); return x; };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
if (mini) document.documentElement.classList.add('mini');
const root = document.getElementById('o');
// 좁은 화면에서는 세로 배치(tall)를 쓴다
const alt = mini ? S.mini : (S.tall && innerWidth < 560 ? S.tall : null);
const plays = mini ? S.mini.plays : S.plays;
const vb = alt ? alt.view : [0, 0, S.view[0], S.view[1]];
root.innerHTML = `<div class="tabs" role="tablist" aria-label="장면">${plays.map((p, i) => `<button type="button" role="tab" data-i="${i}">${esc(p.t)}</button>`).join('')}</div>
  <svg viewBox="${vb.join(' ')}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${esc(S.title)}"></svg>
  <div class="say" aria-live="off"><span class="n"></span><p></p></div>
  <p class="key" aria-hidden="true">${(S.key || [['req', '요청'], ['res', '응답']]).map(([c, t]) => `<span><i class="${c}"></i>${esc(t)}</span>`).join('')}</p>`;
const svg = root.querySelector('svg'), say = root.querySelector('.say'), sayN = say.querySelector('.n'), sayP = say.querySelector('p');
const tabs = [...root.querySelectorAll('.tabs button')];
const gZ = mk('g', {}, svg), gL = mk('g', {}, svg), gT = mk('g', {}, svg), gN = mk('g', {}, svg);
const N = Object.fromEntries(S.nodes.filter(n => !alt || alt.pos[n.id]).map(n => [n.id, { ...n, w: n.w || 132, h: n.h || 56, ...(alt ? { x: alt.pos[n.id][0], y: alt.pos[n.id][1], w: alt.w || 112 } : {}) }]));

(alt ? [] : S.zones || []).forEach(z => { const g = mk('g', { class: 'zone' }, gZ); mk('rect', { x: z.x, y: z.y, width: z.w, height: z.h }, g); mk('text', { x: z.x + 12, y: z.y + 22 }, g).textContent = z.t; });
// 길은 가로·세로로만 긋는다. r: 'h' 가로 먼저, 'v' 세로 먼저, 's' 가운데서 세로로 꺾기, 'z' 가운데서 가로로 꺾기, ['x'|'y', 값] 그 줄을 지나가기
const links = S.links.filter(([a, b, dash]) => N[a] && N[b] && !(mini && dash)).map(([a, b, dash, r]) => ({ a, b, r: (alt && alt.route && alt.route[a + '>' + b]) || (alt ? null : r), el: mk('polyline', { class: 'link' + (dash ? ' dash' : '') }, gL) }));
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
const drawLinks = () => links.forEach(l => l.el.setAttribute('points', route(l).map(p => p.join(',')).join(' ')));
const along = (a, b) => { const l = links.find(l => (l.a === a && l.b === b) || (l.a === b && l.b === a)); if (!l) return [[N[a].x, N[a].y], [N[b].x, N[b].y]]; const p = route(l); return l.a === a ? p : p.reverse(); };
Object.values(N).forEach(n => {
  const g = n.g = mk('g', { class: 'node' + (n.c ? ' ' + n.c : ''), tabindex: 0, role: 'button', 'aria-label': `${n.t}. ${n.d || ''}` }, gN);
  mk('rect', { x: -n.w / 2, y: -n.h / 2, width: n.w, height: n.h }, g);
  mk('text', { class: 't', y: n.s ? -3 : 5 }, g).textContent = n.t;
  if (n.s) mk('text', { class: 's', y: 16 }, g).textContent = n.s;
  n.b = mk('text', { class: 'b', y: n.h / 2 + 20 }, g);
  n.base = n.c || '';
});
const place = n => n.g.setAttribute('transform', `translate(${n.x},${n.y})`);
Object.values(N).forEach(place); drawLinks();

// 시간: 멈춤(화면 밖, 탭 숨김)일 때는 흐르지 않는다
let paused = false, run = 0;
const frame = () => new Promise(r => requestAnimationFrame(r));
const sleep = async (ms, my) => { let t = 0, last = performance.now(); while (t < ms) { const now = await frame(); if (my !== run) return false; if (!paused) t += Math.min(50, now - last); last = now; } return true; };
const ease = t => 1 - Math.pow(1 - t, 3);
async function hop(a, b, kind, my, end) {
  const B = N[b];
  links.forEach(l => { if ((l.a === a && l.b === b) || (l.a === b && l.b === a)) l.el.classList.add('on'); });
  if (RM) return true;
  const g = mk('g', { class: 'tok ' + (kind || 'req') }, gT); mk('circle', { r: 7 }, g); mk('path', { d: 'M-6 -6 6 6M6 -6-6 6' }, g);
  const D = 560; let t = 0, last = performance.now();
  // 막히는 요청은 상자 앞에서 멈춘다
  const P = along(a, b), seg = P.slice(1).map((p, i) => Math.hypot(p[0] - P[i][0], p[1] - P[i][1])), len = Math.max(1, seg.reduce((x, y) => x + y, 0));
  const lastH = Math.abs(P[P.length - 1][1] - P[P.length - 2][1]) < 1;
  const stop = end === 'drop' ? Math.max(0, 1 - ((lastH ? B.w : B.h) / 2 + 16) / len) : 1;
  const at = k => { let d = k * len, i = 0; while (i < seg.length - 1 && d > seg[i]) d -= seg[i++]; const u = seg[i] ? d / seg[i] : 0; return [P[i][0] + (P[i + 1][0] - P[i][0]) * u, P[i][1] + (P[i + 1][1] - P[i][1]) * u]; };
  while (t < D) { const q = at(ease(t / D) * stop); g.setAttribute('transform', `translate(${q[0]},${q[1]})`);
    const now = await frame(); if (my !== run) { g.remove(); return false; } if (!paused) t += Math.min(50, now - last); last = now; }
  if (end === 'drop') { g.classList.add('x'); await sleep(560, my); }
  g.remove(); return my === run;
}
const setState = set => { for (const id in set || {}) { const v = set[id], n = N[id]; const c = typeof v === 'string' ? v : v.c; n.g.setAttribute('class', 'node ' + (c ?? n.base)); n.b.textContent = (typeof v === 'object' && v.n) || ''; } };
const reset = () => { Object.values(N).forEach(n => { n.g.setAttribute('class', 'node ' + n.base); n.b.textContent = ''; }); links.forEach(l => l.el.classList.remove('on')); gT.innerHTML = ''; };
let cur = { n: '', p: '' }, held = null;
const paint = () => { const v = held || cur; sayN.textContent = v.n; sayP.textContent = v.p; say.classList.toggle('hold', !!held); };

async function play(i) {
  const my = ++run, p = plays[i];
  tabs.forEach((b, j) => b.setAttribute('aria-selected', j === i));
  reset(); setState(p.start);
  for (let s = 0; s < p.steps.length; s++) {
    const st = p.steps[s];
    links.forEach(l => l.el.classList.remove('on'));
    cur = { n: `${s + 1} / ${p.steps.length}`, p: st.say }; paint();
    setState(st.pre);
    for (const group of st.go || []) {
      const par = Array.isArray(group[0]) ? group : [group];
      const ok = await Promise.all(par.map(h => hop(h[0], h[1], st.tok, my, h[2] || (st.end && group === st.go[st.go.length - 1] ? st.end : ''))));
      if (ok.includes(false)) return;
    }
    setState(st.set);
    if (!await sleep(st.hold || 1500, my)) return;
  }
  if (!await sleep(1200, my)) return;
  play((i + 1) % plays.length);
}
tabs.forEach(b => b.addEventListener('click', () => play(+b.dataset.i)));

// 올리거나 누르면 한 줄 설명. 끌면 요소가 따라오고 길이 함께 움직인다
const pt = ev => { const m = svg.getScreenCTM().inverse(); return { x: ev.clientX * m.a + ev.clientY * m.c + m.e, y: ev.clientX * m.b + ev.clientY * m.d + m.f }; };
Object.values(N).forEach(n => {
  const g = n.g, tell = on => { held = on ? { n: '설명', p: `${n.t}: ${n.d}` } : null; Object.values(N).forEach(x => x.g.classList.toggle('pick', on && x === n)); paint(); };
  if (!n.d) return;
  g.addEventListener('pointerenter', ev => ev.pointerType === 'mouse' && tell(true));
  g.addEventListener('pointerleave', ev => ev.pointerType === 'mouse' && tell(false));
  g.addEventListener('focus', () => tell(true)); g.addEventListener('blur', () => tell(false));
  let d = null;
  g.addEventListener('pointerdown', ev => { const p = pt(ev); d = { dx: n.x - p.x, dy: n.y - p.y }; g.setPointerCapture(ev.pointerId); g.classList.add('drag'); if (ev.pointerType !== 'mouse') tell(true); });
  g.addEventListener('pointermove', ev => { if (!d) return; const p = pt(ev); n.x = Math.max(vb[0] + n.w / 2, Math.min(vb[0] + vb[2] - n.w / 2, p.x + d.dx)); n.y = Math.max(vb[1] + n.h / 2, Math.min(vb[1] + vb[3] - n.h / 2 - 22, p.y + d.dy)); place(n); drawLinks(); });
  const up = ev => { if (!d) return; d = null; g.classList.remove('drag'); if (ev.pointerType !== 'mouse') setTimeout(() => tell(false), 2400); };
  g.addEventListener('pointerup', up); g.addEventListener('pointercancel', up);
});
addEventListener('message', ev => { const t = ev.data && ev.data.type; if (t === 'pause') paused = true; else if (t === 'resume') paused = false; });
document.addEventListener('visibilitychange', () => { if (document.hidden) paused = true; else paused = false; });
play(0);
})();
