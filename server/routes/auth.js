const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const User = require('../models/User');
const auth = require('../middleware/auth');

const router = express.Router();

// Az e-mail-címet egységesen, kisbetűsen kezeljük (a modell is így tárolja)
const normalizeEmail = (email) => (typeof email === 'string' ? email.trim().toLowerCase() : '');

// Az oktatói meghívókód ellenőrzése. A kódot a szerver a .env fájl TEACHER_INVITE_CODE változójából olvassa;
// az összehasonlítás állandó idejű, hogy a válaszidőből ne lehessen a kódra következtetni.
const checkInviteCode = (given) => {
  const expected = process.env.TEACHER_INVITE_CODE;
  if (!expected || typeof given !== 'string') return false;
  const a = crypto.createHash('sha256').update(given.trim()).digest();
  const b = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(a, b);
};

router.post('/register', async (req, res) => {
  try {
    const { username, password, role, inviteCode } = req.body;
    const email = normalizeEmail(req.body.email);

    if (typeof username !== 'string' || typeof password !== 'string' || !username || !email || !password) {
      return res.status(400).json({ message: 'A név, az e-mail-cím és a jelszó megadása kötelező.' });
    }
    if (username.trim().length < 3) {
      return res.status(400).json({ message: 'A név legalább 3 karakter legyen.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: 'A jelszó legalább 6 karakter legyen.' });
    }

    // A szerepkört nem fogadjuk el ellenőrzés nélkül: a nyilvános regisztráció hallgatói fiókot hoz létre,
    // oktatói fiók csak érvényes meghívókóddal jöhet létre.
    const requestedRole = role === undefined || role === null || role === '' ? 'student' : role;
    if (!['student', 'teacher'].includes(requestedRole)) {
      return res.status(400).json({ message: 'Érvénytelen szerepkör.' });
    }
    if (requestedRole === 'teacher') {
      if (!process.env.TEACHER_INVITE_CODE) {
        return res.status(403).json({ message: 'Oktatói regisztráció jelenleg nem engedélyezett. Kérj fiókot a rendszer üzemeltetőjétől.' });
      }
      if (!checkInviteCode(inviteCode)) {
        return res.status(403).json({ message: 'Érvénytelen oktatói meghívókód.' });
      }
    }

    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ message: 'Ez az e-mail már foglalt.' });
    }

    const newUser = new User({
      username,
      email,
      password,
      role: requestedRole
    });

    await newUser.save();
    res.status(201).json({ message: 'Regisztráció sikeres' });
  } catch (err) {
    if (err.name === 'ValidationError') {
      return res.status(400).json({ message: 'Érvénytelen regisztrációs adatok.' });
    }
    console.log(err);
    res.status(500).json({ message: 'Szerverhiba a regisztráció során.', error: 'Szerverhiba' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { password } = req.body;
    const email = normalizeEmail(req.body.email);

    if (!email || typeof password !== 'string' || !password) {
      return res.status(400).json({ message: 'Az e-mail-cím és a jelszó megadása kötelező.' });
    }

    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ message: 'Nincs ilyen e-mail-címmel regisztrált felhasználó.' });

    const validPass = await bcrypt.compare(password, user.password);
    if (!validPass) return res.status(400).json({ message: 'Hibás jelszó' });

    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    );

    res.json({
      token,
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        role: user.role,
        xp: user.xp,
        level: user.level
      }
    });
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: 'Szerverhiba a bejelentkezés során. Ellenőrizd az adatbázis-kapcsolatot.', error: 'Hiba a loginnal' });
  }
});

// Profil lekérése az irányítópult adataihoz
router.get('/me', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    if (!user) return res.status(404).json({ message: 'A felhasználó nem található.' });

    res.json(user);
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: 'Szerverhiba.', error: 'Szerverhiba' });
  }
});

module.exports = router;
