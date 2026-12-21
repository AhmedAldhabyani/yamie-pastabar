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