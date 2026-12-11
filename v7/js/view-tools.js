// 도구 지도: 일에 쓴 도구(에이전트로 만든 도구 2, 이관·검증 도구 2, E2E)가 일의 흐름(구축 → 이관 → 검증 → 오픈 → 운영 → 보안) 어디에 붙는지 한 장으로.
// 도구를 누르면 「문제 → 도구가 한 일 → 제가 판단한 것 → 남은 것」과 실물 캡처, 결과 수치가 열립니다.
// views.js 다음에 불러옵니다(일반 스크립트). 도구 이름은 data/tools.json, 월별 E2E 는 data/timeline.json, SAP 양식 캡처는 data/logs.json 에서 가져옵니다.
// 아래 MAP 의 문장과 수치는 drafts/content.txt 와 도구 저장소 문서에 있는 것만 씁니다(근거: drafts/v7-review/사실검토.md).
(() => {
const e = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const STAGES = [
  { t: '구축', s: '개발 환경' },
  { t: '이관', s: '옛 문서' },
  { t: '검증', s: '같은지 확인' },
  { t: '오픈', s: '11월 30일' },
  { t: '운영', s: '요청 처리' },
  { t: '보안', s: 'PC 점검' }
];

// on: 도구가 붙는 단계(STAGES 순번), judge: 초록 점을 찍을 단계(제가 판단한 지점)
const MAP = [
  {
    id: 'localsetup', on: [0], judge: 0, short: '28단계 · 2시간',
    problem: '그룹웨어 개발 환경 구성은 반복되는 일입니다.',
    auto: '개발 환경 구성을 28단계로 자동 진행합니다.',
    judge_t: 'STS 화면 조작처럼 자동으로 못 하는 단계는 사람이 진행하고, 확인만 도구가 하게 정했습니다.',
    result: '2시간이면 개발 환경 구성이 끝납니다.',
    nums: [['28단계', '자동으로 진행'], ['2시간', '구성이 끝나기까지']],
    media: []
  },
  {
    id: 'mig', on: [1, 4], judge: 1, short: '결재 문서 약 270만 건',
    where: '다인그룹 EP 구축(2026)',
    problem: '옛 그룹웨어(MSSQL)의 결재 문서를 새 그룹웨어로 옮겨야 했습니다.',
    auto: '결재 문서, 개인 서명, 개인문서함 문서를 옮겼습니다. 오픈 뒤에는 증분 이관 기능으로 이어서 옮겼습니다.',
    judge_t: '운영 DB에 쓰는 SQL은 개발 DB에서 시험한 뒤 제가 직접 실행합니다.',
    result: '결재 문서 약 270만 건이 새 그룹웨어로 옮겨졌습니다.',
    nums: [['약 270만 건', '결재 문서'], ['1,362건', '개인 서명'], ['22,564건', '개인문서함 문서'], ['54개 양식', '자동 참조·합의 설정, 364명분']],
    media: []
  },
  {
    id: 'verify', on: [2], judge: 2, short: '양식 · 결재선 · 건수',
    where: '다인그룹 EP 구축(2026)',
    problem: '옮긴 문서가 원본과 같은지 확인해야 했습니다.',
    auto: '원본과 이관 결과를 양식, 결재선, 건수로 비교합니다. 결과 화면은 5초마다 새로 고칩니다.',
    judge_t: '「실패」와 「확인 필요」로 나뉜 건은 제가 봅니다.',
    result: '양식별 비교 결과가 한 화면에 남습니다.',
    nums: [],
    media: []
  },
  {
    id: 'e2e', on: [2, 3, 4], judge: 3, short: '2026년 8~12월 508회',
    where: '다인그룹 EP 구축(2026)',
    problem: '수정할 때마다 기안부터 완료까지 화면이 제대로 도는지 확인해야 했습니다.',
    auto: '에이전트가 실제 사용자처럼 화면을 조작해 기안부터 완료까지 확인하고 결과서를 남깁니다.',
    judge_t: '결과서는 제가 봅니다. 결과서를 보고 다음 수정을 정합니다.',
    result: '2026년 8~12월에 결과서 508건이 남았습니다.',
    nums: [['508회', 'E2E 실행 결과서'], ['8,295', '확인한 항목'], ['100', '테스트한 화면·기능 묶음']],
    runs: true,
    media: [
      { log: 'sap-form', w: 0, h: 0, cap: '' },
    ],
    after: '같은 실행의 결과서는 41초가 걸렸습니다. 실패한 항목은 화면 스크립트 오류를 E2E가 잡아낸 것입니다.'
  },
  {
    id: 'seccare', on: [5], judge: 5, short: 'KISA 보안공지 기준',
    problem: 'KISA 보안공지에 나온 취약한 버전이 PC에 남아 있는지 확인해야 했습니다.',
    auto: 'KISA 보안공지를 기준으로 PC의 취약한 버전을 찾아 일괄 패치합니다.',
    judge_t: '기준을 확인하지 못한 항목은 「안전」이 아니라 「확인 필요」로 두게 정했습니다.',
    result: '바꾸기 전에 원본을 백업해 둡니다. [되돌리기]로 원래대로 돌릴 수 있습니다.',
    nums: [],
    media: []
  }
];

const FLOW = [['problem', '문제'], ['auto', '도구가 한 일'], ['judge_t', '제가 판단한 것'], ['result', '남은 것']];

const fig = m => `<figure class="tm-fig"><a href="${e(m.src)}" target="_blank" rel="noopener" aria-label="${e(m.cap)} 원본 크기로 보기"><img src="${e(m.src)}" alt="${e(m.cap)}"${m.w ? ` width="${m.w}" height="${m.h}"` : ''} loading="lazy" decoding="async"></a><figcaption>${e(m.cap)}</figcaption></figure>`;

window.views = window.views || {};
window.views.toolsmap = async function (el, _data, ctx) {
  const [T, L, TL] = await Promise.all([
    ctx.load('tools').catch(() => ({ items: [] })),
    ctx.load('logs').catch(() => ({ items: [] })),
    ctx.load('timeline').catch(() => ({}))
  ]);
  const named = new Map((T.items || []).map(x => [x.id, x]));
  const sap = (L.items || []).find(x => x.id === 'sap-form');
  const sapFig = sap && sap.evidence && sap.evidence.find(x => x.type === 'img');
  const tools = MAP.map(x => ({ ...x, t: named.get(x.id)?.t || x.id, media: x.media.map(m => m.log ? (sapFig ? { src: sapFig.src, cap: sapFig.cap + '. ' + x.after } : null) : m).filter(Boolean) }));
  const runs = TL.runs;

  const track = x => STAGES.map((s, i) => {
    const on = x.on.includes(i);
    const l = on && x.on.includes(i - 1), r = on && x.on.includes(i + 1);
    return `<span class="c${on ? ' on' : ''}${l ? ' l' : ''}${r ? ' r' : ''}">${on ? '<i></i>' : ''}${x.judge === i ? '<b class="dot"></b>' : ''}</span>`;
  }).join('');
  const where = x => x.on.map(i => STAGES[i].t).join(', ');

  el.innerHTML = `<p class="docno">${e(ctx.m?.group ? ctx.m.group + ' · ' + ctx.m.name : ctx.m?.name || '도구 지도')}</p>
    <h1>반복되는 일은 도구에 맡겼습니다</h1>
    <p class="lead">구축부터 보안까지, 어느 단계에 어떤 도구를 붙였는지 한 장에 그렸습니다. 도구를 누르면 실제 화면과 결과가 열립니다.</p>
    <div class="tm-map">
      <div class="tm-head" aria-hidden="true"><span class="tm-k">도구</span>${STAGES.map(s => `<span class="c"><b>${e(s.t)}</b><small>${e(s.s)}</small></span>`).join('')}</div>
      <ul class="tm-rows">${tools.map(x => `<li><button type="button" class="tm-row" data-id="${e(x.id)}" aria-expanded="false" aria-controls="tm-detail">
        <span class="tm-k"><b>${e(x.t)}</b><small>${e(x.short)}</small></span>
        <span class="tm-track" aria-hidden="true">${track(x)}</span>
        <span class="sr">붙는 단계: ${e(where(x))}. 제가 판단한 지점: ${e(STAGES[x.judge].t)}</span>
      </button></li>`).join('')}</ul>
      <p class="tm-key cap"><span class="k-bar" aria-hidden="true"></span>도구가 붙는 단계<span class="k-dot" aria-hidden="true"></span>제가 판단한 지점</p>
    </div>
    <section class="tm-detail" id="tm-detail" aria-live="polite" tabindex="-1"></section>`;

  const detail = el.querySelector('#tm-detail');
  const runsHtml = () => {
    if (!runs || !runs.months) return '';
    const max = Math.max(...runs.months.map(m => m.n));
    return `<h3 class="tm-h3">월별 실행 · 2026년 8~12월 합계 ${e(runs.total)}회</h3>
      <div class="tm-runs" role="img" aria-label="월별 실행 비율. 11월이 가장 많음. 합계 ${e(runs.total)}회">${runs.months.map(m => `<div class="bar${m.n === max ? ' max' : ''}"><span>${e(m.m)}</span><i style="--w:${(m.n / max).toFixed(4)}"></i><b></b></div>`).join('')}</div>
      <p class="cap">막대 길이는 월별 실행 비율입니다. 11월 30일 오픈 직전에 가장 많이 돌렸습니다.</p>`;
  };
  const render = x => {
    detail.innerHTML = `<p class="docno">붙는 단계 · ${e(where(x))}${x.where ? ` · ${e(x.where)}` : ''}</p>
      <h2 class="tm-t">${e(x.t)}</h2>
      <ol class="tm-flow">${FLOW.map(([k, lab]) => `<li class="${k === 'judge_t' ? 'me' : ''}"><span class="lab">${e(lab)}</span><p>${e(x[k])}</p></li>`).join('')}</ol>
      ${x.nums.length ? `<dl class="tm-nums">${x.nums.map(([n, d]) => `<div><dt>${e(d)}</dt><dd>${e(n)}</dd></div>`).join('')}</dl>` : ''}
      ${x.runs ? runsHtml() : ''}
      ${x.media.length ? `<h3 class="tm-h3">실제 화면</h3>${x.media.map(fig).join('')}` : '<p class="cap tm-none">실제 화면은 정리하고 있습니다.</p>'}`;
    if (!ctx.reduced?.matches) { detail.classList.remove('tm-in'); void detail.offsetWidth; detail.classList.add('tm-in'); }
  };

  const rows = [...el.querySelectorAll('.tm-row')];
  const pick = (id, user) => {
    const x = tools.find(t => t.id === id) || tools[0];
    rows.forEach(b => b.setAttribute('aria-expanded', String(b.dataset.id === x.id)));
    render(x);
    asideSync(x.id);
    if (user) {
      try { if (ctx.base) history.replaceState(null, '', `${ctx.base}/${x.id}`); } catch {}
      const top = detail.getBoundingClientRect().top;
      if (top > innerHeight * .6) detail.scrollIntoView({ behavior: ctx.reduced?.matches ? 'auto' : 'smooth', block: 'start' });
    }
  };
  rows.forEach(b => b.addEventListener('click', () => pick(b.dataset.id, true)));
  el.querySelector('.tm-rows').addEventListener('keydown', ev => {
    const i = rows.indexOf(document.activeElement);
    if (i < 0 || !['ArrowDown', 'ArrowUp'].includes(ev.key)) return;
    ev.preventDefault();
    rows[(i + (ev.key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length].focus();
  });

  ctx.setAside(`<div class="box"><h3>도구 ${tools.length}</h3><ul class="tm-side">${tools.map(x => `<li><button type="button" data-go="${e(x.id)}">${e(x.t)}<small>${e(where(x))}</small></button></li>`).join('')}</ul></div>
    <div class="box"><h3>읽는 법</h3><p class="cap">검은 선은 도구가 붙는 단계입니다. 초록 점은 도구 결과를 보고 제가 판단한 지점입니다.</p></div>`);
  const side = [...document.querySelectorAll('.tm-side [data-go]')];
  side.forEach(b => b.addEventListener('click', () => pick(b.dataset.go, true)));
  function asideSync(id) { side.forEach(b => b.toggleAttribute('aria-current', b.dataset.go === id)); }

  pick(tools.some(t => t.id === ctx.sub) ? ctx.sub : 'e2e', false);
  ctx.onLeave?.(() => { detail.innerHTML = ''; });
};
})();
