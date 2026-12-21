// 배포: 제 PC 에서 운영 서버까지 갈수록 높아지는 받침. 수정 한 건은 작은 상자, 제가 확인하는 자리는 초록.
KIT3D.start({
  form: 'tall',
  style: { token: 'cube', rest: 'path',
    shape: (n, L) => L.narrow ? null : ({ pc: { h: .3 }, repo: { h: .42 }, ci: { h: .54 }, dev: { h: .68 }, prod: { h: .86 }, me: { h: .36 } })[n.id] },
});
