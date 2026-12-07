/**
 * Fő szerver belépési pont (Entry Point).
 * Inicializálja az Express alkalmazást, konfigurálja a globális köztesrétegeket (middleware),
 * létrehozza az adatbázis-kapcsolatot, és definiálja az API végpontok útvonalait (routing).
 */

const fs = require('fs');
const path = require('path');
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

// --- Indítás előtti ellenőrzések: érthető hibaüzenet a gyakori beállítási hibákra ---
const [major, minor] = process.versions.node.split('.').map(Number);
if (major < 20 || (major === 20 && minor < 19)) {
  console.warn(`Figyelem: a Node.js ${process.versions.node} verziója régebbi a szükségesnél (legalább 20.19).`);
}
if (!fs.existsSync(path.join(__dirname, '.env'))) {
  console.error('Hiányzik a server/.env fájl. Készíts másolatot a .env.example fájlról .env néven, és töltsd ki (lásd TELEPITES.md).');
  process.exit(1);
}
const missing = ['MONGO_URI', 'JWT_SECRET'].filter((key) => !process.env[key]);
if (missing.length > 0) {
  console.error(`A server/.env fájlból hiányzik: ${missing.join(', ')}. Töltsd ki a .env.example alapján.`);
  process.exit(1);
}
if (!process.env.TEACHER_INVITE_CODE) {
  console.warn('Megjegyzés: a TEACHER_INVITE_CODE nincs megadva a .env fájlban, ezért oktatói regisztráció nem lehetséges (a bemutató tanár az npm run seed paranccsal hozható létre).');
}

// Útválasztók (Routes) importálása
const authRoutes = require('./routes/auth');
const materialRoutes = require('./routes/material');
const quizRoutes = require('./routes/quiz');
const resultRoutes = require('./routes/result');

const app = express();

// Globális middleware-ek konfigurálása
// CORS engedélyezése a kliensoldali (React) kérésekhez
app.use(cors());
// Bejövő HTTP kérések törzsének (body) JSON formátumú értelmezése
app.use(express.json());

// A használt adatbázis típusának meghatározása a kapcsolati karakterlánc alapján
const dbTipus = (uri = '') =>
  uri.includes('mongodb.net') ? 'MongoDB Atlas (felhő)'
  : /127\.0\.0\.1|localhost/.test(uri) ? 'helyi MongoDB-szerver'
  : 'egyéb MongoDB-szerver';
const DB_TIPUS = dbTipus(process.env.MONGO_URI);

// API végpontok regisztrálása
app.use('/api/auth', authRoutes);
app.use('/api/materials', materialRoutes);
app.use('/api/quizzes', quizRoutes);
app.use('/api/results', resultRoutes);

// Szolgáltatás elérhetőségét vizsgáló (Health check) végpont
app.get('/api/test', (req, res) => {
  res.status(200).json({
    status: 'ok',
    message: 'A szerver üzemkész.',
    adatbazis: { tipus: DB_TIPUS, kapcsolodva: mongoose.connection.readyState === 1 }
  });
});

// Ismeretlen API-útvonal
app.use('/api', (req, res) => {
  res.status(404).json({ message: 'A kért végpont nem létezik.' });
});

// Egységes hibakezelés (pl. hibás JSON a kérés törzsében)
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Hibás formátumú kérés (érvénytelen JSON).' });
  }
  console.error(err);
  res.status(500).json({ message: 'Váratlan szerverhiba.' });
});

// Adatbázis-kapcsolat felépítése
mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10000 })
  .then((conn) => {
    console.log('Adatbázis kapcsolat sikeresen felépítve.');
    console.log(`Használt adatbázis: ${DB_TIPUS} (${conn.connection.host}, adatbázis: ${conn.connection.name})`);
  })
  .catch((err) => {
    console.error(`Adatbázis csatlakozási hiba (${DB_TIPUS}): ${err.message}`);
    if (DB_TIPUS.startsWith('MongoDB Atlas')) {
      console.error('Lehetséges okok: az IP-cím nincs engedélyezve (Atlas → Network Access), a fürt szünetel (Atlas → Resume), vagy nincs internetkapcsolat.');
      console.error('Tartalék megoldás: a .env-ben állítsd a MONGO_URI-t a LOCAL_MONGO_URI értékére (lásd TELEPITES.md).');
    } else {
      console.error('Ellenőrizd, hogy fut-e a helyi MongoDB szolgáltatás (Windows: services.msc → MongoDB Server → Start).');
    }
  });

// Szerver indítása a megadott porton
const PORT = process.env.PORT || 5000;
const server = app.listen(PORT, () => {
  console.log(`Szerver elindítva a ${PORT}-es porton.`);
});
server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`Az ${PORT}-es port már foglalt: valószínűleg már fut egy szerverpéldány egy másik terminálban. Zárd be azt, vagy állíts be másik portot a .env-ben (PORT).`);
    process.exit(1);
  }
  throw err;
});
