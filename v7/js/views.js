// 화면 모양. site.json 메뉴의 "view" 값이 아래 함수 이름입니다.
// 이 파일: 오브제를 띄우는 틀(mountObject)과 노트의 오브제·만드는 과정. 나머지 화면은 view-*.js
// 모든 글은 data/*.json 에서 옵니다. 여기에 사실 문장을 직접 쓰지 않습니다.
(() => {
const e = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// 오브제: 한 번 띄운 것은 화면 밖 보관함에 두었다가 다시 꺼냄(다시 불러오지 않음)
const KEEP = 'moveBefore' in Element.prototype;
const pool = { el: null, map: new Map() };
const poolEl = () => pool.el || (pool.el = Object.assign(document.createElement('div'), { id: 'obj-pool', inert: true }), pool.el.setAttribute('aria-hidden', 'true'),
  pool.el.style.cssText = 'position:fixed;left:-10000px;top:0;width:0;height:0;visibility:hidden;pointer-events:none', document.body.append(pool.el), pool.el);
async function mountObject(box, ctx, id, extra = '') {
  const lab = await ctx.load('lab');
  const o = lab.items.find(x => x.id === id); if (!o || !box) return null;
  const key = id + extra;
  let f = KEEP && pool.map.get(key);
  const post = type => { try { f.contentWindow.postMessage({ type }, '*'); } catch {} };
  let gone = false;
  if (f) { pool.map.delete(key); f.style.width = f.style.height = ''; box.moveBefore(f, null); f.classList.add('in'); }
  else {
    f = document.createElement('iframe'); f.title = o.t;
    f.addEventListener('load', () => f.classList.add('in'), { once: true });
    setTimeout(() => { const go = () => { if (!gone) { f.src = o.path + '?embed=1' + extra; box.appendChild(f); } };
      'requestIdleCallback' in window ? requestIdleCallback(go, { timeout: 600 }) : go(); }, ctx.reduced?.matches ? 0 : 320);
  }
  let on = true, vis = !document.hidden;
  const sync = () => post(on && vis ? 'resume' : 'pause');
  const io = new IntersectionObserver(es => { on = es[0].isIntersecting; sync(); }); io.observe(box);
  const vc = () => { vis = !document.hidden; sync(); }; document.addEventListener('visibilitychange', vc);
  ctx.onLeave(() => {
    gone = true; io.disconnect(); document.removeEventListener('visibilitychange', vc);
    if (KEEP && f.isConnected && f.getAttribute('src') && box.clientWidth) { post('pause'); f.style.width = box.clientWidth + 'px'; f.style.height = box.clientHeight + 'px'; poolEl().moveBefore(f, null); pool.map.set(key, f); }
    else { f.src = 'about:blank'; f.remove(); }
  });
  return o;
}

window.mountObject = mountObject;
window.views = Object.assign(window.views || {}, {

  // 노트 > 공방: 오브제 한 점씩
  async lab(el, _, ctx) {
    const d = await ctx.load('lab'), items = ctx.visible(d.items);
    el.innerHTML = `<h1 class="ph">${e(d.title)}</h1>${d.note ? `<p class="note">${e(d.note)}</p>` : ''}
      <div class="lab-show"><div class="lab-stage" id="ls"></div><div class="lab-cap" id="lc"></div></div>
      <div class="lab-tabs" role="tablist">${items.map(x => `<button type="button" role="tab" data-id="${e(x.id)}"><img src="media/thumbs/${e(x.id)}.webp" alt="" width="160" height="90" loading="lazy"><span>${e(x.t)}</span></button>`).join('')}</div>`;
    const stage = el.querySelector('#ls'), cap = el.querySelector('#lc');
    let leave = null, turn = 0;
    const pick = async id => {
      const old = leave, oldF = stage.querySelector('iframe'), my = ++turn; leave = null;
      // 이전 오브제는 새 오브제가 보일 준비가 될 때까지 남겨 두고, 그 순간 무대와 설명 글을 함께 바꾼다(무대가 비거나 둘이 겹쳐 보이지 않게)
      const swap = !!(old && oldF && !ctx.reduced?.matches);
      if (old && !swap) old();
      if (swap) stage.classList.add('cut');
      el.querySelectorAll('.lab-tabs button').forEach(b => { const on = b.dataset.id === id; on ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'); b.setAttribute('aria-selected', on); if (on) b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); });
      const local = []; const o = await mountObject(stage, { ...ctx, onLeave: f => local.push(f) }, id);
      leave = () => local.forEach(f => f());
      const show = () => { if (o && my === turn) cap.innerHTML = `<b>${e(o.t)}</b><p>${e(o.d)}</p><small>조작 ${e(o.act)} / 제작 ${e(o.mat)}</small>`; };
      if (!swap) show();
      else {
        const t0 = performance.now();
        const tick = () => {
          const ready = [...stage.querySelectorAll('iframe')].some(x => x !== oldF && x.classList.contains('in'));
          if (ready || my !== turn || performance.now() - t0 > 1500) { old(); show(); requestAnimationFrame(() => my === turn && stage.classList.remove('cut')); }
          else requestAnimationFrame(tick);
        };
        tick();
      }
      history.replaceState(null, '', `${ctx.base}/${id}`);
    };
    ctx.onLeave(() => leave && leave());
    el.querySelectorAll('.lab-tabs button').forEach(b => b.addEventListener('click', () => pick(b.dataset.id)));
    pick(items.find(x => x.id === ctx.sub) ? ctx.sub : items[0].id);
  },

  // 노트 > 만드는 과정
  async making(el, _, ctx) {
    const d = await ctx.load('making'), vs = ctx.visible(d.versions);
    el.innerHTML = `<h1 class="ph">${e(d.title)}</h1>${d.note ? `<p class="note">${e(d.note)}</p>` : ''}
      <h2 class="sec">지킨 기준</h2><ol class="rules">${d.rules.map(r => `<li>${e(r)}</li>`).join('')}</ol>
      <h2 class="sec">버전 기록</h2>
      <ul class="ver">${vs.map(v => `<li><b>${e(v.v)}</b><span>${e(v.t)}${v.review ? `<br><span class="cap">지적 · ${e(v.review)}</span>` : ''}</span><span class="cap">고친 것 · ${e(v.fix)}</span></li>`).join('')}</ul>
      <h2 class="sec">${e(d.draftsTitle)}</h2><p class="note">${e(d.draftsNote)}</p>
      <div class="nt"><ul class="dr">${d.drafts.map(x => `<li${x.pick ? ' class="pick"' : ''}><img src="media/drafts/${e(x.k)}.webp" alt="시안 ${e(x.k)} ${e(x.t)} 화면" width="960" height="600" loading="lazy">
        <b><span>${e(x.k)}</span>${e(x.t)}</b><p>${e(x.d)}</p></li>`).join('')}</ul></div>`;
  }
});
})();
