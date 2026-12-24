// rooster.js (stap 5)
// Beschikbaarheid van medewerkers, uitrekenen hoeveel mensen er nodig zijn,
// het rooster zelf en het overzicht voor de eigenaar.
const path = require('path');

const TZ = 'Europe/Amsterdam';
const TIJD = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATUM = /^\d{4}-\d{2}-\d{2}$/;

// ---------- Onze eigen regels (in de README in gewone woorden uitgelegd) ----------
const GESCHIEDENIS_DAGEN = 28;                         // we kijken naar de laatste 4 weken
const BESTELLINGEN_PER_UUR = { bezorger: 3, keuken: 6 }; // wat één koerier of kok per uur aankan
const MAX_DIENSTEN_PER_WEEK = 4;                       // zodat de beste niet alle diensten krijgt
const MIN_DEKKING = 0.5;                               // iemand moet minstens de helft van de openingstijd kunnen
const MIN_BESTELLINGEN_VOOR_CIJFER = 3;                // pas dan vertrouwen we iemands snelheid
const MAX_MINUTEN = 180;                               // langer dan 3 uur is vast een vergeten klik

// ---------- Hulpfuncties voor datum en tijd ----------
const dateFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit'
});

function todayAmsterdam() {
  return dateFormat.format(new Date());
}

// created_at staat in de database in UTC. Dit maakt er de datum in Nederland van.
function amsterdamDate(sqlUtc) {
  return dateFormat.format(new Date(sqlUtc.replace(' ', 'T') + 'Z'));
}

function validDate(s) {
  return typeof s === 'string' && DATUM.test(s) && new Date(s + 'T00:00:00Z').toISOString().slice(0, 10) === s;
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

function mondayOf(dateStr) {
  return addDays(dateStr, -(weekdayOf(dateStr) - 1));
}

function toMin(t) {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
}

function toTime(min) {
  min = ((min % 1440) + 1440) % 1440;
  return String(Math.floor(min / 60)).padStart(2, '0') + ':' + String(min % 60).padStart(2, '0');
}

// Openingstijd als minuten. Sluit de zaak na middernacht, dan tellen we er 24 uur bij op.
function span(h) {
  const open = toMin(h.open_time);
  let close = toMin(h.close_time);
  if (close <= open) close += 1440;
  return { open, close };
}

const nextWeekStart = () => mondayOf(addDays(todayAmsterdam(), 7));

module.exports = function (app, db, requireRole, opening) {
  const hoursFor = opening.hoursFor;

  // ---------- De twee pagina's ----------
  function page(roles, file) {
    return (req, res) => {
      const u = req.session.user;
      if (!u) return res.redirect('/');
      if (!roles.includes(u.role)) return res.status(403).send('Hier mag je niet komen.');
      res.sendFile(path.join(__dirname, 'private', file));
    };
  }
  app.get('/scherm/medewerker/beschikbaarheid', page(['keuken', 'bezorger'], 'beschikbaarheid.html'));
  app.get('/scherm/eigenaar/rooster', page(['eigenaar'], 'rooster.html'));

  // ---------- Hoeveel mensen zijn er nodig? ----------
  // Regel: kijk hoeveel bestellingen er de afgelopen 4 weken gemiddeld waren op die weekdag.
  // Een koerier kan 3 bestellingen per uur aan, een kok 6. Zo komt er per dag een aantal uit.
  // Altijd minstens 1 als de zaak open is.
  function ordersPerWeekday() {
    const today = todayAmsterdam();
    const from = addDays(today, -GESCHIEDENIS_DAGEN);
    const rows = db.prepare('SELECT created_at FROM orders WHERE created_at >= ?')
      .all(addDays(from, -1) + ' 00:00:00');
    const counts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0 };
    for (const r of rows) {
      const d = amsterdamDate(r.created_at);
      if (d >= from && d < today) counts[weekdayOf(d)]++;
    }
    return counts;
  }

  function expectedOrders(date, counts) {
    return counts[weekdayOf(date)] / (GESCHIEDENIS_DAGEN / 7);
  }

  function neededFor(role, date, h, counts) {
    if (h.closed) return 0;
    const { open, close } = span(h);
    const capacity = BESTELLINGEN_PER_UUR[role] * ((close - open) / 60);
    const expected = Math.round(expectedOrders(date, counts) * 1000) / 1000;
    return Math.max(1, Math.ceil(expected / capacity));
  }

  // ---------- Hoe snel is iemand? ----------
  // Koerier: minuten per kilometer (van "onderweg" tot "bezorgd"). Lager is sneller.
  // Keuken: minuten per gerecht (van "in de keuken" tot "klaar"). Lager is sneller.
  // Heeft iemand nog te weinig bestellingen gedaan, dan krijgt hij het gemiddelde van de anderen.
  function summarize(map) {
    const byUser = new Map();
    const known = [];
    for (const [id, list] of map) {
      const avg = list.reduce((a, b) => a + b, 0) / list.length;
      byUser.set(id, { avg, n: list.length });
      if (list.length >= MIN_BESTELLINGEN_VOOR_CIJFER) known.push(avg);
    }
    const mean = known.length ? known.reduce((a, b) => a + b, 0) / known.length : 1;
    return { byUser, mean };
  }

  function speedTable() {
    const rows = db.prepare(`
      SELECT courier_by, kitchen_by, distance_km,
        (julianday(bezorgd_at) - julianday(onderweg_at)) * 1440 AS ride_min,
        (julianday(klaar_at) - julianday(in_keuken_at)) * 1440 AS cook_min,
        (SELECT COALESCE(SUM(quantity), 0) FROM order_items WHERE order_id = orders.id) AS items
      FROM orders WHERE status = 'bezorgd'`).all();
    const ride = new Map();
    const cook = new Map();
    const add = (map, id, v) => { if (!map.has(id)) map.set(id, []); map.get(id).push(v); };
    for (const r of rows) {
      if (r.courier_by && r.ride_min > 0 && r.ride_min <= MAX_MINUTEN) {
        add(ride, r.courier_by, r.ride_min / Math.max(r.distance_km, 0.5)); // heel korte ritten tellen niet extra
      }
      if (r.kitchen_by && r.cook_min > 0 && r.cook_min <= MAX_MINUTEN && r.items > 0) {
        add(cook, r.kitchen_by, r.cook_min / r.items);
      }
    }
    return { bezorger: summarize(ride), keuken: summarize(cook) };
  }

  function scoreOf(table, role, userId) {
    const t = table[role];
    const s = t.byUser.get(userId);
    if (s && s.n >= MIN_BESTELLINGEN_VOOR_CIJFER) return { score: s.avg, n: s.n, is_new: false };
    return { score: t.mean, n: s ? s.n : 0, is_new: true };
  }

  const fmt = n => (Math.round(n * 10) / 10).toString().replace('.', ',');
  function scoreText(role, sc) {
    if (sc.is_new) return 'nieuw: nog te weinig cijfers, telt als gemiddelde';
    return fmt(sc.score) + (role === 'bezorger' ? ' min per km' : ' min per gerecht') + ' (' + sc.n + ' bestellingen)';
  }

  // ---------- Kan iemand op deze dag werken? ----------
  function slotFor(userId, date, h) {
    const off = db.prepare('SELECT reason FROM fixed_days_off WHERE user_id = ? AND weekday = ?')
      .get(userId, weekdayOf(date));
    if (off) return { ok: false, why: 'Vaste vrije dag: ' + off.reason };

    const a = db.prepare('SELECT start_time, end_time FROM availability WHERE user_id = ? AND date = ?')
      .get(userId, date);
    if (!a) return { ok: false, why: 'Heeft niets doorgegeven' };

    const { open, close } = span(h);
    const start = Math.max(open, toMin(a.start_time));
    const end = Math.min(close, toMin(a.end_time));
    if (end - start < MIN_DEKKING * (close - open)) {
      return { ok: false, why: `Kan alleen van ${a.start_time} tot ${a.end_time}, dat is te weinig voor ${h.open_time} tot ${h.close_time}` };
    }
    return { ok: true, start_time: toTime(start), end_time: toTime(end) };
  }

  const getStaff = () => db.prepare(
    "SELECT id, name, role FROM users WHERE role IN ('keuken','bezorger') ORDER BY id").all();

  // ---------- Het rooster maken ----------
  function buildWeek(weekStart) {
    const staff = getStaff();
    const speeds = speedTable();
    const counts = ordersPerWeekday();
    const shiftsOf = new Map();
    const planned = [];
    const shortages = [];

    for (let i = 0; i < 7; i++) {
      const date = addDays(weekStart, i);
      const h = hoursFor(date);
      if (h.closed) continue;

      for (const role of ['bezorger', 'keuken']) {
        const need = neededFor(role, date, h, counts);
        const candidates = [];
        for (const s of staff.filter(x => x.role === role)) {
          if ((shiftsOf.get(s.id) || 0) >= MAX_DIENSTEN_PER_WEEK) continue; // genoeg gewerkt
          const slot = slotFor(s.id, date, h);
          if (slot.ok) candidates.push({ s, slot, score: scoreOf(speeds, role, s.id).score });
        }
        // Snelste eerst. Bij gelijk: wie het minst werkt deze week. Daarna op volgorde van aanmelden.
        candidates.sort((a, b) =>
          a.score - b.score
          || (shiftsOf.get(a.s.id) || 0) - (shiftsOf.get(b.s.id) || 0)
          || a.s.id - b.s.id);
        const chosen = candidates.slice(0, need);
        for (const c of chosen) {
          planned.push({ date, user_id: c.s.id, role, start_time: c.slot.start_time, end_time: c.slot.end_time });
          shiftsOf.set(c.s.id, (shiftsOf.get(c.s.id) || 0) + 1);
        }
        if (chosen.length < need) shortages.push({ date, role, needed: need, got: chosen.length });
      }
    }

    db.transaction(() => {
      db.prepare('DELETE FROM shifts WHERE date >= ? AND date <= ?').run(weekStart, addDays(weekStart, 6));
      const ins = db.prepare(
        'INSERT INTO shifts (date, user_id, role, start_time, end_time) VALUES (?,?,?,?,?)');
      for (const p of planned) ins.run(p.date, p.user_id, p.role, p.start_time, p.end_time);
    })();

    return { shifts: planned.length, shortages };
  }

  // =====================================================================
  // Medewerker: beschikbaarheid doorgeven
  // =====================================================================
  const staffOnly = requireRole('keuken', 'bezorger');
  const windowDates = () => Array.from({ length: 7 }, (_, i) => addDays(nextWeekStart(), i));

  app.get('/api/beschikbaarheid', staffOnly, (req, res) => {
    const uid = req.session.user.id;
    const days = windowDates().map(date => ({
      date,
      availability: db.prepare('SELECT start_time, end_time FROM availability WHERE user_id = ? AND date = ?')
        .get(uid, date) || null
    }));
    const fixed = db.prepare('SELECT weekday, reason FROM fixed_days_off WHERE user_id = ? ORDER BY weekday').all(uid);
    const shifts = db.prepare(
      'SELECT id, date, role, start_time, end_time FROM shifts WHERE user_id = ? AND date >= ? ORDER BY date')
      .all(uid, todayAmsterdam());
    res.json({ days, fixed, shifts });
  });

  app.put('/api/beschikbaarheid', staffOnly, (req, res) => {
    const uid = req.session.user.id;
    const { date, start_time, end_time } = req.body;
    if (!windowDates().includes(date)) {
      return res.status(400).json({ error: 'Je kunt alleen een dag van volgende week doorgeven.' });
    }
    if (!TIJD.test(String(start_time)) || !TIJD.test(String(end_time))) {
      return res.status(400).json({ error: 'Vul bij allebei de velden een tijd in.' });
    }
    if (toMin(end_time) <= toMin(start_time)) {
      return res.status(400).json({ error: 'De eindtijd moet na de begintijd liggen.' });
    }
    const off = db.prepare('SELECT reason FROM fixed_days_off WHERE user_id = ? AND weekday = ?')
      .get(uid, weekdayOf(date));
    if (off) return res.status(400).json({ error: 'Dit is een vaste vrije dag (' + off.reason + ').' });

    db.prepare(`INSERT INTO availability (user_id, date, start_time, end_time) VALUES (?,?,?,?)
      ON CONFLICT (user_id, date) DO UPDATE SET start_time = excluded.start_time, end_time = excluded.end_time`)
      .run(uid, date, start_time, end_time);
    res.json({ ok: true });
  });

  app.delete('/api/beschikbaarheid/:date', staffOnly, (req, res) => {
    if (!windowDates().includes(req.params.date)) {
      return res.status(400).json({ error: 'Je kunt alleen een dag van volgende week wissen.' });
    }
    db.prepare('DELETE FROM availability WHERE user_id = ? AND date = ?').run(req.session.user.id, req.params.date);
    res.json({ ok: true });
  });

  app.put('/api/vaste-vrije-dagen', staffOnly, (req, res) => {
    const uid = req.session.user.id;
    const days = req.body.days;
    if (!Array.isArray(days) || days.length > 7) return res.status(400).json({ error: 'Ongeldige gegevens.' });
    const seen = new Set();
    for (const d of days) {
      const wd = Number(d.weekday);
      if (!Number.isInteger(wd) || wd < 1 || wd > 7 || seen.has(wd)) {
        return res.status(400).json({ error: 'Ongeldige dag.' });
      }
      seen.add(wd);
      d.weekday = wd;
      d.reason = String(d.reason || '').trim().slice(0, 100);
      if (!d.reason) return res.status(400).json({ error: 'Vul bij elke vaste vrije dag een reden in.' });
    }
    db.transaction(() => {
      db.prepare('DELETE FROM fixed_days_off WHERE user_id = ?').run(uid);
      const ins = db.prepare('INSERT INTO fixed_days_off (user_id, weekday, reason) VALUES (?,?,?)');
      for (const d of days) ins.run(uid, d.weekday, d.reason);
      // Wat al was doorgegeven op zo'n dag vervalt
      for (const date of windowDates()) {
        if (seen.has(weekdayOf(date))) {
          db.prepare('DELETE FROM availability WHERE user_id = ? AND date = ?').run(uid, date);
        }
      }
    })();
    res.json({ ok: true });
  });

  // =====================================================================
  // Eigenaar: overzicht, rooster maken en aanpassen
  // =====================================================================
  const weekFrom = q => (validDate(q) ? mondayOf(q) : nextWeekStart());

  app.get('/api/rooster/overzicht', requireRole('eigenaar'), (req, res) => {
    const weekStart = weekFrom(req.query.week);
    const staff = getStaff();
    const speeds = speedTable();
    const counts = ordersPerWeekday();
    const shifts = db.prepare(`
      SELECT s.id, s.date, s.user_id, s.role, s.start_time, s.end_time, u.name
      FROM shifts s JOIN users u ON u.id = s.user_id
      WHERE s.date >= ? AND s.date <= ? ORDER BY s.start_time, u.name`).all(weekStart, addDays(weekStart, 6));

    const days = [];
    for (let i = 0; i < 7; i++) {
      const date = addDays(weekStart, i);
      const h = hoursFor(date);
      const day = { date, closed: !!h.closed, reason: h.reason || null, roles: {} };
      if (h.closed) { days.push(day); continue; }
      day.open_time = h.open_time;
      day.close_time = h.close_time;
      day.expected_orders = Math.round(expectedOrders(date, counts) * 10) / 10;

      for (const role of ['bezorger', 'keuken']) {
        const can = [];
        const cannot = [];
        for (const s of staff.filter(x => x.role === role)) {
          const slot = slotFor(s.id, date, h);
          const sc = scoreOf(speeds, role, s.id);
          if (slot.ok) {
            can.push({ user_id: s.id, name: s.name, start_time: slot.start_time, end_time: slot.end_time, score_text: scoreText(role, sc) });
          } else {
            cannot.push({ user_id: s.id, name: s.name, why: slot.why });
          }
        }
        day.roles[role] = {
          needed: neededFor(role, date, h, counts),
          scheduled: shifts.filter(x => x.date === date && x.role === role),
          can,
          cannot
        };
      }
      days.push(day);
    }

    res.json({
      week_start: weekStart,
      week_end: addDays(weekStart, 6),
      prev: addDays(weekStart, -7),
      next: addDays(weekStart, 7),
      days,
      staff: staff.map(s => {
        const sc = scoreOf(speeds, s.role, s.id);
        return {
          id: s.id, name: s.name, role: s.role,
          score_text: scoreText(s.role, sc),
          shifts_this_week: shifts.filter(x => x.user_id === s.id).length
        };
      })
    });
  });

  app.post('/api/rooster/maken', requireRole('eigenaar'), (req, res) => {
    const weekStart = weekFrom(req.body.week);
    res.json({ week_start: weekStart, ...buildWeek(weekStart) });
  });

  // De eigenaar beslist: hij kan iemand erbij zetten (ook als die niet doorgaf dat hij kan, dan krijgt hij een waarschuwing)
  app.post('/api/rooster/dienst', requireRole('eigenaar'), (req, res) => {
    const date = req.body.date;
    const user = db.prepare("SELECT id, name, role FROM users WHERE id = ? AND role IN ('keuken','bezorger')")
      .get(Number(req.body.user_id));
    if (!validDate(date) || !user) return res.status(400).json({ error: 'Ongeldige gegevens.' });
    const h = hoursFor(date);
    if (h.closed) return res.status(400).json({ error: 'Op deze dag is het restaurant dicht.' });
    if (db.prepare('SELECT 1 FROM shifts WHERE date = ? AND user_id = ?').get(date, user.id)) {
      return res.status(409).json({ error: user.name + ' staat die dag al in het rooster.' });
    }
    const slot = slotFor(user.id, date, h);
    const start = slot.ok ? slot.start_time : h.open_time;
    const end = slot.ok ? slot.end_time : h.close_time;
    db.prepare('INSERT INTO shifts (date, user_id, role, start_time, end_time) VALUES (?,?,?,?,?)')
      .run(date, user.id, user.role, start, end);
    res.json({ ok: true, warning: slot.ok ? null : 'Let op: ' + user.name + ' kan eigenlijk niet. ' + slot.why + '.' });
  });

  app.delete('/api/rooster/dienst/:id', requireRole('eigenaar'), (req, res) => {
    db.prepare('DELETE FROM shifts WHERE id = ?').run(Number(req.params.id));
    res.json({ ok: true });
  });

  return { hoursFor, todayAmsterdam, addDays, weekdayOf };
};