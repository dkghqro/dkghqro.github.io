// 업무 도구: 일에 쓴 도구 다섯(에이전트로 만든 도구 2, 이관·검증 도구 2, E2E)을 전시물 다섯 점처럼 늘어놓는다.
// 도구마다 「이 도구가 하는 일」을 작은 움직이는 그림으로 보여 주고, 쓴 단계(구축 → 이관 → 검증 → 오픈 → 안정화 → 보안)를 띠로 찍는다.
// 도구를 누르면 「문제 → 도구가 한 일 → 제가 판단한 것 → 남은 것」이 아래 판에 열립니다. 그 아래에는 작성한 문서를 분류별로 한 줄씩.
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
    id: 'localsetup', on: [0], judge: 0, short: '개발 환경 구성 자동 진행',
    problem: '그룹웨어 개발 환경 구성은 반복되는 일입니다.',
    auto: '이 일을 28단계로 나눠 자동으로 진행합니다.',
    judge_t: 'STS(개발 도구) 화면 조작처럼 자동으로 못 하는 단계는 사람이 하고, 도구는 확인만 하게 했습니다.',
    result: '개발 환경 구성이 2시간이면 끝납니다.'
  },
  {
    id: 'mig', on: [1, 4], judge: 1, short: '결재 문서 · 개인 서명 · 개인문서함',
    where: '다인그룹 EP 구축, 2026',
    problem: '옛 그룹웨어(MSSQL)의 결재 문서를 새 그룹웨어로 옮겨야 했습니다.',
    auto: '결재 문서를 옮기고, 오픈 뒤에는 새로 생기거나 바뀐 문서만 이어서 옮겼습니다(증분 이관).',
    judge_t: '운영 DB의 데이터를 바꾸는 SQL은 개발 DB에서 시험한 뒤 제가 직접 실행하기로 했습니다.',
    result: '결재 문서 약 270만 건을 새 그룹웨어로 옮겼습니다.',
    scope: '함께 옮긴 것: 개인 서명 1,362건, 개인문서함 문서 22,564건, 자동 참조·합의 설정 54개 양식(364명분)'
  },
  {
    id: 'verify', on: [2], judge: 2, short: '양식 · 결재선 · 건수',
    where: '다인그룹 EP 구축, 2026',
    problem: '옮긴 문서가 원본과 같은지 확인해야 했습니다.',
    auto: '원본과 이관 결과를 양식, 결재선, 건수로 비교해 정상, 확인 필요, 실패로 표시합니다.',
    judge_t: '「실패」나 「확인 필요」로 나온 건은 제가 직접 보기로 했습니다.',
    result: '양식별 비교 결과가 한 화면에 남습니다.'
  },
  {
    id: 'e2e', on: [2, 3, 4], judge: 3, short: '기안부터 완료까지 화면 확인',
    where: '다인그룹 EP 구축, 2026',
    more: true
  },
  {
    id: 'seccare', on: [5], judge: 5, short: 'KISA 보안공지 기준',
    problem: 'KISA(한국인터넷진흥원) 보안공지를 기준으로, PC에 취약점이 될 수 있는 것이 남아 있는지 확인해야 했습니다.',
    auto: 'PC에서 취약점이 될 수 있는 것(Windows 업데이트 포함)을 찾아 한꺼번에 업데이트합니다.',
    judge_t: '기준을 확인하지 못한 항목은 「안전」이 아니라 「확인 필요」로 표시하게 했습니다.'
  }
];

const FLOW = [['problem', '문제'], ['auto', '도구에 맡긴 일'], ['judge_t', '제가 정한 것'], ['result', '결과']];
// 도구가 하는 일의 그림. 오브제와 같은 등각 블록(윗면 흰색, 옆면 회색 두 단, 켜지면 검정). .q 가 붙은 조각이 차례로 켜진다(재생하지 않으면 모두 켜진 끝 상태).
// 그림 아래 글자는 MAP 과 tools.json 에 있는 낱말만
const ISO = (ox, oy) => {
  const P = (x, y, z = 0) => [(ox + (x - y) * .866).toFixed(1), (oy + (x + y) * .5 - z).toFixed(1)].join(',');
  const quad = (c, ...ps) => `<polygon class="${c}" points="${ps.join(' ')}"/>`;
  // 상자: 윗면(t), 왼쪽 옆면(l), 오른쪽 옆면(r)
  const cub = (x, y, z, w, d, h) => quad('l', P(x, y + d, z + h), P(x + w, y + d, z + h), P(x + w, y + d, z), P(x, y + d, z))
    + quad('r', P(x + w, y, z + h), P(x + w, y + d, z + h), P(x + w, y + d, z), P(x + w, y, z))
    + quad('t', P(x, y, z + h), P(x + w, y, z + h), P(x + w, y + d, z + h), P(x, y + d, z + h));
  // 윗면에 놓는 얇은 줄(문서의 글줄)
  const bar = (c, x, y, z, w, d) => quad(c, P(x, y, z), P(x + w, y, z), P(x + w, y + d, z), P(x, y + d, z));
  // 원통의 한 층
  const disk = (x, y, z, r, h) => { const [cx, cy] = P(x, y, z).split(',').map(Number), rx = r * 1.2247, ry = r * .7071;
    return `<path class="l" d="M${cx - rx},${cy - h}V${cy}A${rx},${ry} 0 0 0 ${cx + rx},${cy}V${cy - h}Z"/><ellipse class="t" cx="${cx}" cy="${cy - h}" rx="${rx}" ry="${ry}"/>`; };
  return { P, cub, bar, disk, quad };
};
const svg = (h, body) => `<svg class="fx" viewBox="30 2 180 ${h}" aria-hidden="true">${body}</svg>`;
const g = (c, body) => `<g class="${c}">${body}</g>`;
const FIG = {
  // 28단계: 타일 스물여덟 장이 한 장씩 켜진다
  localsetup: { ms: 120, html: (() => { const o = ISO(99, 12); let b = '';
    for (let y = 0; y < 4; y++) for (let x = 0; x < 7; x++) b += g('q ink', o.cub(x * 16, y * 16, 0, 12, 12, 4));
    return svg(108, b) + '<span class="f-cap">환경 구성 28단계</span>'; })() },
  // 이관: 왼쪽 통(옛 DB)에서 오른쪽 통(새 DB)으로 문서가 건너가고 오른쪽 통이 층층이 찬다
  mig: { ms: 560, html: (() => { const o = ISO(120, 46); let b = '';
    for (let k = 0; k < 3; k++) b += g('src', o.disk(0, 60, k * 13, 17, 12));
    b += '<path class="way" d="M94,68H142m-6,-5l6,5l-6,5"/>' + `<g class="doc">${ISO(92, 60).cub(0, 0, 0, 10, 10, 3)}</g>`;
    for (let k = 0; k < 3; k++) b += g('q ink', o.disk(60, 0, k * 13, 17, 12));
    return svg(108, b) + '<span class="f-cap"><em>MSSQL → MariaDB</em> <em>약 270만 건</em></span>'; })() },
  // 검증: 원본과 이관 결과 두 장을 줄마다 맞대어 본다
  verify: { ms: 800, html: (() => { const o = ISO(120, 22); let b = '';
    const A = [-4, 40], B = [40, -4];
    b += o.cub(A[0], A[1], 0, 44, 56, 3) + o.cub(B[0], B[1], 0, 44, 56, 3);
    for (let k = 0; k < 3; k++) { const y = 10 + k * 15, [x1, y1] = o.P(A[0] + 38, A[1] + y + 2, 3).split(','), [x2] = o.P(B[0] + 6, B[1] + y + 2, 3).split(',');
      b += g('q ln', o.bar('m', A[0] + 6, A[1] + y, 3, 32, 4) + o.bar('m', B[0] + 6, B[1] + y, 3, 32, 4) + `<path class="eq" d="M${+x1 + 4},${y1}H${+x2 - 4}"/>`); }
    return svg(108, b) + '<span class="f-cap"><em>원본과 이관 결과 비교</em> <em>양식, 결재선, 건수</em></span>'; })() },
  // E2E: 화면 위에서 기안, 결재, 완료를 차례로 지나고 결과서가 남는다
  e2e: { ms: 800, html: (() => { const o = ISO(92, 26); let b = o.cub(0, 0, 0, 96, 60, 4);
    const [ax, ay] = o.P(16, 30, 4).split(','), [bx, by] = o.P(80, 30, 4).split(',');
    b += `<path class="way" d="M${ax},${ay}L${bx},${by}"/>`;
    for (let k = 0; k < 3; k++) { const [cx, cy] = o.P(16 + k * 32, 30, 4).split(','); b += `<g class="q nd"><ellipse cx="${cx}" cy="${cy}" rx="8.6" ry="5"/></g>`; }
    b += g('q ln', o.cub(108, 8, 0, 28, 40, 3) + o.bar('m', 113, 16, 3, 18, 4) + o.bar('m', 113, 26, 3, 18, 4) + o.bar('m', 113, 36, 3, 12, 4));
    return svg(108, b) + '<span class="f-cap"><em>기안 → 결재 → 완료</em> <em>끝나면 결과서를 남깁니다</em></span>'; })() },
  // 보안 점검: 네 항목 가운데 취약한 것은 업데이트(검정), 기준을 확인하지 못한 것은 「확인 필요」(점선)
  seccare: { ms: 800, html: (() => { const o = ISO(62, 28); let b = '';
    ['ok', 'ink', 'ok', 'ask'].forEach((c, k) => { b += g('q ' + c, o.cub(k * 36, 0, 0, 24, 24, 24)); });
    return svg(108, b) + '<span class="f-key"><em><i class="ok"></i>안전</em><em><i class="ink"></i>업데이트</em><em><i class="ask"></i>확인 필요</em></span>'; })() }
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
    <p class="note">업무에 사용한 도구 다섯 가지입니다. 카드를 누르면 무엇을 맡겼고 제가 무엇을 정했는지 나옵니다.</p>
    <p class="tm-key cap"><span class="tg-st" aria-hidden="true">${STAGES.map((s, i) => `<i class="${i === 1 ? 'on' : ''}"></i>`).join('')}</span>카드의 띠는 프로젝트 단계 다섯 칸(${STAGES.slice(0, -1).map(s => e(s.t)).join(', ')})과 ${e(STAGES.at(-1).t)} 한 칸입니다. 색칠한 칸은 그 도구를 사용한 곳이고, 그중 초록 칸은 「제가 정한 것」이 있는 곳입니다.</p>
    <ul class="tg">${tools.map((x, i) => `<li><button type="button" class="tg-c" data-id="${e(x.id)}" aria-expanded="false" aria-controls="tm-detail">
      <span class="tg-fig" aria-hidden="true">${FIG[x.id].html}</span>
      <span class="tg-tx"><span class="tg-n">0${i + 1}</span><b>${e(x.t)}</b><small>${e(x.short)}</small>
      <span class="tg-w">${strip(x)}<span>${e(where(x))}</span></span></span>
      <span class="sr">사용한 곳: ${e(where(x))}. 제가 정한 것이 있는 곳: ${e(STAGES[x.judge].t)}</span>
    </button></li>`).join('')}</ul>
    <p class="cap">카드의 움직이는 그림은 도구가 일하는 순서를 보여 주는 예시입니다.</p>
    <section class="tm-detail" id="tm-detail" aria-live="polite" tabindex="-1"></section>
    <h2 class="sec">${e(T.docs.title)}</h2><p class="note">${e(T.docs.note)}</p>
    <div class="docs">${[...new Set(docs.map(x => x.g))].map(g => { const xs = docs.filter(x => x.g === g); return `<section><h3>${e(g)}</h3><ul>${xs.map(x => `<li>${e(x.t)}${x.d ? `<p>${e(x.d)}</p>` : ''}</li>`).join('')}</ul></section>`; }).join('')}</div>
  </div>`;

  const detail = el.querySelector('#tm-detail'), cards = [...el.querySelectorAll('.tg-c')], calm = !!ctx.reduced?.matches;
  const render = x => {
    detail.innerHTML = `<div class="tm-hd"><h2 class="tm-t">${e(x.t)}</h2><p class="cap">${x.on[0] === STAGES.length - 1 ? '사용한 곳' : '사용한 단계'}: ${e(where(x))}${x.where ? ` (${e(x.where)})` : ''}</p></div>
      ${x.more ? `<p class="tm-one">수정할 때마다 화면에서 기안부터 완료까지 확인하는 자동 테스트입니다. E2E가 실행되는 순서와 결과서는 <a href="#/ai">AI와 일하는 방식</a>에 있습니다. 결과서는 제가 보고 다음 수정을 정합니다.</p>` : `<ol class="tm-flow">${FLOW.filter(([k]) => x[k]).map(([k, lab]) => `<li class="${k === 'judge_t' ? 'me' : ''}"><span class="lab">${e(lab)}</span><p>${e(x[k])}</p>${k === 'auto' && x.scope ? `<p class="scope">${e(x.scope)}</p>` : ''}</li>`).join('')}</ol>`}`;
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
