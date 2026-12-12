// 업무 도구: 일에 쓴 도구(에이전트로 만든 도구 2, 이관·검증 도구 2, E2E)가 일의 흐름(구축 → 이관 → 검증 → 오픈 → 운영 → 보안) 어디에 붙는지 한 장으로.
// 도구를 누르면 「문제 → 도구가 한 일 → 제가 판단한 것 → 남은 것」이 열립니다. 아래에는 작성한 문서 목록.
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

window.views = window.views || {};
window.views.toolsmap = async function (el, _data, ctx) {
  const T = await ctx.load('tools');
  const named = new Map(T.items.map(x => [x.id, x]));
  const tools = MAP.map(x => ({ ...x, t: named.get(x.id)?.t || x.id }));
  const docs = ctx.visible(T.items).filter(x => x.k === '문서');

  const track = x => STAGES.map((s, i) => {
    const on = x.on.includes(i);
    const l = on && x.on.includes(i - 1), r = on && x.on.includes(i + 1);
    return `<span class="c${on ? ' on' : ''}${l ? ' l' : ''}${r ? ' r' : ''}">${on ? '<i></i>' : ''}${x.judge === i ? '<b class="dot"></b>' : ''}</span>`;
  }).join('');
  const where = x => x.on.map(i => STAGES[i].t).join(', ');

  el.innerHTML = `<div class="tmw">
    <h1 class="ph">반복되는 일은 도구에 맡겼습니다</h1>
    <p class="note">구축부터 보안까지, 어느 단계에 어떤 도구를 썼는지 한 장에 그렸습니다. 도구에 맡길 일과 직접 판단할 일은 제가 정합니다.</p>
    <div class="tm-map">
      <div class="tm-head" aria-hidden="true"><span class="tm-k">도구</span>${STAGES.map((s, i) => `<span class="c" data-i="${i}"><b>${e(s.t)}</b></span>`).join('')}</div>
      <ul class="tm-rows">${tools.map(x => `<li><button type="button" class="tm-row" data-id="${e(x.id)}" aria-expanded="false" aria-controls="tm-detail">
        <span class="tm-k"><b>${e(x.t)}</b><small>${e(x.short)}</small></span>
        <span class="tm-track" aria-hidden="true">${track(x)}</span>
        <span class="sr">쓴 단계: ${e(where(x))}. 제가 판단한 지점: ${e(STAGES[x.judge].t)}</span>
      </button></li>`).join('')}</ul>
      <p class="tm-key cap"><span class="k-bar" aria-hidden="true"></span>도구를 쓴 단계<span class="k-dot" aria-hidden="true"></span>제가 판단한 지점</p>
    </div>
    <section class="tm-detail" id="tm-detail" aria-live="polite" tabindex="-1"></section>
    <h2 class="sec">${e(T.docs.title)}</h2><p class="note">${e(T.docs.note)}</p>
    <ul class="files">${docs.map(x => `<li><b>${e(x.t)}</b><p>${e(x.d)}</p></li>`).join('')}</ul>
  </div>`;

  const detail = el.querySelector('#tm-detail');
  const render = x => {
    detail.innerHTML = `<p class="cap">쓴 단계 · ${e(where(x))}${x.where ? ` · ${e(x.where)}` : ''}</p>
      <h2 class="tm-t">${e(x.t)}</h2>
      <ol class="tm-flow">${FLOW.map(([k, lab]) => `<li class="${k === 'judge_t' ? 'me' : ''}"><span class="lab">${e(lab)}</span><p>${e(x[k])}</p>${k === 'auto' && x.scope ? `<p class="scope">${e(x.scope)}</p>` : ''}</li>`).join('')}</ol>
      ${x.more ? `<p class="cap">월별 실행 기록은 <a href="#/ai">AI와 일하는 방식</a>에 있습니다.</p>` : ''}`;
    if (!ctx.reduced?.matches) { detail.classList.remove('tm-in'); void detail.offsetWidth; detail.classList.add('tm-in'); }
  };

  const rows = [...el.querySelectorAll('.tm-row')];
  const pick = (id, user) => {
    const x = tools.find(t => t.id === id) || tools[0];
    rows.forEach(b => b.setAttribute('aria-expanded', String(b.dataset.id === x.id)));
    render(x);
    if (user) {
      try { if (ctx.base) history.replaceState(null, '', `${ctx.base}/${x.id}`); } catch {}
    }
  };
  rows.forEach(b => b.addEventListener('click', () => pick(b.dataset.id, true)));
  // 마우스를 올렸을 때의 반응: 도구 줄에 올리면 그 도구를 쓴 단계 이름이 짙어지고 다른 줄은 물러난다. 단계 이름에 올리면 그 단계에 붙는 도구만 남는다
  const map = el.querySelector('.tm-map'), heads = [...el.querySelectorAll('.tm-head .c')];
  const light = on => { map.classList.toggle('focus', !!on); heads.forEach((h, i) => h.classList.toggle('hl', !!on && on.stages.includes(i))); rows.forEach((b, i) => b.classList.toggle('lit', !!on && on.rows.includes(i))); };
  const mark = () => { const x = tools.find(t => t.id === el.querySelector('.tm-row[aria-expanded="true"]')?.dataset.id); heads.forEach((h, i) => h.classList.toggle('sel', !!x && x.on.includes(i))); };
  rows.forEach((b, i) => { const on = { stages: tools[i].on, rows: [i] }; b.addEventListener('mouseenter', () => light(on)); b.addEventListener('focus', () => light(on)); b.addEventListener('mouseleave', () => light()); b.addEventListener('blur', () => light()); b.addEventListener('click', mark); });
  heads.forEach((h, i) => { const on = { stages: [i], rows: tools.map((t, j) => t.on.includes(i) ? j : -1).filter(j => j >= 0) }; h.addEventListener('mouseenter', () => light(on)); h.addEventListener('mouseleave', () => light()); });
  el.querySelector('.tm-rows').addEventListener('keydown', ev => {
    const i = rows.indexOf(document.activeElement);
    if (i < 0 || !['ArrowDown', 'ArrowUp'].includes(ev.key)) return;
    ev.preventDefault();
    rows[(i + (ev.key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length].focus();
  });

  pick(tools.some(t => t.id === ctx.sub) ? ctx.sub : 'mig', false); mark();
  ctx.onLeave?.(() => { detail.innerHTML = ''; });
};
})();
