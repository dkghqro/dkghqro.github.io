// 소개(홈): 소개 문장 → 경력 간트 → AI와 일하는 방식 그림 → 기본 정보. 경력·프로젝트·기술·자격·학력은 이 화면에만 둔다
// 경력 간트
window.views = Object.assign(window.views || {}, {
  async home(el, _, ctx) {
    const L = await ctx.load('logs'), P = await ctx.load('projects'), fig = aiFigure(L, true);
    const OB = (await ctx.load('lab')).items.find(x => x.id === 'apv');
    const e = ctx.esc;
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
    </div>
    <div class="live">
      <div class="lv-stage" id="lv"></div>
      <p class="lv-cap"><span class="lv-t"><svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><circle cx="10" cy="10" r="2.5" fill="currentColor"/><path d="M6 6.5 2.5 10 6 13.5M14 6.5 17.5 10 14 13.5" fill="none" stroke="currentColor" stroke-width="1.5"/></svg><b>${e(OB.t)}</b> ${e(OB.act)}</span>
        <a class="ob" href="#/objects"><img src="media/thumbs/apv.webp" alt="" width="96" height="54"><span><b>오브제</b> 이 사이트를 위해 만든 다섯 점</span></a></p>
    </div>
  </section>

  <section class="gt" aria-labelledby="gth">
    <div class="head"><b id="gth">경력</b></div>
    <div class="chart pre" id="chart">
      <div class="names" id="names"></div>
      <div class="scroll" id="scroll"><div class="track" id="track"></div></div>
    </div>
    <div class="card" id="card" aria-live="polite"></div>
  </section>

  <section class="aih" aria-labelledby="aih">
    <div class="head"><b id="aih">AI와 일하는 방식</b>
      <a href="#/ai">자세히 보기</a></div>
    ${fig.html}
    <p class="e2e">E2E는 실제 사용자처럼 화면을 조작해 확인하는 자동 테스트입니다.</p>
  </section>

  <section class="pf" aria-labelledby="pfh">
    <div class="head"><b id="pfh">${e(P.profile.title)}</b></div>
    <div class="cols">${[P.profile.rows.slice(0, 3), P.profile.rows.slice(3)].map(g => `<dl>${g.map(([k, v]) => `<div><dt>${e(k)}</dt><dd>${e(v)}</dd></div>`).join('')}</dl>`).join('')}</div>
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
    // 소개 옆 전시물: 넓은 화면에서만 살아 있는 오브제를 띄운다(좁은 화면은 그림과 입구만)
    const lv = el.querySelector('#lv');
    if (lv.clientWidth) window.mountObject(lv, ctx, OB.id, '&mini=1', { onTouch: () => el.querySelector('.lv-t').classList.add('used') });
    // 경력 간트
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

// 회사에서 한 업무 한 줄은 data/projects.json(현재 회사, 이전 경력)에서 시작 연월로 찾는다
const WORK = Object.fromEntries([P.current, ...P.archive.items].map(x => [x.s, (x.short || x.body).replace(/, \d+건$/, '')]));
const $ = s => el.querySelector(s);
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const M = s => { const [y, m] = s.split('.').map(Number); return y * 12 + m - 1; };
const NOW = '2026.12', O = M('2012.01'), END = M('2027.03');
const names = $('#names'), track = $('#track'), scroll = $('#scroll'), card = $('#card'), chart = $('#chart');
let PX = 0; // 한 달 너비. 화면 폭에 맞추되 좁은 화면은 최소 9px로 두고 가로로 넘긴다
const fit = () => { PX = scroll.clientWidth / (END - O); track.style.width = (END - O) * PX + 'px'; };
const X = s => (M(s ?? NOW) - O) * PX;
const W = (s, e) => Math.max(12, X(e) - X(s));
// 막대 옆 기간 글자: 왼쪽에 자리가 있으면 막대 앞에, 없으면 막대 뒤에
const ym = (s, w = '재직 중') => s || w;

function build() {
  fit();
  let nh = '<div class="yh"></div>', th = '<div class="years">';
  for (let y = 2012; y <= 2026; y++) if ((PX * 12 > 96 || (PX * 24 > 54 ? y % 2 === 0 : (y - 2012) % 4 === 0)) && X(NOW) - X(y + '.01') > 96) th += `<span style="left:${X(y + '.01')}px">${y}</span>`;
  th += `<span class="nowl" style="left:${X(NOW)}px">지금</span>`;
  th += '</div>';
  CO.forEach((c, ci) => {
    nh += `<div class="row co${c.dim ? ' dim' : ''}" role="button" tabindex="0" aria-expanded="false" data-c="${ci}"><span class="tw"></span>${c.n}<small>${c.total ?? c.items.length}건</small><span class="pd">${ym(c.s)} – ${ym(c.e)}</span></div><div class="grp" data-g="${ci}">`;
    th += `<div class="row${c.dim ? ' dim' : ''}" data-c="${ci}"><button type="button" tabindex="-1" class="bar co${c.apv ? ' apv' : ''}" data-c="${ci}" style="left:${X(c.s)}px;width:${W(c.s, c.e)}px;transition-delay:${RM ? 0 : ci * 80}ms" aria-label="${c.n} ${ym(c.s)} – ${ym(c.e)}"></button></div><div class="grp" data-g="${ci}">`;
    c.items.forEach((p, pi) => {
      const k = ci + '-' + pi, cls = c.apv ? (p[2] ? ' apv' : ' cur') : '';
      nh += `<div class="row pj${c.dim ? ' dim' : ''}" role="button" tabindex="0" data-k="${k}">${p[0]}</div>`;
      th += `<div class="row${c.dim ? ' dim' : ''}" data-k="${k}"><button type="button" class="bar pj${cls}" data-k="${k}" data-s="${M(p[1])}" data-e="${M(p[2] ?? NOW)}" style="left:${X(p[1])}px;width:${W(p[1], p[2])}px;transition-delay:${RM ? 0 : 160 + Math.min(180, pi * 30)}ms" aria-label="${p[0]} ${ym(p[1])} – ${ym(p[2], '안정화 중')}"></button></div>`;
    });
    nh += '</div>'; th += '</div>';
  });
  // 지금 선, 고른 막대의 기간을 세로로 비추는 띠와 기간 글자
  th += `<div class="now" style="left:${X(NOW)}px"></div><div class="band" id="band"></div><span class="plab" id="plab"></span>`;
  names.innerHTML = nh; track.innerHTML = th;
}

// 펼치기·접기: 이름 칸과 차트 칸의 같은 그룹을 함께 움직인다
const groups = i => el.querySelectorAll(`.grp[data-g="${i}"]`);
function toggle(i, open, instant) {
  const head = names.querySelector(`.co[data-c="${i}"]`);
  open = open ?? head.getAttribute('aria-expanded') !== 'true';
  head.setAttribute('aria-expanded', open);
  // 아래 행은 뛰지 않고 새 자리로 미끄러진다(자리는 한 번에 바꾸고, 옮겨진 만큼 transform 으로 따라온다)
  const flip = instant || RM ? [] : [...names.children, ...track.children].filter(x => x.offsetParent && x.matches('.row,.co,.grp')).map(x => [x, x.getBoundingClientRect().top]);
  requestAnimationFrame(() => flip.forEach(([x, t]) => { const d = t - x.getBoundingClientRect().top; if (Math.abs(d) > 1) x.animate([{ transform: `translateY(${d}px)` }, { transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.2,0,0,1)' }); }));
  groups(i).forEach(g => {
    g.hidden = !open;
    g.classList.remove('in'); if (open && !instant && !RM) { void g.offsetWidth; g.classList.add('in'); }
  });
}

// 기간 띠: 올리거나 고른 막대의 시작~끝을 연도 축까지 세로로 비춘다. 프로젝트면 막대 옆에 기간을 적는다
let sel = null;
function span(bar) {
  const band = track.querySelector('#band'), lab = track.querySelector('#plab');
  if (!bar || !bar.offsetParent) { band.classList.remove('on'); lab.classList.remove('on'); return; }
  const x = parseFloat(bar.style.left), w = parseFloat(bar.style.width);
  band.style.transform = `translateX(${x}px) scaleX(${w})`; band.classList.add('on');
  const pj = bar.classList.contains('pj');
  lab.classList.toggle('on', pj);
  if (pj) { const [ci, pi] = bar.dataset.k.split('-').map(Number), p = CO[ci].items[pi], row = bar.parentElement;
    lab.textContent = `${p[1]} – ${ym(p[2], '안정화 중')}`;
    const left = x > track.clientWidth / 2;
    lab.style.top = row.offsetTop + 'px'; lab.classList.toggle('lft', left);
    lab.style.transform = left ? `translateX(${x - 12}px) translateX(-100%)` : `translateX(${x + w + 12}px)`; }
}

// 설명표
function show(ci, pi) {
  el.querySelectorAll('.on').forEach(e => e.classList.remove('on'));
  const c = CO[ci];
  if (pi == null) {
    names.querySelector(`.co[data-c="${ci}"]`).classList.add('on'); track.querySelector(`.bar.co[data-c="${ci}"]`).classList.add('on'); span(sel = track.querySelector(`.bar.co[data-c="${ci}"]`));
    card.innerHTML = `<div class="fade"><p class="t">${c.n}</p><p class="p">${ym(c.s)} – ${ym(c.e)}</p></div>
      <div class="fade"><dl>${WORK[c.s] && c.items.length > 1 ? `<div><dt>업무</dt><dd>${e(WORK[c.s])}</dd></div>` : ''}<div><dt>프로젝트</dt><dd>${c.total ?? c.items.length}건${c.note ? ` · ${c.note}` : ''}</dd></div></dl>
      <p class="hint">프로젝트를 누르면 기간과 개발 환경이 나옵니다.</p></div>`;
    return;
  }
  const p = c.items[pi], k = ci + '-' + pi;
  track.querySelector(`.bar[data-k="${k}"]`).classList.add('on'); names.querySelector(`.pj[data-k="${k}"]`).classList.add('on'); span(sel = track.querySelector(`.bar[data-k="${k}"]`));
  card.innerHTML = `<div class="fade"><p class="t">${p[0]}</p><p class="p">${c.n} · ${ym(p[1])} – ${ym(p[2], '안정화 중')}</p></div>
    <div class="fade"><dl><div><dt>개발 환경</dt><dd>${p[3]}</dd></div>${p[4] ? `<div><dt>DB</dt><dd>${p[4]}</dd></div>` : ''}${p[5] ? `<div><dt>연동</dt><dd>${p[5]}</dd></div>` : ''}</dl></div>`;
}

function wire() {
  names.querySelectorAll('.co').forEach(h => {
    const i = +h.dataset.c;
    h.onclick = () => { const open = h.getAttribute('aria-expanded') !== 'true'; CO.forEach((_, j) => j !== i && toggle(j, false)); toggle(i, open); show(i); };
    h.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); h.onclick(); } };
    h.onmouseenter = () => span(track.querySelector(`.bar.co[data-c="${i}"]`)); h.onmouseleave = () => span(sel);
  });
  track.querySelectorAll('.bar.co').forEach(b => { b.onclick = () => { const i = +b.dataset.c; CO.forEach((_, j) => toggle(j, j === i)); show(i); }; b.onmouseenter = () => span(b); b.onmouseleave = () => span(sel); });
  const pick = k => { const [ci, pi] = k.split('-').map(Number); show(ci, pi); };
  chart.querySelectorAll('[data-k]').forEach(it => {
    if (it.classList.contains('bar') || it.classList.contains('pj')) it.addEventListener('click', () => pick(it.dataset.k));
    if (it.classList.contains('pj')) it.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(it.dataset.k); } });
    it.addEventListener('mouseenter', () => { chart.querySelectorAll(`.row[data-k="${it.dataset.k}"]`).forEach(r => r.classList.add('hov'));
      const me = track.querySelector(`.bar[data-k="${it.dataset.k}"]`), a = +me.dataset.s, b = +me.dataset.e; track.classList.add('focusing');
      track.querySelectorAll('.bar.pj').forEach(x => x.classList.toggle('lit', +x.dataset.s <= b && +x.dataset.e >= a)); span(me); });
    it.addEventListener('mouseleave', () => { chart.querySelectorAll('.row.hov').forEach(r => r.classList.remove('hov')); track.classList.remove('focusing'); span(sel); });
  });
}

// 처음: 코비젼만 펼치고 지금 프로젝트를 고른 채, 막대가 왼쪽부터 자란다. 좁은 화면은 오른쪽 끝(지금)을 보여 준다
build(); wire(); fig.wire(el);
CO.forEach((_, i) => toggle(i, i === 3, i !== 3)); show(3, 5);
// 등장이 끝나면 막대의 지연을 지운다(마우스를 올렸을 때의 반응이 늦지 않게)
setTimeout(() => track.querySelectorAll('.bar').forEach(b => b.style.transitionDelay = ''), 1100);
if (scroll.scrollWidth > scroll.clientWidth + 4) scroll.scrollLeft = scroll.scrollWidth;
requestAnimationFrame(() => requestAnimationFrame(() => chart.classList.remove('pre')));
let rt; const onR = () => { if (!chart.isConnected) { removeEventListener('resize', onR); return; } clearTimeout(rt); rt = setTimeout(() => {
  const open = CO.map((_, i) => names.querySelector(`.co[data-c="${i}"]`).getAttribute('aria-expanded') === 'true');
  const sel = el.querySelector('.bar.on')?.dataset; build(); wire(); chart.classList.remove('pre');
  open.forEach((o, i) => toggle(i, o, true)); if (sel?.k) { const [a, b] = sel.k.split('-').map(Number); show(a, b); } else if (sel?.c) show(+sel.c);
}, 150); }; addEventListener('resize', onR);
  }
});
