/* display.js -- the Display panel of sci-anim notes: theme (the 13 XPPAUT-Web themes), text size, font,
   column width and line spacing. Same idea and storage style as pyauto-xpp and the books: choices are kept in
   this browser (localStorage "notes-display"), applied before the first paint by the <head> snippet the
   builder inlines (window.NOTES_DISPLAY), and ?theme=..&textsize=..&font=..&width=..&spacing=.. in the address
   applies a choice to one visit without saving it (used by `sciviz notes check`). */
(function () {
  "use strict";
  var D = window.NOTES_DISPLAY, root = document.documentElement;
  if (!D) return;
  var OPTS = {
    textsize: [["90", "Aa", "90 %"], ["100", "Aa", "100 %"], ["112", "Aa", "112 %"], ["125", "Aa", "125 %"], ["140", "Aa", "140 %"]],
    width: [["narrow", "Narrow"], ["normal", "Normal"], ["wide", "Wide"]],
    spacing: [["compact", "Compact"], ["normal", "Normal"], ["airy", "Airy"]]
  };
  function save() { try { localStorage.setItem("notes-display", JSON.stringify(D.cur)); } catch (e) {} }
  function setTheme(t) {
    if (t === "system") root.removeAttribute("data-theme"); else root.setAttribute("data-theme", t);
    var dark = t === "system" ? matchMedia("(prefers-color-scheme: dark)").matches : D.DARK[t];
    root.dataset.code = dark ? "dark" : "light";
    var mc = document.querySelector('meta[name="theme-color"]');
    if (mc) mc.content = getComputedStyle(root).getPropertyValue("--bar").trim() || "#ffffff";
  }
  function loadFont(f) {
    var url = D.FONTS[f];
    if (url && !document.getElementById("webfont-" + f)) {
      var l = document.createElement("link"); l.rel = "stylesheet"; l.href = url; l.id = "webfont-" + f; document.head.appendChild(l);
    }
  }
  function apply(k, v) {
    D.cur[k] = v;
    if (k === "theme") setTheme(v);
    else { root.dataset[k] = v; if (k === "font") loadFont(v); }
    save(); refresh();
    document.dispatchEvent(new CustomEvent("notes-display", { detail: { key: k, value: v } }));
  }
  function btn(label, k, v, extra) {
    var b = document.createElement("button");
    b.type = "button"; b.setAttribute("role", "radio"); b.dataset.k = k; b.dataset.v = v;
    b.innerHTML = (extra || "") + "<span>" + label + "</span>";
    b.addEventListener("click", function () { apply(k, v); });
    return b;
  }
  function group(title, cls, nodes) {
    var h = document.createElement("div"); h.className = "head"; h.textContent = title;
    var g = document.createElement("div"); g.className = cls; g.setAttribute("role", "radiogroup");
    nodes.forEach(function (n) { g.appendChild(n); });
    return [h, g];
  }
  var panel = document.getElementById("displaypanel");
  if (panel) {
    var parts = [];
    parts = parts.concat(group("Text size", "seg", OPTS.textsize.map(function (o, i) {
      var b = btn(o[1], "textsize", o[0]); b.title = o[2]; b.style.fontSize = (0.78 + i * 0.12) + "rem"; return b; })));
    parts = parts.concat(group("Font", "list", D.FONTLIST.map(function (f) {
      var b = btn(f[1], "font", f[0], ""); b.style.fontFamily = f[2];
      var s = document.createElement("small"); s.textContent = f[3] ? "web" : ""; b.appendChild(s); return b; })));
    parts = parts.concat(group("Column width", "seg", OPTS.width.map(function (o) { return btn(o[1], "width", o[0]); })));
    parts = parts.concat(group("Line spacing", "seg", OPTS.spacing.map(function (o) { return btn(o[1], "spacing", o[0]); })));
    parts = parts.concat(group("Theme", "list", D.THEMES.map(function (t) {
      var sw = '<span class="swatch">' + t.swatch.map(function (c) { return '<i style="background:' + c + '"></i>'; }).join("") + "</span>";
      return btn(t.name, "theme", t.id, sw); })));
    parts.forEach(function (n, i) {
      if (i && n.className === "head") { var s = document.createElement("div"); s.className = "sep"; panel.appendChild(s); }
      panel.appendChild(n);
    });
  }
  function refresh() {
    if (!panel) return;
    var bs = panel.querySelectorAll("button[role=radio]");
    for (var i = 0; i < bs.length; i++) bs[i].setAttribute("aria-checked", String(D.cur[bs[i].dataset.k] === bs[i].dataset.v));
  }
  refresh();
  setTheme(D.cur.theme);
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", function () { if (D.cur.theme === "system") setTheme("system"); });
  // close the toolbar menus on Esc or a click elsewhere
  document.addEventListener("click", function (e) {
    var ds = document.querySelectorAll(".bar details[open]");
    for (var i = 0; i < ds.length; i++) if (!ds[i].contains(e.target)) ds[i].open = false;
  });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    var ds = document.querySelectorAll(".bar details[open]");
    for (var i = 0; i < ds.length; i++) { ds[i].open = false; ds[i].querySelector("summary").focus(); }
  });
})();
