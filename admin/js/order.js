(function () {
  'use strict';
  var D = DB, A = App, f = A.fmt, $ = function (id) { return document.getElementById(id); };
  A.mount('orders');
  var o = D.orderOf(A.param('no')) ||
    D.orders.filter(function (x) { return x.status === '부분 출고' && D.lateDays(x) > 0; })[0] || D.orders[0];
  document.title = o.no + ' 주문 상세 | 차곡 주문·재고 관리';
  var log = o.log;   // 잔량을 나눠 출고한 이력

  function mins(d, m) { return new Date(d.getTime() + m * 60000); }
  function cap(d) { var lim = mins(D.NOW, -4); return d > lim ? lim : d; }
  function steps() {
    var c = o.created, first = o.lines[0], out = [];
    var shortLine = o.lines.filter(function (x) { return x.item.onHand - x.item.alloc < 0 && x.shipped < x.qty; })[0];
    var end = o.shippedAt || o.partialAt || null;
    function at(frac, fallback) { return end ? new Date(c.getTime() + (end - c) * frac) : cap(mins(c, fallback)); }
    out.push({ t: '주문 접수', at: c, s: o.cust.name + ' ' + o.cust.contact + ' 님 주문, ' + o.owner + ' 등록' });
    if (o.status === '취소') { out.push({ t: '주문 취소', at: mins(c, 42), s: '거래처 요청으로 취소. 할당 재고 해제', bad: 1 }); return { list: out, done: 2 }; }
    out.push({ t: '재고 할당', at: mins(c, 2), s: shortLine || o.status === '부분 출고' ? first.item.name + ' 재고 부족, 나머지 품목 할당 완료' : o.lines.length + '개 품목 ' + o.qty + '박스 할당 완료' });
    out.push({ t: '피킹 지시', at: at(0.3, 26), s: '피킹 리스트 출력, 로케이션 순 ' + o.lines.map(function (x) { return x.item.loc; }).sort().join(' → ') });
    out.push({ t: '피킹·검수 완료', at: at(0.62, 71), s: '검수자 정가을, 수량 이상 없음' });
    out.push({ t: '출고 대기', at: at(0.8, 96), s: '포장 완료, ' + o.method + ' ' + (o.method === '방문 수령' ? '수령 대기' : '상차 대기') });
    var done = { '주문 접수': 2, '피킹 중': 3, '출고 대기': 5 }[o.status];
    if (o.status === '부분 출고') {
      var sh = 0, rem = 0; o.lines.forEach(function (x) { sh += x.shipped; rem += x.qty - x.shipped; });
      var more = log.reduce(function (a, l) { return a + (l.q || 0); }, 0);
      out.push({ t: '부분 출고 (1차)', at: o.partialAt, s: (sh - more) + '박스 출고, ' + first.item.name + ' ' + (rem + more) + '박스 미출고' });
      log.forEach(function (l) { out.push(l); });
      out.push({ t: '잔량 출고', s: first.item.inbound ? first.item.name + ' 입고 예정 ' + f.mdw(first.item.inbound.date) + ' 이후 출고' : '재고 확보 후 출고' });
      done = 6 + log.length;
    } else if (o.status === '출고 완료' || o.status === '반품') {
      if (o.partialAt && log.length) { out.push({ t: '부분 출고 (1차)', at: o.partialAt, s: '재고 부족으로 일부만 출고' }); log.slice(0, -1).forEach(function (l) { out.push(l); }); }
      out.push({ t: '출고 완료', at: o.shippedAt, s: o.method + (o.tracking ? ', 운송장 ' + o.tracking : '') + ', 처리 ' + o.owner });
      done = out.length;
      if (o.status === '반품') {
        out.push({ t: '반품 접수', at: mins(o.returnAt, -160), s: o.lines[0].item.name + ' ' + o.returnQty + '박스, 사유: 외박스 파손', bad: 1 });
        out.push({ t: '반품 입고', at: o.returnAt, s: '검수 후 재고 반영, 처리 정가을' });
        done = out.length;
      }
    } else {
      out.push({ t: '출고 완료', s: o.method + ' 마감 ' + D.CUTOFF[o.method] });
    }
    return { list: out, done: done };
  }

  var NEXT = {
    '주문 접수': { label: '피킹 지시', to: '피킹 중', msg: '피킹 리스트를 로케이션 순서로 만들고 상태를 피킹 중으로 바꿉니다.' },
    '피킹 중': { label: '피킹·검수 완료 처리', to: '출고 대기', msg: '피킹한 수량이 주문 수량과 같은지 확인했다면 출고 대기로 넘깁니다.' },
    '출고 대기': { label: '출고 완료 처리', to: '출고 완료', msg: '출고 수량만큼 재고가 차감되고 거래처에 출고 알림이 나갑니다.' },
    '부분 출고': { label: '잔량 출고 처리' }
  };

  function render() {
    var late = D.lateDays(o);
    $('crumb').innerHTML = '<a href="orders.html">주문 관리</a>' + A.icon('chev') + '<span>주문 상세</span>';
    $('no').textContent = o.no; $('stChip').innerHTML = A.chip(o.status); $('lateTag').innerHTML = A.late(o);
    $('sub').textContent = f.ymd(o.created) + ' ' + f.hm(o.created) + ' 접수, 출고 예정 ' + f.mdw(o.due) + ', 담당 ' + o.owner;
    var nx = NEXT[o.status];
    $('acts').innerHTML = '<button type="button" class="btn" id="aPrint">' + A.icon('print') + '거래명세서 인쇄</button>' +
      '<button type="button" class="btn" id="aCsv">' + A.icon('down') + '품목 내려받기</button>' +
      (nx ? '<button type="button" class="btn btn-primary" id="aNext">' + nx.label + '</button>' : '');
    $('aPrint').onclick = function () { window.print(); };
    $('aCsv').onclick = function () {
      A.csv(o.no + '_품목.csv', [['SKU', '품목', '규격', '로케이션', '주문', '출고', '미출고', '단가', '금액']].concat(o.lines.map(function (x) { return [x.item.sku, x.item.name, x.item.spec, x.item.loc, x.qty, x.shipped, x.qty - x.shipped, x.price, x.qty * x.price]; })));
      A.toast('품목 ' + o.lines.length + '줄을 내려받았습니다.');
    };
    if (nx) $('aNext').onclick = openNext;

    var rem = 0;
    document.querySelector('#lines tbody').innerHTML = o.lines.map(function (x) {
      var r = x.qty - x.shipped, av = x.item.onHand - x.item.alloc; rem += r;
      var shortNow = r > 0 && x.item.onHand < r;
      return '<tr><td class="c-hide">' + x.item.sku + '</td><th scope="row" class="c-id full">' + A.esc(x.item.name) + ' <span class="unit">' + x.item.spec + '</span>' + (shortNow ? ' <span class="tag tag-danger">현재고 ' + x.item.onHand + '</span>' : '') + '</th><td class="c-sub" data-l="' + x.item.sku + '">' + A.rack(x.item.loc) + '</td>' +
        '<td class="r c-a" data-l="주문">' + x.qty + '<span class="m-only"> 박스, 출고 ' + x.shipped + '</span></td><td class="r c-hide">' + x.shipped + '</td><td class="r c-b" data-l="미출고">' + (r ? '<b style="color:var(--danger);font-weight:650">' + r + '</b>' : '<span class="muted">0</span>') + '</td>' +
        '<td class="r c-hide">' + f.n(x.price) + '</td><td class="r c-st" style="font-weight:600">' + f.n(x.qty * x.price) + '</td></tr>';
    }).join('');
    $('linesNote').textContent = o.lines.length + '개 품목, ' + o.qty + '박스' + (rem && o.status === '부분 출고' ? ' (미출고 ' + rem + '박스)' : '');
    var vat = Math.round(o.amount * 0.1);
    $('sum').innerHTML = '<dt>공급가액</dt><dd>' + f.n(o.amount) + '원</dd><dt>부가세 (10%)</dt><dd>' + f.n(vat) + '원</dd><dt class="tot">합계</dt><dd class="tot">' + f.n(o.amount + vat) + '원</dd>';

    var s = steps();
    $('steps').innerHTML = s.list.map(function (x, i) {
      var done = i < s.done, now = i === s.done;
      return '<li class="' + (x.bad ? 'bad' : done ? 'done' : now ? 'now' : '') + '">' +
        '<span class="dot">' + (done && !x.bad ? '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="m2.500 6.300 2.300 2.400 4.700-5"/></svg><span class="sr">완료</span>' : (i + 1)) + '</span>' +
        '<span class="t' + (done || now ? '' : ' todo-t') + '">' + x.t + (now ? ' <span class="tag">다음 단계</span>' : '') + '</span>' +
        (x.at && (done || x.bad) ? '<time datetime="' + f.ymd(x.at) + 'T' + f.hm(x.at) + '">' + f.dt(x.at) + '</time>' : '<time></time>') +
        '<span class="s">' + A.esc(x.s) + '</span></li>';
    }).join('');
    $('stepsNote').textContent = s.done >= s.list.length ? '모든 단계 완료' : s.list.length + '단계 중 ' + s.done + '단계 완료';

    var mine = D.orders.filter(function (x) { return x.cust === o.cust && x.status !== '취소'; });
    $('cust').innerHTML = '<dt>상호</dt><dd><b style="font-weight:650">' + A.esc(o.cust.name) + '</b> <span class="tag">' + o.cust.grade + '등급</span></dd>' +
      '<dt>담당자</dt><dd>' + o.cust.contact + '</dd><dt>배송 지역</dt><dd>' + o.cust.area + '</dd><dt>결제 조건</dt><dd>' + o.cust.terms + '</dd>' +
      '<dt>이번 달 거래</dt><dd class="tn">' + mine.length + '건, ' + f.n(mine.reduce(function (a, x) { return a + x.amount; }, 0)) + '원</dd>';
    var l = A.left(D.CUTOFF[o.method]);
    $('ship').innerHTML = '<dt>출고 방법</dt><dd>' + o.method + '</dd>' +
      '<dt>출고 예정일</dt><dd class="tn">' + f.ymd(o.due) + ' (' + f.wd(o.due) + ') ' + (late ? A.late(o) : '') + '</dd>' +
      '<dt>마감 시각</dt><dd class="tn">' + D.CUTOFF[o.method] + (D.OPEN.indexOf(o.status) >= 0 ? ' <span class="muted">오늘 ' + l.t + '</span>' : '') + '</dd>' +
      '<dt>출고 일시</dt><dd class="tn">' + (o.shippedAt ? f.ymd(o.shippedAt) + ' ' + f.hm(o.shippedAt) : o.partialAt ? f.dt(o.partialAt) + ' 일부 출고' : '<span class="muted">출고 전</span>') + '</dd>' +
      (o.method === '택배' ? '<dt>운송장 번호</dt><dd class="tn">' + (o.tracking || '<span class="muted">출고 시 발급</span>') + '</dd>' : '');
    $('memoNote').textContent = o.memos.length ? o.memos.length + '건' : '';
    $('memos').innerHTML = o.memos.length ? o.memos.map(function (m) { return '<li><p>' + A.esc(m.text) + '</p><p class="who"><b>' + m.by + '</b><time>' + f.dt(m.at) + '</time></p></li>'; }).join('') : '<li class="muted">남긴 메모가 없습니다.</li>';
  }

  /* 다음 단계 대화상자 */
  var mode = null;
  function openNext() {
    var nx = NEXT[o.status];
    $('dlgT').textContent = nx.label; $('dlgOk').textContent = nx.label;
    if (o.status === '부분 출고') {
      mode = 'partial';
      var x = o.lines.filter(function (y) { return y.shipped < y.qty; })[0], rem = x.qty - x.shipped, can = Math.min(rem, x.item.onHand);
      $('dlgBody').innerHTML = '<p style="margin-bottom:12px">' + A.esc(x.item.name) + ' 미출고 <b class="tn">' + rem + '박스</b>, 현재고 <b class="tn">' + x.item.onHand + '박스</b> (' + x.item.loc + ')' + (x.item.inbound ? ', 입고 예정 ' + f.mdw(x.item.inbound.date) + ' ' + x.item.inbound.qty + '박스' : '') + '</p>' +
        '<div class="field"><label for="shipQty">이번에 출고할 수량 (박스)<span class="req" aria-hidden="true">*</span></label>' +
        '<input class="inp tn" id="shipQty" inputmode="numeric" autocomplete="off" value="' + rem + '" style="width:140px" aria-describedby="shipErr" autofocus>' +
        '<p class="err" id="shipErr" hidden></p><p class="hint">미출고 수량보다 적게 출고하면 주문은 부분 출고 상태로 남습니다.</p></div>';
    } else {
      mode = 'next';
      $('dlgBody').innerHTML = '<p>' + nx.msg + '</p><p class="tn" style="margin-top:8px;color:var(--ink)">' + o.no + ', ' + A.esc(o.cust.name) + ', ' + o.lines.length + '개 품목 ' + o.qty + '박스</p><p class="err" id="dlgErr" role="alert" style="margin-top:10px" hidden></p>';
    }
    A.openLayer($('dlg'));
  }
  $('dlgCancel').addEventListener('click', A.closeLayer);
  $('dlgForm').addEventListener('submit', function (e) {
    e.preventDefault();
    if (mode === 'partial') {
      var x = o.lines.filter(function (y) { return y.shipped < y.qty; })[0], rem = x.qty - x.shipped, inp = $('shipQty'), v = inp.value.trim(), msg = '';
      if (!/^\d+$/.test(v) || +v < 1) msg = '출고할 수량을 1 이상의 숫자로 입력하세요.';
      else if (+v > rem) msg = '미출고 수량은 ' + rem + '박스입니다. ' + rem + ' 이하로 입력하세요.';
      else if (+v > x.item.onHand) msg = '현재고가 ' + x.item.onHand + '박스라 ' + v + '박스를 출고할 수 없습니다. ' + x.item.onHand + ' 이하로 입력하거나 입고 후 처리하세요.';
      if (msg) { $('shipErr').innerHTML = A.icon('alert') + msg; $('shipErr').hidden = false; inp.setAttribute('aria-invalid', 'true'); inp.focus(); inp.select(); return; }
      var q = +v, full = D.shipLine(o, x, q);
      A.closeLayer(); render();
      A.toast(full ? '잔량 ' + q + '박스를 출고해 주문이 출고 완료되었습니다.' : q + '박스를 출고했습니다. 미출고 ' + (x.qty - x.shipped) + '박스가 남았습니다.');
      return;
    }
    var nx = NEXT[o.status];
    if (nx.to === '출고 완료') {
      var sh = D.shortOf(o)[0];
      if (sh) { $('dlgErr').innerHTML = A.icon('alert') + A.esc(sh.item.name) + ' 현재고가 ' + sh.item.onHand + '박스라 ' + (sh.qty - sh.shipped) + '박스를 출고할 수 없습니다. 재고를 확인한 뒤 다시 처리하세요.'; $('dlgErr').hidden = false; return; }
      D.ship(o);
    } else D.setStatus(o, nx.to);
    A.closeLayer(); render(); A.toast('상태를 ' + A.ro(nx.to) + ' 바꿨습니다.');
  });

  /* 메모 */
  var ta = $('memoText');
  ta.addEventListener('input', function () { $('memoCnt').textContent = ta.value.length + ' / 200'; if (ta.value.trim()) { $('memoErr').hidden = true; ta.removeAttribute('aria-invalid'); } });
  $('memoForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var v = ta.value.trim();
    if (v.length < 2) { $('memoErr').innerHTML = A.icon('alert') + '메모 내용을 두 글자 이상 입력하세요.'; $('memoErr').hidden = false; ta.setAttribute('aria-invalid', 'true'); ta.focus(); return; }
    D.addMemo(o, v);
    ta.value = ''; $('memoCnt').textContent = '0 / 200'; render(); A.toast('메모를 남겼습니다.');
  });
  render();
})();
