// Logistic regression by hand: P(correct) = 1 / (1 + exp(-(b0 + b1 t))) on binomial counts k of n at each delay t.
// Move the coefficients and watch the log-likelihood; "IRLS step" takes one Newton step from where you are.
// Data are written in by figs.py (non-match, laser-off trials of the simulated task).
NotesWidgets["logit_play"] = function (box, ctl, lib) {
  var JXG = lib.JXG, C = lib.colors, D = {"t": [1.0, 3.0, 5.0, 8.0, 12.0, 16.0], "k": [57, 58, 57, 54, 50, 52], "n": [60, 60, 60, 60, 60, 60], "mle": [3.1819, -0.0992]};
  var b0 = 1.5, b1 = 0.0, iter = 0;
  function sig(x) { return 1 / (1 + Math.exp(-x)); }
  function ll(a, b) {
    var s = 0;
    for (var i = 0; i < D.t.length; i++) { var p = Math.min(Math.max(sig(a + b * D.t[i]), 1e-12), 1 - 1e-12); s += D.k[i] * Math.log(p) + (D.n[i] - D.k[i]) * Math.log(1 - p); }
    return s;
  }
  var LLMAX = ll(D.mle[0], D.mle[1]);
  var board = JXG.JSXGraph.initBoard(box.id, { boundingbox: [-1.5, 1.08, 18.5, 0.36], axis: false, showCopyright: false, showNavigation: false,
    pan: { enabled: false }, zoom: { enabled: false } });
  // axes placed inside the visible window (delay on x from y = 0.45; P(correct) on y from x = 0)
  board.create("axis", [[0, 0.45], [1, 0.45]], { ticks: { majorHeight: 6, minorTicks: 0, ticksDistance: 2, label: { offset: [-4, -12] } } });
  board.create("axis", [[0, 0.45], [0, 1]], { ticks: { majorHeight: 6, minorTicks: 0, ticksDistance: 0.1, label: { offset: [-30, 0] } } });
  board.create("text", [15.5, 0.4, "delay (s)"], { fontSize: 13, fixed: true });
  for (var i = 0; i < D.t.length; i++) {
    (function (i) {
      var p = D.k[i] / D.n[i], se = Math.sqrt(p * (1 - p) / D.n[i]);
      board.create("segment", [[D.t[i], p - se], [D.t[i], p + se]], { strokeColor: C.ink, strokeWidth: 2, fixed: true, highlight: false });
      board.create("point", [D.t[i], p], { name: "", size: 4, color: C.ink, fixed: true, highlight: false });
    })(i);
  }
  board.create("functiongraph", [function (t) { return sig(b0 + b1 * t); }, -1, 18], { strokeColor: C.acc, strokeWidth: 3, highlight: false });
  board.create("text", [0.4, 0.52, function () {
    return "log L = " + ll(b0, b1).toFixed(2) + "   (maximum " + LLMAX.toFixed(2) + ")   deviance gap = " + (2 * (LLMAX - ll(b0, b1))).toFixed(2) + (iter ? "   IRLS steps: " + iter : "");
  }], { fontSize: 13, fixed: true });
  var s0 = ctl.slider("intercept β₀", -1, 6, 0.01, b0, function (v) { b0 = v; iter = 0; board.update(); });
  var s1 = ctl.slider("slope β₁ (per s)", -0.4, 0.2, 0.001, b1, function (v) { b1 = v; iter = 0; board.update(); });
  function newton() {             // one IRLS / Newton step on the binomial log-likelihood
    var g0 = 0, g1 = 0, h00 = 0, h01 = 0, h11 = 0;
    for (var i = 0; i < D.t.length; i++) {
      var p = sig(b0 + b1 * D.t[i]), w = D.n[i] * p * (1 - p), r = D.k[i] - D.n[i] * p, t = D.t[i];
      g0 += r; g1 += r * t; h00 += w; h01 += w * t; h11 += w * t * t;
    }
    var det = h00 * h11 - h01 * h01;
    b0 += (h11 * g0 - h01 * g1) / det; b1 += (-h01 * g0 + h00 * g1) / det;
  }
  function show() {            // move the sliders and their readouts without firing their handlers (which would round the values)
    s0.value = b0; s1.value = b1;
    s0.parentNode.querySelector("output").textContent = b0.toFixed(3);
    s1.parentNode.querySelector("output").textContent = b1.toFixed(4);
    board.update();
  }
  ctl.button("IRLS step", function () { newton(); iter += 1; show(); });
  ctl.button("Reset", function () { b0 = 1.5; b1 = 0; iter = 0; show(); });
  board.update();
};
