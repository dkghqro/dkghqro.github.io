// 노트 > 라이브러리: 쓸 만한 GitHub 라이브러리와 적용 원리 그림
// 이 화면이 맡는 것: 라이브러리를 사이트에 넣는 여섯 단계 그림과, 살펴본 라이브러리 목록. 문장은 data/libs.json 에만 둔다
// 그림은 「AI와 일하는 방식」의 여섯 단계 그림과 같은 문법(번호 원, 잇는 선, 초록 줄 = 이 사이트가 고른 길)
(() => {
  const e = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  window.views = Object.assign(window.views || {}, {
    async libs(el, _, ctx) {
      const D = await ctx.load('libs'), H = D.howto, L = D.list;
      const pick = H.lanes.findIndex(x => x.pick);
      // 칸: 1단계 원은 가운데 줄, 2단계는 세 갈래(고른 줄에만 번호 원), 3단계부터는 고른 줄
      const cells = i => H.lanes.map((ln, r) => {
        const lead = i === 0 ? r === 1 : r === pick;
        const side = i === 1 && r !== pick ? `<i class="dot" data-side></i><span class="why">${e(ln.why)}</span>` : '';
        return `<div class="c${r === pick ? ' pk' : ''}${lead ? ' has' : ''}">${lead ? `<i class="dot lead${i === 0 ? ' k' : ''}">${i + 1}</i>` : side}</div>`;
      }).join('');
      el.innerHTML = `<div class="lb">
        <h1 class="ph">${e(D.title)}</h1><p class="note">${e(D.note)}</p>
        <h2 class="sec">${e(H.title)}</h2><p class="note">${e(H.note)}</p>
        <div class="hw" role="group" aria-label="${e(H.aria)}">
          <div class="lab" aria-hidden="true">${H.lanes.map(x => `<span${x.pick ? ' class="me"' : ''}>${e(x.t)}</span>`).join('')}</div>
          <ol class="sts">${H.steps.map((s, i) => `<li class="st">${cells(i)}
            <div class="tx"><b>${e(s.t)}</b><p>${e(s.d)}</p>${i === 1 ? `<ul>${H.lanes.map(x => `<li${x.pick ? ' class="me"' : ''}>${e(x.t)}: ${e(x.why)}</li>`).join('')}</ul>` : ''}</div></li>`).join('')}</ol>
          <svg class="wire" aria-hidden="true"><polyline class="side"/><polyline class="side"/><polyline class="main" pathLength="1"/></svg>
        </div>
        <div class="steps">${H.steps.map((s, i) => `<section><div class="l"><h3><span>${i + 1}</span>${e(s.t)}</h3></div>
          <div class="r">${s.body.map(p => `<p>${e(p)}</p>`).join('')}
          ${s.rows ? `<dl>${s.rows.map(([k, v]) => `<div><dt>${e(k)}</dt><dd>${e(v)}</dd></div>`).join('')}</dl>` : ''}
          ${s.code ? `<pre>${e(s.code).replace(/\//g, '/<wbr>')}</pre>` : ''}</div></section>`).join('')}</div>
        <h2 class="sec">${e(L.title)}</h2><p class="note">${e(L.note)}</p>
        <details class="lsf"><summary>${L.rows.length}가지 모두 보기</summary>${L.groups.map(g => `<h3 class="grp">${e(g)}</h3><ul class="ls">${L.rows.filter(r => r.k === g).map(r => `<li>
          <a href="${e(r.u)}" target="_blank" rel="noopener noreferrer">${e(r.n)}</a><span class="t${r.tried ? ' y' : ''}">${r.tried ? '써 봄' : '읽음'}</span>
          <span>${e(r.use)}</span><span class="h">${e(r.here)}</span></li>`).join('')}</ul>`).join('')}</details>
        ${D.demos ? `<p class="more"><a href="${e(D.demos.href)}" target="_blank" rel="noopener">${e(D.demos.t)}</a><span>${e(D.demos.d)}</span></p>` : ''}
      </div>`;

      // 선: 번호 원을 순서대로 잇고, 고르지 않은 두 갈래는 옅은 선으로. 원마다 선 길이 비율(--at)을 넣어 선이 닿을 때 켜지게 한다
      const hw = el.querySelector('.hw'), svg = hw.querySelector('.wire'), [s0, s1, main] = svg.querySelectorAll('polyline');
      const leads = [...hw.querySelectorAll('.dot.lead')], sides = [...hw.querySelectorAll('.dot[data-side]')];
      const draw = () => {
        if (!hw.isConnected) { removeEventListener('resize', onR); return; }
        const o = svg.getBoundingClientRect(), c = d => { const r = d.getBoundingClientRect(); return [r.left + r.width / 2 - o.left, r.top + r.height / 2 - o.top]; };
        const pts = leads.map(c), str = a => a.map(p => p.map(v => v.toFixed(1)).join(',')).join(' ');
        main.setAttribute('points', str(pts));
        [s0, s1].forEach((pl, i) => pl.setAttribute('points', sides[i] && sides[i].offsetParent ? str([pts[0], c(sides[i])]) : ''));
        let acc = 0; const len = [0]; for (let i = 1; i < pts.length; i++) { acc += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); len.push(acc); }
        leads.forEach((d, i) => d.style.setProperty('--at', (len[i] / acc).toFixed(4)));
      };
      let rt; const onR = () => { clearTimeout(rt); rt = setTimeout(draw, 120); };
      addEventListener('resize', onR); draw(); document.fonts?.ready.then(draw);
      if (!ctx.reduced?.matches) requestAnimationFrame(() => { draw(); hw.classList.add('run'); });

      // 목록 등장: anime.js(MIT). 이 화면에 들어올 때만 내려받는다. 못 받거나 움직임을 줄인 환경에서는 목록이 처음부터 그대로 보인다
      if (!ctx.reduced?.matches) {
        const got = window.anime ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'vendor/anime-5.0.1.umd.min.js'; s.onload = ok; s.onerror = no; document.head.append(s); });
        got.then(() => {
          if (!el.isConnected) return;
          const io = new IntersectionObserver(es => es.forEach(x => {
            if (!x.isIntersecting) return; io.unobserve(x.target);
            window.anime.animate(x.target.children, { opacity: [0, 1], y: [8, 0], duration: 320, delay: window.anime.stagger(40), ease: window.anime.cubicBezier(.2, 0, 0, 1) });
          }), { threshold: .15 });
          // 화면을 열었을 때는 아무것도 숨기지 않는다. 처음 스크롤한 뒤에만, 아직 화면 아래에 있는 목록을 숨겼다가 들어올 때 올린다
          const arm = () => el.querySelectorAll('.ls').forEach(u => { if (u.getBoundingClientRect().top < innerHeight) return; [...u.children].forEach(li => li.style.opacity = 0); io.observe(u); });
          const show = () => { io.disconnect(); el.querySelectorAll('.ls > *').forEach(li => li.style.opacity = ''); };
          addEventListener('scroll', arm, { once: true, passive: true }); addEventListener('beforeprint', show);
          ctx.onLeave(() => { io.disconnect(); removeEventListener('scroll', arm); removeEventListener('beforeprint', show); });
        }).catch(() => {});
      }
    }
  });
})();
