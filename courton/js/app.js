/* 코트온 CourtOn 시연 — 서버 없이 브라우저 안에서만 동작합니다. */
(function () {
  'use strict';

  /* ---------- 예시 데이터 ---------- */
  var SPORTS = { tennis: '테니스', padel: '파델', futsal: '풋살' };
  var VENUES = [
    { id: 'v1', name: '서울숲 인도어 테니스홀', sport: 'tennis', region: '성동구', indoor: true, courts: 3, price: 38000, busy: 46, photo: 'img/hero-court.jpg', pos: '50% 70%',
      desc: '노출 콘크리트 벽과 목재 루버 천장 아래 하드 코트 3면. 낮에는 서쪽 창으로 볕이 듭니다.' },
    { id: 'v2', name: '성수 루프탑 풋살장', sport: 'futsal', region: '성동구', indoor: false, courts: 2, price: 70000, busy: 55, photo: 'img/futsal-rooftop.jpg', pos: '50% 66%',
      desc: '건물 옥상 인조잔디 구장 2면. 사방 안전망과 야간 조명이 있어 밤 10시까지 씁니다.' },
    { id: 'v3', name: '망원 파델 하우스', sport: 'padel', region: '마포구', indoor: true, courts: 2, price: 44000, busy: 40,
      desc: '강화유리 벽으로 둘러싼 실내 파델 코트 2면. 처음 치는 분께 규칙 안내판을 드립니다.' },
    { id: 'v4', name: '상암 하늘 테니스장', sport: 'tennis', region: '마포구', indoor: false, courts: 4, price: 26000, busy: 34,
      desc: '공원 옆 야외 하드 코트 4면. 비가 오면 당일 예약은 자동으로 취소·환불됩니다.' },
    { id: 'v5', name: '잠실 리버 파델클럽', sport: 'padel', region: '송파구', indoor: false, courts: 3, price: 40000, busy: 43,
      desc: '강변 야외 파델 코트 3면. 저녁 시간에는 조명이 켜집니다.' },
    { id: 'v6', name: '문정 인도어 풋살센터', sport: 'futsal', region: '송파구', indoor: true, courts: 2, price: 80000, busy: 58,
      desc: '냉난방이 되는 실내 풋살 구장 2면. 5대5 기준 규격이고 샤워실이 있습니다.' },
    { id: 'v7', name: '양재 그린 테니스코트', sport: 'tennis', region: '서초구', indoor: false, courts: 5, price: 24000, busy: 30,
      desc: '숲길 옆 야외 코트 5면. 주차 20대, 평일 낮 시간이 한가합니다.' },
    { id: 'v8', name: '영등포 타임 풋살돔', sport: 'futsal', region: '영등포구', indoor: true, courts: 1, price: 75000, busy: 62,
      desc: '에어돔 안 풋살 구장 1면. 역에서 걸어서 5분, 퇴근 뒤 시간대가 먼저 찹니다.' }
  ];
  var EQUIP = {
    tennis: [
      { id: 't-racket', name: '테니스 라켓', price: 3000, max: 4 },
      { id: 't-ball', name: '연습공 1캔 (3개)', price: 2000, max: 6 }
    ],
    padel: [
      { id: 'p-racket', name: '파델 라켓', price: 4000, max: 4 },
      { id: 'p-ball', name: '파델공 1캔 (3개)', price: 2500, max: 6 }
    ],
    futsal: [
      { id: 'f-ball', name: '풋살공', price: 2000, max: 4 },
      { id: 'f-vest', name: '팀 조끼 5벌 세트', price: 5000, max: 4 },
      { id: 'f-glove', name: '골키퍼 장갑', price: 2000, max: 2 }
    ]
  };
  var HOURS = [];
  for (var hh = 7; hh <= 21; hh++) HOURS.push(hh);  // 07:00 시작 ~ 22:00 종료, 15칸
  var FEE_RATE = 0.08;
  var STORE_KEY = 'courton.demo.bookings.v1';
  var DOW = ['일', '월', '화', '수', '목', '금', '토'];

  /* ---------- 도우미 ---------- */
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function won(n) { return Math.round(n).toLocaleString('ko-KR'); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function hhmm(h) { return pad2(h) + ':00'; }
  function ymd(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function parseYmd(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function addDays(d, n) { var x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() + n); return x; }
  function dateLabel(s) { var d = parseYmd(s); return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 (' + DOW[d.getDay()] + ')'; }
  function shortDate(d) { return (d.getMonth() + 1) + '.' + pad2(d.getDate()); }
  function hash(str) { // FNV-1a
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function venueById(id) { for (var i = 0; i < VENUES.length; i++) if (VENUES[i].id === id) return VENUES[i]; return null; }
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var NOW = new Date();
  var TODAY = ymd(NOW);
  var DAYS = [];
  for (var di = 0; di < 7; di++) DAYS.push(ymd(addDays(NOW, di)));

  /* ---------- 상태 ---------- */
  var state = {
    mode: 'user',
    sport: 'all',
    region: 'all',
    date: NOW.getHours() < 17 ? DAYS[0] : DAYS[1],
    venueId: 'v1',
    sel: [],          // 고른 시작 시각들 (이어진 구간)
    equip: {},        // 장비 id -> 수량
    pending: null     // 확인 창에 올라간 예약
  };
  var bookings = loadBookings();
  var lastNewNo = null;

  function loadBookings() {
    try {
      var raw = window.sessionStorage.getItem(STORE_KEY);
      var arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (e) { return []; }
  }
  function saveBookings() {
    try { window.sessionStorage.setItem(STORE_KEY, JSON.stringify(bookings)); } catch (e) { /* 저장이 막혀도 화면이 열려 있는 동안은 유지 */ }
  }

  /* ---------- 예약 가능 여부 (시설+날짜+시각으로 정해지는 고정 예시) ---------- */
  function baseClosed(v, date, h) {
    var bias = h >= 18 ? 22 : (h < 9 ? -12 : (h >= 12 && h < 14 ? -6 : 0));
    var dow = parseYmd(date).getDay();
    if (dow === 0 || dow === 6) bias += 10;
    return (hash(v.id + '|' + date + '|' + h) % 100) < (v.busy + bias);
  }
  function isMine(v, date, h) {
    for (var i = 0; i < bookings.length; i++) {
      var b = bookings[i];
      if (b.venueId === v.id && b.date === date && b.hours.indexOf(h) !== -1) return true;
    }
    return false;
  }
  function isPast(date, h) { return date === TODAY && h <= NOW.getHours(); }
  function slotState(v, date, h) {
    if (isMine(v, date, h)) return 'mine';
    if (isPast(date, h)) return 'past';
    if (baseClosed(v, date, h)) return 'closed';
    return 'open';
  }

  /* ---------- 코트 도면 (위에서 본 모습) ---------- */
  function courtSvg(sport) {
    var L = 'fill="none" stroke="#FBFAF6" stroke-width="1.6"';
    var body;
    if (sport === 'tennis') {
      body = '<rect x="14" y="12" width="92" height="48" fill="#2F5D46" stroke="#FBFAF6" stroke-width="1.6"/>' +
        '<path ' + L + ' d="M14 18h92M14 54h92M60 9v54M36 18v36M84 18v36M36 36h48M14 36h3M103 36h3"/>';
    } else if (sport === 'padel') {
      body = '<rect x="20" y="10" width="80" height="52" fill="none" stroke="#1E2622" stroke-width="1.2"/>' +
        '<rect x="23" y="13" width="74" height="46" fill="#2F5D46" stroke="#FBFAF6" stroke-width="1.6"/>' +
        '<path ' + L + ' d="M60 10v52M36 13v46M84 13v46M36 36h48"/>';
    } else {
      body = '<rect x="12" y="10" width="96" height="52" fill="#2F5D46" stroke="#FBFAF6" stroke-width="1.6"/>' +
        '<path ' + L + ' d="M60 10v52M12 22a14 14 0 0 1 0 28M108 22a14 14 0 0 0 0 28M8 31h4v10H8zM108 31h4v10h-4z"/>' +
        '<circle cx="60" cy="36" r="8" ' + L + '/>';
    }
    return '<svg viewBox="0 0 120 72" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="120" height="72" fill="#566B7D"/>' + body + '</svg>';
  }
  function mediaHtml(v) {
    if (v.photo) return '<img src="' + v.photo + '" alt="" style="object-position:' + v.pos + '">';
    return courtSvg(v.sport);
  }

  /* ---------- 걸러진 시설 ---------- */
  function filtered() {
    return VENUES.filter(function (v) {
      return (state.sport === 'all' || v.sport === state.sport) && (state.region === 'all' || v.region === state.region);
    });
  }

  /* ---------- 그리기: 검색 띠 ---------- */
  function initFinder() {
    var regions = [];
    VENUES.forEach(function (v) { if (regions.indexOf(v.region) === -1) regions.push(v.region); });
    $('regionSel').innerHTML = '<option value="all">서울 전체</option>' + regions.map(function (r) { return '<option value="' + r + '">' + r + '</option>'; }).join('');
    $('dateSel').innerHTML = DAYS.map(function (d, i) {
      return '<option value="' + d + '">' + dateLabel(d) + (i === 0 ? ' · 오늘' : i === 1 ? ' · 내일' : '') + '</option>';
    }).join('');
    $('dateSel').value = state.date;

    $('sportSeg').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-sport]');
      if (!b) return;
      state.sport = b.getAttribute('data-sport');
      onFilterChange();
    });
    $('regionSel').addEventListener('change', function () { state.region = this.value; onFilterChange(); });
    $('dateSel').addEventListener('change', function () { setDate(this.value); });
    $('finder').addEventListener('submit', function (e) {
      e.preventDefault();
      scrollToEl($('booking'));
    });
    $('resetFilters').addEventListener('click', function () {
      state.sport = 'all'; state.region = 'all';
      $('regionSel').value = 'all';
      onFilterChange();
      var first = $('venueList').querySelector('.venue');
      if (first) first.focus();
    });
  }
  function scrollToEl(el) {
    el.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
  }
  function onFilterChange() {
    Array.prototype.forEach.call($('sportSeg').querySelectorAll('button'), function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-sport') === state.sport));
    });
    var list = filtered();
    if (!list.some(function (v) { return v.id === state.venueId; })) {
      state.venueId = list.length ? list[0].id : null;
      state.sel = [];
    }
    renderVenues();
    renderDetail();
  }
  function setDate(d) {
    if (d === state.date) return;
    state.date = d;
    state.sel = [];
    $('dateSel').value = d;
    renderDetail();
  }

  /* ---------- 그리기: 시설 목록 ---------- */
  function renderVenues() {
    var list = filtered();
    $('finderCount').textContent = list.length;
    $('venueCount').textContent = list.length ? '조건에 맞는 곳 ' + list.length + '곳' : '';
    $('venueList').innerHTML = list.map(function (v) {
      return '<button type="button" class="venue" data-venue="' + v.id + '" aria-pressed="' + (v.id === state.venueId) + '">' +
        '<span class="venue__thumb">' + mediaHtml(v) + '</span>' +
        '<span class="venue__text">' +
        '<span class="venue__name">' + esc(v.name) + '</span>' +
        '<span class="venue__meta">' + SPORTS[v.sport] + ' · ' + v.region + ' · ' + (v.indoor ? '실내' : '실외') + ' · ' + v.courts + '면</span>' +
        '<span class="venue__price num">' + won(v.price) + '원 <small>/ 시간</small></span>' +
        '</span></button>';
    }).join('');
  }
  function initVenues() {
    $('venueList').addEventListener('click', function (e) {
      var b = e.target.closest('.venue');
      if (!b) return;
      var id = b.getAttribute('data-venue');
      if (id !== state.venueId) {
        state.venueId = id;
        state.sel = [];
        Array.prototype.forEach.call($('venueList').querySelectorAll('.venue'), function (x) {
          x.setAttribute('aria-pressed', String(x.getAttribute('data-venue') === id));
        });
        renderDetail();
      }
      // 좁은 화면에서는 시간표가 목록 아래에 있으므로 그쪽으로 내려 줍니다.
      if (window.matchMedia('(max-width: 820px)').matches) scrollToEl($('detail'));
    });
  }

  /* ---------- 그리기: 시설 상세 + 코트 보드 ---------- */
  function renderDetail() {
    var v = venueById(state.venueId);
    $('detailEmpty').hidden = !!v;
    $('detailBody').hidden = !v;
    if (!v) return;

    $('vMedia').innerHTML = mediaHtml(v);
    $('vName').textContent = v.name;
    $('vTags').innerHTML = [SPORTS[v.sport], v.region, v.indoor ? '실내' : '실외', '코트 ' + v.courts + '면'].map(function (t) { return '<li>' + t + '</li>'; }).join('');
    $('vDesc').textContent = v.desc;
    $('vPrice').textContent = won(v.price);

    $('dayChips').innerHTML = DAYS.map(function (d, i) {
      var dt = parseYmd(d);
      return '<button type="button" data-date="' + d + '" aria-pressed="' + (d === state.date) + '" aria-label="' + dateLabel(d) + '">' +
        (i === 0 ? '오늘' : DOW[dt.getDay()]) + '<b>' + dt.getDate() + '</b></button>';
    }).join('');

    renderSlots();
    renderEquip();
    renderSummary();
  }

  function slotLabelText(st, selected) {
    if (selected) return '선택';
    return st === 'open' ? '가능' : st === 'mine' ? '완료' : st === 'past' ? '지남' : '마감';
  }
  function slotAria(h, st, selected) {
    var t = hhmm(h) + '부터 ' + hhmm(h + 1) + '까지, ';
    if (selected) return t + '선택됨';
    return t + (st === 'open' ? '예약 가능' : st === 'mine' ? '예약 완료' : st === 'past' ? '지난 시간' : '마감');
  }
  function renderSlots() {
    var v = venueById(state.venueId);
    $('slotGrid').innerHTML = HOURS.map(function (h) {
      var st = slotState(v, state.date, h);
      var sel = state.sel.indexOf(h) !== -1;
      var cls = 'slot' + (st === 'mine' ? ' is-mine' : (st === 'closed' || st === 'past') ? ' is-closed' : '');
      return '<button type="button" class="' + cls + '" data-h="' + h + '" data-state="' + st + '"' +
        (st === 'open' ? ' aria-pressed="' + sel + '"' : ' disabled') +
        ' aria-label="' + slotAria(h, st, sel) + '">' +
        '<span class="slot__t">' + hhmm(h) + '</span><span class="slot__s">' + slotLabelText(st, sel) + '</span></button>';
    }).join('');
  }
  function refreshSlotSelection() {
    Array.prototype.forEach.call($('slotGrid').querySelectorAll('.slot'), function (b) {
      if (b.getAttribute('data-state') !== 'open') return;
      var h = +b.getAttribute('data-h');
      var sel = state.sel.indexOf(h) !== -1;
      b.setAttribute('aria-pressed', String(sel));
      b.setAttribute('aria-label', slotAria(h, 'open', sel));
      b.querySelector('.slot__s').textContent = slotLabelText('open', sel);
    });
  }
  function toggleSlot(h) {
    var v = venueById(state.venueId);
    var sel = state.sel.slice().sort(function (a, b) { return a - b; });
    var hint = '이어진 시간은 여러 칸을 함께 고를 수 있습니다.';
    if (!sel.length) {
      sel = [h];
    } else if (sel.indexOf(h) !== -1) {
      sel = (h === sel[0]) ? sel.slice(1) : sel.filter(function (x) { return x < h; });
    } else {
      var lo = Math.min(h, sel[0]), hi = Math.max(h, sel[sel.length - 1]);
      var ok = true, range = [];
      for (var x = lo; x <= hi; x++) {
        if (slotState(v, state.date, x) !== 'open') { ok = false; break; }
        range.push(x);
      }
      if (ok) { sel = range; }
      else { sel = [h]; hint = '사이에 마감된 시간이 있어 ' + hhmm(h) + '부터 새로 골랐습니다.'; }
    }
    state.sel = sel;
    $('slotHint').textContent = hint;
    refreshSlotSelection();
    renderSummary();
  }
  function initBoard() {
    $('slotGrid').addEventListener('click', function (e) {
      var b = e.target.closest('.slot');
      if (!b || b.disabled) return;
      toggleSlot(+b.getAttribute('data-h'));
    });
    $('dayChips').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-date]');
      if (!b) return;
      var d = b.getAttribute('data-date');
      setDate(d);
      var again = $('dayChips').querySelector('button[data-date="' + d + '"]');
      if (again) again.focus();
    });
  }

  /* ---------- 장비 대여 ---------- */
  function currentItems() { var v = venueById(state.venueId); return v ? EQUIP[v.sport] : []; }
  function renderEquip() {
    $('equipList').innerHTML = currentItems().map(function (it) {
      var q = state.equip[it.id] || 0;
      return '<li data-item="' + it.id + '">' +
        '<span><span class="equip__name">' + esc(it.name) + '</span><span class="equip__price num">' + won(it.price) + '원</span></span>' +
        '<span class="stepper">' +
        '<button type="button" data-step="-1" aria-label="' + esc(it.name) + ' 한 개 빼기"' + (q <= 0 ? ' disabled' : '') + '>−</button>' +
        '<output aria-label="' + esc(it.name) + ' 수량">' + q + '</output>' +
        '<button type="button" data-step="1" aria-label="' + esc(it.name) + ' 한 개 더하기"' + (q >= it.max ? ' disabled' : '') + '>+</button>' +
        '</span></li>';
    }).join('');
  }
  function initEquip() {
    $('equipList').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-step]');
      if (!b || b.disabled) return;
      var li = b.closest('li');
      var id = li.getAttribute('data-item');
      var it = currentItems().filter(function (x) { return x.id === id; })[0];
      var q = Math.max(0, Math.min(it.max, (state.equip[id] || 0) + (+b.getAttribute('data-step'))));
      state.equip[id] = q;
      li.querySelector('output').textContent = q;
      var btns = li.querySelectorAll('button');
      btns[0].disabled = q <= 0;
      btns[1].disabled = q >= it.max;
      if (b.disabled) (q <= 0 ? btns[1] : btns[0]).focus();
      renderSummary();
    });
  }

  /* ---------- 합계 ---------- */
  function calc() {
    var v = venueById(state.venueId);
    var hours = state.sel.slice().sort(function (a, b) { return a - b; });
    var items = currentItems().filter(function (it) { return (state.equip[it.id] || 0) > 0; }).map(function (it) {
      return { name: it.name, qty: state.equip[it.id], price: it.price };
    });
    var court = v ? v.price * hours.length : 0;
    var equip = hours.length ? items.reduce(function (s, it) { return s + it.qty * it.price; }, 0) : 0;
    return { venue: v, hours: hours, items: items, court: court, equip: equip, total: court + equip };
  }
  function whenText(date, hours) {
    return dateLabel(date) + ' ' + hhmm(hours[0]) + '–' + hhmm(hours[hours.length - 1] + 1) + ' (' + hours.length + '시간)';
  }
  function renderSummary() {
    var c = calc();
    if (!c.venue) return;
    var n = c.hours.length;
    $('sumWhen').textContent = n ? c.venue.name + ' · ' + whenText(state.date, c.hours) : c.venue.name + ' · ' + dateLabel(state.date) + ' · 시간을 골라 주세요';
    $('sumCourtLabel').textContent = '코트 이용료 ' + won(c.venue.price) + '원 × ' + n + '시간';
    $('sumCourt').textContent = won(c.court);
    $('sumEquip').textContent = won(c.equip);
    $('sumTotal').textContent = won(c.total);
    $('sumTotal').setAttribute('data-value', c.total);
    $('confirmBtn').disabled = n === 0;
  }

  /* ---------- 확인 창 ---------- */
  var modalOpener = null;
  function bookingNo(v, date, hours) {
    var d = parseYmd(date);
    var n = hash(v.id + date + hours.join(',') + '#' + bookings.length) % 9000 + 1000;
    return 'CO-' + pad2(d.getMonth() + 1) + pad2(d.getDate()) + '-' + n;
  }
  function openModal() {
    var c = calc();
    if (!c.venue || !c.hours.length) return;
    state.pending = {
      no: bookingNo(c.venue, state.date, c.hours),
      venueId: c.venue.id, venueName: c.venue.name, sport: c.venue.sport,
      date: state.date, hours: c.hours, items: c.items,
      court: c.court, equip: c.equip, total: c.total
    };
    var p = state.pending;
    $('mNo').textContent = p.no;
    $('mVenue').textContent = p.venueName;
    $('mWhen').textContent = whenText(p.date, p.hours);
    $('mCourtLabel').textContent = '코트 이용료 ' + won(c.venue.price) + '원 × ' + p.hours.length + '시간';
    $('mCourt').textContent = won(p.court);
    $('mEquipRow').hidden = p.equip === 0;
    $('mEquipNames').textContent = p.items.map(function (it) { return it.name + ' ' + it.qty; }).join(', ');
    $('mEquip').textContent = won(p.equip);
    $('mTotal').textContent = won(p.total);
    $('mStepReview').hidden = false;
    $('mStepDone').hidden = true;
    $('modalBox').setAttribute('aria-labelledby', 'mTitle');

    modalOpener = document.activeElement;
    $('modal').hidden = false;
    document.documentElement.classList.add('modal-open');
    $('modalBox').focus();
  }
  function closeModal() {
    if ($('modal').hidden) return;
    $('modal').hidden = true;
    document.documentElement.classList.remove('modal-open');
    state.pending = null;
    var back = modalOpener;
    modalOpener = null;
    if (back && document.contains(back) && !back.disabled && back.offsetParent !== null) back.focus();
    else if (state.mode === 'user') $('detail').focus({ preventScroll: true });
    else $('tab-host').focus();
  }
  function confirmBooking() {
    var p = state.pending;
    if (!p) return;
    var pay = document.querySelector('input[name="pay"]:checked');
    var rec = {
      no: p.no, venueId: p.venueId, venueName: p.venueName, sport: p.sport, date: p.date, hours: p.hours,
      items: p.items, court: p.court, equip: p.equip, total: p.total,
      pay: pay ? pay.value : '카드', at: Date.now()
    };
    bookings.push(rec);
    saveBookings();
    lastNewNo = rec.no;
    state.sel = [];
    state.equip = {};
    renderSlots();
    renderEquip();
    renderSummary();
    $('slotHint').textContent = whenText(rec.date, rec.hours) + ' 예약이 확정되어 시간표에 표시했습니다.';

    $('mNo2').textContent = rec.no;
    $('mDoneText').textContent = rec.venueName + ' · ' + whenText(rec.date, rec.hours) + ' · ' + won(rec.total) + '원 (' + rec.pay + '). 이 예약은 호스트 정산 관리자의 새 예약 목록과 정산 예정액에 바로 반영되었습니다.';
    $('mStepReview').hidden = true;
    $('mStepDone').hidden = false;
    $('modalBox').setAttribute('aria-labelledby', 'mDoneTitle');
    $('mGoHost').focus();
  }
  function initModal() {
    $('confirmBtn').addEventListener('click', openModal);
    $('mConfirm').addEventListener('click', confirmBooking);
    $('mGoHost').addEventListener('click', function () {
      closeModal();
      setMode('host', true);
    });
    $('modal').addEventListener('click', function (e) {
      if (e.target.closest('[data-close]')) closeModal();
    });
    document.addEventListener('keydown', function (e) {
      if ($('modal').hidden) return;
      if (e.key === 'Escape') { e.preventDefault(); closeModal(); return; }
      if (e.key !== 'Tab') return;
      var f = Array.prototype.filter.call($('modalBox').querySelectorAll('button, input, [href]'), function (el) {
        return !el.disabled && el.offsetParent !== null;
      });
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1], a = document.activeElement;
      if (e.shiftKey && (a === first || a === $('modalBox'))) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && a === last) { e.preventDefault(); first.focus(); }
      else if (!$('modalBox').contains(a)) { e.preventDefault(); first.focus(); }
    });
  }

  /* ---------- 화면 전환 ---------- */
  function setMode(mode, focusPanel) {
    state.mode = mode;
    ['user', 'host'].forEach(function (m) {
      var on = m === mode;
      $('tab-' + m).setAttribute('aria-selected', String(on));
      $('tab-' + m).tabIndex = on ? 0 : -1;
      $('panel-' + m).hidden = !on;
    });
    if (mode === 'host') renderHost();
    window.scrollTo(0, 0);
    if (focusPanel) $('tab-' + mode).focus({ preventScroll: true });
  }
  function initModes() {
    ['user', 'host'].forEach(function (m) {
      $('tab-' + m).addEventListener('click', function () { setMode(m); });
      $('tab-' + m).addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft' || e.key === 'Home' || e.key === 'End') {
          e.preventDefault();
          var next = e.key === 'Home' ? 'user' : e.key === 'End' ? 'host' : (m === 'user' ? 'host' : 'user');
          setMode(next, true);
        }
      });
    });
    document.addEventListener('click', function (e) {
      var b = e.target.closest('[data-go]');
      if (b) setMode(b.getAttribute('data-go'), true);
    });
  }

  /* ---------- 호스트: 숫자 만들기 ---------- */
  function mondayOf(d) { var x = addDays(d, 0); var k = (x.getDay() + 6) % 7; return addDays(x, -k); }
  function baseSettlements() {
    // 주 단위 마감(월~일), 그다음 수요일 지급. 상태는 오늘 날짜와 견줘 정합니다.
    var thisMon = mondayOf(NOW);
    var plan = [
      { w: 0, ids: ['v1', 'v2', 'v3', 'v6'] },
      { w: 1, ids: ['v1', 'v2', 'v5'] },
      { w: 2, ids: ['v2', 'v6', 'v8'] }
    ];
    var rows = [];
    plan.forEach(function (p) {
      var mon = addDays(thisMon, -7 * p.w), sun = addDays(mon, 6), payDay = addDays(sun, 3);
      p.ids.forEach(function (id) {
        var v = venueById(id);
        var key = id + '|' + ymd(mon);
        var count = 14 + hash(key) % 22;
        if (p.w === 0) count = Math.max(4, Math.round(count * ((NOW.getDay() + 6) % 7 + 1) / 7)); // 이번 주는 오늘까지 쌓인 만큼
        var gross = Math.round(count * v.price * (1.2 + (hash(key + 'h') % 40) / 100) / 1000) * 1000;
        var fee = Math.round(gross * FEE_RATE);
        var paid = ymd(payDay) <= TODAY;
        rows.push({
          no: 'ST-' + String(mon.getFullYear()).slice(2) + pad2(mon.getMonth() + 1) + pad2(mon.getDate()) + '-' + id.slice(1),
          kind: '정산', period: shortDate(mon) + '–' + shortDate(sun), venue: v.name, sport: SPORTS[v.sport],
          count: count, gross: gross, fee: fee, net: gross - fee, payDay: shortDate(payDay),
          status: paid ? '지급 완료' : (p.w === 0 ? '집계 중' : '정산 예정')
        });
      });
    });
    return rows;
  }
  function bookingRows() {
    return bookings.slice().reverse().map(function (b) {
      var sun = addDays(mondayOf(parseYmd(b.date)), 6);
      var fee = Math.round(b.total * FEE_RATE);
      return {
        no: b.no, kind: '새 예약', period: shortDate(parseYmd(b.date)) + ' ' + hhmm(b.hours[0]) + '–' + hhmm(b.hours[b.hours.length - 1] + 1),
        venue: b.venueName, sport: SPORTS[b.sport], count: 1, gross: b.total, fee: fee, net: b.total - fee,
        payDay: shortDate(addDays(sun, 3)), status: '신규 예약', fresh: true
      };
    });
  }
  function utilization() {
    var total = HOURS.length * DAYS.length;
    return VENUES.map(function (v) {
      var base = 0, mine = 0;
      DAYS.forEach(function (d) {
        HOURS.forEach(function (h) {
          if (isMine(v, d, h)) mine++;
          else if (baseClosed(v, d, h)) base++;
        });
      });
      return { name: v.name, base: base / total * 100, mine: mine / total * 100, value: (base + mine) / total * 100 };
    }).sort(function (a, b) { return b.value - a.value; });
  }
  function agoText(ts) {
    var m = Math.floor((Date.now() - ts) / 60000);
    return m < 1 ? '방금 전' : m < 60 ? m + '분 전' : Math.floor(m / 60) + '시간 전';
  }

  /* ---------- 호스트: 그리기 ---------- */
  function renderHost() {
    $('hostToday').textContent = dateLabel(TODAY);

    var baseToday = 0;
    VENUES.forEach(function (v) { HOURS.forEach(function (h) { if (baseClosed(v, TODAY, h)) baseToday++; }); });
    baseToday = Math.round(baseToday / 1.4);
    var mineToday = bookings.filter(function (b) { return ymd(new Date(b.at)) === TODAY; }).length;
    $('kpiToday').textContent = baseToday + mineToday;
    $('kpiTodaySub').textContent = '기존 ' + baseToday + '건 + 방금 들어온 예약 ' + mineToday + '건';

    var base = baseSettlements();
    var fresh = bookingRows();
    var due = base.filter(function (r) { return r.status !== '지급 완료'; });
    var dueSum = due.reduce(function (s, r) { return s + r.net; }, 0);
    var freshSum = fresh.reduce(function (s, r) { return s + r.net; }, 0);
    $('kpiPayout').textContent = won(dueSum + freshSum);
    $('kpiPayout').setAttribute('data-value', dueSum + freshSum);
    $('kpiPayoutSub').textContent = '지급 전 정산 ' + due.length + '건' + (fresh.length ? ' + 새 예약 ' + won(freshSum) + '원' : '') + ' · 수수료 뺀 금액';

    var util = utilization();
    var avg = util.reduce(function (s, u) { return s + u.value; }, 0) / util.length;
    $('kpiUtil').textContent = avg.toFixed(1);
    renderChart(util);

    // 방금 들어온 예약
    var list = bookings.slice().reverse();
    $('freshCount').textContent = list.length ? list.length + '건' : '';
    $('freshEmpty').hidden = list.length > 0;
    $('freshList').hidden = list.length === 0;
    $('freshList').innerHTML = list.map(function (b) {
      var eq = b.items.length ? ' · 장비 ' + b.items.map(function (it) { return it.name + ' ' + it.qty; }).join(', ') : '';
      return '<li' + (b.no === lastNewNo ? ' class="is-new"' : '') + ' data-no="' + b.no + '">' +
        '<span class="fresh__venue">' + esc(b.venueName) + '</span>' +
        '<span class="fresh__amt num">' + won(b.total) + '원</span>' +
        '<span class="fresh__meta num">' + whenText(b.date, b.hours) + esc(eq) + '</span>' +
        '<span class="fresh__meta fresh__meta--r">' + esc(b.pay) + ' · ' + agoText(b.at) + '</span>' +
        '<span class="fresh__no num"><span class="tag">새 예약</span>' + b.no + ' · 정산액 ' + won(b.total - Math.round(b.total * FEE_RATE)) + '원</span>' +
        '</li>';
    }).join('');
    lastNewNo = null;

    // 정산 표
    var rows = fresh.concat(base);
    $('settleBody').innerHTML = rows.map(function (r) {
      var st = r.status === '지급 완료' ? 'paid' : r.status === '신규 예약' ? 'new' : 'due';
      return '<tr' + (r.fresh ? ' class="is-fresh"' : '') + '>' +
        '<td>' + r.no + '</td><td>' + r.period + '</td><td>' + esc(r.venue) + '</td>' +
        '<td class="r">' + r.count + '건</td><td class="r">' + won(r.gross) + '원</td><td class="r">' + won(r.fee) + '원</td>' +
        '<td class="r strong">' + won(r.net) + '원</td><td>' + r.payDay + '</td>' +
        '<td><span class="st st--' + st + '">' + r.status + '</span></td></tr>';
    }).join('');
    hostRows = rows;
  }
  var hostRows = [];
  var lastUtil = null;

  function renderChart(util) {
    if (util) lastUtil = util; else util = lastUtil;
    var box = $('chart');
    var W = Math.floor(box.clientWidth);
    if (!util || W < 40) return;
    var narrow = W < 520;
    var labelW = narrow ? 0 : 184, valW = 58;
    var x0 = labelW, bw = W - labelW - valW;
    var rowH = narrow ? 50 : 40, barH = 18, top = 6, axisH = 26;
    var H = top + util.length * rowH + axisH;
    var s = '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="코트별 가동률 막대 그래프. ' +
      util.map(function (u) { return u.name + ' ' + u.value.toFixed(1) + '퍼센트'; }).join(', ') + '">';
    // 눈금
    [0, 25, 50, 75, 100].forEach(function (t) {
      var x = x0 + bw * t / 100;
      s += '<line x1="' + x + '" y1="' + top + '" x2="' + x + '" y2="' + (H - axisH + 4) + '" stroke="#C9C3B4" stroke-width="1"/>';
      s += '<text x="' + x + '" y="' + (H - 6) + '" font-size="12" font-weight="600" fill="#4A544E" text-anchor="' + (t === 0 ? 'start' : t === 100 ? 'end' : 'middle') + '">' + t + '%</text>';
    });
    util.forEach(function (u, i) {
      var y = top + i * rowH;
      var by = narrow ? y + 24 : y + (rowH - barH) / 2;
      var wb = bw * u.base / 100;
      var wm = u.mine > 0 ? Math.max(4, bw * u.mine / 100) : 0;
      if (narrow) s += '<text x="0" y="' + (y + 16) + '" font-size="13" font-weight="700" fill="#1E2622">' + esc(u.name) + '</text>';
      else s += '<text x="' + (labelW - 14) + '" y="' + (by + 13.5) + '" font-size="13.5" font-weight="700" fill="#1E2622" text-anchor="end">' + esc(u.name) + '</text>';
      s += '<rect x="' + x0 + '" y="' + by + '" width="' + bw + '" height="' + barH + '" fill="#DAD5C8"/>';
      s += '<rect x="' + x0 + '" y="' + by + '" width="' + wb.toFixed(1) + '" height="' + barH + '" fill="#2F5D46"/>';
      if (wm) s += '<rect x="' + (x0 + wb + 2).toFixed(1) + '" y="' + by + '" width="' + wm.toFixed(1) + '" height="' + barH + '" fill="#B5854A" stroke="#1E2622" stroke-width="1"/>';
      s += '<text x="' + W + '" y="' + (by + 13.5) + '" font-size="14" font-weight="800" fill="#1E2622" text-anchor="end">' + u.value.toFixed(1) + '%</text>';
    });
    s += '</svg>';
    box.innerHTML = s;
  }

  /* ---------- CSV ---------- */
  function csvCell(v) { var s = String(v); return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }
  function buildCsv() {
    var head = ['번호', '구분', '정산 기간·이용일', '시설', '종목', '예약 건수', '결제액(원)', '수수료(원)', '정산액(원)', '지급일', '상태'];
    var lines = [head].concat(hostRows.map(function (r) {
      return [r.no, r.kind, r.period, r.venue, r.sport, r.count, r.gross, r.fee, r.net, r.payDay, r.status];
    }));
    return '﻿' + lines.map(function (l) { return l.map(csvCell).join(','); }).join('\r\n') + '\r\n';
  }
  function downloadCsv() {
    var blob = new Blob([buildCsv()], { type: 'text/csv;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = '코트온_정산서_' + TODAY + '.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
    toast('정산서 ' + hostRows.length + '행을 CSV 파일로 내려받았습니다.');
  }
  var toastTimer = null;
  function toast(msg) {
    var t = $('toast');
    t.textContent = msg;
    t.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('is-on'); }, 3200);
  }

  /* ---------- 시작 ---------- */
  initFinder();
  initVenues();
  initBoard();
  initEquip();
  initModal();
  initModes();
  $('csvBtn').addEventListener('click', downloadCsv);
  renderVenues();
  renderDetail();

  var rz = null;
  window.addEventListener('resize', function () {
    if (rz) cancelAnimationFrame(rz);
    rz = requestAnimationFrame(function () { if (state.mode === 'host') renderChart(); });
  });
})();
