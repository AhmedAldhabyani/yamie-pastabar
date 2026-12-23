const crypto = require('crypto');
const bcrypt = require('bcryptjs');

module.exports = function (app, db) {
  // Tabel voor de codes (wordt zelf aangemaakt als hij er nog niet is)
  db.exec(`
    CREATE TABLE IF NOT EXISTS password_resets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id),
      code_hash TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      tries INTEGER NOT NULL DEFAULT 0,
      used INTEGER NOT NULL DEFAULT 0
    )
  `);

  const MAX_TRIES = 5;
  const MINUTES_VALID = 15;

  // Stap 1: de klant vraagt een code aan
  app.post('/api/wachtwoord-vergeten', (req, res) => {
    const username = String(req.body.username || '').trim();
    const user = db.prepare("SELECT * FROM users WHERE username = ? AND role = 'klant'").get(username);

    if (user) {
      const code = String(crypto.randomInt(100000, 1000000)); // 6 cijfers
      const expires = new Date(Date.now() + MINUTES_VALID * 60 * 1000).toISOString();
      db.prepare('DELETE FROM password_resets WHERE user_id = ?').run(user.id);
      db.prepare('INSERT INTO password_resets (user_id, code_hash, expires_at) VALUES (?,?,?)')
        .run(user.id, bcrypt.hashSync(code, 10), expires);

      // Er is geen e-mail in dit project: de "mail" komt in de terminal van de server
      console.log('\n[MAIL aan ' + user.name + '] Je code om een nieuw wachtwoord te maken: '
        + code + ' (' + MINUTES_VALID + ' minuten geldig)\n');
    }

    // Altijd hetzelfde antwoord, zodat niemand kan zien welke accounts bestaan
    res.json({ ok: true, message: 'Als dit account bestaat, hebben we een code gestuurd.' });
  });

  // Stap 2: de klant geeft de code en kiest een nieuw wachtwoord
  app.post('/api/wachtwoord-reset', (req, res) => {
    const username = String(req.body.username || '').trim();
    const code = String(req.body.code || '').trim();
    const password = String(req.body.password || '');
    const fout = { error: 'De code klopt niet of is verlopen.' };

    if (password.length < 6) {
      return res.status(400).json({ error: 'Je nieuwe wachtwoord moet minimaal 6 tekens hebben.' });
    }

    const user = db.prepare("SELECT * FROM users WHERE username = ? AND role = 'klant'").get(username);
    if (!user) return res.status(400).json(fout);

    const reset = db.prepare(
      'SELECT * FROM password_resets WHERE user_id = ? AND used = 0 ORDER BY id DESC LIMIT 1').get(user.id);
    if (!reset || reset.expires_at < new Date().toISOString() || reset.tries >= MAX_TRIES) {
      return res.status(400).json(fout);
    }

    if (!bcrypt.compareSync(code, reset.code_hash)) {
      db.prepare('UPDATE password_resets SET tries = tries + 1 WHERE id = ?').run(reset.id);
      return res.status(400).json(fout);
    }

    db.transaction(() => {
      db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(bcrypt.hashSync(password, 10), user.id);
      db.prepare('UPDATE password_resets SET used = 1 WHERE id = ?').run(reset.id);
    })();

    res.json({ ok: true });
  });
};