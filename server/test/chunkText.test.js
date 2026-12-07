const test = require('node:test');
const assert = require('node:assert/strict');
const { chunkPages, chunkText } = require('../src/utils/chunkText');

test('splits PDF text into trimmed non-empty paragraph chunks', () => {
  assert.deepEqual(
    chunkText(' First paragraph. \n\n\n Second paragraph.\n\n'),
    ['First paragraph.', 'Second paragraph.'],
  );
});

test('returns no chunks for empty PDF text', () => {
  assert.deepEqual(chunkText(' \n\n '), []);
});

test('keeps the original page number on each text chunk', () => {
  assert.deepEqual(
    chunkPages(['First page.\n\nAnother section.', '   ', 'Third page.']),
    [
      { text: 'First page.', pageNumber: 1 },
      { text: 'Another section.', pageNumber: 1 },
      { text: 'Third page.', pageNumber: 3 },
    ],
  );
});
