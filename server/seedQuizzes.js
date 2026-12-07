const mongoose = require('mongoose');
const dotenv = require('dotenv');
const Quiz = require('./models/Quiz');
const User = require('./models/User');
const Question = require('./models/Question');
const Result = require('./models/Result');

dotenv.config();

// ITT VANNAK A KÉRDÉSEK:
const quizzesData = [
  {
    weekNumber: 1,
    title: "1. Hét: Bevezetés és Alapok",
    description: "Ellenőrizd a tudásod a C programozás alapjaiból!",
    difficulty: "easy",
    questions: [
      {
        questionText: "Melyik függvényt használjuk a C nyelvben formázott szöveg és változók értékének konzolra történő kiírására?",
        options: ["cout", "print()", "printf()", "System.out.println()"],
        correctAnswerIndex: 2
      },
      {
        questionText: "Melyik direktívával illesztjük be a printf() deklarációját tartalmazó szabványos fejlécfájlt?",
        options: ["#import <stdio>", "#include <stdio.h>", "using namespace std;", "#include <iostream>"],
        correctAnswerIndex: 1
      },
      {
        questionText: "Mivel kell lezárni a legtöbb utasítást a C nyelvben?",
        options: ["Ponttal (.)", "Kettősponttal (:)", "Pontosvesszővel (;)", "Sortöréssel"],
        correctAnswerIndex: 2
      },
      {
        questionText: "Melyik formátumjelölővel írunk ki egész (int) értéket a printf() függvénnyel?",
        options: ["%f", "%c", "%s", "%d"],
        correctAnswerIndex: 3
      },
      {
        questionText: "Mit jelez a `return 0;` utasítás a main() függvény végén?",
        options: ["Sikeres futást jelez az operációs rendszernek.", "Hibás futást jelez az operációs rendszernek.", "Felszabadítja a program teljes memóriáját.", "Újraindítja a programot."],
        correctAnswerIndex: 0
      }
    ]
  },
  {
    weekNumber: 2,
    title: "2. Hét: Operátorok és Kifejezések",
    description: "Mennyire ismered a C nyelv operátorait?",
    difficulty: "easy",
    questions: [
      {
        questionText: "Mi lesz az eredménye a `10 % 3` kifejezésnek a C nyelvben?",
        options: ["3", "3.33", "1", "0"],
        correctAnswerIndex: 2
      },
      {
        questionText: "Mi az értéke a `7 / 2` kifejezésnek, ha mindkét operandus int típusú?",
        options: ["3.5", "4", "3", "3.0"],
        correctAnswerIndex: 2
      },
      {
        questionText: "Melyik operátor jelöli a logikai ÉS műveletet a C nyelvben?",
        options: ["&", "and", "||", "&&"],
        correctAnswerIndex: 3
      },
      {
        questionText: "Mennyi lesz az x értéke az `int x = 5; x += 3;` utasítások után?",
        options: ["8", "5", "3", "15"],
        correctAnswerIndex: 0
      },
      {
        questionText: "Mi a különbség az `=` és a `==` operátor között?",
        options: ["Nincs különbség, felcserélhetők.", "Az `=` értékadás, a `==` egyenlőségvizsgálat.", "A `==` értékadás, az `=` összehasonlítás.", "A `==` csak lebegőpontos számoknál használható."],
        correctAnswerIndex: 1
      }
    ]
  },
  {
    weekNumber: 3,
    title: "3. Hét: Vezérlési Szerkezetek I.",
    description: "Teszteld a tudásod az if-else és a switch-case szerkezetekről!",
    difficulty: "medium",
    questions: [
      {
        questionText: "Mi történik, ha egy `switch` szerkezet egyik `case` ágának végéről lehagyjuk a `break` utasítást?",
        options: ["Szintaktikai hibát kapunk fordításkor.", "A program futása megáll és kilép.", "A végrehajtás 'beesik' (fall-through) a következő case ágba is.", "Csak az alapértelmezett (default) ág fog lefutni."],
        correctAnswerIndex: 2
      },
      {
        questionText: "Hogyan értékeli ki a C nyelv egy `if` utasítás feltételét?",
        options: ["Csak a true és false kulcsszó állhat benne.", "A negatív érték fordítási hibát okoz.", "Csak az 1 számít igaznak, minden más hamis.", "Minden nem nulla érték igaznak, a nulla hamisnak számít."],
        correctAnswerIndex: 3
      },
      {
        questionText: "Mit ír ki a következő kód: `int a = 5; if (a > 3) printf(\"A\"); else printf(\"B\");`?",
        options: ["A", "AB", "Semmit", "B"],
        correctAnswerIndex: 0
      },
      {
        questionText: "Mikor fut le egy `switch` szerkezet `default` ága?",
        options: ["Mindig, a case ágak előtt.", "Ha egyik case érték sem egyezik a vizsgált értékkel.", "Csak akkor, ha a switch üres.", "Soha, csak dokumentációs célú."],
        correctAnswerIndex: 1
      },
      {
        questionText: "Milyen típusú kifejezés állhat a `switch` kulcsszó után a C nyelvben?",
        options: ["double típusú szám.", "Sztring (karaktertömb).", "Egész jellegű érték (például int vagy char).", "Tömb."],
        correctAnswerIndex: 2
      }
    ]
  },
  {
    weekNumber: 4,
    title: "4. Hét: Vezérlési Szerkezetek II.",
    description: "Ciklusok (for, while, do-while) és iterációk a gyakorlatban.",
    difficulty: "medium",
    questions: [
      {
        questionText: "Melyik ciklus garantálja, hogy a magjában lévő utasítások legalább EGYSZER mindenképpen lefutnak?",
        options: ["for ciklus", "while ciklus", "do-while ciklus", "Egyik sem"],
        correctAnswerIndex: 2
      },
      {
        questionText: "Hányszor fut le a `for (int i = 0; i < 5; i++)` ciklus magja?",
        options: ["5", "4", "6", "Végtelenszer"],
        correctAnswerIndex: 0
      },
      {
        questionText: "Mit csinál a `break` utasítás egy cikluson belül?",
        options: ["Kihagyja az aktuális iteráció hátralévő részét.", "Azonnal kilép a (legbelső) ciklusból.", "Újraindítja a ciklust az elejéről.", "Leállítja az egész programot."],
        correctAnswerIndex: 1
      },
      {
        questionText: "Mit csinál a `continue` utasítás egy cikluson belül?",
        options: ["Kilép a ciklusból.", "Leállítja a programot.", "Kihagyja az iteráció hátralévő részét, és a következő iterációval folytatja.", "Visszaugrik a main() függvény elejére."],
        correctAnswerIndex: 2
      },
      {
        questionText: "Mennyi lesz az i értéke az `int i = 10; while (i < 5) { i++; }` kód után?",
        options: ["5", "11", "Végtelen ciklus keletkezik.", "10"],
        correctAnswerIndex: 3
      }
    ]
  },
  {
    weekNumber: 5,
    title: "5. Hét: Tömbök és Karaktersorozatok",
    description: "Hogyan működnek a tömbök és a C-sztringek?",
    difficulty: "medium",
    questions: [
      {
        questionText: "Melyik karakter jelzi egy C-sztring (karaktertömb) végét a memóriában?",
        options: ["\\n", "\\0", "EOF", "."],
        correctAnswerIndex: 1
      },
      {
        questionText: "Mi a tömb első elemének indexe a C nyelvben?",
        options: ["1", "0", "-1", "A deklarációtól függ."],
        correctAnswerIndex: 1
      },
      {
        questionText: "Hány elemet tartalmaz az `int t[10];` tömb?",
        options: ["9", "11", "10", "Tetszőleges számút."],
        correctAnswerIndex: 2
      },
      {
        questionText: "Hány karakternyi helyet foglal a \"hello\" sztringliterál a lezáró nullával együtt?",
        options: ["5", "10", "4", "6"],
        correctAnswerIndex: 3
      },
      {
        questionText: "Mi történik, ha az `int t[5];` tömb esetén a `t[5]` elembe írunk?",
        options: ["Nem definiált viselkedés: a tömb határán túli memóriába írunk.", "A tömb automatikusan bővül.", "Mindig fordítási hibát kapunk.", "Az első elem íródik felül."],
        correctAnswerIndex: 0
      }
    ]
  },
  {
    weekNumber: 6,
    title: "6. Hét: Függvények (Functions)",
    description: "Függvények deklarálása, paraméterek és visszatérési értékek.",
    difficulty: "medium",
    questions: [
      {
        questionText: "Milyen visszatérési típust kell megadni egy olyan függvénynek, amely elvégzi a feladatát, de nem ad vissza semmilyen értéket?",
        options: ["null", "int", "void", "empty"],
        correctAnswerIndex: 2
      },
      {
        questionText: "Hogyan adódik át alapértelmezetten egy int típusú paraméter egy függvénynek?",
        options: ["Automatikusan mutatóként.", "Referencia szerint.", "Érték szerint (a függvény másolatot kap).", "Globális változóként."],
        correctAnswerIndex: 2
      },
      {
        questionText: "Mi a függvényprototípus (deklaráció) szerepe?",
        options: ["Lefuttatja a függvényt.", "Törli a függvény korábbi definícióját.", "Memóriát foglal a függvénynek.", "Előre közli a fordítóval a függvény nevét, visszatérési és paramétertípusait."],
        correctAnswerIndex: 3
      },
      {
        questionText: "Mit csinál a `return` utasítás egy függvényben?",
        options: ["Befejezi a függvényt, és visszaadja az értéket a hívónak.", "Újrahívja a függvényt.", "Csak void függvényekben használható.", "Kiírja az értéket a konzolra."],
        correctAnswerIndex: 0
      },
      {
        questionText: "Mit nevezünk rekurziónak?",
        options: ["Egy függvény nélküli ciklust.", "Amikor egy függvény közvetlenül vagy közvetve önmagát hívja.", "Két azonos nevű függvényt.", "Globális változó használatát függvényben."],
        correctAnswerIndex: 1
      }
    ]
  },
  {
    weekNumber: 7,
    title: "7. Hét: A Mutatók (Pointers) Alapjai",
    description: "A C nyelv legfontosabb koncepciója: a memóriacímek és mutatók.",
    difficulty: "hard",
    questions: [
      {
        questionText: "Melyik operátort használjuk C nyelvben egy változó fizikai memóriacímének lekérdezésére (címképzésre)?",
        options: ["* (Csillag)", "& (És jel)", "-> (Nyíl)", "% (Százalék)"],
        correctAnswerIndex: 1
      },
      {
        questionText: "Mit deklarál az `int *p;` utasítás?",
        options: ["Egész típusú tömböt.", "Egy negatív egész számot.", "Egy szorzási műveletet.", "Egy egész értékre mutató pointert."],
        correctAnswerIndex: 3
      },
      {
        questionText: "Ha `p` egy int változóra mutat, mit ad a `*p` kifejezés?",
        options: ["A mutatott címen tárolt értéket (dereferálás).", "A p méretét bájtban.", "A p saját memóriacímét.", "Mindig nullát."],
        correctAnswerIndex: 0
      },
      {
        questionText: "Mit jelent, ha egy mutató értéke NULL?",
        options: ["A program elejére mutat.", "Nem mutat érvényes memóriaterületre.", "Véletlenszerű címre mutat.", "Egy nulla értékű változóra mutat."],
        correctAnswerIndex: 1
      },
      {
        questionText: "Mennyi lesz az a értéke az `int a = 5; int *p = &a; *p = 10;` utasítások után?",
        options: ["5", "15", "10", "Fordítási hiba keletkezik."],
        correctAnswerIndex: 2
      }
    ]
  },
  {
    weekNumber: 8,
    title: "8. Hét: Dinamikus Memóriakezelés",
    description: "A malloc() és free() függvények használata.",
    difficulty: "hard",
    questions: [
      {
        questionText: "Mi történik legvalószínűbben, ha dinamikusan memóriát foglalunk a `malloc` segítségével, de elfelejtjük meghívni a `free` függvényt?",
        options: ["A fordító szintaktikai hibát jelez.", "A memória automatikusan felszabadul a függvény végén.", "Memóriaszivárgás (memory leak) jön létre.", "A program azonnal összeomlik."],
        correctAnswerIndex: 2
      },
      {
        questionText: "Melyik függvény foglal memóriát úgy, hogy a lefoglalt területet ki is nullázza?",
        options: ["calloc()", "malloc()", "free()", "sizeof()"],
        correctAnswerIndex: 0
      },
      {
        questionText: "Mit ad vissza a `malloc()`, ha nem sikerül lefoglalni a kért memóriát?",
        options: ["0 bájtos blokkot.", "NULL mutatót.", "-1 értéket.", "Leállítja a programot."],
        correctAnswerIndex: 1
      },
      {
        questionText: "Melyik függvénnyel méretezhető át egy korábban dinamikusan lefoglalt memóriablokk?",
        options: ["A malloc() újbóli meghívásával ugyanarra a mutatóra.", "resize()", "realloc()", "free()"],
        correctAnswerIndex: 2
      },
      {
        questionText: "Melyik kifejezés foglal helyesen memóriát 10 darab int típusú elemnek?",
        options: ["malloc(10)", "malloc(sizeof(10))", "calloc(10)", "malloc(10 * sizeof(int))"],
        correctAnswerIndex: 3
      }
    ]
  },
  {
    weekNumber: 9,
    title: "9. Hét: Haladó Sztringkezelés",
    description: "A <string.h> könyvtár beépített függvényei.",
    difficulty: "medium",
    questions: [
      {
        questionText: "Melyik könyvtári függvényt kell használni két C-sztring (karaktertömb) tartalmának biztonságos összehasonlítására?",
        options: ["== operátor", "strcmp()", "strcat()", "equals()"],
        correctAnswerIndex: 1
      },
      {
        questionText: "Mit ad vissza a `strlen(\"alma\")` hívás?",
        options: ["5", "4", "3", "6"],
        correctAnswerIndex: 1
      },
      {
        questionText: "Mi a `strcpy(cel, forras)` függvény feladata?",
        options: ["Összefűzi a két sztringet.", "Összehasonlítja a két sztringet.", "A forrás sztringet a cél tömbbe másolja.", "Megfordítja a forrás sztringet."],
        correctAnswerIndex: 2
      },
      {
        questionText: "Melyik fejlécfájl tartalmazza a strlen(), strcpy() és strcmp() függvények deklarációját?",
        options: ["<stdlib.h>", "<math.h>", "<stdio.h>", "<string.h>"],
        correctAnswerIndex: 3
      },
      {
        questionText: "Mit ad vissza a `strcmp()`, ha a két összehasonlított sztring azonos?",
        options: ["0", "-1", "true", "1"],
        correctAnswerIndex: 0
      }
    ]
  },
  {
    weekNumber: 10,
    title: "10. Hét: Struktúrák (Structs)",
    description: "Saját összetett adattípusok létrehozása.",
    difficulty: "medium",
    questions: [
      {
        questionText: "Milyen operátorral hivatkozunk egy struktúra belső elemére (tagjára), ha közvetlenül magát a változót használjuk?",
        options: ["Nyíl operátor (->)", "Pont operátor (.)", "Kettőspont (:)", "Index operátor ([])"],
        correctAnswerIndex: 1
      },
      {
        questionText: "Melyik operátorral érjük el egy struktúra tagját egy struktúrára mutató pointeren keresztül?",
        options: ["Pont (.)", "Csillag (*) önmagában", "Nyíl (->)", "És jel (&)"],
        correctAnswerIndex: 2
      },
      {
        questionText: "Mire való a `typedef` kulcsszó?",
        options: ["Törli a struktúra tagjait.", "Memóriát foglal egy új típusnak.", "Típuskonverziót végez futásidőben.", "Egy meglévő típusnak új (rövidebb) nevet ad."],
        correctAnswerIndex: 3
      },
      {
        questionText: "Mi a legfontosabb különbség a struktúra és a tömb között?",
        options: ["A struktúra tagjai különböző típusúak lehetnek, a tömb elemei azonos típusúak.", "A tömb elemei különböző típusúak lehetnek.", "Nincs különbség.", "A struktúra nem tartalmazhat tömböt."],
        correctAnswerIndex: 0
      },
      {
        questionText: "Mennyi a `p.y` értéke a `struct Pont { int x; int y; }; struct Pont p = {3, 4};` deklaráció után?",
        options: ["3", "4", "7", "0"],
        correctAnswerIndex: 1
      }
    ]
  },
  {
    weekNumber: 11,
    title: "11. Hét: Fájlkezelés I/O",
    description: "Szöveges fájlok írása és olvasása (fopen, fclose).",
    difficulty: "hard",
    questions: [
      {
        questionText: "Melyik móddal kell megnyitni egy szöveges fájlt az `fopen` függvénnyel, ha annak a meglévő tartalma végéhez szeretnénk új adatokat hozzáfűzni?",
        options: ["\"r\"", "\"w\"", "\"a\"", "\"x\""],
        correctAnswerIndex: 2
      },
      {
        questionText: "Mit ad vissza az `fopen()`, ha a fájl megnyitása nem sikerül?",
        options: ["EOF értéket.", "-1 értéket.", "Egy üres fájlt.", "NULL mutatót."],
        correctAnswerIndex: 3
      },
      {
        questionText: "Mi történik, ha egy már létező fájlt \"w\" módban nyitunk meg?",
        options: ["A fájl korábbi tartalma törlődik, és elölről íródik.", "Az új adatok a fájl végére kerülnek.", "Hibát kapunk, a fájl nem nyílik meg.", "A fájl csak olvasható lesz."],
        correctAnswerIndex: 0
      },
      {
        questionText: "Melyik függvénnyel írhatunk formázott szöveget egy megnyitott fájlba?",
        options: ["printf()", "fprintf()", "scanf()", "fopen()"],
        correctAnswerIndex: 1
      },
      {
        questionText: "Miért fontos az `fclose()` meghívása a fájlkezelés végén?",
        options: ["Nem szükséges soha.", "Törli a fájlt a lemezről.", "Kiírja a pufferben maradt adatokat, és felszabadítja a fájlhoz tartozó erőforrásokat.", "Átnevezi a fájlt."],
        correctAnswerIndex: 2
      }
    ]
  },
  {
    weekNumber: 12,
    title: "12. Hét: Preprocesszor és Makrók",
    description: "Konstansok és fordítás előtti direktívák.",
    difficulty: "hard",
    questions: [
      {
        questionText: "A preprocesszor eszköztárából melyik kulcsszóval hozhatunk létre makrókat és szimbolikus konstansokat a C nyelvben?",
        options: ["const", "#include", "#define", "macro"],
        correctAnswerIndex: 2
      },
      {
        questionText: "Mikor dolgozza fel a preprocesszor a direktívákat?",
        options: ["A tényleges fordítás előtt.", "A program futása közben.", "A linkelés után.", "Csak hiba esetén."],
        correctAnswerIndex: 0
      },
      {
        questionText: "Mire szolgál a fejlécfájlokban az `#ifndef` / `#define` / `#endif` szerkezet?",
        options: ["Gyorsítja a program futását.", "Megakadályozza a fejlécfájl többszöri beillesztését (include guard).", "Globális változót hoz létre.", "Kikapcsolja a fordító figyelmeztetéseit."],
        correctAnswerIndex: 1
      },
      {
        questionText: "Mi lesz a `NEGYZET(1+2)` értéke, ha a makró definíciója `#define NEGYZET(x) x*x`?",
        options: ["9", "6", "5", "3"],
        correctAnswerIndex: 2
      },
      {
        questionText: "Mi a különbség az `#include <fajl.h>` és az `#include \"fajl.h\"` forma között?",
        options: ["Nincs különbség.", "A < > forma csak C++-ban működik.", "Az idézőjeles forma tilos a C nyelvben.", "A < > a rendszer könyvtáraiban keres, az idézőjeles forma először a projekt saját mappájában."],
        correctAnswerIndex: 3
      }
    ]
  },
  {
    weekNumber: 13,
    title: "13. Hét: Láncolt Listák",
    description: "Dinamikus adatszerkezetek és pointerek összekapcsolása.",
    difficulty: "hard",
    questions: [
      {
        questionText: "Mit tartalmaz egy egyszerűen láncolt lista (Linked List) legutolsó csomópontjának mutatója (next pointer)?",
        options: ["A saját memóriacímét", "A lista fejét (head)", "NULL értéket", "A teljes memóriaterület méretét"],
        correctAnswerIndex: 2
      },
      {
        questionText: "Mi a lista első elemére mutató pointer szokásos neve?",
        options: ["tail", "head (fej)", "root", "next"],
        correctAnswerIndex: 1
      },
      {
        questionText: "Mi a láncolt lista fő előnye a tömbbel szemben?",
        options: ["Gyorsabb közvetlen elérés index alapján.", "Kevesebb memória elemenként.", "A mérete dinamikusan változhat, és a beszúrás/törlés nem igényli a többi elem mozgatását.", "Nincs szükség mutatókra."],
        correctAnswerIndex: 2
      },
      {
        questionText: "Milyen időbonyolultságú egy tetszőleges (n-edik) elem elérése egyszeresen láncolt listában?",
        options: ["O(1)", "O(n²)", "O(log n)", "O(n)"],
        correctAnswerIndex: 3
      },
      {
        questionText: "Mit kell tenni egy dinamikusan lefoglalt csomópont törlésekor a lista közepéről?",
        options: ["Az előző csomópont next mutatóját a törölt utánira állítani, majd a törölt csomópontot free()-vel felszabadítani.", "Semmit, a memória automatikusan felszabadul.", "Az egész listát újra le kell foglalni.", "A head mutatót NULL-ra kell állítani."],
        correctAnswerIndex: 0
      }
    ]
  },
  {
    weekNumber: 14,
    title: "14. Hét: Szemeszter Összefoglalás",
    description: "Végső ellenőrzés a C programozásból.",
    difficulty: "medium",
    questions: [
      {
        questionText: "Mi a szabványos belépési pontja (főfüggvénye) egy C programnak, ahonnan az operációs rendszer elindítja a végrehajtást?",
        options: ["start()", "init()", "main()", "run()"],
        correctAnswerIndex: 2
      },
      {
        questionText: "Mit ad meg a `sizeof` operátor?",
        options: ["Egy változó értékét.", "Egy tömb elemszámát minden esetben.", "Egy típus vagy változó méretét bájtban.", "Egy sztring hosszát."],
        correctAnswerIndex: 2
      },
      {
        questionText: "Melyik a helyes többsoros megjegyzés jelölése a C nyelvben?",
        options: ["// ... //", "<!-- ... -->", "# ... #", "/* ... */"],
        correctAnswerIndex: 3
      },
      {
        questionText: "Mi történik az `int *p = malloc(sizeof(int)); free(p); *p = 5;` kód futásakor?",
        options: ["Nem definiált viselkedés: felszabadított memóriát használunk (lógó mutató).", "Fordítási hiba keletkezik.", "A memória automatikusan újrafoglalódik.", "Biztonságosan 5 lesz az érték."],
        correctAnswerIndex: 0
      },
      {
        questionText: "Melyik utasítással olvasunk be helyesen egy egész számot a billentyűzetről az x változóba?",
        options: ["scanf(\"%d\", x);", "scanf(\"%d\", &x);", "printf(\"%d\", &x);", "gets(x);"],
        correctAnswerIndex: 1
      }
    ]
  }
];

// ITT VAN A LOGIKA:
const seedQuizzes = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Adatbázis kapcsolat létrejött.');

    // Elsősorban a bemutató tanárhoz (seedDemoUsers.js) rendeljük a tartalmat, ha az nincs, bármelyik tanárhoz
    const teacher = await User.findOne({ email: 'tanar@demo.hu' }) || await User.findOne({ role: 'teacher' });
    if (!teacher) {
      console.log('Hiba: nincs oktatói fiók az adatbázisban. Futtasd a node seedDemoUsers.js parancsot, vagy regisztrálj egy oktatót.');
      process.exit(1);
    }

    console.log(`Kijelölt oktató a kvízekhez: ${teacher.username}`);

    // Csak a korábbi heti (seedelt) kvízeket és a hozzájuk tartozó kérdéseket és eredményeket töröljük,
    // a tanár által kézzel létrehozott kvízek érintetlenek maradnak.
    const oldQuizzes = await Quiz.find({ title: { $regex: 'Hét:' } }, '_id');
    const oldIds = oldQuizzes.map(q => q._id);

    // A törölt kvízekért kapott XP visszavonása (ugyanúgy, mint a kvíz törlésekor a felületen):
    // diákonként és kvízenként a legjobb százalék járt XP-ként, ezt vonjuk le, majd újraszámoljuk a szintet.
    const oldResults = await Result.find({ quizId: { $in: oldIds } });
    const xpByStudent = {};
    const bestByStudentQuiz = {};
    oldResults.forEach(r => {
      const key = `${r.studentId}_${r.quizId}`;
      bestByStudentQuiz[key] = Math.max(bestByStudentQuiz[key] || 0, r.percentage);
    });
    Object.entries(bestByStudentQuiz).forEach(([key, best]) => {
      const studentId = key.split('_')[0];
      xpByStudent[studentId] = (xpByStudent[studentId] || 0) + best;
    });
    for (const [studentId, xp] of Object.entries(xpByStudent)) {
      const student = await User.findById(studentId);
      if (!student) continue;
      student.xp = Math.max(0, (student.xp || 0) - xp);
      let level = 1, rest = student.xp, needed = 100;
      while (rest >= needed) { rest -= needed; level++; needed = level * 100; }
      student.level = level;
      await student.save();
    }

    await Question.deleteMany({ quizId: { $in: oldIds } });
    await Result.deleteMany({ quizId: { $in: oldIds } });
    await Quiz.deleteMany({ _id: { $in: oldIds } });
    console.log(`Korábbi heti kvízek törölve (${oldIds.length} db, a hozzájuk tartozó kérdésekkel és eredményekkel).`);

    // Kvízek és Kérdések mentése külön-külön
    for (const quizItem of quizzesData) {
      // 1. Kvíz mentése (kérdések nélkül)
      const newQuiz = new Quiz({
        weekNumber: quizItem.weekNumber,
        title: quizItem.title,
        description: quizItem.description,
        difficulty: quizItem.difficulty,
        teacherId: teacher._id
      });
      const savedQuiz = await newQuiz.save();

      // 2. Kérdések mentése a savedQuiz._id-val összekötve
      const questionsToInsert = quizItem.questions.map(q => ({
        quizId: savedQuiz._id,
        questionText: q.questionText,
        options: q.options,
        correctAnswerIndex: q.correctAnswerIndex
      }));

      await Question.insertMany(questionsToInsert);
      console.log(`${quizItem.title} feltöltve (${questionsToInsert.length} kérdéssel).`);
    }

    console.log('Kész: mind a 14 heti kvíz és a kérdéseik feltöltve.');

  } catch (err) {
    console.error('Hiba történt:', err);
  } finally {
    mongoose.connection.close();
    process.exit(0);
  }
};

seedQuizzes();