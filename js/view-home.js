// 소개(홈): 소개 문장(오브제·AI 화면으로 가는 링크 두 줄) → 경력 간트 → 기본 정보. 경력·프로젝트·기술·자격·학력은 이 화면에만 둔다
// 경력 간트
window.views = Object.assign(window.views || {}, {
  async home(el, _, ctx) {
    const P = await ctx.load('projects');
    const e = ctx.esc;
    // 강점: 이력서의 확정 문장 그대로. 사례: 다른 화면으로 가는 입구
    // 강점 다섯 줄(사용자가 정한 문장 그대로)과 그 근거 한 줄, 근거가 있는 화면. 근거는 사실 원본에 있는 것만
    const ST = [['여러 산업의 업무 시스템을 구축하며 쌓은 분석·설계 역량', 'MES와 제조 업무 시스템 8년, 그룹웨어 전자결재 4년'],
      ['AI 에이전트에 일을 맡기고 결과를 검증해 쓰는 능력', '수정 방향은 제가 정하고, 에이전트가 고친 코드와 자동 테스트 결과서를 확인합니다.', '#/ai', 'AI와 일하는 방식'],
      ['반복되는 일을 찾아 자동화하는 능력', '개발 환경 구성 도구와 PC 보안 점검·패치 도구를 만들었습니다.', '#/bbs/tools', '업무 도구'],
      ['고객의 요구를 듣고 방안을 협의하는 커뮤니케이션 능력', '전자결재 파트 PL로 고객사와 직접 소통하며 요구사항을 정리합니다.'],
      ['증상이 아닌 원인을 찾아내는 문제 해결 능력', '이관 문서함 첫 조회가 느린 원인을 찾아 조회 방식을 바꿨습니다.', '#/lab/tuning', 'RDB 성능 튜닝']];
    // 강점 줄에 마우스를 올리면 보이는, 이어지는 화면의 그림
    const PV = { '#/ai': 'ai-s.svg', '#/bbs/tools': 'tools-s.svg', '#/lab/tuning': 'tuning-s.svg' };
    const CS = [['#/ai', 'ai.svg', 'AI와 일하는 방식', '오류·수정 요청 한 건을 처리하는 여섯 단계'],
      ['#/bbs/tools', 'tools.svg', '업무 도구', '직접 만든 도구와 작성한 문서'],
      ['#/lab/tuning', 'tuning.svg', 'RDB 성능 튜닝', '조회가 느렸던 원인과 고친 방법'],
      ['#/objects', 'objects.webp', '오브제', '결재 프로세스, 문서 이관, 배포 같은 구조와 순서를 움직이는 그림으로 옮긴 것 스무 개']];
    // 경력 차트 맨 위 줄: 시기마다 만든 시스템
    const ERA = [['2012.03', '2017.06', '자동차 부품사 MES'], ['2019.03', '2022.01', '제조 업무 시스템'], ['2023.01', null, '그룹웨어 전자결재', 1]];
    el.innerHTML = `<div class="hm va">
  <section class="in intro" aria-labelledby="who">
    <div class="l">
      <h1 id="who" tabindex="-1">이민주</h1>

      <p class="mail"><span class="nw" id="mailtxt"></span><button class="copy" type="button">복사</button></p>

    </div>
    <div class="r">
      <p class="role"><span class="nw">경력 12년 개발자<i class="rd"> ·</i></span><span class="nw">그룹웨어 전자결재 파트 PL</span></p>
      <div class="say">
        <p>그룹웨어 솔루션 구축 프로젝트에서 전자결재 파트를 담당합니다.</p>
        <p>프로젝트 기간 동안 고객사의 요구사항에 따라 시스템을 커스터마이징합니다.</p>
        <p>고객사가 쓰던 결재 시스템을 분석해 결재 기능과 프로세스를 설계하고 개발합니다.</p>
        <p>기존 결재 문서는 새 그룹웨어로 이관합니다.</p>
      </div>
    </div>
    <div class="e3" role="group" aria-label="경력 12년, 세 시기">
      <div class="e3-b" aria-hidden="true">${ERA.map(([s, e2, t, a], i) => { const f = v => { const [y, m] = v.split('.').map(Number); return y + (m - 1) / 12; }, O = f(ERA[0][0]), x0 = f(s), x1 = e2 ? f(e2) + 1 / 12 : 2027; return `<i data-i="${i}" class="${a ? 'now' : ''}" style="left:${((x0 - O) / (2027 - O) * 100).toFixed(2)}%;width:${((x1 - x0) / (2027 - O) * 100).toFixed(2)}%"></i>`; }).join('')}</div>
      <ol>${ERA.map(([s, e2, t, a], i) => `<li><button type="button" data-i="${i}" class="${a ? 'now' : ''}"><span>${s} – ${e2 || '지금'}</span><b>${t}</b></button></li>`).join('')}</ol>
    </div>
  </section>

  <section class="sx" aria-labelledby="sth">
    <div class="head"><b id="sth" role="heading" aria-level="2">강점</b></div>
    <ol>${ST.map(([t, d, h, l], i) => `<li data-i="${i}"><b>${t}</b><p>${d}</p>${h ? `<img class="pv" src="media/home/${PV[h]}" width="96" height="58" alt="" loading="lazy"><a href="${h}">${l}</a>` : ''}</li>`).join('')}</ol>
  </section>

  <section class="yr" id="yr" aria-label="경력 12년"></section>

  <section class="gt" aria-labelledby="gth">
    <div class="head"><b id="gth" role="heading" aria-level="2">회사별 경력</b></div>
    <p class="tf" id="tf"><span class="tfl">기술로 보기</span><span class="tfb" id="tfb"></span><span class="tfn" id="tfn" aria-live="polite"></span></p>
    <div class="chart pre" id="chart">
      <div class="names" id="names"></div>
      <div class="scroll" id="scroll"><div class="track" id="track"></div></div>
    </div>
    <p class="gp">비어 있는 기간(2017–2019, 2022)은 개인 사정으로 쉬었습니다.</p>
    <p class="gp tm tmh">용어: PL(파트 리더), EP(기업 포털), MES(생산관리시스템), RDB(관계형 데이터베이스), SAP RFC(SAP 원격 호출)</p>
  </section>

  <section class="pfs" aria-labelledby="pfh">
    <div class="head"><b id="pfh" role="heading" aria-level="2">${e(P.profile.title)}</b></div>
    <dl class="pfl">${P.profile.rows.map(([k, v]) => `<div><dt>${e(k)}</dt><dd>${k === '학력' ? e(v).replace(/\), /g, ')<br>') : e(v)}${k === '서버와 배포' ? '<p>다인그룹 EP 구축에서 웹 서버와 DB 설치는 인프라 담당이 맡았습니다. 저는 웹 서버 설정, 전자결재 모듈 배포, 쿼리 튜닝을 했습니다.</p>' : ''}</dd></div>`).join('')}</dl>
  </section>

  <section class="cs" aria-labelledby="csh">
    <div class="head"><b id="csh" role="heading" aria-level="2">더 보기</b></div>
    <ul>${CS.map(([h, m, t, d]) => `<li><a href="${h}"><img src="media/home/${m}" width="640" height="384" alt=""><b>${t}</b><p>${d}</p></a></li>`).join('')}</ul>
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
    // 경력 간트. 프로젝트 한 줄: [이름, 시작, 끝, 개발 환경, DB, 연동, 서버, 사용자 수]. 뒤의 네 칸은 값이 있을 때만 적는다
const CO = [
  { n: '파인드정보기술', r: '개발자', s: '2012.03', e: '2017.06', total: 23, note: '23건 중 10건을 적었습니다.', more: '외 이래오토모티브, 델파이 파워트레인, 삼동허브 등 자동차 부품사 생산 라인 시스템 구축 13건',
    // 23건 전체의 기간(선과 눈금만 그린다. 이름은 아래 10건만 적는다)
    all: [['2012.03', '2012.05'], ['2012.05', '2012.07'], ['2012.07', '2012.12'], ['2013.01', '2013.03'], ['2013.05', '2013.08'], ['2013.06', '2013.08'], ['2013.08', '2013.10'], ['2013.12', '2014.10'],
      ['2014.10', '2015.01'], ['2014.12', '2015.02'], ['2014.12', '2015.12'], ['2015.03', '2015.07'], ['2015.04', '2015.09'], ['2015.09', '2015.12'], ['2015.12', '2016.03'], ['2016.03', '2016.06'],
      ['2016.07', '2016.08'], ['2016.09', '2016.11'], ['2016.10', '2016.12'], ['2016.11', '2017.01'], ['2016.12', '2017.02'], ['2016.12', '2017.03'], ['2017.02', '2017.05']],
    items: [
    ['S&T모티브 M300 BEV 조립 라인 시스템 구축', '2012.03', '2012.05', 'C#', 'MS-SQL', 'PLC'],
    ['S&T모티브 FCM MES 구축', '2012.07', '2012.12', 'C#', 'MS-SQL', 'PLC'],
    ['일진글로벌·일진베어링 공정 품질 관리 시스템 구축', '2013.05', '2013.10', 'C#', 'MySQL', 'PLC'],
    ['한양정밀 휠타이어 MES 구축', '2013.12', '2014.10', 'C#', 'MS-SQL', 'PLC'],
    ['한국델파이 진천공장 MES 구축', '2014.12', '2015.12', 'C#', 'MS-SQL', 'PLC'],
    ['GKN DriveShaft 조립 라인 시스템 구축', '2015.03', '2015.07', 'C#', 'MS-SQL', 'PLC'],
    ['이래오토모티브 조립 라인 제품 이력 추적 시스템 구축', '2015.12', '2016.03', 'C#', 'MS-SQL'],
    ['이래오토모티브 Caliper 조립 라인 시스템 구축', '2016.03', '2016.06', 'C#', 'MS-SQL', 'PLC'],
    ['효성전기 생산 데이터 수집 시스템 구축', '2016.11', '2017.01', 'C#', 'MS-SQL', 'PLC'],
    ['이래CS 조립 라인 공정 관리 시스템 구축', '2016.12', '2017.03', 'C#', 'MS-SQL', 'PLC']] },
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
    ['다인그룹(한국야금) 전사 EP 구축', '2026.06', null, 'Java · Spring', 'MariaDB', 'SAP RFC(JCo) · SAP 클라우드 OData API', 'Linux · Apache · Tomcat']] }];

// 학업 한 줄: 시작 연월(s)부터 졸업 연월(e)까지 가는 선으로 잇는다
const EDU = { n: '한국방송통신대학교 컴퓨터과학과', d: '회사 다니며 편입', s: '2020.03', e: '2022.02', t: '2022.02 졸업' };

// 회사에서 한 업무 한 줄은 data/projects.json(현재 회사, 이전 경력)에서 시작 연월로 찾는다
const WORK = Object.fromEntries([P.current, ...P.archive.items].map(x => [x.s, (x.short || x.body).replace(/, \d+건$/, '')]));
const $ = s => el.querySelector(s);
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const M = s => { const [y, m] = s.split('.').map(Number); return y * 12 + m - 1; };
const NOW = '2026.12', O = M('2012.01'), END = M('2027.03');
const END_S = '2027.03';
const names = $('#names'), track = $('#track'), scroll = $('#scroll'), chart = $('#chart');
let PX = 0; // 한 달 너비. 화면 폭에 맞추되 좁은 화면은 최소 9px로 두고 가로로 넘긴다
// PAD: 넓은 화면에서 차트 왼쪽에 두는 개발 환경·DB 두 칸의 너비. 어느 회사를 펼쳐도 이 두 칸은 같은 자리다
let PAD = 0;
const fit = () => { PAD = innerWidth > 900 ? (innerWidth > 1100 ? Math.round((scroll.clientWidth - 96) / 3 + 48) : 208) : 0; chart.style.setProperty('--pad', PAD + 'px'); PX = (scroll.clientWidth - PAD) / (END - O); track.style.width = PAD + (END - O) * PX + 'px'; };
const X = s => PAD + (M(s ?? NOW) - O) * PX;
const W = (s, e) => Math.max(12, X(e) - X(s));
// 막대 옆 기간 글자: 왼쪽에 자리가 있으면 막대 앞에, 없으면 막대 뒤에
const ym = (s, w = '재직 중') => s || w;

// 위 열두 해 띠에서 고른 해를 이 표에도 세로 칸으로 비춘다(띠를 직접 만진 뒤부터)
let chartYear = null;
function markYear(y) {
  chartYear = y; const yb = track.querySelector('#yb'); if (!yb) return;
  yb.classList.toggle('on', y != null);
  if (y != null) yb.style.transform = `translateX(${X(y + '.01')}px) scaleX(${Math.max(1, Math.min(X(NOW), X(y + 1 + '.01')) - X(y + '.01'))})`;
  track.querySelectorAll('.years span[data-y]').forEach(sp => sp.classList.toggle('act', +sp.dataset.y === y));
}

function build() {
  fit();
  let nh = '<div class="yh"></div><div class="eh">만든 시스템</div>', th = '<div class="years">';
  for (let y = 2012; y <= 2026; y++) if ((PX * 12 > 96 || (PX * 24 > 54 ? y % 2 === 0 : (y - 2012) % 4 === 0)) && X(NOW) - X(y + '.01') > 96) th += `<span data-y="${y}" style="left:${X(y + '.01')}px">${y}</span>`;
  th += `<span class="nowl" style="left:${X(NOW)}px">지금</span>`;
  let gl = ''; for (let y = 2014; y <= 2026; y += 2) gl += `<i class="yl" style="left:${X(y + '.01')}px"></i>`;
  th += '</div><div class="eras">' + ERA.map(([s, e2, t, a]) => `<span class="${a ? 'apv' : ''}" style="left:${X(s)}px;width:${W(s, e2)}px">${t}</span>`).join('') + '</div>';
  // 프로젝트 줄마다 개발 환경과 DB를 같은 자리에 적는다. 막대가 없는 쪽 빈자리를 쓴다(오른쪽이 좁으면 막대 왼쪽에 붙인다)
  const tk = (c, p) => {
    const t = `<i>${p[3]}</i>${p[4] ? `<i>${p[4]}</i>` : ''}`, pd = `<i class="pp">${p[1]} – ${ym(p[2], '안정화 중')}</i>`;
    // 기간 글자는 막대 바로 왼쪽에. 한 회사 안에서 한 줄이라도 두 칸과 겹치면 그 회사는 모두 막대 오른쪽에 둔다
    const left = c.items.every(q => X(q[1]) - PAD > 132);
    return `<span class="tk" style="left:0">${t}</span>` + (left ? `<span class="tk r pq" style="right:calc(100% - ${X(p[1]) - 12}px)">${pd}</span>` : `<span class="tk pq pr" style="left:${X(p[2]) + 12}px">${pd}</span>`);
  };
  CO.forEach((c, ci) => {
    nh += `<div class="row co${c.dim ? ' dim' : ''}" role="button" tabindex="0" aria-expanded="false" data-c="${ci}"><span class="tw"></span>${c.n}<small>프로젝트 ${c.total ?? c.items.length}건</small><span class="pd">${ym(c.s)} – ${ym(c.e)}</span></div><div class="grp" data-g="${ci}">`;
    th += `<div class="row cor${c.dim ? ' dim' : ''}" data-c="${ci}"><button type="button" tabindex="-1" class="bar co${c.apv ? ' apv' : ''}" data-c="${ci}" style="left:${X(c.s)}px;width:${W(c.s, c.e)}px;transition-delay:${RM ? 0 : ci * 80}ms" aria-label="${c.n} ${ym(c.s)} – ${ym(c.e)}"></button>${(c.all || []).map(a => `<i class="tkm" style="left:${X(a[0])}px"></i>`).join('')}</div><div class="grp" data-g="${ci}">`;
    c.items.forEach((p, pi) => {
      const k = ci + '-' + pi, cls = c.apv ? (p[2] ? ' apv' : ' cur') : '';
      nh += `<div class="row pj${c.dim ? ' dim' : ''}" role="button" tabindex="0" data-k="${k}">${p[0]}</div>`;
      th += `<div class="row${c.dim ? ' dim' : ''}" data-k="${k}">${tk(c, p)}<button type="button" tabindex="-1" class="bar pj${cls}" data-k="${k}" data-s="${M(p[1])}" data-e="${M(p[2] ?? NOW)}" style="left:${X(p[1])}px;width:${W(p[1], p[2])}px;transition-delay:${RM ? 0 : 160 + Math.min(180, pi * 30)}ms" aria-label="${p[0]} ${ym(p[1])} – ${ym(p[2], '안정화 중')}"></button></div>`;
    });
    if (c.more) { nh += `<div class="row pj more">${c.more}</div>`; th += '<div class="row more"></div>'; }
    nh += '</div>'; th += '</div>';
  });
  // 학업: 회사에 다니며 한 편입 과정. 경력 막대보다 가늘고 옅게, 맨 아래 한 줄. 시작·끝 연월을 받으면 그려진다
  if (EDU) { const a = X(EDU.s), b = X(EDU.e);
    nh += `<div class="row edu">${EDU.n}<small>${EDU.d}</small></div>`;
    th += `<div class="row edu"><i class="ebar" style="left:${a}px;width:${b - a}px"></i><span class="elab" style="left:${b + 8}px">${EDU.t}</span></div>`; }
  // 지금 선, 고른 막대의 기간을 세로로 비추는 띠와 기간 글자
  th += `${gl}<i class="yb" id="yb"></i><i class="yx" id="yx"></i><div class="now" style="left:${X(NOW)}px"></div><div class="band" id="band"></div>`;
  names.innerHTML = nh; track.innerHTML = th; markYear(chartYear);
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
  const band = track.querySelector('#band');
  if (!bar || !bar.offsetParent) { band.classList.remove('on'); return; }
  const x = parseFloat(bar.style.left), w = parseFloat(bar.style.width);
  band.style.transform = `translateX(${x}px) scaleX(${w})`; band.classList.add('on');
}

// 설명표
function show(ci, pi) {
  el.querySelectorAll('.on').forEach(e => e.classList.remove('on'));
  chart.querySelectorAll('.det').forEach(d => d.remove());
  const c = CO[ci], dd = (k, v, cls) => v ? `<div${cls ? ` class="${cls}"` : ''}><dt>${k}</dt><dd>${v}</dd></div>` : '';
  let nr, tr, html;
  if (pi == null) {
    nr = names.querySelector(`.co[data-c="${ci}"]`); tr = track.querySelector(`.cor[data-c="${ci}"]`);
    nr.classList.add('on'); track.querySelector(`.bar.co[data-c="${ci}"]`).classList.add('on'); span(sel = track.querySelector(`.bar.co[data-c="${ci}"]`));
    html = (WORK[c.s] && c.items.length > 1 ? dd('업무', e(WORK[c.s])) : '') + dd('프로젝트', c.note ? e(c.note) : `${c.items.length}건`);
  } else {
    const p = c.items[pi], k = ci + '-' + pi;
    nr = names.querySelector(`.pj[data-k="${k}"]`); tr = track.querySelector(`.row[data-k="${k}"]`);
    track.querySelector(`.bar[data-k="${k}"]`).classList.add('on'); nr.classList.add('on'); span(sel = track.querySelector(`.bar[data-k="${k}"]`));
    html = dd('기간', `${ym(p[1])} – ${ym(p[2], '안정화 중')}`, 'mo') + dd('회사', c.n) + dd('역할', c.r) + dd('연동', p[5]) + dd('서버', p[6]) + dd('사용자 수', p[7]);
  }
  nr.insertAdjacentHTML('afterend', `<div class="det"><div class="di${RM ? '' : ' fade'}" aria-live="polite"><dl>${html}</dl></div></div>`);
  tr.insertAdjacentHTML('afterend', '<div class="det"></div>');
  const di = nr.nextElementSibling.firstElementChild; di.style.width = chart.clientWidth + 'px';
  const h = di.offsetHeight + 'px'; nr.nextElementSibling.style.height = h; tr.nextElementSibling.style.height = h;
}

// 기술로 보기: 그 기술을 쓴 프로젝트만 남기고 나머지는 옅게. 값은 CO 에 있는 것만
const TECH = ['Java · Spring', 'C#', 'Oracle', 'MySQL(MariaDB)', 'MS-SQL'];
let tech = null, keep = null;
const opened = () => CO.map((_, i) => names.querySelector(`.co[data-c="${i}"]`).getAttribute('aria-expanded') === 'true');
function filt(v) {
  if (tech == null && v != null) keep = opened();
  tech = v === tech ? null : v;
  $('#tfb').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === tech));
  let n = 0;
  CO.forEach((c, ci) => { let hit = 0;
    c.items.forEach((p, pi) => { const ok = tech == null || p[3] === tech || p[4] === tech || (tech === 'C#' && p[3].startsWith('C#')) || (tech === 'MySQL(MariaDB)' && (p[4] === 'MySQL' || p[4] === 'MariaDB')); if (ok) hit++; chart.querySelectorAll(`.row[data-k="${ci}-${pi}"]`).forEach(r => r.classList.toggle('off', !ok)); });
    chart.querySelectorAll(`.row[data-c="${ci}"]`).forEach(r => r.classList.toggle('off', !hit));
    if (tech != null) { n += hit; toggle(ci, hit > 0, true); } else if (keep) toggle(ci, keep[ci], true);
  });
  $('#tfn').textContent = tech == null ? '' : `차트의 프로젝트 중 ${n}건`;
  if (tech == null) keep = null;
  const on = el.querySelector('.bar.on')?.dataset; if (on?.k) { const [a, b] = on.k.split('-').map(Number); names.querySelector(`.pj[data-k="${on.k}"]`).offsetParent ? show(a, b) : chart.querySelectorAll('.det').forEach(d => d.remove()); } else if (on?.c) show(+on.c);
}
$('#tfb').innerHTML = TECH.map(v => `<button type="button" aria-pressed="false" data-v="${v}">${v}</button>`).join('');
$('#tfb').addEventListener('click', ev => { const b = ev.target.closest('button'); if (b) filt(b.dataset.v); });

function wire() {
  names.querySelectorAll('.co').forEach(h => {
    const i = +h.dataset.c;
    h.onclick = () => { const open = h.getAttribute('aria-expanded') !== 'true'; CO.forEach((_, j) => j !== i && tech == null && toggle(j, false)); toggle(i, open);
      // 접으면 업무 설명도 함께 접는다
      if (open) show(i); else { el.querySelectorAll('.on').forEach(x => x.classList.remove('on')); chart.querySelectorAll('.det').forEach(d => d.remove()); sel = null; band.classList.remove('on'); } };
    h.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); h.onclick(); } };
    h.onmouseenter = () => span(track.querySelector(`.bar.co[data-c="${i}"]`)); h.onmouseleave = () => span(sel);
  });
  track.querySelectorAll('.bar.co').forEach(b => { b.onclick = () => { const i = +b.dataset.c; CO.forEach((_, j) => toggle(j, j === i)); show(i); }; b.onmouseenter = () => span(b); b.onmouseleave = () => span(sel); });
  const pick = k => { const [ci, pi] = k.split('-').map(Number); show(ci, pi); };
  chart.querySelectorAll('[data-k]').forEach(it => {
    if (it.classList.contains('bar') || it.classList.contains('pj')) it.addEventListener('click', () => pick(it.dataset.k));
    if (it.classList.contains('pj')) it.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(it.dataset.k); } });
    const hin = () => { chart.querySelectorAll(`.row[data-k="${it.dataset.k}"]`).forEach(r => r.classList.add('hov')); chart.classList.add('hv'); span(track.querySelector(`.bar[data-k="${it.dataset.k}"]`)); };
    const hout = () => { chart.querySelectorAll('.row.hov').forEach(r => r.classList.remove('hov')); chart.classList.remove('hv'); span(sel); };
    it.addEventListener('mouseenter', hin); it.addEventListener('mouseleave', hout);
    if (it.classList.contains('pj')) { it.addEventListener('focus', hin); it.addEventListener('blur', hout); }
  });
  // 키보드: 위아래로 줄을 옮기고, Esc 는 기술 고르기를 푼다
  names.onkeydown = ev => {
    if (ev.key === 'Escape') { if (tech != null) filt(tech); return; }
    if (ev.key !== 'ArrowDown' && ev.key !== 'ArrowUp') return;
    const rows = [...names.querySelectorAll('.row[tabindex]')].filter(r => r.offsetParent), i = rows.indexOf(document.activeElement);
    if (i < 0) return; ev.preventDefault(); rows[Math.max(0, Math.min(rows.length - 1, i + (ev.key === 'ArrowDown' ? 1 : -1)))].focus();
  };
  // 연도 눈금 위를 가리키면 그 해에 걸친 프로젝트만 남는다(세로선이 따라온다)
  const yrs = track.querySelector('.years'), yx = track.querySelector('#yx');
  yrs.onmousemove = ev => { const x = ev.clientX - track.getBoundingClientRect().left, y = Math.min(2026, Math.max(2012, 2012 + Math.floor(x / PX / 12))), a = y * 12, b = a + 11;
    yx.style.transform = `translateX(${x}px)`; yx.classList.add('on'); yx.dataset.y = y;
    track.querySelectorAll('.bar').forEach(br => { const c = br.dataset.k == null ? CO[+br.dataset.c] : null, s0 = c ? M(c.s) : +br.dataset.s, e0 = c ? M(c.e ?? NOW) : +br.dataset.e, ok = s0 <= b && e0 >= a;
      chart.querySelectorAll(c ? `.row[data-c="${br.dataset.c}"]:not([data-k])` : `.row[data-k="${br.dataset.k}"]`).forEach(r => r.classList.toggle('yoff', !ok)); }); };
  yrs.onmouseleave = () => { yx.classList.remove('on'); chart.querySelectorAll('.yoff').forEach(r => r.classList.remove('yoff')); };
}

// 열두 해 띠: 해를 옮기면 그해의 회사·만든 시스템·프로젝트가 바뀐다. 자료는 아래 간트와 같은 CO·ERA
{ const yr = $('#yr'), Y0 = 2012, Y1 = 2026, o = Y0 * 12, n = (Y1 - Y0 + 1) * 12, nowM = M(NOW) + 1;
  const L = m => ((m - o) / n * 100).toFixed(3) + '%', Wd = (a, b) => ((Math.min(o + n, b) - a) / n * 100).toFixed(3) + '%';
  const eras = ERA.map(([s, e2, t]) => ({ s: M(s), e: e2 ? M(e2) + 1 : nowM, t }));
  const pjs = []; CO.forEach(c => c.items.forEach(p => pjs.push({ c, p, s: M(p[1]), e: p[2] ? M(p[2]) + 1 : nowM })));
  pjs.sort((a, b) => a.s - b.s); const lanes = [];
  const lns = []; CO.forEach(c => c.all ? c.all.forEach(a => lns.push({ s: M(a[0]), e: M(a[1]) + 1 })) : c.items.forEach(p => lns.push({ s: M(p[1]), e: p[2] ? M(p[2]) + 1 : nowM, cur: !p[2] })));
  lns.sort((a, b) => a.s - b.s);
  lns.forEach(a => { let l = lanes.findIndex(x => x <= a.s); if (l < 0) { l = lanes.length; lanes.push(0); } lanes[l] = a.e; a.l = l; });
  const cos = CO.map(c => ({ c, s: M(c.s), e: c.e ? M(c.e) + 1 : nowM }));
  const has = y => cos.some(x => x.s <= y * 12 + 11 && x.e - 1 >= y * 12);
  let ax = ''; for (let y = Y0; y <= Y1; y++) ax += `<span data-y="${y}" class="${(y - Y0) % 4 === 0 ? 'k' : ''}${has(y) ? '' : ' off'}" style="left:${L(y * 12)}">${y}</span>`;
  yr.innerHTML = `<div class="yr-h"><b role="heading" aria-level="2">경력 12년</b><span class="yr-lg"><i class="b"></i>만든 시스템<i class="p"></i>프로젝트</span><button type="button" class="yr-go" id="yrgo">회사별 경력</button></div>
    <div class="yr-s" id="yrs" tabindex="0" role="slider" aria-label="연도" aria-valuemin="${Y0}" aria-valuemax="${Y1}" aria-valuenow="${Y1}">
      <i class="yr-cur" id="yrc"></i>
      <div class="yr-era">${eras.map((x, i) => `<span data-i="${i}" style="left:${L(x.s)};--w:${Wd(x.s, x.e)}">${x.t}</span>`).join('')}</div>
      <div class="yr-band">${eras.map((x, i) => `<i data-i="${i}" style="left:${L(x.s)};width:${Wd(x.s, x.e)}"></i>`).join('')}</div>
      <div class="yr-pj">${lns.map((x, i) => `<i data-i="${i}" class="${x.cur ? 'cur' : ''}" style="left:${L(x.s)};width:${Wd(x.s, x.e)};top:${44 + x.l * 7}px"></i>`).join('')}</div>
      <i class="yr-now" style="left:${L(nowM)}"></i><span class="yr-nowl">지금</span>
      <div class="yr-ax">${ax}</div>
    </div>
    <div class="yr-b"><div class="yr-r" id="yrr" aria-live="polite"></div><p class="yr-hint"><span class="yr-hm">띠에 마우스를 올리거나 ← → 키를 누르면 그해에 한 일이 나옵니다.</span><span class="yr-ht">띠를 누르거나 끌면 그해에 한 일이 나옵니다.</span></p></div>`;
  const s = $('#yrs'), rd = $('#yrr'), cur = $('#yrc'); let pin = Y1, at = null, mx = 0, hold = false, measuring = false, gh = false;
  // 읽기 줄 높이가 달라질 때 아래 구역은 자리만 바로 옮기고, 눈에는 200ms 동안 미끄러져 보이게 한다
  const slide = d => { if (!d || RM || measuring) return; const a = []; for (let x = yr.nextElementSibling; x; x = x.nextElementSibling) a.push(x); const f = document.getElementById('foot'); if (f) a.push(f);
    a.forEach(x => x.animate([{ transform: `translateY(${d}px)` }, { transform: 'none' }], { duration: 200, easing: 'cubic-bezier(.2,0,0,1)' })); };
  // 좁은 화면이나 터치 화면에서는 마우스로 해를 훑는 동안에만 가장 긴 해의 높이를 잡아 둔다(훑는 동안 아래가 출렁이지 않게). 마우스가 띠를 벗어나면 고른 해의 높이로 돌아간다
  const fixH = () => matchMedia('(hover:hover) and (pointer:fine) and (min-width:901px)').matches;   // 마우스를 쓰는 넓은 화면에서는 띠에 마우스를 올리고 내려도 아래 구역이 움직이지 않게 높이를 늘 잡아 둔다
  const reserve = on => { if (!on && fixH()) return; if (hold === on) return; hold = on; const h0 = rd.offsetHeight; rd.style.minHeight = on ? mx + 'px' : ''; slide(h0 - rd.offsetHeight); };
  const uniq = a => [...new Set(a.filter(Boolean))];
  function set(y) {
    if (y === at) return; const first = at == null; at = y; const a = y * 12, b = a + 11, hit = x => x.s <= b && x.e - 1 >= a;
    cur.style.transform = `translateX(${(y - Y0) * 100}%)`; cur.classList.remove('nil');
    if (!first && !measuring) markYear(y);
    yr.querySelectorAll('.yr-era span,.yr-band i').forEach(x => x.classList.toggle('act', hit(eras[+x.dataset.i])));
    yr.querySelectorAll('.yr-pj i').forEach(x => x.classList.toggle('act', hit(lns[+x.dataset.i])));
    yr.querySelectorAll('.yr-ax span').forEach(x => { x.classList.toggle('act', +x.dataset.y === y); x.classList.toggle('nb', Math.abs(+x.dataset.y - y) === 1); });
    const cs = cos.filter(hit).map(x => x.c), ps = pjs.filter(hit), es = eras.filter(hit);
    const part = cs.filter(c => (c.total ?? c.items.length) > c.items.length).map(c => `${e(c.n)} 프로젝트 ${c.total}건 중 ${c.items.length}건을 적었습니다.`).join(' ');
    const pl = ps.length ? `<ul>${ps.map(x => `<li${x.p[2] ? '' : ' class="now"'}>${e(x.p[0])}</li>`).join('')}</ul>${part ? `<small>${part}</small>` : ''}` : `이 해에는 표시한 프로젝트가 없습니다.${part ? ` ${part}` : ''}`;
    const tech = uniq(ps.flatMap(x => [x.p[3], x.p[4]])).join(', ');
    const h0 = first ? 0 : rd.offsetHeight;
    rd.innerHTML = `<p class="y">${y}${y === Y1 ? '<span>지금</span>' : ''}</p>
      <dl><dt>회사</dt><dd>${cs.map(c => e(c.n)).join(' · ')}<small>${uniq(cs.map(c => c.r)).map(e).join(' · ')}</small></dd></dl>
      <dl><dt>프로젝트</dt><dd>${pl}</dd></dl>
      <dl><dt>만든 시스템</dt><dd>${es.map(x => e(x.t)).join(' · ')}</dd>${tech ? `<dt>개발 환경 · DB</dt><dd>${e(tech)}</dd>` : ''}</dl>`;
    if (!first) slide(h0 - rd.offsetHeight);
    s.setAttribute('aria-valuenow', y); s.setAttribute('aria-valuetext', `${y}년 ${cs.map(c => c.n).join(', ')}`);
    if (!first && !RM) { rd.classList.remove('sw'); void rd.offsetWidth; rd.classList.add('sw'); }
  }
  const yAt = ev => { const r = s.getBoundingClientRect(); return Math.max(Y0, Math.min(Y1, Y0 + Math.floor((ev.clientX - r.left) / r.width * (Y1 - Y0 + 1)))); };
  let drag = false;
  s.addEventListener('pointerdown', ev => { if (ev.pointerType === 'mouse') return; drag = true; const y = yAt(ev); if (has(y)) { pin = y; set(y); } });
  ['pointerup', 'pointercancel'].forEach(t => s.addEventListener(t, () => { drag = false; }));
  // 일한 기록이 없는 해: 내용은 그대로 두고 빈 테두리만 그 해로 옮겨 가 「여기는 비어 있다」를 알린다
  const ghost = y => { cur.style.transform = `translateX(${(y - Y0) * 100}%)`; cur.classList.add('nil'); gh = true; };
  s.addEventListener('pointermove', ev => { const y = yAt(ev); if (!has(y)) { if (ev.pointerType === 'mouse') ghost(y); return; } if (gh) { gh = false; if (y === at) { cur.style.transform = `translateX(${(y - Y0) * 100}%)`; cur.classList.remove('nil'); } } if (ev.pointerType === 'mouse') set(y); else if (drag) { pin = y; set(y); } });
  $('#yrgo').addEventListener('click', () => { const g = el.querySelector('.gt'); g.scrollIntoView({ block: 'start' }); const h = g.querySelector('h2, .head b') || g; h.tabIndex = -1; h.focus({ preventScroll: true }); });
  s.addEventListener('pointerenter', ev => { if (ev.pointerType === 'mouse') reserve(true); });
  s.addEventListener('pointerleave', ev => { if (ev.pointerType === 'mouse') { if (gh) { gh = false; cur.style.transform = `translateX(${(at - Y0) * 100}%)`; cur.classList.remove('nil'); } set(pin); reserve(false); } });
  s.addEventListener('click', ev => { const y = yAt(ev); if (has(y)) { pin = y; set(y); } });
  s.addEventListener('keydown', ev => { const d = ev.key === 'ArrowRight' ? 1 : ev.key === 'ArrowLeft' ? -1 : 0;
    if (ev.key === 'Home') pin = Y0; else if (ev.key === 'End') pin = Y1; else if (!d) return;
    else { let y = pin + d; while (y >= Y0 && y <= Y1 && !has(y)) y += d; if (y < Y0 || y > Y1) { ev.preventDefault(); return; } pin = y; }
    ev.preventDefault(); set(pin); });
  // 가장 긴 해의 높이를 재 둔다
  const fit = () => { const keep = at; measuring = true; rd.style.minHeight = ''; mx = 0; for (let y = Y0; y <= Y1; y++) if (has(y)) { at = null; set(y); mx = Math.max(mx, rd.offsetHeight); } at = null; set(keep ?? Y1); measuring = false; hold = hold || fixH(); rd.style.minHeight = hold ? mx + 'px' : ''; rd.classList.remove('sw'); };
  set(Y1); fit(); document.fonts?.ready.then(() => { if (yr.isConnected) fit(); }); let fw = innerWidth; addEventListener('resize', () => { if (!yr.isConnected || innerWidth === fw) return; fw = innerWidth; fit(); });
}

// 처음: 코비젼만 펼치고 지금 프로젝트를 고른 채, 막대가 왼쪽부터 자란다. 좁은 화면은 오른쪽 끝(지금)을 보여 준다
build(); wire();
CO.forEach((_, i) => toggle(i, i === 3, i !== 3)); show(3, 5);
// 등장이 끝나면 막대의 지연을 지운다(마우스를 올렸을 때의 반응이 늦지 않게)
setTimeout(() => track.querySelectorAll('.bar').forEach(b => b.style.transitionDelay = ''), 1100);
if (scroll.scrollWidth > scroll.clientWidth + 4) scroll.scrollLeft = scroll.scrollWidth;
requestAnimationFrame(() => requestAnimationFrame(() => chart.classList.remove('pre')));
let rt; const onR = () => { if (!chart.isConnected) { removeEventListener('resize', onR); return; } clearTimeout(rt); rt = setTimeout(() => {
  const open = CO.map((_, i) => names.querySelector(`.co[data-c="${i}"]`).getAttribute('aria-expanded') === 'true');
  const sel = el.querySelector('.bar.on')?.dataset, tv = tech; build(); wire(); chart.classList.remove('pre');
  open.forEach((o, i) => toggle(i, o, true)); if (sel?.k) { const [a, b] = sel.k.split('-').map(Number); show(a, b); } else if (sel?.c) show(+sel.c);
  if (tv != null) { tech = null; keep = null; filt(tv); }
}, 150); }; addEventListener('resize', onR);
  }
});
