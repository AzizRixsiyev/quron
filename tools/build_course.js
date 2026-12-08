// "Eshitib tushunish" kursini yig'ish: tools/course_src.js + korpus -> eshit_course.js
const fs = require("fs");
const C = require("./corpus.js");
const SRC = require("./course_src.js");

const errors = [];
const items = {};            // id -> [ar, ma'no, tokenlar, s, a, wi, bosqich]
const keyToId = new Map();

function pickExample(keys) {
  let best = null, bs = 1e9;
  keys.forEach(k => (C.occ.get(k) || []).forEach(o => {
    const len = C.Q[o[0] - 1][o[1] - 1][0].split("|").length;
    const sc = (o[3] === 1 || k.startsWith("SUF:") ? 0 : 3) + (len > 12 ? 2 : len > 8 ? 1 : 0) + (o[0] >= 78 || o[0] <= 2 ? 0 : 1);
    if (sc < bs) { bs = sc; best = o; }
  }));
  return best;
}
function addCurated(list, stage) {
  return list.map(([ks, ar, m]) => {
    const keys = ks.split(",");
    keys.forEach(k => { if (!C.counts.has(k)) errors.push(`korpusda yo'q kalit: ${k} (${m})`); if (keyToId.has(k)) errors.push(`kalit ikki marta: ${k}`); });
    const id = keys[0], n = keys.reduce((t, k) => t + (C.counts.get(k) || 0), 0);
    const ex = pickExample(keys);
    if (!ex) errors.push(`misol topilmadi: ${id}`);
    items[id] = [ar, m, n, ex ? ex[0] : 0, ex ? ex[1] : 0, ex ? ex[2] : 0, stage];
    keys.forEach(k => keyToId.set(k, id));
    return id;
  }).sort((a, b) => items[b][2] - items[a][2]);
}
const s1 = addCurated(SRC.STAGE1, 1), s2 = addCurated(SRC.STAGE2, 2);

// "va ...", "bas, ..." kabi old qo'shimcha ma'nosini olib tashlash (band faqat o'zakni o'rgatadi)
const plain = g => String(g || "").replace(/^(va|bas,|bas|so'ng|so'ngra)\s+/i, "");
// Kalit -> band (yo'q bo'lsa shu so'z uchun avtomatik band)
function itemFor(key, ar, gloss, loc) {
  if (keyToId.has(key)) return keyToId.get(key);
  if (key.startsWith("Z:")) {
    const z = SRC.ZIKR_ITEMS[key]; if (!z) { errors.push(`zikr so'zi yo'q: ${key}`); return null; }
    if (!items[key]) items[key] = [z[0], z[1], 0, 0, 0, 0, 0];
    return key;
  }
  if (!C.counts.has(key)) { errors.push(`korpusda yo'q kalit (namoz): ${key} ${ar}`); return null; }
  if (!items[key]) {
    const ex = loc || pickExample([key]);
    const top = [...C.forms.get(key).entries()].sort((x, y) => y[1] - x[1])[0][0];
    items[key] = [loc ? ar : top, (SRC.AUTO_FIX || {})[key] || plain(gloss), C.counts.get(key), ex[0], ex[1], ex[2], 0];
  }
  return key;
}
const namoz = SRC.NAMOZ.map(u => {
  const out = { id: u.id, t: u.title };
  if (u.note) out.note = u.note;
  if (u.s) {
    out.s = u.s; out.a = u.a; out.b = u.b; out.lines = [];
    for (let a = u.a; a <= u.b; a++) {
      const ws = C.Q[u.s - 1][a - 1][0].split("|");
      out.lines.push(ws.map((w, wi) => {
        const g = C.glossOf(u.s, a, wi);
        const segs = C.segKeys(u.s, a, wi);
        // Avtomatik band uchun so'zning o'zi va uning ma'nosi (faqat o'zak bo'lagiga)
        const ids = segs.map(x => itemFor(x.key, keyToId.has(x.key) ? null : x.ar, g, [u.s, a, wi])).filter(Boolean);
        return [w, g, [...new Set(ids)]];
      }));
    }
  } else {
    out.lines = u.lines.map(line => line.map(([ar, m, ks]) => [ar, m, [...new Set(ks.split("+").map(k => itemFor(k, ar, m)).filter(Boolean))]]));
  }
  return out;
});

const covered = [...s1, ...s2].reduce((t, id) => t + items[id][2], 0);
const course = { v: 1, total: C.tokens, items, s1, s2, namoz };
if (errors.length) { console.error(errors.join("\n")); process.exitCode = 1; }
fs.writeFileSync(__dirname + "/../eshit_course.js",
  "// Avtomatik yaratilgan: tools/build_course.js — qo'lda tahrirlamang\nwindow.ESH_COURSE=" + JSON.stringify(course) + ";\n");
console.log(`bandlar: 1-bosqich ${s1.length}, 2-bosqich ${s2.length}, jami ${Object.keys(items).length}; ` +
  `qamrov ${(covered / C.tokens * 100).toFixed(1)}%; namoz birliklari ${namoz.length}; xato ${errors.length}`);
