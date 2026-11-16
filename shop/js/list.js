/* 목록: 종류 칩, 조건 칩, 찾기, 정렬 */
(function () {
  var KK = window.KK;
  var grid = document.getElementById("list-grid");
  if (!grid) return;
  var state = { cat: "all", flags: {}, sort: "pick", q: "" };
  var TEXT = {
    all: ["전체 상품", "칸칸문구에서 만들고 고른 문구 전부입니다. 노트는 종류가 달라도 3권부터 10% 할인됩니다."],
    note: ["노트", "내지는 모두 파주의 같은 인쇄소에서 찍습니다. 종류가 달라도 3권부터는 10% 할인됩니다."],
    planner: ["플래너", "2027년 위클리는 11월 30일까지 예약 판매합니다. 날짜 없는 먼슬리는 언제 시작해도 첫 장부터 쓸 수 있습니다."],
    pen: ["필기구", "칸칸의 종이에 직접 써 보고 번짐과 비침을 확인한 연필과 펜만 모았습니다."],
    desk: ["책상 소품", "메모지, 가위, 연필깎이처럼 손이 자주 가는 것들입니다. 전부 5천원 아래라 함께 담기 좋습니다."]
  };
  var qs = new URLSearchParams(window.location.search);
  if (TEXT[qs.get("cat")]) state.cat = qs.get("cat");
  if (qs.get("flag")) qs.get("flag").split(",").forEach(function (k) { state.flags[k] = true; });
  var sortEl = document.getElementById("sort");
  var findEl = document.getElementById("find");
  if (qs.get("sort") && sortEl.querySelector('[value="' + qs.get("sort") + '"]')) { state.sort = qs.get("sort"); sortEl.value = state.sort; }
  if (qs.get("find")) findEl.focus();

  document.querySelectorAll("#cat-chips .chip").forEach(function (b) {
    var c = b.getAttribute("data-cat");
    b.querySelector("small").textContent = KK.products.filter(function (p) { return c === "all" || p.cat === c; }).length;
  });

  var PROMO = '<li class="promo-cell"><div class="promo-text"><b>노트 3권부터<br>10% 묶음 할인</b><p>종류와 내지가 달라도 노트라면 장바구니에서 자동으로 적용됩니다.</p><button class="chip" type="button" data-go-cat="note">노트만 보기</button></div><img src="img/p/band-note-blue.jpg" alt="하늘색 바탕 위의 잉크 파랑 밴드 노트" width="900" height="900" loading="lazy"></li>';

  var PRE = '<li class="promo-cell is-pre"><div class="promo-text"><b>2027 위클리 예약은<br>11월 30일까지</b><p>예약한 순서대로 12월 7일부터 보냅니다. 예약 기간에는 15% 할인됩니다.</p><a class="chip" href="product.html?id=planner-2027">위클리 예약하기</a></div></li>';

  function pass(p) {
    if (state.cat !== "all" && p.cat !== state.cat) return false;
    if (state.flags.sale && !p.was) return false;
    if (state.flags.new && p.tags.indexOf("new") < 0) return false;
    if (state.flags.under && p.price >= 10000) return false;
    if (state.flags.stock && p.out) return false;
    if (state.q) {
      var hay = (p.name + " " + p.spec + " " + KK.CATS[p.cat]).replace(/\s/g, "").toLowerCase();
      if (!state.q.split(/\s+/).every(function (w) { return hay.indexOf(w) >= 0; })) return false;
    }
    return true;
  }
  var SORTS = {
    new: function (a, b) { return b.date - a.date; },
    low: function (a, b) { return a.price - b.price; },
    high: function (a, b) { return b.price - a.price; },
    review: function (a, b) { return b.reviews - a.reviews; }
  };

  function esc(t) { return t.replace(/&/g, "&amp;").replace(/</g, "&lt;"); }

  function paint() {
    var items = KK.products.filter(pass);
    if (SORTS[state.sort]) items = items.slice().sort(SORTS[state.sort]);
    var html = items.map(function (p) { return KK.cellHTML(p, "h2"); });
    var anyFlag = Object.keys(state.flags).some(function (k) { return state.flags[k]; });
    var plain = state.cat === "all" && state.sort === "pick" && !anyFlag && !state.q;
    if (plain && html.length >= 6) html.splice(6, 0, PROMO);
    if (state.cat === "planner" && state.sort === "pick" && !anyFlag && !state.q) html.push(PRE);
    if (!items.length) {
      var head = state.q ? "‘" + esc(findEl.value.trim()) + "’에 맞는 문구가 없습니다" : "조건에 맞는 문구가 없습니다";
      var tip = state.q ? "노트, 연필처럼 짧은 말로 다시 찾아보세요." : "조건을 하나씩 풀어 보세요. 품절 상품은 12월 첫 주에 다시 들어옵니다.";
      html = ['<li class="empty"><b>' + head + "</b><p>" + tip + '</p><button class="btn btn-line btn-sm" type="button" data-reset>조건 모두 풀기</button></li>'];
    }
    grid.innerHTML = html.join("");
    document.getElementById("list-n").textContent = items.length;
    document.getElementById("list-title").textContent = TEXT[state.cat][0];
    document.getElementById("list-desc").textContent = TEXT[state.cat][1];
    document.getElementById("crumb-now").textContent = TEXT[state.cat][0];
    document.title = TEXT[state.cat][0] + " | 칸칸문구";
    document.querySelectorAll("#cat-chips .chip").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-cat") === state.cat)); });
    document.querySelectorAll("#flag-chips .chip").forEach(function (b) { b.setAttribute("aria-pressed", String(!!state.flags[b.getAttribute("data-flag")])); });
    document.querySelectorAll(".nav a").forEach(function (a) {
      var href = a.getAttribute("href");
      var on = state.cat === "all" ? href === "list.html" : href === "list.html?cat=" + state.cat;
      if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
  }

  document.getElementById("cat-chips").addEventListener("click", function (e) {
    var b = e.target.closest("[data-cat]");
    if (!b) return;
    state.cat = b.getAttribute("data-cat");
    paint();
  });
  document.getElementById("flag-chips").addEventListener("click", function (e) {
    var b = e.target.closest("[data-flag]");
    if (!b) return;
    var k = b.getAttribute("data-flag");
    state.flags[k] = !state.flags[k];
    paint();
  });
  sortEl.addEventListener("change", function (e) { state.sort = e.target.value; paint(); });
  findEl.addEventListener("input", function () { state.q = findEl.value.trim().toLowerCase(); paint(); });
  document.getElementById("find-form").addEventListener("submit", function (e) { e.preventDefault(); });
  grid.addEventListener("click", function (e) {
    var go = e.target.closest("[data-go-cat]");
    if (go) { state.cat = go.getAttribute("data-go-cat"); paint(); window.scrollTo({ top: 0 }); return; }
    if (e.target.closest("[data-reset]")) { state.flags = {}; state.q = ""; findEl.value = ""; paint(); }
  });
  paint();
})();
