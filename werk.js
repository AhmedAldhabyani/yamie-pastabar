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

      // Status en voorraad in één keer: of allebei lukt, of geen van beide
      db.transaction(() => {
        db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(next, order.id);
        if (next === 'bezorgd') voorraad.deductForOrder(order.id);
      })();
      res.json({ id: order.id, status: next });
    });
  }
};