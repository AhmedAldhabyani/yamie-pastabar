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
app.get('/api/menu', (req, res) => {
  res.json(db.prepare(`
    SELECT d.id, d.name, d.price, d.image_url, c.name AS category
    FROM dishes d JOIN categories c ON c.id = d.category_id
    WHERE d.active = 1 ORDER BY c.id, d.name`).all());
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

// ---------- Scherm per rol ----------
app.get('/scherm/:rol', (req, res) => {
  const u = req.session.user;
  if (!u) return res.redirect('/');
  if (!ROLES.includes(req.params.rol) || u.role !== req.params.rol) {
    return res.status(403).send('Hier mag je niet komen.');
  }
  res.sendFile(path.join(__dirname, 'private', u.role + '.html'));
});

app.listen(3000, () => console.log('http://localhost:3000'));