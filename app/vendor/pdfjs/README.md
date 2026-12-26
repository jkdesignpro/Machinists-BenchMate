pdf.js 5.4.296, the reader for PDF files, by Mozilla and contributors.
Unchanged copies from the npm package `pdfjs-dist`: `legacy/build/pdf.min.mjs` and `legacy/build/pdf.worker.min.mjs`,
renamed to `.js`, and `wasm/openjpeg.wasm` and `wasm/qcms_bg.wasm`, which open JPEG 2000 pictures and colour profiles in
scanned PDFs. pdf.js: Apache License 2.0, see `LICENSE`. https://github.com/mozilla/pdf.js
OpenJPEG and its wrapper: `LICENSE_OPENJPEG`, `LICENSE_PDFJS_OPENJPEG`. qcms and its wrapper: `LICENSE_QCMS`, `LICENSE_PDFJS_QCMS`.
Loaded only when a PDF is opened on the Tool maker data page.
