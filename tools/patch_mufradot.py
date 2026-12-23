#!/usr/bin/env python3
"""«Mufradot»ni app.js / index.html / style.css (web va APK uchun bir xil) hamda sw.js ga ulash. Qayta ishga tushirsa ham xavfsiz.
Ishlatish: python3 tools/patch_mufradot.py <www papkasi>"""
import sys, pathlib
d = pathlib.Path(sys.argv[1]); R = lambda f: (d / f).read_text(encoding="utf-8")
def sub(s, old, new, name):
    if new in s: return s
    assert s.count(old) == 1, f"{name}: {s.count(old)} marta"
    return s.replace(old, new)
a = R("app.js")
a = sub(a, "vocab: vVocab, saved: vSaved", "vocab: vLugat, saved: vSaved", "goTab")
a = sub(a, "function vVocab() {", """// «Lug'at» bo'limi: o'quvchining so'zlari va «Mufradot» kitobi
function vLugat() {
  const m = store.get("lugTab", "") === "muf" && window.vMufradot;
  const seg = `<div class="lugseg"><button data-lt="" class="${m ? "" : "on"}">Lug'atim</button><button data-lt="muf" class="${m ? "on" : ""}">Mufradot</button></div>`;
  if (m) window.vMufradot(seg); else { vVocab(); view.insertAdjacentHTML("afterbegin", seg); }
  view.onclick = e => { const b = e.target.closest("[data-lt]"); if (b) { store.set("lugTab", b.dataset.lt); render(0); } };
}
window.vLugat = vLugat;
function vVocab() {""", "vLugat")
a = sub(a, 'view.ontouchend = null; view.onscroll = null;', 'view.ontouchend = null; view.onscroll = null; view.onclick = null;', "render")
a = sub(a, """so'z</div></div>
    <div id="wSarf"></div>""", """so'z</div></div>
    <div id="wMuf"></div><div id="wSarf"></div>""", "wMuf")
a = sub(a, """    sarfInto($("#wSarf"), s, n, wi, uz || other);""", """    if (window.mufInto) mufInto($("#wMuf"), s, n, wi, () => showWord(s, n, i, el, true));
    sarfInto($("#wSarf"), s, n, wi, uz || other);""", "mufInto")
a = sub(a, "function showWord(s, n, i, el) {", "function showWord(s, n, i, el, quiet) {", "showWord")
a = sub(a, """      el.classList.toggle("inv", on); updVocabBadge();
    };
    playWord(audio, w.text_uthmani);""", """      el.classList.toggle("inv", on); updVocabBadge();
    };
    if (!quiet) playWord(audio, w.text_uthmani);""", "quiet")
a = sub(a, """Tinglash</button></div>
    <div id="dBody">""", """Tinglash</button></div>
    <div id="dMuf"></div><div id="dBody">""", "dMuf")
a = sub(a, """    $("#dSay").onclick = () => playWord(c.audio, c.ar);""", """    if (window.mufInto && c.s) mufInto($("#dMuf"), c.s, c.n, c.wi, () => showWordDetail(k));
    $("#dSay").onclick = () => playWord(c.audio, c.ar);""", "dMufInto")
a = sub(a, "getEnc, splitEnc, uzShow, glossAt, morphOf, morphIndex, cyr2lat };", "getEnc, splitEnc, uzShow, glossAt, morphOf, morphIndex, cyr2lat, openSura, top: () => stack[stack.length - 1] };", "QO")
(d / "app.js").write_text(a, encoding="utf-8")
i = R("index.html")
i = sub(i, '<script src="eshit.js"></script>', '<script src="eshit.js"></script>\n<script src="mufradot.js"></script>', "script")
(d / "index.html").write_text(i, encoding="utf-8")
c = R("style.css"); MARK = "/* ---------- Mufradot ---------- */"
c = c.split(MARK)[0].rstrip() + "\n" + MARK + "\n" + (pathlib.Path(__file__).parent / "mufradot.css").read_text(encoding="utf-8")
(d / "style.css").write_text(c, encoding="utf-8")
if (d / "sw.js").exists():
    w = R("sw.js")
    w = sub(w, '"eshit_course.js", "eshit.js",', '"eshit_course.js", "eshit.js", "mufradot.js", "muf/list.js", ...Array.from({ length: 29 }, (_, i) => "muf/h" + String(i).padStart(2, "0") + ".js"),', "sw")
    (d / "sw.js").write_text(w, encoding="utf-8")
print("ok", d)
