/* 턱 클라이밍 앱 프로토타입. 서버 없이 file:// 로 열어도 움직인다. 상태는 메모리에만 둔다. */
(function () {
  "use strict";

  /* ------------------------------------------------------------ 데이터 */
  var GRADES = [
    null,
    { n: 1, name: "하양", v: "VB" },
    { n: 2, name: "노랑", v: "V0" },
    { n: 3, name: "주황", v: "V1" },
    { n: 4, name: "초록", v: "V2" },
    { n: 5, name: "파랑", v: "V3" },
    { n: 6, name: "빨강", v: "V4" },
    { n: 7, name: "보라", v: "V5" },
    { n: 8, name: "갈색", v: "V6" },
    { n: 9, name: "검정", v: "V7+" }
  ];
  var ZONES = { A: "A구역 슬랩월", B: "B구역 오버행", C: "C구역 케이브", D: "D구역 볼륨월" };
  var DOW = ["월", "화", "수", "목", "금", "토", "일"];
  var NOW_MIN = 15 * 60 + 20; // 프로토타입 속 "지금": 11월 16일 월요일 15:20
  var SHOE_FEE = 3000;

  var TPL = {
    morning: { title: "아침 몸풀기 볼더링", coach: "하린", kind: "basic", level: "초급", g: [2, 3], min: 50, price: 18000, cap: 10, zone: "A", img: "chalk",
      desc: "출근 전 50분. 어깨와 손가락을 천천히 풀고, 쉬운 문제를 끊지 않고 이어 오르며 몸을 깨웁니다.",
      learn: ["부상 없이 시작하는 10분 워밍업", "노랑, 주황 문제 6개 이어 오르기", "전완이 터지기 전에 쉬는 타이밍"] },
    foot: { title: "풋워크 기본기", coach: "다은", kind: "basic", level: "초급", g: [2, 4], min: 60, price: 25000, cap: 10, zone: "B", img: "reach",
      desc: "팔 힘으로만 오르다 금방 지치는 분을 위한 클래스입니다. 발끝으로 서는 법부터 발 바꾸기까지, 같은 문제를 발만 바꿔 다시 풉니다.",
      learn: ["엄지발가락 끝으로 딛는 인사이드 엣지", "소리 나지 않게 딛는 조용한 발", "발 바꾸기와 플래깅"] },
    slab: { title: "슬랩 밸런스 클리닉", coach: "다은", kind: "tech", level: "테크닉", g: [3, 5], min: 70, price: 28000, cap: 8, zone: "A", img: "slab",
      desc: "기울어진 벽에서는 힘보다 무게중심입니다. 손을 떼고 서 보는 연습으로 시작해 파랑 슬랩 한 문제를 함께 완등합니다.",
      learn: ["홀드 없이 마찰로 서는 스미어링", "골반을 벽에 붙였다 떼는 중심 이동", "작은 홀드를 믿고 일어서기"] },
    intro: { title: "볼더링 입문 원데이", coach: "민재", kind: "basic", level: "입문", g: [1, 2], min: 60, price: 25000, cap: 8, zone: "A", img: "plywood",
      desc: "처음 오신 분을 위한 한 시간입니다. 안전하게 떨어지는 법을 먼저 배우고, 하양과 노랑 문제를 세 개 이상 완등하고 돌아갑니다.",
      learn: ["매트 위에 안전하게 떨어지는 법", "스타트와 탑 테이프 읽는 법", "홀드 색으로 난이도 고르기"] },
    intro4: { title: "빨강 도전 4주반", sub: "2주차, 볼륨 위에서 발 쓰기", coach: "지후", kind: "mid", level: "중급", g: [5, 6], min: 80, price: 30000, cap: 10, zone: "D", img: "panel",
      desc: "매주 월요일 저녁, 같은 사람들과 4주 동안 오릅니다. 2주차는 발입니다. 지난주에 막힌 파랑 문제를 발 위치만 바꿔 다시 풀고, 빨강 한 문제를 구간별로 나눠 봅니다.",
      learn: ["볼륨을 발로 밀어 중심 옮기기", "팔을 펴고 매달려 쉬는 자세", "빨강 한 문제 끝까지 풀기"] },
    over: { title: "오버행 파워", coach: "태오", kind: "mid", level: "중급", g: [5, 7], min: 80, price: 30000, cap: 6, zone: "C", img: "send",
      desc: "천장에 가까운 케이브 벽에서 몸을 벽에 붙여 두는 힘을 기릅니다. 파랑을 안정적으로 푸는 분께 맞습니다.",
      learn: ["발이 떨어지지 않는 코어 텐션", "힐훅과 토훅 걸기", "빨강 문제 구간 나눠 풀기"] },
    dyno: { title: "다이노와 코디네이션", coach: "태오", kind: "tech", level: "테크닉", g: [4, 6], min: 70, price: 28000, cap: 6, zone: "D", img: "dyno",
      desc: "뛰어서 잡는 동작은 타이밍입니다. 낮은 볼륨에서 걸음 수를 맞추는 연습부터 시작해 두 손을 동시에 떼는 다이노까지 갑니다.",
      learn: ["볼륨 위를 뛰어 건너는 스텝", "다리로 밀어 올리는 타이밍", "잡은 뒤 흔들림 받아내기"] },
    solve: { title: "퇴근 후 문제 풀이", coach: "지후", kind: "mid", level: "중급", g: [4, 6], min: 90, price: 20000, cap: 12, zone: "B", img: "volume",
      desc: "이번 주 새로 붙은 B구역 문제를 코치와 함께 풉니다. 막힌 문제를 가져오면 동작을 같이 찾아 드립니다.",
      learn: ["새 세팅 초록, 파랑 문제 풀이", "막힌 구간 동작 찾기", "서로의 풀이 보고 배우기"] },
    kids: { title: "키즈 클라이밍", sub: "8~12세", coach: "하린", kind: "kids", level: "키즈", g: [1, 2], min: 50, price: 22000, cap: 8, zone: "D", img: "color",
      desc: "놀이처럼 오르며 균형과 협응을 기릅니다. 보호자는 매트 밖 라운지에서 지켜볼 수 있습니다.",
      learn: ["색깔 따라 오르기 게임", "안전하게 내려오는 법", "친구와 번갈아 오르는 규칙"] }
  };
  var POS = { panel: "85% 40%", send: "50% 60%", slab: "50% 50%", chalk: "50% 30%", volume: "50% 55%", reach: "40% 55%" };
  var KINDS = [["all", "전체"], ["basic", "입문·초급"], ["mid", "중급"], ["tech", "테크닉"], ["kids", "키즈"]];

  // [시작, 템플릿, 다른 사람이 잡은 자리]
  var SCHED = [
    [["07:00", "morning", 6], ["12:10", "foot", 4], ["18:30", "slab", 6], ["19:30", "intro4", 6], ["20:40", "over", 6]],
    [["07:00", "morning", 3], ["12:10", "slab", 5], ["19:00", "intro", 7], ["20:10", "solve", 9], ["21:00", "dyno", 2]],
    [["07:00", "morning", 5], ["16:30", "kids", 4], ["19:00", "foot", 8], ["20:10", "over", 5]],
    [["12:10", "foot", 2], ["19:00", "intro", 8], ["20:10", "dyno", 4], ["21:00", "solve", 6]],
    [["07:00", "morning", 2], ["19:00", "slab", 3], ["20:10", "solve", 11]],
    [["10:00", "intro", 8], ["11:30", "kids", 6], ["14:00", "intro", 5], ["16:00", "over", 4], ["18:00", "dyno", 6]],
    [["10:00", "intro", 6], ["11:30", "kids", 3], ["14:00", "foot", 7], ["16:00", "slab", 2]]
  ];
  var CLASSES = {};
  SCHED.forEach(function (day, d) {
    day.forEach(function (row) {
      var t = TPL[row[1]];
      var id = d + "-" + row[0].replace(":", "");
      var c = { id: id, d: d, start: row[0], startMin: +row[0].slice(0, 2) * 60 + +row[0].slice(3), others: row[2] };
      Object.keys(t).forEach(function (k) { c[k] = t[k]; });
      CLASSES[id] = c;
    });
  });

  var SET = { zone: "B", date: "11.14", total: 28, by: [0, 3, 4, 5, 5, 4, 3, 2, 1, 1] };
  var BASE_G = [0, 14, 31, 36, 24, 9, 0, 0, 0, 0]; // 11월 9일 이전 누적 완등
  var BASE_WEEKS = [7, 6, 9, 8, 11];
  var WEEK_LABELS = ["10.5", "10.12", "10.19", "10.26", "11.2", "11.9", "이번 주"];
  var WEEK_NAMES = ["10월 5일 주", "10월 12일 주", "10월 19일 주", "10월 26일 주", "11월 2일 주", "지난주", "이번 주"];
  var BASE_MONTH = 11;

  var SEQ = 0;
  function createApp(root, opts) {
  var U = "t" + (SEQ++) + "-", curHash = opts.hash || "";
  root.classList.add("t-app");
  if (opts.framed) root.classList.add("is-framed");
  root.innerHTML = '<div class="t-status" data-el="status" aria-hidden="true"><span>15:20</span><span class="t-status-r"><span class="t-status-sig"><i></i><i></i><i></i><i></i></span><span class="t-status-bat"></span></span></div>' +
    (opts.main ? '<main class="t-view" data-el="view" tabindex="-1"></main>' : '<div class="t-view" data-el="view" tabindex="-1"></div>') + '<div data-el="cta"></div><nav class="t-tabs" data-el="tabs" aria-label="주 메뉴"></nav><div data-el="sheet"></div><div class="t-toast" data-el="toast" role="status" aria-live="polite"></div>';
  if (!opts.main) root.setAttribute("role", "group");

  /* ------------------------------------------------------------ 상태 */
  var S = {
    tickets: 4,
    bookings: [{ id: "0-1930", n: 1, shoes: false, pay: "ticket" }],
    passes: [],
    notif: { book: true, set: true },
    shoe: 245,
    logs: [
      { date: "11.14", dow: "토", zone: "B", g: 5, res: "send", tries: 4 },
      { date: "11.14", dow: "토", zone: "B", g: 6, res: "try", tries: 6 },
      { date: "11.14", dow: "토", zone: "B", g: 4, res: "flash", tries: 1 },
      { date: "11.14", dow: "토", zone: "B", g: 4, res: "send", tries: 2 },
      { date: "11.14", dow: "토", zone: "D", g: 3, res: "flash", tries: 1 },
      { date: "11.12", dow: "목", zone: "C", g: 5, res: "send", tries: 5 },
      { date: "11.12", dow: "목", zone: "A", g: 4, res: "send", tries: 3 },
      { date: "11.12", dow: "목", zone: "A", g: 3, res: "flash", tries: 1 },
      { date: "11.12", dow: "목", zone: "C", g: 6, res: "try", tries: 4 },
      { date: "11.10", dow: "화", zone: "D", g: 4, res: "send", tries: 2 },
      { date: "11.10", dow: "화", zone: "A", g: 5, res: "send", tries: 7 },
      { date: "11.10", dow: "화", zone: "B", g: 3, res: "flash", tries: 1 }
    ]
  };
  var UI = { day: 0, kind: "all", open: false, wk: null, sheet: null, newLog: false };
  var codeLeft = 24, codeStep = 7;

  /* ------------------------------------------------------------ 도우미 */
  function $(k) { return root.querySelector('[data-el="' + k + '"]'); }
  function won(n) { return n.toLocaleString("ko-KR"); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function hold(n, size) { return '<span class="t-hold t-hold--' + n + (size ? " t-hold--" + size : "") + '" aria-hidden="true">' + n + "</span>"; }
  function grade(n, size) { var g = GRADES[n]; return '<span class="t-grade">' + hold(n, size) + "<span>" + g.name + " <b>" + g.v + "</b></span></span>"; }
  function range(g) {
    var h = "";
    for (var i = g[0]; i <= g[1]; i++) h += hold(i, "sm");
    return '<span class="t-range">' + h + '<span class="t-range-label">' + GRADES[g[0]].name + "~" + GRADES[g[1]].name + "</span></span>";
  }
  function dayDate(d) { return 16 + d; }
  function dayLabel(d) { return d === 0 ? "오늘" : d === 1 ? "내일" : "11월 " + dayDate(d) + "일 " + DOW[d] + "요일"; }
  function dayShort(d) { return d === 0 ? "오늘" : d === 1 ? "내일" : dayDate(d) + "일 " + DOW[d]; }
  function booking(id) { for (var i = 0; i < S.bookings.length; i++) if (S.bookings[i].id === id) return S.bookings[i]; return null; }
  function taken(c) { var b = booking(c.id); return c.others + (b ? b.n : 0); }
  function left(c) { return c.cap - taken(c); }
  function ended(c) { return c.d === 0 && c.startMin <= NOW_MIN; }
  function clash(c) {
    return S.bookings.some(function (b) { var o = CLASSES[b.id]; return o.id !== c.id && o.d === c.d && o.startMin < c.startMin + c.min && c.startMin < o.startMin + o.min; });
  }
  function minsUntil(c) { return c.d * 1440 + c.startMin - NOW_MIN; }
  function endTime(c) { var m = c.startMin + c.min; return ("0" + Math.floor(m / 60)).slice(-2) + ":" + ("0" + (m % 60)).slice(-2); }
  function cancelBy(c) { var m = c.startMin - 180; return ("0" + Math.floor(m / 60)).slice(-2) + ":" + ("0" + (m % 60)).slice(-2); }
  function untilText(c) {
    var m = minsUntil(c);
    if (m >= 1440) return Math.floor(m / 1440) + "일 뒤";
    return (m >= 60 ? Math.floor(m / 60) + "시간 " : "") + (m % 60) + "분 뒤";
  }
  function isSent(l) { return l.res !== "try"; }
  function sends(filter) { return S.logs.filter(function (l) { return isSent(l) && (!filter || filter(l)); }).length; }
  function sendsByGrade(g) { return BASE_G[g] + sends(function (l) { return l.g === g; }); }
  function totalSends() { var t = 0; for (var g = 1; g <= 9; g++) t += sendsByGrade(g); return t; }
  function bestGrade() { for (var g = 9; g >= 1; g--) if (sendsByGrade(g) > 0) return g; return 1; }
  function todaySends() { return sends(function (l) { return l.date === "11.16"; }); }
  function weeks() { return BASE_WEEKS.concat([sends(function (l) { return l.date !== "11.16"; }), todaySends()]); }
  function setDone() { return sends(function (l) { return l.zone === SET.zone && l.date >= SET.date; }); }
  function nextBooking() {
    var list = S.bookings.map(function (b) { return CLASSES[b.id]; }).filter(function (c) { return !ended(c); });
    list.sort(function (a, b) { return minsUntil(a) - minsUntil(b); });
    return list[0] || null;
  }

  var ICON = {
    home: '<path d="M4 11.2 12 4l8 7.2V20h-5.4v-5.2H9.4V20H4z"/>',
    cal: '<rect x="4" y="5.5" width="16" height="14.5" rx="3"/><path d="M4 10.5h16M8.5 3.5v4M15.5 3.5v4"/>',
    log: '<path d="M6.2 7.6c2.2-3.8 8.8-4.6 11.6-.8s2.2 9.8-2.8 12-9.8.2-11-3.8.2-5 2.2-7.400z"/><circle cx="12" cy="12.6" r="1.5"/>',
    ticket: '<path d="M3.5 8a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2v1.8a2.2 2.200 0 0 0 0 4.400V16a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2v-1.800a2.200 2.200 0 0 0 0-4.400z"/><path d="M14 6.500v2M14 11v2M14 15.500v2"/>',
    me: '<circle cx="12" cy="8.500" r="3.700"/><path d="M4.800 20c.8-3.600 3.700-5.400 7.200-5.400s6.400 1.800 7.200 5.400"/>',
    back: '<path d="M14.500 5 8 12l6.500 7"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    plus: '<path d="M12 5v14M5 12h14"/>'
  };
  function icon(k) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICON[k] + "</svg>"; }

  /* ------------------------------------------------------------ 화면 */
  function viewHome() {
    var nb = nextBooking(), done = setDone();
    var holds = "";
    for (var g = 1; g <= 9; g++) holds += "<li>" + hold(g) + '<span><span class="t-sr">' + GRADES[g].name + " </span><b>" + SET.by[g] + "</b>개</span></li>";
    var next;
    if (nb) {
      next = '<a class="t-ticket" href="#/class/' + nb.id + '">' +
        '<span class="t-ticket-stub"><span class="t-num">' + nb.start + "</span><span>" + dayShort(nb.d) + "</span></span>" +
        '<span class="t-ticket-body"><strong>' + nb.title + "</strong><span>" + nb.coach + " 코치, " + ZONES[nb.zone] + "</span></span></a>" +
        '<p class="t-ticket-note">시작 ' + untilText(nb) + ". " + (minsUntil(nb) >= 180 ? (nb.d === 0 ? cancelBy(nb) + "까지" : "시작 3시간 전까지") + " 무료로 취소할 수 있어요." : "지금은 취소해도 환불되지 않아요.") + "</p>";
    } else {
      next = '<div class="t-empty"><p>예약한 클래스가 없어요.</p><a class="t-btn t-btn--sm" href="#/classes">이번 주 클래스 보기</a></div>';
    }
    return '<div class="t-screen">' +
      '<header class="t-top"><span class="t-logo"><span class="t-logo-mark">턱</span>성수점</span>' +
      '<span class="t-crowd"><span class="t-crowd-bars" aria-hidden="true"><i></i><i></i><i></i></span>지금 23명, 여유</span></header>' +
      '<h1 class="t-h1">서윤 님, 토요일에<br>B구역 벽이 바뀌었어요</h1>' +
      '<section class="t-set" aria-label="오늘의 세팅">' +
        '<div class="t-set-photo"><img src="img/set.jpg" alt="노란 볼륨이 붙은 회색 볼더링 벽"><span class="t-tape">새 세팅 11.14</span></div>' +
        '<div class="t-set-body"><div class="t-set-title"><div><strong>B구역 오버행</strong><span>새 문제 ' + SET.total + '개, 12월 12일까지</span></div><button class="t-btn t-btn--sm" data-act="open-log" data-zone="B">푼 문제 기록</button></div>' +
        '<ul class="t-set-holds" aria-label="난이도별 문제 수">' + holds + "</ul>" +
        '<div class="t-set-prog"><span>내가 푼 문제</span><span><b>' + done + "</b> / " + SET.total + "</span></div>" +
        '<div class="t-meter"><i style="width:' + (done / SET.total * 100).toFixed(1) + '%"></i></div>' +
        "</div>" +
      "</section>" +
      '<div class="t-sec"><h2 class="t-h2">다음 예약</h2><a href="#/my">내 예약 전체</a></div>' + next +
      '<div class="t-tiles">' +
        '<a class="t-tile t-tile--tape" href="#/pass">' + icon("ticket") + "<span><strong>입장권 열기</strong><span>정기권 47일 남음</span></span></a>" +
        '<button class="t-tile" data-act="open-day">' + icon("plus") + "<span><strong>일일권 구매</strong><span>친구와 함께 올 때</span></span></button>" +
      "</div>" +
      '<div class="t-sec"><h2 class="t-h2">11월 기록</h2><a href="#/log">기록 보기</a></div>' +
      '<div class="t-month"><span class="t-num">' + (BASE_MONTH + sends()) + "</span><dl><div><dt>이번 달 완등한 문제</dt><dd>지난달 이맘때보다 " + (BASE_MONTH + sends() - 17) + "개 많아요</dd></div>" +
      "<div><dt>최고 난이도</dt><dd>" + grade(bestGrade(), "sm") + "</dd></div></dl></div>" +
      "</div>";
  }

  function viewClasses() {
    var dates = "";
    for (var d = 0; d < 7; d++) {
      var mine = S.bookings.some(function (b) { return CLASSES[b.id].d === d; });
      dates += '<button class="t-date" data-act="day" data-d="' + d + '" aria-pressed="' + (UI.day === d) + '" aria-label="11월 ' + dayDate(d) + "일 " + DOW[d] + "요일" + (mine ? ", 예약 있음" : "") + '">' +
        "<span>" + (d === 0 ? "오늘" : DOW[d]) + "</span><b>" + dayDate(d) + "</b>" + (mine ? "<i></i>" : "") + "</button>";
    }
    var chips = KINDS.map(function (k) {
      return '<button class="t-chip" data-act="kind" data-kind="' + k[0] + '" aria-pressed="' + (UI.kind === k[0]) + '">' + k[1] + "</button>";
    }).join("");
    var list = SCHED[UI.day].map(function (r) { return CLASSES[UI.day + "-" + r[0].replace(":", "")]; })
      .filter(function (c) { return UI.kind === "all" || c.kind === UI.kind; })
      .filter(function (c) { return !UI.open || (!ended(c) && (left(c) > 0 || booking(c.id))); });
    var rows = list.map(function (c) {
      var b = booking(c.id), l = left(c), state, off = false;
      if (ended(c)) { state = "종료"; off = true; }
      else if (b) state = '<span class="t-tape">예약됨</span>';
      else if (l <= 0) { state = "마감"; off = true; }
      else state = "<b>" + l + "</b>자리";
      var inner = '<span class="t-row-time"><span class="t-num">' + c.start + "</span><span>" + c.min + "분</span></span>" +
        '<span class="t-row-main"><strong>' + c.title + "</strong><span>" + c.coach + " 코치, " + ZONES[c.zone] + "</span>" + range(c.g) + "</span>" +
        '<span class="t-row-state">' + state + "</span>";
      return "<li>" + (ended(c) ? '<div class="t-row t-row--off">' + inner + "</div>" : '<a class="t-row' + (off ? " t-row--off" : "") + '" href="#/class/' + c.id + '" style="cursor:pointer">' + inner + "</a>") + "</li>";
    }).join("");
    return '<div class="t-screen">' +
      '<header class="t-pagehead"><h1>클래스</h1><span class="t-small t-muted" style="font-weight:700">11월 셋째 주</span></header>' +
      '<div class="t-dates" role="group" aria-label="날짜 고르기">' + dates + "</div>" +
      '<div class="t-chips" role="group" aria-label="클래스 종류">' + chips + "</div>" +
      '<div class="t-switchrow"><span id="' + U + 'lb-open">예약할 수 있는 클래스만</span><button class="t-switch" role="switch" aria-checked="' + UI.open + '" aria-labelledby="' + U + 'lb-open" data-act="only-open"></button></div>' +
      (rows ? '<ul class="t-rows">' + rows + "</ul>" : '<p class="t-none">이 조건에 맞는 클래스가 없어요.<br>다른 날짜나 종류를 골라 보세요.</p>') +
      "</div>";
  }

  function viewClass(id) {
    var c = CLASSES[id];
    if (!c) return viewClasses();
    var g = "";
    for (var i = c.g[0]; i <= c.g[1]; i++) g += grade(i);
    var t = taken(c), l = left(c);
    return '<div class="t-screen--flush">' +
      '<div class="t-hero"><img src="img/' + c.img + '.jpg" style="object-position:' + (POS[c.img] || "50% 45%") + '" alt="' + c.title + ' 클래스가 열리는 벽">' +
      '<a class="t-iconbtn" href="#/classes" aria-label="클래스 목록으로">' + icon("back") + '</a><span class="t-tape">' + c.level + "</span></div>" +
      '<div class="t-detail"><h1 class="t-h1">' + c.title + "</h1>" + (c.sub ? '<p class="t-muted" style="font-weight:700">' + c.sub + "</p>" : "") +
      '<dl class="t-facts">' +
        "<div><dt>" + dayLabel(c.d) + '</dt><dd class="t-num">' + c.start + "<small>~ " + endTime(c) + "</small></dd></div>" +
        '<div><dt>소요 시간</dt><dd class="t-num">' + c.min + "<small>분</small></dd></div>" +
        "<div><dt>코치</dt><dd>" + c.coach + "</dd></div>" +
        "<div><dt>장소</dt><dd>" + ZONES[c.zone] + "</dd></div>" +
      "</dl>" +
      '<section class="t-block"><h2>이 색을 푸는 분께 맞아요</h2><div class="t-target">' + g + "</div></section>" +
      '<section class="t-block"><h2>클래스 소개</h2><p>' + c.desc + "</p></section>" +
      '<section class="t-block"><h2>배우는 것</h2><ul class="t-learn">' + c.learn.map(function (x) { return "<li>" + x + "</li>"; }).join("") + "</ul></section>" +
      '<section class="t-block"><div class="t-seats"><h2 style="margin:0">자리</h2><span><b>' + t + "</b> / " + c.cap + "명" + (l > 0 ? ", " + l + "자리 남음" : ", 마감") + "</span></div>" +
      '<div class="t-meter"><i style="width:' + (t / c.cap * 100) + '%"></i></div></section>' +
      '<section class="t-block"><h2>준비물과 취소</h2><p>편한 운동복과 양말만 챙겨 오세요. 암벽화는 3,000원에 빌릴 수 있고 초크는 짐에 있어요. 시작 3시간 전까지 취소하면 결제 금액이나 이용권을 그대로 돌려드려요.</p></section>' +
      "</div></div>";
  }
  function ctaClass(id) {
    var c = CLASSES[id];
    if (!c) return "";
    var b = booking(id), btn, info;
    if (b) {
      info = '<div class="t-cta-price"><span class="t-tape">예약됨</span><span style="margin-top:6px">' + b.n + "명" + (b.shoes ? ", 암벽화 대여" : "") + "</span></div>";
      btn = '<button class="t-btn t-btn--line" data-act="open-cancel" data-id="' + id + '">예약 취소</button>';
    } else {
      info = '<div class="t-cta-price"><span class="t-num">' + won(c.price) + "<small>원</small></span><span>또는 이용권 1회</span></div>";
      btn = ended(c) ? '<button class="t-btn" disabled>끝난 클래스</button>'
        : left(c) <= 0 ? '<button class="t-btn" disabled>마감</button>'
        : clash(c) ? '<button class="t-btn" disabled>예약한 시간과 겹쳐요</button>'
        : '<button class="t-btn t-btn--tape" data-act="open-book" data-id="' + id + '">예약하기</button>';
    }
    return '<div class="t-cta">' + info + btn + "</div>";
  }

  function chartWeeks() {
    var w = weeks(), max = Math.max.apply(null, w), ymax = Math.max(12, Math.ceil(max / 4) * 4);
    var N = w.length, sel = UI.wk == null ? (w[N - 1] > 0 ? N - 1 : N - 2) : UI.wk;
    var L = 24, R = 350, T = 16, B = 132, band = (R - L) / N, cw = 22, s = "";
    for (var y = 0; y <= ymax; y += 4) {
      var py = B - (y / ymax) * (B - T);
      if (y > 0) s += '<line class="grid" x1="' + L + '" x2="' + R + '" y1="' + py + '" y2="' + py + '"/>';
      s += '<text x="' + (L - 8) + '" y="' + (py + 4) + '" text-anchor="end">' + y + "</text>";
    }
    w.forEach(function (v, i) {
      var cx = L + band * i + band / 2, h = (v / ymax) * (B - T), x = cx - cw / 2, top = B - h, r = Math.min(4, h);
      if (v > 0) s += '<path class="col' + (i === N - 1 ? " now" : "") + (i === sel ? " on" : "") + '" d="M' + x + " " + B + "V" + (top + r) + "q0-" + r + " " + r + "-" + r + "h" + (cw - 2 * r) + "q" + r + " 0 " + r + " " + r + "V" + B + 'z"/>';
      if (i === sel) s += '<text class="on" x="' + cx + '" y="' + (top - 7) + '" text-anchor="middle" style="font-size:13px">' + v + "</text>";
      s += '<text class="' + (i === sel ? "on" : "") + '" x="' + cx + '" y="' + (B + 19) + '" text-anchor="middle">' + WEEK_LABELS[i] + "</text>";
      s += '<rect class="hit" data-act="wk" data-i="' + i + '" x="' + (cx - band / 2) + '" y="0" width="' + band + '" height="' + (B + 26) + '" role="button" tabindex="0" aria-pressed="' + (i === sel) + '" aria-label="' + WEEK_NAMES[i] + ", 완등 " + v + '문제"/>';
    });
    s += '<line class="base" x1="' + L + '" x2="' + R + '" y1="' + B + '" y2="' + B + '"/>';
    var tbl = '<table class="t-sr"><caption>주별 완등 수</caption><tr><th>주</th><th>완등</th></tr>' + w.map(function (v, i) { return "<tr><td>" + WEEK_NAMES[i] + "</td><td>" + v + "</td></tr>"; }).join("") + "</table>";
    return '<div class="t-chart"><p class="t-chart-read" aria-live="polite"><b>' + w[sel] + "</b>문제, " + WEEK_NAMES[sel] + "</p>" +
      '<svg viewBox="0 0 350 158" role="group" aria-label="최근 7주 완등 수 막대 차트">' + s + "</svg>" + tbl + "</div>";
  }
  function chartPyramid() {
    var max = 1, rows = "", g;
    for (g = 1; g <= 9; g++) max = Math.max(max, sendsByGrade(g));
    for (g = 9; g >= 1; g--) {
      var n = sendsByGrade(g), trying = S.logs.some(function (l) { return l.g === g && l.res === "try"; });
      rows += "<li>" + hold(g, "sm") + "<span>" + GRADES[g].name + " " + GRADES[g].v + '</span><span class="t-pyr-bar">' +
        (n > 0 ? '<i style="width:calc((100% - 36px) * ' + (n / max).toFixed(3) + ");background:var(--g" + g + ')"></i><b>' + n + "</b>" : "<em>" + (trying ? "도전 중" : "아직") + "</em>") + "</span></li>";
    }
    return '<div class="t-pyr"><ul>' + rows + '</ul><p class="t-pyr-note">완등한 문제만 세요. 같은 문제는 다시 풀어도 한 번이에요.</p></div>';
  }
  function viewLog() {
    var today = S.logs.filter(function (l) { return l.date === "11.16"; });
    var tSend = today.filter(isSent).length, tFlash = today.filter(function (l) { return l.res === "flash"; }).length;
    var groups = [], last = null;
    S.logs.forEach(function (l, i) {
      if (!last || last.date !== l.date) { last = { date: l.date, dow: l.dow, items: [] }; groups.push(last); }
      last.items.push({ l: l, i: i });
    });
    var list = groups.map(function (gr) {
      var m = gr.date.split(".");
      return '<h3 class="t-logday">' + (gr.date === "11.16" ? "오늘, " : "") + m[0] + "월 " + m[1] + "일 " + gr.dow + "요일</h3><ul class=\"t-logs\">" + gr.items.map(function (it) {
        var l = it.l, res = l.res === "flash" ? '<span class="t-tape">플래시</span>' : l.res === "send" ? '<span class="t-res">완등</span>' : '<span class="t-res t-res--try">시도 중</span>';
        return "<li" + (UI.newLog && it.i === 0 ? ' class="is-new"' : "") + ">" + hold(l.g) + "<span><strong>" + GRADES[l.g].name + "<b>" + GRADES[l.g].v + '</b></strong><span class="t-small">' + ZONES[l.zone] + ", " + (l.res === "flash" ? "첫 시도에" : l.res === "send" ? l.tries + "번 만에" : l.tries + "번 시도") + "</span></span>" + res + "</li>";
      }).join("") + "</ul>";
    }).join("");
    return '<div class="t-screen">' +
      '<header class="t-pagehead"><h1>기록</h1><span class="t-small t-muted" style="font-weight:700">누적 완등 ' + totalSends() + "문제</span></header>" +
      '<div class="t-today"><span class="t-num">' + tSend + "</span><p>오늘 완등한 문제<span>" + (today.length ? "기록 " + today.length + "개" + (tFlash ? ", 그중 플래시 " + tFlash + "개" : "") : "아직 기록이 없어요. 첫 문제를 남겨 보세요.") + "</span></p></div>" +
      '<button class="t-btn t-btn--tape t-btn--block" data-act="open-log">' + icon("plus") + "문제 기록하기</button>" +
      '<div class="t-sec"><h2 class="t-h2">주별 완등</h2><span class="t-small t-muted">막대를 누르면 그 주를 볼 수 있어요</span></div>' + chartWeeks() +
      '<div class="t-sec"><h2 class="t-h2">난이도별 완등</h2><span class="t-small t-muted">최고 ' + GRADES[bestGrade()].name + " " + GRADES[bestGrade()].v + "</span></div>" + chartPyramid() +
      '<div class="t-sec" style="margin-bottom:0"><h2 class="t-h2">최근 기록</h2></div>' + list +
      "</div>";
  }

  function rnd(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function codeCells() {
    var r = rnd(codeStep * 7919), h = "";
    h += '<i class="h h1" style="grid-area:1/1/4/4"></i><i class="h h2" style="grid-area:1/9/4/12"></i><i class="h h3" style="grid-area:9/1/12/4"></i>';
    for (var y = 1; y <= 11; y++) for (var x = 1; x <= 11; x++) {
      if ((x <= 4 && y <= 4) || (x >= 8 && y <= 4) || (x <= 4 && y >= 8)) { if (x <= 3 && y <= 3 || x >= 9 && y <= 3 || x <= 3 && y >= 9) continue; h += '<i style="grid-area:' + y + "/" + x + '"></i>'; continue; }
      var v = r();
      h += '<i class="' + (v < 0.07 ? "b" : v < 0.56 ? "a" : "") + '" style="grid-area:' + y + "/" + x + '"></i>';
    }
    return h;
  }
  function viewPass() {
    var passes = S.passes.map(function (p, i) {
      return '<li><div><strong>일일권 ' + p.n + '매</strong><span class="t-small">' + dayLabel(p.d) + (p.shoes ? ", 암벽화 대여 포함" : "") + '</span></div><span class="t-tape">구매함</span></li>';
    }).join("");
    return '<div class="t-screen">' +
      '<header class="t-pagehead"><h1>이용권</h1></header>' +
      '<section class="t-pass" aria-label="입장권">' +
        '<div class="t-pass-head"><div><strong>3개월 정기권</strong><span>한서윤, 성수점</span></div><div class="t-pass-days"><span class="t-num">47</span><span>일 남음</span></div></div>' +
        '<div class="t-pass-code"><div class="t-code" data-el="code" role="img" aria-label="입장 코드">' + codeCells() + "</div>" +
        '<div class="t-code-timer"><p><span>입구 리더기에 대 주세요</span><span data-el="code-left">0:' + ("0" + codeLeft).slice(-2) + '</span></p><div class="t-meter"><i data-el="code-bar" style="width:' + (codeLeft / 30 * 100) + '%"></i></div></div></div>' +
        '<div class="t-pass-tear"></div>' +
        '<div style="display:flex;justify-content:space-between;padding:16px 20px 18px;font-weight:700;font-size:14px"><span class="t-muted">2027년 1월 2일까지</span><span>이번 달 9번 입장</span></div>' +
      "</section>" +
      '<ul class="t-list">' +
        '<li><div><strong>클래스 이용권</strong><span class="t-small">5회권, 2027년 2월 말까지</span></div><span class="t-num">' + S.tickets + "<small>회 남음</small></span></li>" +
        passes +
        '<li><div><strong>일일권</strong><span class="t-small">평일 22,000원, 주말 25,000원</span></div><button class="t-btn t-btn--sm" data-act="open-day">일일권 구매</button></li>' +
      "</ul>" +
      '<div class="t-sec"><h2 class="t-h2">요금표</h2></div>' +
      '<table class="t-price"><caption>성수점 기준, 부가세 포함</caption><tbody>' +
        "<tr><th>일일권<small>평일</small></th><td>22,000<small>원</small></td></tr>" +
        "<tr><th>일일권<small>주말, 공휴일</small></th><td>25,000<small>원</small></td></tr>" +
        "<tr><th>암벽화 대여</th><td>3,000<small>원</small></td></tr>" +
        "<tr><th>10회권<small>6개월 안에 사용</small></th><td>190,000<small>원</small></td></tr>" +
        "<tr><th>1개월 정기권</th><td>150,000<small>원</small></td></tr>" +
        "<tr><th>3개월 정기권<small>지금 쓰는 이용권</small></th><td>390,000<small>원</small></td></tr>" +
        "<tr><th>클래스 이용권 5회</th><td>125,000<small>원</small></td></tr>" +
      "</tbody></table></div>";
  }

  function viewMy() {
    var bg = bestGrade();
    var up = S.bookings.map(function (b) { return { b: b, c: CLASSES[b.id] }; }).filter(function (x) { return !ended(x.c); })
      .sort(function (a, b) { return minsUntil(a.c) - minsUntil(b.c); });
    var list = up.map(function (x) {
      var c = x.c;
      return '<li class="t-book"><a href="#/class/' + c.id + '"><span class="t-book-when">' + dayShort(c.d) + "<b>" + c.start + "</b></span><strong>" + c.title + '</strong><span class="t-small">' + c.coach + " 코치, " + x.b.n + "명" + (x.b.shoes ? ", 암벽화 대여" : "") + ", " + (x.b.pay === "ticket" ? "이용권" : "카드 결제") + "</span></a>" +
        '<button class="t-btn t-btn--sm t-btn--line" data-act="open-cancel" data-id="' + c.id + '" aria-label="' + c.title + ' 예약 취소">취소</button></li>';
    }).join("");
    return '<div class="t-screen">' +
      '<header class="t-pagehead"><h1>마이</h1></header>' +
      '<div class="t-me">' + hold(bg, "xl") + "<div><strong>한서윤</strong><span>2026년 7월부터 턱에서 오르는 중</span></div></div>" +
      '<dl class="t-stats"><div><dt>누적 완등</dt><dd>' + totalSends() + "</dd></div><div><dt>방문</dt><dd>61<small>회</small></dd></div>" +
      '<div><dt>최고 난이도</dt><dd class="t-stats-g">' + hold(bg) + GRADES[bg].v + "</dd></div></dl>" +
      '<div class="t-sec"><h2 class="t-h2">내 예약</h2><span class="t-small t-muted">' + up.length + "건</span></div>" +
      (list ? "<ul>" + list + "</ul>" : '<div class="t-empty"><p>예약한 클래스가 없어요.</p><a class="t-btn t-btn--sm" href="#/classes">이번 주 클래스 보기</a></div>') +
      '<div class="t-sec"><h2 class="t-h2">지난 클래스</h2></div><ul>' +
        '<li class="t-book t-book--past"><div><span class="t-book-when">11월 9일 월<b>19:30</b></span><strong>빨강 도전 4주반</strong><span class="t-small">1주차, 파랑 굳히기</span></div><span class="t-res t-res--try">출석</span></li>' +
        '<li class="t-book t-book--past"><div><span class="t-book-when">10월 30일 금<b>19:00</b></span><strong>슬랩 밸런스 클리닉</strong><span class="t-small">다은 코치</span></div><span class="t-res t-res--try">출석</span></li>' +
      "</ul>" +
      '<div class="t-sec" style="margin-bottom:0"><h2 class="t-h2">알림과 장비</h2></div>' +
      '<div class="t-field"><div><strong id="' + U + 'lb-n1">예약 알림</strong><span>클래스 시작 2시간 전에 알려 드려요</span></div><button class="t-switch" role="switch" aria-checked="' + S.notif.book + '" aria-labelledby="' + U + 'lb-n1" data-act="notif" data-k="book"></button></div>' +
      '<div class="t-field"><div><strong id="' + U + 'lb-n2">새 세팅 알림</strong><span>벽이 바뀐 날 아침에 알려 드려요</span></div><button class="t-switch" role="switch" aria-checked="' + S.notif.set + '" aria-labelledby="' + U + 'lb-n2" data-act="notif" data-k="set"></button></div>' +
      '<div class="t-field"><div><strong>암벽화 사이즈</strong><span>대여할 때 이 사이즈로 준비해요</span></div>' + stepper("shoe", S.shoe, 220, 290, "암벽화 사이즈") + "</div>" +
      "</div>";
  }

  function stepper(key, v, min, max, label) {
    return '<span class="t-step" role="group" aria-label="' + label + '"><button data-act="step" data-key="' + key + '" data-dir="-1" data-k="' + key + '-" aria-label="' + label + ' 줄이기"' + (v <= min ? " disabled" : "") + '>−</button>' +
      '<output aria-live="polite">' + v + '</output><button data-act="step" data-key="' + key + '" data-dir="1" data-k="' + key + '+" aria-label="' + label + ' 늘리기"' + (v >= max ? " disabled" : "") + ">+</button></span>";
  }

  /* ------------------------------------------------------------ 시트 */
  function sheetHead(title, sub) {
    return '<div class="t-sheet-grip" aria-hidden="true"></div><div class="t-sheet-head"><div><h2 id="' + U + 'sheet-title">' + title + "</h2>" + (sub ? "<p>" + sub + "</p>" : "") + '</div><button class="t-iconbtn" data-act="close" data-k="close" aria-label="닫기">' + icon("close") + "</button></div>";
  }
  function opt(name, val, cur, face, cls, dis) {
    return '<div class="t-opt ' + (cls || "") + '"><input type="radio" name="' + U + name + '" data-name="' + name + '" id="' + U + 'o-' + name + "-" + val + '" value="' + val + '" data-act="opt" data-k="' + name + val + '"' + (String(cur) === String(val) ? " checked" : "") + (dis ? " disabled" : "") + '><label class="t-opt-face" for="' + U + 'o-' + name + "-" + val + '">' + face + "</label></div>";
  }
  function bookCost(sh) {
    var c = CLASSES[sh.id];
    return (sh.pay === "card" ? c.price * sh.n : 0) + (sh.shoes ? SHOE_FEE * sh.n : 0);
  }
  function sheetBook(sh) {
    var c = CLASSES[sh.id], maxN = Math.min(4, left(c)), cost = bookCost(sh), lack = S.tickets < sh.n;
    var label = sh.pay === "card" ? won(cost) + "원 결제하고 예약" : cost ? "이용권 " + sh.n + "회와 " + won(cost) + "원으로 예약" : "이용권 " + sh.n + "회로 예약";
    return sheetHead(c.title, dayLabel(c.d) + " " + c.start + ", " + c.coach + " 코치") +
      '<div class="t-field"><div><strong>인원</strong><span>' + left(c) + "자리 남음, 한 번에 4명까지</span></div>" + stepper("n", sh.n, 1, maxN, "인원") + "</div>" +
      '<div class="t-field"><div><strong id="' + U + 'lb-shoes">암벽화 대여</strong><span>한 명에 3,000원, ' + S.shoe + ' 사이즈로 준비</span></div><button class="t-switch" role="switch" aria-checked="' + sh.shoes + '" aria-labelledby="' + U + 'lb-shoes" data-act="shoes" data-k="shoes"></button></div>' +
      '<fieldset class="t-fieldset"><legend>결제 방법</legend><div class="t-opts">' +
        opt("pay", "ticket", sh.pay, "<span>클래스 이용권 " + sh.n + "회 쓰기<small>" + (lack ? "이용권이 " + S.tickets + "회뿐이라 쓸 수 없어요" : "지금 " + S.tickets + "회, 예약하면 " + (S.tickets - sh.n) + "회 남아요") + "</small></span>", "", lack) +
        opt("pay", "card", sh.pay, "<span>카드로 결제<small>등록한 카드, " + won(c.price * sh.n) + "원</small></span>") +
      "</div></fieldset>" +
      '<div class="t-total"><span>결제할 금액</span><span class="t-num">' + won(cost) + "<small>원</small></span></div>" +
      '<p class="t-total-note">' + (sh.pay === "ticket" ? "수강료는 이용권 " + sh.n + "회로 내요" : "등록한 카드로 바로 결제돼요") + "</p>" +
      '<button class="t-btn t-btn--tape t-btn--block" data-act="confirm-book" data-k="go"' + (sh.pay === "ticket" && lack ? " disabled" : "") + ">" + label + "</button>";
  }
  function sheetDone(sh) {
    var c = CLASSES[sh.id], b = booking(sh.id) || sh;
    return '<div class="t-sheet-grip" aria-hidden="true"></div><div class="t-done"><span class="t-tape">예약됨</span>' +
      '<h2 id="' + U + 'sheet-title">' + dayLabel(c.d) + " " + c.start + "에<br>" + ZONES[c.zone] + "에서 만나요</h2>" +
      '<div class="t-ticket"><span class="t-ticket-stub"><span class="t-num">' + c.start + "</span><span>" + dayShort(c.d) + '</span></span><span class="t-ticket-body"><strong>' + c.title + "</strong><span>" + c.coach + " 코치, " + b.n + "명" + (b.shoes ? ", 암벽화 대여" : "") + "</span></span></div>" +
      '<p class="t-done-note">' + (b.pay === "ticket" ? "이용권 " + b.n + "회를 썼고 " + S.tickets + "회 남았어요. " + (b.shoes ? "대여료 " + won(SHOE_FEE * b.n) + "원은 카드로 결제했어요. " : "") : won(c.price * b.n + (b.shoes ? SHOE_FEE * b.n : 0)) + "원을 결제했어요. ") + "시작 3시간 전까지 무료로 취소할 수 있어요.</p>" +
      '<div class="t-btnrow"><button class="t-btn t-btn--wall" data-act="close" data-k="close">닫기</button><a class="t-btn" href="#/my" data-act="close-go">내 예약 보기</a></div></div>';
  }
  function sheetCancel(sh) {
    var c = CLASSES[sh.id], b = booking(sh.id), free = minsUntil(c) >= 180;
    var refund = !free ? "시작 3시간 전이 지나 환불되지 않아요." : b.pay === "ticket" ? "클래스 이용권 " + b.n + "회" + (b.shoes ? "와 대여료 " + won(SHOE_FEE * b.n) + "원이" : "가") + " 바로 돌아와요." : won(c.price * b.n + (b.shoes ? SHOE_FEE * b.n : 0)) + "원이 결제한 카드로 환불돼요.";
    return sheetHead("예약을 취소할까요?", c.title + ", " + dayLabel(c.d) + " " + c.start) +
      '<p style="margin:10px 0 22px;font-weight:600">' + refund + " 취소한 자리는 다른 분이 바로 예약할 수 있어요.</p>" +
      '<div class="t-btnrow"><button class="t-btn t-btn--wall" data-act="close" data-k="keep">그대로 두기</button><button class="t-btn" data-act="confirm-cancel" data-k="go">예약 취소</button></div>';
  }
  function sheetLog(sh) {
    var zones = Object.keys(ZONES).map(function (z) { return opt("zone", z, sh.zone, "<span>" + z + "구역<small>" + ZONES[z].split(" ")[1] + "</small></span>", "t-opt--center"); }).join("");
    var gs = "";
    for (var g = 1; g <= 9; g++) gs += opt("g", g, sh.g, hold(g) + "<span>" + GRADES[g].name + "<b>" + GRADES[g].v + "</b></span>", "t-opt--hold");
    return sheetHead("문제 기록하기", "오늘, 11월 16일 월요일") +
      '<fieldset class="t-fieldset" style="margin-top:10px"><legend>구역</legend><div class="t-opts t-opts--4">' + zones + "</div></fieldset>" +
      '<fieldset class="t-fieldset"><legend>홀드 색</legend><div class="t-opts t-opts--3">' + gs + "</div></fieldset>" +
      '<fieldset class="t-fieldset"><legend>결과</legend><div class="t-opts t-opts--3">' +
        opt("res", "send", sh.res, "완등", "t-opt--center") + opt("res", "flash", sh.res, "<span>플래시<small>첫 시도 완등</small></span>", "t-opt--center") + opt("res", "try", sh.res, "시도 중", "t-opt--center") +
      "</div></fieldset>" +
      (sh.res === "flash" ? '<div class="t-field" style="border:0"><div><strong>시도 횟수</strong><span>플래시는 한 번이에요</span></div><span class="t-num" style="font-size:30px;padding-right:20px">1</span></div>'
        : '<div class="t-field" style="border:0"><div><strong>시도 횟수</strong><span>떨어진 것까지 모두</span></div>' + stepper("tries", sh.tries, sh.res === "send" ? 2 : 1, 30, "시도 횟수") + "</div>") +
      '<button class="t-btn t-btn--tape t-btn--block" data-act="confirm-log" data-k="go">' + GRADES[sh.g].name + " " + GRADES[sh.g].v + " " + (sh.res === "try" ? "시도" : sh.res === "flash" ? "플래시" : "완등") + " 기록하기</button>";
  }
  function dayPrice(d) { return d >= 5 ? 25000 : 22000; }
  function sheetDay(sh) {
    var days = "";
    for (var d = 0; d < 7; d++) days += opt("d", d, sh.d, "<span>" + (d === 0 ? "오늘" : DOW[d]) + "<small>" + dayDate(d) + "일</small></span>", "t-opt--center");
    var cost = (dayPrice(sh.d) + (sh.shoes ? SHOE_FEE : 0)) * sh.n;
    return sheetHead("일일권 구매", "성수점, " + (sh.d >= 5 ? "주말 25,000원" : "평일 22,000원")) +
      '<fieldset class="t-fieldset" style="margin-top:10px"><legend>오는 날</legend><div class="t-opts" style="grid-template-columns:repeat(7,1fr);gap:4px">' + days + "</div></fieldset>" +
      '<div class="t-field" style="margin-top:8px"><div><strong>인원</strong><span>한 번에 6매까지</span></div>' + stepper("n", sh.n, 1, 6, "인원") + "</div>" +
      '<div class="t-field"><div><strong id="' + U + 'lb-shoes">암벽화 대여</strong><span>한 명에 3,000원</span></div><button class="t-switch" role="switch" aria-checked="' + sh.shoes + '" aria-labelledby="' + U + 'lb-shoes" data-act="shoes" data-k="shoes"></button></div>' +
      '<div class="t-total"><span>결제할 금액</span><span class="t-num">' + won(cost) + "<small>원</small></span></div>" +
      '<button class="t-btn t-btn--tape t-btn--block" data-act="confirm-day" data-k="go">' + won(cost) + "원 결제하기</button>";
  }
  var SHEETS = { book: sheetBook, done: sheetDone, cancel: sheetCancel, log: sheetLog, day: sheetDay };
  var lastFocus = null;

  function renderSheet(first, noAnim) {
    var box = $("sheet"), sh = UI.sheet;
    if (!sh) { box.innerHTML = ""; return; }
    var keep = document.activeElement && document.activeElement.getAttribute && document.activeElement.getAttribute("data-k");
    var old = box.querySelector(".t-sheet"), sc = old ? old.scrollTop : 0;
    var html = SHEETS[sh.type](sh);
    if (first || !old) {
      box.innerHTML = '<div class="t-sheet-wrap' + (noAnim ? " no-anim is-open" : "") + '"><button class="t-sheet-back" data-act="close" tabindex="-1" aria-label="닫기"></button>' +
        '<div class="t-sheet" role="dialog" aria-modal="true" aria-labelledby="' + U + 'sheet-title" tabindex="-1">' + html + "</div></div>";
      var wrap = box.firstChild;
      if (!noAnim) { wrap.offsetHeight; wrap.classList.add("is-open"); }
      if (!noAnim) box.querySelector(".t-sheet").focus({ preventScroll: true });
    } else {
      old.innerHTML = html;
      old.scrollTop = sc;
      var el = keep && old.querySelector('[data-k="' + keep + '"]');
      if (el && !el.disabled) el.focus({ preventScroll: true }); else old.focus({ preventScroll: true });
    }
  }
  function openSheet(sh, noAnim) {
    lastFocus = document.activeElement;
    UI.sheet = sh;
    renderSheet(true, noAnim);
  }
  function closeSheet() {
    var box = $("sheet"), wrap = box.firstChild;
    UI.sheet = null;
    if (!wrap) return;
    wrap.classList.remove("is-open");
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches || wrap.classList.contains("no-anim");
    setTimeout(function () { if (!UI.sheet) box.innerHTML = ""; }, reduce ? 0 : 260);
    if (lastFocus && document.body.contains(lastFocus)) lastFocus.focus({ preventScroll: true }); else $("view").focus({ preventScroll: true });
  }

  var toastT;
  function toast(msg) {
    var t = $("toast");
    t.textContent = msg;
    t.classList.add("is-on");
    clearTimeout(toastT);
    toastT = setTimeout(function () { t.classList.remove("is-on"); }, 2600);
  }

  /* ------------------------------------------------------------ 라우터 */
  function parse() {
    var h = curHash.replace(/^#\/?/, ""), q = {}, i = h.indexOf("?");
    if (i >= 0) { h.slice(i + 1).split("&").forEach(function (p) { var kv = p.split("="); q[kv[0]] = decodeURIComponent(kv[1] || ""); }); h = h.slice(0, i); }
    var parts = h.split("/");
    return { name: parts[0] || "home", arg: parts[1], q: q };
  }
  var TABS = [["home", "홈", "home"], ["classes", "클래스", "cal"], ["log", "기록", "log"], ["pass", "이용권", "ticket"], ["my", "마이", "me"]];
  var route = null;

  function render(keepScroll) {
    var v = $("view"), top = v.scrollTop, r = route;
    var html = r.name === "classes" ? viewClasses() : r.name === "class" ? viewClass(r.arg) : r.name === "log" ? viewLog() : r.name === "pass" ? viewPass() : r.name === "my" ? viewMy() : viewHome();
    var keep = document.activeElement && v.contains(document.activeElement) ? focusKey(document.activeElement) : null;
    v.innerHTML = html;
    $("cta").innerHTML = r.name === "class" ? ctaClass(r.arg) : "";
    var tab = r.name === "class" ? "classes" : TABS.some(function (t) { return t[0] === r.name; }) ? r.name : "home";
    $("tabs").hidden = r.name === "class";
    $("tabs").innerHTML = TABS.map(function (t) {
      return '<a class="t-tab" href="#/' + t[0] + '"' + (tab === t[0] ? ' aria-current="page"' : "") + ">" + icon(t[2]) + "<span>" + t[1] + "</span></a>";
    }).join("");
    v.scrollTop = keepScroll ? top : 0;
    if (keep) { var el = v.querySelector(keep); if (el) el.focus({ preventScroll: true }); }
    UI.newLog = false;
  }
  function focusKey(el) {
    var a = el.getAttribute("data-act");
    if (!a) return null;
    var sel = '[data-act="' + a + '"]';
    ["data-d", "data-kind", "data-i", "data-k", "data-id", "data-key"].forEach(function (k) { if (el.hasAttribute(k)) sel += "[" + k + '="' + el.getAttribute(k) + '"]'; });
    if (el.hasAttribute("data-dir")) sel += '[data-dir="' + el.getAttribute("data-dir") + '"]';
    return sel;
  }
  function onRoute(first) {
    route = parse();
    var q = route.q;
    if (first) {
      if (q.seed === "empty") { S.bookings = []; S.tickets = 5; }
      if (q.seed === "climbed") S.logs.unshift({ date: "11.16", dow: "월", zone: "B", g: 5, res: "send", tries: 3 }, { date: "11.16", dow: "월", zone: "B", g: 4, res: "flash", tries: 1 });
      if (q.book && CLASSES[q.book] && !booking(q.book)) { S.bookings.push({ id: q.book, n: 1, shoes: false, pay: "ticket" }); S.tickets -= 1; }
      if (q.d) UI.day = +q.d;
      if (q.kind) UI.kind = q.kind;
    }
    if (route.name === "class" && CLASSES[route.arg]) UI.day = CLASSES[route.arg].d;
    if (UI.sheet) { UI.sheet = null; $("sheet").innerHTML = ""; }
    render(false);
    if (!first) $("view").focus({ preventScroll: true });
    if (first && q.sheet) {
      var sh = q.sheet === "book" || q.sheet === "done" || q.sheet === "cancel" ? { type: q.sheet, id: route.arg, n: 1, shoes: q.shoes === "1", pay: q.pay || "ticket" }
        : q.sheet === "log" ? { type: "log", zone: "B", g: +(q.g || 6), res: q.res || "send", tries: 5 }
        : { type: "day", d: 5, n: 2, shoes: true };
      openSheet(sh, true);
    }
    if (first && q.scroll) $("view").scrollTop = +q.scroll;
  }

  /* ------------------------------------------------------------ 동작 */
  function act(el, ev) {
    var a = el.getAttribute("data-act"), sh = UI.sheet, c;
    switch (a) {
      case "day": UI.day = +el.getAttribute("data-d"); render(true); break;
      case "kind": UI.kind = el.getAttribute("data-kind"); render(true); break;
      case "only-open": UI.open = !UI.open; render(true); break;
      case "wk": UI.wk = +el.getAttribute("data-i"); render(true); break;
      case "notif": var k = el.getAttribute("data-k"); S.notif[k] = !S.notif[k]; render(true); toast((k === "book" ? "예약 알림을 " : "새 세팅 알림을 ") + (S.notif[k] ? "켰어요" : "껐어요")); break;
      case "open-book": openSheet({ type: "book", id: el.getAttribute("data-id"), n: 1, shoes: false, pay: S.tickets > 0 ? "ticket" : "card" }); break;
      case "open-cancel": openSheet({ type: "cancel", id: el.getAttribute("data-id") }); break;
      case "open-log": openSheet({ type: "log", zone: el.getAttribute("data-zone") || "B", g: bestGrade(), res: "send", tries: 3 }); break;
      case "open-day": openSheet({ type: "day", d: 0, n: 1, shoes: false }); break;
      case "close": closeSheet(); break;
      case "close-go": UI.sheet = null; $("sheet").innerHTML = ""; break;
      case "shoes": sh.shoes = !sh.shoes; renderSheet(); break;
      case "opt":
        var name = el.getAttribute("data-name"), val = el.value;
        sh[name] = name === "g" || name === "d" ? +val : val;
        if (name === "res" && val === "send" && sh.tries < 2) sh.tries = 2;
        renderSheet();
        break;
      case "step":
        var key = el.getAttribute("data-key"), dir = +el.getAttribute("data-dir");
        if (key === "shoe") { S.shoe = Math.max(220, Math.min(290, S.shoe + dir * 5)); render(true); break; }
        sh[key] += dir;
        if (key === "n" && sh.type === "book" && S.tickets < sh.n && sh.pay === "ticket") sh.pay = "card";
        renderSheet();
        break;
      case "confirm-book":
        c = CLASSES[sh.id];
        S.bookings.push({ id: sh.id, n: sh.n, shoes: sh.shoes, pay: sh.pay });
        if (sh.pay === "ticket") S.tickets -= sh.n;
        UI.sheet = { type: "done", id: sh.id };
        render(true); renderSheet();
        break;
      case "confirm-cancel":
        var b = booking(sh.id);
        c = CLASSES[sh.id];
        if (b.pay === "ticket" && minsUntil(c) >= 180) S.tickets += b.n;
        S.bookings = S.bookings.filter(function (x) { return x.id !== sh.id; });
        closeSheet(); render(true);
        toast("예약을 취소했어요" + (b.pay === "ticket" ? ". 이용권 " + S.tickets + "회 남음" : ""));
        break;
      case "confirm-log":
        var prevBest = bestGrade();
        S.logs.unshift({ date: "11.16", dow: "월", zone: sh.zone, g: sh.g, res: sh.res, tries: sh.res === "flash" ? 1 : sh.tries });
        UI.newLog = true; UI.wk = null;
        closeSheet(); render(route.name !== "log");
        toast(sh.res !== "try" && sh.g > prevBest ? "첫 " + GRADES[sh.g].name + " 완등. 최고 난이도가 바뀌었어요" : "기록됨. " + GRADES[sh.g].name + " " + GRADES[sh.g].v + (sh.res === "try" ? " 시도" : " 완등"));
        break;
      case "confirm-day":
        S.passes.push({ d: sh.d, n: sh.n, shoes: sh.shoes });
        closeSheet(); render(true);
        toast("일일권 " + sh.n + "매를 구매했어요");
        break;
    }
  }

  var app = root;
  app.addEventListener("click", function (ev) {
    var link = ev.target.closest('a[href^="#/"]');
    if (link && !opts.main) { ev.preventDefault(); if (link.getAttribute("data-act") === "close-go") { UI.sheet = null; $("sheet").innerHTML = ""; } curHash = link.getAttribute("href"); onRoute(false); return; }
    var el = ev.target.closest("[data-act]");
    if (!el || el.disabled || el.tagName === "INPUT") return;
    act(el, ev);
  });
  app.addEventListener("change", function (ev) {
    var el = ev.target;
    if (el.matches && el.matches('input[data-act="opt"]')) act(el, ev);
  });
  app.addEventListener("keydown", function (ev) {
    if (ev.key === "Escape" && UI.sheet) { closeSheet(); return; }
    if ((ev.key === "Enter" || ev.key === " ") && ev.target.matches && ev.target.matches("rect[data-act]")) { ev.preventDefault(); act(ev.target, ev); return; }
    if (ev.key === "Tab" && UI.sheet) {
      var f = $("sheet").querySelectorAll('.t-sheet button:not([disabled]), .t-sheet a[href], .t-sheet input:not([disabled])');
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (ev.shiftKey && (document.activeElement === first || document.activeElement.classList.contains("t-sheet"))) { ev.preventDefault(); last.focus(); }
      else if (!ev.shiftKey && document.activeElement === last) { ev.preventDefault(); first.focus(); }
      else {
        var back = ev.shiftKey;
        setTimeout(function () {
          var box = $("sheet").querySelector(".t-sheet");
          if (UI.sheet && box && !box.contains(document.activeElement)) (back ? last : first).focus();
        }, 0);
      }
    }
  });
  if (opts.main) window.addEventListener("hashchange", function () { curHash = location.hash; onRoute(false); });

  // 입장 코드는 30초마다 새로 그린다
  setInterval(function () {
    codeLeft -= 1;
    if (codeLeft <= 0) { codeLeft = 30; codeStep += 1; var code = $("code"); if (code) code.innerHTML = codeCells(); }
    var l = $("code-left"), bar = $("code-bar");
    if (l) l.textContent = "0:" + ("0" + codeLeft).slice(-2);
    if (bar) bar.style.width = (codeLeft / 30 * 100) + "%";
  }, 1000);

  onRoute(true);
  }

  window.TukApp = createApp;
  var main = document.getElementById("app");
  if (main) createApp(main, { main: true, framed: /[?&]frame=1/.test(location.search), hash: location.hash });
  Array.prototype.forEach.call(document.querySelectorAll("[data-app]"), function (el) { createApp(el, { framed: true, hash: el.getAttribute("data-app") }); });
})();
