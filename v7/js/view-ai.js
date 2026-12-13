// AI와 일하는 방식: AI 에이전트로 문제를 해결하는 과정을 E2E 테스트까지 그림으로 보여 준다
// 이 화면이 맡는 것: 요청 한 건이 AI와 나 사이를 오가는 판(단계마다 남는 것을 그 생김새로), SAP 양식 한 건의 E2E(양식 화면과 요청·응답). 튜닝 사례는 노트 > RDB 성능 튜닝에만 둔다
// 문장과 숫자는 data/logs.json 에 있는 것만 쓴다. 조작하지 않아도 전부 보인다.
(() => {
  const e = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

  // 요청 한 건의 판: 위 줄은 AI, 아래 줄은 나. 단계마다 남는 것을 그 생김새(목록, 분석, 지시, diff, 결과서, 화면)로 놓는다
  // 글자는 logs.json 의 단계 이름과 「남는 것」에서만 가져온다. 카드 안의 낱말은 logs.json 의 사례 한 건(이관 문서함 첫 조회)에서 가져온다. 근거가 없는 카드(커밋, 개발 서버 결과서)는 이름만 둔다
  const CK = '<svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M2.5 6.2l2.4 2.4 4.6-5" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>';
  const kv = (...r) => `<span class="k-kv tx">${r.map(([k, v]) => `<u><b>${k}</b><em>${v}</em></u>`).join('')}</span>`;
  const ART = [
    { a: ['요청 목록', `<span class="k-list tx">${['이관 문서함 첫 조회', '이관 문서 제목 검색', '통합검색이 문서를 가져가는 뷰의 건수 조회'].map((t, k) => `<u${k ? '' : ' class="on"'}><b></b><em>${t}</em></u>`).join('')}</span>${kv(['증상', '처음 조회만 느리고 다시 조회하면 빠릅니다'])}`] },
    { a: ['분석 결과', `<span class="k-src"><em>로그</em><em>쿼리</em><em>소스</em></span>${kv(['원인', '이관 테이블이 DB 메모리보다 커서, 처음 조회할 때는 문서를 디스크에서 읽습니다'], ['미리 재 본 것', '건수만 따로 저장해 두는 방법은 효과가 없었습니다'])}`] },
    { m: ['수정 지시', kv(['방향', '인덱스를 추가해 현재 페이지의 문서 ID만 먼저 고릅니다'], ['지킬 것', '운영 테이블을 잠그지 않습니다. 새 방식이 실패하면 기존 조회로 돌아갑니다'])] },
    { a: ['고친 코드와 E2E 결과서', `${kv(['바꾼 것', '목록 조회 방식. 문서 ID를 먼저 고르고 그 문서만 읽습니다'])}<span class="k-kv tx"><u>${CK}<em>고치기 전과 목록 결과가 같습니다</em></u></span>`], m: ['코드 확인', '', 1] },
    { m: ['커밋을 확인하고 개발 서버에 배포합니다', ''], a: ['개발 서버 E2E 결과서', '', 1] },
    { m: ['운영 서버에서 확인한 결과', kv(['측정', '첫 조회 71초 → 1.5초 (고치기 전과 고친 뒤를 서로 다른 사용자로 쟀습니다)'], ['공유', '사내 위키'])] }
  ];
  const card = (x, lead, me) => x ? `<div class="card${lead ? ' lead' : ' sub'}${me ? ' me' : ''}"><span class="cl">${me && !lead ? CK : ''}${e(x[0])}</span>${x[1]}</div>` : '';
  const board = L => `<div class="bd" role="group" aria-label="요청 한 건을 처리하는 여섯 단계. 위 줄은 AI가 한 일, 아래 줄은 제가 한 일">
      <div class="bd-lab" aria-hidden="true"><span>AI가 한 일</span><span class="me">제가 한 일</span></div>
      <ol class="bd-sts">${L.steps.map((s, i) => { const A = ART[i], mine = s.who.startsWith('나'); return `<li class="bst${mine ? ' me' : ''}" tabindex="0" data-i="${i}">
        <div class="ln a${/E2E/.test(s.d) ? ' e2e-on' : ''}">${card(A.a, !mine || !A.m, false)}</div><div class="ln m">${card(A.m, mine || !A.a, true)}</div>
        <div class="tx"><b><i class="no">${i + 1}</i>${e(s.t)}</b><p>${e(s.d)}</p></div></li>`; }).join('')}</ol>
    </div>`;

  window.views = Object.assign(window.views || {}, {
    async flow(el, sub, ctx) {
      const L = await ctx.load('logs');
      const sap = L.items.find(x => x.evidence?.length);
      const row = (t, v, cls) => v ? `<div${cls ? ` class="${cls}"` : ''}><dt>${t}</dt><dd>${e(v)}</dd></div>` : '';
      // AI 핵심 개념: 개념 / 엔지니어링 기법 / 잘 쓰는 법. w: 1 = 업무에서 쓴 것(사실 원본에 근거가 있는 것만), 0 = 공부하며 정리한 개념
      const CPT = [
        ['기본 개념', [
          ['LLM과 토큰', 0, 'LLM(대규모 언어 모델)은 글을 토큰이라는 작은 조각으로 나눠 읽고 다음 조각을 예측하는 모델입니다. 모르는 것도 그럴듯하게 지어내 답하기도 합니다(환각).'],
          ['컨텍스트 윈도우', 0, '모델이 한 번에 볼 수 있는 글의 양입니다. 넘친 내용은 모델이 보지 못합니다.'],
          ['에이전트', 1, '모델이 도구를 써 가며 여러 단계의 일을 스스로 이어서 하는 방식입니다. 오류 분석, 수정, E2E 실행에 씁니다.'],
          ['도구 호출', 1, '모델이 파일 읽기, 명령 실행, DB 조회 같은 도구를 골라 부르는 기능입니다.'],
          ['MCP', 0, '에이전트에 도구와 데이터를 연결하는 표준 규격입니다. 그룹웨어 MCP 입문 가이드를 썼습니다.'],
          ['RAG', 0, '질문과 관련된 문서를 먼저 찾아 모델에 함께 주는 방식입니다. 모델이 배우지 않은 자료로 답하게 할 때 씁니다.'],
          ['임베딩', 0, '글을 숫자로 바꿔 뜻이 가까운 글을 찾는 기술입니다. RAG의 검색에 씁니다.']]],
        ['엔지니어링 기법', [
          ['프롬프트 엔지니어링', 1, '무엇을, 어떤 조건으로, 어디까지 할지 지시를 분명히 적는 일입니다.'],
          ['컨텍스트 엔지니어링', 1, '모델이 볼 자료를 고르고 줄이는 일입니다. 에이전트가 개발 표준과 작업 규칙을 읽고 일하게 합니다.'],
          ['하네스 엔지니어링', 1, '에이전트가 일하는 틀을 만드는 일입니다. 작업 규칙과 자동 검사를 두어 결과를 스스로 확인하게 합니다.'],
          ['평가', 1, '정해 둔 기준으로 결과가 맞는지 확인하는 일입니다. E2E 결과서를 보고, 고치기 전과 결과가 같은지 비교합니다.'],
          ['서브에이전트', 0, '일을 나눠 다른 에이전트에 맡기고 결과만 받는 방식입니다. 검토를 따로 맡길 때 쓰입니다.']]],
        ['일할 때 지키는 것', [
          ['방향과 범위는 제가 정합니다', 1, '분석은 AI에 맡기고, 무엇을 어디까지 고칠지는 제가 정합니다.'],
          ['운영 DB를 바꾸는 일은 직접 합니다', 1, 'AI는 운영 DB를 조회만 할 수 있습니다. 운영 DB의 데이터를 바꾸는 SQL은 개발 DB에서 시험한 뒤 제가 직접 실행합니다.'],
          ['결과는 증거로 확인합니다', 1, '화면 캡처와 E2E 결과서를 보고 다음 수정을 정합니다.'],
          ['모르는 것은 「확인 필요」로 남깁니다', 1, '보안 점검 도구가 기준을 확인하지 못한 항목은 「안전」이 아니라 「확인 필요」로 표시하게 만들었습니다.'],
          ['반복되는 일은 도구를 만들어 맡깁니다', 1, '개발 환경 구성 도구와 PC 보안 점검 도구를 만들었습니다.', ['#/tools', '업무 도구']]]]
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
        <p class="note n2">${e(L.e2e)}</p>
        <dl class="split">${L.split.map(([k, v], i) => `<div${i ? ' class="me"' : ''}><dt>${e(k)}</dt><dd>${e(v)}</dd></div>`).join('')}</dl>
        ${board(L)}
        <dl class="facts"><div><dt>검증</dt><dd>${e(L.verify.replace(/^검증은 /, ''))}</dd></div>
        <div><dt>자세한 내용</dt><dd>이 건의 원인과 고친 방법은 <a href="#/lab/tuning">RDB 성능 튜닝</a>에 있습니다.</dd></div></dl>

        ${sap ? `<h2 class="sec">${e(sap.title)}</h2>
        <p class="note">${e(sap.evidence[0].cap)}</p>
        <figure class="shot" id="run">
          <div class="duo">${FORM}${IO}</div>
          <div class="side">
            <div class="run-h"><b>${e(sap.report.title)}</b><button type="button" class="run-btn"><svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M3 1.5v9l7.5-4.5z" fill="currentColor"/></svg>다시 보기</button></div>
            <ol class="run-l">${sap.report.rows.map(([no, t, r], i) => `<li class="${r === '실패' ? 'ng' : 'ok'}"><i class="n" aria-hidden="true">${i + 1}</i><span class="no">${e(no)}</span><span class="t">${e(t)}${r === '실패' ? ' <small>E2E가 잡아낸 오류</small>' : ''}</span><span class="r"><i class="mk" aria-hidden="true"></i>${e(r)}</span></li>`).join('')}</ol>
            <p class="run-me"><i class="n" aria-hidden="true"></i><span class="no"></span><span class="t">제가 결과서를 보고 다음 수정을 정합니다</span></p>
            <p class="cap io-n">RFC는 SAP의 기능을 다른 시스템에서 부르는 방식(SAP 원격 호출)이고, TC는 결과서의 확인 항목 번호입니다.</p>
          </div>
          <dl class="about">${row('대상', sap.symptom)}${row('제가 정한 것', sap.decision, 'me')}${row('실행 결과', sap.check)}${row('찾은 것', sap.result)}</dl>
        </figure>` : ''}

        <h2 class="sec" data-sec="concepts">AI 핵심 개념</h2>
        <p class="note"><span class="cp-w on">업무에서 씀</span> 표시는 일하면서 쓰는 개념에, <span class="cp-w">공부함</span> 표시는 공부하며 정리한 개념에 붙였습니다.</p>
        <div class="cpt">${CPT.map(([g, xs]) => `<section><h3>${e(g)}</h3><dl>${xs.map(([t, w, d, to]) => `<div${w ? '' : ' class="st"'}><dt>${e(t)}<span class="cp-w${w ? ' on' : ''}">${w ? '업무에서 씀' : '공부함'}</span></dt><dd>${e(d)}${to ? ` <a href="${to[0]}">${e(to[1])}</a>` : ''}</dd></div>`).join('')}</dl></section>`).join('')}</div>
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

      // E2E가 한 번 실행되는 모습: 결과서 항목이 차례로 실행되고, 양식 화면과 요청·응답에서 그 항목이 보는 자리가 짚인다. 재생하지 않아도 끝난 상태가 그대로 보인다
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
