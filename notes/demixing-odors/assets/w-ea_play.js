// Explaining away in receptor space: 2 receptor types, 3 odors (odor 3 drives both). Drag the sniff r; the paper's update
// (eq. 25, alpha0 = 1/3, a sparse prior) runs from rest and its prediction nu0*Dt + W F(cbar) is drawn as a path.
NotesWidgets["ea_play"] = function (box, ctl, lib) {
  var JXG = lib.JXG, C = lib.colors;
  var W = [[3, 0.5, 2], [0.5, 3, 2]], NU = [0.5, 0.5], A0 = 1 / 3, B0 = 2, beta = [], ITER = 400;
  for (var j = 0; j < 3; j++) beta[j] = B0 / (1 + B0 * (W[0][j] + W[1][j]));
  function digamma(x) { var a = 0; while (x < 6) { a -= 1 / x; x += 1; } var x2 = 1 / (x * x);
    return a + Math.log(x) - 0.5 / x - x2 * (1 / 12 - x2 * (1 / 120 - x2 * (1 / 252 - x2 * (1 / 240 - x2 / 132)))); }
  function F(c, j) { return beta[j] * Math.exp(digamma(Math.max(c, 1e-12) / beta[j])); }
  var b = JXG.JSXGraph.initBoard(box.id, { boundingbox: [-0.6, 8, 8, -0.8], axis: true, showCopyright: false, showNavigation: false,
    keepaspectratio: true, pan: { enabled: false }, zoom: { enabled: false } });
  var cols = [C.acc, C.orange, C.purple];
  var LEN = [1.6, 1.6, 2.3], LAB = [[0.4, -0.35], [-0.95, 0.25], [0.25, 0.1]];   // odor 3's tip and label kept clear of the (4, 4) sniff
  for (j = 0; j < 3; j++) {
    (function (j) {
      var tx = NU[0] + LEN[j] * W[0][j], ty = NU[1] + LEN[j] * W[1][j];
      b.create("arrow", [[NU[0], NU[1]], [tx, ty]], { strokeColor: cols[j], strokeWidth: 3, fixed: true, highlight: false });
      b.create("text", [tx + LAB[j][0], ty + LAB[j][1], "odor " + (j + 1)], { color: cols[j], fontSize: 14, fixed: true });
    })(j);
  }
  var r = b.create("point", [4, 4], { name: "sniff r", size: 6, color: C.ink, label: { offset: [10, 12], fontSize: 14 } });
  var res = null;
  function solve() {
    var c = [A0 * beta[0], A0 * beta[1], A0 * beta[2]], X = [], Y = [];
    var rr = [Math.max(0, r.X()), Math.max(0, r.Y())];
    for (var t = 0; t < ITER; t++) {
      var f = [F(c[0], 0), F(c[1], 1), F(c[2], 2)], pred = [], k, i;
      for (i = 0; i < 2; i++) pred[i] = NU[i] + W[i][0] * f[0] + W[i][1] * f[1] + W[i][2] * f[2];
      for (k = 0; k < 3; k++) {
        var u = 0; for (i = 0; i < 2; i++) u += W[i][k] * rr[i] / pred[i];
        c[k] += 0.1 * (beta[k] * A0 + beta[k] * f[k] * u - c[k]); if (c[k] < 1e-9) c[k] = 1e-9;
      }
      f = [F(c[0], 0), F(c[1], 1), F(c[2], 2)];
      X.push(NU[0] + W[0][0] * f[0] + W[0][1] * f[1] + W[0][2] * f[2]); Y.push(NU[1] + W[1][0] * f[0] + W[1][1] * f[1] + W[1][2] * f[2]);
    }
    res = { c: c, X: X, Y: Y };
  }
  var path = b.create("curve", [[0], [0]], { strokeColor: C.acc2, strokeWidth: 3, highlight: false });
  path.updateDataArray = function () { solve(); this.dataX = res.X; this.dataY = res.Y; };
  b.create("point", [function () { return res ? res.X[res.X.length - 1] : 0; }, function () { return res ? res.Y[res.Y.length - 1] : 0; }],
    { name: "prediction", size: 4, color: C.acc2, fixed: true, label: { offset: [10, -14], fontSize: 13, strokeColor: C.acc2 } });
  b.create("text", [0, 7.4, function () {
    if (!res) return "";
    return "credit: odor 1 = " + res.c[0].toFixed(2) + ",  odor 2 = " + res.c[1].toFixed(2) + ",  odor 3 = " + res.c[2].toFixed(2);
  }], { fontSize: 14, fixed: true });
  ctl.button("Ambiguous sniff (4, 4)", function () { r.moveTo([4, 4]); b.update(); });
  ctl.button("Mostly receptor 1 (6, 1)", function () { r.moveTo([6, 1]); b.update(); });
  ctl.button("Strong (7, 7)", function () { r.moveTo([7, 7]); b.update(); });
  b.update();
};
