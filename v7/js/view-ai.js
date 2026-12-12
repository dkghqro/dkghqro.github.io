// AI와 일하는 방식: AI 에이전트로 문제를 해결하는 과정을 E2E 테스트까지 그림으로 보여 준다
// 이 화면이 맡는 것: 요청 한 건의 여섯 단계 그림과 E2E 실행 기록. 튜닝 사례는 노트 > RDB 성능 튜닝에만 둔다
// 문장과 숫자는 data/logs.json · data/timeline.json(runs) 에 있는 것만 쓴다. 조작하지 않아도 전부 보인다.
(() => {
  const e = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const LOOP = '<span class="loop"><svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M13 8a5 5 0 1 1-1.6-3.7" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M11.2 1.6v3h3" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>E2E</span>';

  // 여섯 단계 그림: 위 줄은 AI, 아래 줄은 나. 번호가 든 원이 그 단계를 먼저 맡는 쪽, 작은 원은 함께 하는 쪽
  // 홈(compact)과 이 화면이 같은 그림을 쓴다
  window.aiFigure = (L, compact) => {
    const node = (s, i, k) => { const w = s.who.split(' · '); return w[0] === k ? `<i class="dot lead">${i + 1}</i>` : w.includes(k) ? '<i class="dot"></i>' : ''; };
    return {
      html: `<div class="fg${compact ? ' compact' : ''}" role="group" aria-label="요청 한 건을 처리하는 여섯 단계">
        <div class="lab" aria-hidden="true"><span>AI<s> 에이전트</s></span><span class="me">나</span></div>
        <ol class="sts">${L.steps.map((s, i) => `<li class="st${s.who.startsWith('나') ? ' me' : ''}"${compact ? '' : ' tabindex="0"'}>
          <div class="c a">${node(s, i, 'AI')}${/E2E/.test(s.t + s.d) ? LOOP : ''}</div><div class="c m">${node(s, i, '나')}</div>
          <div class="tx"><b>${e(s.t)}</b>${compact ? '' : `<p>${e(s.d)}</p><p class="out">${e(s.out)}</p>`}</div></li>`).join('')}</ol>
        <svg class="wire" aria-hidden="true"><polyline fill="none" pathLength="1"/></svg>
      </div>`,
      // 일이 AI와 나 사이를 오가는 길: 번호 원을 순서대로 잇는다
      wire(root) {
        const fg = root.querySelector('.fg'), svg = fg.querySelector('.wire'), pl = svg.querySelector('polyline');
        const draw = () => {
          if (!fg.isConnected) { removeEventListener('resize', onR); return; }
          const o = svg.getBoundingClientRect();
          const leads = [...fg.querySelectorAll('.dot.lead')];
          const pts = leads.map(d => { const r = d.getBoundingClientRect(); return [r.left + r.width / 2 - o.left, r.top + r.height / 2 - o.top]; });
          pl.setAttribute('points', pts.map(p => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' '));
          // 원마다 「선 길이에서 이 원까지의 비율」을 넣는다. ai.css 가 이 값으로 선이 닿을 때 원을 켠다
          let sum = 0; const len = pts.map((p, i) => i ? (sum += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1])) : 0);
          leads.forEach((d, i) => d.style.setProperty('--at', sum ? (len[i] / sum).toFixed(4) : 0));
        };
        let rt; const onR = () => { clearTimeout(rt); rt = setTimeout(draw, 120); };
        addEventListener('resize', onR); draw(); requestAnimationFrame(() => { draw(); fg.classList.add('in'); }); document.fonts?.ready.then(draw);
      }
    };
  };

  window.views = Object.assign(window.views || {}, {
    async flow(el, sub, ctx) {
      const L = await ctx.load('logs'), R = (await ctx.load('timeline')).runs;
      const NUMS = [[R.total + '회', 'E2E 실행'], ['8,295', '확인한 항목'], ['100', '테스트한 화면·기능 묶음']];
      const fig = aiFigure(L), top = Math.max(...R.months.map(m => m.n));
      el.innerHTML = `<div class="aiw">
        <h1 class="ph">${e(L.title)}</h1>
        <p class="note">${e(L.note)}</p>
        ${fig.html}
        <div class="caps"><p class="cap">E2E는 실제 사용자처럼 화면을 조작해 기안부터 완료까지 확인하는 자동 테스트입니다. 에이전트가 실행하고, 결과서는 제가 봅니다.</p>
        <p class="cap">${e(L.verify)}</p>
        <p class="cap">조회 시간을 줄인 사례는 <a href="#/lab/tuning">RDB 성능 튜닝</a> 글에 적었습니다.</p></div>

        <h2 class="sec">${e(R.title)}</h2>
        <p class="note">${e(R.note)}</p>
        <div class="e2e">
          <dl class="nums">${NUMS.map(([n, t]) => `<div><dt>${e(t)}</dt><dd>${e(n)}</dd></div>`).join('')}</dl>
          <div class="months" role="img" aria-label="월별 E2E 실행 횟수 비교. 11월이 가장 많습니다.">${R.months.map(m => `<div${m.n === top ? ' class="peak"' : ''}><span>${e(m.m)}</span><u><i style="width:${Math.max(.5, m.n / top * 100).toFixed(1)}%"></i></u></div>`).join('')}</div>
        </div>
        <figure class="shot" id="shot"></figure>
      </div>`;
      fig.wire(el);

      // E2E가 연 실제 화면 한 건(식별 정보는 가림): 대상, 제가 정한 것, 확인, 결과를 화면 옆에
      const sap = L.items.find(x => x.evidence?.length);
      const row = (t, v, cls) => v ? `<div${cls ? ` class="${cls}"` : ''}><dt>${t}</dt><dd>${e(v)}</dd></div>` : '';
      if (sap) el.querySelector('#shot').innerHTML = `<div class="pic"><img src="${e(sap.evidence[0].src)}" alt="${e(sap.evidence[0].cap)}" width="1522" height="1490" loading="lazy"><p class="sub" id="sub" aria-hidden="true"></p></div>
        <figcaption><b>${e(sap.title)}</b><p class="src">${e(sap.evidence[0].cap)}</p>
        <dl>${row('대상', sap.symptom)}${row('제가 정한 것', sap.decision, 'me')}${row('확인', sap.check)}${row('결과', sap.result)}</dl></figcaption>
        ${sap.report ? `<div class="run" id="run"><div class="run-h"><b>${e(sap.report.title)}</b></div>
          <div class="run-bar" aria-hidden="true"><i></i></div>
          <ol class="run-l">${sap.report.rows.map(([no, t, r]) => `<li class="${r === '실패' ? 'ng' : 'ok'}" data-t="${e(no)} ${e(t)}"><i class="mk" aria-hidden="true"></i><span class="no">${e(no)}</span><span class="t">${e(t)}${r === '실패' ? ' <small>E2E가 잡아낸 오류</small>' : ''}</span><span class="r">${e(r)}</span></li>`).join('')}</ol>
          <p class="run-me"><i class="mk" aria-hidden="true"></i><span class="no">나</span><span class="t">결과서 확인, 다음 수정 결정</span></p>
          <button type="button" class="run-btn"><svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M3 1.5v9l7.5-4.5z" fill="currentColor"/></svg>다시 재생</button></div>` : ''}`;
      // 결과서 한 건이 도는 모습: 항목이 차례로 실행되고 통과·실패가 찍힌다. 재생하지 않아도 끝난 상태가 그대로 보인다
      const run = el.querySelector('#run');
      if (run && !ctx.reduced?.matches) {
        const lis = [...run.querySelectorAll('.run-l li')], bar = run.querySelector('.run-bar i'), me = run.querySelector('.run-me'), sub = el.querySelector('#sub');
        const wait = ms => new Promise(r => setTimeout(r, ms));
        let tok = 0;
        const play = async () => {
          const my = ++tok, live = () => my === tok && run.isConnected;
          lis.forEach(li => li.dataset.s = 'wait'); me.dataset.s = 'wait'; bar.style.transition = 'none'; bar.style.transform = 'scaleX(0)';
          await wait(480);
          for (let i = 0; i < lis.length; i++) {
            if (!live()) return;
            lis[i].dataset.s = 'run'; sub.textContent = lis[i].dataset.t; sub.classList.add('on');
            bar.style.transition = 'transform .8s linear'; bar.style.transform = `scaleX(${(i + 1) / lis.length})`;
            await wait(800); if (!live()) return;
            lis[i].dataset.s = 'done'; await wait(200);
          }
          if (!live()) return;
          sub.classList.remove('on'); await wait(320); if (live()) me.dataset.s = 'done';
        };
        run.querySelector('.run-btn').addEventListener('click', play);
        const io = new IntersectionObserver(es => { if (es[0].isIntersecting) { io.disconnect(); play(); } }, { threshold: .6 });
        io.observe(run); ctx.onLeave(() => { tok++; io.disconnect(); });
      }
    }
  });
})();
