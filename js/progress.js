import { loadPlayer } from './storage.js?v=my98z09x';
import { stemHtml, optionHtml } from './render.js?v=my98z09x';
import { wordsReport } from './daily.js?v=my98z09x';

// The progress page: how he did in every part, and every question he answered, mission by mission.
// Works from the saved answers only, so it can be opened for any name from the board without playing as that name.
export const PARTS = {
  figural: { name: 'צורות', icon: '🔷' }, numshapes: { name: 'מספרים בצורות', icon: '🔢' }, arithmetic: { name: 'חשבון', icon: '➕' },
  wordproblems: { name: 'בעיות מילוליות', icon: '📖' }, relations: { name: 'יחסי מילים', icon: '🔗' }, sentences: { name: 'השלמת משפטים', icon: '✏️' },
  vocab: { name: 'מילים חדשות', icon: '💬' },
};
const DAY = 864e5;
const pct = (list) => (list.length ? Math.round((list.filter((a) => a.correct).length / list.length) * 100) : null);
const shownPct = (list) => (list.length ? pct(list) + '%' : '-');
const date = (ts) => new Date(ts).toLocaleDateString('he-IL', { weekday: 'short', day: 'numeric', month: 'numeric' });

// A question left empty on a printed page was never tried, so it does not count as a mistake.
export const triedAnswers = (records) => records.filter((r) => r.kind === 'attempt' && !r.blank);

// Saved text goes back on the screen as text. Only the plain bold tag, which the questions themselves use, is let through.
const escText = (t) => String(t ?? '').replace(/&(?!\w+;|#\d+;)/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/&lt;(\/?)b&gt;/g, '<$1b>');
const clean = (v) => (typeof v === 'string' ? escText(v) : Array.isArray(v) ? v.map(clean) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, clean(x)])) : v);

function questionHtml(a) {
  const part = PARTS[a.category] || { name: escText(a.category), icon: '' };
  let body = '<p class="pg-prompt">אין צילום של השאלה הזאת.</p>';
  if (a.shown?.options) {
    try {
      const q = { ...clean(a.shown), variant: escText(a.variant), correctIndex: a.correctIndex, explanation: {} };
      const stem = q.stem && q.stem.kind !== 'none' ? `<div class="pg-stem">${stemHtml(q, { size: 52 })}</div>` : '';
      body = `<p class="pg-prompt">${q.prompt}</p>${stem}<div class="pg-opts">${q.options.map((o, k) => {
        const right = k === a.correctIndex, his = k === a.selectedIndex;
        return `<span class="pg-opt ${right ? 'right' : his ? 'his' : ''}">${optionHtml(q, o, { size: 44 })}${right || his ? `<small>${right && his ? '✓ בחר נכון' : right ? '✓ התשובה' : 'הבחירה שלו'}</small>` : ''}</span>`;
      }).join('')}</div>`;
    } catch { /* an old or damaged record: keep the line without the picture */ }
  }
  const extra = [a.responseTimeMs ? Math.round(a.responseTimeMs / 1000) + ' שנ׳' : '', a.hinted ? 'עם רמז' : '', a.source === 'paper' ? 'על דף' : ''].filter(Boolean).join(' · ');
  return `<div class="pg-q ${a.correct ? 'ok' : 'miss'}"><div class="pg-qh"><b>${a.correct ? '✓' : '✗'}</b> ${part.icon} ${part.name} <small>${extra}</small></div>${body}</div>`;
}

export async function renderProgress(app, own, id) {
  const back = own ? '#' : '#board';
  app.innerHTML = `<section class="parent progress"><div class="p-head"><h1>ההתקדמות</h1><a href="${back}">חזרה</a></div><p class="p-note">טוען...</p></section>`;
  let name, records, stars, missionsDone;
  try {
    if (own) ({ name, records, stars, missionsDone } = own);
    else { const p = await loadPlayer(id); name = id; records = p.records || []; stars = p.progress?.stars || 0; missionsDone = p.progress?.missionsDone || 0; }
  } catch { app.querySelector('.p-note').textContent = 'לא הצלחנו לטעון. בדקו את האינטרנט ונסו שוב.'; return; }

  // Printed answers are saved without the picture of the question; it is in the printed set itself.
  const sets = Object.fromEntries(records.filter((r) => r.kind === 'paper-set').map((r) => [r.setId, r.parts.flatMap((p) => p.questions)]));
  const withPicture = (a) => (a.source === 'paper' && !a.shown && sets[a.missionId]?.[a.position] ? { ...a, shown: sets[a.missionId][a.position] } : a);
  const all = triedAnswers(records).map(withPicture).sort((a, b) => a.ts - b.ts);
  const now = Date.now(), week = all.filter((a) => a.ts > now - 7 * DAY);
  const tile = (v, label) => `<div class="pg-tile"><b>${v}</b><span>${label}</span></div>`;
  const parts = Object.entries(PARTS).map(([key, p]) => ({ ...p, list: all.filter((a) => a.category === key) })).filter((p) => p.list.length)
    .sort((a, b) => pct(a.list) - pct(b.list));
  const partRows = parts.map((p) => `<div class="pg-part"><span class="pg-name">${p.icon} ${p.name}</span>
      <span class="pg-bar"><i style="width:${pct(p.list)}%"></i></span><span class="pg-num"><b>${pct(p.list)}%</b> <small>${p.list.filter((a) => a.correct).length} מתוך ${p.list.length}</small></span>
      <span class="pg-dots" title="עשר התשובות האחרונות, החדשה משמאל">${p.list.slice(-10).map((a) => `<i class="${a.correct ? 'ok' : 'miss'}"></i>`).join('')}</span></div>`).join('');

  const groups = new Map();
  for (const a of all) { if (!groups.has(a.missionId)) groups.set(a.missionId, []); groups.get(a.missionId).push(a); }
  const lessons = Object.fromEntries(records.filter((r) => r.kind === 'mission-start' && r.lesson).map((r) => [r.missionId, r.lesson]));
  const missions = [...groups.values()].reverse();
  const missionRows = missions.map((list, k) => `<details class="pg-mission" data-k="${k}"><summary><span class="pg-date">${date(list[0].ts)}</span>
      <span class="pg-marks">${list.map((a) => `<i class="${a.correct ? 'ok' : 'miss'}" title="${(PARTS[a.category] || {}).name || ''}">${(PARTS[a.category] || {}).icon || '?'}</i>`).join('')}</span>
      <span class="pg-num"><b>${list.filter((a) => a.correct).length} / ${list.length}</b> <small>${list[0].source === 'paper' ? 'על דף' : String(lessons[list[0].missionId] || '').startsWith('vocab') ? 'שיעור מילים' : ''}</small></span></summary><div class="pg-list"></div></details>`).join('');

  app.querySelector('.progress').innerHTML = `<div class="p-head"><h1>ההתקדמות של ${escText(name)}</h1><a href="${back}">חזרה</a></div>
    <div class="pg-tiles">${tile(shownPct(all), 'הצלחה')}${tile(all.length, 'שאלות')}${tile(missionsDone, 'משימות')}${tile('⭐ ' + stars, 'כוכבים')}${tile(week.length ? `${shownPct(week)} <small>(${week.length})</small>` : '-', 'השבוע')}</div>
    <h2>לפי חלק, מהקשה לקל</h2>
    <div class="pg-parts">${partRows || '<p class="p-note">עדיין אין תשובות.</p>'}</div>
    ${wordsReport(records)}
    <h2>כל המשימות <label class="pg-filter"><input type="checkbox" id="onlyMiss"> להראות רק טעויות</label></h2>
    <p class="p-note">לחיצה על משימה פותחת את כל השאלות שלה, עם מה שנבחר ועם התשובה הנכונה.</p>
    <div class="pg-missions">${missionRows}</div>`;

  const only = app.querySelector('#onlyMiss');
  const fill = (el) => {
    const list = missions[+el.dataset.k].filter((a) => !only.checked || !a.correct);
    el.querySelector('.pg-list').innerHTML = list.map(questionHtml).join('') || '<p class="p-note">אין טעויות במשימה הזאת. 🎉</p>';
  };
  const rows = [...app.querySelectorAll('.pg-mission')];
  rows.forEach((el) => el.addEventListener('toggle', () => { if (el.open) fill(el); }));
  only.addEventListener('change', () => rows.forEach((el) => {
    el.hidden = only.checked && missions[+el.dataset.k].every((a) => a.correct);
    if (el.open) fill(el);
  }));
}
