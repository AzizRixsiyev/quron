#!/usr/bin/env python3
"""app.js / index.html ga "Eshitib tushunish" bo'limini ulash (web va APK nusxalari uchun bir xil).
Ishlatish: python3 tools/patch_app.py <www papkasi>   — qayta ishga tushirsa ham xavfsiz."""
import sys, re, pathlib

d = pathlib.Path(sys.argv[1])
app = (d / "app.js").read_text(encoding="utf-8")
idx = (d / "index.html").read_text(encoding="utf-8")

def sub(s, old, new, name):
    if new in s:
        return s
    assert old in s, "topilmadi: " + name
    return s.replace(old, new, 1)

app = sub(app, "autoUpdate: false\n};", "autoUpdate: false, eshTl: false\n};", "DEF")
app = sub(app, "push({ quran: vHome, learn: vLearn, vocab: vVocab, saved: vSaved, settings: vSettings }[t]);",
          "push({ quran: vHome, learn: vLearn, eshit: window.vEshit, vocab: vVocab, saved: vSaved, settings: vSettings }[t]);", "goTab")
app = sub(app, '"settings", "last", "vReverse"];', '"settings", "last", "vReverse", "eshit"];', "BK_KEYS")
BRIDGE = """// ---------- "Eshitib tushunish" bo'limi uchun ko'prik (eshit.js) ----------
window.QO = { store, S, save, view: () => view, setTitle, push, pop, render, goTab, openSheet, closeSheet, toast,
  vocab, saveVocab, schedule, dueList, vReview, updVocabBadge, bump, dayKey, playWord, speak, ayahUrls,
  getEnc, splitEnc, uzShow, glossAt, morphOf, morphIndex, cyr2lat };
})();"""
if "window.QO = {" not in app:
    i = app.rstrip().rfind("})();")
    assert i > 0, "oxirgi })(); topilmadi"
    app = app[:i] + BRIDGE + app[i + 5:]

idx = sub(idx, """<button data-tab="learn"><span>&#127891;</span>O'rganish</button>""",
          """<button data-tab="learn"><span>&#127891;</span>O'rganish</button>\n  <button data-tab="eshit"><span>&#127911;</span>Eshitib</button>""", "tab")
idx = sub(idx, '<script src="app.js"></script>', '<script src="app.js"></script>\n<script src="eshit_course.js"></script>\n<script src="eshit.js"></script>', "scripts")

(d / "app.js").write_text(app, encoding="utf-8")
(d / "index.html").write_text(idx, encoding="utf-8")
print("ok", d)
