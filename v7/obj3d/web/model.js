// 웹 인프라 구조: 방화벽은 판을 가로지르는 벽으로 서 있고, 서버는 상자, DB 는 원반을 쌓은 원통, 요청은 구슬.
KIT3D.start({
  style: { token: 'ball', rest: 'path',
    shape: (n, L) => L.narrow ? null : n.k === 'wall' ? { h: .74 } : n.k === 'db' ? { h: .74, grooves: 2 } : n.k === 'pill' ? { h: .18 } : { h: .5 } },
});
