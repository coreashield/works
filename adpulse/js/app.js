/* 애드펄스 BI 시연본 — 하나의 데이터 모델에서 모든 화면을 계산한다. 수치는 시드 고정 예시 데이터. */
(function () {
  'use strict';

  /* ---------- 기준 정보 ---------- */
  var DAYS = 180;                       // 분기(90일) + 전기 분기(90일)
  var END = new Date(2026, 11, 13);     // 데이터 마지막 날 (고정)
  var SHIFT = 0.30;                     // 시뮬레이션: 옮기는 예산 비율
  var EFF = 0.85;                       // 옮긴 예산의 효율 (대상 캠페인 대비)

  var ENTITIES = [
    { id: 'hq',     name: '온결 커머스', kind: '본사 커머스',   collect: 0.97, cost: 0.56, otherIn: 150, fixed: 250, open: 214000 },
    { id: 'beauty', name: '루미엘 뷰티', kind: '뷰티 브랜드 법인', collect: 0.97, cost: 0.50, otherIn: 60,  fixed: 170, open: 98000 },
    { id: 'food',   name: '담온 푸드',   kind: '식품 법인',     collect: 0.98, cost: 0.61, otherIn: 40,  fixed: 62,  open: 46000 },
    { id: 'global', name: '온결 글로벌', kind: '해외 판매 법인', collect: 0.95, cost: 0.61, otherIn: 20,  fixed: 75,  open: 52000 }
  ];
  var CHANNELS = [
    { id: 'naver',  name: '네이버', color: '#3FA39A' },
    { id: 'meta',   name: '메타',   color: '#3D63DD' },
    { id: 'google', name: '구글',   color: '#22324A' },
    { id: 'kakao',  name: '카카오', color: '#D9A441' }
  ];
  var PERIODS = [
    { n: 7, label: '7일' }, { n: 30, label: '30일' }, { n: 90, label: '분기' }
  ];
  // s: 일 광고비(만원), roas: 기준 ROAS(배), cpa: 기준 CPA(원), an: 심어 둔 변화(at일 전부터)
  var CAMPAIGN_DEFS = [
    ['hq', 'naver',  '브랜드 검색',         150, 5.6,  9800],
    ['hq', 'naver',  '쇼핑 검색 상시',      130, 4.1, 14500],
    ['hq', 'meta',   '리타게팅 전환',       110, 3.4, 18200, { at: 7,  cpa: 1.52 }],
    ['hq', 'meta',   '신규 유입 영상',       70, 1.9, 31000],
    ['hq', 'google', '쇼핑 실적 최대화',     90, 3.7, 16400],
    ['hq', 'kakao',  '톡채널 메시지',        50, 3.0, 12700, { at: 90, cpa: 1.42 }],

    ['beauty', 'meta',   '신제품 론칭 릴스',   120, 3.2, 21000, { at: 30, cpa: 1.48 }],
    ['beauty', 'meta',   '인플루언서 협업 확산', 60, 2.4, 27500],
    ['beauty', 'naver',  '브랜드 검색',         70, 5.1, 11200],
    ['beauty', 'google', '유튜브 인스트림',     55, 2.1, 33000, { at: 30, cpa: 1.18, spend: 1.35 }],
    ['beauty', 'kakao',  '비즈보드 프로모션',   60, 3.3, 15800, { at: 7,  cpa: 1.45 }],
    ['beauty', 'naver',  '리뷰 검색 확장',      35, 3.9, 13900],

    ['food', 'naver',  '정기배송 전환',       70, 4.4, 12300],
    ['food', 'naver',  '간편식 쇼핑 검색',    55, 3.8, 10900, { at: 90, cpa: 1.38 }],
    ['food', 'kakao',  '선물세트 시즌',       50, 4.0, 14200, { at: 7,  cpa: 1.60 }],
    ['food', 'meta',   '레시피 콘텐츠',       40, 2.6, 19500, { at: 30, cpa: 1.44 }],
    ['food', 'google', '디스커버리 확장',     35, 1.8, 28000],

    ['global', 'google', '글로벌 쇼핑',         110, 3.1, 24000, { at: 30, cpa: 1.50 }],
    ['global', 'google', '해외 검색',            60, 3.6, 19800],
    ['global', 'meta',   '숏폼 전환',            70, 2.7, 26500, { at: 7,  cpa: 1.47 }],
    ['global', 'meta',   '크로스보더 리마케팅',  40, 3.0, 22000],
    ['global', 'kakao',  '교민 타깃 메시지',     20, 1.7, 30500],
    ['global', 'naver',  '역직구 검색',          25, 3.5, 17400, { at: 90, cpa: 1.40 }]
  ];
  var WEEKDAY = [0.86, 1.02, 1.05, 1.04, 1.03, 1.06, 0.92];

  var entById = {}, chById = {};
  ENTITIES.forEach(function (e) { entById[e.id] = e; });
  CHANNELS.forEach(function (c) { chById[c.id] = c; });

  /* ---------- 시드 고정 데이터 생성 ---------- */
  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function dateOf(d) { var x = new Date(END); x.setDate(x.getDate() - (DAYS - 1 - d)); return x; }

  var rnd = mulberry32(20261213);
  function noise(a) { return 1 + (rnd() * 2 - 1) * a; }

  var CAMPAIGNS = CAMPAIGN_DEFS.map(function (def, i) {
    var c = {
      id: 'c' + i, entity: def[0], channel: def[1], name: def[2],
      spend: new Int32Array(DAYS), conv: new Int32Array(DAYS), rev: new Int32Array(DAYS)
    };
    var an = def[6];
    for (var d = 0; d < DAYS; d++) {
      var back = DAYS - 1 - d;
      var on = an && back < an.at;
      var s = def[3] * 1e4 * WEEKDAY[dateOf(d).getDay()] * (1 + 0.08 * d / (DAYS - 1)) * noise(0.12);
      if (on && an.spend) s *= an.spend;
      s = Math.round(s / 100) * 100;
      var cpa = def[5] * noise(0.08) * (on ? an.cpa : 1);
      var cv = Math.max(1, Math.round(s / cpa));
      var aov = Math.round(def[4] * def[5] * noise(0.06) / 10) * 10;
      c.spend[d] = s; c.conv[d] = cv; c.rev[d] = cv * aov;
    }
    return c;
  });

  // 광고 외 입금·고정 출금 (법인별, 일별, 원)
  var CASH_EXTRA = {};
  ENTITIES.forEach(function (e) {
    var oi = new Int32Array(DAYS), fx = new Int32Array(DAYS);
    for (var d = 0; d < DAYS; d++) {
      oi[d] = Math.round(e.otherIn * 1e4 * noise(0.2) / 1000) * 1000;
      fx[d] = Math.round(e.fixed * 1e4 * noise(0.15) / 1000) * 1000;
    }
    CASH_EXTRA[e.id] = { otherIn: oi, fixed: fx };
  });

  /* ---------- 서식 ---------- */
  function num(n) { return Math.round(n).toLocaleString('ko-KR'); }
  function won(n, html) {
    var neg = n < 0, a = Math.abs(Math.round(n));
    var u = function (s) { return html ? '<small>' + s + '</small>' : s; };
    var out;
    if (a < 1e4) out = num(a) + u('원');
    else {
      var m = Math.round(a / 1e4), eok = Math.floor(m / 1e4), man = m % 1e4;
      if (eok) out = num(eok) + u('억') + (man ? ' ' + num(man) + u('만원') : u('원'));
      else out = num(man) + u('만원');
    }
    return (neg ? '−' : '') + out;
  }
  function wonSigned(n) { return (n > 0 ? '+' : '') + won(n); }
  function wonShort(n) {
    var a = Math.abs(n), s;
    if (a >= 1e8) s = (a / 1e8).toFixed(1) + '억';
    else if (a >= 1e4) s = num(a / 1e4) + '만';
    else s = num(a);
    return (n < 0 ? '−' : '') + s;
  }
  function pct0(x) { return Math.round(x * 100) + '%'; }
  function pct1(x) { return (Math.round(Math.abs(x) * 1000) / 10).toFixed(1) + '%'; }
  function p2(n) { return n < 10 ? '0' + n : '' + n; }
  function ymd(dt) { return dt.getFullYear() + '.' + p2(dt.getMonth() + 1) + '.' + p2(dt.getDate()); }
  function md(dt) { return (dt.getMonth() + 1) + '.' + dt.getDate(); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (m) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]; }); }
  function josa(word, withBatchim, without) {
    var code = word.charCodeAt(word.length - 1);
    if (code < 0xAC00 || code > 0xD7A3) return word + without;
    return word + ((code - 0xAC00) % 28 ? withBatchim : without);
  }

  /* ---------- 상태 ---------- */
  var state = {
    entity: 'all', period: 30,
    sortKey: 'spend', sortDir: 'desc',
    channel: 'all',
    sims: {}            // findingId -> true
  };
  var model = null;
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 계산 ---------- */
  function sum(arr, from, to) { var t = 0; for (var d = from; d < to; d++) t += arr[d]; return t; }
  function metrics(spend, conv, rev) {
    return { spend: spend, conv: conv, rev: rev, roas: spend ? rev / spend : 0, cpa: conv ? spend / conv : 0 };
  }
  function aggCamp(src, from, to) { return metrics(sum(src.spend, from, to), sum(src.conv, from, to), sum(src.rev, from, to)); }
  function addMetrics(list) {
    var s = 0, c = 0, r = 0;
    list.forEach(function (m) { s += m.spend; c += m.conv; r += m.rev; });
    return metrics(s, c, r);
  }

  // 활성화한 시뮬레이션을 일 단위 데이터에 적용한 사본을 만든다.
  function buildSim(findings, active, from, to) {
    var map = {};
    function get(c) {
      if (!map[c.id]) map[c.id] = { spend: Int32Array.from(c.spend), conv: Int32Array.from(c.conv), rev: Int32Array.from(c.rev) };
      return map[c.id];
    }
    findings.forEach(function (f) {
      if (!active[f.id] || !f.target) return;
      var F = f.camp, a = get(F), b = get(f.target), carry = 0;
      for (var d = from; d < to; d++) {
        var keep = Math.round(F.spend[d] * (1 - SHIFT) / 100) * 100;
        var mv = F.spend[d] - keep;
        a.spend[d] = keep;
        a.conv[d] = Math.round(F.conv[d] * (1 - SHIFT));
        a.rev[d] = Math.round(F.rev[d] * (1 - SHIFT));
        b.spend[d] += mv;
        b.rev[d] += Math.round(mv * f.tRoas * EFF);
        carry += mv / f.tCpa * EFF;
        var k = Math.floor(carry);
        b.conv[d] += k; carry -= k;
      }
    });
    return map;
  }

  function cashFor(e, simMap, from, to) {
    var camps = CAMPAIGNS.filter(function (c) { return c.entity === e.id; });
    var ex = CASH_EXTRA[e.id], inn = 0, out = 0, ad = 0;
    for (var d = from; d < to; d++) {
      var rv = 0, sp = 0;
      for (var i = 0; i < camps.length; i++) {
        var src = (simMap && simMap[camps[i].id]) || camps[i];
        rv += src.rev[d]; sp += src.spend[d];
      }
      inn += Math.round(rv * e.collect) + ex.otherIn[d];
      out += sp + Math.round(rv * e.cost) + ex.fixed[d];
      ad += sp;
    }
    return { inn: inn, out: out, ad: ad, net: inn - out };
  }

  function detect(rows, scopeAvgRoas) {
    var used = {}, out = [];
    function push(type, r) { used[r.c.id] = true; out.push({ id: type + '-' + r.c.id, type: type, camp: r.c, row: r }); }

    rows.filter(function (r) { return r.cpaChg > 0.30; })
      .sort(function (a, b) { return b.cpaChg - a.cpaChg; }).slice(0, 2)
      .forEach(function (r) { push('cpa', r); });

    var r3 = rows.filter(function (r) { return !used[r.c.id] && r.spendChg > 0.20 && r.roasChg < -0.10; })
      .sort(function (a, b) { return b.spendChg - a.spendChg; })[0];
    if (r3 && out.length < 3) push('spend', r3);

    var low = rows.filter(function (r) { return !used[r.c.id]; }).sort(function (a, b) { return a.base.roas - b.base.roas; })[0];
    if (low && out.length < 3 && (low.base.roas < 2.2 || out.length < 2)) push('low', low);
    if (out.length < 2) {
      low = rows.filter(function (r) { return !used[r.c.id]; }).sort(function (a, b) { return a.base.roas - b.base.roas; })[0];
      if (low && rows.length > 3) push('low', low);
    }

    var target = rows.filter(function (r) { return !used[r.c.id] && r.base.conv > 0; })
      .sort(function (a, b) { return b.base.roas - a.base.roas; })[0];
    out.forEach(function (f) {
      if (!target) return;
      f.target = target.c; f.tRoas = target.base.roas; f.tCpa = target.base.cpa;
      f.avgRoas = scopeAvgRoas;
    });
    return out;
  }

  function compute() {
    var N = state.period, to = DAYS, from = DAYS - N, pf = from - N;
    var scope = CAMPAIGNS.filter(function (c) { return state.entity === 'all' || c.entity === state.entity; });
    var scopeEnts = ENTITIES.filter(function (e) { return state.entity === 'all' || e.id === state.entity; });

    var rows = scope.map(function (c) {
      var base = aggCamp(c, from, to), prev = aggCamp(c, pf, from);
      return {
        c: c, base: base, prev: prev,
        cpaChg: prev.cpa ? base.cpa / prev.cpa - 1 : 0,
        spendChg: prev.spend ? base.spend / prev.spend - 1 : 0,
        roasChg: prev.roas ? base.roas / prev.roas - 1 : 0
      };
    });
    var totBase = addMetrics(rows.map(function (r) { return r.base; }));
    var totPrev = addMetrics(rows.map(function (r) { return r.prev; }));

    var findings = detect(rows, totBase.roas);
    // 각 권장 액션의 예상 효과 (하나만 적용했을 때)
    findings.forEach(function (f) {
      if (!f.target) return;
      var one = {}; one[f.id] = true;
      var sm = buildSim([f], one, from, to);
      var fa = aggCamp(sm[f.camp.id], from, to), ta = aggCamp(sm[f.target.id], from, to);
      var tb = aggCamp(f.target, from, to);
      f.moved = f.row.base.spend - fa.spend;
      f.revDelta = (fa.rev - f.row.base.rev) + (ta.rev - tb.rev);
    });

    var active = {}, simCount = 0;
    findings.forEach(function (f) { if (state.sims[f.id] && f.target) { active[f.id] = true; simCount++; } });
    var simMap = simCount ? buildSim(findings, active, from, to) : {};

    var flagged = {};
    findings.forEach(function (f) { flagged[f.camp.id] = f; });
    rows.forEach(function (r) {
      var src = simMap[r.c.id];
      r.cur = src ? aggCamp(src, from, to) : r.base;
      r.changed = !!src;
      r.curCpaChg = r.prev.cpa ? r.cur.cpa / r.prev.cpa - 1 : 0;
      r.flag = flagged[r.c.id] || null;
    });
    var tot = addMetrics(rows.map(function (r) { return r.cur; }));

    var channels = CHANNELS.map(function (ch) {
      var rs = rows.filter(function (r) { return r.c.channel === ch.id; });
      return {
        ch: ch,
        cur: addMetrics(rs.map(function (r) { return r.cur; })),
        base: addMetrics(rs.map(function (r) { return r.base; })),
        prev: addMetrics(rs.map(function (r) { return r.prev; }))
      };
    });

    var daily = [];
    for (var d = from; d < to; d++) {
      var sp = 0, rv = 0, rvb = 0;
      for (var i = 0; i < scope.length; i++) {
        var c = scope[i], src = simMap[c.id] || c;
        sp += src.spend[d]; rv += src.rev[d]; rvb += c.rev[d];
      }
      daily.push({ date: dateOf(d), spend: sp, rev: rv, revBase: rvb });
    }

    var cash = ENTITIES.map(function (e) {
      var cur = cashFor(e, simMap, from, to), base = simCount ? cashFor(e, null, from, to) : cur;
      var prev = cashFor(e, null, pf, from), all = cashFor(e, null, 0, DAYS);
      return {
        e: e, cur: cur, base: base, prev: prev,
        bal: e.open * 1e4 + all.net + (cur.net - base.net),
        inScope: state.entity === 'all' || e.id === state.entity
      };
    });
    function cashSum(key) {
      var t = { inn: 0, out: 0, ad: 0, net: 0 };
      cash.forEach(function (x) { if (x.inScope) { t.inn += x[key].inn; t.out += x[key].out; t.ad += x[key].ad; t.net += x[key].net; } });
      return t;
    }
    var bal = 0; cash.forEach(function (x) { if (x.inScope) bal += x.bal; });

    return {
      N: N, from: from, to: to, pf: pf,
      scopeEnts: scopeEnts,
      entityName: state.entity === 'all' ? '전체 통합' : entById[state.entity].name,
      periodLabel: PERIODS.filter(function (p) { return p.n === N; })[0].label,
      curRange: [dateOf(from), dateOf(to - 1)], prevRange: [dateOf(pf), dateOf(from - 1)],
      rows: rows, tot: tot, totBase: totBase, totPrev: totPrev,
      findings: findings, simCount: simCount,
      channels: channels, daily: daily,
      cash: cash, cashCur: cashSum('cur'), cashBase: cashSum('base'), cashPrev: cashSum('prev'), balance: bal
    };
  }

  /* ---------- 공통 렌더 도구 ---------- */
  var $ = function (id) { return document.getElementById(id); };
  function keepFocus(fn) {
    var a = document.activeElement, key = a && a.getAttribute && a.getAttribute('data-fk');
    fn();
    if (key) { var el = document.querySelector('[data-fk="' + key + '"]'); if (el) el.focus({ preventScroll: true }); }
  }
  function tween(el, to, fmt) {
    var from = typeof el._v === 'number' ? el._v : to;
    el._v = to;
    if (el._raf) cancelAnimationFrame(el._raf);
    if (reduceMotion || from === to) { el.innerHTML = fmt(to); return; }
    var t0 = performance.now(), dur = 320;
    (function step(now) {
      var k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      el.innerHTML = fmt(k === 1 ? to : from + (to - from) * e);
      if (k < 1) el._raf = requestAnimationFrame(step);
    })(t0);
  }
  function deltaHtml(change, text, goodWhenUp) {
    if (!text) return '<span>전기 대비</span><b class="flat">변동 없음</b>';
    var up = change > 0;
    var cls = goodWhenUp === null ? 'flat' : (up === goodWhenUp ? (up ? 'up-good' : 'down-good') : (up ? 'up-bad' : 'down-bad'));
    return '<span>전기 대비</span><b class="' + cls + '">' + (up ? '▲' : '▼') + ' ' + text + '</b>';
  }

  /* ---------- KPI ---------- */
  var KPI_DEFS = [
    { key: 'spend', label: '총 광고비', fmt: function (v) { return won(v, true); } },
    { key: 'rev',   label: '매출',     fmt: function (v) { return won(v, true); } },
    { key: 'roas',  label: 'ROAS',    fmt: function (v) { return Math.round(v * 100) + '<small>%</small>'; } },
    { key: 'cpa',   label: 'CPA',     fmt: function (v) { return num(v) + '<small>원</small>'; } },
    { key: 'net',   label: '순현금흐름', fmt: function (v) { return won(v, true); } }
  ];
  function buildKpis() {
    $('kpis').innerHTML = KPI_DEFS.map(function (k) {
      return '<div class="kpi" data-kpi="' + k.key + '">' +
        '<p class="kpi-label">' + k.label + '</p>' +
        '<p class="kpi-value" data-role="value"></p>' +
        '<p class="kpi-delta" data-role="delta"></p>' +
        '<p class="kpi-sub" data-role="sub"></p></div>';
    }).join('');
  }
  function renderKpis(m) {
    var t = m.tot, b = m.totBase, p = m.totPrev, sim = m.simCount > 0;
    var vals = {
      spend: { v: t.spend, base: b.spend, prev: p.spend },
      rev:   { v: t.rev, base: b.rev, prev: p.rev },
      roas:  { v: t.roas, base: b.roas, prev: p.roas },
      cpa:   { v: t.cpa, base: b.cpa, prev: p.cpa },
      net:   { v: m.cashCur.net, base: m.cashBase.net, prev: m.cashPrev.net }
    };
    KPI_DEFS.forEach(function (k) {
      var el = document.querySelector('[data-kpi="' + k.key + '"]'), x = vals[k.key];
      var valEl = el.querySelector('[data-role="value"]');
      el.setAttribute('data-raw', String(x.v));
      el.setAttribute('data-base', String(x.base));
      tween(valEl, x.v, k.fmt);

      var d = x.v - x.prev, delta;
      if (k.key === 'roas') {
        var pp = Math.round(x.v * 100) - Math.round(x.prev * 100);
        delta = deltaHtml(pp, pp ? Math.abs(pp) + '%p' : '', true);
      } else if (k.key === 'net') {
        delta = deltaHtml(d, Math.abs(d) >= 5000 ? won(Math.abs(d)) : '', true);
      } else {
        var r = x.prev ? d / x.prev : 0;
        delta = deltaHtml(r, Math.abs(r) >= 0.0005 ? pct1(r) : '', k.key === 'spend' ? null : k.key === 'rev');
      }
      el.querySelector('[data-role="delta"]').innerHTML = delta;

      var changed = sim && Math.abs(x.v - x.base) > 1e-9, sub;
      if (sim) {
        if (k.key === 'spend') sub = '총액 그대로, 배분만 변경';
        else if (k.key === 'roas') sub = '적용 전 ' + pct0(x.base) + ' → ' + pct0(x.v);
        else if (k.key === 'cpa') sub = '적용 전 ' + num(x.base) + '원 → ' + (x.v - x.base > 0 ? '+' : '−') + num(Math.abs(x.v - x.base)) + '원';
        else sub = '적용 전 ' + won(x.base) + ' → ' + wonSigned(x.v - x.base);
      } else {
        if (k.key === 'spend') sub = '일평균 ' + won(x.v / m.N);
        else if (k.key === 'rev') sub = '일평균 ' + won(x.v / m.N);
        else if (k.key === 'roas') sub = '매출 ÷ 광고비';
        else if (k.key === 'cpa') sub = '전환 ' + num(t.conv) + '건';
        else sub = '입금 − 출금';
      }
      el.querySelector('[data-role="sub"]').textContent = sub;
      el.classList.toggle('is-sim', changed || (sim && k.key === 'spend'));
    });
    document.querySelector('[data-kpi="cpa"]').setAttribute('data-conv', String(t.conv));

    var slab = $('sec-kpi'), foot = $('slabFoot');
    slab.classList.toggle('is-sim', sim);
    if (sim) {
      foot.innerHTML = '<span class="sim-badge">시뮬레이션 적용 중</span>' +
        '<span>' + m.simCount + '건 · 매출 ' + wonSigned(t.rev - b.rev) + ' · ROAS ' + pct0(b.roas) + ' → ' + pct0(t.roas) +
        ' · 실제 집행에는 반영되지 않습니다</span>' +
        '<button type="button" class="link-btn" id="btnSimOff" data-fk="simoff">모두 해제</button>';
    } else {
      foot.innerHTML = '<span><b>' + esc(m.entityName) + '</b> · 기준 ' + ymd(m.curRange[0]) + ' – ' + ymd(m.curRange[1]) +
        ' (' + m.N + '일)</span><span>비교 ' + ymd(m.prevRange[0]) + ' – ' + ymd(m.prevRange[1]) + '</span>';
    }
  }

  /* ---------- 채널 비교 차트 (가로 막대) ---------- */
  function renderChannelChart(m) {
    var box = $('channelChart'), W = Math.max(280, box.clientWidth - parseFloat(getComputedStyle(box).paddingLeft) * 2);
    var labelW = 62, padR = 98, rowH = 64, barH = 15, H = rowH * m.channels.length + 4;
    var max = 1;
    m.channels.forEach(function (c) { max = Math.max(max, c.cur.rev, c.base.rev, c.cur.spend); });
    var sx = (W - labelW - padR) / max, s = '';
    s += '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" role="img" aria-label="' +
      esc(m.channels.map(function (c) { return c.ch.name + ' 광고비 ' + won(c.cur.spend) + ', 매출 ' + won(c.cur.rev); }).join(' / ')) + '">';
    m.channels.forEach(function (c, i) {
      var y = i * rowH + 8, ws = Math.max(1, c.cur.spend * sx), wr = Math.max(1, c.cur.rev * sx);
      if (i) s += '<line x1="0" x2="' + W + '" y1="' + (y - 8.5) + '" y2="' + (y - 8.5) + '" stroke="#ECEEF2"/>';
      s += '<rect x="0" y="' + (y + 3) + '" width="9" height="9" rx="2" fill="' + c.ch.color + '"/>';
      s += '<text x="15" y="' + (y + 12) + '" font-size="13.5" font-weight="650" fill="#111827">' + c.ch.name + '</text>';
      s += '<text x="0" y="' + (y + 31) + '" font-size="11.5" fill="#535D6C">ROAS</text>';
      s += '<text x="0" y="' + (y + 45) + '" font-size="12.5" font-weight="650" fill="#111827" data-ch-roas="' + c.ch.id + '">' + pct0(c.cur.roas) + '</text>';
      s += '<rect x="' + labelW + '" y="' + y + '" width="' + ws.toFixed(1) + '" height="' + barH + '" fill="#B9B2A3"/>';
      s += '<text x="' + (labelW + Math.max(ws, m.simCount ? c.base.spend * sx : 0) + 7).toFixed(1) + '" y="' + (y + 11.5) + '" font-size="12" fill="#535D6C">광고비 <tspan font-weight="650" fill="#111827" data-ch-spend="' + c.ch.id + '">' + wonShort(c.cur.spend) + '</tspan></text>';
      s += '<rect x="' + labelW + '" y="' + (y + barH + 5) + '" width="' + wr.toFixed(1) + '" height="' + (barH + 6) + '" fill="' + c.ch.color + '"/>';
      s += '<text x="' + (labelW + Math.max(wr, m.simCount ? c.base.rev * sx : 0) + 7).toFixed(1) + '" y="' + (y + barH + 20) + '" font-size="12" fill="#535D6C">매출 <tspan font-weight="650" fill="#111827" data-ch-rev="' + c.ch.id + '">' + wonShort(c.cur.rev) + '</tspan></text>';
      if (m.simCount && (c.base.rev !== c.cur.rev || c.base.spend !== c.cur.spend)) {
        var xb = labelW + c.base.rev * sx, xs = labelW + c.base.spend * sx;
        s += '<line x1="' + xs.toFixed(1) + '" x2="' + xs.toFixed(1) + '" y1="' + (y - 3) + '" y2="' + (y + barH + 2) + '" stroke="#111827" stroke-width="1.5" stroke-dasharray="3 2"/>';
        s += '<line x1="' + xb.toFixed(1) + '" x2="' + xb.toFixed(1) + '" y1="' + (y + barH + 2) + '" y2="' + (y + barH * 2 + 14) + '" stroke="#111827" stroke-width="1.5" stroke-dasharray="3 2"/>';
      }
    });
    s += '</svg>';
    box.innerHTML = s;
    var best = m.channels.slice().sort(function (a, b) { return b.cur.roas - a.cur.roas; })[0];
    $('channelNote').textContent = (m.simCount ? '점선은 시뮬레이션 적용 전 위치입니다. ' : '') +
      'ROAS가 가장 높은 채널은 ' + best.ch.name + '(' + pct0(best.cur.roas) + ')입니다.';
  }

  /* ---------- 일별 추이 (선) ---------- */
  var trendGeom = null;
  function niceMax(v) {
    var p = Math.pow(10, Math.floor(Math.log10(v))), n = v / p;
    var steps = [1, 1.2, 1.5, 2, 2.4, 3, 4, 5, 6, 8, 10];
    for (var i = 0; i < steps.length; i++) if (n <= steps[i]) return steps[i] * p;
    return 10 * p;
  }
  function renderTrend(m) {
    var box = $('trendChart');
    var W = Math.max(280, box.clientWidth - parseFloat(getComputedStyle(box).paddingLeft) * 2);
    var H = W < 420 ? 200 : 236, pl = 46, pr = 10, pt = 10, pb = 26;
    var data = m.daily, n = data.length, max = 1;
    data.forEach(function (d) { max = Math.max(max, d.rev, d.revBase, d.spend); });
    max = niceMax(max);
    var x = function (i) { return pl + (W - pl - pr) * (n === 1 ? 0.5 : i / (n - 1)); };
    var y = function (v) { return pt + (H - pt - pb) * (1 - v / max); };
    var path = function (key) { return data.map(function (d, i) { return (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(d[key]).toFixed(1); }).join(''); };
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" role="img" aria-label="' +
      esc(m.entityName + ' ' + m.periodLabel + ' 일별 매출과 광고비 추이') + '">';
    for (var g = 0; g <= 3; g++) {
      var gv = max * g / 3, gy = y(gv).toFixed(1);
      s += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + gy + '" y2="' + gy + '" stroke="' + (g ? '#ECEEF2' : '#C9CED6') + '"/>';
      s += '<text x="' + (pl - 8) + '" y="' + (+gy + 4) + '" font-size="11.5" fill="#535D6C" text-anchor="end">' + (g ? wonShort(gv) : '0') + '</text>';
    }
    var ticks = n <= 7 ? data.map(function (_, i) { return i; }) : [0, Math.round((n - 1) / 3), Math.round((n - 1) * 2 / 3), n - 1];
    ticks.forEach(function (i, k) {
      var anchor = k === 0 ? 'start' : k === ticks.length - 1 ? 'end' : 'middle';
      s += '<text x="' + x(i).toFixed(1) + '" y="' + (H - 7) + '" font-size="11.5" fill="#535D6C" text-anchor="' + anchor + '">' + md(data[i].date) + '</text>';
    });
    if (m.simCount) s += '<path d="' + path('revBase') + '" fill="none" stroke="#8C97AA" stroke-width="1.5" stroke-dasharray="4 3"/>';
    s += '<path d="' + path('spend') + '" fill="none" stroke="#9A917F" stroke-width="2" stroke-linejoin="round"/>';
    s += '<path d="' + path('rev') + '" fill="none" stroke="#3D63DD" stroke-width="2" stroke-linejoin="round"/>';
    if (n <= 30) data.forEach(function (d, i) {
      s += '<circle cx="' + x(i).toFixed(1) + '" cy="' + y(d.rev).toFixed(1) + '" r="' + (n <= 7 ? 3.2 : 2) + '" fill="#3D63DD"/>';
    });
    s += '<g id="trendCursor" visibility="hidden"><line y1="' + pt + '" y2="' + (H - pb) + '" stroke="#111827" stroke-width="1"/>' +
      '<circle r="4" fill="#fff" stroke="#3D63DD" stroke-width="2" data-c="rev"/><circle r="4" fill="#fff" stroke="#9A917F" stroke-width="2" data-c="spend"/></g>';
    s += '<rect id="trendHit" x="' + pl + '" y="0" width="' + (W - pl - pr) + '" height="' + (H - pb) + '" fill="transparent"/>';
    s += '</svg>';
    box.innerHTML = s;
    $('lgSim').hidden = !m.simCount;
    trendGeom = { x: x, y: y, n: n, pl: pl, w: W - pl - pr, W: W };
    setReadout(null);
    var hit = $('trendHit');
    var move = function (ev) {
      var r = box.querySelector('svg').getBoundingClientRect();
      var px = (ev.clientX - r.left) * (trendGeom.W / r.width);
      var i = Math.max(0, Math.min(n - 1, Math.round((px - pl) / (trendGeom.w) * (n - 1))));
      setReadout(i);
    };
    hit.addEventListener('pointermove', move);
    hit.addEventListener('pointerdown', move);
    hit.addEventListener('pointerleave', function () { setReadout(null); });
  }
  function setReadout(i) {
    var m = model, el = $('trendReadout'), cur = $('trendCursor');
    if (i === null || !m) {
      if (cur) cur.setAttribute('visibility', 'hidden');
      var best = m.daily.slice().sort(function (a, b) { return b.rev - a.rev; })[0];
      el.innerHTML = '매출이 가장 높았던 날은 <b>' + md(best.date) + '</b> (' + won(best.rev) + ')입니다. 그래프 위를 짚으면 일자별 수치가 나옵니다.';
      return;
    }
    var d = m.daily[i], g = trendGeom;
    cur.setAttribute('visibility', 'visible');
    var line = cur.querySelector('line');
    line.setAttribute('x1', g.x(i)); line.setAttribute('x2', g.x(i));
    var cr = cur.querySelector('[data-c="rev"]'), cs = cur.querySelector('[data-c="spend"]');
    cr.setAttribute('cx', g.x(i)); cr.setAttribute('cy', g.y(d.rev));
    cs.setAttribute('cx', g.x(i)); cs.setAttribute('cy', g.y(d.spend));
    el.innerHTML = '<b>' + ymd(d.date) + '</b> · 매출 <b>' + won(d.rev) + '</b> · 광고비 <b>' + won(d.spend) + '</b> · ROAS <b>' + pct0(d.spend ? d.rev / d.spend : 0) + '</b>' +
      (m.simCount && d.rev !== d.revBase ? ' · 적용 전 매출 ' + won(d.revBase) : '');
  }

  /* ---------- 이상치 · 권장 액션 ---------- */
  function campLabel(c) { return (state.entity === 'all' ? entById[c.entity].name + ' · ' : '') + chById[c.channel].name + ' · ' + c.name; }
  function renderFindings(m) {
    var box = $('findings');
    box.className = 'findings' + (m.findings.length === 2 ? ' n2' : '');
    if (!m.findings.length) { box.innerHTML = '<p class="empty">이 범위에서는 눈에 띄는 이상치가 없습니다.</p>'; return; }
    box.innerHTML = m.findings.map(function (f) {
      var r = f.row, on = !!state.sims[f.id] && !!f.target, tag, sev, title, body;
      if (f.type === 'cpa') {
        sev = 'high'; tag = 'CPA 급등';
        title = 'CPA가 전기보다 ' + pct0(r.cpaChg) + ' 올랐습니다';
        body = '전환 한 건에 드는 비용이 ' + num(r.prev.cpa) + '원에서 ' + num(r.base.cpa) + '원이 됐습니다. 같은 예산으로 얻는 전환이 줄고 있습니다.';
      } else if (f.type === 'spend') {
        sev = 'mid'; tag = '집행 대비 효율 하락';
        title = '광고비는 ' + pct0(r.spendChg) + ' 늘고 ROAS는 내려갔습니다';
        body = '집행액이 늘어난 만큼 매출이 따라오지 못했습니다. ROAS ' + pct0(r.prev.roas) + ' → ' + pct0(r.base.roas) + '.';
      } else {
        sev = 'mid'; tag = '저효율';
        title = 'ROAS ' + pct0(r.base.roas) + '로 범위 안에서 가장 낮습니다';
        body = '선택 범위 평균 ROAS ' + pct0(f.avgRoas) + '에 못 미칩니다. 광고비 ' + won(r.base.spend) + '에 매출 ' + won(r.base.rev) + '입니다.';
      }
      var action = f.target
        ? '<b>권장</b> 이 캠페인 예산의 30%(' + won(f.moved) + ')를 ROAS가 가장 높은 ‘' + esc(campLabel(f.target)) + '’(' + pct0(f.tRoas) + ')로 옮깁니다. 예상 매출 변화 <b>' + wonSigned(f.revDelta) + '</b>.'
        : '옮길 대상 캠페인이 없습니다.';
      return '<article class="finding' + (on ? ' is-on' : '') + '" data-finding="' + f.id + '">' +
        '<span class="f-tag sev-' + sev + '">' + tag + '</span>' +
        '<h3>' + title + '</h3>' +
        '<p class="f-where">' + esc(campLabel(f.camp)) + '</p>' +
        '<p class="f-body">' + body + '</p>' +
        '<p class="f-action">' + action + '</p>' +
        '<div class="f-foot">' +
          '<button type="button" class="switch" role="switch" aria-checked="' + on + '" data-sim="' + f.id + '" data-fk="sim-' + f.id + '"' + (f.target ? '' : ' disabled') + '>' +
            '<span class="track"><span class="thumb"></span></span><span>예산 조정 시뮬레이션</span></button>' +
          '<p class="f-result">' + (on ? '시뮬레이션 적용 중 · 위 지표와 표에 반영됐습니다' : '켜면 지표·차트·표가 조정 후 수치로 바뀝니다') + '</p>' +
        '</div></article>';
    }).join('');
  }

  /* ---------- 캠페인 표 ---------- */
  var COLS = [
    { key: 'name',    label: '캠페인',   text: true },
    { key: 'entity',  label: '법인',     text: true, allOnly: true },
    { key: 'channel', label: '채널',     text: true },
    { key: 'spend',   label: '광고비(원)' },
    { key: 'rev',     label: '매출(원)' },
    { key: 'roas',    label: 'ROAS' },
    { key: 'conv',    label: '전환수' },
    { key: 'cpa',     label: 'CPA(원)' },
    { key: 'cpaChg',  label: 'CPA 증감' }
  ];
  function rowVal(r, key) {
    switch (key) {
      case 'name': return r.c.name;
      case 'entity': return entById[r.c.entity].name;
      case 'channel': return chById[r.c.channel].name;
      case 'cpaChg': return r.curCpaChg;
      default: return r.cur[key];
    }
  }
  function visibleRows(m) {
    var col = COLS.filter(function (c) { return c.key === state.sortKey; })[0];
    var dir = state.sortDir === 'asc' ? 1 : -1;
    return m.rows.filter(function (r) { return state.channel === 'all' || r.c.channel === state.channel; })
      .sort(function (a, b) {
        var va = rowVal(a, col.key), vb = rowVal(b, col.key);
        var d = col.text ? String(va).localeCompare(String(vb), 'ko') : va - vb;
        return d ? d * dir : a.c.id.localeCompare(b.c.id);
      });
  }
  function renderTable(m) {
    var tbl = $('campTable'), all = state.entity === 'all';
    var cols = COLS.filter(function (c) { return all || !c.allOnly; });
    tbl.tHead.innerHTML = '<tr>' + cols.map(function (c) {
      var sorted = state.sortKey === c.key;
      return '<th scope="col"' + (c.text ? ' class="l"' : '') + ' aria-sort="' + (sorted ? (state.sortDir === 'asc' ? 'ascending' : 'descending') : 'none') + '">' +
        '<button type="button" class="sort" data-sort="' + c.key + '" data-fk="sort-' + c.key + '">' + c.label +
        '<span class="arr" aria-hidden="true">' + (sorted ? (state.sortDir === 'asc' ? '▲' : '▼') : '▼') + '</span></button></th>';
    }).join('') + '</tr>';

    var rows = visibleRows(m);
    tbl.tBodies[0].innerHTML = rows.map(function (r) {
      var ch = chById[r.c.channel], chg = r.curCpaChg;
      var marks = (r.flag ? '<span class="mark mark-flag">이상치</span>' : '') + (r.changed ? '<span class="mark mark-sim">시뮬레이션</span>' : '');
      var was = function (cur, base, f) { return r.changed && cur !== base ? '<span class="was">적용 전 ' + f(base) + '</span>' : ''; };
      return '<tr data-camp="' + r.c.id + '"' + (r.changed ? ' class="is-sim"' : '') + '>' +
        '<td class="l"><span class="c-name">' + esc(r.c.name) + '</span>' + marks + '</td>' +
        (all ? '<td class="l">' + esc(entById[r.c.entity].name) + '</td>' : '') +
        '<td class="l"><span class="ch"><i class="dot" style="background:' + ch.color + '"></i>' + ch.name + '</span></td>' +
        '<td data-col="spend">' + num(r.cur.spend) + was(r.cur.spend, r.base.spend, num) + '</td>' +
        '<td data-col="rev">' + num(r.cur.rev) + was(r.cur.rev, r.base.rev, num) + '</td>' +
        '<td data-col="roas">' + pct0(r.cur.roas) + '</td>' +
        '<td data-col="conv">' + num(r.cur.conv) + '</td>' +
        '<td data-col="cpa">' + num(r.cur.cpa) + '</td>' +
        '<td data-col="cpaChg" class="' + (chg > 0.005 ? 'neg' : chg < -0.005 ? 'pos' : '') + '">' + (chg > 0 ? '+' : chg < 0 ? '−' : '') + pct1(chg) + '</td>' +
        '</tr>';
    }).join('') || '<tr><td class="l" colspan="' + cols.length + '">이 채널에 해당하는 캠페인이 없습니다.</td></tr>';

    var t = addMetrics(rows.map(function (r) { return r.cur; }));
    tbl.tFoot.innerHTML = rows.length ? '<tr><td class="l" colspan="' + (all ? 3 : 2) + '">합계 · ' + rows.length + '개 캠페인</td>' +
      '<td>' + num(t.spend) + '</td><td>' + num(t.rev) + '</td><td>' + pct0(t.roas) + '</td><td>' + num(t.conv) + '</td><td>' + num(t.cpa) + '</td><td></td></tr>' : '';
    $('tableNote').textContent = m.entityName + ' · ' + ymd(m.curRange[0]) + ' – ' + ymd(m.curRange[1]) +
      (state.channel === 'all' ? '' : ' · ' + chById[state.channel].name + '만 표시') + ' · 머리글을 누르면 정렬됩니다';
  }

  /* ---------- 자금 현황 ---------- */
  function renderCash(m) {
    var tbl = $('cashTable'), all = state.entity === 'all';
    tbl.tHead.innerHTML = '<tr><th scope="col" class="l plain">법인</th><th scope="col" class="plain">입금</th><th scope="col" class="plain">출금</th>' +
      '<th scope="col" class="plain">광고비 집행</th><th scope="col" class="plain">순현금흐름</th><th scope="col" class="plain">잔액</th></tr>';
    var cell = function (v, base, signed) {
      var txt = signed ? wonSigned(v) : won(v);
      return txt + (m.simCount && v !== base ? '<span class="was">적용 전 ' + (signed ? wonSigned(base) : won(base)) + '</span>' : '');
    };
    tbl.tBodies[0].innerHTML = m.cash.map(function (x) {
      var cls = all ? '' : (x.inScope ? 'is-sel' : 'is-dim');
      var balBase = x.bal - (x.cur.net - x.base.net);
      return '<tr data-cash="' + x.e.id + '"' + (cls ? ' class="' + cls + '"' : '') + '>' +
        '<td class="l"><span class="c-name">' + x.e.name + '</span><span class="c-sub">' + x.e.kind + '</span></td>' +
        '<td data-raw="' + x.cur.inn + '">' + cell(x.cur.inn, x.base.inn) + '</td>' +
        '<td data-raw="' + x.cur.out + '">' + cell(x.cur.out, x.base.out) + '</td>' +
        '<td data-raw="' + x.cur.ad + '">' + cell(x.cur.ad, x.base.ad) + '</td>' +
        '<td data-raw="' + x.cur.net + '" class="' + (x.cur.net < 0 ? 'neg' : '') + '">' + cell(x.cur.net, x.base.net, true) + '</td>' +
        '<td data-raw="' + x.bal + '">' + cell(x.bal, balBase) + '</td></tr>';
    }).join('');
    var c = m.cashCur;
    tbl.tFoot.innerHTML = '<tr data-cash="sum"><td class="l">' + (all ? '4개 법인 합계' : esc(m.entityName) + ' (선택)') + '</td>' +
      '<td data-raw="' + c.inn + '">' + won(c.inn) + '</td><td data-raw="' + c.out + '">' + won(c.out) + '</td><td data-raw="' + c.ad + '">' + won(c.ad) + '</td>' +
      '<td data-raw="' + c.net + '" class="' + (c.net < 0 ? 'neg' : '') + '">' + wonSigned(c.net) + '</td><td data-raw="' + m.balance + '">' + won(m.balance) + '</td></tr>';
    var negs = m.cash.filter(function (x) { return x.inScope && x.cur.net < 0; });
    $('cashNote').textContent = '최근 ' + m.periodLabel + ' 기준. 출금에는 광고비 집행액과 원가·운영비가 포함되고, 잔액은 ' + ymd(m.curRange[1]) + ' 마감 기준입니다.' +
      (negs.length ? ' ' + negs.map(function (x) { return x.e.name; }).join(', ') + '의 출금이 입금보다 많습니다.' : '');
  }

  /* ---------- 보고서 요약 · CSV ---------- */
  function reportHtml(m) {
    var t = m.tot, p = m.totPrev, c = m.cashCur;
    var byRoas = m.channels.slice().sort(function (a, b) { return b.cur.roas - a.cur.roas; });
    var byRev = m.channels.slice().sort(function (a, b) { return b.cur.rev - a.cur.rev; });
    var top = byRoas[0], lowCh = byRoas[byRoas.length - 1], big = byRev[0];
    var dRoas = Math.round(t.roas * 100) - Math.round(p.roas * 100), dCpa = p.cpa ? t.cpa / p.cpa - 1 : 0, dRev = p.rev ? t.rev / p.rev - 1 : 0;
    var worst = m.findings[0], wr = worst && worst.row;
    var h = '';
    h += '<h3>성과 개요</h3><p>' + esc(m.entityName) + ' 기준으로 최근 ' + m.periodLabel + ' 동안 광고비 ' + won(t.spend) + '을 집행해 매출 ' + won(t.rev) +
      '을 거뒀습니다. 매출은 전기보다 ' + pct1(dRev) + ' ' + (dRev >= 0 ? '늘었고' : '줄었고') + ', ROAS는 ' + pct0(t.roas) + '로 ' +
      (dRoas === 0 ? '전기와 같습니다' : '전기 대비 ' + Math.abs(dRoas) + '%p ' + (dRoas > 0 ? '올랐습니다' : '내려갔습니다')) + '. 전환 ' + num(t.conv) + '건, 전환당 비용(CPA)은 ' + num(t.cpa) + '원으로 ' +
      pct1(dCpa) + ' ' + (dCpa > 0 ? '높아졌습니다' : '낮아졌습니다') + '.</p>';
    h += '<h3>채널</h3><p>ROAS는 ' + josa(top.ch.name, '이', '가') + ' ' + pct0(top.cur.roas) + '로 가장 높고, ' + josa(lowCh.ch.name, '이', '가') + ' ' + pct0(lowCh.cur.roas) + '로 가장 낮습니다. 매출 규모는 ' +
      josa(big.ch.name, '이', '가') + ' ' + won(big.cur.rev) + '(전체의 ' + pct0(t.rev ? big.cur.rev / t.rev : 0) + ')으로 가장 큽니다.</p>';
    if (wr) {
      var why = worst.type === 'cpa' ? 'CPA가 ' + num(wr.prev.cpa) + '원에서 ' + num(wr.base.cpa) + '원으로 ' + pct0(wr.cpaChg) + ' 올랐습니다'
        : worst.type === 'spend' ? '광고비가 ' + pct0(wr.spendChg) + ' 늘었지만 ROAS는 ' + pct0(wr.prev.roas) + '에서 ' + pct0(wr.base.roas) + '로 내려갔습니다'
        : 'ROAS가 ' + pct0(wr.base.roas) + '로 범위 안에서 가장 낮습니다';
      h += '<h3>점검이 필요한 캠페인</h3><p>‘' + esc(campLabel(worst.camp)) + '’의 ' + why + '.' +
        (worst.target ? ' 예산의 30%를 ROAS가 가장 높은 ‘' + esc(campLabel(worst.target)) + '’ 캠페인으로 옮기면 매출이 ' + wonSigned(worst.revDelta) + ' 달라질 것으로 계산됩니다.' : '') + '</p>';
    }
    h += '<h3>자금</h3><p>같은 기간 입금 ' + won(c.inn) + ', 출금 ' + won(c.out) + '(광고비 ' + won(c.ad) + ' 포함)으로 순현금흐름은 ' + wonSigned(c.net) + '입니다. ' +
      ymd(m.curRange[1]) + ' 마감 잔액은 ' + won(m.balance) + '입니다.';
    var negs = m.cash.filter(function (x) { return x.inScope && x.cur.net < 0; });
    if (negs.length) h += ' ' + josa(negs.map(function (x) { return x.e.name; }).join(', '), '은', '는') + ' 출금이 입금을 웃돌아 집행 속도를 살펴볼 필요가 있습니다.';
    h += '</p>';
    if (m.simCount) h += '<p class="sim-line">예산 조정 시뮬레이션 ' + m.simCount + '건을 적용한 수치입니다. 적용 전보다 매출 ' + wonSigned(t.rev - m.totBase.rev) + ', ROAS ' + pct0(m.totBase.roas) + ' → ' + pct0(t.roas) + '.</p>';
    return h;
  }
  function csvText(m) {
    var head = ['캠페인', '법인', '채널', '광고비(원)', '매출(원)', 'ROAS(%)', '전환수', 'CPA(원)', 'CPA 증감(%)'];
    var q = function (v) { v = String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    var lines = [head.map(q).join(',')];
    visibleRows(m).forEach(function (r) {
      lines.push([r.c.name, entById[r.c.entity].name, chById[r.c.channel].name, r.cur.spend, r.cur.rev,
        (r.cur.roas * 100).toFixed(1), r.cur.conv, Math.round(r.cur.cpa), (r.curCpaChg * 100).toFixed(1)].map(q).join(','));
    });
    return '﻿' + lines.join('\r\n') + '\r\n';
  }
  function downloadCsv() {
    var m = model, rows = visibleRows(m).length;
    var blob = new Blob([csvText(m)], { type: 'text/csv;charset=utf-8' });
    var url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url;
    a.download = 'adpulse-campaigns-' + state.entity + '-' + state.period + 'd' + (state.channel === 'all' ? '' : '-' + state.channel) + (m.simCount ? '-sim' : '') + '.csv';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
    $('mStatus').textContent = '캠페인 ' + rows + '행을 CSV로 내려받았습니다.';
  }

  var lastFocus = null;
  function openModal() {
    var m = model;
    lastFocus = document.activeElement;
    $('mSub').textContent = m.entityName + ' · ' + ymd(m.curRange[0]) + ' – ' + ymd(m.curRange[1]) + ' (' + m.periodLabel + ')';
    $('mBody').innerHTML = reportHtml(m);
    $('mStatus').textContent = '';
    $('modal').hidden = false;
    document.body.classList.add('modal-open');
    $('modalCard').focus();
  }
  function closeModal() {
    if ($('modal').hidden) return;
    $('modal').hidden = true;
    document.body.classList.remove('modal-open');
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  /* ---------- 전체 갱신 ---------- */
  function render() {
    model = compute();
    keepFocus(function () {
      renderKpis(model);
      renderChannelChart(model);
      renderTrend(model);
      renderFindings(model);
      renderTable(model);
      renderCash(model);
    });
  }

  /* ---------- 조작 ---------- */
  function buildControls() {
    $('segEntity').innerHTML = [{ id: 'all', name: '전체 통합' }].concat(ENTITIES).map(function (e) {
      return '<button type="button" data-entity="' + e.id + '" aria-pressed="' + (e.id === state.entity) + '"' + (e.kind ? ' title="' + e.kind + '"' : '') + '>' + e.name + '</button>';
    }).join('');
    $('segPeriod').innerHTML = PERIODS.map(function (p) {
      return '<button type="button" data-period="' + p.n + '" aria-pressed="' + (p.n === state.period) + '">' + p.label + '</button>';
    }).join('');
    $('chips').innerHTML = '<button type="button" class="chip" data-channel="all" aria-pressed="true">전체</button>' + CHANNELS.map(function (c) {
      return '<button type="button" class="chip" data-channel="' + c.id + '" aria-pressed="false"><i class="dot" style="background:' + c.color + '"></i>' + c.name + '</button>';
    }).join('');
  }
  function press(container, attr, value) {
    Array.prototype.forEach.call(container.querySelectorAll('button'), function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute(attr) === String(value)));
    });
  }

  function bind() {
    $('segEntity').addEventListener('click', function (ev) {
      var b = ev.target.closest('button[data-entity]'); if (!b) return;
      state.entity = b.getAttribute('data-entity'); state.sims = {};
      press($('segEntity'), 'data-entity', state.entity); render();
    });
    $('segPeriod').addEventListener('click', function (ev) {
      var b = ev.target.closest('button[data-period]'); if (!b) return;
      state.period = +b.getAttribute('data-period'); state.sims = {};
      press($('segPeriod'), 'data-period', state.period); render();
    });
    $('chips').addEventListener('click', function (ev) {
      var b = ev.target.closest('button[data-channel]'); if (!b) return;
      state.channel = b.getAttribute('data-channel');
      press($('chips'), 'data-channel', state.channel);
      renderTable(model);
    });
    $('campTable').addEventListener('click', function (ev) {
      var b = ev.target.closest('button[data-sort]'); if (!b) return;
      var key = b.getAttribute('data-sort'), col = COLS.filter(function (c) { return c.key === key; })[0];
      if (state.sortKey === key) state.sortDir = state.sortDir === 'asc' ? 'desc' : 'asc';
      else { state.sortKey = key; state.sortDir = col.text ? 'asc' : 'desc'; }
      keepFocus(function () { renderTable(model); });
    });
    $('findings').addEventListener('click', function (ev) {
      var b = ev.target.closest('button[data-sim]'); if (!b || b.disabled) return;
      var id = b.getAttribute('data-sim');
      if (state.sims[id]) delete state.sims[id]; else state.sims[id] = true;
      render();
    });
    $('slabFoot').addEventListener('click', function (ev) {
      if (!ev.target.closest('#btnSimOff')) return;
      state.sims = {}; render();
    });

    $('btnReport').addEventListener('click', openModal);
    $('btnClose').addEventListener('click', closeModal);
    $('btnClose2').addEventListener('click', closeModal);
    $('btnCsv').addEventListener('click', downloadCsv);
    $('modal').addEventListener('mousedown', function (ev) { if (ev.target === $('modal')) closeModal(); });
    document.addEventListener('keydown', function (ev) {
      if ($('modal').hidden) return;
      if (ev.key === 'Escape') { ev.preventDefault(); closeModal(); return; }
      if (ev.key !== 'Tab') return;
      var f = $('modalCard').querySelectorAll('button:not([disabled])');
      var first = f[0], last = f[f.length - 1], a = document.activeElement;
      if (ev.shiftKey && (a === first || a === $('modalCard'))) { ev.preventDefault(); last.focus(); }
      else if (!ev.shiftKey && a === last) { ev.preventDefault(); first.focus(); }
    });

    // 화면 폭이 바뀌면 차트만 다시 그린다
    var lastW = window.innerWidth, timer = null;
    window.addEventListener('resize', function () {
      if (window.innerWidth === lastW) return;
      lastW = window.innerWidth;
      clearTimeout(timer);
      timer = setTimeout(function () { renderChannelChart(model); renderTrend(model); }, 80);
    });

    // 왼쪽 메뉴 현재 위치 표시
    if ('IntersectionObserver' in window) {
      var links = document.querySelectorAll('[data-spy]');
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          Array.prototype.forEach.call(links, function (a) { a.classList.toggle('is-active', a.getAttribute('data-spy') === en.target.id); });
        });
      }, { rootMargin: '-20% 0px -65% 0px' });
      Array.prototype.forEach.call(links, function (a) { var t = $(a.getAttribute('data-spy')); if (t) io.observe(t); });
      links[0].classList.add('is-active');
    }
  }

  buildControls();
  buildKpis();
  bind();
  render();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { renderChannelChart(model); renderTrend(model); });
})();
