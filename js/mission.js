// Builds one mission as a designed sequence, not random picks.
// Precedence when rules collide (PLAN.md section 4): time budget, lesson needs, scheduled review, variety.
import { makeRng, placeOptions } from './rng.js?v=my98z09x';
import { generateFigural } from './generators/figural.js?v=my98z09x';
import { generateGlyph } from './generators/glyph.js?v=my98z09x';
import { generateNumShapes } from './generators/numshapes.js?v=my98z09x';
import { generateArithmetic } from './generators/arithmetic.js?v=my98z09x';
import { generateWordProblem } from './generators/wordproblems.js?v=my98z09x';
import { VERBAL_BANK } from './content/verbal.js?v=my98z09x';
import { VOCAB, VOCAB_FITS, VOCAB_LESSONS } from './content/vocab.js?v=my98z09x';

export const TIME_BUDGET_MS = 10.5 * 60 * 1000;
// Every sixth stop on the map is solved on printed pages. At three or four missions a week that is about one paper set every two weeks.
export const PAPER_EVERY = 6;
export const isPaperStop = (step) => step % PAPER_EVERY === PAPER_EVERY - 1;
export const paperLevel = (progress) => { const l = progress.levels || {}; return Math.max(1, Math.min(3, Math.round(((l.figural || 1) + (l.wordproblems || 1) + (l.numshapes || 1)) / 3))); };
const MAX_LEVEL = { figural: 3, numshapes: 2, arithmetic: 3, wordproblems: 3 };
const WINDOW = 6; // level changes look at the last few independent answers per track, never at one mission alone

export function newProgress() {
  return { missionsDone: 0, stars: 0, mapStep: 0, lessons: {}, levels: { figural: 1, numshapes: 1, arithmetic: 1, wordproblems: 1 }, recent: {}, seen: {}, recentVerbal: [] };
}

// Mission shapes. 'e' easy, 'm' at his level, 'h' one above. Difficulty moves in waves,
// no track appears twice in a row, and every shape ends on a question he can solve.
const SHAPES = [
  ['figural:e', 'wordproblems:m', 'relations', 'numshapes:m', 'figural:h', 'arithmetic:e', 'sentences', 'wordproblems:e', 'figural:e'],
  ['arithmetic:e', 'figural:m', 'sentences', 'wordproblems:m', 'numshapes:m', 'figural:m', 'relations', 'figural:e'],
  ['numshapes:e', 'wordproblems:m', 'figural:m', 'relations', 'arithmetic:m', 'figural:h', 'wordproblems:e', 'sentences', 'numshapes:e'],
  ['figural:e', 'numshapes:m', 'wordproblems:m', 'relations', 'figural:m', 'arithmetic:e'],
];

// One lesson per mission until all are taught. Each: cards, then a guided question, then one more practice later in the mission.
const LESSON_ORDER = ['rotate', 'story', 'matrix', 'circles', 'vocab-1'];
const LESSONS = {
  rotate: {
    id: 'rotate', name: 'צורות שמסתובבות',
    cards: [
      { title: 'טריק חדש: צורות שמסתובבות', text: 'לפעמים הצורה נשארת בדיוק אותה צורה, והיא רק מסתובבת. כמו מחוג של שעון.', demo: 'rotate' },
      { title: 'איך בודקים?', text: 'בוחרים חלק אחד בולט בצורה, ועוקבים רק אחריו. לאן הוא פונה בכל שלב? למעלה, ימינה, למטה, שמאלה...', demo: 'rotate-track' },
    ],
    guided: { track: 'figural', grid: true, opts: { difficulty: 2, family: 'rotate', format: 'series', variant: 'grid' } },
    practice: { track: 'figural', grid: true, opts: { difficulty: 2, family: 'rotate', format: 'series' } },
  },
  story: {
    id: 'story', name: 'סיפורים עם מספרים',
    cards: [
      { title: 'טריק חדש: סיפורים עם מספרים', text: 'בשאלת סיפור, החישוב הוא החלק הקל. החלק החשוב באמת הוא להבין מה הסיפור מבקש.' },
      { title: 'שלוש שאלות לפני שמחשבים', text: 'אחת: מה בדיוק שואלים? שתיים: מה אני כבר יודע? שלוש: מה צריך לגלות קודם, כדי שאוכל לענות?' },
    ],
    guided: { track: 'wordproblems', opts: { difficulty: 2, template: 'divideThenMultiply' } },
    practice: { track: 'wordproblems', opts: { difficulty: 2, template: 'proportion' } },
  },
  matrix: {
    id: 'matrix', name: 'צורות בשלוש שורות',
    cards: [
      { title: 'טריק חדש: צורות בשלוש שורות', text: 'בכל שורה מסתתר אותו כלל. הכלל מתחיל מחדש בכל שורה. הנה דוגמה פתורה:', demoQ: { gen: 'glyph', opts: { difficulty: 1, family: 'dots', format: 'matrix' } } },
      { title: 'איך בודקים?', text: 'מגלים את הכלל בשורה הראשונה, משמאל לימין. בודקים שהוא עובד גם בשורה השנייה. רק אז ממשיכים את השורה השלישית.' },
    ],
    guided: { track: 'figural', glyph: true, opts: { difficulty: 1, family: 'arrow', format: 'matrix' } },
    practice: { track: 'figural', glyph: true, opts: { difficulty: 2, family: 'dots', format: 'matrix' } },
  },
  circles: {
    id: 'circles', name: 'מספרים בעיגולים',
    cards: [
      { title: 'טריק חדש: מספרים בעיגולים', text: 'בכל עיגול מסתתר אותו חוק: שני מספרים נותנים את השלישי. הנה דוגמה פתורה:', demoQ: { gen: 'numshapes', opts: { difficulty: 1, format: 'circles' } } },
      { title: 'איך בודקים?', text: 'מנסים חוק על העיגול הראשון, למשל חיבור או כפל. אם אותו חוק עובד גם בעיגול השני, מצאנו אותו. אם לא, מנסים חוק אחר.' },
    ],
    guided: { track: 'numshapes', opts: { difficulty: 1, format: 'circles' } },
    practice: { track: 'numshapes', opts: { difficulty: 2, format: 'circles' } },
  },
  'vocab-1': vocabLesson('vocab-1', 'מילים קשות מהמשימות'),
};
// A vocab lesson fills the whole mission: one card per word (read together with a parent), then its own question list.
function vocabLesson(id, name) {
  const { words, questions } = VOCAB_LESSONS[id];
  return {
    id, name, kind: 'vocab',
    cards: [
      { title: 'היום לומדים מילים חדשות', text: `במשימות פגשת כמה מילים קשות. היום נכיר ${words.length} מהן. קוראים כל מילה ביחד, ומנסים להגיד איתה משפט משלך.` },
      ...words.map((w) => ({ title: w, text: VOCAB[w].meaning, quote: VOCAB[w].seen.text, example: VOCAB[w].example })),
    ],
    slots: questions.map((q, i) => ({ track: 'vocab', vocab: q, mode: i === 0 ? 'guided' : 'practice' })),
  };
}
// Looks reserved for fresh probes. Daily practice never uses them.
const FRESH_PROBES = [
  { id: 'rotate-dots', lesson: 'rotate', slot: { track: 'figural', grid: true, opts: { difficulty: 2, family: 'rotate', format: 'series', variant: 'dots' } } },
  { id: 'matrix-dots', lesson: 'matrix', slot: { track: 'figural', grid: true, opts: { difficulty: 1, format: 'matrix', variant: 'dots' } } },
];
const LAST_CARD = { title: 'עכשיו פותרים אחת ביחד', text: 'בשאלה הבאה הרמז כבר פתוח. קחו את הזמן, אין שעון.' };

function levelFor(progress, track, wave) {
  const base = progress.levels[track] || 1;
  const d = wave === 'e' ? base - 1 : wave === 'h' ? base + 1 : base;
  return Math.max(1, Math.min(MAX_LEVEL[track], d));
}

function verbalQuestion(rng, item) {
  const [first, ...rest] = item.options;
  const placed = placeOptions(rng, { text: first[0], tag: null }, rest.map(([text, tag]) => ({ text, tag })));
  const isRel = item.category === 'relations', isOdd = item.format === 'odd';
  return {
    id: item.id, category: item.category, subtype: item.subtype, ruleFamily: item.subtype, difficulty: item.difficulty,
    variant: 'text', gen: { id: 'verbal-bank', version: 1, approved: item.approved },
    prompt: isOdd ? 'בשלושה זוגות הקשר בין המילים דומה. באיזה זוג הקשר שונה?' : isRel ? 'מצאו את זוג המילים שהקשר ביניהן דומה ביותר לקשר שבזוג הזה:' : 'בחרו את התשובה שמשלימה את המשפט בצורה הטובה ביותר.',
    stem: isOdd ? { kind: 'none' } : isRel ? { kind: 'pair', text: item.pair } : { kind: 'sentence', text: item.sentence },
    options: placed.options.map((o) => ({ kind: 'text', text: o.text, tag: o.tag })),
    correctIndex: placed.correctIndex,
    hint: isOdd ? 'נסו לומר משפט קצר שמחבר בין שתי המילים, בכל אחד מהזוגות. שלושה זוגות יתאימו לאותו משפט, ואחד לא. שימו לב גם לסדר.' : isRel
      ? 'נסו לומר משפט קצר שמחבר בין שתי המילים. איזה זוג מתאים בדיוק לאותו משפט, ובאותו סדר?'
      : 'קראו את המשפט עם כל אחת מהתשובות. שימו לב למילים כמו "למרות", "אבל", "ולכן", "אם".',
    explanation: { text: item.explain },
  };
}

// Only approved items reach the child. Drafts appear only while the parent has switched showDraftVerbal on to review them.
export function verbalPool(config, category) {
  // Approved means: marked approved in the bank, or given "keep" by the parent on the review sheet. "drop" removes an item even while drafts are shown.
  const review = config.verbalReview || {};
  const decision = (it) => (review[it.id] || {}).decision;
  return VERBAL_BANK.filter((it) => (!category || it.category === category) && decision(it) !== 'drop'
    && (it.approved || decision(it) === 'keep' || (config.showDraftVerbal && decision(it) !== 'fix')));
}
function pickVerbal(rng, progress, config, category, usedNow, targetDifficulty) {
  let pool = verbalPool(config, category).filter((it) => !usedNow.has(it.id));
  if (category === 'relations') {
    // Two kinds of question: "find the similar pair" (as in the real test) and "which pair is different" (for variety).
    // Never two "different" ones in a row, so they come to about a quarter. Printed sets keep to the real test.
    const isOdd = (it) => it?.format === 'odd';
    const last = VERBAL_BANK.find((it) => it.category === 'relations' && it.id === progress.recentVerbal.find((id) => /^(rel|odd)-/.test(id)));
    const wantOdd = !targetDifficulty && !isOdd(last) && rng.next() < 0.35;
    const kind = pool.filter((it) => isOdd(it) === wantOdd);
    if (kind.length) pool = kind;
  }
  if (!pool.length) return null;
  if (targetDifficulty) { // printed sets have a fixed level: take the items closest to it
    const gap = Math.min(...pool.map((it) => Math.abs(it.difficulty - targetDifficulty)));
    pool = pool.filter((it) => Math.abs(it.difficulty - targetDifficulty) === gap);
  }
  const fresh = pool.filter((it) => !progress.recentVerbal.includes(it.id));
  const from = fresh.length ? fresh : pool;
  const minSeen = Math.min(...from.map((it) => progress.seen[it.id] || 0));
  return rng.pick(from.filter((it) => (progress.seen[it.id] || 0) === minSeen));
}

function vocabQuestion(rng, v) {
  if (v.item) { const item = VERBAL_BANK.find((it) => it.id === v.item); return { ...verbalQuestion(rng, item), mode: 'review' }; }
  const fit = v.fits && VOCAB_FITS[v.fits];
  const word = v.meaning || fit.word;
  const placed = fit
    ? placeOptions(rng, { text: fit.options[0], tag: null }, fit.options.slice(1).map((text) => ({ text, tag: 'other-word' })))
    : placeOptions(rng, { text: VOCAB[word].short, tag: null }, VOCAB[word].wrong.map((text) => ({ text, tag: 'wrong-meaning' })));
  return {
    id: fit ? 'voc-' + v.fits : 'voc-' + word, category: 'vocab', subtype: fit ? 'fits' : 'meaning', ruleFamily: fit ? 'fits' : 'meaning', difficulty: 2,
    variant: 'text', gen: { id: 'vocab', version: 1 }, word,
    prompt: fit ? 'איזו מילה משלימה את המשפט?' : 'מה פירוש המילה?',
    stem: fit ? { kind: 'sentence', text: fit.sentence } : { kind: 'pair', text: word },
    options: placed.options.map((o) => ({ kind: 'text', text: o.text, tag: o.tag })),
    correctIndex: placed.correctIndex,
    hint: fit ? 'קראו את המשפט עם כל אחת מהמילים. באיזו מילה המשפט נשמע הכי הגיוני?' : 'זוכרים את המשפט מהשיעור? נסו לשים כל תשובה במקום המילה, ולבדוק אם המשפט עדיין הגיוני.',
    explanation: { text: fit ? fit.explain : `<b>${word}</b>: ${VOCAB[word].meaning} למשל: ${VOCAB[word].example}` },
  };
}

const NUMSHAPE_FORMATS = ['circles', 'circles', 'pyramid', 'pyramid', 'machine', 'fan', 'arrows', 'ring', 'butterfly'];

export function makeQuestion(slot, seed, progress, config, rng, usedNow) {
  if (slot.track === 'vocab') return vocabQuestion(makeRng(seed), slot.vocab);
  const d = (track) => levelFor(progress, track, slot.wave);
  if (slot.track === 'figural') {
    if (slot.opts) { const q = slot.glyph ? generateGlyph(seed, slot.opts) : generateFigural(seed, slot.opts); usedNow.add(`fig:${q.variant}:${q.subtype}`); return q; }
    // Half the figure questions use the drawing style of the official test, half use grid figures.
    // Variety: the same look in the same format does not come twice in one mission.
    let q = null;
    for (let t = 0; t < 8; t++) {
      const s = (seed + t * 15485863) >>> 0;
      q = rng.next() < 0.5 ? generateGlyph(s, { difficulty: d('figural') }) : generateFigural(s, { difficulty: d('figural'), variant: rng.pick(['grid', 'blocks']) });
      if (!usedNow.has(`fig:${q.variant}:${q.subtype}`)) break;
    }
    usedNow.add(`fig:${q.variant}:${q.subtype}`);
    return q;
  }
  if (slot.track === 'numshapes') {
    if (slot.opts) return generateNumShapes(seed, slot.opts);
    // The format is chosen here, not inside the generator: there, formats that need more drafts were drawn less often, so circles
    // came up in almost every mission. The two official formats still come twice as often, and no format repeats within a mission.
    const pool = NUMSHAPE_FORMATS.filter((f) => !usedNow.has('ns:' + f));
    const format = rng.pick(pool.length ? pool : NUMSHAPE_FORMATS);
    usedNow.add('ns:' + format);
    return generateNumShapes(seed, { difficulty: d('numshapes'), format });
  }
  if (slot.track === 'arithmetic') return generateArithmetic(seed, slot.opts || { difficulty: d('arithmetic') });
  if (slot.track === 'wordproblems') {
    // Variety: never the same kind of story twice in one mission or one printed set.
    let q = null;
    for (let t = 0; t < 12; t++) {
      q = generateWordProblem((seed + t * 15485863) >>> 0, slot.opts || { difficulty: slot.level || d('wordproblems') });
      if (slot.opts?.template || !usedNow.has('wp:' + q.variant)) break;
    }
    usedNow.add('wp:' + q.variant);
    return q;
  }
  // A review slot brings back one exact verbal item he missed, if it is still in the pool.
  const item = (slot.item && verbalPool(config, slot.track).find((it) => it.id === slot.item && !usedNow.has(it.id)))
    || pickVerbal(rng, progress, config, slot.track, usedNow, slot.verbalDifficulty);
  if (!item) return null;
  usedNow.add(item.id);
  return verbalQuestion(makeRng(seed), item);
}

export function buildDemo(demoQ, seed) {
  return demoQ.gen === 'glyph' ? generateGlyph(seed, demoQ.opts) : generateNumShapes(seed, demoQ.opts);
}

export function buildMission(progress, config, now = Date.now()) {
  const index = progress.missionsDone;
  const seedBase = (Math.floor(now / 1000) ^ (index * 2654435761)) >>> 0;
  const rng = makeRng(seedBase);
  const lessonId = LESSON_ORDER.find((id) => !progress.lessons[id]);
  const base = lessonId ? LESSONS[lessonId] : null;
  const lesson = base ? { ...base, cards: [...base.cards.map((c) => (c.demoQ ? { ...c, demoQuestion: buildDemo(c.demoQ, seedBase + 17) } : c)), LAST_CARD] } : null;

  let slots = SHAPES[index % SHAPES.length].map((code) => { const [track, wave] = code.split(':'); return { track, wave, mode: 'practice' }; });
  if (lesson?.kind === 'vocab') {
    slots = lesson.slots;
  } else if (lesson) {
    // Lesson needs come before variety: a guided question first, the same idea once more later. Drop one hard slot to protect the time budget.
    slots = slots.filter((sl) => sl.wave !== 'h').slice(1);
    slots.unshift({ ...lesson.guided, mode: 'guided' });
    slots.splice(3, 0, { ...lesson.practice, mode: 'practice' });
  } else {
    // A fresh probe: a rule he was already taught, in a look he has never seen. Each probe counts as fresh once only.
    // The next time the same look appears it is logged as review, so "fresh" results always mean a first encounter.
    const probe = FRESH_PROBES.find((pr) => progress.lessons[pr.lesson]);
    const unseen = FRESH_PROBES.find((pr) => progress.lessons[pr.lesson] && !(progress.freshSeen || {})[pr.id]);
    const use = unseen || (index % 3 === 0 ? probe : null);
    if (use) slots.splice(3, 0, { ...use.slot, mode: unseen ? 'fresh' : 'review', probeId: use.id });
    // Scheduled review: what he got wrong comes back, at least two missions later, at most two per mission, oldest first.
    // It takes the place of a practice question of the same track, or comes just before the closing question.
    const due = (progress.missed || []).filter((m) => m.missionsAgo >= REVIEW_GAP)
      .filter((m) => !m.slot.item || verbalPool(config, m.slot.track).some((it) => it.id === m.slot.item))
      .sort((a, b) => b.missionsAgo - a.missionsAgo).slice(0, REVIEW_PER_MISSION);
    for (const m of due) {
      const at = slots.findIndex((sl, k) => k > 0 && k < slots.length - 1 && sl.mode === 'practice' && !sl.reviewKey && sl.track === m.slot.track);
      const slot = { ...m.slot, mode: 'review', reviewKey: m.key };
      if (at > 0) slots[at] = slot; else slots.splice(slots.length - 1, 0, slot);
    }
  }

  // Variety rule: no track twice in a row. The guided question stays first and the closing question stays last.
  for (let i = 1; i < slots.length - 1; i++) {
    if (slots[i].track !== slots[i - 1].track) continue;
    const j = slots.findIndex((sl, k) => k > i && k < slots.length - 1 && sl.track !== slots[i - 1].track && (k + 1 >= slots.length || slots[k + 1].track !== slots[i].track) && slots[k - 1].track !== slots[i].track);
    if (j > 0) [slots[i], slots[j]] = [slots[j], slots[i]];
  }

  const usedNow = new Set();
  const questions = [];
  slots.forEach((slot, i) => {
    const q = makeQuestion(slot, (seedBase + (i + 1) * 104729) >>> 0, progress, config, rng, usedNow);
    if (q) questions.push({ ...q, mode: q.mode === 'review' ? 'review' : slot.mode, probeId: slot.probeId });
  });
  return { id: 'm-' + now.toString(36), index, startedAt: now, lesson, questions };
}

// What he got wrong and has not yet got right again, rebuilt from the log (the log is the truth).
// Verbal items come back as the exact item; generated questions come back as the same kind with new numbers or figures.
// Guided questions (the hint is open) and printed pages are left out. Arithmetic and vocab lessons have their own paths.
export const REVIEW_GAP = 2;
const REVIEW_PER_MISSION = 2;
function reviewKind(a) {
  const g = a.gen || {};
  if (g.id === 'verbal-bank') return { key: 'item:' + a.questionId, slot: { track: a.category, item: a.questionId } };
  if (g.id === 'wordproblems' && g.template) return { key: 'wp:' + g.template, slot: { track: 'wordproblems', opts: { difficulty: a.difficulty, template: g.template } } };
  if (g.id === 'numshapes') return { key: 'ns:' + a.variant, slot: { track: 'numshapes', opts: { difficulty: a.difficulty, format: a.variant } } };
  if (g.id === 'glyph' && g.family) return { key: `gl:${a.subtype}:${g.family}`, slot: { track: 'figural', glyph: true, opts: { difficulty: a.difficulty, format: a.subtype, family: g.family } } };
  if (g.id === 'figural') {
    const single = !String(a.ruleFamily).includes('+');
    return { key: `fig:${a.subtype}:${a.ruleFamily}:${a.variant}`, slot: { track: 'figural', opts: { difficulty: a.difficulty, format: a.subtype, variant: a.variant, ...(single ? { family: a.ruleFamily } : {}) } } };
  }
  return null;
}
export function missedFromLog(records) {
  const attempts = records.filter((r) => r.kind === 'attempt' && r.source === 'app' && r.mode !== 'guided').sort((a, b) => a.ts - b.ts);
  const missionOrder = [...new Set(attempts.map((a) => a.missionId))];
  const open = new Map();
  for (const a of attempts) {
    const kind = reviewKind(a);
    if (!kind) continue;
    if (a.correct) open.delete(kind.key);
    else open.set(kind.key, { ...kind, missionIdx: missionOrder.indexOf(a.missionId) });
  }
  return [...open.values()].map(({ missionIdx, ...m }) => ({ ...m, missionsAgo: missionOrder.length - 1 - missionIdx }));
}

// Tentative level changes. Independent practice answers only, judged over a rolling window, not one mission.
export function adjustLevels(progress, attempts) {
  progress.recent ||= {};
  for (const track of Object.keys(MAX_LEVEL)) {
    const mine = attempts.filter((a) => a.category === track && a.hinted === false && (a.mode === 'practice' || a.mode === 'review')).map((a) => (a.correct ? 1 : 0));
    const win = [...(progress.recent[track] || []), ...mine].slice(-WINDOW);
    progress.recent[track] = win;
    if (win.length < 4) continue;
    const acc = win.reduce((s, v) => s + v, 0) / win.length;
    if (acc >= 0.8 && progress.levels[track] < MAX_LEVEL[track]) { progress.levels[track]++; progress.recent[track] = []; }
    else if (acc <= 0.4 && progress.levels[track] > 1) { progress.levels[track]--; progress.recent[track] = []; }
  }
}

// A printable practice set in the order of the official test parts. Every part climbs from easier to harder, as the Ministry
// describes the test, and like the missions on the screen. Until 2026-12-28 a level 3 set was all level 3, from the first question.
const PAPER_LADDER = {
  1: { 2: [1, 1], 3: [1, 1, 2], 4: [1, 1, 1, 2] },
  2: { 2: [1, 2], 3: [1, 2, 2], 4: [1, 1, 2, 2] },
  3: { 2: [2, 3], 3: [1, 2, 3], 4: [1, 1, 2, 2] },
};
export const PAPER_PARTS = [
  { key: 'relations', title: 'מה הקשר בין המילים?', track: 'relations', count: 2,
    intro: 'בכל שאלה בחלק זה מופיע זוג מילים מודגשות. עליכם למצוא את הקשר בין שתי המילים, ולבחור מבין התשובות את זוג המילים שהקשר ביניהן הוא הדומה ביותר.' },
  { key: 'sentences', title: 'מהן המילים החסרות במשפט?', track: 'sentences', count: 2,
    intro: 'בכל שאלה מופיע משפט שחסרות בו מילה אחת או יותר. עליכם לבחור את התשובה שמשלימה את המשפט בצורה הטובה ביותר.' },
  { key: 'wordproblems', title: 'מה הפתרון לבעיה?', track: 'wordproblems', count: 3,
    intro: 'בחלק זה שאלות מילוליות. קראו כל שאלה בתשומת לב ובחרו את התשובה הנכונה.' },
  { key: 'numshapes', title: 'מה המספר החסר בצורה?', track: 'numshapes', count: 4,
    intro: 'בשאלות בחלק זה מופיעים מספרים שמסודרים בצורות לפי כלל מסוים. עליכם לגלות את הכלל, ולבחור את המספר שצריך לבוא במקום סימן השאלה.' },
  { key: 'figural', title: 'מה הצורה הבאה?', track: 'figural', count: 3,
    intro: 'בשאלות בחלק זה הצורות מסודרות לפי כלל מסוים. עליכם לגלות את הכלל, ולבחור את הצורה שצריכה לבוא במקום סימן השאלה.' },
];
export function buildPaperSet(progress, config, difficulty, now = Date.now()) {
  const seedBase = (Math.floor(now / 1000) * 31 + 7) >>> 0;
  const rng = makeRng(seedBase);
  const usedNow = new Set();
  const flat = { ...progress, recentVerbal: [] };
  let n = 0;
  const parts = PAPER_PARTS.map((part) => {
    const questions = [];
    for (let i = 0; i < part.count; i++) {
      const level = PAPER_LADDER[difficulty][part.count][i];
      const slot = { track: part.track, wave: 'm', verbalDifficulty: level };
      if (part.track === 'wordproblems') slot.level = level;
      if (part.track === 'numshapes') slot.opts = { difficulty: Math.min(2, level), format: i === 0 ? 'circles' : i === 1 ? 'pyramid' : undefined };
      if (part.track === 'figural') { slot.glyph = true; slot.opts = { difficulty: level, format: i === 0 ? 'series' : 'matrix' }; }
      const q = makeQuestion(slot, (seedBase + (++n) * 104729) >>> 0, flat, config, rng, usedNow);
      if (q) questions.push(q);
    }
    return { key: part.key, title: part.title, intro: part.intro, questions };
  }).filter((p) => p.questions.length);
  return { id: 'p-' + now.toString(36), createdAt: now, difficulty, parts };
}
