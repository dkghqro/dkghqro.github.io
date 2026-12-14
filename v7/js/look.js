// 강점 목록에서 마우스로 가리킨 줄의 위치와 높이를 넘긴다
(() => {
  const v = document.getElementById('view');
  v.addEventListener('pointermove', ev => { const li = ev.target.closest && ev.target.closest('.sx li'); if (!li) return; const ol = li.parentNode; ol.style.setProperty('--hy', li.offsetTop + 'px'); ol.style.setProperty('--hs', li.offsetHeight); ol.classList.add('hov'); });
  v.addEventListener('pointerleave', () => v.querySelectorAll('.sx ol.hov').forEach(o => o.classList.remove('hov')), true);
})();
