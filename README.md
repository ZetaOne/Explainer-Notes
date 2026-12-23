# Explainer Notes

Interactive explainer notes on research papers in computational neuroscience: derivations step by step,
re-simulated figures, animations and widgets, with deep dives and a checked reference list in every note.

Site: https://zetaone.github.io/Explainer-Notes/

- `index.html`: the library. Choose a note from the pile, the ticker or the index list.
- `notes/<id>/index.html`: each note, with its deep dives in `notes/<id>/deep/`. Inside a note: reading themes, fonts,
  text size, highlights and notes kept in the reader's browser; the round home button returns to the library.
- `notes/<id>/<id>-offline.html`: the same note as one file that works without a server or a network.

Try it locally: `python3 -m http.server` in this folder, then open http://localhost:8000

Rebuild the library page after editing `notes.json`: `python3 build_site.py`

Look and feel adapted from [NLD-Computational-Neuroscience](https://zetaone.github.io/NLD-Computational-Neuroscience/)
(`style.css`, `app.js`).
