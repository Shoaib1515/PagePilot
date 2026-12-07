const fs = require('node:fs/promises');
const { extractText } = require('unpdf');

async function extractPdfPages(filePath) {
  const buffer = await fs.readFile(filePath);
  if (!buffer.subarray(0, 1024).includes(Buffer.from('%PDF-'))) {
    const error = new Error('The uploaded file is not a valid PDF.');
    error.status = 400;
    throw error;
  }

  try {
    const { totalPages, text } = await extractText(new Uint8Array(buffer), { mergePages: false });
    return {
      totalPages,
      pages: Array.isArray(text) ? text : [text],
    };
  } catch (cause) {
    const error = new Error('Unable to read this PDF. It may be damaged or encrypted.', { cause });
    error.status = 422;
    throw error;
  }
}

module.exports = { extractPdfPages };
