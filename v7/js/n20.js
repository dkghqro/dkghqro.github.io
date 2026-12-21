// 소개 첫 화면의 세 시기 줄: 가리키면 띠의 그 구간이 진해지고, 누르면 아래 경력 띠로 내려간다
(() => {
  const v = document.getElementById('view');
  const set = (t, on) => { const b = t.closest && t.closest('.e3 button'); if (!b) return; const box = b.closest('.e3'); box.classList.toggle('hv', on); box.querySelectorAll('.e3-b i').forEach(i => i.classList.toggle('on', on && i.dataset.i === b.dataset.i)); };
  v.addEventListener('pointerover', ev => set(ev.target, true));
  v.addEventListener('pointerout', ev => set(ev.target, false));
  v.addEventListener('focusin', ev => set(ev.target, true));
  v.addEventListener('focusout', ev => set(ev.target, false));
  v.addEventListener('click', ev => {
    const b = ev.target.closest && ev.target.closest('.e3 button'); if (!b) return;
    const yr = document.getElementById('yr'); if (!yr) return;
    const top = document.querySelector('.top'), y = yr.getBoundingClientRect().top + scrollY - (top ? top.offsetHeight : 0) - 8;
    scrollTo({ top: y, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
  });
})();
// 화면 끝의 「다음」 띠: 메뉴 차례대로 다음 화면을 가리킨다. 마지막 화면에서는 소개를 가리킨다
(async () => {
  const foot = document.getElementById('foot'); if (!foot) return;
  let site; try { site = await (await fetch('data/site.json')).json(); } catch { return; }
  const flat = []; site.menu.forEach(g => g.children ? g.children.forEach(c => flat.push([g.id + '/' + c.id, c.name])) : flat.push([g.id, g.name]));
  const a = document.createElement('a'); a.className = 'nx'; a.hidden = true; a.innerHTML = '<span></span><b></b>'; foot.before(a);
  const sync = () => {
    const p = location.hash.replace(/^#\/?/, '') || 'home';
    let i = flat.findIndex(([k]) => p === k || p.startsWith(k + '/'));
    if (i < 0) i = flat.findIndex(([k]) => k.startsWith(p.split('/')[0] + '/'));
    if (i <= 0) { a.hidden = true; return; }
    const last = i === flat.length - 1, n = last ? flat[0] : flat[i + 1];
    a.href = '#/' + n[0]; a.firstChild.textContent = last ? '처음으로' : '다음'; a.lastChild.textContent = n[1]; a.hidden = false;
  };
  addEventListener('hashchange', sync); sync();
})();
// 지금 보고 있는 화면의 메뉴를 다시 누르면 주소가 그대로라 아무 일도 없거나 중간에 멈춘다. 맨 위로 올린다
document.addEventListener('click', ev => {
  const a = ev.target.closest && ev.target.closest('#gnb a, #brand, #lnb a'); if (!a || ev.defaultPrevented || ev.button || ev.metaKey || ev.ctrlKey) return;
  const h = a.getAttribute('href') || ''; if (!h || h !== (location.hash || '#/home')) return;
  ev.preventDefault(); scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
});
// 「본문으로 건너뛰기」: 주소를 바꾸지 않고 본문 제목으로 초점만 옮긴다(주소가 #view 로 바뀌면 소개 화면으로 가 버림)
document.addEventListener('click', ev => {
  const a = ev.target.closest && ev.target.closest('a.skip'); if (!a) return; ev.preventDefault();
  const v = document.getElementById('view'), h = v.querySelector('h1') || v; h.tabIndex = -1; h.focus({ preventScroll: true });
  const top = document.querySelector('.top'); scrollTo({ top: Math.max(0, h.getBoundingClientRect().top + scrollY - (top ? top.offsetHeight : 0) - 24), behavior: 'instant' });
});
// 소개 첫 화면의 세 시기 줄을 눌러 내려가면 초점도 경력 띠로 옮긴다
document.getElementById('view').addEventListener('click', ev => {
  const b = ev.target.closest && ev.target.closest('.e3 button'); if (!b || ev.detail !== 0) return;
  const t = document.querySelector('#yrs [tabindex="0"], #yrs'); if (t) { if (!t.hasAttribute('tabindex')) t.tabIndex = -1; t.focus({ preventScroll: true }); }
});
