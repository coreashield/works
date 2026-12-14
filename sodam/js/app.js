(function () {
  'use strict';

  var FREE_SHIP_FROM = 30000;
  var SHIP_FEE = 3000;
  var SUB_RATE = 0.15;
  var MAX_QTY = 20;
  var STORE_KEY = 'sodam-demo-cart-v1';

  var BEANS = {
    yirga: {
      no: 'No. 01',
      name: '에티오피아 예가체프',
      short: '예가체프',
      notes: ['자스민', '베르가못', '레몬 껍질', '복숭아'],
      origin: '에티오피아 게데오 존 예가체프, 콩가 마을',
      variety: '에티오피아 재래종',
      process: '워시드. 과육을 벗겨 물에 발효한 뒤 건조대에서 말림',
      altitude: '1,900~2,200m',
      roast: 1,
      roastText: '라이트',
      acid: 9, body: 4, sweet: 7,
      brew: '핸드드립. 원두 15g에 물 240g, 93℃, 2분 30초',
      desc: '꽃향과 감귤 향이 먼저 올라오고 식을수록 복숭아 같은 단맛이 남습니다. 가볍고 맑은 커피를 좋아하는 분께 맞고, 우유보다는 그대로 마실 때 좋습니다.',
      prices: { 200: 16000, 500: 36000, 1000: 66000 }
    },
    huila: {
      no: 'No. 02',
      name: '콜롬비아 후일라',
      short: '후일라',
      notes: ['붉은 사과', '캐러멜', '오렌지', '밀크 초콜릿'],
      origin: '콜롬비아 후일라 주 피탈리토',
      variety: '카투라, 카스티요',
      process: '워시드. 수확 당일 과육을 벗겨 발효하고 햇볕에 말림',
      altitude: '1,600~1,900m',
      roast: 3,
      roastText: '미디엄',
      acid: 6, body: 6, sweet: 8,
      brew: '핸드드립. 원두 16g에 물 250g, 91℃, 2분 40초',
      desc: '사과 같은 산미와 캐러멜 단맛이 고르게 섞여 매일 마시기 편합니다. 드립으로도 프렌치프레스로도 맛이 잘 나오는, 셋 중 가장 무난한 원두입니다.',
      prices: { 200: 15000, 500: 34000, 1000: 62000 }
    },
    blend: {
      no: 'No. 03',
      name: '소담 하우스 블렌드',
      short: '하우스 블렌드',
      notes: ['다크 초콜릿', '구운 헤이즐넛', '흑설탕'],
      origin: '브라질 세하도 50, 콜롬비아 후일라 30, 에티오피아 시다모 20',
      variety: '옐로 버번, 카투라, 에티오피아 재래종',
      process: '내추럴과 워시드를 섞음. 브라질·에티오피아는 내추럴',
      altitude: '1,000~2,000m',
      roast: 4,
      roastText: '미디엄 다크',
      acid: 3, body: 9, sweet: 7,
      brew: '에스프레소. 원두 18g으로 36g 추출, 93℃, 27~30초',
      desc: '산미를 낮추고 초콜릿과 견과류 쪽 단맛을 키운 블렌드입니다. 에스프레소로 뽑아 우유를 섞어도 맛이 묻히지 않고, 드립으로 진하게 내려도 좋습니다.',
      prices: { 200: 13000, 500: 29000, 1000: 52000 }
    }
  };
  var BEAN_ORDER = ['yirga', 'huila', 'blend'];
  var SIZE_LABEL = { 200: '200g', 500: '500g', 1000: '1kg' };
  var GRIND_LABEL = { whole: '홀빈', drip: '핸드드립 분쇄', espresso: '에스프레소 분쇄', press: '프렌치프레스 분쇄' };
  var PLAN_LABEL = { once: '단품', '2w': '정기구독 2주마다', '4w': '정기구독 4주마다' };

  var state = { bean: 'yirga', plan: 'once', cycle: '2w', size: 200, grind: 'whole', qty: 1 };
  var cart = loadCart();

  function $(id) { return document.getElementById(id); }
  function won(n) { return n.toLocaleString('ko-KR') + '원'; }
  function listPrice(bean, size) { return BEANS[bean].prices[size]; }
  function unitDiscount(bean, size, plan) { return plan === 'once' ? 0 : Math.round(listPrice(bean, size) * SUB_RATE); }
  function unitPrice(bean, size, plan) { return listPrice(bean, size) - unitDiscount(bean, size, plan); }
  function planKey() { return state.plan === 'sub' ? state.cycle : 'once'; }

  function loadCart() {
    try {
      var raw = JSON.parse(localStorage.getItem(STORE_KEY) || '[]');
      if (!Array.isArray(raw)) return [];
      return raw.filter(function (l) {
        return BEANS[l.bean] && SIZE_LABEL[l.size] && GRIND_LABEL[l.grind] && PLAN_LABEL[l.plan] && l.qty > 0;
      });
    } catch (e) { return []; }
  }
  function saveCart() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(cart)); } catch (e) { /* 저장 불가 환경은 무시 */ }
  }

  /* ---------- bean switcher + roast card ---------- */
  var tabs = Array.prototype.slice.call(document.querySelectorAll('#bean-tabs [role="tab"]'));
  var card = $('roast-card');

  function renderBean(animate) {
    var b = BEANS[state.bean];
    tabs.forEach(function (t) {
      var on = t.dataset.bean === state.bean;
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
    });
    card.setAttribute('aria-labelledby', 'tab-' + state.bean);
    $('rc-no').textContent = b.no;
    $('rc-name').textContent = b.name;
    $('rc-notes').textContent = b.notes.join(' · ');
    $('rc-origin').textContent = b.origin;
    $('rc-variety').textContent = b.variety;
    $('rc-process').textContent = b.process;
    $('rc-altitude').textContent = b.altitude;
    $('rc-roast-text').textContent = b.roastText;
    var scale = $('rc-roast-scale');
    scale.setAttribute('aria-label', '로스팅 5단계 중 ' + b.roast + '단계, ' + b.roastText);
    Array.prototype.forEach.call(scale.children, function (seg, i) { seg.classList.toggle('on', i < b.roast); });
    [['acid', b.acid], ['body', b.body], ['sweet', b.sweet]].forEach(function (p) {
      $('bar-' + p[0]).style.width = (p[1] * 10) + '%';
      $('val-' + p[0]).textContent = p[1];
    });
    $('rc-brew').textContent = b.brew;
    $('bean-desc').textContent = b.desc;
    $('buy-bean').textContent = b.name;
    $('buy-sub').textContent = b.notes.join(' · ') + ' · ' + b.roastText + ' 로스트';
    document.querySelectorAll('[data-size-price]').forEach(function (el) {
      el.textContent = won(b.prices[el.dataset.sizePrice]);
    });
    if (animate) {
      card.classList.remove('inking');
      void card.offsetWidth;
      card.classList.add('inking');
    }
    renderPrice();
  }

  tabs.forEach(function (tab, i) {
    tab.addEventListener('click', function () {
      if (state.bean === tab.dataset.bean) return;
      state.bean = tab.dataset.bean;
      renderBean(true);
    });
    tab.addEventListener('keydown', function (e) {
      var next = null;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = tabs[(i + 1) % tabs.length];
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = tabs[(i - 1 + tabs.length) % tabs.length];
      else if (e.key === 'Home') next = tabs[0];
      else if (e.key === 'End') next = tabs[tabs.length - 1];
      if (!next) return;
      e.preventDefault();
      next.focus();
      next.click();
    });
  });

  /* ---------- purchase panel ---------- */
  var form = $('buy');

  function renderPrice() {
    var plan = planKey();
    var list = listPrice(state.bean, state.size);
    var listTotal = list * state.qty;
    var discount = unitDiscount(state.bean, state.size, plan) * state.qty;
    var total = listTotal - discount;

    $('list-calc').textContent = won(list) + ' × ' + state.qty;
    $('list-price').textContent = won(listTotal);
    $('discount-row').hidden = discount === 0;
    $('discount-price').textContent = '−' + won(discount);
    $('total-price').textContent = won(total);
    $('qty').textContent = state.qty;
    $('qty-minus').disabled = state.qty <= 1;
    $('qty-plus').disabled = state.qty >= MAX_QTY;
    $('cycle-field').hidden = state.plan !== 'sub';

    $('buybar-label').textContent = BEANS[state.bean].short + ' · ' + SIZE_LABEL[state.size] + ' · ' +
      (plan === 'once' ? '단품' : (plan === '2w' ? '2주 구독' : '4주 구독')) + ' · ' + state.qty + '개';
    $('buybar-total').textContent = won(total);
  }

  form.addEventListener('change', function (e) {
    var t = e.target;
    if (t.name === 'plan') state.plan = t.value;
    else if (t.name === 'cycle') state.cycle = t.value;
    else if (t.name === 'size') state.size = Number(t.value);
    else if (t.name === 'grind') state.grind = t.value;
    renderPrice();
  });
  $('qty-minus').addEventListener('click', function () {
    if (state.qty > 1) { state.qty -= 1; renderPrice(); }
  });
  $('qty-plus').addEventListener('click', function () {
    if (state.qty < MAX_QTY) { state.qty += 1; renderPrice(); }
  });

  function addCurrentToCart(opener) {
    var line = { bean: state.bean, size: state.size, grind: state.grind, plan: planKey(), qty: state.qty };
    var key = lineKey(line);
    var same = cart.filter(function (l) { return lineKey(l) === key; })[0];
    if (same) same.qty = Math.min(MAX_QTY, same.qty + line.qty);
    else cart.push(line);
    saveCart();
    renderCart();
    openDrawer(opener);
  }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    addCurrentToCart($('add-to-cart'));
  });
  $('buybar-add').addEventListener('click', function () { addCurrentToCart($('buybar-add')); });

  /* ---------- cart ---------- */
  function lineKey(l) { return [l.bean, l.size, l.grind, l.plan].join('|'); }
  function lineTotal(l) { return unitPrice(l.bean, l.size, l.plan) * l.qty; }
  function totals() {
    var subtotal = cart.reduce(function (s, l) { return s + lineTotal(l); }, 0);
    var shipping = subtotal === 0 || subtotal >= FREE_SHIP_FROM ? 0 : SHIP_FEE;
    return { subtotal: subtotal, shipping: shipping, total: subtotal + shipping };
  }
  function count() { return cart.reduce(function (s, l) { return s + l.qty; }, 0); }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function renderCart() {
    var t = totals();
    var n = count();
    var badge = $('cart-count');
    badge.textContent = n;
    badge.dataset.empty = n === 0 ? 'true' : 'false';
    $('cart-count-sr').textContent = '담긴 상품 ' + n + '개';

    var list = $('cart-lines');
    list.textContent = '';
    cart.forEach(function (l) {
      var key = lineKey(l);
      var b = BEANS[l.bean];
      var li = el('li');
      li.dataset.key = key;

      var info = el('div');
      info.appendChild(el('p', 'line-name', b.name));
      var meta = SIZE_LABEL[l.size] + ' · ' + GRIND_LABEL[l.grind] + ' · ' + PLAN_LABEL[l.plan];
      info.appendChild(el('p', 'line-meta', meta));
      li.appendChild(info);

      var price = el('p', 'line-price', won(lineTotal(l)));
      var unitText = won(unitPrice(l.bean, l.size, l.plan)) + ' × ' + l.qty + (l.plan === 'once' ? '' : ' · 15% 할인가');
      price.appendChild(el('span', 'line-unit', unitText));
      li.appendChild(price);

      var ctrl = el('div', 'line-ctrl');
      var stepper = el('div', 'stepper');
      stepper.setAttribute('role', 'group');
      stepper.setAttribute('aria-label', b.name + ' 수량');
      var minus = el('button', null, '−');
      minus.type = 'button'; minus.dataset.act = 'dec'; minus.dataset.key = key;
      minus.setAttribute('aria-label', '수량 줄이기');
      var out = el('output', null, String(l.qty));
      var plus = el('button', null, '+');
      plus.type = 'button'; plus.dataset.act = 'inc'; plus.dataset.key = key;
      plus.setAttribute('aria-label', '수량 늘리기');
      plus.disabled = l.qty >= MAX_QTY;
      stepper.appendChild(minus); stepper.appendChild(out); stepper.appendChild(plus);
      ctrl.appendChild(stepper);
      var rm = el('button', 'line-remove', '삭제');
      rm.type = 'button'; rm.dataset.act = 'remove'; rm.dataset.key = key;
      rm.setAttribute('aria-label', b.name + ' ' + meta + ' 삭제');
      ctrl.appendChild(rm);
      li.appendChild(ctrl);
      list.appendChild(li);
    });

    var empty = cart.length === 0;
    $('cart-empty').hidden = !empty;
    $('gauge').hidden = empty;
    $('cart-foot').hidden = empty || !$('order-view').hidden;

    var gauge = $('gauge');
    var free = t.subtotal >= FREE_SHIP_FROM;
    gauge.dataset.free = free ? 'true' : 'false';
    $('gauge-text').textContent = free
      ? '무료배송이 적용됐습니다.'
      : won(FREE_SHIP_FROM - t.subtotal) + ' 더 담으면 무료배송';
    $('gauge-fill').style.width = Math.min(100, Math.round(t.subtotal / FREE_SHIP_FROM * 100)) + '%';
    $('gauge-bar').setAttribute('aria-valuenow', String(Math.min(FREE_SHIP_FROM, t.subtotal)));

    $('cart-subtotal').textContent = won(t.subtotal);
    $('cart-shipping').textContent = t.shipping === 0 ? '무료' : won(t.shipping);
    $('cart-total').textContent = won(t.total);
  }

  $('cart-lines').addEventListener('click', function (e) {
    var btn = e.target.closest('button[data-act]');
    if (!btn) return;
    var key = btn.dataset.key;
    var act = btn.dataset.act;
    var idx = -1;
    cart.forEach(function (l, i) { if (lineKey(l) === key) idx = i; });
    if (idx < 0) return;
    if (act === 'inc') cart[idx].qty = Math.min(MAX_QTY, cart[idx].qty + 1);
    else if (act === 'dec') { cart[idx].qty -= 1; if (cart[idx].qty <= 0) cart.splice(idx, 1); }
    else if (act === 'remove') cart.splice(idx, 1);
    saveCart();
    renderCart();
    var again = null;
    $('cart-lines').querySelectorAll('button[data-act="' + act + '"]').forEach(function (b) {
      if (b.dataset.key === key && !b.disabled) again = b;
    });
    (again || $('cart-title')).focus();
  });

  /* ---------- drawer ---------- */
  var drawer = $('cart');
  var backdrop = $('backdrop');
  var lastFocus = null;

  function showCartView() {
    $('order-view').hidden = true;
    $('cart-view').hidden = false;
    $('cart-title').textContent = '장바구니';
    renderCart();
  }
  function openDrawer(opener) {
    lastFocus = opener || document.activeElement;
    showCartView();
    drawer.removeAttribute('inert');
    drawer.classList.add('open');
    backdrop.classList.add('open');
    document.documentElement.classList.add("locked");
    $('cart-close').focus();
  }
  function closeDrawer() {
    if (!drawer.classList.contains('open')) return;
    drawer.classList.remove('open');
    backdrop.classList.remove('open');
    drawer.setAttribute('inert', '');
    document.documentElement.classList.remove("locked");
    if (lastFocus && document.contains(lastFocus) && lastFocus.offsetParent !== null) lastFocus.focus();
    else $('cart-open').focus();
    lastFocus = null;
  }
  $('cart-open').addEventListener('click', function () { openDrawer($('cart-open')); });
  $('cart-close').addEventListener('click', closeDrawer);
  backdrop.addEventListener('click', closeDrawer);
  $('cart-browse').addEventListener('click', function () {
    closeDrawer();
    $('beans').scrollIntoView();
  });
  $('order-done').addEventListener('click', closeDrawer);

  document.addEventListener('keydown', function (e) {
    if (!drawer.classList.contains('open')) return;
    if (e.key === 'Escape') { e.preventDefault(); closeDrawer(); return; }
    if (e.key !== 'Tab') return;
    var items = Array.prototype.filter.call(
      drawer.querySelectorAll('button, a[href], [tabindex]:not([tabindex="-1"])'),
      function (n) { return !n.disabled && n.offsetParent !== null; }
    );
    if (!items.length) return;
    var first = items[0], last = items[items.length - 1];
    if (!drawer.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
    else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });

  /* ---------- order simulation ---------- */
  function nextRoastDay(from) {
    // 로스팅은 화(2)·금(5). 전날 밤 12시 마감이라 오늘이 로스팅일이면 다음 로스팅일로 넘긴다.
    var d = new Date(from.getFullYear(), from.getMonth(), from.getDate());
    do { d.setDate(d.getDate() + 1); } while (d.getDay() !== 2 && d.getDay() !== 5);
    return d;
  }
  function two(n) { return n < 10 ? '0' + n : String(n); }

  $('checkout').addEventListener('click', function () {
    if (!cart.length) return;
    var now = new Date();
    var t = totals();
    var orderNo = 'SD' + String(now.getFullYear()).slice(2) + two(now.getMonth() + 1) + two(now.getDate()) +
      '-' + String(Math.floor(1000 + Math.random() * 9000));
    var roast = nextRoastDay(now);
    var days = ['일', '월', '화', '수', '목', '금', '토'];

    $('order-no').textContent = orderNo;
    $('order-ship').textContent = (roast.getMonth() + 1) + '월 ' + roast.getDate() + '일 ' + days[roast.getDay()] + '요일';
    var list = $('order-lines');
    list.textContent = '';
    cart.forEach(function (l) {
      var li = el('li');
      li.appendChild(el('span', null, BEANS[l.bean].name + ' ' + SIZE_LABEL[l.size] + ' · ' + GRIND_LABEL[l.grind] +
        ' · ' + PLAN_LABEL[l.plan] + ' × ' + l.qty));
      li.appendChild(el('span', null, won(lineTotal(l))));
      list.appendChild(li);
    });
    $('order-subtotal').textContent = won(t.subtotal);
    $('order-shipping').textContent = t.shipping === 0 ? '무료' : won(t.shipping);
    $('order-total').textContent = won(t.total);

    cart = [];
    saveCart();
    renderCart();
    $('cart-view').hidden = true;
    $('cart-foot').hidden = true;
    $('order-view').hidden = false;
    $('cart-title').textContent = '주문 확인';
    $('order-view').scrollTop = 0;
    $('order-title').focus();
  });

  /* ---------- FAQ accordion ---------- */
  document.querySelectorAll('#faq-list button[aria-controls]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var open = btn.getAttribute('aria-expanded') === 'true';
      btn.setAttribute('aria-expanded', open ? 'false' : 'true');
      $(btn.getAttribute('aria-controls')).hidden = open;
    });
  });

  renderBean(false);
  renderCart();
})();
