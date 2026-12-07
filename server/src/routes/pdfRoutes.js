const express = require('express');
const {
  askDocumentQuestion,
  createCollectionHandler,
  getDocuments,
  removeDocument,
  uploadDocument,
} = require('../controllers/pdfController');
const { upload } = require('../middleware/upload');

const router = express.Router();

router.post('/api/collections', createCollectionHandler);
router.get('/api/documents', getDocuments);
router.post('/api/documents', upload.single('pdf'), uploadDocument);
router.post('/api/documents/:documentId/questions', askDocumentQuestion);
router.delete('/api/documents/:documentId', removeDocument);

module.exports = router;
