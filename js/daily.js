import { WORDS } from './content/words.js?v=my98z09x';
import { buildDaily, wordStates, wordsDoneToday, wordDays, dayKey } from './words.js?v=my98z09x';

// The daily words screens. Every answer is saved at once, so stopping in the middle loses nothing: coming back shows only what is left.
const byWord = Object.fromEntries(WORDS.map((x) => [x.w, x]));
const DAY = 864e5;
export const dailyPlan = (store) => buildDaily(store.records, WORDS);
export const wordsOpen = (store) => !wordsDoneToday(store.records) && dailyPlan(store).steps.length > 0; // still something to do today

// Recordings are made ahead (tools/make-audio.py) and named by the word's place in the audio list.
let audioList = {}; // 'word' or 'word#0' -> file name
fetch('audio/list.json').then((r) => (r.ok ? r.json() : {})).then((l) => { audioList = l; }).catch(() => { /* no recordings: no speaker buttons */ });
const player = new Audio();
const speaker = (key, label = 'לשמוע') => (audioList[key] ? `<button class="ghost say" data-say="${key}">🔊 ${label}</button>` : '');
const wireSpeakers = (el) => el.querySelectorAll('[data-say]').forEach((b) => b.addEventListener('click', () => { player.src = 'audio/' + audioList[b.dataset.say]; player.play().catch(() => {}); }));

// The last seven days, today last. A missed day is simply empty: nothing is lost.
export function weekHtml(records) {
  const days = wordDays(records), names = ['א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ש'];
  const dots = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - 6 + i); return `<span class="wday ${days.has(dayKey(d.getTime())) ? 'on' : ''} ${i === 6 ? 'today' : ''}">${days.has(dayKey(d.getTime())) ? '⭐' : names[d.getDay()]}</span>`; });
  return `<div class="week" aria-label="ימי המילים בשבוע האחרון">${dots.join('')}</div>`;
}
export const mineCount = (records) => Object.values(wordStates(records)).filter((s) => s.mine).length;

export function startDaily(app, store, progress, { onDone, onHome }) {
  const plan = dailyPlan(store), before = wordStates(store.records), startedAt = Date.now();
  let i = 0, answered = 0, right = 0, shownAt = 0;
  const h = (html) => { player.pause(); app.innerHTML = html; window.scrollTo(0, 0); wireSpeakers(app); app.querySelector('#stop')?.addEventListener('click', onHome); };
  const bar = () => `<div class="topline"><span class="wbar"><i style="width:${Math.round((i / plan.steps.length) * 100)}%"></i></span><button class="ghost" id="stop">לעצור</button></div>`;
  const next = () => { i++; if (i >= plan.steps.length) finish(); else show(); };

  function show() {
    const s = plan.steps[i]; shownAt = Date.now();
    if (s.type === 'card') return card(byWord[s.word]);
    h(`<section class="screen question words">${bar()}
      ${s.big ? `<div class="vocab-word">${s.big}</div>` : ''}${s.text ? `<div class="stem"><div class="sentence">${s.text.replace('____', '<span class="blank"></span>')}</div></div>` : ''}
      <p class="prompt">${s.prompt}</p>
      <div class="options textual">${s.options.map((o, k) => `<button class="option" data-k="${k}"><span class="letter">${k + 1}</span><span class="opt-text">${o}</span></button>`).join('')}</div>
      <div class="below"></div></section>`);
    app.querySelectorAll('.option').forEach((b) => b.addEventListener('click', () => answer(s, +b.dataset.k)));
  }

  function card(x) {
    const lines = x.two ? x.two.map((r, k) => `<p class="vocab-line">${r.s}<br><span>כאן זה:</span> ${r.sense} ${speaker(x.w + '#' + k)}</p>`).join('')
      : `<p class="lesson-text">${x.meaning}</p><p class="vocab-line"><span>דוגמה:</span> ${x.example}</p>`;
    h(`<section class="screen lesson words">${bar()}<div class="tag">${x.two ? 'מילה אחת, שתי קריאות' : 'מילה חדשה'}</div>
      <h1 class="vocab-word">${x.w}</h1><p class="lesson-note" id="first">קודם קוראים לבד, בקול.</p>
      <button class="primary" id="open">קראתי</button><div id="rest" class="wrest" hidden>${x.two ? '' : speaker(x.w)}${lines}
      <p class="lesson-note">${x.two ? 'איך יודעים איך לקרוא? מסתכלים על המילים שמסביב.' : 'עכשיו תורך: משפט משלך עם המילה.'}</p><button class="primary" id="next">הלאה</button></div></section>`);
    app.querySelector('#open').addEventListener('click', (e) => { e.currentTarget.remove(); app.querySelector('#first').remove(); app.querySelector('#rest').hidden = false; });
    app.querySelector('#next').addEventListener('click', next);
  }

  function answer(s, k) {
    if (app.querySelector('.feedback')) return;
    const correct = k === s.correctIndex; answered++; if (correct) right++;
    store.log({ kind: 'word', ts: Date.now(), questionId: `word-${s.mode}-${s.word}`, word: s.word, mode: s.mode, correct, chosen: s.options[k], answer: s.options[s.correctIndex],
      shown: s.text || s.big, isNew: plan.fresh.includes(s.word), responseTimeMs: Date.now() - shownAt });
    app.querySelectorAll('.option').forEach((b, j) => { b.disabled = true; if (j === s.correctIndex) b.classList.add('is-correct'); else if (j === k) b.classList.add('is-chosen'); });
    const key = s.say === undefined ? s.word : s.word + '#' + s.say;
    app.querySelector('.below').innerHTML = `<div class="feedback ${correct ? 'good' : 'learn'}"><h2>${correct ? '🎉 נכון!' : 'עוד נפגוש אותה, וזה בסדר.'}</h2><p>${s.explain}</p>${speaker(key)}<button class="primary" id="next">${i === plan.steps.length - 1 ? 'סיימנו!' : 'הלאה'}</button></div>`;
    wireSpeakers(app.querySelector('.below'));
    app.querySelector('#next').addEventListener('click', (e) => { e.currentTarget.disabled = true; next(); });
    app.querySelector('.feedback').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  async function finish() {
    const after = wordStates(store.records), won = Object.keys(after).filter((w) => after[w].mine && !before[w]?.mine);
    const today = store.records.filter((r) => r.kind === 'word' && dayKey(r.ts) === dayKey(Date.now())); // the whole day, also when he stopped and came back
    progress.stars += 2;
    await store.log({ kind: 'words-end', ts: Date.now(), status: 'completed', answered, right, fresh: plan.fresh, durationMs: Date.now() - startedAt });
    await store.saveProgress(progress);
    h(`<section class="screen done"><div class="burst">⭐⭐</div><h1>המילים של היום הושלמו!</h1>
      ${today.length ? `<p class="score">ענית נכון על <b>${today.filter((r) => r.correct).length}</b> מתוך <b>${today.length}</b></p>` : ''}
      ${won.length ? `<p class="sub">עכשיו הן שלך: <b>${won.join(', ')}</b> 🏆</p>` : ''}${plan.fresh.length ? `<p class="sub">מילים חדשות היום: ${plan.fresh.join(', ')}</p>` : ''}
      ${weekHtml(store.records)}<button class="primary big" id="mission">למשימה</button><button class="ghost" id="home">מספיק להיום</button></section>`);
    app.querySelector('#mission').addEventListener('click', onDone); app.querySelector('#home').addEventListener('click', onHome);
  }
  if (plan.steps.length) show(); else onHome();
}

// For the progress page: what is his, what is on the way, and what is stuck.
export function wordsReport(records) {
  const states = wordStates(records), list = Object.entries(states);
  if (!list.length) return '';
  const now = Date.now(), days = [...new Set(records.filter((r) => r.kind === 'words-end' && r.ts > now - 7 * DAY).map((r) => dayKey(r.ts)))].length;
  const esc = (t) => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const lastMiss = (w) => records.filter((r) => r.kind === 'word' && r.word === w && !r.correct).at(-1);
  const row = (title, items) => (items.length ? `<p><b>${title} (${items.length}):</b> ${items.join(', ')}</p>` : '');
  const stuck = list.filter(([, s]) => s.misses && !s.mine).sort((a, b) => b[1].misses - a[1].misses);
  return `<h2>המילים של היום</h2><div class="pg-words">
    <p>ימי תרגול בשבוע האחרון: <b>${days} מתוך 7</b></p>
    ${row('🏆 כבר שלו', list.filter(([, s]) => s.mine).map(([w]) => esc(w)))}
    ${row('🔁 עוד מתבלבל', stuck.map(([w, s]) => { const m = lastMiss(w); return `${esc(w)} <small>(${s.misses} ימים עם טעות, בחר "${esc(m?.chosen)}" במקום "${esc(m?.answer)}")</small>`; }))}
    ${row('🌱 בדרך', list.filter(([, s]) => !s.mine && !s.misses).map(([w]) => esc(w)))}</div>`;
}
