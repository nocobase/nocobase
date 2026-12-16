/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { spawnSync } from 'node:child_process';
import fs from 'fs/promises';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import buildConfig from '../../../build.config';

vi.mock('@nocobase/build', () => ({ defineConfig: (config: unknown) => config }));

// Run each rendering in a fresh process: PDF.js caches decoder initialization in the worker.
const renderPdf = (filename: string, wasmUrl = '') => {
  const fixture = path.resolve(__dirname, 'fixtures', filename);
  const result = spawnSync(
    process.execPath,
    [
      '--input-type=module',
      '-e',
      `
        import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
        import { createCanvas } from '@napi-rs/canvas';
        import { readFileSync } from 'node:fs';
        const options = { useWasm: false, enableXfa: false };
        if (process.argv[2]) {
          options.wasmUrl = process.argv[2];
        }
        const task = getDocument({ data: new Uint8Array(readFileSync(process.argv[1])), ...options });
        try {
          const pdf = await task.promise;
          const page = await pdf.getPage(1);
          const canvas = createCanvas(32, 32);
          const context = canvas.getContext('2d');
          await page.render({ canvas, canvasContext: context, viewport: page.getViewport({ scale: 1 }) }).promise;
          const pixel = (x, y) => Array.from(context.getImageData(x, y, 1, 1).data);
          console.log('center=' + JSON.stringify(pixel(16, 16)));
          console.log('row=' + JSON.stringify([4, 12, 20, 28].map(x => pixel(x, 16)[0])));
          console.log('line=' + JSON.stringify(pixel(16, 28)));
        } finally {
          await task.destroy();
        }
      `,
      fixture,
      wasmUrl,
    ],
    { encoding: 'utf8', timeout: 30000 },
  );
  expect(result.error).toBeUndefined();
  expect(result.status, result.stderr).toBe(0);
  return result.stdout + result.stderr;
};

describe('PDF preview image decoding', () => {
  let outputDir: string;
  let wasmUrl: string;
  const pluginDir = path.resolve(__dirname, '../../..');

  beforeAll(async () => {
    outputDir = await fs.mkdtemp(path.join(os.tmpdir(), 'nocobase-pdf-images-'));
    wasmUrl = pathToFileURL(path.join(outputDir, 'client/pdfjs/wasm') + path.sep).href;
    // Redirect build output to a temporary directory while executing the real resource-copy hook.
    const destination = (target: Parameters<typeof fs.copyFile>[1]) =>
      path.join(outputDir, path.relative(path.join(pluginDir, 'dist'), String(target)));
    const copy = fs.cp.bind(fs);
    const copyFile = fs.copyFile.bind(fs);
    const mkdir = fs.mkdir.bind(fs);
    vi.spyOn(fs, 'cp').mockImplementation((source, target, options) => copy(source, destination(target), options));
    vi.spyOn(fs, 'copyFile').mockImplementation((source, target, mode) => copyFile(source, destination(target), mode));
    vi.spyOn(fs, 'mkdir').mockImplementation((target, options) => mkdir(destination(target), options));
    try {
      await buildConfig.afterBuild(vi.fn());
    } finally {
      vi.restoreAllMocks();
    }
    await fs.writeFile(path.join(outputDir, 'package.json'), JSON.stringify({ type: 'module' }));
  });

  afterAll(async () => {
    if (outputDir) {
      await fs.rm(outputDir, { recursive: true, force: true });
    }
  });

  it('publishes only the JavaScript image decoders and their licenses in the wasm directory', async () => {
    expect((await fs.readdir(path.join(outputDir, 'client/pdfjs/wasm'))).sort()).toEqual([
      'LICENSE_JBIG2',
      'LICENSE_OPENJPEG',
      'LICENSE_PDFJS_JBIG2',
      'LICENSE_PDFJS_OPENJPEG',
      'jbig2_nowasm_fallback.js',
      'openjpeg_nowasm_fallback.js',
    ]);
  });

  it('reproduces a silently blank page when the JavaScript decoder URL is missing', () => {
    const output = renderPdf('jpx-red-square.pdf');

    expect(output).toContain('nullopenjpeg_nowasm_fallback.js');
    expect(output).toContain('OpenJPEG failed to initialize');
    expect(output).toContain('center=[255,255,255,255]');
  });

  it('renders the red JPX image using the published decoder, even with WASM disabled', () => {
    const output = renderPdf('jpx-red-square.pdf', wasmUrl);

    expect(output).not.toContain('OpenJPEG failed to initialize');
    expect(output).toContain('center=[255,0,0,255]');
  });

  it('reproduces missing image masks while the vector line still renders without the decoder', () => {
    const output = renderPdf('jbig2-ccitt-masks.pdf');

    expect(output).toContain('JBig2 failed to initialize');
    expect(output).toContain('row=[255,255,255,255]');
    expect(output).toContain('line=[0,0,0,255]');
  });

  it('renders both CCITT and JBIG2 masks with the published JavaScript decoder', () => {
    const output = renderPdf('jbig2-ccitt-masks.pdf', wasmUrl);

    // The left mask uses CCITT Group 4 and the right one uses JBIG2. Each paints its left half black.
    expect(output).not.toContain('JBig2 failed to initialize');
    expect(output).toContain('row=[0,255,0,255]');
    expect(output).toContain('line=[0,0,0,255]');
  });
});
