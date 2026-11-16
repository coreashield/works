/* 공통 UI: 틀(사이드바·상단), 아이콘, 상태 칩, 표기, 차트, 알림 */
window.App = (function () {
  'use strict';
  var D = window.DB;
  var WD = ['일', '월', '화', '수', '목', '금', '토'];
  function p2(n) { return String(n).padStart(2, '0'); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var fmt = {
    n: function (n) { return Math.round(n).toLocaleString('ko-KR').replace('-', '−'); },
    md: function (d) { return p2(d.getMonth() + 1) + '-' + p2(d.getDate()); },
    mdw: function (d) { return p2(d.getMonth() + 1) + '-' + p2(d.getDate()) + ' (' + WD[d.getDay()] + ')'; },
    ymd: function (d) { return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); },
    hm: function (d) { return p2(d.getHours()) + ':' + p2(d.getMinutes()); },
    dt: function (d) { return p2(d.getMonth() + 1) + '-' + p2(d.getDate()) + ' ' + p2(d.getHours()) + ':' + p2(d.getMinutes()); },
    man: function (n) { return fmt.n(n / 10000) + '만'; },
    wd: function (d) { return WD[d.getDay()]; }
  };

  var PATHS = {
    home: '<path d="M2.5 7.5 8 3l5.5 4.5V13a.5.5 0 0 1-.5.5H3a.5.5 0 0 1-.5-.5Z"/><path d="M6.5 13.5v-4h3v4"/>',
    orders: '<rect x="3" y="2.5" width="10" height="11" rx="1"/><path d="M5.5 6h5M5.5 8.5h5M5.5 11h3"/>',
    box: '<path d="M2.5 5 8 2.5 13.5 5v6L8 13.5 2.5 11Z"/><path d="M2.5 5 8 7.5 13.5 5M8 7.5v6"/>',
    chart: '<path d="M2.5 13.5h11M4.5 11V8M8 11V4.5M11.5 11V6.5"/>',
    search: '<circle cx="7" cy="7" r="4"/><path d="m10 10 3.5 3.5"/>',
    clock: '<circle cx="8" cy="8" r="5.5"/><path d="M8 5v3l2 1.5"/>',
    truck: '<path d="M1.5 4h8v7h-8zM9.5 6.5h3l2 2.5v2h-5"/><circle cx="4.5" cy="11.5" r="1.3"/><circle cx="11.5" cy="11.5" r="1.3"/>',
    down: '<path d="M8 2.5v8M4.5 7.5 8 11l3.5-3.5M3 13.5h10"/>',
    plus: '<path d="M8 3v10M3 8h10"/>',
    x: '<path d="m4 4 8 8M12 4l-8 8"/>',
    menu: '<path d="M2.5 4.5h11M2.5 8h11M2.5 11.5h11"/>',
    chev: '<path d="m6 3.5 4.5 4.5L6 12.5"/>',
    updown: '<path d="m5 6 3-3 3 3M5 10l3 3 3-3"/>',
    alert: '<path d="M8 2.5 14 13H2Z"/><path d="M8 6.5v3M8 11.2v.1"/>',
    check: '<path d="m3.5 8.5 3 3 6-7"/>',
    print: '<path d="M4.5 6V2.5h7V6M4.5 11.5H3A.5.5 0 0 1 2.5 11V6.5A.5.5 0 0 1 3 6h10a.5.5 0 0 1 .5.5V11a.5.5 0 0 1-.5.5h-1.5"/><rect x="4.5" y="9" width="7" height="4.5"/>',
    swap: '<path d="M3 5.5h9M9.5 3 12 5.5 9.5 8M13 10.5H4M6.5 8 4 10.5 6.5 13"/>',
    arrow: '<path d="M3 8h10M9.5 4.5 13 8l-3.5 3.5"/>',
    undo: '<path d="M5.5 3 2.5 6l3 3"/><path d="M2.5 6H10a3.5 3.5 0 0 1 0 7H6"/>',
    table: '<rect x="2.5" y="3" width="11" height="10" rx="1"/><path d="M2.5 6.5h11M2.5 9.75h11M6.5 6.5V13"/>',
    pin: '<path d="M8 14s4.5-4 4.5-7.5a4.5 4.5 0 0 0-9 0C3.5 10 8 14 8 14Z"/><circle cx="8" cy="6.5" r="1.5"/>',
    user: '<circle cx="8" cy="5.5" r="2.5"/><path d="M3 13.5c.5-2.5 2.5-4 5-4s4.500 1.500 5 4"/>'
  };
  function icon(name, cls) { return '<svg class="ic' + (cls ? ' ' + cls : '') + '" viewBox="0 0 16 16" aria-hidden="true">' + PATHS[name] + '</svg>'; }

  var ST = {
    '주문 접수': { k: 'new', g: '<circle cx="6" cy="6" r="3.6" fill="none" stroke="currentColor" stroke-width="1.6"/>' },
    '피킹 중': { k: 'pick', g: '<circle cx="6" cy="6" r="3.6" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M6 2.4a3.6 3.6 0 0 1 0 7.2Z" fill="currentColor"/>' },
    '출고 대기': { k: 'ready', g: '<rect x="2.4" y="2.4" width="7.2" height="7.2" rx="1" fill="currentColor"/>' },
    '부분 출고': { k: 'part', g: '<rect x="2.6" y="2.6" width="6.8" height="6.8" rx="1" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M2.6 6h6.8v3.4H2.6Z" fill="currentColor"/>' },
    '출고 완료': { k: 'done', g: '<path d="m2.5 6.3 2.3 2.4 4.700-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>' },
    '반품': { k: 'ret', g: '<path d="M4.500 2.500 2.300 4.700l2.200 2.200M2.500 4.700h4.300a2.600 2.600 0 0 1 0 5.200H5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>' },
    '취소': { k: 'cancel', g: '<path d="M2.500 6h7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>' }
  };
  function chip(s) { var m = ST[s]; return '<span class="chip st-' + m.k + '"><svg viewBox="0 0 12 12" aria-hidden="true">' + m.g + '</svg>' + s + '</span>'; }
  function late(o) { var n = D.lateDays(o); return n ? '<span class="late">' + icon('alert') + '지연 ' + n + '일</span>' : ''; }
  function itemsText(o) { return o.lines[0].item.name + (o.lines.length > 1 ? ' 외 ' + (o.lines.length - 1) + '건' : ''); }
  function rack(loc) {
    var lv = +loc.split('-')[2], h = '';
    for (var i = 1; i <= 4; i++) h += '<i' + (i === lv ? ' class="on"' : '') + '></i>';
    return '<span class="loc"><span class="rack" aria-hidden="true">' + h + '</span>' + loc + '</span>';
  }
  function left(hhmm) {
    var a = hhmm.split(':'), m = (+a[0]) * 60 + (+a[1]) - (D.NOW.getHours() * 60 + D.NOW.getMinutes());
    if (m <= 0) return { m: m, t: '마감' };
    return { m: m, t: (m >= 60 ? Math.floor(m / 60) + '시간 ' : '') + (m % 60) + '분 남음' };
  }

  /* 틀 */
  function mount(key) {
    var lateN = D.orders.filter(function (o) { return D.lateDays(o) > 0; }).length;
    var lowN = D.items.filter(function (i) { return i.onHand < i.safety; }).length;
    var openN = D.orders.filter(function (o) { return D.OPEN.indexOf(o.status) >= 0; }).length;
    var retN = D.orders.filter(function (o) { return o.status === '반품'; }).length;
    function a(href, k, label, ic, cnt, warn) {
      return '<li><a href="' + href + '"' + (k === key ? ' aria-current="page"' : '') + ' class="' + (ic ? '' : 'sub') + '">' + (ic ? icon(ic) : '') + label +
        (cnt != null ? '<span class="cnt' + (warn ? ' warn' : '') + '">' + cnt + '</span>' : '') + '</a></li>';
    }
    var logo = '<svg viewBox="0 0 22 22" aria-hidden="true"><rect x="2" y="14" width="13" height="5" rx="1" fill="#0D5C63"/><rect x="6" y="8.500" width="13" height="5" rx="1" fill="#0D5C63" opacity=".72"/><rect x="3.500" y="3" width="13" height="5" rx="1" fill="#0D5C63" opacity=".44"/></svg>';
    document.getElementById('side').innerHTML =
      '<a class="brand" href="index.html">' + logo + '차곡<small>주문·재고</small></a>' +
      '<button type="button" class="center" id="centerBtn">' + icon('pin') + '<span><b>평택 1센터</b><span>한결유통</span></span>' + icon('updown') + '</button>' +
      '<nav class="nav" aria-label="주 메뉴"><ul>' + a('index.html', 'index', '대시보드', 'home') + '</ul>' +
      '<h2>주문</h2><ul>' + a('orders.html', 'orders', '주문 관리', 'orders', openN) + a('orders.html?late=1', 'orders-late', '출고 지연', '', lateN, true) + a('orders.html?status=' + encodeURIComponent('반품'), 'orders-ret', '반품', '', retN) + '</ul>' +
      '<h2>재고</h2><ul>' + a('inventory.html', 'inventory', '재고 현황', 'box') + a('inventory.html?low=1', 'inventory-low', '안전재고 미달', '', lowN, true) + a('inventory.html?tab=history', 'inventory-history', '입출고 이력', '') + '</ul>' +
      '<h2>리포트</h2><ul>' + a('report.html', 'report', '출고 리포트', 'chart') + '</ul></nav>' +
      '<div class="side-foot"><span class="avatar" aria-hidden="true">' + D.ME.charAt(0) + '</span><span><b>' + D.ME + '</b><span>출고팀 주임</span></span></div>';
    var cut = ['화물', '택배'].map(function (m) {
      var l = left(D.CUTOFF[m]);
      return '<span class="cutoff' + (l.m > 0 && l.m <= 60 ? ' soon' : '') + '">' + (m === '화물' ? icon('truck') : icon('box')) + m + ' 마감 <b>' + D.CUTOFF[m] + '</b><em>' + l.t + '</em></span>';
    }).join('');
    document.getElementById('top').innerHTML =
      '<button type="button" class="btn btn-quiet btn-icon menu-btn" id="menuBtn" aria-label="메뉴 열기" aria-expanded="false" aria-controls="side">' + icon('menu') + '</button>' +
      '<a class="brand" href="index.html">' + logo + '차곡</a>' +
      '<form class="gsearch" role="search" action="orders.html" method="get"><label class="sr" for="gq">주문 검색</label>' + icon('search') +
      '<input id="gq" name="q" type="search" placeholder="주문번호, 거래처, 품목 검색" autocomplete="off"><kbd aria-hidden="true">/</kbd></form>' +
      '<div class="cutoffs" role="status" aria-label="오늘 출고 마감">' + cut + '</div>' +
      '<span class="clock">' + fmt.ymd(D.NOW) + ' (' + fmt.wd(D.NOW) + ') ' + fmt.hm(D.NOW) + ' 기준</span>';
    var side = document.getElementById('side'), mb = document.getElementById('menuBtn');
    var scrim = document.createElement('div'); scrim.className = 'scrim'; scrim.hidden = true; scrim.id = 'navScrim'; document.body.appendChild(scrim);
    function nav(open) {
      side.classList.toggle('open', open); scrim.hidden = !open; mb.setAttribute('aria-expanded', open); mb.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
      if (open) { var cur = side.querySelector('[aria-current="page"]') || side.querySelector('a'); cur.focus(); } else if (side.contains(document.activeElement)) mb.focus();
    }
    side.addEventListener('keydown', function (e) {
      if (e.key !== 'Tab' || !side.classList.contains('open')) return;
      var f = side.querySelectorAll('a[href], button'), first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
    mb.addEventListener('click', function () { nav(!side.classList.contains('open')); });
    scrim.addEventListener('click', function () { nav(false); });
    document.getElementById('centerBtn').addEventListener('click', function () { toast('등록된 센터가 평택 1센터 한 곳이라 바꿀 센터가 없습니다.'); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && side.classList.contains('open')) nav(false);
      if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) {
        var t = document.querySelector('[data-slash]') || document.getElementById('gq');
        if (t && t.offsetParent) { e.preventDefault(); t.focus(); }
      }
    });
    var tw = document.createElement('div'); tw.className = 'toasts'; tw.id = 'toasts'; tw.setAttribute('role', 'status'); tw.setAttribute('aria-live', 'polite'); document.body.appendChild(tw);
  }
  function toast(msg) {
    var w = document.getElementById('toasts'), t = document.createElement('div');
    t.className = 'toast'; t.innerHTML = icon('check'); t.appendChild(document.createTextNode(msg));
    w.appendChild(t); setTimeout(function () { t.remove(); }, 3200);
  }
  function csv(name, rows) {
    var body = rows.map(function (r) { return r.map(function (c) { c = String(c == null ? '' : c); return /[",\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(','); }).join('\r\n');
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['﻿' + body], { type: 'text/csv;charset=utf-8' }));
    a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }

  /* 떠 있는 층(옆 패널·대화상자): 포커스를 가두고 Esc 로 닫는다 */
  var layer = null;
  function openLayer(el, onClose) {
    var sc = document.getElementById('layerScrim');
    if (!sc) { sc = document.createElement('div'); sc.className = 'scrim'; sc.id = 'layerScrim'; document.body.appendChild(sc); sc.addEventListener('click', function () { closeLayer(); }); }
    sc.hidden = false; el.hidden = false;
    layer = { el: el, back: document.activeElement, onClose: onClose };
    var f = el.querySelector('[autofocus]') || el.querySelector('button, input, select, textarea, a[href]');
    if (f) f.focus();
  }
  function closeLayer() {
    if (!layer) return;
    layer.el.hidden = true; document.getElementById('layerScrim').hidden = true;
    var l = layer; layer = null;
    if (l.back && l.back.focus && document.contains(l.back)) l.back.focus();
    if (l.onClose) l.onClose();
  }
  document.addEventListener('keydown', function (e) {
    if (!layer) return;
    if (e.key === 'Escape') { e.preventDefault(); closeLayer(); return; }
    if (e.key !== 'Tab') return;
    var f = Array.prototype.filter.call(layer.el.querySelectorAll('button, input, select, textarea, a[href]'), function (x) { return !x.disabled && x.offsetParent; });
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (!layer.el.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
    else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });

  /* 차트 */
  function niceMax(v) {
    var pow = Math.pow(10, Math.floor(Math.log10(v || 1))), c = [0.1, 0.2, 0.5, 1, 2, 5, 10];
    for (var i = 0; i < c.length; i++) { var st = c[i] * pow; if (pow === 1 && c[i] < 1) continue; if (Math.ceil(v / st) <= 5) return { max: Math.ceil(v / st) * st, step: st }; }
    return { max: pow * 10, step: pow * 2 };
  }
  function tipFor(el) {
    var t = el.querySelector('.tip');
    if (!t) { t = document.createElement('div'); t.className = 'tip'; t.hidden = true; el.appendChild(t); }
    return t;
  }
  function showTip(el, t, html, x, y) {
    t.innerHTML = html; t.hidden = false;
    var w = t.offsetWidth, W = el.clientWidth;
    t.style.left = Math.max(0, Math.min(W - w, x - w / 2)) + 'px';
    t.style.top = Math.max(0, y - t.offsetHeight - 8) + 'px';
  }
  function topRound(x, y, w, h, r) {
    r = Math.min(r, h, w / 2);
    return 'M' + x + ' ' + (y + h) + 'V' + (y + r) + 'a' + r + ' ' + r + ' 0 0 1 ' + r + ' ' + -r + 'h' + (w - 2 * r) + 'a' + r + ' ' + r + ' 0 0 1 ' + r + ' ' + r + 'V' + (y + h) + 'Z';
  }
  /* 세로 막대. data: [{x, sub, a, b, tip, label}] — b 는 같은 날의 "남은 예정"(옅은 단계) */
  function columns(el, o) {
    function draw() {
      var W = el.clientWidth, H = o.h || 230, m = { l: 30, r: 6, t: 20, b: 40 };
      if (!W) return;
      var nm = niceMax(Math.max.apply(null, o.data.map(function (d) { return d.a + (d.b || 0); })));
      var pw = W - m.l - m.r, ph = H - m.t - m.b, band = pw / o.data.length, bw = Math.min(24, Math.max(6, band - 8));
      var y = function (v) { return m.t + ph - v / nm.max * ph; };
      var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" height="' + H + '" role="img" aria-label="' + esc(o.label) + '">';
      for (var v = 0; v <= nm.max + 0.001; v += nm.step) {
        s += '<line x1="' + m.l + '" x2="' + (W - m.r) + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="' + (v === 0 ? '#C5CBC8' : '#E6E9E7') + '"/>' +
          '<text x="' + (m.l - 7) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + fmt.n(v) + '</text>';
      }
      var every = band < 34 ? 2 : 1;
      o.data.forEach(function (d, i) {
        var cx = m.l + band * i + band / 2, x = cx - bw / 2, ya = y(d.a), top = ya;
        s += '<g>';
        s += '<rect class="hit" tabindex="0" x="' + (cx - band / 2) + '" y="' + m.t + '" width="' + band + '" height="' + (ph + m.b) + '" data-i="' + i + '" aria-label="' + esc(d.aria) + '"/>';
        s += '<rect class="foc" x="' + (cx - band / 2 + 1) + '" y="' + (m.t - 6) + '" width="' + (band - 2) + '" height="' + (ph + 6) + '" rx="3"/>';
        if (d.b) {
          var yb = y(d.a + d.b); top = yb;
          if (d.a > 0) s += '<rect x="' + x + '" y="' + ya + '" width="' + bw + '" height="' + (y(0) - ya) + '" fill="#008F86" pointer-events="none"/>';
          s += '<path d="' + topRound(x, yb, bw, Math.max(1, ya - yb - 2), 4) + '" fill="#B5DCD9" pointer-events="none"/>';
        } else if (d.a > 0) {
          s += '<path d="' + topRound(x, ya, bw, y(0) - ya, 4) + '" fill="#008F86" pointer-events="none"/>';
        }
        if (d.label) s += '<text class="val" x="' + cx + '" y="' + (top - 6) + '" text-anchor="' + (i === o.data.length - 1 ? 'end' : 'middle') + '"' + (i === o.data.length - 1 ? ' dx="' + (bw / 2) + '"' : '') + '>' + esc(d.label) + '</text>';
        if (i % every === (o.data.length - 1) % every) {
          s += '<text class="ax" x="' + cx + '" y="' + (m.t + ph + 16) + '" text-anchor="middle">' + esc(d.x) + '</text>';
          s += '<text x="' + cx + '" y="' + (m.t + ph + 31) + '" text-anchor="middle"' + (d.strong ? ' class="val"' : '') + '>' + esc(d.sub) + '</text>';
        }
        s += '</g>';
      });
      s += '</svg>';
      var tip = el.querySelector('.tip'); el.innerHTML = s; if (tip) el.appendChild(tip);
      tip = tipFor(el);
      Array.prototype.forEach.call(el.querySelectorAll('.hit'), function (r) {
        var d = o.data[+r.getAttribute('data-i')];
        function on() { showTip(el, tip, d.tip, +r.getAttribute('x') + band / 2, y(d.a + (d.b || 0)) - 14); }
        r.addEventListener('pointerenter', on); r.addEventListener('focus', on);
        r.addEventListener('pointerleave', function () { tip.hidden = true; }); r.addEventListener('blur', function () { tip.hidden = true; });
      });
    }
    draw(); var to; window.addEventListener('resize', function () { clearTimeout(to); to = setTimeout(draw, 80); });
    return draw;
  }
  /* 선 차트(단일 계열). data: [{x, sub, v, tip}], avg: 평균 기준선 */
  function line(el, o) {
    var state = o;
    function draw() {
      var o = state, W = el.clientWidth, H = (typeof o.h === 'function' ? o.h(W) : o.h) || 240, m = { l: 52, r: 14, t: 18, b: 40 };
      if (!W) return;
      if (!o.data.length) { el.innerHTML = '<p class="empty"><b>조회된 출고가 없습니다</b>기간이나 조건을 바꿔 다시 조회하세요.</p>'; return; }
      var nm = niceMax(Math.max.apply(null, o.data.map(function (d) { return d.v; })) || 1);
      var pw = W - m.l - m.r, ph = H - m.t - m.b, n = o.data.length;
      var X = function (i) { return n === 1 ? m.l + pw / 2 : m.l + pw * i / (n - 1); }, Y = function (v) { return m.t + ph - v / nm.max * ph; };
      var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" height="' + H + '" role="img" aria-label="' + esc(o.label) + '">';
      for (var v = 0; v <= nm.max + 0.001; v += nm.step) {
        s += '<line x1="' + m.l + '" x2="' + (W - m.r) + '" y1="' + Y(v) + '" y2="' + Y(v) + '" stroke="' + (v === 0 ? '#C5CBC8' : '#E6E9E7') + '"/>' +
          '<text x="' + (m.l - 8) + '" y="' + (Y(v) + 4) + '" text-anchor="end">' + (v === 0 ? '0' : fmt.man(v)) + '</text>';
      }
      var pts = o.data.map(function (d, i) { return X(i).toFixed(1) + ' ' + Y(d.v).toFixed(1); });
      if (n > 1) {
        s += '<path d="M' + pts.join('L') + 'L' + X(n - 1) + ' ' + Y(0) + 'L' + X(0) + ' ' + Y(0) + 'Z" fill="#008F86" opacity=".1"/>';
        s += '<path d="M' + pts.join('L') + '" fill="none" stroke="#008F86" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>';
      }
      if (o.avg) {
        s += '<line x1="' + m.l + '" x2="' + (W - m.r) + '" y1="' + Y(o.avg) + '" y2="' + Y(o.avg) + '" stroke="#66716E"/>';
      }
      var every = Math.ceil(n / Math.max(2, Math.floor(pw / 46)));
      o.data.forEach(function (d, i) {
        if ((n - 1 - i) % every === 0) {
          s += '<text class="ax" x="' + X(i) + '" y="' + (m.t + ph + 16) + '" text-anchor="middle">' + esc(d.x) + '</text><text x="' + X(i) + '" y="' + (m.t + ph + 31) + '" text-anchor="middle">' + esc(d.sub) + '</text>';
        }
      });
      var last = o.data[n - 1];
      s += '<circle cx="' + X(n - 1) + '" cy="' + Y(last.v) + '" r="5" fill="#008F86" stroke="#fff" stroke-width="2"/>';
      var lw = (fmt.man(last.v).length + 1) * 7.4 + 6, hi = Infinity, lo = -Infinity;
      o.data.forEach(function (d, i) {
        if (X(i) < X(n - 1) - lw - 8) { if (X(i + 1) <= X(n - 1) - lw - 8) return; }
        hi = Math.min(hi, Y(d.v)); lo = Math.max(lo, Y(d.v));
      });
      if (o.avg && Math.abs(Y(o.avg) - (hi - 14)) < 9) hi = Math.min(hi, Y(o.avg) - 6);
      var ly = hi - 10 >= m.t + 2 ? hi - 10 : lo + 20;
      s += '<text class="val" x="' + X(n - 1) + '" y="' + ly + '" text-anchor="end" dx="6" style="paint-order:stroke;stroke:#fff;stroke-width:4px">' + fmt.man(last.v) + '원</text>';
      s += '<g class="cross" visibility="hidden"><line y1="' + m.t + '" y2="' + (m.t + ph) + '" stroke="#66716E"/><circle r="5" fill="#008F86" stroke="#fff" stroke-width="2"/></g>';
      s += '<rect class="hit" tabindex="0" x="' + m.l + '" y="' + m.t + '" width="' + pw + '" height="' + (ph + m.b) + '" aria-label="' + esc(o.label) + '. 좌우 화살표로 날짜를 옮깁니다."/>';
      s += '</svg>';
      el.innerHTML = s;
      var tip = tipFor(el), cross = el.querySelector('.cross'), hit = el.querySelector('.hit'), cur = n - 1;
      function show(i) {
        cur = Math.max(0, Math.min(n - 1, i)); var d = o.data[cur];
        cross.setAttribute('visibility', 'visible');
        cross.querySelector('line').setAttribute('x1', X(cur)); cross.querySelector('line').setAttribute('x2', X(cur));
        cross.querySelector('circle').setAttribute('cx', X(cur)); cross.querySelector('circle').setAttribute('cy', Y(d.v));
        showTip(el, tip, d.tip, X(cur), Y(d.v) - 6);
      }
      function hide() { cross.setAttribute('visibility', 'hidden'); tip.hidden = true; cur = n - 1; }
      hit.addEventListener('pointermove', function (e) { var r = el.getBoundingClientRect(); show(Math.round((e.clientX - r.left - m.l) / (n > 1 ? pw / (n - 1) : pw))); });
      hit.addEventListener('pointerleave', hide); hit.addEventListener('blur', hide);
      hit.addEventListener('focus', function () { show(cur); });
      hit.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') { e.preventDefault(); show(cur - 1); } if (e.key === 'ArrowRight') { e.preventDefault(); show(cur + 1); } });
    }
    draw(); var to; window.addEventListener('resize', function () { clearTimeout(to); to = setTimeout(draw, 80); });
    return function (next) { state = next; draw(); };
  }
  function ro(w) { var j = (w.charCodeAt(w.length - 1) - 0xAC00) % 28; return w + (j === 0 || j === 8 ? '로' : '으로'); }
  function param(k) { return new URLSearchParams(location.search).get(k); }

  return { fmt: fmt, esc: esc, icon: icon, chip: chip, late: late, itemsText: itemsText, rack: rack, left: left, mount: mount, toast: toast, csv: csv, ST: ST,
    openLayer: openLayer, closeLayer: closeLayer, columns: columns, line: line, param: param, ro: ro };
})();
