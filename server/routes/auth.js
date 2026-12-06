const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const auth = require('../middleware/auth');

const router = express.Router();

// Az e-mail-címet egységesen, kisbetűsen kezeljük (a modell is így tárolja)
const normalizeEmail = (email) => (typeof email === 'string' ? email.trim().toLowerCase() : '');

router.post('/register', async (req, res) => {
  try {
    const { username, password, role } = req.body;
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

    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ message: 'Ez az e-mail már foglalt.' });
    }

    const newUser = new User({
      username,
      email,
      password,
      role: role || 'student'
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
