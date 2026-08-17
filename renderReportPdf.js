// You do not draw a PDF — you write a web page and ask a browser to
// "print" it. Launches headless Chromium, loads the HTML, and saves the
// print output straight to disk (no in-memory buffer of the file).
const { chromium } = require('playwright');

async function renderReportPdf(html, outputPath) {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'load' });
    await page.pdf({ path: outputPath, format: 'A4', printBackground: true });
  } finally {
    await browser.close();
  }
}

module.exports = { renderReportPdf };
