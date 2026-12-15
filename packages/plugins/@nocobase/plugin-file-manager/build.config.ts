import { defineConfig } from '@nocobase/build';
import fs from 'fs/promises';
import path from 'path';

const pdfjsDist = path.dirname(require.resolve('pdfjs-dist/package.json'));

export default defineConfig({
  afterBuild: async (log) => {
    log('copying pdf.js preview resources');
    await fs.cp(path.resolve(pdfjsDist, 'cmaps'), path.resolve(__dirname, 'dist/client/pdfjs/cmaps'), {
      recursive: true,
      force: true,
    });
    await fs.cp(
      path.resolve(pdfjsDist, 'standard_fonts'),
      path.resolve(__dirname, 'dist/client/pdfjs/standard_fonts'),
      {
        recursive: true,
        force: true,
      },
    );
    await fs.copyFile(
      path.resolve(pdfjsDist, 'legacy/build/pdf.min.mjs'),
      path.resolve(__dirname, 'dist/client/pdfjs/pdf.min.mjs'),
    );
    await fs.copyFile(
      path.resolve(pdfjsDist, 'legacy/build/pdf.worker.min.mjs'),
      path.resolve(__dirname, 'dist/client/pdfjs/pdf.worker.min.mjs'),
    );
    // With useWasm disabled, PDF.js loads JavaScript decoders from wasmUrl. JBIG2 and CCITT share one decoder.
    const wasmDest = path.resolve(__dirname, 'dist/client/pdfjs/wasm');
    await fs.mkdir(wasmDest, { recursive: true });
    for (const filename of [
      'openjpeg_nowasm_fallback.js',
      'LICENSE_OPENJPEG',
      'LICENSE_PDFJS_OPENJPEG',
      'jbig2_nowasm_fallback.js',
      'LICENSE_JBIG2',
      'LICENSE_PDFJS_JBIG2',
    ]) {
      await fs.copyFile(path.resolve(pdfjsDist, 'wasm', filename), path.resolve(wasmDest, filename));
    }
  },
});
