// Demixing in your browser: the bulb-cortex loop with mitral and granule cells at steady state (eq. 25 of the paper),
//   tau_c dcbar_j/dt = beta_j alpha0 - cbar_j + beta_j F_j(cbar_j) * sum_i w_ij r_i / (nu0_i Dt + sum_k w_ik F_k(cbar_k))
// Same sizes and connectivity rules as the paper (N = 160 receptor types, K = 640 odors); a new random network per page.
NotesWidgets["demix_play"] = function (box, ctl, lib) {
  var JXG = lib.JXG, C = lib.colors;
  var N = 160, K = 640, NG = 480, DT = 0.05, A0 = 1 / 3, B0 = 27 / K, TH = 0.076;
  var seed = 12345;
  function rnd() { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
  function gauss() { return Math.sqrt(-2 * Math.log(rnd() + 1e-12)) * Math.cos(2 * Math.PI * rnd()); }
  function poisson(l) { if (l > 30) return Math.max(0, Math.round(l + Math.sqrt(l) * gauss())); var L = Math.exp(-l), k = 0, p = 1; do { k++; p *= rnd(); } while (p > L); return k - 1; }
  function digamma(x) { var a = 0; while (x < 6) { a -= 1 / x; x += 1; } var x2 = 1 / (x * x);
    return a + Math.log(x) - 0.5 / x - x2 * (1 / 12 - x2 * (1 / 120 - x2 * (1 / 252 - x2 * (1 / 240 - x2 / 132)))); }
  // ---- the network: w_ij = sum_k (w^mg_ik)^2 A_kj (eqs. 29, 32-36) ----
  var wmg2 = new Float64Array(N * NG), W = new Float64Array(N * K);
  for (var i = 0; i < N; i++) for (var k = 0; k < NG; k++) {
    var d = Math.abs(((k - 3 * i - 1) % NG + NG + NG / 2) % NG - NG / 2);
    wmg2[i * NG + k] = d <= 1 ? 1 / 20 : (d <= 4 && rnd() < 0.5 ? 1 / 20 : 0);
  }
  var xA = new Uint8Array(N * K); for (var q = 0; q < N * K; q++) xA[q] = rnd() < 0.2 ? 1 : 0;
  for (i = 0; i < N; i++) for (k = 0; k < NG; k++) { var v = wmg2[i * NG + k]; if (!v) continue; var grp = Math.floor(k / 3);
    for (var j = 0; j < K; j++) if (xA[grp * K + j]) W[i * K + j] += v * 15; }
  var beta = new Float64Array(K), nu0 = new Float64Array(N);
  for (j = 0; j < K; j++) { var s = 0; for (i = 0; i < N; i++) s += W[i * K + j]; beta[j] = B0 / (1 + B0 * s); }
  for (i = 0; i < N; i++) nu0[i] = 10 + gauss();
  // ---- state ----
  var nOdors = 3, conc = 3, present = [], r = new Float64Array(N), cbar = new Float64Array(K), tmpl = new Float64Array(K), t = 0, timer = null;
  var order = [];
  function sniff() {
    present = []; while (present.length < nOdors) { var p = Math.floor(rnd() * K); if (present.indexOf(p) < 0) present.push(p); }
    for (i = 0; i < N; i++) { var m = nu0[i] * DT; for (var a = 0; a < present.length; a++) m += W[i * K + present[a]] * conc; r[i] = poisson(m); }
    var rn = 0; for (i = 0; i < N; i++) rn += r[i] * r[i]; rn = Math.sqrt(rn);
    for (j = 0; j < K; j++) { var dot = 0, wn = 0; for (i = 0; i < N; i++) { dot += r[i] * W[i * K + j]; wn += W[i * K + j] * W[i * K + j]; } tmpl[j] = dot / (rn * Math.sqrt(wn) + 1e-12); }
    for (j = 0; j < K; j++) cbar[j] = A0 * beta[j] * (1 + 0.1 * gauss());
    order = present.slice(); for (j = 0; j < K; j++) if (present.indexOf(j) < 0) order.push(j);
    t = 0; run();
  }
  function step() {             // Euler step of 1 ms (tau_c = 10 ms)
    var F = new Float64Array(K), den = new Float64Array(N);
    for (j = 0; j < K; j++) F[j] = beta[j] * Math.exp(digamma(Math.max(cbar[j], 1e-12) / beta[j]));
    for (i = 0; i < N; i++) { var s = nu0[i] * DT; for (j = 0; j < K; j++) s += W[i * K + j] * F[j]; den[i] = r[i] / s; }
    for (j = 0; j < K; j++) { var u = 0; for (i = 0; i < N; i++) u += W[i * K + j] * den[i];
      cbar[j] += 0.1 * (beta[j] * A0 - cbar[j] + beta[j] * F[j] * u); if (cbar[j] < 1e-9) cbar[j] = 1e-9; }
    t += 1;
  }
  function run() {
    if (timer) clearInterval(timer);
    timer = setInterval(function () { for (var s = 0; s < 5; s++) step(); b.update(); if (t >= 300) { clearInterval(timer); timer = null; } }, 30);
    b.update();
  }
  // ---- drawing: log10(cbar) bars, presented odors first ----
  var b = JXG.JSXGraph.initBoard(box.id, { boundingbox: [-25, 0.9, K + 10, -3.4], axis: false, showCopyright: false, showNavigation: false,
    pan: { enabled: false }, zoom: { enabled: false } });
  b.create("axis", [[0, -3.2], [1, -3.2]], { ticks: { visible: false }, strokeColor: C.grey });
  [-3, -2, -1, 0].forEach(function (e) { b.create("text", [-24, e, "10" + ["⁻³", "⁻²", "⁻¹", "⁰"][e + 3]], { fontSize: 11, fixed: true, color: C.grey });
    b.create("segment", [[0, e], [K, e]], { strokeColor: C.grid, strokeWidth: 1, fixed: true, highlight: false }); });
  b.create("segment", [[0, Math.log10(TH)], [K, Math.log10(TH)]], { strokeColor: C.ink, dash: 2, strokeWidth: 1, fixed: true, highlight: false });
  b.create("text", [K - 150, Math.log10(TH) + 0.12, "threshold 0.076"], { fontSize: 11, fixed: true });
  var mode = "net";
  var curve = b.create("curve", [[0], [0]], { strokeColor: C.red, strokeWidth: 1, highlight: false });
  var curveP = b.create("curve", [[0], [0]], { strokeColor: C.blue, strokeWidth: 3, highlight: false });
  function val(j) { return mode === "net" ? cbar[j] : Math.pow(10, -3 + 3.6 * tmpl[j]); }
  curve.updateDataArray = function () { var X = [], Y = []; for (var a = present.length; a < order.length; a++) { var y = Math.log10(Math.max(val(order[a]), 1e-3)); X.push(a, a, NaN); Y.push(-3.2, y, NaN); } this.dataX = X; this.dataY = Y; };
  curveP.updateDataArray = function () { var X = [], Y = []; for (var a = 0; a < present.length; a++) { var y = Math.log10(Math.max(val(order[a]), 1e-3)); X.push(a * 4 + 1, a * 4 + 1, NaN); Y.push(-3.2, y, NaN); } this.dataX = X; this.dataY = Y; };
  b.create("text", [8, 0.62, function () {
    if (!order.length) return "";
    var hit = 0, fp = 0; for (j = 0; j < K; j++) { var on = mode === "net" ? cbar[j] > TH : false; if (on) { if (present.indexOf(j) >= 0) hit++; else fp++; } }
    if (mode !== "net") { var sorted = Array.from(tmpl).sort(function (x, y) { return y - x; }), cut = sorted[present.length - 1];
      for (j = 0; j < K; j++) if (tmpl[j] >= cut) { if (present.indexOf(j) >= 0) hit++; else fp++; }
      return "template (top " + present.length + "): " + hit + "/" + present.length + " right, " + fp + " wrong"; }
    return "network " + t + " ms: " + hit + "/" + present.length + " found, " + fp + " false alarms";
  }], { fontSize: 13, fixed: true });
  ctl.slider("odors in the scene", 1, 12, 1, nOdors, function (v) { nOdors = v; }, function (x) { return x; });
  ctl.slider("concentration c", 0.5, 6, 0.5, conc, function (v) { conc = v; }, function (x) { return (+x).toFixed(1); });
  ctl.button("▶ Sniff", sniff);
  ctl.button("Show template matching / network", function () { mode = mode === "net" ? "tmpl" : "net"; b.update(); });
  sniff();
  return function () { if (timer) clearInterval(timer); };   // stop when the widget is rebuilt (theme change)
};
