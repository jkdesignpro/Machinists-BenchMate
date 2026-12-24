Tesseract, the text reader for scanned pages and photos, by the Tesseract project (https://github.com/tesseract-ocr/tesseract).
Apache License 2.0, see `LICENSE`. Unchanged copies:
* `tesseract-core-simd-lstm.js` and `.wasm` from the npm package `tesseract.js-core` 7.0.0, Tesseract built for the browser
  (https://github.com/naptha/tesseract.js-core, which lists its changes to Tesseract). The libraries inside, Leptonica and
  those for picture files, have their licences in `LICENSES_LIBRARIES`.
* `eng.traineddata.gz` from the npm package `@tesseract.js-data/eng` 1.0.0, folder `4.0.0_best_int`: the English model of
  https://github.com/tesseract-ocr/tessdata_best in whole numbers.
Loaded only when a picture is read on the Tool maker data page (`app/ocrworker.js`). Nothing is sent anywhere.
