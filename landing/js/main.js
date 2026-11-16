/* 모눈수학학원 겨울방학 특강 랜딩 */
(function () {
  'use strict';

  // 조기등록 마감: 2026년 12월 11일(금) 23:59:59 한국 시간
  var DEADLINE = new Date('2026-12-11T23:59:59+09:00').getTime();
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };

  /* ── OMR 칸 그리기: 접수된 자리는 칠하고 남은 자리는 비운다 ── */
  $$('.omr').forEach(function (el) {
    var cap = +el.getAttribute('data-cap'), left = +el.getAttribute('data-left');
    var html = '';
    for (var i = 0; i < cap; i++) html += '<i' + (i < cap - left ? ' class="is-on"' : '') + '></i>';
    el.innerHTML = html;
    el.setAttribute('role', 'img');
    el.setAttribute('aria-label', '정원 ' + cap + '명 중 ' + (cap - left) + '명 접수');
  });

  /* ── 카운트다운 ── */
  var cdEls = $$('[data-cd]');
  var closed = false;
  function tick() {
    var ms = DEADLINE - Date.now();
    if (ms <= 0) { if (!closed) closeEarly(); return; }
    var s = Math.floor(ms / 1000);
    var d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60), sec = s % 60;
    cdEls.forEach(function (el) {
      var kind = el.getAttribute('data-cd');
      if (kind === 'inline') {
        el.textContent = (d > 0 ? d + '일 ' : '') + pad(h) + ':' + pad(m) + ':' + pad(sec);
      } else if (kind === 'words') {
        el.textContent = d > 0 ? d + '일 ' + h + '시간 남음' : '오늘 마감, ' + pad(h) + ':' + pad(m) + ':' + pad(sec);
      } else if (kind === 'boxes') {
        $('[data-u="d"]', el).textContent = d;
        $('[data-u="h"]', el).textContent = pad(h);
        $('[data-u="m"]', el).textContent = pad(m);
        $('[data-u="s"]', el).textContent = pad(sec);
      }
    });
  }
  // 조기등록이 끝난 뒤: 할인가를 지우고 정가와 최종 접수 마감일로 바꾼다
  function closeEarly() {
    closed = true;
    document.documentElement.classList.add('is-late');
    $$('[data-early]').forEach(function (el) { el.hidden = true; });
    $$('[data-late]').forEach(function (el) { el.hidden = false; });
    $$('[data-late-text]').forEach(function (el) { el.textContent = el.getAttribute('data-late-text'); });
    var lab = $('[data-cd-label]');
    if (lab) lab.textContent = '조기등록은 12월 11일에 마감됐습니다. 남은 자리는 12월 28일 월요일까지 정가로 접수합니다.';
  }
  if (cdEls.length) { tick(); setInterval(tick, 1000); }

  /* ── 커리큘럼 탭 ── */
  var tabs = $$('.tab');
  function selectTab(tab, focus) {
    tabs.forEach(function (t) {
      var on = t === tab;
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
    });
    if (focus) tab.focus();
  }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { selectTab(t); });
    t.addEventListener('keydown', function (e) {
      var k = e.key, n = null;
      if (k === 'ArrowRight') n = tabs[(i + 1) % tabs.length];
      else if (k === 'ArrowLeft') n = tabs[(i - 1 + tabs.length) % tabs.length];
      else if (k === 'Home') n = tabs[0];
      else if (k === 'End') n = tabs[tabs.length - 1];
      if (n) { e.preventDefault(); selectTab(n, true); }
    });
  });

  /* ── 커리큘럼 주차: 휴대폰에서는 한 주씩 펼치고, 넓은 화면에서는 네 주를 다 보여 준다 ── */
  var weekBtns = $$('.week__btn');
  if (weekBtns.length) {
    var wide = window.matchMedia('(min-width:900px)');
    var openWeek = function (week, on) {
      week.classList.toggle('is-open', on);
      if (!wide.matches) $('.week__btn', week).setAttribute('aria-expanded', on ? 'true' : 'false');
    };
    $$('.weeks').forEach(function (list) {
      $$('.week', list).forEach(function (w, i) { w.classList.toggle('is-open', i === 0); });
    });
    var syncWeeks = function () {
      weekBtns.forEach(function (b) {
        if (wide.matches) { b.removeAttribute('aria-expanded'); b.tabIndex = -1; }
        else { b.setAttribute('aria-expanded', b.closest('.week').classList.contains('is-open') ? 'true' : 'false'); b.tabIndex = 0; }
      });
    };
    syncWeeks();
    if (wide.addEventListener) wide.addEventListener('change', syncWeeks); else if (wide.addListener) wide.addListener(syncWeeks);
    weekBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        if (wide.matches) return;
        var week = b.closest('.week'), was = week.classList.contains('is-open');
        $$('.week', week.parentNode).forEach(function (w) { openWeek(w, false); });
        openWeek(week, !was);
      });
    });
  }

  /* ── 시간표: 오전 타임 / 오후 타임 ── */
  var segs = $$('.seg__btn');
  segs.forEach(function (b) {
    b.addEventListener('click', function () {
      var slot = b.getAttribute('data-slot');
      segs.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      $$('.timetable [data-am]').forEach(function (el) { el.textContent = el.getAttribute('data-' + slot); });
      var nm = $('[data-slot-name]'); if (nm) nm.textContent = slot === 'am' ? '오전 타임' : '오후 타임';
    });
  });

  /* ── 신청서 ── */
  var form = $('#applyForm');
  if (form) {
    var clsSel = $('#f-class');
    var allOpts = $$('option[data-grade]', clsSel).map(function (o) { return o.cloneNode(true); });
    var firstOpt = clsSel.options[0];
    var hint = $('#classHint'), hintBase = hint.textContent;

    // 고른 등급과 반이 어긋나거나 마감된 반이면 그 자리에서 알려 준다 (막지는 않는다. 반은 배치 테스트로 정한다)
    var updateHint = function () {
      var cls = clsSel.value, lvEl = $('input[name="level"]:checked', form), lv = lvEl ? +lvEl.value : 0;
      var msg = hintBase, warn = false;
      if (cls === 'g2b') { msg = '정원이 찬 반입니다. 대기로 접수되고, 자리가 나면 대기 접수 순서대로 전화드립니다.'; warn = true; }
      else if (lv >= 6) msg = '6등급 이하는 배치 테스트를 본 뒤 보호자 상담을 먼저 하고 반을 정합니다.';
      else if (cls && cls.charAt(2) === 'b' && lv >= 3) msg = '심화반은 1~2등급 기준입니다. 배치 테스트 결과에 따라 완성반을 권할 수 있습니다.';
      else if (cls && cls.charAt(2) === 'a' && lv >= 1 && lv <= 2) msg = '1~2등급이면 보통 심화반을 권합니다. 배치 테스트 결과를 보고 정합니다.';
      hint.textContent = msg;
      hint.classList.toggle('is-warn', warn);
    };

    var filterClasses = function (grade, keep) {
      var cur = keep || clsSel.value;
      clsSel.innerHTML = '';
      firstOpt.textContent = grade ? '반을 고르세요' : '학년을 먼저 고르세요';
      clsSel.appendChild(firstOpt);
      allOpts.forEach(function (o) {
        if (!grade || o.getAttribute('data-grade') === grade) clsSel.appendChild(o.cloneNode(true));
      });
      clsSel.value = '';
      $$('option', clsSel).forEach(function (o) { if (o.value === cur) clsSel.value = cur; });
      updateHint();
    };

    $$('input[name="grade"]', form).forEach(function (r) {
      r.addEventListener('change', function () { filterClasses(r.value); clearErr('grade'); });
    });
    $$('input[name="level"]', form).forEach(function (r) { r.addEventListener('change', updateHint); });
    clsSel.addEventListener('change', updateHint);

    // 반 목록의 "이 반으로 신청": 학년과 반을 미리 채우고 신청서로 내려간다
    $$('[data-pick]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-pick'), grade = id.slice(0, 2);
        var radio = $('input[name="grade"][value="' + grade + '"]', form);
        radio.checked = true;
        filterClasses(grade, id);
        clearErr('grade'); clearErr('class');
        form.scrollIntoView();
        $('#f-student').focus({ preventScroll: true });
      });
    });

    var fields = [
      { key: 'student', el: function () { return $('#f-student'); }, ok: function () { return $('#f-student').value.trim().length >= 2; }, msg: '학생 이름을 두 글자 이상 적어 주세요.' },
      { key: 'grade', group: 'grade', ok: function () { return !!$('input[name="grade"]:checked', form); }, msg: '현재 학년을 골라 주세요.' },
      { key: 'level', group: 'level', ok: function () { return !!$('input[name="level"]:checked', form); }, msg: '수학 등급을 하나 칠해 주세요. 모르면 ‘모름’을 고르면 됩니다.' },
      { key: 'class', el: function () { return clsSel; }, ok: function () { return !!clsSel.value; }, msg: '희망 반을 골라 주세요.' },
      { key: 'test', group: 'test', ok: function () { return !!$('input[name="test"]:checked', form); }, msg: '배치 테스트 날짜를 골라 주세요.' },
      { key: 'parent', el: function () { return $('#f-parent'); }, ok: function () { return $('#f-parent').value.trim().length >= 2; }, msg: '보호자 성함을 두 글자 이상 적어 주세요.' },
      { key: 'tel', el: function () { return $('#f-tel'); }, ok: function () { var raw = $('#f-tel').value.trim(), v = raw.replace(/[\s-]/g, ''); return /^0[0-9]{8,10}$/.test(v); }, msg: '연락처는 0으로 시작하는 숫자 9~11자리로 적어 주세요.' },
      { key: 'agree', el: function () { return $('#f-agree'); }, ok: function () { return $('#f-agree').checked; }, msg: '개인정보 수집과 이용에 동의해야 접수할 수 있습니다.' }
    ];

    var target = function (f) {
      if (f.group) { var first = $('input[name="' + f.group + '"]', form); return { focus: first, mark: first.closest('.f__body') }; }
      var el = f.el(); return { focus: el, mark: el };
    };
    var setErr = function (f) {
      var p = document.getElementById('e-' + f.key), t = target(f);
      p.textContent = f.msg; p.hidden = false;
      t.mark.setAttribute('aria-invalid', 'true');
    };
    function clearErr(key) {
      var p = document.getElementById('e-' + key); if (!p || p.hidden) return;
      p.hidden = true; p.textContent = '';
      var f = fields.filter(function (x) { return x.key === key; })[0];
      target(f).mark.removeAttribute('aria-invalid');
    }

    fields.forEach(function (f) {
      var evt = f.group ? 'change' : 'input';
      var els = f.group ? $$('input[name="' + f.group + '"]', form) : [f.el()];
      els.forEach(function (el) {
        el.addEventListener(evt, function () { if (f.ok()) clearErr(f.key); });
        if (!f.group) el.addEventListener('change', function () { if (f.ok()) clearErr(f.key); });
      });
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var bad = fields.filter(function (f) { return !f.ok(); });
      fields.forEach(function (f) { if (bad.indexOf(f) < 0) clearErr(f.key); });
      var sum = $('#errsum');
      if (bad.length) {
        bad.forEach(setErr);
        sum.textContent = bad.length === 1 ? '한 칸만 더 확인해 주세요. 빨간 글씨가 있는 칸입니다.' : '확인할 칸이 ' + bad.length + '개 있습니다. 빨간 글씨가 있는 칸을 봐 주세요.';
        sum.hidden = false;
        target(bad[0]).focus.focus();
        return;
      }
      sum.hidden = true;
      // 연락처는 주소에 싣지 않는다. 접수증에 보여 줄 항목만 넘긴다.
      var q = new URLSearchParams({
        student: $('#f-student').value.trim(),
        grade: $('input[name="grade"]:checked', form).value,
        level: $('input[name="level"]:checked', form).value,
        cls: clsSel.value,
        test: $('input[name="test"]:checked', form).value,
        parent: $('#f-parent').value.trim()
      });
      window.location.href = 'done.html?' + q.toString();
    });
  }

  /* ── 아래 고정 띠: 신청서나 바닥글이 보이면 내린다 ── */
  var dock = $('#dock'), applySec = $('#applyForm'), foot = $('.foot');
  if (dock && applySec && 'IntersectionObserver' in window) {
    var seen = { form: false, foot: false };
    var setDock = function () { dock.classList.toggle('is-off', seen.form || seen.foot); };
    new IntersectionObserver(function (en) { seen.form = en[0].isIntersecting; setDock(); }, { rootMargin: '0px 0px -30% 0px' }).observe(applySec);
    if (foot) new IntersectionObserver(function (en) { seen.foot = en[0].isIntersecting; setDock(); }).observe(foot);
  }

  /* ── 완료 화면: 접수증 채우기 ── */
  var slip = $('#slip');
  if (slip) {
    var CLASSES = {
      g1a: ['예비고1 공통수학1 완성반', '오전 타임 09:00 ~ 15:00, 서유진'],
      g1b: ['예비고1 공통수학1 심화반', '오후 타임 15:30 ~ 21:30, 서유진'],
      g2a: ['예비고2 대수 완성반', '오전 타임 09:00 ~ 15:00, 권도현'],
      g2b: ['예비고2 대수 심화반 (대기)', '오후 타임 15:30 ~ 21:30, 권도현'],
      g3a: ['예비고3 미적분Ⅰ 완성반', '오후 타임 15:30 ~ 21:30, 문태호'],
      g3b: ['예비고3 미적분Ⅰ 심화반', '오전 타임 09:00 ~ 15:00, 문태호']
    };
    var GRADES = { g1: '중3 (예비 고1)', g2: '고1 (예비 고2)', g3: '고2 (예비 고3)' };
    var p = new URLSearchParams(window.location.search);
    var set = function (k, v) { var el = $('[data-slip="' + k + '"]'); if (el && v) el.textContent = v; };
    var c = CLASSES[p.get('cls')];
    if (c) {
      set('student', p.get('student'));
      set('parent', p.get('parent'));
      set('grade', GRADES[p.get('grade')]);
      var lv = p.get('level');
      set('level', lv ? (lv === '모름' ? '배치 테스트로 확인' : '모의고사 ' + lv + '등급') : '');
      set('cls', c[0]); set('clsmeta', c[1]);
      var t = p.get('test') === '12.26' ? '12.26' : '12.19';
      $$('[data-slip="test"]').forEach(function (el) { el.textContent = t; });
      if (p.get('cls') === 'g2b') {
        var w = $('[data-slip="wait"]'); if (w) w.hidden = false;
        set('seat', '이 반은 정원이 차서 대기로 접수했습니다.');
      }
    }
    var now = new Date();
    set('stamp', now.getFullYear() + '.' + pad(now.getMonth() + 1) + '.' + pad(now.getDate()));
    if (now.getTime() > DEADLINE) {
      set('price', '880,000원 (정가)');
      set('pricenote', '12.12 이후 접수분, 반 확정 후 5일 안에 납부');
    }
    var pr = $('#printBtn'); if (pr) pr.addEventListener('click', function () { window.print(); });
  }
})();
