const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const db = new Database('restaurant.db');
db.pragma('foreign_keys = ON');

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('klant','eigenaar','keuken','bezorger'))
);
CREATE TABLE IF NOT EXISTS categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT UNIQUE NOT NULL
);
CREATE TABLE IF NOT EXISTS dishes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  price REAL NOT NULL,
  image_url TEXT,
  category_id INTEGER NOT NULL REFERENCES categories(id),
  active INTEGER NOT NULL DEFAULT 1
);`);

db.exec(`
CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id),
  postcode TEXT NOT NULL,
  huisnummer TEXT NOT NULL,
  straat TEXT NOT NULL,
  plaats TEXT NOT NULL,
  distance_km REAL NOT NULL,
  delivery_cost REAL NOT NULL,
  total REAL NOT NULL,
  status TEXT NOT NULL DEFAULT 'ontvangen'
    CHECK (status IN ('ontvangen','in_keuken','klaar','onderweg','bezorgd')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS order_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL REFERENCES orders(id),
  dish_id INTEGER NOT NULL REFERENCES dishes(id),
  name TEXT NOT NULL,
  price REAL NOT NULL,
  quantity INTEGER NOT NULL
);`);

// Stap 3: openingstijden
// weekday: 1 = maandag ... 7 = zondag
db.exec(`
CREATE TABLE IF NOT EXISTS opening_hours (
  weekday INTEGER PRIMARY KEY CHECK (weekday BETWEEN 1 AND 7),
  closed INTEGER NOT NULL DEFAULT 0,
  open_time TEXT NOT NULL,
  close_time TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS day_overrides (
  date TEXT PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('aangepast','feestdag')),
  closed INTEGER NOT NULL DEFAULT 0,
  open_time TEXT,
  close_time TEXT,
  reason TEXT NOT NULL
);`);

// Stap 4: voorraad
// when_out: wat gebeurt er als dit ingredient op is?
//   'dish'       = het hele gerecht is uitverkocht (standaard)
//   'ingredient' = alleen dit ingredient is weg, bestellen kan nog
db.exec(`
CREATE TABLE IF NOT EXISTS ingredients (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE COLLATE NOCASE,
  barcode TEXT UNIQUE,
  stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0)
);
CREATE TABLE IF NOT EXISTS dish_ingredients (
  dish_id INTEGER NOT NULL REFERENCES dishes(id),
  ingredient_id INTEGER NOT NULL REFERENCES ingredients(id),
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  when_out TEXT NOT NULL DEFAULT 'dish' CHECK (when_out IN ('dish','ingredient')),
  PRIMARY KEY (dish_id, ingredient_id)
);`);

// Stap 5: rooster
// availability   = wanneer een medewerker kan werken (per datum, van-tot)
// fixed_days_off = vaste dagen waarop iemand nooit kan, met een reden
// shifts         = het rooster: wie werkt wanneer
// swap_requests  = ruilverzoeken (bonus)
db.exec(`
CREATE TABLE IF NOT EXISTS availability (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id),
  date TEXT NOT NULL,
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  UNIQUE (user_id, date)
);
CREATE TABLE IF NOT EXISTS fixed_days_off (
  user_id INTEGER NOT NULL REFERENCES users(id),
  weekday INTEGER NOT NULL CHECK (weekday BETWEEN 1 AND 7),
  reason TEXT NOT NULL,
  PRIMARY KEY (user_id, weekday)
);
CREATE TABLE IF NOT EXISTS shifts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  date TEXT NOT NULL,
  user_id INTEGER NOT NULL REFERENCES users(id),
  role TEXT NOT NULL CHECK (role IN ('keuken','bezorger')),
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  UNIQUE (date, user_id)
);
CREATE TABLE IF NOT EXISTS swap_requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  shift_id INTEGER NOT NULL REFERENCES shifts(id) ON DELETE CASCADE,
  from_user INTEGER NOT NULL REFERENCES users(id),
  to_user INTEGER NOT NULL REFERENCES users(id),
  status TEXT NOT NULL DEFAULT 'gevraagd'
    CHECK (status IN ('gevraagd','akkoord','goedgekeurd','geweigerd','afgewezen')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);`);

// Bij elke bestelling bewaren we wie hem maakte en bracht, en hoe laat elke stap was.
// Daaruit rekenen we later uit wie snel is (kolommen komen er bij de bestaande tabel bij).
const orderCols = db.prepare('PRAGMA table_info(orders)').all().map(c => c.name);
for (const col of ['kitchen_by', 'courier_by']) {
  if (!orderCols.includes(col)) db.exec(`ALTER TABLE orders ADD COLUMN ${col} INTEGER`);
}
for (const col of ['in_keuken_at', 'klaar_at', 'onderweg_at', 'bezorgd_at']) {
  if (!orderCols.includes(col)) db.exec(`ALTER TABLE orders ADD COLUMN ${col} TEXT`);
}

if (db.prepare('SELECT COUNT(*) c FROM opening_hours').get().c === 0) {
  const addHours = db.prepare('INSERT INTO opening_hours (weekday, closed, open_time, close_time) VALUES (?,?,?,?)');
  for (let d = 1; d <= 7; d++) addHours.run(d, 0, '16:00', '22:00');
}

if (db.prepare('SELECT COUNT(*) c FROM users').get().c === 0) {
  const addUser = db.prepare('INSERT INTO users (name, username, password_hash, role) VALUES (?,?,?,?)');
  addUser.run('Eigenaar', 'eigenaar1', bcrypt.hashSync('eigenaar123', 10), 'eigenaar');
  addUser.run('Kok', 'keuken1', bcrypt.hashSync('keuken123', 10), 'keuken');
  addUser.run('Koerier', 'bezorger1', bcrypt.hashSync('bezorger123', 10), 'bezorger');

  const addCat = db.prepare('INSERT INTO categories (name) VALUES (?)');
  addCat.run('Pasta');
  addCat.run('Drinken');

  const addDish = db.prepare('INSERT INTO dishes (name, price, image_url, category_id) VALUES (?,?,?,?)');
  addDish.run('Pasta Carbonara', 12.5, '', 1);
  addDish.run('Penne Arrabbiata', 10.5, '', 1);
  addDish.run('Lasagne', 13.0, '', 1);
  addDish.run('Cola', 2.5, '', 2);
  addDish.run('Water', 2.0, '', 2);
}

module.exports = db;