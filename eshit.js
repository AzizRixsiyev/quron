/* Qur'on O'rgan — "Eshitib tushunish" bo'limi.
   Sof mantiq: window.ESH_CORE (node testlari uchun ham). Ekranlar: window.vEshit (app.js dagi window.QO ko'prigi orqali). */
(function () {
"use strict";
const DAY = 86400000;
const NEW_PER_LESSON = 5;
const PREFIX1 = new Set(["P:و", "P:ف", "P:ب", "P:ل", "P:ك", "P:س"]);

// ---------- Sof mantiq ----------
const CORE = {
  NEW_PER_LESSON,
  newState: () => ({ v: 1, test: 0, learned: {}, units: {}, days: {}, skipNamoz: false }),
  fixState(st) { const d = CORE.newState(); st = Object.assign(d, st || {}); ["learned", "units", "days"].forEach(k => { if (!st[k] || typeof st[k] !== "object") st[k] = {}; }); return st; },
  cardKey: id => "esh:" + id,
  unitItems(u) { const out = [], seen = new Set(); u.lines.forEach(l => l.forEach(w => w[2].forEach(id => { if (!seen.has(id)) { seen.add(id); out.push(id); } }))); return out; },
  // O'rganish navbati: Namozdagilar -> 1-bosqich -> 2-bosqich (har band bir marta)
  queue(C, st) {
    const out = [], seen = new Set();
    const add = (id, track, unit) => { if (seen.has(id) || !C.items[id]) return; seen.add(id); out.push({ id, track, unit: unit || null }); };
    if (!st.skipNamoz) C.namoz.forEach(u => CORE.unitItems(u).forEach(id => add(id, "namoz", u.id)));
    C.s1.forEach(id => add(id, "s1")); C.s2.forEach(id => add(id, "s2"));
    return out;
  },
  nextNew(C, st, n) { return CORE.queue(C, st).filter(q => !st.learned[q.id]).slice(0, n); },
  hasCard: (C, id) => !!(C.items[id] && C.items[id][3]),
  isKnown(C, id, st, vocab) {
    if (!st.learned[id]) return false;
    if (!CORE.hasCard(C, id)) return true;
    const c = vocab[CORE.cardKey(id)];
    return !!(c && (c.iv || 0) >= 1);
  },
  // Tushunish foizi: Qur'ondagi so'zlarning necha foizida BARCHA qismlar bilinadi
  // (masalan وَإِيَّاكَ uchun "va" ham, "iyyaka" ham mustahkam bo'lishi kerak)
  coverage(C, st, vocab) {
    const ok = new Set(); let known = 0, learning = 0;
    Object.keys(st.learned).forEach(id => { if (!C.items[id]) return;
      if (CORE.isKnown(C, id, st, vocab)) { known++; ok.add(id); } else learning++; });
    let n = 0;
    if (ok.size) (C.w || []).forEach(([g, c]) => { if (g.every(i => ok.has(C.ids[i]))) n += c; });
    return { pct: C.words ? Math.round(n / C.words * 1000) / 10 : 0, known, learning, words: n };
  },
  // Berilgan bandlar to'liq bilinsa, qancha so'z tushuniladi (foiz)
  wordCoverage(C, idList) { const ok = new Set(idList); let n = 0;
    (C.w || []).forEach(([g, c]) => { if (g.every(i => ok.has(C.ids[i]))) n += c; });
    return Math.round(n / C.words * 1000) / 10; },
  trackProgress(C, st, ids) { const n = ids.filter(id => st.learned[id]).length; return { n, total: ids.length }; },
  unitDone: (u, st) => CORE.unitItems(u).every(id => st.learned[id]),
  affix: id => id.startsWith("SUF:") ? "suf" : PREFIX1.has(id) ? "pre" : null,
  // 4 variant: to'g'ri javob + ma'nosi boshqa 3 ta band (yaqin chastotalilardan)
  quizOptions(C, id, rnd) {
    rnd = rnd || Math.random;
    const list = C.s1.concat(C.s2), me = C.items[id], used = new Set([me[1]]), opts = [id];
    let i = list.indexOf(id); if (i < 0) i = Math.floor(rnd() * list.length);
    const near = list.slice(Math.max(0, i - 25), i + 25).filter(x => x !== id);
    const pool = near.concat(list).filter(x => x !== id);
    for (let k = 0; k < 200 && opts.length < 4; k++) {
      const c = pool[k < 60 ? Math.floor(rnd() * near.length) : Math.floor(rnd() * pool.length)];
      if (!c || !C.items[c] || used.has(C.items[c][1])) continue;
      used.add(C.items[c][1]); opts.push(c);
    }
    for (let k = opts.length - 1; k > 0; k--) { const j = Math.floor(rnd() * (k + 1)); [opts[k], opts[j]] = [opts[j], opts[k]]; }
    return opts;
  },
  bands: C => [C.s1.slice(0, 25), C.s1.slice(25), C.s2.slice(0, 60), C.s2.slice(60, 160), C.s2.slice(160)],
  placementQuestions(C, rnd) {
    rnd = rnd || Math.random;
    const out = [];
    CORE.bands(C).forEach((b, bi) => { const p = b.filter(id => CORE.hasCard(C, id)); const a = new Set();
      while (a.size < Math.min(2, p.length)) a.add(p[Math.floor(rnd() * p.length)]);
      a.forEach(id => out.push({ id, band: bi })); });
    return out;
  },
  // Ketma-ket o'tilgan bandlar soni (har bandda ikkala savol to'g'ri bo'lishi kerak)
  placementResult(answers) {
    const by = {}; answers.forEach(a => { (by[a.band] = by[a.band] || []).push(!!a.ok); });
    let k = 0; while (by[k] && by[k].length && by[k].every(Boolean)) k++;
    return k;
  },
  streak(days, today) {
    let n = 0; const t = new Date(today);
    const key = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
    if (!days[key(t)]) t.setDate(t.getDate() - 1);
    while (days[key(t)]) { n++; t.setDate(t.getDate() - 1); }
    return n;
  },
  newCard(C, id, now, tl) {
    const it = C.items[id];
    return { ar: it[0], tl: tl || "", m: it[1], s: it[3], n: it[4], wi: it[5],
      audio: `https://audio.qurancdn.com/wbw/${String(it[3]).padStart(3, "0")}_${String(it[4]).padStart(3, "0")}_${String(it[5] + 1).padStart(3, "0")}.mp3`,
      added: now, due: now + DAY, iv: 0, ef: 2.5, reps: 0, lapses: 0, deck: "esh", ek: id };
  },
};
window.ESH_CORE = CORE;
if (typeof document === "undefined") return; // node

// ---------- Ekranlar ----------
const Q = () => window.QO;
const C = () => window.ESH_COURSE;
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const esc = t => String(t == null ? "" : t).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const load = () => CORE.fixState(Q().store.get("eshit", null));
const saveSt = st => Q().store.set("eshit", st);
const today = () => Q().dayKey();
const showTl = () => !!Q().S.eshTl;
const wordAt = (s, a, wi) => { const r = QDATA[s - 1][a - 1]; return { ar: r[0].split("|")[wi] || "", tl: r[1].split("|")[wi] || "", en: r[2].split("|")[wi] || "" }; };
const suraName = s => (window.SURAS && SURAS[s - 1]) ? SURAS[s - 1][0] : s + "-sura";
const wbwUrl = (s, a, wi) => `https://audio.qurancdn.com/wbw/${String(s).padStart(3, "0")}_${String(a).padStart(3, "0")}_${String(wi + 1).padStart(3, "0")}.mp3`;

// Audio: so'z (qurancdn) yoki oyat (ilovadagi qorilar), bo'lmasa telefon ovozi (TTS)
const aud = new Audio();
let audQueue = [];
function stopAudio() { audQueue = []; try { aud.pause(); } catch (e) {} if (window.speechSynthesis) try { speechSynthesis.cancel(); } catch (e) {} }
function playUrls(urls, fallbackText, rate) {
  let i = 0;
  const go = () => { if (i >= urls.length) { if (fallbackText) Q().speak(fallbackText); return; }
    aud.src = urls[i++]; try { aud.playbackRate = rate || 1; } catch (e) {}
    aud.play().catch(() => go()); };
  aud.onerror = go; go();
}
function playItem(id, rate) {
  const it = C().items[id]; stopAudio();
  if (!it[3]) { Q().speak(it[0].split(" / ")[0]); return; }
  playUrls([wbwUrl(it[3], it[4], it[5])], wordAt(it[3], it[4], it[5]).ar, rate);
}
function playAyahs(list) { // list: [[s,a],...]
  stopAudio(); audQueue = list.slice();
  const next = () => { const x = audQueue.shift(); if (!x) return; const urls = Q().ayahUrls(x[0], x[1]); let i = 0;
    const go = () => { if (i >= urls.length) { next(); return; } aud.src = urls[i++]; aud.play().catch(go); };
    aud.onerror = go; aud.onended = () => { aud.onended = null; next(); }; go(); };
  next();
}

// Lug'atga kartochka (takror uchun) — bor bo'lsa tegmaydi
function ensureCard(id, vocab, now) {
  const Cc = C(); if (!CORE.hasCard(Cc, id)) return;
  const k = CORE.cardKey(id); if (vocab[k]) return;
  const it = Cc.items[id];
  vocab[k] = CORE.newCard(Cc, id, now, wordAt(it[3], it[4], it[5]).tl);
}
function markLearned(ids, opts) {
  const st = load(), vocab = Q().vocab(), now = Date.now();
  ids.forEach(id => { if (!st.learned[id]) st.learned[id] = now; ensureCard(id, vocab, now);
    if (opts && opts.known) { const k = CORE.cardKey(id); if (vocab[k] && !vocab[k].reps) Object.assign(vocab[k], { iv: 3, reps: 1, due: now + 3 * DAY }); } });
  saveSt(st); Q().saveVocab(vocab); Q().updVocabBadge();
}
function rootOf(id) {
  const it = C().items[id]; if (!it[3]) return "";
  try { const m = Q().morphOf(wordAt(it[3], it[4], it[5]).ar); if (!m || !m.root) return "";
    const X = Q().morphIndex(); const r = X.lroot.has(m.li) ? MORPH.R[X.lroot.get(m.li)] : m.root;
    return r && r.split("-").length >= 3 ? r.split("-").join(" ") : ""; } catch (e) { return ""; }
}

// ---------- Bosh ekran ----------
function vEshit() {
  const q = Q(), Cc = C(); q.setTitle("Eshitib tushunish", false);
  const view = q.view(); const st = load(), vocab = q.vocab();
  if (!st.test) {
    view.innerHTML = `<div class="hero"><h3>Eshitib tushunish</h3><div class="big">Qur'onni tilovatda tarjimasiz tushunish</div>
      <div class="note" style="color:#e6f3ee;padding:8px 0 0">Kuniga 10 daqiqa: 5 ta yangi so'z, shu so'zlar qatnashgan oyat, quloq mashqi va takror. Eng ko'p uchraydigan so'zlardan boshlaymiz — shunda tez natija ko'rasiz.</div></div>
      <div class="card"><div class="set"><label>Kirish testi (2 daqiqa)</label><div class="hint">Bilganingizni aniqlaymiz va darsni o'sha joydan boshlaymiz.</div>
      <div style="display:flex;gap:8px;margin-top:10px"><button class="btn" id="esTest" style="flex:1">Testni boshlash</button><button class="btn out" id="esSkip">Testsiz boshlash</button></div></div></div>`;
    $("#esTest").onclick = () => q.push(vEshitTest);
    $("#esSkip").onclick = () => { const s = load(); s.test = 1; saveSt(s); q.render(0); };
    return;
  }
  const cov = CORE.coverage(Cc, st, vocab), streak = CORE.streak(st.days, Date.now());
  const next = CORE.nextNew(Cc, st, NEW_PER_LESSON), due = q.dueList().length, doneToday = !!st.days[today()];
  const nz = Cc.namoz.filter(u => CORE.unitDone(u, st)).length;
  const p1 = CORE.trackProgress(Cc, st, Cc.s1), p2 = CORE.trackProgress(Cc, st, Cc.s2);
  const stage = (n, name, p, open) => `<div class="row es-stage" ${open ? `data-st="${n}"` : ""}><div class="es-dot ${open ? (p.n >= p.total ? "done" : "now") : "lock"}">${n}</div>
    <div class="rmain"><div class="rtitle">${name}</div></div><div class="rsub">${open ? `${p.n} / ${p.total}` : "keyingi yangilanishda"}</div></div>`;
  view.innerHTML = `<div class="hero es-hero"><div class="es-top"><h3>Siz Qur'on so'zlarining</h3>${streak ? `<span class="es-streak">🔥 ${streak} kun ketma-ket</span>` : ""}</div>
      <div class="es-pct"><b>${cov.pct}%</b> <span>ini tushunasiz</span></div>
      <div class="progress es-bar"><div style="width:${Math.min(100, cov.pct)}%"></div></div>
      <div class="es-sub">${cov.known} ta so'z mustahkam · ${cov.learning} ta o'rganilmoqda</div></div>
    <div class="card es-today"><div class="set"><div class="es-row"><label>Bugungi dars</label><span class="hint" style="margin:0">≈10 daqiqa</span></div>
      <div class="hint">${next.length ? `${next.length} ta yangi so'z · oyatda eshitish · quloq mashqi` : "Kursdagi barcha so'zlarni o'tdingiz"}${due ? ` · ${due} ta takror` : ""}</div>
      <button class="btn es-wide" id="esGo">${next.length ? (doneToday ? "Yana 5 ta so'z" : "Darsni boshlash") : (due ? "Takrorlash" : "Bugun takror yo'q ✓")}</button></div></div>
    <div class="es-h">Namozdagilar</div>
    <div class="card"><div class="row" id="esNamoz"><div class="es-dot ${nz >= Cc.namoz.length ? "done" : "now"}">🕌</div><div class="rmain"><div class="rtitle">Namozda o'qiladiganlar</div>
      <div class="rsub">Fotiha, zikrlar, qisqa suralar · ${nz} / ${Cc.namoz.length}${st.skipNamoz ? " · o'tkazib yuborilgan" : ""}</div></div><span style="color:var(--muted)">›</span></div></div>
    <div class="es-h">Bosqichlar</div>
    <div class="card">${stage(1, "Tayanch so'zlar", p1, true)}${stage(2, "Asosiy so'zlar", p2, true)}${stage(3, "Ildiz va qoliplar", {}, false)}${stage(4, "Qisqa suralar", {}, false)}${stage(5, "Erkin tinglash", {}, false)}</div>
    <div class="chips"><button class="chip ${showTl() ? "on" : ""}" id="esTl">Lotincha o'qilishi: ${showTl() ? "ko'rinadi" : "yashirin"}</button><button class="chip" id="esRetest">Kirish testini qayta topshirish</button></div>
    <div class="note">Foiz — Qur'ondagi ma'noli so'zlarning nechtasini to'liq tushunishingiz: so'zning barcha qismlarini (masalan, «va» + «Robb» + «-imiz») bilsangizgina hisobga kiradi. So'z takrorda kamida bir marta «O'rta» yoki «Oson» deb belgilangach mustahkam sanaladi.</div>
    <div class="note">Kunlik eslatma vaqtini <b>Sozlamalar</b>da o'zgartirasiz. Takrorlash Lug'at bilan umumiy: shu yerda o'rgangan so'zlaringiz Lug'atda ham ko'rinadi.</div>`;
  $("#esGo").onclick = () => { if (next.length) q.push(vEshitDars); else if (due) q.push(q.vReview, [q.dueList()]); };
  $("#esNamoz").onclick = () => q.push(vEshitNamoz);
  $$("[data-st]", view).forEach(r => r.onclick = () => q.push(vEshitWords, [+r.dataset.st]));
  $("#esTl").onclick = () => { q.S.eshTl = !q.S.eshTl; q.save(); q.render(view.scrollTop); };
  $("#esRetest").onclick = () => q.push(vEshitTest);
}

// ---------- So'z kartochkasi (yangi so'z) ----------
function wordCardHtml(id) {
  const Cc = C(), it = Cc.items[id]; let h = "";
  const ex = it[3] ? wordAt(it[3], it[4], it[5]) : null, root = rootOf(id);
  h += `<div class="es-word"><div class="es-badge">Yangi so'z</div><div class="es-ar">${esc(it[0])}</div>
    ${ex && showTl() ? `<div class="wtl">${esc(ex.tl)}</div>` : ""}<div class="es-mean">${esc(it[1])}</div>
    <button class="btn out es-say" data-say="${esc(id)}">🔊 Tinglash</button></div>
    <div class="es-grid">${root ? `<div class="mbox"><small>Ildiz</small><div class="mar">${esc(root)}</div></div>` : ""}
    <div class="mbox"><small>Qur'onda uchraydi</small><div class="es-num">${it[2] ? it[2] + " marta" : "zikrda"}</div></div></div>`;
  if (ex) {
    const ws = QDATA[it[3] - 1][it[4] - 1][0].split("|"), st0 = Math.max(0, it[5] - 4), en = Math.min(ws.length, it[5] + 5);
    const frag = ws.slice(st0, en).map((w, j) => st0 + j === it[5] ? `<mark>${esc(w)}</mark>` : esc(w)).join(" ");
    h += `<div class="es-ayah"><div class="es-h2">Oyatda · ${esc(suraName(it[3]))}, ${it[4]}</div>
      <div class="es-ayar" dir="rtl">${st0 > 0 ? "… " : ""}${frag}${en < ws.length ? " …" : ""}</div>
      <div class="es-ayw">«${esc(Q().uzShow(Q().glossAt(it[3], it[4], it[5])))}» — shu oyatdagi ma'nosi</div>
      <div class="es-tr" id="esTr"></div>
      <button class="btn out es-say" data-ayah="${it[3]}:${it[4]}">▶ Oyatni tinglash</button></div>`;
    if (CORE.affix(id)) h += `<div class="tipbox">💡 Bu ${CORE.affix(id) === "pre" ? "so'z boshiga" : "so'z oxiriga"} qo'shiladigan qism. Eshitganda so'zning ${CORE.affix(id) === "pre" ? "boshiga" : "oxiriga"} quloq soling.</div>`;
  }
  return h;
}
function bindWordCard(root, id) {
  $$("[data-say]", root).forEach(b => b.onclick = () => playItem(b.dataset.say));
  $$("[data-ayah]", root).forEach(b => b.onclick = () => { const [s, a] = b.dataset.ayah.split(":").map(Number); playAyahs([[s, a]]); });
  const it = C().items[id], tr = $("#esTr", root);
  if (tr && it[3] && Q().getEnc) Q().getEnc(Q().S.tr_key, it[3]).then(m => { const r = m[it[4]]; if (r && tr.isConnected) tr.textContent = (Q().cyr2lat || String)(Q().splitEnc(Q().S.tr_key, r).main); }).catch(() => {});
}

// ---------- Namoz birligi matni ----------
function unitHtml(u) {
  return `<div class="es-unit">${u.note ? `<div class="hint" style="padding:0 2px 8px">${esc(u.note)}</div>` : ""}` + u.lines.map((l, li) =>
    `<div class="es-line" dir="rtl">${l.map((w, wi) => {
      const tl = (u.s && showTl()) ? QDATA[u.s - 1][u.a + li - 1][1].split("|")[wi] : "";
      return `<button class="es-w" data-li="${li}" data-wi="${wi}"><span class="es-wa">${esc(w[0])}</span>${tl ? `<span class="wtl">${esc(tl)}</span>` : ""}<span class="es-wm">${esc(Q().uzShow(w[1]))}</span></button>`; }).join("")}</div>`).join("") +
    `<button class="btn es-wide" id="esUPlay">▶ Butun matnni tinglash</button></div>`;
}
function bindUnit(root, u) {
  $$(".es-w", root).forEach(b => b.onclick = () => { const li = +b.dataset.li, wi = +b.dataset.wi;
    if (u.s) { stopAudio(); playUrls([wbwUrl(u.s, u.a + li, wi)], u.lines[li][wi][0]); } else { stopAudio(); Q().speak(u.lines[li][wi][0]); } });
  $("#esUPlay", root).onclick = () => { if (u.s) { const l = []; for (let a = u.a; a <= u.b; a++) l.push([u.s, a]); playAyahs(l); } else { stopAudio(); Q().speak(u.lines.map(l => l.map(w => w[0]).join(" ")).join(" ")); } };
}
function vEshitUnit(uid) {
  const u = C().namoz.find(x => x.id === uid); Q().setTitle(u.t, true);
  const view = Q().view(), st = load(), left = CORE.unitItems(u).filter(id => !st.learned[id]).length;
  view.innerHTML = `<div class="card" style="padding:12px">${unitHtml(u)}</div>
    <div class="note">${left ? `Bu matnda yana <b>${left}</b> ta yangi so'z bor — kundalik darslarda o'rganasiz.` : "✓ Bu matndagi barcha so'zlarni o'rgangansiz."} So'zni bossangiz, uni eshitasiz.</div>`;
  bindUnit(view, u);
}
function vEshitNamoz() {
  const q = Q(), Cc = C(); q.setTitle("Namozdagilar", true);
  const st = load(), view = q.view();
  view.innerHTML = `<div class="note" style="padding-top:12px">Namozda har kuni o'qiydigan matnlaringiz. Ularning ma'nosini bilsangiz, namozda nima deyotganingizni tushunasiz. Darslar shu tartibda boradi.</div>
    <div class="card">` + Cc.namoz.map(u => { const ids = CORE.unitItems(u), n = ids.filter(id => st.learned[id]).length;
      return `<div class="row" data-u="${u.id}"><div class="es-dot ${n >= ids.length ? "done" : n ? "now" : "lock"}">${n >= ids.length ? "✓" : ""}</div><div class="rmain"><div class="rtitle">${esc(u.t)}</div>
        <div class="rsub">${n} / ${ids.length} so'z</div></div><span style="color:var(--muted)">›</span></div>`; }).join("") + `</div>
    <div class="pad" style="padding:0 12px"><button class="btn out es-wide" id="esNSkip">${st.skipNamoz ? "Darslarga qaytadan qo'shish" : "Bu yo'lni o'tkazib yuborish (bilaman)"}</button></div>`;
  $$("[data-u]", view).forEach(r => r.onclick = () => q.push(vEshitUnit, [r.dataset.u]));
  $("#esNSkip").onclick = () => { const s = load(); s.skipNamoz = !s.skipNamoz; saveSt(s); q.render(0); };
}
function vEshitWords(stage) {
  const q = Q(), Cc = C(), ids = stage === 1 ? Cc.s1 : Cc.s2; q.setTitle(stage === 1 ? "Tayanch so'zlar" : "Asosiy so'zlar", true);
  const st = load(), vocab = q.vocab(), view = q.view();
  view.innerHTML = `<div class="note" style="padding-top:12px">${stage === 1 ? "Qur'onda eng ko'p takrorlanadigan kichik so'zlar va qo'shimchalar." : "Qur'onda eng ko'p uchraydigan ot va fe'llar."} Qur'onda necha marta uchrashi bo'yicha tartiblangan.</div>
    <div class="card">` + ids.map(id => { const it = Cc.items[id], k = CORE.isKnown(Cc, id, st, vocab), l = !!st.learned[id];
      return `<div class="row" data-w="${esc(id)}"><div class="rar vword">${esc(it[0])}</div><div class="rmain"><div class="rtitle">${esc(it[1])}</div><div class="rsub">${it[2]} marta</div></div>
        <span class="es-st ${k ? "done" : l ? "now" : ""}">${k ? "✓" : l ? "…" : ""}</span></div>`; }).join("") + `</div>`;
  $$("[data-w]", view).forEach(r => r.onclick = () => { const id = r.dataset.w; q.openSheet(wordCardHtml(id).replace("Yangi so'z", st.learned[id] ? "O'rganilgan" : "Hali o'tilmagan"), b => bindWordCard(b, id)); });
}

// ---------- Kirish testi ----------
function vEshitTest() {
  const q = Q(), Cc = C(); q.setTitle("Kirish testi", true);
  const view = q.view();
  const ask0 = () => {
    view.innerHTML = `<div class="es-word" style="margin-top:20px"><div class="es-mean">Arabcha harflarni o'qiy olasizmi?</div>
      <div class="hint" style="text-align:center">Bu kurs arabcha o'qiy oladiganlar uchun. Harflarni bilmasangiz, avval «O'rganish» bo'limidan boshlang.</div></div>
      <div class="pad" style="display:flex;gap:8px;padding:0 12px"><button class="btn" id="esY" style="flex:1">Ha, o'qiy olaman</button><button class="btn out" id="esN" style="flex:1">Yo'q</button></div>`;
    $("#esY").onclick = run;
    $("#esN").onclick = () => { view.innerHTML = `<div class="empty">Avval arab harflari va o'qish qoidalarini o'rganing — «O'rganish» bo'limida bosqichma-bosqich darslar bor.<br><br>
      <button class="btn" id="esL">O'rganish bo'limiga o'tish</button><br><br><button class="btn out" id="esAny">Baribir boshlash</button></div>`;
      $("#esL").onclick = () => q.goTab("learn"); $("#esAny").onclick = () => finish(0, []); };
  };
  const qs = CORE.placementQuestions(Cc), answers = [];
  const run = () => {
    const i = answers.length; if (i >= qs.length) { finish(CORE.placementResult(answers), answers); return; }
    const id = qs[i].id, it = Cc.items[id], opts = CORE.quizOptions(Cc, id);
    view.innerHTML = `<div class="score">${i + 1} / ${qs.length}</div><div class="progress" style="margin:0 14px"><div style="width:${i / qs.length * 100}%"></div></div>
      <div class="es-word"><div class="es-ar">${esc(it[0])}</div><button class="btn out es-say" id="esP">🔊 Tinglash</button><div class="hint" style="text-align:center">Ma'nosini tanlang</div></div>
      <div class="es-opts">${opts.map(o => `<button data-o="${esc(o)}">${esc(Cc.items[o][1])}</button>`).join("")}<button data-o="" class="es-idk">Bilmayman</button></div>`;
    $("#esP").onclick = () => playItem(id);
    $$("[data-o]", view).forEach(b => b.onclick = () => { answers.push({ band: qs[i].band, ok: b.dataset.o === id }); run(); });
  };
  const finish = (k) => {
    const bands = CORE.bands(Cc), ids = [].concat(...bands.slice(0, k));
    if (ids.length) markLearned(ids, { known: true });
    const s = load(); s.test = 1; saveSt(s);
    const msg = k === 0 ? "Darslarni boshidan — eng kerakli so'zlardan boshlaymiz." : `Siz taxminan <b>${ids.length}</b> ta eng ko'p uchraydigan so'zni bilasiz. Ular takrorlashga qo'shildi, darslar keyingi so'zlardan boshlanadi.`;
    view.innerHTML = `<div class="empty">✓ Test tugadi.<br><br>${msg}<br><br><button class="btn" id="esH">Davom etish</button></div>`;
    $("#esH").onclick = () => { q.pop(); };
  };
  ask0();
}

// ---------- Kundalik dars ----------
function vEshitDars() {
  const q = Q(), Cc = C(); q.setTitle("Bugungi dars", true);
  const view = q.view(), st0 = load();
  const news = CORE.nextNew(Cc, st0, NEW_PER_LESSON);
  if (!news.length) { q.pop(); return; }
  const steps = [];
  const unitsShown = new Set();
  news.forEach(n => { if (n.unit && !st0.units[n.unit] && !unitsShown.has(n.unit)) { unitsShown.add(n.unit); steps.push({ t: "unit", u: n.unit }); } steps.push({ t: "word", id: n.id }); });
  // Quloq mashqi: yangi so'zlar + oldin o'rganilganlardan 3 tasi
  const old = Object.keys(st0.learned).filter(id => Cc.items[id] && CORE.hasCard(Cc, id)).sort(() => Math.random() - .5).slice(0, 3);
  const quiz = news.map(n => n.id).filter(id => Cc.items[id][1]).concat(old).sort(() => Math.random() - .5);
  quiz.forEach(id => steps.push({ t: "quiz", id, old: old.includes(id) }));
  steps.push({ t: "done" });
  let i = 0, ok = 0, nq = 0;
  const total = steps.length - 1;
  const head = (lbl) => `<div class="es-head"><div class="progress"><div style="width:${Math.min(100, i / total * 100)}%"></div></div><span>${lbl}</span></div>`;
  const draw = () => {
    stopAudio(); const s = steps[i]; view.scrollTop = 0;
    if (s.t === "unit") {
      const u = Cc.namoz.find(x => x.id === s.u);
      view.innerHTML = head("Matn") + `<div class="es-h" style="padding-top:6px">${esc(u.t)}</div><div class="card" style="padding:12px">${unitHtml(u)}</div>
        <div class="note">Avval butun matnni tinglang va ma'nosiga qarang. Keyin undagi so'zlarni birma-bir o'rganamiz.</div>
        <div class="pad" style="padding:0 12px"><button class="btn es-wide" id="esNext">Davom etish</button></div>`;
      bindUnit(view, u);
      $("#esNext").onclick = () => { const st = load(); st.units[u.id] = Date.now(); saveSt(st); i++; draw(); };
    } else if (s.t === "word") {
      const k = news.findIndex(n => n.id === s.id) + 1;
      view.innerHTML = head(`${k} / ${news.length}`) + `<div class="card es-card">${wordCardHtml(s.id)}</div>
        <div class="pad" style="padding:0 12px"><button class="btn es-wide" id="esNext">Tushundim, keyingisi</button></div>`;
      bindWordCard(view, s.id); setTimeout(() => { if (steps[i] === s) playItem(s.id); }, 350);
      $("#esNext").onclick = () => { markLearned([s.id]); i++; draw(); };
    } else if (s.t === "quiz") {
      const it = Cc.items[s.id], opts = CORE.quizOptions(Cc, s.id), af = CORE.affix(s.id);
      const ex = it[3] ? wordAt(it[3], it[4], it[5]) : null;
      let shown = false, done = false, rate = 1;
      view.innerHTML = head("Quloq mashqi") + `<div class="es-qt">${af ? `Eshiting. So'z ${af === "pre" ? "boshidagi" : "oxiridagi"} qism nimani bildiradi?` : "Eshiting va ma'nosini tanlang"}</div>
        <div class="es-ear"><button class="es-play" id="esPlay" aria-label="So'zni tinglash">▶</button>
        <div class="es-hide" id="esHide">Yozuv yashirin. Avval quloq bilan toping.</div>
        <div class="es-tools"><button id="esSlow">Sekinroq</button><button id="esShow">Yozuvni ko'rsatish</button></div></div>
        <div class="es-opts">${opts.map(o => `<button data-o="${esc(o)}">${esc(Cc.items[o][1])}</button>`).join("")}</div><div id="esRes"></div>`;
      const play = () => playItem(s.id, rate);
      $("#esPlay").onclick = play; setTimeout(() => { if (steps[i] === s) play(); }, 300);
      $("#esSlow").onclick = () => { rate = .7; play(); };
      const reveal = () => { if (shown) return; shown = true; $("#esHide").innerHTML = `<span class="es-ar2" dir="rtl">${esc(ex ? ex.ar : it[0])}</span>${ex && showTl() ? `<span class="wtl">${esc(ex.tl)}</span>` : ""}`; };
      $("#esShow").onclick = reveal;
      $$("[data-o]", view).forEach(b => b.onclick = () => {
        if (done) return; done = true; nq++;
        const right = b.dataset.o === s.id; if (right) ok++;
        $$("[data-o]", view).forEach(x => { if (x.dataset.o === s.id) x.classList.add("ok"); else if (x === b) x.classList.add("bad"); });
        reveal();
        if (!right && s.old) { const v = q.vocab(), key = CORE.cardKey(s.id); if (v[key]) { v[key] = q.schedule(v[key], 0); q.saveVocab(v); } }
        $("#esRes").innerHTML = `<div class="es-sum">${right ? "✓ To'g'ri" : "Javob:"} <b>${esc(it[0])}</b> — ${esc(it[1])}${ex ? `<div class="hint">So'z: ${esc(ex.ar)} — «${esc(q.uzShow(q.glossAt(it[3], it[4], it[5])))}»</div>` : ""}</div>
          <div class="pad" style="padding:0 12px"><button class="btn es-wide" id="esNext">Davom etish</button></div>`;
        $("#esNext").onclick = () => { i++; draw(); };
      });
    } else {
      const st = load(); st.days[today()] = (st.days[today()] || 0) + news.length; saveSt(st);
      q.bump(news.length);
      const due = q.dueList();
      view.innerHTML = `<div class="empty">🎉 Barakalla! Bugungi dars tugadi.<br><br>${news.length} ta yangi so'z · quloq mashqi: ${ok} / ${nq}<br><br>
        ${due.length ? `<button class="btn" id="esRev">Takrorlash (${due.length} ta so'z)</button><br><br>` : ""}<button class="btn out" id="esHome">Bosh sahifaga</button></div>`;
      const r = $("#esRev"); if (r) r.onclick = () => { q.pop(); q.push(q.vReview, [due]); };
      $("#esHome").onclick = () => q.pop();
    }
  };
  draw();
}

window.vEshit = vEshit;
window.ESH_VIEWS = { vEshit, vEshitDars, vEshitTest, vEshitNamoz, vEshitUnit, vEshitWords };
})();
