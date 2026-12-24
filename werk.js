// Routes voor keuken en bezorger: bestellingen bekijken en de status verder zetten
module.exports = function (app, db, requireRole, voorraad) {
  const getItems = db.prepare('SELECT name, quantity FROM order_items WHERE order_id = ?');

  // Welke status ziet welke rol, en wat is de volgende status
  const VISIBLE = {
    keuken: ['ontvangen', 'in_keuken'],
    bezorger: ['klaar', 'onderweg']
  };
  const NEXT = {
    keuken: { ontvangen: 'in_keuken', in_keuken: 'klaar' },
    bezorger: { klaar: 'onderweg', onderweg: 'bezorgd' }
  };

  // Stap 5: bij elke nieuwe status bewaren we hoe laat het was.
  // Zo kunnen we later uitrekenen hoe snel een kok of koerier is.
  const TIME_COLUMN = { in_keuken: 'in_keuken_at', klaar: 'klaar_at', onderweg: 'onderweg_at', bezorgd: 'bezorgd_at' };
  // En bij de eerste stap van de keuken en de bezorger: wie dit deed
  const WHO_COLUMN = { in_keuken: 'kitchen_by', onderweg: 'courier_by' };

  for (const role of ['keuken', 'bezorger']) {
    app.get(`/api/${role}/bestellingen`, requireRole(role), (req, res) => {
      const statuses = VISIBLE[role];
      const marks = statuses.map(() => '?').join(',');
      const orders = db.prepare(`
        SELECT o.*, u.name AS klant
        FROM orders o JOIN users u ON u.id = o.user_id
        WHERE o.status IN (${marks}) ORDER BY o.id`).all(...statuses);
      res.json(orders.map(o => ({ ...o, items: getItems.all(o.id) })));
    });

    app.post(`/api/${role}/bestellingen/:id/volgende`, requireRole(role), (req, res) => {
      const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(req.params.id);
      if (!order) return res.status(404).json({ error: 'Bestelling niet gevonden.' });
      const next = NEXT[role][order.status];
      if (!next) return res.status(409).json({ error: 'Deze bestelling kan nu niet verder.' });

      // Status, tijd, medewerker en voorraad in één keer: of alles lukt, of niets
      db.transaction(() => {
        let sql = `UPDATE orders SET status = ?, ${TIME_COLUMN[next]} = datetime('now')`;
        const params = [next];
        if (WHO_COLUMN[next]) {
          sql += `, ${WHO_COLUMN[next]} = ?`;
          params.push(req.session.user.id);
        }
        sql += ' WHERE id = ?';
        params.push(order.id);
        db.prepare(sql).run(...params);

        if (next === 'bezorgd') voorraad.deductForOrder(order.id);
      })();
      res.json({ id: order.id, status: next });
    });
  }
};