// Tartalék másolat: a MongoDB Atlas teljes tartalmának átmásolása a helyi MongoDB-be.
// Futtatás a server mappában:  npm run sync   (vagy: node syncToLocal.js)
//
// Forrás:  ATLAS_URI a .env-ben (ha nincs megadva, a MONGO_URI, ha az Atlasra mutat)
// Cél:     LOCAL_MONGO_URI a .env-ben (alapértelmezés: mongodb://127.0.0.1:27017/szakdolgozat)
//
// A cél adatbázis kollekcióinak tartalmát a szkript felülírja, így a helyi adatbázis
// a futtatás pillanatában az Atlas pontos másolata lesz (azonosítókkal, kapcsolatokkal együtt).
// Az Atlas adataihoz a szkript csak olvasási céllal fér hozzá.

const mongoose = require('mongoose');
const dotenv = require('dotenv');
dotenv.config();

const isAtlas = (uri = '') => uri.includes('mongodb.net');
const SOURCE = process.env.ATLAS_URI || (isAtlas(process.env.MONGO_URI) ? process.env.MONGO_URI : null);
const TARGET = process.env.LOCAL_MONGO_URI || 'mongodb://127.0.0.1:27017/szakdolgozat';
const hide = (uri) => uri.replace(/\/\/[^@]*@/, '//***:***@');   // jelszó elrejtése a kiírásban

async function sync() {
  if (!SOURCE) {
    console.error('Nincs megadva Atlas-forrás. Add meg a .env-ben az ATLAS_URI változót (az Atlas kapcsolati karakterláncát).');
    process.exit(1);
  }
  if (SOURCE === TARGET) {
    console.error('A forrás és a cél ugyanaz az adatbázis, a másolás nem futtatható.');
    process.exit(1);
  }

  console.log(`Forrás (MongoDB Atlas): ${hide(SOURCE)}`);
  console.log(`Cél (helyi MongoDB):    ${hide(TARGET)}\n`);

  const src = mongoose.createConnection(SOURCE, { serverSelectionTimeoutMS: 10000 });
  const dst = mongoose.createConnection(TARGET, { serverSelectionTimeoutMS: 5000 });
  try {
    try { await src.asPromise(); } catch (e) { throw new Error('Az Atlas nem érhető el: ' + e.message); }
    try { await dst.asPromise(); } catch (e) { throw new Error('A helyi MongoDB nem érhető el (fut a MongoDB szolgáltatás?): ' + e.message); }

    const collections = (await src.db.listCollections().toArray())
      .map(c => c.name)
      .filter(n => !n.startsWith('system.'));

    const summary = [];
    for (const name of collections) {
      const docs = await src.db.collection(name).find({}).toArray();
      const target = dst.db.collection(name);
      await target.deleteMany({});
      if (docs.length > 0) await target.insertMany(docs, { ordered: true });

      // Indexek átmásolása (pl. az e-mail-cím egyedisége a users kollekcióban)
      const indexes = await src.db.collection(name).indexes();
      for (const ix of indexes) {
        if (ix.name === '_id_') continue;
        const { key, name: ixName, unique, sparse } = ix;
        try { await target.createIndex(key, { name: ixName, unique, sparse }); } catch { /* már létezik */ }
      }

      const copied = await target.countDocuments();
      summary.push({ 'Kollekció': name, 'Atlas': docs.length, 'Helyi': copied, 'Egyezik': copied === docs.length ? 'igen' : 'NEM' });
    }

    console.table(summary);
    const ok = summary.every(r => r['Egyezik'] === 'igen');
    console.log(ok
      ? `\nA másolás sikeres (${new Date().toLocaleString('hu-HU')}). A helyi adatbázis az Atlas pontos másolata.`
      : '\nFigyelem: nem minden kollekció dokumentumszáma egyezik, futtasd újra a szkriptet.');
    console.log('Átállás a helyi adatbázisra: a .env-ben a MONGO_URI legyen egyenlő a LOCAL_MONGO_URI értékével, majd indítsd újra a szervert.');
    if (!ok) process.exitCode = 1;
  } catch (err) {
    console.error('Hiba a másolás során:', err.message);
    process.exitCode = 1;
  } finally {
    await src.close().catch(() => {});
    await dst.close().catch(() => {});
  }
}

sync();
