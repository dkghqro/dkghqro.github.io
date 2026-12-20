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
    { nm: 'AI에 맡깁니다', a: ['사용자들이 올린 개선 요청과 오류 목록(오류대장)을 읽고 같은 종류끼리 묶습니다'] },
    { nm: 'AI에 맡깁니다', a: ['로그, 쿼리, 소스에서 원인을 찾습니다. 운영 DB는 조회만 합니다'] },
    { na: '수정 방향은 제가 정합니다', m: ['무엇을 어디까지 고칠지 정해 AI에 지시합니다'] },
    { a: ['코드를 고치고 제 PC에서 E2E를 실행합니다'], m: ['고친 코드를 확인합니다'] },
    { m: ['커밋을 확인하고 개발 서버에 배포합니다'], a: ['배포가 끝나면 개발 서버에서 E2E를 실행합니다'] },
    { na: '운영 서버 배포는 제가 합니다', m: ['운영 서버에 배포하고 실제 화면을 확인합니다'] }
  ];
  // 좁은 칸에서 낱말 묶음이 줄 사이에서 갈리지 않게: 「개발 서버」 같은 두 낱말은 붙이고, 괄호 풀이는 앞말·조사와 붙인다(글자는 그대로)
  const nb = t => e(t).replace(/(개발|운영) (서버|DB)/g, '$1\u00a0$2').replace(/제 PC/g, '제\u00a0PC').replace(/([가-힣])\(/g, '$1\u2060(').replace(/\)([가-힣])/g, ')\u2060$1');
  const card = (x, lead, me) => x ? `<div class="card${lead ? ' lead' : ' sub'}${me ? ' me' : ''}"><span class="cl">${nb(x[0])}</span></div>` : '';
  const nil = t => t ? `<p class="nil"><span class="sr">${e(t)}</span></p>` : '';
  const board = L => `<div class="bd" role="group" aria-label="요청을 처리하는 여섯 단계. 위 줄은 AI가 하는 일, 아래 줄은 제가 하는 일">
      <div class="bd-lab" aria-hidden="true"><span>AI가 하는 일</span><span class="me">제가 하는 일</span></div>
      <ol class="bd-sts">${L.steps.map((s, i) => { const A = ART[i], mine = s.who.startsWith('나'); return `<li class="bst${mine ? ' me' : ''}" tabindex="0" data-i="${i}">
        <div class="ln a${/E2E/.test(s.d) ? ' e2e-on' : ''}">${card(A.a, !mine || !A.m, false) || nil(A.na)}</div><div class="ln m">${card(A.m, mine || !A.a, true) || nil(A.nm)}</div>
        <div class="tx"><b><i class="no">${i + 1}</i>${e(s.t)}</b></div></li>`; }).join('')}</ol>
    </div>`;

  window.views = Object.assign(window.views || {}, {
    async flow(el, sub, ctx) {
      const L = await ctx.load('logs');
      const sap = L.items.find(x => x.evidence?.length);
      const row = (t, v, cls) => v ? `<div${cls ? ` class="${cls}"` : ''}><dt>${t}</dt><dd>${e(v)}</dd></div>` : '';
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
      // SAP 양식 한 건: 왼쪽은 그 실행의 양식 화면 캡처(조회 전·후 두 장), 오른쪽은 [조회]를 눌렀을 때의 요청과 응답. data-tc 는 그 자리를 보는 결과서 항목 번호
      const FORM = `<div class="frm" data-ph="after" role="img" aria-label="E2E가 연 결재 양식 작성 창 캡처. 기준일을 넣고 조회를 누르면 수주 현황과 매출 현황 표에 지역별, 주차별 금액이 채워집니다."><p class="fr-h"><b>SAP 주간 업무 보고서(해외영업)</b><span>결재 양식 작성 창 · 개발 서버</span><em class="tcm ng" data-tc="5"><i class="mk" aria-hidden="true"></i>TC-5 실패</em></p><div class="fr-w">
          <img class="fr-i" src="media/e2e/form-before.webp" width="1600" height="1043" alt="" decoding="async" loading="lazy">
          <img class="fr-i af" src="media/e2e/form-after.webp" width="1600" height="1043" alt="" decoding="async" loading="lazy">
          <i data-tc="1" style="top:1%;height:6.6%"></i><i data-tc="3" style="top:17.8%;height:37%"></i><i data-tc="3" style="top:62%;height:36.9%"></i>
          <i data-tc="4" style="top:22.8%;height:4%"></i><i data-tc="4" style="top:67%;height:4%"></i>
          <em class="tcm" data-tc="1" style="top:1.6%;left:36%"><i class="mk" aria-hidden="true"></i>TC-1 통과</em>
          <em class="tcm" data-tc="3" style="top:13%;left:36%"><i class="mk" aria-hidden="true"></i>TC-3 통과</em><em class="tcm" data-tc="4" style="top:13%;left:48%"><i class="mk" aria-hidden="true"></i>TC-4 통과</em>
          <em class="tcm" data-tc="3" style="top:57.2%;left:36%"><i class="mk" aria-hidden="true"></i>TC-3 통과</em><em class="tcm" data-tc="4" style="top:57.2%;left:48%"><i class="mk" aria-hidden="true"></i>TC-4 통과</em>
        </div></div>`;
      const IO = `<ol class="io" aria-label="조회를 눌렀을 때의 요청과 응답">
          <li><b>화면 → 그룹웨어 서버</b><code>POST 조회 주소 (수주, 매출 한 번씩)</code><code>기준일: "2026-01-31"</code></li>
          <li data-tc="2"><b>그룹웨어 서버 → SAP</b><code>OData 호출</code><code>기준일 = 2026-01-31</code></li>
          <li data-tc="2"><b>SAP → 그룹웨어 서버</b><em class="tcm"><i class="mk" aria-hidden="true"></i>TC-2 통과</em><code>수주 6행, 매출 2행 (아래는 수주 두 행)</code><code>지역, 주차, 통화, 금액</code><code>유럽, 1월 1주차, KRW, 5851438</code><code>유럽, 1월 2주차, KRW, 8187289</code></li>
          <li data-tc="3"><b>그룹웨어 서버 → 화면</b><code>XML  msg: "" (오류 없음)</code><code>     rows: 지역, 주차, 통화, 금액</code><small>화면 스크립트가 받은 금액을 지역과 주차에 맞는 칸에 채웁니다.</small></li>
        </ol>`;
      el.innerHTML = `<div class="aiw">
        <h1 class="ph">${e(L.title)}</h1>
        <p class="note">${e(L.note)}</p>
        <p class="note n2">${e(L.e2e)}</p>
        ${board(L)}
        <dl class="facts"><div><dt>검증</dt><dd>${e(L.verify.replace(/^검증은 /, ''))}</dd></div></dl>

        ${sap ? `<section class="e2r"><h2 class="sec">${e(sap.title)}</h2>
        <p class="note">${e(sap.evidence[0].cap)}</p>
        <figure class="shot" id="run">
          <div class="duo">${FORM}</div>
          <div class="side">
            <div class="run-h"><b>${e(sap.report.title)}</b><i class="run-p" aria-hidden="true"></i><button type="button" class="run-btn"><svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M3 1.5v9l7.5-4.5z" fill="currentColor"/></svg>다시 보기</button></div>
            <ol class="run-l">${sap.report.rows.map(([no, t, r], i) => `<li class="${r === '실패' ? 'ng' : 'ok'}"><i class="n" aria-hidden="true">${i + 1}</i><span class="no">${e(no)}</span><span class="t">${e(t)}${r === '실패' ? ' <small>E2E가 잡아낸 오류</small>' : ''}</span><span class="r"><i class="mk" aria-hidden="true"></i>${e(r)}</span></li>`).join('')}</ol>
            <p class="run-me"><i class="n" aria-hidden="true"></i><span class="no"></span><span class="t">제가 결과서를 보고 다음 수정을 정합니다</span></p>
            <p class="cap io-n">OData는 SAP의 데이터를 웹 주소로 조회하는 방식이고, TC는 결과서의 확인 항목 번호입니다. 표에는 여섯 항목 중 다섯 항목을 실었습니다. 싣지 않은 한 항목은 로그인이고, 통과했습니다.</p>
          </div>
          ${IO}
        </figure></section>` : ''}

        <h2 class="sec">${e(L.cases.title)}</h2>
        <p class="note">${e(L.cases.note)}</p>
        <div class="cs">${L.cases.items.map(c => `<section><h3>${e(c.kind)}</h3><p class="cs-t">${e(c.t)}</p><dl>${c.rows.map(([k, v, st]) => `<div${k === '제가 정한 것' ? ' class="me"' : ''}${st ? ` data-st="${st}"` : ''}><dt>${st ? st.split(',').map(n => `<i>${e(n)}</i>`).join('<u>–</u>') : ''}${e(k)}</dt><dd>${e(v)}</dd></div>`).join('')}</dl>${c.to ? `<p class="cs-a"><a href="${c.to[0]}">${e(c.to[1])}</a></p>` : ''}</section>`).join('')}</div>


        <h2 class="sec" data-sec="concepts">AI 핵심 개념</h2>
        <p class="note">업무에서 쓰는 것만 적었습니다.</p>
        <div class="cpt">${CPT.map(([g, xs]) => `<section><h3>${e(g)}</h3><dl>${xs.filter(v => v[1]).map(([t, w, d, to]) => `<div><dt>${e(t)}</dt><dd>${e(d)}${to ? ` <a href="${to[0]}">${e(to[1])}</a>` : ''}</dd></div>`).join('')}</dl></section>`).join('')}</div>
      </div>`;

      // 판: 한 단계씩 넘어가는 재생. 재생하지 않아도 여섯 단계가 모두 보인다
      const bd = el.querySelector('.bd'), sts = [...bd.querySelectorAll('.bst')];
      let cur = -1, tm = 0, hold = false;
      const csr = [...el.querySelectorAll('.cs [data-st]')];
      const show = i => { cur = i; sts.forEach((li, k) => li.dataset.s = i < 0 || k < i ? 'done' : k === i ? 'now' : 'wait'); csr.forEach(r => { const [a, b] = r.dataset.st.split(','); r.classList.toggle('hot', i >= 0 && i + 1 >= +a && i + 1 <= +(b || a)); }); };
      // 처음 한 번만 돈다. 끝나면 여섯 단계가 모두 보이는 처음 모습으로 돌아가 멈춘다
      let pin = -1, auto = false;
      const next = () => { clearTimeout(tm); if (!bd.isConnected || !auto) return; if (hold) { tm = setTimeout(next, 600); return; } if (cur >= sts.length - 1) { auto = false; show(-1); return; } show(cur + 1); tm = setTimeout(next, 1400); };
      if (!ctx.reduced?.matches) {
        // 저절로 넘어가지 않는다. 단계에 올리거나 눌렀을 때만 그 단계가 짚인다
        ctx.onLeave(() => clearTimeout(tm));
        bd.addEventListener('pointerenter', () => hold = true); bd.addEventListener('pointerleave', () => { hold = false; if (!auto) show(pin); });
        sts.forEach((li, i) => li.addEventListener('pointerenter', ev => { if (ev.pointerType !== 'mouse') return; auto = false; clearTimeout(tm); show(i); }));
      }
      sts.forEach((li, i) => { const go = () => { auto = false; clearTimeout(tm); pin = pin === i ? -1 : i; show(pin); }; li.addEventListener('click', go); li.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); go(); } }); });

      // E2E가 한 번 실행되는 모습: 결과서 항목이 차례로 실행되고, 양식 화면과 요청·응답에서 그 항목이 보는 자리가 짚인다. 재생하지 않아도 끝난 상태가 그대로 보인다
      const run = el.querySelector('#run');
      if (run) {
        const frm = run.querySelector('.frm'), lis = [...run.querySelectorAll('.run-l li')], me = run.querySelector('.run-me'), bar = run.querySelector('.run-p');
        const hot = k => run.querySelectorAll('[data-tc]').forEach(x => x.classList.toggle('hot', x.dataset.tc === String(k)));
        const wait = ms => new Promise(r => setTimeout(r, ms));
        let tok = 0, playing = false, pin = 0;
        const rest = () => { playing = false; run.dataset.run = 'done'; lis.forEach(li => li.dataset.s = 'done'); me.dataset.s = 'done'; frm.dataset.ph = 'after'; bar.style.transform = 'scaleX(1)'; hot(pin); lis.forEach((li, i) => li.classList.toggle('pin', pin === i + 1)); };
        const play = async () => {
          const my = ++tok, live = () => my === tok && run.isConnected;
          playing = true; pin = 0; run.dataset.run = 'play'; lis.forEach(li => { li.dataset.s = 'wait'; li.classList.remove('pin'); }); hot(0); run.querySelectorAll('.tcm.seen').forEach(x => x.classList.remove('seen')); me.dataset.s = 'wait'; frm.dataset.ph = 'before'; bar.style.transform = 'scaleX(0)';
          await wait(480);
          for (let i = 0; i < lis.length; i++) {
            if (!live()) return;
            lis[i].dataset.s = 'run'; hot(i + 1); if (i >= 2) frm.dataset.ph = 'after'; bar.style.transform = `scaleX(${(i + 1) / lis.length})`;
            await wait(720); if (!live()) return;
            lis[i].dataset.s = 'done'; run.querySelectorAll(`.tcm[data-tc="${i + 1}"], li[data-tc="${i + 1}"] .tcm`).forEach(x => x.classList.add('seen')); await wait(180);
          }
          if (live()) rest();
        };
        // 결과서 줄에 올리거나 초점이 가면 그 항목이 본 자리가 짚이고, 누르면 고정된다
        lis.forEach((li, i) => {
          li.tabIndex = 0;
          const on = () => { if (!playing) hot(i + 1); }, off = () => { if (!playing) hot(pin); };
          li.addEventListener('pointerenter', ev => { if (ev.pointerType === 'mouse') on(); }); li.addEventListener('pointerleave', off);
          li.addEventListener('focus', on); li.addEventListener('blur', off);
          const go = () => { if (playing) { tok++; } pin = pin === i + 1 ? 0 : i + 1; rest(); };
          li.addEventListener('click', go); li.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); go(); } });
        });
        // 좁은 화면에서 양식이 옆으로 넘어가면 아래 가는 막대가 지금 보이는 범위를 알린다
        const sc = document.createElement('i'); sc.className = 'fr-sc'; sc.setAttribute('aria-hidden', 'true'); sc.innerHTML = '<b></b>'; frm.after(sc);
        const scSync = () => { const over = frm.scrollWidth - frm.clientWidth; sc.hidden = over < 8; if (over < 8) return; sc.style.setProperty('--w', frm.clientWidth / frm.scrollWidth); sc.style.setProperty('--x', frm.scrollLeft / frm.scrollWidth); };
        frm.addEventListener('scroll', scSync, { passive: true }); addEventListener('resize', scSync); ctx.onLeave(() => removeEventListener('resize', scSync)); scSync();
        rest();
        if (!ctx.reduced?.matches) {
          run.querySelector('.run-btn').addEventListener('click', play);
          // 양식 그림 속 [조회] 버튼 자리를 직접 눌러도 E2E 가 처음부터 다시 돈다(키보드는 「다시 보기」 버튼으로 같은 일을 한다)
          const q = document.createElement('button'); q.type = 'button'; q.className = 'fr-go'; q.tabIndex = -1; q.setAttribute('aria-hidden', 'true'); q.addEventListener('click', play); run.querySelector('.fr-w').append(q);
          const io1 = new IntersectionObserver(es => { if (es[0].isIntersecting) { io1.disconnect(); play(); } }, { threshold: .4 });
          io1.observe(frm); ctx.onLeave(() => { tok++; io1.disconnect(); });
        } else run.querySelector('.run-btn').hidden = true;
      }
    }
  });
})();
