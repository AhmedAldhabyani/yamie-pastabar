// voorraad.js
// Ingrediënten, voorraad, streepjescodes en wat de klant ziet als iets op is.
const path = require('path');

// Een streepjescode (EAN) heeft 8, 12, 13 of 14 cijfers. Het laatste cijfer is een
// controlecijfer. Daarmee zien we meteen of iemand een cijfer verkeerd typt.
function validBarcode(code) {
  if (!/^(\d{8}|\d{12,14})$/.test(code)) return false;
  const digits = code.split('').map(Number);
  const check = digits.pop();
  let sum = 0;
  digits.reverse().forEach((d, i) => { sum += d * (i % 2 === 0 ? 3 : 1); });
  return (10 - (sum % 10)) % 10 === check;
}

module.exports = function (app, db, requireRole) {
  const allLinks = db.prepare(`
    SELECT di.dish_id, di.quantity, di.when_out, i.id AS ingredient_id, i.name, i.stock
    FROM dish_ingredients di JOIN ingredients i ON i.id = di.ingredient_id`);
  const dishLinks = db.prepare(`
    SELECT di.quantity, di.when_out, i.id AS ingredient_id, i.name, i.stock
    FROM dish_ingredients di JOIN ingredients i ON i.id = di.ingredient_id
    WHERE di.dish_id = ?`);

  // ---------- Wat ziet de klant op het menu? ----------
  // Per gerecht: sold_out (hele gerecht uitverkocht) en missing (ingrediënten die op zijn,
  // maar waarbij de eigenaar koos: alleen dit ingrediënt weg).
  function menuStatus() {
    const map = new Map();
    for (const l of allLinks.all()) {
      const s = map.get(l.dish_id) || { sold_out: false, missing: [] };
      if (l.stock < l.quantity) {
        if (l.when_out === 'dish') s.sold_out = true;
        else s.missing.push(l.name);
      }
      map.set(l.dish_id, s);
    }
    return map;
  }

  // Controle bij het bestellen: is er genoeg voor de hele bestelling?
  // lines = [{ dish, quantity }]. Geeft de gerechten terug die uitverkocht zijn.
  function soldOutInOrder(lines) {
    const demand = new Map(); // ingrediënt-id -> hoeveel de hele bestelling nodig heeft
    const links = new Map();  // gerecht-id -> koppelingen
    for (const l of lines) {
      const k = dishLinks.all(l.dish.id);
      links.set(l.dish.id, k);
      for (const x of k) {
        demand.set(x.ingredient_id, (demand.get(x.ingredient_id) || 0) + x.quantity * l.quantity);
      }
    }
    const out = [];
    for (const l of lines) {
      const blocked = links.get(l.dish.id).some(
        x => x.when_out === 'dish' && x.stock < demand.get(x.ingredient_id));
      if (blocked) out.push({ dish_id: l.dish.id, name: l.dish.name });
    }
    return out;
  }

  // Voorraad omlaag als een bestelling bezorgd is. De voorraad gaat nooit onder 0.
  function deductForOrder(orderId) {
    const items = db.prepare('SELECT dish_id, quantity FROM order_items WHERE order_id = ?').all(orderId);
    const update = db.prepare('UPDATE ingredients SET stock = MAX(0, stock - ?) WHERE id = ?');
    for (const it of items) {
      for (const k of dishLinks.all(it.dish_id)) {
        update.run(k.quantity * it.quantity, k.ingredient_id);
      }
    }
  }

  // ---------- Pagina Voorraad (alleen eigenaar) ----------
  app.get('/scherm/eigenaar/voorraad', (req, res) => {
    const u = req.session.user;
    if (!u) return res.redirect('/');
    if (u.role !== 'eigenaar') return res.status(403).send('Hier mag je niet komen.');
    res.sendFile(path.join(__dirname, 'private', 'voorraad.html'));
  });

  // ---------- Ingrediënten en voorraad ----------
  app.get('/api/ingredienten', requireRole('eigenaar'), (req, res) => {
    res.json(db.prepare('SELECT * FROM ingredients ORDER BY name COLLATE NOCASE').all());
  });

  app.post('/api/ingredienten', requireRole('eigenaar'), (req, res) => {
    const name = String(req.body.name || '').trim();
    const stock = req.body.stock === '' || req.body.stock === undefined ? 0 : Number(req.body.stock);
    const rawCode = String(req.body.barcode || '').replace(/\s/g, '');
    if (!name || name.length > 80) return res.status(400).json({ error: 'Vul een naam in (maximaal 80 tekens).' });
    if (!Number.isInteger(stock) || stock < 0 || stock > 1000000) {
      return res.status(400).json({ error: 'De voorraad moet een heel getal zijn, 0 of meer.' });
    }
    if (rawCode && !validBarcode(rawCode)) {
      return res.status(400).json({ error: 'Deze streepjescode klopt niet. Controleer het nummer.' });
    }
    try {
      db.prepare('INSERT INTO ingredients (name, barcode, stock) VALUES (?,?,?)')
        .run(name, rawCode || null, stock);
    } catch (e) {
      return res.status(409).json({ error: 'Dit ingrediënt of deze streepjescode staat al in de lijst.' });
    }
    res.json({ ok: true });
  });

  // Een levering erbij tellen
  app.post('/api/ingredienten/:id/levering', requireRole('eigenaar'), (req, res) => {
    const amount = Number(req.body.amount);
    if (!Number.isInteger(amount) || amount < 1 || amount > 1000000) {
      return res.status(400).json({ error: 'Vul een heel getal in, minimaal 1.' });
    }
    const info = db.prepare('UPDATE ingredients SET stock = stock + ? WHERE id = ?').run(amount, Number(req.params.id));
    if (info.changes === 0) return res.status(404).json({ error: 'Ingrediënt niet gevonden.' });
    res.json({ ok: true });
  });

  // Een ingrediënt verwijderen (alleen als het in geen enkel gerecht meer zit)
  app.delete('/api/ingredienten/:id', requireRole('eigenaar'), (req, res) => {
    const id = Number(req.params.id);
    const inUse = db.prepare(`
      SELECT d.name FROM dish_ingredients di JOIN dishes d ON d.id = di.dish_id
      WHERE di.ingredient_id = ?`).all(id);
    if (inUse.length > 0) {
      return res.status(409).json({
        error: 'Dit ingrediënt zit nog in: ' + inUse.map(x => x.name).join(', ') + '. Haal het daar eerst weg bij Menubeheer.'
      });
    }
    const info = db.prepare('DELETE FROM ingredients WHERE id = ?').run(id);
    if (info.changes === 0) return res.status(404).json({ error: 'Ingrediënt niet gevonden.' });
    res.json({ ok: true });
  });

  // ---------- Streepjescode opzoeken (Open Food Facts) ----------
  app.get('/api/barcode/:code', requireRole('eigenaar'), async (req, res) => {
    const code = String(req.params.code || '').replace(/\s/g, '');
    if (!validBarcode(code)) {
      return res.status(400).json({ error: 'Deze streepjescode klopt niet. Controleer het nummer (8, 12, 13 of 14 cijfers).' });
    }
    const existing = db.prepare('SELECT name FROM ingredients WHERE barcode = ?').get(code);
    if (existing) {
      return res.status(409).json({ error: `Dit ingrediënt staat al in de lijst (${existing.name}). Tel de levering erbij op.` });
    }
    let data;
    try {
      const url = 'https://world.openfoodfacts.org/api/v2/product/' + encodeURIComponent(code)
        + '.json?fields=product_name,product_name_nl,brands';
      const r = await fetch(url, {
        headers: { 'User-Agent': 'YamiePastabar/1.0 (stageopdracht)' },
        signal: AbortSignal.timeout(6000)
      });
      if (r.status === 404) data = { status: 0 };
      else if (!r.ok) throw new Error('Open Food Facts gaf status ' + r.status);
      else data = await r.json();
    } catch (e) {
      return res.status(503).json({ error: 'Open Food Facts reageert nu niet. Typ de naam zelf in.' });
    }
    const p = data && data.status === 1 ? data.product : null;
    const name = p ? String(p.product_name_nl || p.product_name || '').trim().slice(0, 80) : '';
    if (!name) {
      return res.status(404).json({ error: 'Deze streepjescode kent Open Food Facts niet. Typ de naam zelf in.' });
    }
    res.json({ barcode: code, name });
  });

  // ---------- Menubeheer: ingrediënten van een gerecht ----------
  app.get('/api/gerechten/:id/ingredienten', requireRole('eigenaar'), (req, res) => {
    res.json(db.prepare(`
      SELECT di.ingredient_id, di.quantity, di.when_out
      FROM dish_ingredients di JOIN ingredients i ON i.id = di.ingredient_id
      WHERE di.dish_id = ? ORDER BY i.name COLLATE NOCASE`).all(Number(req.params.id)));
  });

  app.put('/api/gerechten/:id/ingredienten', requireRole('eigenaar'), (req, res) => {
    const dishId = Number(req.params.id);
    if (!db.prepare('SELECT 1 FROM dishes WHERE id = ?').get(dishId)) {
      return res.status(404).json({ error: 'Gerecht niet gevonden.' });
    }
    const items = req.body.items;
    if (!Array.isArray(items) || items.length > 30) return res.status(400).json({ error: 'Ongeldige gegevens.' });

    const seen = new Set();
    for (const it of items) {
      const iid = Number(it.ingredient_id);
      const q = Number(it.quantity);
      if (!db.prepare('SELECT 1 FROM ingredients WHERE id = ?').get(iid)) {
        return res.status(400).json({ error: 'Kies bij elke regel een ingrediënt.' });
      }
      if (!Number.isInteger(q) || q < 1 || q > 1000) {
        return res.status(400).json({ error: 'Vul bij elk ingrediënt een hoeveelheid in (een heel getal, minimaal 1).' });
      }
      if (!['dish', 'ingredient'].includes(it.when_out)) {
        return res.status(400).json({ error: 'Kies wat er gebeurt als een ingrediënt op is.' });
      }
      if (seen.has(iid)) return res.status(400).json({ error: 'Een ingrediënt staat er dubbel in.' });
      seen.add(iid);
    }

    const insert = db.prepare('INSERT INTO dish_ingredients (dish_id, ingredient_id, quantity, when_out) VALUES (?,?,?,?)');
    db.transaction(() => {
      db.prepare('DELETE FROM dish_ingredients WHERE dish_id = ?').run(dishId);
      for (const it of items) insert.run(dishId, Number(it.ingredient_id), Number(it.quantity), it.when_out);
    })();
    res.json({ ok: true });
  });

  return { menuStatus, soldOutInOrder, deductForOrder };
};