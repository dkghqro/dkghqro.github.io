// 홈: 소개 + 경력 간트 (2026-12-11 사용자 결정 「일단 반영해줘」, 원본 drafts/layouts/home3/G.html)
window.views = Object.assign(window.views || {}, {
  async home(el, _, ctx) {
    el.innerHTML = `<div class="hm">
  <section class="in intro" aria-labelledby="who">
    <div class="l">
      <h1 id="who" tabindex="-1">이민주</h1>
      <p class="role">경력 12년 개발자 · 그룹웨어 전자결재 파트 PL</p>

      <p class="mail"><span class="nw" id="mailtxt"></span><button class="copy" type="button">복사</button></p>

    </div>
    <div class="r">
      <div class="say">
        <p>그룹웨어 솔루션 구축 프로젝트에서 전자결재 파트를 담당합니다.</p>
        <p>프로젝트 기간 동안 고객사의 요구사항에 따라 시스템을 커스터마이징합니다.</p>
        <p>고객사가 쓰던 결재 시스템을 분석해 결재 기능과 프로세스를 설계하고 개발합니다.</p>
        <p>기존 결재 문서는 새 그룹웨어로 이관합니다.</p>
      </div>
      <p class="go"><a href="#/me/career">경력</a><a href="#/apv/done">프로젝트</a><a href="#/bbs/tools">기술</a><a href="#/lab/objects">오브제 전시</a></p>
    </div>
  </section>

  <section class="gt" aria-labelledby="gth">
    <div class="head"><b id="gth">경력</b>
      <span>회사를 누르면 그 회사 프로젝트가 펼쳐집니다.</span></div>
    <div class="chart pre" id="chart">
      <div class="names" id="names"></div>
      <div class="scroll" id="scroll"><div class="track" id="track"></div></div>
    </div>
    <div class="card" id="card" aria-live="polite"></div>
  </section>

</div>`;
    const mail = ['bsg0014', 'naver.com'].join('@');
    el.querySelector('#mailtxt').textContent = mail;
    el.querySelectorAll('.copy').forEach(b => {
      const label = b.textContent;
      b.addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(mail); b.textContent = '복사했습니다'; b.dataset.done = '';
          setTimeout(() => { b.textContent = label; delete b.dataset.done; }, 2400); }
        catch { b.textContent = mail; }
      });
    });
    // 경력 간트: 시안 G(drafts/layouts/home3/G.html)와 같은 코드
const CO = [
  { n: '파인드정보기술', r: '개발자', s: '2012.03', e: '2017.06', total: 23, note: '차트에는 대표 4건만 넣었습니다.', items: [
    ['S&T모티브 FCM MES 구축', '2012.07', '2012.12', 'C#', 'MS-SQL', 'PLC'],
    ['한양정밀 휠타이어 MES 구축', '2013.12', '2014.10', 'C#', 'MS-SQL', 'PLC'],
    ['한국델파이 진천공장 MES 구축', '2014.12', '2015.12', 'C#', 'MS-SQL', 'PLC'],
    ['GKN DriveShaft 조립 라인 시스템 구축', '2015.03', '2015.07', 'C#', 'MS-SQL', 'PLC']] },
  { n: '에이치엔이노밸리', r: '개발자', s: '2019.03', e: '2021.09', items: [
    ['현대일렉트릭 ERP 구축 레거시 시스템 연동', '2019.03', '2019.06', 'C# · .NET', 'Oracle'],
    ['현대중공업 엔진 통합정보서비스 시스템 업그레이드', '2019.06', '2019.08', 'C# · .NET', 'Oracle'],
    ['NVH코리아 체코·폴란드 법인 생산관리 시스템 구축', '2019.09', '2019.11', 'C# · .NET', 'MS-SQL'],
    ['현대중공업 특수선 NexOS 고도화', '2019.12', '2020.07', 'C# · .NET', 'Oracle'],
    ['NOS 광주공장 생산관리 시스템 구축', '2020.07', '2021.02', 'C# · .NET', 'MS-SQL'],
    ['현대건설기계 자동창고 관리 시스템 구축', '2021.03', '2021.09', 'C# · .NET', 'MS-SQL'],
    ['현대중공업 엔진 SCM 구축', '2021.04', '2021.09', 'C# · .NET', 'Oracle']] },
  { n: '프리랜서', dim: true, r: '개발자', s: '2021.09', e: '2022.01', items: [
    ['현대중공업 특수선 작업표준체계 시스템 구축', '2021.09', '2022.01', 'C# · .NET']] },
  { n: '코비젼', r: '전자결재 파트 PL', s: '2023.01', e: null, apv: true, items: [
    ['포스코인터내셔널 그룹웨어 개편 구축', '2023.03', '2024.03', 'Java · Spring', 'Oracle'],
    ['엔켐 차세대 그룹웨어 구축', '2024.04', '2024.07', 'Java · Spring', 'MySQL'],
    ['SK하이닉스 NDTM 통합결재 구축', '2024.07', '2025.07', 'C# · .NET', 'Oracle'],
    ['SK하이닉스 전임직 시차출퇴근제 도입', '2025.08', '2025.10', 'C# · .NET', 'Oracle'],
    ['이화다이아몬드공업 그룹웨어 구축', '2025.12', '2026.05', 'Java · Spring', 'Oracle'],
    ['다인그룹(한국야금) 전사 EP 구축', '2026.06', null, 'Java · Spring', 'MariaDB']] }];
// 지금 프로젝트에서 AI와 나누는 순서: data/logs.json 승인 문장
const AI = { title: '오류·수정 요청은 AI 에이전트로 분석하고, 수정 방향은 제가 정합니다',
  note: '오픈 뒤 안정화 기간에 요청 한 건을 아래 순서로 처리합니다. 초록 표시는 제가 판단하고 확인하는 단계입니다.',
  steps: [['요청 접수', 'AI'], ['원인 분석', 'AI'], ['수정 방향 결정', '나'], ['수정과 로컬 E2E', 'AI · 나'], ['커밋과 개발 배포', '나 · AI'], ['운영 배포와 확인', '나']] };

const $ = s => el.querySelector(s);
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const M = s => { const [y, m] = s.split('.').map(Number); return y * 12 + m - 1; };
const NOW = '2026.12', O = M('2012.01'), END = M('2027.03');
const names = $('#names'), track = $('#track'), scroll = $('#scroll'), card = $('#card'), chart = $('#chart');
let PX = 0; // 한 달 너비. 화면 폭에 맞추되 좁은 화면은 최소 9px로 두고 가로로 넘긴다
const fit = () => { PX = innerWidth < 700 ? scroll.clientWidth / (END - O) : Math.max(4, scroll.clientWidth / (END - O)); track.style.width = (END - O) * PX + 'px'; };
const X = s => (M(s ?? NOW) - O) * PX;
const W = (s, e) => Math.max(PX * 1.2, X(e) - X(s));
const ym = (s, w = '재직 중') => s || w;

function build() {
  fit();
  let nh = '<div class="yh"></div>', th = '<div class="years">';
  for (let y = 2012; y <= 2026; y++) if (PX * 12 > 54 || (PX * 24 > 54 ? y % 2 === 0 : (y - 2012) % 4 === 0)) th += `<span style="left:${X(y + '.01')}px">${y}</span>`;
  th += '</div>';
  CO.forEach((c, ci) => {
    nh += `<div class="row co${c.dim ? ' dim' : ''}" role="button" tabindex="0" aria-expanded="false" data-c="${ci}"><span class="tw">›</span>${c.n}<small>${c.total ?? c.items.length}건</small></div><div class="grp" data-g="${ci}">`;
    th += `<div class="row${c.dim ? ' dim' : ''}" data-c="${ci}"><button type="button" class="bar co${c.apv ? ' apv' : ''}${c.e ? '' : ' open-end'}" data-c="${ci}" style="left:${X(c.s)}px;width:${W(c.s, c.e)}px" aria-label="${c.n} ${ym(c.s)} – ${ym(c.e)}">${W(c.s, c.e) > 150 ? `${ym(c.s)} – ${ym(c.e)}` : ''}</button></div><div class="grp" data-g="${ci}">`;
    c.items.forEach((p, pi) => {
      const k = ci + '-' + pi, cls = c.apv ? (p[2] ? ' apv' : ' cur') : '';
      nh += `<div class="row pj${c.dim ? ' dim' : ''}" data-k="${k}">${p[0]}</div>`;
      th += `<div class="row${c.dim ? ' dim' : ''}" data-k="${k}"><button type="button" class="bar pj${cls}${p[2] ? '' : ' open-end'}" data-k="${k}" data-s="${M(p[1])}" data-e="${M(p[2] ?? NOW)}" style="left:${X(p[1])}px;width:${W(p[1], p[2])}px;transition-delay:${RM ? 0 : 120 + pi * 50}ms" aria-label="${p[0]} ${ym(p[1])} – ${ym(p[2], '안정화 중')}"></button></div>`;
    });
    nh += '</div>'; th += '</div>';
  });
  // 쉰 기간, 연도 눈금, 지금
  th += `<div class="now" style="left:${X(NOW)}px;top:34px" title="지금"></div>`;
  names.innerHTML = nh; track.innerHTML = th;
}

// 펼치기·접기: 이름 칸과 차트 칸의 같은 그룹을 함께 움직인다
const groups = i => el.querySelectorAll(`.grp[data-g="${i}"]`);
function toggle(i, open, instant) {
  const head = names.querySelector(`.co[data-c="${i}"]`);
  open = open ?? head.getAttribute('aria-expanded') !== 'true';
  head.setAttribute('aria-expanded', open);
  groups(i).forEach(g => {
    const full = g.scrollHeight + 'px';
    if (instant || RM) { g.style.height = open ? 'auto' : '0px'; return; }
    g.style.height = open ? '0px' : full; g.offsetHeight; g.style.height = open ? full : '0px';
    if (open) g.addEventListener('transitionend', () => { if (head.getAttribute('aria-expanded') === 'true') g.style.height = 'auto'; }, { once: true });
  });
}

// 설명표
function show(ci, pi) {
  el.querySelectorAll('.on').forEach(e => e.classList.remove('on'));
  const c = CO[ci];
  if (pi == null) {
    names.querySelector(`.co[data-c="${ci}"]`); track.querySelector(`.bar.co[data-c="${ci}"]`).classList.add('on');
    card.innerHTML = `<div class="fade"><p class="t">${c.n}</p><p class="p">${ym(c.s)} – ${ym(c.e)}</p></div>
      <div class="fade"><dl><dt>프로젝트</dt><dd>${c.total ?? c.items.length}건${c.note ? ` · ${c.note}` : ''}</dd></dl>
      <p style="color:var(--sub);margin-top:12px">프로젝트를 누르면 기간과 개발 환경이 나옵니다.</p></div>`;
    return;
  }
  const p = c.items[pi], k = ci + '-' + pi;
  track.querySelector(`.bar[data-k="${k}"]`).classList.add('on'); names.querySelector(`.pj[data-k="${k}"]`).classList.add('on');
  const cur = !p[2];
  card.innerHTML = `<div class="fade"><p class="t">${p[0]}</p><p class="p">${c.n} · ${ym(p[1])} – ${ym(p[2], '안정화 중')}</p></div>
    <div class="fade"><dl><dt>개발 환경</dt><dd>${p[3]}</dd>${p[4] ? `<dt>DB</dt><dd>${p[4]}</dd>` : ''}${p[5] ? `<dt>연동</dt><dd>${p[5]}</dd>` : ''}</dl>
    ${cur ? `<div class="ai"><b>${AI.title}</b><p style="color:var(--sub)">${AI.note}</p><ol>${AI.steps.map(([t, w]) => `<li class="${w.startsWith('나') ? 'me' : ''}"><em>${w}</em>${t}</li>`).join('')}</ol></div>` : ''}</div>`;
}

function wire() {
  names.querySelectorAll('.co').forEach(h => {
    const i = +h.dataset.c;
    h.onclick = () => { const open = h.getAttribute('aria-expanded') !== 'true'; CO.forEach((_, j) => j !== i && toggle(j, false)); toggle(i, open); show(i); };
    h.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); h.onclick(); } };
  });
  track.querySelectorAll('.bar.co').forEach(b => b.onclick = () => { const i = +b.dataset.c; CO.forEach((_, j) => toggle(j, j === i)); show(i); });
  const pick = k => { const [ci, pi] = k.split('-').map(Number); show(ci, pi); };
  el.querySelectorAll('[data-k]').forEach(el => {
    if (el.classList.contains('bar') || el.classList.contains('pj')) el.addEventListener('click', () => pick(el.dataset.k));
    el.addEventListener('mouseenter', () => { el.querySelectorAll(`.row[data-k="${el.dataset.k}"]`).forEach(r => r.classList.add('hov'));
      const me = track.querySelector(`.bar[data-k="${el.dataset.k}"]`), a = +me.dataset.s, b = +me.dataset.e; track.classList.add('focusing');
      track.querySelectorAll('.bar.pj').forEach(x => x.classList.toggle('lit', +x.dataset.s <= b && +x.dataset.e >= a)); });
    el.addEventListener('mouseleave', () => { el.querySelectorAll('.row.hov').forEach(r => r.classList.remove('hov')); track.classList.remove('focusing'); });
  });
}

// 처음: 코비젼만 펼치고 지금 프로젝트를 고른 채, 막대가 왼쪽부터 자란다. 좁은 화면은 오른쪽 끝(지금)을 보여 준다
build(); wire();
CO.forEach((_, i) => toggle(i, i === 3, true)); show(3, 5);
if (scroll.scrollWidth > scroll.clientWidth + 4) scroll.scrollLeft = scroll.scrollWidth;
requestAnimationFrame(() => requestAnimationFrame(() => chart.classList.remove('pre')));
let rt; const onR = () => { if (!chart.isConnected) { removeEventListener('resize', onR); return; } clearTimeout(rt); rt = setTimeout(() => {
  const open = CO.map((_, i) => names.querySelector(`.co[data-c="${i}"]`).getAttribute('aria-expanded') === 'true');
  const sel = el.querySelector('.bar.on')?.dataset; build(); wire(); chart.classList.remove('pre');
  open.forEach((o, i) => toggle(i, o, true)); if (sel?.k) { const [a, b] = sel.k.split('-').map(Number); show(a, b); } else if (sel?.c) show(+sel.c);
}, 150); }; addEventListener('resize', onR);
  }
});
