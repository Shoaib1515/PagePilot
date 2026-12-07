const express = require('express');
const multer = require('multer');
const path = require('node:path');
const pdfRoutes = require('./routes/pdfRoutes');
const { MAX_PDF_SIZE_BYTES } = require('./config/constants');

const app = express();
const frontendDirectory = path.resolve(__dirname, '../../frontend');
const maxPdfSizeMb = Math.floor(MAX_PDF_SIZE_BYTES / (1024 * 1024));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use(express.json({ limit: '64kb' }));
app.use('/', pdfRoutes);
app.use(express.static(frontendDirectory));

app.use((error, req, res, next) => {
  console.error('Request failed:', error);

  if (res.headersSent) {
    return next(error);
  }

  const isMulterError = error instanceof multer.MulterError;
  const status = isMulterError
    ? (error.code === 'LIMIT_FILE_SIZE' ? 413 : 400)
    : (error.status || 500);
  const message = isMulterError && error.code === 'LIMIT_FILE_SIZE'
    ? `PDF files must be ${maxPdfSizeMb} MB or smaller.`
    : status >= 500 && process.env.NODE_ENV === 'production'
      ? 'An unexpected server error occurred.'
      : error.message || 'Request failed.';
  res.status(status).json({ error: message });
});

module.exports = app;
