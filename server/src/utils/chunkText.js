function chunkText(text) {
  return text
    .split(/\n\s*\n/)
    .map((chunk) => chunk.trim())
    .filter(Boolean);
}

function chunkPages(pages) {
  return pages.flatMap((pageText, pageIndex) =>
    chunkText(pageText).map((text) => ({
      text,
      pageNumber: pageIndex + 1,
    })),
  );
}

module.exports = { chunkPages, chunkText };
