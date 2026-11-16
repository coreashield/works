/* 차곡 기준 데이터 — 모든 화면이 이 한 벌을 쓴다. 화면에서 바꾼 내용은 탭이 열려 있는 동안 sessionStorage 에 남는다. */
window.DB = (function () {
  'use strict';
  var NOW = new Date(2026, 10, 16, 13, 46, 0);
  var TODAY = new Date(2026, 10, 16);
  var DAY = 86400000;

  function mulberry(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  var rand = mulberry(20261116), rand2 = mulberry(7731);
  function int(a, b) { return a + Math.floor(rand() * (b - a + 1)); }
  function pick(a) { return a[Math.floor(rand() * a.length)]; }
  function addDays(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
  function sameDay(a, b) { return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate(); }
  function dayDiff(a, b) { return Math.round((new Date(a.getFullYear(), a.getMonth(), a.getDate()) - new Date(b.getFullYear(), b.getMonth(), b.getDate())) / DAY); }
  function nextBiz(d) { var x = addDays(d, 1); while (x.getDay() === 0) x = addDays(x, 1); return x; }
  function pick2(a) { return a[Math.floor(rand2() * a.length)]; }

  var CATS = { PK: '포장용기', CP: '컵·뚜껑', HY: '위생용품', VW: '비닐·랩', SP: '소모품', CL: '세제' };
  var ITEM_SRC = [
    ['PK-1021', '크라프트 도시락 2칸', '200개입', 37800], ['PK-1022', '크라프트 도시락 3칸', '200개입', 41500],
    ['PK-1040', '펄프 샐러드볼 750ml', '300개입', 52300], ['PK-1101', 'PP 사각용기 500ml', '500개입', 45900],
    ['PK-1102', 'PP 사각용기 750ml', '500개입', 53700], ['PK-1210', '죽용기 중', '300개입', 42600],
    ['CP-2016', 'PET 아이스컵 16oz', '1,000개입', 61800], ['CP-2020', 'PET 아이스컵 20oz', '1,000개입', 73500],
    ['CP-2112', '종이컵 핫 12oz 무지', '1,000개입', 57900], ['CP-2190', '평뚜껑 Ø92', '1,000개입', 21400],
    ['CP-2191', '돔뚜껑 Ø98', '1,000개입', 26500], ['CP-2310', '컵홀더 무지', '1,000개입', 32700],
    ['CP-2405', '종이 캐리어 2구', '500개입', 46800], ['HY-3001', '니트릴 장갑 M', '100매×10', 38900],
    ['HY-3002', '니트릴 장갑 L', '100매×10', 38900], ['HY-3110', '위생모 부직포', '100매×20', 27600],
    ['HY-3205', '일회용 앞치마', '50매×20', 31200], ['HY-3300', '물티슈 업소용', '100매×30', 27500],
    ['VW-4030', '업소용 랩 30cm×500m', '6롤', 44800], ['VW-4045', '업소용 랩 45cm×500m', '6롤', 62700],
    ['VW-4210', '배달 비닐봉투 중', '2,000매', 35600], ['VW-4211', '배달 비닐봉투 대', '2,000매', 43900],
    ['VW-4320', '진공포장 필름 20×30', '1,000매', 56500], ['SP-5010', '나무젓가락 개별포장', '2,000개입', 33800],
    ['SP-5020', '일회용 수저 세트', '1,000개입', 47600], ['SP-5105', '냅킨 무지', '10,000매', 28900],
    ['SP-5200', '빨대 개별포장 일자', '5,000개입', 31700], ['SP-5310', '영수증 감열지 80×80', '50롤', 41800],
    ['CL-6010', '주방세제 18L', '1통', 23600], ['CL-6020', '식기세척기 세제 20L', '1통', 51900],
    ['CL-6105', '락스 18L', '1통', 13500], ['CL-6200', '핸드워시 리필 4L', '4개입', 35800]
  ];
  var zoneOf = { PK: 'A', CP: 'A', HY: 'B', VW: 'B', SP: 'C', CL: 'C' };
  var items = ITEM_SRC.map(function (r, i) {
    var pre = r[0].slice(0, 2);
    return { sku: r[0], name: r[1], spec: r[2], unit: '박스', price: r[3], cat: CATS[pre],
      loc: zoneOf[pre] + '-' + String(1 + (i * 5) % 12).padStart(2, '0') + '-' + (1 + (i * 3 + Math.floor(i / 12)) % 4) };
  });
  var SHORT = [items[6], items[20]];           // 재고가 모자라 부분 출고가 생기는 품목
  var LOW = [items[2], items[9], items[13], items[23], items[29]]; // 안전재고 미달

  var CUST_SRC = [
    ['(주)다온푸드', '경기 평택시 비전동', 'A', '월말 정산', '화물', 9], ['누리푸드시스템', '충남 천안시 서북구', 'A', '월말 정산', '화물', 8],
    ['해든급식', '경기 화성시 동탄', 'A', '익월 10일', '직배송', 8], ['한빛케이터링', '경기 수원시 영통구', 'A', '월말 정산', '직배송', 7],
    ['(주)이음에프앤비', '경기 용인시 기흥구', 'A', '익월 10일', '화물', 6], ['가온유통', '충남 아산시 배방읍', 'B', '월말 정산', '화물', 6],
    ['푸른들유통', '경기 안성시 공도읍', 'B', '월말 정산', '직배송', 5], ['미소마트 수원점', '경기 수원시 권선구', 'B', '월말 정산', '직배송', 5],
    ['든든도시락', '경기 평택시 고덕동', 'B', '선결제', '택배', 5], ['오늘의샐러드', '경기 오산시 원동', 'B', '선결제', '택배', 4],
    ['고운김밥 평택점', '경기 평택시 합정동', 'B', '선결제', '직배송', 4], ['새벽상회', '경기 평택시 통복동', 'C', '선결제', '방문 수령', 3],
    ['온기식당 본점', '경기 안성시 석정동', 'C', '선결제', '택배', 3], ['달맞이베이커리', '충남 천안시 동남구', 'C', '선결제', '택배', 3],
    ['카페 물결', '경기 화성시 병점동', 'C', '선결제', '택배', 3], ['별밭커피 로스터스', '경기 용인시 처인구', 'C', '선결제', '택배', 3],
    ['소담분식', '경기 오산시 궐동', 'C', '선결제', '택배', 2], ['바른찬 반찬가게', '경기 평택시 세교동', 'C', '선결제', '방문 수령', 2],
    ['느티나무식당', '충남 아산시 온천동', 'C', '선결제', '택배', 2], ['정담한식', '경기 수원시 팔달구', 'C', '선결제', '택배', 2],
    ['청마루 정육식당', '경기 평택시 안중읍', 'C', '선결제', '직배송', 2], ['봄날떡집', '경기 안성시 대덕면', 'C', '선결제', '택배', 2]
  ];
  var CONTACTS = ['김서윤', '이도현', '박지안', '최하람', '정유나', '강민재', '조은솔', '윤태오', '장소이', '임건우', '한다인', '오준서', '서예린', '신우진', '권나래', '황시우', '안채원', '송이든', '류하은', '전민호', '홍다온', '고은찬'];
  var customers = CUST_SRC.map(function (r, i) {
    return { id: 'C' + String(1001 + i), name: r[0], area: r[1], grade: r[2], terms: r[3], method: r[4], weight: r[5], contact: CONTACTS[i], owner: null };
  });
  var custBag = [];
  customers.forEach(function (c) { for (var k = 0; k < c.weight; k++) custBag.push(c); });

  var OWNERS = ['오세린', '박도윤', '임하준', '정가을'];
  customers.forEach(function (c, i) { c.owner = OWNERS[[0, 2, 1, 3, 1, 0, 3, 2, 0, 1, 3, 0, 2, 1, 0, 3, 2, 0, 1, 2, 3, 0][i]]; });
  var OPEN = ['주문 접수', '피킹 중', '출고 대기', '부분 출고'];

  var orders = [], lateSeq = 0;
  var d = new Date(2026, 10, 2);
  while (d <= TODAY) {
    var dow = d.getDay();
    if (dow !== 0) {
      var isToday = sameDay(d, TODAY);
      var n = dow === 6 ? int(8, 12) : isToday ? 41 : int(27, 38);
      var times = [];
      for (var k = 0; k < n; k++) {
        var mins = isToday ? int(8 * 60 + 2, 13 * 60 + 40) : dow === 6 ? int(8 * 60, 12 * 60 + 30) : int(8 * 60, 17 * 60 + 50);
        times.push(mins);
      }
      times.sort(function (a, b) { return a - b; });
      for (var s = 0; s < n; s++) {
        var cust = pick(custBag);
        var created = new Date(d.getFullYear(), d.getMonth(), d.getDate(), Math.floor(times[s] / 60), times[s] % 60);
        var method = rand() < 0.82 ? cust.method : pick(['택배', '화물', '직배송', '방문 수령']);
        var due = (times[s] < 13 * 60 || (d.getDate() === 2 && times[s] < 15 * 60 + 30)) && dow !== 6 ? new Date(d) : nextBiz(d);
        if (rand() < 0.08) due = nextBiz(due);
        var big = cust.grade === 'A';
        var nl = big ? int(2, 5) : int(1, 3);
        var used = {}, lines = [];
        for (var l = 0; l < nl; l++) {
          var it = pick(items);
          if (used[it.sku]) continue;
          used[it.sku] = 1;
          var q = big ? (rand() < 0.2 ? int(15, 40) : int(3, 12)) : int(1, 5);
          lines.push({ item: it, qty: q, shipped: 0, price: it.price });
        }
        var dd = dayDiff(due, TODAY), r = rand(), status;
        if (dd < 0) {
          if (r < 0.022) status = '반품';
          else if (r < 0.04) status = '취소';
          else if (dd >= -4 && (lateSeq++ % 11) === 4) status = ['출고 대기', '피킹 중', '출고 대기', '부분 출고', '출고 대기', '주문 접수'][lateSeq % 6];
          else status = '출고 완료';
        } else if (dd === 0) {
          var early = times[s] < 10 * 60 + 30 || !isToday;
          if (early) status = r < 0.74 ? '출고 완료' : r < 0.86 ? '출고 대기' : r < 0.93 ? '피킹 중' : r < 0.97 ? '부분 출고' : '주문 접수';
          else status = r < 0.2 ? '출고 완료' : r < 0.47 ? '출고 대기' : r < 0.74 ? '피킹 중' : r < 0.78 ? '부분 출고' : '주문 접수';
        } else {
          status = r < 0.78 ? '주문 접수' : r < 0.93 ? '피킹 중' : '출고 대기';
        }
        /* 피킹이 끝난 주문에는 재고가 모자란 품목이 들어 있을 수 없다 */
        if (status === '피킹 중' || status === '출고 대기') {
          lines.forEach(function (x) {
            var j = SHORT.indexOf(x.item); if (j < 0) return;
            var alt = [items[7], items[21]][j];
            if (used[alt.sku]) x.drop = 1; else { used[alt.sku] = 1; x.item = alt; x.price = alt.price; }
          });
          lines = lines.filter(function (x) { return !x.drop; });
        }
        var shippedAt = null;
        if (status === '출고 완료' || status === '반품') {
          var sd = new Date(due);
          if (dd < 0 && rand() < 0.06) sd = nextBiz(sd);
          if (sd >= TODAY && dd < 0) sd = new Date(due);
          if (sameDay(sd, TODAY)) {
            var lo = Math.max(9 * 60 + 10, sameDay(created, TODAY) ? times[s] + 50 : 0);
            var m2 = Math.min(13 * 60 + 38, int(lo, lo + 150));
            shippedAt = new Date(2026, 10, 16, Math.floor(m2 / 60), m2 % 60);
          } else {
            var m3 = sd.getDay() === 6 ? int(10 * 60, 12 * 60 + 50) : int(11 * 60, 16 * 60 + 40);
            shippedAt = new Date(sd.getFullYear(), sd.getMonth(), sd.getDate(), Math.floor(m3 / 60), m3 % 60);
          }
          lines.forEach(function (x) { x.shipped = x.qty; });
        } else if (status === '부분 출고') {
          var sh = pick(SHORT);
          lines = lines.filter(function (x) { return x.item !== sh; });
          var q2 = int(6, 14);
          lines.unshift({ item: sh, qty: q2, shipped: Math.floor(q2 / 2), price: sh.price });
          lines.forEach(function (x, i) { if (i > 0) x.shipped = x.qty; });
        }
        var qty = 0, amount = 0;
        lines.forEach(function (x) { qty += x.qty; amount += x.qty * x.price; });
        var yy = String(d.getFullYear()).slice(2) + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
        orders.push({
          no: 'SO' + yy + '-' + String(s + 1).padStart(3, '0'), created: created, cust: cust, method: method, due: due,
          status: status, lines: lines, qty: qty, amount: amount, owner: cust.owner, shippedAt: shippedAt,
          tracking: method === '택배' && shippedAt ? 'T' + String(int(52000, 58999)) + String(int(100000, 999999)) + (int(0, 0) ? '' : '') : '',
          memos: [], log: []
        });
      }
    }
    d = addDays(d, 1);
  }
  function lateDays(o) { return OPEN.indexOf(o.status) >= 0 && o.due < TODAY ? dayDiff(TODAY, o.due) : 0; }
  function at(d, h, m) { return new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m); }

  var MEMO_POOL = ['하차 시 지게차 없음. 수작업 하차 가능한 차량으로 배차 요청.', '오전 11시 이전 도착 요청.', '박스 겉면에 지점명 표기 요청.', '거래명세서 2부 동봉.', '부재 시 후문 검수대에 하차.', '파렛트 회수 필요. 기사님께 전달.', '검수 담당자 확인 서명 받을 것.'];
  var HOLD = {
    '주문 접수': ['거래처 요청으로 출고 보류. 납품 일정 다시 받기로 함.', '입금 확인 전이라 출고 보류. 확인되면 바로 피킹 지시.'],
    '피킹 중': ['로케이션 재고와 전산 수량이 달라 피킹 중단. 실사 후 재개.'],
    '출고 대기': { '화물': '화물 차량 배차가 밀려 상차하지 못함. 다음 배차에 상차.', '택배': '집하 마감 뒤에 포장이 끝남. 다음 집하에 출고.', '직배송': '거래처 휴무로 납품 연기 요청 받음. 다음 영업일 납품.', '방문 수령': '거래처가 수령하러 오지 않음. 수령 일정 다시 확인 중.' }
  };
  var LATE_WHY = { '화물': '화물 차량 마감 초과', '택배': '택배 집하 마감 초과', '직배송': '배송 차량 적재 초과', '방문 수령': '거래처 미수령' };
  orders.forEach(function (o, i) {
    if (i % 7 === 3) o.memos.push({ at: new Date(o.created.getTime() + 6 * 60000), by: o.owner, text: MEMO_POOL[(i * 3 + o.cust.name.length) % MEMO_POOL.length] });
    if (o.status === '부분 출고') o.memos.push({ at: new Date(o.created.getTime() + 95 * 60000), by: '임하준', text: o.lines[0].item.name + ' 재고 부족으로 ' + o.lines[0].shipped + '박스만 먼저 출고. 잔량은 입고 후 출고 예정이며 거래처 담당자에게 안내함.' });
    else if (lateDays(o)) {
      var h = HOLD[o.status], txt = o.status === '출고 대기' ? h[o.method] : h[i % h.length];
      o.memos.push({ at: at(o.due, 15, 12 + (i * 7) % 44), by: o.owner, text: txt });
    }
    /* 예정일보다 늦게 나간 출고에는 사유가 남는다 */
    if (o.shippedAt && dayDiff(o.shippedAt, o.due) > 0) {
      var r = rand2();
      o.lateWhy = r < 0.34 ? '재고 부족' : r < 0.62 ? LATE_WHY[o.method] : r < 0.82 ? '피킹 지연' : '거래처 요청';
    }
  });

  /* 재고: 할당 수량은 미출고 주문에서 계산한다 */
  var alloc = {};
  orders.forEach(function (o) {
    if (OPEN.indexOf(o.status) < 0) return;
    o.lines.forEach(function (x) { alloc[x.item.sku] = (alloc[x.item.sku] || 0) + (x.qty - x.shipped); });
  });
  var SUPPLIERS = { PK: '모아패키징', CP: '우림컵산업', HY: '늘솔위생', VW: '모아패키징', SP: '다정지류', CL: '세온케미칼' };
  items.forEach(function (it, i) {
    it.alloc = alloc[it.sku] || 0;
    it.safety = int(4, 14) * 10;
    it.onHand = it.alloc + it.safety + int(10, 260);
    it.supplier = SUPPLIERS[it.sku.slice(0, 2)];
    it.inbound = null;
  });
  LOW.forEach(function (it, i) {
    it.onHand = Math.max(it.alloc + 2, Math.round(it.safety * [0.35, 0.8, 0.55, 0.9, 0.2][i]));
    if (it.onHand >= it.safety) it.safety = it.onHand + 30;
    it.inbound = { date: addDays(TODAY, 1 + i % 3), qty: it.safety * 2 };
  });
  SHORT.forEach(function (it, i) {
    it.onHand = Math.max(0, Math.min(it.alloc - 6, [4, 9][i]));
    it.inbound = { date: addDays(TODAY, 1 + i), qty: it.safety * 3 };
  });

  /* 입출고 이력: 출고는 실제 출고된 주문에서, 입고·조정은 발주·실사 기록에서 */
  var moves = [];
  orders.forEach(function (o) {
    if (o.status === '부분 출고') {
      var pt = new Date(Math.min(NOW.getTime() - 20 * 60000, Math.max(o.created.getTime() + 90 * 60000, o.due.getTime() + 11 * 3600000)));
      o.partialAt = pt;
      o.lines.forEach(function (x) { if (x.shipped) moves.push({ at: pt, item: x.item, type: '출고', qty: -x.shipped, ref: o.no, who: '임하준', note: o.cust.name }); });
    }
    if (!o.shippedAt) return;
    o.lines.forEach(function (x) { moves.push({ at: o.shippedAt, item: x.item, type: '출고', qty: -x.qty, ref: o.no, who: o.owner, note: o.cust.name }); });
    if (o.status === '반품') {
      var x0 = o.lines[0], rq = Math.max(1, Math.floor(x0.qty / 2));
      var ra = new Date(o.shippedAt.getTime() + 2 * DAY + 3600000);
      if (ra.getDay() === 0) ra = new Date(ra.getTime() + DAY);
      if (ra > NOW) ra = new Date(NOW.getTime() - 3600000);
      o.returnAt = ra; o.returnQty = rq;
      moves.push({ at: ra, item: x0.item, type: '반품 입고', qty: rq, ref: o.no, who: '정가을', note: o.cust.name });
    }
  });
  items.forEach(function (it, i) {
    var cnt = int(2, 4);
    for (var k = 0; k < cnt; k++) {
      var day = addDays(TODAY, -int(1, 14));
      if (day.getDay() === 0) day = addDays(day, 1);
      var t = new Date(day.getFullYear(), day.getMonth(), day.getDate(), int(8, 10), int(0, 59));
      if (t > NOW) t = new Date(NOW.getTime() - (40 + k * 17) * 60000);
      moves.push({ at: t, item: it, type: '입고', qty: int(4, 20) * 10, ref: 'PO' + String(day.getMonth() + 1).padStart(2, '0') + String(day.getDate()).padStart(2, '0') + '-' + String(int(1, 9)).padStart(2, '0'), who: '정가을', note: it.supplier });
    }
    if (i % 6 === 1) {
      var ad = addDays(TODAY, -int(2, 9)); if (ad.getDay() === 0) ad = addDays(ad, 1);
      moves.push({ at: new Date(ad.getFullYear(), ad.getMonth(), ad.getDate(), 17, int(10, 50)), item: it, type: '실사 조정', qty: -int(1, 3), ref: '실사', who: '박도윤', note: '파손' });
    }
  });

  /* ---- 화면에서 바꾼 내용 보관 ---- */
  var KEY = 'chagok.work.1', ME = '오세린', extra = [];
  function itemOf(sku) { for (var i = 0; i < items.length; i++) if (items[i].sku === sku) return items[i]; return null; }
  function orderOf(no) { for (var i = 0; i < orders.length; i++) if (orders[i].no === no) return orders[i]; return null; }
  function ms(d) { return d ? d.getTime() : null; }
  function dt(n) { return n ? new Date(n) : null; }
  function pack(o) {
    return { no: o.no, created: ms(o.created), cust: o.cust.id, method: o.method, due: ms(o.due), status: o.status, owner: o.owner,
      shippedAt: ms(o.shippedAt), partialAt: ms(o.partialAt), tracking: o.tracking, lateWhy: o.lateWhy || '',
      lines: o.lines.map(function (x) { return [x.item.sku, x.qty, x.shipped, x.price]; }),
      memos: o.memos.map(function (m) { return [ms(m.at), m.by, m.text]; }), log: o.log.map(function (l) { return [l.t, ms(l.at), l.s, l.q]; }) };
  }
  function unpack(p) {
    var o = orderOf(p.no);
    if (!o) {
      o = { no: p.no, created: dt(p.created), cust: customers.filter(function (c) { return c.id === p.cust; })[0], due: dt(p.due), owner: p.owner, lines: [], qty: 0, amount: 0 };
      p.lines.forEach(function (l) { o.lines.push({ item: itemOf(l[0]), qty: l[1], shipped: 0, price: l[3] }); o.qty += l[1]; o.amount += l[1] * l[3]; });
      orders.push(o);
    }
    o.method = p.method; o.status = p.status; o.shippedAt = dt(p.shippedAt); o.partialAt = dt(p.partialAt); o.tracking = p.tracking; o.lateWhy = p.lateWhy; o.dirty = 1;
    p.lines.forEach(function (l, i) { if (o.lines[i]) o.lines[i].shipped = l[2]; });
    o.memos = p.memos.map(function (m) { return { at: dt(m[0]), by: m[1], text: m[2] }; });
    o.log = p.log.map(function (l) { return { t: l[0], at: dt(l[1]), s: l[2], q: l[3] }; });
  }
  function save() {
    try {
      sessionStorage.setItem(KEY, JSON.stringify({
        orders: orders.filter(function (o) { return o.dirty; }).map(pack),
        items: items.map(function (i) { return [i.sku, i.onHand, i.alloc]; }),
        moves: extra.map(function (m) { return [ms(m.at), m.item.sku, m.type, m.qty, m.ref, m.who, m.note]; })
      }));
    } catch (e) { /* 저장소를 쓸 수 없으면 이 화면 안에서만 유지된다 */ }
  }
  (function load() {
    try {
      if (/[?&]reset\b/.test(location.search)) { sessionStorage.removeItem(KEY); return; }
      var raw = sessionStorage.getItem(KEY); if (!raw) return;
      var st = JSON.parse(raw);
      st.orders.forEach(unpack);
      st.items.forEach(function (r) { var it = itemOf(r[0]); if (it) { it.onHand = r[1]; it.alloc = r[2]; } });
      st.moves.forEach(function (m) { var mv = { at: dt(m[0]), item: itemOf(m[1]), type: m[2], qty: m[3], ref: m[4], who: m[5], note: m[6] }; extra.push(mv); moves.push(mv); });
    } catch (e) { /* 읽지 못하면 기준 데이터 그대로 */ }
  })();
  moves.sort(function (a, b) { return b.at - a.at || (extra.indexOf(b) - extra.indexOf(a)); });

  /* ---- 처리 ---- */
  function addMove(m) { extra.push(m); moves.unshift(m); }
  function left(x) { return x.qty - x.shipped; }
  function trackNo(o) { var h = 0; for (var i = 0; i < o.no.length; i++) h = (h * 31 + o.no.charCodeAt(i)) % 6999999; return 'T' + (52000 + h % 6999) + String(100000 + (h * 7) % 899999); }
  function shortOf(o) { return o.lines.filter(function (x) { return left(x) > x.item.onHand; }); }
  function close(o) { o.status = '출고 완료'; o.shippedAt = new Date(NOW); if (o.method === '택배' && !o.tracking) o.tracking = trackNo(o); }
  /* 남은 수량을 모두 출고한다. 현재고가 모자라면 아무것도 하지 않고 false */
  function ship(o) {
    if (OPEN.indexOf(o.status) < 0 || shortOf(o).length) return false;
    o.lines.forEach(function (x) {
      var r = left(x); if (!r) return;
      x.item.onHand -= r; x.item.alloc -= r; x.shipped = x.qty;
      addMove({ at: new Date(NOW), item: x.item, type: '출고', qty: -r, ref: o.no, who: ME, note: o.cust.name });
    });
    close(o); o.dirty = 1; save(); return true;
  }
  function shipLine(o, x, q) {
    x.shipped += q; x.item.onHand -= q; x.item.alloc -= q;
    addMove({ at: new Date(NOW), item: x.item, type: '출고', qty: -q, ref: o.no, who: ME, note: o.cust.name });
    var full = o.lines.every(function (y) { return left(y) === 0; });
    o.log.push({ t: full ? '잔량 출고' : '부분 출고 (추가)', at: new Date(NOW), s: x.item.name + ' ' + q + '박스 출고, 처리 ' + ME, q: q });
    if (full) close(o);
    o.dirty = 1; save(); return full;
  }
  /* 처리 중인 주문끼리의 상태 이동과 취소 */
  function setStatus(o, s) {
    if (OPEN.indexOf(o.status) < 0 || o.status === s) return false;
    if (s === '취소') o.lines.forEach(function (x) { x.item.alloc -= left(x); });
    o.status = s; o.dirty = 1; save(); return true;
  }
  function addOrder(cust, item, q, method, due) {
    var seq = orders.filter(function (o) { return sameDay(o.created, TODAY); }).length + 1;
    var o = { no: 'SO261116-' + String(seq).padStart(3, '0'), created: new Date(NOW), cust: cust, method: method, due: due, status: '주문 접수',
      lines: [{ item: item, qty: q, shipped: 0, price: item.price }], qty: q, amount: q * item.price, owner: ME, shippedAt: null, tracking: '', memos: [], log: [], dirty: 1 };
    orders.push(o); item.alloc += q; save(); return o;
  }
  function addMemo(o, text) { o.memos.push({ at: new Date(NOW), by: ME, text: text }); o.dirty = 1; save(); }
  function adjust(item, type, after, reason, memo) {
    var diff = after - item.onHand;
    addMove({ at: new Date(NOW), item: item, type: type, qty: diff, ref: reason, who: ME, note: memo || (reason === '발주 입고' ? item.supplier : '') });
    item.onHand = after; save(); return diff;
  }
  /* 최근 2주(영업일 기준) 주문 출고량으로 본 하루 평균과 재고 일수 */
  var BIZ = 0; for (var bd = addDays(TODAY, -13); bd <= TODAY; bd = addDays(bd, 1)) if (bd.getDay() !== 0) BIZ++;
  function cover(item) {
    var from = addDays(TODAY, -13), out = 0;
    moves.forEach(function (m) { if (m.item === item && m.qty < 0 && m.at >= from && /^SO/.test(m.ref)) out -= m.qty; });
    var daily = out / BIZ, av = Math.max(0, item.onHand - item.alloc);
    return { daily: daily, days: daily ? av / daily : Infinity };
  }

  return {
    NOW: NOW, TODAY: TODAY, items: items, customers: customers, orders: orders, moves: moves, OPEN: OPEN, OWNERS: OWNERS, ME: ME,
    STATUSES: ['주문 접수', '피킹 중', '출고 대기', '부분 출고', '출고 완료', '반품', '취소'],
    METHODS: ['택배', '화물', '직배송', '방문 수령'],
    CUTOFF: { '택배': '16:00', '화물': '14:30', '직배송': '15:00', '방문 수령': '18:00' },
    lateDays: lateDays, sameDay: sameDay, dayDiff: dayDiff, addDays: addDays,
    ship: ship, shipLine: shipLine, shortOf: shortOf, setStatus: setStatus, addOrder: addOrder, addMemo: addMemo, adjust: adjust, cover: cover, itemOf: itemOf, orderOf: orderOf
  };
})();
