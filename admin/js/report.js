(function () {
  'use strict';
  var D = DB, A = App, f = A.fmt, $ = function (id) { return document.getElementById(id); };
  A.mount('report');
  $('printBtn').innerHTML = A.icon('print') + '인쇄';
  $('exportBtn').innerHTML = A.icon('down') + '엑셀 내려받기';
  var MIN = new Date(2026, 10, 1), st = { from: MIN, to: D.TODAY, method: '', grade: '', sort: 'amt', dir: -1, lateAll: false }, rows = [], redraw = null;
  var LATE_N = 4, TOP_N = 9;
  function parse(v) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; }
  function setInputs() { $('from').value = f.ymd(st.from); $('to').value = f.ymd(st.to); }
  function pct(a, b) { return b ? (a / b * 100).toFixed(1) + '%' : '–'; }
  function day0(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
  function lateBy(o) { return D.dayDiff(o.shippedAt, o.due); }
  function zero(n) { return n ? f.n(n) : '<span class="muted">0</span>'; }
  function sortIcons(sel) {
    Array.prototype.forEach.call(document.querySelectorAll(sel + ' thead th[data-k]'), function (th) {
      var active = th.getAttribute('data-k') === st.sort, bt = th.querySelector('.sortb');
      th.setAttribute('aria-sort', active ? (st.dir > 0 ? 'ascending' : 'descending') : 'none');
      if (!bt.querySelector('svg')) bt.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 12 12" aria-hidden="true"></svg>');
      bt.querySelector('svg').innerHTML = active ? (st.dir > 0 ? '<path d="M6 9.500v-7M3 5l3-3 3 3"/>' : '<path d="M6 2.500v7M3 7l3 3 3-3"/>') : '<path d="m3.500 4.500 2.500-2.500 2.500 2.500M3.500 7.500 6 10l2.500-2.500"/>';
    });
  }

  function render() {
    var list = D.orders.filter(function (o) {
      if (!o.shippedAt) return false;
      var d = day0(o.shippedAt);
      return d >= st.from && d <= st.to && (!st.method || o.method === st.method) && (!st.grade || o.cust.grade === st.grade);
    });
    var amt = 0, qty = 0, ontime = 0, ret = 0;
    list.forEach(function (o) { amt += o.amount; qty += o.qty; if (lateBy(o) <= 0) ontime++; if (o.status === '반품') ret++; });
    var days = Math.max(1, D.dayDiff(st.to, st.from) + 1);
    $('sub').textContent = f.ymd(st.from) + ' ~ ' + f.ymd(st.to) + ' (' + days + '일)' + (st.method ? ', ' + st.method : '') + (st.grade ? ', ' + st.grade + '등급 거래처' : '') + ', 출고 완료 처리일 기준';

    /* 일별 + 주차별 */
    var data = [], weeks = [], wk = null, biz = 0;
    for (var d = new Date(st.from); d <= st.to; d = D.addDays(d, 1)) {
      if (d.getDay() === 0) continue;
      var v = 0, n = 0, q = 0, on = 0, rt = 0;
      list.forEach(function (o) { if (D.sameDay(o.shippedAt, d)) { v += o.amount; n++; q += o.qty; if (lateBy(o) <= 0) on++; if (o.status === '반품') rt++; } });
      biz++;
      var isT = D.sameDay(d, D.TODAY), mon = D.addDays(d, 1 - d.getDay());
      data.push({ x: f.md(d), sub: isT ? '오늘' : f.wd(d), v: v, tip: '<span class="t">' + f.mdw(d) + (isT ? ' ' + f.hm(D.NOW) + ' 현재' : '') + '</span><span class="k" style="background:#3FC7BD"></span><b>' + f.n(v) + '원</b><br>' + n + '건 출고' + (n - on ? ', 늦은 출고 ' + (n - on) + '건' : '') });
      if (!wk || +wk.mon !== +mon) { wk = { mon: mon, from: new Date(d), to: new Date(d), biz: 0, n: 0, q: 0, v: 0, on: 0, rt: 0, open: false }; weeks.push(wk); }
      wk.to = new Date(d); wk.biz++; wk.n += n; wk.q += q; wk.v += v; wk.on += on; wk.rt += rt; if (isT) wk.open = true;
    }
    $('weekRows').innerHTML = weeks.map(function (w, i) {
      var p = weeks[i - 1], avg = w.v / w.biz, chg = '<span class="muted">–</span>';
      if (p && p.v && !w.open) { var c = (avg / (p.v / p.biz) - 1) * 100; chg = '<span class="' + (c < 0 ? 'dn' : 'up') + '">' + (c < 0 ? '−' : '+') + Math.abs(c).toFixed(1) + '%</span>'; }
      return '<tr><th scope="row">' + (w.mon.getMonth() + 1) + '월 ' + (Math.floor((w.mon.getDate() - 1) / 7) + 1) + '주' + (w.open ? ' <span class="tag">진행 중</span>' : '') + '</th>' +
        '<td>' + f.mdw(w.from) + (D.sameDay(w.from, w.to) ? '' : ' ~ ' + f.mdw(w.to)) + '</td><td class="r">' + w.biz + '</td><td class="r">' + f.n(w.n) + '</td><td class="r">' + f.n(w.q) + '</td><td class="r"><b style="font-weight:650">' + f.n(w.v) + '</b></td>' +
        '<td class="r">' + f.n(avg) + '</td><td class="r">' + chg + '</td><td class="r">' + pct(w.on, w.n) + '</td><td class="r">' + zero(w.n - w.on) + '</td><td class="r">' + zero(w.rt) + '</td></tr>';
    }).join('');
    $('weekFoot').innerHTML = list.length ? '<tr><th scope="row" colspan="2">조회 기간 합계</th><td class="r">' + biz + '</td><td class="r">' + f.n(list.length) + '</td><td class="r">' + f.n(qty) + '</td><td class="r">' + f.n(amt) + '</td><td class="r">' + f.n(amt / biz) + '</td><td></td>' +
      '<td class="r">' + pct(ontime, list.length) + '</td><td class="r">' + f.n(list.length - ontime) + '</td><td class="r">' + ret + '</td></tr>' : '';
    $('weeks').hidden = !list.length; $('weekEmpty').hidden = !!list.length;
    $('weekNote').textContent = list.length ? '영업일 ' + biz + '일, 일요일 휴무 제외' : '';

    var showAvg = data.length > 2 && biz;
    $('avgKey').textContent = showAvg ? '영업일 평균 ' + f.man(amt / biz) + '원' : ''; $('avgKey').parentNode.hidden = !showAvg;
    var opt = { data: list.length ? data : [], avg: showAvg ? amt / biz : 0, h: function (w) { return w < 520 ? 260 : 384; }, label: '일별 출고 금액 선 차트' };
    if (redraw) redraw(opt); else redraw = A.line($('line'), opt);

    /* 늦은 출고: 왜 늦었나 */
    var lates = list.filter(function (o) { return lateBy(o) > 0; }).sort(function (a, b) { return b.shippedAt - a.shippedAt; });
    var why = {}; lates.forEach(function (o) { var k = o.lateWhy || '사유 미입력'; why[k] = (why[k] || 0) + 1; });
    var wl = Object.keys(why).map(function (k) { return [k, why[k]]; }).sort(function (a, b) { return b[1] - a[1] || (a[0] < b[0] ? -1 : 1); }), wmax = wl.length ? wl[0][1] : 1;
    $('lateNote').textContent = list.length ? '출고 ' + f.n(list.length) + '건 중 ' + lates.length + '건 (' + pct(lates.length, list.length) + ')' : '';
    $('whys').innerHTML = wl.map(function (c) { return '<span>' + c[0] + '</span><span class="t"><i style="width:' + (c[1] / wmax * 100) + '%"></i></span><span class="v">' + c[1] + '건</span>'; }).join('');
    $('whys').hidden = !wl.length;
    var shown = st.lateAll ? lates : lates.slice(0, LATE_N);
    $('lateList').innerHTML = lates.length ? shown.map(function (o) {
      return '<li><span class="nm"><a class="lnk tn" href="order.html?no=' + o.no + '">' + o.no + '</a> ' + A.esc(o.cust.name) + '</span><span class="qty"><b>' + lateBy(o) + '일</b> 늦음</span>' +
        '<span class="meta">예정 ' + f.mdw(o.due) + ', 출고 ' + f.mdw(o.shippedAt) + '</span><span class="why">' + (o.lateWhy || '사유 미입력') + '</span></li>';
    }).join('') + (lates.length > LATE_N ? '<li class="more"><button type="button" class="btn btn-sm btn-link" id="lateMore" aria-expanded="' + st.lateAll + '">' + (st.lateAll ? '최근 ' + LATE_N + '건만 보기' : '나머지 ' + (lates.length - LATE_N) + '건 더 보기') + '</button></li>' : '')
      : '<li class="none">' + (list.length ? '조회 기간에 예정일보다 늦게 나간 출고가 없습니다.' : '조회된 출고가 없습니다.') + '</li>';

    /* 많이 나간 품목: 재고가 따라가는지 함께 본다 */
    var im = {};
    list.forEach(function (o) { o.lines.forEach(function (x) { var r = im[x.item.sku] || (im[x.item.sku] = { item: x.item, q: 0, v: 0 }); r.q += x.qty; r.v += x.qty * x.price; }); });
    var il = Object.keys(im).map(function (k) { return im[k]; }).sort(function (a, b) { return b.q - a.q || b.v - a.v; });
    $('itemRows').innerHTML = il.slice(0, TOP_N).map(function (r, i) {
      var it = r.item, av = it.onHand - it.alloc, c = D.cover(it), dd = c.days, dt = !c.daily ? '–' : dd < 10 ? dd.toFixed(1) + '일' : Math.round(dd) + '일';
      return '<tr><th scope="row"><span class="rk">' + (i + 1) + '</span>' + A.esc(it.name) + ' <span class="unit">' + it.spec + '</span></th><td class="r">' + f.n(r.q) + '</td><td class="r">' + f.n(r.v) + '</td>' +
        '<td class="r"' + (av < 0 ? ' style="color:var(--danger);font-weight:650"' : '') + '>' + f.n(av) + '</td><td class="r">' + (c.daily && dd < 3 ? '<b class="soon">' + dt + '</b>' : dt) + '</td>' +
        '<td>' + (it.inbound ? f.mdw(it.inbound.date) + ' <span class="muted">' + f.n(it.inbound.qty) + '</span>' : (c.daily && dd < 3 ? '<span class="tag tag-danger">발주 필요</span>' : '<span class="muted">–</span>')) + '</td></tr>';
    }).join('');
    $('items').hidden = !il.length; $('itemEmpty').hidden = !!il.length;
    $('itemNote').textContent = il.length ? '출고 수량 상위 ' + Math.min(TOP_N, il.length) + '개 / 출고된 품목 ' + il.length + '개' : '';

    /* 출고 방법별 */
    var mt = {};
    list.forEach(function (o) { var r = mt[o.method] || (mt[o.method] = { n: 0, v: 0, on: 0 }); r.n++; r.v += o.amount; if (lateBy(o) <= 0) r.on++; });
    $('methRows').innerHTML = D.METHODS.filter(function (k) { return mt[k]; }).sort(function (a, b) { return mt[b].v - mt[a].v; }).map(function (k) {
      var r = mt[k];
      return '<tr><th scope="row">' + k + '</th><td class="r">' + f.n(r.n) + '</td><td class="r">' + f.n(r.v / 10000) + '</td><td class="r">' + pct(r.v, amt) + '</td><td class="r">' + pct(r.on, r.n) + '</td><td class="r">' + zero(r.n - r.on) + '</td></tr>';
    }).join('');
    $('meths').hidden = !list.length;

    /* 품목군 */
    var cat = {}; list.forEach(function (o) { o.lines.forEach(function (x) { cat[x.item.cat] = (cat[x.item.cat] || 0) + x.qty * x.price; }); });
    var cl = Object.keys(cat).map(function (k) { return [k, cat[k]]; }).sort(function (a, b) { return b[1] - a[1]; }), cmax = cl.length ? cl[0][1] : 1;
    $('cats').innerHTML = cl.length ? cl.map(function (c) { return '<span>' + c[0] + '</span><span class="t"><i style="width:' + (c[1] / cmax * 100) + '%"></i></span><span class="v">' + f.n(c[1] / 10000) + '</span>'; }).join('') : '<p class="muted" style="grid-column:1/-1">조회된 출고가 없습니다.</p>';

    /* 거래처 */
    var by = {};
    list.forEach(function (o) {
      var r = by[o.cust.id] || (by[o.cust.id] = { name: o.cust.name, grade: o.cust.grade, n: 0, qty: 0, amt: 0, on: 0, ret: 0 });
      r.n++; r.qty += o.qty; r.amt += o.amount; if (lateBy(o) <= 0) r.on++; if (o.status === '반품') r.ret++;
    });
    rows = Object.keys(by).map(function (k) { var r = by[k]; r.ontime = r.on / r.n; return r; }).sort(function (a, b) {
      if (st.sort === 'name') return a.name.localeCompare(b.name, 'ko') * st.dir;
      return (a[st.sort] - b[st.sort]) * st.dir || b.amt - a.amt;
    });
    var top = rows.length ? Math.max.apply(null, rows.map(function (x) { return x.amt; })) : 1, vsum = 0;
    $('rows').innerHTML = rows.map(function (r) {
      var vat = Math.round(r.amt * 0.1), share = amt ? r.amt / amt * 100 : 0; vsum += vat;
      return '<tr><th scope="row">' + A.esc(r.name) + '</th><td>' + r.grade + '</td><td class="r">' + r.n + '</td><td class="r">' + f.n(r.qty) + '</td><td class="r">' + f.n(r.amt) + '</td><td class="r">' + f.n(vat) + '</td><td class="r"><b style="font-weight:650">' + f.n(r.amt + vat) + '</b></td>' +
        '<td><span style="display:inline-block;width:42px;text-align:right">' + share.toFixed(1) + '%</span><span class="share" aria-hidden="true"><i style="width:' + (r.amt / top * 100) + '%"></i></span></td>' +
        '<td class="r">' + (r.ontime * 100).toFixed(1) + '%</td><td class="r">' + zero(r.n - r.on) + '</td><td class="r">' + zero(r.ret) + '</td></tr>';
    }).join('');
    $('foot').innerHTML = rows.length ? '<tr><th scope="row" colspan="2">합계 ' + rows.length + '개 거래처</th><td class="r">' + f.n(list.length) + '</td><td class="r">' + f.n(qty) + '</td><td class="r">' + f.n(amt) + '</td><td class="r">' + f.n(vsum) + '</td><td class="r">' + f.n(amt + vsum) + '</td><td>100%</td><td class="r">' + pct(ontime, list.length) + '</td><td class="r">' + f.n(list.length - ontime) + '</td><td class="r">' + ret + '</td></tr>' : '';
    $('tbl').hidden = !rows.length; $('empty').hidden = !!rows.length;
    $('custNote').textContent = rows.length ? rows.length + '개 거래처, 부가세는 거래처별 공급가액의 10%' : '';
    sortIcons('#tbl');
  }
  function err(msg, el) {
    var e = $('qErr');
    ['from', 'to'].forEach(function (id) { $(id).removeAttribute('aria-invalid'); });
    if (!msg) { e.hidden = true; return; }
    e.innerHTML = A.icon('alert') + msg; e.hidden = false; el.setAttribute('aria-invalid', 'true'); el.focus();
  }
  $('query').addEventListener('submit', function (e) {
    e.preventDefault();
    var a = parse($('from').value), b = parse($('to').value);
    if (!a) return err('출고일 시작일을 입력하세요.', $('from'));
    if (!b) return err('출고일 종료일을 입력하세요.', $('to'));
    if (a > b) return err('시작일(' + f.ymd(a) + ')이 종료일(' + f.ymd(b) + ')보다 늦습니다. 날짜를 바꿔 주세요.', $('from'));
    if (a < MIN) return err('이 화면은 이번 달(2026-11-01 이후) 출고만 조회합니다. 지난달 실적은 월 마감 자료에서 확인하세요.', $('from'));
    if (b > D.TODAY) return err('종료일은 오늘(' + f.ymd(D.TODAY) + ')까지만 선택할 수 있습니다.', $('to'));
    err(''); st.from = a; st.to = b; st.method = $('rMethod').value; st.grade = $('rGrade').value; st.lateAll = false;
    Array.prototype.forEach.call(document.querySelectorAll('input[name="preset"]'), function (r) { r.checked = false; });
    render(); A.toast(f.ymd(a) + ' ~ ' + f.ymd(b) + ' 출고를 조회했습니다.');
  });
  Array.prototype.forEach.call(document.querySelectorAll('input[name="preset"]'), function (r) {
    r.addEventListener('change', function () {
      st.to = D.TODAY; st.from = r.value === '7' ? D.addDays(D.TODAY, -6) : r.value === 't' ? D.TODAY : MIN;
      st.method = $('rMethod').value; st.grade = $('rGrade').value; st.lateAll = false; err(''); setInputs(); render();
    });
  });
  $('resetBtn').addEventListener('click', function () {
    st.from = MIN; st.to = D.TODAY; st.method = ''; st.grade = ''; st.lateAll = false; $('rMethod').value = ''; $('rGrade').value = '';
    document.querySelector('input[name="preset"][value="m"]').checked = true; err(''); setInputs(); render();
  });
  $('lateList').addEventListener('click', function (e) {
    if (!e.target.closest('#lateMore')) return;
    st.lateAll = !st.lateAll; render(); $('lateMore').focus();
  });
  document.querySelector('#tbl thead').addEventListener('click', function (e) {
    var b = e.target.closest('.sortb'); if (!b) return; var k = b.parentNode.getAttribute('data-k');
    if (st.sort === k) st.dir = -st.dir; else { st.sort = k; st.dir = k === 'name' ? 1 : -1; }
    render(); document.querySelector('#tbl thead th[data-k="' + k + '"] .sortb').focus();
  });
  $('exportBtn').addEventListener('click', function () {
    A.csv('출고리포트_' + f.ymd(st.from) + '_' + f.ymd(st.to) + '.csv', [['거래처', '등급', '출고(건)', '수량(박스)', '공급가액', '부가세', '합계', '정시 출고율', '늦은 출고(건)', '반품(건)']].concat(rows.map(function (r) {
      var vat = Math.round(r.amt * 0.1); return [r.name, r.grade, r.n, r.qty, r.amt, vat, r.amt + vat, (r.ontime * 100).toFixed(1) + '%', r.n - r.on, r.ret];
    })));
    A.toast(rows.length + '개 거래처 실적을 내려받았습니다.');
  });
  $('printBtn').addEventListener('click', function () { window.print(); });
  setInputs(); render();
})();
