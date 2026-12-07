// Szakdolgozat Portál – automatikus felületi (E2E) teszt a II. táblázat 17–19. tesztesetéhez,
// valamint a kvízkezelő felület ellenőrzéséhez (21.)
// Előfeltétel: fut a backend (server: npm start), fut a frontend (client: npm run dev),
// és az adatbázis fel van töltve a seeder szkriptekkel.
// Telepítés (egyszer, a client mappában):
//   npm install -D playwright
//   npx playwright install chromium
// Futtatás (a client mappában):
//   node feluletTeszt.mjs            (háttérben futó böngészővel)
//   $env:HEADED=1; node feluletTeszt.mjs   (látható böngészővel, PowerShell)

import { chromium } from 'playwright';
import { mkdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const FRONT = process.env.FRONT || 'http://localhost:5173';
const API = process.env.API || 'http://localhost:5000/api';
const HEADLESS = !process.env.HEADED;
const ts = Date.now();
const PASS = 'Teszt1234';
// A képernyőképek a projekt főmappájába kerülnek, hogy a Vite fájlfigyelője ne zavarodjon össze
const SHOTS = fileURLToPath(new URL('../teszt-kepernyokepek/', import.meta.url));
mkdirSync(SHOTS, { recursive: true });

// Az oktatói meghívókódot a server/.env fájlból olvassuk (vagy a TEACHER_INVITE_CODE környezeti változóból)
function readInviteCode() {
  if (process.env.TEACHER_INVITE_CODE) return process.env.TEACHER_INVITE_CODE;
  try {
    const env = readFileSync(new URL('../server/.env', import.meta.url), 'utf8');
    const m = env.match(/^\s*TEACHER_INVITE_CODE\s*=\s*(.*)$/m);
    return m ? m[1].trim().replace(/^["']|["']$/g, '') : '';
  } catch { return ''; }
}
const INVITE = readInviteCode();

const results = [];
const record = (nr, name, expected, actual, ok) => results.push({ nr, name, expected, actual, ok });

async function api(method, path, { token, body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(API + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  let data = null; try { data = await res.json(); } catch { }
  return { status: res.status, data };
}

// A Dashboard által használt szintszámítás (n. szintről az n+1.-re n*100 XP)
function levelFromXp(xp) {
  let level = 1, rest = xp, needed = 100;
  while (rest >= needed) { rest -= needed; level++; needed = level * 100; }
  return { level, rest, needed };
}

async function uiLogin(page, email) {
  await page.goto(`${FRONT}/login`);
  await page.fill('input[type="email"]', email);
  await page.fill('input[type="password"]', PASS);
  await page.click('button[type="submit"]');
}

async function noHorizontalOverflow(page) {
  return page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
}

async function main() {
  // Előfeltételek ellenőrzése
  try { await fetch(API + '/test'); } catch { console.error('A backend nem érhető el (cd server && npm start).'); process.exit(1); }
  try { await fetch(FRONT); } catch { console.error('A frontend nem érhető el (cd client && npm run dev).'); process.exit(1); }

  const diakEmail = `feluletteszt_diak_${ts}@teszt.hu`;
  const tanarEmail = `feluletteszt_tanar_${ts}@teszt.hu`;
  await api('POST', '/auth/register', { body: { username: 'Felulet Diak', email: diakEmail, password: PASS, role: 'student' } });
  if (!INVITE) { console.error('Hiányzik a TEACHER_INVITE_CODE a server/.env fájlból (lásd .env.example).'); process.exit(1); }
  const tanarReg = await api('POST', '/auth/register', { body: { username: 'Felulet Tanar', email: tanarEmail, password: PASS, role: 'teacher', inviteCode: INVITE } });
  if (tanarReg.status !== 201) { console.error(`Az oktatói tesztfiók nem jött létre (${tanarReg.status}: ${tanarReg.data?.message ?? ''}). Egyezik a meghívókód, és újraindítottad a backendet?`); process.exit(1); }

  const browser = await chromium.launch({ headless: HEADLESS });
  let quizId = null;
  let extraQuizId = null;
  let tanarTokenCleanup = null;
  let lastPage = null;
  try {
    // ---------- 18. Átirányítás bejelentkezés után ----------
    const desk = await browser.newContext({ viewport: { width: 1366, height: 900 } });
    const page = await desk.newPage();
    lastPage = page;
    await uiLogin(page, diakEmail);
    let diakOk = false;
    try { await page.waitForURL('**/dashboard', { timeout: 10000 }); diakOk = true; } catch { }
    const t = await browser.newContext(); const tp = await t.newPage();
    await uiLogin(tp, tanarEmail);
    let tanarOk = false;
    try { await tp.waitForURL('**/teacher', { timeout: 10000 }); tanarOk = true; } catch { }
    await t.close();
    record(18, 'Átirányítás bejelentkezés után', 'Hallgató: /dashboard, oktató: /teacher',
      `Hallgató: ${diakOk ? '/dashboard' : page.url()}, oktató: ${tanarOk ? '/teacher' : 'nem történt meg'}`, diakOk && tanarOk);
    await page.screenshot({ path: SHOTS + '01_dashboard_asztali.png' });

    // ---------- 17. XP megjelenése kvízkitöltés után, oldalfrissítés nélkül ----------
    const token = await page.evaluate(() => localStorage.getItem('token'));
    // Saját tesztkvíz a teszt-tanárral, hogy a teszt ne függjön az adatbázis tartalmától
    const tanarToken = (await api('POST', '/auth/login', { body: { email: tanarEmail, password: PASS } })).data?.token;
    const created = await api('POST', '/quizzes', { token: tanarToken, body: {
      title: `Felületi tesztkvíz ${ts}`, description: 'Automatikus felületi teszt', difficulty: 'easy',
      questions: [0, 1, 2].map(i => ({ questionText: `Felületi tesztkérdés ${i + 1}`, options: ['A válasz', 'B válasz', 'C válasz'], correctAnswerIndex: i })) } });
    quizId = created.data?.quiz?._id;
    tanarTokenCleanup = tanarToken;
    if (!quizId) throw new Error('Nem sikerült tesztkvízt létrehozni (' + created.status + ').');
    await page.goto(`${FRONT}/quizzes`);
    const link = page.locator(`a[href="/quiz/${quizId}"]`);
    await link.waitFor({ timeout: 15000 });
    // A helyes válaszokat csak a kvíz tulajdonosa kapja meg, ezért a tesztkvízt az oktatói tokennel kérjük le
    const quiz = await api('GET', `/quizzes/${quizId}`, { token: tanarToken });
    const questions = quiz.data?.questions || [];

    await page.evaluate(() => { window.__nincsUjratoltes = true; });   // ha az oldal újratöltődik, ez elvész
    await link.click();
    const optionButtons = page.locator('div.grid.gap-3 > button');
    for (let i = 0; i < questions.length; i++) {
      await optionButtons.first().waitFor({ timeout: 10000 });
      await optionButtons.nth(questions[i].correctAnswerIndex).click();
      await page.waitForTimeout(500);
    }
    const back = page.locator('a', { hasText: 'Vissza az irányítópultra' });
    await back.waitFor({ timeout: 10000 });
    const resultText = await page.innerText('body');
    const gained = Number((resultText.match(/\+(\d+)\s*XP/) || [])[1] ?? NaN);
    await page.screenshot({ path: SHOTS + '02_kviz_eredmeny.png' });

    const meResp = page.waitForResponse(r => r.url().includes('/api/auth/me'));
    await back.click();
    await meResp;
    await page.waitForFunction(() => /\d+\s*\/\s*\d+\s*XP/.test(document.body.innerText), null, { timeout: 10000 });
    await page.waitForTimeout(300);
    const dashText = await page.innerText('body');
    const noReload = await page.evaluate(() => window.__nincsUjratoltes === true);
    const me = await api('GET', '/auth/me', { token });
    const exp = levelFromXp(me.data?.xp ?? 0);
    const shownLevel = Number((dashText.match(/szint\s*(\d+)/i) || [])[1]);
    const shownXp = (dashText.match(/(\d+)\s*\/\s*(\d+)\s*XP/) || []);
    const xpOk = shownLevel === exp.level && Number(shownXp[1]) === exp.rest && Number(shownXp[2]) === exp.needed;
    record(17, 'XP megjelenése kvízkitöltés után', 'Az XP oldalfrissítés nélkül megjelenik',
      `+${gained} XP; irányítópult: ${shownLevel}. szint, ${shownXp[1]}/${shownXp[2]} XP; újratöltés nélkül: ${noReload ? 'igen' : 'nem'}`,
      gained === 100 && xpOk && noReload);
    await page.screenshot({ path: SHOTS + '03_dashboard_kviz_utan.png' });
    await desk.close();

    // ---------- 21. Kvízkezelés az oktatói felületen (lista, szerkesztés, törlés) ----------
    const tctx = await browser.newContext({ viewport: { width: 1366, height: 900 } });
    const tpage = await tctx.newPage();
    lastPage = tpage;
    await uiLogin(tpage, tanarEmail);
    await tpage.waitForURL('**/teacher', { timeout: 10000 });
    const kezelesCim = `Kezelési tesztkvíz ${ts}`;
    const modositottCim = `Módosított tesztkvíz ${ts}`;
    const created2 = await api('POST', '/quizzes', { token: tanarToken, body: {
      title: kezelesCim, description: 'Kvízkezelés teszt', difficulty: 'easy',
      questions: [{ questionText: 'Tesztkérdés', options: ['A válasz', 'B válasz'], correctAnswerIndex: 0 }] } });
    extraQuizId = created2.data?.quiz?._id;
    await tpage.click('a[href="/manage-quizzes"]');
    await tpage.locator('h3', { hasText: kezelesCim }).waitFor({ timeout: 10000 });
    await tpage.click(`a[href="/edit-quiz/${extraQuizId}"]`);
    const titleInput = tpage.locator('input[placeholder="pl. Programozási Alapok"]');
    await titleInput.waitFor({ timeout: 10000 });
    await tpage.waitForFunction(() => document.querySelector('input[placeholder="pl. Programozási Alapok"]')?.value !== '', null, { timeout: 10000 });
    const loadedTitle = await titleInput.inputValue();
    await titleInput.fill(modositottCim);
    await tpage.click('button[type="submit"]');
    await tpage.waitForURL('**/manage-quizzes', { timeout: 10000 });
    const editedTitle = tpage.locator('h3', { hasText: modositottCim });
    await editedTitle.waitFor({ timeout: 10000 });
    await tpage.screenshot({ path: SHOTS + '07_kvizeim_kezelese.png' });
    const card = editedTitle.locator('xpath=ancestor::div[contains(@class,"rounded-2xl")][1]');
    await card.locator('button', { hasText: 'Törlés' }).click();
    await tpage.locator('button', { hasText: 'Igen, törlöm' }).click();
    await editedTitle.waitFor({ state: 'detached', timeout: 10000 });
    const afterDelete = await api('GET', `/quizzes/${extraQuizId}`, { token: tanarToken });
    if (afterDelete.status === 404) extraQuizId = null;
    record(21, 'Kvízkezelés az oktatói felületen (új)', 'A kvíz listázható, szerkeszthető és törölhető',
      `betöltött cím: ${loadedTitle === kezelesCim ? 'helyes' : 'hibás'}, módosítás mentve, törlés után: ${afterDelete.status}`,
      loadedTitle === kezelesCim && afterDelete.status === 404);
    await tctx.close();

    // ---------- 19. Reszponzív megjelenés mobilnézetben ----------
    const mob = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    const mp = await mob.newPage();
    lastPage = mp;
    await uiLogin(mp, diakEmail);
    await mp.waitForURL('**/dashboard', { timeout: 10000 });
    const checks = [];
    for (const [path, file] of [['/dashboard', '04_mobil_dashboard.png'], ['/materials', '05_mobil_szemeszter_terkep.png'], ['/quizzes', '06_mobil_kvizek.png']]) {
      await mp.goto(FRONT + path);
      await mp.waitForLoadState('networkidle');
      await mp.waitForTimeout(500);
      const ok = await noHorizontalOverflow(mp);
      checks.push(`${path}: ${ok ? 'OK' : 'túlcsordul'}`);
      await mp.screenshot({ path: SHOTS + file, fullPage: true });
    }
    await mob.close();
    record(19, 'Reszponzív megjelenés mobilnézetben (390 px)', 'Nincs vízszintes túlcsordulás', checks.join(', '), checks.every(c => c.endsWith('OK')));
  } catch (e) {
    if (lastPage) { try { await lastPage.screenshot({ path: SHOTS + 'hiba.png', fullPage: true }); } catch { } }
    console.error('A teszt elakadt: ' + e.message.split('\n')[0] + `\nA hiba pillanatáról képernyőkép készült: ${SHOTS}hiba.png`);
    process.exitCode = 1;
  } finally {
    await browser.close();
    if (quizId && tanarTokenCleanup) await api('DELETE', `/quizzes/${quizId}`, { token: tanarTokenCleanup });
    if (extraQuizId && tanarTokenCleanup) await api('DELETE', `/quizzes/${extraQuizId}`, { token: tanarTokenCleanup });
  }
  if (process.exitCode) return;

  console.log('\nSzakdolgozat Portál – felületi teszt eredményei\n');
  console.table(results.sort((a, b) => a.nr - b.nr).map(x => ({
    'Sz.': x.nr, 'Tesztelt funkció': x.name, 'Elvárt': x.expected, 'Tényleges': x.actual, 'Eredmény': x.ok ? 'Sikeres' : 'SIKERTELEN'
  })));
  console.log(`\nKépernyőképek: ${SHOTS}`);
  console.log(`A teszt két felhasználót hozott létre (feluletteszt_*_${ts}@teszt.hu); ezek az adatbázisból törölhetők.`);
}

main().catch(e => { console.error('Váratlan hiba:', e.message); process.exit(1); });