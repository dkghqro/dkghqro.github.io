// 노트 > RDB 성능 튜닝, 참고한 사이트
// 튜닝 글의 문장과 숫자는 data/logs.json 에서만 온다
(() => {
  const e = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  window.views = Object.assign(window.views || {}, {
    async tuning(el, _, ctx) {
      const N = (await ctx.load('notes')).tuning, L = await ctx.load('logs');
      const row = (t, v, cls) => v ? `<div class="${cls || ''}"><dt>${t}</dt><dd>${v}</dd></div>` : '';
      // 이전·지금 시간을 같은 눈금의 선 두 줄로
      const times = x => { const m = /([\d.]+)초\s*→\s*([\d.]+)초/.exec(x.result); if (!m) return ''; const a = +m[1], b = +m[2];
        return `<div class="tm" role="img" aria-label="고치기 전 ${a}초, 고친 뒤 ${b}초"><span>고치기 전</span><i style="width:100%"></i><b>${a}초</b><span>고친 뒤</span><i class="now" style="width:${(b / a * 100).toFixed(2)}%"></i><b>${b}초</b></div>`; };
      const size = `<figure class="sz"><figcaption>${e(N.size.cap)}</figcaption>
        ${[N.size.a, N.size.b].map(([t, v, n], i) => `<div><span>${e(t)}</span><i${i ? ' class="mem"' : ''} style="width:${n / N.size.a[2] * 100}%"></i><b>${e(v)}</b></div>`).join('')}</figure>`;
      const grid = on => `<div class="bl">${Array.from({ length: 96 }, (_, i) => (on(i) ? `<i class="on" style="--d:${i}"></i>` : '<i></i>')).join('')}</div>`;
      const blocks = `<figure class="bk"><figcaption>${e(N.blocks.cap)}</figcaption>
        <div><span>${e(N.blocks.before)}</span>${grid(i => i % 7 !== 3)}</div><div><span>${e(N.blocks.after)}</span>${grid(i => i > 40 && i < 45)}</div></figure>`;
      // 맨 위에 문제·원인·결정을 세우고, 건마다 정한 것 한 문장을 먼저 둔다. 안전장치와 확인까지 접지 않고 다 보인다
      el.innerHTML = `<article class="nt">
        <h1 class="ph">${e(N.title)}</h1><p class="note">${e(N.note)}</p>
        <div class="cols core"><dl>${N.core.map(([k, v]) => row(e(k), e(v), k === '제가 정한 것' ? 'me' : '')).join('')}</dl><div class="figs">${size}${blocks}</div></div>
        ${N.order.map((id, n) => { const x = L.items.find(v => v.id === id), sk = N.skip[id] || '', rest = x.decision.replace(sk, '').trim();
          const more = (N.full.includes(id) ? row('제가 정한 것', e(rest)) : '') + row('확인', e(x.check));
          return `<section>
          <h2 class="sec"><span>${n + 1}</span>${e(N.names[id])}</h2>
          <div class="cols"><div><p class="ld">${e(N.lead[id])}</p>
            <dl>${row('증상', e(x.symptom))}${n ? row('원인(AI 분석)', e(x.cause)) : ''}${row('쓰지 않은 방법', e(sk))}${row('안전장치', e(x.safety))}${more}</dl></div>
            <div class="figs">${times(x)}${x.resultNote ? `<p class="rn">${e(x.resultNote)}</p>` : ''}</div></div></section>`; }).join('')}
        <p class="more"><a href="${e(N.object.href)}">${e(N.object.t)}</a><span>${e(N.object.d)}</span></p>
      </article>`;
      // 「현재 페이지 문서만」 격자는 읽는 칸이 마우스를 올린 자리로 옮겨 간다(마우스가 있는 기기에서만)
      const bl2 = el.querySelector('.bk>div+div .bl');
      if (bl2 && matchMedia('(hover:hover) and (pointer:fine)').matches) { const cs = [...bl2.children];
        const put = k => { k = Math.max(0, Math.min(cs.length - 4, k)); cs.forEach((c, i) => c.classList.toggle('on', i >= k && i < k + 4)); };
        bl2.addEventListener('pointermove', ev => { const i = cs.indexOf(ev.target); if (i >= 0) { bl2.classList.add('live'); put(i - 1); } });
        bl2.addEventListener('pointerleave', () => put(41)); }
      // 그림은 화면에 들어올 때 한 번 채워진다. 움직임을 줄인 환경과 스크립트가 없을 때는 끝난 모습 그대로다
      if (!ctx.reduced?.matches) {
        const figs = [...el.querySelectorAll('.figs>*')];
        const io = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { io.unobserve(x.target); x.target.classList.remove('pre'); } }), { threshold: .4 });
        figs.forEach(f => { f.classList.add('pre'); io.observe(f); }); ctx.onLeave(() => io.disconnect());
      }
    },

    async refs(el, _, ctx) {
      const R = (await ctx.load('notes')).refs;
      el.innerHTML = `<div class="nt">
        <h1 class="ph">${e(R.title)}</h1><p class="note">${e(R.note)}</p>
        ${R.groups.map(g => `<h2 class="sec">${e(g)}</h2><ul class="rf">${R.rows.filter(r => r.k === g).map(r => `<li><a href="${e(r.u)}" target="_blank" rel="noopener noreferrer">${e(r.n)}</a><span>${e(r.g)}</span><span class="h">${e(r.h)}</span></li>`).join('')}</ul>`).join('')}
      </div>`;
    }
  });
})();
