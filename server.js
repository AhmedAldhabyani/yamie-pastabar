const express = require('express');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const db = require('./db');

const app = express();
app.use(express.json());
app.use(session({ secret: 'dev-geheim', resave: false, saveUninitialized: false }));
app.use(express.static('public'));

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.session.user) return res.status(401).json({ error: 'Niet ingelogd' });
    if (!roles.includes(req.session.user.role)) return res.status(403).json({ error: 'Geen toegang' });
    next();
  };
}

app.get('/api/menu', (req, res) => {
  res.json(db.prepare('SELECT * FROM dishes').all());
});

app.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username);
  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    return res.status(401).json({ error: 'Onjuiste inloggegevens' });
  }
  req.session.user = { id: user.id, username: user.username, role: user.role };
  res.json(req.session.user);
});

app.post('/api/logout', (req, res) => {
  req.session.destroy(() => res.json({ ok: true }));
});

app.get('/api/me', (req, res) => res.json(req.session.user || null));

app.get('/api/keuken', requireRole('keuken'), (req, res) => res.json({ bericht: 'Keuken-overzicht' }));
app.get('/api/bezorger', requireRole('bezorger'), (req, res) => res.json({ bericht: 'Bezorg-overzicht' }));

app.listen(3000, () => console.log('http://localhost:3000'));