// Seed data — invented rows for development, not a fixture to keep in
// sync with anything. Deletes all rows first: running this twice must
// leave exactly one clean copy of 200 orders, not 400.
const { getDb } = require('./db');

const PRODUCTS = ['Notebook', 'Desk Lamp', 'Coffee Mug', 'Backpack', 'Water Bottle', 'Wireless Mouse'];
const CUSTOMERS = ['Alina', 'Budi', 'Citra', 'Dewi', 'Erlan', 'Farah', 'Gilang', 'Hana'];

function randomAmount() {
  return Math.round((5 + Math.random() * 195) * 100) / 100; // 5.00 - 200.00
}

function randomDateWithinLastDays(days) {
  const now = Date.now();
  const past = now - Math.random() * days * 24 * 60 * 60 * 1000;
  return new Date(past).toISOString();
}

function seed() {
  const db = getDb();

  db.exec('DELETE FROM orders');

  const insert = db.prepare(
    'INSERT INTO orders (customer, product, amount, created_at) VALUES (?, ?, ?, ?)'
  );

  for (let i = 0; i < 200; i++) {
    const customer = CUSTOMERS[Math.floor(Math.random() * CUSTOMERS.length)];
    const product = PRODUCTS[Math.floor(Math.random() * PRODUCTS.length)];
    insert.run(customer, product, randomAmount(), randomDateWithinLastDays(30));
  }

  const { count } = db.prepare('SELECT COUNT(*) AS count FROM orders').get();
  console.log(`Seeded report.db: ${count} orders`);

  db.close();
}

seed();
