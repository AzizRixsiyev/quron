# Eshitib tushunish Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** "Qur'on O'rgan" ilovasiga Qur'onni quloq bilan tushunishni o'rgatadigan "Eshitib tushunish" bo'limini qo'shish (1-versiya).

**Architecture:** Kurs ma'lumoti oflayn yig'iladi: `tools/course_src.js` (qo'lda yozilgan so'zlar, ma'nolar, namoz matnlari) + `sarf.js` korpusi → `tools/build_course.js` → `eshit_course.js` (window.ESH_COURSE). Mantiq va ekranlar `eshit.js` da; u `app.js` ochgan kichik `window.QO` ko'prigi orqali mavjud lug'at (vocab), takrorlash (schedule, vReview), audio va navigatsiyadan foydalanadi. Taraqqiyot localStorage `eshit` kalitida.

**Tech Stack:** Vanilla JS (ES2017, IIFE), Node 22 (build + testlar), Playwright (Python) — tutun testi, Android build-tools r34 — APK qayta yig'ish.

**Spec:** `docs/superpowers/specs/2026-12-08-eshitib-tushunish-design.md`

## Global Constraints

- Barcha matn o'zbekcha lotin; grammatik atamalarsiz ("o'tgan zamon", "ular").
- Ochko/reyting yo'q; faqat "kun ketma-ket".
- Lotincha o'qilish sukut bo'yicha yashirin (`S.eshTl=false`).
- Internetsiz ishlaydi; faqat so'z audiosi audio.qurancdn.com dan (yo'q bo'lsa TTS).
- Tushunish foizi = o'rganilgan so'z bo'laklari (al- dan tashqari) tokenlari / jami tokenlar; "biladi" = takrorda kamida bir marta "o'rta/oson" (iv ≥ 1).
- Mavjud lug'at, sozlama va zaxira formatlari buzilmaydi.

## Review Focus

1. Lug'atda allaqachon shu kalitli so'z bor — kartochka ikki marta qo'shilmasligi, foydalanuvchi eslatmasi saqlanishi kerak.
2. Internet yo'q — so'z audiosi yuklanmasa TTS ga o'tishi, ekran qotmasligi kerak.
3. Kurs tugadi (barcha so'zlar o'rganilgan) — dars tugmasi "Takrorlash"ga aylanishi kerak, xato chiqmasligi.
4. Kirish testini o'tkazib yuborish yoki yarim yo'lda chiqish — keyin qayta ochilganda holat buzilmasligi.
5. Eski zaxira faylini tiklash — `eshit` holati yo'q bo'lsa ham bo'lim ishlashi.

---

### Task 1: Kurs ma'lumoti (eshit_course.js)
**Files:** Create `tools/course_src.js`, `tools/build_course.js`, `eshit_course.js`, `tools/test_course.js`
**Produces:** `window.ESH_COURSE = { total, items:{id:{ar,m,n,st,ex:[s,a,wi]}}, stages:[[ids],[ids]], namoz:[{id,title,lines:[[{ar,m,it:[ids]}]],s?,a?}] }`
- [ ] Test: har bir kalit korpusda bor; har bandda ma'no, misol joyi; 1-bosqich ≥ 40, 2-bosqich ≥ 250 band; namoz birliklari ≥ 15; ikki bosqich qamrovi ≥ 60%.
- [ ] Build, testni o'tkazish, commit.

### Task 2: Mantiq (eshit.js yadrosi)
**Files:** Create `eshit.js` (`window.ESH_CORE` sof funksiyalar), `tools/test_eshit.js`
**Produces:** `trackQueue(state)`, `nextItems(state, vocab, n)`, `isKnown(card)`, `coverage(state, vocab)`, `quizOptions(id, pool, rnd)`, `placement(answers)`.
- [ ] Testlar: navbat namoz→1→2 tartibida; o'rganilgan band qaytmaydi; qamrov formulasi; variantlarda takror yo'q va to'g'ri javob bor; kurs tugaganda bo'sh ro'yxat.

### Task 3: Ekranlar va ko'prik
**Files:** Modify `app.js` (window.QO, goTab, sozlama), `index.html` (tab, skriptlar), `style.css`; `eshit.js` (vEshit, vEshitTest, vEshitDars, birlik matni, quloq mashqi).
- [ ] Playwright tutun testi: tab ochiladi → test → dars → 5 so'z → quloq mashqi → takror; konsolda xato yo'q.

### Task 4: Chiqarish
**Files:** `sw.js`, `version.json`, `quron.apk`
- [ ] Versiya 3.8 / apk 29; APK ni mavjud APK asosida qayta yig'ish va imzolash; GitHub'ga push; klonlab tekshirish.
