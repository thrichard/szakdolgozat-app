// Állandó bemutató felhasználók létrehozása vagy visszaállítása.
// Futtatás a server mappában:  node seedDemoUsers.js
// Teljes bemutatókörnyezet egy lépésben (felhasználók + tananyagok + kvízek):  npm run seed
// A szkript többször is futtatható: ha a felhasználó már létezik, a jelszavát és a szerepkörét visszaállítja.
// --reset kapcsolóval a bemutató hallgató eredményeit és XP-jét is nullázza:  node seedDemoUsers.js --reset

const mongoose = require('mongoose');
const dotenv = require('dotenv');
const User = require('./models/User');
const Result = require('./models/Result');

dotenv.config();

const DEMO_USERS = [
  { username: 'Demo Tanár', email: 'tanar@demo.hu', password: 'Demo1234', role: 'teacher' },
  { username: 'Demo Diák', email: 'diak@demo.hu', password: 'Demo1234', role: 'student' },
];

const seedDemoUsers = async () => {
  const reset = process.argv.includes('--reset');
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Sikeres adatbázis-kapcsolat.');

    for (const demo of DEMO_USERS) {
      let user = await User.findOne({ email: demo.email });
      if (!user) {
        user = new User(demo);
        console.log(`Létrehozva: ${demo.email} (${demo.role})`);
      } else {
        user.username = demo.username;
        user.password = demo.password;   // a User modell mentés előtt újra hash-eli
        user.role = demo.role;
        console.log(`Már létezett, jelszó és szerepkör visszaállítva: ${demo.email}`);
      }

      if (reset && demo.role === 'student') {
        const deleted = await Result.deleteMany({ studentId: user._id });
        user.xp = 0;
        user.level = 1;
        console.log(`A bemutató hallgató eredményei törölve (${deleted.deletedCount} db), XP és szint nullázva.`);
      }

      await user.save();
    }

    console.log('\nBemutató belépési adatok:');
    DEMO_USERS.forEach(u => console.log(`  ${u.role === 'teacher' ? 'Oktató ' : 'Hallgató'}: ${u.email} / ${u.password}`));
  } catch (err) {
    console.error('Hiba a bemutató felhasználók létrehozásakor:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
};

seedDemoUsers();
