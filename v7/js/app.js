// 틀: 상단 메뉴(큰 메뉴)와 좌측 메뉴(하위 메뉴)를 그리고, 주소 #/큰메뉴/하위메뉴/항목 에 맞는 화면을 부릅니다.
// 하위 메뉴가 없는 큰 메뉴(소개, AI와 일하는 방식, 업무 도구)는 좌측 메뉴 없이 한 화면입니다. 주소는 #/큰메뉴/항목
// 내용은 data/*.json, 화면 모양은 views.js 에 있습니다.
(async () => {
const views = window.views;
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const cache = new Map();
const load = name => {
  if (!cache.has(name)) cache.set(name, fetch(`data/${name}.json`, { cache: 'no-cache' }).then(r => {
    if (!r.ok) throw new Error(name + '.json ' + r.status);
    return r.json();
  }));
  return cache.get(name);
};
const showDraft = new URLSearchParams(location.search).has('draft');
const visible = list => (list || []).filter(x => showDraft || (!x.draft && !x.hidden));
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let cleanups = [];
const onLeave = fn => cleanups.push(fn);

const site = await load('site');
const menu = site.menu;
$('#brand').textContent = site.name;

// 연락처: 주소를 글자로 노출하지 않고 누르면 복사. 휴대폰은 바닥글에 같은 버튼
const mail = `${site.contact.user}@${site.contact.domain}`;
const label = '메일 주소 복사';
const wireCopy = b => {
  b.textContent = label;
  b.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(mail); b.textContent = '복사했습니다'; b.dataset.done = '';
      setTimeout(() => { b.textContent = label; delete b.dataset.done; }, 2400); }
    catch { b.textContent = mail; }   // 복사가 막힌 브라우저에서는 주소를 그대로 보여 주고 그대로 둠(직접 선택해 복사)
  });
};
wireCopy($('#copy'));
$('#foot').innerHTML = `${esc(site.footer)} · <button class="copy" type="button" id="copy2"></button>`;
wireCopy($('#copy2'));

// 상단 메뉴
const first = m => m.children ? `#/${m.id}/${m.children[0].id}` : `#/${m.id}`;
$('#gnb').innerHTML = menu.map(m => `${m.side ? '<span class="div" aria-hidden="true"></span>' : ''}<a href="${first(m)}" data-id="${m.id}">${esc(m.name)}</a>`).join('');

// 없앤 화면의 옛 주소는 site.json 의 moved 표를 보고 새 주소로 바꿉니다(가장 길게 맞는 것 먼저)
const moved = Object.entries(site.moved || {}).sort((a, b) => b[0].length - a[0].length);
const forward = path => {
  const hit = moved.find(([from]) => path === from || path.startsWith(from + '/'));
  if (!hit || (!hit[0].includes('/') && menu.some(m => m.id === path.split('/')[0]))) return null;
  const rest = path.slice(hit[0].length);
  return hit[1] + ((hit[1] === 'tools' && hit[0] === 'bbs/tools') || hit[1] === 'objects' ? rest : '');
};

const view = $('#view'), lnb = $('#lnb'), page = $('#page');
const listScroll = {};
let prev = { key: '', sub: '' }, firstPaint = true;

// 화면에서 쓰는 데이터를 한가할 때 미리 받아 둔다(화면을 옮길 때 본문이 비는 순간이 없게)
const warm = () => ['logs', 'projects', 'tools', 'lab', 'notes', 'making', 'libs'].forEach(n => load(n).catch(() => {}));
'requestIdleCallback' in window ? requestIdleCallback(warm, { timeout: 1500 }) : setTimeout(warm, 600);
// 스크롤 등장. 화면을 열었을 때는 아무것도 숨기지 않는다(스크립트가 멈추거나 전체 캡처·인쇄를 해도 내용이 다 보인다).
// 처음 스크롤하는 순간 화면 아래에 있는 구역만 숨겼다가, 화면에 들어올 때 한 번 올린다. 다시 지나가도 반복하지 않는다
let rvIO = null;
function reveal() {
  rvIO?.disconnect(); rvIO = null;
  if (reduced.matches || !('IntersectionObserver' in window)) return;
  const arm = () => {
    const els = [...view.querySelectorAll('.hm>section, h2.sec, h2.sec+*')].filter(x => x.getBoundingClientRect().top > innerHeight);
    if (!els.length) return;
    rvIO = new IntersectionObserver(es => es.forEach(en => {
      if (!en.isIntersecting) return;
      en.target.classList.replace('rv', 'rv-in'); rvIO.unobserve(en.target);
    }), { rootMargin: '0px 0px -8% 0px' });
    els.forEach(x => { x.classList.add('rv'); rvIO.observe(x); });
  };
  addEventListener('scroll', arm, { once: true, passive: true });
  cleanups.push(() => removeEventListener('scroll', arm));
}
addEventListener('beforeprint', () => { rvIO?.disconnect(); view.querySelectorAll('.rv').forEach(x => x.classList.remove('rv')); });
// 화면 제목이 두 줄로 넘어갈 때 끊는 자리. 글자는 그대로 두고 덩어리로만 묶는다(「|」가 끊는 자리)
const PH = ['운영 테이블을 잠그지 않고|이관 문서 조회 시간을 줄였습니다', '화면과 움직임을 만들 때 본|사이트와 영상', '공개 라이브러리를 써 보고,|넣을지 정했습니다',
  '직접 만들거나 기능을 더한|도구 다섯 가지입니다'];
function phBreak() {
  const h = view.querySelector('h1.ph'); if (!h || h.children.length) return;
  const t = h.textContent.replace(/\u2060/g, ''), parts = (PH.find(x => x.replace('|', ' ') === t) || t).split('|');
  h.textContent = ''; parts.forEach((x, i) => { const sp = document.createElement('span'); sp.className = 'ph-l'; sp.textContent = x; if (i) h.append(' '); h.append(sp); });
}
// 주 메뉴 밑줄: 지금 화면의 메뉴 아래로 미끄러져 간다. 처음 그릴 때와 움직임 줄임에서는 바로 놓는다
function gnbBar(instant) {
  const nav = document.getElementById('gnb'), a = nav.querySelector('a[aria-current]'); if (!a) return;
  let bar = nav.querySelector('.gnb-bar'); if (!bar) { bar = document.createElement('i'); bar.className = 'gnb-bar'; bar.setAttribute('aria-hidden', 'true'); nav.append(bar); instant = true; }
  if (instant || reduced.matches) { bar.style.transition = 'none'; requestAnimationFrame(() => requestAnimationFrame(() => { bar.style.transition = ''; })); }
  bar.style.transform = `translateX(${a.offsetLeft}px) scaleX(${a.offsetWidth})`; nav.classList.add('has-bar');
}
addEventListener('resize', () => gnbBar(true)); document.fonts?.ready.then(() => gnbBar(true));
async function route() {
  const path = location.hash.replace(/^#\/?/, '');
  const to = forward(path);
  if (to) { location.replace('#/' + to); return; }
  const [gid = 'home', lid = '', ...rest] = path.split('/');
  const g = menu.find(x => x.id === gid) || menu[0];
  const l = g.children ? (g.children.find(x => x.id === lid) || g.children[0]) : null;
  const m = l || { id: g.id, name: g.name, view: g.view || g.id };
  const sub = decodeURIComponent((l ? rest : [lid, ...rest]).filter(Boolean).join('/'));
  const key = `${g.id}/${m.id}`;
  if (prev.key === key && !prev.sub) listScroll[key] = scrollY;
  const back = prev.key === key && prev.sub && !sub ? prev.sub : null;

  document.querySelectorAll('#gnb a').forEach(a => a.dataset.id === g.id ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  document.querySelector('#gnb [aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  gnbBar(firstPaint);
  page.classList.toggle('wide', !g.children);
  page.classList.toggle('home', g.id === 'home');
  if (g.children) {
    lnb.innerHTML = g.children.map(c => `<a href="#/${g.id}/${c.id}" data-id="${c.id}"${c.id === m.id ? ' aria-current="page"' : ''}>${esc(c.name)}</a>`).join('');
    lnb.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  } else lnb.innerHTML = '';

  const ctx = { site, menu, g, m, sub, base: l ? `#/${g.id}/${m.id}` : `#/${g.id}`, load, esc, visible, onLeave, reduced };
  cleanups.forEach(f => { try { f(); } catch {} }); cleanups = [];
  try {
    await views[m.view](view, null, ctx);
  } catch (e) {
    view.innerHTML = `<h1 class="ph">화면을 불러오지 못했습니다</h1><p class="note">${esc(e.message)}</p>`;
  }
  phBreak();
  // 제목 줄 등장: 화면을 열 때 제목 줄이 40ms 간격으로 한 번 올라온다(끝까지 400ms). 본문은 기다리지 않는다
  // 줄 사이 간격은 기준(R05)의 스태거 값. 줄 차례 × STAGGER
  const STAGGER = 40; view.querySelectorAll('.ph-l, .hm h1, .hm .role .nw').forEach((x, i) => { x.style.animationDelay = i * STAGGER + 'ms'; });
  if (!reduced.matches) { view.classList.remove('tl'); void view.offsetWidth; view.classList.add('tl'); clearTimeout(phBreak.t); phBreak.t = setTimeout(() => view.classList.remove('tl'), 600); }
  clearTimeout(reveal.t); reveal.t = setTimeout(reveal, 300);
  if (!firstPaint && !reduced.matches) { view.classList.remove('enter'); void view.offsetWidth; view.classList.add('enter'); clearTimeout(route.t); route.t = setTimeout(() => view.classList.remove('enter'), 400); }
  if (!firstPaint) {
    if (back) {
      scrollTo({ top: listScroll[key] || 0, behavior: 'instant' });
      const row = view.querySelector(`[data-id="${CSS.escape(back)}"]`);
      if (row) { row.classList.add('flash'); row.focus({ preventScroll: true }); }
    } else {
      scrollTo({ top: 0, behavior: 'instant' });
      const h = view.querySelector('h1'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
    }
  }
  document.title = `${g.id === 'home' ? '' : m.name + ' · '}${site.name}`;
  prev = { key, sub }; firstPaint = false;
}
addEventListener('hashchange', route);
route();
})();

// 좁은 칸 줄바꿈: 괄호 풀이가 앞말이나 뒤 조사와 줄 사이에서 갈리지 않게 보이지 않는 붙임 문자(U+2060)를 넣는다. 글자는 바뀌지 않는다
(() => {
  const host = document.getElementById('view'); if (!host || !('MutationObserver' in window)) return;
  const A = /([가-힣A-Za-z0-9」])(\((?=[^()]{1,14}\))|「)/g, B = /([)」])([가-힣])/g, C = /([가-힣])·([가-힣])/g;
  const glue = root => { const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n; const xs = [];
    while ((n = w.nextNode())) if (/[()「」·]/.test(n.data) && !n.parentElement.closest('code,pre,script,style,textarea')) xs.push(n);
    xs.forEach(n => { const t = n.data.replace(/\(([^()]{1,14})\)/g, (m, x) => '(' + x.replace(/ /g, '\u00a0') + ')').replace(/([A-Za-z]{2,}) ([A-Za-z]{2,})\(/g, '$1\u00a0$2(').replace(A, '$1\u2060$2').replace(B, '$1\u2060$2').replace(C, '$1\u2060·\u2060$2'); if (t !== n.data) n.data = t; }); };
  new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(x => x.nodeType === 1 ? glue(x) : x.nodeType === 3 && x.parentElement && glue(x.parentElement)))).observe(host, { childList: true, subtree: true });
  glue(host);
})();
