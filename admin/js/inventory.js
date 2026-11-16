(function () {
  'use strict';
  var D = DB, A = App, f = A.fmt, $ = function (id) { return document.getElementById(id); };
  var st = { q: '', zone: '', cat: '', low: !!A.param('low'), sort: 'sku', dir: 1, tab: A.param('tab') === 'history' ? 'history' : 'stock', hq: '', htype: '', hn: 50 };
  A.mount(st.tab === 'history' ? 'inventory-history' : st.low ? 'inventory-low' : 'inventory');
  $('qIcon').outerHTML = A.icon('search'); $('hqIcon').outerHTML = A.icon('search');
  $('exportBtn').innerHTML = A.icon('down') + '엑셀 내려받기';
  $('adjustBtn').innerHTML = A.icon('swap') + '재고 조정';
  $('dClose').innerHTML = A.icon('x');
  $('fLow').checked = st.low;
  var cats = []; D.items.forEach(function (i) { if (cats.indexOf(i.cat) < 0) cats.push(i.cat); });
  $('fCat').insertAdjacentHTML('beforeend', cats.map(function (c) { return '<option>' + c + '</option>'; }).join(''));
  $('aItem').insertAdjacentHTML('beforeend', D.items.map(function (i) { return '<option value="' + i.sku + '">' + i.sku + ' ' + A.esc(i.name) + '</option>'; }).join(''));

  function avail(i) { return i.onHand - i.alloc; }
  function state(i) {
    if (avail(i) < 0) return { k: 'out', tag: '<span class="tag tag-danger">가용 부족 ' + f.n(avail(i)) + '</span>', t: '가용 부족' };
    if (i.onHand < i.safety) return { k: 'low', tag: '<span class="tag tag-warn">미달 ' + f.n(i.onHand - i.safety) + '</span>', t: '안전재고 미달' };
    return { k: '', tag: '<span class="muted">정상</span>', t: '정상' };
  }
  /* 막대는 안전재고의 4배까지를 한 칸으로 본다. 눈금(25%)이 안전재고 */
  function level(i) {
    var s = state(i), x = i.onHand / i.safety, pct = Math.min(100, x / 4 * 100);
    return '<span class="lvl ' + s.k + '"><span class="lvl-bar" role="img" aria-label="현재고 ' + i.onHand + ', 안전재고 ' + i.safety + ', ' + s.t + '"><i style="width:' + pct + '%"></i><u style="left:25%"></u></span>' +
      (s.k ? s.tag : '<span class="x tn">' + x.toFixed(1) + '배</span>') + '</span>';
  }
  /* 재고 일수: 가용 재고를 최근 2주 하루 평균 출고량으로 나눈 값 */
  function days(i) {
    var c = D.cover(i);
    if (!c.daily) return { v: Infinity, h: '<span class="muted">출고 없음</span>' };
    var d = c.days, t = d < 10 ? d.toFixed(1) : String(Math.round(d));
    return { v: d, h: (d < 3 ? '<b class="soon">' + t + '일</b>' : t + '일') };
  }
  var view = [];
  function render() {
    var q = st.q.trim().toLowerCase();
    view = D.items.filter(function (i) {
      if (st.zone && i.loc[0] !== st.zone) return false;
      if (st.cat && i.cat !== st.cat) return false;
      if (st.low && !(i.onHand < i.safety || avail(i) < 0)) return false;
      if (q && (i.name + ' ' + i.sku + ' ' + i.loc).toLowerCase().indexOf(q) < 0) return false;
      return true;
    }).sort(function (a, b) {
      var k = st.sort, x, y;
      if (k === 'sku' || k === 'loc') return (a[k] < b[k] ? -1 : a[k] > b[k] ? 1 : 0) * st.dir;
      if (k === 'avail') { x = avail(a); y = avail(b); } else if (k === 'ratio') { x = a.onHand / a.safety; y = b.onHand / b.safety; }
      else if (k === 'days') { x = Math.min(9999, days(a).v); y = Math.min(9999, days(b).v); } else { x = a[k]; y = b[k]; }
      return (x - y) * st.dir || (a.sku < b.sku ? -1 : 1);
    });
    $('rows').innerHTML = view.map(function (i) {
      var av = avail(i), s = state(i);
      return '<tr data-sku="' + i.sku + '"><td class="c-hide">' + i.sku + '</td>' +
        '<th scope="row" class="c-id full">' + A.esc(i.name) + ' <span class="unit">' + i.spec + '</span></th>' +
        '<td class="c-sub" data-l="' + i.sku + '">' + A.rack(i.loc) + '</td>' +
        '<td class="r c-a" data-l="현재고"><b style="font-weight:650">' + f.n(i.onHand) + '</b></td><td class="r c-hide">' + (i.alloc ? f.n(i.alloc) : '<span class="muted">0</span>') + '</td>' +
        '<td class="r c-b" data-l="가용"' + (av < 0 ? ' style="color:var(--danger);font-weight:650"' : '') + '>' + f.n(av) + '</td><td class="r c-hide">' + f.n(i.safety) + '</td>' +
        '<td class="c-st">' + level(i) + '</td>' +
        '<td class="r c-c" data-l="재고 일수">' + days(i).h + '</td>' +
        '<td class="c-hide">' + (i.inbound ? f.mdw(i.inbound.date) + ' <span class="muted">' + f.n(i.inbound.qty) + '</span>' : '<span class="muted">–</span>') + '</td>' +
        '<td class="r c-hide"><button type="button" class="btn btn-sm btn-link adj" aria-label="' + A.esc(i.name) + ' 재고 조정">조정</button></td></tr>';
    }).join('');
    $('tbl').hidden = !view.length; $('empty').hidden = !!view.length;
    var lowN = D.items.filter(function (i) { return i.onHand < i.safety; }).length, tot = 0; D.items.forEach(function (i) { tot += i.onHand; });
    $('sub').textContent = D.items.length + '개 품목, 현재고 합계 ' + f.n(tot) + '박스, 안전재고 미달 ' + lowN + '개';
    $('info').textContent = view.length + '개 품목 표시';
    $('nStock').textContent = D.items.length; $('nHist').textContent = f.n(D.moves.length);
    Array.prototype.forEach.call(document.querySelectorAll('#tbl thead th[data-k]'), function (th) {
      var active = th.getAttribute('data-k') === st.sort, bt = th.querySelector('.sortb');
      th.setAttribute('aria-sort', active ? (st.dir > 0 ? 'ascending' : 'descending') : 'none');
      if (!bt.querySelector('svg')) bt.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 12 12" aria-hidden="true"></svg>');
      bt.querySelector('svg').innerHTML = active ? (st.dir > 0 ? '<path d="M6 9.500v-7M3 5l3-3 3 3"/>' : '<path d="M6 2.500v7M3 7l3 3 3-3"/>') : '<path d="m3.500 4.500 2.500-2.500 2.500 2.500M3.500 7.500 6 10l2.500-2.500"/>';
    });
  }
  function typeTag(t) { return '<span class="chip ' + ({ '입고': 'st-done', '출고': 'st-new', '반품 입고': 'st-ret', '실사 조정': 'st-cancel' }[t]) + '" style="padding-left:7px">' + t + '</span>'; }
  function renderHist() {
    var q = st.hq.trim().toLowerCase();
    var list = D.moves.filter(function (m) {
      if (st.htype && m.type !== st.htype) return false;
      if (q && (m.item.name + ' ' + m.item.sku + ' ' + m.ref + ' ' + m.note).toLowerCase().indexOf(q) < 0) return false;
      return true;
    });
    $('hrows').innerHTML = list.slice(0, st.hn).map(function (m) {
      var ref = /^SO/.test(m.ref) ? '<a class="lnk" href="order.html?no=' + m.ref + '">' + m.ref + '</a>' : m.ref;
      return '<tr><td class="c-a muted">' + f.dt(m.at) + '</td><td class="c-st">' + typeTag(m.type) + '</td><td class="c-hide">' + m.item.sku + '</td><th scope="row" class="c-id full">' + A.esc(m.item.name) + '</th>' +
        '<td class="r c-b ' + (m.qty > 0 ? 'plus' : 'minus') + '">' + (m.qty > 0 ? '+' : '') + f.n(m.qty) + '</td><td class="c-sub">' + ref + '</td><td class="c-sub">' + (m.note ? A.esc(m.note) : '<span class="muted c-hide">–</span>') + '</td><td class="c-hide">' + m.who + '</td></tr>';
    }).join('');
    $('htbl').hidden = !list.length; $('hempty').hidden = !!list.length;
    $('hinfo').textContent = f.n(Math.min(st.hn, list.length)) + ' / ' + f.n(list.length) + '건';
    $('hmore').hidden = list.length <= st.hn;
  }
  function setTab(t, focus) {
    st.tab = t;
    ['stock', 'history'].forEach(function (k) {
      var on = k === t, b = $('tab-' + k);
      b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; $('p-' + k).hidden = !on;
      if (on && focus) b.focus();
    });
    if (t === 'history') renderHist();
  }
  $('tabs').addEventListener('click', function (e) { var b = e.target.closest('.tab'); if (b) setTab(b.id.slice(4)); });
  $('tabs').addEventListener('keydown', function (e) { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); setTab(st.tab === 'stock' ? 'history' : 'stock', true); } });
  var to; $('q').addEventListener('input', function () { var v = this.value; clearTimeout(to); to = setTimeout(function () { st.q = v; render(); }, 120); });
  $('fZone').addEventListener('change', function () { st.zone = this.value; render(); });
  $('fCat').addEventListener('change', function () { st.cat = this.value; render(); });
  $('fLow').addEventListener('change', function () { st.low = this.checked; render(); });
  $('hq').addEventListener('input', function () { st.hq = this.value; st.hn = 50; renderHist(); });
  $('hType').addEventListener('change', function () { st.htype = this.value; st.hn = 50; renderHist(); });
  $('hmore').addEventListener('click', function () { st.hn += 50; renderHist(); });
  document.querySelector('#tbl thead').addEventListener('click', function (e) {
    var b = e.target.closest('.sortb'); if (!b) return; var k = b.parentNode.getAttribute('data-k');
    if (st.sort === k) st.dir = -st.dir; else { st.sort = k; st.dir = 1; }
    render(); document.querySelector('#tbl thead th[data-k="' + k + '"] .sortb').focus();
  });
  $('exportBtn').addEventListener('click', function () {
    A.csv('재고현황_' + f.ymd(D.TODAY) + '.csv', [['SKU', '품목', '규격', '로케이션', '현재고', '할당', '가용', '안전재고', '상태', '재고 일수', '입고 예정일', '입고 예정 수량']].concat(view.map(function (i) {
      var dv = days(i).v;
      return [i.sku, i.name, i.spec, i.loc, i.onHand, i.alloc, avail(i), i.safety, state(i).t, isFinite(dv) ? dv.toFixed(1) : '', i.inbound ? f.ymd(i.inbound.date) : '', i.inbound ? i.inbound.qty : ''];
    })));
    A.toast('표시된 ' + view.length + '개 품목을 내려받았습니다.');
  });

  /* 재고 조정 옆 패널 */
  var cur = null;
  var REASONS = { in: ['발주 입고', '반품 입고', '기타'], out: ['파손 폐기', '샘플 출고', '사내 사용', '기타'], count: ['정기 실사', '수시 실사', '기타'] };
  function aType() { return document.querySelector('input[name="aType"]:checked').value; }
  function clearErr(id) { $(id + 'Err').hidden = true; $(id).removeAttribute('aria-invalid'); }
  function setErr(id, msg) { $(id + 'Err').innerHTML = A.icon('alert') + msg; $(id + 'Err').hidden = false; $(id).setAttribute('aria-invalid', 'true'); }
  function after() {
    var v = $('aQty').value.trim(); if (!cur || !/^\d+$/.test(v)) return null;
    var t = aType(), n = +v; return t === 'in' ? cur.onHand + n : t === 'out' ? cur.onHand - n : n;
  }
  function preview() {
    var a = after(), p = $('aPreview');
    if (!cur) { p.innerHTML = A.icon('box') + '품목을 선택하면 조정 후 재고를 미리 보여 줍니다.'; return; }
    if (a == null) { p.innerHTML = A.icon('box') + '현재고 <b>' + f.n(cur.onHand) + '</b> 박스. 수량을 입력하면 조정 후 재고를 보여 줍니다.'; return; }
    var diff = a - cur.onHand;
    p.innerHTML = A.icon('swap') + '현재고 <b>' + f.n(cur.onHand) + '</b> ' + A.icon('arrow') + ' <b' + (a < 0 ? ' style="color:var(--danger)"' : '') + '>' + f.n(a) + '</b> 박스 <span class="muted">(' + (diff > 0 ? '+' : '') + f.n(diff) + ')</span>' +
      (a >= 0 && a < cur.safety ? ' <span class="tag tag-warn">안전재고 ' + cur.safety + ' 미달</span>' : '');
  }
  function fillItem() {
    $('dSub').textContent = cur ? cur.sku + ' ' + cur.name + ' (' + cur.spec + '), ' + cur.loc : '조정할 품목과 수량을 입력하세요.';
    $('dStock').hidden = !cur; $('dHist').hidden = !cur;
    if (!cur) { preview(); return; }
    var av = avail(cur);
    $('dFigures').innerHTML = '<div><dt>현재고</dt><dd class="tn">' + f.n(cur.onHand) + '</dd></div><div><dt>할당</dt><dd class="tn">' + f.n(cur.alloc) + '</dd></div><div><dt>가용</dt><dd class="tn' + (av < 0 ? ' neg' : '') + '">' + f.n(av) + '</dd></div><div><dt>안전재고</dt><dd class="tn">' + f.n(cur.safety) + '</dd></div>';
    var bal = cur.onHand;
    $('dMoves').innerHTML = D.moves.filter(function (m) { return m.item === cur; }).slice(0, 8).map(function (m) {
      var row = '<tr><td class="muted">' + f.dt(m.at) + '</td><td>' + m.type + '</td><td class="ell">' + m.ref + '</td><td class="r ' + (m.qty > 0 ? 'plus' : 'minus') + '">' + (m.qty > 0 ? '+' : '') + f.n(m.qty) + '</td><td class="r">' + f.n(bal) + '</td></tr>';
      bal -= m.qty; return row;
    }).join('');
    preview();
  }
  function fillReasons() {
    var t = aType();
    $('aReason').innerHTML = '<option value="">선택</option>' + REASONS[t].map(function (r) { return '<option>' + r + '</option>'; }).join('');
    $('aQtyL').textContent = { in: '입고 수량', out: '출고 수량', count: '실제 센 수량' }[t];
    clearErr('aQty'); clearErr('aReason'); clearErr('aMemo'); preview();
  }
  function openDrawer(item) {
    cur = item || null;
    $('dPick').hidden = !!item; $('aItem').value = item ? item.sku : '';
    $('adjForm').reset(); $('aItem').value = item ? item.sku : '';
    ['aItem', 'aQty', 'aReason', 'aMemo'].forEach(clearErr);
    fillReasons(); fillItem(); $('aMemoOpt').textContent = '(선택)';
    A.openLayer($('drawer'));
    (item ? $('aQty') : $('aItem')).focus();
  }
  $('rows').addEventListener('click', function (e) {
    var tr = e.target.closest('tr'); if (!tr) return;
    if (!e.target.closest('.adj') && window.matchMedia('(min-width: 721px)').matches && !e.target.closest('th')) return;
    var sku = tr.getAttribute('data-sku'); openDrawer(D.items.filter(function (i) { return i.sku === sku; })[0]);
  });
  $('adjustBtn').addEventListener('click', function () { openDrawer(null); });
  $('dClose').addEventListener('click', A.closeLayer); $('dCancel').addEventListener('click', A.closeLayer);
  $('aItem').addEventListener('change', function () { var v = this.value; cur = D.items.filter(function (i) { return i.sku === v; })[0] || null; if (cur) clearErr('aItem'); fillItem(); });
  Array.prototype.forEach.call(document.querySelectorAll('input[name="aType"]'), function (r) { r.addEventListener('change', fillReasons); });
  $('aQty').addEventListener('input', function () { clearErr('aQty'); preview(); });
  $('aReason').addEventListener('change', function () { if (this.value) clearErr('aReason'); $('aMemoOpt').textContent = this.value === '기타' ? '(사유가 기타면 필수)' : '(선택)'; });
  $('aMemo').addEventListener('input', function () { clearErr('aMemo'); });
  $('adjForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var t = aType(), v = $('aQty').value.trim(), bad = null;
    function fail(id, msg) { setErr(id, msg); if (!bad) bad = id; }
    if (!cur) fail('aItem', '조정할 품목을 선택하세요.');
    if (v === '') fail('aQty', '수량을 입력하세요.');
    else if (!/^\d+$/.test(v)) fail('aQty', '수량은 0 이상의 정수로 입력하세요.');
    else if (t !== 'count' && +v === 0) fail('aQty', '1 이상의 수량을 입력하세요.');
    else if (cur && t === 'out' && +v > cur.onHand) fail('aQty', '현재고 ' + f.n(cur.onHand) + '박스보다 많이 출고할 수 없습니다.');
    else if (cur && t === 'count' && +v === cur.onHand) fail('aQty', '현재고와 같은 수량입니다. 차이가 있을 때만 조정하세요.');
    if (!$('aReason').value) fail('aReason', '사유를 선택하세요.');
    else if ($('aReason').value === '기타' && $('aMemo').value.trim().length < 2) fail('aMemo', '사유가 기타일 때는 메모에 내용을 적어 주세요.');
    if (bad) { $(bad).focus(); return; }
    var a = after(), diff = a - cur.onHand, name = cur.name;
    D.adjust(cur, t === 'in' ? '입고' : t === 'out' ? '출고' : '실사 조정', a, $('aReason').value, $('aMemo').value.trim());
    A.closeLayer(); render(); if (st.tab === 'history') renderHist();
    A.toast(name + ' 재고를 ' + f.n(a) + '박스로 조정했습니다. (' + (diff > 0 ? '+' : '') + f.n(diff) + ')');
  });
  render(); setTab(st.tab);
})();
