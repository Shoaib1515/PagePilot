const fs = require('node:fs');
const multer = require('multer');
const path = require('node:path');
const { MAX_PDF_SIZE_BYTES } = require('../config/constants');

const uploadDirectory = path.resolve(__dirname, '../../uploads');

fs.mkdirSync(uploadDirectory, { recursive: true });

const upload = multer({
  dest: uploadDirectory,
  limits: { fileSize: MAX_PDF_SIZE_BYTES },
});

module.exports = { upload };
