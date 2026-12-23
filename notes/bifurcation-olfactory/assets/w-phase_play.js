// Phase plane of the paper's Na+K model (Appendix A, eq. A2): V-nullcline, n-nullcline, fixed points and a trajectory.
// Slide the current through the saddle-node (I_b = 4.513 pA for these parameters) and drag the starting point.
NotesWidgets["phase_play"] = function (box, ctl, lib) {
  var JXG = lib.JXG, C = lib.colors;
  var P = { gL: 8, gNa: 20, gK: 10, EL: -80, ENa: 60, EK: -90, C: 1, Vm: -20, Vn: -25, km: 15, kn: 5, tn: 1 };
  var I = 4.4;
  function minf(V) { return 1 / (1 + Math.exp((P.Vm - V) / P.km)); }
  function ninf(V) { return 1 / (1 + Math.exp((P.Vn - V) / P.kn)); }
  function f(V, n) { return [(I + P.gL * (P.EL - V) + P.gNa * minf(V) * (P.ENa - V) + n * P.gK * (P.EK - V)) / P.C, (ninf(V) - n) / P.tn]; }
  function vnull(V) { return (I + P.gL * (P.EL - V) + P.gNa * minf(V) * (P.ENa - V)) / (P.gK * (V - P.EK)); }
  function Ifp(V) { return -(P.gL * (P.EL - V) + P.gNa * minf(V) * (P.ENa - V) + ninf(V) * P.gK * (P.EK - V)); }
  function fixedPoints() {
    var out = [], prev = Ifp(-85) - I;
    for (var V = -85 + 0.05; V < 40; V += 0.05) { var cur = Ifp(V) - I; if (prev * cur < 0) out.push(V); prev = cur; }
    return out;
  }
  function rk4(V, n, h) {
    var k1 = f(V, n), k2 = f(V + h / 2 * k1[0], n + h / 2 * k1[1]), k3 = f(V + h / 2 * k2[0], n + h / 2 * k2[1]), k4 = f(V + h * k3[0], n + h * k3[1]);
    return [V + h / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]), n + h / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1])];
  }
  function rateHz() {                                  // spikes per second from 1 s at constant current, after 200 ms
    var V = -62, n = 0, up = false, c = 0, h = 0.02;
    for (var t = 0; t < 1200; t += h) { var s = rk4(V, n, h); V = s[0]; n = s[1];
      if (V > 0 && !up) { up = true; if (t > 200) c++; } else if (V < -20) up = false; }
    return c;
  }
  var b = JXG.JSXGraph.initBoard(box.id, { boundingbox: [-85, 0.75, 35, -0.08], axis: true, showCopyright: false, showNavigation: false,
    pan: { enabled: false }, zoom: { enabled: false }, defaultAxes: { x: { name: "V (mV)", withLabel: true, label: { position: "rt", offset: [-60, 18] } },
      y: { name: "n", withLabel: true, label: { position: "rt", offset: [8, -8] } } } });
  b.create("functiongraph", [vnull, -79, 33], { strokeColor: C.blue, strokeWidth: 2.5, highlight: false });
  b.create("functiongraph", [ninf, -85, 35], { strokeColor: C.orange, strokeWidth: 2.5, highlight: false });
  var start = b.create("point", [-70, 0.02], { name: "start", size: 5, color: C.ink, label: { offset: [8, 10] } });
  var cache = null;
  var tr = b.create("curve", [[0], [0]], { strokeColor: C.acc2, strokeWidth: 2.2, highlight: false });
  tr.updateDataArray = function () {
    var V = start.X(), n = start.Y(), X = [V], Y = [n], h = 0.02;
    for (var t = 0; t < 120; t += h) { var s = rk4(V, n, h); V = s[0]; n = s[1]; if ((t / h) % 10 < 1) { X.push(V); Y.push(n); } }
    this.dataX = X; this.dataY = Y;
  };
  var fps = [];
  function drawFixed() {
    fps.forEach(function (p) { b.removeObject(p); }); fps = [];
    fixedPoints().forEach(function (V, i) {
      var stable = i === 0;
      fps.push(b.create("point", [V, ninf(V)], { name: "", size: 5, fixed: true, strokeColor: C.acc2, fillColor: stable ? C.acc2 : "transparent", strokeWidth: 2, highlight: false }));
    });
  }
  var label = b.create("text", [-82, 0.69, function () { return cache || ""; }], { fontSize: 14, fixed: true });
  function update() {
    drawFixed();
    var r = rateHz(), fp = fixedPoints().length;
    cache = "I = " + I.toFixed(3) + " pA:  " + (fp > 1 ? "rest (stable node) + saddle" : "no rest state") + ",  firing " + r + " Hz";
    b.update();
  }
  ctl.slider("current I (pA)", 3.5, 6.5, 0.005, I, function (v) { I = v; update(); }, function (x) { return (+x).toFixed(3); });
  ctl.button("Just below I_b (4.50)", function () { I = 4.5; box.parentNode.parentNode.querySelector("input").value = 4.5; update(); });
  ctl.button("Just above I_b (4.55)", function () { I = 4.55; box.parentNode.parentNode.querySelector("input").value = 4.55; update(); });
  update();
};
