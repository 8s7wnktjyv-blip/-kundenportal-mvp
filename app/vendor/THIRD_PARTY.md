# Third-party assets used by browser invoice exports

All assets are served locally by Kundario; invoice content is not sent to a third party.

- `pdf-lib-1.17.1.min.js` — pdf-lib 1.17.1, MIT License, copyright 2019 Andrew Dillon. The applicable MIT license text is included below.
- `fontkit-1.1.1.umd.min.js` — `@pdf-lib/fontkit` 1.1.1, package metadata declares MIT. It is based on fontkit, MIT License, copyright 2014-present Devon Govett. The applicable MIT license text is included below.
- `sRGB2014.icc` — ICC sRGB v4 profile from the ICC Registry. ICC permits copying, distributing and embedding the unmodified profile without restriction.
- `../fonts/Figtree-Regular.ttf` — static Figtree Regular typeface used in exported PDFs, SIL Open Font License 1.1; source: https://github.com/erikdkennedy/figtree/tree/master/fonts/ttf; see `../../fonts/Figtree-OFL.txt`.
- `../fonts/figtree.woff2` — Figtree typeface used by the app UI, SIL Open Font License 1.1; see `../../fonts/Figtree-OFL.txt`.
- `tesseract-5.1.1.min.js`, `tesseract-worker-5.1.1.min.js`, `tesseract-core-simd-5.1.0.wasm.js` — Tesseract.js 5.1.1 and tesseract.js-core 5.1.0, Apache License 2.0; source: https://github.com/naptha/tesseract.js (npm packages `tesseract.js@5.1.1` and `tesseract.js-core@5.1.0`).
- `deu.traineddata.gz` — German language data from tessdata_fast (Tesseract 4.0.0), Apache License 2.0; source: https://github.com/tesseract-ocr/tessdata_fast. It is loaded only when a receipt photo is read; recognition runs in the browser, the photo is not uploaded.

## MIT License — pdf-lib

Copyright (c) 2019 Andrew Dillon

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

## MIT License — fontkit

Copyright (c) 2014-present Devon Govett

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

ICC profile source: https://registry.color.org/rgb-registry/srgb2014
Font source and license: https://fonts.google.com/specimen/Figtree and `../../fonts/Figtree-OFL.txt`


## MIT License — qrcode-generator

Copyright (c) 2009 Kazuhiko Arase

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

- `qrcode-generator-2.0.4.js` — qrcode-generator 2.0.4, MIT License, copyright 2009 Kazuhiko Arase. Source: https://github.com/kazuhikoarase/qrcode-generator/tree/js2.0.4/js/dist.



## Offline barcode scanner

- `zxing-browser-0.1.5.min.js` — `@zxing/browser` 0.1.5 UMD distribution. It bundles `@zxing/library` 0.21.3 and is loaded locally only when a user opens the camera scanner; no barcode image or scan is sent to a third party.
- `zxing-browser-0.1.5-LICENSE` — MIT License for `@zxing/browser` 0.1.5.
- `zxing-library-0.21.3-LICENSE` — Apache License 2.0 and the included jai-imageio notices for the bundled `@zxing/library` 0.21.3 code.
- Sources: https://unpkg.com/@zxing/browser@0.1.5/umd/zxing-browser.min.js and https://github.com/zxing-js/browser/tree/v0.1.5
