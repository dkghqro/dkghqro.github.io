// AI와 일하는 방식: AI 에이전트로 문제를 해결하는 과정을 E2E 테스트까지 그림으로 보여 준다
// 이 화면이 맡는 것: 요청 한 건이 AI와 나 사이를 오가는 판(단계마다 남는 것을 그 생김새로), E2E 실행 기록, E2E가 화면을 짚는 순서. 튜닝 사례는 노트 > RDB 성능 튜닝에만 둔다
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

  // 요청 한 건의 판: 위 줄은 AI, 아래 줄은 나. 단계마다 남는 것을 그 생김새(목록, 분석, 지시, diff, 결과서, 화면)로 놓는다
  // 글자는 logs.json 의 단계 이름과 「남는 것」에서만 가져온다. 줄 모양은 뼈대일 뿐 실제 내용이 아니다
  const bars = (...w) => w.map(x => `<i style="width:${x}%"></i>`).join('');
  const CK = '<svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M2.5 6.2l2.4 2.4 4.6-5" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>';
  const sheet = n => `<span class="k-sheet">${Array.from({ length: n }, () => `<u>${CK}<i></i></u>`).join('')}</span>`;
  const ART = [
    { a: ['유형별 요청 목록', `<span class="k-list">${[70, 52, 84, 60].map(w => `<u><b></b><i style="width:${w}%"></i></u>`).join('')}</span>`] },
    { a: ['원인과 수정 방안', `<span class="k-src"><em>로그</em><em>쿼리</em><em>소스</em></span><span class="k-kv"><u><b>원인</b><i></i></u><u><b>수정 방안</b><i></i></u></span>`] },
    { m: ['수정 지시', `<span class="k-kv"><u><b>방향</b><i></i></u><u><b>범위</b><i></i></u></span>`] },
    { a: ['바뀐 코드, 로컬 결과서', `<span class="k-diff"><u class="del"><b>−</b>${bars(58)}</u><u class="add"><b>+</b>${bars(72)}</u><u class="add"><b>+</b>${bars(44)}</u></span>${sheet(3)}`], m: ['바뀐 코드 확인', '', 1] },
    { m: ['커밋 확인, 개발 배포', `<span class="k-git"><i></i><i></i><i class="on"></i></span>`], a: ['개발 서버 결과서', sheet(3), 1] },
    { m: ['반영된 운영 화면', `<span class="k-win"><i></i><u>${bars(64, 40)}</u></span>`] }
  ];
  const card = (x, lead, me) => x ? `<div class="card${lead ? ' lead' : ' sub'}${me ? ' me' : ''}"><span class="cl">${me && !lead ? CK : ''}${e(x[0])}</span>${x[1]}</div>` : '';
  const board = L => `<div class="bd" role="group" aria-label="요청 한 건을 처리하는 여섯 단계. 위 줄은 AI 에이전트, 아래 줄은 나">
      <div class="bd-lab" aria-hidden="true"><span>AI 에이전트</span><span class="me">나</span></div>
      <ol class="bd-sts">${L.steps.map((s, i) => { const A = ART[i], mine = s.who.startsWith('나'); return `<li class="bst${mine ? ' me' : ''}" tabindex="0" data-i="${i}">
        <div class="ln a${/E2E/.test(s.d) ? ' e2e-on' : ''}">${card(A.a, !mine || !A.m, false)}${/E2E/.test(s.d) ? LOOP : ''}</div><div class="ln m">${card(A.m, mine || !A.a, true)}</div>
        <div class="tx"><b><i class="no">${i + 1}</i>${e(s.t)}</b><p>${e(s.d)}</p></div></li>`; }).join('')}</ol>
    </div>`;

  window.views = Object.assign(window.views || {}, {
    async flow(el, sub, ctx) {
      const L = await ctx.load('logs'), R = (await ctx.load('timeline')).runs;
      const NUMS = [[R.total + '회', 'E2E 실행'], ['8,295', '확인한 항목'], ['100', '테스트한 화면·기능 묶음']];
      const top = Math.max(...R.months.map(m => m.n));
      const sap = L.items.find(x => x.evidence?.length);
      const row = (t, v, cls) => v ? `<div${cls ? ` class="${cls}"` : ''}><dt>${t}</dt><dd>${e(v)}</dd></div>` : '';
      // E2E가 캡처 위에서 짚는 자리(그림 크기에 대한 %): 결과서 항목 순서와 같다
      const SPOT = [[2, 33.5, 96, 24.5], [30.5, 51.6, 8, 4.6], [2, 94, 96, 5.4], [0, 0, 100, 100]];
      el.innerHTML = `<div class="aiw">
        <h1 class="ph">${e(L.title)}</h1>
        <p class="note">${e(L.note)}</p>
        ${board(L)}
        <dl class="facts"><div><dt>E2E</dt><dd>실제 사용자처럼 화면을 조작해 기안부터 완료까지 확인하는 자동 테스트입니다. 에이전트가 실행하고, 결과서는 제가 봅니다.</dd></div>
        <div><dt>검증</dt><dd>${e(L.verify.replace(/^검증은 /, ''))}</dd></div>
        <div><dt>사례</dt><dd>조회 시간을 줄인 일은 <a href="#/lab/tuning">RDB 성능 튜닝</a> 글에 적었습니다.</dd></div></dl>

        <h2 class="sec">${e(R.title)}</h2>
        <p class="note">${e(R.note)}</p>
        <div class="e2e">
          <dl class="nums">${NUMS.map(([n, t]) => `<div><dt>${e(t)}</dt><dd>${e(n)}</dd></div>`).join('')}</dl>
          <div class="units" role="img" aria-label="월별 E2E 실행 횟수 비교. 11월이 가장 많습니다.">${R.months.map(m => `<div${m.n === top ? ' class="peak"' : ''}><span>${e(m.m)}</span><u>${'<i></i>'.repeat(m.n)}</u></div>`).join('')}</div>
        </div>
        ${sap ? `<h2 class="sec">${e(sap.title)}</h2>
        <p class="note">${e(sap.evidence[0].cap)}</p>
        <figure class="shot" id="run">
          <div class="side">
            <div class="run-h"><b>${e(sap.report.title)}</b><button type="button" class="run-btn"><svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M3 1.5v9l7.5-4.5z" fill="currentColor"/></svg>다시 재생</button></div>
            <ol class="run-l">${sap.report.rows.map(([no, t, r], i) => `<li class="${r === '실패' ? 'ng' : 'ok'}"><i class="n" aria-hidden="true">${i + 1}</i><span class="no">${e(no)}</span><span class="t">${e(t)}${r === '실패' ? ' <small>E2E가 잡아낸 오류</small>' : ''}</span><span class="r"><i class="mk" aria-hidden="true"></i>${e(r)}</span></li>`).join('')}</ol>
            <p class="run-me"><i class="n" aria-hidden="true"></i><span class="no">나</span><span class="t">결과서 확인, 다음 수정 결정</span></p>
            <dl class="about">${row('대상', sap.symptom)}${row('제가 정한 것', sap.decision, 'me')}${row('확인', sap.check)}${row('결과', sap.result)}</dl>
          </div>
          <div class="pic"><img src="${e(sap.evidence[0].src)}" alt="${e(sap.evidence[0].cap)}" width="1522" height="1490" loading="lazy">
            ${SPOT.map(([x, y, w, h], i) => `<i class="spot${sap.report.rows[i][2] === '실패' ? ' ng' : ''}${w === 100 ? ' all' : ''}" style="left:${x}%;top:${y}%;width:${w}%;height:${h}%" aria-hidden="true"><b>${i + 1}</b></i>`).join('')}</div>
        </figure>` : ''}
      </div>`;

      // 판: 한 단계씩 넘어가는 재생. 재생하지 않아도 여섯 단계가 모두 보인다
      const bd = el.querySelector('.bd'), sts = [...bd.querySelectorAll('.bst')];
      let cur = -1, tm = 0, hold = false;
      const show = i => { cur = i; sts.forEach((li, k) => li.dataset.s = i < 0 || k < i ? 'done' : k === i ? 'now' : 'wait'); };
      const next = () => { clearTimeout(tm); if (!bd.isConnected) return; if (!hold) show(cur >= sts.length - 1 ? -1 : cur + 1); tm = setTimeout(next, cur < 0 ? 3200 : 2400); };
      if (!ctx.reduced?.matches) {
        const io0 = new IntersectionObserver(es => { if (es[0].isIntersecting) { io0.disconnect(); tm = setTimeout(next, 800); } }, { threshold: .4 });
        io0.observe(bd); ctx.onLeave(() => { clearTimeout(tm); io0.disconnect(); });
        bd.addEventListener('pointerenter', () => hold = true); bd.addEventListener('pointerleave', () => hold = false);
      }
      sts.forEach((li, i) => { const go = () => { show(i); clearTimeout(tm); if (!ctx.reduced?.matches) tm = setTimeout(next, 4000); }; li.addEventListener('click', go); li.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); go(); } }); });

      // E2E 한 건이 도는 모습: 결과서 항목이 차례로 실행되고, 캡처 위에서 그 항목이 보는 자리가 짚인다. 재생하지 않아도 끝난 상태가 그대로 보인다
      const run = el.querySelector('#run');
      if (run && !ctx.reduced?.matches) {
        const lis = [...run.querySelectorAll('.run-l li')], me = run.querySelector('.run-me'), spots = [...run.querySelectorAll('.spot')];
        const wait = ms => new Promise(r => setTimeout(r, ms));
        let tok = 0;
        const play = async () => {
          const my = ++tok, live = () => my === tok && run.isConnected;
          lis.forEach(li => li.dataset.s = 'wait'); spots.forEach(s => s.dataset.s = 'wait'); me.dataset.s = 'wait';
          await wait(560);
          for (let i = 0; i < lis.length; i++) {
            if (!live()) return;
            lis[i].dataset.s = 'run'; spots[i].dataset.s = 'run';
            await wait(1200); if (!live()) return;
            lis[i].dataset.s = 'done'; spots[i].dataset.s = 'done'; await wait(320);
          }
          if (live()) me.dataset.s = 'done';
        };
        run.querySelector('.run-btn').addEventListener('click', play);
        const io = new IntersectionObserver(es => { if (es[0].isIntersecting) { io.disconnect(); play(); } }, { threshold: .35 });
        io.observe(run); ctx.onLeave(() => { tok++; io.disconnect(); });
      }
    }
  });
})();
