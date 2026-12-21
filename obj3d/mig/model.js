// 문서 이관: 양쪽 끝에 큰 저장소 두 개(옛 DB, 새 DB), 그 사이 처리 단계가 놓인 단 위를 문서(종이)가 건너간다.
KIT3D.start({
  form: 'split',
  style: { token: 'page', paper: true, zoneH: .04, rest: 'back',
    shape: (n, L) => L.narrow ? null : n.k === 'db' ? { h: .82, grooves: 3 } : n.k === 'pill' ? { h: .16 } : { h: .32 } },
});
