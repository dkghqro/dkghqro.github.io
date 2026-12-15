// 평면 오브제 공통 틀(Canvas 2D 와 DOM). 빌드 없이 쓰는 전역 스크립트이고 바깥 파일을 읽지 않는다. 내보내는 것은 window.KITX
// 하는 일: 화면 틀(제목, 무대, 범례, 단계 설명), 캔버스 크기 맞춤, 마우스·터치 위치와 속도, 그리기 반복, 단계와 키보드, 사이트와 주고받는 메시지
(() => {
const Q = new URLSearchParams(location.search);
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches || Q.has('still') || Q.has('thumb');
const C = { ink: '#151515', sub: '#5c5c58', line: '#dededa', line2: '#c6c6c1', g1: '#d6d5d0', g3: '#8f8e88', hover: '#e9e9e5', acc: '#0a6b45', bg: Q.has('thumb') ? '#fff' : '#f6f6f3', white: '#fff' };
const FONT = '"Pretendard Sub","Pretendard Variable",Pretendard,-apple-system,system-ui,"Apple SD Gothic Neo","Malgun Gothic",sans-serif';
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const easeIO = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
// 길 위를 가는 물건: 처음과 끝 25%만 가속·감속하고 가운데는 같은 빠르기
const glide = t => t <= 0 ? 0 : t >= 1 ? 1 : t < .25 ? t * t / .375 : t > .75 ? 1 - (1 - t) * (1 - t) / .375 : (t - .125) / .75;

function mount(opt) {
  const root = document.getElementById('o'), H = document.documentElement;
  const emb = parent !== window || Q.has('embed'), thumb = Q.has('thumb'), narrow = !thumb && innerWidth < 640;
  const post = m => { if (parent === window) return; try { parent.postMessage(m, location.origin); } catch (e) {} };
  if (emb) H.classList.add('emb', 'wall'); if (thumb) H.classList.add('thumb'); if (narrow) H.classList.add('narrow');
  if (opt.narrowH) H.style.setProperty('--nh', opt.narrowH + 'px');
  const steps = opt.steps || null;
  root.className = 'ox';
  root.innerHTML = `<header class="ox-hd"><h1>${esc(opt.title)}</h1><p>${esc(opt.lead || '')}</p></header>
  <div class="ox-stage${opt.touch === 'none' ? ' t-none' : ''}"><canvas role="img" aria-label="${esc(opt.title + '. ' + (opt.lead || ''))}"></canvas><div class="ox-over"></div>
    <div class="ox-corner"><p class="ox-key">${(opt.key || []).map(([c, t]) => `<span><i class="${c}"></i>${esc(t)}</span>`).join('')}</p><p class="ox-hint">${esc(opt.hint || '')}</p></div></div>
  <div class="ox-say${steps ? '' : ' one'}"><span class="n"></span><p class="p" aria-live="polite"></p>
    <div class="nav"${steps || opt.nav ? '' : ' hidden'}><button type="button" class="prev">${esc(opt.nav ? opt.nav[0] : '이전')}</button><button type="button" class="next">${esc(opt.nav ? opt.nav[1] : '다음')}</button></div></div>`;
  const $ = s => root.querySelector(s), stage = $('.ox-stage'), cv = $('canvas'), g = cv.getContext('2d'), sayN = $('.ox-say .n'), sayP = $('.ox-say .p');
  if (narrow) $('.ox-say').append($('.ox-corner'));
  const ptr = { x: 0, y: 0, vx: 0, vy: 0, in: false, down: false, t: 0 };
  const x = { root, stage, over: $('.ox-over'), cv, g, W: 0, H: 0, dpr: 1, RM, narrow, emb, thumb, C, FONT, ptr, steps, step: 0, clamp, easeIO, glide, esc,
    font: (px, w = 400) => { g.font = `${w} ${px}px ${FONT}`; },
    say: (t, head) => { const h = (head ? `<b>${esc(head)}</b>` : '') + esc(t), was = sayP.innerHTML; sayP.innerHTML = h;   // 문장이 바뀌면 200ms 로 나타난다(처음 한 번과 움직임 줄임에서는 그대로)
      if (was && was !== sayP.innerHTML && !RM && sayP.animate) sayP.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: 'cubic-bezier(.05,.7,.1,1)' }); },
    wake: () => wake(), go: (i, anim) => go(i, anim) };
  const piece = opt.make(x);

  // 그리기 반복: 움직일 것이 남았을 때만 돈다. 화면 밖이거나 가려지면 멈춘다
  let raf = 0, last = 0, paused = false;
  const frame = now => { raf = 0; const dt = Math.min(.05, Math.max(.001, (now - last) / 1000)); last = now;
    const k = Math.exp(-dt * 7); ptr.vx *= k; ptr.vy *= k;
    const more = piece.tick ? piece.tick(dt, now) : false; g.setTransform(x.dpr, 0, 0, x.dpr, 0, 0); piece.draw && piece.draw();
    if ((more || Math.abs(ptr.vx) + Math.abs(ptr.vy) > 4) && !paused && !RM) raf = requestAnimationFrame(frame); };
  function wake() { if (raf || paused || !x.W) return; last = performance.now() - 16; raf = requestAnimationFrame(frame); }
  const hold = on => { paused = on; if (on) { cancelAnimationFrame(raf); raf = 0; } else wake(); };

  // 크기가 바뀌면 다시 계산하고 다시 그린다
  const fit = () => { const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; x.W = w; x.H = h; x.dpr = Math.min(devicePixelRatio || 1, 2);
    cv.width = Math.round(w * x.dpr); cv.height = Math.round(h * x.dpr); g.setTransform(x.dpr, 0, 0, x.dpr, 0, 0); piece.resize && piece.resize(); piece.draw && piece.draw(); wake(); };
  new ResizeObserver(fit).observe(stage);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);

  // 마우스·터치: 위치와 속도(px/초)
  const at = ev => { const b = stage.getBoundingClientRect(), nx = ev.clientX - b.left, ny = ev.clientY - b.top, now = performance.now(), dt = Math.max(8, now - ptr.t) / 1000;
    if (ptr.in && now - ptr.t < 120) { ptr.vx += ((nx - ptr.x) / dt - ptr.vx) * .5; ptr.vy += ((ny - ptr.y) / dt - ptr.vy) * .5; }
    ptr.x = nx; ptr.y = ny; ptr.t = now; ptr.in = true; };
  const free = ev => !(ev.target.closest && ev.target.closest('button'));
  stage.addEventListener('pointermove', ev => { at(ev); piece.move && piece.move(ev); wake(); });
  stage.addEventListener('pointerdown', ev => { if (ev.button) return; at(ev); if (!free(ev)) return; ptr.down = true; try { stage.setPointerCapture(ev.pointerId); } catch (e) {} piece.down && piece.down(ev); wake(); });
  const up = ev => { if (!ptr.down) return; ptr.down = false; piece.up && piece.up(ev); if (ev.pointerType !== 'mouse') ptr.in = false; wake(); };
  stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', ev => { ptr.cancel = true; up(ev); ptr.cancel = false; });
  stage.addEventListener('pointerleave', () => { if (ptr.down) return; ptr.in = false; piece.leave && piece.leave(); wake(); });

  // 단계
  function go(i, anim = true) { if (!steps) return; i = clamp(i, 0, steps.length - 1); x.step = i; const s = steps[i];
    sayN.textContent = `단계 ${i + 1} / ${steps.length}`; x.say(s.say, s.t);
    $('.prev').disabled = i === 0; $('.next').disabled = i === steps.length - 1;
    piece.step && piece.step(i, anim && !RM); post({ type: 'obj-step', step: i + 1 }); wake(); }
  const nav = d => steps ? go(x.step + d) : piece.nav && (piece.nav(d), wake());
  $('.prev').addEventListener('click', () => nav(-1)); $('.next').addEventListener('click', () => nav(1));
  addEventListener('keydown', ev => { if (ev.altKey || ev.ctrlKey || ev.metaKey) return;
    if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') { ev.preventDefault(); nav(ev.key === 'ArrowRight' ? 1 : -1); }
    else if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.closest && ev.target.closest('button')) return;
    else if (piece.key && piece.key(ev)) { ev.preventDefault(); wake(); } });

  // 사이트와 주고받는 메시지(입체 오브제와 같은 약속)
  document.addEventListener('visibilitychange', () => hold(document.hidden));
  addEventListener('message', ev => { const t = ev.data && ev.data.type; if (t === 'pause') hold(true); else if (t === 'resume') hold(false); });
  post({ type: 'obj-core', play: opt.title, q: opt.q || opt.title, gist: steps ? opt.lead || '' : '', work: opt.work || '', flow: steps ? steps.map((s, i) => [s.t, s.say, [i + 1]]) : [], more: [], core: [] });
  if (emb && narrow) new ResizeObserver(() => post({ type: 'obj-size', h: Math.ceil(root.getBoundingClientRect().height) })).observe(root);
  let wasNarrow = narrow; addEventListener('resize', () => { if (!thumb && (innerWidth < 640) !== wasNarrow) location.reload(); });

  fit(); if (steps) go(0, false); else if (opt.say) x.say(opt.say);
  window.__ox = { x, piece, get running() { return !!raf; } };
  return x;
}
window.KITX = { mount, RM, C, FONT, clamp, easeIO, glide };
})();
