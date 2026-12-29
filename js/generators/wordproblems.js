// Word problems, modelled on part 3 of the official demonstration test (Ministry, יסודי תשפ"ה):
// equal groups, divide then multiply, proportion, number riddles, balance equations, multi-step stories.
// Every explanation teaches the modelling step first ("what is the story asking?") and then the calculation.
// See docs/SOURCE_MAP.md. All text is without nikud.
// Each kind of story has several settings, so the same sentence does not come back with only the numbers changed.
import { makeRng, placeOptions } from '../rng.js?v=my98z09x';

export const GEN = { id: 'wordproblems', version: 3 };

const clock = (h, m) => `${h}:${String(m).padStart(2, '0')}`;

const T = {
  // ---------- difficulty 1: one step, the work is choosing the operation ----------
  groups(rng) {
    const ctx = rng.pick([
      ['בכיתה יש', 'שולחנות', 'ליד כל שולחן יושבים', 'ילדים', 'כמה ילדים יושבים בכיתה?', 'ילדים'],
      ['במדף יש', 'קופסאות', 'בכל קופסה יש', 'עפרונות', 'כמה עפרונות יש במדף?', 'עפרונות'],
      ['בחניון יש', 'שורות', 'בכל שורה חונות', 'מכוניות', 'כמה מכוניות חונות בחניון?', 'מכוניות'],
      ['בגינה יש', 'ערוגות', 'בכל ערוגה שתלו', 'פרחים', 'כמה פרחים שתלו בגינה?', 'פרחים'],
      ['באוטובוס יש', 'שורות', 'בכל שורה יש', 'מושבים', 'כמה מושבים יש באוטובוס?', 'מושבים'],
      ['בספריית הכיתה יש', 'מדפים', 'על כל מדף עומדים', 'ספרים', 'כמה ספרים עומדים על המדפים?', 'ספרים'],
    ]);
    const a = rng.int(4, 9), b = rng.int(3, 9);
    return {
      subtype: 'equal-groups', text: `${ctx[0]} ${a} ${ctx[1]}. ${ctx[2]} ${b} ${ctx[3]}. ${ctx[4]}`, unit: ctx[5], answer: a * b,
      model: 'יש כמה קבוצות שוות, ושואלים כמה יש בסך הכול. כשיש קבוצות שוות, כופלים.', steps: [`${a} × ${b} = ${a * b}`],
      wrong: [[a + b, 'wrong-operation'], [a * b + b, 'off-by-one-group'], [a * b - a, 'off-by-one-group']], params: { a, b },
    };
  },
  share(rng) {
    const k = rng.int(3, 8), each = rng.int(4, 9), n = k * each;
    const ctx = rng.pick([
      ['סבתא אפתה', 'עוגיות וחילקה אותן שווה בשווה בין', 'נכדים', 'כמה עוגיות קיבל כל נכד?', 'עוגיות'],
      ['המורה חילקה', 'מדבקות שווה בשווה בין', 'תלמידים', 'כמה מדבקות קיבל כל תלמיד?', 'מדבקות'],
      ['אבא חילק', 'סוכריות שווה בשווה בין', 'ילדים', 'כמה סוכריות קיבל כל ילד?', 'סוכריות'],
      ['המאמן סידר', 'שחקנים בקבוצות שוות, ויצאו', 'קבוצות', 'כמה שחקנים יש בכל קבוצה?', 'שחקנים'],
      ['הגנן שתל', 'שתילים בשורות שוות, ויצאו', 'שורות', 'כמה שתילים יש בכל שורה?', 'שתילים'],
    ]);
    return {
      subtype: 'sharing', text: `${ctx[0]} ${n} ${ctx[1]} ${k} ${ctx[2]}. ${ctx[3]}`, unit: ctx[4], answer: each,
      model: 'מחלקים כמות לקבוצות שוות ושואלים כמה יש בכל קבוצה. כשמחלקים שווה בשווה, עושים חילוק.', steps: [`${n} ÷ ${k} = ${each}`],
      wrong: [[n - k, 'wrong-operation'], [each + 1, 'off-by-one'], [k, 'copied-number']], params: { n, k },
    };
  },
  // ---------- difficulty 2: two steps, or a relation that must be understood first ----------
  divideThenMultiply(rng) { // official question 4
    const boxes = rng.int(3, 9), per = rng.int(4, 9), sold = rng.int(2, boxes - 1), n = boxes * per;
    const story = rng.pick([
      () => { const [noun, pron] = rng.pick([['מטריות', 'אותן'], ['כדורים', 'אותם'], ['מחברות', 'אותן']]); // object pronoun agrees with the noun
        return { unit: noun, one: 'בארגז אחד', done: 'בארגזים שנמכרו',
          text: `בחנות יש ${n} ${noun}. המוכר חילק ${pron} ל-${boxes} ארגזים, כך שבכל ארגז יש מספר שווה של ${noun}. השבוע נמכרו ${sold} ארגזים. כמה ${noun} נמכרו השבוע?` }; },
      () => ({ unit: 'עוגיות', one: 'במגש אחד', done: 'במגשים שנמכרו',
        text: `במאפייה אפו ${n} עוגיות וסידרו אותן על ${boxes} מגשים, כך שבכל מגש יש אותו מספר של עוגיות. בבוקר נמכרו ${sold} מגשים. כמה עוגיות נמכרו בבוקר?` }),
      () => ({ unit: 'ספרים', one: 'על מדף אחד', done: 'על המדפים שנקראו',
        text: `בספרייה הגיעו ${n} ספרים חדשים. הספרנית סידרה אותם על ${boxes} מדפים, כך שעל כל מדף יש מספר שווה של ספרים. הילדים כבר קראו את כל הספרים שעל ${sold} מדפים. כמה ספרים הם כבר קראו?` }),
      () => ({ unit: 'ביצים', one: 'בתבנית אחת', done: 'בתבניות שנשלחו',
        text: `בלול נאספו ${n} ביצים, והן חולקו שווה בשווה ל-${boxes} תבניות. ${sold} תבניות נשלחו לחנות. כמה ביצים נשלחו לחנות?` }),
    ])();
    return {
      subtype: 'divide-then-multiply', unit: story.unit, answer: per * sold, text: story.text,
      model: `יש כאן שני שלבים. קודם צריך לגלות כמה יש ${story.one}, ורק אחר כך כמה יש ${story.done}.`,
      steps: [`${n} ÷ ${boxes} = ${per}  (${story.one})`, `${per} × ${sold} = ${per * sold}  (${story.done})`],
      wrong: [[per, 'first-step-only'], [sold * boxes, 'wrong-operation'], [n - per * sold, 'answered-other-question'], [per * sold + per, 'off-by-one-group']], params: { n, boxes, sold },
    };
  },
  proportion(rng) { // official question 5
    const base = rng.pick([6, 8, 12, 15, 20]), times = rng.int(3, 7);
    const story = rng.pick([
      () => { const per = rng.pick([1, 2, 3]); return { per, unit: 'קילוגרם',
        text: `בגן משחקים כל הקוביות זהות. המשקל של ${base} קוביות הוא ${per} קילוגרם. מה המשקל של ${base * times} קוביות?` }; },
      () => { const per = rng.pick([2, 3, 5]); return { per, unit: 'שקלים',
        text: `בחנות, ${base} מדבקות עולות ${per} שקלים. כמה עולות ${base * times} מדבקות?` }; },
      () => { const per = rng.pick([2, 3, 4]); return { per, unit: 'דקות',
        text: `מכונה ממלאת ${base} בקבוקים ב-${per} דקות, תמיד באותה מהירות. כמה דקות ייקח לה למלא ${base * times} בקבוקים?` }; },
      () => { const per = rng.pick([5, 6, 9]); return { per, unit: 'מטרים',
        text: `כל ${base} צעדים של יעל הם ${per} מטרים. כמה מטרים תעבור יעל ב-${base * times} צעדים?` }; },
    ])();
    const perKg = story.per;
    return {
      subtype: 'proportion', unit: story.unit, answer: times * perKg, text: story.text,
      model: `צריך לבדוק כמה פעמים ${base} נכנס ב-${base * times}. כל פעם כזאת היא ${perKg} ${story.unit}.`,
      steps: [`${base * times} ÷ ${base} = ${times}  (כמה קבוצות של ${base})`, `${times} × ${perKg} = ${times * perKg}  (${story.unit})`],
      wrong: [[times * perKg + 1, 'off-by-one'], [times + perKg, 'wrong-operation'], [times * perKg * 2, 'wrong-operation'], [times * perKg - 1, 'off-by-one']], params: { base, times, perKg },
    };
  },
  balance(rng) { // official question 6
    const b = rng.int(3, 9), c = rng.int(3, 9), a = rng.int(5, b * c - 2), x = b * c - a;
    // The same balance, written four ways, so the missing number is not always in the same place.
    const equation = rng.pick([`${a} + ? = ${b} × ${c}`, `? + ${a} = ${b} × ${c}`, `${b} × ${c} = ${a} + ?`, `${b} × ${c} − ? = ${a}`]);
    return {
      subtype: 'balance-equation', unit: '', answer: x, equation,
      text: 'לפניכם תרגיל שחסר בו מספר. מהו המספר החסר?',
      model: 'שני הצדדים של סימן השווה חייבים להיות שווים. קודם מחשבים את הצד השלם, ואז מוצאים מה חסר בצד השני.',
      steps: [`${b} × ${c} = ${b * c}`, `${b * c} − ${a} = ${x}`, `${a} + ${x} = ${b * c}`],
      wrong: [[b * c, 'first-step-only'], [b * c + a, 'wrong-operation'], [Math.abs(a - b), 'ignored-one-side'], [x + 1, 'off-by-one']], params: { a, b, c },
    };
  },
  change(rng) {
    const price = rng.int(4, 9), count = rng.int(3, 6), extra = rng.int(6, 15), paid = rng.pick([50, 100]);
    const total = price * count + extra;
    const [text, things] = rng.pick([
      [`דניאל קנה ${count} מחברות. כל מחברת עולה ${price} שקלים. הוא קנה גם קלמר שעולה ${extra} שקלים, ושילם בשטר של ${paid} שקלים. כמה עודף קיבל?`, 'המחברות'],
      [`מיכל קנתה ${count} גלידות. כל גלידה עולה ${price} שקלים. היא קנתה גם ספר צביעה שעולה ${extra} שקלים, ושילמה בשטר של ${paid} שקלים. כמה עודף קיבלה?`, 'הגלידות'],
      [`סבא קנה ${count} חבילות זרעים. כל חבילה עולה ${price} שקלים. הוא קנה גם עציץ שעולה ${extra} שקלים, ושילם בשטר של ${paid} שקלים. כמה עודף קיבל?`, 'הזרעים'],
      [`המורה קנתה ${count} קופסאות גירים. כל קופסה עולה ${price} שקלים. היא קנתה גם לוח קטן שעולה ${extra} שקלים, ושילמה בשטר של ${paid} שקלים. כמה עודף קיבלה?`, 'הגירים'],
    ]);
    return {
      subtype: 'multi-step-money', unit: 'שקלים', answer: paid - total, text,
      model: 'עודף הוא מה שנשאר מהשטר אחרי שמשלמים. לכן קודם מחשבים כמה עלתה כל הקנייה, ורק בסוף מחסרים מהשטר.',
      steps: [`${count} × ${price} = ${count * price}  (${things})`, `${count * price} + ${extra} = ${total}  (כל הקנייה)`, `${paid} − ${total} = ${paid - total}  (העודף)`],
      wrong: [[total, 'first-step-only'], [paid - count * price, 'skipped-a-step'], [paid - total + 10, 'borrow-slip'], [paid - price - extra, 'skipped-a-step']], params: { price, count, extra, paid },
    };
  },
  compare(rng) {
    const a = rng.int(6, 15), k = rng.int(2, 4);
    const [n1, n2, g] = rng.pick([['יעל', 'נועה', 'f'], ['איתי', 'עומר', 'm'], ['מאיה', 'תמר', 'f']]);
    const both = g === 'f' ? 'שתיהן' : 'שניהם';
    const [text, unit] = rng.pick([
      [`ל${n1} יש ${a} מדבקות. ל${n2} יש פי ${k} מדבקות מאשר ל${n1}. כמה מדבקות יש ל${both} ביחד?`, 'מדבקות'],
      [`ל${n1} יש ${a} גולות. ל${n2} יש פי ${k} גולות מאשר ל${n1}. כמה גולות יש ל${both} ביחד?`, 'גולות'],
      [`השבוע ${n1} ${g === 'f' ? 'קראה' : 'קרא'} ${a} עמודים, ו${n2} ${g === 'f' ? 'קראה' : 'קרא'} פי ${k} יותר עמודים. כמה עמודים קראו ${both} ביחד?`, 'עמודים'],
    ]);
    return {
      subtype: 'comparison-times', unit, answer: a + a * k, text,
      model: `"פי ${k}" פירושו כפול ${k}. קודם מוצאים כמה יש ל${n2}, ואחר כך מחברים את שתי הכמויות, כי שאלו כמה יש ביחד.`,
      steps: [`${a} × ${k} = ${a * k}  (${n2})`, `${a} + ${a * k} = ${a + a * k}  (ביחד)`],
      wrong: [[a * k, 'first-step-only'], [a + k, 'wrong-operation'], [a + a + k, 'wrong-operation'], [a * k + a * k, 'answered-other-question']], params: { a, k },
    };
  },
  // ---------- difficulty 3: two-digit multiplication and riddles, as in the official sample ----------
  hall(rng) { // official question 2: 17 rows, 187 chairs (S6 tells the same story in a cinema)
    const rows = rng.int(12, 19), per = rng.pick([11, 12, 13, 14, 15]);
    const [text, unit] = rng.pick([
      [`באולם הרצאות יש ${rows} שורות. בכל שורה יש ${per} כיסאות. כמה כיסאות יש באולם?`, 'כיסאות'],
      [`באולם הקולנוע יש ${rows} שורות, ובכל שורה יש ${per} מושבים. כמה מושבים יש באולם הקולנוע?`, 'מושבים'],
      [`במטע יש ${rows} שורות של עצים. בכל שורה נטועים ${per} עצים. כמה עצים יש במטע?`, 'עצים'],
      [`במגרש החניה יש ${rows} שורות. בכל שורה יש מקום ל-${per} מכוניות. לכמה מכוניות יש מקום במגרש?`, 'מכוניות'],
      [`בספר יש ${rows} פרקים, ובכל פרק יש ${per} עמודים. כמה עמודים יש בספר?`, 'עמודים'],
    ]);
    return {
      subtype: 'two-digit-multiplication', unit, answer: rows * per, text,
      model: 'כשיש קבוצות שוות, כופלים. כשהמספרים גדולים, מפרקים אחד מהם לעשרות ואחדות.',
      steps: [`${rows} × 10 = ${rows * 10}`, `${rows} × ${per - 10} = ${rows * (per - 10)}`, `${rows * 10} + ${rows * (per - 10)} = ${rows * per}`],
      wrong: [[rows * 10 + (per - 10), 'partial-product'], [rows * per - 10, 'borrow-slip'], [rows + per, 'wrong-operation'], [rows * per + rows, 'off-by-one-group']], params: { rows, per },
    };
  },
  chain(rng) { // official Grade 3 example 2 (Karni 2022): each part is described relative to the parts before it
    const d1 = rng.int(12, 25), more = rng.int(6, 15), extra = rng.int(8, 24), d2 = d1 + more, d3 = d1 + d2 + extra;
    const story = rng.pick([
      () => { const club = rng.pick(['לחוג הריצה', 'לחוג השחמט', 'לספרייה', 'לחוג הציור']);
        return { unit: 'ילדים', L: ['יום ראשון', 'יום שלישי', 'ראשון ושלישי יחד', 'יום חמישי', 'שלושת הימים'],
          text: `ביום ראשון הגיעו ${club} ${d1} ילדים. ביום שלישי הגיעו ${more} ילדים יותר מאשר ביום ראשון. ביום חמישי הגיעו ${extra} ילדים יותר מאשר בימים ראשון ושלישי יחד. כמה ילדים הגיעו ${club} בשלושת הימים יחד?` }; },
      () => ({ unit: 'בולים', L: ['השבוע הראשון', 'השבוע השני', 'שני השבועות הראשונים', 'השבוע השלישי', 'שלושת השבועות'],
        text: `בשבוע הראשון אסף עידו ${d1} בולים. בשבוע השני הוא אסף ${more} בולים יותר מאשר בשבוע הראשון. בשבוע השלישי הוא אסף ${extra} בולים יותר מאשר בשני השבועות הראשונים יחד. כמה בולים אסף עידו בשלושת השבועות?` }),
      () => ({ unit: 'עמודים', L: ['היום הראשון', 'היום השני', 'שני הימים הראשונים', 'היום השלישי', 'שלושת הימים'],
        text: `ביום הראשון קראה שירה ${d1} עמודים. ביום השני היא קראה ${more} עמודים יותר מאשר ביום הראשון. ביום השלישי היא קראה ${extra} עמודים יותר מאשר בשני הימים הראשונים יחד. כמה עמודים קראה שירה בשלושת הימים?` }),
    ])();
    const L = story.L;
    return {
      subtype: 'relational-chain', unit: story.unit, answer: d1 + d2 + d3, text: story.text,
      model: 'כל חלק בסיפור מתואר בעזרת החלקים שלפניו, ולכן מחשבים לפי הסדר: הראשון ידוע, ממנו מוצאים את השני, ומשניהם את השלישי. רק בסוף מחברים את שלושתם.',
      steps: [`${d1} + ${more} = ${d2}  (${L[1]})`, `${d1} + ${d2} = ${d1 + d2}  (${L[2]})`, `${d1 + d2} + ${extra} = ${d3}  (${L[3]})`, `${d1 + d2} + ${d3} = ${d1 + d2 + d3}  (${L[4]})`],
      wrong: [[d3, 'answered-other-question'], [d1 + d2 + d2 + extra, 'misread-relation'], [d1 + more + extra, 'added-the-numbers-in-the-text'], [d1 + d2 + d3 - 10, 'borrow-slip']], params: { d1, more, extra },
    };
  },
  rate(rng) { // official Grade 3 example 3 (Karni 2022): a daily rate, "פי", and weeks that must be turned into days
    const base = rng.pick([15, 20, 25, 30, 40]), k = rng.int(2, 5), weeks = rng.int(1, 3), days = weeks * 7;
    const [place, item] = rng.pick([['בקיוסק', 'קרטיבים'], ['במאפייה', 'לחמניות'], ['בדוכן', 'כוסות מיץ']]);
    const weeksText = weeks === 1 ? 'בשבוע הראשון' : weeks === 2 ? 'בשבועיים הראשונים' : 'בשלושת השבועות הראשונים';
    return {
      subtype: 'rate-with-units', unit: item, answer: base * k * days,
      text: `${place} מוכרים ${base} ${item} ביום. לעומת זאת, בחודשי הקיץ מוכרים בכל יום פי ${k} יותר ${item}. כמה ${item} מכרו ${place} ${weeksText} של חודש יולי?`,
      model: `יש כאן שלושה דברים לשים לב אליהם: יולי הוא חודש קיץ, "פי ${k}" פירושו כפול ${k}, ושבועות צריך להפוך לימים.`,
      steps: [`${base} × ${k} = ${base * k}  (ביום קיץ אחד)`, `${weeks} × 7 = ${days}  (ימים)`, `${base * k} × ${days} = ${base * k * days}  (בסך הכול)`],
      wrong: [[base * days, 'ignored-the-summer-rate'], [base * k * weeks, 'forgot-weeks-to-days'], [base * k * 30, 'whole-month'], [base * k * days * 2, 'wrong-operation']], params: { base, k, weeks },
    };
  },
  riddle(rng) { // official question 3
    const tens = rng.int(1, 7), diff = rng.int(1, 9 - tens), units = tens + diff, n = tens * 10 + units;
    const parity = n % 2 ? 'אי-זוגי' : 'זוגי';
    const fits = [];
    for (let x = 10; x <= 99; x++) { const t = Math.floor(x / 10), u = x % 10; if (x % 2 === n % 2 && t + u === tens + units && u - t === diff) fits.push(x); }
    if (fits.length !== 1) return null;
    const partial = [];
    for (let x = 10; x <= 99 && partial.length < 12; x++) {
      const t = Math.floor(x / 10), u = x % 10, ok = [x % 2 === n % 2, t + u === tens + units, u - t === diff].filter(Boolean).length;
      if (ok === 2 || (ok === 1 && t + u === tens + units)) partial.push([x, 'partial-conditions']);
    }
    return {
      subtype: 'number-riddle', unit: '', answer: n,
      text: `אני מספר ${parity}, ואני מורכב מ-2 ספרות. סכום הספרות שלי הוא ${tens + units}. ספרת האחדות שלי גדולה ב-${diff} מספרת העשרות שלי. מי אני?`,
      model: 'בחידה כזאת כל התנאים חייבים להתקיים ביחד. בודקים כל תשובה מול כל תנאי, ומוחקים תשובה ברגע שתנאי אחד לא מתקיים.',
      steps: [`${tens} + ${units} = ${tens + units}  (סכום הספרות)`, `${units} − ${tens} = ${diff}  (ההפרש בין הספרות)`, `${n} הוא מספר ${parity}`],
      wrong: [...rng.shuffle(partial).slice(0, 3), [units * 10 + tens, 'reversed-digits'], [tens + units, 'copied-number']], params: { n, tens, units, diff },
    };
  },
  // A shared cost with change given back to each person (reported by prep sources for stage B: 5 × (16 − 2)).
  split(rng) {
    const n = rng.int(3, 6), bill = rng.pick([20, 50]), back = bill === 20 ? rng.int(2, 9) : rng.int(6, 20), per = bill - back, total = n * per;
    const text = rng.pick([
      `${n} חברים קנו ביחד מתנת יום הולדת. כל אחד מהם שילם בשטר של ${bill} שקלים, וכל אחד קיבל בחזרה ${back} שקלים עודף. כמה עלתה המתנה?`,
      `${n} ילדים קנו ביחד כרטיסים להצגה. כל ילד שילם בשטר של ${bill} שקלים, וכל ילד קיבל ${back} שקלים עודף. כמה שילמו הילדים על כל הכרטיסים?`,
      `${n} שכנים קנו ביחד עץ לגינה המשותפת. כל שכן נתן שטר של ${bill} שקלים, וכל אחד קיבל בחזרה ${back} שקלים. כמה עלה העץ?`,
    ]);
    return {
      subtype: 'shared-cost-change', unit: 'שקלים', answer: total, text,
      model: 'כל אחד קיבל חלק מהכסף בחזרה, ולכן קודם מוצאים כמה כל אחד שילם באמת, ורק אחר כך כופלים במספר האנשים.',
      steps: [`${bill} − ${back} = ${per}  (מה שכל אחד שילם באמת)`, `${n} × ${per} = ${total}  (בסך הכול)`],
      wrong: [[n * bill, 'ignored-the-change'], [per, 'first-step-only'], [n * bill - back, 'subtracted-change-once'], [n * (bill + back), 'wrong-operation']], params: { n, bill, back },
    };
  },
  // How long something lasted, across a full hour (clock and time: reported by prep sources for Grade 3).
  duration(rng) {
    const h = rng.int(8, 16), sm = rng.pick([10, 15, 20, 25, 30, 35, 40, 45, 50]), dur = rng.pick([45, 50, 55, 65, 70, 75, 80, 85, 90, 95, 100, 105, 110]);
    if (sm + dur <= 60) return null; // the point of the question is crossing the full hour
    const endAll = h * 60 + sm + dur, eh = Math.floor(endAll / 60), em = endAll % 60;
    const [text, what] = rng.pick([
      [`ההצגה התחילה בשעה ${clock(h, sm)} ונגמרה בשעה ${clock(eh, em)}. כמה דקות נמשכה ההצגה?`, 'ההצגה'],
      [`האימון של נועה התחיל בשעה ${clock(h, sm)} ונגמר בשעה ${clock(eh, em)}. כמה דקות נמשך האימון?`, 'האימון'],
      [`הרכבת יצאה מהתחנה בשעה ${clock(h, sm)} והגיעה לתחנה האחרונה בשעה ${clock(eh, em)}. כמה דקות נמשכה הנסיעה?`, 'הנסיעה'],
    ]);
    const toHour = 60 - sm, full = eh - h - 1;
    const steps = [`${toHour} דקות מ-${clock(h, sm)} עד ${clock(h + 1, 0)}`];
    let sum = toHour;
    if (full > 0) { steps.push(`${full} × 60 = ${full * 60}  (שעות שלמות עד ${clock(eh, 0)})`); steps.push(`${sum} + ${full * 60} = ${sum + full * 60}`); sum += full * 60; }
    if (em > 0) { steps.push(`${sum} + ${em} = ${sum + em}  (עד ${clock(eh, em)})`); sum += em; }
    return {
      subtype: 'time-duration', unit: 'דקות', answer: dur, text,
      model: `בשעה יש 60 דקות, ולא 100. לכן לא מחסרים את השעות כמו מספרים רגילים. סופרים קודם עד השעה העגולה, ואז ממשיכים עד הסוף של ${what}.`,
      steps,
      wrong: [[(eh * 100 + em) - (h * 100 + sm), 'clock-as-decimal'], [dur - 60, 'forgot-an-hour'], [dur + 60, 'extra-hour'], [(eh - h) * 60, 'whole-hours-only']], params: { dur, h, sm },
    };
  },
};

const BY_DIFFICULTY = { 1: ['groups', 'share'], 2: ['divideThenMultiply', 'proportion', 'balance', 'change', 'compare'], 3: ['hall', 'riddle', 'chain', 'rate', 'change', 'split', 'duration'] };

export function generateWordProblem(seed, { difficulty = 2, template, debug = false } = {}) {
  for (let attempt = 0; attempt < 200; attempt++) {
    const s = (seed + attempt * 7919) >>> 0;
    const rng = makeRng(s);
    const name = template || rng.pick(BY_DIFFICULTY[difficulty] || BY_DIFFICULTY[2]);
    const q = T[name](rng);
    if (!q || !Number.isInteger(q.answer) || q.answer <= 0) continue;
    const found = [];
    for (const [v, tag] of q.wrong) if (Number.isInteger(v) && v > 0 && v !== q.answer && !found.some((f) => f.value === v)) found.push({ value: v, tag });
    if (found.length < 3) continue;
    const placed = placeOptions(rng, { value: q.answer, tag: null }, found.slice(0, 3));
    const item = {
      id: `wordproblems-${s}-${difficulty}`, category: 'wordproblems', subtype: q.subtype, ruleFamily: q.subtype, difficulty, variant: name,
      gen: { ...GEN, seed: s, template: name },
      prompt: q.text,
      stem: q.equation ? { kind: 'equation', text: q.equation } : { kind: 'none' },
      options: placed.options.map((o) => ({ kind: 'number', value: o.value, unit: q.unit, tag: o.tag })),
      correctIndex: placed.correctIndex,
      hint: 'לפני שמחשבים: מה בדיוק שואלים? ומה צריך לדעת קודם כדי לענות?',
      explanation: { text: q.model, lines: q.steps },
      rejectsBeforeAccept: attempt,
    };
    if (debug) item._params = { name, ...q.params, answer: q.answer };
    return item;
  }
  throw new Error('word problem generator failed for seed ' + seed);
}
