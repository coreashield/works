/* 공통: 금액 표기, 장바구니 저장, 상품 칸 그리기, 담기 알림, 안내 창 */
(function () {
  var KK = window.KK;
  var KEY = "kankan-cart-v2";
  var memory = null;
  var SEED = [
    { id: "band-note", opt: "먹색, 7mm 유선", qty: 2 },
    { id: "pencil-hb", opt: "3자루 1묶음", qty: 1 },
    { id: "memo", opt: "분홍 줄", qty: 1 }
  ];

  KK.won = function (n) { return n.toLocaleString("ko-KR") + "원"; };
  KK.pct = function (p) { return p.was ? Math.round((1 - p.price / p.was) * 100) : 0; };
  /* "1권을", "1개를": 세는 말에 맞는 조사 */
  KK.count = function (p, n) { var u = p.unit || "개"; return n + u + (u === "권" || u === "묶음" ? "을" : "를"); };

  KK.getCart = function () {
    if (memory) return memory;
    try {
      var raw = window.localStorage.getItem(KEY);
      memory = raw ? JSON.parse(raw) : SEED.map(function (x) { return Object.assign({}, x); });
    } catch (e) {
      memory = SEED.map(function (x) { return Object.assign({}, x); });
    }
    if (!Array.isArray(memory)) memory = [];
    memory = memory.filter(function (x) { return x && KK.byId(x.id) && x.qty > 0; });
    return memory;
  };
  KK.saveCart = function (cart) {
    memory = cart;
    try { window.localStorage.setItem(KEY, JSON.stringify(cart)); } catch (e) { /* 저장이 막힌 환경에서는 화면에서만 유지 */ }
    KK.paintCount();
  };
  KK.addToCart = function (id, opt, qty) {
    var p = KK.byId(id);
    if (!p || p.out) return false;
    var cart = KK.getCart();
    var o = opt || p.opt;
    var hit = cart.find(function (x) { return x.id === id && x.opt === o; });
    if (hit) hit.qty = Math.min(99, hit.qty + (qty || 1));
    else cart.push({ id: id, opt: o, qty: qty || 1 });
    KK.saveCart(cart);
    return true;
  };
  KK.paintCount = function () {
    var n = KK.getCart().reduce(function (s, x) { return s + x.qty; }, 0);
    document.querySelectorAll("[data-cart-count]").forEach(function (el) { el.textContent = n; el.hidden = !n; });
    document.querySelectorAll("[data-cart-link]").forEach(function (el) { el.setAttribute("aria-label", "장바구니, 담긴 상품 " + n + "개"); });
  };

  var TAGS = { new: ["tab-new", "신상품"], best: ["tab-best", "베스트"], pre: ["tab-pre", "예약 판매"] };
  KK.tabsHTML = function (p) {
    if (!p.tags.length) return "";
    return '<div class="tabs">' + p.tags.map(function (t) { return '<span class="tab ' + TAGS[t][0] + '">' + TAGS[t][1] + "</span>"; }).join("") + "</div>";
  };
  KK.priceHTML = function (p) {
    var off = KK.pct(p);
    return '<p class="price">' +
      (off ? '<span class="off"><span class="sr">할인율 </span>' + off + "%</span>" : "") +
      "<strong>" + KK.won(p.price) + "</strong>" +
      (off ? '<del><span class="sr">정가 </span>' + KK.won(p.was) + "</del>" : "") + "</p>";
  };
  KK.cells5 = function (rate) {
    var s = "";
    for (var i = 0; i < 5; i++) s += '<i style="--f:' + Math.round(Math.max(0, Math.min(1, rate - i)) * 100) + '%"></i>';
    return '<span class="cells5" role="img" aria-label="다섯 칸 중 ' + rate + '칸">' + s + "</span>";
  };
  var BAG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l-1 12H6L5 8z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/><path d="M12 12v4M10 14h4"/></svg>';
  KK.cellHTML = function (p, level) {
    var h = level || "h3";
    var dots = p.colors ? '<span class="dots" aria-label="색상 ' + p.colors.length + '가지">' + p.colors.map(function (c) { return '<i style="background:' + c[1] + '"></i>'; }).join("") + "</span>" : "";
    return '<li class="cell' + (p.out ? " is-out" : "") + '">' +
      '<a class="cell-link" href="' + KK.url(p) + '">' +
        '<div class="cell-photo"><img src="img/p/' + p.id + '.jpg" alt="' + p.alt + '" width="900" height="900" loading="lazy">' + KK.tabsHTML(p) +
        (p.out ? '<span class="cell-out">품절, 12월 첫 주 재입고</span>' : "") + "</div>" +
        '<div class="cell-body"><p class="cell-spec">' + p.spec + "</p><" + h + ' class="cell-name">' + p.name + "</" + h + ">" + KK.priceHTML(p) +
        '<p class="cell-foot"><span class="cell-rate"><span class="sr">평점 </span>' + p.rate.toFixed(1) + "</span><span>리뷰 " + p.reviews + "</span>" + dots + "</p></div>" +
      "</a>" +
      (p.out ? "" : '<button class="cell-add" type="button" data-add="' + p.id + '" aria-label="' + p.name + ' 장바구니에 담기">' + BAG + "</button>") +
    "</li>";
  };

  var toastEl, toastTimer;
  KK.toast = function (msg, link) {
    if (!toastEl) {
      toastEl = document.createElement("div");
      toastEl.className = "toast";
      toastEl.setAttribute("role", "status");
      document.body.appendChild(toastEl);
    }
    toastEl.innerHTML = "<span>" + msg + "</span>" + (link === false ? "" : '<a href="cart.html">장바구니 보기</a>');
    toastEl.classList.toggle("is-plain", link === false);
    toastEl.classList.add("is-on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove("is-on"); }, 2600);
  };

  /* ── 안내 창: 배송, 교환, 매장처럼 따로 쪽을 두지 않는 안내 ── */
  var INFO = {
    ship: ["배송 안내",
      "<dl><div><dt>출고</dt><dd>평일 오후 2시 전에 결제한 주문은 그날 보냅니다. 그 뒤 주문과 주말 주문은 다음 평일에 나갑니다.</dd></div>" +
      "<div><dt>배송비</dt><dd>3,000원입니다. 상품 금액이 5만원을 넘으면 받지 않습니다. 제주와 도서 산간은 3,000원이 더 붙습니다.</dd></div>" +
      "<div><dt>도착</dt><dd>출고한 다음 날 받는 경우가 가장 많고, 지역에 따라 하루 더 걸립니다.</dd></div>" +
      "<div><dt>예약 상품</dt><dd>2027 플래너는 12월 7일부터 예약 순서대로 보냅니다. 다른 상품과 함께 주문하면 그날 한꺼번에 나갑니다.</dd></div></dl>"],
    return: ["교환과 반품",
      "<dl><div><dt>기간</dt><dd>받은 날부터 7일 안에 신청해 주세요.</dd></div>" +
      "<div><dt>가능한 경우</dt><dd>비닐을 뜯지 않은 상품, 그리고 받은 상품에 인쇄나 제본 문제가 있는 경우입니다.</dd></div>" +
      "<div><dt>어려운 경우</dt><dd>내지에 글씨를 쓴 노트, 깎아서 쓴 연필, 잉크를 넣은 만년필은 교환과 반품이 어렵습니다.</dd></div>" +
      "<div><dt>비용</dt><dd>제작 문제라면 칸칸문구가 왕복 배송비를 냅니다. 마음이 바뀐 경우에는 왕복 6,000원을 부담해 주셔야 합니다.</dd></div></dl>"],
    faq: ["자주 묻는 질문",
      "<dl><div><dt>만년필로 써도 정말 안 비치나요?</dt><dd>100g/㎡ 종이를 쓰는 밴드 노트와 플래너는 EF부터 M 촉까지 비치지 않습니다. 80g/㎡인 루스리프 속지와 메모지는 굵은 촉에서 살짝 비칠 수 있습니다.</dd></div>" +
      "<div><dt>노트 묶음 할인은 어떻게 받나요?</dt><dd>종류와 내지가 달라도 노트를 3권 이상 담으면 장바구니에서 노트 금액의 10%가 자동으로 빠집니다.</dd></div>" +
      "<div><dt>선물 포장은 어떻게 되나요?</dt><dd>크라프트 상자에 종이 끈을 묶고 손글씨 카드를 넣습니다. 장바구니에서 1,000원에 추가할 수 있고, 카드에 적을 말은 주문서에 남겨 주세요.</dd></div>" +
      "<div><dt>품절 상품은 언제 들어오나요?</dt><dd>상품 사진 아래에 재입고 시기를 적어 둡니다. 지금 품절인 제도 샤프 세트는 12월 첫 주에 들어옵니다.</dd></div></dl>"],
    store: ["성수 매장 안내",
      "<p>온라인에서 파는 문구를 전부 꺼내 놓았습니다. 내지 견본 책에 가져오신 펜으로 직접 써 보고 고를 수 있습니다.</p>" +
      "<dl><div><dt>여는 날</dt><dd>화요일부터 일요일, 오전 11시부터 오후 8시. 월요일은 쉽니다.</dd></div>" +
      "<div><dt>오는 길</dt><dd>서울 성동구 성수동. 지하철 2호선 성수역 3번 출구에서 걸어서 6분, 인쇄 골목 안쪽 2층입니다.</dd></div>" +
      "<div><dt>매장에서만</dt><dd>표지에 이름을 눌러 찍는 각인을 그 자리에서 해 드립니다. 밴드 노트 한 권에 10분쯤 걸립니다.</dd></div></dl>"],
    paper: ["종이와 제본",
      "<p>칸칸문구의 노트는 종이 한 가지, 제본 한 가지로 시작했습니다. 지금도 새 종이를 들일 때는 만년필, 연필, 형광펜으로 한 권을 다 써 본 뒤에 정합니다.</p>" +
      "<dl><div><dt>종이</dt><dd>밴드 노트와 플래너는 100g/㎡ 미색 모조지입니다. 흔한 노트 종이보다 20g쯤 무겁고, 표면을 한 번 눌러 잉크가 번지지 않게 했습니다.</dd></div>" +
      "<div><dt>칸</dt><dd>유선은 7mm, 모눈은 5mm. 선은 글씨를 쓰면 뒤로 물러나도록 연한 남색으로 찍습니다.</dd></div>" +
      "<div><dt>제본</dt><dd>16쪽씩 접은 종이를 실로 꿰매는 사철 제본입니다. 가운데까지 평평하게 펼쳐지고 낱장이 빠지지 않습니다.</dd></div>" +
      "<div><dt>인쇄소</dt><dd>2019년 첫 노트부터 파주의 같은 인쇄소에서 찍고 있습니다.</dd></div></dl>"]
  };
  var dlg;
  KK.info = function (key, title, html) {
    var it = INFO[key] || [title, html];
    if (!it[0]) return;
    if (!dlg) {
      dlg = document.createElement("dialog");
      dlg.className = "info";
      dlg.setAttribute("aria-labelledby", "info-title");
      dlg.innerHTML = '<div class="info-head"><h2 id="info-title"></h2><button type="button" class="info-x" aria-label="닫기"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13"/></svg></button></div><div class="info-body"></div>';
      document.body.appendChild(dlg);
      dlg.querySelector(".info-x").addEventListener("click", function () { dlg.close(); });
      dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
    }
    dlg.querySelector("h2").textContent = it[0];
    dlg.querySelector(".info-body").innerHTML = it[1];
    if (dlg.open) dlg.close();
    dlg.showModal();
  };

  document.addEventListener("click", function (e) {
    var info = e.target.closest("[data-info]");
    if (info) { e.preventDefault(); KK.info(info.getAttribute("data-info")); return; }
    var btn = e.target.closest("[data-add]");
    if (!btn) return;
    var p = KK.byId(btn.getAttribute("data-add"));
    if (KK.addToCart(p.id)) {
      KK.toast(p.name + " " + KK.count(p, 1) + " 담았습니다", !document.getElementById("lines"));
      document.dispatchEvent(new CustomEvent("kk:cart"));
    }
  });

  document.querySelectorAll("[data-cells]").forEach(function (ul) {
    ul.innerHTML = ul.getAttribute("data-cells").split(",").map(function (id) { return KK.cellHTML(KK.byId(id.trim()), ul.getAttribute("data-h") || "h3"); }).join("");
  });
  /* 리뷰 수처럼 상품 자료에서 나오는 숫자는 한곳에서 센다 */
  document.querySelectorAll("[data-total-reviews]").forEach(function (el) {
    el.textContent = KK.products.reduce(function (s, p) { return s + p.reviews; }, 0).toLocaleString("ko-KR");
  });
  KK.paintCount();
})();
