# Szakdolgozat Portál – élményalapú LMS a programozás oktatásához

A projekt a Nyíregyházi Egyetem Programtervező informatikus BSc szakán készült szakdolgozat gyakorlati része.

**Szakdolgozat címe:** Élményalapú programozás az oktatásban – Modern LMS rendszer fejlesztése MERN stack alapokon
**Szerző:** Tóth Richárd
**Témavezető:** Dr. Iszály Ferenc Zalán, adjunktus

A Szakdolgozat Portál egy MERN stack (MongoDB, Express, React, Node.js) alapú webes tanulásmenedzsment-rendszer, amely egy 14 hetes C programozási kurzus tananyagait és kvízeit kezeli. A rendszer gamifikációs elemekkel (tapasztalati pontok, szintek, azonnali visszajelzés) és a kurzus heti felépítését megjelenítő Szemeszter Térképpel támogatja a hallgatók motivációját.

## Alkalmazott technológiák

| Réteg | Technológia |
|---|---|
| Frontend | React, Vite, React Router, Tailwind CSS |
| Backend | Node.js, Express |
| Adatbázis | MongoDB, Mongoose ODM |
| Hitelesítés | JSON Web Token (JWT), bcryptjs (sózott jelszó-hash) |
| Tesztelés | Saját API-tesztszkript (Node.js), Playwright |

## Főbb funkciók

### Hallgatói szerepkör
- Regisztráció és bejelentkezés, JWT alapú munkamenet (a nyilvános regisztráció hallgatói fiókot hoz létre).
- Szemeszter Térkép: a 14 hetes kurzus tananyagai heti bontásban, idővonalon.
- Tananyagok megtekintése szintaxiskiemeléssel formázott C nyelvű kódpéldákkal.
- Kvízek kitöltése kérdésenként haladó felületen, azonnali kiértékeléssel.
- XP- és szintrendszer: pont csak a saját korábbi eredmény javításáért jár.
- Korábbi eredmények megtekintése, valamint a szint és a következő szintig hiányzó XP megjelenítése az irányítópulton.

### Oktatói szerepkör
- Tananyagok létrehozása, szerkesztése és törlése a kurzus heteihez rendelve.
- Kvízek összeállítása, valamint a saját kvízek szerkesztése és törlése a „Kvízeim kezelése” oldalon (törléskor a kvízért kapott XP visszavonásra kerül).
- A hallgatói eredmények összesített megtekintése.
- Oktatói fiók csak a szerveren beállított meghívókóddal (`TEACHER_INVITE_CODE`) regisztrálható.
- Tulajdonos-ellenőrzés: a tananyagokat és a kvízeket csak a létrehozó oktató módosíthatja és törölheti.
- A kvíz helyes válaszai nem kerülnek a hallgató böngészőjébe, a kiértékelés a szerveren történik.

## Mappaszerkezet

```
szakdolgozat-app/
├── client/                 React frontend (Vite)
│   ├── src/pages/          Oldalkomponensek
│   └── feluletTeszt.mjs    Automatikus felületi teszt (Playwright)
├── server/                 Express backend
│   ├── models/             Mongoose modellek (User, Material, Quiz, Question, Result)
│   ├── routes/             REST API végpontok (auth, materials, quizzes, results)
│   ├── middleware/         JWT hitelesítési köztesréteg
│   ├── seedDemoUsers.js    Bemutató felhasználók létrehozása
│   ├── seedMaterials.js    Tananyagok feltöltése
│   ├── seedQuizzes.js      Kvízek feltöltése
│   ├── syncToLocal.js      Az Atlas tartalmának másolása helyi MongoDB-be
│   └── .env.example        A környezeti változók sablonja
├── apiTeszt.mjs            Automatikus API-teszt
├── inditas.bat             Egykattintásos indítás Windows alatt
└── TELEPITES.md            Részletes telepítési útmutató
```

## Telepítés és futtatás

Előfeltételek: Node.js 20.19 vagy újabb, valamint MongoDB (helyi szerver vagy MongoDB Atlas).

**Windows alatt a legegyszerűbb indítás:** a `server/.env` kitöltése után dupla kattintás az `inditas.bat` fájlra. A szkript ellenőrzi a Node.js-t és a `.env` fájlt, szükség esetén telepíti a függőségeket, két külön ablakban elindítja a szervert és a klienst, majd megnyitja a böngészőt.

Kézi indítás:

```bash
git clone https://github.com/thrichard/szakdolgozat-app.git
cd szakdolgozat-app

cd server
npm install
# a .env.example alapján hozd létre a .env fájlt (PORT, MONGO_URI, JWT_SECRET)
npm start

# új terminálban
cd client
npm install
npm run dev
```

Az alkalmazás a `http://localhost:5173` címen érhető el, a REST API a `http://localhost:5000` címen. Ha a backend más címen fut, a frontend számára a `client/.env` fájlban a `VITE_API_URL` változóval adható meg (minta: `client/.env.example`).

A bemutató felhasználók, a 14 hetes tananyag és a kvízek feltöltése egyetlen paranccsal:

```bash
cd server
npm run seed
```

## Bemutató felhasználók

Az `npm run seed` (vagy önmagában a `node seedDemoUsers.js`) az alábbi állandó felhasználókat hozza létre, illetve létező felhasználó esetén visszaállítja a jelszavukat:

| Szerepkör | E-mail | Jelszó |
|---|---|---|
| Oktató | tanar@demo.hu | Demo1234 |
| Hallgató | diak@demo.hu | Demo1234 |

Az `npm run seed` a bemutató hallgató eredményeit és XP-jét is nullázza, így a bemutató mindig tiszta állapotból indul (külön: `node seedDemoUsers.js --reset`). A 14 heti kvíz mindegyike 5 kérdést tartalmaz. A belépési adatok csak a helyi telepítésekben létező bemutató fiókokhoz tartoznak.

A szerver induláskor kiírja, hogy MongoDB Atlasra vagy helyi MongoDB-szerverre csatlakozott. Az Atlas tartalma az `npm run sync` paranccsal átmásolható egy helyi tartalék adatbázisba.

A környezeti változók leírását, a MongoDB Atlas beállítását, a tartalék adatbázist és a hibaelhárítást a [TELEPITES.md](TELEPITES.md) tartalmazza.

## Tesztelés

- **API-tesztek:** a főmappában `node apiTeszt.mjs` (futó backend mellett). A szkript a hitelesítést, az oktatói meghívókódot, a jogosultság-ellenőrzést, a helyes válaszok elrejtését, a kvízkiértékelést, az XP-rendszert és az adatbázishiba kezelését vizsgálja. A tesztfiókokhoz a `server/.env` fájlban megadott `TEACHER_INVITE_CODE` értéket használja.
- **Felületi tesztek:** a `client` mappában `node feluletTeszt.mjs` (futó backend és frontend mellett; első alkalommal `npm install -D playwright` és `npx playwright install chromium` szükséges). A szkript a bejelentkezés utáni átirányítást, az XP megjelenítését, a mobilnézetet és a kvízkezelő felületet ellenőrzi.

A tesztesetek és eredményeik összesítése a szakdolgozat 7.4. alfejezetében található.

## Ismert korlátok

- Az oktatói meghívókód egyetlen, közös kód; oktatónkénti meghívás vagy adminisztrátori jóváhagyás nincs.
- A tesztszkripteket kézzel kell indítani, és a valódi adatbázison futnak; egységtesztek és folyamatos integráció (CI) nincs.
- A böngészőben nem futtatható kód: a C nyelvű kódpéldák csak olvashatók.

A korlátok részletes leírását és a javasolt megoldásokat a szakdolgozat 8.2. alfejezete tartalmazza.
