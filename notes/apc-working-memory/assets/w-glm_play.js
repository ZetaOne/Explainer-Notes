// Model comparison by AIC, live. A port of apcwm.trials / fit_all: simulate the 120-condition table,
// fit the seven candidate models by least squares, draw AIC minus the lowest AIC, and report r^2.
NotesWidgets["glm_play"] = function (box, ctl, lib) {
  var JXG = lib.JXG, K = lib.colors;
  var TAU = 21.37, DELAYS = [5, 8, 12];
  var eff = 1.1, nPer = 60, seed = 1;
  var MODELS = [
    ["const"], ["const", "sample", "test", "match"], ["const", "sample", "test", "match", "D"],
    ["const", "sample", "test", "match", "D", "geno", "laser", "pbase"],
    ["const", "sample", "test", "match", "D", "geno", "laser", "pbase", "pdelay", "silence"],
    ["const", "match", "D", "silence"], ["const", "match", "D", "sil_base"]];

  function rng(s) { return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function table() {
    var rows = [];
    [0, 1].forEach(function (s) { [0, 1].forEach(function (t) { DELAYS.forEach(function (d) { [0, 1].forEach(function (g) {
      [[0, 0, [0]], [1, 0, [0, 1]], [0, 1, [0, 1]]].forEach(function (S) { S[2].forEach(function (l) {
        var D = Math.exp(-d / TAU), m = s === t ? 1 : 0;
        rows.push({ const: 1, sample: s, test: t, match: m, D: D, geno: g, laser: l, pbase: S[1], pdelay: S[0],
          silence: g * l * S[0] * d, sil_base: g * l * S[1],
          p: Math.min(0.98, Math.max(0.02, 0.55 + 0.42 * D - 0.05 * m - eff / 100 * g * l * S[0] * d)) });
      }); });
    }); }); }); });
    return rows;
  }
  function solve(A, b) {                       // Gaussian elimination with partial pivoting
    var n = b.length, M = A.map(function (r, i) { return r.concat([b[i]]); });
    for (var c = 0; c < n; c++) {
      var p = c; for (var r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
      var tmp = M[c]; M[c] = M[p]; M[p] = tmp;
      for (r = c + 1; r < n; r++) { var f = M[r][c] / M[c][c]; for (var k = c; k <= n; k++) M[r][k] -= f * M[c][k]; }
    }
    var x = new Array(n);
    for (var i = n - 1; i >= 0; i--) { var s = M[i][n]; for (var j = i + 1; j < n; j++) s -= M[i][j] * x[j]; x[i] = s / M[i][i]; }
    return x;
  }
  function fit(rows, y, names) {
    var k = names.length, XtX = [], Xty = [];
    for (var a = 0; a < k; a++) { XtX.push(new Array(k).fill(0)); Xty.push(0); }
    rows.forEach(function (r, i) {
      for (var a = 0; a < k; a++) { Xty[a] += r[names[a]] * y[i]; for (var b = 0; b < k; b++) XtX[a][b] += r[names[a]] * r[names[b]]; }
    });
    var beta = solve(XtX, Xty), rss = 0, my = 0, tss = 0, n = y.length;
    y.forEach(function (v) { my += v / n; });
    rows.forEach(function (r, i) {
      var f = 0; for (var a = 0; a < k; a++) f += beta[a] * r[names[a]];
      rss += (y[i] - f) * (y[i] - f); tss += (y[i] - my) * (y[i] - my);
    });
    return { aic: n * Math.log(2 * Math.PI * rss / n) + n + 2 * (k + 1), r2: 1 - rss / tss, k: k };
  }
  function run() {
    var rows = table(), R = rng(seed * 7919 + 13);
    var y = rows.map(function (r) { var c = 0; for (var i = 0; i < nPer; i++) if (R() < r.p) c++; return c / nPer; });
    return MODELS.map(function (m) { return fit(rows, y, m); });
  }

  var b = JXG.JSXGraph.initBoard(box.id, { boundingbox: [0.2, 62, 7.8, -9], axis: false, showCopyright: false,
    showNavigation: false, pan: { enabled: false }, zoom: { enabled: false } });
  var res = run(), top = 60;
  b.create("line", [[0, 0], [1, 0]], { strokeColor: K.grey, strokeWidth: 1, fixed: true, highlight: false });
  var bars = [], labs = [];
  for (var i = 0; i < 7; i++) (function (i) {
    function h() { var lo = Math.min.apply(null, res.map(function (r) { return r.aic; })); return Math.min(res[i].aic - lo, top * 0.9); }
    function best() { var lo = Math.min.apply(null, res.map(function (r) { return r.aic; })); return res[i].aic === lo; }
    bars.push(b.create("polygon", [[i + 0.65, 0], [i + 1.35, 0], [i + 1.35, h], [i + 0.65, h]], {
      fillColor: function () { return best() ? K.acc : K.grey; }, fillOpacity: 0.85, borders: { visible: false },
      vertices: { visible: false }, fixed: true, highlight: false }));
    b.create("text", [i + 1, -2.5, "#" + (i + 1)], { anchorX: "middle", fixed: true, fontSize: 14 });
    labs.push(b.create("text", [i + 1, -6.5, function () { return "r²=" + Math.max(0, res[i].r2).toFixed(2); }], { anchorX: "middle", fixed: true, fontSize: 11, strokeColor: K.grey }));
    b.create("text", [i + 1, function () { return h() + 3; }, function () { return best() ? "best" : (res[i].aic - Math.min.apply(null, res.map(function (r) { return r.aic; }))).toFixed(0); }],
      { anchorX: "middle", fixed: true, fontSize: 12 });
  })(i);
  b.create("text", [7.75, 57, "AIC − lowest AIC (tall bars cut)"], { anchorX: "right", fixed: true, fontSize: 13, strokeColor: K.grey });
  function update() { res = run(); b.update(); }
  ctl.slider("silencing effect (% per s of delay)", 0, 2, 0.05, eff, function (v) { eff = v; update(); });
  ctl.slider("trials per condition", 5, 200, 5, nPer, function (v) { nPer = v; update(); }, function (x) { return (+x).toFixed(0); });
  ctl.button("new sample", function () { seed++; update(); });
};
