const express = require('express');
const router = express.Router();
const Quiz = require('../models/Quiz');
const Question = require('../models/Question');
const Result = require('../models/Result');
const User = require('../models/User');
const authMiddleware = require('../middleware/auth');

// Kvíz alapadatainak ellenőrzése létrehozáskor és módosításkor
function validateQuiz(title, questions) {
  if (!title || !String(title).trim()) return 'A kvíz címe kötelező.';
  if (!Array.isArray(questions) || questions.length === 0) return 'A kvíznek legalább egy kérdést kell tartalmaznia.';
  for (const [i, q] of questions.entries()) {
    const correct = q.correctAnswer !== undefined ? q.correctAnswer : q.correctAnswerIndex;
    if (!q.questionText || !String(q.questionText).trim()) return `A(z) ${i + 1}. kérdés szövege üres.`;
    if (!Array.isArray(q.options) || q.options.length < 2) return `A(z) ${i + 1}. kérdéshez legalább két válaszlehetőség kell.`;
    if (q.options.some((o) => !String(o).trim())) return `A(z) ${i + 1}. kérdésnél van üres válaszlehetőség.`;
    if (!Number.isInteger(correct) || correct < 0 || correct >= q.options.length) return `A(z) ${i + 1}. kérdésnél nincs megjelölve érvényes helyes válasz.`;
  }
  return null;
}

// 1. Új kvíz létrehozása
router.post('/', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'teacher') {
      return res.status(403).json({ message: 'Csak tanárok hozhatnak létre kvízt.' });
    }
    const { title, description, difficulty, questions } = req.body;
    const problem = validateQuiz(title, questions);
    if (problem) return res.status(400).json({ message: problem });
    const newQuiz = new Quiz({ title, description, difficulty, teacherId: req.user.id });
    const savedQuiz = await newQuiz.save();
    if (questions && questions.length > 0) {
      const questionsToInsert = questions.map(q => ({
        quizId: savedQuiz._id,
        questionText: q.questionText,
        options: q.options,
        correctAnswerIndex: q.correctAnswer !== undefined ? q.correctAnswer : q.correctAnswerIndex
      }));
      await Question.insertMany(questionsToInsert);
    }
    res.status(201).json({ message: 'Kvíz sikeresen létrehozva.', quiz: savedQuiz });
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: 'Szerverhiba a kvíz létrehozása során.', error: 'Szerverhiba a kvíz létrehozása során.' });
  }
});

// 2. Összes kvíz lekérdezése
router.get('/', authMiddleware, async (req, res) => {
  try {
    const quizzes = await Quiz.find().select('-questions').populate('teacherId', 'username').sort({weekNumber: 1, createdAt: -1 });
    res.status(200).json(quizzes);
  } catch (err) {
    res.status(500).json({ message: 'Szerverhiba az adatok lekérdezésekor.', error: 'Szerverhiba az adatok lekérdezésekor.' });
  }
});

// 3. Egy konkrét kvíz lekérdezése
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.id).select('-questions').populate('teacherId', 'username');
    if (!quiz) return res.status(404).json({ message: 'A kért kvíz nem található.' });
    const questions = await Question.find({ quizId: req.params.id }).sort({ _id: 1 });

    // A helyes válasz indexét csak a kvíz tulajdonosa (a szerkesztéshez) kapja meg.
    // A hallgatók a kérdést és a válaszlehetőségeket látják, a kiértékelés a szerveren történik.
    const ownerId = quiz.teacherId && quiz.teacherId._id ? quiz.teacherId._id.toString() : String(quiz.teacherId);
    const isOwner = req.user.role === 'teacher' && ownerId === req.user.id;
    const visibleQuestions = isOwner
      ? questions
      : questions.map(q => ({ _id: q._id, quizId: q.quizId, questionText: q.questionText, options: q.options }));

    res.status(200).json({ quiz, questions: visibleQuestions });
  } catch (err) {
    res.status(500).json({ message: 'Szerverhiba a kvíz betöltésekor.', error: 'Szerverhiba a kvíz betöltésekor.' });
  }
});

// 4. Kvíz módosítása
router.put('/:id', authMiddleware, async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.id);
    if (!quiz) return res.status(404).json({ message: 'A kvíz nem található.' });
    if (quiz.teacherId.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Nincs jogosultságod ezt a kvízt módosítani.' });
    }
    const { title, description, difficulty, questions } = req.body;
    if (questions !== undefined) {
      const problem = validateQuiz(title || quiz.title, questions);
      if (problem) return res.status(400).json({ message: problem });
    }
    quiz.title = title || quiz.title;
    quiz.description = description !== undefined ? description : quiz.description;
    quiz.difficulty = difficulty || quiz.difficulty;
    await quiz.save();
    if (questions && questions.length > 0) {
      await Question.deleteMany({ quizId: quiz._id });
      const questionsToInsert = questions.map(q => ({
        quizId: quiz._id,
        questionText: q.questionText,
        options: q.options,
        correctAnswerIndex: q.correctAnswer !== undefined ? q.correctAnswer : q.correctAnswerIndex
      }));
      await Question.insertMany(questionsToInsert);
    }
    res.json({ message: 'Kvíz sikeresen frissítve.', quiz });
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: 'Szerverhiba a kvíz módosítása során.', error: 'Szerverhiba a kvíz módosítása során.' });
  }
});

// 5. Kvíz törlése (XP és Szint visszavonásával)
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.id);
    if (!quiz) return res.status(404).json({ message: 'A kvíz nem található.' });

    // Kvízt csak a létrehozó oktató törölhet (ugyanúgy, mint a módosításnál)
    if (req.user.role !== 'teacher' || quiz.teacherId.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Nincs jogosultságod ezt a kvízt törölni.' });
    }

    // 1. Kikeresük az összes eredményt, ami ehhez a kvízhez tartozik
    const results = await Result.find({ quizId: req.params.id });

    // 2. Kigyűjtjük diákonként a MAX pontszámot (mivel a legjobb kitöltésért járt az XP)
    const maxScoresByUser = {};
    results.forEach(result => {
      const sId = result.studentId.toString();
      if (!maxScoresByUser[sId] || result.percentage > maxScoresByUser[sId]) {
        maxScoresByUser[sId] = result.percentage;
      }
    });

    // 3. Minden érintett diáktól levonjuk az XP-t, és beállítjuk az új szintet
    for (const studentId in maxScoresByUser) {
      const student = await User.findById(studentId);
      if (student) {
        const xpToDeduct = maxScoresByUser[studentId];
        
        // XP csökkentése (biztosítjuk, hogy ne menjen mínuszba)
        student.xp = Math.max(0, student.xp - xpToDeduct); 
        
        // Szint VISSZASZÁMOLÁSA az RPG matek alapján
        let newLevel = 1;
        let tempXp = student.xp;
        let needed = 100;
        
        while (tempXp >= needed) {
          tempXp -= needed;
          newLevel++;
          needed = newLevel * 100;
        }
        student.level = newLevel; 
        
        await student.save();
      }
    }

    // 4. Biztonságosan törölhetünk mindent a kukába
    await Quiz.findByIdAndDelete(req.params.id);
    await Question.deleteMany({ quizId: req.params.id });
    await Result.deleteMany({ quizId: req.params.id });

    res.json({ message: 'Kvíz törölve, diákok XP-je és szintje korrigálva.' });
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: 'Szerverhiba a törlés során.', error: 'Szerverhiba a törlés során.' });
  }
});

// 6. diak valaszainak bekuldese
router.post('/:id/submit', authMiddleware, async (req, res) => {
  try {
    const { answers } = req.body;
    if (!Array.isArray(answers)) {
      return res.status(400).json({ message: 'Hiányoznak a beküldött válaszok.' });
    }
    const quiz = await Quiz.findById(req.params.id);
    if (!quiz) return res.status(404).json({ message: 'A kért kvíz nem található.' });
    const questions = await Question.find({ quizId: req.params.id }).sort({ _id: 1 });
    if (questions.length === 0) {
      return res.status(400).json({ message: 'Ehhez a kvízhez nem tartoznak kérdések.' });
    }

    let score = 0;
    questions.forEach((q, index) => {
      if (answers[index] === q.correctAnswerIndex) score++;
    });

    const percent = Math.round((score / questions.length) * 100);

    // Megkeressük az eddigi legjobb eredményét
    const previousResults = await Result.find({
      studentId: req.user.id,
      quizId: req.params.id
    });

    let maxPreviousPercent = 0;
    if (previousResults.length > 0) {
      maxPreviousPercent = Math.max(...previousResults.map(r => r.percentage));
    }

    // Csak a KÜLÖNBSÉGET kapja meg XP-ben, ha jobbat írt, mint a rekordja
    let gainedXp = 0;
    if (percent > maxPreviousPercent) {
      gainedXp = percent - maxPreviousPercent;
    }

    // 1. Eredmeny mentese
    const result = new Result({
      studentId: req.user.id,
      quizId: req.params.id,
      score,
      totalQuestions: questions.length,
      percentage: percent
    });
    await result.save();

    // 2. XP es szintlepes
    const student = await User.findById(req.user.id);
    let leveledUp = false;

    if (gainedXp > 0 && student) {
      student.xp += gainedXp;

      // RPG szintlépés logika
      let newLevel = 1;
      let tempXp = student.xp;
      let needed = 100;
      
      while (tempXp >= needed) {
        tempXp -= needed;
        newLevel++;
        needed = newLevel * 100;
      }

      if (newLevel > student.level) {
        student.level = newLevel;
        leveledUp = true;
      }
      
      await student.save();
    }

    res.json({
      result,
      gainedXp,
      totalXp: student?.xp || 0,
      currentLevel: student?.level || 1,
      leveledUp,
      isRetake: previousResults.length > 0, // Igaz, ha már próbálta korábban
      improved: gainedXp > 0                // Igaz, ha most új rekordot döntött
    });

  } catch (err) {
    console.log(err);
    res.status(500).json({ message: 'Hiba a kiértékelésnél.', error: 'Hiba a kiértékelésnél' });
  }
});

module.exports = router;