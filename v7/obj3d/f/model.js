// 메모리와 디스크: 디스크는 여러 장을 쌓은 두꺼운 층, 메모리는 얇은 두 장, 인덱스는 작은 판. 읽어 오는 데이터는 종이 한 장.
KIT3D.start({
  form: 'layers',
  style: { token: 'page', paper: true, zoneH: .04,
    shape: (n, L) => L.narrow ? null : ({ disk: { h: .7, stack: 5 }, mem: { h: .34, stack: 2 }, idx: { h: .2 }, q: { h: .3 } })[n.id] },
});
