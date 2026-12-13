// AI와 일하는 방식: AI 에이전트로 문제를 해결하는 과정을 E2E 테스트까지 그림으로 보여 준다
// 이 화면이 맡는 것: 요청 한 건이 AI와 나 사이를 오가는 판(단계마다 남는 것을 그 생김새로), AI 에이전트로 하는 일 네 칸, E2E 실행 기록, SAP 양식 한 건(양식 화면과 요청·응답). 튜닝 사례는 노트 > RDB 성능 튜닝에만 둔다
// 문장과 숫자는 data/logs.json · data/timeline.json(runs) 에 있는 것만 쓴다. 조작하지 않아도 전부 보인다.
(() => {
  const e = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const LOOP = '<span class="loop"><svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M13 8a5 5 0 1 1-1.6-3.7" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M11.2 1.6v3h3" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>E2E</span>';

  // 요청 한 건의 판: 위 줄은 AI, 아래 줄은 나. 단계마다 남는 것을 그 생김새(목록, 분석, 지시, diff, 결과서, 화면)로 놓는다
  // 글자는 logs.json 의 단계 이름과 「남는 것」에서만 가져온다. 카드 안의 낱말은 logs.json 의 사례 한 건(이관 문서함 첫 조회)에서 가져온다. 근거가 없는 카드(diff, 커밋, 화면)는 줄 모양만 둔다
  const bars = (...w) => w.map(x => `<i style="width:${x}%"></i>`).join('');
  const CK = '<svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M2.5 6.2l2.4 2.4 4.6-5" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>';
  const sheet = n => `<span class="k-sheet">${Array.from({ length: n }, () => `<u>${CK}<i></i></u>`).join('')}</span>`;
  const ART = [
    { a: ['종류별로 묶은 요청 목록', `<span class="k-list tx">${['이관 문서함 첫 조회', '이관 문서 제목 검색', '통합검색 수집 뷰 조회'].map((t, k) => `<u${k ? '' : ' class="on"'}><b></b><em>${t}</em></u>`).join('')}</span>`] },
    { a: ['원인과 수정 방안', `<span class="k-src"><em>로그</em><em>쿼리</em><em>소스</em></span><span class="k-kv tx"><u><b>원인</b><em>테이블이 DB 메모리보다 큼</em></u></span><span class="k-kv"><u><b>수정 방안</b><i></i></u></span>`] },
    { m: ['수정 지시', `<span class="k-kv tx"><u><b>방향</b><em>인덱스 추가, 문서 ID 먼저 고름</em></u><u><b>조건</b><em>운영 테이블을 잠그지 않음</em></u></span>`] },
    { a: ['바뀐 코드, 로컬 E2E 결과서', `<span class="k-diff"><u class="del"><b>−</b>${bars(58)}</u><u class="add"><b>+</b>${bars(72)}</u><u class="add"><b>+</b>${bars(44)}</u></span><span class="k-kv tx"><u>${CK}<em>개선 전후 목록 결과 같음</em></u></span>`], m: ['바뀐 코드 확인', '', 1] },
    { m: ['커밋 확인, 개발 배포', `<span class="k-git"><i></i><i></i><i class="on"></i></span>`], a: ['개발 서버 E2E 결과서', sheet(3), 1] },
    { m: ['운영에 반영된 화면', `<span class="k-win"><i></i><u>${bars(64, 40)}</u></span>`] }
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
      // AI 에이전트로 하는 일: 칸마다 AI에게 맡긴 것과 제가 정하고 확인한 것 두 줄. 근거가 사실 원본에 있는 것만
      const JOBS = [
        { t: '오류 원인 분석', fig: '<span class="g-src"><em>로그</em><em>쿼리</em><em>소스</em></span>', ai: '로그, 쿼리, 소스에서 원인을 찾습니다.', me: '분석 결과를 보고 수정 방향과 범위를 정합니다.' },
        { t: '수정과 E2E 검증', fig: `<span class="g-chk">${CK}${CK}${CK}</span>`, ai: '개발 표준에 맞춰 고치고 E2E를 돌립니다.', me: '바뀐 코드와 결과서를 확인합니다.' },
        { t: '조회 성능 개선', fig: '<span class="g-idx"><i></i><i></i><i class="on"></i><i></i><i></i><i></i></span>', ai: '느린 조회의 원인을 찾습니다.', me: '개선 방식을 정하고, 조회 결과가 개선 전과 같은지 확인합니다.', to: ['#/lab/tuning', 'RDB 성능 튜닝'] }
      ];
      // AI 핵심 개념: 개념 / 엔지니어링 기법 / 잘 쓰는 법. w: 1 = 업무에서 쓴 것(사실 원본에 근거가 있는 것만), 0 = 공부하며 정리한 개념
      const CPT = [
        ['핵심 개념', [
          ['LLM과 토큰', 0, '글을 토큰이라는 작은 조각으로 나눠 읽고 다음 조각을 예측하는 모델입니다. 모르는 것도 그럴듯하게 지어내 답하기도 합니다(환각).'],
          ['컨텍스트 윈도우', 0, '모델이 한 번에 볼 수 있는 글의 양입니다. 넘친 내용은 모델이 보지 못합니다.'],
          ['에이전트', 1, '모델이 도구를 써 가며 여러 단계의 일을 스스로 이어서 하는 방식입니다. 오류 분석, 수정, E2E 실행에 씁니다.'],
          ['도구 호출', 1, '모델이 파일 읽기, 명령 실행, DB 조회 같은 도구를 골라 부르는 기능입니다.'],
          ['MCP', 0, '에이전트에 도구와 데이터를 연결하는 표준 규격입니다. 그룹웨어 MCP 입문 가이드를 썼습니다.'],
          ['RAG', 0, '질문과 관련된 문서를 먼저 찾아 모델에게 함께 주는 방식입니다. 모델이 배우지 않은 자료로 답하게 할 때 씁니다.'],
          ['임베딩', 0, '글을 숫자로 바꿔 뜻이 가까운 글을 찾는 기술입니다. RAG의 검색에 씁니다.']]],
        ['엔지니어링 기법', [
          ['프롬프트 엔지니어링', 1, '무엇을, 어떤 조건으로, 어디까지 할지 지시를 분명히 적는 일입니다.'],
          ['컨텍스트 엔지니어링', 1, '모델이 볼 자료를 고르고 줄이는 일입니다. 에이전트가 개발 표준과 작업 규칙을 읽고 일하게 합니다.'],
          ['하네스 엔지니어링', 1, '에이전트가 일하는 틀을 만드는 일입니다. 작업 규칙과 자동 검사를 두어 결과를 스스로 확인하게 합니다.'],
          ['평가', 1, '정해 둔 기준으로 결과가 맞는지 확인하는 일입니다. E2E 결과서를 보고, 개선 전후 결과가 같은지 비교합니다.'],
          ['서브에이전트', 0, '일을 나눠 다른 에이전트에 맡기고 결과만 받는 방식입니다. 검토를 따로 맡길 때 씁니다.']]],
        ['잘 쓰는 법', [
          ['방향과 범위는 사람이 정한다', 1, '분석은 에이전트에 맡기고, 무엇을 어디까지 고칠지는 제가 정합니다.'],
          ['운영 DB를 바꾸는 일은 직접 한다', 1, '운영 DB는 조회 전용으로 연결합니다. 운영 DB에 쓰는 SQL은 개발 DB에서 시험한 뒤 직접 실행합니다.'],
          ['결과는 증거로 확인한다', 1, '캡처와 E2E 결과서를 보고 다음 수정을 정합니다.'],
          ['모르는 것은 「확인 필요」로 남긴다', 1, '보안 점검 도구는 기준을 확인하지 못한 항목을 「안전」이 아니라 「확인 필요」로 표시하게 했습니다.'],
          ['반복되는 일은 도구를 만들어 맡긴다', 1, '개발 환경 구성과 PC 보안 점검은 도구를 만들어 맡겼습니다.', ['#/tools', '업무 도구']]]]
      ];
      // SAP 양식 한 건: 왼쪽은 다시 그린 양식 화면, 오른쪽은 [조회]를 눌렀을 때의 요청과 응답. data-tc 는 그 자리를 보는 결과서 항목 번호
      const WEEKS = ['12월 1주차', '12월 2주차', '12월 3주차', '12월 4주차', '12월 5주차'];
      const FORM = `<div class="frm" data-tc="4" role="img" aria-label="다시 그린 양식 화면. 기준일을 넣고 조회를 누르면 주차별 입고수량 표가 채워집니다.">
          <div class="fr-bar"><b>기안</b><span>결재선</span><span>임시저장</span></div>
          <p class="fr-t">SAP 주간 업무 보고서</p>
          <div class="fr-f" data-tc="1"><span>작성자</span><i></i><span>작성부서</span><i></i><span>작성일자</span><i></i></div>
          <div class="fr-q" data-tc="1"><span>기준일</span><em>2026-12-01</em><b>조회</b></div>
          <div class="fr-tb" data-tc="3"><p><span>주차</span><span>입고수량</span></p>${WEEKS.map((w, i) => `<p><span>${w}</span><span>${i ? '' : '8'}</span></p>`).join('')}<p class="sum"><span>합계</span><span>8</span></p></div>
        </div>`;
      const IO = `<ol class="io" aria-label="조회를 눌렀을 때의 요청과 응답 예시">
          <li><b>화면 → 그룹웨어 서버</b><code>POST 조회 주소</code><code>기준일: "2026-12-01"</code></li>
          <li data-tc="2"><b>그룹웨어 서버 → SAP</b><code>RFC 호출 (JCo)</code><code>IMPORT  기준일 = 20261201</code></li>
          <li data-tc="2"><b>SAP → 그룹웨어 서버</b><code>EXPORT  메시지 타입 = S</code><code>TABLE   주차, 입고수량</code><code>        12월 1주차, 8</code></li>
          <li data-tc="3"><b>그룹웨어 서버 → 화면</b><code>JSON  status: "SUCCESS"</code><code>      rows: [{ 주차: "12월 1주차", 입고수량: 8 }]</code><small>화면 스크립트가 받은 값을 표의 칸에 채웁니다.</small></li>
        </ol>`;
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
        <h2 class="sec">AI 에이전트로 하는 일</h2>
        <ul class="jobs">${JOBS.map(x => `<li><div class="jh"><b>${e(x.t)}</b>${x.fig}</div>
          <p class="ja"><span>AI</span>${e(x.ai)}</p><p class="jm"><span>나</span>${e(x.me)}</p>
          ${x.to ? `<a href="${x.to[0]}">${e(x.to[1])}</a>` : ''}</li>`).join('')}</ul>

        <h2 class="sec" data-sec="concepts">AI 핵심 개념</h2>
        <p class="note"><span class="cp-w on">업무</span>는 일하면서 쓰는 것, <span class="cp-w">정리</span>는 공부하며 정리한 개념입니다.</p>
        <div class="cpt">${CPT.map(([g, xs]) => `<section><h3>${e(g)}</h3><dl>${xs.map(([t, w, d, to]) => `<div><dt>${e(t)}<span class="cp-w${w ? ' on' : ''}">${w ? '업무' : '정리'}</span></dt><dd>${e(d)}${to ? ` <a href="${to[0]}">${e(to[1])}</a>` : ''}</dd></div>`).join('')}</dl></section>`).join('')}</div>

        ${sap ? `<h2 class="sec">${e(sap.title)}</h2>
        <p class="note">${e(sap.evidence[0].cap)}</p>
        <figure class="shot" id="run">
          <div class="duo">${FORM}${IO}</div>
          <div class="side">
            <div class="run-h"><b>${e(sap.report.title)}</b><button type="button" class="run-btn"><svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M3 1.5v9l7.5-4.5z" fill="currentColor"/></svg>다시 재생</button></div>
            <ol class="run-l">${sap.report.rows.map(([no, t, r], i) => `<li class="${r === '실패' ? 'ng' : 'ok'}"><i class="n" aria-hidden="true">${i + 1}</i><span class="no">${e(no)}</span><span class="t">${e(t)}${r === '실패' ? ' <small>E2E가 잡아낸 오류</small>' : ''}</span><span class="r"><i class="mk" aria-hidden="true"></i>${e(r)}</span></li>`).join('')}</ol>
            <p class="run-me"><i class="n" aria-hidden="true"></i><span class="no">나</span><span class="t">결과서 확인, 다음 수정 결정</span></p>
          </div>
          <dl class="about">${row('대상', sap.symptom)}${row('제가 정한 것', sap.decision, 'me')}${row('확인', sap.check)}${row('결과', sap.result)}</dl>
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

      // 월별 격자는 화면에 들어올 때 달 순서대로 채워진다
      const un = el.querySelector('.units');
      if (un && !ctx.reduced?.matches) {
        un.classList.add('pre');
        const iou = new IntersectionObserver(es => { if (es[0].isIntersecting) { iou.disconnect(); un.classList.remove('pre'); } }, { threshold: .4 });
        iou.observe(un); ctx.onLeave(() => iou.disconnect());
      }

      // E2E 한 건이 도는 모습: 결과서 항목이 차례로 실행되고, 양식 화면과 요청·응답에서 그 항목이 보는 자리가 짚인다. 재생하지 않아도 끝난 상태가 그대로 보인다
      const run = el.querySelector('#run');
      if (run && !ctx.reduced?.matches) {
        const lis = [...run.querySelectorAll('.run-l li')], me = run.querySelector('.run-me'), hot = k => run.querySelectorAll('[data-tc]').forEach(x => x.classList.toggle('hot', x.dataset.tc === String(k)));
        const wait = ms => new Promise(r => setTimeout(r, ms));
        let tok = 0;
        const play = async () => {
          const my = ++tok, live = () => my === tok && run.isConnected;
          lis.forEach(li => li.dataset.s = 'wait'); hot(0); me.dataset.s = 'wait';
          await wait(560);
          for (let i = 0; i < lis.length; i++) {
            if (!live()) return;
            lis[i].dataset.s = 'run'; hot(i + 1);
            await wait(1200); if (!live()) return;
            lis[i].dataset.s = 'done'; await wait(320);
          }
          if (live()) { hot(0); me.dataset.s = 'done'; }
        };
        run.querySelector('.run-btn').addEventListener('click', play);
        const io = new IntersectionObserver(es => { if (es[0].isIntersecting) { io.disconnect(); play(); } }, { threshold: .35 });
        io.observe(run); ctx.onLeave(() => { tok++; io.disconnect(); });
      }
    }
  });
})();
