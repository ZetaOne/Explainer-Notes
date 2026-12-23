// Compressed sensing in your browser: a K-sparse, non-negative "odor" with N = 80 possible molecules is measured by
// M random sensors; recovered by projected iterative soft thresholding (ISTA), which minimises
// ||y - R x||^2 / 2 + lambda ||x||_1 with x >= 0. Change K and M, or draw a new odor and new sensors.
NotesWidgets["cs_play"] = function (box, ctl, lib) {
  var JXG = lib.JXG, C = lib.colors, N = 80, M = 24, K = 4, seed = 7;
  function rnd() { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
  function gauss() { return Math.sqrt(-2 * Math.log(rnd() + 1e-12)) * Math.cos(2 * Math.PI * rnd()); }
  var R, x, xh, err;
  function draw() {
    R = []; for (var i = 0; i < M; i++) { R.push([]); for (var j = 0; j < N; j++) R[i].push(gauss() / Math.sqrt(M)); }
    x = new Array(N).fill(0); var used = {};
    for (var k = 0; k < K; k++) { var p; do { p = Math.floor(rnd() * N); } while (used[p]); used[p] = 1; x[p] = 0.3 + 1.7 * rnd(); }
    solve();
  }
  function solve() {
    var y = [], i, j, it;
    for (i = 0; i < M; i++) { var s = 0; for (j = 0; j < N; j++) s += R[i][j] * x[j]; y.push(s); }
    var L = 0;                                        // step from a power-iteration estimate of ||R||^2
    var v = new Array(N).fill(1);
    for (it = 0; it < 30; it++) { var u = []; for (i = 0; i < M; i++) { var s2 = 0; for (j = 0; j < N; j++) s2 += R[i][j] * v[j]; u.push(s2); }
      var w = new Array(N).fill(0); for (j = 0; j < N; j++) for (i = 0; i < M; i++) w[j] += R[i][j] * u[i];
      var nn = Math.sqrt(w.reduce(function (a, c) { return a + c * c; }, 0)); L = nn; v = w.map(function (c) { return c / nn; }); }
    var t = 1 / L, lam = 0.002; xh = new Array(N).fill(0);
    for (it = 0; it < 4000; it++) {
      var r = []; for (i = 0; i < M; i++) { var s3 = 0; for (j = 0; j < N; j++) s3 += R[i][j] * xh[j]; r.push(s3 - y[i]); }
      for (j = 0; j < N; j++) { var g = 0; for (i = 0; i < M; i++) g += R[i][j] * r[i]; xh[j] = Math.max(0, xh[j] - t * g - t * lam); }
    }
    err = 0; for (j = 0; j < N; j++) err += (xh[j] - x[j]) * (xh[j] - x[j]); err /= N;
  }
  draw();                                           // compute first: the board reads x, xh and err as it is built
  var b = JXG.JSXGraph.initBoard(box.id, { boundingbox: [-3, 2.4, N + 2, -0.35], axis: false, showCopyright: false, showNavigation: false,
    pan: { enabled: false }, zoom: { enabled: false } });
  b.create("segment", [[0, 0], [N, 0]], { strokeColor: C.grey, fixed: true, highlight: false });
  var tru = b.create("curve", [[0], [0]], { strokeColor: C.orange, strokeWidth: 5, highlight: false });
  var rec = b.create("curve", [[0], [0]], { strokeColor: C.acc, strokeWidth: 2.5, highlight: false });
  tru.updateDataArray = function () { var X = [], Y = []; for (var j = 0; j < N; j++) if (x[j] > 0) { X.push(j, j, NaN); Y.push(0, x[j], NaN); } this.dataX = X; this.dataY = Y; };
  rec.updateDataArray = function () { var X = [], Y = []; for (var j = 0; j < N; j++) if (xh[j] > 0.02) { X.push(j + 0.35, j + 0.35, NaN); Y.push(0, xh[j], NaN); } this.dataX = X; this.dataY = Y; };
  b.create("text", [1, 2.25, function () {
    return "N = " + N + " molecules, K = " + K + " present, M = " + M + " sensors";
  }], { fontSize: 14, fixed: true });
  b.create("text", [1, 1.98, function () {
    return "mean squared error " + err.toExponential(1) + (err < 0.01 ? "  (decoded)" : "  (failed)");
  }], { fontSize: 14, fixed: true });
  b.create("text", [1, 1.72, "orange: true odor   teal: recovered"], { fontSize: 12, fixed: true, color: C.grey });
  ctl.slider("molecules present K", 1, 20, 1, K, function (v) { K = v; draw(); b.update(); }, function (x) { return x; });
  ctl.slider("sensors M", 4, 60, 1, M, function (v) { M = v; draw(); b.update(); }, function (x) { return x; });
  ctl.button("New odor and sensors", function () { seed = Math.floor(Math.random() * 1e9); draw(); b.update(); });
  b.update();
};
