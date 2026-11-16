(function () {
  'use strict';

  /* index: the photograph follows the table row under the pointer or focus */
  var idx = document.getElementById('idx');
  if (idx) {
    var img = document.getElementById('idx-img');
    var name = document.getElementById('idx-name');
    var meta = document.getElementById('idx-meta');
    var year = '';
    var rows = idx.tBodies[0].rows;
    Array.prototype.forEach.call(rows, function (tr) {
      var y = tr.cells[0].textContent.trim();
      if (y) { year = y; }
      tr.dataset.year = year;
      var show = function () {
        if (img.getAttribute('src') !== tr.dataset.img) { img.src = tr.dataset.img; }
        name.textContent = tr.cells[1].textContent.trim();
        meta.innerHTML = '';
        [tr.cells[2].textContent, tr.dataset.year].forEach(function (t) {
          var s = document.createElement('span');
          s.textContent = t;
          meta.appendChild(s);
        });
      };
      tr.addEventListener('mouseenter', show);
      tr.addEventListener('focusin', show);
    });
  }

  /* works: filter by type, switch between photographs and list */
  var works = document.getElementById('works');
  if (works) {
    var items = works.children;
    var count = document.getElementById('count');
    var fButtons = document.querySelectorAll('[data-filter]');
    var vButtons = document.querySelectorAll('[data-view]');
    var press = function (group, on) {
      Array.prototype.forEach.call(group, function (b) {
        b.setAttribute('aria-pressed', b === on ? 'true' : 'false');
      });
    };
    Array.prototype.forEach.call(fButtons, function (b) {
      b.addEventListener('click', function () {
        var f = b.dataset.filter;
        var n = 0;
        Array.prototype.forEach.call(items, function (li) {
          var keep = f === 'all' || li.dataset.type === f;
          li.hidden = !keep;
          if (keep) { n += 1; }
        });
        count.textContent = n + '건';
        press(fButtons, b);
      });
    });
    Array.prototype.forEach.call(vButtons, function (b) {
      b.addEventListener('click', function () {
        works.classList.toggle('as-list', b.dataset.view === 'list');
        press(vButtons, b);
      });
    });
  }

  /* about: enquiry form, checked in the page before the confirmation is shown */
  var form = document.getElementById('enquiry-form');
  if (form) {
    var need = [
      ['f-name', 'e-name', '이름을 적어 주세요.'],
      ['f-reply', 'e-reply', '답을 받을 연락처를 적어 주세요.'],
      ['f-msg', 'e-msg', '계획하시는 내용을 한 줄이라도 적어 주세요.']
    ];
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var first = null;
      need.forEach(function (n) {
        var el = document.getElementById(n[0]);
        var er = document.getElementById(n[1]);
        var bad = !el.value.trim();
        er.textContent = bad ? n[2] : '';
        if (bad) { el.setAttribute('aria-invalid', 'true'); } else { el.removeAttribute('aria-invalid'); }
        if (bad && !first) { first = el; }
      });
      if (first) { first.focus(); return; }
      var who = document.getElementById('f-name').value.trim();
      var done = document.createElement('div');
      done.className = 'sent';
      done.setAttribute('role', 'status');
      done.tabIndex = -1;
      var s = document.createElement('strong');
      s.textContent = who + ' 님의 문의를 받았습니다.';
      var p = document.createElement('p');
      p.textContent = '영업일 3일 안에 담당 건축사가 남기신 연락처로 답합니다.';
      done.appendChild(s);
      done.appendChild(p);
      form.replaceChildren(done);
      done.focus();
    });
  }
})();
