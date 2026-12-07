# PDF Question Answering

Upload and manage PDFs, ask follow-up questions without re-uploading, and inspect cited source pages. The app uses Gemini embeddings and Qdrant vector search.

## Requirements

- Node.js 24 or newer
- A Gemini API key
- A Qdrant Cloud cluster and API key

## Setup

1. Install the server dependencies:

   ```bash
   cd server
   npm ci
   ```

2. From the `server` directory, copy `../.env.example` to `.env`, then add your Gemini and Qdrant credentials.

3. Start the server:

   ```bash
   npm start
   ```

4. Open [http://localhost:3000](http://localhost:3000).

5. Create or verify the Qdrant collection once:

   ```bash
   curl -X POST http://localhost:3000/api/collections
   ```

6. Upload a PDF once. Select it from the library to ask follow-up questions and review source excerpts.

## Project layout

```text
frontend/
  index.html
  css/
  js/
server/
  src/
    config/
    controllers/
    middleware/
    routes/
    server.js
    services/
    utils/
  test/
  uploads/
  package.json
.env.example
```

Uploaded PDFs are temporary and are not committed. API keys belong in `server/.env`; never put real credentials in the frontend or commit them.

## API

- `POST /api/documents` — upload and index a PDF (`multipart/form-data`, field `pdf`)
- `POST /api/collections` — create the collection and required payload index if missing
- `GET /api/documents` — list indexed documents
- `POST /api/documents/:documentId/questions` — ask a question (`application/json`, field `question`)
- `DELETE /api/documents/:documentId` — remove a document and its Qdrant points
- `GET /api/health` — check server status

PDF uploads are limited to 20 MB. The demo has no user authentication, so do not expose it publicly with sensitive documents or credentials.

## Development

Run the server with automatic restarts:

```bash
cd server
npm run dev
```

Run the tests:

```bash
npm test
```
