# Camera recognition dependencies

These unmodified runtime assets are self-hosted. Camera images are processed in
the browser; OCR does not send images to these upstream projects or to a CDN.
Scripts and selected language models load on demand, and Tesseract caches models
in the browser's IndexedDB. Translation text is not stored by the camera service.

| Local asset | Pinned upstream package/source |
| --- | --- |
| `jsQR-1.4.0.js` | `jsqr@1.4.0`, `dist/jsQR.js` |
| `tesseract-6.0.1.min.js` | `tesseract.js@6.0.1`, `dist/tesseract.min.js` |
| `worker-6.0.1.min.js` | `tesseract.js@6.0.1`, `dist/worker.min.js` |
| `core-6.0.0/tesseract-core-lstm.wasm.js` | `tesseract.js-core@6.0.0` |
| `core-6.0.0/tesseract-core-simd-lstm.wasm.js` | `tesseract.js-core@6.0.0` |
| `lang-1.0.0/eng.traineddata.gz` | `@tesseract.js-data/eng@1.0.0`, `4.0.0_best_int` |
| `lang-1.0.0/chi_sim.traineddata.gz` | `@tesseract.js-data/chi_sim@1.0.0`, `4.0.0_best_int` |
| `lang-1.0.0/chi_tra.traineddata.gz` | `@tesseract.js-data/chi_tra@1.0.0`, `4.0.0_best_int` |
| `lang-1.0.0/jpn.traineddata.gz` | `@tesseract.js-data/jpn@1.0.0`, `4.0.0_best_int` |

The two embedded LSTM core variants contain their own WebAssembly bytes. This
camera always requests LSTM mode (`OEM=1`, no legacy mode) and Tesseract selects
SIMD or non-SIMD according to the browser. Standalone `.wasm` files and legacy
core variants are intentionally not required. Keep `corePath` pointed at the
directory so non-SIMD devices receive the compatible variant.
The initialization config disables automatic `tessedit_load_sublangs`: the CJK
models otherwise request separate vertical-writing models which this horizontal
camera OCR bundle does not ship. All four explicitly selected horizontal models
are still loaded, including when a retained worker changes language.

Runtime assets were extracted with `npm pack --ignore-scripts`; no application
package or lockfile changes are needed. Upstream licenses and bundled dependency
notices are retained in `licenses/` and the adjacent `*.LICENSE.txt` files.

- jsQR: https://github.com/cozmo/jsQR (Apache-2.0)
- Tesseract.js: https://github.com/naptha/tesseract.js (Apache-2.0)
- Tesseract.js core: https://github.com/naptha/tesseract.js-core (Apache-2.0)
- Language data packaging: https://github.com/naptha/tessdata (npm packages declare MIT)
- Underlying language models: https://github.com/tesseract-ocr/tessdata_best (Apache-2.0;
  license copied from the upstream repository)

If upgraded, replace all affected pinned assets and notices together and run
`node tests/camera-recognition-smoke.mjs`.
