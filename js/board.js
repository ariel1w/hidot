import { loadBoard, loadPlayer } from './storage.js?v=my98z09x';
import { PARTS, triedAnswers } from './progress.js?v=my98z09x';

// The progress board: every name on the online site in one table, worked out from their saved answers.
// Tap a row for that name's progress page. Questions left empty on printed pages are not counted.
const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const pct = (a, b) => (b ? Math.round((a / b) * 100) + '%' : '-');
function ago(ts) {
  if (!ts) return 'עוד לא שיחק';
  const days = Math.floor((new Date().setHours(0, 0, 0, 0) - new Date(Number(ts)).setHours(0, 0, 0, 0)) / 86400000);
  const time = new Date(Number(ts)).toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' });
  return days <= 0 ? 'היום ' + time : days === 1 ? 'אתמול ' + time : `לפני ${days} ימים`;
}

export async function renderBoard(app) {
  app.innerHTML = '<section class="parent board"><div class="p-head"><h1>לוח ההתקדמות</h1><a href="#">חזרה</a></div><p class="p-note">טוען...</p></section>';
  let rows;
  try {
    rows = await loadBoard();
    await Promise.all(rows.map(async (r) => {
      const all = triedAnswers((await loadPlayer(r.id)).records || []), week = all.filter((a) => a.ts > Date.now() - 7 * 864e5);
      const right = (list) => list.filter((a) => a.correct).length;
      Object.assign(r, { answered: all.length, correct: right(all), week: week.length, week_correct: right(week), days: new Set(all.map((a) => new Date(a.ts).toDateString())).size });
    }));
  }
  catch { app.querySelector('.p-note').textContent = 'לא הצלחנו לטעון את הלוח. בדקו את האינטרנט ונסו שוב.'; return; }
  const body = rows.map((r) => `<tr class="b-row" data-id="${esc(r.id)}">
      <td><b>${esc(r.name)}</b></td><td>${r.missions}</td><td>⭐ ${r.stars}</td><td>${r.answered}</td><td>${pct(r.correct, r.answered)}</td>
      <td>${r.week ? `${r.week} <small>(${pct(r.week_correct, r.week)})</small>` : '-'}</td><td>${r.days}</td><td>${ago(r.last_played)}</td>
      <td class="lv">${r.levels ? Object.entries(r.levels).map(([k, v]) => `${PARTS[k]?.name || esc(k)} ${esc(v)}`).join(' · ') : '-'}</td></tr>`).join('');
  app.querySelector('.board').innerHTML = `<div class="p-head"><h1>לוח ההתקדמות</h1><a href="#">חזרה</a></div>
    <p class="p-note">כל השמות באתר. לחיצה על שורה פותחת את כל השאלות והתשובות. "השבוע" = שבעת הימים האחרונים.</p>
    <table><thead><tr><th>שם</th><th>משימות</th><th>כוכבים</th><th>שאלות</th><th>הצלחה</th><th>השבוע</th><th>ימי תרגול</th><th>שיחק לאחרונה</th><th>רמה בכל חלק</th></tr></thead>
    <tbody>${body || '<tr><td colspan="9">עדיין אין שחקנים.</td></tr>'}</tbody></table>`;
  app.querySelectorAll('.b-row').forEach((tr) => tr.addEventListener('click', () => { location.hash = '#progress/' + encodeURIComponent(tr.dataset.id); }));
}
