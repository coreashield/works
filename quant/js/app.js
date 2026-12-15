/* 트레이드플로우 시연본: 모든 시세·잔고·수익률은 브라우저 안에서 만든 샘플 데이터다. 실제 API·주문 없음. */
(() => {
  "use strict";
  const $ = (s) => document.querySelector(s);
  const START = 30000000;
  const TICK_MS = 2500;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const PRESETS = {
    cond: { name: "키움 조건검색식 보조매도", tp: 5, sl: 3, tr: 1.5, wt: 20, mu: 0.0036, sd: 0.026, per: 0.7 },
    gc: { name: "이동평균 골든크로스", tp: 8, sl: 4, tr: 2.5, wt: 25, mu: -0.0002, sd: 0.034, per: 0.35 },
    rsi: { name: "RSI 과매도 분할매수", tp: 6, sl: 5, tr: 2, wt: 15, mu: 0.0014, sd: 0.030, per: 0.5 },
    vb: { name: "변동성 돌파 단타", tp: 2.5, sl: 1.5, tr: 0.5, wt: 30, mu: -0.0002, sd: 0.016, per: 1.2 },
  };
  // 시작 수익률을 익절·손절선 가까이에 둬서 첫 1분 안에 체결 장면이 보이게 한다
  const UNIVERSE = {
    stock: [
      { code: "005930", name: "삼성전자", px: 71200, start: 0.041, vol: 0.0035 },
      { code: "000660", name: "SK하이닉스", px: 184500, start: 0.012, vol: 0.0045 },
      { code: "035420", name: "NAVER", px: 196800, start: -0.024, vol: 0.004 },
      { code: "005380", name: "현대차", px: 238000, start: 0.006, vol: 0.0035 },
      { code: "035720", name: "카카오", px: 41350, start: -0.009, vol: 0.0045 },
    ],
    coin: [
      { code: "KRW-BTC", name: "비트코인", px: 131500000, start: 0.038, vol: 0.004 },
      { code: "KRW-ETH", name: "이더리움", px: 4825000, start: -0.021, vol: 0.005 },
      { code: "KRW-XRP", name: "리플", px: 3185, start: 0.011, vol: 0.006 },
      { code: "KRW-SOL", name: "솔라나", px: 268400, start: -0.006, vol: 0.006 },
    ],
  };
  const API_NAME = { kiwoom: "키움 Open API", kis: "한국투자증권 KIS", coin: "업비트 · 바이비트" };

  const state = {
    api: "kiwoom", preset: "cond", tp: 5, sl: 3, tr: 1.5, wt: 20, tg: true,
    paused: false, realized: 0, holdings: [], curve: [], stats: null, rng: mulberry(20261215),
  };

  // ---------- 보조 ----------
  function mulberry(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function gauss(r) { let u = 0, v = 0; while (!u) u = r(); while (!v) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
  const won = (n) => Math.round(n).toLocaleString("ko-KR");
  const signed = (n) => (n > 0 ? "+" : n < 0 ? "−" : "") + won(Math.abs(n));
  const pct = (n, d = 2) => (n > 0 ? "+" : n < 0 ? "−" : "") + Math.abs(n).toFixed(d) + "%";
  const cls = (n) => (n > 0 ? "up" : n < 0 ? "down" : "");
  function tick(px) {
    if (state.api === "coin") return px >= 1e6 ? 1000 : px >= 1e5 ? 50 : px >= 1e4 ? 10 : px >= 1000 ? 1 : 0.1;
    return px >= 500000 ? 1000 : px >= 200000 ? 500 : px >= 50000 ? 100 : px >= 20000 ? 50 : px >= 5000 ? 10 : 5;
  }
  const roundTick = (px) => { const t = tick(px); return Math.round(px / t) * t; };
  function kst() {
    return new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }).format(new Date());
  }

  // ---------- 전략 시뮬레이션 (같은 샘플 시세에 규칙 적용) ----------
  function simulate() {
    const p = PRESETS[state.preset];
    const r = mulberry(4242 + Object.keys(PRESETS).indexOf(state.preset) * 97);
    const tp = state.tp / 100, sl = state.sl / 100, tr = state.tr / 100, w = state.wt / 100;
    let eq = 1, peak = 1, mdd = 0, wins = 0, losses = 0, gw = 0, gl = 0, n = 0;
    const curve = [0];
    for (let d = 1; d <= 120; d++) {
      let k = 0; let acc = p.per;
      while (acc > 0) { if (r() < Math.min(acc, 1)) k++; acc -= 1; }
      let day = 0;
      for (let i = 0; i < k; i++) {
        let x = p.mu + p.sd * gauss(r);
        const runUp = Math.abs(gauss(r)) * p.sd * 0.8;          // 장중 최고 상승폭
        if (x >= tp) x = tp - 0.0015;                              // 익절선 도달
        else if (x <= -sl) x = -sl - 0.002;                        // 손절선 도달 (미끄러짐 조금)
        else if (runUp >= tr * 2 && x < runUp - tr && r() < 0.3) x = runUp - tr; // 트레일링 스탑이 이익 일부를 지킬 때도 있음
        x -= 0.0005;                                               // 수수료·세금
        day += x * w;
        n++;
        if (x > 0) { wins++; gw += x; } else { losses++; gl -= x; }
      }
      eq *= 1 + day;
      peak = Math.max(peak, eq);
      mdd = Math.min(mdd, eq / peak - 1);
      curve.push((eq - 1) * 100);
    }
    state.curve = curve;
    state.stats = { cum: (eq - 1) * 100, mdd: mdd * 100, win: n ? (wins / n) * 100 : 0, n, pf: gl ? gw / gl : 0 };
  }

  function drawChart(noAnim) {
    // 화면 픽셀 크기 그대로 그린다 (휴대폰에서 축 글자가 작아지지 않게)
    const svg = $("#chart"), W = Math.max(300, Math.round(svg.clientWidth || 720)), H = W < 560 ? 240 : 400;
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    const c = state.curve, X0 = 48, X1 = W - 8, Y0 = 16, Y1 = H - 34;
    let lo = Math.min(0, ...c), hi = Math.max(0, ...c);
    const pad = Math.max(1, (hi - lo) * 0.12); lo -= pad; hi += pad;
    const step = niceStep((hi - lo) / 5);
    lo = Math.floor(lo / step) * step; hi = Math.ceil(hi / step) * step;
    const x = (i) => X0 + ((X1 - X0) * i) / (c.length - 1);
    const y = (v) => Y1 - ((v - lo) / (hi - lo)) * (Y1 - Y0);
    let grid = "", axis = "";
    for (let v = lo; v <= hi + 1e-9; v += step) {
      grid += `<line x1="${X0}" x2="${X1}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}"/>`;
      axis += `<text x="${X0 - 8}" y="${(y(v) + 4).toFixed(1)}" text-anchor="end">${v > 0 ? "+" : ""}${+v.toFixed(1)}%</text>`;
    }
    (W < 560 ? [0, 60, 120] : [0, 30, 60, 90, 120]).forEach((i) => {
      axis += `<text x="${x(i).toFixed(1)}" y="${Y1 + 22}" text-anchor="${i === 0 ? "start" : i === 120 ? "end" : "middle"}">${i === 120 ? "오늘" : (120 - i) + "거래일 전"}</text>`;
    });
    $("#chartGrid").innerHTML = grid;
    $("#chartAxis").innerHTML = axis;
    const line = c.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(" ");
    $("#chartCurve").setAttribute("d", line);
    $("#chartArea").setAttribute("d", `${line} L${X1} ${y(lo).toFixed(1)} L${X0} ${y(lo).toFixed(1)} Z`);
    const b = $("#chartBase"); b.setAttribute("x2", X1); b.setAttribute("y1", y(0).toFixed(1)); b.setAttribute("y2", y(0).toFixed(1));
    const path0 = $("#chartCurve"); path0.style.transition = "none"; path0.style.strokeDasharray = "none"; path0.style.strokeDashoffset = 0;
    if (!reduce && !noAnim) {
      const path = $("#chartCurve"), len = path.getTotalLength();
      path.style.transition = "none"; path.style.strokeDasharray = len; path.style.strokeDashoffset = len;
      path.getBoundingClientRect();
      path.style.transition = "stroke-dashoffset 0.9s ease-out"; path.style.strokeDashoffset = 0;
    }
    const s = state.stats;
    $("#sCum").textContent = pct(s.cum); $("#sCum").className = cls(s.cum);
    $("#sMdd").textContent = pct(s.mdd); $("#sMdd").className = cls(s.mdd);
    $("#sWin").textContent = s.win.toFixed(1) + "%";
    $("#sTrades").textContent = `${s.n}회 · ${s.pf.toFixed(2)}`;
    $("#chartLabel").textContent = `${PRESETS[state.preset].name} · 샘플 120거래일`;
  }
  function niceStep(raw) { const m = Math.pow(10, Math.floor(Math.log10(raw))); const f = raw / m; return (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10) * m; }

  // ---------- 보유 종목 ----------
  function openHoldings(fromCurrent) {
    const list = UNIVERSE[state.api === "coin" ? "coin" : "stock"];
    const equity = START * (1 + state.stats.cum / 100);
    state.holdings = list.map((u, i) => {
      const prev = fromCurrent && state.lastPx ? state.lastPx[u.code] : null;
      const cur = prev || u.px;
      // 시작 수익률은 지금 규칙의 익절·손절선 안쪽으로 (적용하자마자 모두 팔리는 장면을 막음)
      const g0 = Math.max(-state.sl / 100 * 0.85, Math.min(state.tp / 100 * 0.85, u.start));
      const buy = roundTick(fromCurrent ? cur : cur / (1 + g0));
      const budget = equity * Math.min(state.wt / 100, 1 / list.length);   // 종목당 비중, 합계는 100%를 넘지 않음
      const qty = state.api === "coin" ? +(budget / buy).toFixed(4) : Math.max(1, Math.floor(budget / buy));
      return { ...u, buy, cur, qty, peak: cur, prevClose: roundTick(cur / (1 + (i % 2 ? -0.004 : 0.007))), status: "hold", wait: 0 };
    });
    if (!fromCurrent) state.realized = 0;
  }
  const base = () => START * (1 + state.stats.cum / 100);   // 샘플 계좌의 오늘 아침 평가자산
  const held = () => state.holdings.filter((h) => h.status !== "sold");
  const limits = (h) => ({ tp: roundTick(h.buy * (1 + state.tp / 100)), sl: roundTick(h.buy * (1 - state.sl / 100)) });

  function statusBadge(h) {
    if (h.status === "sold") return `<span class="badge">${h.soldBy} · 재진입 대기</span>`;
    if (state.paused) return '<span class="badge badge--off">일시정지</span>';
    const g = h.cur / h.buy - 1;
    if (g >= (state.tr / 100) * 2) return '<span class="badge badge--trail">트레일링 감시</span>';
    if (g >= (state.tp / 100) * 0.8) return '<span class="badge badge--tp">익절 근접</span>';
    if (g <= -(state.sl / 100) * 0.8) return '<span class="badge badge--sl">손절 근접</span>';
    return '<span class="badge">보유</span>';
  }

  function renderRows(flashLimits) {
    const tb = $("#rows");
    if (!state.holdings.length) {
      tb.innerHTML = '<tr><td colspan="8" style="text-align:center;color:var(--sub);padding:28px">보유 종목 없음 · 자동매매가 멈춰 있습니다. \'자동매매 재개\'를 누르면 규칙대로 다시 매수합니다.</td></tr>';
      return;
    }
    tb.innerHTML = state.holdings.map((h) => {
      const L = limits(h), pnl = (h.cur - h.buy) * h.qty, g = (h.cur / h.buy - 1) * 100;
      const sold = h.status === "sold";
      const f = flashLimits ? " flash" : "";
      return `<tr>
        <td class="name"><b>${h.name}</b><small>${h.code} · ${state.api === "coin" ? h.qty + "개" : won(h.qty) + "주"}</small></td>
        <td>${won(h.buy)}</td>
        <td class="${cls(h.cur - h.buy)}">${won(h.cur)}</td>
        <td class="${sold ? "" : cls(pnl)}">${sold ? "-" : signed(pnl)}</td>
        <td class="${sold ? "" : cls(g)}">${sold ? "-" : pct(g)}</td>
        <td class="up${f}">${won(L.tp)}</td>
        <td class="down${f}">${won(L.sl)}</td>
        <td>${statusBadge(h)}</td></tr>`;
    }).join("");
  }

  function renderKpis() {
    const hold = held();
    const unreal = hold.reduce((a, h) => a + (h.cur - h.buy) * h.qty, 0);
    const total = base() + state.realized + unreal;
    const cash = base() + state.realized - hold.reduce((a, h) => a + h.buy * h.qty, 0);
    const day = hold.reduce((a, h) => a + (h.cur - h.prevClose) * h.qty, 0) + state.realized;
    $("#kTotal").textContent = won(total) + "원";
    $("#kTotalSub").textContent = `시작 자금 3,000만원 기준 · 예수금 ${won(cash)}원`;
    const kd = $("#kDay"); kd.textContent = signed(day) + "원"; kd.className = cls(day);
    $("#kDaySub").textContent = `${pct((day / START) * 100)} · 체결 손익 ${signed(state.realized)}원`;
    const cum = (total / START - 1) * 100;
    const kc = $("#kCum"); kc.textContent = pct(cum); kc.className = cls(cum);
    $("#kStrategy").textContent = state.paused ? "일시정지" : PRESETS[state.preset].name;
    $("#kRisk").textContent = `익절 +${state.tp}% · 손절 −${state.sl}% · 종목당 ${state.wt}% · 보유 ${hold.length}종목`;
  }

  // ---------- 로그 ----------
  function log(kind, text, cl, at) {
    const li = document.createElement("li");
    const tg = state.tg && /체결|청산/.test(kind) ? " · 텔레그램 알림 보냄" : "";
    li.innerHTML = `<time>${at || kst()}</time><span><span class="k ${cl || ""}">${kind}</span>${text}${tg}</span>`;
    const ol = $("#log"); ol.prepend(li);
    while (ol.children.length > 40) ol.lastChild.remove();
  }

  // ---------- 실시간 틱 ----------
  function step() {
    state.lastPx = state.lastPx || {};
    for (const h of state.holdings) {
      h.cur = roundTick(h.cur * (1 + h.vol * gauss(state.rng) + 0.0003));
      state.lastPx[h.code] = h.cur;
      if (h.status === "sold") {
        if (!state.paused && --h.wait <= 0) {
          h.buy = h.cur; h.peak = h.cur; h.status = "hold"; h.prevClose = h.cur;
          log("매수 체결", `${h.name} ${won(h.cur)}원 재진입 (${PRESETS[state.preset].name})`, "up");
        }
        continue;
      }
      h.peak = Math.max(h.peak, h.cur);
      if (state.paused) continue;
      const g = h.cur / h.buy - 1, tp = state.tp / 100, sl = state.sl / 100, tr = state.tr / 100;
      const trailOn = h.peak / h.buy - 1 >= tr * 2;
      let why = "";
      if (g >= tp) why = "익절";
      else if (g <= -sl) why = "손절";
      else if (trailOn && h.cur <= h.peak * (1 - tr) && g > 0) why = "트레일링 익절";
      if (why) {
        const pnl = (h.cur - h.buy) * h.qty - h.cur * h.qty * 0.0023;
        state.realized += pnl;
        h.status = "sold"; h.soldBy = why; h.wait = 3;
        log("매도 체결", `${h.name} ${won(h.cur)}원 ${why} ${pct(g * 100)} (${signed(pnl)}원, 수수료·세금 반영)`, why === "손절" ? "down" : "up");
      }
    }
    renderRows(false);
    renderKpis();
  }

  // ---------- 조작 ----------
  function setPreset(key, keepSliders) {
    state.preset = key;
    document.querySelectorAll("[data-preset]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.preset === key)));
    if (!keepSliders) {
      const p = PRESETS[key];
      $("#tp").value = p.tp; $("#sl").value = p.sl; $("#tr").value = p.tr; $("#wt").value = p.wt;
      syncOutputs();
    }
  }
  function syncOutputs() {
    $("#tpOut").textContent = "+" + (+$("#tp").value).toFixed(1) + "%";
    $("#slOut").textContent = "−" + (+$("#sl").value).toFixed(1) + "%";
    $("#trOut").textContent = "−" + (+$("#tr").value).toFixed(1) + "%";
    $("#wtOut").textContent = $("#wt").value + "%";
  }
  function apply(first) {
    state.tp = +$("#tp").value; state.sl = +$("#sl").value; state.tr = +$("#tr").value; state.wt = +$("#wt").value;
    simulate();
    drawChart();
    if (first || !state.holdings.length) openHoldings(!first); else rebalanceQty();
    renderRows(!first);
    renderKpis();
    const t = `${$("#tStart").value}~${$("#tEnd").value}`;
    if (!first) {
      log("전략 적용", `${PRESETS[state.preset].name} · 익절 +${state.tp}% · 손절 −${state.sl}% · 트레일링 −${state.tr}% · 비중 ${state.wt}% · ${state.api === "coin" ? "24시간" : t}`);
      $("#applied").textContent = `적용됨 ${kst()} · 차트, 익절·손절가, 성과 지표가 새 규칙으로 바뀌었습니다.`;
    }
  }
  function rebalanceQty() {
    const equity = START * (1 + state.stats.cum / 100);
    const per = equity * Math.min(state.wt / 100, 1 / state.holdings.length);
    state.holdings.forEach((h) => { h.qty = state.api === "coin" ? +(per / h.buy).toFixed(4) : Math.max(1, Math.floor(per / h.buy)); });
  }
  function setPaused(p, why) {
    state.paused = p;
    const b = $("#btnPause");
    b.textContent = p ? "자동매매 재개" : "자동매매 일시정지";
    b.setAttribute("aria-pressed", String(p));
    $("#live").classList.toggle("is-paused", p);
    $("#liveText").textContent = p ? "자동매매 일시정지 · 시세는 계속 수신" : "실시간 시세·체결 연동 중";
    if (why) log(p ? "일시정지" : "재개", why);
    renderRows(false); renderKpis();
  }
  function toast(msg) {
    const t = $("#toast"); t.textContent = msg; t.hidden = false;
    clearTimeout(toast.h); toast.h = setTimeout(() => { t.hidden = true; }, 2600);
  }

  // 모달 (Esc 닫기, 포커스 가두기, 닫으면 원래 버튼으로)
  let lastFocus = null;
  function openModal() {
    if (!state.holdings.length) { toast("청산할 보유 종목이 없습니다"); return; }
    lastFocus = document.activeElement; $("#modal").hidden = false; $("#modalCancel").focus();
  }
  function closeModal() { $("#modal").hidden = true; if (lastFocus) lastFocus.focus(); }
  function liquidate() {
    let sum = 0;
    state.holdings.filter((h) => h.status !== "sold").forEach((h) => {
      const pnl = (h.cur - h.buy) * h.qty - h.cur * h.qty * 0.0023;
      sum += pnl; state.realized += pnl;
      log("청산 체결", `${h.name} ${won(h.cur)}원 시장가 매도 (${signed(pnl)}원)`, pnl >= 0 ? "up" : "down");
    });
    state.holdings = [];
    closeModal();
    setPaused(true, `비상 전량청산 완료 · 합계 ${signed(sum)}원 · 자동매매 정지`);
    toast("전량청산 완료 (시연 화면이라 실제 주문은 나가지 않았습니다)");
  }

  // ---------- 연결 ----------
  document.querySelectorAll("[data-preset]").forEach((b) => b.addEventListener("click", () => setPreset(b.dataset.preset)));
  ["tp", "sl", "tr", "wt"].forEach((id) => $("#" + id).addEventListener("input", syncOutputs));
  $("#tg").addEventListener("click", (e) => {
    state.tg = e.currentTarget.getAttribute("aria-checked") !== "true";
    e.currentTarget.setAttribute("aria-checked", String(state.tg));
    log("알림 설정", state.tg ? "텔레그램 체결 알림 켬" : "텔레그램 체결 알림 끔");
  });
  $("#strategy").addEventListener("submit", (e) => { e.preventDefault(); apply(false); });
  document.querySelectorAll("[data-api]").forEach((b) => b.addEventListener("click", () => {
    if (b.dataset.api === state.api) return;
    const wasCoin = state.api === "coin";
    state.api = b.dataset.api;
    document.querySelectorAll("[data-api]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    const coin = state.api === "coin";
    $("#tStart").disabled = coin; $("#tEnd").disabled = coin;
    $("#tableNote").textContent = coin ? "샘플 시세 · 24시간 · 2.5초마다 갱신" : "샘플 시세 · 2.5초마다 갱신";
    if (wasCoin !== coin) { state.lastPx = null; openHoldings(false); }
    log("연동 전환", `${API_NAME[state.api]} 연결 · 시세 구독 ${UNIVERSE[coin ? "coin" : "stock"].length}종목`);
    if (state.paused && !state.holdings.length) setPaused(true); else { renderRows(false); renderKpis(); }
  }));
  $("#btnPause").addEventListener("click", () => {
    if (state.paused && !state.holdings.length) { state.lastPx = state.lastPx || {}; openHoldings(true); }
    setPaused(!state.paused, state.paused ? "자동매매 재개 · 규칙대로 주문을 다시 받습니다" : "사용자가 자동매매를 멈춤 · 새 주문을 내지 않습니다");
  });
  $("#btnLiquidate").addEventListener("click", openModal);
  $("#modalCancel").addEventListener("click", closeModal);
  $("#modalOk").addEventListener("click", liquidate);
  $("#modal").addEventListener("click", (e) => { if (e.target.id === "modal") closeModal(); });
  document.addEventListener("keydown", (e) => {
    if ($("#modal").hidden) return;
    if (e.key === "Escape") closeModal();
    if (e.key === "Tab") {
      const f = [$("#modalCancel"), $("#modalOk")], i = f.indexOf(document.activeElement);
      e.preventDefault(); f[(i + (e.shiftKey ? f.length - 1 : 1)) % f.length].focus();
    }
  });

  const clock = () => { $("#clock").textContent = "한국시간 " + kst(); };
  clock(); setInterval(clock, 1000);
  setPreset("cond");
  apply(true);
  // 오늘 아침 기록 (샘플)
  log("연동", "키움 Open API 로그인 · 실시간 시세·체결 구독 시작 (샘플)", "", "08:50:02");
  log("전략 시작", `${PRESETS.cond.name} · 익절 +5% · 손절 −3% · 종목당 20%`, "", "08:50:05");
  log("조건 편입", "조건식 '거래대금 상위 · 5일선 위' 편입 5종목", "", "09:00:41");
  log("매수 체결", "카카오 145주 · SK하이닉스 33주 시장가 분할매수", "up", "09:02:17");
  log("매수 체결", "삼성전자 88주 · 현대차 25주 · NAVER 30주 분할매수 완료", "up", "09:06:52");
  log("트레일링", "삼성전자 수익 +3% 넘어 트레일링 스탑 감시 시작", "", "10:41:09");
  log("알림", "텔레그램으로 오전 체결 요약 보냄", "", "11:30:00");
  setInterval(step, TICK_MS);
  let rz; addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(() => drawChart(true), 150); });
})();
