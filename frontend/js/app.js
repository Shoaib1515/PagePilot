const uploadForm = document.querySelector('#upload-form');
const fileInput = document.querySelector('#pdf');
const uploadButton = document.querySelector('#upload-button');
const uploadStatus = document.querySelector('#upload-status');
const libraryStatus = document.querySelector('#library-status');
const documentList = document.querySelector('#document-list');
const refreshButton = document.querySelector('#refresh-documents');
const workspace = document.querySelector('#workspace');
const workspaceTitle = document.querySelector('#workspace-title');
const questionForm = document.querySelector('#question-form');
const questionInput = document.querySelector('#question');
const askButton = document.querySelector('#ask-button');
const questionStatus = document.querySelector('#question-status');
const answerCard = document.querySelector('#answer-card');
const answerText = document.querySelector('#answer');
const sourceList = document.querySelector('#source-list');

let selectedDocumentId = null;
let documents = [];

async function request(url, options) {
  const response = await fetch(url, options);
  const responseText = await response.text();
  let data = null;

  if (responseText) {
    try {
      data = JSON.parse(responseText);
    } catch {
      data = { message: responseText };
    }
  }

  if (!response.ok) {
    throw new Error(data?.error || data?.message || `Request failed (${response.status}).`);
  }

  return data;
}

function setStatus(element, message, isError = false) {
  element.textContent = message;
  element.classList.toggle('error', isError);
}

function selectDocument(document) {
  selectedDocumentId = document.id;
  workspaceTitle.textContent = document.name;
  workspace.hidden = false;
  answerCard.hidden = true;
  questionInput.focus();
  renderDocuments();
}

function renderDocuments() {
  documentList.replaceChildren();

  if (documents.length === 0) {
    const emptyState = document.createElement('p');
    emptyState.className = 'empty-state';
    emptyState.textContent = 'No documents yet. Upload a PDF to get started.';
    documentList.append(emptyState);
    return;
  }

  for (const pdfDocument of documents) {
    const item = document.createElement('article');
    item.className = 'document-item';

    const selectButton = document.createElement('button');
    selectButton.className = 'document-select';
    selectButton.type = 'button';
    selectButton.setAttribute('aria-pressed', String(pdfDocument.id === selectedDocumentId));

    const name = document.createElement('span');
    name.className = 'document-name';
    name.textContent = pdfDocument.name;

    const metadata = document.createElement('span');
    metadata.className = 'document-metadata';
    const pageCount = pdfDocument.pageCount
      ? `${pdfDocument.pageCount} pages`
      : 'Page count unavailable';
    metadata.textContent = `${pageCount} · ${pdfDocument.chunkCount} text sections`;
    selectButton.append(name, metadata);
    selectButton.addEventListener('click', () => selectDocument(pdfDocument));

    const deleteButton = document.createElement('button');
    deleteButton.className = 'delete-button';
    deleteButton.type = 'button';
    deleteButton.textContent = 'Delete';
    deleteButton.setAttribute('aria-label', `Delete ${pdfDocument.name}`);
    deleteButton.addEventListener('click', () => removeDocument(pdfDocument));

    item.append(selectButton, deleteButton);
    documentList.append(item);
  }
}

async function loadDocuments() {
  setStatus(libraryStatus, 'Loading documents…');
  try {
    const result = await request('/api/documents');
    documents = result.documents;

    if (selectedDocumentId && !documents.some((document) => document.id === selectedDocumentId)) {
      selectedDocumentId = null;
      workspace.hidden = true;
    }

    renderDocuments();
    setStatus(libraryStatus, documents.length ? `${documents.length} document${documents.length === 1 ? '' : 's'}` : '');
  } catch (error) {
    setStatus(libraryStatus, error.message, true);
  }
}

async function removeDocument(document) {
  if (!window.confirm(`Delete "${document.name}" and its stored PDF data?`)) {
    return;
  }

  try {
    await request(`/api/documents/${encodeURIComponent(document.id)}`, { method: 'DELETE' });
    if (selectedDocumentId === document.id) {
      selectedDocumentId = null;
      workspace.hidden = true;
    }
    setStatus(libraryStatus, 'Document deleted.');
    await loadDocuments();
  } catch (error) {
    setStatus(libraryStatus, error.message, true);
  }
}

uploadForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const file = fileInput.files[0];
  if (!file) {
    setStatus(uploadStatus, 'Please choose a PDF file.', true);
    return;
  }

  const formData = new FormData();
  formData.append('pdf', file);
  uploadButton.disabled = true;
  uploadButton.textContent = 'Processing PDF…';
  setStatus(uploadStatus, 'Extracting text and creating document embeddings…');

  try {
    const result = await request('/api/documents', {
      method: 'POST',
      body: formData,
    });
    fileInput.value = '';
    setStatus(uploadStatus, `Added "${result.document.name}" to your library.`);
    await loadDocuments();
    selectDocument(result.document);
  } catch (error) {
    setStatus(uploadStatus, error.message, true);
  } finally {
    uploadButton.disabled = false;
    uploadButton.textContent = 'Upload document';
  }
});

refreshButton.addEventListener('click', loadDocuments);

questionForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!selectedDocumentId) {
    setStatus(questionStatus, 'Choose a document first.', true);
    return;
  }

  askButton.disabled = true;
  askButton.textContent = 'Finding an answer…';
  answerCard.hidden = true;
  setStatus(questionStatus, 'Searching this PDF and preparing an answer…');

  try {
    const result = await request(
      `/api/documents/${encodeURIComponent(selectedDocumentId)}/questions`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: questionInput.value.trim() }),
      },
    );

    answerText.textContent = result.answer;
    sourceList.replaceChildren();
    for (const source of result.sources) {
      const item = document.createElement('li');
      const heading = document.createElement('strong');
      const pageLabel = source.pageNumber ? `Page ${source.pageNumber}` : 'Page unavailable';
      heading.textContent = `${source.id} · ${pageLabel}`;
      const excerpt = document.createElement('p');
      excerpt.textContent = source.excerpt;
      item.append(heading, excerpt);
      sourceList.append(item);
    }

    answerCard.hidden = false;
    setStatus(questionStatus, 'Answer ready.');
  } catch (error) {
    setStatus(questionStatus, error.message, true);
  } finally {
    askButton.disabled = false;
    askButton.textContent = 'Ask question';
  }
});

loadDocuments();
