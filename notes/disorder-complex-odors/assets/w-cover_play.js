// Cover's function-counting theorem: of the 2^P ways to label P points in general position in N dimensions, a
// linear readout (with bias) can realise C(P,N) = 2 sum_{k<N} binom(P-1, k). Slide N and P; the readout sizes of the
// note (24 receptors, 150 Kenyon cells) are marked.
NotesWidgets["cover_play"] = function (box, ctl, lib) {
  var JXG = lib.JXG, C = lib.colors, N = 24, P = 230;
  function lgamma(x) { var c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5];
    var y = x, t = x + 5.5; t -= (x + 0.5) * Math.log(t); var s = 1.000000000190015; for (var j = 0; j < 6; j++) s += c[j] / ++y; return -t + Math.log(2.5066282746310005 * s / x); }
  function lbin(n, k) { return lgamma(n + 1) - lgamma(k + 1) - lgamma(n - k + 1); }
  function frac(P, N) {                           // C(P,N)/2^P, summed in log space
    if (P <= N) return 1;
    var m = -Infinity, terms = [];
    for (var k = 0; k < N; k++) { var v = Math.log(2) + lbin(P - 1, k) - P * Math.log(2); terms.push(v); if (v > m) m = v; }
    var s = 0; for (var i = 0; i < terms.length; i++) s += Math.exp(terms[i] - m);
    return Math.min(1, Math.exp(m) * s);
  }
  var b = JXG.JSXGraph.initBoard(box.id, { boundingbox: [-25, 1.12, 620, -0.14], axis: true, showCopyright: false, showNavigation: false,
    pan: { enabled: false }, zoom: { enabled: false } });
  b.create("functiongraph", [function (x) { return frac(Math.max(1, Math.round(x)), N); }, 1, 600], { strokeColor: C.acc2, strokeWidth: 3, highlight: false });
  b.create("functiongraph", [function (x) { return frac(Math.max(1, Math.round(x)), 24); }, 1, 600], { strokeColor: C.acc, strokeWidth: 1.5, dash: 2, highlight: false });
  b.create("text", [60, 0.2, "24 receptors"], { color: C.acc, fontSize: 13, fixed: true });
  b.create("segment", [[function () { return P; }, 0], [function () { return P; }, 1.05]], { strokeColor: C.grey, dash: 2, highlight: false, fixed: true });
  b.create("segment", [[function () { return 2 * N; }, -0.05], [function () { return 2 * N; }, 0.05]], { strokeColor: C.acc2, strokeWidth: 3, highlight: false, fixed: true });
  b.create("text", [20, 1.07, function () {
    var f = frac(P, N), f24 = frac(P, 24);
    function fmt(v) { return v > 1e-3 ? (100 * v).toFixed(v > 0.999 ? 1 : 1) + " %" : v.toExponential(1); }
    return P + " odors: N = " + N + " cells separate " + fmt(f) + " of labelings; 24 receptors: " + fmt(f24);
  }], { fontSize: 14, fixed: true });
  b.create("text", [function () { return 2 * N + 6; }, -0.09, "P = 2N"], { color: C.acc2, fontSize: 12, fixed: true });
  ctl.slider("readout size N", 5, 300, 1, N, function (v) { N = v; b.update(); }, function (x) { return x; });
  ctl.slider("odors to label P", 10, 600, 5, P, function (v) { P = v; b.update(); }, function (x) { return x; });
  b.update();
};
