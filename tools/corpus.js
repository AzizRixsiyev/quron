// Qur'on korpusi (sarf.js) bo'yicha so'z bo'laklari: kalitlar, chastota, joylar
global.window = global.window || {};
const ROOT = __dirname + "/..";
require(ROOT + "/sarf.js"); require(ROOT + "/qdata.js"); require(ROOT + "/uzdict.js");
const S = window.SARF, Q = window.QDATA, UZD = window.UZD;
const STRIP = /[ؐ-ًؚ-ٰٟۖ-ۭـ]/g;
const norm = t => t.replace(STRIP, "").replace(/[ٱأإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه");

// Bitta so'z (s, a, wi) bo'laklarining kalitlari
function segKeys(s, a, wi) {
  const w = (S[s - 1][a - 1].split("|"))[wi]; if (!w) return [];
  const segs = w.split("+").map(x => { const i = x.lastIndexOf("~"); const t = x.slice(i + 1).split("."); return { ar: x.slice(0, i), pos: t[0], t: t.slice(1) }; });
  const out = [];
  segs.forEach(g => {
    if (g.t.includes("DET")) return;                          // al- alohida o'rgatiladi
    if (g.t.includes("DIST") || g.t.includes("ADDR")) return; // ذٰلِكَ ning -li-, -ka qismlari
    if (g.pos === "V") { out.push({ key: "V:" + (g.t.find(x => x.startsWith("R:")) || "").slice(2), ar: g.ar }); return; }
    if (g.t.includes("PRON") && g.t.includes("S")) { out.push({ key: "SUF:" + g.t.find(x => /^[123]/.test(x)), ar: g.ar }); return; }
    if (g.pos === "P") { out.push({ key: "P:" + norm(g.ar), ar: g.ar }); return; }
    const kind = g.t.includes("PN") ? "PN" : (g.t.some(x => ["PRON", "REL", "DEM", "INTG", "COND", "T", "LOC"].includes(x)) ? "F" : "N");
    let k = norm(g.ar).replace(/^ال/, "");
    if (kind === "N" && /ً[۟-ۭ]*ا/.test(g.ar)) k = k.replace(/ا$/, ""); // -an (tanvin) alifi
    out.push({ key: kind + ":" + k, ar: g.ar });
  });
  return out;
}

const counts = new Map(), occ = new Map(), forms = new Map(); let tokens = 0;
S.forEach((su, si) => su.forEach((ay, ai) => ay.split("|").forEach((w, wi) => {
  const segs = w.split("+").length;
  segKeys(si + 1, ai + 1, wi).forEach(x => {
    tokens++;
    counts.set(x.key, (counts.get(x.key) || 0) + 1);
    if (!occ.has(x.key)) occ.set(x.key, []);
    occ.get(x.key).push([si + 1, ai + 1, wi, segs]);
    if (!forms.has(x.key)) forms.set(x.key, new Map());
    const f = forms.get(x.key); f.set(x.ar, (f.get(x.ar) || 0) + 1);
  });
})));
const glossOf = (s, a, wi) => { const en = (Q[s - 1][a - 1][2].split("|")[wi]) || ""; return UZD[en] || en; };
const wordOf = (s, a, wi) => Q[s - 1][a - 1][0].split("|")[wi];
module.exports = { segKeys, counts, occ, forms, tokens, norm, glossOf, wordOf, Q };

if (require.main === module) {
  const used = new Set(process.argv[3] ? require(process.argv[3]).usedKeys() : []);
  const list = [...counts.entries()].sort((a, b) => b[1] - a[1]);
  console.log("tokens", tokens, "keys", list.length);
  list.slice(0, +process.argv[2] || 300).forEach(([k, n], i) => {
    if (used.has(k)) return;
    const f = [...forms.get(k).entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(x => x[0]).join(" ");
    const o = occ.get(k)[0];
    console.log([i + 1, k, n, f, glossOf(o[0], o[1], o[2])].join(" | "));
  });
}
