/* 장바구니: 수량 변경, 선택, 합계와 무료배송 자, 주문서, 주문 완료 */
(function () {
  var KK = window.KK;
  var linesEl = document.getElementById("lines");
  if (!linesEl) return;
  var $ = function (id) { return document.getElementById(id); };
  var picked = {};
  var gift = false;
  var step = 1;
  var last = { total: 0, count: 0, pre: false };
  var key = function (x) { return x.id + "|" + x.opt; };
  KK.getCart().forEach(function (x) { picked[key(x)] = true; });

  var X = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13"/></svg>';

  function lineHTML(x) {
    var p = KK.byId(x.id);
    var k = key(x);
    return '<li class="line" data-key="' + k + '">' +
      '<label class="check"><input type="checkbox" data-pick' + (picked[k] ? " checked" : "") + '><span class="sr">' + p.name + " 선택</span></label>" +
      '<a class="line-photo" href="' + KK.url(p) + '" tabindex="-1" aria-hidden="true"><img src="img/p/' + p.id + '.jpg" alt="" width="900" height="900"></a>' +
      '<div><a class="line-name" href="' + KK.url(p) + '">' + p.name + '</a><p class="line-opt">' + x.opt + '</p><p class="line-unit">' + KK.won(p.price) + (p.was ? '<del><span class="sr">정가 </span>' + KK.won(p.was) + "</del>" : "") + "</p></div>" +
      '<div class="stepper" role="group" aria-label="' + p.name + ' 수량">' +
        '<button type="button" data-q="-1" aria-label="수량 줄이기"' + (x.qty <= 1 ? " disabled" : "") + ">−</button>" +
        "<output>" + x.qty + "</output>" +
        '<button type="button" data-q="1" aria-label="수량 늘리기"' + (x.qty >= 99 ? " disabled" : "") + ">+</button></div>" +
      '<p class="line-total">' + KK.won(p.price * x.qty) + "</p>" +
      '<button class="line-x" type="button" data-remove aria-label="' + p.name + ' 빼기">' + X + "</button>" +
    "</li>";
  }

  function paintLines() {
    var cart = KK.getCart();
    $("cart-bar").hidden = !cart.length;
    if (!cart.length) {
      linesEl.innerHTML = '<li class="cart-empty"><b>장바구니가 비어 있습니다</b><p>노트 한 권부터 담아 보세요. 5만원부터는 배송비가 없습니다.</p><a class="btn btn-solid" href="list.html?cat=note">노트 보러 가기</a></li>';
    } else {
      linesEl.innerHTML = cart.map(lineHTML).join("");
    }
    paintAddon();
    paintSum();
  }

  function paintAddon() {
    var inCart = KK.getCart().map(function (x) { return x.id; });
    var ids = ["memopad", "pencil-2b", "sharpener", "redblue", "scissors", "memo"].filter(function (id) { return inCart.indexOf(id) < 0; }).slice(0, 3);
    $("addon").innerHTML = ids.map(function (id) {
      var p = KK.byId(id);
      return '<li class="addon-item"><a href="' + KK.url(p) + '" tabindex="-1" aria-hidden="true"><img src="img/p/' + p.id + '.jpg" alt="" width="900" height="900" loading="lazy"></a><div><a href="' + KK.url(p) + '"><b>' + p.name + "</b></a><span>" + KK.won(p.price) + '</span><button class="btn btn-line" type="button" data-add="' + p.id + '" aria-label="' + p.name + ' 담기">담기</button></div></li>';
    }).join("");
  }

  function chosen() { return KK.getCart().filter(function (x) { return picked[key(x)]; }); }

  function paintSum() {
    var cart = chosen();
    var list = 0, sale = 0, noteQty = 0, noteSum = 0, count = 0, pre = false;
    cart.forEach(function (x) {
      var p = KK.byId(x.id);
      list += (p.was || p.price) * x.qty;
      sale += p.price * x.qty;
      count += x.qty;
      if (p.tags.indexOf("pre") >= 0) pre = true;
      if (p.cat === "note") { noteQty += x.qty; noteSum += p.price * x.qty; }
    });
    var bundle = noteQty >= 3 ? Math.round(noteSum * 0.1 / 10) * 10 : 0;
    var goods = sale - bundle;
    var ship = !count || goods >= KK.FREE_SHIP ? 0 : KK.SHIP_FEE;
    var total = goods + ship + (gift && count ? 1000 : 0);
    var left = KK.FREE_SHIP - goods;
    last = { total: total, count: count, pre: pre };

    $("s-list").textContent = KK.won(list);
    $("s-off").textContent = list - sale ? "−" + KK.won(list - sale) : "0원";
    $("s-bundle").textContent = bundle ? "−" + KK.won(bundle) : (noteQty ? "노트 " + (3 - noteQty) + "권 더 담으면 적용" : "0원");
    $("s-gift-row").hidden = !(gift && count);
    $("s-ship").textContent = ship ? KK.won(ship) : (count ? "무료" : "0원");
    $("s-total").textContent = KK.won(total);
    $("s-point").textContent = count ? "구매 확정 시 " + Math.round(goods * 0.01).toLocaleString("ko-KR") + "원 적립" : "";
    var order = $("order");
    order.disabled = !count;
    order.textContent = !count ? "주문할 상품을 선택해 주세요" : step === 2 ? KK.won(total) + " 결제하기" : "상품 " + count + "개 주문하기";
    $("card-field").hidden = !gift;

    var msg = $("free-msg");
    if (!count) msg.textContent = "상품을 선택하면 무료배송까지 남은 금액을 알려 드립니다.";
    else if (left > 0) msg.innerHTML = "<b>" + KK.won(left) + "</b> 더 담으면 배송비 3,000원이 빠집니다";
    else msg.innerHTML = "<b>무료배송</b> 기준을 채웠습니다. 배송비 없이 보내 드립니다";
    var ratio = Math.max(0, Math.min(1, goods / KK.FREE_SHIP));
    $("measure-fill").style.width = (ratio * 100).toFixed(1) + "%";
    $("measure").setAttribute("aria-valuenow", String(Math.max(0, Math.min(goods, KK.FREE_SHIP))));

    var all = KK.getCart();
    var allOn = all.length && all.every(function (x) { return picked[key(x)]; });
    $("check-all").checked = !!allOn;
    $("check-all-text").textContent = "전체 선택 (" + cart.length + "/" + all.length + ")";
  }

  function find(el) {
    var k = el.closest("[data-key]").getAttribute("data-key");
    return KK.getCart().find(function (x) { return key(x) === k; });
  }

  linesEl.addEventListener("click", function (e) {
    var q = e.target.closest("[data-q]");
    if (q) {
      var x = find(q);
      x.qty = Math.max(1, Math.min(99, x.qty + Number(q.getAttribute("data-q"))));
      KK.saveCart(KK.getCart());
      var li = q.closest(".line");
      li.querySelector("output").textContent = x.qty;
      li.querySelector(".line-total").textContent = KK.won(KK.byId(x.id).price * x.qty);
      li.querySelector('[data-q="-1"]').disabled = x.qty <= 1;
      li.querySelector('[data-q="1"]').disabled = x.qty >= 99;
      paintSum();
      return;
    }
    if (e.target.closest("[data-remove]")) {
      var gone = find(e.target);
      KK.saveCart(KK.getCart().filter(function (y) { return y !== gone; }));
      paintLines();
    }
  });
  linesEl.addEventListener("change", function (e) {
    if (!e.target.matches("[data-pick]")) return;
    picked[key(find(e.target))] = e.target.checked;
    paintSum();
  });
  $("check-all").addEventListener("change", function (e) {
    KK.getCart().forEach(function (x) { picked[key(x)] = e.target.checked; });
    paintLines();
  });
  $("remove-picked").addEventListener("click", function () {
    KK.saveCart(KK.getCart().filter(function (x) { return !picked[key(x)]; }));
    paintLines();
  });
  $("gift").addEventListener("change", function (e) { gift = e.target.checked; paintSum(); });

  /* ── 주문서, 주문 완료 ── */
  function setStep(n) {
    step = n;
    $("step-cart").hidden = n !== 1;
    $("step-form").hidden = n !== 2;
    $("cart").hidden = n === 3;
    $("step-done").hidden = n !== 3;
    $("cart-title").textContent = ["장바구니", "주문서 작성", "주문 완료"][n - 1];
    document.title = $("cart-title").textContent + " | 칸칸문구";
    Array.prototype.forEach.call($("steps").children, function (li, i) {
      if (i === n - 1) li.setAttribute("aria-current", "step"); else li.removeAttribute("aria-current");
    });
    window.scrollTo(0, 0);
  }
  var RULES = [
    ["o-name", "e-name", function (v) { return v.trim().length >= 2; }],
    ["o-tel", "e-tel", function (v) { return v.replace(/\D/g, "").length >= 9; }],
    ["o-addr", "e-addr", function (v) { return v.trim().length >= 6; }]
  ];
  function check(rule) {
    var el = $(rule[0]);
    var ok = rule[2](el.value);
    $(rule[1]).hidden = ok;
    if (ok) el.removeAttribute("aria-invalid"); else el.setAttribute("aria-invalid", "true");
    return ok;
  }
  RULES.forEach(function (r) { $(r[0]).addEventListener("input", function () { if ($(r[0]).hasAttribute("aria-invalid")) check(r); }); });
  $("o-agree").addEventListener("change", function () { if ($("o-agree").checked) $("e-agree").hidden = true; });

  function pay() {
    var bad = RULES.filter(function (r) { return !check(r); });
    var agree = $("o-agree").checked;
    $("e-agree").hidden = agree;
    if (bad.length) { $(bad[0][0]).focus(); return; }
    if (!agree) { $("o-agree").focus(); return; }
    var now = new Date();
    var two = function (n) { return (n < 10 ? "0" : "") + n; };
    var no = "K" + String(now.getFullYear()).slice(2) + two(now.getMonth() + 1) + two(now.getDate()) + "-" + String(1000 + Math.floor(Math.random() * 9000));
    var method = document.querySelector('input[name="pay"]:checked').value;
    var esc = function (t) { return t.replace(/&/g, "&amp;").replace(/</g, "&lt;"); };
    var items = chosen();
    $("step-done").innerHTML =
      '<p class="done-no">주문 번호 ' + no + "</p>" +
      '<h2 id="done-title">주문이 접수되었습니다</h2>' +
      '<p class="done-lead">' + esc($("o-name").value.trim()) + " 님, 고맙습니다. " + (last.pre ? "예약 상품이 함께 있어 12월 7일에 한꺼번에 보냅니다." : "평일 오후 2시 전 주문은 오늘, 그 뒤 주문은 다음 평일에 보냅니다.") + "</p>" +
      "<dl>" +
        "<div><dt>주문 상품</dt><dd>" + items.map(function (x) { var p = KK.byId(x.id); return p.name + " " + x.qty + (p.unit || "개"); }).join(", ") + (gift ? ", 선물 포장" : "") + "</dd></div>" +
        "<div><dt>받는 곳</dt><dd>" + esc($("o-addr").value.trim()) + "</dd></div>" +
        "<div><dt>결제</dt><dd>" + method + ", " + KK.won(last.total) + "</dd></div>" +
      "</dl>" +
      '<a class="btn btn-solid" href="list.html">계속 둘러보기</a>';
    KK.saveCart(KK.getCart().filter(function (x) { return !picked[key(x)]; }));
    setStep(3);
    $("step-done").focus();
  }

  $("order").addEventListener("click", function () {
    if (step === 2) { pay(); return; }
    $("order-items").innerHTML = chosen().map(function (x) {
      var p = KK.byId(x.id);
      return '<li><img src="img/p/' + p.id + '.jpg" alt="" width="900" height="900"><p><b>' + p.name + "</b><span>" + x.opt + ", 수량 " + x.qty + "</span></p><strong>" + KK.won(p.price * x.qty) + "</strong></li>";
    }).join("");
    setStep(2);
    paintSum();
    $("o-name").focus();
  });
  $("back-cart").addEventListener("click", function () { setStep(1); paintSum(); });
  $("step-form").addEventListener("submit", function (e) { e.preventDefault(); pay(); });

  document.addEventListener("kk:cart", function () {
    KK.getCart().forEach(function (x) { if (picked[key(x)] === undefined) picked[key(x)] = true; });
    paintLines();
  });
  paintLines();
})();
