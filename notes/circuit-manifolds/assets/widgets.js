/* widgets.js -- the moving parts of sci-anim notes:
   contents (phone drawer, current section, reading progress), side notes, step-by-step derivations,
   Manim-like SVG animations (GSAP), scroll-driven steps (Scrollama), interactive widgets (JSXGraph),
   looping clips, GIFs with a still, and folded code blocks with a copy button. */
(function () {
  "use strict";
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  // ---- contents ----------------------------------------------------------------------------
  var side = $("#side"), tocbtn = $("#tocbtn");
  if (tocbtn && side) {
    tocbtn.addEventListener("click", function (e) { e.stopPropagation(); side.classList.toggle("open"); });
    side.addEventListener("click", function (e) { if (e.target.tagName === "A" && innerWidth < 1100) side.classList.remove("open"); });
    document.addEventListener("click", function (e) { if (!side.contains(e.target)) side.classList.remove("open"); });
  }
  var heads = $$("main h2[id], main h3[id]"), prog = $(".progress");
  function onScroll() {
    var y = scrollY + 90, cur = null;
    heads.forEach(function (h) { if (h.offsetTop <= y) cur = h.id; });
    $$("#side a").forEach(function (a) { a.classList.toggle("on", a.getAttribute("href") === "#" + cur); });
    if (prog) { var m = document.documentElement.scrollHeight - innerHeight; prog.style.width = (m > 0 ? 100 * scrollY / m : 0) + "%"; }
  }
  addEventListener("scroll", onScroll, { passive: true }); onScroll();

  // ---- side notes: tap the number on narrow screens ---------------------------------------------
  $$(".sn-ref").forEach(function (b) {
    b.addEventListener("click", function () { var n = document.getElementById(b.dataset.sn); if (n) n.classList.toggle("open"); });
  });

  // ---- derivations: reveal one step at a time ---------------------------------------------------
  $$(".derive").forEach(function (d) {
    var steps = $$(".dstep", d);
    if (steps.length < 2 || d.dataset.mode === "all") return;
    var k = 1, ctl = document.createElement("div");
    ctl.className = "anim-ctl no-print";
    ctl.innerHTML = '<button type="button" data-a="next">Next step ▸</button><button type="button" data-a="all">Show all</button>' +
      '<button type="button" data-a="reset">Restart</button><span class="stepn"></span>';
    d.appendChild(ctl); d.classList.add("stepping");
    function show() {
      steps.forEach(function (s, i) { s.classList.toggle("hidden", i >= k); s.classList.toggle("fresh", i === k - 1); });
      $(".stepn", ctl).textContent = "step " + k + " / " + steps.length;
      $('[data-a="next"]', ctl).disabled = k >= steps.length;
    }
    ctl.addEventListener("click", function (e) {
      var a = e.target.dataset.a; if (!a) return;
      k = a === "next" ? Math.min(k + 1, steps.length) : a === "all" ? steps.length : 1; show();
    });
    show();
  });

  // ---- SVG step animation (Manim-like: strokes are drawn, fills and text fade in) ---------------
  // An animated figure is an inline SVG whose groups carry id="step1", "step2", ... (matplotlib: artist.set_gid).
  function Anim(fig) {
    var svg = fig; if (!$("svg", fig) || !window.gsap) return null;   // light + dark SVGs: steps run in both
    // the builder turns id="stepN" (matplotlib gid, may repeat) into data-step="N"
    var groups = [], n = 1;
    while (true) { var gs = $$('[data-step="' + n + '"]', svg); if (!gs.length) break; groups.push(gs); n++; }
    if (!groups.length) return null;
    var caps = []; try { caps = JSON.parse(fig.dataset.captions || "[]"); } catch (e) {}
    var capEl = $(".anim-cap", fig), cur = 0, tl = null;
    var dur = parseFloat(fig.dataset.dur || "1.1");
    function parts(gs) {
      var out = [];
      gs.forEach(function (g) { out = out.concat(g.matches("path,use,line,polyline,polygon,circle,ellipse,rect,text") ? [g] : $$("path, line, polyline, polygon, circle, ellipse, rect, use, text", g)); });
      return out.filter(function (el) { return !el.closest("defs, clipPath, marker, pattern, mask"); });   // shared shapes stay untouched
    }
    function prep(el) {
      if (el.tagName === "path" || el.tagName === "line" || el.tagName === "polyline") {
        var st = getComputedStyle(el), fillNone = !st.fill || st.fill === "none" || st.fillOpacity === "0";
        var dashed = st.strokeDasharray && st.strokeDasharray !== "none";   // dashed lines fade (drawing would undo the dashes)
        if (fillNone && !dashed && st.stroke && st.stroke !== "none" && el.getTotalLength) {
          var L = 0; try { L = el.getTotalLength(); } catch (e) {}
          if (L > 0) { el.__len = L; return "draw"; }
        }
      }
      return "fade";
    }
    groups.forEach(function (g) { g.__parts = parts(g).map(function (el) { return [el, prep(el)]; }); });
    function setState(k) {          // steps < k visible, the rest hidden, without animation
      groups.forEach(function (g, i) {
        var on = i < k;
        g.__parts.forEach(function (p) {
          var el = p[0];
          if (p[1] === "draw") { el.style.strokeDasharray = el.__len; el.style.strokeDashoffset = on ? 0 : el.__len; }
          el.style.opacity = on ? "" : 0;
        });
      });
      cur = k; caption();
    }
    function caption() {
      if (capEl) capEl.innerHTML = cur ? (caps[cur - 1] || "") : (caps.length ? "Press Play." : "");   // captions are rendered (KaTeX) by the builder
      var sn = $(".stepn", fig); if (sn) sn.textContent = cur + " / " + groups.length;
    }
    function playStep(i, t) {      // animate group i into view, appended to timeline t
      var g = groups[i];
      g.__parts.forEach(function (p, j) {
        var el = p[0], at = Math.min(j * 0.015, 0.5);
        if (p[1] === "draw") t.fromTo(el, { strokeDashoffset: el.__len, opacity: 1 }, { strokeDashoffset: 0, duration: dur, ease: "power1.inOut" }, "s" + i + "+=" + at);
        else t.fromTo(el, { opacity: 0 }, { opacity: 1, duration: dur * 0.6, ease: "power1.out" }, "s" + i + "+=" + (at + dur * 0.3));
      });
    }
    function to(k, animate) {
      if (tl) { tl.kill(); tl = null; }
      k = Math.max(0, Math.min(k, groups.length));
      if (!animate || reduce || k <= cur) { setState(k); return; }
      setState(cur);
      var from = cur; tl = gsap.timeline({ onComplete: function () { tl = null; } });
      for (var i = from; i < k; i++) {
        tl.addLabel("s" + i, i === from ? 0 : ">-0.1");
        (function (ii) { tl.call(function () { cur = ii + 1; caption(); }, null, "s" + ii); })(i);
        playStep(i, tl);
        if (i < k - 1) tl.to({}, { duration: parseFloat(fig.dataset.pause || "0.9") });
      }
    }
    var api = { n: groups.length, to: to, get cur() { return cur; } };
    var ctl = $(".anim-ctl", fig);
    if (ctl) ctl.addEventListener("click", function (e) {
      var a = e.target.closest("button"); if (!a) return; a = a.dataset.a;
      if (a === "play") to(groups.length, cur < groups.length ? true : (setState(0), true));
      else if (a === "next") to(cur + 1, true);
      else if (a === "prev") to(cur - 1, false);
      else if (a === "reset") to(0, false);
      else if (a === "all") to(groups.length, false);
    });
    setState(fig.classList.contains("in-scrolly") || reduce ? (reduce && !fig.classList.contains("in-scrolly") ? groups.length : 0) : 0);
    if (!reduce && fig.dataset.autoplay !== "no" && !fig.classList.contains("in-scrolly") && "IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting && cur === 0) { to(groups.length, true); io.disconnect(); } });
      }, { threshold: 0.55 });
      io.observe(fig);
    }
    return api;
  }
  var anims = {};
  $$("figure.anim").forEach(function (f) { var a = Anim(f); if (a) anims[f.id] = a; });

  // ---- scroll-driven steps -----------------------------------------------------------------------
  $$(".scrolly").forEach(function (sc) {
    var fig = $("figure", sc), a = fig && anims[fig.id];
    if (!window.scrollama) return;
    var s = scrollama();
    s.setup({ step: $$(".step", sc), offset: 0.6 }).onStepEnter(function (r) {
      $$(".step", sc).forEach(function (el) { el.classList.toggle("is-active", el === r.element); });
      var k = parseInt(r.element.dataset.show || (r.index + 1), 10);
      if (a) a.to(k, r.direction === "down");
    });
    addEventListener("resize", function () { s.resize(); });
  });

  // ---- clips and GIFs: play when visible; still image when motion is reduced ---------------------
  $$("figure video").forEach(function (v) {
    if (reduce) { v.removeAttribute("autoplay"); v.controls = true; v.pause(); return; }
    if (!("IntersectionObserver" in window)) return;
    new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } else v.pause(); });
    }, { threshold: 0.25 }).observe(v);
  });
  $$("img[data-gif]").forEach(function (im) {
    var still = im.getAttribute("src"), gif = im.dataset.gif, b = im.closest("figure").querySelector('[data-a="gif"]');
    function set(on) { im.src = on ? gif : still; if (b) b.textContent = on ? "❚❚ Pause" : "▶ Play"; }
    set(!reduce);
    if (b) b.addEventListener("click", function () { set(im.getAttribute("src") === still); });
  });

  // ---- interactive widgets -------------------------------------------------------------------------
  // notes/<name>/widgets/<id>.js registers NotesWidgets["<id>"] = function (box, ctl, lib) { ... }
  //   box: the drawing <div>, ctl: helpers to add sliders, lib: {JXG, gsap, colors}
  // colours follow the theme (same palettes as sciviz.notefig); widgets are rebuilt when the reader switches theme
  var PAL = {
    light: { ink: "#1d232b", acc: "#0e7c86", acc2: "#b0306a", orange: "#d9822b", blue: "#2f6db5", green: "#3f8f3a", grey: "#8a939c", light: "#c3c9d0", red: "#d23c3c", purple: "#7a52b3", grid: "#e3e6ea" },
    dark: { ink: "#e8ecf1", acc: "#3cc6cf", acc2: "#ff6fae", orange: "#f4a259", blue: "#74a9ff", green: "#7fd36d", grey: "#9aa5b1", light: "#55606c", red: "#ff6b6b", purple: "#b892ff", grid: "#2c333b" }
  };
  function colors() { return PAL[document.documentElement.dataset.code === "dark" ? "dark" : "light"]; }
  function controls(row) {
    return {
      slider: function (label, min, max, step, val, on, fmt) {
        var l = document.createElement("label"), i = document.createElement("input"), o = document.createElement("output");
        i.type = "range"; i.min = min; i.max = max; i.step = step; i.value = val;
        fmt = fmt || function (x) { return (+x).toPrecision(3).replace(/\.?0+$/, ""); };
        l.innerHTML = "<span>" + label + "</span>"; l.appendChild(i); l.appendChild(o); row.appendChild(l);
        function upd() { o.textContent = fmt(i.value); on(parseFloat(i.value)); }
        i.addEventListener("input", upd); upd(); return i;
      },
      button: function (label, on) {
        var b = document.createElement("button"); b.type = "button"; b.textContent = label; b.className = "hl-btn";
        b.addEventListener("click", on); row.appendChild(b); return b;
      }
    };
  }
  function buildWidget(box) {
    var f = (window.NotesWidgets || {})[box.dataset.widget], row = box.parentNode.parentNode.querySelector(".widget-ctl");
    if (!f) { box.textContent = "widget '" + box.dataset.widget + "' not found"; box.classList.add("katex-error"); return; }
    if (box.__stop) { try { box.__stop(); } catch (e) {} }
    if (window.JXG && box.__board) { try { JXG.JSXGraph.freeBoard(box.__board); } catch (e) {} }
    while (box.firstChild) box.removeChild(box.firstChild);
    while (row.firstChild) row.removeChild(row.firstChild);
    var C = colors();
    if (window.JXG) {
      var O = JXG.Options;
      O.text.strokeColor = C.ink; O.axis.strokeColor = C.grey; O.axis.ticks.strokeColor = C.grey;
      O.axis.ticks.label = O.axis.ticks.label || {}; O.axis.ticks.label.strokeColor = C.ink; O.label.strokeColor = C.ink;
      if (O.grid) O.grid.strokeColor = C.grid;
      var init = JXG.JSXGraph.initBoard;
      JXG.JSXGraph.initBoard = function (id, attr) { var b = init.call(JXG.JSXGraph, id, attr); box.__board = b; JXG.JSXGraph.initBoard = init; return b; };
    }
    try { box.__stop = f(box, controls(row), { JXG: window.JXG, gsap: window.gsap, colors: C, dark: document.documentElement.dataset.code === "dark" }); }
    catch (e) { console.error("widget " + box.dataset.widget, e); box.textContent = "widget error: " + e.message; box.classList.add("katex-error"); }
  }
  $$(".widget").forEach(buildWidget);
  document.addEventListener("notes-display", function (e) { if (e.detail.key === "theme") $$(".widget").forEach(buildWidget); });

  // ---- folded code: copy button ---------------------------------------------------------------------
  $$(".codefold").forEach(function (d) {
    var btn = $(".cf-copy", d), code = $("code", d);
    btn.addEventListener("click", function (e) {
      e.preventDefault();
      function done(ok) { btn.textContent = ok ? "Copied" : "Select the text and copy"; setTimeout(function () { btn.textContent = "Copy"; }, 1600); }
      try { navigator.clipboard.writeText(code.textContent).then(function () { done(true); }, function () { select(); done(false); }); }
      catch (err) { select(); done(false); }
      function select() { var r = document.createRange(); r.selectNodeContents(code); var sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); }
    });
  });
})();
