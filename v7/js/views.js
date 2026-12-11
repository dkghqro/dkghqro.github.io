// 화면 모양. site.json 메뉴의 "view" 값이 아래 함수 이름입니다.
// 모든 글은 data/*.json 에서 옵니다. 여기에 사실 문장을 직접 쓰지 않습니다.
// 원칙: 한 화면에 주인공 하나. 초록(--acc)은 한 화면에 한 곳.
(() => {
const e = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const status = p => /중$/.test(p.period) ? '진행' : '완료';
const startOf = p => (p.period.match(/\d{4}\.\d{2}/) || ['0000.00'])[0];
// 문서번호: 시작 시기 순으로, 해마다 01부터
const numberize = (items, prefix, when) => {
  const by = {};
  [...items].sort((a, b) => when(a).localeCompare(when(b))).forEach(x => {
    const y = when(x).slice(0, 4); by[y] = (by[y] || 0) + 1; x._no = `${prefix}-${y}-${String(by[y]).padStart(2, '0')}`;
  });
  return items;
};
const fig = x => x.type === 'video'
  ? `<figure><video src="${e(x.src)}" controls muted playsinline preload="metadata"></video><figcaption>${e(x.cap)}</figcaption></figure>`
  : `<figure><img src="${e(x.src)}" alt="${e(x.cap)}" loading="lazy" decoding="async"><figcaption>${e(x.cap)}</figcaption></figure>`;
const prevNext = (items, i, base, label) => {
  const p = items[i - 1], n = items[i + 1];
  if (!p && !n) return '';
  return `<nav class="pn" aria-label="이전·다음 문서">${p ? `<a href="${base}/${p.id}"><span>이전 문서</span><span>${e(label(p))}</span></a>` : ''}${n ? `<a href="${base}/${n.id}"><span>다음 문서</span><span>${e(label(n))}</span></a>` : ''}</nav>`;
};
// "71초 → 1.5초" 를 실제 비율의 선 두 개로
const parseRatio = s => { const m = String(s || '').match(/([\d.,]+)\s*(초|ms|분)\s*→\s*([\d.,]+)\s*(초|ms|분)/); return m && { a: m[1] + m[2], b: m[3] + m[4], w: parseFloat(m[3].replace(/,/g, '')) / parseFloat(m[1].replace(/,/g, '')) }; };
const ratioBlock = (r, note) => r ? `<p class="big"><span class="nw">${e(r.a)}</span><em>→</em><span class="nw">${e(r.b)}</span></p>
  <div class="ratio" data-ratio><div><span>이전</span><i style="--w:1"></i></div><div class="now"><span>지금</span><i style="--w:${Math.max(.006, r.w)}"></i></div>
  <p>선의 길이는 실제 시간 비율입니다.${note ? ' ' + e(note) : ''}</p></div>` : '';
const playRatio = el => { const r = el.querySelector('[data-ratio]'); if (r) requestAnimationFrame(() => requestAnimationFrame(() => r.classList.add('go'))); };
const mine = who => /나/.test(who);

// 오브제: 한 번 띄운 것은 화면 밖 보관함에 두었다가 다시 꺼냄(다시 불러오지 않음)
const KEEP = 'moveBefore' in Element.prototype;
const pool = { el: null, map: new Map() };
const poolEl = () => pool.el || (pool.el = Object.assign(document.createElement('div'), { id: 'obj-pool', inert: true }), pool.el.setAttribute('aria-hidden', 'true'),
  pool.el.style.cssText = 'position:fixed;left:-10000px;top:0;width:0;height:0;visibility:hidden;pointer-events:none', document.body.append(pool.el), pool.el);
async function mountObject(box, ctx, id, extra = '') {
  const lab = await ctx.load('lab');
  const o = lab.items.find(x => x.id === id); if (!o || !box) return null;
  const key = id + extra;
  let f = KEEP && pool.map.get(key);
  const post = type => { try { f.contentWindow.postMessage({ type }, '*'); } catch {} };
  let gone = false;
  if (f) { pool.map.delete(key); f.style.width = f.style.height = ''; box.moveBefore(f, null); f.classList.add('in'); }
  else {
    f = document.createElement('iframe'); f.title = o.t;
    f.addEventListener('load', () => f.classList.add('in'), { once: true });
    setTimeout(() => { const go = () => { if (!gone) { f.src = o.path + '?embed=1' + extra; box.appendChild(f); } };
      'requestIdleCallback' in window ? requestIdleCallback(go, { timeout: 600 }) : go(); }, ctx.reduced?.matches ? 0 : 320);
  }
  let on = true, vis = !document.hidden;
  const sync = () => post(on && vis ? 'resume' : 'pause');
  const io = new IntersectionObserver(es => { on = es[0].isIntersecting; sync(); }); io.observe(box);
  const vc = () => { vis = !document.hidden; sync(); }; document.addEventListener('visibilitychange', vc);
  ctx.onLeave(() => {
    gone = true; io.disconnect(); document.removeEventListener('visibilitychange', vc);
    if (KEEP && f.isConnected && f.getAttribute('src') && box.clientWidth) { post('pause'); f.style.width = box.clientWidth + 'px'; f.style.height = box.clientHeight + 'px'; poolEl().moveBefore(f, null); pool.map.set(key, f); }
    else { f.src = 'about:blank'; f.remove(); }
  });
  return o;
}

window.mountObject = mountObject;
window.views = Object.assign(window.views || {}, {

  // 홈: 제목 → 오브제 → 조용한 위젯 세 개 (경력 표현은 재설계 중, 공개본과 같은 상태)
  async home(el, _, ctx) {
    const s = ctx.site, L = await ctx.load('logs'), T = await ctx.load('timeline'), lab = await ctx.load('lab');
    const o = lab.items.find(x => x.id === s.featured) || {};
    const logs = ctx.visible(L.items).slice(0, 3);
    const from = +T.from, span = (+T.to - from + 1) * 12;
    const pos = ym => { const [y, m] = ym.split('.').map(Number); return ((y - from) * 12 + (m - 1)) / span * 100; };
    const yrs = []; for (let y = from; y <= +T.to; y += 4) yrs.push(y);
    el.innerHTML = `
      <section class="hero">
        <p class="who">${e(s.role)}</p>
        <h1>${e(s.title)}</h1>
        <p>${e(s.lead)}</p>
      </section>
      <figure class="stage" id="hs"><figcaption>${e(o.t)} · ${e(o.d)}</figcaption></figure>
      <section class="wg" aria-label="요약">
        <div><h2>결재 현황 <a href="#/apv/done">결재함</a></h2>
          <div class="cnt">${[['todo', '미결'], ['doing', '진행'], ['done', '완료']].map(([k, t]) => `<a href="#/apv/${k}"><b>${ctx.counts[k] || 0}</b><span>${t}</span></a>`).join('')}</div></div>
        <div class="mini"><h2>최근 업무일지 <a href="#/bbs/log">전체</a></h2>
          ${logs.map(x => `<a href="#/bbs/log/${e(x.id)}"><span class="t">${e(x.title)}</span><small>${e(x.result)}</small></a>`).join('')}</div>
        <div><h2>일정 <a href="#/me/time">${e(T.from)} – ${e(T.to)}</a></h2>
          <div class="span">${T.eras.filter(x => x.k !== 'rest').map(x => `<i class="${x.k === 'apv' ? 'g' : ''}" style="left:${pos(x.s)}%;width:${Math.max(.8, pos(x.e) - pos(x.s))}%" title="${e(x.t)}"></i>`).join('')}</div>
          <div class="yrs">${yrs.map(y => `<span>${y}</span>`).join('')}</div>
          <p class="cap" style="margin-top:12px">${e(T.title)}</p></div>
      </section>`;
    mountObject(el.querySelector('#hs'), ctx, s.featured, '&bare=1');
  },

  // 전자결재 > 미결함·진행함·완료함 → 문서
  async box(el, _, ctx) {
    const P = await ctx.load('projects'), L = await ctx.load('logs');
    const all = numberize(ctx.visible(P.items), '전자결재', startOf);
    const mineBox = p => ctx.boxOf(p) === ctx.m.box;
    const doc = all.find(x => x.id === ctx.sub);
    if (doc) {
      const list = all.filter(x => ctx.boxOf(x) === ctx.boxOf(doc)).sort((a, b) => startOf(b).localeCompare(startOf(a)));
      const i = list.indexOf(doc);
      const logs = doc.logs ? ctx.visible(L.items).filter(l => doc.logs.includes(l.id)) : [];
      const rows = [['기간', e(doc.period)], ['역할', e(doc.role)], ['내용', e(doc.body)]];
      if (doc.scope?.length) rows.push(['맡은 일', `<ul>${doc.scope.map(x => `<li>${e(x)}</li>`).join('')}</ul>`]);
      el.innerHTML = `<article class="doc">
        <p class="no"><a href="${ctx.base}">${e(ctx.m.name)}</a> · ${e(doc._no)}</p>
        <h1>${e(doc.name)}</h1>
        <p class="meta">${e(doc.period)} · ${status(doc)}</p>
        <dl class="kv">${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>
        ${logs.length ? `<h2 class="sec">관련 업무일지</h2><div class="rows">${logs.map(l => `<a class="r" href="#/bbs/log/${e(l.id)}" style="grid-template-columns:minmax(0,1fr) auto"><span class="t">${e(l.title)}</span><span class="dt">${e(l.result)}</span></a>`).join('')}</div>` : ''}
        ${doc.files?.length ? `<ul class="attach">${doc.files.map((f, k) => `<li>붙임 ${k + 1}. ${e(f.cap)} 1부.</li>`).join('')}</ul>${doc.files.map(fig).join('')}` : ''}
      </article>
      ${prevNext(list, i, ctx.base, x => x.name)}`;
      return;
    }
    const items = all.filter(mineBox).sort((a, b) => startOf(b).localeCompare(startOf(a)));
    el.innerHTML = `<h1 class="ph">${e(ctx.m.name)}</h1>
      ${ctx.m.box === 'done' || ctx.m.box === 'doing' ? `<p class="note">${e(P.title)}</p>` : ''}
      <div class="rows">
        <div class="h"><span>문서번호</span><span>제목</span><span>기간</span><span>상태</span></div>
        ${items.length ? items.map(x => `<a class="r" data-id="${e(x.id)}" href="${ctx.base}/${e(x.id)}"><span class="no">${e(x._no)}</span><span class="t" title="${e(x.name)}">${e(x.name)}</span><span class="dt">${e(x.period)}</span><span class="st${status(x) === '진행' ? ' on' : ''}">${status(x)}</span></a>`).join('')
          : `<p class="empty">결재할 문서가 없습니다.</p>`}
      </div>
      ${ctx.m.box === 'done' && P.archive ? `<h2 class="sec">보관함 · ${e(P.archive.title.replace(/^이전 경력:\s*/, ''))}</h2>
        <div class="rows">${P.archive.items.map(x => `<div class="r"><span class="no">${e(x.name)}</span><span class="t" title="${e(x.body)}">${e(x.body)}</span><span class="dt">${e(x.period)}</span><span class="st">완료</span></div>`).join('')}</div>` : ''}`;
  },

  // 전자결재 > 결재 흐름: 운영 요청 한 건의 처리 순서(원본에 없던 「결재 한 건이 지나가는 길」 5단계는 2026-12-11 사용자 결정으로 뺌)
  async flow(el, _, ctx) {
    const L = await ctx.load('logs');
    el.innerHTML = `<h1 class="ph">${e(L.title)}</h1>
      <p class="note">${e(L.note)}</p>
      <div class="line6" role="list">${L.steps.map(s => `<div role="listitem" class="${s.who === '나' ? 'me' : ''}"><div class="h">${e(s.t)}</div><div class="s">${s.who === '나' ? '<b>나</b>' : e(s.who)}</div><div class="d">${e(s.d)}</div></div>`).join('')}</div>
      <p class="cap" style="margin-top:12px">${e(L.verify)}</p>`;
  },

  // 전자결재 > 시스템 구성
  async sys(el, _, ctx) {
    const S = await ctx.load('systems');
    const N = Object.fromEntries(S.nodes.map(n => [n.id, n]));
    const node = id => { const n = N[id]; return n ? `<button type="button" class="node${n.me ? ' me' : ''}" data-id="${n.id}" aria-pressed="false"><b>${e(n.t)}</b><span>${e(n.d)}</span></button>` : ''; };
    el.innerHTML = `<h1 class="ph">${e(S.title)}</h1><p class="note">${e(S.note)}</p>
      <div class="org">
        <div class="org-row">${node('user')}</div>
        <div class="org-row">${node('web')}</div>
        <div class="org-row">${node('was')}${node('deploy')}</div>
        <div class="org-row">${node('db')}${node('search')}${node('erp')}</div>
      </div>
      <div class="nodeinfo" id="ni" aria-live="polite"></div>`;
    const ni = el.querySelector('#ni');
    const show = (id, scroll) => {
      el.querySelectorAll('.node').forEach(x => x.setAttribute('aria-pressed', x.dataset.id === id));
      const n = N[id];
      ni.innerHTML = `<dl class="kv" style="margin-top:0"><dt>${e(n.t)}</dt><dd>${e(n.d)}</dd>
        ${n.mine.length ? `<dt>제가 한 일</dt><dd>${n.mine.map(e).join(', ')}</dd>` : ''}
        ${n.other.length ? `<dt>다른 담당</dt><dd>${n.other.map(e).join(', ')}</dd>` : ''}</dl>`;
      if (scroll && innerWidth < 900) ni.scrollIntoView({ block: 'nearest', behavior: ctx.reduced.matches ? 'auto' : 'smooth' });
    };
    el.querySelectorAll('.node').forEach(b => b.addEventListener('click', () => show(b.dataset.id, true)));
    show('was');
  },

  // 게시판 > 업무일지: 목록 → 일지 한 장(주인공은 결과 숫자)
  async log(el, _, ctx) {
    const L = await ctx.load('logs'), P = await ctx.load('projects');
    const vis = ctx.visible(L.items);
    // 목록 순서(위가 최근)대로 번호: 맨 위가 가장 큰 번호
    const items = numberize(vis, '업무일지', x => x.date + '.' + String(999 - vis.indexOf(x)).padStart(3, '0'));
    const i = items.findIndex(x => x.id === ctx.sub), it = items[i];
    if (it) {
      const pj = P.items.find(p => p.id === it.project);
      const r = parseRatio(it.result);
      const rows = [['증상', it.symptom], ['원인', it.cause], ['안전', it.safety], ['확인', it.check]].filter(x => x[1]);
      if (!r && it.result) rows.push(['결과', it.result + (it.resultNote ? ` (${it.resultNote})` : '')]);
      el.innerHTML = `<article class="doc">
        <div class="dh">
          <div><p class="no"><a href="${ctx.base}">${e(ctx.m.name)}</a> · ${e(it._no)}${pj ? ` · ${e(pj.name)}` : ''}</p><h1>${e(it.title)}</h1></div>
          <div class="apv" aria-label="처리"><div><span>분석</span><b>AI</b></div><div class="me"><span>판단</span><b><i>이민주</i></b></div><div><span>확인</span><b>E2E</b></div></div>
        </div>
        ${ratioBlock(r, r ? it.resultNote : '')}
        <dl class="kv">${rows.map(([k, v]) => `<dt>${k}</dt><dd>${e(v)}</dd>`).join('')}</dl>
        ${it.decision ? `<div class="op"><small>의견 · 이민주</small>${e(it.decision)}${it.memo ? `<br>${e(it.memo)}` : ''}</div>` : ''}
        ${(it.evidence || []).length ? `<ul class="attach">${it.evidence.map((x, k) => `<li>붙임 ${k + 1}. ${e(x.cap)} 1부.</li>`).join('')}</ul>${it.evidence.map(fig).join('')}` : ''}
      </article>
      ${prevNext(items, i, ctx.base, x => x.title)}`;
      playRatio(el);
      return;
    }
    el.innerHTML = `<h1 class="ph">${e(L.board?.title || ctx.m.name)}</h1>${L.board?.note ? `<p class="note">${e(L.board.note)}</p>` : ''}
      <div class="rows">
        <div class="h"><span>문서번호</span><span>제목</span><span>결과</span><span>상태</span></div>
        ${items.map(x => `<a class="r" data-id="${e(x.id)}" href="${ctx.base}/${e(x.id)}"><span class="no">${e(x._no)}</span><span class="t" title="${e(x.title)}">${e(x.title)}</span><span class="dt">${e(x.result)}</span><span class="st">완료</span></a>`).join('')}
      </div>`;
  },

  // 게시판 > 자료실: 만든 도구와 문서 목록
  async lib(el, _, ctx) {
    const T = await ctx.load('tools');
    const items = ctx.visible(T.items);
    el.innerHTML = `<h1 class="ph">${e(T.title)}</h1><p class="note">${e(T.note)} 도구가 일의 어느 단계에 붙는지는 <a href="#/bbs/tools" style="text-decoration:underline;text-underline-offset:3px">업무 도구</a>에서 볼 수 있습니다.</p>
      <ul class="files">${items.map(x => `<li><span class="k">${e(x.k)}</span><div><b>${e(x.t)}</b><p>${e(x.d)}</p>${(x.media || []).map(fig).join('')}</div></li>`).join('')}</ul>`;
  },

  // 일정 > 경력 일정: 실제 기간 비율의 연대표
  async timeline(el, _, ctx) {
    const d = await ctx.load('timeline');
    const from = +d.from, to = +d.to, span = (to - from + 1) * 12;
    const pos = ym => { const [y, m] = ym.split('.').map(Number); return ((y - from) * 12 + (m - 1)) / span * 100; };
    const years = []; for (let y = from; y <= to; y++) years.push(y);
    const bar = x => { const l = pos(x.s), w = Math.max(.6, pos(x.e) - l); return `<div class="tl-bar ${x.k}" style="left:${l}%;width:${w}%" title="${e(x.s)} – ${e(x.e)} ${e(x.t)}">${w < 9 ? '' : e(x.t)}</div>`; };
    const marks = d.marks.map((x, i) => { const l = pos(x.s), w = Math.max(.8, pos(x.e) - l), end = l > 60;
      return `<a class="tl-mark" href="${e(x.to)}" style="top:${i * 28}px;${end ? `right:${100 - l}%` : `left:${l + w}%`}">${e(x.t)}</a><span class="tl-seg" style="top:${i * 28 + 8}px;left:${l}%;width:${w}%"></span>`; }).join('');
    el.innerHTML = `<h1 class="ph">${e(d.title)}</h1>
      <div class="tl"><div class="tl-in">
        <div class="tl-years" style="grid-template-columns:repeat(${years.length},1fr)">${years.map(y => `<span>${y % 2 === 0 || y === to ? y : ''}</span>`).join('')}</div>
        <div class="tl-lane">${d.eras.map(bar).join('')}</div>
        <div class="tl-marks" style="height:${d.marks.length * 28}px">${marks}</div>
      </div></div>
      <div class="legend"><span><i></i>${e(d.kinds.mfg)}</span><span><i style="background:var(--ink)"></i>${e(d.kinds.apv)}</span><span><i style="background:transparent;border:1px dashed var(--line2)"></i>${e(d.kinds.rest)}</span></div>
      <p class="cap" style="margin-top:8px">휴대폰에서는 연대표를 옆으로 밀어 볼 수 있습니다. 프로젝트 이름을 누르면 그 프로젝트 설명으로 갑니다.</p>`;
  },

  // 일정 > E2E 실행: 월별 횟수
  async runs(el, _, ctx) {
    const d = (await ctx.load('timeline')).runs;
    const max = Math.max(...d.months.map(x => x.n));
    el.innerHTML = `<h1 class="ph">${e(d.title)}</h1><p class="note">${e(d.note)}</p>
      <p class="big" style="margin-top:40px">${e(d.total)}<em>회 · 2026년 8~12월 합계</em></p>
      <div class="runs" role="img" aria-label="월별 실행 비율. 11월이 가장 많음">${d.months.map(x => `<div class="${x.n === max ? 'max' : ''}"><i style="height:${x.n / max * 190}px"></i></div>`).join('')}</div>
      <div class="runs-x">${d.months.map(x => `<span>${e(x.m)}</span>`).join('')}</div>
      <p class="cap" style="margin-top:12px">막대 길이는 월별 실행 비율입니다.</p>`;
  },

  // 내 정보 > 경력
  async career(el, _, ctx) {
    const P = await ctx.load('projects');
    const c = P.current, items = ctx.visible(P.items).sort((a, b) => startOf(b).localeCompare(startOf(a)));
    el.innerHTML = `<h1 class="ph">${e(P.career?.title)}</h1>
      <ul class="cv">
        <li><span class="p">${e(c.period)}</span><div><b>${e(c.name)}</b> · ${e(c.dept)} ${e(c.rank)} · ${e(c.part)}<p>${e(c.body)}</p></div></li>
        ${items.map(x => `<li><span class="p">${e(x.period)}</span><a href="#/apv/${/중$/.test(x.period) ? 'doing' : 'done'}/${e(x.id)}"><b>${e(x.name)}</b><p>${e(x.role)}</p></a></li>`).join('')}
      </ul>
      <h2 class="sec">${e(P.archive.title)}</h2>
      <ul class="cv">${P.archive.items.map(x => `<li><span class="p">${e(x.period)}</span><div><b>${e(x.name)}</b><p>${e(x.body)}</p></div></li>`).join('')}</ul>`;
  },

  // 내 정보 > 기본 정보
  async profile(el, _, ctx) {
    const P = await ctx.load('projects');
    el.innerHTML = `<h1 class="ph">${e(ctx.site.name)}</h1><p class="note">${e(ctx.site.role)}</p>
      <dl class="kv">${P.profile.rows.map(([k, v]) => `<dt>${e(k)}</dt><dd>${e(v)}</dd>`).join('')}</dl>`;
  },

  // 개인 프로젝트 > 공방: 오브제 한 점씩
  async lab(el, _, ctx) {
    const d = await ctx.load('lab'), items = ctx.visible(d.items);
    el.innerHTML = `<h1 class="ph">${e(d.title)}</h1><p class="note">${e(d.note)}</p>
      <div class="lab-tabs" role="tablist">${items.map(x => `<button type="button" role="tab" data-id="${e(x.id)}">${e(x.t)}</button>`).join('')}</div>
      <div class="lab-stage" id="ls"></div><p class="lab-cap cap" id="lc"></p>`;
    const stage = el.querySelector('#ls'), cap = el.querySelector('#lc');
    let leave = null;
    const pick = async id => {
      if (leave) leave(); leave = null;
      el.querySelectorAll('.lab-tabs button').forEach(b => { const on = b.dataset.id === id; on ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'); b.setAttribute('aria-selected', on); if (on) b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); });
      const local = []; const o = await mountObject(stage, { ...ctx, onLeave: f => local.push(f) }, id);
      leave = () => local.forEach(f => f());
      if (o) cap.innerHTML = `<b>${e(o.t)}</b>${e(o.act)} · ${e(o.d)}`;
      history.replaceState(null, '', `${ctx.base}/${id}`);
    };
    ctx.onLeave(() => leave && leave());
    el.querySelectorAll('.lab-tabs button').forEach(b => b.addEventListener('click', () => pick(b.dataset.id)));
    pick(items.find(x => x.id === ctx.sub) ? ctx.sub : items[0].id);
  },

  // 개인 프로젝트 > 만드는 과정
  async making(el, _, ctx) {
    const d = await ctx.load('making'), vs = ctx.visible(d.versions);
    el.innerHTML = `<h1 class="ph">${e(d.title)}</h1><p class="note">${e(d.note)}</p>
      <h2 class="sec">지킨 기준</h2><ol class="rules">${d.rules.map(r => `<li>${e(r)}</li>`).join('')}</ol>
      <h2 class="sec">버전 기록</h2>
      <ul class="ver">${vs.map(v => `<li><b>${e(v.v)}</b><span>${e(v.t)}${v.review ? `<br><span class="cap">지적 · ${e(v.review)}</span>` : ''}</span><span class="cap">고친 것 · ${e(v.fix)}</span></li>`).join('')}</ul>`;
  }
});
})();
