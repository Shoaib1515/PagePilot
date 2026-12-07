const { randomUUID } = require('node:crypto');
const { qdrant } = require('../config/clients');
const {
  COLLECTION_NAME,
  EMBEDDING_SIZE,
  QUERY_RESULT_LIMIT,
} = require('../config/constants');

let documentIdIndexPromise;

async function createCollection() {
  let created = false;

  try {
    await qdrant.getCollection(COLLECTION_NAME);
  } catch (error) {
    if (error.status !== 404) {
      throw error;
    }

    try {
      await qdrant.createCollection(COLLECTION_NAME, {
        vectors: {
          size: EMBEDDING_SIZE,
          distance: 'Cosine',
        },
      });
      created = true;
    } catch (createError) {
      if (createError.status !== 409) {
        throw createError;
      }
    }
  }

  await ensureDocumentIdIndexOnce();
  return { created };
}

async function ensureDocumentIdIndex() {
  const collection = await qdrant.getCollection(COLLECTION_NAME);
  const existingIndex = collection.payload_schema?.documentId;

  if (existingIndex) {
    if (!['keyword', 'uuid'].includes(existingIndex.data_type)) {
      throw new Error('The Qdrant documentId payload index must use keyword or uuid data.');
    }
    return;
  }

  await qdrant.createPayloadIndex(COLLECTION_NAME, {
    field_name: 'documentId',
    field_schema: 'keyword',
    wait: true,
  });
}

function ensureDocumentIdIndexOnce() {
  if (!documentIdIndexPromise) {
    documentIdIndexPromise = ensureDocumentIdIndex().catch((error) => {
      documentIdIndexPromise = undefined;
      throw error;
    });
  }

  return documentIdIndexPromise;
}

async function storeDocumentChunks(document, chunks) {
  await ensureDocumentIdIndexOnce();

  const points = chunks.map(({ text, pageNumber, embedding }) => ({
    id: randomUUID(),
    vector: embedding,
    payload: {
      documentId: document.id,
      fileName: document.fileName,
      uploadedAt: document.uploadedAt,
      pageCount: document.pageCount,
      pageNumber,
      text,
    },
  }));

  return qdrant.upsert(COLLECTION_NAME, { points, wait: true });
}

async function findDocumentChunks(documentId, embedding) {
  await ensureDocumentIdIndexOnce();

  const result = await qdrant.query(COLLECTION_NAME, {
    query: embedding,
    limit: QUERY_RESULT_LIMIT,
    with_payload: true,
    filter: {
      must: [
        {
          key: 'documentId',
          match: { value: documentId },
        },
      ],
    },
  });

  return result.points
    .map((point) => ({
      text: point.payload?.text,
      pageNumber: point.payload?.pageNumber,
    }))
    .filter((chunk) => typeof chunk.text === 'string' && chunk.text.trim());
}

async function listDocuments() {
  const documents = new Map();
  let offset;

  do {
    const result = await qdrant.scroll(COLLECTION_NAME, {
      limit: 256,
      offset,
      with_payload: ['documentId', 'fileName', 'uploadedAt', 'pageCount'],
      with_vector: false,
    });

    for (const point of result.points) {
      const payload = point.payload;
      if (typeof payload?.documentId !== 'string') {
        continue;
      }

      const document = documents.get(payload.documentId) || {
        id: payload.documentId,
        name: payload.fileName || 'Untitled PDF',
        uploadedAt: payload.uploadedAt || null,
        pageCount: payload.pageCount || 0,
        chunkCount: 0,
      };
      document.chunkCount += 1;
      documents.set(payload.documentId, document);
    }

    offset = result.next_page_offset;
  } while (offset !== null && offset !== undefined);

  return [...documents.values()].sort((left, right) =>
    (right.uploadedAt || '').localeCompare(left.uploadedAt || ''),
  );
}

async function deleteDocument(documentId) {
  await ensureDocumentIdIndexOnce();
  return qdrant.delete(COLLECTION_NAME, {
    filter: {
      must: [
        {
          key: 'documentId',
          match: { value: documentId },
        },
      ],
    },
    wait: true,
  });
}

module.exports = {
  createCollection,
  deleteDocument,
  findDocumentChunks,
  listDocuments,
  storeDocumentChunks,
};
