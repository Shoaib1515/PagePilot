const fs = require('node:fs/promises');
const { randomUUID } = require('node:crypto');
const { createEmbedding, generateAnswer } = require('../services/aiService');
const { extractPdfPages } = require('../services/pdfService');
const {
  createCollection,
  deleteDocument,
  findDocumentChunks,
  listDocuments,
  storeDocumentChunks,
} = require('../services/qdrantService');
const { chunkPages } = require('../utils/chunkText');

const documentIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function createCollectionHandler(req, res, next) {
  try {
    const { created } = await createCollection();
    res.status(created ? 201 : 200).json({
      message: created ? 'Qdrant collection created.' : 'Qdrant collection is ready.',
    });
  } catch (error) {
    next(error);
  }
}

async function uploadDocument(req, res, next) {
  const filePath = req.file?.path;

  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Please select a PDF file.' });
    }

    const { totalPages, pages } = await extractPdfPages(filePath);
    const chunks = chunkPages(pages);
    if (chunks.length === 0) {
      return res.status(422).json({ error: 'No readable text was found in the PDF.' });
    }

    const document = {
      id: randomUUID(),
      fileName: req.file.originalname,
      uploadedAt: new Date().toISOString(),
      pageCount: totalPages,
    };
    const embeddedChunks = [];

    for (const chunk of chunks) {
      embeddedChunks.push({
        ...chunk,
        embedding: await createEmbedding(chunk.text),
      });
    }

    await storeDocumentChunks(document, embeddedChunks);
    res.status(201).json({
      document: {
        ...document,
        chunkCount: embeddedChunks.length,
      },
    });
  } catch (error) {
    next(error);
  } finally {
    if (filePath) {
      try {
        await fs.unlink(filePath);
      } catch (error) {
        console.error('Failed to remove temporary PDF upload:', error);
      }
    }
  }
}

async function getDocuments(req, res, next) {
  try {
    res.json({ documents: await listDocuments() });
  } catch (error) {
    next(error);
  }
}

async function removeDocument(req, res, next) {
  const { documentId } = req.params;
  if (!documentIdPattern.test(documentId)) {
    return res.status(400).json({ error: 'Invalid document ID.' });
  }

  try {
    await deleteDocument(documentId);
    res.status(204).end();
  } catch (error) {
    next(error);
  }
}

async function askDocumentQuestion(req, res, next) {
  const { documentId } = req.params;
  if (!documentIdPattern.test(documentId)) {
    return res.status(400).json({ error: 'Invalid document ID.' });
  }

  const question = typeof req.body?.question === 'string' ? req.body.question.trim() : '';
  if (!question) {
    return res.status(400).json({ error: 'Please enter a question.' });
  }

  try {
    const questionEmbedding = await createEmbedding(question);
    const contextChunks = await findDocumentChunks(documentId, questionEmbedding);

    if (contextChunks.length === 0) {
      return res.status(404).json({ error: 'No matching text was found in this document.' });
    }

    const answer = await generateAnswer(question, contextChunks);
    const sources = contextChunks.map((chunk, index) => ({
      id: `S${index + 1}`,
      pageNumber: Number.isInteger(chunk.pageNumber) ? chunk.pageNumber : null,
      excerpt: chunk.text.slice(0, 600),
    }));

    res.json({ answer, sources });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  askDocumentQuestion,
  createCollectionHandler,
  getDocuments,
  removeDocument,
  uploadDocument,
};
