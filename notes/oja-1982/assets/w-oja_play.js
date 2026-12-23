// Oja's averaged flow  dw/dt = C w - (w^T C w) w  for a 2-D Gaussian input cloud.
// Drag the start w(0); change the cloud's direction and shape; the path and its end update live.
NotesWidgets["oja_play"] = function (box, ctl, lib) {
  var JXG = lib.JXG, K = lib.colors;
  var th = 30, ratio = 0.15, T = 8;
  var b = JXG.JSXGraph.initBoard(box.id, { boundingbox: [-2, 1.5, 2, -1.5], axis: true, showCopyright: false,
    showNavigation: false, keepaspectratio: true, pan: { enabled: false }, zoom: { enabled: false },
    defaultAxes: { x: { ticks: { majorHeight: 6, minorTicks: 0 } }, y: { ticks: { majorHeight: 6, minorTicks: 0 } } } });
  function Cm() {
    var t = th * Math.PI / 180, c = Math.cos(t), s = Math.sin(t), l1 = 1, l2 = ratio;
    return [[l1 * c * c + l2 * s * s, (l1 - l2) * c * s], [(l1 - l2) * c * s, l1 * s * s + l2 * c * c]];
  }
  function path() {
    var C = Cm(), w = [w0.X(), w0.Y()], X = [w[0]], Y = [w[1]], dt = 0.02;
    for (var i = 0; i < T / dt; i++) {
      var cw = [C[0][0] * w[0] + C[0][1] * w[1], C[1][0] * w[0] + C[1][1] * w[1]], q = w[0] * cw[0] + w[1] * cw[1];
      w = [w[0] + dt * (cw[0] - q * w[0]), w[1] + dt * (cw[1] - q * w[1])];
      X.push(w[0]); Y.push(w[1]);
    }
    return [X, Y];
  }
  // the input cloud as its 2-sigma ellipse
  b.create("curve", [function (u) { var t = th * Math.PI / 180; return 2 * (Math.cos(t) * Math.cos(u) - Math.sqrt(ratio) * Math.sin(t) * Math.sin(u)); },
    function (u) { var t = th * Math.PI / 180; return 2 * (Math.sin(t) * Math.cos(u) + Math.sqrt(ratio) * Math.cos(t) * Math.sin(u)); }, 0, 2 * Math.PI],
    { strokeColor: K.grey, fillColor: K.grey, fillOpacity: 0.12, strokeWidth: 1 });
  b.create("circle", [[0, 0], 1], { strokeColor: K.grey, dash: 2, strokeWidth: 1, fixed: true, highlight: false });
  b.create("line", [[0, 0], [function () { return Math.cos(th * Math.PI / 180); }, function () { return Math.sin(th * Math.PI / 180); }]],
    { strokeColor: K.acc2, strokeWidth: 1.5, strokeOpacity: 0.7, fixed: true, highlight: false });
  var w0 = b.create("point", [-0.35, 0.75], { name: "w(0)", color: K.ink, size: 4, label: { offset: [-38, 10] } });
  var cache = null;
  var curve = b.create("curve", [[0], [0]], { strokeColor: K.acc, strokeWidth: 2.2 });
  curve.updateDataArray = function () { cache = path(); this.dataX = cache[0]; this.dataY = cache[1]; };
  var end = b.create("point", [function () { return cache ? cache[0][cache[0].length - 1] : 0; }, function () { return cache ? cache[1][cache[1].length - 1] : 0; }],
    { name: "", color: K.acc, size: 3, fixed: true });
  b.create("text", [-1.9, -1.25, function () {
    if (!cache) return "";
    var n = cache[0].length - 1, x = cache[0][n], y = cache[1][n], L = Math.hypot(x, y), t = th * Math.PI / 180;
    var ang = Math.acos(Math.min(1, Math.abs(x * Math.cos(t) + y * Math.sin(t)) / L)) * 180 / Math.PI;
    return "end: |w| = " + L.toFixed(3) + ", angle to e₁ = " + ang.toFixed(1) + "°";
  }], { fontSize: 14, fixed: true });
  ctl.slider("cloud direction", 0, 180, 1, th, function (v) { th = v; b.update(); }, function (x) { return x + "°"; });
  ctl.slider("λ₂ / λ₁", 0, 1, 0.01, ratio, function (v) { ratio = v; b.update(); });
  ctl.slider("learning time", 0.5, 30, 0.5, T, function (v) { T = v; b.update(); });
  b.update();
};
