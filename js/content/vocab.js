// Vocabulary lessons: hard words Leo already met in verbal items. A parent sits with him and reads the cards along.
// Each word: a short meaning for the answer options (about as long as the wrong ones, so length gives nothing away), a fuller one for the card, the sentence he saw it in (with its item id), one new example, and three wrong meanings
// for the "what does it mean" question. Wrong meanings are plainly different, never near-synonyms.
// "fits" items: a new sentence, the word fills the blank; option 0 is the correct one, the app shuffles.

export const VOCAB = {
  'מפרך': {
    short: 'קשה מאוד ומעייף',
    meaning: 'קשה מאוד ומעייף. (וגם: דרך מפרכת)',
    seen: { item: 'sen-009', text: 'המדריך הסביר שהמסלול <b>מפרך</b>, ולכן ביקש מכל המטיילים להצטייד בהרבה מים.' },
    example: 'אחרי אימון <b>מפרך</b> של שעתיים, כל השחקנים היו עייפים מאוד.',
    wrong: ['קצר ונוח', 'יפה ומלא נוף', 'רטוב ומלא בוץ'],
  },
  'ערנות': {
    short: 'שמים לב טוב למה שקורה',
    meaning: 'שמים לב טוב למה שקורה מסביב, לא נרדמים ולא מפספסים.',
    seen: { item: 'sen-008', text: 'בזכות ה<b>ערנות</b> של השכנים, השרפה כובתה לפני שגרמה נזק.' },
    example: 'השומר שמר על <b>ערנות</b> כל הלילה, ולא נרדם לרגע.',
    wrong: ['עייפות גדולה', 'כעס רב', 'רצון לתת לאחרים'],
  },
  'אדישות': {
    short: 'לא אכפת, לא מתעניינים',
    meaning: 'לא אכפת לך. לא מתעניינים ולא מתרגשים ממה שקורה.',
    seen: { item: 'sen-008', text: 'באותה שאלה, "<b>אדישות</b>" הייתה תשובה לא נכונה: שכנים שלא אכפת להם לא היו מזעיקים כבאים.' },
    example: 'הוא הסתכל על הזיקוקים ב<b>אדישות</b>, כאילו לא קורה שום דבר מיוחד.',
    wrong: ['שמחה גדולה', 'פחד חזק', 'סקרנות, רצון לדעת'],
  },
  'רשלנות': {
    short: 'חוסר זהירות שגורם נזק',
    meaning: 'עושים משהו בלי לשים לב ובלי זהירות, ובגלל זה קורה נזק.',
    seen: { item: 'sen-008', text: 'גם "<b>רשלנות</b>" הייתה שם תשובה לא נכונה: בגלל רשלנות שרפות מתחילות, לא נגמרות.' },
    example: 'בגלל <b>רשלנות</b>, מישהו השאיר את הברז פתוח והמטבח הוצף.',
    wrong: ['זהירות רבה', 'מהירות גדולה', 'אומץ'],
  },
  'מרתק': {
    short: 'מעניין מאוד',
    meaning: 'מעניין מאוד, כל כך שקשה להפסיק.',
    seen: { item: 'sen-011', text: 'מאחר שהספר היה כה <b>מרתק</b>, דנה לא הצליחה להתנתק ממנו עד שעת לילה מאוחרת.' },
    example: 'הסרט על הדינוזאורים היה <b>מרתק</b>, ואף אחד לא קם מהכיסא.',
    wrong: ['משעמם מאוד', 'מפחיד', 'ארוך מאוד'],
  },
  'להתנתק': {
    short: 'להיפרד, להפסיק להיות מחובר',
    meaning: 'להיפרד ממשהו, להפסיק להיות מחובר אליו.',
    seen: { item: 'sen-011', text: 'מאחר שהספר היה כה מרתק, דנה לא הצליחה <b>להתנתק</b> ממנו עד שעת לילה מאוחרת.' },
    example: 'קשה לי <b>להתנתק</b> מהמשחק כשקוראים לי לארוחת ערב.',
    wrong: ['להתחבר', 'להתעייף', 'להתחיל מחדש'],
  },
  'דליל': {
    short: 'דק, יש בו מעט',
    meaning: 'דק, יש בו מעט. ההפך מצפוף או סמיך.',
    seen: { item: 'sen-015', text: 'ככל שהמטפסים עלו גבוה יותר, האוויר נעשה <b>דליל</b> יותר, והיה להם קשה יותר לנשום.' },
    example: 'המרק יצא <b>דליל</b>, כמעט כמו מים.',
    wrong: ['חם', 'מלוכלך', 'צפוף מאוד'],
  },
};

export const VOCAB_FITS = {
  'fit-martek': { word: 'מרתק', sentence: 'הסיפור שסבא סיפר היה כל כך ____ , שאף אחד לא רצה ללכת לישון.',
    options: ['מרתק', 'מפרך', 'דליל', 'אדיש'], explain: 'סיפור שאף אחד לא רוצה לעזוב הוא סיפור מעניין מאוד: מרתק.' },
  'fit-eranut': { word: 'ערנות', sentence: 'השכנה שמה לב לריח של עשן והזעיקה כבאים. בזכות ה____ שלה, הבית ניצל.',
    options: ['ערנות', 'אדישות', 'רשלנות', 'עייפות'], explain: 'היא שמה לב מהר למה שקורה, וזו ערנות. אדישות ורשלנות לא מצילות בתים.' },
  'fit-hitnatek': { word: 'להתנתק', sentence: 'לפני השינה כדאי ____ מהמסך ולסגור את הטאבלט.',
    options: ['להתנתק', 'להתחבר', 'להתלהב', 'להתקרב'], explain: 'סוגרים את הטאבלט כדי להיפרד מהמסך: להתנתק.' },
  'fit-mefarech': { word: 'מפרך', sentence: 'הטיפוס על ההר היה ____ : שלוש שעות של עלייה תלולה, וכולם הגיעו לפסגה עייפים ומזיעים.',
    options: ['מפרך', 'קצר', 'משעמם', 'דליל'], explain: 'שלוש שעות של עלייה, וכולם עייפים: זה טיפוס קשה מאוד ומעייף, מפרך.' },
  'fit-dalil': { word: 'דליל', sentence: 'השיער של סבא נעשה ____ , ואפשר לראות את הקרחת דרכו.',
    options: ['דליל', 'מפרך', 'מרתק', 'ערני'], explain: 'יש מעט שערות, ואפשר לראות ביניהן: שיער דליל.' },
  'fit-adishut': { word: 'אדישות', sentence: 'דני סיפר שניצח בתחרות, אבל אחיו הגיב ב____ : הוא אפילו לא הרים את הראש מהספר.',
    options: ['אדישות', 'התלהבות', 'ערנות', 'רשלנות'], explain: 'לאח לא היה אכפת, הוא לא התעניין בכלל: אדישות.' },
  'fit-rashlanut': { word: 'רשלנות', sentence: 'בגלל ה____ של הנהג, שלא הסתכל אחורה לפני שנסע, המכונית פגעה בפח.',
    options: ['רשלנות', 'זהירות', 'ערנות', 'סקרנות'], explain: 'הנהג לא נזהר, ובגלל זה קרה נזק: רשלנות.' },
};

// Lessons in the order they are taught. Each mission with a vocab lesson: cards, then these questions in this order.
// 'meaning' and 'fits' are new questions; 'item' brings back a sentence he already answered, now with the word known.
export const VOCAB_LESSONS = {
  'vocab-1': {
    words: ['מפרך', 'ערנות', 'אדישות', 'רשלנות', 'מרתק', 'להתנתק', 'דליל'],
    questions: [
      // Every word twice: once "what does it mean", once in a new sentence, never back to back.
      { meaning: 'מפרך' }, { fits: 'fit-martek' }, { meaning: 'אדישות' }, { fits: 'fit-eranut' }, { meaning: 'דליל' },
      { fits: 'fit-hitnatek' }, { meaning: 'רשלנות' }, { fits: 'fit-mefarech' }, { meaning: 'ערנות' }, { fits: 'fit-adishut' },
      { meaning: 'מרתק' }, { fits: 'fit-dalil' }, { meaning: 'להתנתק' }, { fits: 'fit-rashlanut' },
      { item: 'sen-015' }, { item: 'sen-009' },
    ],
  },
};
