// 결재 프로세스: 결재자는 둥근 돌 받침, 문서함과 부서는 네모 받침, 문서는 종이 한 장. 승인하면 받침이 먹색이 된다.
KIT3D.start({
  form: 'round',
  style: { token: 'page', paper: true, rest: 'top', scale: .7,
    shape: n => ({ done: { k: 'box', w: .96, d: .74, h: .24 }, recv: { k: 'box', w: .74, d: .74, h: .36 }, recv2: { k: 'box', w: .74, d: .74, h: .36 }, cc: { k: 'drum', r: .28, h: .2 }, dep: { k: 'drum', r: .34, h: .28 } })[n.id] || { k: 'drum', r: .4, h: .38 } },
  side: { agB: 'dn' },
});
