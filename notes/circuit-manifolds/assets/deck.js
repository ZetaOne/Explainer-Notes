/* deck.js -- stacks of slides: left/right between chapters, up/down inside one.
   Slides that are not shown are moved off screen with a transform (not display:none), so figures and
   widgets keep their size and the step animations start when their slide comes into view. */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var stacks = $$(".deck > .stack").map(function (st) { return $$(":scope > .slide", st); });
  var cur = [0, 0], last = stacks.map(function () { return 0; });
  var map = $(".deck-map"), num = $(".deck-num"), prog = $(".bar .progress");
  var total = stacks.reduce(function (a, s) { return a + s.length; }, 0);
  if (prog) prog.classList.add("deck-prog");

  // mini map: one column of squares per stack
  stacks.forEach(function (s, i) {
    var col = document.createElement("div"); col.className = "col";
    col.title = $$(".deck > .stack")[i].dataset.title || "";
    s.forEach(function (_, j) {
      var d = document.createElement("i");
      d.addEventListener("click", function () { go(i, j); });
      col.appendChild(d);
    });
    map.appendChild(col);
  });

  function place() {
    stacks.forEach(function (s, i) {
      s.forEach(function (sl, j) {
        var dx = i - cur[0], dy = i === cur[0] ? j - cur[1] : j - last[i];
        sl.style.transform = "translate(" + (dx * 100) + "vw," + (dy * 100) + "vh)";
        var on = dx === 0 && (i === cur[0] ? j === cur[1] : false);
        sl.classList.toggle("off", !on); sl.classList.toggle("cur", on);
        sl.setAttribute("aria-hidden", on ? "false" : "true");
      });
    });
    $$(".col", map).forEach(function (c, i) {
      c.classList.toggle("cur", i === cur[0]);
      $$("i", c).forEach(function (d, j) { d.classList.toggle("on", i === cur[0] && j === cur[1]); });
    });
    var n = 0; for (var i = 0; i < cur[0]; i++) n += stacks[i].length; n += cur[1] + 1;
    if (num) num.textContent = cur[0] + "." + cur[1] + "  ·  " + n + " / " + total;
    if (prog) prog.style.width = (100 * (n - 1) / Math.max(1, total - 1)) + "%";
    var b = function (k) { return $('.deck-nav [data-go="' + k + '"]'); };
    b("left").disabled = cur[0] === 0; b("right").disabled = cur[0] === stacks.length - 1;
    b("up").disabled = cur[1] === 0; b("down").disabled = cur[1] === stacks[cur[0]].length - 1;
    var h = "#/" + cur[0] + (cur[1] ? "/" + cur[1] : "");
    if (location.hash !== h) history.replaceState(null, "", h);
  }
  function go(i, j) {
    i = Math.max(0, Math.min(stacks.length - 1, i));
    j = Math.max(0, Math.min(stacks[i].length - 1, j == null ? 0 : j));
    cur = [i, j]; last[i] = j; place();
    var sl = stacks[i][j]; sl.scrollTop = 0;
    document.dispatchEvent(new CustomEvent("deck-slide", { detail: { stack: i, slide: j, el: sl } }));
  }
  function next() {          // linear order: down the stack, then the next stack
    if (cur[1] < stacks[cur[0]].length - 1) go(cur[0], cur[1] + 1); else if (cur[0] < stacks.length - 1) go(cur[0] + 1, 0);
  }
  function prev() {
    if (cur[1] > 0) go(cur[0], cur[1] - 1); else if (cur[0] > 0) go(cur[0] - 1, stacks[cur[0] - 1].length - 1);
  }
  var act = {
    left: function () { go(cur[0] - 1, 0); }, right: function () { go(cur[0] + 1, 0); },
    up: function () { go(cur[0], cur[1] - 1); }, down: function () { go(cur[0], cur[1] + 1); }
  };
  $(".deck-nav").addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) act[b.dataset.go](); });

  // overview (O / Esc)
  function overview(on) {
    document.body.classList.toggle("overview", on);
    if (on) { stacks.forEach(function (s) { s.forEach(function (sl) { sl.style.transform = ""; }); });
      var c = stacks[cur[0]][cur[1]]; c.scrollIntoView({ block: "center", inline: "center" }); }
    else place();
  }
  stacks.forEach(function (s, i) { s.forEach(function (sl, j) {
    sl.addEventListener("click", function () { if (document.body.classList.contains("overview")) { overview(false); go(i, j); } });
  }); });
  var ov = $("#ovbtn"); if (ov) ov.addEventListener("click", function () { overview(!document.body.classList.contains("overview")); });

  // key help
  var keys = document.createElement("div"); keys.className = "keys";
  keys.innerHTML = "<div><b>Keys</b><br><kbd>→</kbd> <kbd>←</kbd> next / previous chapter<br><kbd>↓</kbd> <kbd>↑</kbd> deeper / back up" +
    "<br><kbd>Space</kbd> <kbd>PgDn</kbd> next slide in reading order (<kbd>Shift</kbd>+<kbd>Space</kbd> back)" +
    "<br><kbd>O</kbd> overview · <kbd>F</kbd> full screen · <kbd>S</kbd> speaker notes · <kbd>Home</kbd> <kbd>End</kbd></div>";
  document.body.appendChild(keys);
  keys.addEventListener("click", function () { keys.classList.remove("open"); });

  document.addEventListener("keydown", function (e) {
    if (e.target.closest && e.target.closest("input, textarea, select, .display")) return;
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    var k = e.key, ovOn = document.body.classList.contains("overview");
    if (k === "o" || k === "O" || (k === "Escape" && ovOn)) { overview(!ovOn); }
    else if (ovOn) return;
    else if (k === "ArrowRight") act.right();
    else if (k === "ArrowLeft") act.left();
    else if (k === "ArrowDown") { var s = stacks[cur[0]][cur[1]]; if (s.scrollTop + s.clientHeight < s.scrollHeight - 4 && e.shiftKey) return; act.down(); }
    else if (k === "ArrowUp") act.up();
    else if (k === " " || k === "PageDown") { e.shiftKey ? prev() : next(); }
    else if (k === "PageUp" || k === "Backspace") prev();
    else if (k === "Home") go(0, 0);
    else if (k === "End") go(stacks.length - 1, 0);
    else if (k === "f" || k === "F") { if (!document.fullscreenElement) document.documentElement.requestFullscreen && document.documentElement.requestFullscreen(); else document.exitFullscreen(); }
    else if (k === "s" || k === "S") document.body.classList.toggle("show-notes");
    else if (k === "?") keys.classList.toggle("open");
    else return;
    e.preventDefault();
  });
  // swipe
  var t0 = null;
  addEventListener("touchstart", function (e) { t0 = [e.touches[0].clientX, e.touches[0].clientY]; }, { passive: true });
  addEventListener("touchend", function (e) {
    if (!t0) return; var dx = e.changedTouches[0].clientX - t0[0], dy = e.changedTouches[0].clientY - t0[1]; t0 = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > 1.5 * Math.abs(dy)) (dx < 0 ? act.right : act.left)();
    else if (Math.abs(dy) > 80 && Math.abs(dy) > 1.5 * Math.abs(dx)) {
      var s = stacks[cur[0]][cur[1]];
      if (dy < 0 && s.scrollTop + s.clientHeight >= s.scrollHeight - 4) act.down();
      else if (dy > 0 && s.scrollTop <= 0) act.up();
    }
  }, { passive: true });

  function fromHash() {
    var m = /^#\/(\d+)(?:\/(\d+))?/.exec(location.hash);
    if (m) go(+m[1], m[2] ? +m[2] : 0); else go(0, 0);
  }
  addEventListener("hashchange", fromHash);
  fromHash();
})();
