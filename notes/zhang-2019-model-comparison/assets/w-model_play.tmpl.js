// Build your own model: toggle task terms; ordinary least squares on the 88 combinations of Figure 3-source data 4,
// with AIC = -2 log L + 2p from the Gaussian likelihood (the same definition as the note's figures).
NotesWidgets["model_play"] = function (box, ctl, lib) {
  var JXG = lib.JXG, C = lib.colors, R = window.ZHANG_ROWS, n = R.length;
  var TERMS = [
    ["match", function (r) { return r.m; }],
    ["delay (decay)", function (r) { return r.d; }],
    ["sample", function (r) { return r.s; }],
    ["test", function (r) { return r.t; }],
    ["genotype", function (r) { return r.g; }],
    ["laser", function (r) { return r.l; }],
    ["perturb delay", function (r) { return r.pd; }],
    ["perturb baseline", function (r) { return r.pb; }],
    ["G×L×D×Pd", function (r) { return r.g * r.l * r.d * r.pd; }],
    ["G×L×Pb", function (r) { return r.g * r.l * r.pb; }]
  ];
  var on = { "match": true, "delay (decay)": true, "G×L×D×Pd": true };      // start at model #6
  function solve(A, b) {                       // Gaussian elimination with partial pivoting
    var m = b.length, M = A.map(function (row, i) { return row.concat([b[i]]); });
    for (var c = 0; c < m; c++) {
      var p = c; for (var r = c + 1; r < m; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
      var t = M[c]; M[c] = M[p]; M[p] = t;
      if (Math.abs(M[c][c]) < 1e-12) return null;
      for (r = c + 1; r < m; r++) { var f = M[r][c] / M[c][c]; for (var k = c; k <= m; k++) M[r][k] -= f * M[c][k]; }
    }
    var x = new Array(m);
    for (c = m - 1; c >= 0; c--) { var s = M[c][m]; for (k = c + 1; k < m; k++) s -= M[c][k] * x[k]; x[c] = s / M[c][c]; }
    return x;
  }
  var res = null;
  function fit() {
    var cols = [function () { return 1; }].concat(TERMS.filter(function (t) { return on[t[0]]; }).map(function (t) { return t[1]; }));
    var p = cols.length, XtX = [], Xty = [], i, j, k;
    for (i = 0; i < p; i++) { XtX.push(new Array(p).fill(0)); Xty.push(0); }
    for (k = 0; k < n; k++) { var x = cols.map(function (f) { return f(R[k]); });
      for (i = 0; i < p; i++) { Xty[i] += x[i] * R[k].y; for (j = 0; j < p; j++) XtX[i][j] += x[i] * x[j]; } }
    var b = solve(XtX, Xty);
    if (!b) { res = { bad: true }; return; }
    var yh = R.map(function (r) { var s = 0; for (var i = 0; i < p; i++) s += b[i] * cols[i](r); return s; });
    var mean = R.reduce(function (a, r) { return a + r.y; }, 0) / n, rss = 0, tss = 0;
    for (k = 0; k < n; k++) { rss += Math.pow(R[k].y - yh[k], 2); tss += Math.pow(R[k].y - mean, 2); }
    var ll = -n / 2 * (Math.log(2 * Math.PI * rss / n) + 1);
    res = { yh: yh, p: p, r2: 1 - rss / tss, aic: -2 * ll + 2 * p, bic: -2 * ll + p * Math.log(n) };
  }
  var b = JXG.JSXGraph.initBoard(box.id, { boundingbox: [-4, 102, 92, 56], axis: true, showCopyright: false, showNavigation: false,
    pan: { enabled: false }, zoom: { enabled: false } });
  R.forEach(function (r, i) { b.create("point", [i, r.y], { name: "", size: 2, fillColor: "none", strokeColor: C.ink, fixed: true, highlight: false }); });
  var cv = b.create("curve", [[0], [0]], { strokeColor: C.red, strokeWidth: 3, highlight: false });
  cv.updateDataArray = function () { fit(); if (res.bad) { this.dataX = []; this.dataY = []; return; }
    var X = [], Y = []; res.yh.forEach(function (v, i) { X.push(i - 0.5, i + 0.5); Y.push(v, v); }); this.dataX = X; this.dataY = Y; };
  b.create("text", [2, 99, function () {
    if (!res) return ""; if (res.bad) return "these terms are collinear: drop one";
    return "p = " + res.p + "   AIC = " + res.aic.toFixed(1) + "   BIC = " + res.bic.toFixed(1) + "   r² = " + res.r2.toFixed(3);
  }], { fontSize: 14, fixed: true });
  TERMS.forEach(function (t) {
    var btn = ctl.button("", function () { on[t[0]] = !on[t[0]]; lab(); b.update(); });
    function lab() { btn.textContent = (on[t[0]] ? "✓ " : "+ ") + t[0]; btn.style.opacity = on[t[0]] ? 1 : 0.65; }
    lab();
  });
  b.update();
};
