// The aggregation: turning 200 rows into four numbers/lists a person can
// actually read. Everything here is COUNT / SUM / GROUP BY done by SQLite,
// not by looping over rows in JS.
function getReportData(db) {
  const { totalOrders } = db.prepare('SELECT COUNT(*) AS totalOrders FROM orders').get();

  const { totalRevenue } = db.prepare('SELECT SUM(amount) AS totalRevenue FROM orders').get();

  const topProducts = db.prepare(`
    SELECT product, SUM(amount) AS revenue
    FROM orders
    GROUP BY product
    ORDER BY revenue DESC
    LIMIT 5
  `).all();

  const dailyCounts = db.prepare(`
    SELECT date(created_at) AS day, COUNT(*) AS count
    FROM orders
    WHERE created_at >= date('now', '-7 days')
    GROUP BY day
    ORDER BY day
  `).all();

  return {
    totalOrders,
    totalRevenue: totalRevenue ?? 0,
    topProducts,
    dailyCounts,
  };
}

// Separate from getReportData() on purpose: this isn't an aggregation, it's
// the raw rows Stage 3's long table renders (all orders, long on purpose —
// that's what exposes the page-break trap).
function getAllOrders(db) {
  return db.prepare('SELECT id, customer, product, amount, created_at FROM orders ORDER BY created_at').all();
}

module.exports = { getReportData, getAllOrders };
