// AI와 일하는 방식: AI 에이전트로 문제를 해결하는 과정을 E2E 테스트까지 그림으로 보여 준다
// 이 화면이 맡는 것: 요청 한 건이 AI와 나 사이를 오가는 도해(단계마다 남는 것을 이름표로), SAP 양식 한 건의 E2E(양식 화면과 요청·응답). 튜닝 사례는 노트 > RDB 성능 튜닝에만 둔다
// 짜임: 첫 구역은 한 장의 도해. E2E 구역은 글이 왼쪽에서 흐르고 양식 캡처가 오른쪽에 붙어, 읽는 항목이 보는 자리가 짚인다
// 문장과 숫자는 data/logs.json 에 있는 것만 쓴다. 조작하지 않아도 전부 보인다.
(() => {
  const e = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

  // 단계마다 AI가 하는 일(a)과 제가 하는 일(m). 한쪽만 있는 단계는 낭독용 한마디(na, nm)를 둔다
  const ART = [
    { nm: 'AI에 맡깁니다', a: ['사용자들이 올린 개선 요청과 오류 목록(오류대장)을 읽고 같은 종류끼리 묶습니다'] },
    { nm: 'AI에 맡깁니다', a: ['로그, 쿼리, 소스에서 원인을 찾습니다. 운영 DB는 조회만 합니다'] },
    { na: '수정 방향은 제가 정합니다', m: ['무엇을 어디까지 고칠지 정해 AI에 지시합니다'] },
    { a: ['코드를 고치고 제 PC에서 E2E를 실행합니다'], m: ['고친 코드를 확인합니다'] },
    { m: ['커밋을 확인하고 개발 서버에 배포합니다'], a: ['배포가 끝나면 개발 서버에서 E2E를 실행합니다'] },
    { na: '운영 서버 배포는 제가 합니다', m: ['운영 서버에 배포하고 실제 화면을 확인합니다'] }
  ];
  // 좁은 칸에서 낱말 묶음이 줄 사이에서 갈리지 않게: 「개발 서버」 같은 두 낱말은 붙이고, 괄호 풀이는 앞말·조사와 붙인다(글자는 그대로)
  const nb = t => e(t).replace(/(개발|운영) (서버|DB)/g, '$1\u00a0$2').replace(/제 PC/g, '제\u00a0PC').replace(/표 두 개/g, '표\u00a0두\u00a0개').replace(/([가-힣])\(/g, '$1\u2060(').replace(/\)([가-힣])/g, ')\u2060$1');
  // 한 장의 도해: 위 줄은 AI, 아래 줄은 나. 요청 한 건의 선이 두 줄 사이를 오르내린다. 단계마다 마디가 있고, 그 단계에서 남는 것이 지시선 끝에 붙는다
  // 넓은 화면은 가로(선은 SVG 한 장, 마디는 칸 왼쪽 세로선 위), 좁은 화면은 세로(선은 줄마다 CSS로 잇는다). 글자는 조작하지 않아도 전부 보인다
  const board = L => {
    const seq = [];
    L.steps.forEach((s, i) => { const A = ART[i], mine = s.who.startsWith('나'); (mine ? ['m', 'a'] : ['a', 'm']).forEach(l => { if (A[l]) seq.push({ i, l, t: A[l][0], key: mine && l === 'm' }); }); });
    // 마디의 가로 자리: 단계의 첫 일은 칸의 왼쪽 세로선 위, 같은 단계의 둘째 일은 칸 가운데(먼저 한 일이 왼쪽). 줄을 건너는 곳은 어디서나 같은 곡선
    // 색: 초록은 제 줄 위에 놓인 구간과 마디에만. 줄을 건너는 곡선과 AI 줄은 검정. 겹고리는 제가 시작하는 단계의 첫 마디
    seq.forEach((r, k) => { r.x = r.i + (k > 0 && seq[k - 1].i === r.i ? .5 : 0); r.jog = k > 0 && seq[k - 1].l !== r.l; });
    const Y = l => l === 'a' ? 0 : 100, P = { a: '', m: '' };
    for (let k = 1; k < seq.length; k++) {
      const p = seq[k - 1], q = seq[k], x0 = p.x * 100, x1 = q.x * 100;
      if (p.l === q.l) { P[q.l] += `M${x0},${Y(p.l)}H${x1}`; continue; }
      const xs = Math.max(x0, x1 - 60), xm = (xs + x1) / 2;
      if (xs > x0) P[p.l] += `M${x0},${Y(p.l)}H${xs}`;
      P.a += `M${xs},${Y(p.l)}C${xm},${Y(p.l)} ${xm},${Y(q.l)} ${x1},${Y(q.l)}`;
    }
    const n = L.steps.length;
    const route = `<div class="flw-r" aria-hidden="true"><div class="flw-w"><svg viewBox="0 0 ${n * 100} 100" preserveAspectRatio="none" focusable="false"><path class="k" d="${P.a}"/><path class="g" d="${P.m}"/></svg>${seq.map(r => `<i class="nd ${r.l}${r.key ? ' key' : ''}" data-i="${r.i}" style="left:${(r.x / n * 100).toFixed(3)}%"></i>`).join('')}</div></div>`;
    const lis = L.steps.map((s, i) => {
      const A = ART[i], mine = s.who.startsWith('나'), rows = seq.filter(r => r.i === i), k0 = seq.indexOf(rows[0]), prev = k0 ? seq[k0 - 1].l : '';
      return `<li class="fs${mine ? ' me' : ''}" tabindex="0" data-i="${i}">
        <div class="tx"${prev ? ` data-l="${prev}"` : ''}><b><i class="no">${i + 1}</i>${e(s.t)}</b></div>
        ${rows.map(r => `<div class="ln ${r.l}" data-l="${r.l}"${r.jog ? ' data-j' : ''}${seq.indexOf(r) ? '' : ' data-e="start"'}><i class="nd ${r.l}${r.key ? ' key' : ''}" aria-hidden="true"></i><span class="cl">${nb(r.t)}</span></div>`).join('')}
        ${A.na || A.nm ? `<span class="sr">${e(A.na || A.nm)}</span>` : ''}
        <div class="out" data-l="${rows[rows.length - 1].l}"${i === n - 1 ? ' data-e="end"' : ''}><span class="ol">남는 것</span><span class="ov">${nb(s.out)}</span></div></li>`;
    }).join('');
    return `<div class="flw" role="group" aria-label="요청을 처리하는 여섯 단계. 위 줄은 AI가 하는 일, 아래 줄은 제가 하는 일">
      <div class="flw-lab" aria-hidden="true"><span class="a"><span class="w">AI가 하는 일</span><span class="s">AI</span></span><span class="m"><span class="w">제가 하는 일</span><span class="s">저</span></span></div>
      <span class="flw-ol" aria-hidden="true">남는 것</span>
      ${route}
      <ol class="flw-s">${lis}</ol>
    </div>`;
  };

  window.views = Object.assign(window.views || {}, {
    async flow(el, sub, ctx) {
      const L = await ctx.load('logs');
      const sap = L.items.find(x => x.evidence?.length);
      // AI 핵심 개념: 개념 / 엔지니어링 기법 / 잘 쓰는 법. w: 1 = 업무에서 쓴 것(사실 원본에 근거가 있는 것만), 0 = 공부하며 정리한 개념
      const CPT = [
        ['기본 개념', [
          ['LLM과 토큰', 0, ''],
          ['컨텍스트 윈도우', 0, '모델이 한 번에 볼 수 있는 글의 양입니다. 넘친 내용은 모델이 보지 못합니다.'],
          ['에이전트', 1, 'AI 모델이 도구를 써 가며 여러 단계의 일을 스스로 이어서 하는 방식입니다.'],
          ['도구 호출', 1, '모델이 파일 읽기, 명령 실행, DB 조회 같은 도구를 골라 부르는 기능입니다.'],
          ['MCP', 0, '에이전트에 도구와 데이터를 연결하는 표준 규격입니다. 그룹웨어 MCP 입문 가이드를 썼습니다.'],
          ['RAG', 0, '질문과 관련된 문서를 먼저 찾아 모델에 함께 주는 방식입니다. 모델이 배우지 않은 자료로 답하게 할 때 씁니다.'],
          ['임베딩', 0, '글을 숫자로 바꿔 뜻이 가까운 글을 찾는 기술입니다. RAG의 검색에 씁니다.']]],
        ['엔지니어링 기법', [
          ['프롬프트 엔지니어링', 1, '무엇을, 어떤 조건으로, 어디까지 할지 지시를 분명히 적는 일입니다.'],
          ['컨텍스트 엔지니어링', 1, '에이전트가 읽고 일할 자료(개발 표준, 작업 규칙)를 골라 주는 일입니다.'],
          ['하네스 엔지니어링', 1, '작업 규칙과 자동 검사를 두어, 에이전트가 결과를 스스로 확인하게 하는 일입니다.'],
          ['평가', 1, '정해 둔 기준으로 결과가 맞는지 확인하는 일입니다.'],
          ['서브에이전트', 0, '일을 나눠 다른 에이전트에 맡기고 결과만 받는 방식입니다. 검토를 따로 맡길 때 쓰입니다.']]],
        ['일할 때 지키는 것', [
          ['운영 DB를 바꾸는 일은 직접 합니다', 1, 'AI는 운영 DB를 조회만 하고, 데이터를 바꾸는 SQL은 제가 직접 실행합니다.'],
          ['모르는 것은 「확인 필요」로 남깁니다', 1, '보안 점검·패치 도구는 기준을 확인하지 못한 항목을 「안전」이 아니라 「확인 필요」로 표시합니다.']]]
      ];
      // SAP 양식 한 건: 그 실행의 양식 화면 캡처(조회 전·후 두 장). data-tc 는 그 자리를 보는 결과서 항목 번호
      const FORM = `<div class="frm" data-ph="after" role="img" aria-label="E2E가 연 결재 양식 작성 창 캡처. 기준일을 넣고 조회를 누르면 수주 현황과 매출 현황 표에 지역별, 주차별 금액이 채워집니다."><p class="fr-h"><b>SAP 주간 업무 보고서(해외영업)</b><span>결재 양식 작성 창 · 개발 서버</span><em class="tcm ng" data-tc="5"><i class="mk" aria-hidden="true"></i>TC-5 실패</em></p><div class="fr-w">
          <img class="fr-i" src="media/e2e/form-before.webp" width="1600" height="1043" alt="" decoding="async" loading="lazy">
          <img class="fr-i af" src="media/e2e/form-after.webp" width="1600" height="1043" alt="" decoding="async" loading="lazy">
          <i data-tc="1" style="top:1%;height:6.6%"></i><i data-tc="2" style="left:26.4%;right:auto;top:1.3%;width:6%;height:5.1%"></i><i data-tc="3" style="top:17.8%;height:37%"></i><i data-tc="3" style="top:62%;height:36.9%"></i>
          <i data-tc="4" style="top:22.8%;height:4%"></i><i data-tc="4" style="top:67%;height:4%"></i>
          <em class="tcm" data-tc="1" style="top:1.6%;left:36%"><i class="mk" aria-hidden="true"></i>TC-1 통과</em>
          <em class="tcm" data-tc="3" style="top:13%;left:36%"><i class="mk" aria-hidden="true"></i>TC-3 통과</em><em class="tcm" data-tc="4" style="top:13%;left:48%"><i class="mk" aria-hidden="true"></i>TC-4 통과</em>
          <em class="tcm" data-tc="3" style="top:57.2%;left:36%"><i class="mk" aria-hidden="true"></i>TC-3 통과</em><em class="tcm" data-tc="4" style="top:57.2%;left:48%"><i class="mk" aria-hidden="true"></i>TC-4 통과</em>
        </div></div>`;
      // [조회]를 눌렀을 때의 요청과 응답 네 구간. 앞 세 구간은 TC-2(SAP 원본 응답 받기), 마지막 구간은 TC-3(칸 값) 아래에 놓는다
      const IO = [
        `<li><b>화면 → 그룹웨어 서버</b><code>POST 조회 주소 (수주, 매출 한 번씩)</code><code>기준일: "2026-01-31"</code></li>`,
        `<li><b>그룹웨어 서버 → SAP</b><code>OData 호출</code><code>기준일 = 2026-01-31</code></li>`,
        `<li><b>SAP → 그룹웨어 서버</b><code>수주 6행, 매출 2행 (아래는 수주 두 행)</code><code>지역, 주차, 통화, 금액</code><code>유럽, 1월 1주차, KRW, 5851438</code><code>유럽, 1월 2주차, KRW, 8187289</code></li>`,
        `<li><b>그룹웨어 서버 → 화면</b><code>XML  msg: "" (오류 없음)</code><code>     rows: 지역, 주차, 통화, 금액</code><small>화면 스크립트가 받은 금액을 지역과 주차에 맞는 칸에 채웁니다.</small></li>`
      ];
      const io = (xs, lb = "조회를 눌렀을 때의 요청과 응답") => `<ol class="iox" aria-label="${lb}">${xs.join('')}</ol>`;
      const IOAT = { 1: io(IO.slice(0, 3)), 2: io(IO.slice(3), "조회를 눌렀을 때 화면이 받는 응답") };

      el.innerHTML = `<div class="aiw">
        <h1 class="ph">${e(L.title)}</h1>
        <p class="note">${e(L.note)}</p>
        <p class="note n2">${e(L.e2e)}</p>
        ${board(L)}
        <dl class="facts"><div><dt>검증</dt><dd>${e(L.verify.replace(/^검증은 /, ''))}</dd></div></dl>

        ${sap ? `<section class="e2r"><h2 class="sec">${e(sap.title)}</h2>
        <p class="note">${e(sap.evidence[0].cap)}</p>
        <div class="shot sy sy-run" id="run" data-run="done">
          <figure class="sy-fig">${FORM}</figure>
          <div class="sy-tx">
            <p class="tc-h">${e(sap.report.title)}</p>
            <ol class="tcl">${sap.report.rows.map(([no, t, r], i) => `<li class="sy-s ${r === '실패' ? 'ng' : 'ok'}" tabindex="0"><p class="rl"><span class="no">${e(no)}</span><span class="t">${nb(t)}${r === '실패' ? ' <small>E2E가 잡아낸 오류</small>' : ''}</span><span class="r"><i class="mk" aria-hidden="true"></i>${e(r)}</span></p>${IOAT[i] || ''}</li>`).join('')}</ol>
            <p class="sy-s me tc-me"><span class="t">제가 결과서를 보고 다음 수정을 정합니다</span></p>
            <p class="cap io-n">OData는 SAP의 데이터를 웹 주소로 조회하는 방식이고, TC는 결과서의 확인 항목 번호입니다. 표에는 여섯 항목 중 다섯 항목을 실었습니다. 싣지 않은 한 항목은 로그인이고, 통과했습니다.</p>
          </div>
        </div></section>` : ''}

        <h2 class="sec">${e(L.cases.title)}</h2>
        <p class="note">${e(L.cases.note)}</p>
        <div class="cs cx">${L.cases.items.map(c => `<section><div class="cx-k"><h3>${e(c.kind)}</h3><p class="cs-t">${e(c.t)}</p>${c.to ? `<p class="cs-a"><a href="${c.to[0]}">${e(c.to[1])}</a></p>` : ''}</div><dl>${c.rows.map(([k, v, st]) => `<div${k === '제가 정한 것' ? ' class="me"' : ''}${st ? ` data-st="${st}"` : ''}><dt>${st ? st.split(',').map(n => `<i>${e(n)}</i>`).join('<u>–</u>') : ''}${e(k)}</dt><dd>${e(v)}</dd></div>`).join('')}</dl></section>`).join('')}</div>

        <h2 class="sec" data-sec="concepts">AI 핵심 개념</h2>
        <p class="note">업무에서 쓰는 것만 적었습니다.</p>
        <div class="cpt kx">${CPT.map(([g, xs]) => `<section><h3>${e(g)}</h3><dl>${xs.filter(v => v[1]).map(([t, w, d, to]) => `<div><dt>${e(t)}</dt><dd>${e(d)}${to ? ` <a href="${to[0]}">${e(to[1])}</a>` : ''}</dd></div>`).join('')}</dl></section>`).join('')}</div>
      </div>`;

      // 도해: 화면에 들어올 때 선이 왼쪽에서 오른쪽으로 한 번 그려지고 완성된 모습으로 멈춘다. 그리지 않아도 여섯 단계의 글은 처음부터 보인다
      const bd = el.querySelector('.flw'), sts = [...bd.querySelectorAll('.fs')], nds = [...bd.querySelectorAll('.flw-r .nd')];
      const csr = [...el.querySelectorAll('.cs [data-st]')];
      const inSt = (r, i) => { const [a, b] = r.dataset.st.split(','); return i >= 0 && i + 1 >= +a && i + 1 <= +(b || a); };
      let pin = -1;
      // 단계에 올리거나 초점을 주면 그 단계와, 아래 「이렇게 처리한 일」의 같은 번호 줄이 짚인다. 누르면 고정된다
      const show = i => { sts.forEach((li, k) => li.classList.toggle('now', k === i)); nds.forEach(x => x.classList.toggle('now', +x.dataset.i === i)); csr.forEach(r => r.classList.toggle('hot', inSt(r, i))); };
      sts.forEach((li, i) => {
        li.addEventListener('pointerenter', ev => { if (ev.pointerType === 'mouse') show(i); }); li.addEventListener('pointerleave', () => show(pin));
        li.addEventListener('focus', () => show(i)); li.addEventListener('blur', () => show(pin));
        const go = () => { pin = pin === i ? -1 : i; show(pin); };
        li.addEventListener('click', go); li.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); go(); } });
      });
      // 거꾸로도: 사례의 번호 줄에 올리면 도해의 그 단계가 짚인다
      csr.forEach(r => { r.addEventListener('pointerenter', ev => { if (ev.pointerType === 'mouse') show(+r.dataset.st.split(',')[0] - 1); }); r.addEventListener('pointerleave', () => show(pin)); });
      if (!ctx.reduced?.matches && 'IntersectionObserver' in window) {
        bd.classList.add('pre');
        const io0 = new IntersectionObserver(es => { if (es[0].isIntersecting) { io0.disconnect(); bd.classList.replace('pre', 'go'); } }, { threshold: .35 });
        io0.observe(bd.querySelector('.flw-s')); ctx.onLeave(() => io0.disconnect());
      }

      // E2E 한 번: 결과서 항목을 읽어 내려가면 양식 화면에서 그 항목이 보는 자리가 짚인다. [조회] 전 화면은 TC-2 까지, 값이 채워진 화면은 TC-3 부터
      // 읽는 항목이 없으면(구역 앞·뒤, 좁은 화면, 스크립트가 늦을 때) 양식은 값이 채워진 완성 모습이다
      const run = el.querySelector('#run');
      if (run) {
        const frm = run.querySelector('.frm'), fig = run.querySelector('.sy-fig'), tx = run.querySelector('.sy-tx');
        const items = [...run.querySelectorAll('.sy-s')], marks = [...frm.querySelectorAll('[data-tc]')];
        let cur = -1, over = -1, shown = -2;
        const paint = () => {
          const k = over >= 0 ? over : cur; if (k === shown) return; shown = k;
          const n = k + 1, play = k >= 0 && n <= 5;
          run.classList.toggle('live', k >= 0); run.dataset.run = play ? 'play' : 'done';
          frm.dataset.ph = play && n < 3 ? 'before' : 'after';
          items.forEach((x, i) => x.classList.toggle('now', i === k));
          marks.forEach(x => { const t = +x.dataset.tc; x.classList.toggle('hot', play && t === n); x.classList.toggle('seen', play && t <= n); });
        };
        // 덤: 결과서 줄에 올리거나 초점을 주면 그 항목이 보는 자리가 짚이고, 떼면 스크롤이 가리키던 상태로 돌아간다
        items.slice(0, 5).forEach((li, i) => {
          li.addEventListener('pointerenter', ev => { if (ev.pointerType === 'mouse') { over = i; paint(); } });
          li.addEventListener('pointerleave', () => { over = document.activeElement === li ? i : -1; paint(); });
          li.addEventListener('focus', () => { over = i; paint(); }); li.addEventListener('blur', () => { over = -1; paint(); });
        });
        // 스크롤 구동: 양식이 옆에 붙어 있는 넓고 높은 화면에서만. 왼쪽 글의 머리가 화면 높이의 60% 자리에 올 때 시작해, 글의 끝이 붙어 있는 양식의 아래 끝에 닿을 때 끝난다
        // (마지막 항목까지 양식이 화면에 온전히 남는다). 그 사이의 스크롤 거리를 항목 수로 똑같이 나눠, 짧은 항목도 휠 한 칸에 지나가 버리지 않게 한다. 스크롤 위치를 읽기만 하고 바꾸지 않는다
        if (!ctx.reduced?.matches) {
          const mq = matchMedia('(min-width:901px) and (min-height:681px)');
          let raf = 0;
          const sync = () => {
            raf = 0; let k = -1;
            if (mq.matches && run.isConnected) {
              const r = tx.getBoundingClientRect(), y0 = innerHeight * .6, y1 = Math.max(y0, (parseFloat(getComputedStyle(fig).top) || 0) + fig.offsetHeight), span = r.height - (y1 - y0);
              const t = span > 0 ? (y0 - r.top) / span : -1;
              if (t >= 0 && t <= 1) k = Math.min(items.length - 1, Math.floor(t * items.length));
            }
            cur = k; paint();
          };
          const ask = () => { if (!raf) raf = requestAnimationFrame(sync); };
          addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); mq.addEventListener('change', ask);
          ctx.onLeave(() => { removeEventListener('scroll', ask); removeEventListener('resize', ask); mq.removeEventListener('change', ask); cancelAnimationFrame(raf); });
          ask();
        }
        // 좁은 화면에서 양식이 옆으로 넘어가면 아래 가는 막대가 지금 보이는 범위를 알린다
        const sc = document.createElement('i'); sc.className = 'fr-sc'; sc.setAttribute('aria-hidden', 'true'); sc.innerHTML = '<b></b>'; frm.after(sc);
        const scSync = () => { const ov = frm.scrollWidth - frm.clientWidth; sc.hidden = ov < 8; if (ov < 8) return; sc.style.setProperty('--w', frm.clientWidth / frm.scrollWidth); sc.style.setProperty('--x', frm.scrollLeft / frm.scrollWidth); };
        frm.addEventListener('scroll', scSync, { passive: true }); addEventListener('resize', scSync); ctx.onLeave(() => removeEventListener('resize', scSync)); scSync();
      }
    }
  });
})();
