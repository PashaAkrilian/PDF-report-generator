const express = require('express');
const fs = require('fs');
const path = require('path');
const { getDb } = require('./db');
const { getReportData, getAllOrders } = require('./reportQueries');
const { buildReportHtml } = require('./renderReportHtml');
const { renderReportPdf } = require('./renderReportPdf');

const REPORTS_DIR = path.join(__dirname, 'reports');
fs.mkdirSync(REPORTS_DIR, { recursive: true });

const app = express();
app.use(express.json());

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Runs the whole pipeline right here: query -> render -> save. No
// background job — the request just waits the few seconds this takes.
// (At what point would that stop being fine? See the README.)
app.post('/reports', async (req, res) => {
  const db = getDb();
  const force = req.body?.force === true;

  // Idempotency: a report already generated today is reused instead of
  // rebuilt. `force: true` skips this and always generates a fresh one.
  if (!force) {
    const existing = db
      .prepare(`
        SELECT id, created_at FROM reports
        WHERE date(created_at) = date('now') AND path != ''
        ORDER BY created_at DESC
        LIMIT 1
      `)
      .get();

    if (existing) {
      return res.status(200).json({ id: existing.id, file: `/reports/${existing.id}/file` });
    }
  }

  try {
    const reportData = getReportData(db);
    const orders = getAllOrders(db);
    const html = buildReportHtml(reportData, orders);

    const createdAt = new Date().toISOString();
    const { lastInsertRowid: id } = db
      .prepare('INSERT INTO reports (path, created_at) VALUES (?, ?)')
      .run('', createdAt);

    const outputPath = path.join(REPORTS_DIR, `${id}.pdf`);
    await renderReportPdf(html, outputPath);

    db.prepare('UPDATE reports SET path = ? WHERE id = ?').run(outputPath, id);

    res.status(201).json({ id: Number(id), file: `/reports/${id}/file` });
  } catch (err) {
    console.error('POST /reports failed:', err);
    res.status(500).json({ error: 'failed to generate report' });
  }
});

app.get('/reports/:id', (req, res) => {
  const db = getDb();
  const row = db.prepare('SELECT id, created_at FROM reports WHERE id = ?').get(Number(req.params.id));

  if (!row) return res.status(404).json({ error: 'report not found' });

  res.json({ id: row.id, createdAt: row.created_at, file: `/reports/${row.id}/file` });
});

// The only endpoint that ever moves the PDF's bytes. Every other response
// on this server is a few bytes of JSON — that's "store and link" in
// practice: the file lives on disk, everything else only holds its address.
app.get('/reports/:id/file', (req, res) => {
  const db = getDb();
  const row = db.prepare('SELECT path FROM reports WHERE id = ?').get(Number(req.params.id));

  if (!row) return res.status(404).json({ error: 'report not found' });
  if (!row.path || !fs.existsSync(row.path)) {
    return res.status(410).json({ error: 'report file is missing on disk' });
  }

  res.sendFile(row.path);
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Report API listening on port ${PORT}`);
});
