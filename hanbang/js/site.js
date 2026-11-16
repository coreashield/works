// 온밤한의원 — 동작: 모바일 메뉴, 탭, 밤 시간 눈금, 오늘 진료 시간, 아코디언, 자가점검, 예약 폼
(function () {
  // 모바일 메뉴 (Esc 로 닫힘)
  var menuBtn = document.querySelector('[data-menu-btn]');
  var drawer = document.querySelector('[data-drawer]');
  if (menuBtn && drawer) {
    var setMenu = function (open) {
      drawer.classList.toggle('is-open', open);
      menuBtn.setAttribute('aria-expanded', String(open));
      menuBtn.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
    };
    menuBtn.addEventListener('click', function () { setMenu(!drawer.classList.contains('is-open')); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && drawer.classList.contains('is-open')) { setMenu(false); menuBtn.focus(); }
    });
  }

  // 탭 (화살표, Home, End 키 지원)
  document.querySelectorAll('[data-tabs]').forEach(function (root) {
    var list = root.querySelector('[role="tablist"]');
    var tabs = Array.prototype.slice.call(list.querySelectorAll('[role="tab"]'));
    function select(tab, focus) {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        var p = document.getElementById(t.getAttribute('aria-controls'));
        if (p) p.hidden = !on;
      });
      if (focus) tab.focus();
      root.dispatchEvent(new CustomEvent('tabchange', { detail: { tab: tab, index: tabs.indexOf(tab) } }));
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { select(t, false); });
      t.addEventListener('keydown', function (e) {
        var to = null;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') to = tabs[(i + 1) % tabs.length];
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') to = tabs[(i - 1 + tabs.length) % tabs.length];
        else if (e.key === 'Home') to = tabs[0];
        else if (e.key === 'End') to = tabs[tabs.length - 1];
        if (to) { e.preventDefault(); select(to, true); }
      });
    });
  });

  // 밤 시간 눈금: 고른 유형의 깨어 있는 시간대(치자색 띠)와 그날 밤의 곡선을 바꿉니다
  var ruler = document.querySelector('[data-ruler]');
  if (ruler) {
    var HOURS = 8; // 눈금은 밤 11시(0)부터 아침 7시(8)까지
    var band = ruler.querySelector('[data-ruler-span]');
    var lines = ruler.querySelectorAll('[data-night-line]');
    ruler.addEventListener('tabchange', function (e) {
      var tab = e.detail.tab;
      var from = parseFloat(tab.dataset.from), to = parseFloat(tab.dataset.to);
      band.style.left = (from / HOURS * 100) + '%';
      band.style.width = ((to - from) / HOURS * 100) + '%';
      lines.forEach(function (l) {
        if (String(e.detail.index) === l.getAttribute('data-night-line')) l.removeAttribute('hidden'); else l.setAttribute('hidden', '');
      });
    });
  }

  // 오늘 진료 시간
  var today = document.querySelector('[data-today]');
  if (today) {
    var d = new Date().getDay();
    var name = ['일', '월', '화', '수', '목', '금', '토'][d];
    today.textContent = d === 0 ? '오늘(일)은 쉽니다. 월요일 오전 10시에 엽니다'
      : d === 6 ? '오늘(토) 오전 10시 ~ 오후 3시' : '오늘(' + name + ') 오전 10시 ~ 오후 8시';
  }

  // 아코디언
  document.querySelectorAll('[data-acc] .acc__btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var open = btn.getAttribute('aria-expanded') === 'true';
      btn.setAttribute('aria-expanded', String(!open));
      document.getElementById(btn.getAttribute('aria-controls')).hidden = open;
    });
  });

  // 자가점검: 고른 개수에 따라 안내 문구 변경
  var check = document.querySelector('[data-check]');
  if (check) {
    var out = check.querySelector('[data-check-out]');
    var count = check.querySelector('[data-check-n]');
    var update = function () {
      var n = check.querySelectorAll('input:checked').length;
      count.textContent = n;
      out.textContent = n === 0 ? '해당하는 문항을 골라 보세요. 고른 내용은 어디에도 저장하지 않습니다.'
        : n <= 2 ? n + '개 해당합니다. 생활 습관을 먼저 살펴볼 단계입니다. 2주 넘게 이어지면 검진을 권합니다.'
        : n <= 4 ? n + '개 해당합니다. 잠의 리듬이 흐트러졌을 수 있습니다. 검진으로 유형을 확인해 보시기를 권합니다.'
        : n + '개 해당합니다. 낮 생활에도 영향을 주고 있을 가능성이 큽니다. 진료를 권합니다.';
    };
    check.querySelectorAll('input[type="checkbox"]').forEach(function (b) { b.addEventListener('change', update); });
    update();
  }

  // 예약 폼: 입력 확인과 접수 안내
  var form = document.querySelector('[data-form]');
  if (form) {
    var done = form.querySelector('[data-form-done]');
    var valid = function (f) {
      var kind = f.getAttribute('data-required');
      var el = f.querySelector('input, select, textarea');
      if (kind === 'check') return el.checked;
      if (kind === 'tel') return /^\d{9,11}$/.test(el.value.replace(/[\s-]/g, ''));
      return el.value.trim() !== '';
    };
    var mark = function (f, ok) {
      var el = f.querySelector('input, select, textarea');
      var err = f.querySelector('.field__error');
      el.classList.toggle('is-error', !ok);
      el.setAttribute('aria-invalid', String(!ok));
      if (ok) el.removeAttribute('aria-describedby'); else el.setAttribute('aria-describedby', err.id);
      err.hidden = ok;
    };
    form.querySelectorAll('[data-required]').forEach(function (f) {
      f.querySelector('input').addEventListener('input', function () { if (!f.querySelector('.field__error').hidden && valid(f)) mark(f, true); });
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var first = null;
      form.querySelectorAll('[data-required]').forEach(function (f) {
        var ok = valid(f);
        mark(f, ok);
        if (!ok && !first) first = f.querySelector('input');
      });
      if (first) { done.hidden = true; first.focus(); return; }
      var name = form.querySelector('#f-name').value.trim();
      var kind = form.querySelector('#f-kind').value, time = form.querySelector('#f-time').value;
      done.textContent = '';
      var strong = document.createElement('strong');
      strong.textContent = name + ' 님의 예약 신청을 받았습니다.';
      done.appendChild(strong);
      done.appendChild(document.createTextNode('진료 종류는 ' + kind + ', 시간대는 ' + time + '입니다. 진료 시간 안에 확인 문자를 드리며, 문자를 받으셔야 예약이 확정됩니다.'));
      done.hidden = false;
      form.querySelectorAll('input, select, textarea').forEach(function (el) { el.disabled = true; });
      form.querySelector('button[type="submit"]').hidden = true;
      done.focus();
    });
  }
})();
