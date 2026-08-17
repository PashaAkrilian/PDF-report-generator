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

module.exports = { getReportData };
