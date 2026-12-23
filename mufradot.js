/* Qur'on O'rgan — «Mufradot» (Rog'ib Isfahoniy lug'ati): so'z oynasidagi izoh va «Lug'at» bo'limidagi kitob.
   Ma'lumot: muf/list.js (ro'yxat, so'z joyi -> band), muf/hNN.js (harf matni), faqat kerak bo'lganda yuklanadi. */
(function () {
"use strict";
const Q = window.QO, $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const esc = t => String(t == null ? "" : t).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const nz = t => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/[ʻʼ'‘’`´]/g, "").trim();
const un = h => String(h || "").replace(/\ue000/g, '<bdi lang="ar" class="ar">').replace(/\ue001/g, "</bdi>").replace(/\ue002/g, '<span class="ref">').replace(/\ue003/g, "</span>");
const plain = h => String(h || "").replace(/\ue002.*?\ue003/g, " ").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/[\ue000-\ue003]/g, "");
const num = a => a.length > 8 ? a.slice(0, 8).join(", ") + ` va yana ${a.length - 8} ta` : a.join(", ");
const NOTE = `Tarjimani sunʼiy intellekt qilgan, olim hali tekshirmagan. Rangli izoh va misollar tarjimonniki, muallif soʻzi emas. [?] belgisi asl nusxada matni shubhali joyni bildiradi.`;
let D = null, P = null, E = [], IX = {}, SU = null, full = 0;
const HP = {}, B = {};

function script(src) {
  return new Promise((res, rej) => { const s = document.createElement("script"); s.src = src; s.onload = res; s.onerror = () => { s.remove(); rej(new Error("yuklanmadi")); }; document.head.appendChild(s); });
}
window.MUF_H = (n, rows) => { rows.forEach(r => { B[r.i] = r; }); };
function load() {
  if (D) return Promise.resolve(D);
  return P || (P = script("muf/list.js").then(() => {
    const M = window.MUF; if (!M) throw new Error("yuklanmadi");
    E = M.E.map((x, i) => { const e = { i, id: x[0], ar: x[1], l: x[2], g: x[3], n: +x[0].slice(0, 2), k0: nz([x[1], x[2], x[3], x[5]].join(" ")), w: nz(x[4]) }; IX[e.id] = i; return e; });
    M.V = M.W.split("|").map(s => s.split(";").map(a => a.split(",")));
    return D = M;
  }).catch(e => { P = null; throw e; }));
}
const letter = n => HP[n] || (HP[n] = script(`muf/h${String(n).padStart(2, "0")}.js`).catch(e => { delete HP[n]; throw e; }));
function at(s, a, wi) { const v = D.V[s - 1] && D.V[s - 1][a - 1], c = v && v[wi]; return c ? D.C[parseInt(c, 36)].map(i => i < 10000 ? E[i] : Object.assign({}, E[i - 10000], { ich: 1 })) : []; }
// band -> { sura: [oyatlar] }
function suras() {
  if (SU) return SU;
  SU = E.map(() => ({}));
  D.V.forEach((s, si) => s.forEach((v, ai) => v.forEach(c => { if (c) D.C[parseInt(c, 36)].forEach(i => { i %= 10000; const o = SU[i][si + 1] || (SU[i][si + 1] = []); if (o[o.length - 1] !== ai + 1) o.push(ai + 1); }); })));
  return SU;
}

// ---------- Bitta band matni ----------
function entryHtml(e, b, fs) {
  const open = Q.store.get("mufOpen", false), k = e ? Object.keys(suras()[e.i]) : [], so = e && fs && suras()[e.i][fs];
  const body = open ? un(b.b).replace(/<details>/g, "<details open>") : un(b.b);
  return `<div class="muf"><div class="muf-top"><div><h2>${e ? esc(e.l) : "Muqaddima"}</h2><p>${e ? esc(e.g) : "Muallifning soʻzboshisi"}</p></div>${e ? `<div class="muf-big" lang="ar">${esc(e.ar)}</div>` : ""}</div>` +
    (e ? `<div class="muf-izoh"><h4>Tarjimon izohi</h4><p>${un(b.q)}</p><p><b>Hayotiy misol.</b> ${un(b.m)}</p></div>` : "") +
    (b.y ? `<div class="muf-oyat"><p lang="ar" class="muf-ay">${esc(b.y)}</p><p>${un(b.t)}</p></div>` : "") +
    `<h3 class="muf-au">Rogʻib Isfahoniy matni</h3><div class="muf-body">${body}</div>
    <details class="muf-asl"><summary><b>Arabcha asli:</b> muallifning oʻz matni</summary><div class="muf-src" lang="ar">${un(b.a)}</div></details>` +
    (k.length ? `<p class="muf-su">${so ? `${esc(D.S[fs - 1])} surasi, ${num(so)}-oyat. ` : ""}Bu soʻz (oʻzagi bilan) Qurʼonning ${k.length} ta surasida, ${k.reduce((n, x) => n + suras()[e.i][x].length, 0)} ta oyatida keladi.</p>` : "") +
    `<p class="muf-su">${NOTE}</p></div>`;
}
function bindEntry(root, leave) {
  $$(".muf-body details", root).forEach(d => d.addEventListener("toggle", () => Q.store.set("mufOpen", d.open)));
  $$(".ref", root).forEach(r => {
    const m = r.textContent.match(/^\[([^,]+),\s*(\d+)/), s = m ? D.S.indexOf(m[1]) + 1 : 0;
    if (s) { r.classList.add("go"); r.onclick = () => { if (leave) leave(); Q.openSura(s, +m[2]); }; }
  });
}
const wait = `<div class="loading"><div class="spinner"></div>Yuklanmoqda...</div>`;
const fail = `<div class="err">Mufradot matni yuklanmadi. Internetni tekshirib, qayta oching.</div>`;

// ---------- So'z oynasidagi karta ----------
// el — joy; (s, n, wi) — sura, oyat, so'z; back — «So'zga qaytish»
window.mufInto = function (el, s, n, wi, back) {
  if (!el) return;
  load().then(() => {
    const L = at(s, n, wi); if (!L.length || !document.contains(el)) return;
    el.innerHTML = `<h4>Mufradot: Rogʻib Isfahoniy izohi</h4>` + L.map(e => `<button class="muf-card" data-e="${e.id}"><span class="muf-ct"><b>${esc(e.l)}</b><span>${e.ich ? "Rogʻib bu soʻzni shu soʻz izohi ichida tushuntirgan" : esc(e.g)}</span><i>Toʻliq izohini oʻqish ›</i></span><span class="muf-ar" lang="ar">${esc(e.ar)}</span></button>`).join("");
    $$("[data-e]", el).forEach(b => b.onclick = () => sheetEntry(b.dataset.e, s, back));
  }).catch(() => {});
};
function sheetEntry(id, s, back) {
  const e = E[IX[id]];
  Q.openSheet(`<div class="muf-bar"><button class="btn out" id="mBack">← Soʻzga qaytish</button></div><div id="mBody">${wait}</div>`);
  $("#mBack").onclick = () => back ? back() : Q.closeSheet();
  letter(e.n).then(() => { const x = $("#mBody"); if (x) { x.innerHTML = entryHtml(e, B[id], s); bindEntry(x, Q.closeSheet); Q.store.set("mufLast", id); } }).catch(() => { const x = $("#mBody"); if (x) x.innerHTML = fail; });
}

// ---------- «Lug'at» bo'limi ----------
let q = "", su = 0, L = 0;
function vEntry(id) {
  const m = id === "muq", i = IX[id], e = m ? null : E[i], V = Q.view();
  Q.setTitle(m ? "Muqaddima" : e.l, true);
  V.innerHTML = `<div class="muf-page" id="mBody">${wait}</div>`;
  letter(m ? 0 : e.n).then(() => {
    const x = $("#mBody"); if (!x || Q.top().args[0] !== id) return;
    const p = m ? null : i ? E[i - 1] : { id: "muq", l: "Muqaddima" }, nx = m ? E[0] : E[i + 1];
    x.innerHTML = entryHtml(e, B[m ? "muqaddima" : id], su) + `<div class="muf-nav">${p ? `<button class="btn out" data-g="${p.id}">← ${esc(p.l)}</button>` : "<span></span>"}${nx ? `<button class="btn out" data-g="${nx.id}">${esc(nx.l)} →</button>` : ""}</div>`;
    bindEntry(x);
    $$("[data-g]", x).forEach(b => b.onclick = () => { Q.top().args = [b.dataset.g]; Q.render(0); });
    if (e) { L = e.n; Q.store.set("mufLast", id); Q.store.set("mufHarf", L); }
  }).catch(() => { const x = $("#mBody"); if (x) x.innerHTML = fail; });
}
function deep() {
  if (full) return; full = 1;
  Promise.all(D.H.map((_, i) => letter(i + 1))).then(() => { E.forEach(e => { const b = B[e.id]; e.t = nz(plain(b.b) + " " + plain(b.q)); }); full = 2; fill(); }).catch(() => { full = 0; });
}
function fill() {
  const box = $("#mList"); if (!box) return;
  const k = nz(q); let r = E.filter(e => su ? suras()[e.i][su] : k || e.n === L);
  if (k) {
    if (k.length > 1) deep();
    r = r.map(e => [e, e.k0.includes(k) ? 0 : e.w.includes(k) ? 1 : e.t && e.t.includes(k) ? 2 : 9]).filter(x => x[1] < 9).sort((a, b) => a[1] - b[1]);
  } else r = r.map(e => [e, 0]);
  $$("#mHarf button").forEach((b, i) => b.classList.toggle("on", !k && !su && i + 1 === L));
  $("#mH").textContent = (su ? D.S[su - 1] + " surasi" : k ? "Qidiruv" : D.H[L - 1][0] + " harfi") + ` · ${r.length} ta soʻz`;
  box.innerHTML = r.length ? r.slice(0, 300).map(([e, h]) => `<div class="row" data-e="${e.id}"><div class="rmain"><div class="rtitle">${esc(e.l)}</div><div class="rsub">${esc(e.g)}</div>${su ? `<div class="rsub">${num(suras()[e.i][su])}-oyat</div>` : h === 2 ? `<div class="rsub">matnida uchraydi</div>` : ""}</div><div class="muf-ar" lang="ar">${esc(e.ar)}</div></div>`).join("") + (r.length > 300 ? `<div class="note">Birinchi 300 tasi koʻrsatildi. Soʻzni aniqroq yozing.</div>` : "")
    : `<div class="empty" style="padding:24px">${full === 1 ? "Kitob matnidan qidirilmoqda..." : "Topilmadi"}</div>`;
  $$("[data-e]", box).forEach(b => b.onclick = () => Q.push(vEntry, [b.dataset.e]));
}
window.vMufradot = function (seg) {
  const V = Q.view(); Q.setTitle("Mufradot", false);
  const draw = () => {
    L = L || Q.store.get("mufHarf", 1); const last = E[IX[Q.store.get("mufLast", "")]], c = {}; suras().forEach(o => Object.keys(o).forEach(s => { c[s] = (c[s] || 0) + 1; }));
    V.innerHTML = seg + `<div class="muf-home"><p class="note" style="padding:2px 2px 8px">Rogʻib Isfahoniy, Qurʼon soʻzlari lugʻati: ${E.length} soʻz.</p>
      <input class="search" id="mQ" type="search" autocomplete="off" placeholder="Soʻz qidirish: omonat, dengiz, أجر" value="${esc(q)}">
      <select class="search" id="mS" style="margin-top:8px" aria-label="Sura boʻyicha"><option value="0">Sura boʻyicha: hammasi</option>${D.S.map((s, i) => c[i + 1] ? `<option value="${i + 1}"${su === i + 1 ? " selected" : ""}>${i + 1}. ${esc(s)} (${c[i + 1]} ta soʻz)</option>` : "").join("")}</select>
      <div id="mHarf">${D.H.map(h => `<button aria-label="${esc(h[0])} harfi" lang="ar">${h[1]}</button>`).join("")}</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn out" id="mMuq">Muallif muqaddimasi</button>${last ? `<button class="btn" id="mLast">Davom ettirish: ${esc(last.l)}</button>` : ""}</div>
      <h3 id="mH"></h3></div><div class="card" id="mList"></div><div class="note">${NOTE}</div>`;
    $("#mQ").oninput = e => { q = e.target.value; fill(); };
    $("#mS").onchange = e => { su = +e.target.value; fill(); };
    $$("#mHarf button").forEach((b, i) => b.onclick = () => { L = i + 1; q = ""; su = 0; $("#mQ").value = ""; $("#mS").value = "0"; Q.store.set("mufHarf", L); fill(); });
    $("#mMuq").onclick = () => Q.push(vEntry, ["muq"]);
    if (last) $("#mLast").onclick = () => Q.push(vEntry, [last.id]);
    fill();
  };
  if (D) draw();
  else { V.innerHTML = seg + wait; load().then(() => { if (Q.top().fn === window.vLugat && Q.store.get("lugTab", "") === "muf") Q.render(0); }).catch(() => { V.innerHTML = seg + fail; if (window.lugSeg) window.lugSeg(); }); }
};
window.MUF_API = { load, at, suras, letter, entry: id => E[IX[id]], body: id => B[id] };
})();
