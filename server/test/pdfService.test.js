const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { extractPdfPages } = require('../src/services/pdfService');

test('rejects uploads without a PDF signature', async () => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'pdf-assistant-'));
  const filePath = path.join(directory, 'not-a-pdf.pdf');

  try {
    await fs.writeFile(filePath, 'not a PDF');
    await assert.rejects(extractPdfPages(filePath), {
      message: 'The uploaded file is not a valid PDF.',
      status: 400,
    });
  } finally {
    await fs.rm(directory, { recursive: true, force: true });
  }
});
