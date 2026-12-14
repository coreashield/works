/* 도큐플로우 AI — 정적 시연본. 실제 AI 호출 없이 샘플 3종의 준비된 추출 결과로 동작한다. */
(function () {
  'use strict';

  var LOW = 75, MID = 90;
  var fmt = function (n) { return Number(n).toLocaleString('ko-KR'); };
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };

  /* ───────── 샘플 데이터: [값, AI 신뢰도] ───────── */
  var SAMPLES = [
    {
      id: 'statement', kind: '거래명세서', file: '거래명세서_스캔.jpg · 스캔 이미지 1쪽',
      head: {
        'sup.name': ['(주)가온누리포장', 97], 'sup.biz': ['000-81-12345', 95],
        'buy.name': ['도담상회', 93], 'buy.biz': ['000-45-67890', 86], 'date': ['2026-11-18', 71]
      },
      rows: [
        { name: ['골판지 박스 A형', 98], spec: ['400×300×250', 96], qty: [120, 97], price: [1850, 98], supply: [222000, 98], tax: [22200, 97] },
        { name: ['완충 에어캡 롤', 96], spec: ['1m×50m', 84], qty: [15, 95], price: [12400, 97], supply: [186000, 98], tax: [18600, 96] },
        { name: ['OPP 테이프', 97], spec: ['48mm×80m', 93], qty: [50, 58], price: [1150, 96], supply: [69000, 97], tax: [6900, 95],
          raw: { qty: '<span class="smudge">60</span>' } },
        { name: ['스트레치 필름', 95], spec: ['500mm×300m', 92], qty: [24, 96], price: [9800, 97], supply: [235200, 98], tax: [23520, 96] }
      ],
      totals: { supply: [712200, 97], tax: [71220, 96], total: [783420, 98] },
      lows: { 'date': '일(日) 자리 인쇄가 흐림', 'r2.qty': '얼룩으로 숫자가 번짐' },
      preview: pvScan
    },
    {
      id: 'tax-invoice', kind: '전자세금계산서', file: '세금계산서_11월.pdf · PDF 1쪽',
      head: {
        'sup.name': ['(주)모아랩시스템', 99], 'sup.biz': ['000-86-24680', 99],
        'buy.name': ['(주)새결물류', 99], 'buy.biz': ['000-87-13579', 98], 'date': ['2026-11-30', 99]
      },
      rows: [
        { name: ['서버 호스팅(11월)', 98], spec: ['4vCPU·8GB', 88], qty: [1, 99], price: [380000, 99], supply: [380000, 99], tax: [38000, 99] },
        { name: ['유지보수 기술지원', 99], spec: ['월 정기', 97], qty: [1, 99], price: [450000, 73], supply: [450000, 98], tax: [45000, 99],
          raw: { price: '450.000' } },
        { name: ['추가 스토리지', 99], spec: ['100GB', 96], qty: [5, 98], price: [12000, 99], supply: [60000, 99], tax: [6000, 99] }
      ],
      totals: { supply: [890000, 99], tax: [89000, 99], total: [979000, 99] },
      lows: { 'r1.price': '쉼표 자리에 마침표가 찍힘 (450.000)' },
      preview: pvPdf
    },
    {
      id: 'order', kind: '발주서 (엑셀 시트 3개 병합)', file: '11월_발주서.xlsx · 시트 3개',
      head: {
        'sup.name': ['한울정밀부품(주)', 99], 'sup.biz': ['000-88-11223', 99],
        'buy.name': ['(주)두레기공', 99], 'buy.biz': ['000-85-44556', 99], 'date': ['2026-11-27', 88]
      },
      rows: [
        { from: '1공장', name: ['육각 볼트 M8', 99], spec: ['M8×25 SUS', 98], qty: [2000, 99], price: [85, 99], supply: [170000, 99], tax: [17000, 99] },
        { from: '1공장', name: ['평와셔', 99], spec: ['M8 SUS', 98], qty: [2000, 99], price: [23, 99], supply: [46000, 99], tax: [4600, 99] },
        { from: '1공장', name: ['스프링 핀', 99], spec: ['Ø4×20', 97], qty: [750, 74], price: [37, 99], supply: [27750, 99], tax: [2775, 99],
          raw: { qty: '750 EA', qtyTxt: true } },
        { from: '2공장', name: ['수용성 절삭유', 99], spec: ['20L', 98], qty: [7, 99], price: [41275, 99], supply: [288925, 99], tax: [28892, 99] },
        { from: '2공장', name: ['엔드밀 4날', 99], spec: ['Ø10 초경', 96], qty: [12, 99], price: [32000, 66], supply: [384000, 99], tax: [38400, 99],
          raw: { price: '32,OOO', priceTxt: true } }
      ],
      totals: { supply: [916675, 99], tax: [91667, 99], total: [1008342, 99] },
      lows: { 'r2.qty': '숫자와 단위가 섞인 텍스트 셀 (750 EA)', 'r4.price': '숫자 0 대신 영문 O가 입력됨 (32,OOO)' },
      preview: pvXls
    }
  ];

  var HEAD_LABEL = { 'sup.name': '공급자 상호', 'sup.biz': '공급자 사업자번호', 'buy.name': '공급받는자 상호', 'buy.biz': '공급받는자 사업자번호', 'date': '작성일' };
  var COL_LABEL = { name: '품목', spec: '규격', qty: '수량', price: '단가', supply: '공급가액', tax: '부가세' };
  var TOT_LABEL = { 't.supply': '공급가액 합계', 't.tax': '부가세', 't.total': '합계' };

  function labelOf(key) {
    if (HEAD_LABEL[key]) return HEAD_LABEL[key];
    if (TOT_LABEL[key]) return TOT_LABEL[key];
    var m = /^r(\d+)\.(\w+)$/.exec(key);
    return m ? (Number(m[1]) + 1) + '행 ' + COL_LABEL[m[2]] : key;
  }

  /* ───────── 원본 문서 그리기 ───────── */
  function at(key) { return 'data-src="' + key + '" tabindex="0" aria-label="원본에서 읽은 자리: ' + labelOf(key) + '"'; }
  function sp(key, html) { return '<span ' + at(key) + '>' + html + '</span>'; }
  function rawOr(row, f) { return row.raw && row.raw[f] != null ? row.raw[f] : (typeof row[f][0] === 'number' ? fmt(row[f][0]) : esc(row[f][0])); }

  function pvScan(s) {
    var h = s.head, body = '';
    s.rows.forEach(function (r, i) {
      body += '<tr><td class="c">' + (i + 1) + '</td><td ' + at('r' + i + '.name') + '>' + rawOr(r, 'name') + '</td><td ' + at('r' + i + '.spec') + '>' + rawOr(r, 'spec') +
        '</td><td class="n" ' + at('r' + i + '.qty') + '>' + rawOr(r, 'qty') + '</td><td class="n" ' + at('r' + i + '.price') + '>' + rawOr(r, 'price') +
        '</td><td class="n" ' + at('r' + i + '.supply') + '>' + rawOr(r, 'supply') + '</td><td class="n" ' + at('r' + i + '.tax') + '>' + rawOr(r, 'tax') + '</td></tr>';
    });
    body += '<tr><td></td><td></td><td></td><td></td><td></td><td></td><td></td></tr>';
    return '<div class="doc scan"><div class="scan-paper">' +
      '<h3>거래명세서</h3><p class="copy">(공급받는자 보관용)</p>' +
      '<div class="scan-top">' +
        '<div class="sbox"><div class="cap">공급받는자</div>' +
          '<div class="r"><span>상호</span><span>' + sp('buy.name', esc(h['buy.name'][0])) + ' 귀하</span></div>' +
          '<div class="r"><span>등록번호</span><span>' + sp('buy.biz', h['buy.biz'][0]) + '</span></div>' +
          '<div class="r"><span>작성일</span><span>' + sp('date', '2026. 11. 1<span class="faded">8</span>') + '</span></div>' +
        '</div>' +
        '<div class="sbox"><div class="cap">공급자</div>' +
          '<div class="r"><span>등록번호</span><span>' + sp('sup.biz', h['sup.biz'][0]) + '</span></div>' +
          '<div class="r"><span>상호</span><span>' + sp('sup.name', esc(h['sup.name'][0])) + '</span></div>' +
          '<div class="r"><span>업태</span><span>제조 · 포장재</span></div>' +
        '</div>' +
      '</div>' +
      '<div class="sumline"><span>합계금액 (부가세 포함)</span>' + sp('t.total', '₩ ' + fmt(s.totals.total[0])) + '</div>' +
      '<table><colgroup><col style="width:24px"><col><col style="width:76px"><col style="width:36px"><col style="width:48px"><col style="width:58px"><col style="width:50px"></colgroup>' +
      '<thead><tr><th>No</th><th>품목</th><th>규격</th><th>수량</th><th>단가</th><th>공급가액</th><th>세액</th></tr></thead>' +
      '<tbody>' + body + '</tbody>' +
      '<tfoot><tr><td colspan="5" class="c">합 계</td><td class="n" ' + at('t.supply') + '>' + fmt(s.totals.supply[0]) + '</td><td class="n" ' + at('t.tax') + '>' + fmt(s.totals.tax[0]) + '</td></tr></tfoot></table>' +
      '<p class="sign">인수자 ____________ (인)</p>' +
      '</div></div>';
  }

  function pvPdf(s) {
    var h = s.head, body = '';
    s.rows.forEach(function (r, i) {
      body += '<tr><td class="c">11/30</td><td ' + at('r' + i + '.name') + '>' + rawOr(r, 'name') + '</td><td ' + at('r' + i + '.spec') + '>' + rawOr(r, 'spec') +
        '</td><td class="n" ' + at('r' + i + '.qty') + '>' + rawOr(r, 'qty') + '</td><td class="n" ' + at('r' + i + '.price') + '>' + rawOr(r, 'price') +
        '</td><td class="n" ' + at('r' + i + '.supply') + '>' + rawOr(r, 'supply') + '</td><td class="n" ' + at('r' + i + '.tax') + '>' + rawOr(r, 'tax') + '</td></tr>';
    });
    body += '<tr><td></td><td></td><td></td><td></td><td></td><td></td><td></td></tr>';
    function box(cls, side, p) {
      return '<div class="pbox ' + cls + '"><div class="side">' + side + '</div><div>' +
        '<div class="r"><span>등록번호</span><span>' + sp(p + '.biz', h[p + '.biz'][0]) + '</span></div>' +
        '<div class="r"><span>상호</span><span>' + sp(p + '.name', esc(h[p + '.name'][0])) + '</span></div>' +
        '<div class="r"><span>사업장</span><span>예시시 샘플구 보기로 ' + (p === 'sup' ? '12' : '34') + '</span></div>' +
        '<div class="r"><span>업태</span><span>' + (p === 'sup' ? '정보통신 · 호스팅' : '운수 · 창고') + '</span></div>' +
        '</div></div>';
    }
    return '<div class="doc pdf">' +
      '<div class="pdf-title"><h3>전자세금계산서</h3><span>(공급받는자 보관용)<br>승인번호 00000000-샘플-00000001</span></div>' +
      '<div class="pdf-parties">' + box('sup', '공급자', 'sup') + box('buy', '공급받는자', 'buy') + '</div>' +
      '<table><colgroup><col style="width:33%"><col style="width:34%"><col></colgroup>' +
      '<thead><tr><th>작성일자</th><th>공급가액</th><th>세액</th></tr></thead>' +
      '<tbody><tr><td class="c" ' + at('date') + '>' + h.date[0] + '</td><td class="n" ' + at('t.supply') + '>' + fmt(s.totals.supply[0]) + '</td><td class="n" ' + at('t.tax') + '>' + fmt(s.totals.tax[0]) + '</td></tr></tbody></table>' +
      '<table><colgroup><col style="width:34px"><col><col style="width:70px"><col style="width:32px"><col style="width:58px"><col style="width:62px"><col style="width:52px"></colgroup>' +
      '<thead><tr><th>월일</th><th>품목</th><th>규격</th><th>수량</th><th>단가</th><th>공급가액</th><th>세액</th></tr></thead>' +
      '<tbody>' + body + '</tbody></table>' +
      '<div class="claim"><span>합계금액</span>' + sp('t.total', fmt(s.totals.total[0]) + ' 원') + '<span>이 금액을 청구함</span></div>' +
      '<p class="fine">시연용으로 그린 문서입니다. 상호와 등록번호는 실제와 관계없는 예시입니다.</p>' +
      '</div>';
  }

  function pvXls(s) {
    var h = s.head, COLS = ['A', 'B', 'C', 'D', 'E', 'F'];
    function cell(t, cls, key) { return '<div' + (cls ? ' class="' + cls + '"' : '') + (key ? ' ' + at(key) : '') + '>' + (t == null ? '' : t) + '</div>'; }
    function grid(rows) {
      var out = '<div class="h"></div>';
      COLS.forEach(function (c) { out += '<div class="h">' + c + '</div>'; });
      for (var i = 0; i < 10; i++) {
        var r = rows[i] || [];
        out += '<div class="h">' + (i + 1) + '</div>';
        if (r.span) { out += '<div class="span">' + r.span + '</div>'; continue; }
        for (var j = 0; j < 6; j++) out += r[j] || '<div></div>';
      }
      return '<div class="grid">' + out + '</div>';
    }
    function itemSheet(name, title, date) {
      var rows = [{ span: title }, [cell('발주일'), cell(date)], [cell('품목', 'th'), cell('규격', 'th'), cell('수량', 'th'), cell('단가', 'th'), cell('금액', 'th'), cell('세액', 'th')]];
      var ss = 0, st = 0;
      s.rows.forEach(function (r, i) {
        if (r.from !== name) return;
        var k = 'r' + i + '.';
        ss += r.supply[0]; st += r.tax[0];
        rows.push([cell(rawOr(r, 'name'), '', k + 'name'), cell(rawOr(r, 'spec'), '', k + 'spec'),
          cell(rawOr(r, 'qty'), r.raw && r.raw.qtyTxt ? 'txt' : 'n', k + 'qty'), cell(rawOr(r, 'price'), r.raw && r.raw.priceTxt ? 'txt' : 'n', k + 'price'),
          cell(rawOr(r, 'supply'), 'n', k + 'supply'), cell(rawOr(r, 'tax'), 'n', k + 'tax')]);
      });
      rows.push([cell('소계', 'b'), cell(), cell(), cell(), cell(fmt(ss), 'n b'), cell(fmt(st), 'n b')]);
      return grid(rows);
    }
    var sum = grid([
      { span: '11월 발주 요약' },
      [cell('발주처'), cell(esc(h['buy.name'][0]), '', 'buy.name')],
      [cell('사업자번호'), cell(h['buy.biz'][0], '', 'buy.biz')],
      [cell('공급사'), cell(esc(h['sup.name'][0]), '', 'sup.name')],
      [cell('사업자번호'), cell(h['sup.biz'][0], '', 'sup.biz')],
      [cell('작성일'), cell('26.11.27', '', 'date')],
      [cell('공급가액 합계'), cell(fmt(s.totals.supply[0]), 'n', 't.supply')],
      [cell('부가세'), cell(fmt(s.totals.tax[0]), 'n', 't.tax')],
      [cell('합계', 'b'), cell(fmt(s.totals.total[0]), 'n b', 't.total')]
    ]);
    var names = ['1공장', '2공장', '요약'];
    var panels = [itemSheet('1공장', '발주서 (1공장)', '26.11.27'), itemSheet('2공장', '발주서 (2공장)', '26.11.27'), sum];
    var out = '<div class="doc xls"><div class="xls-bar"><b>11월_발주서.xlsx</b><span class="fx" id="xlsFx">시트 3개 · 병합 대상 1공장 + 2공장</span></div>';
    panels.forEach(function (p, i) { out += '<div class="sheet" role="tabpanel" id="sheet' + i + '" aria-label="' + names[i] + ' 시트"' + (i ? ' hidden' : '') + '>' + p + '</div>'; });
    out += '<div class="tabs" role="tablist" aria-label="시트">';
    names.forEach(function (n, i) { out += '<button type="button" role="tab" data-sheet="' + i + '" aria-controls="sheet' + i + '" aria-selected="' + (i ? 'false' : 'true') + '">' + n + '</button>'; });
    out += '<span class="merge">1공장 3행 + 2공장 2행 → 결과 5행</span></div></div>';
    return out;
  }

  /* ───────── 상태 ───────── */
  var S = null;       // { s, f: {key: {v, o, c, st}} }  st: ai | confirmed | edited
  var els = {};       // key -> { root, v, b }
  var token = 0;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  function makeState(s) {
    var f = {};
    function put(k, pair) { f[k] = { v: pair[0], o: pair[0], c: pair[1], st: 'ai' }; }
    Object.keys(s.head).forEach(function (k) { put(k, s.head[k]); });
    s.rows.forEach(function (r, i) { ['name', 'spec', 'qty', 'price', 'supply', 'tax'].forEach(function (c) { put('r' + i + '.' + c, r[c]); }); });
    put('t.supply', s.totals.supply); put('t.tax', s.totals.tax); put('t.total', s.totals.total);
    return { s: s, f: f };
  }

  function calc() {
    var rows = [], ss = 0, st = 0;
    S.s.rows.forEach(function (r, i) {
      var supply = S.f['r' + i + '.qty'].v * S.f['r' + i + '.price'].v;
      var tax = Math.floor(supply / 10);
      rows.push({ supply: supply, tax: tax }); ss += supply; st += tax;
    });
    return { rows: rows, supply: ss, tax: st, total: ss + st };
  }
  function isLow(k) { return S.f[k].c < LOW; }
  function lowKeys() { return Object.keys(S.s.lows); }
  function openLows() { return lowKeys().filter(function (k) { return S.f[k].st === 'ai'; }); }

  /* ───────── 화면: 처음 ───────── */
  function renderEmpty() {
    $('fileName').textContent = '';
    $('stage').className = 'stage';
    $('stage').innerHTML = '<div class="empty-doc"><strong>아직 연 문서가 없습니다</strong><span>위에서 샘플 문서를 고르면 여기에 원본이 열립니다.</span></div>';
    $('deskTip').textContent = '';
    $('result').innerHTML =
      '<div class="res-head"><h2>추출 결과</h2></div>' +
      '<ol class="steps">' +
      '<li><span class="k">1</span><div><b>샘플 문서 고르기</b><span>문서를 읽어 거래처, 작성일, 품목 행, 합계를 표로 옮깁니다.</span></div></li>' +
      '<li><span class="k">2</span><div><b>원본과 맞춰 보기</b><span>칸을 가리키면 원본의 어느 자리에서 읽었는지 선으로 이어집니다. 신뢰도가 낮은 칸은 확인하거나 수량·단가를 고칩니다.</span></div></li>' +
      '<li><span class="k">3</span><div><b>합계가 맞으면 내려받기</b><span>문서에 적힌 합계와 다시 계산한 합계가 같아지면 CSV로 받습니다.</span></div></li>' +
      '</ol>';
  }

  /* ───────── 화면: 분석 ───────── */
  function selectSample(i) {
    var my = ++token, s = SAMPLES[i];
    clearLink();
    S = null; els = {};
    [].forEach.call(document.querySelectorAll('.sample'), function (b) { b.setAttribute('aria-pressed', String(Number(b.dataset.i) === i)); });
    $('fileName').textContent = s.file;
    var stage = $('stage');
    stage.className = 'stage';
    stage.innerHTML = '<div class="doc-wrap" id="docWrap">' + s.preview(s) + (reduce.matches ? '' : '<div class="scanline"></div>') + '</div>';
    fit();
    $('deskTip').textContent = '';
    $('result').innerHTML = '<div class="res-head"><h2>추출 결과</h2></div><div class="progress"><p>문서를 읽는 중입니다…</p><div><i></i></div></div>';
    setRail(null);
    setTimeout(function () {
      if (my !== token) return;
      var line = stage.querySelector('.scanline'); if (line) line.remove();
      S = makeState(s);
      stage.classList.add('is-read');
      lowKeys().forEach(function (k) { var e = srcEl(k); if (e) e.classList.add('src-low'); });
      $('deskTip').textContent = s.id === 'order'
        ? '아래 시트 탭을 바꿔 볼 수 있습니다. 주황 점선은 AI가 확신하지 못한 칸입니다.'
        : '주황 점선은 AI가 확신하지 못한 칸입니다. 칸을 가리키면 추출 결과와 선으로 이어집니다.';
      buildResult();
      refresh();
    }, reduce.matches ? 120 : 600);
  }

  function fit() {
    var wrap = $('docWrap'); if (!wrap) return;
    var doc = wrap.querySelector('.doc');
    var avail = $('stage').clientWidth;
    var sc = Math.min(1.25, avail / 460);
    doc.style.transform = 'scale(' + sc + ')';
    wrap.style.width = Math.floor(460 * sc) + 'px';
    wrap.style.height = Math.ceil(doc.offsetHeight * sc) + 'px';
  }

  /* ───────── 화면: 결과 ───────── */
  function fieldHtml(k, cls) {
    return '<div class="f ' + (cls || '') + '" data-key="' + k + '" tabindex="0"><span class="f-l">' + (cls && cls.indexOf('tot') > -1 ? TOT_LABEL[k] : HEAD_LABEL[k]) +
      '</span><span class="f-v"></span><span class="badge"></span></div>';
  }

  function buildResult() {
    var s = S.s, h = '';
    h += '<div class="res-head"><h2>' + esc(s.kind) + '</h2><span class="res-count" id="resCount"></span></div>';
    h += '<p class="legend"><span>칸마다 붙은 %는 AI 신뢰도입니다.</span><span class="badge b-hi">90% 이상</span><span class="badge b-mid">75~89%</span><span class="badge b-low">74% 이하 확인 필요</span></p>';
    h += '<div class="review" id="review"><h3 id="reviewTitle"></h3><ul>';
    lowKeys().forEach(function (k) {
      h += '<li class="f rv" data-key="' + k + '" tabindex="0"><span class="w">' + labelOf(k) + '</span><span class="why"></span><span class="act"></span></li>';
    });
    h += '</ul></div>';
    h += '<div class="parties">' + fieldHtml('sup.name') + fieldHtml('buy.name') + fieldHtml('sup.biz') + fieldHtml('buy.biz') + fieldHtml('date', 'wide') + '</div>';
    h += '<div class="tbl-scroll" id="tblScroll" tabindex="-1"><table class="items"><caption class="sr" style="position:absolute;left:-9999px">품목 표. 수량과 단가는 고칠 수 있습니다.</caption>' +
      '<colgroup><col><col style="width:118px"><col style="width:96px"><col style="width:104px"><col style="width:104px"><col style="width:96px"></colgroup>' +
      '<thead><tr><th scope="col">품목</th><th scope="col">규격</th><th scope="col" class="num">수량 <small>(수정 가능)</small></th><th scope="col" class="num">단가 <small>(수정 가능)</small></th><th scope="col" class="num">공급가액</th><th scope="col" class="num">부가세</th></tr></thead><tbody>';
    s.rows.forEach(function (r, i) {
      var k = 'r' + i + '.';
      h += '<tr>';
      ['name', 'spec'].forEach(function (c) {
        h += '<td class="f" data-key="' + k + c + '" tabindex="0"><span class="v"></span>' + '<span class="badge"></span></td>';
      });
      ['qty', 'price'].forEach(function (c) {
        h += '<td class="f num" data-key="' + k + c + '"><button type="button" class="ed v" data-edit="' + k + c + '" aria-label="' + (i + 1) + '행 ' + COL_LABEL[c] + ' 고치기"></button><span class="badge"></span></td>';
      });
      ['supply', 'tax'].forEach(function (c) {
        h += '<td class="f num" data-key="' + k + c + '" tabindex="0"><span class="v"></span><span class="badge"></span></td>';
      });
      h += '</tr>';
    });
    h += '</tbody></table></div>';
    h += '<p class="hint info" id="editHint" role="alert">수량·단가 칸을 누르거나 Enter로 고칩니다. Enter로 반영, Esc로 취소.</p>';
    h += '<div class="totals">' + fieldHtml('t.supply', 'tot') + fieldHtml('t.tax', 'tot') + fieldHtml('t.total', 'tot grand') + '</div>';
    h += '<p class="mismatch" id="mismatch"></p>';
    $('result').innerHTML = h;

    els = {};
    [].forEach.call($('result').querySelectorAll('.f[data-key]:not(.rv)'), function (root) {
      els[root.dataset.key] = { root: root, v: root.querySelector('.v, .f-v'), b: root.querySelector('.badge') };
    });
    [].forEach.call($('result').querySelectorAll('.items td.f'), function (td) {
      var k = td.dataset.key, m = /^r(\d+)\.name$/.exec(k);
      if (m && s.rows[m[1]].from) td.dataset.from = s.rows[m[1]].from;
    });
  }

  function badgeFor(k, c) {
    var f = S.f[k], m = /^r(\d+)\.(supply|tax)$/.exec(k), calcVal = null;
    if (m) calcVal = c.rows[m[1]][m[2]];
    else if (k === 't.supply') calcVal = c.supply;
    else if (k === 't.tax') calcVal = c.tax;
    else if (k === 't.total') calcVal = c.total;
    if (calcVal !== null) {
      if (calcVal !== f.v) return ['b-err', '문서 ' + fmt(f.v)];
    } else {
      if (f.st === 'edited') return ['b-edit', '직접 수정'];
      if (f.st === 'confirmed') return ['b-ok', '확인함'];
      if (f.c < LOW) return ['b-low', f.c + '% 확인 필요'];
    }
    return [f.c < MID ? 'b-mid' : 'b-hi', f.c + '%'];
  }

  function valueFor(k, c) {
    var f = S.f[k], m = /^r(\d+)\.(supply|tax)$/.exec(k);
    if (m) return fmt(c.rows[m[1]][m[2]]);
    if (k === 't.supply') return fmt(c.supply) + '원';
    if (k === 't.tax') return fmt(c.tax) + '원';
    if (k === 't.total') return fmt(c.total) + '원';
    return typeof f.v === 'number' ? fmt(f.v) : f.v;
  }

  function refresh() {
    var c = calc(), s = S.s;
    Object.keys(els).forEach(function (k) {
      var e = els[k], val = valueFor(k, c), b = badgeFor(k, c);
      if (e.v.dataset.from !== undefined) { /* noop */ }
      var fromTag = e.root.dataset.from ? '<span class="from">' + e.root.dataset.from + '</span>' : '';
      var html = esc(val) + fromTag;
      if (e.v.innerHTML !== html) e.v.innerHTML = html;
      var sig = b[0] + '|' + b[1];
      if (e.b.dataset.sig !== sig) {
        e.b.dataset.sig = sig; e.b.className = 'badge ' + b[0]; e.b.textContent = b[1];
        e.b.title = b[0] === 'b-err' ? '문서에 적힌 값과 계산한 값이 다릅니다' : (b[0] === 'b-edit' || b[0] === 'b-ok' ? '' : 'AI 신뢰도');
      }
    });

    // 확인 필요 목록
    var open = openLows();
    [].forEach.call($('result').querySelectorAll('.rv'), function (li) {
      var k = li.dataset.key, f = S.f[k], act = li.querySelector('.act');
      var read = typeof f.o === 'number' ? fmt(f.o) : f.o;
      li.querySelector('.why').textContent = s.lows[k] + ' · AI 판독 ' + read + (f.st === 'edited' ? ' → ' + fmt(f.v) : '');
      if (act.dataset.sig !== f.st) {
        var had = act.contains(document.activeElement);
        act.dataset.sig = f.st;
        act.innerHTML = f.st === 'ai'
          ? '<button type="button" class="btn-confirm" data-confirm="' + k + '" aria-label="' + labelOf(k) + ' 확인함으로 표시">확인함</button>'
          : '<span class="badge ' + (f.st === 'edited' ? 'b-edit' : 'b-ok') + '">' + (f.st === 'edited' ? '직접 수정' : '확인함') + '</span>';
        if (had) li.focus();
      }
    });
    $('review').classList.toggle('done', open.length === 0);
    $('reviewTitle').textContent = open.length ? '확인이 필요한 칸 ' + open.length + '개' : '확인이 필요한 칸을 모두 처리했습니다';
    $('resCount').textContent = '추출한 칸 ' + Object.keys(els).length + '개 · 품목 ' + s.rows.length + '행';

    // 합계 검증
    var doc = S.f['t.total'].v, match = c.total === doc && c.supply === S.f['t.supply'].v && c.tax === S.f['t.tax'].v;
    var mm = $('mismatch');
    if (match) {
      mm.className = 'mismatch ok';
      mm.textContent = '문서에 적힌 합계 ' + fmt(doc) + '원과 다시 계산한 합계가 같습니다.';
    } else {
      var parts = [];
      s.rows.forEach(function (r, i) {
        var ds = S.f['r' + i + '.supply'].v, price = S.f['r' + i + '.price'].v, qty = S.f['r' + i + '.qty'].v;
        if (c.rows[i].supply === ds) return;
        if (price > 0 && ds % price === 0 && S.f['r' + i + '.price'].st !== 'edited') {
          parts.push((i + 1) + '행: 문서의 공급가액 ' + fmt(ds) + '원 ÷ 단가 ' + fmt(price) + '원 = 수량 ' + fmt(ds / price) + '. 지금 수량은 ' + fmt(qty) + '입니다. 원본의 수량 칸을 확인해 주세요.');
        } else {
          parts.push((i + 1) + '행: 계산한 공급가액 ' + fmt(c.rows[i].supply) + '원이 문서의 ' + fmt(ds) + '원과 다릅니다.');
        }
      });
      mm.className = 'mismatch';
      mm.textContent = '합계가 문서와 ' + fmt(Math.abs(c.total - doc)) + '원 다릅니다. ' + parts.join(' ');
    }
    setRail({ doc: doc, calc: c.total, match: match, open: open.length });
    drawLink();
  }

  function setRail(r) {
    var pill = $('pill'), nums = $('railNums'), msg = $('railMsg'), down = $('btnDown'), reset = $('btnReset');
    if (!r) {
      pill.className = 'pill'; pill.textContent = S === null && token ? '분석 중' : '대기';
      nums.textContent = ''; down.disabled = true; reset.disabled = true;
      msg.textContent = token ? '문서를 읽는 중입니다.' : '샘플 문서를 고르면 합계 검증이 시작됩니다.';
      return;
    }
    reset.disabled = false;
    pill.className = 'pill ' + (r.match ? 'ok' : 'bad');
    pill.textContent = r.match ? '합계 일치' : '합계 불일치';
    nums.innerHTML = '문서 <b>' + fmt(r.doc) + '원</b> · 계산 <b>' + fmt(r.calc) + '원</b>' + (r.match ? '' : ' · 차이 <b>' + fmt(Math.abs(r.calc - r.doc)) + '원</b>');
    var left = [];
    if (r.open) left.push('확인이 필요한 칸 ' + r.open + '개');
    if (!r.match) left.push('문서 합계와 ' + fmt(Math.abs(r.calc - r.doc)) + '원 차이');
    down.disabled = left.length > 0;
    msg.textContent = left.length ? '내려받기 전에 남은 일: ' + left.join(', ') : '검증을 마쳤습니다. 지금 표 그대로 내려받을 수 있습니다.';
  }

  /* ───────── 고치기 ───────── */
  function setHint(text, info) {
    var h = $('editHint'); if (!h) return;
    h.className = 'hint' + (info ? ' info' : '');
    h.textContent = text;
  }
  var DEFAULT_HINT = '수량·단가 칸을 누르거나 Enter로 고칩니다. Enter로 반영, Esc로 취소.';

  function parseNum(raw, isQty) {
    var t = String(raw).replace(/[,\s원]/g, '');
    var what = isQty ? '수량' : '단가';
    if (t === '') return { err: what + ' 칸이 비어 있어 반영하지 않았습니다. 숫자를 넣어 주세요.' };
    if (!/^\d+$/.test(t)) return { err: what + '에는 숫자만 넣을 수 있습니다. "' + String(raw).slice(0, 12) + '"은(는) 반영하지 않았습니다.' };
    var n = Number(t);
    if (isQty && n < 1) return { err: '수량은 1 이상이어야 합니다.' };
    if (n > 999999999) return { err: what + '가 너무 큽니다. 9자리 이하로 넣어 주세요.' };
    return { n: n };
  }

  function startEdit(btn) {
    var k = btn.dataset.edit, f = S.f[k], isQty = /qty$/.test(k), done = false;
    var inp = document.createElement('input');
    inp.type = 'text'; inp.inputMode = 'numeric'; inp.autocomplete = 'off';
    inp.className = 'ed-in'; inp.value = String(f.v);
    inp.setAttribute('aria-label', labelOf(k) + ' 입력');
    btn.hidden = true;
    btn.parentNode.insertBefore(inp, btn);
    inp.focus(); inp.select();
    setHint(DEFAULT_HINT, true);

    function close(refocus) {
      done = true;
      if (inp.parentNode) inp.parentNode.removeChild(inp);
      btn.hidden = false;
      if (refocus) btn.focus();
    }
    function commit(fromKey) {
      if (done) return;
      var p = parseNum(inp.value, isQty);
      if (p.err) {
        setHint(p.err, false);
        if (fromKey) { inp.setAttribute('aria-invalid', 'true'); inp.select(); }
        else close(false);
        return;
      }
      if (p.n !== f.v) {
        f.v = p.n;
        f.st = p.n === f.o ? 'ai' : 'edited';
      }
      close(fromKey);
      setHint(DEFAULT_HINT, true);
      refresh();
    }
    inp.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); commit(true); }
      else if (e.key === 'Escape') { e.preventDefault(); close(true); setHint(DEFAULT_HINT, true); }
    });
    inp.addEventListener('input', function () { inp.removeAttribute('aria-invalid'); });
    inp.addEventListener('blur', function () { commit(false); });
  }

  /* ───────── 원본 ↔ 칸 연결선 ───────── */
  var link = null; // { key, field, src }
  function srcEl(key) { return $('stage').querySelector('[data-src="' + key + '"]'); }

  function showSheet(i) {
    var stage = $('stage');
    [].forEach.call(stage.querySelectorAll('.sheet'), function (p, n) { p.hidden = n !== i; });
    [].forEach.call(stage.querySelectorAll('.tabs [role="tab"]'), function (t, n) { t.setAttribute('aria-selected', String(n === i)); });
    fit();
  }

  function setLink(key, field) {
    if (!S || !S.f[key]) return;
    var src = srcEl(key); if (!src) return;
    var sheet = src.closest('.sheet');
    if (sheet && sheet.hidden) showSheet(Number(sheet.id.replace('sheet', '')));
    field = field || (els[key] && els[key].root);
    if (!field) return;
    if (link && link.key === key && link.field === field) return;
    clearLink();
    link = { key: key, field: field, src: src };
    src.classList.add('is-linked');
    [].forEach.call($('result').querySelectorAll('[data-key="' + key + '"]'), function (n) { n.classList.add('is-linked'); });
    drawLink();
  }
  function clearLink() {
    [].forEach.call(document.querySelectorAll('.is-linked'), function (n) { n.classList.remove('is-linked'); });
    link = null;
    $('linkSvg').classList.add('off');
    hideLoupe();
  }

  /* 좁은 화면에서 원본이 화면 밖이면, 읽은 자리를 크게 잘라 위에 띄운다. */
  var loupeKey = null;
  function hideLoupe() { var lp = $('loupe'); if (!lp.hidden) lp.hidden = true; loupeKey = null; }
  function showLoupe() {
    var lp = $('loupe'), view = $('loupeView');
    if (loupeKey === link.key && !lp.hidden) return;
    var doc = $('docWrap').querySelector('.doc'), Z = 1.6;
    var dr = doc.getBoundingClientRect(), sr = link.src.getBoundingClientRect(), cur = dr.width / 460;
    var clone = doc.cloneNode(true);
    [].forEach.call(clone.querySelectorAll('[id],[tabindex],[role],[aria-controls]'), function (n) {
      n.removeAttribute('id'); n.removeAttribute('tabindex'); n.removeAttribute('role'); n.removeAttribute('aria-controls');
    });
    [].forEach.call(clone.querySelectorAll('button'), function (n) { n.disabled = true; });
    lp.hidden = false;
    $('loupeLabel').textContent = '원본에서 읽은 자리 · ' + labelOf(link.key);
    var w = view.clientWidth, h = view.clientHeight;
    var cx = (sr.left + sr.width / 2 - dr.left) / cur, cy = (sr.top + sr.height / 2 - dr.top) / cur;
    clone.style.transform = 'scale(' + Z + ')';
    clone.style.left = Math.round(Math.min(0, Math.max(w - 460 * Z, w / 2 - cx * Z))) + 'px';
    clone.style.top = Math.round(h / 2 - cy * Z) + 'px';
    view.innerHTML = ''; view.appendChild(clone);
    loupeKey = link.key;
  }
  function drawLink() {
    var svg = $('linkSvg');
    if (!link || !document.body.contains(link.field) || !document.body.contains(link.src)) { svg.classList.add('off'); return; }
    var o = $('split').getBoundingClientRect(), a = link.field.getBoundingClientRect(), b = link.src.getBoundingClientRect();
    var sc = link.field.closest('.tbl-scroll'), d;
    var lim = sc ? sc.getBoundingClientRect() : { left: -1e9, right: 1e9 };
    var stacked = window.matchMedia('(max-width: 899px)').matches;
    var ax, ay, bx, by = b.bottom + 1 - o.top;
    ay = a.top + a.height / 2 - o.top;
    if (stacked) {
      var first = sc && link.field.parentNode.firstElementChild;
      if (first && first !== link.field) lim = { left: Math.max(lim.left, first.getBoundingClientRect().right), right: lim.right };
      if (b.bottom < 112) { svg.classList.add('off'); showLoupe(); return; }
      hideLoupe();
      ax = Math.min(Math.max(a.left, lim.left), lim.right) - o.left;
      bx = b.left - o.left;
      d = 'M' + ax + ' ' + ay + 'H8V' + by + 'H' + bx;
    } else {
      hideLoupe();
      ax = Math.min(Math.max(a.left, lim.left), lim.right) - o.left;
      bx = b.right - o.left;
      var mx = Math.max(bx + 10, Math.min(ax - 14, $('result').getBoundingClientRect().left - o.left - 12));
      d = 'M' + ax + ' ' + ay + 'H' + mx + 'V' + by + 'H' + bx;
    }
    $('linkPath').setAttribute('d', d);
    $('linkA').setAttribute('x', ax - 3); $('linkA').setAttribute('y', ay - 3);
    $('linkB').setAttribute('x', bx - 3); $('linkB').setAttribute('y', by - 3);
    svg.classList.remove('off');
  }

  function keyFrom(target) {
    if (!target || !target.closest) return null;
    var f = target.closest('#result [data-key]');
    if (f) return { key: f.dataset.key, field: f };
    var s = target.closest('#stage.is-read [data-src]');
    if (s) return { key: s.dataset.src, field: null };
    return null;
  }

  /* ───────── CSV ───────── */
  function csvCell(v) { v = String(v); return /[",\r\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
  function buildCsv() {
    var c = calc(), s = S.s, f = S.f;
    var head = ['구분', '문서 종류', '공급자', '공급자 사업자번호', '공급받는자', '공급받는자 사업자번호', '작성일', '품목', '규격', '수량', '단가', '공급가액', '부가세', '합계', '확인 상태'];
    var common = [s.kind, f['sup.name'].v, f['sup.biz'].v, f['buy.name'].v, f['buy.biz'].v, f.date.v];
    var lines = [head];
    s.rows.forEach(function (r, i) {
      var k = 'r' + i + '.', sts = [f[k + 'qty'].st, f[k + 'price'].st];
      var state = sts.indexOf('edited') > -1 ? '직접 수정' : (sts.indexOf('confirmed') > -1 ? '확인함' : 'AI 추출');
      lines.push(['품목'].concat(common, [f[k + 'name'].v, f[k + 'spec'].v, f[k + 'qty'].v, f[k + 'price'].v, c.rows[i].supply, c.rows[i].tax, c.rows[i].supply + c.rows[i].tax, state]));
    });
    lines.push(['합계'].concat(common, ['합계', '', '', '', c.supply, c.tax, c.total, '문서 합계와 일치']));
    return '﻿' + lines.map(function (l) { return l.map(csvCell).join(','); }).join('\r\n') + '\r\n';
  }
  function download() {
    if (!S || $('btnDown').disabled) return;
    var blob = new Blob([buildCsv()], { type: 'text/csv;charset=utf-8' });
    var url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = 'docuflow-' + S.s.id + '.csv';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    $('railMsg').textContent = 'docuflow-' + S.s.id + '.csv 파일을 내려받았습니다. 품목 ' + S.s.rows.length + '행과 합계 1행이 들어 있습니다.';
  }

  /* ───────── 이벤트 ───────── */
  $('samples').addEventListener('click', function (e) {
    var b = e.target.closest('.sample'); if (b) selectSample(Number(b.dataset.i));
  });

  $('result').addEventListener('click', function (e) {
    if (!S) return;
    var ed = e.target.closest('[data-edit]');
    if (ed) { startEdit(ed); return; }
    var cf = e.target.closest('[data-confirm]');
    if (cf) { S.f[cf.dataset.confirm].st = 'confirmed'; refresh(); }
  });

  $('stage').addEventListener('click', function (e) {
    var t = e.target.closest('[data-sheet]');
    if (t) { clearLink(); showSheet(Number(t.dataset.sheet)); }
  });
  $('stage').addEventListener('keydown', function (e) {
    var t = e.target.closest && e.target.closest('[data-sheet]');
    if (!t || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')) return;
    var tabs = [].slice.call($('stage').querySelectorAll('[data-sheet]'));
    var n = (tabs.indexOf(t) + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length;
    showSheet(n); tabs[n].focus();
  });

  var split = $('split');
  // 스크롤·레이아웃 변화로 생기는 가짜 hover(포인터는 그대로)는 무시한다.
  var lastX = -1, lastY = -1;
  function moved(e) {
    if (e.clientX === lastX && e.clientY === lastY) return false;
    lastX = e.clientX; lastY = e.clientY; return true;
  }
  window.addEventListener('mousemove', function (e) { lastX = e.clientX; lastY = e.clientY; }, { passive: true });
  split.addEventListener('mouseover', function (e) { if (!moved(e)) return; var k = keyFrom(e.target); if (k) setLink(k.key, k.field); });
  split.addEventListener('mouseout', function (e) {
    if (!link || (e.clientX === lastX && e.clientY === lastY && keyFrom(document.activeElement))) return;
    var k = keyFrom(e.relatedTarget);
    if (k && k.key === link.key) return;
    var act = keyFrom(document.activeElement);
    if (act) setLink(act.key, act.field); else clearLink();
  });
  split.addEventListener('focusin', function (e) { var k = keyFrom(e.target); if (k) setLink(k.key, k.field); });
  split.addEventListener('focusout', function (e) {
    var k = keyFrom(e.relatedTarget);
    if (!k) clearLink();
  });

  $('btnReset').addEventListener('click', function () {
    if (!S) return;
    clearLink();
    S = makeState(S.s);
    buildResult(); refresh();
    $('railMsg').textContent = '처음 추출 결과로 되돌렸습니다. ' + $('railMsg').textContent;
  });
  $('btnDown').addEventListener('click', download);

  var raf = 0;
  function onMove() { if (raf) return; raf = requestAnimationFrame(function () { raf = 0; drawLink(); }); }
  window.addEventListener('scroll', onMove, { passive: true, capture: true });
  window.addEventListener('resize', function () { fit(); onMove(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { fit(); drawLink(); });

  renderEmpty();
})();
