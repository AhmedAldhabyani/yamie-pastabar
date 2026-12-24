// openingstijden.js
// Alles over openingstijden, aangepaste dagen en feestdagen.
const TZ = 'Europe/Amsterdam';
const DAGEN = ['maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag', 'zondag'];
const TIJD = /^([01]\d|2[0-3]):[0-5]\d$/;

// ---------- Hulpfuncties voor datum en tijd ----------
// Tijd altijd in Nederland, niet in de tijd van de computer.
function nowInAmsterdam(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  }).formatToParts(date);
  const p = {};
  for (const x of parts) p[x.type] = x.value;
  return { date: `${p.year}-${p.month}-${p.day}`, minutes: Number(p.hour) * 60 + Number(p.minute) };
}

function validDate(s) {
  return /^\d{4}-\d{2}-\d{2}$/.test(s) && new Date(s + 'T00:00:00Z').toISOString().slice(0, 10) === s;
}

function addDays(dateStr, n) {
  const d = new Date(dateStr + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

// 1 = maandag ... 7 = zondag
function weekdayOf(dateStr) {
  const w = new Date(dateStr + 'T00:00:00Z').getUTCDay();
  return w === 0 ? 7 : w;
}

function toMin(t) {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
}

// ---------- Feestdagen (Nager.Date) ----------
const holidayCache = new Map();

async function getHolidays(year) {
  const cached = holidayCache.get(year);
  if (cached && Date.now() - cached.at < 6 * 60 * 60 * 1000) return cached.list;
  const res = await fetch(`https://date.nager.at/api/v3/PublicHolidays/${year}/NL`, {
    signal: AbortSignal.timeout(5000)
  });
  if (!res.ok) throw new Error('Nager.Date gaf status ' + res.status);
  const data = await res.json();
  // Alleen echte feestdagen (types bevat "Public"). Goede Vrijdag en Bevrijdingsdag vallen af.
  const list = data
    .filter(h => Array.isArray(h.types) && h.types.includes('Public'))
    .map(h => ({ date: h.date, name: h.localName }));
  holidayCache.set(year, { at: Date.now(), list });
  return list;
}

module.exports = function (app, db, requireRole) {
  // ---------- Welke tijden gelden op een datum? ----------
  function hoursFor(date) {
    const o = db.prepare('SELECT * FROM day_overrides WHERE date = ?').get(date);
    const normal = db.prepare('SELECT * FROM opening_hours WHERE weekday = ?').get(weekdayOf(date));
    if (o && o.closed) return { closed: true, reason: o.reason };
    if (o && o.open_time && o.close_time) {
      return { closed: false, open_time: o.open_time, close_time: o.close_time, reason: o.reason };
    }
    if (normal.closed) return { closed: true, reason: o ? o.reason : null };
    return { closed: false, open_time: normal.open_time, close_time: normal.close_time, reason: o ? o.reason : null };
  }

  // ---------- Is de zaak nu open? ----------
  function status(now = nowInAmsterdam()) {
    const m = now.minutes;
    const today = hoursFor(now.date);
    const yesterday = hoursFor(addDays(now.date, -1));

    // Was gisteren open tot na middernacht, en is dat nog zo?
    if (!yesterday.closed
        && toMin(yesterday.close_time) < toMin(yesterday.open_time)
        && m < toMin(yesterday.close_time)) {
      return { open: true, until: yesterday.close_time, message: 'Nu open tot ' + yesterday.close_time, reason: yesterday.reason };
    }

    let next = null;
    if (!today.closed) {
      const o = toMin(today.open_time);
      const c = toMin(today.close_time);
      const overMidnight = c < o;
      if (m >= o && (overMidnight || m < c)) {
        return { open: true, until: today.close_time, message: 'Nu open tot ' + today.close_time, reason: today.reason };
      }
      if (m < o) next = { date: now.date, time: today.open_time, i: 0 };
    }

    // Zoek de eerstvolgende openingstijd (maximaal 14 dagen vooruit)
    for (let i = 1; !next && i <= 14; i++) {
      const d = addDays(now.date, i);
      const h = hoursFor(d);
      if (!h.closed) next = { date: d, time: h.open_time, i };
    }

    let message = 'Gesloten';
    if (next) {
      const wanneer = next.i === 0 ? 'vandaag' : next.i === 1 ? 'morgen' : 'op ' + DAGEN[weekdayOf(next.date) - 1];
      message = `Gesloten, ${wanneer} open om ${next.time}`;
      if (next.i >= 2) message = `Gesloten, open ${wanneer} om ${next.time}`;
    }
    return { open: false, message, reason: today.reason };
  }

  // Voor iedereen: de klant ziet hiermee de tekst
  app.get('/api/open-status', (req, res) => res.json(status()));

  // ---------- Eigenaar: tijden per dag ----------
  app.get('/api/openingstijden', requireRole('eigenaar'), (req, res) => {
    const hours = db.prepare('SELECT * FROM opening_hours ORDER BY weekday').all()
      .map(h => ({ ...h, naam: DAGEN[h.weekday - 1] }));
    const today = nowInAmsterdam().date;
    const overrides = db.prepare("SELECT * FROM day_overrides WHERE kind = 'aangepast' AND date >= ? ORDER BY date").all(today);
    res.json({ hours, overrides });
  });

  app.put('/api/openingstijden', requireRole('eigenaar'), (req, res) => {
    const hours = req.body.hours;
    if (!Array.isArray(hours) || hours.length !== 7) {
      return res.status(400).json({ error: 'Vul de tijden van alle 7 dagen in.' });
    }
    const seen = new Set();
    for (const h of hours) {
      const wd = Number(h.weekday);
      if (!(wd >= 1 && wd <= 7) || seen.has(wd)) return res.status(400).json({ error: 'Ongeldige dag.' });
      seen.add(wd);
      if (!TIJD.test(String(h.open_time)) || !TIJD.test(String(h.close_time))) {
        return res.status(400).json({ error: 'Vul bij elke dag een tijd in, bijvoorbeeld 16:00.' });
      }
      if (h.open_time === h.close_time) {
        return res.status(400).json({ error: 'Open en dicht mogen niet dezelfde tijd zijn (' + DAGEN[wd - 1] + ').' });
      }
    }
    const update = db.prepare('UPDATE opening_hours SET closed=?, open_time=?, close_time=? WHERE weekday=?');
    db.transaction(() => {
      for (const h of hours) update.run(h.closed ? 1 : 0, h.open_time, h.close_time, Number(h.weekday));
    })();
    res.json({ ok: true });
  });

  // ---------- Eigenaar: een dag anders, met een reden ----------
  app.post('/api/dag-anders', requireRole('eigenaar'), (req, res) => {
    const { date, closed, open_time, close_time } = req.body;
    const reason = String(req.body.reason || '').trim();
    if (!validDate(String(date))) return res.status(400).json({ error: 'Kies een geldige datum.' });
    if (date < nowInAmsterdam().date) return res.status(400).json({ error: 'Deze datum is al geweest.' });
    if (!reason || reason.length > 100) return res.status(400).json({ error: 'Vul een reden in (maximaal 100 tekens).' });
    if (!closed) {
      if (!TIJD.test(String(open_time)) || !TIJD.test(String(close_time)) || open_time === close_time) {
        return res.status(400).json({ error: 'Vul geldige tijden in, bijvoorbeeld 16:00 tot 20:00.' });
      }
    }
    db.prepare(`INSERT OR REPLACE INTO day_overrides (date, kind, closed, open_time, close_time, reason)
      VALUES (?, 'aangepast', ?, ?, ?, ?)`)
      .run(date, closed ? 1 : 0, closed ? null : open_time, closed ? null : close_time, reason);
    res.json({ ok: true });
  });

  // Haalt een aangepaste dag of een feestdag-keuze weg: dan gelden de gewone tijden weer
  app.delete('/api/dag-anders/:date', requireRole('eigenaar'), (req, res) => {
    db.prepare('DELETE FROM day_overrides WHERE date = ?').run(req.params.date);
    res.json({ ok: true });
  });

  // ---------- Eigenaar: feestdagen ----------
  app.get('/api/feestdagen', requireRole('eigenaar'), async (req, res) => {
    const today = nowInAmsterdam().date;
    const year = Number(today.slice(0, 4));
    // Dit jaar en volgend jaar, anders zie je eind december niets meer aankomen
    const results = await Promise.allSettled([getHolidays(year), getHolidays(year + 1)]);
    const failed = results.some(r => r.status === 'rejected');
    let list = [];
    for (const r of results) if (r.status === 'fulfilled') list = list.concat(r.value);
    list = list.filter(h => h.date >= today && h.date <= addDays(today, 365))
      .sort((a, b) => a.date.localeCompare(b.date));

    const getRow = db.prepare('SELECT * FROM day_overrides WHERE date = ?');
    const holidays = list.map(h => {
      const row = getRow.get(h.date);
      let choice = null;
      if (row) choice = row.kind === 'aangepast' ? 'aangepast' : (row.closed ? 'dicht' : 'open');
      return { date: h.date, name: h.name, choice };
    });
    // Feestdagen binnen 14 dagen waar de eigenaar nog niets voor koos
    const limit = addDays(today, 14);
    const forgotten = holidays.filter(h => h.choice === null && h.date <= limit);
    res.json({ holidays, forgotten, failed });
  });

  app.post('/api/feestdagen', requireRole('eigenaar'), async (req, res) => {
    const { date, choice } = req.body;
    if (!validDate(String(date)) || !['open', 'dicht'].includes(choice)) {
      return res.status(400).json({ error: 'Ongeldige keuze.' });
    }
    // Controleer bij Nager.Date dat dit echt een feestdag is
    let holiday;
    try {
      const list = await getHolidays(Number(date.slice(0, 4)));
      holiday = list.find(h => h.date === date);
    } catch (e) {
      return res.status(503).json({ error: 'De feestdagen ophalen lukt even niet. Probeer het zo opnieuw.' });
    }
    if (!holiday) return res.status(400).json({ error: 'Dit is geen feestdag.' });

    const existing = db.prepare('SELECT kind FROM day_overrides WHERE date = ?').get(date);
    if (existing && existing.kind === 'aangepast') {
      return res.status(409).json({ error: 'Voor deze datum staan al aangepaste tijden. Haal die eerst weg.' });
    }
    if (choice === 'open' && db.prepare('SELECT closed FROM opening_hours WHERE weekday = ?').get(weekdayOf(date)).closed) {
      return res.status(400).json({ error: 'Op deze weekdag ben je normaal dicht. Zet eerst gewone tijden, of gebruik "Een dag anders".' });
    }
    db.prepare(`INSERT OR REPLACE INTO day_overrides (date, kind, closed, open_time, close_time, reason)
      VALUES (?, 'feestdag', ?, NULL, NULL, ?)`).run(date, choice === 'dicht' ? 1 : 0, holiday.name);
    res.json({ ok: true });
  });

  return { status, hoursFor };
};