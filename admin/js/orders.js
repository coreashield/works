(function () {
  'use strict';
  var D = DB, A = App, f = A.fmt, $ = function (id) { return document.getElementById(id); };
  var st = {
    tab: A.param('status') && D.STATUSES.indexOf(A.param('status')) >= 0 ? A.param('status') : '전체',
    q: A.param('q') || '', due: A.param('late') ? 'late' : (A.param('due') || ''), method: '',
    sort: 'created', dir: -1, page: 1, size: 20, sel: {}
  };
  A.mount(st.due === 'late' ? 'orders-late' : st.tab === '반품' ? 'orders-ret' : 'orders');
  $('qIcon').outerHTML = A.icon('search');
  $('exportBtn').innerHTML = A.icon('down') + '엑셀 내려받기';
  $('newBtn').innerHTML = A.icon('plus') + '주문 등록';
  $('q').value = st.q; $('fDue').value = st.due;
  var opens = D.orders.filter(function (o) { return D.OPEN.indexOf(o.status) >= 0; }).length;
  $('sub').textContent = '11월 누적 ' + f.n(D.orders.length) + '건, 처리 중 ' + opens + '건';
  var ORDER = { '주문 접수': 0, '피킹 중': 1, '출고 대기': 2, '부분 출고': 3, '출고 완료': 4, '반품': 5, '취소': 6 };

  function base() {
    var q = st.q.trim().toLowerCase();
    return D.orders.filter(function (o) {
      if (st.method && o.method !== st.method) return false;
      if (st.due === 'today' && !D.sameDay(o.due, D.TODAY)) return false;
      if (st.due === 'tomorrow' && D.dayDiff(o.due, D.TODAY) !== 1) return false;
      if (st.due === 'late' && !D.lateDays(o)) return false;
      if (q) {
        var hay = (o.no + ' ' + o.cust.name + ' ' + o.owner + ' ' + o.lines.map(function (x) { return x.item.name + ' ' + x.item.sku; }).join(' ')).toLowerCase();
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    });
  }
  function sorted(list) {
    var k = st.sort, dir = st.dir;
    return list.slice().sort(function (a, b) {
      var x, y;
      if (k === 'cust') { x = a.cust.name; y = b.cust.name; return x.localeCompare(y, 'ko') * dir || b.created - a.created; }
      if (k === 'status') { x = ORDER[a.status]; y = ORDER[b.status]; }
      else if (k === 'due') { x = +a.due; y = +b.due; }
      else { x = +a[k]; y = +b[k]; }
      return (x - y) * dir || b.created - a.created;
    });
  }
  var view = [], pageRows = [];
  function render() {
    var b = base();
    var counts = { '전체': b.length }; D.STATUSES.forEach(function (s) { counts[s] = 0; }); b.forEach(function (o) { counts[o.status]++; });
    $('tabs').innerHTML = ['전체'].concat(D.STATUSES).map(function (s) {
      var on = s === st.tab;
      return '<button type="button" class="tab" role="tab" aria-selected="' + on + '" aria-controls="panel" tabindex="' + (on ? 0 : -1) + '" data-s="' + s + '">' + s + '<span class="n">' + f.n(counts[s]) + '</span></button>';
    }).join('');
    view = sorted(st.tab === '전체' ? b : b.filter(function (o) { return o.status === st.tab; }));
    var pages = Math.max(1, Math.ceil(view.length / st.size));
    if (st.page > pages) st.page = pages;
    pageRows = view.slice((st.page - 1) * st.size, st.page * st.size);
    $('rows').innerHTML = pageRows.map(function (o) {
      var on = !!st.sel[o.no], today = D.sameDay(o.due, D.TODAY);
      return '<tr' + (on ? ' class="is-sel"' : '') + ' data-no="' + o.no + '">' +
        '<td class="chk"><input type="checkbox" class="check rowc" aria-label="' + o.no + ' 선택"' + (on ? ' checked' : '') + '></td>' +
        '<th scope="row" class="c-id"><a class="lnk" href="order.html?no=' + o.no + '">' + o.no + '</a></th>' +
        '<td class="c-hide muted">' + f.dt(o.created) + '</td>' +
        '<td class="c-main">' + A.esc(o.cust.name) + '</td>' +
        '<td class="ell c-sub">' + A.esc(A.itemsText(o)) + '</td>' +
        '<td class="r c-hide">' + f.n(o.qty) + '</td>' +
        '<td class="r c-b">' + f.n(o.amount) + '<span class="sr">원</span></td>' +
        '<td class="c-hide">' + o.method + '</td>' +
        '<td class="c-a" data-l="' + o.method + '">' + (today ? '<b style="font-weight:650">오늘</b>' : f.mdw(o.due)) + ' ' + A.late(o) + '</td>' +
        '<td class="c-st">' + A.chip(o.status) + '</td>' +
        '<td class="c-hide">' + o.owner + '</td></tr>';
    }).join('');
    var tq = 0, ta = 0; view.forEach(function (o) { tq += o.qty; ta += o.amount; });
    $('foot').innerHTML = view.length ? '<tr><td class="c-hide"></td><th scope="row" colspan="4">조회 합계 ' + f.n(view.length) + '건</th><td class="r">' + f.n(tq) + '<span class="unit"> 박스</span></td><td class="r">' + f.n(ta) + '<span class="unit"> 원</span></td><td colspan="4" class="c-hide"></td></tr>' : '';
    $('tbl').hidden = !view.length; $('empty').hidden = !!view.length;
    var from = view.length ? (st.page - 1) * st.size + 1 : 0;
    $('info').textContent = view.length ? f.n(from) + '–' + f.n(Math.min(view.length, st.page * st.size)) + ' / 전체 ' + f.n(view.length) + '건' : '0건';
    var h = '<button type="button" class="pg" data-p="' + (st.page - 1) + '"' + (st.page === 1 ? ' disabled' : '') + ' aria-label="이전 페이지">‹</button>';
    var list = [];
    for (var p = 1; p <= pages; p++) if (p === 1 || p === pages || Math.abs(p - st.page) <= 1 || (st.page <= 3 && p <= 4) || (st.page >= pages - 2 && p >= pages - 3)) list.push(p);
    list.forEach(function (p, i) {
      if (i && p - list[i - 1] > 1) h += '<span class="pg-gap" aria-hidden="true">…</span>';
      h += '<button type="button" class="pg" data-p="' + p + '"' + (p === st.page ? ' aria-current="page"' : '') + ' aria-label="' + p + '페이지">' + p + '</button>';
    });
    h += '<button type="button" class="pg" data-p="' + (st.page + 1) + '"' + (st.page === pages ? ' disabled' : '') + ' aria-label="다음 페이지">›</button>';
    $('pages').innerHTML = h;
    Array.prototype.forEach.call(document.querySelectorAll('#tbl thead th[data-k]'), function (th) {
      th.setAttribute('aria-sort', th.getAttribute('data-k') === st.sort ? (st.dir > 0 ? 'ascending' : 'descending') : 'none');
      var bt = th.querySelector('.sortb'), active = th.getAttribute('data-k') === st.sort;
      if (!bt.querySelector('svg')) bt.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 12 12" aria-hidden="true"></svg>');
      bt.querySelector('svg').innerHTML = active ? (st.dir > 0 ? '<path d="M6 9.500v-7M3 5l3-3 3 3"/>' : '<path d="M6 2.500v7M3 7l3 3 3-3"/>') : '<path d="m3.500 4.500 2.500-2.500 2.500 2.500M3.500 7.500 6 10l2.500-2.500"/>';
    });
    $('resetBtn').hidden = !(st.q || st.due || st.method || st.tab !== '전체');
    bulk();
  }
  function selected() { return D.orders.filter(function (o) { return st.sel[o.no]; }); }
  function bulk() {
    var s = selected(), n = s.length;
    $('bulk').hidden = !n;
    $('bulkN').textContent = n;
    $('bulkSum').textContent = '합계 ' + f.n(s.reduce(function (a, o) { return a + o.amount; }, 0)) + '원';
    var onPage = pageRows.filter(function (o) { return st.sel[o.no]; }).length, all = $('all');
    all.checked = pageRows.length > 0 && onPage === pageRows.length; all.indeterminate = onPage > 0 && onPage < pageRows.length;
  }
  function reset() { st.q = ''; st.due = ''; st.method = ''; st.tab = '전체'; st.page = 1; $('q').value = ''; $('fDue').value = ''; $('fMethod').value = ''; render(); }

  $('tabs').addEventListener('click', function (e) { var t = e.target.closest('.tab'); if (!t) return; st.tab = t.getAttribute('data-s'); st.page = 1; render(); $('tabs').querySelector('[aria-selected="true"]').focus(); });
  $('tabs').addEventListener('keydown', function (e) {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    var all = ['전체'].concat(D.STATUSES), i = all.indexOf(st.tab) + (e.key === 'ArrowRight' ? 1 : -1);
    st.tab = all[(i + all.length) % all.length]; st.page = 1; render(); $('tabs').querySelector('[aria-selected="true"]').focus(); e.preventDefault();
  });
  var to; $('q').addEventListener('input', function () { clearTimeout(to); var v = this.value; to = setTimeout(function () { st.q = v; st.page = 1; render(); }, 120); });
  $('q').addEventListener('keydown', function (e) { if (e.key === 'Escape' && this.value) { this.value = ''; st.q = ''; render(); } });
  $('fDue').addEventListener('change', function () { st.due = this.value; st.page = 1; render(); });
  $('fMethod').addEventListener('change', function () { st.method = this.value; st.page = 1; render(); });
  $('size').addEventListener('change', function () { st.size = +this.value; st.page = 1; render(); });
  $('resetBtn').addEventListener('click', reset); $('emptyReset').addEventListener('click', reset);
  $('pages').addEventListener('click', function (e) { var b = e.target.closest('.pg'); if (!b || b.disabled) return; st.page = +b.getAttribute('data-p'); render(); $('panel').scrollIntoView({ block: 'nearest' }); });
  document.querySelector('#tbl thead').addEventListener('click', function (e) {
    var b = e.target.closest('.sortb'); if (!b) return;
    var k = b.parentNode.getAttribute('data-k');
    if (st.sort === k) st.dir = -st.dir; else { st.sort = k; st.dir = (k === 'cust' || k === 'status' || k === 'due') ? 1 : -1; }
    st.page = 1; render(); document.querySelector('#tbl thead th[data-k="' + k + '"] .sortb').focus();
  });
  $('rows').addEventListener('change', function (e) {
    if (!e.target.classList.contains('rowc')) return;
    var tr = e.target.closest('tr'), no = tr.getAttribute('data-no');
    if (e.target.checked) st.sel[no] = 1; else delete st.sel[no];
    tr.classList.toggle('is-sel', e.target.checked); bulk();
  });
  $('all').addEventListener('change', function () { var on = this.checked; pageRows.forEach(function (o) { if (on) st.sel[o.no] = 1; else delete st.sel[o.no]; }); render(); });
  function rowsCsv(list) {
    return [['주문번호', '주문일시', '거래처', '품목', '수량(박스)', '금액(원)', '출고 방법', '출고 예정일', '상태', '지연(일)', '담당']].concat(list.map(function (o) {
      return [o.no, f.ymd(o.created) + ' ' + f.hm(o.created), o.cust.name, A.itemsText(o), o.qty, o.amount, o.method, f.ymd(o.due), o.status, D.lateDays(o) || '', o.owner];
    }));
  }
  $('bulk').addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]'); if (!b) return;
    var act = b.getAttribute('data-act'), s = selected();
    if (act === 'clear') { st.sel = {}; render(); return; }
    if (act === 'csv') { A.csv('선택주문_' + f.ymd(D.TODAY) + '.csv', rowsCsv(s)); A.toast('선택한 ' + s.length + '건을 내려받았습니다.'); return; }
    var from = act === 'pick' ? '주문 접수' : '출고 대기', toS = act === 'pick' ? '피킹 중' : '출고 완료';
    var want = s.filter(function (o) { return o.status === from; }), noStock = 0;
    var ok = want.filter(function (o) { var done = act === 'pick' ? D.setStatus(o, toS) : D.ship(o); if (!done) noStock++; return done; });
    var skip = s.length - want.length;
    st.sel = {}; render();
    A.toast(ok.length ? ok.length + '건을 ' + A.ro(toS) + ' 바꿨습니다.' + (skip ? ' ' + from + ' 상태가 아닌 ' + skip + '건은 그대로 두었습니다.' : '') + (noStock ? ' 현재고가 모자란 ' + noStock + '건은 출고하지 못했습니다.' : '')
      : noStock ? '현재고가 모자라 출고하지 못했습니다. 재고를 확인하세요.' : '선택한 주문 중 ' + from + ' 상태인 주문이 없습니다.');
  });
  $('bulkStatus').addEventListener('change', function () {
    var v = this.value; if (!v) return;
    var s = selected(), open = s.filter(function (o) { return D.OPEN.indexOf(o.status) >= 0; });
    var ok = open.filter(function (o) { return o.status !== '부분 출고' || v === '취소' ? D.setStatus(o, v) : false; }), same = open.filter(function (o) { return o.status === v; }).length - ok.length;
    var part = open.filter(function (o) { return o.status === '부분 출고'; }).length, closed = s.length - open.length;
    this.value = ''; st.sel = {}; render();
    var why = [];
    if (closed) why.push('출고가 끝났거나 취소된 ' + closed + '건');
    if (part) why.push('부분 출고 ' + part + '건');
    A.toast((ok.length ? ok.length + '건의 상태를 ' + A.ro(v) + ' 바꿨습니다.' : '상태를 바꾼 주문이 없습니다.') + (why.length ? ' ' + why.join(', ') + '은 그대로 두었습니다.' : ''));
  });
  $('exportBtn').addEventListener('click', function () { A.csv('주문목록_' + f.ymd(D.TODAY) + '.csv', rowsCsv(view)); A.toast('조회된 ' + f.n(view.length) + '건을 내려받았습니다.'); });
  /* 주문 등록 */
  $('nCust').insertAdjacentHTML('beforeend', D.customers.map(function (c) { return '<option value="' + c.id + '">' + A.esc(c.name) + ' (' + c.area + ')</option>'; }).join(''));
  $('nItem').insertAdjacentHTML('beforeend', D.items.map(function (i) { return '<option value="' + i.sku + '">' + i.sku + ' ' + A.esc(i.name) + ' ' + i.spec + '</option>'; }).join(''));
  function nErr(id, msg) { var e = $(id + 'Err'); if (msg) { e.innerHTML = A.icon('alert') + msg; e.hidden = false; $(id).setAttribute('aria-invalid', 'true'); } else { e.hidden = true; $(id).removeAttribute('aria-invalid'); } }
  function nItemOf() { var v = $('nItem').value; return D.items.filter(function (i) { return i.sku === v; })[0]; }
  function nPreview() {
    var it = nItemOf(), q = $('nQty').value.trim(), p = $('nPreview');
    if (!it) { p.innerHTML = A.icon('box') + '품목을 선택하면 가용 재고와 금액을 보여 줍니다.'; return; }
    var av = it.onHand - it.alloc, ok = /^\d+$/.test(q) && +q > 0;
    p.innerHTML = A.icon('box') + '가용 <b' + (av <= 0 ? ' style="color:var(--danger)"' : '') + '>' + f.n(av) + '</b> 박스 (' + it.loc + ')' + (ok ? ', 공급가액 <b>' + f.n(+q * it.price) + '</b>원' : '') +
      (ok && +q > Math.max(0, av) ? ' <span class="tag tag-warn">가용 초과, 부분 출고 가능성</span>' : '');
  }
  $('newBtn').addEventListener('click', function () {
    $('newForm').reset(); ['nCust', 'nItem', 'nQty', 'nDue'].forEach(function (id) { nErr(id, ''); });
    $('nDue').value = f.ymd(D.TODAY); nPreview(); A.openLayer($('dlg'));
  });
  $('nCancel').addEventListener('click', A.closeLayer);
  $('nCust').addEventListener('change', function () { var v = this.value, c = D.customers.filter(function (x) { return x.id === v; })[0]; if (c) { $('nMethod').value = c.method; nErr('nCust', ''); } });
  $('nItem').addEventListener('change', function () { if (this.value) nErr('nItem', ''); nPreview(); });
  $('nQty').addEventListener('input', function () { nErr('nQty', ''); nPreview(); });
  $('nDue').addEventListener('input', function () { nErr('nDue', ''); });
  $('newForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var bad = null, q = $('nQty').value.trim(), due = /^(\d{4})-(\d{2})-(\d{2})$/.exec($('nDue').value), dd = due ? new Date(+due[1], +due[2] - 1, +due[3]) : null;
    function fail(id, msg) { nErr(id, msg); if (!bad) bad = id; }
    if (!$('nCust').value) fail('nCust', '거래처를 선택하세요.');
    if (!$('nItem').value) fail('nItem', '품목을 선택하세요.');
    if (q === '') fail('nQty', '수량을 입력하세요.'); else if (!/^\d+$/.test(q) || +q < 1) fail('nQty', '수량은 1 이상의 정수로 입력하세요.'); else if (+q > 999) fail('nQty', '한 번에 999박스까지 등록할 수 있습니다.');
    if (!dd) fail('nDue', '출고 예정일을 입력하세요.'); else if (dd < D.TODAY) fail('nDue', '출고 예정일은 오늘(' + f.ymd(D.TODAY) + ') 이후여야 합니다.'); else if (dd.getDay() === 0) fail('nDue', '일요일은 출고하지 않습니다. 다른 날짜를 선택하세요.');
    if (bad) { $(bad).focus(); return; }
    var it = nItemOf(), c = D.customers.filter(function (x) { return x.id === $('nCust').value; })[0];
    var o = D.addOrder(c, it, +q, $('nMethod').value, dd);
    A.closeLayer(); st.tab = '전체'; st.q = ''; st.due = ''; st.method = ''; st.sort = 'created'; st.dir = -1; st.page = 1; $('q').value = ''; $('fDue').value = ''; $('fMethod').value = '';
    render(); A.toast(o.no + ' 주문을 등록했습니다.');
  });
  render();
})();
