// 틀: 상단 메뉴(큰 메뉴)와 좌측 메뉴(하위 메뉴)를 그리고, 주소 #/큰메뉴/하위메뉴/항목 에 맞는 화면을 부릅니다.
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

// 결재함 건수(데이터에서 자동으로)
const counts = {};
const P = await load('projects');
const boxOf = p => /중$/.test(p.period) ? 'doing' : 'done';
for (const p of visible(P.items)) counts[boxOf(p)] = (counts[boxOf(p)] || 0) + 1;
counts.todo = 0;
const L = await load('logs'); counts.log = visible(L.items).length;

const view = $('#view'), lnb = $('#lnb'), page = $('#page');
const listScroll = {};
let prev = { key: '', sub: '' }, firstPaint = true;

async function route() {
  const [gid = 'home', lid = '', ...rest] = location.hash.replace(/^#\/?/, '').split('/');
  const g = menu.find(x => x.id === gid) || menu[0];
  const l = g.children ? (g.children.find(x => x.id === lid) || g.children[0]) : null;
  const m = l || { id: g.id, name: g.name, view: g.id };
  const sub = decodeURIComponent(rest.join('/'));
  const key = `${g.id}/${m.id}`;
  if (prev.key === key && !prev.sub) listScroll[key] = scrollY;
  const back = prev.key === key && prev.sub && !sub ? prev.sub : null;

  document.querySelectorAll('#gnb a').forEach(a => a.dataset.id === g.id ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  page.classList.toggle('wide', !g.children);
  if (g.children) {
    let grp = null;
    lnb.innerHTML = g.children.map(c => {
      const head = c.group && c.group !== grp ? `<p class="g">${esc(c.group)}</p>` : ''; grp = c.group || grp;
      const n = c.box ? counts[c.box] : c.id === 'log' ? counts.log : null;
      return `${head}<a href="#/${g.id}/${c.id}" data-id="${c.id}"${c.id === m.id ? ' aria-current="page"' : ''}>${esc(c.name)}${n != null ? `<small>${n}</small>` : ''}</a>`;
    }).join('');
    lnb.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  } else lnb.innerHTML = '';

  const ctx = { site, menu, g, m, sub, base: `#/${g.id}/${m.id}`, href: (gi, li, s) => `#/${gi}/${li}${s ? '/' + s : ''}`,
    load, esc, visible, onLeave, reduced, counts, boxOf, setAside() {} };
  cleanups.forEach(f => { try { f(); } catch {} }); cleanups = [];
  try {
    view.innerHTML = '';
    await views[m.view](view, null, ctx);
    if (g.side) view.insertAdjacentHTML('afterbegin', `<p class="personal">${esc(site.personal)}</p>`);
  } catch (e) {
    view.innerHTML = `<h1 class="ph">화면을 불러오지 못했습니다</h1><p class="note">${esc(e.message)}</p>`;
  }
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
