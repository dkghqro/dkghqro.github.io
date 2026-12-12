// 노트 > RDB 성능 튜닝, 레이아웃 레퍼런스
// 튜닝 글의 문장과 숫자는 data/logs.json 에서만 온다
(() => {
  const e = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  window.views = Object.assign(window.views || {}, {
    async tuning(el, _, ctx) {
      const N = (await ctx.load('notes')).tuning, L = await ctx.load('logs');
      const row = (t, v, cls) => v ? `<div class="${cls || ''}"><dt>${t}</dt><dd>${v}</dd></div>` : '';
      // 이전·지금 시간을 같은 눈금의 선 두 줄로
      const times = x => { const m = /([\d.]+)초\s*→\s*([\d.]+)초/.exec(x.result); if (!m) return ''; const a = +m[1], b = +m[2];
        return `<div class="tm" role="img" aria-label="이전 ${a}초, 지금 ${b}초"><span>이전</span><i style="width:100%"></i><b>${a}초</b><span>지금</span><i class="now" style="width:${(b / a * 100).toFixed(2)}%"></i><b>${b}초</b></div>`; };
      const size = `<figure class="sz"><figcaption>${e(N.size.cap)}</figcaption>
        ${[N.size.a, N.size.b].map(([t, v, n], i) => `<div><span>${e(t)}</span><i${i ? ' class="mem"' : ''} style="width:${n / N.size.a[2] * 100}%"></i><b>${e(v)}</b></div>`).join('')}</figure>`;
      const grid = on => `<div class="bl">${Array.from({ length: 96 }, (_, i) => (on(i) ? `<i class="on" style="--d:${i}"></i>` : '<i></i>')).join('')}</div>`;
      const blocks = `<figure class="bk"><figcaption>${e(N.blocks.cap)}</figcaption>
        <div><span>${e(N.blocks.before)}</span>${grid(i => i % 7 !== 3)}</div><div><span>${e(N.blocks.after)}</span>${grid(i => i > 40 && i < 45)}</div></figure>`;
      el.innerHTML = `<article class="nt">
        <h1 class="ph">${e(N.title)}</h1><p class="note">${e(N.note)}</p>
        ${N.order.map((id, n) => { const x = L.items.find(v => v.id === id); return `<section>
          <h2 class="sec"><span>${n + 1}</span>${e(N.names[id])}</h2>
          ${(() => { const A = row('증상', e(x.symptom)) + row('원인<small>AI 에이전트</small>', e(x.cause)) + row('제가 정한 것', e(x.decision), 'me');
            const B = row('안전', e(x.safety)) + row('확인', e(x.check)) + row('결과', e(x.result) + (x.resultNote ? `<span>${e(x.resultNote)}</span>` : ''));
            return id === 'migr-query' ? `<div class="cols"><dl>${A}${B}</dl><div class="figs">${size}${blocks}${times(x)}</div></div>`
              : `<div class="cols two"><dl>${A}</dl><div><dl>${B}</dl><div class="figs">${times(x)}</div></div></div>`; })()}</section>`; }).join('')}
        <p class="more"><a href="${e(N.object.href)}">${e(N.object.t)}</a><span>${e(N.object.d)}</span></p>
      </article>`;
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
