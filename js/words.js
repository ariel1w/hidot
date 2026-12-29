import { makeRng } from './rng.js?v=my98z09x';
// The daily words: which words come today, worked out from the saved answers alone (records of kind 'word'), so nothing can get out of step.
// A word he got right comes back after 3 days, then 7. Three good days in a row make it his. A last check comes 14 days later.
// A word he missed comes back the next time.
const DAY = 864e5;
const GAPS = [0, 3, 7, 14];
export const MASTERED = 3;
export const dayKey = (ts) => { const d = new Date(ts); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
const startOfDay = (ts) => { const d = new Date(ts); d.setHours(12, 0, 0, 0); return d.getTime(); }; // noon, so a clock change never moves a day

// One entry per word he met: streak of good days, when it is due, and how often he missed it.
export function wordStates(records) {
  const byWord = new Map();
  for (const r of records.filter((x) => x.kind === 'word').sort((a, b) => a.ts - b.ts)) {
    if (!byWord.has(r.word)) byWord.set(r.word, new Map());
    const days = byWord.get(r.word), k = dayKey(r.ts), day = days.get(k) || { ts: r.ts, good: true };
    if (!r.correct) day.good = false;
    days.set(k, day);
  }
  const out = {};
  for (const [w, days] of byWord) {
    let streak = 0, misses = 0, last = 0, mine = false;
    for (const d of days.values()) { if (d.good) streak++; else { streak = 0; misses++; mine = false; } if (streak >= MASTERED) mine = true; last = d.ts; }
    const gap = streak === 0 ? 1 : GAPS[Math.min(streak, GAPS.length - 1)];
    out[w] = { streak, misses, last, mine, done: streak > MASTERED, due: startOfDay(last) + gap * DAY };
  }
  return out;
}

export const wordsDoneToday = (records, now = Date.now()) => records.some((r) => r.kind === 'words-end' && r.status === 'completed' && dayKey(r.ts) === dayKey(now));
export const wordDays = (records) => new Set(records.filter((r) => r.kind === 'words-end' && r.status === 'completed').map((r) => dayKey(r.ts)));

const question = (rng, base, right, wrong) => { const options = rng.shuffle([right, ...wrong]); return { type: 'q', ...base, options, correctIndex: options.indexOf(right) }; };

const meaningQ = (rng, x) => question(rng, { word: x.w, mode: 'meaning', prompt: 'מה המשמעות של המילה?', big: x.w, explain: `<b>${x.w}</b>: ${x.meaning}` }, x.short, x.wrong);
const fitQ = (rng, x) => question(rng, { word: x.w, mode: 'fit', prompt: 'איזו מילה מתאימה למשפט?', text: x.fit.s, explain: `<b>${x.w}</b>: ${x.meaning}` }, x.w, x.fit.wrong);
const readQ = (rng, x) => question(rng, { word: x.w, mode: 'read', prompt: x.read.q, text: x.read.text, explain: `<b>${x.w}</b>: ${x.meaning}` }, x.read.right, x.read.wrong);
const senseQ = (rng, x, i) => question(rng, { word: x.w, mode: 'reading', reading: i, prompt: `קוראים את המשפט. מה פירוש המילה המודגשת?`, text: x.two[i].s, say: i, explain: `במשפט הזה <b>${x.w}</b>: ${x.two[i].sense}. במקום אחר זה יכול להיות: ${x.two[1 - i].sense}.` }, x.two[i].sense, [x.two[1 - i].sense]);
const pairQ = (rng, x) => question(rng, { word: x.w, mode: 'pair', reading: x.pair.is, prompt: `מה פירוש המילה <b>${x.w}</b> כאן? המילה השנייה עוזרת.`, big: `${x.w} : ${x.pair.with}`, say: x.pair.is, explain: `ליד המילה <b>${x.pair.with}</b> זה: ${x.two[x.pair.is].sense}.` }, x.two[x.pair.is].sense, [x.two[1 - x.pair.is].sense]);

export function buildDaily(records, words, now = Date.now()) {
  const states = wordStates(records), rng = makeRng(dayKey(now)), today = dayKey(now);
  const met = words.filter((x) => states[x.w] && dayKey(states[x.w].last) !== today); // words already answered today are not asked again
  const due = met.filter((x) => !states[x.w].done && startOfDay(now) >= states[x.w].due)
    .sort((a, b) => states[a.w].streak - states[b.w].streak || states[a.w].due - states[b.w].due);
  // Stopped in the middle and came back: only what is left of today's share.
  const oldToday = (two) => words.filter((x) => !!x.two === two && states[x.w] && dayKey(states[x.w].last) === today && dayKey(firstDay(records, x.w)) !== today).length;
  const back = [...due.filter((x) => !x.two).slice(0, Math.max(0, 6 - oldToday(false))), ...due.filter((x) => x.two).slice(0, Math.max(0, 4 - oldToday(true)))];
  const newToday = words.filter((x) => states[x.w] && dayKey(firstDay(records, x.w)) === today).length;
  const room = Math.max(0, 4 - newToday); // always 4: tried on the full list, slowing down for a long queue only made him meet the last words weeks later
  const unseen = words.filter((x) => !states[x.w]);
  const nTwo = Math.min(room > 2 ? 2 : room > 1 ? 1 : 0, unseen.filter((x) => x.two).length);
  const fresh = [...unseen.filter((x) => !x.two).slice(0, room - nTwo), ...unseen.filter((x) => x.two).slice(0, nTwo)];

  const steps = [];
  for (const x of rng.shuffle(back)) {
    const s = states[x.w];
    if (x.two) steps.push(s.streak % 2 ? pairQ(rng, x) : senseQ(rng, x, Math.floor(rng.next() * 2)));
    else steps.push(s.streak % 2 ? fitQ(rng, x) : meaningQ(rng, x));
  }
  for (const x of fresh) steps.push({ type: 'card', word: x.w });
  const after = [];
  for (const x of fresh) { if (x.two) after.push(senseQ(rng, x, 0), senseQ(rng, x, 1)); else after.push(meaningQ(rng, x)); }
  steps.push(...rng.shuffle(after));
  for (const x of fresh) steps.push(x.two ? pairQ(rng, x) : fitQ(rng, x));
  for (const x of rng.shuffle([...fresh, ...back].filter((y) => y.read)).slice(0, 3)) steps.push(readQ(rng, x));
  return { steps, fresh: fresh.map((x) => x.w), back: back.map((x) => x.w) };
}
const firstDay = (records, w) => records.reduce((m, r) => (r.kind === 'word' && r.word === w && r.ts < m ? r.ts : m), Infinity);
