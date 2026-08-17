// Checkpoint for Stage 3: render the current report data to reports/test.pdf
// and open it by hand to check the page-break fix actually worked.
const fs = require('fs');
const path = require('path');
const { getDb } = require('./db');
const { getReportData, getAllOrders } = require('./reportQueries');
const { buildReportHtml } = require('./renderReportHtml');
const { renderReportPdf } = require('./renderReportPdf');

async function main() {
  const db = getDb();
  const reportData = getReportData(db);
  const orders = getAllOrders(db);
  db.close();

  const html = buildReportHtml(reportData, orders);

  const reportsDir = path.join(__dirname, 'reports');
  fs.mkdirSync(reportsDir, { recursive: true });
  const outputPath = path.join(reportsDir, 'test.pdf');

  await renderReportPdf(html, outputPath);
  console.log(`Rendered ${outputPath}`);
}

main();
