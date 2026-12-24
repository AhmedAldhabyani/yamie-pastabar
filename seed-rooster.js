// seed-rooster.js
// Maakt TESTGEGEVENS om het rooster mee te proberen: medewerkers, bestellingen van de afgelopen
// 4 weken (met tijden) en wie er volgende week kan. Dit zijn verzonnen gegevens, geen echte klanten.
//
//   node seed-rooster.js        voegt de testgegevens toe
//   node seed-rooster.js weg    haalt ze weer weg
const bcrypt = require('bcryptjs');
const db = require('./db');

const TEST_PLAATS = 'TESTDATA'; // zo herkennen we de verzonnen bestellingen
const TEST_WACHTWOORD = 'test1234';

// Snelheid per testmedewerker: koerier = minuten per km, kok = minuten per gerecht
const STAFF = [
  { name: 'Sami', username: 'sami', role: 'bezorger', speed: 3.0 },
  { name: 'Noor', username: 'noor', role: 'bezorger', speed: 4.0 },
  { name: 'Yusuf', username: 'yusuf', role: 'bezorger', speed: 5.5 },
  { name: 'Lina', username: 'lina', role: 'bezorger', speed: 7.0 },
  { name: 'Mo', username: 'mo', role: 'keuken', speed: 2.0 },
  { name: 'Eva', username: 'eva', role: 'keuken', speed: 3.5 }
];

// Wanneer kunnen ze volgende week? (weekdag 1 = maandag ... 7 = zondag)
const AVAILABLE = {
  sami: { days: [1, 3, 4, 5, 6, 7], from: '16:00', to: '22:00' },
  noor: { days: [3, 4, 5, 6, 7], from: '16:00', to: '22:00' },
  yusuf: { days: [5, 6, 7], from: '17:00', to: '22:00' },
  lina: { days: [1, 4, 5, 6], from: '18:00', to: '22:00' },
  mo: { days: [2, 3, 4, 5, 6], from: '16:00', to: '22:00' },
  eva: { days: [3, 5, 6, 7], from: '16:00', to: '22:00' },
  // De bestaande accounts zijn nieuw: nog geen cijfers
  keuken1: { days: [4, 5, 6], from: '16:00', to: '22:00' },
  bezorger1: { days: [5, 6], from: '16:00', to: '22:00' }
};
const FIXED_OFF = {
  sami: { 2: 'school' },
  mo: { 7: 'sport' }
};
// Gemiddeld aantal bestellingen per weekdag (maandag ... zondag)
const ORDERS_PER_DAY = [6, 6, 8, 10, 24, 40, 28];

// ---------- Hulpfuncties ----------
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(2024);
const pick = list => list[Math.floor(rand() * list.length)];
const sqlTime = d => d.toISOString().replace('T', ' ').slice(0, 19);
const addDays = (dateStr, n) => {
  const d = new Date(dateStr + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
const weekdayOf = dateStr => {
  const w = new Date(dateStr + 'T00:00:00Z').getUTCDay();
  return w === 0 ? 7 : w;
};
const today = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Amsterdam', year: 'numeric', month: '2-digit', day: '2-digit'
}).format(new Date());
const nextMonday = addDays(today, 7 - (weekdayOf(today) - 1));

// ---------- Weghalen ----------
if (process.argv[2] === 'weg') {
  const ids = db.prepare('SELECT id FROM users WHERE username IN (' + STAFF.map(() => '?').join(',') + ')')
    .all(...STAFF.map(s => s.username)).map(r => r.id);
  db.transaction(() => {
    const orders = db.prepare('SELECT id FROM orders WHERE plaats = ?').all(TEST_PLAATS).map(r => r.id);
    for (const id of orders) db.prepare('DELETE FROM order_items WHERE order_id = ?').run(id);
    db.prepare('DELETE FROM orders WHERE plaats = ?').run(TEST_PLAATS);
    const known = db.prepare("SELECT id FROM users WHERE username IN ('keuken1','bezorger1')").all().map(r => r.id);
    for (const id of [...ids, ...known]) {
      db.prepare('DELETE FROM swap_requests WHERE from_user = ? OR to_user = ?').run(id, id);
      db.prepare('DELETE FROM shifts WHERE user_id = ?').run(id);
      db.prepare('DELETE FROM availability WHERE user_id = ?').run(id);
      db.prepare('DELETE FROM fixed_days_off WHERE user_id = ?').run(id);
    }
    for (const id of ids) db.prepare('DELETE FROM users WHERE id = ?').run(id);
    db.prepare("DELETE FROM users WHERE username = 'testklant'").run();
  })();
  console.log('Testgegevens weggehaald.');
  process.exit(0);
}

// ---------- Toevoegen ----------
if (db.prepare('SELECT 1 FROM orders WHERE plaats = ?').get(TEST_PLAATS)) {
  console.log('De testgegevens staan er al in. Haal ze weg met: node seed-rooster.js weg');
  process.exit(0);
}

db.transaction(() => {
  // Medewerkers
  const addUser = db.prepare('INSERT INTO users (name, username, password_hash, role) VALUES (?,?,?,?)');
  const hash = bcrypt.hashSync(TEST_WACHTWOORD, 10);
  const ids = {};
  for (const s of STAFF) {
    const existing = db.prepare('SELECT id FROM users WHERE username = ?').get(s.username);
    ids[s.username] = existing ? existing.id : Number(addUser.run(s.name, s.username, hash, s.role).lastInsertRowid);
  }

  // Een eigen testklant, zodat de nepbestellingen niet bij een echte klant verschijnen
  let klant = db.prepare("SELECT id FROM users WHERE username = 'testklant'").get();
  if (!klant) {
    klant = { id: Number(addUser.run('Testklant', 'testklant', hash, 'klant').lastInsertRowid) };
  }

  // Bestellingen van de afgelopen 28 dagen, met tijden
  const insOrder = db.prepare(`INSERT INTO orders
    (user_id, postcode, huisnummer, straat, plaats, distance_km, delivery_cost, total, status,
     created_at, kitchen_by, in_keuken_at, klaar_at, courier_by, onderweg_at, bezorgd_at)
    VALUES (?,?,?,?,?,?,?,?,'bezorgd',?,?,?,?,?,?,?)`);
  const insItem = db.prepare('INSERT INTO order_items (order_id, dish_id, name, price, quantity) VALUES (?,?,?,?,?)');
  const couriers = STAFF.filter(s => s.role === 'bezorger');
  const cooks = STAFF.filter(s => s.role === 'keuken');
  let count = 0;

  for (let back = 28; back >= 1; back--) {
    const date = addDays(today, -back);
    const n = ORDERS_PER_DAY[weekdayOf(date) - 1];
    for (let i = 0; i < n; i++) {
      const start = new Date(date + 'T00:00:00Z');
      start.setUTCMinutes(17 * 60 + Math.floor(rand() * 180)); // tussen 17:00 en 20:00 UTC
      const qty1 = 1 + Math.floor(rand() * 2);
      const qty2 = rand() < 0.4 ? 1 : 0;
      const items = qty1 + qty2;
      const cook = pick(cooks);
      const courier = pick(couriers);
      const km = Math.round((1 + rand() * 5) * 10) / 10;

      const inKitchen = new Date(start.getTime() + 2 * 60000);
      const ready = new Date(inKitchen.getTime() + items * cook.speed * (0.8 + rand() * 0.4) * 60000);
      const onWay = new Date(ready.getTime() + 3 * 60000);
      const delivered = new Date(onWay.getTime() + km * courier.speed * (0.8 + rand() * 0.4) * 60000);

      const info = insOrder.run(klant.id, '1012JS', '1', 'Dam', TEST_PLAATS, km, 2.5, 20,
        sqlTime(start), ids[cook.username], sqlTime(inKitchen), sqlTime(ready),
        ids[courier.username], sqlTime(onWay), sqlTime(delivered));
      insItem.run(info.lastInsertRowid, 1, 'Pasta Carbonara', 12.5, qty1);
      if (qty2) insItem.run(info.lastInsertRowid, 4, 'Cola', 2.5, qty2);
      count++;
    }
  }

  // Wanneer kunnen ze volgende week, en hun vaste vrije dagen
  const insAvail = db.prepare('INSERT OR REPLACE INTO availability (user_id, date, start_time, end_time) VALUES (?,?,?,?)');
  const insOff = db.prepare('INSERT OR REPLACE INTO fixed_days_off (user_id, weekday, reason) VALUES (?,?,?)');
  for (const [username, a] of Object.entries(AVAILABLE)) {
    const user = db.prepare('SELECT id FROM users WHERE username = ?').get(username);
    if (!user) continue;
    for (let i = 0; i < 7; i++) {
      const date = addDays(nextMonday, i);
      if (a.days.includes(weekdayOf(date))) insAvail.run(user.id, date, a.from, a.to);
    }
    for (const [wd, reason] of Object.entries(FIXED_OFF[username] || {})) insOff.run(user.id, Number(wd), reason);
  }
  console.log(count + ' testbestellingen toegevoegd.');
})();

console.log('Klaar. Testmedewerkers (wachtwoord ' + TEST_WACHTWOORD + '): ' + STAFF.map(s => s.username).join(', '));