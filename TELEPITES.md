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
| `PORT` | A backend portja (alapértelmezés: 5000; más port esetén a frontendnek a `client/.env` fájlban a `VITE_API_URL` változóval kell megadni a címet). |
| `MONGO_URI` | A MongoDB kapcsolati karakterlánca. Helyi szerver esetén például `mongodb://127.0.0.1:27017/szakdolgozat`, Atlas esetén az Atlas felületén kimásolt karakterlánc. |
| `JWT_SECRET` | A JWT tokenek aláírására használt hosszú, véletlenszerű titkos kulcs. |
| `TEACHER_INVITE_CODE` | Oktatói meghívókód: a regisztrációs oldalon Tanár szerepkörrel csak ennek megadásával lehet fiókot létrehozni. Ha hiányzik, oktatói regisztráció nem lehetséges (a bemutató tanárt az `npm run seed` hozza létre). Az automatikus tesztek is ezt a kódot használják. |

MongoDB Atlas esetén a gép IP-címét fel kell venni az Atlas *Network Access* listájára.

## 3. Indítás

### Egy kattintással (Windows)

A projekt főmappájában kattints duplán az **`inditas.bat`** fájlra. A szkript:

- ellenőrzi, hogy telepítve van-e a Node.js, és létezik-e a `server/.env` fájl,
- ha hiányoznak, telepíti a szerver és a kliens függőségeit,
- két külön ablakban elindítja a szervert és a klienst,
- néhány másodperc múlva megnyitja az alkalmazást a böngészőben.

A leállításhoz zárd be a SZERVER és a KLIENS ablakot.

### Kézzel (két külön terminálban)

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

A frontend mindig az 5173-as porton indul; ha ez foglalt (például már fut egy példány), a Vite hibaüzenetet ad. Ha a backend nem az 5000-es porton fut, a `client/.env` fájlban add meg a címét: `VITE_API_URL=http://localhost:<port>` (minta: `client/.env.example`).

### Gyakori indítási hibák

| Üzenet | Teendő |
|---|---|
| `Hiányzik a server/.env fájl` | Másold le a `server/.env.example` fájlt `.env` néven, és töltsd ki. |
| `A server/.env fájlból hiányzik: ...` | Pótold a felsorolt változókat a `.env` fájlban. |
| `Az 5000-es port már foglalt` | Már fut egy szerverpéldány: zárd be a másik ablakot/terminált. |
| `Adatbázis csatlakozási hiba (MongoDB Atlas ...)` | Atlas → Network Access: engedélyezd az IP-címed; Atlas → Resume, ha a fürt szünetel; vagy válts a helyi adatbázisra (lásd lent). |
| `Adatbázis csatlakozási hiba (helyi MongoDB-szerver)` | Indítsd el a MongoDB szolgáltatást (Windows: `services.msc` → MongoDB Server → Start). |
| A belépésnél: „A szerver nem érhető el” | Nem fut a backend: indítsd el (`npm start` a server mappában). |

## 4. Az adatbázis feltöltése és a bemutató felhasználók

A `server` mappában egyetlen paranccsal létrehozhatók az állandó bemutató felhasználók, a 14 hetes tananyag és a 14 heti kvíz:

```bash
cd server
npm run seed
```

Bemutató belépési adatok:

| Szerepkör | E-mail | Jelszó |
|---|---|---|
| Oktató | tanar@demo.hu | Demo1234 |
| Hallgató | diak@demo.hu | Demo1234 |

A parancs többször is futtatható: a meglévő bemutató felhasználók jelszavát visszaállítja, a bemutató hallgató eredményeit és XP-jét nullázza, a tananyagokat és a 14 heti kvízt (hetente 5 kérdéssel) újratölti.

A seeder szkriptek külön is futtathatók (`node seedMaterials.js`, `node seedQuizzes.js`); ilyenkor a tartalmat a bemutató tanárhoz, ennek hiányában az első talált oktatóhoz rendelik.

> Megjegyzés: a `seedQuizzes.js` csak a korábbi heti („N. Hét: …”) kvízeket törli a hozzájuk tartozó kérdésekkel és eredményekkel együtt, az ezekért kapott XP-t pedig levonja a diákoktól. A tanár által kézzel létrehozott kvízek megmaradnak.

### Tartalék helyi adatbázis

Ha a MongoDB Atlas nem érhető el (például nincs internet, vagy a fürt szünetel), a rendszer helyi MongoDB-vel is futtatható. Az Atlas tartalma előre átmásolható a helyi adatbázisba, így a regisztrált felhasználók és minden adat a helyi másolatban is megvan.

1. Telepítsd a MongoDB Community Servert (Windows: MSI telepítő, „Install as a Service” bejelölve).
2. Egészítsd ki a `server/.env` fájlt két változóval:
   ```
   ATLAS_URI=<az Atlas kapcsolati karakterlánca, ugyanaz, mint a MONGO_URI>
   LOCAL_MONGO_URI=mongodb://127.0.0.1:27017/szakdolgozat
   ```
3. Másold át az Atlas tartalmát a helyi adatbázisba (ezt érdemes minden bemutató előtt megismételni):
   ```bash
   cd server
   npm run sync
   ```
   A szkript kollekciónként kiírja, hány dokumentumot másolt, és hogy a darabszám egyezik-e.
4. Átállás a helyi adatbázisra: a `.env`-ben a `MONGO_URI` értékét írd át a `LOCAL_MONGO_URI` értékére, majd indítsd újra a szervert. Visszaálláskor az Atlas-címet kell visszaírni.

A szerver induláskor kiírja, melyik adatbázist használja, például:
```
Adatbázis kapcsolat sikeresen felépítve.
Használt adatbázis: helyi MongoDB-szerver (127.0.0.1, adatbázis: szakdolgozat)
```
Ugyanez a `http://localhost:5000/api/test` végpont válaszában is megjelenik.

Az Atlas ingyenes fürtjeit az Atlas 30 nap inaktivitás után automatikusan szünetelteti; ilyenkor az Atlas felületén a **Resume** gombbal újraindíthatók.

## 5. Automatikus API-teszt (opcionális)

A projekt főmappájában található `apiTeszt.mjs` a szakdolgozat II. táblázatának API-teszteseteit futtatja le. Futó backend mellett, a főmappában:

```bash
node apiTeszt.mjs
```

A szkript a tesztfiókokhoz a `server/.env` fájl `TEACHER_INVITE_CODE` értékét használja, ezért ennek kitöltve kell lennie. Táblázatban írja ki az elvárt és a tényleges eredményeket. A 12. tesztesethez (adatbázishiba) egy második szerverpéldányt indít az 5099-es porton hibás adatbázis-címmel, ezért ez a lépés kb. 10 másodpercig tart. A létrehozott tananyagot és kvízt a végén törli; a három tesztfelhasználó (`apiteszt_..._@teszt.hu`) az adatbázisban marad, ezek kézzel törölhetők.

## 6. Automatikus felületi teszt (opcionális)

A `client/feluletTeszt.mjs` a Playwright segítségével egy valódi Chromium böngészőben ellenőrzi a bejelentkezés utáni átirányítást, a kvízkitöltés utáni XP-megjelenítést és a mobilnézetet, és képernyőképeket ment a projekt főmappájában lévő `teszt-kepernyokepek` mappába. Futó backend és frontend mellett, a `client` mappában:

```bash
npm install -D playwright
npx playwright install chromium
node feluletTeszt.mjs
```
