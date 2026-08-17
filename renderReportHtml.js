// A page with holes in it. Pour the report data in, get HTML out — this is
// what Playwright "prints" to PDF in renderReportPdf.js.
function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

function money(n) {
  return `$${Number(n).toFixed(2)}`;
}

function formatDate(iso) {
  return new Date(iso).toISOString().slice(0, 10);
}

function buildReportHtml({ totalOrders, totalRevenue, topProducts, dailyCounts }, orders) {
  const topProductsRows = topProducts
    .map((p) => `<tr><td>${escapeHtml(p.product)}</td><td>${money(p.revenue)}</td></tr>`)
    .join('\n');

  const dailyCountsRows = dailyCounts
    .map((d) => `<tr><td>${d.day}</td><td>${d.count}</td></tr>`)
    .join('\n');

  const orderRows = orders
    .map(
      (o) =>
        `<tr><td>${o.id}</td><td>${escapeHtml(o.customer)}</td><td>${escapeHtml(o.product)}</td><td>${money(o.amount)}</td><td>${formatDate(o.created_at)}</td></tr>`
    )
    .join('\n');

  return `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<style>
  * { box-sizing: border-box; }
  body { font-family: Helvetica, Arial, sans-serif; color: #111; margin: 0; padding: 0 24px; }
  h1 { font-size: 22px; margin: 24px 0 4px; }
  .subtitle { color: #666; font-size: 12px; margin: 0 0 20px; }
  .totals { display: flex; gap: 32px; margin-bottom: 24px; }
  .totals .stat-label { color: #666; font-size: 11px; text-transform: uppercase; letter-spacing: 0.03em; }
  .totals .stat-value { font-size: 20px; font-weight: bold; }
  h2 { font-size: 15px; margin: 20px 0 8px; }
  table { width: 100%; border-collapse: collapse; font-size: 11px; margin-bottom: 20px; }
  th, td { text-align: left; padding: 5px 8px; border-bottom: 1px solid #ddd; }
  th { background: #f2f2f2; font-weight: bold; }

  /* Page-break trap fix: repeat the header row on every printed page, and
     never let a single <tr> get sliced across a page boundary. */
  thead { display: table-header-group; }
  tr { break-inside: avoid; }
</style>
</head>
<body>
  <h1>Orders Activity Report</h1>
  <p class="subtitle">Generated ${new Date().toISOString().slice(0, 10)}</p>

  <div class="totals">
    <div>
      <div class="stat-label">Total orders</div>
      <div class="stat-value">${totalOrders}</div>
    </div>
    <div>
      <div class="stat-label">Total revenue</div>
      <div class="stat-value">${money(totalRevenue)}</div>
    </div>
  </div>

  <h2>Top 5 products by revenue</h2>
  <table>
    <thead><tr><th>Product</th><th>Revenue</th></tr></thead>
    <tbody>${topProductsRows}</tbody>
  </table>

  <h2>Orders per day (last 7 days)</h2>
  <table>
    <thead><tr><th>Day</th><th>Orders</th></tr></thead>
    <tbody>${dailyCountsRows}</tbody>
  </table>

  <h2>All orders (${orders.length})</h2>
  <table>
    <thead><tr><th>ID</th><th>Customer</th><th>Product</th><th>Amount</th><th>Date</th></tr></thead>
    <tbody>${orderRows}</tbody>
  </table>
</body>
</html>`;
}

module.exports = { buildReportHtml };
