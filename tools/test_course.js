// eshit_course.js tekshiruvi: node tools/test_course.js
const assert = require("assert");
global.window = {}; require("../eshit_course.js"); require("../qdata.js");
const C = window.ESH_COURSE, Q = window.QDATA;
let ok = 0; const t = (name, fn) => { fn(); ok++; console.log("✓", name); };
t("bosqichlar hajmi", () => { assert(C.s1.length >= 40); assert(C.s2.length >= 250); });
t("har bandda arabcha, ma'no va misol", () => {
  [...C.s1, ...C.s2].forEach(id => { const it = C.items[id];
    assert(it && it[0] && it[1], id); assert(it[2] > 0, id);
    const w = Q[it[3] - 1][it[4] - 1][0].split("|")[it[5]]; assert(w, "misol so'zi yo'q: " + id); });
});
t("bosqichlar chastota bo'yicha tartiblangan", () => [C.s1, C.s2].forEach(s => s.forEach((id, i) => { if (i) assert(C.items[s[i - 1]][2] >= C.items[id][2]); })));
t("qamrov 1+2 bosqich ≥ 60%", () => { const n = [...C.s1, ...C.s2].reduce((a, id) => a + C.items[id][2], 0); assert(n / C.total >= 0.6); });
t("namoz birliklari", () => { assert(C.namoz.length >= 15);
  C.namoz.forEach(u => { assert(u.t && u.lines.length, u.id); u.lines.forEach(l => l.forEach(w => { assert(w[0] && w[1], u.id); w[2].forEach(id => assert(C.items[id], u.id + " " + id)); })); }); });
t("Fotiha 7 oyat, so'zlar QDATA bilan bir xil", () => { const f = C.namoz.find(u => u.id === "fotiha");
  assert.strictEqual(f.lines.length, 7); f.lines.forEach((l, i) => assert.strictEqual(l.map(w => w[0]).join("|"), Q[0][i][0])); });
console.log(ok + " ta test o'tdi");
