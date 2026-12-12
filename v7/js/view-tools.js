// 업무 도구: 일에 쓴 도구 다섯(에이전트로 만든 도구 2, 이관·검증 도구 2, E2E)을 전시물 다섯 점처럼 늘어놓는다.
// 도구마다 「이 도구가 하는 일」을 작은 움직이는 그림으로 보여 주고, 쓴 단계(구축 → 이관 → 검증 → 오픈 → 안정화 → 보안)를 띠로 찍는다.
// 도구를 누르면 「문제 → 도구가 한 일 → 제가 판단한 것 → 남은 것」이 아래 판에 열립니다. 그 아래에는 작성한 문서 14건을 분류 네 묶음으로.
// 도구·문서 이름은 data/tools.json. E2E 실행 횟수와 화면은 「AI와 일하는 방식」에만 둡니다.
// 아래 MAP 의 문장과 수치는 사실 원본에 있는 것만 씁니다.
(() => {
const e = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const STAGES = [
  { t: '구축', s: '개발 환경' },
  { t: '이관', s: '옛 문서' },
  { t: '검증', s: '같은지 확인' },
  { t: '오픈', s: '11월 30일' },
  { t: '안정화', s: '요청 처리' },
  { t: '보안', s: 'PC 점검' }
];

// on: 도구를 쓴 단계(STAGES 순번), judge: 초록 점을 찍을 단계(제가 판단한 지점)
const MAP = [
  {
    id: 'localsetup', on: [0], judge: 0, short: '28단계 · 2시간',
    problem: '그룹웨어 개발 환경 구성은 반복되는 일입니다.',
    auto: '개발 환경 구성을 28단계로 자동 진행합니다.',
    judge_t: 'STS(개발 도구) 화면 조작처럼 자동으로 못 하는 단계는 사람이 하고, 도구는 확인만 하게 했습니다.',
    result: '2시간이면 개발 환경 구성이 끝납니다.'
  },
  {
    id: 'mig', on: [1, 4], judge: 1, short: '결재 문서 · 개인 서명 · 개인문서함',
    where: '다인그룹 EP 구축(2026)',
    problem: '옛 그룹웨어(MSSQL)의 결재 문서를 새 그룹웨어로 옮겨야 했습니다.',
    auto: '결재 문서, 개인 서명, 개인문서함 문서를 옮겼습니다. 오픈 뒤에는 증분 이관 기능으로 이어서 옮겼습니다.',
    judge_t: '운영 DB에 쓰는 SQL은 개발 DB에서 시험한 뒤 제가 직접 실행합니다.',
    result: '결재 문서 약 270만 건을 새 그룹웨어로 옮겼습니다.',
    scope: '함께 옮긴 것: 개인 서명 1,362건, 개인문서함 문서 22,564건, 자동 참조·합의 설정 54개 양식(364명분)'
  },
  {
    id: 'verify', on: [2], judge: 2, short: '양식 · 결재선 · 건수',
    where: '다인그룹 EP 구축(2026)',
    problem: '옮긴 문서가 원본과 같은지 확인해야 했습니다.',
    auto: '원본과 이관 결과를 양식, 결재선, 건수로 비교합니다. 결과 화면은 5초마다 새로 고칩니다.',
    judge_t: '「실패」나 「확인 필요」로 나온 건은 제가 직접 봅니다.',
    result: '양식별 비교 결과가 한 화면에 남습니다.'
  },
  {
    id: 'e2e', on: [2, 3, 4], judge: 3, short: '기안부터 완료까지 화면 확인',
    where: '다인그룹 EP 구축(2026)',
    problem: '수정할 때마다 기안부터 완료까지 화면이 제대로 동작하는지 확인해야 했습니다.',
    auto: '에이전트가 실제 사용자처럼 화면을 조작해 기안부터 완료까지 확인하고 결과서를 남깁니다.',
    judge_t: '결과서는 제가 보고 다음 수정을 정합니다.',
    result: '2026년 8~12월에 결과서 508건이 남았습니다.',
    more: true
  },
  {
    id: 'seccare', on: [5], judge: 5, short: 'KISA 보안공지 기준',
    problem: 'KISA 보안공지에 나온 취약한 버전이 PC에 남아 있는지 확인해야 했습니다.',
    auto: 'KISA 보안공지를 기준으로 PC의 취약한 버전을 찾아 일괄 패치합니다.',
    judge_t: '기준을 확인하지 못한 항목은 「안전」이 아니라 「확인 필요」로 표시하게 했습니다.',
    result: '바꾸기 전에 원본을 백업해 둡니다. [되돌리기]로 원래대로 돌릴 수 있습니다.'
  }
];

const FLOW = [['problem', '문제'], ['auto', '도구가 한 일'], ['judge_t', '제가 판단한 것'], ['result', '남은 것']];
const CK = '<svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M2.5 6.2l2.4 2.4 4.6-5" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>';
const rep = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
// 도구가 하는 일의 그림. .q 가 붙은 조각이 차례로 켜진다(재생하지 않으면 모두 켜진 끝 상태). 글자는 MAP 과 tools.json 에 있는 낱말만
const FIG = {
  localsetup: { ms: 120, html: `<span class="f-steps">${rep(28, () => '<i class="q"></i>')}</span><span class="f-cap">28단계</span>` },
  mig: { ms: 560, html: `<span class="f-mig"><span class="db"><b>MSSQL</b><u>${rep(6, () => '<i></i>')}</u></span><span class="way"><i class="doc"></i></span><span class="db to"><b>MariaDB</b><u>${rep(6, () => '<i class="q"></i>')}</u></span></span><span class="f-cap">약 270만 건</span>` },
  verify: { ms: 800, html: `<span class="f-ver"><span class="hd"><b></b><b>원본</b><b></b><b>이관 결과</b><b></b></span>${['양식', '결재선', '건수'].map(t => `<span class="rw q"><b>${t}</b><i></i><em>=</em><i></i>${CK}</span>`).join('')}</span>` },
  e2e: { ms: 800, html: `<span class="f-e2e"><span class="bar"><i></i><i></i><i></i></span>${['기안', '결재', '완료'].map(t => `<span class="rw q"><b>${t}</b><i></i>${CK}</span>`).join('')}<span class="rw q out"><b>결과서</b><i></i>${CK}</span></span>` },
  seccare: { ms: 800, html: `<span class="f-sec">${[['안전', ''], ['패치', 'fix'], ['안전', ''], ['확인 필요', 'ask']].map(([t, c]) => `<span class="rw q ${c}"><i></i><b>${t}</b></span>`).join('')}</span>` }
};

window.views = window.views || {};
window.views.toolsmap = async function (el, _data, ctx) {
  const T = await ctx.load('tools');
  const named = new Map(T.items.map(x => [x.id, x]));
  const tools = MAP.map(x => ({ ...x, t: named.get(x.id)?.t || x.id }));
  const docs = ctx.visible(T.items).filter(x => x.k === '문서');
  const where = x => x.on.map(i => STAGES[i].t).join(', ');
  const strip = x => `<span class="tg-st" aria-hidden="true">${STAGES.map((s, i) => `<i class="${x.on.includes(i) ? 'on' : ''}${x.judge === i ? ' me' : ''}"></i>`).join('')}</span>`;

  el.innerHTML = `<div class="tmw">
    <h1 class="ph">반복되는 일은 도구에 맡겼습니다</h1>
    <p class="note">도구 다섯 개가 하는 일을 그림으로 그렸습니다. 도구를 누르면 도구가 한 일과 제가 판단한 것이 아래에 열립니다.</p>
    <ul class="tg">${tools.map((x, i) => `<li><button type="button" class="tg-c" data-id="${e(x.id)}" aria-expanded="false" aria-controls="tm-detail">
      <span class="tg-fig" aria-hidden="true">${FIG[x.id].html}</span>
      <span class="tg-tx"><span class="tg-n">0${i + 1}</span><b>${e(x.t)}</b><small>${e(x.short)}</small>
      <span class="tg-w">${strip(x)}<span>${e(where(x))}</span></span></span>
      <span class="sr">쓴 단계: ${e(where(x))}. 제가 판단한 지점: ${e(STAGES[x.judge].t)}</span>
    </button></li>`).join('')}</ul>
    <p class="tm-key cap"><span class="tg-st" aria-hidden="true">${STAGES.map((s, i) => `<i class="${i === 1 ? 'on' : ''}"></i>`).join('')}</span>${STAGES.slice(0, -1).map(s => e(s.t)).join(' → ')}, ${e(STAGES.at(-1).t)} 가운데 도구를 쓴 단계<span class="k-dot" aria-hidden="true"></span>제가 판단한 지점</p>
    <p class="cap">그림은 도구가 일하는 순서를 보여 주는 예시입니다.</p>
    <section class="tm-detail" id="tm-detail" aria-live="polite" tabindex="-1"></section>
    <h2 class="sec">${e(T.docs.title)}</h2><p class="note">${e(T.docs.note)}</p>
    <div class="docs">${[...new Set(docs.map(x => x.g))].map(g => { const xs = docs.filter(x => x.g === g); return `<section><h3><b>${e(g)}</b><small>${xs.length}건</small></h3><ul>${xs.map(x => `<li>${e(x.t)}${x.d ? `<p>${e(x.d)}</p>` : ''}</li>`).join('')}</ul></section>`; }).join('')}</div>
  </div>`;

  const detail = el.querySelector('#tm-detail'), cards = [...el.querySelectorAll('.tg-c')], calm = !!ctx.reduced?.matches;
  const render = x => {
    detail.innerHTML = `<div class="tm-hd"><h2 class="tm-t">${e(x.t)}</h2><p class="cap">쓴 단계 · ${e(where(x))}${x.where ? ` · ${e(x.where)}` : ''}</p></div>
      <ol class="tm-flow">${FLOW.map(([k, lab]) => `<li class="${k === 'judge_t' ? 'me' : ''}"><span class="lab">${e(lab)}</span><p>${e(x[k])}</p>${k === 'auto' && x.scope ? `<p class="scope">${e(x.scope)}</p>` : ''}</li>`).join('')}</ol>
      ${x.more ? `<p class="cap more">월별 실행 기록은 <a href="#/ai">AI와 일하는 방식</a>에 있습니다.</p>` : ''}`;
    if (!calm) { detail.classList.remove('tm-in'); void detail.offsetWidth; detail.classList.add('tm-in'); }
  };
  // 고른 카드 아래로 판의 꼭지가 따라간다
  const notch = () => { const b = el.querySelector('.tg-c[aria-expanded="true"]'); if (!b || !detail.isConnected) return; { const one = matchMedia('(max-width:700px)').matches, ul = el.querySelector('.tg'); if (one) { if (detail.parentElement !== b.parentElement) b.parentElement.appendChild(detail); } else if (detail.previousElementSibling !== ul) ul.after(detail); } const r = b.getBoundingClientRect(), o = detail.getBoundingClientRect(); detail.style.setProperty('--cx', (r.left + r.width / 2 - o.left).toFixed(1) + 'px'); };

  // 그림 재생: 처음 한 바퀴만 한 점씩 차례로. 조각(.q)이 하나씩 켜지고 다 켜지면 다음 그림으로 넘어간다. 누르면 그 그림만 다시 돈다
  let tm = 0, at = 0, alive = true;
  const playFig = (b, done) => {
    const f = FIG[b.dataset.id], qs = [...b.querySelectorAll('.q')], doc = b.querySelector('.doc');
    qs.forEach(q => q.classList.remove('on')); b.classList.add('playing');
    let k = 0;
    const step = () => {
      if (!alive || !b.isConnected) return;
      if (k >= qs.length) { b.classList.remove('playing'); qs.forEach(q => q.classList.add('on')); tm = setTimeout(done, 1600); return; }
      if (doc) doc.animate([{ transform: 'translateX(0)', opacity: 1 }, { transform: 'translateX(var(--way))', opacity: 1 }], { duration: 320, easing: 'cubic-bezier(.2,0,0,1)' });
      const q = qs[k++]; tm = setTimeout(() => { q.classList.add('on'); step(); }, f.ms);
    };
    step();
  };
  const loop = () => { if (!alive || at >= cards.length) return; playFig(cards[at++], loop); };
  const pick = (id, user) => {
    const x = tools.find(t => t.id === id) || tools[0];
    cards.forEach(b => b.setAttribute('aria-expanded', String(b.dataset.id === x.id)));
    render(x); notch();
    if (user) {
      try { if (ctx.base) history.replaceState(null, '', `${ctx.base}/${x.id}`); } catch {}
      if (!calm) { clearTimeout(tm); cards.forEach(b => { b.classList.remove('playing'); b.querySelectorAll('.q').forEach(q => q.classList.add('on')); }); at = cards.length; playFig(cards[tools.indexOf(x)], () => {}); }
    }
  };
  cards.forEach(b => { b.querySelectorAll('.q').forEach(q => q.classList.add('on')); b.addEventListener('click', () => pick(b.dataset.id, true)); });
  el.querySelector('.tg').addEventListener('keydown', ev => {
    const i = cards.indexOf(document.activeElement);
    if (i < 0 || !['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp'].includes(ev.key)) return;
    ev.preventDefault();
    cards[(i + (/Right|Down/.test(ev.key) ? 1 : -1) + cards.length) % cards.length].focus();
  });
  let rt; const onR = () => { clearTimeout(rt); rt = setTimeout(notch, 120); };
  addEventListener('resize', onR);
  pick(tools.some(t => t.id === ctx.sub) ? ctx.sub : 'mig', false); requestAnimationFrame(notch);
  if (!calm) tm = setTimeout(loop, 800);
  ctx.onLeave?.(() => { alive = false; clearTimeout(tm); removeEventListener('resize', onR); detail.innerHTML = ''; });
};
})();
