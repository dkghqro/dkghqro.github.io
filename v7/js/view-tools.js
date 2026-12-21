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
  { t: '보안', s: 'PC 점검·패치' }
];

// on: 도구를 쓴 단계(STAGES 순번), judge: 초록 점을 찍을 단계(제가 판단한 지점)
const MAP = [
  {
    id: 'localsetup', tech: 'PowerShell',
    how: ['프로젝트를 고르면 접속정보 문서와 개발 서버에서 JDK, Tomcat, Redis 버전을 확인합니다.', '그 버전에 맞춰 개발 도구를 설치하고 소스를 받습니다. 설정 파일은 PC에 맞게 고칩니다.', '단계마다 실행한 뒤 결과를 확인하고, 실패하면 그 단계에서 멈춥니다.', '다시 실행하면 이미 설치된 것은 건너뛰고, 멈춘 단계부터 이어서 할 수 있습니다.'],
    on: [0], judge: 0, short: '개발 환경 구성 자동 진행',
    auto: '그룹웨어 개발 환경 구성을 28단계로 나눠 자동으로 진행합니다.',
    made: '무엇을 만들지부터 생각해, 에이전트로 만들었습니다.',
    judge_t: '자동으로 못 하는 단계는 사람이 하고, 도구는 확인만 하게 했습니다.'
  },
  {
    id: 'mig', tech: 'C#, .NET Framework',
    how: ['증분 이관은 옛 그룹웨어에서 지난번 실행 뒤에 결재가 끝난 문서를 찾습니다.', '옛 문서 번호와 새 문서 번호를 짝지은 표가 있습니다. 찾은 문서 가운데 이 표에 없는 것만 추가합니다.', '표에서 아직 옮기지 않은 문서만 첨부 파일까지 옮기고, 문서마다 성공인지 실패인지 기록합니다.', '옮긴 문서는 표에 남아 있어, 여러 번 실행해도 같은 문서가 두 번 들어가지 않습니다.'],
    on: [1, 4], judge: 1, short: '결재 문서 · 개인 서명 · 개인문서함',
    where: '다인그룹 EP 구축, 2026',
    auto: '옛 그룹웨어(MSSQL)의 결재 문서를 새 그룹웨어로 옮깁니다.',
    made: '증분 이관 기능을 만들었습니다. 지난번 이관 뒤에 결재가 끝난 문서만 옮기는 기능입니다. 개인 서명·개인문서함 이관은 에이전트로 만들었습니다.',
    judge_t: '운영 DB의 데이터를 바꾸는 SQL은 개발 DB에서 시험한 뒤 제가 직접 실행하기로 했습니다.'
  },
  {
    id: 'verify', tech: 'Python',
    how: ['원본 DB와 새 DB를 조회만 합니다. 데이터는 바꾸지 않습니다.', '이관할 때 남긴 옛 문서 번호와 새 문서 번호로 원본 문서와 옮긴 문서를 짝짓습니다.', '전체 건수를 비교합니다. 일부 문서는 골라서 본문, 첨부, 결재선, 회람을 항목별로 비교합니다.', '원본에 있던 것이 빠졌으면 「실패」, 값이 다르면 「확인 필요」로 표시합니다.'],
    on: [2], judge: 2, short: '본문 · 첨부 · 결재선 · 건수',
    where: '다인그룹 EP 구축, 2026',
    auto: '원본과 이관 결과를 비교해 정상, 확인 필요, 실패로 표시합니다.',
    made: '옮긴 문서가 원본과 같은지 확인하려고 만들었습니다.',
    judge_t: '「실패」나 「확인 필요」로 나온 건은 제가 직접 보기로 했습니다.'
  },
  {
    id: 'e2e', tech: 'Python, Playwright',
    how: ['실제 브라우저 창에서 로그인하고, 사람이 하듯 메뉴를 눌러 확인할 화면으로 이동합니다.', '화면에 있어야 할 글자와 요소가 있는지, 화면 스크립트 오류나 경고창이 없는지 확인해 통과와 실패를 가립니다.', '실행할 때마다 화면 캡처와 결과 파일을 남깁니다.'],
    on: [2, 3, 4], judge: 3, short: '기안부터 완료까지 화면 확인',
    where: '다인그룹 EP 구축, 2026',
    more: true
  },
  {
    id: 'seccare', tech: 'C#, WPF',
    how: ['KISA 보안공지 하나마다 기준 파일을 하나씩 만들어 둡니다. 제품별로 취약점이 고쳐진 버전을 적은 파일입니다.', '새 공지의 기준 파일은 에이전트가 초안을 만듭니다. 사람이 검토해 승인한 것만 배포합니다.', 'PC에 설치된 프로그램 목록과 파일 버전을 읽어 점검할 제품을 찾습니다.', '설치된 버전을 고쳐진 버전과 비교해 취약한지 판정합니다.', '점검할 때마다 KISA 보안공지 목록을 다시 읽습니다. 기준 파일을 아직 만들지 않은 공지가 있으면, 그 공지의 제품은 「안전」으로 나와도 「확인 필요」로 바꿉니다.', '취약한 제품은 한꺼번에 업데이트하고 다시 판정합니다.'],
    on: [5], judge: 5, short: 'KISA 보안공지 기준',
    auto: 'KISA(한국인터넷진흥원) 보안공지를 기준으로 PC에서 취약한 버전을 찾아 한꺼번에 업데이트합니다.',
    made: '무엇을 만들지부터 생각해, 에이전트로 만들었습니다.',
    judge_t: '기준을 확인하지 못한 항목은 「안전」이 아니라 「확인 필요」로 표시하게 했습니다.'
  }
];

const FLOW = [['auto', '하는 일'], ['made', '제가 만든 것'], ['judge_t', '제가 정한 것']];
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
    return svg(108, b) + '<span class="f-cap"><em>원본과 이관 결과 비교</em> <em>본문, 첨부, 결재선, 건수</em></span>'; })() },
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
    { const s = ISO(172, 8), [kx, ky] = s.P(16, 22, 2).split(',').map(Number); b += g('std', s.cub(0, 0, 0, 22, 28, 2) + s.bar('m', 4, 5, 2, 14, 3) + s.bar('m', 4, 11, 2, 14, 3) + s.bar('m', 4, 17, 2, 9, 3) + `<path class="ck" d="M${kx - 4},${ky}l3,3l6,-6"/>`); }
    return svg(108, b) + '<span class="f-key"><em><i class="ok"></i>안전</em><em><i class="ink"></i>업데이트</em><em><i class="ask"></i>확인 필요</em></span>'; })() }
};

// 작성한 문서: 분류마다 문서 수만큼 쌓인 종이. 문서 이름을 가리키면 그 장이 켜진다
const pile = n => { const o = ISO(120 - ((n - 1) * 10 - 12) * .433, 30 + n * 2.5); let b = '';
  for (let k = 0; k < n; k++) { const x = (n - 1 - k) * 10, z = k * 5; b += g('q sh', o.cub(x, 0, z, 40, 52, 2) + (k === n - 1 ? o.bar('m', x + 6, 9, z + 2, 28, 4) + o.bar('m', x + 6, 21, z + 2, 28, 4) + o.bar('m', x + 6, 33, z + 2, 18, 4) : '')); }
  return svg(108, b); };
// 상세 판의 그림은 동작 원리 단계를 따라 바뀐다. k 가 null 이면 다 켜진 끝 모습
const LIT = { localsetup: [4, 18, 22, 28], mig: [0, 0, 2, 3], verify: [0, 3, 3, 3], e2e: [1, 3, 4], seccare: [0, 0, 0, 3, 4, 4] };
const HALT = { localsetup: [2, 22], verify: [3, 2] }, FIXED = { seccare: [5, 1] };
const stage = (fig, id, k) => {
  if (!fig) return;
  const qs = [...fig.querySelectorAll('.q')], n = k == null ? qs.length : LIT[id][k];
  if (k == null) delete fig.dataset.s; else fig.dataset.s = k;
  qs.forEach((q, i) => { q.classList.toggle('on', i < n);
    q.classList.toggle('halt', !!HALT[id] && HALT[id][0] === k && HALT[id][1] === i);
    q.classList.toggle('fixed', !!FIXED[id] && FIXED[id][0] === k && FIXED[id][1] === i); });
};

window.views = window.views || {};
window.views.toolsmap = async function (el, _data, ctx) {
  const T = await ctx.load('tools');
  const named = new Map(T.items.map(x => [x.id, x]));
  const tools = MAP.map(x => ({ ...x, t: named.get(x.id)?.t || x.id }));
  const docs = ctx.visible(T.items).filter(x => x.k === '문서');
  const where = x => x.on.map(i => STAGES[i].t).join(', ');
  const groups = [...new Set(docs.map(x => x.g))].map(gn => { const xs = docs.filter(x => x.g === gn); return [gn, xs, xs.reduce((t, x) => t + (x.n || 1), 0)]; }), total = groups.reduce((t, x) => t + x[2], 0);

  // 상세 판의 알맹이. 넓은 화면은 고른 카드 하나만, 좁은 화면(700 이하)은 카드마다 처음부터 펼쳐 둔다
  const body = x => `${x.more ? `<p class="tm-one">수정할 때마다 화면에서 기안부터 완료까지 확인하는 자동 테스트입니다. 이 테스트는 제가 만들었습니다. 실행 순서와 결과서는 <a href="#/ai">AI와 일하는 방식</a>에 있습니다.</p>` : `<ol class="tm-flow">${FLOW.filter(([k]) => x[k]).map(([k, lab]) => `<li class="${k === 'judge_t' || k === 'made' ? 'me' : ''}"><span class="lab">${e(lab)}</span><p>${e(x[k])}</p>${k === 'auto' && x.scope ? `<p class="scope">${e(x.scope)}</p>` : ''}</li>`).join('')}</ol>`}<div class="tm-how"><p class="lab">동작 원리<span>${e(x.tech)}</span></p><ol>${x.how.map(h => `<li><p>${e(h)}</p></li>`).join('')}</ol></div>`;
  el.innerHTML = `<div class="tmw">
    <h1 class="ph">직접 만든 도구 다섯 가지입니다</h1>
    <p class="note"><span class="hint">카드를 누르면 도구가 하는 일과 동작 원리가 나옵니다.</span> <button type="button" class="dx-go">아래에 ${e(T.docs.title)} ${total}건이 있습니다 ↓</button></p>
    <ul class="tg">${tools.map((x, i) => `<li><button type="button" class="tg-c" data-id="${e(x.id)}" aria-expanded="false" aria-controls="tm-detail">
      <span class="tg-fig" aria-hidden="true">${FIG[x.id].html}</span>
      <span class="tg-tx"><span class="tg-n">0${i + 1}</span><b>${e(x.t)}</b><small>${e(x.short)}</small>
      ${x.on[0] === STAGES.length - 1 ? '' : `<span class="tg-w"><span>사용한 단계: ${e(where(x))}</span></span>`}</span>
    </button><div class="tm-st">${body(x)}</div></li>`).join('')}</ul>
    <section class="tm-detail" id="tm-detail" aria-live="polite" tabindex="-1"></section>
    <section class="dx" id="tm-docs" tabindex="-1">
      <h2 class="dx-h">${e(T.docs.title)} ${total}건입니다</h2>
      <p class="note">${e(T.docs.note)}</p>
      <ul class="dx-g">${groups.map(([gn, xs, n]) => { let a = 0; return `<li class="dx-c"><span class="tg-fig dx-fig" aria-hidden="true">${pile(n)}</span>
        <h3>${e(gn)}<span>${n}건</span></h3>
        <ul>${xs.map(x => { const k = x.n || 1, r = `<li data-a="${a}" data-n="${k}"><b>${e(x.t)}</b>${x.d ? `<p>${e(x.d)}</p>` : ''}</li>`; a += k; return r; }).join('')}</ul></li>`; }).join('')}</ul>
    </section>
  </div>`;

  const detail = el.querySelector('#tm-detail'), cards = [...el.querySelectorAll('.tg-c')], calm = !!ctx.reduced?.matches;
  let go = () => {}, steps = 0, st = 0;
  // 카드를 고르면 단계가 한 번 차례로 지나간다
  const walk = () => { clearTimeout(st); let k = 0; const f = () => { if (!alive) return; if (k >= steps) { go(null); return; } go(k++); st = setTimeout(f, 800); }; st = setTimeout(f, 320); };
  const render = x => {
    detail.innerHTML = `<div class="tm-hd"><h2 class="tm-t">${e(x.t)}</h2>${x.where ? `<p class="cap">${e(x.where)}</p>` : ''}<span class="tg-fig tm-fig" data-id="${e(x.id)}" aria-hidden="true">${FIG[x.id].html}</span></div>
      ${body(x)}`;
    detail.querySelectorAll('.tm-fig .q').forEach(q => q.classList.add('on'));
    const fig = detail.querySelector('.tm-fig'), ol = detail.querySelector('.tm-how ol'), lis = [...detail.querySelectorAll('.tm-how li')];
    go = k => { stage(fig, x.id, k); lis.forEach((li, i) => li.classList.toggle('cur', i === k)); };
    steps = lis.length;
    lis.forEach((li, i) => { li.tabIndex = 0;
      ['pointerenter', 'focus', 'click'].forEach(t => li.addEventListener(t, () => { clearTimeout(st); go(i); })); li.addEventListener('blur', () => go(null)); });
    ol?.addEventListener('pointerleave', () => go(null));
    if (!calm) { detail.classList.remove('tm-in'); void detail.offsetWidth; detail.classList.add('tm-in'); }
  };
  // 고른 카드 아래로 판의 꼭지가 따라간다
  const notch = () => { const b = el.querySelector('.tg-c[aria-expanded="true"]'); if (!b || !detail.isConnected) return; { const one = matchMedia('(max-width:700px)').matches, ul = el.querySelector('.tg'); if (one) { if (detail.parentElement !== b.parentElement) b.parentElement.appendChild(detail); } else if (detail.previousElementSibling !== ul) ul.after(detail); } const r = b.getBoundingClientRect(), o = detail.getBoundingClientRect(); detail.style.setProperty('--cx', (r.left + r.width / 2 - o.left).toFixed(1) + 'px'); };

  // 그림 재생: 조각(.q)이 하나씩 켜진다. 처음에는 고른 카드만, 그 뒤로는 올리거나 초점이 가거나 누른 카드만 돈다
  let tm = 0, at = 0, alive = true;
  const playFig = (b, done) => {
    const f = FIG[b.dataset.id], qs = [...b.querySelectorAll('.q')], doc = b.querySelector('.doc');
    qs.forEach(q => q.classList.remove('on')); b.classList.add('playing');
    let k = 0;
    const step = () => {
      if (!alive || !b.isConnected) return;
      if (k >= qs.length) { b.classList.remove('playing'); qs.forEach(q => q.classList.add('on')); tm = setTimeout(done, 1600); return; }
      if (doc) doc.animate([{ transform: 'translateX(0)', opacity: 1 }, { transform: 'translateX(48px)', opacity: 1 }], { duration: 320, easing: 'cubic-bezier(.2,0,0,1)' });
      const q = qs[k++]; tm = setTimeout(() => { q.classList.add('on'); step(); }, f.ms);
    };
    step();
  };
  // 한 번에 한 그림만 돈다: 나머지는 다 켜진 끝 모습으로 멈춘다
  const only = b => { clearTimeout(tm); cards.forEach(c => { c.classList.remove('playing'); c.querySelectorAll('.q').forEach(q => q.classList.add('on')); }); at = cards.length; playFig(b, () => {}); };
  const pick = (id, user) => {
    const x = tools.find(t => t.id === id) || tools[0];
    cards.forEach(b => b.setAttribute('aria-expanded', String(b.dataset.id === x.id)));
    render(x); notch();
    if (user) {
      try { if (ctx.base) history.replaceState(null, '', `${ctx.base}/${x.id}`); } catch {}
      if (!calm) { only(cards[tools.indexOf(x)]); if (matchMedia('(min-width:1101px)').matches) walk(); }
    }
  };
  cards.forEach(b => { b.querySelectorAll('.q').forEach(q => q.classList.add('on')); b.addEventListener('click', () => pick(b.dataset.id, true));
    b.addEventListener('pointerenter', ev => { if (!calm && ev.pointerType === 'mouse' && !b.classList.contains('playing')) only(b); });
    b.addEventListener('focus', () => { if (!calm && b.matches(':focus-visible') && !b.classList.contains('playing')) only(b); }); });
  el.querySelector('.tg').addEventListener('keydown', ev => {
    const i = cards.indexOf(document.activeElement);
    if (i < 0 || !['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp'].includes(ev.key)) return;
    ev.preventDefault();
    cards[(i + (/Right|Down/.test(ev.key) ? 1 : -1) + cards.length) % cards.length].focus();
  });
  // 문서 이름을 가리키면 더미에서 그 장이 켜진다. 종이는 아래에서부터 센다
  el.querySelectorAll('.dx-c').forEach(c => { const sh = [...c.querySelectorAll('.q.sh')], lit = li => sh.forEach((q, i) => q.classList.toggle('on', !!li && i >= sh.length - +li.dataset.a - +li.dataset.n && i < sh.length - +li.dataset.a));
    c.querySelectorAll('li[data-a]').forEach(li => ['pointerenter', 'click'].forEach(t => li.addEventListener(t, () => lit(li)))); c.addEventListener('pointerleave', () => lit(null)); });
  el.querySelector('.dx-go')?.addEventListener('click', () => { const d = el.querySelector('#tm-docs'), y = d.getBoundingClientRect().top + scrollY - (document.querySelector('.top')?.offsetHeight || 56) - 24; scrollTo({ top: y, behavior: calm ? 'auto' : 'smooth' }); d.focus({ preventScroll: true }); });
  // 상세 판 높이를 가장 긴 도구에 맞춰 둔다. 도구를 바꿔도 아래 구역이 오르내리지 않는다
  const fitH = () => { const cur = tools.find(t => t.id === el.querySelector('.tg-c[aria-expanded="true"]')?.dataset.id) || tools[0]; detail.style.minHeight = '';
    if (getComputedStyle(detail).display === 'none' || !matchMedia('(min-width:1101px)').matches) return;   // 좁은 폭은 내용을 세로로 쌓아 도구마다 높이 차가 커서, 맞춰 두면 짧은 도구 아래가 크게 빈다
    let m = 0; tools.forEach(t => { render(t); m = Math.max(m, detail.offsetHeight); }); render(cur); detail.style.minHeight = m + 'px'; };
  let rt; const onR = () => { clearTimeout(rt); rt = setTimeout(() => { fitH(); notch(); }, 120); };
  addEventListener('resize', onR);
  pick(tools.some(t => t.id === ctx.sub) ? ctx.sub : 'mig', false); fitH(); requestAnimationFrame(notch); document.fonts?.ready.then(() => { if (alive) { fitH(); notch(); } });
  // 처음 열면 고른 카드의 그림만 한 번 돈다. 나머지는 끝 모습 그대로
  if (!calm) tm = setTimeout(() => { const b = el.querySelector('.tg-c[aria-expanded="true"]'); if (alive && b) only(b); }, 600);
  ctx.onLeave?.(() => { alive = false; clearTimeout(tm); clearTimeout(st); removeEventListener('resize', onR); detail.innerHTML = ''; });
};
})();
