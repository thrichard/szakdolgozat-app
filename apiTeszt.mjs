// Szakdolgozat Portál – automatikus API-teszt (a II. táblázat 1–16., 20., 22. és 23. tesztesetéhez)
// Futtatás: a backend fusson (cd server && npm start), majd egy másik terminálban:
//   node apiTeszt.mjs
// Opcionálisan más cím:  API=http://localhost:5000/api node apiTeszt.mjs
// Node.js 18+ szükséges (beépített fetch).

import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';

// Az oktatói meghívókódot a server/.env fájlból olvassuk (vagy a TEACHER_INVITE_CODE környezeti változóból)
function readInviteCode() {
  if (process.env.TEACHER_INVITE_CODE) return process.env.TEACHER_INVITE_CODE;
  try {
    const env = readFileSync(new URL('./server/.env', import.meta.url), 'utf8');
    const m = env.match(/^\s*TEACHER_INVITE_CODE\s*=\s*(.*)$/m);
    return m ? m[1].trim().replace(/^["']|["']$/g, '') : '';
  } catch { return ''; }
}
const INVITE = readInviteCode();

const API = process.env.API || 'http://localhost:5000/api';
const ts = Date.now();
const PASS = 'Teszt1234';
const results = [];

async function call(method, path, { token, body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(API + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  let data = null;
  try { data = await res.json(); } catch { /* üres válasz */ }
  return { status: res.status, data };
}

function record(nr, name, expected, actual, ok) {
  results.push({ nr, name, expected, actual, ok });
}

const email = (r) => `apiteszt_${r}_${ts}@teszt.hu`;


// 12. Adatbázis-kapcsolati hiba: külön szerverpéldány hibás MONGO_URI-val az 5099-es porton
async function dbHibaTeszt() {
  const serverDir = fileURLToPath(new URL('./server/', import.meta.url));
  const child = spawn(process.execPath, ['index.js'], {
    cwd: serverDir,
    env: { ...process.env, PORT: '5099', MONGO_URI: 'mongodb://127.0.0.1:1/hibateszt' },
    stdio: 'ignore',
  });
  const name = 'Adatbázis-kapcsolati hiba szimulálása';
  try {
    let up = false;
    for (let i = 0; i < 30 && !up; i++) {
      try { await fetch('http://localhost:5099/api/test'); up = true; }
      catch { await new Promise(r => setTimeout(r, 500)); }
    }
    if (!up) { record(12, name, '500, a szerver nem áll le', 'A tesztszerver nem indult el', false); return; }
    console.log('  12. teszteset: adatbázishiba szimulálása (kb. 10 másodperc)...');
    const res = await fetch('http://localhost:5099/api/auth/login', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'hibateszt@teszt.hu', password: 'x' }),
      signal: AbortSignal.timeout(40000),
    });
    const alive = await fetch('http://localhost:5099/api/test').then(r => r.ok).catch(() => false);
    record(12, name, '500, a szerver nem áll le', `${res.status}, a szerver ${alive ? 'tovább fut' : 'leállt'}`, res.status === 500 && alive);
  } catch (e) {
    record(12, name, '500, a szerver nem áll le', 'Hiba: ' + e.message, false);
  } finally {
    child.kill();
  }
}

async function main() {
  // Szerver elérhető?
  try { await fetch(API + '/test'); } catch {
    console.error(`A szerver nem érhető el: ${API}. Indítsd el a backendet (cd server && npm start).`);
    process.exit(1);
  }
  if (!INVITE) {
    console.error('Hiányzik a TEACHER_INVITE_CODE a server/.env fájlból. Add meg (lásd .env.example), indítsd újra a backendet, majd futtasd újra a tesztet.');
    process.exit(1);
  }

  // 1. Regisztráció érvényes adatokkal (hallgató)
  let r = await call('POST', '/auth/register', { body: { username: 'Teszt Hallgato', email: email('diak'), password: PASS, role: 'student' } });
  record(1, 'Regisztráció érvényes adatokkal', '201', String(r.status), r.status === 201);

  // 2. Regisztráció foglalt e-mail-címmel
  r = await call('POST', '/auth/register', { body: { username: 'Teszt Hallgato', email: email('diak'), password: PASS, role: 'student' } });
  record(2, 'Regisztráció foglalt e-mail-címmel', '400', `${r.status} (${r.data?.message ?? ''})`, r.status === 400);

  // 20. Regisztráció Tanár szerepkörrel meghívókód nélkül, illetve hibás kóddal
  const rNo = await call('POST', '/auth/register', { body: { username: 'Teszt Betolakodo', email: email('betolakodo'), password: PASS, role: 'teacher' } });
  const rBad = await call('POST', '/auth/register', { body: { username: 'Teszt Betolakodo', email: email('betolakodo'), password: PASS, role: 'teacher', inviteCode: 'rossz-kod' } });
  const betolakodoLogin = await call('POST', '/auth/login', { body: { email: email('betolakodo'), password: PASS } });
  const nemJottLetre = rNo.status === 403 && rBad.status === 403 && betolakodoLogin.status === 404;
  record(20, 'Regisztráció Tanár szerepkörrel, meghívókód nélkül', '403, nem jön létre oktatói fiók',
    nemJottLetre ? '403 (kód nélkül és hibás kóddal is), a fiók nem jön létre' : `kód nélkül: ${rNo.status}, hibás kóddal: ${rBad.status}, bejelentkezés: ${betolakodoLogin.status}`, nemJottLetre);

  // Két oktatói fiók érvényes meghívókóddal a további tesztekhez
  const rA = await call('POST', '/auth/register', { body: { username: 'Teszt TanarA', email: email('tanarA'), password: PASS, role: 'teacher', inviteCode: INVITE } });
  await call('POST', '/auth/register', { body: { username: 'Teszt TanarB', email: email('tanarB'), password: PASS, role: 'teacher', inviteCode: INVITE } });

  // 3. Bejelentkezés helyes adatokkal
  r = await call('POST', '/auth/login', { body: { email: email('diak'), password: PASS } });
  const tDiak = r.data?.token;
  record(3, 'Bejelentkezés helyes adatokkal', '200 + token', `${r.status}${tDiak ? ' + token' : ' (nincs token)'}`, r.status === 200 && !!tDiak);

  const tA = (await call('POST', '/auth/login', { body: { email: email('tanarA'), password: PASS } })).data?.token;
  const tB = (await call('POST', '/auth/login', { body: { email: email('tanarB'), password: PASS } })).data?.token;
  const meA = await call('GET', '/auth/me', { token: tA });
  if (!(rA.status === 201 && meA.data?.role === 'teacher')) {
    console.error(`Az oktatói tesztfiók nem jött létre érvényes meghívókóddal (${rA.status}: ${rA.data?.message ?? ''}). Egyezik a kód a server/.env-ben, és újraindítottad a backendet?`);
    process.exit(1);
  }

  // 4. Bejelentkezés hibás jelszóval
  r = await call('POST', '/auth/login', { body: { email: email('diak'), password: 'rosszjelszo' } });
  record(4, 'Bejelentkezés hibás jelszóval', '400', `${r.status} (${r.data?.message ?? ''})`, r.status === 400);

  // 5. Bejelentkezés nem létező e-mail-címmel
  r = await call('POST', '/auth/login', { body: { email: email('nincs'), password: PASS } });
  record(5, 'Bejelentkezés nem létező e-mail-címmel', '404', String(r.status), r.status === 404);

  // 6. Védett végpont token nélkül
  r = await call('GET', '/materials');
  record(6, 'Védett végpont hívása token nélkül', '401', String(r.status), r.status === 401);

  // 7. Védett végpont érvénytelen tokennel
  r = await call('GET', '/materials', { token: 'ervenytelen.token.ertek' });
  record(7, 'Védett végpont hívása érvénytelen tokennel', '401', String(r.status), r.status === 401);

  // 8. Nem létező tananyag
  r = await call('GET', '/materials/000000000000000000000000', { token: tDiak });
  record(8, 'Nem létező tananyag lekérése', '404', String(r.status), r.status === 404);

  // 9. Új tananyag feltöltése oktatói fiókkal + megjelenik a listában
  r = await call('POST', '/materials', { token: tA, body: { title: `API teszt tananyag ${ts}`, description: 'Automatikus teszt', subject: 'C programozás', weekNumber: 3 } });
  const matId = r.data?.material?._id;
  const lista = await call('GET', '/materials', { token: tDiak });
  const latszik = Array.isArray(lista.data) && lista.data.some(m => m._id === matId && m.weekNumber === 3);
  record(9, 'Új tananyag feltöltése oktatói fiókkal', '201, megjelenik a 3. hétnél', `${r.status}${latszik ? ', megjelenik' : ', NEM jelenik meg'}`, r.status === 201 && latszik);

  // 10. Tananyag törlése hallgatói fiókkal
  r = await call('DELETE', `/materials/${matId}`, { token: tDiak });
  record(10, 'Tananyag törlése hallgatói fiókkal', '403', String(r.status), r.status === 403);

  // 11. Más oktató tananyagának módosítása
  r = await call('PUT', `/materials/${matId}`, { token: tB, body: { title: 'Feltört cím' } });
  record(11, 'Más oktató tananyagának módosítása', '403', String(r.status), r.status === 403);

  // Kvíz 5 kérdéssel (helyes válasz mindig a 0. index)
  const questions = Array.from({ length: 5 }, (_, i) => ({ questionText: `Tesztkérdés ${i + 1}`, options: ['jó', 'rossz'], correctAnswerIndex: 0 }));
  r = await call('POST', '/quizzes', { token: tA, body: { title: `API teszt kvíz ${ts}`, description: 'Automatikus teszt', difficulty: 'easy', questions } });
  const quizId = r.data?.quiz?._id;

  // 23. A helyes válaszok nem jutnak el a hallgatóhoz (a tulajdonos oktató a szerkesztéshez megkapja)
  const kDiak = await call('GET', `/quizzes/${quizId}`, { token: tDiak });
  const kTanar = await call('GET', `/quizzes/${quizId}`, { token: tA });
  const diakLatja = (kDiak.data?.questions || []).some(q => 'correctAnswerIndex' in q);
  const tanarLatja = (kTanar.data?.questions || []).every(q => 'correctAnswerIndex' in q) && (kTanar.data?.questions || []).length === 5;
  record(23, 'Kvíz lekérése hallgatóként: helyes válaszok elrejtése', 'Hallgató: nincs helyes válasz, tulajdonos: van',
    `Hallgató: ${diakLatja ? 'látja' : 'nem látja'}, tulajdonos: ${tanarLatja ? 'látja' : 'nem látja'}`,
    kDiak.status === 200 && !diakLatja && tanarLatja);

  // 13. Első kitöltés 60%-kal (3/5 helyes)
  r = await call('POST', `/quizzes/${quizId}/submit`, { token: tDiak, body: { answers: [0, 0, 0, 1, 1] } });
  const me1 = await call('GET', '/auth/me', { token: tDiak });
  record(13, 'Kvíz első kitöltése (60%)', 'Mentés, +60 XP',
    `${r.data?.result?.percentage}%, +${r.data?.gainedXp} XP, profil XP: ${me1.data?.xp}`,
    r.status === 200 && r.data?.gainedXp === 60 && me1.data?.xp === 60);

  // 14. Ismételt kitöltés gyengébb eredménnyel (40%)
  r = await call('POST', `/quizzes/${quizId}/submit`, { token: tDiak, body: { answers: [0, 0, 1, 1, 1] } });
  const me2 = await call('GET', '/auth/me', { token: tDiak });
  record(14, 'Ismételt kitöltés gyengébb eredménnyel (40%)', 'Mentés, 0 XP',
    `${r.data?.result?.percentage}%, +${r.data?.gainedXp} XP, ismételt: ${r.data?.isRetake}, profil XP: ${me2.data?.xp}`,
    r.status === 200 && r.data?.gainedXp === 0 && r.data?.isRetake === true && me2.data?.xp === 60);

  // Plusz: javítás 100%-ra -> +40 XP
  r = await call('POST', `/quizzes/${quizId}/submit`, { token: tDiak, body: { answers: [0, 0, 0, 0, 0] } });
  record(15, 'Ismételt kitöltés jobb eredménnyel (100%)', '+40 XP (a különbség)',
    `${r.data?.result?.percentage}%, +${r.data?.gainedXp} XP`, r.data?.gainedXp === 40);

  // 22. Más oktató kvízének törlése
  r = await call('DELETE', `/quizzes/${quizId}`, { token: tB });
  const megvan = await call('GET', `/quizzes/${quizId}`, { token: tA });
  record(22, 'Más oktató kvízének törlése', '403, a kvíz megmarad', `${r.status}, a kvíz ${megvan.status === 200 ? 'megmaradt' : 'törlődött'}`, r.status === 403 && megvan.status === 200);

  // Takarítás: kvíz törlése (XP-visszavonással) és tananyag törlése
  r = await call('DELETE', `/quizzes/${quizId}`, { token: tA });
  const me3 = await call('GET', '/auth/me', { token: tDiak });
  record(16, 'Kvíz törlése: XP visszavonása', 'Hallgató XP: 0', `Hallgató XP: ${me3.data?.xp}`, me3.data?.xp === 0);
  await call('DELETE', `/materials/${matId}`, { token: tA });

  await dbHibaTeszt();

  // Eredmények
  console.log('\nSzakdolgozat Portál – API-teszt eredményei\n');
  const key = (n) => Number(n);
  console.table(results.sort((a, b) => key(a.nr) - key(b.nr)).map(x => ({
    'Sz.': x.nr, 'Tesztelt funkció': x.name, 'Elvárt': x.expected, 'Tényleges': x.actual, 'Eredmény': x.ok ? 'Sikeres' : 'SIKERTELEN'
  })));
  console.log('\nA felületi teszteseteket (17–19. és 21.) a client mappában lévő feluletTeszt.mjs futtatja.');
  console.log(`\nA teszt három felhasználót hozott létre (apiteszt_*_${ts}@teszt.hu). Ezeket törölheted az adatbázisból (pl. MongoDB Atlas → Collections → users).`);
}

main().catch(e => { console.error('Váratlan hiba:', e); process.exit(1); });
