# Szakdolgozat Portál – élményalapú LMS a programozás oktatásához

A projekt a Nyíregyházi Egyetem Programtervező informatikus BSc szakán készült szakdolgozat gyakorlati része.

**Szakdolgozat címe:** Élményalapú programozás az oktatásban – Modern LMS rendszer fejlesztése MERN stack alapokon
**Szerző:** Tóth Richárd
**Témavezető:** Dr. Iszály Ferenc Zalán, adjunktus

A Szakdolgozat Portál egy MERN stack (MongoDB, Express, React, Node.js) alapú webes tanulásmenedzsment-rendszer, amely egy 14 hetes C programozási kurzus tananyagait és kvízeit kezeli. A rendszer gamifikációs elemekkel (tapasztalati pontok, szintek, azonnali visszajelzés) és a kurzus heti felépítését megjelenítő Szemeszter Térképpel támogatja a hallgatók motivációját.

## Alkalmazott technológiák

| Réteg       | Technológia                                         |
| ----------- | --------------------------------------------------- |
| Frontend    | React, Vite, React Router, Tailwind CSS             |
| Backend     | Node.js, Express                                    |
| Adatbázis   | MongoDB, Mongoose ODM                               |
| Hitelesítés | JSON Web Token (JWT), bcryptjs (sózott jelszó-hash) |
| Tesztelés   | Saját API-tesztszkript (Node.js), Playwright        |

## Főbb funkciók

### Hallgatói szerepkör

- Regisztráció és bejelentkezés, JWT alapú munkamenet.
- Szemeszter Térkép: a 14 hetes kurzus tananyagai heti bontásban, idővonalon.
- Tananyagok megtekintése szintaxiskiemeléssel formázott C nyelvű kódpéldákkal.
- Kvízek kitöltése kérdésenként haladó felületen, azonnali kiértékeléssel.
- XP- és szintrendszer: pont csak a saját korábbi eredmény javításáért jár.
- Korábbi eredmények megtekintése, valamint a szint és a következő szintig hiányzó XP megjelenítése az irányítópulton.

### Oktatói szerepkör

- Tananyagok létrehozása, szerkesztése és törlése a kurzus heteihez rendelve.
- Kvízek összeállítása, szerkesztése és törlése (törléskor a kvízért kapott XP visszavonásra kerül).
- A hallgatói eredmények összesített megtekintése.
- Tulajdonos-ellenőrzés: a tananyagokat és a kvízeket csak a létrehozó oktató módosíthatja.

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
│   ├── seedMaterials.js    Tananyagok feltöltése
│   ├── seedQuizzes.js      Kvízek feltöltése
│   └── .env.example        A környezeti változók sablonja
├── apiTeszt.mjs            Automatikus API-teszt
└── TELEPITES.md            Részletes telepítési útmutató
```

## Telepítés és futtatás

Előfeltételek: Node.js 20.19 vagy újabb, valamint MongoDB (helyi szerver vagy MongoDB Atlas).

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

Az alkalmazás a `http://localhost:5173` címen érhető el, a REST API a `http://localhost:5000` címen.

Tesztadatok feltöltése (előtte regisztrálni kell egy felhasználót Tanár szerepkörrel):

```bash
cd server
node seedMaterials.js
node seedQuizzes.js
```

A környezeti változók leírását, a MongoDB Atlas beállítását és a hibaelhárítást a [TELEPITES.md](TELEPITES.md) tartalmazza.

## Tesztelés

- **API-tesztek:** a főmappában `node apiTeszt.mjs` (futó backend mellett). A szkript a hitelesítést, a jogosultság-ellenőrzést, a kvízkiértékelést, az XP-rendszert és az adatbázishiba kezelését vizsgálja.
- **Felületi tesztek:** a `client` mappában `node feluletTeszt.mjs` (futó backend és frontend mellett; első alkalommal `npm install -D playwright` és `npx playwright install chromium` szükséges). A szkript a bejelentkezés utáni átirányítást, az XP megjelenítését és a mobilnézetet ellenőrzi.

A tesztesetek és eredményeik összesítése a szakdolgozat 7.4. alfejezetében található.

## Ismert korlátok

- A regisztráció során a szerepkört a kliens adja meg, így oktatói fiók ellenőrzés nélkül is létrehozható.
- A kvíz lekérésekor a helyes válaszok indexe is a kliensre kerül.
- A kvízeket bármely oktatói fiók törölheti.
- A frontend az API-t a forráskódban rögzített `http://localhost:5000` címen éri el.

A korlátok részletes leírását és a javasolt megoldásokat a szakdolgozat 8.2. alfejezete tartalmazza.
