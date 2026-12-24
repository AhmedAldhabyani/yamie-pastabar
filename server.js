const express = require('express');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const path = require('path');
const db = require('./db');

const app = express();
app.use(express.json());
app.use(session({ secret: 'dev-geheim', resave: false, saveUninitialized: false }));
app.use(express.static('public'));

const ROLES = ['klant', 'eigenaar', 'keuken', 'bezorger'];

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.session.user) return res.status(401).json({ error: 'Niet ingelogd' });
    if (!roles.includes(req.session.user.role)) return res.status(403).json({ error: 'Hier mag je niet komen.' });
    next();
  };
}

// Stap 4: ingrediënten en voorraad
const voorraad = require('./voorraad')(app, db, requireRole);

function createUser(name, username, password, role) {
  name = String(name || '').trim();
  username = String(username || '').trim();
  if (!name || !username || String(password || '').length < 6) {
    return { error: 'Vul alle velden in (wachtwoord minimaal 6 tekens)' };
  }
  if (db.prepare('SELECT 1 FROM users WHERE username = ?').get(username)) {
    return { error: 'Deze gebruikersnaam bestaat al' };
  }
  const info = db.prepare('INSERT INTO users (name, username, password_hash, role) VALUES (?,?,?,?)')
    .run(name, username, bcrypt.hashSync(password, 10), role);
  return { user: { id: info.lastInsertRowid, name, username, role } };
}

// ---------- Menu ----------
// Elk gerecht krijgt erbij: sold_out (hele gerecht uitverkocht) en missing (ingrediënten die op zijn)
app.get('/api/menu', (req, res) => {
  const status = voorraad.menuStatus();
  const dishes = db.prepare(`
    SELECT d.id, d.name, d.price, d.image_url, c.name AS category
    FROM dishes d JOIN categories c ON c.id = d.category_id
    WHERE d.active = 1 ORDER BY c.id, d.name`).all();
  res.json(dishes.map(d => ({ ...d, ...(status.get(d.id) || { sold_out: false, missing: [] }) })));
});

app.get('/api/categories', (req, res) => {
  res.json(db.prepare('SELECT * FROM categories').all());
});

app.get('/api/menu/all', requireRole('eigenaar'), (req, res) => {
  res.json(db.prepare('SELECT * FROM dishes ORDER BY category_id, name').all());
});

function dishInput(body) {
  const name = String(body.name || '').trim();
  const price = Number(body.price);
  const category_id = Number(body.category_id);
  if (!name || !(price >= 0) || !db.prepare('SELECT 1 FROM categories WHERE id = ?').get(category_id)) return null;
  return { name, price, image_url: String(body.image_url || '').trim(), category_id, active: body.active ? 1 : 0 };
}

app.post('/api/dishes', requireRole('eigenaar'), (req, res) => {
  const d = dishInput(req.body);
  if (!d) return res.status(400).json({ error: 'Ongeldige gegevens' });
  db.prepare('INSERT INTO dishes (name, price, image_url, category_id, active) VALUES (?,?,?,?,?)')
    .run(d.name, d.price, d.image_url, d.category_id, d.active);
  res.json({ ok: true });
});

app.put('/api/dishes/:id', requireRole('eigenaar'), (req, res) => {
  const d = dishInput(req.body);
  if (!d) return res.status(400).json({ error: 'Ongeldige gegevens' });
  db.prepare('UPDATE dishes SET name=?, price=?, image_url=?, category_id=?, active=? WHERE id=?')
    .run(d.name, d.price, d.image_url, d.category_id, d.active, req.params.id);
  res.json({ ok: true });
});

// ---------- Accounts ----------
app.post('/api/register', (req, res) => {
  const { name, username, password } = req.body;
  const r = createUser(name, username, password, 'klant');
  if (r.error) return res.status(400).json({ error: r.error });
  req.session.user = r.user;
  res.json(r.user);
});

app.post('/api/staff', requireRole('eigenaar'), (req, res) => {
  const { name, username, password, role } = req.body;
  if (!['keuken', 'bezorger'].includes(role)) return res.status(400).json({ error: 'Ongeldige rol' });
  const r = createUser(name, username, password, role);
  if (r.error) return res.status(400).json({ error: r.error });
  res.json(r.user);
});

app.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  const user = db.prepare('SELECT * FROM users WHERE username = ?').get(String(username || ''));
  if (!user || !bcrypt.compareSync(String(password || ''), user.password_hash)) {
    return res.status(401).json({ error: 'Onjuiste gebruikersnaam of wachtwoord' });
  }
  req.session.user = { id: user.id, name: user.name, username: user.username, role: user.role };
  res.json(req.session.user);
});

app.post('/api/logout', (req, res) => {
  req.session.destroy(() => res.json({ ok: true }));
});

app.get('/api/me', (req, res) => res.json(req.session.user || null));

// ---------- Wachtwoord vergeten (bonus stap 1) ----------
require('./wachtwoord')(app, db);

// ---------- Scherm per rol ----------
app.get('/scherm/:rol', (req, res) => {
  const u = req.session.user;
  if (!u) return res.redirect('/');
  if (!ROLES.includes(req.params.rol) || u.role !== req.params.rol) {
    return res.status(403).send('Hier mag je niet komen.');
  }
  res.sendFile(path.join(__dirname, 'private', u.role + '.html'));
});

// ---------- Adres opzoeken (PDOK) ----------
const RESTAURANT = { lon: 4.8937175, lat: 52.37329259 }; // Dam 1, Amsterdam

async function lookupAddress(postcodeRaw, huisnummerRaw) {
  const postcode = String(postcodeRaw || '').replace(/\s/g, '').toUpperCase();
  const huisnummer = parseInt(huisnummerRaw, 10);
  if (!/^[1-9][0-9]{3}[A-Z]{2}$/.test(postcode) || !(huisnummer > 0)) {
    return { status: 400, error: 'Vul een geldige postcode (bijvoorbeeld 1012JS) en een huisnummer in.' };
  }

  let data;
  try {
    const url = 'https://api.pdok.nl/bzk/locatieserver/search/v3_1/free?q='
      + encodeURIComponent(postcode + ' ' + huisnummer)
      + '&fq=type:adres&rows=1&fl=straatnaam,woonplaatsnaam,huisnummer,postcode,centroide_ll';
    const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) throw new Error('PDOK gaf status ' + res.status);
    data = await res.json();
  } catch (e) {
    return { status: 503, error: 'Het adres opzoeken lukt even niet. Probeer het zo opnieuw.' };
  }

  const doc = data.response && data.response.docs && data.response.docs[0];
  if (!doc || doc.postcode !== postcode || doc.huisnummer !== huisnummer) {
    return { status: 404, error: 'Dit adres bestaat niet. Controleer de postcode en het huisnummer.' };
  }
  const m = /POINT\(([\d.-]+) ([\d.-]+)\)/.exec(doc.centroide_ll || '');
  if (!m) {
    return { status: 503, error: 'Het adres opzoeken lukt even niet. Probeer het zo opnieuw.' };
  }
  return {
    address: {
      postcode,
      huisnummer,
      straat: doc.straatnaam,
      plaats: doc.woonplaatsnaam,
      lon: Number(m[1]),
      lat: Number(m[2])
    }
  };
}

// ---------- Afstand en bezorgkosten (OSRM) ----------
async function bikeDistanceKm(from, to) {
  try {
    const url = `https://routing.openstreetmap.de/routed-bike/route/v1/bike/${from.lon},${from.lat};${to.lon},${to.lat}?overview=false`;
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error('OSRM gaf status ' + res.status);
    const data = await res.json();
    if (data.code !== 'Ok' || !data.routes || !data.routes[0]) throw new Error('Geen route gevonden');
    return Math.round(data.routes[0].distance / 100) / 10; // meters naar km, 1 decimaal
  } catch (e) {
    return null;
  }
}

function deliveryCost(km) {
  if (km <= 3) return 2.5;
  if (km <= 6) return 3.5;
  return null; // te ver weg
}

async function quote(postcode, huisnummer) {
  const a = await lookupAddress(postcode, huisnummer);
  if (a.error) return a;
  const km = await bikeDistanceKm(RESTAURANT, a.address);
  if (km === null) {
    return { status: 503, error: 'De afstand berekenen lukt even niet. Probeer het zo opnieuw.' };
  }
  const cost = deliveryCost(km);
  if (cost === null) {
    return { status: 422, error: 'Wij bezorgen hier niet (' + km.toFixed(1).replace('.', ',') + ' km is te ver weg).' };
  }
  return { address: a.address, distance_km: km, delivery_cost: cost };
}

app.get('/api/adres', requireRole('klant'), async (req, res) => {
  const r = await quote(req.query.postcode, req.query.huisnummer);
  if (r.error) return res.status(r.status).json({ error: r.error });
  const { postcode, huisnummer, straat, plaats } = r.address;
  res.json({ postcode, huisnummer, straat, plaats, distance_km: r.distance_km, delivery_cost: r.delivery_cost });
});

// ---------- Openingstijden (stap 3) ----------
const opening = require('./openingstijden')(app, db, requireRole);

// ---------- Het weer (bonus stap 3) ----------
require('./weer')(app);

// ---------- Rooster (stap 5) ----------
require('./rooster')(app, db, requireRole, opening);

// ---------- Bestellen ----------
app.post('/api/orders', requireRole('klant'), async (req, res) => {
  try {
    // Buiten de openingstijden kan niemand bestellen, ook niet via een oude pagina
    const open = opening.status();
    if (!open.open) return res.status(409).json({ error: open.message + '. Bestellen kan nu niet.' });

    const { items, postcode, huisnummer } = req.body;
    if (!Array.isArray(items) || items.length === 0 || items.length > 50) {
      return res.status(400).json({ error: 'Je winkelmand is leeg.' });
    }

    // Gerechten controleren, met de prijzen uit de database
    const lines = [];
    const unavailable = [];
    for (const it of items) {
      const quantity = Number(it.quantity);
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > 20) {
        return res.status(400).json({ error: 'Ongeldig aantal.' });
      }
      const dish = db.prepare('SELECT * FROM dishes WHERE id = ?').get(Number(it.dish_id));
      if (!dish || !dish.active) {
        unavailable.push({ dish_id: Number(it.dish_id), name: dish ? dish.name : 'Onbekend gerecht' });
      } else {
        lines.push({ dish, quantity });
      }
    }
    if (unavailable.length > 0) {
      return res.status(409).json({
        error: 'Niet meer beschikbaar: ' + unavailable.map(u => u.name).join(', ') + '. Haal dit uit je winkelmand.',
        unavailable
      });
    }

    // Stap 4: is er genoeg voorraad? (Als alleen een ingrediënt op is, kan het gerecht nog wel besteld worden.)
    const soldOut = voorraad.soldOutInOrder(lines);
    if (soldOut.length > 0) {
      return res.status(409).json({
        error: 'Uitverkocht: ' + soldOut.map(u => u.name).join(', ') + '. Haal dit uit je winkelmand.',
        unavailable: soldOut
      });
    }

    // Adres en bezorgkosten opnieuw berekenen op de server
    const q = await quote(postcode, huisnummer);
    if (q.error) return res.status(q.status).json({ error: q.error });

    const cents = lines.reduce((sum, l) => sum + Math.round(l.dish.price * 100) * l.quantity, 0);
    const subtotal = cents / 100;
    const total = Math.round((subtotal + q.delivery_cost) * 100) / 100;

    const insertOrder = db.prepare(`INSERT INTO orders
      (user_id, postcode, huisnummer, straat, plaats, distance_km, delivery_cost, total)
      VALUES (?,?,?,?,?,?,?,?)`);
    const insertItem = db.prepare(
      'INSERT INTO order_items (order_id, dish_id, name, price, quantity) VALUES (?,?,?,?,?)');

    const placeOrder = db.transaction(() => {
      const info = insertOrder.run(
        req.session.user.id, q.address.postcode, String(q.address.huisnummer),
        q.address.straat, q.address.plaats, q.distance_km, q.delivery_cost, total);
      for (const l of lines) {
        insertItem.run(info.lastInsertRowid, l.dish.id, l.dish.name, l.dish.price, l.quantity);
      }
      return info.lastInsertRowid;
    });

    const id = placeOrder();
    res.json({ id, subtotal, delivery_cost: q.delivery_cost, total, status: 'ontvangen' });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Er ging iets mis bij het plaatsen van je bestelling.' });
  }
});

app.get('/api/mijn-bestellingen', requireRole('klant'), (req, res) => {
  const orders = db.prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY id DESC').all(req.session.user.id);
  const getItems = db.prepare('SELECT dish_id, name, price, quantity FROM order_items WHERE order_id = ?');
  res.json(orders.map(o => ({ ...o, items: getItems.all(o.id) })));
});

// ---------- Keuken en bezorger ----------
require('./werk')(app, db, requireRole, voorraad);

app.listen(3000, () => console.log('http://localhost:3000'));