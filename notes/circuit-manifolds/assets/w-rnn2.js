// Two-neuron rate network  tau dx/dt = -x + W tanh(x):  W = [[a, b - c], [b + c, a]].
// a = self-excitation, b = symmetric (mutual) coupling, c = rotation (antisymmetric part).
// Drag the start point; the trajectory, the vector field and the fixed points update.
NotesWidgets["rnn2"] = function (box, ctl, lib) {
  var JXG = lib.JXG, C = lib.colors;
  var a = 1.6, bb = 0.0, c = 0.0;
  function W() { return [[a, bb - c], [bb + c, a]]; }
  function f(x, y) {
    var w = W(), tx = Math.tanh(x), ty = Math.tanh(y);
    return [-x + w[0][0] * tx + w[0][1] * ty, -y + w[1][0] * tx + w[1][1] * ty];
  }
  function rk4(x, y, h) {
    var k1 = f(x, y), k2 = f(x + h / 2 * k1[0], y + h / 2 * k1[1]), k3 = f(x + h / 2 * k2[0], y + h / 2 * k2[1]), k4 = f(x + h * k3[0], y + h * k3[1]);
    return [x + h / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]), y + h / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1])];
  }
  function jac(x, y) {
    var w = W(), dx = 1 - Math.tanh(x) * Math.tanh(x), dy = 1 - Math.tanh(y) * Math.tanh(y);
    return [[-1 + w[0][0] * dx, w[0][1] * dy], [w[1][0] * dx, -1 + w[1][1] * dy]];
  }
  function fixedPoints() {           // Newton from a grid of starts
    var out = [];
    for (var i = -4; i <= 4; i++) for (var j = -4; j <= 4; j++) {
      var x = i * 0.7, y = j * 0.7, ok = false;
      for (var k = 0; k < 60; k++) {
        var F = f(x, y), J = jac(x, y), det = J[0][0] * J[1][1] - J[0][1] * J[1][0];
        if (Math.abs(det) < 1e-12) break;
        var dx = (J[1][1] * F[0] - J[0][1] * F[1]) / det, dy = (-J[1][0] * F[0] + J[0][0] * F[1]) / det;
        x -= dx; y -= dy;
        if (Math.abs(dx) + Math.abs(dy) < 1e-10) { ok = true; break; }
      }
      if (!ok || Math.abs(x) > 4 || Math.abs(y) > 4) continue;
      if (out.some(function (p) { return Math.abs(p[0] - x) + Math.abs(p[1] - y) < 1e-4; })) continue;
      var J2 = jac(x, y), tr = J2[0][0] + J2[1][1], dt = J2[0][0] * J2[1][1] - J2[0][1] * J2[1][0];
      out.push([x, y, dt < 0 ? "saddle" : (tr < 0 ? "stable" : "unstable")]);
    }
    return out;
  }
  var b = JXG.JSXGraph.initBoard(box.id, { boundingbox: [-3.2, 3.2, 3.2, -3.2], axis: true, keepaspectratio: true, showCopyright: false,
    showNavigation: false, pan: { enabled: false }, zoom: { enabled: false },
    defaultAxes: { x: { name: "x₁", withLabel: true, label: { position: "rt", offset: [-18, 16] } },
                   y: { name: "x₂", withLabel: true, label: { position: "rt", offset: [8, -8] } } } });
  var arrows = [];
  function drawField() {
    arrows.forEach(function (o) { b.removeObject(o); }); arrows = [];
    for (var i = -6; i <= 6; i++) for (var j = -6; j <= 6; j++) {
      var x = i * 0.5, y = j * 0.5, v = f(x, y), n = Math.hypot(v[0], v[1]);
      if (n < 1e-9) continue;
      var s = 0.2 / Math.max(n, 0.4) * Math.min(n, 1.5) / 1.5 + 0.05;
      arrows.push(b.create("arrow", [[x, y], [x + s * v[0] / n, y + s * v[1] / n]],
        { strokeColor: C.grey, strokeWidth: 1, fixed: true, highlight: false, lastArrow: { type: 2, size: 4 } }));
    }
  }
  var start = b.create("point", [2.2, -1.4], { name: "start", size: 5, color: C.ink, label: { offset: [8, 10] } });
  var tr = b.create("curve", [[0], [0]], { strokeColor: C.acc, strokeWidth: 2.6, highlight: false });
  tr.updateDataArray = function () {
    var x = start.X(), y = start.Y(), X = [x], Y = [y], h = 0.02;
    for (var t = 0; t < 40; t += h) { var s = rk4(x, y, h); x = s[0]; y = s[1]; X.push(x); Y.push(y); }
    this.dataX = X; this.dataY = Y;
  };
  var fps = [], info = "";
  function drawFixed() {
    fps.forEach(function (p) { b.removeObject(p); }); fps = [];
    var P = fixedPoints(), n = { stable: 0, saddle: 0, unstable: 0 };
    P.forEach(function (p) {
      n[p[2]]++;
      fps.push(b.create("point", [p[0], p[1]], { name: "", size: 5, fixed: true, strokeColor: C.orange,
        fillColor: p[2] === "stable" ? C.orange : "transparent", strokeWidth: 2, face: p[2] === "saddle" ? "square" : "circle", highlight: false }));
    });
    // a limit cycle shows up as a trajectory that neither settles nor escapes
    var x = start.X(), y = start.Y();
    for (var t = 0; t < 200; t += 0.02) { var s = rk4(x, y, 0.02); x = s[0]; y = s[1]; }
    var settled = P.some(function (p) { return p[2] === "stable" && Math.hypot(p[0] - x, p[1] - y) < 0.02; });
    info = n.stable + " stable point" + (n.stable === 1 ? "" : "s") + ", " + n.saddle + " saddle" + (n.saddle === 1 ? "" : "s") +
      (settled ? "" : (n.stable === 0 ? " · the trajectory keeps cycling" : " · this start does not settle"));
  }
  b.create("text", [-3.05, 2.95, function () { return info; }], { fontSize: 14, fixed: true, color: C.ink });
  function update() { drawField(); drawFixed(); b.update(); }
  start.on("drag", function () { drawFixed(); b.update(); });
  ctl.slider("self-excitation a", 0, 3, 0.05, a, function (v) { a = v; update(); });
  ctl.slider("mutual coupling b", -2, 2, 0.05, bb, function (v) { bb = v; update(); });
  ctl.slider("rotation c", 0, 3, 0.05, c, function (v) { c = v; update(); });
  update();
};
