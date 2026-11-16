(function () {
  'use strict';
  var D = DB, A = App, f = A.fmt, $ = function (id) { return document.getElementById(id); };
  A.mount('index');

  var today = D.orders.filter(function (o) { return D.sameDay(o.due, D.TODAY) && o.status !== '취소' && o.status !== '반품'; });
  var by = {}; ['주문 접수', '피킹 중', '출고 대기', '부분 출고', '출고 완료'].forEach(function (s) { by[s] = today.filter(function (o) { return o.status === s; }); });
  var done = by['출고 완료'].length, total = today.length, rest = total - done;
  var placed = D.orders.filter(function (o) { return D.sameDay(o.created, D.TODAY); }).length;
  $('daySub').textContent = f.ymd(D.TODAY) + ' (' + f.wd(D.TODAY) + ') 신규 주문 ' + placed + '건, 출고 예정 ' + total + '건';
  $('flowTotal').textContent = total;
  $('flowOf').textContent = '건 중 ' + done + '건 완료, ' + rest + '건 남음';
  function restOf(m) { return today.filter(function (o) { return o.method === m && o.status !== '출고 완료'; }).length; }
  $('flowRight').innerHTML = '화물 마감 전 <b>' + restOf('화물') + '건</b>, 택배 마감 전 <b>' + restOf('택배') + '건</b> 남음';

  var solid = { '주문 접수': 'var(--new-solid)', '피킹 중': 'var(--pick-solid)', '출고 대기': 'var(--ready-solid)', '부분 출고': 'var(--part-solid)', '출고 완료': 'var(--done-solid)' };
  $('flowSeg').innerHTML = Object.keys(by).map(function (s) { return by[s].length ? '<i style="flex:' + by[s].length + ';background:' + solid[s] + '"></i>' : ''; }).join('');
  function oldest(list) { return list.length ? list.reduce(function (a, b) { return a.created < b.created ? a : b; }) : null; }
  function sumAmt(list) { return list.reduce(function (a, o) { return a + o.amount; }, 0); }
  var desc = {
    '주문 접수': function (l) { var o = oldest(l); return o ? '가장 오래된 주문 ' + (D.sameDay(o.created, D.TODAY) ? f.hm(o.created) : f.md(o.created)) + ' 접수' : '대기 없음'; },
    '피킹 중': function (l) { var q = 0; l.forEach(function (o) { q += o.qty; }); return '피킹할 수량 ' + f.n(q) + '박스'; },
    '출고 대기': function (l) { var t = l.filter(function (o) { return o.method === '택배'; }).length; return '택배 ' + t + '건, 그 외 ' + (l.length - t) + '건'; },
    '부분 출고': function (l) { var q = 0; l.forEach(function (o) { o.lines.forEach(function (x) { q += x.qty - x.shipped; }); }); return '미출고 잔량 ' + q + '박스'; },
    '출고 완료': function (l) { return '출고 금액 ' + f.man(sumAmt(l)) + '원'; }
  };
  $('stages').innerHTML = Object.keys(by).map(function (s) {
    return '<a class="stage" href="orders.html?status=' + encodeURIComponent(s) + '&due=today">' + A.chip(s) + '<span class="n">' + by[s].length + '<small>건</small></span><span class="d">' + desc[s](by[s]) + '</span></a>';
  }).join('');

  var lateList = D.orders.filter(function (o) { return D.lateDays(o) > 0; }).sort(function (a, b) { return a.due - b.due; });
  var low = D.items.filter(function (i) { return i.onHand < i.safety; }).sort(function (a, b) { return a.onHand / a.safety - b.onHand / b.safety; });
  var short = D.items.filter(function (i) { return i.onHand - i.alloc < 0; });
  var tomorrow = D.orders.filter(function (o) { return D.dayDiff(o.due, D.TODAY) === 1; }).length;
  var ret = D.orders.filter(function (o) { return o.status === '반품'; }).length;
  $('todo').innerHTML = [
    ['orders.html?late=1', 'alert', '출고 지연 주문', lateList.length + '건', 1],
    ['inventory.html?low=1', 'box', '안전재고 미달 품목', low.length + '개', 1],
    ['inventory.html?low=1', 'swap', '가용 재고 부족 품목', short.length + '개', 0],
    ['orders.html?status=' + encodeURIComponent('반품'), 'undo', '이번 달 반품', ret + '건', 0],
    ['orders.html?due=tomorrow', 'clock', '내일 출고 예정', tomorrow + '건', 0]
  ].map(function (r) { return '<li' + (r[4] ? ' class="hot"' : '') + '><a href="' + r[0] + '">' + A.icon(r[1]) + r[2] + '<b>' + r[3] + '</b></a></li>'; }).join('');

  /* 버튼 */
  var toPick = today.filter(function (o) { return o.status === '주문 접수' || o.status === '피킹 중'; });
  $('pickList').innerHTML = A.icon('down') + '피킹 리스트 받기 (' + toPick.length + '건)';
  $('pickList').addEventListener('click', function () {
    var rows = [];
    toPick.forEach(function (o) { o.lines.forEach(function (x) { rows.push([x.item.loc, x.item.sku, x.item.name, x.item.spec, x.qty - x.shipped, o.no, o.cust.name, o.method]); }); });
    rows.sort(function (a, b) { return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0; });
    A.csv('피킹리스트_' + f.ymd(D.TODAY) + '.csv', [['로케이션', 'SKU', '품목', '규격', '수량(박스)', '주문번호', '거래처', '출고 방법']].concat(rows));
    A.toast('피킹 리스트를 로케이션 순서로 받았습니다. ' + rows.length + '줄');
  });
  $('goReady').textContent = '출고 대기 ' + by['출고 대기'].length + '건 처리하기';
  $('goReady').href = 'orders.html?status=' + encodeURIComponent('출고 대기') + '&due=today';

  /* 일별 출고 건수 */
  var days = [];
  for (var i = 13; i >= 0; i--) {
    var d = D.addDays(D.TODAY, -i), n = D.orders.filter(function (o) { return o.shippedAt && D.sameDay(o.shippedAt, d); }).length;
    days.push({ date: d, n: n });
  }
  var maxN = Math.max.apply(null, days.map(function (x) { return x.n; }));
  var data = days.map(function (x, i) {
    var isT = i === days.length - 1, b = isT ? rest : 0;
    return {
      x: f.md(x.date), sub: isT ? '오늘' : f.wd(x.date), strong: isT, a: x.n, b: b,
      label: isT ? x.n + ' / ' + (x.n + b) : (x.n === maxN ? String(x.n) : ''),
      aria: f.mdw(x.date) + ' 출고 완료 ' + x.n + '건' + (isT ? ', 남은 예정 ' + b + '건' : ''),
      tip: '<span class="t">' + f.mdw(x.date) + '</span><span class="k" style="background:#3FC7BD"></span><b>' + x.n + '건</b> 출고 완료' + (isT ? '<br><span class="k" style="background:#B5DCD9"></span><b>' + b + '건</b> 남은 예정' : (x.date.getDay() === 0 ? '<br>일요일 휴무' : ''))
    };
  });
  A.columns($('chart'), { data: data, h: 262, label: '최근 14일 일별 출고 완료 건수 막대 차트' });
  $('chartTable').innerHTML = '<table class="tbl"><thead><tr><th scope="col">날짜</th><th scope="col" class="r">출고 완료(건)</th><th scope="col" class="r">남은 예정(건)</th></tr></thead><tbody>' +
    days.slice().reverse().map(function (x, i) { return '<tr><th scope="row">' + f.mdw(x.date) + '</th><td class="r">' + x.n + '</td><td class="r">' + (i === 0 ? rest : '') + '</td></tr>'; }).join('') + '</tbody></table>';
  var tg = $('chartToggle');
  function setView(tbl) {
    tg.innerHTML = tbl ? A.icon('chart') + '차트로 보기' : A.icon('table') + '표로 보기';
    tg.setAttribute('aria-pressed', tbl); $('chartBody').hidden = tbl; $('chartTable').hidden = !tbl;
    if (!tbl) window.dispatchEvent(new Event('resize'));
  }
  tg.addEventListener('click', function () { setView(tg.getAttribute('aria-pressed') !== 'true'); });
  setView(false);

  /* 안전재고 미달 */
  $('lowNote').textContent = low.length + '개 품목';
  $('lowList').innerHTML = low.slice(0, 5).map(function (it) {
    var avail = it.onHand - it.alloc, pct = Math.min(100, it.onHand / (it.safety * 1.25) * 100);
    return '<li><span class="nm">' + A.esc(it.name) + '</span><span class="qty"><b>' + it.onHand + '</b> / ' + it.safety + ' 박스</span>' +
      '<span class="meta">' + it.sku + ' ' + it.loc + (avail < 0 ? ' <span class="tag tag-danger">가용 ' + f.n(avail) + '</span>' : '') + (it.inbound ? ' <span class="tag">입고 예정 ' + f.md(it.inbound.date) + '</span>' : '') + '</span>' +
      '<span class="lvl ' + (avail < 0 ? 'out' : 'low') + '"><span class="lvl-bar" role="img" aria-label="현재고 ' + it.onHand + ', 안전재고 ' + it.safety + '"><i style="width:' + pct + '%"></i><u style="left:80%"></u></span></span></li>';
  }).join('') + (low.length > 5 ? '<li class="more"><a href="inventory.html?low=1">그 외 ' + (low.length - 5) + '개 품목 더 보기</a></li>' : '');
  var inb = D.items.filter(function (i) { return i.inbound; }).sort(function (a, b) { return a.inbound.date - b.inbound.date || a.onHand / a.safety - b.onHand / b.safety; });
  $('inbNote').textContent = '가까운 순 ' + Math.min(3, inb.length) + '건 / 발주 ' + inb.length + '건';
  document.querySelector('#inbound tbody').innerHTML = inb.slice(0, 3).map(function (i) {
    return '<tr><td style="width:92px">' + f.mdw(i.inbound.date) + '</td><td class="ell"><b style="font-weight:600">' + A.esc(i.name) + '</b> <span class="muted">' + i.supplier + '</span></td><td class="r">' + f.n(i.inbound.qty) + '</td></tr>';
  }).join('');

  /* 지연 주문 */
  document.querySelector('#lateTbl tbody').innerHTML = lateList.map(function (o) {
    return '<tr><th scope="row" class="c-id"><a class="lnk" href="order.html?no=' + o.no + '">' + o.no + '</a></th><td class="c-main">' + A.esc(o.cust.name) + '</td><td class="ell c-sub">' + A.esc(A.itemsText(o)) + '</td>' +
      '<td class="r c-b">' + f.n(o.amount) + '</td><td class="c-a" data-l="예정">' + f.mdw(o.due) + ' ' + A.late(o) + '</td><td class="c-st">' + A.chip(o.status) + '</td></tr>';
  }).join('');

  var lateSum = lateList.reduce(function (a, o) { return a + o.amount; }, 0);
  document.querySelector('#lateTbl tfoot').innerHTML = lateList.length ? '<tr><th scope="row" colspan="3">지연 ' + lateList.length + '건 합계</th><td class="r">' + f.n(lateSum) + '<span class="sr">원</span></td><td colspan="2" class="c-hide" style="font-weight:400;color:var(--ink-2)">가장 오래된 지연 ' + D.lateDays(lateList[0]) + '일</td></tr>' : '';

  /* 출고 방법별 */
  document.querySelector('#methods tbody').innerHTML = D.METHODS.map(function (m) {
    var all = today.filter(function (o) { return o.method === m; }), dn = all.filter(function (o) { return o.status === '출고 완료'; }).length, l = A.left(D.CUTOFF[m]);
    var max = Math.max.apply(null, D.METHODS.map(function (x) { return today.filter(function (o) { return o.method === x; }).length; }));
    return '<tr><th scope="row">' + m + '</th><td>' + D.CUTOFF[m] + ' <span class="' + (l.m <= 60 ? 'tag tag-warn' : 'muted') + '">' + l.t + '</span></td>' +
      '<td class="bar-c"><span class="mbar" style="width:' + (all.length / max * 100) + '%">' + (dn ? '<i style="flex:' + dn + '"></i>' : '') + (all.length - dn ? '<i class="rest" style="flex:' + (all.length - dn) + '"></i>' : '') + '</span></td>' +
      '<td class="r"><b>' + dn + '</b> / ' + all.length + '</td></tr>';
  }).join('');
})();
