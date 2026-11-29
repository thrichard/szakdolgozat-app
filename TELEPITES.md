# Telepítési és futtatási útmutató – Szakdolgozat Portál

Tóth Richárd – Élményalapú programozás az oktatásban: Modern LMS rendszer fejlesztése MERN stack alapokon
(A szakdolgozat 6.1. alfejezetének kivonata.)

## Előfeltételek

- **Node.js 20.19 vagy újabb** (a Mongoose 9 és a Vite 8 miatt), az npm a Node.js része.
- **MongoDB**: helyi MongoDB Community Server vagy MongoDB Atlas adatbázis-fürt.
- Git (ajánlott).

## 1. A forráskód letöltése és a függőségek telepítése

```bash
git clone https://github.com/thrichard/szakdolgozat-app.git
cd szakdolgozat-app/server
npm install
cd ../client
npm install
```

(A mellékelt ZIP használata esetén a `git clone` lépés elhagyható.)

## 2. Környezeti változók

A `server` mappában a `.env.example` fájlról készíts másolatot `.env` néven, és töltsd ki:

| Változó | Szerep |
|---|---|
| `PORT` | A backend portja (alapértelmezés: 5000; a frontend a `http://localhost:5000` címet hívja). |
| `MONGO_URI` | A MongoDB kapcsolati karakterlánca. Helyi szerver esetén például `mongodb://127.0.0.1:27017/szakdolgozat`, Atlas esetén az Atlas felületén kimásolt karakterlánc. |
| `JWT_SECRET` | A JWT tokenek aláírására használt hosszú, véletlenszerű titkos kulcs. |

MongoDB Atlas esetén a gép IP-címét fel kell venni az Atlas *Network Access* listájára.

## 3. Indítás (két külön terminálban)

```bash
# 1. terminál: backend
cd server
npm start          # vagy: npm run dev (automatikus újraindítás nodemonnal)

# 2. terminál: frontend
cd client
npm run dev
```

- Backend: `http://localhost:5000` (állapotellenőrzés: `http://localhost:5000/api/test`)
- Alkalmazás: **`http://localhost:5173`**

## 4. Az adatbázis feltöltése tesztadatokkal

A seeder szkriptek egy oktatói felhasználót keresnek, ezért előbb **regisztrálj egy felhasználót Tanár szerepkörrel** az alkalmazásban, majd:

```bash
cd server
node seedMaterials.js
node seedQuizzes.js
```

Ezután frissítsd a böngészőt: a Szemeszter Térképen megjelenik a 14 hetes C programozási kurzus tananyaga, a Kvízek oldalon a 14 heti kvíz.

> Figyelem: a `seedQuizzes.js` a teljes kérdéskollekciót törli, ezért friss, tesztcélú adatbázison futtasd.

## 5. Automatikus API-teszt (opcionális)

A projekt főmappájában található `apiTeszt.mjs` a szakdolgozat II. táblázatának API-teszteseteit futtatja le. Futó backend mellett, a főmappában:

```bash
node apiTeszt.mjs
```

A szkript táblázatban írja ki az elvárt és a tényleges eredményeket. A 12. tesztesethez (adatbázishiba) egy második szerverpéldányt indít az 5099-es porton hibás adatbázis-címmel, ezért ez a lépés kb. 10 másodpercig tart. A létrehozott tananyagot és kvízt a végén törli; a három tesztfelhasználó (`apiteszt_..._@teszt.hu`) az adatbázisban marad, ezek kézzel törölhetők.

## 6. Automatikus felületi teszt (opcionális)

A `client/feluletTeszt.mjs` a Playwright segítségével egy valódi Chromium böngészőben ellenőrzi a bejelentkezés utáni átirányítást, a kvízkitöltés utáni XP-megjelenítést és a mobilnézetet, és képernyőképeket ment a projekt főmappájában lévő `teszt-kepernyokepek` mappába. Futó backend és frontend mellett, a `client` mappában:

```bash
npm install -D playwright
npx playwright install chromium
node feluletTeszt.mjs
```
