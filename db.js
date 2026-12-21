const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const db = new Database('restaurant.db');

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('klant','keuken','bezorger'))
);
CREATE TABLE IF NOT EXISTS dishes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  description TEXT,
  price REAL NOT NULL
);`);

if (db.prepare('SELECT COUNT(*) c FROM users').get().c === 0) {
  const addUser = db.prepare('INSERT INTO users (username, password_hash, role) VALUES (?,?,?)');
  addUser.run('klant1', bcrypt.hashSync('klant123', 10), 'klant');
  addUser.run('keuken1', bcrypt.hashSync('keuken123', 10), 'keuken');
  addUser.run('bezorger1', bcrypt.hashSync('bezorger123', 10), 'bezorger');

  const addDish = db.prepare('INSERT INTO dishes (name, description, price) VALUES (?,?,?)');
  addDish.run('Spaghetti Carbonara', 'Spek, ei, pecorino', 12.5);
  addDish.run('Penne Arrabbiata', 'Pittige tomatensaus', 10.5);
  addDish.run('Lasagne', 'Rundergehakt, bechamel', 13.0);
  addDish.run('Tagliatelle Pesto', 'Basilicum, pijnboompitten', 11.5);
}

module.exports = db;