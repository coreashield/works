(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ----- 전체 메뉴 ----- */
  var gnb = $('#gnb');
  if (gnb) {
    var nav = $('.gnb-nav', gnb), mega = $('#mega'), timer;
    var open = function () { clearTimeout(timer); gnb.classList.add('open'); };
    var close = function () { timer = setTimeout(function () { gnb.classList.remove('open'); }, 120); };
    [nav, mega].forEach(function (el) {
      el.addEventListener('mouseenter', open);
      el.addEventListener('mouseleave', close);
      el.addEventListener('focusin', open);
      el.addEventListener('focusout', close);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { gnb.classList.remove('open'); closeMobile(); }
    });
    mega.addEventListener('click', function (e) { if (e.target.closest('a')) gnb.classList.remove('open'); });

    var burger = $('.burger', gnb), mnav = $('#mnav');
    var closeMobile = function () {
      mnav.classList.remove('open');
      burger.setAttribute('aria-expanded', 'false');
      $('.vh', burger).textContent = '메뉴 열기';
    };
    burger.addEventListener('click', function () {
      var on = mnav.classList.toggle('open');
      burger.setAttribute('aria-expanded', String(on));
      $('.vh', burger).textContent = on ? '메뉴 닫기' : '메뉴 열기';
    });
    mnav.addEventListener('click', function (e) { if (e.target.closest('a')) closeMobile(); });
  }

  /* ----- 구역 탭: 현재 위치 표시 ----- */
  var tabs = $$('.tabs a');
  if (tabs.length && 'IntersectionObserver' in window) {
    var map = {};
    tabs.forEach(function (a) { map[a.getAttribute('href').slice(1)] = a; });
    var setOn = function (id) {
      tabs.forEach(function (a) { a.classList.remove('on'); a.removeAttribute('aria-current'); });
      if (map[id]) { map[id].classList.add('on'); map[id].setAttribute('aria-current', 'true'); }
    };
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) setOn(e.target.id); });
    }, { rootMargin: '-35% 0px -60% 0px' });
    Object.keys(map).forEach(function (id) { var s = document.getElementById(id); if (s) io.observe(s); });
  }

  /* ----- 제품 목록 필터 ----- */
  var ptbl = $('#ptbl');
  if (ptbl) {
    var rows = $$('tbody tr', ptbl), filt = $('#filt'), famBtns = $$('.famtab');
    var total = rows.length, fam = 'all';
    var names = {};
    famBtns.forEach(function (b) { names[b.dataset.f] = b.querySelector('span').firstChild.textContent; });
    var apply = function () {
      var mats = $$('input[name=m]:checked', filt).map(function (i) { return i.value; });
      var sup = ($('input[name=s]:checked', filt) || {}).value || 'all';
      var q = $('#q').value.trim().toLowerCase();
      var n = 0;
      rows.forEach(function (r) {
        var ok = (fam === 'all' || r.dataset.f === fam) &&
          (sup === 'all' || r.dataset.s === sup) &&
          (!mats.length || mats.some(function (m) { return r.dataset.m.split(' ').indexOf(m) > -1; })) &&
          (!q || r.dataset.q.indexOf(q) > -1);
        r.hidden = !ok;
        r.classList.toggle('hide', !ok);
        if (ok) n++;
      });
      $('#res-n').textContent = n;
      $('#res-h').textContent = names[fam] || '전체 제품';
      $('#empty').classList.toggle('show', n === 0);
      ptbl.style.display = n === 0 ? 'none' : '';
    };
    var setFam = function (f) {
      fam = names[f] ? f : 'all';
      famBtns.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.f === fam)); });
      apply();
    };
    famBtns.forEach(function (b) { b.addEventListener('click', function () { setFam(b.dataset.f); }); });
    filt.addEventListener('input', apply);
    filt.addEventListener('change', apply);
    filt.addEventListener('submit', function (e) { e.preventDefault(); });
    filt.addEventListener('reset', function () { setTimeout(function () { setFam('all'); }, 0); });
    var tg = $('.filt-toggle', filt);
    tg.addEventListener('click', function () {
      var on = filt.classList.toggle('open');
      tg.setAttribute('aria-expanded', String(on));
    });
    var m = /[?&]f=([a-z]+)/.exec(location.search);
    setFam(m ? m[1] : 'all');
  }

  /* ----- 견적 양식 ----- */
  var form = $('#inq-form');
  if (form) {
    var fileInput = $('#f-file'), list = $('#files'), drop = $('#drop'), picked = [];
    var fmt = function (b) { return b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB'; };
    var render = function () {
      list.innerHTML = '';
      picked.forEach(function (f, i) {
        var li = document.createElement('li');
        var a = document.createElement('span'); a.className = 'fn'; a.textContent = f.name;
        var s = document.createElement('span'); s.className = 'fs'; s.textContent = fmt(f.size);
        var b = document.createElement('button'); b.type = 'button'; b.textContent = '삭제';
        b.setAttribute('aria-label', f.name + ' 삭제');
        b.addEventListener('click', function () { picked.splice(i, 1); render(); });
        li.appendChild(a); li.appendChild(s); li.appendChild(b); list.appendChild(li);
      });
    };
    var add = function (files) {
      Array.prototype.forEach.call(files, function (f) {
        if (picked.length < 5 && f.size <= 20 * 1048576) picked.push(f);
      });
      render();
    };
    fileInput.addEventListener('change', function () { add(fileInput.files); fileInput.value = ''; });
    ['dragenter', 'dragover'].forEach(function (ev) {
      drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add('over'); });
    });
    ['dragleave', 'drop'].forEach(function (ev) {
      drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.remove('over'); });
    });
    drop.addEventListener('drop', function (e) { if (e.dataTransfer) add(e.dataTransfer.files); });

    /* 자료 요청, 상담, 실사는 부품 칸을 비워도 보낼 수 있다 */
    var reqAll = $$('[required]', form);
    var partReq = [$('#f-kind'), $('#f-name'), $('#f-qty')];
    var DOCS = {
      cat: 'HA 시리즈 유압 어댑터 종합 카탈로그 2026', torque: 'G 나사, UN/UNF 나사 체결 토크 기준표',
      finish: '재질별 표면처리 선택 가이드', check: '가공 견적용 도면 작성 체크리스트', iso4401: 'ISO 4401 매니폴드 설치면 치수 요약',
      'mj-dwg': 'HA-MJ 치수 도면 (PDF)', 'mj-2d': 'HA-MJ 2D CAD 데이터 (DXF)', 'mj-3d': 'HA-MJ 3D 모델 (STEP)'
    };
    var isOpt = function () { return form.elements.type.value === '자료·상담·실사'; };
    var syncType = function () {
      var opt = isOpt();
      form.classList.toggle('opt-part', opt);
      partReq.forEach(function (el) {
        el.required = !opt;
        if (opt) { el.closest('.fld').classList.remove('bad'); el.removeAttribute('aria-invalid'); }
      });
      $('#send').textContent = opt ? '요청 보내기' : '견적 요청 보내기';
    };
    $$('input[name=type]', form).forEach(function (r) { r.addEventListener('change', syncType); });

    var part = /[?&]part=([A-Za-z0-9-]+)/.exec(location.search);
    if (part) {
      $('#f-name').value = part[1];
      var std = /^HA-/.test(part[1]);
      var pre = { HA: '유압 어댑터·피팅', MB: '매니폴드 블록', SP: '샤프트·핀', HC: '하우징·커버', PL: '플레이트·베이스', CX: '5축 주문 가공품' }[part[1].slice(0, 2)];
      if (pre) $('#f-kind').value = pre;
      if (std) form.elements.type.value = '표준품 견적';
    }
    if (/[?&]type=visit/.test(location.search)) {
      form.elements.type.value = '자료·상담·실사';
      $('#f-memo').value = '공장 실사 요청: 희망 일정과 방문 인원을 적어 주세요.';
    }
    var doc = /[?&]doc=([a-z0-9-]+)/.exec(location.search);
    if (doc && DOCS[doc[1]]) {
      form.elements.type.value = '자료·상담·실사';
      $('#f-memo').value = '자료 요청: ' + DOCS[doc[1]];
    }
    syncType();

    var check = function (el) {
      var fld = el.closest('.fld');
      var bad = el.type === 'checkbox' ? !el.checked : !el.value.trim() || (el.type === 'number' && !(Number(el.value) > 0));
      if (fld) fld.classList.toggle('bad', bad);
      el.setAttribute('aria-invalid', String(bad));
      return !bad;
    };
    reqAll.forEach(function (el) {
      el.addEventListener('blur', function () { if (el.required && (el.value || el.type === 'checkbox')) check(el); });
      el.addEventListener('input', function () { if (el.closest('.fld.bad')) check(el); });
      el.addEventListener('change', function () { if (el.closest('.fld.bad')) check(el); });
    });
    var done = $('#done');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var first = null;
      $$('[required]', form).forEach(function (el) { if (!check(el) && !first) first = el; });
      if (first) {
        first.focus({ preventScroll: true });
        window.scrollTo(0, Math.max(0, first.closest('.fld').getBoundingClientRect().top + window.pageYOffset - 170));
        return;
      }
      var opt = isOpt(), nm = $('#f-name').value.trim(), qty = Number($('#f-qty').value);
      var memo = $('#f-memo').value.trim().split('\n')[0];
      $('#done-h').textContent = opt ? '요청을 접수했습니다' : '견적 요청을 접수했습니다';
      $('#done-type').textContent = form.elements.type.value;
      $('#done-part-l').textContent = nm ? '부품' : '요청 내용';
      $('#done-part').textContent = nm ? nm + (qty > 0 ? ', ' + qty.toLocaleString('ko-KR') + ' EA' : '') : (memo ? (memo.length > 60 ? memo.slice(0, 60) + '…' : memo) : '담당자가 연락드려 확인합니다');
      $('#done-files').textContent = picked.length ? picked.length + '개' : '없음';
      form.hidden = true;
      done.classList.add('show');
      done.focus();
      window.scrollTo(0, Math.max(0, done.getBoundingClientRect().top + window.pageYOffset - 150));
    });
    $('#again').addEventListener('click', function () {
      form.reset(); picked = []; render();
      $$('.bad', form).forEach(function (f) { f.classList.remove('bad'); });
      $$('[aria-invalid]', form).forEach(function (f) { f.removeAttribute('aria-invalid'); });
      done.classList.remove('show'); form.hidden = false; syncType();
      $('#f-kind').focus();
    });
  }
})();
