"""Build index.html of the Explainer Notes link page from notes.json.

The look and the script (ticker, floating 3D pamphlet you can drag to turn, shelf of spines) are the
NLD-Computational-Neuroscience site's own (style.css, app.js), adapted for notes. Each note's link points to its
private claude.ai Artifact: the page is public, the notes open only for their owner (or whoever they are shared with).

Add a note: put its entry in notes.json, its cover figure (a transparent dark-theme SVG from the note's figs/) at
art/<id>-cover.svg, a stage background at art/<id>-stage.jpg and its tab icon at art/<id>-icon.svg, then run
    python3 build_site.py
"""
import html
import json
from pathlib import Path

HERE = Path(__file__).parent
NOTES = json.loads((HERE / "notes.json").read_text())
E = html.escape
SITE = "https://zetaone.github.io/Explainer-Notes/"


def style(c):
    return f"--cloth:{c['cloth']};--ink:{c['ink']};--tint:{c['tint']}"


def cover(n, long=False):
    words = n["title"].split()
    half = (len(words) + 1) // 2
    t1, t2 = " ".join(words[:half]), " ".join(words[half:])
    long = long or len(n["title"]) > 34
    return (f'<div class="cv" style="{style(n["colors"])}"><div class="t{" long" if long else ""}"><span>{E(t1)}</span><span>{E(t2)}</span></div>'
            f''
            f'<img class="mo" src="art/{n["id"]}-cover.svg" alt="" draggable="false">'
            f'<div class="au">{E(n["cite"])}</div><img class="mk" src="art/{n["id"]}-icon.svg" alt="" draggable="false"></div>')


def pamphlet(n):
    back = "".join(f"<p>{E(p)}</p>" for p in n["back"])
    return (f'<div class="b3" style="{style(n["colors"])}"><div class="f">{cover(n)}</div>'
            f'<div class="bk"><div class="bkc"><p><b>{E(n["paper"])}</b><br><i>{E(n["journal"])}</i></p>{back}'
            f'<img class="mk" src="art/{n["id"]}-icon.svg" alt=""></div></div>'
            f'<div class="sp"><div class="spn" style="{style(n["colors"])}"></div></div><div class="pg"></div><div class="tp"></div><div class="bt"></div></div>')


ticker = "".join(f'<a class="tk{" on" if i == 0 else ""}" data-i="{i}" href="{E(n["read"])}">{E(n["short"])}<sup>({E(n["cite"])})</sup></a>'
                 for i, n in enumerate(NOTES))
bgs = "".join(f'<img src="art/{n["id"]}-stage.jpg" alt="" draggable="false"{" class=on" if i == 0 else ""}>' for i, n in enumerate(NOTES))
slots = "".join(f'<div class="slot" data-i="{i}">{pamphlet(n)}</div>' for i, n in enumerate(NOTES))
shelf = "".join(
    f'<div class="sb" data-i="{i}" tabindex="0" role="group" aria-label="{E(n["title"])}">'
    f'<div class="spn" style="{style(n["colors"])}"><div class="st">{E(n["short"])}</div><div class="sa">{E(n["cite"])}</div>'
    f'<img class="mk" src="art/{n["id"]}-icon.svg" alt=""></div>'
    f'<div class="fr">{cover(n)}</div>'
    f'<div class="acts"><a class="pill ink" href="{E(n["read"])}">Open notes</a>'
    + (f'<a class="pill ink" href="{E(n["slides"])}">Slides</a>' if n.get("slides") else "") +
    f'<a class="pill ink" href="{E(n["doi"])}" target="_blank" rel="noopener">Paper &#8599;</a></div></div>'
    for i, n in enumerate(NOTES)) + '<div class="sb ghost"><div class="spn"></div></div>' * 3
rows = "".join(
    f'<li><b>{i + 1:02d}</b><a href="{E(n["read"])}">{E(n["title"])}</a><i>{E(n["cite"])}, {E(n["journal"])}</i>'
    f'<p class="sum">{E(n["summary"])}</p><p class="sum mono" style="font-size:13px"><a style="font:inherit;text-decoration:underline" href="notes/{n["id"]}/{n["id"]}-offline.html" download>Download one-file offline copy</a>'
    + (f' &middot; <a style="font:inherit;text-decoration:underline" href="{E(n["slides"])}">Slides</a> &middot; <a style="font:inherit;text-decoration:underline" href="notes/{n["id"]}/{n["id"]}-slides-offline.html" download>offline slides</a>' if n.get("slides") else "")
    + '</p></li>' for i, n in enumerate(NOTES))
data = json.dumps([{"title": n["title"], "read": n["read"], "href": n["doi"], "soon": "./", "colors": n["colors"]} for n in NOTES])
first = NOTES[0]
icon = ("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Crect width='40' height='40' rx='9' fill='%23101414'/%3E"
        "%3Cpath d='M8 26 q6-14 12-6 t12-8' fill='none' stroke='%23f0b77c' stroke-width='3' stroke-linecap='round'/%3E"
        "%3Ccircle cx='12' cy='14' r='3' fill='%239fd8de'/%3E%3C/svg%3E")

page = f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Explainer Notes</title>
<meta name="description" content="Interactive explainer notes on research papers in computational neuroscience: derivations step by step, re-simulated figures, animations and widgets.">
<meta property="og:title" content="Explainer Notes">
<meta property="og:description" content="Interactive explainer notes on research papers in computational neuroscience.">
<meta property="og:image" content="art/{first['id']}-stage.jpg">
<meta name="theme-color" content="#0b0b0a">
<meta name="robots" content="noindex">
<link rel="icon" href="{icon}">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=JetBrains+Mono:wght@500&family=Newsreader:ital,opsz,wght@0,6..72,400;1,6..72,400&display=swap">
<link rel="stylesheet" href="./style.css">
<style>
/* notes: slim saddle-stitched notebooks rather than thick books */
.b3 {{ --w: 270px; --h: 390px; --d: 6px }}
.b3 .pg {{ background: repeating-linear-gradient(90deg, #eee7d4 0 1px, #cfc6ae 1px 2px); box-shadow: none }}
.b3 .tp, .b3 .bt {{ background: repeating-linear-gradient(0deg, #eee7d4 0 1px, #cfc6ae 1px 2px) }}
.cv {{ border-radius: 1px 5px 5px 1px }}
/* the fold and two staples on the front cover */
.cv::before {{ content: ""; position: absolute; z-index: 2; left: 0; top: 0; bottom: 0; width: 4.5cqw; pointer-events: none;
  background: linear-gradient(90deg, rgba(0,0,0,.45), rgba(0,0,0,.12) 55%, rgba(255,255,255,.08) 80%, transparent),
    linear-gradient(180deg, transparent 22%, #c9c9c4 22%, #8e8e88 22.9%, transparent 22.9%, transparent 77.1%, #c9c9c4 77.1%, #8e8e88 78%, transparent 78%) no-repeat 1.6cqw 0 / 1.2cqw 100% }}
.cv .t {{ left: 12cqw }}
.cv .au {{ left: 12cqw }}
.cv .mo {{ top: 34%; height: 46%; width: calc(100% - 20cqw); left: 11cqw; object-fit: contain }}
.cv .pre {{ background: color-mix(in srgb, var(--tint) 55%, transparent) }}
.cv .t, .cv .t.long {{ right: 11cqw }}
.cv .t.long {{ font-size: 6.6cqw; line-height: 1.05 }}
.cv .pre {{ top: auto; bottom: 23cqw }}   /* the lock badge sits above the icon, clear of long titles */
.cv .t.long span + span {{ font-size: 5.2cqw }}
.cv .mk {{ border-radius: 22% }}
/* the shelf: thin booklets standing side by side */
.shelf {{ min-height: 430px; gap: 3px }}
.sb {{ --h: 370px; --w: 256px; --d: 22px }}
.spn {{ background-image: linear-gradient(90deg, rgba(0,0,0,.4), rgba(255,255,255,.10) 45%, rgba(0,0,0,.35)),
    repeating-linear-gradient(0deg, rgba(255,255,255,.035) 0 1px, transparent 1px 3px) }}
.spn .st {{ font-size: 15px; top: 6%; max-height: 62% }}
.spn .sa {{ font-size: 9.5px; bottom: 13% }}
.spn .mk {{ left: 15%; width: 70%; bottom: 3% }}
.sb.ghost {{ width: 18px }}
@media (max-width: 600px) {{ .b3 {{ --w: 200px; --h: 289px; --d: 5px }} .sb {{ --h: 310px; --w: 210px; --d: 20px }} .shelf {{ min-height: 360px }} }}
.lock {{ display: inline-flex; gap: 8px; align-items: center; border: 1px solid var(--rule); border-radius: 99px; padding: 6px 12px; margin-top: 12px }}
section.list {{ padding: 30px var(--gut) 10px }}
.list .head {{ display: flex; justify-content: space-between; border-bottom: 1px solid var(--rule); padding-bottom: 8px; margin-bottom: 8px }}
.list ol {{ list-style: none; margin: 0; padding: 0 }}
.list li {{ display: grid; grid-template-columns: 2.6em minmax(0, 1fr); column-gap: 8px; padding: 16px 0; border-bottom: 1px solid var(--rule); color: var(--ink); font-size: 19px }}
.list li > b {{ grid-row: 1 / span 4 }}
.list li > :not(b) {{ grid-column: 2 }}
.list li b {{ font: 400 24px/1.25 var(--serif); opacity: .85 }}
.list li a {{ font: 400 clamp(24px, 2.4vw, 32px)/1.1 var(--serif); text-decoration: none }}
.list li a:hover {{ text-decoration: underline; text-underline-offset: 4px; text-decoration-thickness: 1px }}
.list li i {{ display: block; margin-top: 4px; font-size: 15.5px; opacity: .8 }}
.list li .sum {{ margin: 6px 0 0; max-width: 72ch; font-size: 16.5px; color: color-mix(in srgb, var(--ink) 55%, #e9e2d2) }}
</style>
</head>
<body class="themed" data-page="home" data-cur="0" data-root="./" style="{style(first['colors'])}">
<header class="top">
  <div class="topbar">
    <a class="word" href="./"><span class="wl">EXPLAINER NOTES</span><span class="ws">EXPLAINER NOTES</span> <b>&middot; PAPERS, EXPLAINED</b></a>
    <nav class="topnav mono" aria-label="Site">
      <a href="./#catalogue">[ N ]otes</a><a class="opt" href="./#about">[ A ]bout</a>
      <a href="https://zetaone.github.io/NLD-Computational-Neuroscience/" target="_blank" rel="noopener">Books &#8599;</a>
    </nav>
  </div>
  <div class="sub mono"><span class="lbl">[ {len(NOTES)} notes ]</span><span class="lbl keys">[&larr; &rarr;] turn the pile &middot; drag a notebook to turn it</span></div>
</header>
<main>
<div class="stage-wrap" style="padding-top:0"><div class="ticker" aria-label="Notes"><div class="track">{ticker}</div></div></div>
<div class="stage-wrap">
  <div class="stage" aria-label="Featured notes">
    <div class="bgs">{bgs}</div><div class="shade"></div>
    <div class="shadow"></div>
    {slots}
  </div>
  <div class="cap mono">
    <span class="capname"><span aria-hidden="true">[&#9656;]</span> <span class="nm">{E(first['title'])}</span> <span class="count">1 of {len(NOTES)}</span></span>
    <span class="acts"><a href="#" data-step="-1" aria-label="Previous note">[&larr;]</a><a href="#" data-step="1" aria-label="Next note">[&rarr;]</a>
      <a class="open read-pulse" href="{E(first['read'])}">Open notes [&rarr;]</a><a class="det" href="{E(first['doi'])}" target="_blank" rel="noopener">Paper [&#8599;]</a></span>
  </div>
</div>

<section class="cat" id="catalogue" aria-labelledby="h-cat">
  <div class="head mono"><span class="lbl" id="h-cat">[ The pile ]</span><span class="lbl">[ {len(NOTES)} notes ]</span></div>
  <div class="shelf">{shelf}</div>
  <div class="shelf-cap mono"><span class="lbl"><span class="hov">Point at a spine to take the notebook out</span><span class="tch">Tap a spine to take it out; tap again to open</span></span><span class="lbl">More to come</span></div>
</section>

<section class="list" aria-labelledby="h-list">
  <div class="head mono"><span class="lbl" id="h-list">[ Index ]</span><span class="lbl">[ newest first ]</span></div>
  <ol>{rows}</ol>
</section>

<section class="about" id="about" aria-labelledby="h-about">
  <div><span class="lbl mono">[ About the notes ]</span><h2 id="h-about">Read it, step by step:</h2></div>
  <div>
    <p>Each note explains one research paper the way a good seminar would: the picture first, then the model, then every
       derivation one step at a time with the reason for each step. Figures are computed, not redrawn: where a paper
       describes a model, the notes re-implement it and re-run the simulations, and every number in the text is traced
       either to the paper or to that re-run.</p>
    <p>Inside each note: step animations, scroll-driven walkthroughs, interactive widgets, 13 reading themes, adjustable
       fonts and text size, highlights and notes kept in your own browser, and a one-file copy that works offline.</p>
    
  </div>
</section>
</main>
<footer>
  <div>Made by <a href="https://github.com/ZetaOne" target="_blank" rel="noopener">JKG</a> + Claude. Look and feel from the
    <a href="https://zetaone.github.io/NLD-Computational-Neuroscience/" target="_blank" rel="noopener">NLD-Computational-Neuroscience</a> books.</div>
  <div class="mono"><a href="https://github.com/ZetaOne/Explainer-Notes" target="_blank" rel="noopener">Source of this page</a></div>
</footer>
<script type="application/json" id="books-data">{data}</script>
<script src="./app.js" defer></script>
<script src="disclaimer.js" data-key="explainer-notes" data-mode="banner" data-report="https://github.com/ZetaOne/Explainer-Notes/issues" defer></script>
</body>
</html>
"""
(HERE / "index.html").write_text(page)
(HERE / ".nojekyll").write_text("")
print("index.html", len(page) // 1024, "KB,", len(NOTES), "notes")
