/* Qur'on O'rgan — asosiy ilova mantig'i */
(function () {
"use strict";

// ---------- Yordamchi funksiyalar ----------
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const esc = (t) => String(t == null ? "" : t).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const pad3 = n => String(n).padStart(3, "0");
const NATIVE = typeof window.Native !== "undefined";
let toastT = null;
const toast = m => { if (NATIVE) { Native.toast(m); return; }
  let el = document.getElementById("wtoast"); if (!el) { el = document.createElement("div"); el.id = "wtoast"; document.body.appendChild(el); }
  el.textContent = m; el.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove("on"), 3200); };
let FRAMED = false; try { FRAMED = window.self !== window.top; } catch (e) { FRAMED = true; }
const IS_IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const arDigits = n => String(n).replace(/\d/g, d => "٠١٢٣٤٥٦٧٨٩"[d]);

const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
};

const DEF = {
  theme: "light", ar: 30, tr: 16, script: "lat", tr_key: "uzbek_sadiq", showTr: true,
  wbw: true, translit: false, wbwLang: "uz", wbwFallback: "ru",
  reciter: "Alafasy_128kbps", repeat: 1, autoscroll: true, tajweed: true, mushaf: "madina", arOnly: false, goal: 10, remOn: true, remTime: "06:00", scrollSpeed: 3, immersive: true, pageGoal: 10, pageMode: true, vhl: true, autoUpdate: false, eshTl: false
};
const S = Object.assign({}, DEF, store.get("settings", {}));
const save = () => store.set("settings", S);
// O'zbekcha so'zma-so'z lug'ati: inglizcha ma'no -> o'zbekcha (uzdict.js)
const uzOf = en => (window.UZD && en) ? UZD[en] : undefined;
// Lotin -> Kirill (o'zbek). Faqat o'zbekcha so'zma-so'z ma'nolariga qo'llanadi
const L2C = [["yo'","йў"],["yo‘","йў"],["sh","ш"],["ch","ч"],["o'","ў"],["g'","ғ"],["o‘","ў"],["g‘","ғ"],["yo","ё"],["yu","ю"],["ya","я"],["ye","е"],
  ["a","а"],["b","б"],["d","д"],["e","е"],["f","ф"],["g","г"],["h","ҳ"],["i","и"],["j","ж"],["k","к"],["l","л"],["m","м"],["n","н"],["o","о"],["p","п"],["q","қ"],["r","р"],["s","с"],["t","т"],["u","у"],["v","в"],["x","х"],["y","й"],["z","з"],["'","ъ"],["’","ъ"]];
function lat2cyr(t) {
  let o = "", i = 0; const src = String(t || "");
  while (i < src.length) {
    let hit = false;
    for (const [l, c] of L2C) {
      const seg = src.substr(i, l.length);
      if (seg.toLowerCase() === l) {
        const prev = i > 0 ? src[i - 1] : " ";
        let r = c;
        if (l === "e" && !/[a-zA-Z'‘’]/.test(prev)) r = "э";
        if (seg[0] !== seg[0].toLowerCase()) r = r.toUpperCase();
        o += r; i += l.length; hit = true; break;
      }
    }
    if (!hit) { o += src[i]; i++; }
  }
  return o;
}
let UZVALS = null;
function uzShow(t) {
  if (S.script !== "cyr" || !t) return t;
  if (!UZVALS) UZVALS = new Set(Object.values(window.UZD || {}));
  return UZVALS.has(t) ? lat2cyr(t) : t;
}
function uzCoverage(s) { let a = 0, b = 0; (QDATA[s - 1] || []).forEach(r => r[2].split("|").forEach(e => { b++; if (uzOf(e)) a++; })); return b ? a / b : 0; }

// Kirill -> Lotin (o'zbek alifbosi)
const CL = { "а":"a","б":"b","в":"v","г":"g","д":"d","е":"e","ё":"yo","ж":"j","з":"z","и":"i","й":"y","к":"k","л":"l","м":"m","н":"n","о":"o","п":"p","р":"r","с":"s","т":"t","у":"u","ф":"f","х":"x","ц":"ts","ч":"ch","ш":"sh","щ":"sh","ъ":"’","ь":"","ы":"i","э":"e","ю":"yu","я":"ya","ў":"o‘","қ":"q","ғ":"g‘","ҳ":"h" };
const VOW = "аеёиоуэюяўАЕЁИОУЭЮЯЎъьЪЬ";
function cyr2lat(t) {
  if (!t || S.script === "cyr") return t || "";
  let o = "";
  for (let i = 0; i < t.length; i++) {
    const c = t[i], lc = c.toLowerCase();
    if (!(lc in CL)) { o += c; continue; }
    let r = CL[lc];
    if (lc === "е") {
      const p = i > 0 ? t[i - 1] : " ";
      if (i === 0 || !/[Ѐ-ӿ]/.test(p) || VOW.includes(p)) r = "ye";
    }
    if (c !== lc && r) {
      const n = t[i + 1];
      r = (n && n !== n.toLowerCase()) ? r.toUpperCase() : r[0].toUpperCase() + r.slice(1);
    }
    o += r;
  }
  return o;
}

// ---------- Tarmoq (Native orqali — CORS cheklovisiz va keshlanadi) ----------
let cbSeq = 0; const cbs = {};
window.__nativeCb = (id, ok, body) => { const p = cbs[id]; if (!p) return; delete cbs[id]; ok ? p.res(body) : p.rej(new Error(body)); };
function nget(url, preferCache) {
  if (NATIVE) return new Promise((res, rej) => { const id = "c" + (++cbSeq); cbs[id] = { res, rej }; Native.fetch(url, id, !!preferCache); });
  return fetch(url).then(r => { if (!r.ok) throw new Error("HTTP " + r.status); return r.text(); });
}
const jget = (u, pc) => nget(u, pc).then(t => JSON.parse(t));

const memo = {};
function getVerses(s, lang) {
  const k = "v" + s + lang;
  if (memo[k]) return memo[k];
  const base = `https://api.quran.com/api/v4/verses/by_chapter/${s}?language=${lang}&word_translation_language=${lang}&words=true&word_fields=text_uthmani&fields=text_uthmani,text_uthmani_tajweed&per_page=50&page=`;
  const p = jget(base + 1, true).then(first => {
    const total = (first.pagination && first.pagination.total_pages) || 1;
    const rest = [];
    for (let i = 2; i <= total; i++) rest.push(jget(base + i, true));
    return Promise.all(rest).then(r => [first].concat(r).reduce((a, x) => a.concat(x.verses || []), []));
  });
  memo[k] = p; p.catch(() => delete memo[k]);
  return p;
}
const TRB_LOAD = {};
function loadTRB(key) {
  if (window.TRB && TRB[key]) return Promise.resolve(TRB[key]);
  if (TRB_LOAD[key]) return TRB_LOAD[key];
  return TRB_LOAD[key] = new Promise((res, rej) => { const sc = document.createElement("script"); sc.src = "tr_" + key + ".js";
    sc.onload = () => (window.TRB && TRB[key]) ? res(TRB[key]) : rej(new Error("no data")); sc.onerror = () => { delete TRB_LOAD[key]; rej(new Error("load")); }; document.head.appendChild(sc); });
}
const BUNDLED_TR = ["uzbek_sadiq", "uzbek_mansour", "uzbek_rwwad"];
function getEnc(key, s) {
  const k = "e" + key + s;
  if (memo[k]) return memo[k];
  if (!NATIVE && BUNDLED_TR.includes(key)) {
    const pb = loadTRB(key).then(all => { const m = {}; (all[s - 1] || []).forEach((t, i) => { m[i + 1] = { aya: i + 1, translation: t }; }); return m; });
    memo[k] = pb; pb.catch(() => delete memo[k]); return pb;
  }
  const p = jget(`https://quranenc.com/api/v1/translation/sura/${key}/${s}`, true).then(j => {
    const m = {};
    (j.result || []).forEach(r => { m[+r.aya] = r; });
    return m;
  });
  memo[k] = p; p.catch(() => delete memo[k]);
  return p;
}

// Tarjimani asosiy matn va izohga ajratish
function splitEnc(key, r) {
  if (!r) return { main: "", note: "" };
  let t = String(r.translation || "").trim().replace(/^\d+\.\s*/, "");
  let note = "";
  if (key === "uzbek_mokhtasar") { return { main: t, note: t + (r.footnotes ? "\n\n" + r.footnotes : "") }; }
  let m = t.split(/\n?\s*И\s*з\s*о\s*ҳ\s*\.?\s*/);
  if (m.length > 1) { t = m[0].trim(); note = m.slice(1).join("\n").trim(); }
  else {
    const mm = t.match(/^([\s\S]*?)\n\s*\(([\s\S]*)\)\s*$/);
    if (mm) { t = mm[1].trim(); note = mm[2].trim(); }
  }
  if (r.footnotes) note = (note ? note + "\n\n" : "") + String(r.footnotes).trim();
  return { main: t, note };
}

// ---------- Ko'rinishlar boshqaruvi ----------
const view = $("#view");
let tab = "quran";
let stack = [];
function setTitle(t, back, action, action2, action3) {
  $("#title").textContent = t;
  $("#backBtn").classList.toggle("hidden", !back);
  [[$("#topAction"), action], [$("#topAction2"), action2], [$("#topAction3"), action3]].forEach(([a, ac]) => {
    if (!a) return;
    if (ac) { a.innerHTML = ac.icon; a.onclick = ac.fn; a.classList.remove("hidden"); a.classList.toggle("on", !!ac.on); }
    else a.classList.add("hidden");
  });
}
function push(fn, args) {
  if (stack.length) stack[stack.length - 1].scroll = view.scrollTop;
  stack.push({ fn, args: args || [] });
  render(0);
}
function render(scroll) {
  const top = stack[stack.length - 1];
  if (typeof AS !== "undefined" && AS.on && top.fn !== vSura && top.fn !== vPage && top.fn !== vMushaf) asStop();
  view.innerHTML = ""; view.ontouchstart = null; view.ontouchend = null; view.onscroll = null; view.onclick = null; if (top.fn !== vMushaf) M = null;
  top.fn.apply(null, top.args);
  view.scrollTop = scroll || 0;
  immUpdate();
  navBtnUpd();
}
function pop() {
  if (stack.length <= 1) return false;
  stack.pop();
  render(stack[stack.length - 1].scroll || 0);
  return true;
}
function goTab(t) {
  tab = t;
  $$("#tabs button").forEach(b => b.classList.toggle("on", b.dataset.tab === t));
  stack = [];
  push({ quran: vHome, learn: vLearn, eshit: window.vEshit, vocab: vLugat, saved: vSaved, settings: vSettings }[t]);
}
$("#backBtn").onclick = () => pop();
$$("#tabs button").forEach(b => b.onclick = () => goTab(b.dataset.tab));
window.appBack = function () {
  if (!$("#sheet").classList.contains("hidden")) { closeSheet(); return true; }
  if (pop()) return true;
  if (tab !== "quran") { goTab("quran"); return true; }
  return false;
};

function openSheet(html, onMount) {
  $("#sheetBody").innerHTML = html;
  $("#sheet").classList.remove("hidden");
  $(".sheet-box").scrollTop = 0;
  if (onMount) onMount($("#sheetBody"));
}
let LAST_AY = null;
function closeSheet() {
  const w = $(".w.sel"), ay = (w && w.closest("[data-n]")) || LAST_AY;
  $("#sheet").classList.add("hidden"); $$(".w.sel").forEach(x => x.classList.remove("sel"));
  if (ay && document.contains(ay)) { ay.classList.remove("flash2"); void ay.offsetWidth; ay.classList.add("flash2"); setTimeout(() => ay.classList.remove("flash2"), 3500); }
  LAST_AY = null;
}
$(".sheet-bg").onclick = closeSheet;

function applyTheme() {
  document.body.classList.remove("dark", "sepia", "qmushaf", "qoida", "ms-madina", "ms-oldmadina", "ms-indopak", "ms-amiri", "ms-kfgqpc");
  document.body.classList.add("ms-" + (S.mushaf || "madina"));
  if (S.theme !== "light") document.body.classList.add(S.theme);
  document.documentElement.style.setProperty("--ar", S.ar + "px");
  document.documentElement.style.setProperty("--tr", S.tr + "px");
  if (NATIVE) Native.setBarColor({ dark: "#0b1120", sepia: "#6b4423", qmushaf: "#5c4a36", qoida: "#7a4a1e" }[S.theme] || "#0E5C48");
}

function speak(t) {
  if (NATIVE) { if (!Native.speak(t)) toast("Telefonda arab tili ovozi topilmadi. Sozlamalar → Matnni ovozga aylantirish (Google TTS) bo'limida arab tilini yuklab oling."); }
  else if (window.speechSynthesis) { const u = new SpeechSynthesisUtterance(t); u.lang = "ar"; u.rate = .75; speechSynthesis.speak(u); }
}
const wAudio = $("#waudio");
function playWord(url, fallbackText) {
  if (!url) { speak(fallbackText); return; }
  wAudio.src = url; wAudio.play().catch(() => speak(fallbackText));
}

// ---------- Poralar (juz) ----------
const JUZ = [[1,1],[2,142],[2,253],[3,93],[4,24],[4,148],[5,82],[6,111],[7,88],[8,41],[9,93],[11,6],[12,53],[15,1],[17,1],[18,75],[21,1],[23,1],[25,21],[27,56],[29,46],[33,31],[36,28],[39,32],[41,47],[46,1],[51,31],[58,1],[67,1],[78,1]];
const AR_NUM = n => String(n).replace(/\d/g, d => "٠١٢٣٤٥٦٧٨٩"[d]);
function juzEnd(j) { if (j >= 30) return [114, 6]; const [s, a] = JUZ[j]; return a > 1 ? [s, a - 1] : [s - 1, SURAS[s - 2][2]]; }
function juzOf(s, a) { let j = 1; for (let i = 0; i < 30; i++) { const [js, ja] = JUZ[i]; if (s > js || (s === js && a >= ja)) j = i + 1; } return j; }
function juzStartAt(s, a) { for (let i = 0; i < 30; i++) if (JUZ[i][0] === s && JUZ[i][1] === a) return i + 1; return 0; }
function juzSegments(j) {
  const [s1, a1] = JUZ[j - 1], [s2, a2] = juzEnd(j), out = [];
  for (let s = s1; s <= s2; s++) out.push([s, s === s1 ? a1 : 1, s === s2 ? a2 : SURAS[s - 1][2]]);
  return out;
}
const segLabel = ([s, a, b]) => `${SURAS[s - 1][0]} ${a === 1 && b === SURAS[s - 1][2] ? "(to'liq)" : a + "–" + b}`;
function vJuz(j) {
  setTitle(`${j}-pora`, true);
  const segs = juzSegments(j), [s1, a1] = JUZ[j - 1], [s2, a2] = juzEnd(j);
  const n = segs.reduce((t, x) => t + x[2] - x[1] + 1, 0);
  view.innerHTML = `<div class="sura-head"><div class="ar">الجُزْءُ ${AR_NUM(j)}</div>
    <div class="meta">${esc(SURAS[s1 - 1][0])} ${a1} — ${esc(SURAS[s2 - 1][0])} ${a2} · ${n} oyat</div>
    <div class="playall"><button class="btn" id="jRead">📖 O'qishni boshlash</button><button class="btn out" id="jAuto">⇣ Avto o'qish</button></div></div>
    <div class="card">${segs.map(x => `<div class="row" data-s="${x[0]}" data-a="${x[1]}"><div class="num">${x[0]}</div><div class="rmain"><div class="rtitle">${esc(SURAS[x[0] - 1][0])}</div>
      <div class="rsub">${x[1] === 1 && x[2] === SURAS[x[0] - 1][2] ? "To'liq sura" : x[1] + "–" + x[2] + "-oyatlar"} · ${x[2] - x[1] + 1} oyat</div></div><div class="rar">${SURAS[x[0] - 1][1]}</div></div>`).join("")}</div>
    <div class="playall" style="margin:4px 0 16px">${j > 1 ? `<button class="btn out" id="jPrev">← ${j - 1}-pora</button>` : ""}${j < 30 ? `<button class="btn out" id="jNext">${j + 1}-pora →</button>` : ""}</div>`;
  $("#jRead").onclick = () => openSura(s1, a1);
  $("#jAuto").onclick = () => { openSura(s1, a1); setTimeout(asStart, 700); };
  $$(".row[data-s]", view).forEach(r => r.onclick = () => openSura(+r.dataset.s, +r.dataset.a));
  const pv = $("#jPrev"); if (pv) pv.onclick = () => { stack[stack.length - 1].args = [j - 1]; render(0); };
  const nx = $("#jNext"); if (nx) nx.onclick = () => { stack[stack.length - 1].args = [j + 1]; render(0); };
}

// ---------- Sahifalar (Madina mushafi, 604 sahifa) ----------
const PAGES = [[1,1],[2,1],[2,6],[2,17],[2,25],[2,30],[2,38],[2,49],[2,58],[2,62],[2,70],[2,77],[2,84],[2,89],[2,94],[2,102],[2,106],[2,113],[2,120],[2,127],[2,135],[2,142],[2,146],[2,154],[2,164],[2,170],[2,177],[2,182],[2,187],[2,191],[2,197],[2,203],[2,211],[2,216],[2,220],[2,225],[2,231],[2,234],[2,238],[2,246],[2,249],[2,253],[2,257],[2,260],[2,265],[2,270],[2,275],[2,282],[2,283],[3,1],[3,10],[3,16],[3,23],[3,30],[3,38],[3,46],[3,53],[3,62],[3,71],[3,78],[3,84],[3,92],[3,101],[3,109],[3,116],[3,122],[3,133],[3,141],[3,149],[3,154],[3,158],[3,166],[3,174],[3,181],[3,187],[3,195],[4,1],[4,7],[4,12],[4,15],[4,20],[4,24],[4,27],[4,34],[4,38],[4,45],[4,52],[4,60],[4,66],[4,75],[4,80],[4,87],[4,92],[4,95],[4,102],[4,106],[4,114],[4,122],[4,128],[4,135],[4,141],[4,148],[4,155],[4,163],[4,171],[4,176],[5,3],[5,6],[5,10],[5,14],[5,18],[5,24],[5,32],[5,37],[5,42],[5,46],[5,51],[5,58],[5,65],[5,71],[5,77],[5,83],[5,90],[5,96],[5,104],[5,109],[5,114],[6,1],[6,9],[6,19],[6,28],[6,36],[6,45],[6,53],[6,60],[6,69],[6,74],[6,82],[6,91],[6,95],[6,102],[6,111],[6,119],[6,125],[6,132],[6,138],[6,143],[6,147],[6,152],[6,158],[7,1],[7,12],[7,23],[7,31],[7,38],[7,44],[7,52],[7,58],[7,68],[7,74],[7,82],[7,88],[7,96],[7,105],[7,121],[7,131],[7,138],[7,144],[7,150],[7,156],[7,160],[7,164],[7,171],[7,179],[7,188],[7,196],[8,1],[8,9],[8,17],[8,26],[8,34],[8,41],[8,46],[8,53],[8,62],[8,70],[9,1],[9,7],[9,14],[9,21],[9,27],[9,32],[9,37],[9,41],[9,48],[9,55],[9,62],[9,69],[9,73],[9,80],[9,87],[9,94],[9,100],[9,107],[9,112],[9,118],[9,123],[10,1],[10,7],[10,15],[10,21],[10,26],[10,34],[10,43],[10,54],[10,62],[10,71],[10,79],[10,89],[10,98],[10,107],[11,6],[11,13],[11,20],[11,29],[11,38],[11,46],[11,54],[11,63],[11,72],[11,82],[11,89],[11,98],[11,109],[11,118],[12,5],[12,15],[12,23],[12,31],[12,38],[12,44],[12,53],[12,64],[12,70],[12,79],[12,87],[12,96],[12,104],[13,1],[13,6],[13,14],[13,19],[13,29],[13,35],[13,43],[14,6],[14,11],[14,19],[14,25],[14,34],[14,43],[15,1],[15,16],[15,32],[15,52],[15,71],[15,91],[16,7],[16,15],[16,27],[16,35],[16,43],[16,55],[16,65],[16,73],[16,80],[16,88],[16,94],[16,103],[16,111],[16,119],[17,1],[17,8],[17,18],[17,28],[17,39],[17,50],[17,59],[17,67],[17,76],[17,87],[17,97],[17,105],[18,5],[18,16],[18,21],[18,28],[18,35],[18,46],[18,54],[18,62],[18,75],[18,84],[18,98],[19,1],[19,12],[19,26],[19,39],[19,52],[19,65],[19,77],[19,96],[20,13],[20,38],[20,52],[20,65],[20,77],[20,88],[20,99],[20,114],[20,126],[21,1],[21,11],[21,25],[21,36],[21,45],[21,58],[21,73],[21,82],[21,91],[21,102],[22,1],[22,6],[22,16],[22,24],[22,31],[22,39],[22,47],[22,56],[22,65],[22,73],[23,1],[23,18],[23,28],[23,43],[23,60],[23,75],[23,90],[23,105],[24,1],[24,11],[24,21],[24,28],[24,32],[24,37],[24,44],[24,54],[24,59],[24,62],[25,3],[25,12],[25,21],[25,33],[25,44],[25,56],[25,68],[26,1],[26,20],[26,40],[26,61],[26,84],[26,112],[26,137],[26,160],[26,184],[26,207],[27,1],[27,14],[27,23],[27,36],[27,45],[27,56],[27,64],[27,77],[27,89],[28,6],[28,14],[28,22],[28,29],[28,36],[28,44],[28,51],[28,60],[28,71],[28,78],[28,85],[29,7],[29,15],[29,24],[29,31],[29,39],[29,46],[29,53],[29,64],[30,6],[30,16],[30,25],[30,33],[30,42],[30,51],[31,1],[31,12],[31,20],[31,29],[32,1],[32,12],[32,21],[33,1],[33,7],[33,16],[33,23],[33,31],[33,36],[33,44],[33,51],[33,55],[33,63],[34,1],[34,8],[34,15],[34,23],[34,32],[34,40],[34,49],[35,4],[35,12],[35,19],[35,31],[35,39],[35,45],[36,13],[36,28],[36,41],[36,55],[36,71],[37,1],[37,25],[37,52],[37,77],[37,103],[37,127],[37,154],[38,1],[38,17],[38,27],[38,43],[38,62],[38,84],[39,6],[39,11],[39,22],[39,32],[39,41],[39,48],[39,57],[39,68],[39,75],[40,8],[40,17],[40,26],[40,34],[40,41],[40,50],[40,59],[40,67],[40,78],[41,1],[41,12],[41,21],[41,30],[41,39],[41,47],[42,1],[42,11],[42,16],[42,23],[42,32],[42,45],[42,52],[43,11],[43,23],[43,34],[43,48],[43,61],[43,74],[44,1],[44,19],[44,40],[45,1],[45,14],[45,23],[45,33],[46,6],[46,15],[46,21],[46,29],[47,1],[47,12],[47,20],[47,30],[48,1],[48,10],[48,16],[48,24],[48,29],[49,5],[49,12],[50,1],[50,16],[50,36],[51,7],[51,31],[51,52],[52,15],[52,32],[53,1],[53,27],[53,45],[54,7],[54,28],[54,50],[55,17],[55,41],[55,68],[56,17],[56,51],[56,77],[57,4],[57,12],[57,19],[57,25],[58,1],[58,7],[58,12],[58,22],[59,4],[59,10],[59,17],[60,1],[60,6],[60,12],[61,6],[62,1],[62,9],[63,5],[64,1],[64,10],[65,1],[65,6],[66,1],[66,8],[67,1],[67,13],[67,27],[68,16],[68,43],[69,9],[69,35],[70,11],[70,40],[71,11],[72,1],[72,14],[73,1],[73,20],[74,18],[74,48],[75,20],[76,6],[76,26],[77,20],[78,1],[78,31],[79,16],[80,1],[81,1],[82,1],[83,7],[83,35],[85,1],[86,1],[87,16],[89,1],[89,24],[91,1],[92,15],[95,1],[97,1],[98,8],[100,10],[103,1],[106,1],[109,1],[112,1]];
function pageOf(s, a) { let lo = 0, hi = 603; while (lo < hi) { const m = (lo + hi + 1) >> 1, [ps, pa] = PAGES[m]; if (ps < s || (ps === s && pa <= a)) lo = m; else hi = m - 1; } return lo + 1; }
function pageStartAt(s, a) { const p = pageOf(s, a); return PAGES[p - 1][0] === s && PAGES[p - 1][1] === a ? p : 0; }
function pageEnd(p) { if (p >= 604) return [114, 6]; const [s, a] = PAGES[p]; return a > 1 ? [s, a - 1] : [s - 1, SURAS[s - 2][2]]; }
function pageSegments(p) { const [s1, a1] = PAGES[p - 1], [s2, a2] = pageEnd(p), out = []; for (let s = s1; s <= s2; s++) out.push([s, s === s1 ? a1 : 1, s === s2 ? a2 : SURAS[s - 1][2]]); return out; }
const HIZB = [[1,1],[2,75],[2,142],[2,203],[2,253],[3,15],[3,93],[3,171],[4,24],[4,88],[4,148],[5,27],[5,82],[6,36],[6,111],[7,1],[7,88],[7,171],[8,41],[9,34],[9,93],[10,26],[11,6],[11,84],[12,53],[13,19],[15,1],[16,51],[17,1],[17,99],[18,75],[20,1],[21,1],[22,1],[23,1],[24,21],[25,21],[26,111],[27,56],[28,51],[29,46],[31,22],[33,31],[34,24],[36,28],[37,145],[39,32],[40,41],[41,47],[43,24],[46,1],[48,18],[51,31],[55,1],[58,1],[62,1],[67,1],[72,1],[78,1],[87,1]];
function hizbOf(s, a) { let h = 1; for (let i = 0; i < 60; i++) { const [hs, ha] = HIZB[i]; if (s > hs || (s === hs && a >= ha)) h = i + 1; } return h; }
// Sahifa xatcho'plari
const pmarks = () => store.get("pageMarks", []);
const isPMarked = p => pmarks().some(x => x.p === p);
function togglePMark(p, btn) {
  let l = pmarks(); const on = l.some(x => x.p === p);
  if (on) l = l.filter(x => x.p !== p);
  else { const [s, a] = PAGES[p - 1]; l.unshift({ p, s, a, d: Date.now() }); }
  store.set("pageMarks", l);
  if (btn) { btn.classList.toggle("on", !on); btn.innerHTML = !on ? "🔖" : "🏷"; }
  toast(on ? `${p}-sahifa xatcho'pdan olindi` : `🔖 ${p}-sahifaga xatcho'p qo'yildi`);
}
const pmBtn = p => ({ icon: isPMarked(p) ? "🔖" : "🏷", on: isPMarked(p), fn: (e) => togglePMark(p, e && e.currentTarget) });
const dayPages = () => store.get("dayPages", {});
function markPageRead(p) {
  store.set("lastPage", p); markRead();
  const d = dayPages(), k = dayKey(); const arr = d[k] || [];
  if (!arr.includes(p)) { arr.push(p); d[k] = arr; const keys = Object.keys(d).sort(); while (keys.length > 60) delete d[keys.shift()]; store.set("dayPages", d); }
  return arr.length;
}
const todayPages = () => (dayPages()[dayKey()] || []).length;
// O'qish ketma-ketligi (har kuni Qur'on o'qilgan kunlar)
const readDays = () => store.get("readDays", []);
function readStreak() {
  const set = new Set(readDays()); let n = 0; const d = new Date();
  if (!set.has(dayKey(d))) d.setDate(d.getDate() - 1);
  while (set.has(dayKey(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
function markRead() {
  const k = dayKey(), arr = readDays();
  if (arr.includes(k)) return;
  arr.push(k); while (arr.length > 400) arr.shift(); store.set("readDays", arr);
  const n = readStreak();
  if (n >= 2) setTimeout(() => toast(n === 7 || n === 30 || n === 40 || n === 100 || n === 365 ? `🎉 ${n} kun ketma-ket! Alloh qabul qilsin, davom eting!` : `🔥 ${n} kun ketma-ket Qur'on o'qiyapsiz. Barakalla!`), 900);
  syncNative();
}
// Bugun Qur'on bilan o'tkazilgan vaqt (o'qish oynalarida, faol bo'lgan paytda)
const readTime = () => store.get("readTime", {});
const todaySec = () => readTime()[dayKey()] || 0;
function fmtMin(sec) { const m = Math.floor(sec / 60); return m < 60 ? m + " daqiqa" : Math.floor(m / 60) + " soat " + (m % 60) + " daqiqa"; }
const RT = { last: Date.now() };
["touchstart", "scroll", "click", "keydown", "wheel"].forEach(ev => document.addEventListener(ev, () => { RT.last = Date.now(); }, { passive: true, capture: true }));
setInterval(() => {
  if (document.visibilityState && document.visibilityState !== "visible") return;
  const top = stack[stack.length - 1]; if (!top || (top.fn !== vSura && top.fn !== vPage && top.fn !== vMushaf)) return;
  if (!(Date.now() - RT.last < 120000 || (AS.on && !AS.paused) || player.playing)) return;
  const d = readTime(), k = dayKey(), before = d[k] || 0; d[k] = before + 10;
  const keys = Object.keys(d).sort(); while (keys.length > 120) delete d[keys.shift()];
  store.set("readTime", d);
  const m0 = Math.floor(before / 60), m1 = Math.floor(d[k] / 60);
  if (m1 !== m0 && [10, 20, 30, 45, 60, 90, 120].includes(m1)) toast(`⏱ Bugun ${m1} daqiqa Qur'on bilan bo'ldingiz. Barakalla!`);
  const el = $("#rtNow"); if (el) el.textContent = fmtMin(d[k]);
  if (m1 !== m0) syncNative();
}, 10000);
function statsSheet() {
  const rt = readTime(), dp = dayPages(), days = [];
  for (let i = 6; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); days.push(d); }
  const wd = ["Ya", "Du", "Se", "Ch", "Pa", "Ju", "Sh"];
  const mx = Math.max(60, ...days.map(d => rt[dayKey(d)] || 0));
  const tot = days.reduce((t, d) => t + (rt[dayKey(d)] || 0), 0), totP = days.reduce((t, d) => t + ((dp[dayKey(d)] || []).length), 0);
  openSheet(`<h3>📊 So'nggi 7 kun</h3>
    <div class="st-sum"><div><b>${fmtMin(tot)}</b><small>jami vaqt</small></div><div><b>${totP}</b><small>sahifa</small></div><div><b>${readStreak()}</b><small>kun ketma-ket</small></div></div>
    <div class="st-bars">${days.map(d => { const v = rt[dayKey(d)] || 0, pg = (dp[dayKey(d)] || []).length; return `<div class="st-col"><small>${Math.round(v / 60)}′</small><i style="height:${Math.max(3, Math.round(v / mx * 110))}px"></i><span>${wd[d.getDay()]}</span><small>${pg} s.</small></div>`; }).join("")}</div>
    <div class="hint">Vaqt Qur'on o'qish oynasida faol bo'lgan paytingiz (aylantirish, tinglash, avto o'qish) hisoblanadi.</div>`);
}
function streakHtml() {
  const n = readStreak(), t = readDays().includes(dayKey());
  return `<div class="streak" id="streakCard"><span class="fire">${n ? "🔥" : "🌱"}</span><div><b>${n ? n + " kun ketma-ket" : "Bugundan boshlang"}</b><small>${t ? "Bugun o'qildi ✓" : "Bugun hali o'qilmadi"} · ${todayPages()}/${S.pageGoal || 10} sahifa</small><small>⏱ Bugun: <span id="rtNow">${fmtMin(todaySec())}</span></small></div><span class="st-go">📊</span></div>`;
}
const curCache = {};
function curFor(s) {
  if (!curCache[s]) curCache[s] = { s, verses: localVerses(s), tr: {}, hasUz: true, lang: "en", apiLang: "english", trErr: false };
  return curCache[s];
}
function vPage(p, fs, fa) {
  if (S.theme === "qmushaf") { stack[stack.length - 1] = { fn: vMushaf, args: [p, fs, fa] }; vMushaf(p, fs, fa); return; }
  if (S.theme === "qoida") { p = Math.max(1, Math.min(604, p | 0)); const qs = fs || PAGES[p - 1][0], qa = fa || PAGES[p - 1][1]; stack[stack.length - 1] = { fn: vQoida, args: [qs, qa] }; vQoida(qs, qa); return; }
  p = Math.max(1, Math.min(604, p | 0));
  const segs = pageSegments(p), [s1, a1] = PAGES[p - 1];
  const done = markPageRead(p), goal = S.pageGoal || 10;
  setTitle(`${p}-sahifa`, true, { icon: "Aa", fn: () => readerSettings(s1) },
    { icon: "ع", on: S.arOnly, fn: () => { S.arOnly = !S.arOnly; save(); toast(S.arOnly ? "Faqat arabcha matn" : "O'rganish ko'rinishi"); render(0); } }, pmBtn(p));
  view.innerHTML = `<div class="pg-top"><span class="pg-info">${esc(segs.map(x => SURAS[x[0] - 1][0]).join(" · "))} · ${juzOf(s1, a1)}-pora · ${hizbOf(s1, a1)}-hizb · ${p}-sahifa</span><button class="pg-goal ${done >= goal ? "ok" : ""}" id="pgGoalBtn">Bugun: ${done}/${goal} · ⏱ <span id="rtNow">${fmtMin(todaySec())}</span></button></div>
    <div id="pgBody"><div class="loading"><div class="spinner"></div></div></div>
    <div class="pg-nav"><button class="btn out" id="pgPrev" ${p <= 1 ? "disabled" : ""}>← ${p > 1 ? p - 1 : ""}</button><button class="pg-num" id="pgJump"># ${p} / 604</button><button class="btn out pg-play" id="pgPlay">▶</button><button class="btn out pg-play" id="pgAuto">⇣</button><button class="btn" id="pgNext" ${p >= 604 ? "disabled" : ""}>${p < 604 ? p + 1 : ""} →</button></div>`;
  const go = (d) => { const np = p + d; if (np < 1 || np > 604) return; stack[stack.length - 1].args = [np]; render(0); };
  $("#pgPrev").onclick = () => go(-1); $("#pgNext").onclick = () => go(1);
  $("#pgJump").onclick = () => navSheet("page"); $("#pgGoalBtn").onclick = pageJump;
  $("#pgAuto").onclick = () => { if (AS.on) asStop(); else asStart(); };
  $("#pgPlay").onclick = () => { if (player.s && player.playing) { stopPlayer(); return; } startPlayer(s1, a1); toast(`${SURAS[s1 - 1][0]}, ${a1}-oyatdan tinglanmoqda`); };
  const alive = () => stack.length && stack[stack.length - 1].fn === vPage && stack[stack.length - 1].args[0] === p;
  Promise.all(segs.map(x => getEnc(S.tr_key, x[0]).then(t => { curFor(x[0]).tr = t; }).catch(() => {}))).then(() => {
    if (!alive()) return;
    const body = $("#pgBody"); if (!body) return;
    body.innerHTML = segs.map(([s, a, b]) => {
      cur = curFor(s);
      let h = "";
      if (a === 1) h += `<div class="pg-sura">سُورَةُ ${SURAS[s - 1][1]}<small>${s}. ${esc(SURAS[s - 1][0])}</small></div>` + (s !== 1 && s !== 9 ? `<div class="bism">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>` : "");
      const vs = cur.verses.filter(v => v.verse_number >= a && v.verse_number <= b);
      if (S.arOnly) h += `<div class="mushaf pg-mushaf">` + vs.map(v => { const aw = ayahWords(s, v, false); return `<span class="ma ${aw.fallbackFont ? "ar-amiri" : ""}" data-n="${v.verse_number}">${aw.html}</span>`; }).join(" ") + `</div>`;
      else h += vs.map(v => ayahHtml0(s, v)).join("");
      return `<div class="pg-seg" data-s="${s}">${h}</div>`;
    }).join("");
    $$(".pg-seg", body).forEach(el => { const s = +el.dataset.s; el.addEventListener("click", () => { cur = curFor(s); }, true); bindReader(el, s); });
    if (fs && fa) { const el = $(`.pg-seg[data-s="${fs}"] [data-n="${fa}"]`, body); if (el && !(fs === s1 && fa === a1)) { view.scrollTop = el.offsetTop - 8; el.classList.add("flash"); setTimeout(() => el.classList.remove("flash"), 1800); } }
    if (player.s && player.a) markPlaying(player.a);
  });
  // Barmoq bilan varaqlash: o'ngga surish — keyingi sahifa (mushafdagidek), chapga — oldingi
  let x0 = null, y0 = 0;
  view.ontouchstart = e => { if (e.touches.length === 1) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; } };
  view.ontouchend = e => { if (x0 === null) return; const t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0; x0 = null;
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.5) go(dx > 0 ? 1 : -1); };
}
function pageJump() {
  const lp = store.get("lastPage", 1);
  openSheet(`<h3>Sahifaga o'tish</h3><input class="search" id="pjN" type="number" inputmode="numeric" min="1" max="604" placeholder="1 – 604" value="${lp}">
    <div class="playall"><button class="btn" id="pjGo">O'tish</button></div>
    <div class="set toggle" style="margin-top:12px"><label>Sahifalab o'qish (o'chirilsa — sura uzluksiz ko'rsatiladi)</label><div class="sw ${S.pageMode !== false ? "on" : ""}" id="pmSw"></div></div>
    <div class="set" style="margin-top:4px"><label>Kunlik maqsad (sahifa)</label><div class="seg" id="pgGoal">${[2, 5, 10, 20, 30].map(n => `<button data-v="${n}" class="${(S.pageGoal || 10) === n ? "on" : ""}">${n}</button>`).join("")}</div></div>`, (b) => {
    const go = () => { const n = +$("#pjN", b).value; if (n >= 1 && n <= 604) { closeSheet(); openPage(n); } else toast("1 dan 604 gacha raqam kiriting"); };
    $("#pjGo", b).onclick = go; $("#pjN", b).onkeydown = e => { if (e.key === "Enter") go(); };
    $("#pmSw", b).onclick = () => { S.pageMode = S.pageMode === false; save(); $("#pmSw", b).classList.toggle("on", S.pageMode); toast(S.pageMode ? "Sahifalab o'qish yoqildi" : "Sura uzluksiz ko'rsatiladi");
      const top = stack[stack.length - 1]; if (!S.pageMode && top.fn === vPage) { const [ps, pa] = PAGES[top.args[0] - 1]; closeSheet(); stack[stack.length - 1] = { fn: vSura, args: [ps, pa] }; render(0); } };
    $$("#pgGoal button", b).forEach(x => x.onclick = () => { S.pageGoal = +x.dataset.v; save(); $$("#pgGoal button", b).forEach(y => y.classList.toggle("on", y === x)); });
  });
}
function openPage(p) {
  if (tab !== "quran") { tab = "quran"; $$("#tabs button").forEach(b => b.classList.toggle("on", b.dataset.tab === "quran")); stack = [{ fn: vHome, args: [] }]; }
  const top = stack[stack.length - 1];
  if (top.fn === vPage || top.fn === vMushaf) { top.args = [p]; render(0); } else push(vPage, [p]);
}

// ---------- Mushaf rejimi: faqat Qur'on, uzluksiz sahifalar, tepada pora/sahifa/sura ----------
let M = null;
function mushafPageHtml(q) {
  return `<div class="mp-page" data-p="${q}">` + pageSegments(q).map(([s, a, b]) => {
    const c = curFor(s); let h = "";
    if (a === 1) h += `<div class="mp-sura"><span>سُورَةُ ${SURAS[s - 1][1]}</span><small>${s}. ${esc(SURAS[s - 1][0])} · ${SURAS[s - 1][2]} oyat</small></div>` + (s !== 1 && s !== 9 ? `<div class="bism mp-bism">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>` : "");
    h += `<div class="mushaf mp-text">` + c.verses.filter(v => v.verse_number >= a && v.verse_number <= b).map(v => {
      const aw = ayahWords(s, v, false);
      return `<span class="ma ${aw.fallbackFont ? "ar-amiri" : ""}" data-n="${v.verse_number}">${aw.html.replace(/﴿([^﴾]+)﴾/, '<i class="cn">$1</i>')}</span>`;
    }).join(" ") + `</div>`;
    return `<div class="pg-seg" data-s="${s}">${h}</div>`;
  }).join("") + `<div class="mp-pno">${q}</div></div>`;
}
function mushafBind(root) {
  $$(".pg-seg", root).forEach(el => { if (el.dataset.b) return; el.dataset.b = 1; const s = +el.dataset.s; el.addEventListener("click", () => { cur = curFor(s); }, true); bindReader(el, s); });
}
function mushafAdd(q, atTop) {
  const box = $("#mpages"); if (!box || q < 1 || q > 604) return;
  if (atTop) { const h0 = view.scrollHeight, t0 = view.scrollTop; box.insertAdjacentHTML("afterbegin", mushafPageHtml(q)); view.scrollTop = t0 + (view.scrollHeight - h0); M.from = q; if (AS.on) AS.pos = view.scrollTop; }
  else { box.insertAdjacentHTML("beforeend", mushafPageHtml(q)); M.to = q; }
  mushafBind(box);
  const pages = $$(".mp-page", box);
  if (pages.length > 14) {
    if (atTop) { pages[pages.length - 1].remove(); M.to--; }
    else { const h0 = view.scrollHeight, t0 = view.scrollTop; pages[0].remove(); view.scrollTop = t0 - (h0 - view.scrollHeight); M.from++; if (AS.on) AS.pos = view.scrollTop; }
  }
}
function mushafNote(t) {
  const n = $("#mnote"); if (!n) return;
  n.textContent = t; n.classList.add("on"); clearTimeout(M.nt); M.nt = setTimeout(() => n.classList.remove("on"), 2600);
}
function mushafUpdate(first) {
  if (!M || !$("#mpages")) return;
  const vr = view.getBoundingClientRect(), bar = $("#mbar"), y = (bar ? bar.getBoundingClientRect().bottom : vr.top) + 14;
  let pEl = null, s = 0, a = 0;
  for (const pg of $$(".mp-page", view)) { const r = pg.getBoundingClientRect(); if (r.bottom > y) { pEl = pg; break; } }
  if (!pEl) return;
  for (const ma of $$(".ma", pEl)) { const r = ma.getBoundingClientRect(); if (r.bottom > y) { s = +ma.closest(".pg-seg").dataset.s; a = +ma.dataset.n; break; } }
  if (!s) { [s, a] = PAGES[+pEl.dataset.p - 1]; }
  const p = +pEl.dataset.p, j = juzOf(s, a);
  if (!first && M.j) {
    if (j !== M.j) mushafNote(`۞ ${j}-pora (juz) boshlandi`);
    else if (s !== M.s) mushafNote(`📖 ${s}. ${SURAS[s - 1][0]} surasi`);
  }
  if (p !== M.p) markPageRead(p);
  M.p = p; M.s = s; M.a = a; M.j = j;
  const tp = stack[stack.length - 1]; if (tp && tp.fn === vMushaf) tp.args = [p, s, a];
  store.set("last", { s, a });
  const t3 = $("#topAction3"); if (t3) { const on = isPMarked(p); t3.innerHTML = on ? "🔖" : "🏷"; t3.classList.toggle("on", on); }
  $("#mbJuz").textContent = `${j}-pora`; $("#mbPage").textContent = p; $("#mbSura").textContent = `${s}. ${SURAS[s - 1][0]}`;
}
function vMushaf(p, fs, fa) {
  p = Math.max(1, Math.min(604, p | 0));
  setTitle("Mushaf", true, { icon: "Aa", fn: () => readerSettings(M ? M.s : PAGES[p - 1][0]) }, null, { icon: "🏷", fn: (e) => togglePMark(M && M.p ? M.p : p, e && e.currentTarget) });
  M = { from: p, to: p - 1, p: 0, s: 0, a: 0, j: 0 };
  view.innerHTML = `<div id="mbar" class="mbar"><button id="mbPlay" title="Tinglash">▶</button><button id="mbJuz" class="pill"></button><button id="mbPage" class="pill pno"></button><button id="mbSura" class="pill"></button><button id="mbAuto" title="Avto o'qish">⇣</button><div id="mnote" class="mnote"></div></div><div id="mpages"></div>`;
  mushafAdd(p); mushafAdd(p + 1);
  let tgt = $(`.mp-page[data-p="${p}"]`);
  if (fs && fa) { const el = $(`.mp-page .pg-seg[data-s="${fs}"] [data-n="${fa}"]`); if (el) { tgt = el; if (!(PAGES[p - 1][0] === fs && PAGES[p - 1][1] === fa)) { el.classList.add("flash2"); setTimeout(() => el.classList.remove("flash2"), 3000); } } }
  const bar = $("#mbar");
  setTimeout(() => {
    if (p > 1) mushafAdd(p - 1, true);
    const el = tgt && document.contains(tgt) ? tgt : $(`.mp-page[data-p="${p}"]`);
    if (el) view.scrollTop = el.getBoundingClientRect().top - view.getBoundingClientRect().top + view.scrollTop - (bar ? bar.offsetHeight : 0) - 6;
    mushafUpdate(true);
  }, 0);
  let tick = 0;
  view.onscroll = () => {
    if (tick) return; tick = requestAnimationFrame(() => {
      tick = 0; if (!M || !$("#mpages")) return;
      if (view.scrollTop + view.clientHeight > view.scrollHeight - 2200 && M.to < 604) mushafAdd(M.to + 1);
      if (view.scrollTop < 1400 && M.from > 1) mushafAdd(M.from - 1, true);
      mushafUpdate(false);
    });
  };
  $("#mbJuz").onclick = () => openSheet(`<h3>Porani tanlang</h3><div class="pg-grid">${Array.from({ length: 30 }, (_, i) => `<button class="pg-b ${i + 1 === M.j ? "on" : ""}" data-j="${i + 1}">${i + 1}</button>`).join("")}</div>`, b => $$("[data-j]", b).forEach(x => x.onclick = () => { closeSheet(); const [s, a] = JUZ[+x.dataset.j - 1]; mushafGo(s, a); }));
  $("#mbSura").onclick = () => openSheet(`<h3>Surani tanlang</h3><div class="mp-slist">${SURAS.map((x, i) => `<button data-s="${i + 1}" class="${i + 1 === M.s ? "on" : ""}"><b>${i + 1}</b> ${esc(x[0])}<span>${x[1]}</span></button>`).join("")}</div>`, b => { $$("[data-s]", b).forEach(x => x.onclick = () => { closeSheet(); mushafGo(+x.dataset.s, 1); }); const on = $(".on", b); if (on) on.scrollIntoView({ block: "center" }); });
  $("#mbPage").onclick = pageJump;
  $("#mbPlay").onclick = () => { if (player.s && player.playing) { stopPlayer(); return; } startPlayer(M.s, M.a); toast(`${SURAS[M.s - 1][0]}, ${M.a}-oyatdan tinglanmoqda`); };
  $("#mbAuto").onclick = () => { if (AS.on) asStop(); else asStart(); };
}
function mushafGo(s, a) { const tp = stack[stack.length - 1]; tp.args = [pageOf(s, a), s, a]; render(0); }

// ---------- Avto-aylantirish (o'qiyotganda sekin pastga tushish) ----------
const AS_SPEEDS = [6, 9, 13, 18, 24, 31, 40, 52, 66, 85]; // px/soniya
const AS = { on: false, paused: false, raf: 0, last: 0, pos: 0, hold: 0, wake: null };
function asBar() {
  let b = document.getElementById("asbar");
  if (!b) {
    b = document.createElement("div"); b.id = "asbar"; b.className = "hidden";
    b.innerHTML = `<button class="iconbtn" id="asPP">⏸</button><span class="aslbl">Avto o'qish</span>
      <button class="iconbtn" id="asMinus">−</button><span id="asSpd" class="asspd"></span><button class="iconbtn" id="asPlus">+</button>
      <button class="iconbtn" id="asX">✕</button>`;
    const pl = document.getElementById("player"); pl.parentNode.insertBefore(b, pl);
    b.querySelector("#asPP").onclick = () => { AS.paused = !AS.paused; AS.last = 0; asUpd(); };
    b.querySelector("#asMinus").onclick = () => { S.scrollSpeed = Math.max(1, (S.scrollSpeed || 3) - 1); save(); asUpd(); };
    b.querySelector("#asPlus").onclick = () => { S.scrollSpeed = Math.min(10, (S.scrollSpeed || 3) + 1); save(); asUpd(); };
    b.querySelector("#asX").onclick = asStop;
    const hold = () => { AS.hold = Date.now() + 2500; };
    view.addEventListener("touchstart", hold, { passive: true });
    view.addEventListener("wheel", hold, { passive: true });
    view.addEventListener("mousedown", hold);
  }
  return b;
}
function asUpd() {
  const b = asBar(); b.classList.toggle("hidden", !AS.on);
  b.querySelector("#asPP").textContent = AS.paused ? "▶" : "⏸";
  b.querySelector("#asSpd").textContent = "Tezlik " + (S.scrollSpeed || 3);
}
function asWake(on) {
  if (NATIVE) { Native.keepScreenOn(on || player.playing); return; }
  try {
    if (on && navigator.wakeLock && !AS.wake) navigator.wakeLock.request("screen").then(l => { AS.wake = l; }).catch(() => {});
    if (!on && AS.wake) { AS.wake.release().catch(() => {}); AS.wake = null; }
  } catch (e) {}
}
function asStart() {
  if (!S.scrollSpeed) S.scrollSpeed = 3;
  AS.on = true; AS.paused = false; AS.last = 0; AS.pos = view.scrollTop; AS.hold = 0;
  asUpd(); asWake(true);
  cancelAnimationFrame(AS.raf); AS.raf = requestAnimationFrame(asTick);
  toast("Avto o'qish: ekranga tegsangiz bir oz to'xtaydi. Tezlikni − / + bilan o'zgartiring.");
}
function asStop() { AS.on = false; cancelAnimationFrame(AS.raf); asUpd(); asWake(false); }
function asTick(t) {
  if (!AS.on) return;
  AS.raf = requestAnimationFrame(asTick);
  if (!$("#sheet").classList.contains("hidden")) { AS.sheet = true; AS.last = 0; AS.pos = view.scrollTop; return; }
  if (AS.sheet) { AS.sheet = false; AS.hold = Date.now() + 2500; }
  if (AS.paused || Date.now() < AS.hold) { AS.last = 0; AS.pos = view.scrollTop; return; }
  if (!AS.last) { AS.last = t; AS.pos = view.scrollTop; return; }
  const dt = Math.min(0.1, (t - AS.last) / 1000); AS.last = t;
  if (Math.abs(view.scrollTop - Math.round(AS.pos)) > 2) AS.pos = view.scrollTop;
  AS.pos += AS_SPEEDS[(S.scrollSpeed || 3) - 1] * dt;
  view.scrollTop = Math.round(AS.pos);
  if (view.scrollTop + view.clientHeight >= view.scrollHeight - 2) {
    const tp = stack[stack.length - 1], pn = $("#pgNext");
    if (tp && tp.fn === vPage && pn && !pn.disabled) { AS.paused = true; setTimeout(() => { if (!AS.on) return; tp.args = [tp.args[0] + 1]; render(0); AS.paused = false; AS.last = 0; AS.pos = 0; asUpd(); }, 1500); return; }
    const nx = $("#nextSura");
    if (nx) { AS.paused = true; asUpd(); toast("Sura tugadi. «Keyingi sura» tugmasini bosing yoki ▶ bilan davom eting."); }
    else { asStop(); }
  }
}

// ---------- To'liq ekran (faqat arabcha o'qiganda tepa/pastdagi panellar yashirinadi) ----------
const IMM = { t: 0, on: false, armed: false, bound: false };
function immSet(on) {
  if (IMM.on === on) return;
  IMM.on = on; document.body.classList.toggle("imm", on);
  if (NATIVE && Native.setImmersive) try { Native.setImmersive(on); } catch (e) {}
}
function immArm() { clearTimeout(IMM.t); if (IMM.armed) IMM.t = setTimeout(() => { if (IMM.armed && $("#sheet").classList.contains("hidden")) immSet(true); }, 3000); }
function immUpdate() {
  const top = stack[stack.length - 1];
  IMM.armed = !!(top && (((top.fn === vSura || top.fn === vPage) && S.arOnly) || top.fn === vMushaf) && S.immersive !== false);
  if (!IMM.bound) {
    IMM.bound = true;
    view.addEventListener("click", e => { if (IMM.on) { immSet(false); if (!e.target.closest("#mbar, .pg-nav")) { e.stopPropagation(); e.preventDefault(); } } immArm(); }, true);
    view.addEventListener("scroll", () => { if (!IMM.on) immArm(); }, { passive: true });
  }
  if (!IMM.armed) { clearTimeout(IMM.t); immSet(false); } else immArm();
}

// ---------- Yangi versiya: foydalanuvchidan so'rab yangilash ----------
const UPD_BASE = "https://azizrixsiyev.github.io/quron/";
function getVersionInfo() {
  const u = (NATIVE ? UPD_BASE : "") + "version.json?t=" + Date.now();
  return (NATIVE ? nget(u, false) : fetch(u, { cache: "no-store" }).then(r => { if (!r.ok) throw 0; return r.text(); })).then(t => JSON.parse(t));
}
function updatePrompt(info, apply, canAuto) {
  const notes = (info && info.notes || []).map(x => `<li>${esc(x)}</li>`).join("");
  openSheet(`<h3>🆕 Yangi versiya chiqdi${info && info.name ? ": v" + esc(info.name) : ""}</h3>
    ${notes ? `<div class="hint" style="margin:0 0 6px">Nimalar yangi:</div><ul class="upd-notes">${notes}</ul>` : `<div class="hint">Ilovaning yangilangan versiyasi tayyor.</div>`}
    ${canAuto ? `<label class="upd-auto"><input type="checkbox" id="updAuto" ${S.autoUpdate ? "checked" : ""}> Keyingi safar so'ramasdan avtomatik yangilansin</label>` : `<div class="hint">Yangi APK yuklab olinadi, so'ng uni ochib o'rnatasiz. Lug'at, xatcho'plar va sozlamalaringiz saqlanib qoladi.</div>`}
    <div class="playall" style="margin-top:14px"><button class="btn" id="updYes">${canAuto ? "Yangilash" : "⬇ Yuklab olish"}</button><button class="btn out" id="updNo">Keyinroq</button></div>`, b => {
    const keepAuto = () => { const c = $("#updAuto", b); if (c) { S.autoUpdate = c.checked; save(); } };
    $("#updYes", b).onclick = () => { keepAuto(); closeSheet(); toast("Yangilanmoqda..."); apply(); };
    $("#updNo", b).onclick = () => { keepAuto(); closeSheet(); store.set("updSkip", { v: info && (info.apk || info.name), t: Date.now() }); };
  });
}
function webUpdateReady() {
  if (NATIVE || !window.__swNew) return;
  if (S.autoUpdate) { window.__swApply(); return; }
  const sk = store.get("updSkip", null);
  getVersionInfo().catch(() => ({})).then(info => {
    if (sk && sk.v && info.name === sk.v && Date.now() - sk.t < 6 * 3600 * 1000) return;
    updatePrompt(info, () => window.__swApply(), true);
  });
}
window.onSwUpdate = () => setTimeout(webUpdateReady, 1500);
function nativeUpdateCheck(manual) {
  if (!NATIVE || !Native.appVersion) return;
  const last = store.get("updChecked", 0);
  if (!manual && Date.now() - last < 12 * 3600 * 1000) return;
  store.set("updChecked", Date.now());
  getVersionInfo().then(info => {
    const mine = Native.appVersion();
    if (!info.apk || info.apk <= mine) { if (manual) toast("Sizda eng so'nggi versiya ✓"); return; }
    const sk = store.get("updSkip", null);
    if (!manual && sk && sk.v === info.apk && Date.now() - sk.t < 3 * 24 * 3600 * 1000) return;
    updatePrompt(info, () => Native.openUrl(UPD_BASE + (info.apkUrl || "quron.apk")), false);
  }).catch(() => { if (manual) toast("Tekshirib bo'lmadi — internetni tekshiring"); });
}
setTimeout(() => { if (NATIVE) nativeUpdateCheck(false); else if (window.__swNew) webUpdateReady(); }, 4000);

// ---------- Bosh sahifa (suralar ro'yxati) ----------
let listFilter = "all", listQuery = "";
function vHome() {
  setTitle("Qur'on O'rgan · so'zma-so'z", false, { icon: "🔍", fn: () => push(vSearch) });
  const last = store.get("last", null);
  let h = "";
  if (!NATIVE && !FRAMED && IS_IOS && !navigator.standalone && !store.get("iosTipX", false))
    h += `<div id="iosTip"><button onclick="try{localStorage.setItem('iosTipX','true')}catch(e){};this.parentNode.remove()">×</button>📲 <b>Ilova kabi o'rnating:</b> Safari pastidagi <b>Ulashish ⬆︎</b> tugmasini bosing → <b>«Добавить на экран Домой» / «Add to Home Screen»</b>. Shunda ikonka paydo bo'ladi va to'liq ekranda ochiladi.</div>`;
  if (last && SURAS[last.s - 1]) {
    h += `<div class="hero"><h3>Oxirgi o'qilgan joy</h3><div class="big">${esc(SURAS[last.s - 1][0])} · ${last.a}-oyat</div>
      <button class="btn light" id="contBtn">Davom ettirish →</button></div>`;
  } else {
    h += `<div class="hero"><h3>Assalomu alaykum!</h3><div class="big">Qur'onni o'qishni va tushunishni o'rganing</div>
      <button class="btn light" id="startBtn">Alifbodan boshlash →</button></div>`;
  }
  h += streakHtml();
  h += `<div class="pad" style="padding-bottom:4px"><input class="search" id="q" placeholder="Sura nomi yoki raqami..." value="${esc(listQuery)}"></div>
    <div class="chips"><button class="chip ${listFilter === "all" ? "on" : ""}" data-f="all">Barcha suralar</button>
    <button class="chip ${listFilter === "juz" ? "on" : ""}" data-f="juz">30 pora (juz)</button>
    <button class="chip ${listFilter === "page" ? "on" : ""}" data-f="page">604 sahifa</button>
    <button class="chip ${listFilter === "short" ? "on" : ""}" data-f="short">Yod olish uchun qisqa suralar</button></div>
    <div class="card" id="list"></div>`;
  view.innerHTML = h;
  const c = $("#contBtn"); if (c) c.onclick = () => (S.pageMode !== false && store.get("lastPage", 0)) ? openPage(store.get("lastPage", 1)) : openSura(last.s, last.a);
  const lp = store.get("lastPage", 0);
  if (lp) { const hero = $(".hero", view); if (hero) { const d = document.createElement("div"); d.className = "pg-hero";
    const pm0 = pmarks()[0];
    d.innerHTML = (pm0 ? `<button class="btn light" id="contMark">🔖 ${pm0.p}-sahifa</button>` : "") + `<button class="btn light" id="contPage">📄 ${Math.min(604, lp + 1)}-sahifadan davom</button><span>Bugun: ${todayPages()}/${S.pageGoal || 10} sahifa</span>`;
    hero.appendChild(d); $("#contPage").onclick = () => openPage(Math.min(604, lp + 1)); const cm = $("#contMark"); if (cm) cm.onclick = () => openPage(pm0.p); } }
  const sc = $("#streakCard"); if (sc) sc.onclick = statsSheet;
  const st = $("#startBtn"); if (st) st.onclick = () => { goTab("learn"); push(vAlphabet); };
  $$(".chip[data-f]").forEach(b => b.onclick = () => { listFilter = b.dataset.f; render(view.scrollTop); });
  const q = $("#q");
  q.oninput = () => { listQuery = q.value; fillList(); };
  fillList();
}
function fillList() {
  const q = listQuery.trim().toLowerCase().replace(/[‘’'`ʻ\-\s]/g, "");
  if (listFilter === "page") {
    const n = parseInt(q, 10), lp = store.get("lastPage", 0);
    let h = "";
    for (let j = 1; j <= 30; j++) {
      const p1 = pageOf(JUZ[j - 1][0], JUZ[j - 1][1]), p2 = j < 30 ? pageOf(JUZ[j][0], JUZ[j][1]) - 1 : 604;
      const ps = []; for (let p = p1; p <= p2; p++) if (!n || String(p).startsWith(String(n))) ps.push(p);
      if (ps.length) h += `<div class="pg-jh">${j}-pora</div><div class="pg-grid">${ps.map(p => `<button class="pg-b ${p === lp ? "on" : ""}" data-p="${p}">${p}</button>`).join("")}</div>`;
    }
    $("#list").innerHTML = h || `<div class="empty">Hech narsa topilmadi</div>`;
    $$("#list .pg-b").forEach(b => b.onclick = () => openPage(+b.dataset.p));
    return;
  }
  if (listFilter === "juz") {
    let js = Array.from({ length: 30 }, (_, i) => i + 1);
    if (q) js = js.filter(j => String(j) === q.replace(/pora|juz/g, "") || juzSegments(j).some(x => SURAS[x[0] - 1][0].toLowerCase().replace(/[‘’'`ʻ\-\s]/g, "").includes(q)));
    $("#list").innerHTML = js.map(j => {
      const segs = juzSegments(j), [s1, a1] = JUZ[j - 1], [s2, a2] = juzEnd(j);
      return `<div class="row" data-j="${j}"><div class="num">${j}</div><div class="rmain"><div class="rtitle">${j}-pora</div>
        <div class="rsub">${esc(SURAS[s1 - 1][0])} ${a1} — ${esc(SURAS[s2 - 1][0])} ${a2}</div></div><div class="rar">جزء ${AR_NUM(j)}</div></div>`;
    }).join("") || `<div class="empty">Hech narsa topilmadi</div>`;
    $$("#list .row").forEach(r => r.onclick = () => push(vJuz, [+r.dataset.j]));
    return;
  }
  let ids = listFilter === "short" ? SHORT_SURAS.slice() : SURAS.map((_, i) => i + 1);
  if (q) ids = ids.filter(i => String(i) === q || SURAS[i - 1][0].toLowerCase().replace(/[‘’'`ʻ\-\s]/g, "").includes(q) || SURAS[i - 1][1].includes(listQuery.trim()));
  $("#list").innerHTML = ids.map(i => {
    const s = SURAS[i - 1];
    return `<div class="row" data-s="${i}"><div class="num">${i}</div><div class="rmain"><div class="rtitle">${esc(s[0])}</div>
      <div class="rsub">${s[3] === "M" ? "Makkiy" : "Madaniy"} · ${s[2]} oyat</div></div><div class="rar">${s[1]}</div></div>`;
  }).join("") || `<div class="empty">Hech narsa topilmadi</div>`;
  $$("#list .row").forEach(r => r.onclick = () => openSura(+r.dataset.s));
}

// ---------- Sura o'qish oynasi ----------
let cur = null; // {s, verses, tr, wbwSrc}
function openSura(s, a) { if (tab !== "quran") { tab = "quran"; $$("#tabs button").forEach(b => b.classList.toggle("on", b.dataset.tab === "quran")); stack = [{ fn: vHome, args: [] }]; } push(vSura, [s, a]); }

// Ilova ichidagi (oflayn) matn va so'zlar: Tanzil/QUL Usmoniy matn + Quran.com so'z ma'lumotlari
function localVerses(s) {
  const src = (window.QDATA || [])[s - 1]; if (!src) return null;
  return src.map((r, i) => {
    const ar = r[0].split("|"), tl = r[1].split("|"), en = r[2].split("|"), n = i + 1;
    const words = ar.map((w, j) => ({
      char_type_name: "word", text_uthmani: w, en: en[j] || "",
      transliteration: { text: tl[j] || "" }, translation: { text: en[j] || "", language_name: "english" },
      audio_url: `wbw/${pad3(s)}_${pad3(n)}_${pad3(j + 1)}.mp3`
    }));
    words.push({ char_type_name: "end" });
    return { verse_number: n, words };
  });
}
// Serverdan kelgan qo'shimchalar (rangli tajvid, ruscha so'z ma'nolari) — bo'lsa qo'shamiz
function mergeApi(local, api, wantLang) {
  let langUsed = null;
  const byN = {}; api.forEach(v => byN[v.verse_number] = v);
  local.forEach(v => {
    const a = byN[v.verse_number]; if (!a) return;
    if (a.text_uthmani_tajweed) v.text_uthmani_tajweed = a.text_uthmani_tajweed;
    const aw = (a.words || []).filter(w => w.char_type_name !== "end");
    const lw = v.words.filter(w => w.char_type_name !== "end");
    if (wantLang !== "en" && aw.length === lw.length) {
      aw.forEach((w, j) => {
        const t = w.translation; if (!t || !t.text) return;
        if ((t.language_name || "") !== "english") { lw[j].translation = { text: t.text, language_name: t.language_name }; langUsed = t.language_name; }
      });
    }
  });
  return langUsed;
}
function vSura(s, gotoA) {
  if (S.theme === "qoida") { stack[stack.length - 1] = { fn: vQoida, args: [s, gotoA || 1] }; vQoida(s, gotoA || 1); return; }
  if (S.theme === "qmushaf") { const a = gotoA || 1; stack[stack.length - 1] = { fn: vMushaf, args: [pageOf(s, a), s, a] }; vMushaf(pageOf(s, a), s, a); return; }
  if (S.pageMode !== false) { const a = gotoA || 1; stack[stack.length - 1] = { fn: vPage, args: [pageOf(s, a), s, a] }; vPage(pageOf(s, a), s, a); return; }
  const info = SURAS[s - 1];
  setTitle(`${s}. ${info[0]}`, true, { icon: "Aa", fn: () => readerSettings(s) },
    { icon: "ع", on: S.arOnly, fn: () => { S.arOnly = !S.arOnly; save(); toast(S.arOnly ? "Faqat arabcha matn" : "O'rganish ko'rinishi"); const a = topAyah(); stack[stack.length - 1].args = [s, a]; render(0); } });
  view.innerHTML = `<div class="sura-head"><div class="ar">سُورَةُ ${info[1]}</div>
    <div class="meta">${info[3] === "M" ? "Makkiy" : "Madaniy"} sura · ${info[2]} oyat · ${(() => { const a = juzOf(s, 1), b = juzOf(s, info[2]); return a === b ? a + "-pora" : a + "–" + b + "-poralar"; })()} · ${(() => { const a = pageOf(s, 1), b = pageOf(s, info[2]); return a === b ? a + "-sahifa" : a + "–" + b + "-sahifalar"; })()}</div>
    <div class="playall"><button class="btn" id="playAll">▶ Butun surani tinglash</button><button class="btn out" id="playFrom">Davomidan</button></div>
    <div class="playall"><button class="btn out" id="autoRead">⇣ Avto o'qish</button></div></div>
    <div id="rd"><div class="loading"><div class="spinner"></div>Yuklanmoqda...</div></div>`;
  markRead();
  const uzCov = uzCoverage(s), hasUz = S.wbwLang === "uz" && uzCov >= 0.999;
  const lang = S.wbwLang === "uz" ? S.wbwFallback : S.wbwLang;
  const verses = localVerses(s);
  $("#playAll").onclick = () => { if (player.s === s && player.playing) { stopPlayer(); return; } startPlayer(s, 1); toast(`${info[0]} — butun sura tinglanmoqda`); };
  $("#playFrom").onclick = () => { const a = topAyah(); startPlayer(s, a); toast(`${a}-oyatdan tinglanmoqda`); };
  $("#autoRead").onclick = () => { if (AS.on) asStop(); else asStart(); };
  const alive = () => stack.length && stack[stack.length - 1].fn === vSura && stack[stack.length - 1].args[0] === s;
  cur = { s, verses, tr: {}, hasUz, lang, apiLang: "english", trErr: false };
  const draw = (keepScroll) => {
    if (!alive()) return;
    const rd = $("#rd"); if (!rd) return;
    const st = view.scrollTop;
    let h = "";
    const needOther = S.wbw && !hasUz && !S.arOnly;
    if (needOther && S.wbwLang === "uz")
      h += `<div class="banner">Bu surada so'zlarning ${Math.floor(uzCov * 100)}% i o'zbekcha. Qolganlari hozircha ${cur.apiLang === "russian" ? "ruscha" : "inglizcha"} ko'rsatiladi.</div>`;
    if (cur.trErr) h += `<div class="banner">Oyat tarjimasini yuklab bo'lmadi — internetni tekshiring. Arabcha matn va so'zma-so'z ma'nolar ilova ichida bor.</div>`;
    if (s !== 1 && s !== 9) h += `<div class="bism">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>`;
    h += S.arOnly ? mushafHtml(s) : cur.verses.map(v => ayahHtml(s, v)).join("");
    if (s < 114) h += `<div class="playall" style="margin:18px 0 6px"><button class="btn" id="nextSura">${s + 1}. ${esc(SURAS[s][0])} →</button></div>`;
    h += `<div class="foot">Arabcha matn: Tanzil/QUL · Morfologiya: quran-search-engine (MIT) · So'z ma'lumotlari: Quran.com · Tarjima va tafsir: QuranEnc.com · Audio: EveryAyah.com</div>`;
    rd.innerHTML = h;
    bindReader(rd, s);
    $$(".pgmark[data-p]", rd).forEach(m => m.onclick = (e) => { e.stopPropagation(); openPage(+m.dataset.p); });
    const ns = $("#nextSura"); if (ns) ns.onclick = () => { const keep = AS.on; stack[stack.length - 1].args = [s + 1, 1]; render(0); if (keep) setTimeout(asStart, 600); };
    if (keepScroll) view.scrollTop = st;
    else if (gotoA && gotoA > 1) { const el = $("#a" + gotoA); if (el) view.scrollTop = el.offsetTop - 8; }
    if (player.s === s && player.a) markPlaying(player.a);
  };
  // 1) Tarjima (QuranEnc) — kelishi bilan chizamiz; ilova ichidagi matn bilan
  getEnc(S.tr_key, s).then(tr => { cur.tr = tr; }).catch(() => { cur.trErr = true; }).then(() => {
    if (!alive()) return;
    draw(false);
    // 2) Qo'shimchalar: rangli tajvid va (tanlangan bo'lsa) ruscha so'z ma'nolari
    const wantApi = S.wbw && !hasUz && lang !== "en";
    if (!wantApi) return;
    getVerses(s, lang === "en" ? "en" : lang).then(api => {
      if (!alive()) return;
      const used = mergeApi(cur.verses, api, lang);
      if (used) cur.apiLang = used;
      draw(true);
    }).catch(() => {});
  });
}

// Rangli tajvid: oyatning tajvid belgilangan matnini so'zlarga ajratish
// TAJ ma'lumoti formati: "{<kod><matn>}" — kod TAJ_CODES ro'yxatidagi qoidaning harfi
const AR_LETTER = /[\u0621-\u064A\u0671-\u06D3\u06FA-\u06FC]/;
function tajWords(str) {
  if (!str) return null;
  try {
    const seq = []; let cls = "";
    for (let i = 0; i < str.length; i++) {
      const c = str[i];
      if (c === "{") { cls = TAJ_CODES[str.charCodeAt(i + 1) - 97] || ""; i++; continue; }
      if (c === "}") { cls = ""; continue; }
      seq.push([c, cls]);
    }
    const words = []; let cur = [];
    for (const it of seq) { if (/\s/.test(it[0])) { if (cur.length) { words.push(cur); cur = []; } } else cur.push(it); }
    if (cur.length) words.push(cur);
    return words.filter(w => w.some(x => AR_LETTER.test(x[0]))).map(w => {
      let h = "", run = "", rc = null;
      const flush = () => { if (run) h += rc ? `<i class="tj-${rc}">${esc(run)}</i>` : esc(run); run = ""; };
      for (const [c, k] of w) { if (k !== rc) { flush(); rc = k; } run += c; }
      flush(); return h;
    });
  } catch (e) { return null; }
}

// Yozuv uslublari (xattotlik): matn manbai va shrift
const MUSHAFS = [
  ["kfgqpc", "KFGQPC Hafs (Usmoniy)", "Shoh Fahd majmuasining rasmiy \"Uthmanic Script HAFS\" shrifti"],
  ["madina", "Madina mushafi (yangi, 1441-h)", "Shoh Fahd majmuasi bosmasi uslubi, Usmoniy rasm"],
  ["oldmadina", "Madina mushafi (eski, 1405-h)", "Avvalgi Madina bosmasining xati"],
  ["indopak", "Qozon / Hind-Pok uslubi", "Qozon, Buxoro va Hind bosmalariga xos yozuv: madd harflarida sukun, to'liq harakatlar"],
  ["amiri", "Naskh (Amiri)", "Kitob uslubidagi oddiy naskh xati"]
];
// Tilovat sajdasi oyatlari (Madina mushafidagi 15 ta joy). 22:77 — Hanafiy mazhabida sajda qilinmaydi.
const SAJDA = { "7:206": 1, "13:15": 1, "16:50": 1, "17:109": 1, "19:58": 1, "22:18": 1, "22:77": 2, "25:60": 1, "27:26": 1, "32:15": 1, "38:24": 1, "41:38": 1, "53:62": 1, "84:21": 1, "96:19": 1 };
const sajdaOf = (s, n) => SAJDA[s + ":" + n] || 0;
function sajdaMark(s, n) { const k = sajdaOf(s, n); return k ? `<span class="sajda${k === 2 ? " sj2" : ""}" data-act="sajda" title="Sajda oyati">۩</span>` : ""; }
function sajdaInfo(s, n) {
  const k = sajdaOf(s, n); if (!k) return;
  openSheet(`<h3>۩ Sajda oyati (${s}:${n})</h3><div class="hint" style="font-size:16px;line-height:1.55">Bu oyatni o'qigan yoki eshitgan kishi <b>tilovat sajdasi</b>ni qiladi: «Allohu akbar» deb bir marta sajdaga boriladi, sajdada «Subhana Robbiyal a'la» aytiladi va «Allohu akbar» deb turiladi. Tahorat va qiblaga yuzlanish shart; salom berilmaydi.` +
    (k === 2 ? `<br><br><b>Eslatma:</b> bu joyda Hanafiy mazhabida sajda qilinmaydi (Shofe'iy va Hanbaliylarda — sajda bor).` : `<br><br>Hanafiy mazhabida tilovat sajdasi vojib.`) + `</div>`);
}
function ayahWords(s, v, wbw) {
  const n = v.verse_number, key = s + ":" + n;
  const real = (v.words || []).filter(w => w.char_type_name !== "end"), nW = real.length;
  let ind = S.mushaf === "indopak" && window.INDOPAK && INDOPAK[s - 1] ? INDOPAK[s - 1][n - 1].split("|") : null;
  if (ind && ind.length !== nW) ind = null;
  const fallbackFont = S.mushaf === "indopak" && !ind;
  let tw = !ind && S.tajweed && window.TAJ && TAJ[s - 1] ? tajWords(TAJ[s - 1][n - 1]) : null;
  if (tw && tw.length !== nW) tw = null;
  let wi = 0;
  const html = (v.words || []).map((w, i) => {
    if (w.char_type_name === "end") return `<span class="end" data-act="menu">﴿${arDigits(n)}﴾</span>` + sajdaMark(s, n);
    const mean = (S.wbwLang === "uz" && uzOf(w.en)) || (w.translation && w.translation.text) || w.en || "";
    const arH = ind ? esc(ind[wi]) : tw ? tw[wi] : esc(w.text_uthmani || w.text || "");
    wi++;
    const vk = vKey(s, n, wi - 1), inv = S.vhl !== false && VSET.has(vk) ? (VKNOWN.has(vk) ? " inv known" : " inv learn") : "";
    if (!wbw) return `<span class="w${inv}" data-i="${i}"><span class="wa">${arH}</span></span>`;
    return `<span class="w${inv}" data-i="${i}"><span class="wa">${arH}</span><span class="wt">${esc(w.transliteration && w.transliteration.text || "")}</span><span class="wm">${esc(uzShow(mean))}</span></span>`;
  }).join(" ");
  return { html, fallbackFont };
}

// ---------- Lug'at: oraliqli takrorlash (Spaced Repetition, SM-2 asosida) ----------
const vKey = (s, n, wi) => `${s}:${n}:${wi}`;
const vocab = () => store.get("vocab", {});
let VSET = new Set(Object.keys(vocab()));
let VKNOWN = new Set(Object.entries(vocab()).filter(([k, c]) => (c.iv || 0) >= 21).map(([k]) => k));
function saveVocab(all) { store.set("vocab", all); VSET = new Set(Object.keys(all)); VKNOWN = new Set(Object.entries(all).filter(([k, c]) => (c.iv || 0) >= 21).map(([k]) => k)); syncNative(); }
// ---------- Kunlik maqsad va ketma-ketlik ----------
const dayKey = (d) => { d = d || new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
const daily = () => store.get("daily", {});
function bump(n) { const d = daily(), k = dayKey(); d[k] = (d[k] || 0) + (n || 1); store.set("daily", d); syncNative(); }
const todayDone = () => daily()[dayKey()] || 0;
function streak() {
  const d = daily(); let n = 0; const t = new Date();
  if (!d[dayKey(t)]) t.setDate(t.getDate() - 1);
  while (d[dayKey(t)]) { n++; t.setDate(t.getDate() - 1); }
  return n;
}
function syncNative() {
  if (!NATIVE || !Native.syncDue) return;
  try { if (Native.syncTime) { const d = new Date(); d.setDate(d.getDate() - 1); Native.syncTime(dayKey(d), Math.round((readTime()[dayKey(d)] || 0) / 60), dayKey(), Math.round(todaySec() / 60)); } } catch (e) {}
  try { if (Native.syncRead) { const rd = readDays(); Native.syncRead(rd[rd.length - 1] || "", readStreak(), +S.pageGoal || 10, dayKey() + ":" + todayPages()); } } catch (e) {}
  try { const all = store.get("vocab", {}); Native.syncDue(Object.values(all).map(c => c.due).join(","), dayKey() + ":" + todayDone(), +S.goal || 10); } catch (e) {}
}
function goalHtml() {
  const t = todayDone(), g = +S.goal || 10, st = streak(), ok = t >= g;
  return `<div class="goalbar"><div><b>Bugun: ${t}/${g}</b> ${ok ? "✓ maqsad bajarildi" : "so'z"}</div><div class="streak">🔥 ${st} kun ketma-ket</div></div>
    <div class="progress"><div style="width:${Math.min(100, t / g * 100)}%"></div></div>`;
}
const vocabHas = (s, n, wi) => VSET.has(vKey(s, n, wi));
const MIN = 60000, DAY = 86400000;
function dueList() { const now = Date.now(), all = vocab(); return Object.keys(all).filter(k => all[k].due <= now).sort((a, b) => all[a].due - all[b].due); }
function updVocabBadge() { const n = dueList().length, b = $("#vBadge"); if (b) { b.textContent = n > 99 ? "99+" : n; b.classList.toggle("hidden", !n); } }
// Javob bahosi: 0 = qiyin, 1 = o'rta, 2 = oson. Qaytaradi: yangi holat
function schedule(c, g) {
  const x = Object.assign({}, c);
  if (g === 0) { x.lapses = (x.reps > 0 ? x.lapses + 1 : x.lapses); x.reps = 0; x.iv = 0; x.ef = Math.max(1.3, x.ef - 0.2); x.due = Date.now() + 10 * MIN; return x; }
  x.reps++;
  if (g === 1) { x.iv = x.reps === 1 ? 1 : x.reps === 2 ? 3 : Math.round(x.iv * x.ef); }
  else { x.iv = x.reps === 1 ? 4 : Math.round(Math.max(x.iv, 1) * x.ef * 1.3); x.ef = Math.min(3, x.ef + 0.15); }
  x.iv = Math.max(1, Math.min(x.iv, 365)); x.due = Date.now() + x.iv * DAY;
  return x;
}
function ivLabel(c, g) {
  const x = schedule(c, g);
  if (g === 0) return "10 daqiqa";
  return x.iv >= 30 ? Math.round(x.iv / 30) + " oy" : x.iv + " kun";
}
function whenLabel(t) {
  const d = t - Date.now();
  if (d <= 0) return "hozir";
  if (d < 3600000) return Math.ceil(d / MIN) + " daqiqadan keyin";
  if (d < DAY) return Math.ceil(d / 3600000) + " soatdan keyin";
  return Math.round(d / DAY) + " kundan keyin";
}
// ---------- Morfologiya: ildiz, asl shakl, chastota, misollar ----------
let MW = null, MIDX = null;
const M_STRIP = /[\u0610-\u061A\u064B-\u065F\u06D6-\u06ED\u0640]/g;
function morphMap() {
  if (MW) return MW;
  MW = new Map();
  (MORPH.W || "").split(";").forEach(p => { const i = p.lastIndexOf(":"); if (i > 0) { const [l, r] = p.slice(i + 1).split(","); MW.set(p.slice(0, i), [+l, +r]); } });
  return MW;
}
function morphOf(w) {
  const m = morphMap();
  let a = String(w || "").replace(/ٱ/g, "ا").replace(/ءَا/g, "آ").replace(/ءا/g, "آ").replace(/وٰ/g, "ا");
  for (const dag of ["", "ا"]) {
    const t = a.replace(/\u0670/g, dag).replace(M_STRIP, "");
    for (const x of [t, t.replace(/ى/g, "ي"), t.replace(/ي/g, "ى"), t.replace(/ءا/g, "آ")]) {
      const r = m.get(x); if (r) return { lemma: MORPH.L[r[0]], root: MORPH.R[r[1]], li: r[0], ri: r[1] };
    }
  }
  return null;
}
function glossAt(s, a, wi) {
  const r = QDATA[s - 1][a - 1], en = (r[2].split("|")[wi]) || "";
  return uzOf(en) || en;
}
// Butun Qur'on bo'yicha indeks (bir marta, kerak bo'lganda quriladi)
function morphIndex() {
  if (MIDX) return MIDX;
  const lc = new Map(), rc = new Map(), locc = new Map(), rl = new Map(), lr = new Map(); let total = 0;
  QDATA.forEach((ays, si) => ays.forEach((r, ai) => r[0].split("|").forEach((w, wi) => {
    total++;
    const m = morphOf(w); if (!m || !m.lemma) return;
    lc.set(m.li, (lc.get(m.li) || 0) + 1);
    if (!locc.has(m.li)) locc.set(m.li, []);
    const o = locc.get(m.li); if (o.length < 40) o.push([si + 1, ai + 1, wi]);
    if (m.root) { if (!lr.has(m.li)) lr.set(m.li, new Map()); const mm = lr.get(m.li); mm.set(m.ri, (mm.get(m.ri) || 0) + 1); }
  })));
  // Har bir asl shaklga bitta (eng ko'p uchragan) ildiz — ma'lumotdagi xatolarni chetlab o'tish uchun
  const lroot = new Map();
  lr.forEach((mm, li) => { let best = -1, bc = 0; mm.forEach((c, ri) => { if (c > bc) { bc = c; best = ri; } }); lroot.set(li, best); if (!rl.has(best)) rl.set(best, new Set()); rl.get(best).add(li); });
  rc.clear(); lroot.forEach((ri, li) => rc.set(ri, (rc.get(ri) || 0) + (lc.get(li) || 0)));
  MIDX = { lc, rc, locc, rl, lroot, total };
  return MIDX;
}
const rootPretty = r => String(r || "").split("-").join(" ");
// ---------- Sarf tahlili: so'z qaysi qismlardan tuzilgan (Quranic Arabic Corpus morfologiyasi) ----------
let SARF_P = null;
function loadSarf() {
  if (window.SARF) return Promise.resolve(window.SARF);
  if (SARF_P) return SARF_P;
  return SARF_P = new Promise((res, rej) => { const sc = document.createElement("script"); sc.src = "sarf.js"; sc.onload = () => window.SARF ? res(window.SARF) : rej(); sc.onerror = () => { SARF_P = null; rej(); }; document.head.appendChild(sc); });
}
const SF_PER = { "1S": ["men", "-im (mening)", "meni / menga"], "1P": ["biz", "-imiz (bizning)", "bizni / bizga"], "2MS": ["sen", "-ing (sening)", "seni / senga"], "2FS": ["sen (ayol)", "-ing (sening)", "seni / senga"],
  "2MP": ["sizlar", "-ingiz (sizlarning)", "sizlarni / sizlarga"], "2FP": ["sizlar (ayollar)", "-ingiz (sizlarning)", "sizlarni / sizlarga"], "2D": ["ikkingiz", "-ingiz (ikkingizning)", "ikkingizni / ikkingizga"],
  "3MS": ["u", "-i (uning)", "uni / unga"], "3FS": ["u (ayol)", "-i (uning)", "uni / unga"], "3MP": ["ular", "-lari (ularning)", "ularni / ularga"], "3FP": ["ular (ayollar)", "-lari (ularning)", "ularni / ularga"], "3D": ["ikkisi", "-lari (ikkisining)", "ikkisini / ikkisiga"] };
const sfPer = t => { const m = t.find(x => /^[123](M|F)?(S|P|D)$/.test(x)); if (!m) return null; const k = SF_PER[m] ? m : m.replace(/[MF](?=D)/, ""); return { k: m, v: SF_PER[k] || SF_PER[m] }; };
const SF_PART = {
  DET: "aniqlik artikli «al» — ma'lum narsa", CONJ: "bog'lovchi: va", REM: "yangi gap boshi: va / bas", CIRC: "hol: holbuki", RSLT: "natija: bas, demak", CAUS: "sabab: chunki",
  NEG: "inkor: yo'q / emas", ACC: "ta'kid: albatta (inna)", SUB: "bog'lovchi: -ki, -ishi", COND: "shart: agar", CERT: "aniqlik: batahqiq (qad)", RES: "cheklov: faqat",
  EXP: "istisno: -dan boshqa", PRO: "taqiq: -ma", ANS: "javob", SUR: "to'satdan: nogoh", INC: "boshlanish", AMD: "tuzatish: balki", EQ: "tenglik: -mi yoki", RET: "qaytarish: yo'q, balki",
  PREV: "to'xtatuvchi «mo»", EXL: "tafsil: ammo", INTG: "so'roq: -mi?", VOC: "nido: ey", ATT: "diqqat qaratish: ho", FUT: "kelasi zamon: -ajak", EMPH: "ta'kid: albatta", PRP: "maqsad: ...ishi uchun",
  IMPV: "buyruq: -sin", T: "vaqt", LOC: "o'rin", SUP: "qo'shimcha", INT: "izoh", COM: "birgalik: bilan", EXH: "undash: nega -masang", EXL2: "", ADDR: "murojaat qo'shimchasi (tinglovchiga)", DIST: "uzoqlik: o'sha",
  INL: "muqatta' harflar", SP: "maxsus", AVR: "inkor: yo'q", CERT2: "" };
const SF_PREP = { "ب": "old ko'makchi: bilan / -da / -ga", "ل": "old ko'makchi: uchun / -ga", "ك": "old ko'makchi: kabi", "و": "qasam: ... haqqi", "ت": "qasam: ... haqqi" };
const SF_DIAC = /[ً-ٰٟۖ-ۭ]/;
function sarfSegs(s, n, wi) {
  const ay = window.SARF && SARF[s - 1] && SARF[s - 1][n - 1]; if (!ay) return null;
  const w = ay.split("|")[wi]; if (!w) return null;
  const segs = w.split("+").map(x => { const i = x.lastIndexOf("~"); const t = x.slice(i + 1).split("."); return { ar: x.slice(0, i), pos: t[0], t: t.slice(1) }; });
  const out = []; let verb = null, subjDone = false;
  segs.forEach((g, gi) => {
    const t = g.t, has = x => t.includes(x), suff = has("S");
    if (g.pos === "V") {
      verb = g; const pr = sfPer(t), root = (t.find(x => x.startsWith("R:")) || "").slice(2).split("").join("  ");
      const pass = has("PASS") ? " · majhul (ish qilindi)" : "", kana = t.some(x => x.startsWith("FAM:")) ? " · nuqson fe'li («edi»)" : "";
      if (has("IMPF")) {
        let k = 1; while (k < g.ar.length && SF_DIAC.test(g.ar[k])) k++;
        const pl = g.ar[0], who = pr ? pr.v[0] : "";
        const lbl = pl === "ي" ? `3-shaxs: ${who}` : pl === "ت" ? (pr && pr.k[0] === "2" ? `2-shaxs: ${who}` : `3-shaxs: ${who}`) : (pl === "أ" || pl === "ا") ? "1-shaxs: men" : pl === "ن" ? "1-shaxs: biz" : who;
        out.push({ ar: g.ar.slice(0, k), c: "pre", l: `${lbl} · hozirgi-kelasi zamon` });
        out.push({ ar: g.ar.slice(k), c: "stem", l: `fe'l o'zagi${pass}${kana}`, r: root });
      } else if (has("IMPV")) out.push({ ar: g.ar, c: "stem", l: `buyruq fe'li (${pr ? pr.v[0] : "sen"})`, r: root });
      else out.push({ ar: g.ar, c: "stem", l: `o'tgan zamon fe'li${pr && !(pr.k === "3MS") ? "" : " (u)"}${pass}${kana}`, r: root });
      return;
    }
    if (has("PRON")) {
      const pr = sfPer(t); const v = pr ? pr.v : ["", "", ""];
      if (!suff) { out.push({ ar: g.ar, c: "stem", l: `olmosh: ${v[0]}` }); return; }
      const prev = segs[gi - 1];
      if (verb && !subjDone && pr && verb.t.includes(pr.k) && !(verb.t.includes("IMPF") && /^(3MS|3FS|2MS|1S|1P)$/.test(pr.k)) && !(verb.t.includes("IMPV") && pr.k === "2MS")) {
        subjDone = true; out.push({ ar: g.ar, c: "suf", l: `«${v[0]}» qo'shimchasi` }); return;
      }
      if (verb) { subjDone = true; out.push({ ar: g.ar, c: "obj", l: `to'ldiruvchi: ${v[2]}` }); return; }
      if (prev && prev.pos === "P") { out.push({ ar: g.ar, c: "obj", l: `olmosh: ${v[0]} (${v[2].split(" / ")[1] || v[2]})` }); return; }
      out.push({ ar: g.ar, c: "obj", l: `egalik: ${v[1]}` }); return;
    }
    if (g.pos === "P") {
      const tag = t.find(x => x !== "S" && !x.startsWith("FAM:") && x.length > 1 && !/^(M|F|MS|FS|MP|FP)$/.test(x)) || "P";
      const base = g.ar.replace(/[ً-ٰٟۖ-ۭـ]/g, "").replace("ٱ", "ا");
      const SF_PW = { "من": "ko'makchi: -dan", "في": "ko'makchi: -da, ichida", "فى": "ko'makchi: -da, ichida", "علي": "ko'makchi: ustida, -ga", "على": "ko'makchi: ustida, -ga", "الي": "ko'makchi: -ga, tomon", "إلى": "ko'makchi: -ga, tomon", "إلي": "ko'makchi: -ga, tomon", "عن": "ko'makchi: haqida, -dan", "حتي": "ko'makchi: -gacha", "حتى": "ko'makchi: -gacha", "مع": "birga" };
      let l = tag === "P" ? (SF_PREP[base] || SF_PW[base] || "ko'makchi (predlog)") : (SF_PART[tag] || "yuklama");
      if (tag === "EMPH" && suff) l = "ta'kid nuni: albatta";
      if (tag === "CONJ" && base === "ف") l = "bog'lovchi: bas, so'ng";
      if (tag === "REM" && base === "ف") l = "bas, so'ng";
      out.push({ ar: g.ar, c: suff ? "suf" : (base.length > 1 && segs.length > 1 && gi === segs.length - 1) || (base.length > 1 && segs.length === 1) ? "stem" : (base.length > 1 ? "stem" : "pre"), l }); return;
    }
    // ot (ism)
    const kind = has("PN") ? "atoqli ot" : has("REL") ? "nisbiy olmosh (ki, kimki)" : has("DEM") ? "ko'rsatish olmoshi (bu / o'sha)" : has("ACT_PCPL") ? "ism fo'il (qiluvchi)" :
      has("PASS_PCPL") ? "ism maf'ul (qilingan)" : has("VN") ? "masdar (harakat nomi)" : has("ADJ") ? "sifat" : has("T") ? "vaqt bildiruvchi ot" : has("LOC") ? "o'rin bildiruvchi ot" : has("INTG") ? "so'roq olmoshi" : has("COND") ? "shart olmoshi" : "ot (ism)";
    const num = t.some(x => /^(MP|FP|P)$/.test(x)) ? " · ko'plik" : t.some(x => /D$/.test(x) && !/^\d/.test(x)) ? " · ikkilik" : "";
    const cs = has("NOM") ? " · marfu' (ega)" : has("ACC") ? " · mansub (to'ldiruvchi/hol)" : has("GEN") ? " · majrur (qaratqich/ko'makchidan keyin)" : "";
    out.push({ ar: g.ar, c: "stem", l: kind + num + cs });
  });
  return out;
}
function sarfHtml(s, n, wi, mean) {
  const segs = sarfSegs(s, n, wi);
  if (!segs || (segs.length < 2 && !(segs[0] && segs[0].c === "pre"))) return segs && segs.length ? `<div class="sarf"><div class="sf-h">🔍 Sarf tahlili</div><div class="sf-one">${esc(segs[0].l)}</div></div>` : "";
  return `<div class="sarf"><div class="sf-h">🔍 Sarf tahlili — so'z qismlari</div>
    <div class="sf-row" style="grid-template-columns:repeat(${segs.length},1fr)">${segs.map(g => `<div class="sf-seg ${g.c}"><span class="sf-ar">${esc(g.ar)}</span><span class="sf-l">${esc(g.l)}</span>${g.r ? `<span class="sf-r">o'zak: <b dir="rtl">${esc(g.r)}</b></span>` : ""}</div>`).join("")}</div>
    ${mean ? `<div class="sf-sum">= «${esc(uzShow(mean))}»</div>` : ""}
    <div class="sf-key"><span class="pre">old qo'shimcha</span><span class="stem">o'zak</span><span class="suf">shaxs/ta'kid</span><span class="obj">olmosh</span></div></div>`;
}
function sarfInto(el, s, n, wi, mean) { if (!el) return; loadSarf().then(() => { el.innerHTML = sarfHtml(s, n, wi, mean); }).catch(() => { el.innerHTML = ""; }); }
function wordDetailHtml(s, n, wi, ar, mean) {
  const m = morphOf(ar);
  if (!m) return `<div class="note" style="padding:8px 0">Bu so'z uchun ildiz ma'lumoti yo'q (odatda yuklama yoki olmosh).</div>`;
  const X = morphIndex();
  if (X.lroot.has(m.li)) { m.ri = X.lroot.get(m.li); m.root = MORPH.R[m.ri]; }
  if (m.root && m.root.split("-").length < 3) m.root = "";
  const lcount = X.lc.get(m.li) || 0, rcount = m.root ? (X.rc.get(m.ri) || 0) : 0;
  let h = `<div class="mgrid">
    ${m.root ? `<div class="mbox"><small>Ildizi</small><div class="mar">${esc(rootPretty(m.root))}</div><small>Qur'onda ${rcount} marta</small></div>` : ""}
    <div class="mbox"><small>Asl shakli (lug'atdagi)</small><div class="mar">${esc(m.lemma)}</div><small>Qur'onda ${lcount} marta</small></div></div>`;
  if (lcount >= 50) h += `<div class="tipbox">⭐ Qur'onda eng ko'p uchraydigan so'zlardan biri — uni bilsangiz ko'p oyatni tushunasiz.</div>`;
  // So'z oilasi — bir ildizdan boshqa so'zlar
  if (m.root && X.rl.has(m.ri)) {
    const fam = [...X.rl.get(m.ri)].filter(li => li !== m.li).sort((a, b) => (X.lc.get(b) || 0) - (X.lc.get(a) || 0)).slice(0, 8);
    if (fam.length) h += `<h4>So'z oilasi (ildizi «${esc(rootPretty(m.root))}»)</h4><div class="fam">` + fam.map(li => {
      const o = X.locc.get(li)[0], w = QDATA[o[0] - 1][o[1] - 1][0].split("|")[o[2]];
      return `<button class="famw" data-go="${o[0]}:${o[1]}"><span class="far">${esc(w)}</span><span>${esc(uzShow(glossAt(o[0], o[1], o[2])))}</span><small>${X.lc.get(li)} marta</small></button>`;
    }).join("") + `</div>`;
  }
  // Misollar — boshqa oyatlarda
  const ex = (X.locc.get(m.li) || []).filter(o => !(o[0] === s && o[1] === n)).slice(0, 4);
  if (ex.length) h += `<h4>Boshqa oyatlarda</h4>` + ex.map(o => {
    const ws = QDATA[o[0] - 1][o[1] - 1][0].split("|");
    const st = Math.max(0, o[2] - 3), en = Math.min(ws.length, o[2] + 4);
    const frag = ws.slice(st, en).map((w, j) => st + j === o[2] ? `<mark>${esc(w)}</mark>` : esc(w)).join(" ");
    return `<div class="exrow" data-go="${o[0]}:${o[1]}"><div class="exar">${st > 0 ? "… " : ""}${frag}${en < ws.length ? " …" : ""}</div>
      <div class="rsub">«${esc(uzShow(glossAt(o[0], o[1], o[2])))}» · ${esc(SURAS[o[0] - 1][0])} ${o[1]}-oyat</div></div>`;
  }).join("");
  return h;
}
function bindDetail(root) {
  $$("[data-go]", root).forEach(x => x.onclick = () => { const [a, b] = x.dataset.go.split(":"); closeSheet(); openSura(+a, +b); });
}
function showWordDetail(k) {
  const c = vocab()[k]; if (!c) return;
  openSheet(`<div class="word-pop"><div class="wbig">${esc(c.ar)}</div><div class="wtl">${esc(c.tl)}</div><div class="wmn">${esc(uzShow(c.m))}</div>
    <button class="btn out" id="dSay">🔊 Tinglash</button></div>
    <div id="dMuf"></div><div id="dBody"><div class="loading"><div class="spinner"></div>Tahlil qilinmoqda...</div></div>
    <h4>Mening eslatmam (yodda qolish uchun)</h4>
    <textarea id="dNote" class="search" style="min-height:70px;font-family:inherit" placeholder="Masalan: «kitob» so'zi bizda ham bor; ildizi ك ت ب — yozish">${esc(c.note || "")}</textarea>
    <div style="display:flex;gap:8px;margin-top:8px"><button class="btn" id="dSave" style="flex:1">Saqlash</button><button class="btn out" id="dOpen">Oyatni ochish</button></div>`, (b) => {
    if (window.mufInto && c.s) mufInto($("#dMuf"), c.s, c.n, c.wi, () => showWordDetail(k));
    $("#dSay").onclick = () => playWord(c.audio, c.ar);
    $("#dSave").onclick = () => { const a = vocab(); if (a[k]) { a[k].note = $("#dNote").value.trim(); saveVocab(a); } toast("Saqlandi"); closeSheet(); };
    $("#dOpen").onclick = () => { closeSheet(); openSura(c.s, c.n); };
    setTimeout(() => { const d = $("#dBody"); if (d) { d.innerHTML = wordDetailHtml(c.s, c.n, c.wi, c.ar, c.m); bindDetail(d); } }, 30);
  });
}
// Tayyor to'plam: Qur'onda eng ko'p uchraydigan so'zlar
function addTopDeck(count) {
  const X = morphIndex(), all = vocab();
  const have = new Set(Object.values(all).map(c => { const m = morphOf(c.ar); return m ? m.li : -1; }));
  const top = [...X.lc.entries()].sort((a, b) => b[1] - a[1]);
  let added = 0;
  for (const [li] of top) {
    if (added >= count) break;
    if (have.has(li)) continue;
    const occ = X.locc.get(li) || []; if (!occ.length) continue;
    const o = occ.find(x => uzOf(QDATA[x[0] - 1][x[1] - 1][2].split("|")[x[2]])) || occ[0];
    const r = QDATA[o[0] - 1][o[1] - 1], ar = r[0].split("|")[o[2]];
    const k = vKey(o[0], o[1], o[2]); if (all[k]) continue;
    all[k] = { ar, tl: r[1].split("|")[o[2]] || "", m: glossAt(o[0], o[1], o[2]), s: o[0], n: o[1], wi: o[2], audio: `https://audio.qurancdn.com/wbw/${pad3(o[0])}_${pad3(o[1])}_${pad3(o[2] + 1)}.mp3`, added: Date.now(), due: Date.now(), iv: 0, ef: 2.5, reps: 0, lapses: 0, deck: 1 };
    added++;
  }
  saveVocab(all); updVocabBadge();
  return added;
}
function coverage() {
  const X = morphIndex(), all = vocab(), seen = new Set(); let n = 0;
  Object.values(all).forEach(c => { const m = morphOf(c.ar); if (m && !seen.has(m.li)) { seen.add(m.li); n += X.lc.get(m.li) || 0; } });
  return X.total ? Math.round(n / X.total * 1000) / 10 : 0;
}
let vReverse = store.get("vReverse", false);

let vocabFilter = "all";
// «Lug'at» bo'limi: o'quvchining so'zlari va «Mufradot» kitobi
function vLugat() {
  const m = store.get("lugTab", "") === "muf" && window.vMufradot;
  const seg = `<div class="lugseg"><button data-lt="" class="${m ? "" : "on"}">Lug'atim</button><button data-lt="muf" class="${m ? "on" : ""}">Mufradot</button></div>`;
  if (m) window.vMufradot(seg); else { vVocab(); view.insertAdjacentHTML("afterbegin", seg); }
  view.onclick = e => { const b = e.target.closest("[data-lt]"); if (b) { store.set("lugTab", b.dataset.lt); render(0); } };
}
window.vLugat = vLugat;
function vVocab() {
  setTitle("Lug'atim", false);
  const all = vocab(), keys = Object.keys(all), due = dueList();
  const learned = keys.filter(k => all[k].iv >= 21).length, learning = keys.length - learned;
  const deckBtn = `<div class="card"><div class="set"><label>📚 Tayyor to'plam</label><div class="hint">Qur'onda eng ko'p uchraydigan so'zlar. Eng ko'p uchraydigan 100 ta so'z Qur'on matnining yarmidan ko'pini tashkil qiladi.</div>
    <div style="display:flex;gap:8px;margin-top:8px"><button class="btn" data-deck="20">+20 so'z</button><button class="btn out" data-deck="50">+50</button><button class="btn out" data-deck="100">+100</button></div></div></div>`;
  const bindDeck = () => $$("[data-deck]", view).forEach(b => b.onclick = () => { b.textContent = "..."; setTimeout(() => { const n = addTopDeck(+b.dataset.deck); toast(n ? `${n} ta yangi so'z qo'shildi` : "Bu so'zlar allaqachon lug'atingizda"); render(0); }, 30); });
  if (!keys.length) {
    view.innerHTML = deckBtn + `<div class="empty" style="padding-top:20px">Yoki sura o'qiyotganda notanish so'zni bosing va <b>«➕ Lug'atimga qo'shish»</b>ni tanlang.<br><br>So'zlar <b>oraliqli takrorlash</b> usulida qaytariladi: yaxshi bilgan so'zingiz kamroq, qiyin so'z tez-tez chiqadi.</div>`;
    bindDeck();
    return;
    view.innerHTML = `<div class="empty">Lug'atingiz hozircha bo'sh.<br><br>Sura o'qiyotganda notanish so'zni bosing va <b>«➕ Lug'atimga qo'shish»</b> tugmasini tanlang.<br><br>So'zlar <b>oraliqli takrorlash</b> usulida qaytariladi: yaxshi bilgan so'zingiz kamroq, qiyin so'z tez-tez chiqadi.</div>`;
    return;
  }
  let list = keys.sort((a, b) => all[a].due - all[b].due);
  if (vocabFilter === "due") list = due; else if (vocabFilter === "learned") list = list.filter(k => all[k].iv >= 21);
  view.innerHTML = `<div class="hero">${goalHtml()}<h3 style="margin-top:12px">Bugun takrorlash kerak</h3><div class="big">${due.length} ta so'z</div>
      <div class="vstats"><span>Jami: <b>${keys.length}</b></span><span>O'rganilmoqda: <b>${learning}</b></span><span>O'zlashtirilgan: <b>${learned}</b></span></div>
      <button class="btn light" id="vStart" ${due.length ? "" : "disabled"}>${due.length ? "▶ Takrorlashni boshlash" : "✓ Bugungi takrorlash tugadi"}</button>
      ${!due.length ? `<button class="btn light" id="vExtra" style="margin-left:6px">Baribir mashq qilish</button>` : ""}
      <div class="covbar"><div>Lug'atingizdagi so'zlar Qur'on matnining <b id="covN">…</b> qismida uchraydi</div><div class="progress"><div id="covP" style="width:0"></div></div></div></div>
    <div class="pad" style="padding:6px 12px 0;display:flex;gap:8px"><button class="btn out" id="vListen" style="flex:1">🎧 Tinglab tanish mashqi</button></div>
    <div class="chips"><button class="chip ${vReverse ? "" : "on"}" data-rv="0">Arabcha → ma'no</button><button class="chip ${vReverse ? "on" : ""}" data-rv="1">Ma'no → arabcha</button></div>
    <div class="chips"><button class="chip ${vocabFilter === "all" ? "on" : ""}" data-f="all">Barchasi</button><button class="chip ${vocabFilter === "due" ? "on" : ""}" data-f="due">Takrorlash kerak</button><button class="chip ${vocabFilter === "learned" ? "on" : ""}" data-f="learned">O'zlashtirilgan</button></div>
    <div class="card">` + (list.length ? list.map(k => { const c = all[k]; return `<div class="row" data-k="${k}"><div class="rar vword">${esc(c.ar)}</div><div class="rmain">
      <div class="rtitle">${esc(uzShow(c.m))}</div><div class="rsub">${esc(SURAS[c.s - 1][0])} ${c.n}-oyat · ${c.iv >= 21 ? "✓ o'zlashtirilgan" : "takror: " + whenLabel(c.due)}</div></div>
      <button class="iconbtn" data-del="${k}" style="color:var(--muted)">✕</button></div>`; }).join("") : `<div class="empty" style="padding:24px">Bu ro'yxat bo'sh</div>`) + `</div>
    ${deckBtn}
    <div class="note">Oson — so'zni darhol eslasangiz. O'rta — biroz o'ylab eslasangiz. Qiyin — eslay olmasangiz (10 daqiqadan keyin yana chiqadi).</div>`;
  const st = $("#vStart"); if (st && due.length) st.onclick = () => push(vReview, [due]);
  $("#vListen").onclick = () => push(vListen);
  const ex = $("#vExtra"); if (ex) ex.onclick = () => { const k = Object.keys(all).sort((a, b) => all[a].due - all[b].due).slice(0, 20); push(vReview, [k, true]); };
  $$(".chip[data-f]", view).forEach(c => c.onclick = () => { vocabFilter = c.dataset.f; render(0); });
  $$(".chip[data-rv]", view).forEach(c => c.onclick = () => { vReverse = c.dataset.rv === "1"; store.set("vReverse", vReverse); $$(".chip[data-rv]", view).forEach(y => y.classList.toggle("on", y === c)); });
  bindDeck();
  setTimeout(() => { const p = coverage(), n = $("#covN"), b = $("#covP"); if (n) n.textContent = p + "%"; if (b) b.style.width = Math.min(100, p) + "%"; }, 50);
  $$(".row[data-k]", view).forEach(r => r.onclick = (e) => {
    const d = e.target.closest("[data-del]");
    if (d) { const a = vocab(); delete a[d.dataset.del]; saveVocab(a); updVocabBadge(); render(view.scrollTop); return; }
    showWordDetail(r.dataset.k);
  });
}
// ---------- Tinglab tanish mashqi ----------
let lq = { ok: 0, n: 0 };
function vListen() {
  setTitle("Tinglab tanish", true);
  const all = vocab(); let pool = Object.keys(all).map(k => Object.assign({ k }, all[k]));
  if (pool.length < 4) {
    view.innerHTML = `<div class="empty">Bu mashq uchun lug'atda kamida 4 ta so'z bo'lishi kerak.<br><br><button class="btn" id="lqAdd">Tayyor to'plamdan 20 ta so'z qo'shish</button></div>`;
    $("#lqAdd").onclick = () => { addTopDeck(20); render(0); }; return;
  }
  const now = Date.now();
  pool.sort((a, b) => (a.due <= now ? 0 : 1) - (b.due <= now ? 0 : 1) || Math.random() - .5);
  const ans = pool[Math.floor(Math.random() * Math.min(pool.length, 12))];
  const seen = new Set([ans.ar]), opts = [ans];
  for (const c of pool.sort(() => Math.random() - .5)) { if (opts.length >= 4) break; if (!seen.has(c.ar)) { seen.add(c.ar); opts.push(c); } }
  opts.sort(() => Math.random() - .5);
  view.innerHTML = `<div class="hero" style="padding:12px 16px">${goalHtml()}</div>
    <div class="score">To'g'ri: ${lq.ok} / ${lq.n}</div>
    <div style="text-align:center;padding:16px"><button class="btn" id="lqPlay" style="font-size:20px;padding:18px 28px;border-radius:50px">🔊 Eshitish</button>
      <div class="note" style="text-align:center">So'zni tinglang va qaysi biri ekanini tanlang</div></div>
    <div class="lqopts">` + opts.map((o, i) => `<button data-i="${i}">${esc(o.ar)}</button>`).join("") + `</div>
    <div id="lqRes" class="pad" style="text-align:center"></div>`;
  const play = () => playWord(ans.audio, ans.ar);
  $("#lqPlay").onclick = play; setTimeout(play, 300);
  let done = false;
  $$(".lqopts button", view).forEach(b => b.onclick = () => {
    if (done) return; done = true; lq.n++;
    const o = opts[+b.dataset.i], ok = o.ar === ans.ar;
    if (ok) { lq.ok++; b.classList.add("ok"); bump(); } else { b.classList.add("bad"); $$(".lqopts button", view).forEach(x => { if (opts[+x.dataset.i].ar === ans.ar) x.classList.add("ok"); }); }
    $("#lqRes").innerHTML = `<div class="fa" style="font-size:20px">${esc(uzShow(ans.m))}</div><div class="wtl">${esc(ans.tl)}</div><button class="btn" id="lqNext" style="margin-top:10px">Keyingisi →</button>`;
    $("#lqNext").onclick = () => render(0);
  });
}

// ---------- Zaxira nusxa ----------
const BK_KEYS = ["pageMarks", "readDays", "readTime", "dayPages", "vocab", "notes", "bookmarks", "daily", "settings", "last", "vReverse", "eshit"];
function doBackup() {
  const data = { app: "quron-organ", v: 1, date: new Date().toISOString() };
  BK_KEYS.forEach(k => data[k] = store.get(k, null));
  const json = JSON.stringify(data);
  const name = `quron-organ-zaxira-${dayKey()}.json`;
  if (!NATIVE) {
    try { const f = new File([json], name, { type: "application/json" });
      if (navigator.canShare && navigator.canShare({ files: [f] })) { navigator.share({ files: [f], title: name }).then(() => toast("Zaxira nusxa yuborildi ✓")).catch(() => {}); return; } } catch (e) {}
    try { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([json], { type: "application/json" })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); toast("Zaxira fayl yuklab olindi ✓"); } catch (e) { toast("Saqlab bo'lmadi"); }
    return; }
  cbs["__backup"] = { res: () => toast("Zaxira nusxa saqlandi ✓"), rej: (e) => toast("Saqlanmadi: " + e.message) };
  Native.saveBackup(json, name);
}
function doRestore() {
  if (!NATIVE) {
    const inp = document.createElement("input"); inp.type = "file"; inp.accept = ".json,application/json,text/plain";
    inp.onchange = () => { const f = inp.files && inp.files[0]; if (!f) return; const fr = new FileReader(); fr.onload = () => cbs["__restore"].res(String(fr.result)); fr.readAsText(f); };
    cbs["__restore"] = { res: restoreFrom, rej: () => {} }; inp.click(); return;
  }
  cbs["__restore"] = { res: restoreFrom, rej: (e) => toast("Ochilmadi: " + e.message) };
  Native.openBackup();
}
function restoreFrom(txt) {
    try {
      const d = JSON.parse(txt); if (d.app !== "quron-organ") throw new Error("bu ilova fayli emas");
      const cur0 = store.get("vocab", {}), nv = d.vocab || {};
      BK_KEYS.forEach(k => { if (d[k] != null && k !== "vocab") store.set(k, d[k]); });
      saveVocab(Object.assign({}, cur0, nv));
      Object.assign(S, store.get("settings", {})); applyTheme(); syncNative(); updVocabBadge();
      toast(`Tiklandi: ${Object.keys(nv).length} ta so'z`); render(0);
    } catch (e) { toast("Fayl o'qilmadi: " + e.message); }
}
function applyReminder() {
  if (!NATIVE || !Native.setReminder) return;
  const [h, m] = String(S.remTime || "20:00").split(":").map(Number);
  Native.setReminder(!!S.remOn, h || 0, m || 0); syncNative();
}
window.openTab = (t) => { if (t === "continue") { const lp = store.get("lastPage", 0); goTab("quran"); openPage(lp ? Math.min(604, lp + 1) : 1); return; } goTab(t); };

function vReview(queue, extra) {
  setTitle("Takrorlash", true);
  queue = queue.slice();
  let shown = false, done = 0, total = queue.length;
  const next = () => {
    const all = vocab();
    while (queue.length && !all[queue[0]]) queue.shift();
    if (!queue.length) {
      view.innerHTML = `<div class="empty">🎉 Barakalla! Takrorlash tugadi.<br>${done} ta javob berildi.<br><br><button class="btn" id="vBack">Lug'atga qaytish</button></div>`;
      $("#vBack").onclick = () => pop(); updVocabBadge(); return;
    }
    const k = queue[0], c = all[k]; shown = false;
    const draw = () => {
      view.innerHTML = `<div class="score">Qoldi: ${queue.length} · Javob berildi: ${done}</div>
        <div class="progress" style="margin:0 14px"><div style="width:${Math.min(100, done / Math.max(total, 1) * 100)}%"></div></div>
        <div class="card flash">${vReverse && !shown ? `<div class="fa" style="padding:40px 10px 10px">${esc(uzShow(c.m))}</div>` : `<div class="fq">${esc(c.ar)}</div>`}
          ${shown ? `${vReverse ? `<div class="fa">${esc(uzShow(c.m))}</div>` : ""}<div class="wtl" style="text-align:center">${esc(c.tl)}</div>${vReverse ? "" : `<div class="fa">${esc(uzShow(c.m))}</div>`}
            ${c.note ? `<div class="tipbox">💡 ${esc(c.note)}</div>` : ""}
            <div id="vSarf"></div><div id="vDet" class="vdet"></div>
            <div class="note" style="text-align:center">${esc(SURAS[c.s - 1][0])}, ${c.n}-oyat · <a href="#" id="vCtx">oyatni ochish</a> · <a href="#" id="vMore">batafsil</a></div>` :
            `<div class="note" style="text-align:center;padding:18px">${vReverse ? "Arabchasini eslang (iloji bo'lsa yozib ko'ring)" : "Ma'nosini eslang"}, so'ng javobni oching</div>`}
          <div style="text-align:center;padding-bottom:12px">${shown || !vReverse ? `<button class="btn out" id="vSay">🔊 Tinglash</button>` : ""}</div></div>
        ${shown ? `<div class="grades"><button class="g0" data-g="0">Qiyin<small>${ivLabel(c, 0)}</small></button><button class="g1" data-g="1">O'rta<small>${ivLabel(c, 1)}</small></button><button class="g2" data-g="2">Oson<small>${ivLabel(c, 2)}</small></button></div>`
          : `<div class="pad"><button class="btn" id="vShow" style="width:100%;padding:14px">Javobni ko'rsatish</button></div>`}`;
      const vs = $("#vSay"); if (vs) vs.onclick = () => playWord(c.audio, c.ar);
      const vm = $("#vMore"); if (vm) vm.onclick = (e) => { e.preventDefault(); showWordDetail(k); };
      sarfInto($("#vSarf"), c.s, c.n, c.wi != null ? c.wi : +k.split(":")[2], c.m);
      const vd = $("#vDet"); if (vd) { const m = morphOf(c.ar); if (m && m.root) { const X = morphIndex(); if (X.lroot.has(m.li)) m.root = MORPH.R[X.lroot.get(m.li)]; vd.innerHTML = `<span>Ildiz: <b class="arx">${esc(rootPretty(m.root))}</b></span><span>Qur'onda: <b>${X.lc.get(m.li) || 0}</b> marta</span>`; } }
      const sh = $("#vShow"); if (sh) sh.onclick = () => { shown = true; draw(); };
      const cx = $("#vCtx"); if (cx) cx.onclick = (e) => { e.preventDefault(); openSura(c.s, c.n); };
      $$("[data-g]", view).forEach(b => b.onclick = () => {
        const g = +b.dataset.g, a = vocab();
        a[k] = schedule(a[k], g); saveVocab(a); done++; bump();
        if (todayDone() === (+S.goal || 10)) toast(`🎉 Bugungi maqsad bajarildi! 🔥 ${streak()} kun ketma-ket`);
        queue.shift();
        if (g === 0) queue.push(k); // qiyin so'z shu mashg'ulot oxirida yana chiqadi
        next();
      });
    };
    draw();
  };
  next();
}

function ayahHtml(s, v) {
  const n = v.verse_number, jm = juzStartAt(s, n), pm = pageStartAt(s, n);
  return (jm ? `<div class="juzmark">۞ ${jm}-pora (juz) boshlanishi ۞</div>` : "") + (pm && (n > 1 || s === 1) ? `<div class="pgmark" data-p="${pm}">${pm}-sahifa</div>` : "") + ayahHtml0(s, v);
}
function ayahHtml0(s, v) {
  const n = v.verse_number, key = s + ":" + n;
  const aw = ayahWords(s, v, true);
  const tr = S.showTr ? cyr2lat(splitEnc(S.tr_key, cur.tr[n]).main) : "";
  const bm = isBookmarked(s, n);
  return `<div class="ayah" id="a${n}" data-n="${n}">
    <div class="ayah-head"><span class="key">${key}</span>${sajdaOf(s, v.verse_number) ? `<span class="sj-badge" data-act="sajda">۩ Sajda</span>` : ""}
      <button class="iconbtn" data-act="play" title="Tinglash">▶</button>
      <button class="iconbtn" data-act="tafsir" title="Tafsir">📖</button>
      <button class="iconbtn" data-act="note" title="Eslatma">✎</button>
      <button class="iconbtn ${bm ? "on" : ""}" data-act="bm" title="Saqlash">${bm ? "★" : "☆"}</button></div>
    <div class="${S.wbw ? "wbw" : ""} ${S.translit ? "tl" : ""}"><div class="ar-line ${aw.fallbackFont ? "ar-amiri" : ""}">${aw.html}</div></div>
    ${tr ? `<div class="tr-text">${esc(tr)}</div>` : ""}
    ${notes()[key] ? `<div class="note-box">✎ ${esc(notes()[key].t)}</div>` : ""}</div>`;
}

const THEMES = [
  ["light", "Zumrad", "#F6F4EE", "#0E5C48", "#0E5C48"],
  ["sepia", "Qum (sepiya)", "#f3e9d2", "#6b4423", "#7a4b25"],
  ["dark", "Tungi osmon", "#0d1422", "#0b1120", "#d4b25a"],
  ["qmushaf", "Mushaf (faqat o'qish)", "#fbf6ea", "#5c4a36", "#2b2118"],
  ["qoida", "Qur'on o'qish qoidalari (boshlovchilar)", "#fff6e0", "#7a4a1e", "#1b140a"]
];
function themePicker() {
  return `<div class="tpick">` + THEMES.map(t => `<button data-th="${t[0]}" class="${S.theme === t[0] ? "on" : ""}"><div class="tp-prev" style="background:${t[2]}"><i style="background:${t[3]}"></i><span style="color:${t[4]}">قُرْآن</span></div><b>${t[1]}</b></button>`).join("") + `</div>`;
}
function bindThemePicker(root) {
  $$("[data-th]", root).forEach(x => x.onclick = () => { const was = S.theme; S.theme = x.dataset.th; save(); applyTheme();
    const tp = stack[stack.length - 1]; const rk = t => t === "qmushaf" ? 1 : t === "qoida" ? 2 : 0; if (rk(was) !== rk(S.theme) && tp && (tp.fn === vSura || tp.fn === vPage || tp.fn === vMushaf || tp.fn === vQoida)) { const pp = tp.fn === vMushaf && M ? [M.p, M.s, M.a] : tp.fn === vQoida && QD ? [pageOf(QD.s, qdTop()), QD.s, qdTop()] : null; closeSheet(); if (pp) stack[stack.length - 1] = { fn: vPage, args: pp }; render(0); } $$("[data-th]", root).forEach(y => y.classList.toggle("on", y === x)); });
}
function mushafPicker() {
  return `<div class="mpick">` + MUSHAFS.map(m => `<button data-ms="${m[0]}" class="${S.mushaf === m[0] ? "on" : ""}"><span class="mp-ar ms-${m[0]}">بِسْمِ ٱللَّهِ</span><b>${m[1]}</b><small>${m[2]}</small></button>`).join("") +
    `</div><div class="hint">Qozon/Hind-Pok uslubida rangli tajvid ko'rsatilmaydi.</div>`;
}
function bindMushafPicker(root, onChange) {
  $$("[data-ms]", root).forEach(x => x.onclick = () => {
    S.mushaf = x.dataset.ms; save(); applyTheme();
    $$("[data-ms]", root).forEach(y => y.classList.toggle("on", y === x)); if (onChange) onChange();
  });
}

// Faqat arabcha matn — mushaf kabi uzluksiz o'qish
function mushafHtml(s) {
  return `<div class="mushaf">` + cur.verses.map(v => {
    const aw = ayahWords(s, v, false), pm = v.verse_number > 1 ? pageStartAt(s, v.verse_number) : 0;
    return (pm ? `<span class="pgmark-in">${pm}</span>` : "") + `<span class="ma ${aw.fallbackFont ? "ar-amiri" : ""}" id="a${v.verse_number}" data-n="${v.verse_number}">${aw.html}</span>`;
  }).join(" ") + `</div><div class="note" style="text-align:center">So'zni bosing — ma'nosi chiqadi. ﴿ ﴾ raqamini bosing — tinglash, tafsir, tarjima.</div>`;
}
function ayahMenu(s, n) {
  const bm = isBookmarked(s, n);
  const tr = cyr2lat(splitEnc(S.tr_key, cur.tr[n]).main);
  openSheet(`<h3>${esc(SURAS[s - 1][0])}, ${n}-oyat</h3>${tr ? `<div class="tafsir-text" style="margin-bottom:12px">${esc(tr)}</div>` : ""}
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
      <button class="btn" data-m="play">▶ Tinglash</button><button class="btn out" data-m="tafsir">📖 Tafsir</button>
      <button class="btn out" data-m="note">✎ Eslatma</button><button class="btn out" data-m="bm">${bm ? "★ Saqlangan" : "☆ Saqlash"}</button></div>`, (b) => {
    $$("[data-m]", b).forEach(x => x.onclick = () => {
      const m = x.dataset.m;
      if (m === "play") { closeSheet(); startPlayer(s, n); }
      else if (m === "tafsir") showTafsir(s, n, store.get("tafsirKey", NATIVE ? "uzbek_mokhtasar" : "uzbek_sadiq"));
      else if (m === "note") editNote(s, n);
      else if (m === "bm") { toggleBookmark(s, n); toast(isBookmarked(s, n) ? "Saqlandi" : "O'chirildi"); closeSheet(); }
    });
  });
}

function bindReader(rd, s) {
  rd.onclick = (e) => {
    const btn = e.target.closest("[data-act]");
    const ay = e.target.closest("[data-n]");
    LAST_AY = ay;
    if (btn && ay) {
      const n = +ay.dataset.n, act = btn.dataset.act;
      if (act === "menu") ayahMenu(s, n);
      else if (act === "play") startPlayer(s, n);
      else if (act === "tafsir") showTafsir(s, n, store.get("tafsirKey", NATIVE ? "uzbek_mokhtasar" : "uzbek_sadiq"));
      else if (act === "note") editNote(s, n);
      else if (act === "bm") { toggleBookmark(s, n); const on = isBookmarked(s, n); btn.classList.toggle("on", on); btn.textContent = on ? "★" : "☆"; toast(on ? "Saqlandi" : "O'chirildi"); }
      return;
    }
    const w = e.target.closest(".w");
    if (w && ay) showWord(s, +ay.dataset.n, +w.dataset.i, w);
  };
}

function showWord(s, n, i, el, quiet) {
  const v = cur.verses.find(x => x.verse_number === n); if (!v) return;
  $$(".w.sel").forEach(x => x.classList.remove("sel")); el.classList.add("sel");
  if (v.__plain !== undefined) {
    const t = v.__plain.split(/\s+/).filter(Boolean)[i];
    openSheet(`<div class="word-pop"><div class="wbig">${esc(t)}</div><button class="btn" id="wsay">🔊 Tinglash</button></div>`, () => $("#wsay").onclick = () => speak(t));
    return;
  }
  const w = v.words[i];
  let wi = 0; for (let k = 0; k < i; k++) if (v.words[k].char_type_name !== "end") wi++;
  const uz = uzOf(w.en) || null;
  const other = (w.translation && w.translation.text !== uz && w.translation.text) || (w.en !== uz ? w.en : "");
  const otherLang = { english: "inglizcha", russian: "ruscha", uzbek: "o'zbekcha" }[(w.translation && w.translation.language_name) || ""] || "";
  const audio = w.audio_url ? (/^https?:/.test(w.audio_url) ? w.audio_url : "https://audio.qurancdn.com/" + w.audio_url) : null;
  openSheet(`<div class="word-pop"><div class="wbig">${esc(w.text_uthmani)}</div>
    <div class="wtl">${esc(w.transliteration && w.transliteration.text || "")}</div>
    <div class="wmn">${esc(uzShow(uz || other || ""))}</div>
    ${uz && other ? `<div class="alts">${otherLang}: ${esc(other)}</div>` : ""}
    <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">
      <button class="btn" id="wplay">🔊 Tinglash</button>
      <button class="btn ${vocabHas(s, n, wi) ? "out" : ""}" id="wvoc">${vocabHas(s, n, wi) ? "✓ Lug'atimda" : "➕ Lug'atimga qo'shish"}</button></div>
    <div class="note" style="margin-top:12px">${s}-sura, ${n}-oyat, ${wi + 1}-so'z</div></div>
    <div id="wMuf"></div><div id="wSarf"></div><div id="wDet"><div class="loading" style="padding:14px"><div class="spinner"></div></div></div>`, () => {
    if (window.mufInto) mufInto($("#wMuf"), s, n, wi, () => showWord(s, n, i, el, true));
    sarfInto($("#wSarf"), s, n, wi, uz || other);
    setTimeout(() => { const d = $("#wDet"); if (d) { d.innerHTML = wordDetailHtml(s, n, wi, w.text_uthmani, uz || other); bindDetail(d); } }, 30);
    $("#wplay").onclick = () => playWord(audio, w.text_uthmani);
    $("#wvoc").onclick = () => {
      const k = vKey(s, n, wi), all = vocab();
      if (all[k]) { delete all[k]; toast("Lug'atdan olib tashlandi"); }
      else { all[k] = { ar: w.text_uthmani, tl: (w.transliteration && w.transliteration.text) || "", m: uz || other || "", s, n, wi, audio, added: Date.now(), due: Date.now(), iv: 0, ef: 2.5, reps: 0, lapses: 0 }; toast("Lug'atga qo'shildi — «Lug'at» bo'limida takrorlaysiz"); }
      saveVocab(all);
      const on = !!all[k]; const b = $("#wvoc"); b.textContent = on ? "✓ Lug'atimda" : "➕ Lug'atimga qo'shish"; b.classList.toggle("out", on);
      el.classList.toggle("inv", on); updVocabBadge();
    };
    if (!quiet) playWord(audio, w.text_uthmani);
  });
}

function showTafsir(s, n, key) {
  store.set("tafsirKey", key);
  const chips = TAFSIRS.map(t => `<button class="chip ${t[0] === key ? "on" : ""}" data-k="${t[0]}">${t[1]}</button>`).join("");
  openSheet(`<h3>${esc(SURAS[s - 1][0])}, ${n}-oyat tafsiri</h3><div class="chips" style="padding:0 0 10px">${chips}</div><div id="tf"><div class="loading"><div class="spinner"></div></div></div>`, (b) => {
    $$(".chip", b).forEach(c => c.onclick = () => showTafsir(s, n, c.dataset.k));
    getEnc(key, s).then(m => {
      const r = splitEnc(key, m[n]);
      const tf = $("#tf"); if (!tf) return;
      tf.innerHTML = r.note ? `<div class="tafsir-text">${esc(cyr2lat(r.note))}</div><div class="note" style="padding:12px 0 0">Manba: QuranEnc.com</div>`
        : `<div class="empty" style="padding:30px 10px">Bu oyat uchun ushbu manbada alohida izoh yo'q. Boshqa tafsirni tanlab ko'ring.</div>`;
    }).catch(() => { const tf = $("#tf"); if (tf) tf.innerHTML = `<div class="err">Yuklab bo'lmadi. Internetni tekshiring.</div>`; });
  });
}

function readerSettings(s) {
  const seg = (k, opts) => `<div class="seg" data-k="${k}">` + opts.map(o => `<button data-v="${o[0]}" class="${String(S[k]) === String(o[0]) ? "on" : ""}">${o[1]}</button>`).join("") + `</div>`;
  const tg = (k, l) => `<div class="set toggle"><label>${l}</label><div class="sw ${S[k] ? "on" : ""}" data-t="${k}"></div></div>`;
  openSheet(`<h3>Ko'rinish</h3>
    <div class="set"><label>Oyatga o'tish</label><div style="display:flex;gap:8px"><input class="search" id="gotoN" type="number" min="1" max="${SURAS[s - 1][2]}" placeholder="1–${SURAS[s - 1][2]}"><button class="btn" id="gotoB">O'tish</button></div></div>
    <div class="set"><label>Oraliqni takrorlash (yod olish uchun)</label>
      <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
        <input class="search" id="rFrom" type="number" min="1" value="1" style="width:72px"> –
        <input class="search" id="rTo" type="number" min="1" value="${Math.min(5, SURAS[s - 1][2])}" style="width:72px">
        <select id="rTimes" style="width:auto;flex:1">${[2, 3, 5, 7, 10, 20].map(n => `<option value="${n}" ${n === 3 ? "selected" : ""}>${n} marta</option>`).join("")}</select></div>
      <button class="btn" id="rGo" style="width:100%;margin-top:8px">▶ Takrorlashni boshlash</button>
      <div class="hint">Masalan, 1–5-oyatlar ketma-ket o'qiladi va bu guruh 3 marta aylantiriladi. Har oyatni alohida takrorlash soni Sozlamalarda.</div></div>
    <div class="set"><label>Qori ovozini telefonga yuklash</label><button class="btn out" id="dlAud" style="width:100%">⬇ Shu suraning audiosini yuklab olish</button>
      <div class="hint" id="dlAudInfo">Yuklangandan keyin internetsiz tinglanadi. Qori: ${esc((RECITERS.find(r => r[0] === S.reciter) || ["", ""])[1])}</div></div>
    <div class="set"><label>Mavzu</label>${themePicker()}</div>
    <div class="set"><label>Yozuv uslubi (xat)</label>${mushafPicker()}</div>
    ${tg("arOnly", "Faqat arabcha matn (mushaf ko'rinishi)")}
    ${tg("pageMode", "Sahifalab o'qish (Madina mushafi sahifalari)")}
    ${tg("vhl", "Lug'atimdagi so'zlarni rang bilan ajratish")}<div class="hint" style="margin:-4px 0 8px"><span class="vlg learn">o'rganilayotgan</span> · <span class="vlg known">yodlangan</span></div>
    ${tg("tajweed", "Rangli tajvid")}<div class="set" style="padding-top:0"><button class="btn out" id="tjLeg">Tajvid ranglari nimani bildiradi?</button></div>
    ${tg("wbw", "So'zma-so'z tarjima")}${tg("translit", "Talaffuz (lotincha o'qilishi)")}${tg("showTr", "Oyat tarjimasi")}
    <div class="set"><label>Harf o'lchami (tez tanlash)</label><div class="seg" id="szPre"><button data-a="30" data-t="16">Oddiy</button><button data-a="44" data-t="20">Katta</button><button data-a="60" data-t="24">👓 Juda katta</button><button data-a="80" data-t="30">Eng katta</button></div></div>
    <div class="set"><label>Arabcha harf o'lchami: <span id="arv">${S.ar}</span></label><input type="range" min="22" max="96" value="${S.ar}" id="arR"></div>
    <div class="set"><label>Tarjima harf o'lchami: <span id="trv">${S.tr}</span></label><input type="range" min="13" max="36" value="${S.tr}" id="trR"></div>
    <div class="set"><label>Tarjima</label>${seg("tr_key", TRANSLATIONS)}</div>
    <div class="set"><label>So'zma-so'z tili</label>${seg("wbwLang", [["uz", "O'zbekcha"], ["ru", "Ruscha"], ["en", "Inglizcha"]])}</div>
    <div class="set"><label>Yozuv</label>${seg("script", [["lat", "Lotin"], ["cyr", "Kirill"]])}</div>`, (b) => {
    let dirty = false;
    $$(".sw", b).forEach(x => x.onclick = () => { S[x.dataset.t] = !S[x.dataset.t]; x.classList.toggle("on"); save(); dirty = true; });
    $$(".seg", b).forEach(g => $$("button", g).forEach(x => x.onclick = () => { S[g.dataset.k] = x.dataset.v; $$("button", g).forEach(y => y.classList.toggle("on", y === x)); save(); dirty = true; }));
    $("#arR").oninput = e => { S.ar = +e.target.value; $("#arv").textContent = S.ar; applyTheme(); save(); };
    $("#trR").oninput = e => { S.tr = +e.target.value; $("#trv").textContent = S.tr; applyTheme(); save(); };
    $$("#szPre button", b).forEach(x => x.onclick = () => { S.ar = +x.dataset.a; S.tr = +x.dataset.t; $("#arR").value = S.ar; $("#arv").textContent = S.ar; $("#trR").value = S.tr; $("#trv").textContent = S.tr; applyTheme(); save(); dirty = true; });
    if (!NATIVE) { const e = $("#dlAud"); if (e) e.closest(".set").remove(); } else $("#dlAud").onclick = () => downloadSuraAudio(s);
    bindMushafPicker(b, () => { dirty = true; });
    bindThemePicker(b);
    $("#tjLeg").onclick = () => { closeSheet(); setTimeout(tajweedLegend, 50); };
    $("#rGo").onclick = () => {
      const max = SURAS[s - 1][2];
      let f = Math.max(1, Math.min(max, +$("#rFrom").value || 1)), t = Math.max(1, Math.min(max, +$("#rTo").value || f));
      if (t < f) [f, t] = [t, f];
      closeSheet(); startRange(s, f, t, +$("#rTimes").value);
    };
    $("#gotoB").onclick = () => { const n = +$("#gotoN").value; if (n >= 1 && n <= SURAS[s - 1][2]) { closeSheet(); const el = $("#a" + n); if (el) view.scrollTop = el.offsetTop - 8; } };
    const obs = new MutationObserver(() => {
      if ($("#sheet").classList.contains("hidden")) { obs.disconnect(); if (dirty) { const top = stack[stack.length - 1]; if (top.fn === vSura) { const a = topAyah(); top.args = [s, a]; } if (top.fn === vMushaf && M) top.args = [M.p, M.s, M.a]; render(top.fn === vPage ? view.scrollTop : 0); } }
    });
    obs.observe($("#sheet"), { attributes: true });
  });
}

function topAyah() {
  const els = $$(".ayah, .ma"); const st = view.scrollTop;
  for (const el of els) if (el.offsetTop + el.offsetHeight > st + 10) return +el.dataset.n;
  return 1;
}
let scrollT = 0;
view.addEventListener("scroll", () => {
  clearTimeout(scrollT);
  scrollT = setTimeout(() => {
    const top = stack[stack.length - 1];
    if (top && top.fn === vSura && $(".ayah, .ma")) store.set("last", { s: top.args[0], a: topAyah() });
    else if (top && top.fn === vPage) { const [ps, pa] = PAGES[top.args[0] - 1]; store.set("last", { s: ps, a: pa }); }
  }, 400);
});

// ---------- Audio pleer ----------
const audio = $("#audio");
const player = { s: 0, a: 0, rep: 0, playing: false, range: null };
// Qori ovozi: avval telefondagi fayl, keyin bir nechta server navbat bilan
const ISLAMIC_NET = { Alafasy_128kbps: "ar.alafasy", Husary_128kbps: "ar.husary", Husary_Muallim_128kbps: "ar.husary", Minshawy_Teacher_128kbps: "ar.minshawi", Abdul_Basit_Murattal_192kbps: "ar.abdulbasitmurattal", Maher_AlMuaiqly_64kbps: "ar.mahermuaiqly", Ghamadi_40kbps: "ar.alafasy" };
const QCOM = { Alafasy_128kbps: "Alafasy/mp3", Husary_128kbps: "Husary/mp3", Husary_Muallim_128kbps: "Husary/mp3", Minshawy_Teacher_128kbps: "Minshawi/Murattal/mp3", Abdul_Basit_Murattal_192kbps: "AbdulBaset/Murattal/mp3" };
function globalAyah(s, a) { let n = 0; for (let i = 0; i < s - 1; i++) n += SURAS[i][2]; return n + a; }
const audioRel = (s, a) => `audio/${S.reciter}/${pad3(s)}${pad3(a)}.mp3`;
function ayahUrls(s, a) {
  const f = pad3(s) + pad3(a), l = [];
  if (NATIVE) { const p = Native.localPath(audioRel(s, a)); if (p) l.push(p); }
  l.push(`https://everyayah.com/data/${S.reciter}/${f}.mp3`);
  if (ISLAMIC_NET[S.reciter]) { l.push(`https://cdn.islamic.network/quran/audio/128/${ISLAMIC_NET[S.reciter]}/${globalAyah(s, a)}.mp3`); l.push(`https://cdn.islamic.network/quran/audio/64/${ISLAMIC_NET[S.reciter]}/${globalAyah(s, a)}.mp3`); }
  if (QCOM[S.reciter]) l.push(`https://verses.quran.com/${QCOM[S.reciter]}/${f}.mp3`);
  return l;
}
function markPlaying(a) {
  $$(".playing").forEach(x => x.classList.remove("playing"));
  const tp = stack[stack.length - 1];
  if (tp && tp.fn === vMushaf && player.s) {
    const me = $(`.mp-page .pg-seg[data-s="${player.s}"] [data-n="${a}"]`);
    if (me) { me.classList.add("playing"); if (S.autoscroll) { const r = me.getBoundingClientRect(), vr = view.getBoundingClientRect(), bh = ($("#mbar") || { offsetHeight: 0 }).offsetHeight; if (r.top < vr.top + bh || r.bottom > vr.bottom) view.scrollTo({ top: view.scrollTop + r.top - vr.top - bh - 8, behavior: "smooth" }); } }
    else if (S.autoscroll) { tp.args = [pageOf(player.s, a), player.s, a]; render(0); }
    return;
  }
  if (tp && tp.fn === vPage && player.s) {
    const p = pageOf(player.s, a);
    if (p !== tp.args[0]) { if (S.autoscroll) { tp.args = [p, player.s, a]; render(0); } return; }
    const pe = $(`.pg-seg[data-s="${player.s}"] [data-n="${a}"]`);
    if (pe) { pe.classList.add("playing"); if (S.autoscroll) { const r = pe.getBoundingClientRect(), vr = view.getBoundingClientRect(); if (r.top < vr.top || r.bottom > vr.bottom) view.scrollTo({ top: pe.offsetTop - 8, behavior: "smooth" }); } }
    return;
  }
  if (tp && tp.fn === vQoida && QD && player.s === QD.s) {
    let qe = $("#a" + a), g = 0; while (!qe && $("#qdNext") && g++ < 30) { $("#qdNext").click(); qe = $("#a" + a); }
    if (qe) { qe.classList.add("playing"); if (S.autoscroll) view.scrollTo({ top: qe.offsetTop - 8, behavior: "smooth" }); }
    return;
  }
  const el = $("#a" + a);
  const top = stack[stack.length - 1];
  if (el && top && top.fn === vSura && top.args[0] === player.s) {
    el.classList.add("playing");
    if (S.autoscroll) { const r = el.getBoundingClientRect(), vr = view.getBoundingClientRect(); if (r.top < vr.top || r.bottom > vr.bottom) view.scrollTo({ top: el.offsetTop - 8, behavior: "smooth" }); }
  }
}
function updPlayer() {
  $("#player").classList.toggle("hidden", !player.s);
  $("#plPlay").innerHTML = player.playing ? "&#9208;" : "&#9654;";
  if (player.s) {
    const r = player.range;
    $("#plInfo").textContent = `${SURAS[player.s - 1][0]} · ${player.a}-oyat` + (S.repeat > 1 ? ` · ${player.rep + 1}/${S.repeat}` : "") +
      (r ? ` · ${r.from}–${r.to}: ${r.loop + 1}/${r.times}-aylanish` : "");
  }
}
function playCur() {
  player.urls = ayahUrls(player.s, player.a); player.ui = 0;
  audio.src = player.urls[0];
  try { audio.playbackRate = S.theme === "qoida" ? (S.qdRate || 1) : 1; } catch (e) {}
  audio.play().then(() => { player.playing = true; updPlayer(); }).catch(() => {});
  markPlaying(player.a); updPlayer();
  if (NATIVE) Native.keepScreenOn(true);
}
function startPlayer(s, a) { player.echo = false; clearTimeout(player.echoT); player.s = s; player.a = a; player.rep = 0; player.range = null; playCur(); }
function startRange(s, from, to, times) { player.s = s; player.a = from; player.rep = 0; player.range = { from, to, times, loop: 0 }; playCur(); toast(`${from}–${to}-oyatlar ${times} marta takrorlanadi`); }
function stopPlayer() { player.echo = false; clearTimeout(player.echoT); $$(".qd-echo").forEach(x => x.remove()); audio.pause(); player.s = 0; player.range = null; player.playing = false; $$(".playing").forEach(x => x.classList.remove("playing")); updPlayer(); if (NATIVE) Native.keepScreenOn(false); }
audio.addEventListener("ended", () => {
  if (player.rep + 1 < S.repeat) { player.rep++; playCur(); return; }
  player.rep = 0;
  if (player.echo) { echoPause(); return; }
  const r = player.range;
  if (r) {
    if (player.a < r.to) { player.a++; playCur(); }
    else if (r.loop + 1 < r.times) { r.loop++; player.a = r.from; playCur(); }
    else { stopPlayer(); toast("Takrorlash tugadi. Barakalla!"); }
    return;
  }
  if (player.a < SURAS[player.s - 1][2]) { player.a++; playCur(); }
  else { stopPlayer(); toast("Sura tugadi"); }
});
audio.addEventListener("error", () => {
  if (!player.s) return;
  if (player.urls && player.ui + 1 < player.urls.length) { player.ui++; audio.src = player.urls[player.ui]; audio.play().catch(() => {}); return; }
  toast(NATIVE ? "Audio yuklanmadi: hech bir serverga ulanib bo'lmadi. Internetni tekshiring yoki surani Wi-Fi'da yuklab oling." : FRAMED ? "Qori ovozi bu havolada ishlamaydi (xavfsizlik cheklovi). To'liq web versiyada ishlaydi." : "Audio yuklanmadi. Internetni tekshiring.");
  player.playing = false; updPlayer();
});
$("#plPlay").onclick = () => { if (player.playing) { audio.pause(); player.playing = false; } else { audio.play(); player.playing = true; } updPlayer(); };
$("#plNext").onclick = () => { if (player.a < SURAS[player.s - 1][2]) { player.a++; player.rep = 0; playCur(); } };
$("#plPrev").onclick = () => { if (player.a > 1) { player.a--; player.rep = 0; playCur(); } };
$("#plStop").onclick = stopPlayer;
$("#plInfo").onclick = () => { if (player.s) openSura(player.s, player.a); };

// ---------- Saqlanganlar ----------
const bms = () => store.get("bookmarks", []);
const isBookmarked = (s, a) => bms().some(b => b.s === s && b.a === a);
function toggleBookmark(s, a) {
  let l = bms();
  if (l.some(b => b.s === s && b.a === a)) l = l.filter(b => !(b.s === s && b.a === a));
  else {
    const t = cur && cur.tr[a] ? cyr2lat(splitEnc(S.tr_key, cur.tr[a]).main) : "";
    l.unshift({ s, a, t: t.slice(0, 120), d: Date.now() });
  }
  store.set("bookmarks", l);
}
const notes = () => store.get("notes", {});
function editNote(s, n) {
  const key = s + ":" + n, cur0 = notes()[key];
  openSheet(`<h3>${esc(SURAS[s - 1][0])}, ${n}-oyatga eslatma</h3>
    <textarea id="noteT" class="search" style="min-height:140px;resize:vertical;font-family:inherit" placeholder="Fikringiz, savolingiz yoki ustozdan eshitgan izoh...">${esc(cur0 ? cur0.t : "")}</textarea>
    <div style="display:flex;gap:8px;margin-top:10px"><button class="btn" id="noteS" style="flex:1">Saqlash</button>${cur0 ? `<button class="btn out" id="noteD">O'chirish</button>` : ""}</div>`, () => {
    const done = () => { closeSheet(); const top = stack[stack.length - 1]; if (top.fn === vSura) { top.args = [s, n]; render(0); } else render(view.scrollTop); };
    $("#noteS").onclick = () => {
      const t = $("#noteT").value.trim(), all = notes();
      if (t) all[key] = { t, d: Date.now() }; else delete all[key];
      store.set("notes", all); toast(t ? "Eslatma saqlandi" : "Eslatma o'chirildi"); done();
    };
    const d = $("#noteD"); if (d) d.onclick = () => { const all = notes(); delete all[key]; store.set("notes", all); toast("Eslatma o'chirildi"); done(); };
  });
}
let savedTab = "pg";
function vSaved() {
  setTitle("Saqlanganlar", false);
  const chips = `<div class="chips" style="padding-top:10px"><button class="chip ${savedTab === "pg" ? "on" : ""}" data-t="pg">🔖 Sahifalar</button><button class="chip ${savedTab === "bm" ? "on" : ""}" data-t="bm">☆ Oyatlar</button><button class="chip ${savedTab === "nt" ? "on" : ""}" data-t="nt">✎ Eslatmalar</button></div>`;
  let body;
  if (savedTab === "pg") {
    const l = pmarks();
    body = !l.length ? `<div class="empty">Hozircha xatcho'p yo'q.<br>Sahifani o'qiyotganda tepadagi 🏷 belgisini bosing.</div>` :
      `<div class="card">` + l.map((b, i) => `<div class="row" data-p="${b.p}"><div class="num">${b.p}</div><div class="rmain">
      <div class="rtitle">${b.p}-sahifa</div><div class="rsub">${esc(SURAS[b.s - 1][0])} ${b.a}-oyat · ${juzOf(b.s, b.a)}-pora · ${new Date(b.d).toLocaleDateString("ru-RU")}</div></div>
      <button class="iconbtn" data-pdel="${i}" style="color:var(--muted)">✕</button></div>`).join("") + `</div>`;
  } else if (savedTab === "bm") {
    const l = bms();
    body = !l.length ? `<div class="empty">Hozircha saqlangan oyat yo'q.<br>Oyat yonidagi ☆ belgisini bosib saqlang.</div>` :
      `<div class="card">` + l.map((b, i) => `<div class="row" data-s="${b.s}" data-a="${b.a}"><div class="num">${b.a}</div><div class="rmain">
      <div class="rtitle">${esc(SURAS[b.s - 1][0])}, ${b.a}-oyat</div><div class="rsub">${esc(b.t)}${b.t.length >= 120 ? "…" : ""}</div></div>
      <button class="iconbtn" data-del="${i}" style="color:var(--muted)">✕</button></div>`).join("") + `</div>`;
  } else {
    const all = notes(), ks = Object.keys(all).sort((a, b) => all[b].d - all[a].d);
    body = !ks.length ? `<div class="empty">Hozircha eslatma yo'q.<br>Oyat yonidagi ✎ belgisini bosib yozing.</div>` :
      `<div class="card">` + ks.map(k => { const [s, a] = k.split(":"); return `<div class="row" data-s="${s}" data-a="${a}"><div class="num">${a}</div><div class="rmain">
      <div class="rtitle">${esc(SURAS[s - 1][0])}, ${a}-oyat</div><div class="rsub" style="white-space:pre-wrap">${esc(all[k].t)}</div></div></div>`; }).join("") + `</div>`;
  }
  view.innerHTML = chips + body;
  $$(".chip[data-t]", view).forEach(c => c.onclick = () => { savedTab = c.dataset.t; render(0); });
  $$(".row", view).forEach(r => r.onclick = (e) => {
    const d = e.target.closest("[data-del]");
    if (d) { const x = bms(); x.splice(+d.dataset.del, 1); store.set("bookmarks", x); render(view.scrollTop); return; }
    const pd = e.target.closest("[data-pdel]");
    if (pd) { const x = pmarks(); x.splice(+pd.dataset.pdel, 1); store.set("pageMarks", x); render(view.scrollTop); return; }
    if (r.dataset.p) { openPage(+r.dataset.p); return; }
    openSura(+r.dataset.s, +r.dataset.a);
  });
}

// ---------- Qidiruv ----------
const AR_STRIP = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;
// Qidiruv uchun soddalashtirish: harakatlar, alif va hamza shakllari olib tashlanadi (Usmoniy imlo farqlari uchun)
const normAr = t => String(t || "").replace(AR_STRIP, "").replace(/[أإآٱاءٰ]/g, "").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/ؤ/g, "و").replace(/ئ/g, "ي").replace(/\s+/g, " ").trim();
const normLat = t => String(t || "").toLowerCase().replace(/[‘’'`ʻʼ]/g, "");
let searchQ = "", searchSeq = 0;
function vSearch() {
  setTitle("Qidiruv", true);
  view.innerHTML = `<div class="pad"><div style="display:flex;gap:8px"><input class="search" id="sq" placeholder="So'z yoki ibora: masalan, sabr, جنة" value="${esc(searchQ)}"><button class="btn" id="sgo">🔍</button></div>
    <div class="note" style="padding:6px 2px 0">Tarjimadan (lotin yoki kirill) yoki arabcha matndan qidiradi. Birinchi qidiruvda barcha suralar internetdan yuklanadi.</div></div>
    <div id="sres"></div>`;
  const go = () => { searchQ = $("#sq").value.trim(); if (searchQ.length >= 2) doSearch(searchQ); };
  $("#sgo").onclick = go;
  $("#sq").onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); $("#sq").blur(); go(); } };
  if (searchQ.length >= 2) doSearch(searchQ); else setTimeout(() => $("#sq").focus(), 100);
}
function doSearch(q) {
  const my = ++searchSeq;
  const isAr = /[\u0600-\u06FF]/.test(q);
  const qn = isAr ? normAr(q) : normLat(q);
  const res = []; let done = 0, next = 1, fail = 0;
  const box = $("#sres");
  const draw = () => {
    if (my !== searchSeq || !$("#sres")) return;
    const head = done < 114 ? `<div class="note"><div class="progress"><div style="width:${done / 114 * 100}%"></div></div>Qidirilmoqda: ${done}/114 sura</div>` :
      `<div class="note">${res.length ? `${res.length} ta oyat topildi${res.length >= 300 ? " (birinchi 300 tasi)" : ""}` : "Hech narsa topilmadi"}${fail ? ` · ${fail} ta sura yuklanmadi` : ""}</div>`;
    $("#sres").innerHTML = head + (res.length ? `<div class="card">` + res.slice().sort((a, b) => a.s - b.s || a.a - b.a).slice(0, 300).map(r =>
      `<div class="row" data-s="${r.s}" data-a="${r.a}"><div class="num">${r.a}</div><div class="rmain"><div class="rtitle">${esc(SURAS[r.s - 1][0])}, ${r.a}-oyat</div>
      <div class="rsub ${isAr ? "rar" : ""}" style="${isAr ? "font-size:20px" : ""}">${esc(r.t)}</div></div></div>`).join("") + `</div>` : "");
    $$("#sres .row").forEach(r => r.onclick = () => openSura(+r.dataset.s, +r.dataset.a));
  };
  const snip = (t, idx, len) => { const a = Math.max(0, idx - 50); return (a > 0 ? "…" : "") + t.slice(a, idx + len + 70) + (idx + len + 70 < t.length ? "…" : ""); };
  const worker = () => {
    if (next > 114 || my !== searchSeq) return Promise.resolve();
    const s = next++;
    if (isAr) {
      (QDATA[s - 1] || []).forEach((r, i) => { if (res.length < 300) { const t = r[0].replace(/\|/g, " "); if (normAr(t).includes(qn)) res.push({ s, a: i + 1, t }); } });
      done++; if (done % 6 === 0 || done === 114) draw(); return Promise.resolve().then(worker);
    }
    return getEnc(S.tr_key, s).then(m => {
      Object.keys(m).forEach(k => {
        if (res.length >= 300) return;
        const r = m[k];
        if (isAr) { const t = normAr(r.arabic_text); if (t.includes(qn)) res.push({ s, a: +k, t: r.arabic_text }); }
        else {
          const raw = splitEnc(S.tr_key, r).main, lat = cyr2lat(raw);
          const ln = normLat(lat), cn = normLat(raw);
          let i = ln.indexOf(qn), src = lat;
          if (i < 0) { i = cn.indexOf(qn); src = raw; }
          if (i >= 0) res.push({ s, a: +k, t: snip(src, i, qn.length) });
        }
      });
    }).catch(() => { fail++; }).then(() => { done++; if (done % 6 === 0 || done === 114) draw(); return worker(); });
  };
  draw();
  Promise.all([worker(), worker(), worker(), worker()]).then(draw);
}

// ---------- O'rganish bo'limi ----------
const LESSONS = [
  ["ا", "1. Arab alifbosi", "28 ta harf, ularning nomi, shakllari va talaffuzi", () => push(vAlphabet)],
  ["بَ", "2. Harakatlar", "Zabar, zer, pesh, sukun, tanvin, shadda, madd", () => push(vHarakat)],
  ["بَا", "3. Bo'g'inlar mashqi", "Harflarni harakat bilan qo'shib o'qish", () => push(vDrill)],
  ["؟", "4. Harflarni tanish — test", "O'zingizni sinab ko'ring", () => push(vQuiz)],
  ["ن", "5. Tajvid qoidalari", "To'g'ri va chiroyli o'qish qoidalari", () => push(vTajweed)],
  ["١", "6. Qisqa suralarni yod olish", "O'rgatuvchi qori bilan, takrorlab", () => push(vMemorize)]
];
function vLearn() {
  setTitle("O'rganish", false);
  view.innerHTML = `<div class="hero"><h3>O'qishni o'rganish yo'li</h3><div class="big">Alifbo → Harakatlar → Bo'g'inlar → Tajvid → Suralar</div>
    <div class="note" style="color:#e6f3ee;padding:6px 0 0">Har kuni 15–20 daqiqa shug'ullaning. Imkon bo'lsa, ustoz yoki imomga o'qib bering — Qur'onni eshitib, takrorlab o'rganish eng to'g'ri yo'l.</div></div>
    <div class="card">` + LESSONS.map((l, i) => `<div class="row" data-i="${i}"><div class="lesson-ic">${l[0]}</div><div class="rmain"><div class="rtitle">${l[1]}</div><div class="rsub">${l[2]}</div></div><span style="color:var(--muted)">›</span></div>`).join("") + `</div>`;
  $$(".row", view).forEach(r => r.onclick = () => LESSONS[+r.dataset.i][3]());
}

const AR_NAMES = ["أَلِف","بَاء","تَاء","ثَاء","جِيم","حَاء","خَاء","دَال","ذَال","رَاء","زَاي","سِين","شِين","صَاد","ضَاد","طَاء","ظَاء","عَيْن","غَيْن","فَاء","قَاف","كَاف","لَام","مِيم","نُون","هَاء","وَاو","يَاء","هَمْزَة"];
function vAlphabet() {
  setTitle("Arab alifbosi", true);
  view.innerHTML = `<div class="note" style="padding-top:12px">Arab yozuvi o'ngdan chapga yoziladi va o'qiladi. Harflar so'z ichida qo'shilib yoziladi, shuning uchun bitta harfning 4 tagacha shakli bor. Harfni bosing — shakllari va talaffuzini ko'rasiz.</div>
    <div class="grid" dir="rtl">` + LETTERS.map((l, i) => `<div class="lt" data-i="${i}"><div class="l">${l[0]}</div><div class="n">${l[1]}</div></div>`).join("") + `</div>`;
  $$(".lt", view).forEach(x => x.onclick = () => letterSheet(+x.dataset.i));
}
function letterSheet(i) {
  const [ch, name, how, conn] = LETTERS[i];
  const Z = "‍";
  let forms;
  if (ch === "ء") forms = [[ch, "Yakka"]];
  else if (!conn) forms = [[ch, "Yakka"], [ch, "Boshida"], [Z + ch, "O'rtada"], [Z + ch, "Oxirida"]];
  else forms = [[ch, "Yakka"], [ch + Z, "Boshida"], [Z + ch + Z, "O'rtada"], [Z + ch, "Oxirida"]];
  const ex = ["َ", "ِ", "ُ"].map(hk => ch === "ا" ? "أ" + hk : ch + hk);
  openSheet(`<div class="word-pop"><div class="wbig">${ch}</div><div class="wmn">${name} <span class="arx">${AR_NAMES[i]}</span></div></div>
    <div class="forms">${forms.map(f => `<div><div class="f">${f[0]}</div><div class="c">${f[1]}</div></div>`).join("")}</div>
    <div class="lesson-p" style="padding:0 0 12px">${esc(how)}${!conn && ch !== "ء" ? "<br><i>Bu harf o'zidan keyingi harfga ulanmaydi.</i>" : ""}</div>
    <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">
      <button class="btn" id="sayName">🔊 Nomi</button>
      ${ex.map((e, k) => `<button class="btn out sayEx" data-t="${e}"><span class="arx">${e}</span> ${["a", "i", "u"][k]}</button>`).join("")}
    </div>
    <div style="display:flex;justify-content:space-between;margin-top:16px">
      <button class="btn out" id="prevL" ${i === 0 ? "disabled" : ""}>← Oldingi</button><button class="btn out" id="nextL" ${i === LETTERS.length - 1 ? "disabled" : ""}>Keyingi →</button></div>`, (b) => {
    $("#sayName").onclick = () => speak(AR_NAMES[i]);
    $$(".sayEx", b).forEach(x => x.onclick = () => speak(x.dataset.t));
    $("#prevL").onclick = () => i > 0 && letterSheet(i - 1);
    $("#nextL").onclick = () => i < LETTERS.length - 1 && letterSheet(i + 1);
    speak(AR_NAMES[i]);
  });
}

function vHarakat() {
  setTitle("Harakatlar", true);
  view.innerHTML = `<div class="note" style="padding-top:12px">Arab yozuvida qisqa unlilar harf ustiga yoki ostiga qo'yiladigan belgilar — <b>harakatlar</b> bilan ko'rsatiladi. Misolni bosing — ovozini eshitasiz.</div>
    <div class="card">` + HARAKAT.map(h => `<div class="hrow"><div class="hx" data-t="${h[3]}">${h[3]}</div><div class="rmain"><div class="rtitle">${h[1]} <span class="arx">ـ${h[0]}</span></div>
      <div class="rsub">${h[2]} O'qilishi: <b>${h[4]}</b></div></div></div>`).join("") + `</div>
    <div class="pad" style="padding-bottom:0"><b>Cho'ziq unlilar (madd harflari)</b></div>
    <div class="card">` + MADD_EXAMPLES.map(m => `<div class="hrow"><div class="hx" data-t="${m[0]}">${m[0]}</div><div class="rmain"><div class="rtitle">${m[1]}</div><div class="rsub">${m[2]} (2 harakat)</div></div></div>`).join("") + `</div>`;
  $$(".hx", view).forEach(x => x.onclick = () => speak(x.dataset.t));
}

let drillH = 0;
function vDrill() {
  setTitle("Bo'g'inlar mashqi", true);
  const H = [["َ", "zabar (a)"], ["ِ", "zer (i)"], ["ُ", "pesh (u)"], ["ً", "tanvin (an)"], ["ٍ", "tanvin (in)"], ["ٌ", "tanvin (un)"], ["ْ", "sukun"], ["َا", "cho'ziq aa"], ["ِي", "cho'ziq ii"], ["ُو", "cho'ziq uu"]];
  const letters = LETTERS.filter(l => l[0] !== "ء");
  const lat = { "Alif": "'", "Bo": "b", "To": "t", "So": "s", "Jim": "j", "Ha": "h", "Xo": "x", "Dol": "d", "Zol": "z", "Ro": "r", "Zay": "z", "Sin": "s", "Shin": "sh", "Sod": "s", "Zod": "z", "Zo": "z", "Ayn": "'", "G'ayn": "g'", "Fa": "f", "Qof": "q", "Kof": "k", "Lom": "l", "Mim": "m", "Nun": "n", "Vov": "v", "Yo": "y" };
  const vow = ["a", "i", "u", "an", "in", "un", "", "aa", "ii", "uu"][drillH];
  view.innerHTML = `<div class="note" style="padding-top:12px">Harakatni tanlang, so'ng bo'g'inni bosib eshiting va ovoz chiqarib takrorlang.</div>
    <div class="chips">` + H.map((h, i) => `<button class="chip ${i === drillH ? "on" : ""}" data-h="${i}"><span class="arx">ـ${h[0]}</span> ${h[1]}</button>`).join("") + `</div>
    <div class="drill" dir="rtl">` + letters.map(l => {
      const base = l[0] === "ا" ? "أ" : l[0];
      const t = drillH === 6 ? "أَ" + base + "ْ" : base + H[drillH][0];
      const r = drillH === 6 ? "a" + (lat[l[1]] || "") : (lat[l[1]] || "") + vow;
      return `<div class="lt" data-t="${t}"><div class="l">${t}</div><div class="n">${r}</div></div>`;
    }).join("") + `</div>`;
  $$(".chip[data-h]", view).forEach(c => c.onclick = () => { drillH = +c.dataset.h; render(0); });
  $$(".lt", view).forEach(x => x.onclick = () => speak(x.dataset.t));
}

let quiz = { score: 0, total: 0 };
function vQuiz() {
  setTitle("Harflarni tanish", true);
  const pool = LETTERS.slice(0, 28);
  const ans = pool[Math.floor(Math.random() * pool.length)];
  const opts = [ans];
  while (opts.length < 4) { const x = pool[Math.floor(Math.random() * pool.length)]; if (!opts.includes(x) && x[1] !== ans[1]) opts.push(x); }
  opts.sort(() => Math.random() - .5);
  view.innerHTML = `<div class="score">To'g'ri javoblar: ${quiz.score} / ${quiz.total}</div>
    <div class="quiz-q">${ans[0]}</div><div class="note" style="text-align:center">Bu qaysi harf?</div>
    <div class="quiz-opts">` + opts.map(o => `<button data-n="${esc(o[1])}">${esc(o[1])}</button>`).join("") + `</div>
    <div class="pad" style="text-align:center"><button class="btn out" id="qReset">Hisobni nolga tushirish</button></div>`;
  let done = false;
  $$(".quiz-opts button", view).forEach(b => b.onclick = () => {
    if (done) return; done = true; quiz.total++;
    if (b.dataset.n === ans[1]) { quiz.score++; b.classList.add("ok"); }
    else { b.classList.add("bad"); $$(".quiz-opts button", view).forEach(x => { if (x.dataset.n === ans[1]) x.classList.add("ok"); }); }
    speak(AR_NAMES[LETTERS.indexOf(ans)]);
    setTimeout(() => { if (stack[stack.length - 1].fn === vQuiz) render(0); }, 1200);
  });
  $("#qReset").onclick = () => { quiz = { score: 0, total: 0 }; render(0); };
}

const TJ_LEGEND = [
  ["ghunnah", "G'unna (2 harakat burundan)"], ["ikhafa", "Ixfo (nunni yashirish)"], ["ikhafa_shafawi", "Ixfo shafaviy (mim + ب)"],
  ["iqlab", "Iqlob (nun → mim)"], ["idgham_ghunnah", "Idg'om g'unna bilan"], ["idgham_wo_ghunnah", "Idg'om g'unnasiz"],
  ["idgham_shafawi", "Idg'om shafaviy (mim + م)"], ["qalaqah", "Qalqala"], ["madda_normal", "Tabiiy madd (2)"],
  ["madda_permissible", "Joiz madd (2, 4, 5)"], ["madda_obligatory", "Vojib madd (4–5)"], ["madda_necessary", "Lozim madd (6)"],
  ["ham_wasl", "Hamzai vasl / o'qilmaydigan harf"]
];
function tajweedLegend() {
  openSheet(`<h3>Rangli tajvid belgilari</h3><div class="note" style="padding:0 0 8px">Qur'on matnidagi rangli harflar qaysi tajvid qoidasi bilan o'qilishini ko'rsatadi.</div>` +
    TJ_LEGEND.map(l => `<div class="hrow" style="padding:9px 2px"><span class="tjdot tj-bg-${l[0]}"></span><div class="rmain">${l[1]}</div></div>`).join("") +
    `<div class="note" style="padding:10px 0 0">Ranglar Quran.com tajvid belgilashi asosida, ilova ichida saqlangan. Qoidalar tafsiloti: O'rganish → Tajvid qoidalari.</div>`);
}
function vTajweed() {
  setTitle("Tajvid qoidalari", true);
  view.innerHTML = `<div class="note" style="padding-top:12px">Tajvid — Qur'onni har bir harfning haqqini berib, to'g'ri va chiroyli o'qish ilmi. Mavzuni bosing.</div>
    <div class="pad" style="padding-bottom:0"><button class="btn out" id="tjL" style="width:100%">🎨 Rangli tajvid belgilari</button></div>
    <div class="card">` + TAJWEED.map((t, i) => `<div class="row" data-i="${i}"><div class="lesson-ic">${i + 1}</div><div class="rmain"><div class="rtitle">${t.t}</div></div><span style="color:var(--muted)">›</span></div>`).join("") + `</div>`;
  $("#tjL").onclick = tajweedLegend;
  $$(".row", view).forEach(r => r.onclick = () => {
    const t = TAJWEED[+r.dataset.i];
    openSheet(`<h3>${t.t}</h3>` + t.p.map(p => `<p class="lesson-p" style="padding:0">${p}</p>`).join(""), (b) => {
      $$(".arx", b).forEach(x => { x.style.cursor = "pointer"; x.onclick = () => speak(x.textContent); });
    });
  });
}

function vMemorize() {
  setTitle("Qisqa suralarni yod olish", true);
  view.innerHTML = `<div class="card"><div class="lesson-p" style="padding:14px">
    <b>Qanday yod olish kerak:</b><br>
    1. Avval oyatning so'zma-so'z ma'nosini o'qing — nima haqida ekanini tushuning.<br>
    2. O'rgatuvchi qorini tinglang (u har oyatni sekin, aniq o'qiydi).<br>
    3. Har oyatni 3–5 marta eshitib, ovoz chiqarib takrorlang.<br>
    4. Keyin ko'rmasdan o'qib ko'ring, so'ng keyingi oyatga o'ting.<br>
    5. Har kuni avval yod olganlaringizni bir marta takrorlang.</div>
    <div class="pad" style="padding-top:0"><button class="btn" id="learnMode" style="width:100%">✓ O'rganish rejimini yoqish</button>
    <div class="note" style="padding:6px 0 0">O'rgatuvchi qori (Husoriy), har oyat 3 martadan takror, so'zma-so'z tarjima va talaffuz yoqiladi.</div></div></div>
    <div class="card">` + SHORT_SURAS.map(i => { const s = SURAS[i - 1]; return `<div class="row" data-s="${i}"><div class="num">${i}</div><div class="rmain"><div class="rtitle">${esc(s[0])}</div><div class="rsub">${s[2]} oyat</div></div><div class="rar">${s[1]}</div></div>`; }).join("") + `</div>`;
  $("#learnMode").onclick = () => { Object.assign(S, { reciter: "Husary_Muallim_128kbps", repeat: 3, wbw: true, translit: true, wbwLang: "uz" }); save(); toast("O'rganish rejimi yoqildi"); };
  $$(".row[data-s]", view).forEach(r => r.onclick = () => openSura(+r.dataset.s));
}

// ---------- Sozlamalar ----------
function vSettings() {
  setTitle("Sozlamalar", false);
  const seg = (k, opts) => `<div class="seg" data-k="${k}">` + opts.map(o => `<button data-v="${o[0]}" class="${String(S[k]) === String(o[0]) ? "on" : ""}">${o[1]}</button>`).join("") + `</div>`;
  const tg = (k, l, hint) => `<div class="set"><div class="toggle"><label>${l}</label><div class="sw ${S[k] ? "on" : ""}" data-t="${k}"></div></div>${hint ? `<div class="hint">${hint}</div>` : ""}</div>`;
  view.innerHTML = `<div class="card">
    <div class="set"><label>Mavzu (fon va ranglar)</label>${themePicker()}</div>
    <div class="set"><label>Arabcha harf o'lchami: <span id="arv">${S.ar}</span></label><input type="range" min="22" max="96" value="${S.ar}" id="arR">
      <div class="ar-line" id="arPrev" style="text-align:center">بِسْمِ ٱللَّهِ</div></div>
    <div class="set"><label>Tarjima harf o'lchami: <span id="trv">${S.tr}</span></label><input type="range" min="13" max="36" value="${S.tr}" id="trR"></div>
    <div class="set"><label>Tarjima yozuvi</label>${seg("script", [["lat", "Lotin"], ["cyr", "Kirill"]])}</div></div>
  <div class="card"><div class="set"><label>Arabcha yozuv uslubi (xat)</label>${mushafPicker()}</div>
    ${tg("arOnly", "Faqat arabcha matn (mushaf ko'rinishi)", "Tarjima va so'zma-so'zsiz, uzluksiz o'qish uchun. O'qish oynasidagi «ع» tugmasi ham shu.")}</div>
  <div class="card">
    <div class="set"><label>Asosiy tarjima</label><select id="trSel">${TRANSLATIONS.map(t => `<option value="${t[0]}" ${S.tr_key === t[0] ? "selected" : ""}>${t[1]}</option>`).join("")}</select></div>
    ${tg("tajweed", "Rangli tajvid", "Tajvid qoidalari harflarda rang bilan ko'rsatiladi")}
    ${tg("showTr", "Oyat tarjimasini ko'rsatish")}
    ${tg("wbw", "So'zma-so'z tarjima", "Har bir arabcha so'z ostida uning ma'nosi")}
    ${tg("translit", "Talaffuz", "So'zning lotincha o'qilishi")}
    <div class="set"><label>So'zma-so'z tili</label>${seg("wbwLang", [["uz", "O'zbekcha"], ["ru", "Ruscha"], ["en", "Inglizcha"]])}
      <div class="hint">O'zbekcha ma'nosi hali tayyor bo'lmagan so'zlar uchun quyidagi til ishlatiladi:</div>
      <div style="margin-top:8px">${seg("wbwFallback", [["ru", "Ruscha"], ["en", "Inglizcha"]])}</div></div></div>
  <div class="card">
    <div class="set"><label>Qori</label><select id="recSel">${RECITERS.map(r => `<option value="${r[0]}" ${S.reciter === r[0] ? "selected" : ""}>${r[1]}</option>`).join("")}</select></div>
    <div class="set"><label>Har oyatni takrorlash</label>${seg("repeat", [[1, "1"], [2, "2"], [3, "3"], [5, "5"], [10, "10"]])}</div>
    ${tg("autoscroll", "Tinglayotganda oyatga avtomatik o'tish")}
    ${tg("immersive", "Faqat arabcha o'qiganda panellarni yashirish (to'liq ekran)")}</div>
  <div class="card">
    <div class="set"><label>Kunlik maqsad (takrorlangan so'zlar)</label>${seg("goal", [[5, "5"], [10, "10"], [20, "20"], [30, "30"], [50, "50"]])}</div>
    <div class="set"><div class="toggle"><label>Kunlik eslatma</label><div class="sw ${S.remOn ? "on" : ""}" id="remSw"></div></div>
      <div style="display:flex;gap:8px;align-items:center;margin-top:8px"><span>Vaqti:</span><input type="time" id="remT" class="search" value="${esc(S.remTime)}" style="width:130px"><button class="btn out" id="remTest">Sinab ko'rish</button></div>
      <div class="hint">Har kuni belgilangan vaqtda o'qish ketma-ketligingiz (🔥 necha kun), bugungi sahifa maqsadi va bitta hadis bilan eslatma keladi.</div></div>
    <div class="set"><label>Yangilanishlar</label>
      <div class="hint" style="margin:0 0 8px">Yangi versiya chiqsa, ilova sizdan "Yangilaymi?" deb so'raydi.</div>
      ${NATIVE ? `<button class="btn out" id="updChk" style="width:100%">🔄 Yangi versiyani tekshirish</button>` : `<div class="toggle"><label>So'ramasdan avtomatik yangilansin</label><div class="sw ${S.autoUpdate ? "on" : ""}" data-t="autoUpdate"></div></div>`}</div>
    <div class="set"><label>Zaxira nusxa</label><div class="hint" style="margin:0 0 8px">Lug'at, eslatmalar, saqlangan oyatlar, kunlik natijalar va sozlamalar bitta faylga saqlanadi. Uni Telegram yoki Google Drive'ga yuborib qo'ying — telefon almashtirsangiz tiklaysiz.</div>
      <div style="display:flex;gap:8px"><button class="btn" id="bkSave" style="flex:1">💾 Saqlash</button><button class="btn out" id="bkLoad" style="flex:1">📂 Tiklash</button></div></div></div>
  <div class="card">
    <div class="set"><label>Internetsiz o'qish</label>
      <div class="hint">Ochilgan suralar telefonda saqlanadi. Hammasini birdaniga yuklab olish mumkin (audio bundan mustasno).</div>
      <button class="btn" id="dlAll" style="margin-top:10px;width:100%">Barcha suralarni yuklab olish</button>
      <div class="progress hidden" id="dlProg"><div style="width:0"></div></div><div class="hint" id="dlInfo"></div></div>
    <div class="set"><label>Saqlangan ma'lumotlar: <span id="cSize">${NATIVE ? Native.cacheSize() : "-"}</span></label><button class="btn out" id="clr">Keshni tozalash</button></div></div>
  <div class="foot">Qur'on O'rgan: so'zma-so'z — web v4.1<br>Mufradot: Rog'ib Isfahoniy, sun'iy intellekt tarjimasi, olim hali tekshirmagan · arabcha matn OpenITI<br>Arabcha matn va so'zlar ma'lumoti: Quran.com · O'zbekcha tarjimalar va tafsir: QuranEnc.com, fawazahmed0/quran-api (Muhammad Sodiq Muhammad Yusuf, Alouddin Mansur, Ruvvod markazi) · Audio: EveryAyah.com · Sarf (morfologiya): Quranic Arabic Corpus (corpus.quran.com, GPL) · Shrift: KFGQPC Uthmanic Script HAFS (Shoh Fahd Qur'on chop etish majmuasi, bepul litsenziya).<br>O'zbekcha so'zma-so'z ma'nolar yordamchi vosita sifatida tayyorlangan; aniq ma'no uchun to'liq tarjima va tafsirga tayaning.</div>`;
  $$(".sw", view).forEach(x => x.onclick = () => { S[x.dataset.t] = !S[x.dataset.t]; x.classList.toggle("on"); save(); });
  $$(".seg", view).forEach(g => $$("button", g).forEach(x => x.onclick = () => {
    const k = g.dataset.k; S[k] = (k === "repeat" || k === "goal") ? +x.dataset.v : x.dataset.v; if (k === "goal") syncNative();
    $$("button", g).forEach(y => y.classList.toggle("on", y === x)); save(); if (k === "theme") applyTheme();
  }));
  $("#arR").oninput = e => { S.ar = +e.target.value; $("#arv").textContent = S.ar; applyTheme(); save(); };
  $("#trR").oninput = e => { S.tr = +e.target.value; $("#trv").textContent = S.tr; applyTheme(); save(); };
  bindMushafPicker(view);
  bindThemePicker(view);
  $("#trSel").onchange = e => { S.tr_key = e.target.value; save(); };
  $("#recSel").onchange = e => { S.reciter = e.target.value; save(); };
  $("#clr").onclick = () => { if (NATIVE) { Native.clearCache(); $("#cSize").textContent = Native.cacheSize(); } for (const k in memo) delete memo[k]; toast("Kesh tozalandi"); };
  $("#dlAll").onclick = downloadAll;
  $("#remSw").onclick = () => { S.remOn = !S.remOn; $("#remSw").classList.toggle("on", S.remOn); save(); applyReminder(); toast(S.remOn ? `Eslatma yoqildi: har kuni ${S.remTime}` : "Eslatma o'chirildi"); };
  $("#remT").onchange = (e) => { S.remTime = e.target.value || "20:00"; save(); applyReminder(); };
  $("#remTest").onclick = () => { syncNative(); if (NATIVE && Native.testReminder) Native.testReminder(); else toast("Faqat telefonda"); };
  if (!NATIVE) {
    const rs = $("#remSw"), rc = rs && rs.closest(".set");
    if (rc) rc.outerHTML = `<div class="set"><label>Kunlik eslatma (06:00)</label>
      <div class="hint" style="margin:0 0 8px">iPhone'da web ilova o'zi bildirishnoma yubora olmaydi. Shuning uchun eslatmani telefon <b>Kalendari</b>ga qo'shamiz: har kuni soat 06:00 da "Qur'on o'qish vaqti" deb eslatadi. Ilovani ochsangiz, 🔥 ketma-ketligingiz ko'rinadi.</div>
      <a class="btn" style="display:block;text-align:center;text-decoration:none" href="eslatma.ics">📅 Kalendarga eslatma qo'shish</a></div>`;
    ["#dlAll", "#clr"].forEach(q => { const e = $(q); const c = e && e.closest(".set"); if (c) c.remove(); });
  }
  if ($("#bkSave")) $("#bkSave").onclick = doBackup;
  const uc = $("#updChk"); if (uc) uc.onclick = () => nativeUpdateCheck(true);
  $("#bkLoad").onclick = doRestore;
}

// Bitta suraning audio fayllarini telefonga saqlash
let audBusy = false;
function nativeDownload(url, rel) {
  return new Promise((res, rej) => { const id = "d" + (++cbSeq); cbs[id] = { res, rej }; Native.download(url, rel, id); });
}
function downloadSuraAudio(s) {
  if (!NATIVE) { toast("Faqat telefonda ishlaydi"); return; }
  if (audBusy) { toast("Yuklash davom etmoqda..."); return; }
  audBusy = true;
  const n = SURAS[s - 1][2]; let done = 0, fail = 0, a = 1;
  const info = () => { const el = $("#dlAudInfo"); if (el) el.textContent = `Yuklanmoqda: ${done}/${n}` + (fail ? ` · ${fail} ta xato` : ""); };
  const one = (ai) => {
    const rel = audioRel(s, ai);
    if (Native.localPath(rel)) return Promise.resolve();
    const urls = ayahUrls(s, ai).filter(u => /^https/.test(u));
    const tryAt = (k) => k >= urls.length ? Promise.reject() : nativeDownload(urls[k], rel).catch(() => tryAt(k + 1));
    return tryAt(0);
  };
  const worker = () => { if (a > n) return Promise.resolve(); const ai = a++; return one(ai).catch(() => fail++).then(() => { done++; info(); return worker(); }); };
  info();
  Promise.all([worker(), worker(), worker()]).then(() => {
    audBusy = false;
    toast(fail ? `${SURAS[s - 1][0]}: ${n - fail}/${n} oyat yuklandi` : `${SURAS[s - 1][0]} audiosi yuklandi — endi internetsiz tinglanadi`);
    const el = $("#dlAudInfo"); if (el) el.textContent = fail ? `${n - fail}/${n} yuklandi. Qolganini qayta urinib ko'ring.` : "Yuklandi ✓";
  });
}

let dlBusy = false;
function downloadAll() {
  if (dlBusy) return; dlBusy = true;
  const lang = S.wbwLang === "uz" ? S.wbwFallback : S.wbwLang;
  let done = 0, fail = 0, next = 1;
  const prog = $("#dlProg"); prog.classList.remove("hidden");
  const upd = () => { const p = $("#dlProg div"); if (p) p.style.width = (done / 114 * 100) + "%"; const i = $("#dlInfo"); if (i) i.textContent = `${done} / 114 sura` + (fail ? ` · ${fail} ta xato` : ""); };
  const worker = () => {
    if (next > 114) return Promise.resolve();
    const s = next++;
    return Promise.all([getEnc(S.tr_key, s), getEnc("uzbek_mokhtasar", s)])
      .catch(() => { fail++; }).then(() => { done++; upd(); return worker(); });
  };
  Promise.all([worker(), worker(), worker()]).then(() => {
    dlBusy = false; toast(fail ? "Yuklash tugadi, ba'zilari xato bilan" : "Barcha suralar yuklandi");
    const c = $("#cSize"); if (c && NATIVE) c.textContent = Native.cacheSize();
  });
}

// ---------- Ishga tushirish ----------
applyTheme();
goTab("quran");
updVocabBadge();
setInterval(updVocabBadge, 60000);
if (!store.get("mig_rem6", false)) { S.remOn = true; S.remTime = "06:00"; save(); store.set("mig_rem6", true); }
syncNative(); if (S.remOn) applyReminder();

// ---------- «Qur'on o'qish qoidalari» — boshlovchilar uchun mavzu (v3.5) ----------
// Arabcha (akademik) talaffuzdan o'zbekcha o'qish yozuviga (lotin)
const UZ_SUN = /^(th|dh|sh|t|d|r|z|s|ṣ|ḍ|ṭ|ẓ|l|n)/;
const AR_D = /[ؐ-ًؚ-ٰٟۖ-ۭـٱ]/g;
function uzLatWord(w) {
  let x = w.toLowerCase();
  x = x.replace(/([^-aāiīuū])l-(th|dh|sh|t|d|r|z|s|ṣ|ḍ|ṭ|ẓ|n)/g, (m, a, b) => a + b + "-" + b);
  x = x.replace(/([bcdfghjklmnpqrstvwxyzḥṣḍṭẓʿ])'(?=[bcdfghjklmnpqrstvwxyzḥṣḍṭẓʿ])/g, "$1");
  x = x.replace(/(ṣ|ḍ|ṭ|ẓ|q|gh|kh)ā/g, "$1oo").replace(/(ṣ|ḍ|ṭ|ẓ|q|gh|kh)a/g, "$1o");
  x = x.replace(/(^|[^s])r(r?)ā/g, "$1r$2oo").replace(/(^|[^s])r(r?)a(?!a)/g, "$1r$2o");
  x = x.replace(/ā/g, "aa").replace(/ī/g, "iy").replace(/ū/g, "uu");
  x = x.replace(/dh/g, "z").replace(/th/g, "s").replace(/gh/g, "g‘").replace(/kh/g, "x")
    .replace(/ḥ/g, "h").replace(/ṣ/g, "s").replace(/ḍ/g, "z").replace(/ṭ/g, "t").replace(/ẓ/g, "z").replace(/ʿ/g, "’").replace(/'/g, "’").replace(/w/g, "v");
  return x;
}
function uzLatAyah(tw, aw) {
  let out = "";
  const shorten = () => { out = out.replace(/\s+$/, "").replace(/(aa|oo)$/, m => m[0]).replace(/iy$/, "i").replace(/uu$/, "u"); };
  tw.forEach((w, i) => {
    const arRaw = aw[i] || "", arN = arRaw.replace(AR_D, "");
    const isAllah = /^(و|ف|ب|ل|ت)?(ا|ٱ)?لله/.test(arN) || /^لله/.test(arN);
    let x = w.toLowerCase(), glue = false;
    if (i > 0 && /^l-/.test(x)) { glue = true; x = x.slice(2); const m = x.match(UZ_SUN); x = m ? m[1] + "-" + x : "l-" + x; }
    else if (i > 0 && /^ٱ/.test(arRaw) && /^[aiu]/.test(x)) { glue = true; x = x.slice(1); }
    else if (i === 0 && /^al-/.test(x)) { const r = x.slice(3), m = r.match(UZ_SUN); x = m ? "a" + m[1] + "-" + r : x; }
    let y = uzLatWord(x);
    if (isAllah) {
      const prevV = glue ? out.replace(/\s+$/, "").replace(/(aa|oo|iy|uu)$/, m => m[0]).slice(-1) : (/^(li|bi)l/.test(y) ? "i" : "a");
      y = y.replace(/l?-?la(a)?h/, prevV === "i" ? "llaah" : "llooh");
      if (!glue && /^llooh|^llaah/.test(y)) y = "a" + y;
    }
    if (glue) { shorten(); out += isAllah ? y.replace("-", "") : y; }
    else out += (out ? " " : "") + y;
  });
  const last = (aw[aw.length - 1] || "").replace(AR_D, "");
  out = out.replace(/(\S+)$/, m => {
    if (/ة$/.test(last)) return m.replace(/t(a|i|u)n?$/, "h");
    if (/ا$/.test(last) && /an$/.test(m)) return m.replace(/an$/, "aa");
    if (/(iy|uu|aa|oo)n[aiu]$/.test(m)) return m.slice(0, -1);
    if (/[^aiouy’][aiu]n$/.test(m)) return m.slice(0, -2);
    return m.replace(/([^aiouy’])(a|i|u)$/, "$1");
  });
  return out.charAt(0).toUpperCase() + out.slice(1);
}

const QD_RULES = {
  ghunnah: ["G'unna", "ن yoki م harfi tashdidli (ّ) bo'lsa, ovoz burundan 2 harakat (taxminan 2 barmoq bukish vaqti) cho'zib chiqariladi."],
  ikhafa: ["Ixfo", "Sokin nun (نْ) yoki tanvindan keyin ixfo harflaridan biri kelsa, nun aniq aytilmaydi — yarim yashirin, burundan 2 harakat g'unna bilan o'qiladi."],
  ikhafa_shafawi: ["Ixfo shafaviy", "Sokin mim (مْ) dan keyin ب kelsa, lablar to'liq yopilmay, mim yengil yashirilib, g'unna bilan o'qiladi."],
  iqlab: ["Iqlob", "Sokin nun yoki tanvindan keyin ب kelsa, nun «m» ga aylanadi va g'unna bilan o'qiladi (ustidagi kichik م belgisi shuni bildiradi)."],
  idgham_ghunnah: ["Idg'om g'unna bilan", "Sokin nun yoki tanvindan keyin ي ن م و harflari kelsa, nun keyingi harfga qo'shilib ketadi va burundan g'unna bilan o'qiladi."],
  idgham_wo_ghunnah: ["Idg'om g'unnasiz", "Sokin nun yoki tanvindan keyin ل yoki ر kelsa, nun umuman o'qilmaydi — to'g'ridan-to'g'ri ل/ر ga qo'shiladi, g'unnasiz."],
  idgham_shafawi: ["Idg'om shafaviy", "Sokin mimdan keyin yana م kelsa, ikkalasi bitta tashdidli mim bo'lib, g'unna bilan o'qiladi."],
  idgham_mutajanisayn: ["Idg'om mutajonisayn", "Maxraji bir xil, sifati boshqa ikki harf yonma-yon: birinchisi o'qilmay, ikkinchisiga qo'shiladi (masalan تْ + ط)."],
  idgham_mutaqaribayn: ["Idg'om mutaqoribayn", "Maxraji yaqin ikki harf: birinchisi ikkinchisiga qo'shib o'qiladi (masalan لْ + ر)."],
  qalaqah: ["Qalqala", "ق ط ب ج د harflari sukunli bo'lsa (ayniqsa to'xtaganda), harf «sakrab», aks-sado bilan aniq aytiladi."],
  madda_normal: ["Tabiiy madd", "Madd harfi (ا و ي) cho'ziqlik beradi — 2 harakat cho'zing, ortiqcha emas."],
  madda_permissible: ["Joiz madd", "Madd harfidan keyin keyingi so'z hamza bilan boshlansa yoki oyat oxirida to'xtalsa — 2, 4 yoki 5 harakat cho'ziladi (boshlovchiga: 4)."],
  madda_obligatory: ["Vojib madd", "Madd harfidan keyin shu so'zning o'zida hamza (ء) kelsa — albatta 4–5 harakat cho'ziladi."],
  madda_necessary: ["Lozim madd", "Madd harfidan keyin tashdid yoki doimiy sukun kelsa — 6 harakat to'liq cho'ziladi (eng uzun madd)."],
  ham_wasl: ["Hamzai vasl", "Bu alif (ٱ) faqat so'zdan boshlaganda o'qiladi; oldingi so'zga ulab o'qiganda tushib qoladi."],
  laam_shamsiyah: ["Lomi shamsiya", "«ال» dagi ل o'qilmaydi — keyingi (quyosh) harf tashdid bilan ikki marta aytiladi: ash-shams, an-naas."],
  slnt: ["O'qilmaydigan harf", "Bu harf yozilgan, lekin o'qilmaydi — ovoz chiqarmang."]
};
const QD_ORDER = ["madda_necessary", "madda_obligatory", "madda_permissible", "madda_normal", "ghunnah", "idgham_ghunnah", "idgham_wo_ghunnah", "ikhafa", "iqlab", "idgham_shafawi", "ikhafa_shafawi", "idgham_mutajanisayn", "idgham_mutaqaribayn", "qalaqah", "laam_shamsiyah", "ham_wasl", "slnt"];
function qdAnalyze(str) {
  // TAJ satridan: har bir qoida qaysi so'zlarda uchragani
  const found = {}; if (!str) return found;
  let wi = 0, inW = false, code = null, seg = "";
  const words = (tajWords(str) || []);
  for (let i = 0; i < str.length; i++) {
    const c = str[i];
    if (c === "{") { code = TAJ_CODES[str.charCodeAt(i + 1) - 97] || null; seg = ""; i++; continue; }
    if (c === "}") { if (code) { const w = Math.max(0, wi - (inW ? 0 : 1)); (found[code] = found[code] || []); if (!found[code].some(x => x.w === w)) found[code].push({ w, t: seg }); } code = null; continue; }
    if (/\s/.test(c)) { if (inW) { wi++; inW = false; } continue; }
    if (AR_LETTER.test(c) || /[ً-ٰۖ-ۭ]/.test(c)) inW = true;
    if (code) seg += c;
  }
  Object.values(found).forEach(l => l.forEach(x => x.html = words[x.w] || esc(x.t)));
  return found;
}
function qdAllah(aw, lat) {
  // Lafzulloh: oldingi harakatga qarab qalin yoki ingichka
  const out = [], AD = /[ؐ-ًؚ-ٰٟۖ-ۭـ]/g;
  aw.forEach((w, i) => { const b = w.replace(AD, ""); if (/^(و|ف|ب|ل|ت)?(ا|ٱ)?لله$|^لله$|^(و|ف)?لله$/.test(b) || /^(و|ف|ب|ل|ت)?ٱ?للَّه/.test(w.replace(/[ً-ِْ-ٟ]/g, ""))) out.push(w); });
  if (!out.length) return "";
  const thin = /llaah/.test(lat), thick = /llooh/.test(lat);
  return `<div class="qd-r"><span class="qd-nm">Lafzulloh (اللّٰه)</span><span class="qd-w" dir="rtl">${out.map(esc).join(" ")}</span><div class="qd-ex">${thick && thin ? "Bu oyatda ikkala holat bor: oldingi harf zammali/fathali bo'lsa «Alloh» qalin (o kabi), kasrali bo'lsa «Allaah» ingichka o'qiladi." : thin ? "Oldidagi harf kasrali (i) — shuning uchun «Allaah» ingichka (tarqiq) o'qiladi." : "Oldidagi harf fatha/zammali yoki so'z boshida — «Alloh» qalin, og'iz to'la (tafxim) o'qiladi."}</div></div>`;
}
let QD = null;
function qdCard(s, n) {
  const r = (QDATA[s - 1] || [])[n - 1]; if (!r) return "";
  const aw = r[0].split("|"), tw = r[1].split("|");
  const taj = window.TAJ && TAJ[s - 1] ? TAJ[s - 1][n - 1] : "";
  let ar = tajWords(taj); if (!ar || ar.length !== aw.length) ar = aw.map(esc);
  const lat = uzLatAyah(tw, aw), cyr = lat2cyr(lat);
  const f = qdAnalyze(taj), codes = QD_ORDER.filter(c => f[c]);
  const rules = codes.map(c => `<div class="qd-r"><span class="qd-nm"><span class="tjdot tj-bg-${c}"></span>${QD_RULES[c][0]}</span><span class="qd-w" dir="rtl">${f[c].slice(0, 6).map(x => `<b class="qd-wd">${x.html}</b>`).join(" ")}</span><div class="qd-ex">${QD_RULES[c][1]}</div></div>`).join("");
  const lw = lat.split(" ").pop(), last = lw.includes("-") ? "…" + lw.split("-").pop() : lw;
  const al = qdAllah(aw, lat);
  const nRules = codes.length + (al ? 1 : 0);
  const lvl = nRules <= 2 ? ["oson", "🟢 Oson"] : nRules <= 5 ? ["orta", "🟡 O'rtacha"] : ["qiyin", "🔴 Qoidalar ko'p"];
  const bm = isBookmarked(s, n);
  return `<div class="ayah qd-card" id="a${n}" data-n="${n}" data-s="${s}">
    <div class="ayah-head"><span class="key">${s}:${n}</span><span class="qd-lvl ${lvl[0]}">${lvl[1]}</span>
      <button class="iconbtn" data-act="play" title="Tinglash">▶</button>
      <button class="iconbtn ${bm ? "on" : ""}" data-act="bm" title="Saqlash">${bm ? "★" : "☆"}</button></div>
    <div class="qd-ar" dir="rtl">${ar.map((h, i) => `<span class="w" data-i="${i}"><span class="wa">${h}</span></span>`).join(" ")} <span class="end">﴿${arDigits(n)}﴾</span>${sajdaMark(s, n)}</div>
    <div class="qd-tl"><span class="qd-lb">Lotin</span>${esc(lat)}</div>
    <div class="qd-tl cyr"><span class="qd-lb">Кирилл</span>${esc(cyr)}</div>
    <details class="qd-an" ${QD && QD.open ? "open" : ""}><summary>📘 Tajvid tahlili — ${nRules} ta qoida</summary>
      ${rules}${al}
      <div class="qd-r tip"><span class="qd-nm">⏸ Vaqf (to'xtash)</span><div class="qd-ex">Oyat oxirida to'xtaganda oxirgi so'zni <b>«${esc(last)}»</b> deb, oxirgi harakatsiz (sukun bilan) tugatiladi. Tanvinli «-an» esa «-aa» bo'ladi, «ة» esa «h» deb o'qiladi.</div></div>
      ${nRules === 0 ? `<div class="qd-ex">Bu oyatda alohida tajvid qoidasi yo'q — harflarni aniq va shoshilmay o'qing.</div>` : ""}
    </details></div>`;
}
const QD_TIPS = [
  ["🎧", "Avval tinglang, keyin takrorlang", "Har oyatni ▶ bilan 2–3 marta tinglang, so'ng qorini to'xtatib o'zingiz ovoz chiqarib o'qing. Sozlamalar → Takrorlash sonini 3 qilib qo'ying."],
  ["🔤", "Arab harflarini mustahkamlang", "Transkripsiya — faqat yordamchi. Arab harflarida aniq ko'rsatilmagan tovushlar (ع ح ق ص ض ط ظ) lotin/kirill yozuvida to'liq aks etmaydi. O'rganish → Alifbo bo'limidan boshlang."],
  ["🐢", "Sekin va oz-ozdan", "Kuniga 5–10 oyat yetarli. Tez o'qishdan ko'ra to'g'ri o'qish muhim. Qisqa suralardan (Fotiha, 114 → 103) boshlang."],
  ["🎨", "Bir vaqtda bitta qoida", "Avval faqat madd (cho'zish) va g'unnaga e'tibor bering. O'zlashtirgach, ixfo, idg'om, iqlobga o'ting. Ranglar qaysi harfda qoida borligini ko'rsatadi."],
  ["🗣", "Ovoz chiqarib o'qing", "Ichingizda emas, eshitiladigan qilib o'qing — til va lab harflarni to'g'ri chiqarishga o'rganadi."],
  ["👳", "Ustozga eshittiring", "Tajvidni kitobdan to'liq o'rganib bo'lmaydi. Haftada bir marta masjid imomi yoki qoriga o'qib bering — xatolarni u tuzatadi."],
  ["📅", "Har kuni, bir xil vaqtda", "Bomdoddan keyin 10 daqiqa — eng barakali odat. Ilova 06:00 da eslatadi, ketma-ketlikni uzmang."],
  ["🤲", "Niyat va sabr", "«Qur'onni qiynalib, duduqlanib o'qigan kishiga ikki ajr bor» (Buxoriy, Muslim). Qiynalish — ajrning bir qismi."]
];
function qoidaTips() {
  openSheet(`<h3>Boshlovchilarga maslahatlar</h3>` + QD_TIPS.map(t => `<div class="qd-tip"><span class="qd-ti">${t[0]}</span><div><b>${t[1]}</b><div class="qd-ex">${t[2]}</div></div></div>`).join("") +
    `<h3 style="margin-top:14px">Harakat (cho'zish o'lchovi)</h3><div class="qd-ex">1 harakat — barmoqni bir marta bukish vaqti. Tabiiy madd 2, joiz 4, vojib 4–5, lozim 6 harakat.</div>
    <h3 style="margin-top:14px">Ranglar</h3>` + QD_ORDER.filter(c => c !== "slnt").map(c => `<div class="hrow" style="padding:6px 2px"><span class="tjdot tj-bg-${c}"></span><div class="rmain">${QD_RULES[c][0]}</div></div>`).join(""));
}
function vQoida(s, a) {
  s = Math.max(1, Math.min(114, s | 0)); a = Math.max(1, a | 0);
  const tot = SURAS[s - 1][2];
  QD = { s, from: Math.max(1, a - 0), to: 0, open: QD ? QD.open : store.get("qdOpen", true) };
  setTitle(SURAS[s - 1][0], true, { icon: "Aa", fn: () => readerSettings(s) }, { icon: "💡", fn: qoidaTips });
  view.innerHTML = `<div class="qd-top"><div class="qd-ttl">Qur'on o'qish qoidalari</div><div class="qd-sub">${esc(SURAS[s - 1][0])} · ${tot} oyat · har oyat: arabcha, lotin, kirill va tajvid tahlili</div>
    <div class="qd-btns"><button class="btn" id="qdEcho">🎧 Tinglab takrorla</button><button class="btn out" id="qdRate">🐢 ${(S.qdRate || 1) === 1 ? "1×" : S.qdRate + "×"}</button></div><div class="qd-btns"><button class="btn out" id="qdTips">💡 Maslahatlar</button><button class="btn out" id="qdAll">${QD.open ? "Tahlilni yig'ish" : "Tahlilni ochish"}</button></div></div>
    ${s !== 1 && s !== 9 && QD.from === 1 ? `<div class="qd-card qd-bsm"><div class="qd-ar" dir="rtl">بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ</div><div class="qd-tl"><span class="qd-lb">Lotin</span>Bismillaahir-rohmaanir-rohiym</div><div class="qd-tl cyr"><span class="qd-lb">Кирилл</span>${lat2cyr("Bismillaahir-rohmaanir-rohiym")}</div></div>` : ""}
    <div id="qdList"></div><div class="pad" id="qdMore"></div>`;
  const more = () => {
    const end = Math.min(tot, (QD.to || QD.from - 1) + 15);
    let h = ""; for (let n = (QD.to || QD.from - 1) + 1; n <= end; n++) h += qdCard(s, n);
    $("#qdList").insertAdjacentHTML("beforeend", h); QD.to = end;
    $("#qdMore").innerHTML = end < tot ? `<button class="btn" id="qdNext" style="width:100%">Keyingi oyatlar (${end + 1}–${Math.min(tot, end + 15)})</button>`
      : s < 114 ? `<button class="btn" id="qdNextS" style="width:100%">Keyingi sura: ${esc(SURAS[s][0])} ›</button>` : "";
    const nb = $("#qdNext"); if (nb) nb.onclick = more;
    const ns = $("#qdNextS"); if (ns) ns.onclick = () => { stack[stack.length - 1] = { fn: vQoida, args: [s + 1, 1] }; vQoida(s + 1, 1); view.scrollTop = 0; };
  };
  more();
  $("#qdTips").onclick = qoidaTips;
  $("#qdEcho").onclick = () => { const st = qdTop(); startPlayer(s, st); player.echo = true; toast("Qori o'qiydi → keyin siz takrorlaysiz"); };
  $("#qdRate").onclick = (e) => { const L = [1, 0.85, 0.75, 0.6], i = (L.indexOf(S.qdRate || 1) + 1) % L.length; S.qdRate = L[i]; save(); try { audio.playbackRate = S.qdRate; } catch (x) {} e.target.textContent = "🐢 " + S.qdRate + "×"; toast("Qiroat tezligi: " + S.qdRate + "×"); };
  $("#qdAll").onclick = (e) => { QD.open = !QD.open; store.set("qdOpen", QD.open); $$(".qd-an", view).forEach(d => d.open = QD.open); e.target.textContent = QD.open ? "Tahlilni yig'ish" : "Tahlilni ochish"; };
  view.onscroll = () => { const nb = $("#qdNext"); if (nb && view.scrollTop + view.clientHeight > view.scrollHeight - 600) more(); };
  view.onclick = (e) => {
    const card = e.target.closest(".qd-card[data-n]"); if (!card) return;
    const n = +card.dataset.n, b = e.target.closest("[data-act]");
    if (b && b.dataset.act === "play") { startPlayer(s, n); return; }
    if (b && b.dataset.act === "bm") { toggleBookmark(s, n); const on = isBookmarked(s, n); b.classList.toggle("on", on); b.textContent = on ? "★" : "☆"; return; }
    const w = e.target.closest(".qd-ar .w"); if (w) { if (!cur || cur.s !== s || !cur.verses) cur = { s, verses: localVerses(s) || [], tr: {}, hasUz: true, lang: "uz", apiLang: "english", trErr: false }; LAST_AY = card; showWord(s, n, +w.dataset.i, w); }
  };
  if (a > 1) setTimeout(() => { const el = $("#a" + a); if (el) view.scrollTop = el.offsetTop - 60; }, 0);
}

function qdTop() { const els = $$(".qd-card[data-n]", view); for (const el of els) if (el.getBoundingClientRect().bottom > 80) return +el.dataset.n; return QD ? QD.from : 1; }
function echoPause() {
  const s = player.s, a = player.a, d = isFinite(audio.duration) && audio.duration > 0 ? audio.duration / (audio.playbackRate || 1) : 6;
  let left = Math.min(90, Math.max(4, Math.round(d * 1.3 + 2)));
  const el = $("#a" + a); let box = null;
  if (el) { box = document.createElement("div"); box.className = "qd-echo"; const cy = el.querySelector(".qd-tl.cyr"); if (cy) cy.after(box); else el.appendChild(box); }
  const next = () => { if (box) box.remove(); if (!player.echo || player.s !== s) return; if (a < SURAS[s - 1][2]) { player.a = a + 1; playCur(); } else { stopPlayer(); toast("Sura tugadi. Barakalla! 🤲"); } };
  const tick = () => {
    if (!player.echo || player.s !== s || player.a !== a) { if (box) box.remove(); return; }
    if (box) box.innerHTML = `<span>🗣 Endi siz o'qing…</span><b>${left}</b><button class="btn out" data-echo="1">Keyingisi ›</button>`;
    if (left-- <= 0) { next(); return; }
    player.echoT = setTimeout(tick, 1000);
  };
  if (box) box.onclick = (e) => { e.stopPropagation(); if (e.target.dataset.echo) { clearTimeout(player.echoT); next(); } };
  player.playing = false; updPlayer(); tick();
}

// ---------- O'qish ichida tez tanlash: sura / sahifa / pora (v3.6) ----------
function NAV_FNS() { return [vSura, vPage, vMushaf, vQoida]; }
function navCur() {
  const t = stack[stack.length - 1]; let s = 1, a = 1;
  if (t.fn === vPage) { const p = t.args[0] || 1; [s, a] = t.args[1] ? [t.args[1], t.args[2] || 1] : PAGES[p - 1]; }
  else if (t.fn === vMushaf) { if (M && M.s) { s = M.s; a = M.a || 1; } else { const p = t.args[0] || 1; [s, a] = PAGES[p - 1]; } }
  else if (t.fn === vQoida) { s = QD ? QD.s : t.args[0]; a = typeof qdTop === "function" ? qdTop() : 1; }
  else if (t.fn === vSura) { s = t.args[0]; a = t.args[1] || 1; }
  return { s, a, p: pageOf(s, a), j: juzOf(s, a) };
}
function navGo(fn, args) { closeSheet(); if (AS.on) asStop(); stack[stack.length - 1] = { fn, args }; render(0); }
function navSheet(tabSel) {
  const c = navCur(), t = tabSel || store.get("navTab", "sura");
  openSheet(`<div class="nav-tabs">${[["sura", "Suralar"], ["page", "Sahifa"], ["juz", "Pora (juz)"]].map(x => `<button data-t="${x[0]}" class="${t === x[0] ? "on" : ""}">${x[1]}</button>`).join("")}</div><div id="navBody"></div>`, (b) => {
    const body = $("#navBody", b);
    const show = (k) => {
      store.set("navTab", k); $$(".nav-tabs button", b).forEach(x => x.classList.toggle("on", x.dataset.t === k));
      if (k === "sura") {
        body.innerHTML = `<input class="search" id="navQ" placeholder="Sura nomi yoki raqami…" autocomplete="off"><div class="nav-list" id="navL">${SURAS.map((x, i) => `<div class="row nav-row ${i + 1 === c.s ? "cur" : ""}" data-s="${i + 1}"><div class="num">${i + 1}</div><div class="rmain"><div class="rtitle">${esc(uzShow ? uzShow(x[0]) : x[0])}</div><div class="rsub">${x[2]} oyat · ${pageOf(i + 1, 1)}-sahifa</div></div><div class="rar">${x[1]}</div></div>`).join("")}</div>`;
        const L = $("#navL", body);
        L.onclick = (e) => { const r = e.target.closest("[data-s]"); if (r) navGo(vSura, [+r.dataset.s, 1]); };
        $("#navQ", body).oninput = (e) => { const q = e.target.value.trim().toLowerCase(); $$(".nav-row", L).forEach(r => { const i = +r.dataset.s, x = SURAS[i - 1]; r.style.display = !q || String(i) === q || (x[0] + " " + (uzShow ? uzShow(x[0]) : "")).toLowerCase().includes(q) || x[1].includes(q) ? "" : "none"; }); };
        setTimeout(() => { const cr = $(".nav-row.cur", L); if (cr) cr.scrollIntoView({ block: "center" }); }, 30);
      } else if (k === "page") {
        body.innerHTML = `<div class="nav-pg"><button class="btn out" id="navM">−</button><input id="navP" type="number" inputmode="numeric" min="1" max="604" value="${c.p}"><button class="btn out" id="navPl">+</button></div>
          <input type="range" id="navR" min="1" max="604" value="${c.p}"><div class="nav-pinfo" id="navI"></div>
          <button class="btn" id="navPGo" style="width:100%;margin-top:10px">Shu sahifani ochish</button>`;
        const P = $("#navP", body), R = $("#navR", body);
        const upd = (v) => { v = Math.max(1, Math.min(604, v | 0 || 1)); P.value = v; R.value = v; const [ps, pa] = PAGES[v - 1]; $("#navI", body).textContent = `${SURAS[ps - 1][0]} ${pa}-oyat · ${juzOf(ps, pa)}-pora`; };
        upd(c.p);
        P.oninput = () => upd(+P.value); R.oninput = () => upd(+R.value);
        $("#navM", body).onclick = () => upd(+P.value - 1); $("#navPl", body).onclick = () => upd(+P.value + 1);
        $("#navPGo", body).onclick = () => { const v = +P.value; if (v >= 1 && v <= 604) { const [ps, pa] = PAGES[v - 1]; if (S.pageMode === false && S.theme !== "qmushaf" && S.theme !== "qoida") navGo(vSura, [ps, pa]); else navGo(vPage, [v]); } };
        P.onkeydown = (e) => { if (e.key === "Enter") $("#navPGo", body).click(); };
      } else {
        body.innerHTML = `<div class="nav-juz">${JUZ.map((x, i) => `<button data-j="${i + 1}" class="${i + 1 === c.j ? "cur" : ""}"><b>${i + 1}</b><span>${esc(SURAS[x[0] - 1][0])} ${x[1]}</span></button>`).join("")}</div>`;
        $(".nav-juz", body).onclick = (e) => { const bt = e.target.closest("[data-j]"); if (!bt) return; const [js, ja] = JUZ[+bt.dataset.j - 1]; navGo(vSura, [js, ja]); };
      }
    };
    $$(".nav-tabs button", b).forEach(x => x.onclick = () => show(x.dataset.t));
    show(t);
  });
}
function navBtnUpd() { const nb = $("#topNav"); if (!nb) return; const t = stack[stack.length - 1]; nb.classList.toggle("hidden", !t || !NAV_FNS().includes(t.fn)); }
const _nb = $("#topNav"); if (_nb) _nb.onclick = () => navSheet();
// ---------- "Eshitib tushunish" bo'limi uchun ko'prik (eshit.js) ----------
window.QO = { store, S, save, view: () => view, setTitle, push, pop, render, goTab, openSheet, closeSheet, toast,
  vocab, saveVocab, schedule, dueList, vReview, updVocabBadge, bump, dayKey, playWord, speak, ayahUrls,
  getEnc, splitEnc, uzShow, glossAt, morphOf, morphIndex, cyr2lat, openSura, top: () => stack[stack.length - 1] };
document.addEventListener("click", (e) => { const sj = e.target.closest("[data-act='sajda']"); if (!sj) return; const host = sj.closest("[data-n]"); const card = sj.closest("[data-s]"); let s = card ? +card.dataset.s : 0, n = host ? +host.dataset.n : 0;
  if (!s) { const t = stack[stack.length - 1]; s = t && t.fn === vSura ? t.args[0] : (cur && cur.s) || 0; }
  if (s && n) { e.stopPropagation(); e.preventDefault(); sajdaInfo(s, n); } }, true);

// ---------- Mushaf mavzusi: 2 barmoq bilan harfni kattalashtirish/kichraytirish (v4.0) ----------
(function () {
  let P = null, raf = 0, hintT = 0;
  const on = () => S.theme === "qmushaf" && stack.length && stack[stack.length - 1].fn === vMushaf;
  const dist = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  function hint(v) {
    let h = document.getElementById("pzHint"); if (!h) { h = document.createElement("div"); h.id = "pzHint"; document.body.appendChild(h); }
    h.textContent = "Aa " + v; h.classList.add("on"); clearTimeout(hintT); hintT = setTimeout(() => h.classList.remove("on"), 900);
  }
  function apply(v) {
    if (!P) return;
    // barmoqlar orasidagi oyat joyida qolsin
    const r0 = P.anchor && document.contains(P.anchor) ? P.anchor.getBoundingClientRect().top : null;
    document.documentElement.style.setProperty("--ar", v + "px");
    if (r0 !== null) { const r1 = P.anchor.getBoundingClientRect().top; view.scrollTop += r1 - r0; }
    hint(v);
  }
  view.addEventListener("touchstart", (e) => {
    if (e.touches.length !== 2 || !on()) return;
    const cx = (e.touches[0].clientX + e.touches[1].clientX) / 2, cy = (e.touches[0].clientY + e.touches[1].clientY) / 2;
    const el = document.elementFromPoint(cx, cy);
    P = { d0: dist(e.touches), ar0: S.ar, v: S.ar, anchor: el ? (el.closest(".ma") || el.closest(".mp-page")) : null };
    e.preventDefault();
  }, { passive: false });
  view.addEventListener("touchmove", (e) => {
    if (!P || e.touches.length !== 2) return;
    e.preventDefault(); e.stopPropagation();
    const v = Math.max(22, Math.min(96, Math.round(P.ar0 * dist(e.touches) / P.d0)));
    if (v === P.v) return; P.v = v;
    cancelAnimationFrame(raf); raf = requestAnimationFrame(() => apply(v));
  }, { passive: false });
  const end = (e) => {
    if (!P || (e.touches && e.touches.length >= 2)) return;
    const v = P.v; P = null;
    if (v !== S.ar) { S.ar = v; save(); }
  };
  view.addEventListener("touchend", end); view.addEventListener("touchcancel", end);
})();
})();
