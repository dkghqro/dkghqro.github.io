// 화면 모양. site.json 메뉴의 "view" 값이 아래 함수 이름입니다.
// 이 파일: 오브제를 띄우는 틀(mountObject), 오브제 화면, 노트의 만드는 과정. 나머지 화면은 view-*.js
// 모든 글은 data/*.json 에서 옵니다. 여기에 사실 문장을 직접 쓰지 않습니다.
(() => {
const e = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// 오브제: 한 번 띄운 것은 화면 밖 보관함에 두었다가 다시 꺼냄(다시 불러오지 않음)
const KEEP = 'moveBefore' in Element.prototype;
const pool = { el: null, map: new Map() };
const poolEl = () => pool.el || (pool.el = Object.assign(document.createElement('div'), { id: 'obj-pool', inert: true }), pool.el.setAttribute('aria-hidden', 'true'),
  pool.el.style.cssText = 'position:fixed;left:-10000px;top:0;width:0;height:0;visibility:hidden;pointer-events:none', document.body.append(pool.el), pool.el);
// opt.min: 무대가 이보다 좁으면 이 폭으로 그린 뒤 줄여서 보여 준다(좁은 무대에서 오브제 배치가 겹치지 않게)
// opt.delay: 띄우기 전 기다리는 시간, opt.onTouch: 보는 사람이 오브제를 처음 만졌을 때
async function mountObject(box, ctx, id, extra = '', opt = {}) {
  const lab = await ctx.load('lab');
  const o = lab.items.find(x => x.id === id); if (!o || !box) return null;
  const key = id + extra;
  let f = KEEP && pool.map.get(key);
  const post = type => { try { f.contentWindow.postMessage({ type }, '*'); } catch {} };
  let gone = false, done;
  const ready = new Promise(r => done = r);
  const fit = () => {
    if (!opt.min || !f) return;
    const w = box.clientWidth, h = box.clientHeight; if (!w) return;
    const vw = Math.max(w, opt.min), k = w / vw;
    f.style.width = vw + 'px'; f.style.height = Math.round(h / k) + 'px'; f.style.transform = k < 1 ? `scale(${k})` : '';
  };
  const touch = () => { if (!opt.onTouch) return; try { const w = f.contentWindow, h = ev => { if (!ev.isTrusted) return; w.removeEventListener('pointerdown', h, true); if (!gone) opt.onTouch(); }; w.addEventListener('pointerdown', h, true); } catch {} };
  // 눌러야 그림이 생기는 오브제는 처음 한 번 몇 군데를 대신 눌러 둔다(빈 화면으로 시작하지 않게)
  const demo = () => { if (!opt.demo || f.dataset.demo) return; f.dataset.demo = '1';
    opt.demo.forEach(([x, y], i) => setTimeout(() => { if (gone) return; try { const w = f.contentWindow; w.dispatchEvent(new w.PointerEvent('pointerdown', { clientX: w.innerWidth * x, clientY: w.innerHeight * y, button: 0, bubbles: true })); } catch {} }, 700 + i * 420)); };
  if (f) { pool.map.delete(key); f.style.width = f.style.height = f.style.transform = ''; fit(); box.moveBefore(f, null); f.classList.add('in'); touch(); done(); }
  else {
    f = document.createElement('iframe'); f.title = o.t;
    f.addEventListener('load', () => { f.classList.add('in'); touch(); demo(); done(); }, { once: true });
    setTimeout(() => { const go = () => { if (!gone) { f.src = o.path + '?embed=1' + extra; fit(); box.appendChild(f); } };
      'requestIdleCallback' in window ? requestIdleCallback(go, { timeout: 600 }) : go(); }, opt.delay ?? (ctx.reduced?.matches ? 0 : 320));
  }
  const ro = opt.min && 'ResizeObserver' in window ? new ResizeObserver(fit) : null; ro?.observe(box);
  let on = true, vis = !document.hidden;
  const sync = () => post(on && vis ? 'resume' : 'pause');
  const io = new IntersectionObserver(es => { on = es[0].isIntersecting; sync(); }); io.observe(box);
  const vc = () => { vis = !document.hidden; sync(); }; document.addEventListener('visibilitychange', vc);
  ctx.onLeave(() => {
    gone = true; io.disconnect(); ro?.disconnect(); document.removeEventListener('visibilitychange', vc); done();
    if (KEEP && f.isConnected && f.getAttribute('src') && box.clientWidth) { post('pause'); if (!opt.min) { f.style.width = box.clientWidth + 'px'; f.style.height = box.clientHeight + 'px'; } poolEl().moveBefore(f, null); pool.map.set(key, f);
      // 보관은 최근 넷까지만. 오브제를 스무 개 다 넘겨 보면 입체 여섯 개의 그리기 자원까지 계속 쥐고 있게 된다
      while (pool.map.size > 4) { const [k, old] = pool.map.entries().next().value; pool.map.delete(k); old.src = 'about:blank'; old.remove(); } }
    else { f.src = 'about:blank'; f.remove(); }
  });
  return { o, ready };
}

const DEMO = {};
window.mountObject = mountObject;
// 오브제 화면에서 쓰는 큰 파일은 한가할 때나 메뉴에 마우스를 올렸을 때 미리 받아 둔다
let warmed = false;
const warm3d = () => { if (warmed) return; warmed = true; ['obj3d/vendor/three/three.bundle.min.js', 'obj3d/kit3d.js', 'obj3d/kit3d.css'].forEach(h => { const l = document.createElement('link'); l.rel = 'prefetch'; l.href = h; document.head.append(l); }); };
'requestIdleCallback' in window ? requestIdleCallback(warm3d, { timeout: 4000 }) : setTimeout(warm3d, 2000);
document.getElementById('gnb')?.addEventListener('pointerover', ev => { if (ev.target.closest?.('a[data-id="objects"]')) warm3d(); });
window.views = Object.assign(window.views || {}, {

  // 오브제: 위에 작품 이름과 질문·설명, 화면 폭 가득한 옅은 띠가 무대, 그 아래에 오브제 목록과 개념
  async lab(el, _, ctx) {
    const d = await ctx.load('lab'), items = ctx.visible(d.items), RM = !!ctx.reduced?.matches;
    const two = n => String(n).padStart(2, '0');
    // 목록은 만든 방법에 따라 두 줄로 나눈다(입체 모형 / 평면 그림)
    const kind = x => !x ? '' : /^obj3d\//.test(x.path) ? '입체' : '평면';
    el.innerHTML = `<div class="gal">
      <div class="lab-h"><h1 class="ph">${e(d.title)}</h1>${d.note ? `<p class="note">${e(d.note)}</p>` : ''}</div>
      <p class="lab-q" id="lqm"></p>
      <div class="lab-stage" id="ls"><img class="lab-poster" id="lp" alt=""><p class="lab-hint" id="lh" aria-hidden="true"></p></div>
      <div class="lab-core" id="lk" aria-live="polite"></div>
      <div class="lab-cap"><div id="lc" aria-live="polite"></div>
        <p class="lab-nav"><button type="button" data-go="-1" aria-label="이전 오브제"><i></i></button><span id="ln"></span><button type="button" data-go="1" aria-label="다음 오브제"><i></i></button></p></div>
      <div class="lab-tabs" role="tablist" aria-label="오브제 목록" style="--n:${items.length}">${['입체', '평면'].map(k => { const xs = items.filter(x => kind(x) === k); return xs.length ? `<div class="lt-row" role="presentation"><span class="lt-g" role="presentation">${k}</span><div class="lt-items" role="presentation">${xs.map(x => `<button type="button" role="tab" data-id="${e(x.id)}"><img src="media/thumbs/${e(x.id)}.webp" alt="" width="220" height="147"><span>${e(x.t)}</span></button>`).join('')}</div></div>` : ''; }).join('')}</div></div>`;
    const stage = el.querySelector('#ls'), cap = el.querySelector('#lc'), hint = el.querySelector('#lh'), no = el.querySelector('#ln'), box = el.querySelector('.gal');
    const tabs = items.map(x => el.querySelector(`.lab-tabs button[data-id="${CSS.escape(x.id)}"]`)), poster = el.querySelector('#lp');
    const wait = ms => new Promise(r => setTimeout(r, ms));
    let leave = null, turn = 0, cur = 0;
    // 누르는 순간 무대와 이름표가 함께 옅어지고, 새 오브제가 준비되면 함께 나타난다
    let keep = false;   // 목록에서 화살표 키로 넘길 때는 무대 쪽으로 화면을 올리지 않는다(초점이 있는 목록이 화면 밖으로 밀려나지 않게)
    const pick = async id => {
      const my = ++turn, first = !leave;
      cur = Math.max(0, items.findIndex(x => x.id === id)); const x = items[cur];
      // 목록에서 골랐는데 무대 윗부분이 화면 밖이면, 바뀐 무대가 보이도록 제목 줄까지 올라간다(움직임 줄임이면 바로 이동)
      const qEl = el.querySelector('#lqm'), anchor = qEl.offsetHeight ? qEl : stage, topH = document.querySelector('.top')?.offsetHeight || 56;
      const up = !keep && !first && stage.getBoundingClientRect().top < topH - 8;
      tabs.forEach(b => { const on = b.dataset.id === x.id; on ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'); b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; if (on && !first && !up && b.getBoundingClientRect().top < innerHeight - 40) b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); });
      history.replaceState(null, '', `${ctx.base}/${x.id}`);
      // 모형이 뜨기 전에는 같은 각도의 정지 그림이 무대를 채운다
      const next = `media/posters/${x.id}${stage.clientWidth < 640 ? '-n' : ''}.webp`, th = tabs[cur].querySelector('img');
      if (up) scrollTo({ top: Math.max(0, anchor.getBoundingClientRect().top + scrollY - topH - 24), behavior: RM ? 'instant' : 'smooth' });
      // 고른 작은 그림이 무대 자리로 커진다(화면 전환 기능이 있는 브라우저에서만. 없으면 옅어졌다 나타난다)
      if (!first && !up && !RM && document.startViewTransition && th.offsetWidth && stage.getBoundingClientRect().bottom > innerHeight * .4) {
        const ok = await Promise.race([new Promise(r => { const im = new Image(); im.onload = () => r(1); im.onerror = () => r(0); im.src = next; }), wait(200)]); if (my !== turn) return;
        if (ok) th.style.viewTransitionName = 'obj-fig';
        const vt = document.startViewTransition(() => { th.style.viewTransitionName = ''; poster.src = next; if (ok) poster.style.viewTransitionName = 'obj-fig'; box.classList.add('out', 'cut'); });
        vt.finished.catch(() => {}).then(() => { poster.style.viewTransitionName = ''; box.classList.remove('cut'); });
        try { await vt.updateCallbackDone; } catch {} if (my !== turn) return;
      } else { poster.src = next; if (!first && !RM) { box.classList.add('out'); await wait(120); if (my !== turn) return; } }
      if (leave) { leave(); leave = null; }
      const local = [], off = () => local.forEach(f => f());
      hint.classList.remove('used'); stage.classList.toggle('tall', !!x.tall); stage.style.height = stage.style.aspectRatio = '';
      const r = await mountObject(stage, { ...ctx, onLeave: f => local.push(f) }, x.id, '', { min: x.tall ? 0 : 700, delay: first ? undefined : 0, demo: DEMO[x.id], onTouch: () => hint.classList.add('used') });
      if (my !== turn) { off(); return; }
      leave = off;
      el.querySelector('#lqm').innerHTML = x.q ? `<span>${e(x.t)}<em class="lq-n">${two(cur + 1)} / ${two(items.length)}<button type="button" class="lq-all">목록 보기 ↓</button></em></span>${e(x.q)}` : '';
      el.querySelector('.lq-all')?.addEventListener('click', () => el.querySelector('.lab-tabs').scrollIntoView({ block: 'start', behavior: RM ? 'instant' : 'smooth' }));
      cap.innerHTML = `<b>${e(x.t)}</b>${x.q ? `<p class="lq">${e(x.q)}</p>` : ''}${x.work ? `<p class="wk">${e(x.work)}</p>` : ''}<p>${e(x.d)}</p><dl><div><dt>만든 방법</dt><dd>${e(x.mat)}</dd></div></dl>`;
      hint.innerHTML = `<svg viewBox="0 0 20 20" width="20" height="20"><circle cx="10" cy="10" r="2.5" fill="currentColor"/><path d="M6 6.5 2.5 10 6 13.5M14 6.5 17.5 10 14 13.5" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>${e(x.act)}`;
      no.textContent = `${two(cur + 1)} / ${two(items.length)}`;
      await Promise.race([r.ready, wait(1200)]);
      if (my === turn) box.classList.remove('out');
    };
    // 오브제가 장면마다 넘겨 주는 핵심 개념을 판 아래에 이름과 설명으로 보여 준다(누르지 않아도 읽힘)
    const core = el.querySelector('#lk');
    const mark = n => core.querySelectorAll('dl>div,.lk-f>li').forEach(d => d.classList.toggle('on', (d.dataset.at || '').split(',').includes(String(n))));
    let stepNo = 0;
    const onCore = ev => { const m = ev.data; if (ev.origin !== location.origin || !m) return;
      if (m.type === 'obj-step') { stepNo = m.step; return mark(stepNo); }
      if (m.type === 'obj-size') { if (stage.classList.contains('tall') && stage.clientWidth < 640 && m.h > 200) { stage.style.aspectRatio = 'auto'; stage.style.height = m.h + 12 + 'px'; } return; }
      if (m.type !== 'obj-core') return;
      try { ev.source.document.documentElement.classList.add('emb', 'wall'); } catch (x) {}
      if (m.gist) core.innerHTML = `<p class="lk-h"><b>${e(m.q || m.play)}</b></p><p class="lk-g">${e(m.gist)}</p>
        <ol class="lk-f">${m.flow.map(([k, d, at]) => `<li data-at="${at.join(',')}"><b>${e(k)}</b><p>${e(d)}</p></li>`).join('')}</ol>
        ${m.work ? `<p class="lk-w"><b>제가 한 일</b>${e(m.work)}</p>` : ''}
        ${m.more.length ? `<details><summary>자세히</summary><dl>${m.more.map(([k, d]) => `<div><dt>${e(k)}</dt><dd>${e(d)}</dd></div>`).join('')}</dl></details>` : ''}`;
      else core.innerHTML = m.core.length ? `<p class="lk-h"><b>핵심 개념</b><span>${e(m.play)}</span></p><dl>${m.core.map(([k, d, at]) => `<div data-at="${at.join(',')}"><dt>${e(k)}</dt><dd>${e(d)}</dd></div>`).join('')}</dl>` : '';
      mark(stepNo); };
    addEventListener('message', onCore);
    ctx.onLeave(() => { turn++; leave && leave(); removeEventListener('message', onCore); });
    const step = n => pick(items[(cur + n + items.length) % items.length].id);
    tabs.forEach(b => b.addEventListener('click', ev => { const kb = ev.detail === 0; pick(b.dataset.id).then(() => { if (!kb) return; const h = el.querySelector('#lqm'); const t = h && h.offsetHeight ? h : stage; t.tabIndex = -1; t.focus({ preventScroll: true }); }); }));
    el.querySelectorAll('.lab-nav button').forEach(b => b.addEventListener('click', () => step(+b.dataset.go)));
    el.querySelector('.lab-tabs').addEventListener('keydown', ev => { if (ev.key !== 'ArrowRight' && ev.key !== 'ArrowLeft') return; ev.preventDefault(); keep = true; step(ev.key === 'ArrowRight' ? 1 : -1).then(() => { keep = false; tabs[cur].focus(); }, () => { keep = false; }); });
    pick(items.find(x => x.id === ctx.sub) ? ctx.sub : items[0].id);
  },

  // 노트 > 만드는 과정
  async making(el, _, ctx) {
    const d = await ctx.load('making'), vs = ctx.visible(d.versions);
    // 버전마다 화면 구조를 선 몇 개로 줄인 그림(120×75). 실제 캡처가 아니라 틀만 보여 준다
    const L = (x, y, w, c = 'g') => `<rect class="${c}" x="${x}" y="${y}" width="${w}" height="2"/>`, rows = (x, y, ws, c) => ws.map((w, i) => L(x, y + i * 6, w, c)).join('');
    const SK = {
      v2: `<rect class="k" x="12" y="10" width="38" height="5"/>${rows(12, 23, [96, 88, 96, 70])}<rect class="k" x="12" y="49" width="24" height="3"/>${rows(12, 57, [96, 80])}`,
      v3: `${L(8, 7, 14, 'k')}${rows(84, 7, [28])}<rect class="f" x="8" y="15" width="104" height="32"/><path class="s" d="M22 39 40 27 58 34 76 23 98 30"/>${rows(8, 54, [44, 36])}${rows(66, 54, [46, 30])}`,
      v4: `<rect class="k" x="10" y="30" width="34" height="4"/><rect class="k" x="10" y="38" width="26" height="4"/>${rows(10, 49, [30])}<path class="p" d="M58 46 86 33 112 44 84 57Z"/><path class="p k" d="M58 38 86 25 112 36 84 49Z"/><path class="p" d="M58 30 86 17 112 28 84 41Z"/>`,
      v5: `<rect class="f" x="1" y="1" width="26" height="73"/>${rows(6, 12, [14, 16, 12, 16, 13], 'k')}<rect class="k" x="36" y="11" width="40" height="4"/><rect class="s" x="36.5" y="23.5" width="46" height="40"/>${rows(90, 24, [22, 18, 22, 16, 20])}`,
      v6: `<rect class="f" x="1" y="1" width="26" height="73"/>${rows(6, 12, [14, 16, 12], 'k')}${rows(6, 38, [16, 13, 15], 'k')}<rect class="k" x="92" y="5" width="22" height="5" rx="2.5"/><rect class="k" x="36" y="13" width="40" height="4"/><rect class="s" x="36.5" y="25.5" width="36" height="38"/><rect class="s" x="78.5" y="25.5" width="36" height="38"/>`,
      v7: `${L(8, 7, 12, 'k')}${[40, 54, 68, 82].map(x => L(x, 7, 9, 'k')).join('')}<rect class="g" x="1" y="13" width="118" height="1"/>${rows(8, 24, [15, 17, 13, 16])}<rect class="k" x="34" y="23" width="52" height="5"/>${rows(34, 35, [70, 58])}<rect class="g" x="34" y="54" width="78" height="2"/><rect class="a" x="92" y="54" width="20" height="2"/>`,
    };
    const sk = v => SK[v] ? `<svg class="vs" viewBox="0 0 120 75" aria-hidden="true" focusable="false"><rect class="fr" x=".5" y=".5" width="119" height="74"/>${SK[v]}</svg>` : '<span class="vs"></span>';
    el.innerHTML = `<h1 class="ph">${e(d.title)}</h1>${d.note ? `<p class="note">${e(d.note)}</p>` : ''}
      ${d.draftsLink ? `<p class="mk-to"><button type="button">${e(d.draftsLink)}</button></p>` : ''}
      ${d.loop ? `<h2 class="sec">${e(d.loopTitle)}</h2><ol class="mk-loop">${d.loop.map((x, i) => `<li${x.me ? ' class="me"' : ''}><b><i>${i + 1}</i>${e(x.t)}</b><span class="vl">${e(x.who)}</span><p>${e(x.d)}</p></li>`).join('')}</ol>${d.loopNext ? `<p class="mk-next">${e(d.loopNext)}</p>` : ''}` : ''}
      <h2 class="sec">지킨 기준</h2><ol class="rules">${d.rules.map(r => `<li>${e(r)}</li>`).join('')}</ol>
      <h2 class="sec">버전 기록</h2>
      <ul class="ver vx">${vs.map((v, i) => `<li${i === vs.length - 1 ? ' class="now"' : ''}><b>${e(v.v)}</b>${sk(v.v)}<strong class="vt">${e(v.t)}</strong>${v.review ? `<p class="vr"><span class="vl">지적</span>${e(v.review)}</p>` : ''}<p class="vf"><span class="vl">고친 것</span>${e(v.fix)}</p></li>`).join('')}</ul>
      <h2 class="sec" id="mkdr" tabindex="-1">${e(d.draftsTitle)}</h2><p class="note">${e(d.draftsNote)}</p>
      <div class="nt"><ul class="dr">${d.drafts.map(x => `<li${x.pick ? ' class="pick"' : ''}><img src="media/drafts/${e(x.k)}.webp" alt="시안 ${e(x.k)} ${e(x.t)} 화면" width="960" height="600" loading="lazy">
        <b><span>${e(x.k)}</span>${e(x.t)}</b><p>${e(x.d)}</p></li>`).join('')}</ul></div>`;
    // 제목 아래 링크: 시안 그림이 있는 맨 아래 구역으로 내려간다
    el.querySelector('.mk-to button')?.addEventListener('click', () => { const t = el.querySelector('#mkdr'); t.scrollIntoView({ behavior: ctx.reduced?.matches ? 'auto' : 'smooth', block: 'start' }); t.focus({ preventScroll: true }); });
  }
});
})();
