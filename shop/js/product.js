/* 상세: 주소의 ?id= 로 상품을 고르고, 사진 전환, 옵션, 수량, 담기를 처리한다 */
(function () {
  var KK = window.KK;
  var stage = document.getElementById("stage-img");
  if (!stage) return;
  var $ = function (id) { return document.getElementById(id); };
  var P = KK.byId(new URLSearchParams(window.location.search).get("id")) || KK.byId("band-note");
  var isNote = P.cat === "note";
  var unit = P.unit || "개";
  var gallery = P.gallery || [[P.id, P.spec, P.alt]];
  var pick = { color: P.colors ? P.colors[0][0] : "", ruling: P.rulings ? "7mm 유선" : "", qty: 1 };

  /* ── 머리말, 현재 위치 ── */
  document.title = P.name + " | 칸칸문구";
  var meta = document.querySelector('meta[name="description"]');
  if (meta) meta.setAttribute("content", P.lead);
  $("crumb").innerHTML = '<li><a href="index.html">홈</a></li><li><a href="list.html?cat=' + P.cat + '">' + KK.CATS[P.cat] + '</a></li><li aria-current="page">' + P.name + "</li>";
  document.querySelectorAll(".nav a").forEach(function (a) {
    if (a.getAttribute("href") === "list.html?cat=" + P.cat) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
  });

  /* ── 사진 ── */
  var thumbsEl = $("thumbs");
  thumbsEl.innerHTML = gallery.map(function (g, i) {
    return '<button class="thumb" type="button"' + (i ? "" : ' aria-current="true"') + '><img src="img/p/' + g[0] + '.jpg" alt="사진 ' + (i + 1) + ", " + g[1] + '" width="900" height="900"></button>';
  }).join("");
  thumbsEl.hidden = gallery.length < 2;
  var thumbs = Array.prototype.slice.call(thumbsEl.children);
  function show(i, quiet) {
    var g = gallery[i];
    thumbs.forEach(function (x, k) { if (k === i) x.setAttribute("aria-current", "true"); else x.removeAttribute("aria-current"); });
    stage.src = "img/p/" + g[0] + ".jpg";
    stage.alt = g[2];
    $("stage-cap").textContent = g[1];
    if (quiet) return;
    stage.classList.remove("is-swap");
    void stage.offsetWidth;
    stage.classList.add("is-swap");
  }
  thumbs.forEach(function (t, i) { t.addEventListener("click", function () { show(i); }); });
  show(0, true);
  if (P.out) document.querySelector(".stage").classList.add("is-out");

  /* ── 구매 칸 ── */
  var TAG = { best: ["tab-best", "베스트"], new: ["tab-new", "신상품"], pre: ["tab-pre", "예약 판매"] };
  var off = KK.pct(P);
  var point = Math.round(P.price * 0.01);
  var tabs = P.tags.map(function (t) { return '<span class="tab ' + TAG[t][0] + '">' + TAG[t][1] + "</span>"; }).join("") +
    (isNote ? '<span class="tab">노트 3권부터 10% 할인</span>' : "") + (P.out ? '<span class="tab">품절</span>' : "");
  var opts = "";
  if (P.colors) {
    opts += '<div class="opt"><p class="opt-name" id="opt-color">' + (P.rulings ? "표지 색" : "색상") + ' <span id="color-now">' + pick.color + '</span></p><div class="swatches" role="radiogroup" aria-labelledby="opt-color">' +
      P.colors.map(function (c, i) { return '<button class="swatch" type="button" role="radio" aria-checked="' + (i === 0) + '" data-color="' + c[0] + '"' + (c[2] !== undefined ? ' data-thumb="' + c[2] + '"' : "") + '><i style="background:' + c[1] + '"></i>' + c[0] + "</button>"; }).join("") + "</div></div>";
  }
  if (P.rulings) {
    opts += '<div class="opt"><p class="opt-name" id="opt-ruling">내지 <span id="ruling-now">7mm 유선</span></p><div class="rulings" role="radiogroup" aria-labelledby="opt-ruling">' +
      '<button class="ruling" type="button" role="radio" aria-checked="true" data-ruling="7mm 유선"><span class="ruling-pat pat-line" aria-hidden="true"></span><b>7mm 유선</b><small>한 쪽 27줄</small></button>' +
      '<button class="ruling" type="button" role="radio" aria-checked="false" data-ruling="5mm 모눈"><span class="ruling-pat pat-grid" aria-hidden="true"></span><b>5mm 모눈</b><small>가로 27칸, 세로 39칸</small></button>' +
      '<button class="ruling" type="button" role="radio" aria-checked="false" data-ruling="무지"><span class="ruling-pat" aria-hidden="true"></span><b>무지</b><small>밑받침 종이 1장 포함</small></button></div></div>';
  }
  var shipWhen = P.tags.indexOf("pre") >= 0 ? "<b>12월 7일</b>부터 예약한 순서대로 보냅니다. 다른 상품과 함께 주문하면 그날 한꺼번에 나갑니다."
    : P.out ? "지금은 품절입니다. <b>12월 첫 주</b>에 다시 들어옵니다."
    : "오후 2시 전에 결제하면 <b>오늘 출고</b>, 보통 다음 날 도착합니다.";
  $("buy").innerHTML =
    '<div class="buy-tabs">' + tabs + "</div>" +
    "<h1>" + P.name + "</h1>" +
    '<p class="buy-lead">' + P.lead + "</p>" +
    '<p class="buy-rate">' + KK.cells5(P.rate) + " " + P.rate.toFixed(1) + ' <a href="#reviews">리뷰 ' + P.reviews + "개 보기</a></p>" +
    '<div class="buy-price">' + KK.priceHTML(P) +
      '<p class="buy-save">' + (off ? "11월 30일까지 " + KK.won(P.was - P.price).replace("원", "원 할인, ") : "") + "구매 확정 시 " + point.toLocaleString("ko-KR") + "원 적립</p></div>" +
    opts +
    '<div class="qty-row"><p><span id="pick-now"></span>수량</p><div class="stepper" role="group" aria-label="수량">' +
      '<button type="button" data-step="-1" aria-label="수량 줄이기">−</button><output id="qty" aria-live="polite">1</output><button type="button" data-step="1" aria-label="수량 늘리기">+</button></div></div>' +
    '<p class="sum"><span id="sum-note">상품 금액</span><strong id="sum"></strong></p>' +
    '<div class="buy-cta">' +
      (P.out ? '<button class="btn" type="button" disabled>품절, 12월 첫 주 재입고</button>'
        : '<button class="btn btn-line" type="button" id="add-cart">장바구니에 담기</button><button class="btn btn-solid" type="button" id="buy-now">' + (P.tags.indexOf("pre") >= 0 ? "예약 구매하기" : "바로 구매하기") + "</button>") +
    "</div>" +
    '<dl class="ship">' +
      "<div><dt>배송</dt><dd>" + shipWhen + "</dd></div>" +
      "<div><dt>배송비</dt><dd>3,000원, 5만원 이상 주문하면 무료입니다. 제주와 도서 산간은 3,000원이 더 붙습니다.</dd></div>" +
      "<div><dt>선물 포장</dt><dd>크라프트 상자와 손글씨 카드, 장바구니에서 1,000원에 추가할 수 있습니다.</dd></div>" +
      '<div><dt>교환과 반품</dt><dd>받은 날부터 7일 안에, 비닐을 뜯지 않은 상품에 한해 가능합니다. <button class="text-btn" type="button" data-info="return">자세히</button></dd></div>' +
    "</dl>";
  if (P.out) { document.querySelector(".qty-row").hidden = true; document.querySelector(".sum").hidden = true; document.querySelector(".buy-cta").classList.add("is-one"); document.querySelector(".buybar").hidden = true; document.getElementById("main").classList.remove("has-buybar"); }

  function radios(sel, onPick) {
    var list = Array.prototype.slice.call(document.querySelectorAll(sel));
    list.forEach(function (b, i) {
      b.tabIndex = b.getAttribute("aria-checked") === "true" ? 0 : -1;
      b.addEventListener("click", function () { choose(i); });
      b.addEventListener("keydown", function (e) {
        var d = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
        if (!d) return;
        e.preventDefault();
        var n = (i + d + list.length) % list.length;
        choose(n);
        list[n].focus();
      });
    });
    function choose(i) {
      list.forEach(function (b, k) { b.setAttribute("aria-checked", String(k === i)); b.tabIndex = k === i ? 0 : -1; });
      onPick(list[i]);
    }
  }
  radios(".swatch", function (b) {
    pick.color = b.getAttribute("data-color");
    $("color-now").textContent = pick.color;
    if (b.hasAttribute("data-thumb")) show(Number(b.getAttribute("data-thumb")));
    paint();
  });
  radios(".ruling", function (b) {
    pick.ruling = b.getAttribute("data-ruling");
    $("ruling-now").textContent = pick.ruling;
    paint();
  });

  function optText() {
    if (P.colors && P.rulings) return pick.color + ", " + pick.ruling;
    if (P.colors) return pick.color;
    return P.opt;
  }
  function total() {
    var t = P.price * pick.qty;
    return isNote && pick.qty >= 3 ? Math.round(t * 0.9 / 10) * 10 : t;
  }
  function paint() {
    var bundle = isNote && pick.qty >= 3;
    $("pick-now").textContent = optText();
    $("qty").textContent = pick.qty;
    $("sum").textContent = KK.won(total());
    $("sum-note").textContent = bundle ? "상품 금액, 3권 묶음 10% 할인 적용" : "상품 금액";
    $("bar-sum").textContent = KK.won(total());
    $("bar-note").textContent = optText() + " " + pick.qty + unit;
    document.querySelector('[data-step="-1"]').disabled = pick.qty <= 1;
    document.querySelector('[data-step="1"]').disabled = pick.qty >= 20;
  }
  document.querySelectorAll("[data-step]").forEach(function (b) {
    b.addEventListener("click", function () {
      pick.qty = Math.max(1, Math.min(20, pick.qty + Number(b.getAttribute("data-step"))));
      paint();
    });
  });

  function put() { return KK.addToCart(P.id, optText(), pick.qty); }
  if (!P.out) {
    $("add-cart").addEventListener("click", function () {
      if (put()) KK.toast(P.name + " " + KK.count(P, pick.qty) + " 담았습니다");
    });
    ["buy-now", "bar-buy"].forEach(function (id) {
      $(id).addEventListener("click", function () { put(); window.location.href = "cart.html"; });
    });
  }

  /* ── 상세 설명 ── */
  var isBand = P.id === "band-note";
  $("band-only").hidden = !isBand;
  if (!isBand) {
    var GROUND = { pink: ["drawing-note", "fountain", "highlighter", "pencil-hb", "looseleaf"], yellow: ["planner-2027", "band-pocket", "redblue", "memopad", "pencil-2b"] };
    var ground = GROUND.pink.indexOf(P.id) >= 0 ? "pink" : GROUND.yellow.indexOf(P.id) >= 0 ? "yellow" : "sky";
    $("feat-auto").innerHTML = '<div class="feat is-text"><div class="feat-head is-' + ground + '"><h3>' + P.head.replace("\n", "<br>") + "</h3></div>" +
      '<div class="feat-text"><p>' + P.body + '</p><ul class="feat-fact">' +
      P.facts.map(function (f) { return "<li><b>" + f[0] + "</b>" + f[1] + "</li>"; }).join("") + "</ul></div></div>";
  }
  $("spec-rows").innerHTML = P.specs.map(function (r) { return '<tr><th scope="row">' + r[0] + "</th><td>" + r[1] + "</td></tr>"; }).join("");
  $("anchor").innerHTML = '<li><a href="#detail">상세 설명</a></li>' + (isBand ? '<li><a href="#real">실제 크기 내지</a></li>' : "") +
    '<li><a href="#reviews">리뷰<small>' + P.reviews + '</small></a></li><li><a href="#related">함께 쓰는 문구</a></li>';

  /* ── 리뷰 ── */
  var d = KK.dist(P);
  var LABEL = ["5칸", "4칸", "3칸", "2칸", "1칸"];
  $("reviews").innerHTML =
    '<div class="sec-head"><div><h2 class="sec-title" id="rev-title">리뷰 ' + P.reviews + '개</h2><p class="sec-note">' + (P.revNote || "구매가 확인된 분만 남길 수 있습니다. 최근에 올라온 글부터 보여 드립니다.") + "</p></div></div>" +
    '<div class="rev-top' + (P.words ? "" : " is-plain") + '"><div class="rev-score"><b>' + P.rate.toFixed(1) + "</b>" + KK.cells5(P.rate) + "<p>" + P.reviews + "명 가운데 " + (d[0] + d[1]) + "명이 네 칸 이상</p></div>" +
    '<div class="rev-bars"><ul class="bars" aria-label="점수별 리뷰 수">' + d.map(function (n, i) { return "<li>" + LABEL[i] + '<span style="--w:' + (n / P.reviews * 100).toFixed(1) + '%"></span><em>' + n + "</em></li>"; }).join("") + "</ul>" +
    (P.words ? '<ul class="rev-words" aria-label="리뷰에서 많이 고른 말">' + P.words.map(function (w) { return "<li>" + w[0] + "<b>" + w[1] + "명</b></li>"; }).join("") + "</ul>" : "") + "</div></div>" +
    '<ul class="rev-list">' + P.revs.map(function (r) {
      return '<li><div class="rev-who">' + KK.cells5(r.rate) + "<b>" + r.who + "</b>" + r.opt + " 구매<br>" + r.date + '</div><div class="rev-text"><h4>' + r.title + "</h4><p>" + r.text + '</p><button class="rev-help" type="button" aria-pressed="false" data-help="' + r.help + '">도움이 돼요 <span>' + r.help + "</span></button></div>" +
        (r.photo ? '<img class="rev-photo" src="img/' + r.photo[0] + '.jpg" alt="' + r.photo[1] + '" width="1400" height="933" loading="lazy">' : "") + "</li>";
    }).join("") + "</ul>";
  document.querySelectorAll(".rev-help").forEach(function (b) {
    b.addEventListener("click", function () {
      var on = b.getAttribute("aria-pressed") !== "true";
      b.setAttribute("aria-pressed", String(on));
      b.querySelector("span").textContent = Number(b.getAttribute("data-help")) + (on ? 1 : 0);
    });
  });

  /* ── 함께 쓰는 문구: 정해 둔 짝이 없으면 다른 종류에서 리뷰 많은 순으로 ── */
  var PAIR = { "band-note": ["pencil-hb", "fountain", "memo", "highlighter"], "planner-2027": ["color-pencil", "highlighter", "pencil-hb", "memo"], "band-pocket": ["pencil-hb", "band-note", "memopad", "fountain"], "pencil-2b": ["drawing-note", "pencil-hb", "redblue", "scissors"] };
  var rel = (PAIR[P.id] || KK.products.filter(function (x) { return x.id !== P.id && !x.out && x.cat !== P.cat; }).sort(function (a, b) { return b.reviews - a.reviews; }).slice(0, 4).map(function (x) { return x.id; }));
  $("rel-grid").innerHTML = rel.map(function (id) { return KK.cellHTML(KK.byId(id), "h3"); }).join("");
  $("rel-note").textContent = "이 상품을 산 분들이 같이 담은 순서입니다.";
  paint();
  if (window.location.hash) { var t = document.querySelector(window.location.hash); if (t) t.scrollIntoView(); }
})();
