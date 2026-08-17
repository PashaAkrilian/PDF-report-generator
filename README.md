# PDF report generator

FlyRank Internship · Backend Track · Week 4 · Assignment A8

Query orders with one SQL aggregation, render the result into a real PDF
with a headless browser, and let the API generate and hand out that file
by link. No background job — the pipeline runs inside a plain endpoint,
end to end: `POST /reports` blocks until the PDF is on disk, then answers
with a link to it.

## Dataset — Option A, "the little shop"

A SQLite database `report.db` (built with Node's built-in `node:sqlite`
module, no install needed) with one table:

```sql
CREATE TABLE orders (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  customer   TEXT NOT NULL,
  product    TEXT NOT NULL,
  amount     REAL NOT NULL,
  created_at TEXT NOT NULL
);
```

`seed.js` deletes all rows, then inserts 200 random orders — 5–6 product
names, amounts between $5 and $200, dates spread across the last 30 days.
Running it twice leaves exactly 200 rows, not 400.

A second table, `reports`, is the job bookkeeping — one row per generated
PDF:

```sql
CREATE TABLE reports (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  path       TEXT NOT NULL,
  created_at TEXT NOT NULL
);
```

## How to run it

```bash
npm install
npx playwright install chromium   # one-time, downloads headless Chromium

npm run seed     # (re)seed report.db with 200 orders
npm start        # API on port 3000
```

```bash
curl -X POST http://localhost:3000/reports
# {"id":1,"file":"/reports/1/file"}

curl -o my-report.pdf http://localhost:3000/reports/1/file
# my-report.pdf opens as a real, multi-page PDF
```

## API

| Route | What it does |
|---|---|
| `GET /health` | `{"status":"ok"}` |
| `POST /reports` | Runs the full pipeline (query → render → save), returns `201` + `{id, file}`. If a report was already generated today, returns the existing one with `200` instead. Pass `{"force": true}` to generate a fresh one anyway. |
| `GET /reports/:id` | The report's record + file link. `404` on an unknown id. |
| `GET /reports/:id/file` | Streams the PDF from disk. The only route that ever moves the file's bytes — everything else answers in a few bytes of JSON. |

## The aggregation (Stage 2)

One function, `getReportData(db)`, returns all four numbers/lists the
report needs:

```sql
-- total orders
SELECT COUNT(*) AS totalOrders FROM orders;

-- total revenue
SELECT SUM(amount) AS totalRevenue FROM orders;

-- top 5 products by revenue
SELECT product, SUM(amount) AS revenue
FROM orders
GROUP BY product
ORDER BY revenue DESC
LIMIT 5;

-- orders per day, last 7 days
SELECT date(created_at) AS day, COUNT(*) AS count
FROM orders
WHERE created_at >= date('now', '-7 days')
GROUP BY day
ORDER BY day;
```

## Proof: generate → download

Real transcript from a local run (`npm run seed && npm start`, then):

```
$ curl -s -X POST http://localhost:3000/reports -w "\nHTTP %{http_code}\n"
{"id":1,"file":"/reports/1/file"}
HTTP 201

$ curl -s -X POST http://localhost:3000/reports -w "\nHTTP %{http_code}\n"
{"id":1,"file":"/reports/1/file"}
HTTP 200

$ curl -s -X POST http://localhost:3000/reports -H "Content-Type: application/json" \
  -d '{"force": true}' -w "\nHTTP %{http_code}\n"
{"id":2,"file":"/reports/2/file"}
HTTP 201

$ ls reports/
1.pdf  2.pdf

$ curl -s -o my-report.pdf http://localhost:3000/reports/1/file
$ file my-report.pdf
my-report.pdf: PDF document, version 1.4, 5 page(s)
```

## Stage 4 — feeling the wait

**On this dev machine the whole pipeline (query, launch Chromium, render,
save) finishes in well under a second, because 200 rows and a warm
Chromium binary are both cheap.** The wait becomes real the moment either
side of that stops being true — a much bigger orders table, a slower
disk, or several people clicking "generate" at once. That's the exact
point I'd move this out of the request and into a background job: `POST
/reports` would insert a `pending` row and return `202` immediately,
a worker (the A7 pattern) would do the query/render/save out of band, and
the client would poll `GET /reports/:id` for `status: done`.

## Stage 5 — duplicate requests

**What the check protects against:** a user double-clicking "Generate
report" (or a flaky network causing a client to retry a POST it thinks
failed) would otherwise render the same report twice — burning a Chromium
launch and a disk write for a file that's identical to the one already
sitting in `reports/`. The check makes "ask twice" cost the same as "ask
once."

**Real-world example:** an e-commerce order-confirmation email. If
"place order" is retried (double-click, mobile network hiccup) and there's
no idempotency check, the customer gets charged — or emailed — twice for
one order. Same failure shape, higher stakes.

## Sample output

Page 1 of a generated report (200 seeded orders):

![Report page 1](docs/report-page1.png)

## Notes

- `reports/` (generated PDFs) and `report.db` are gitignored — the seed
  script is the recipe, not the data.
- No auth on any route; this is a local dev exercise, not a deployed
  service.
- `node:sqlite` is still an experimental Node API (prints a warning on
  startup) — stable enough for this assignment, worth knowing before
  reaching for it in production.
