// 홈: H3 「경력 축」 (2026-12-11 사용자 결정, 원본 drafts/layouts/home2/H3.html · 문장은 한국어 전문가 검토 통과본)
window.views = Object.assign(window.views || {}, {
  async home(el, _, ctx) {
    el.innerHTML = `<div class="hm">
  <section class="in intro" aria-labelledby="who">
    <div class="l">
      <h1 id="who" tabindex="-1">이민주</h1>
      <p class="role">그룹웨어 전자결재 파트 PL, 경력 12년 개발자</p>

      <p class="mail"><span class="nw" id="mailtxt"></span><button class="copy" type="button">복사</button></p>

    </div>
    <div class="r">
      <div class="say">
        <p>그룹웨어 솔루션 구축 프로젝트에서 전자결재 파트를 담당합니다.</p>
        <p>프로젝트 기간 동안 고객사의 요구사항에 따라 시스템을 커스터마이징합니다.</p>
        <p>고객사가 쓰던 결재 시스템을 분석해 결재 기능과 프로세스를 설계하고 개발합니다. 결재 문서를 새 시스템으로 이관하는 일도 맡습니다.</p>
      </div>
      <p class="go"><a href="#/apv/done">사례 보기</a><a href="#/bbs/log">업무일지</a><a href="#/cal/career">경력</a></p>
    </div>
  </section>

  <section class="dark" aria-labelledby="tl-h">
    <div class="in">
      <h2 id="tl-h">경력 12년. 막대 길이는 실제 기간입니다.</h2>
      <div class="ov">
        <div class="tr">
          <div class="num" style="left:1.11%"><b>8년</b><span>제조 업무 시스템</span></div>
          <div class="num r" style="left:73.33%"><b>4년</b><span>그룹웨어 전자결재</span></div>
          <button type="button" class="era mfg co" data-c="find" aria-pressed="false" aria-label="파인드정보기술 2012.03–2017.06 프로젝트 보기" style="left:1.11%;width:35.56%"></button>
          <button type="button" class="era mfg co" data-c="hn" aria-pressed="false" aria-label="에이치엔이노밸리 2019.03–2021.09 프로젝트 보기" style="left:47.78%;width:17.22%"></button>
          <button type="button" class="era mfg co" data-c="free" aria-pressed="false" aria-label="프리랜서 2021.09–2022.01 프로젝트 보기" style="left:65%;width:2.22%"></button>
          <button type="button" class="era apv co" data-c="cov" aria-pressed="true" aria-label="코비젼 2023.01–지금 프로젝트 보기" style="left:73.33%;width:26.67%"></button>
        </div>
        <div class="yrs" aria-hidden="true"><span style="left:0">2012</span><span style="left:13.33%">2014</span><span style="left:26.67%">2016</span><span style="left:40%">2018</span><span style="left:53.33%">2020</span><span style="left:66.67%">2022</span><span style="left:80%">2024</span><span style="left:93.33%">2026</span></div>
      </div>
      <p class="sr" style="position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)">제조 업무 시스템 8년: 파인드정보기술 2012.03–2017.06, 에이치엔이노밸리 2019.03–2021.09, 프리랜서 2021.09–2022.01. 그룹웨어 전자결재 4년: 코비젼 2023.01–지금.</p>
      <svg class="zoom" viewBox="0 0 1000 36" preserveAspectRatio="none" aria-hidden="true"><line id="z1" y1="0" y2="36" x2="0" vector-effect="non-scaling-stroke"/><line id="z2" y1="0" y2="36" x2="1000" vector-effect="non-scaling-stroke"/></svg>
      <p class="zh" id="zh" aria-live="polite"></p>
      <ol class="prj" id="prj"></ol>
      <div class="yrs z" id="zy" aria-hidden="true"></div>
      <div class="det" id="det" aria-live="polite"></div>
      <p class="note">비어 있는 기간(2017–2019, 2022)은 개인 사정으로 쉬었고, 2022년에 한국방송통신대학교 학위 과정을 마쳤습니다.</p>
    </div>
  </section>

  <section class="in res" aria-labelledby="r-h">
    <h2 id="r-h">옮긴 결재 문서의 조회 시간을 줄였습니다</h2>
    <p>다인그룹 EP 구축(2026)에서 옮긴 문서가 많아 첫 조회와 제목 검색이 느렸습니다. 조회 쿼리와 인덱스를 제가 직접 고쳤습니다. 선의 길이는 실제 시간 비율입니다.</p>
    <div class="obj mem" id="memobj" aria-hidden="true"></div>
    <div class="cmp">
      <div>
        <h3>이관 문서함 첫 조회</h3>
        <p class="c">운영 서버에서 쟀습니다. 개선 전은 문서 6.7만 건인 사용자, 개선 후는 2.7만 건인 사용자 기준입니다.</p>
        <div class="bars">
          <div class="old"><span>이전</span><p><i style="--k:1"></i><b>71초</b></p></div>
          <div class="now"><span>지금</span><p><i style="--k:.0211"></i><b>1.5초</b></p></div>
        </div>
      </div>
      <div>
        <h3>제목 검색, 같은 사용자(6.7만 건)</h3>
        <p class="c">운영 서버에서 쟀습니다. 사용자마다 검색용 테이블을 따로 두고 매일 맞춰 두도록 바꿨습니다.</p>
        <div class="bars">
          <div class="old"><span>이전</span><p><i style="--k:.9718"></i><b>69초</b></p></div>
          <div class="now"><span>지금</span><p><i style="--k:.0014"></i><b>0.1초</b></p></div>
        </div>
      </div>
    </div>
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
    const document = el.ownerDocument;
    // 위 막대(회사)를 누르면 아래가 그 회사 기간으로 확대되고 프로젝트가 나옴. 프로젝트를 누르면 바로 아래에 내용이 열림
  // 프로젝트마다 같은 정보만: 이름, 기간, 역할, 언어·프레임워크, DB, 연동 (출처: Word 이력서 「주요 프로젝트」)
  const C = {
    find: { n: '파인드정보기술', r: '개발자', s: [2012, 3], e: [2017, 6], note: '모두 23건이고, 아래는 대표 4건입니다.', items: [
      ['S&T모티브 FCM MES 구축', [2012, 7], [2012, 12], 'C#', 'MS-SQL', '설비 PLC'],
      ['한양정밀 휠타이어 MES 구축', [2013, 12], [2014, 10], 'C#', 'MS-SQL', '설비 PLC'],
      ['한국델파이 진천공장 MES 구축', [2014, 12], [2015, 12], 'C#', 'MS-SQL', '설비 PLC'],
      ['GKN DriveShaft 조립 라인 시스템 구축', [2015, 3], [2015, 7], 'C#', 'MS-SQL', '설비 PLC']] },
    hn: { n: '에이치엔이노밸리', r: '개발자', s: [2019, 3], e: [2021, 9], items: [
      ['현대일렉트릭 ERP 구축 레거시 시스템 연동', [2019, 3], [2019, 6], 'C# · .NET', 'Oracle'],
      ['현대중공업 엔진 통합정보서비스 시스템 업그레이드', [2019, 6], [2019, 8], 'C# · .NET', 'Oracle'],
      ['NVH코리아 체코·폴란드 법인 생산관리 시스템 구축', [2019, 9], [2019, 11], 'C# · .NET', 'MS-SQL'],
      ['현대중공업 특수선 NexOS 고도화', [2019, 12], [2020, 7], 'C# · .NET', 'Oracle'],
      ['NOS 광주공장 생산관리 시스템 구축', [2020, 7], [2021, 2], 'C# · .NET', 'MS-SQL'],
      ['현대건설기계 자동창고 관리 시스템 구축', [2021, 3], [2021, 9], 'C# · .NET', 'MS-SQL'],
      ['현대중공업 엔진 SCM 구축', [2021, 4], [2021, 9], 'C# · .NET', 'Oracle']] },
    free: { n: '프리랜서', r: '개발자', s: [2021, 9], e: [2022, 1], items: [
      ['현대중공업 특수선 작업표준체계 시스템 구축', [2021, 9], [2022, 1], 'C# · .NET']] },
    cov: { n: '코비젼', r: '전자결재 파트 PL', s: [2023, 1], e: [2026, 12], items: [
      ['포스코인터내셔널 그룹웨어 개편 구축', [2023, 3], [2024, 3], 'Java · Spring', 'Oracle'],
      ['엔켐 차세대 그룹웨어 구축', [2024, 4], [2024, 7], 'Java · Spring', 'MySQL'],
      ['SK하이닉스 NDTM 통합결재 구축', [2024, 7], [2025, 7], 'C# · .NET', 'Oracle'],
      ['SK하이닉스 전임직 시차출퇴근제 도입', [2025, 8], [2025, 10], 'C# · .NET', 'Oracle'],
      ['이화다이아몬드공업 그룹웨어 구축', [2025, 12], [2026, 5], 'Java · Spring', 'Oracle'],
      ['다인그룹(한국야금) 전사 EP 구축', [2026, 6], null, 'Java · Spring', 'MariaDB']] }
  };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const ym = a => a[0] + '.' + String(a[1]).padStart(2, '0');
  const mo = a => a[0] * 12 + a[1] - 1;
  const prj = el.querySelector('#prj'), det = el.querySelector('#det'), zh = el.querySelector('#zh'), zy = el.querySelector('#zy');
  const cos = [...el.querySelectorAll('.ov .co')];
  const dli = document.createElement('li'); dli.className = 'dli';
  let cur = null;
  const pick = (k, focus) => {
    const bs = [...prj.querySelectorAll('button')];
    bs.forEach((b, j) => b.setAttribute('aria-pressed', j === k ? 'true' : 'false'));
    const [t, s, e, lang, db, etc] = C[cur].items[k];
    const spec = [['개발 환경', lang], ['DB', db], ['연동', etc]].filter(x => x[1]).map(([h, v]) => `<dt>${h}</dt><dd>${esc(v)}</dd>`).join('');
    det.innerHTML = `<p class="p">${esc(ym(s))} – ${e ? esc(ym(e)) : '안정화 중'}<br>${esc(C[cur].r)}</p><div><p class="t">${esc(t)}</p><dl class="spec">${spec}</dl></div>`;
    det.classList.remove('fade'); void det.offsetWidth; det.classList.add('fade');
    dli.appendChild(det); bs[k].closest('li').after(dli);
    if (focus) bs[k].focus();
  };
  const show = c => {
    cur = c; const G = C[c], s0 = mo(G.s), span = mo(G.e) - s0 + 1;
    cos.forEach(b => b.setAttribute('aria-pressed', b.dataset.c === c ? 'true' : 'false'));
    const ob = cos.find(b => b.dataset.c === c);
    el.querySelector('#z1').setAttribute('x1', parseFloat(ob.style.left) * 10);
    el.querySelector('#z2').setAttribute('x1', (parseFloat(ob.style.left) + parseFloat(ob.style.width)) * 10);
    zh.innerHTML = `<b>${esc(G.n)}</b><span>${esc(ym(G.s))} – ${c === 'cov' ? '지금' : esc(ym(G.e))}</span>${G.note ? `<span>${esc(G.note)}</span>` : ''}`;
    prj.setAttribute('aria-label', `${G.n} 프로젝트 ${G.items.length}건`);
    prj.innerHTML = G.items.map(([t, s, e], k) => {
      const l = (mo(s) - s0) / span * 100, w = Math.max(1.5, ((e ? mo(e) : mo(G.e)) - mo(s) + 1) / span * 100);
      const cls = [l + w > 60 ? 'end' : '', c === 'cov' && !e ? 'now' : ''].join(' ').trim();
      return `<li style="--l:${l.toFixed(2)}%;--w:${w.toFixed(2)}%" class="${cls}"><button type="button" aria-pressed="false" data-k="${k}"><span class="lb">${esc(t)}<small>${esc(ym(s))}–${e ? esc(ym(e)) : '안정화 중'}</small></span><span class="bar"></span></button></li>`;
    }).join('');
    const ticks = []; for (let y = G.s[0] + (G.s[1] > 1 ? 1 : 0); y <= G.e[0]; y++) ticks.push(y);
    zy.innerHTML = `<span style="left:0">${G.s[1] > 1 ? esc(ym(G.s)) : G.s[0]}</span>` + ticks.filter(y => y !== G.s[0]).map(y => `<span style="left:${((y * 12 - s0) / span * 100).toFixed(2)}%">${y}</span>`).join('');
    const bs = [...prj.querySelectorAll('button')];
    bs.forEach((b, k) => {
      b.addEventListener('click', () => pick(k));
      b.addEventListener('keydown', ev => {
        if (ev.key === 'ArrowRight' || ev.key === 'ArrowDown') { ev.preventDefault(); pick((k + 1) % bs.length, true); }
        if (ev.key === 'ArrowLeft' || ev.key === 'ArrowUp') { ev.preventDefault(); pick((k + bs.length - 1) % bs.length, true); }
      });
    });
    pick(G.items.length - 1);
  };
  cos.forEach(b => b.addEventListener('click', () => show(b.dataset.c)));
  show('cov');
  window.mountObject(el.querySelector('#memobj'), ctx, 'f');
  }
});
