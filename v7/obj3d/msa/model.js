// 마이크로서비스 구조: 서비스는 저마다 선 기둥, 서비스마다 딸린 DB 는 원통, 메시지 큐는 쌓인 판, 요청과 메시지는 구슬.
KIT3D.start({
  form: 'posts',
  style: { token: 'ball', rest: 'path',
    shape: (n, L) => L.narrow ? null : n.k === 'db' ? { h: .6, grooves: 2 } : n.id === 'mq' ? { h: .42, stack: 3 } : /^svc/.test(n.id) ? { h: .62 } : n.k === 'pill' ? { h: .18 } : { h: .34 } },
});
