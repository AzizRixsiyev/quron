// eshit.js sof mantig'i tekshiruvi: node tools/test_eshit.js
const assert = require("assert");
global.window = {}; require("../eshit_course.js"); require("../eshit.js");
const C = window.ESH_COURSE, E = window.ESH_CORE;
let ok = 0; const t = (name, fn) => { fn(); ok++; console.log("✓", name); };
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
t("navbat: Namozdagilar -> 1 -> 2, takrorsiz", () => {
  const q = E.queue(C, E.newState()); const ids = q.map(x => x.id);
  assert.strictEqual(new Set(ids).size, ids.length);
  assert.strictEqual(q[0].track, "namoz"); assert.strictEqual(q[0].unit, "takbir");
  const firstS1 = q.findIndex(x => x.track === "s1"), firstS2 = q.findIndex(x => x.track === "s2");
  assert(q.slice(0, firstS1).every(x => x.track === "namoz")); assert(firstS1 < firstS2);
  [...C.s1, ...C.s2].forEach(id => assert(ids.includes(id), id));
});
t("skipNamoz: navbat 1-bosqichdan boshlanadi", () => { const st = E.newState(); st.skipNamoz = true; assert.strictEqual(E.queue(C, st)[0].id, C.s1[0]); });
t("o'rganilgan band qaytmaydi", () => {
  const st = E.newState(); const a = E.nextNew(C, st, 5); assert.strictEqual(a.length, 5);
  a.forEach(x => st.learned[x.id] = 1); const b = E.nextNew(C, st, 5);
  assert(!b.some(x => a.find(y => y.id === x.id)));
});
t("kurs tugaganda bo'sh ro'yxat", () => { const st = E.newState(); E.queue(C, st).forEach(x => st.learned[x.id] = 1); assert.deepStrictEqual(E.nextNew(C, st, 5), []); });
t("qamrov: faqat iv>=1 kartochkalar (zikr so'zi kartasiz bilingan)", () => {
  const st = E.newState(), v = {}; const a = C.s1[0], b = C.s1[1];
  st.learned[a] = st.learned[b] = st.learned["Z:tahiyyat"] = 1;
  v[E.cardKey(a)] = { iv: 1 }; v[E.cardKey(b)] = { iv: 0 };
  const r = E.coverage(C, st, v);
  assert.strictEqual(r.known, 2); assert.strictEqual(r.learning, 1);
  assert.strictEqual(r.pct, 0); // faqat tayanch qismlar: ma'noli so'z hali yo'q
});
t("qamrov so'z bo'yicha: tayanch qismlarning o'zi foiz bermaydi, to'liq kurs ≥ 60%", () => {
  const noAllah = C.s1.filter(id => id !== "PN:له");
  assert.strictEqual(E.wordCoverage(C, noAllah), 0);
  assert(E.wordCoverage(C, C.s1.slice(0, 25)) < 10);
  assert(E.wordCoverage(C, C.s1.concat(C.s2)) >= 60);
});
t("so'z faqat barcha qismlari bilinsa hisoblanadi", () => {
  const st = E.newState(), v = {}; st.learned["N:رب"] = 1; v[E.cardKey("N:رب")] = { iv: 1 };
  const only = E.coverage(C, st, v).words;           // faqat ‹rabb› yakka kelgan so'zlar
  st.learned["SUF:1P"] = 1; v[E.cardKey("SUF:1P")] = { iv: 1 };
  assert(E.coverage(C, st, v).words > only);          // ‹rabbanā› ham qo'shildi
});
t("variantlar: 4 ta, takror ma'nosiz, to'g'ri javob ichida", () => {
  [...C.s1.slice(0, 30), ...C.s2.slice(-30), "Z:tahiyyat"].forEach(id => { const o = E.quizOptions(C, id, rnd);
    assert.strictEqual(o.length, 4); assert(o.includes(id)); assert.strictEqual(new Set(o.map(x => C.items[x][1])).size, 4); });
});
t("kirish testi savollari: har bandda 2 ta, kartali", () => { const qs = E.placementQuestions(C, rnd);
  assert.strictEqual(qs.length, 10); qs.forEach(q => assert(E.hasCard(C, q.id))); });
t("kirish testi natijasi: ketma-ket o'tilgan bandlar", () => {
  const A = (arr) => arr.map(([band, ok]) => ({ band, ok }));
  assert.strictEqual(E.placementResult(A([[0, 1], [0, 1], [1, 1], [1, 0], [2, 1], [2, 1]])), 1);
  assert.strictEqual(E.placementResult(A([[0, 0], [0, 1]])), 0);
  assert.strictEqual(E.placementResult([]), 0);
});
t("holatni tiklash: buzuq/yo'q holat", () => { const s = E.fixState(null); assert.deepStrictEqual(s.learned, {}); assert.deepStrictEqual(E.fixState({ learned: 5 }).learned, {}); });
t("ketma-ket kunlar", () => { const d = { "2026-12-07": 5, "2026-12-08": 3, "2026-12-05": 1 };
  assert.strictEqual(E.streak(d, new Date(2026, 11, 8, 12).getTime()), 2); assert.strictEqual(E.streak(d, new Date(2026, 11, 9, 12).getTime()), 2); });
t("kartochka: audio manzili va maydonlar", () => { const id = C.s2[0], c = E.newCard(C, id, 1000, "qaala");
  assert.strictEqual(c.ek, id); assert.strictEqual(c.due, 1000 + 86400000); assert(/^https:\/\/audio\.qurancdn\.com\/wbw\/\d{3}_\d{3}_\d{3}\.mp3$/.test(c.audio)); });
console.log(ok + " ta test o'tdi");
