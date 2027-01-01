/** A file's text extracted as Markdown in a worker thread, for every type the knowledge base parses. */
import { readFileSync } from 'node:fs';
import path from 'node:path';

import { strToU8, zipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import * as XLSX from '@e965/xlsx';

import { SUPPORTED_DOCUMENT_EXTENSIONS as KNOWLEDGE_PARSED_EXTENSIONS } from '../src/formats.js';
import { isParsed, workerExtractor } from '../src/index.js';
import { rowsToMarkdown } from '../src/worker.js';

const fixture = (name: string) =>
  new Uint8Array(
    readFileSync(path.resolve(import.meta.dirname, 'fixtures', name)),
  );

describe('extracting a file’s text', () => {
  const extract = workerExtractor({ timeoutMs: 60_000 });

  it.each(KNOWLEDGE_PARSED_EXTENSIONS.map((ext) => [ext]))(
    'reads a .%s file',
    async (ext) => {
      const result = await extract({ bytes: fixture(`sample.${ext}`), ext });
      expect(result.status).toBe('ready');
      if (result.status !== 'ready') return;
      expect(result.markdown.toLowerCase()).toContain(`quokka ${ext} marker`);
      expect(result.hasText).toBe(true);
    },
  );

  const slide = (body: string) =>
    strToU8(
      `<p:sld xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><p:cSld><p:spTree>${body}</p:spTree></p:cSld></p:sld>`,
    );
  const shape = (text: string) =>
    `<p:sp><p:txBody><a:p><a:r><a:t>${text}</a:t></a:r></a:p></p:txBody></p:sp>`;

  it('reads PPTX slides in numeric order, including grouped shapes and table cells', async () => {
    const bytes = zipSync({
      'ppt/slides/slide10.xml': slide(shape('Last')),
      'ppt/notesSlides/notesSlide2.xml': slide(shape('Ignored')),
      'ppt/slides/slide2.xml': slide(`<p:grpSp>${shape('A &amp; B')}</p:grpSp>
        <p:graphicFrame><a:graphic><a:graphicData><a:tbl><a:tr>
        <a:tc><a:txBody><a:p><a:r><a:t>One </a:t></a:r><a:r><a:t>😀</a:t></a:r></a:p></a:txBody></a:tc>
        <a:tc><a:txBody><a:p><a:r><a:t>Two</a:t></a:r></a:p></a:txBody></a:tc>
        </a:tr></a:tbl></a:graphicData></a:graphic></p:graphicFrame>`),
    });
    const markdown =
      '## Slide 1\n\nA & B\n\nOne 😀\n\nTwo\n\n## Slide 2\n\nLast';
    const request = { bytes, ext: 'pptx' };
    expect(
      await extract(request, { maxOutputChars: [...markdown].length }),
    ).toEqual({ status: 'ready', hasText: true, markdown });
    expect(
      await extract(request, { maxOutputChars: [...markdown].length - 1 }),
    ).toMatchObject({ status: 'failed', code: 'too-large' });
  });

  it('returns empty text for a PPTX presentation without slides', async () => {
    const bytes = zipSync({
      'ppt/presentation.xml': strToU8(
        '<p:presentation xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"/>',
      ),
    });
    expect(await extract({ bytes, ext: 'pptx' })).toEqual({
      status: 'ready',
      hasText: false,
      markdown: '',
    });
  });

  it('reads PPTX choice text once and resumes after the compatibility fallback', async () => {
    const bytes = zipSync({
      'ppt/slides/slide1.xml':
        slide(`<mc:AlternateContent xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006">
        <mc:Choice Requires="a">${shape('Title')}</mc:Choice>
        <mc:Fallback><p:grpSp>${shape('Title')}</p:grpSp></mc:Fallback>
      </mc:AlternateContent>${shape('Body')}`),
    });
    expect(await extract({ bytes, ext: 'pptx' })).toEqual({
      status: 'ready',
      hasText: true,
      markdown: '## Slide 1\n\nTitle\n\nBody',
    });
  });

  it('does not count slide headings as extracted text', async () => {
    const bytes = zipSync({ 'ppt/slides/slide1.xml': slide('<p:pic/>') });
    expect(await extract({ bytes, ext: 'pptx' })).toEqual({
      status: 'ready',
      hasText: false,
      markdown: '## Slide 1',
    });
  });

  it('rejects broken archives, invalid XML and excessive slide expansion', async () => {
    const name = 'ppt/slides/slide1.xml';
    // Forge the central directory length so the compressed stream expands past its declaration.
    const forged = zipSync({ [name]: slide(shape('x'.repeat(65536))) });
    const directory = new DataView(forged.buffer);
    directory.setUint32(
      directory.getUint32(forged.length - 6, true) + 24,
      1,
      true,
    );
    for (const bytes of [
      strToU8('broken'),
      forged,
      zipSync({ [name]: slide('<a:p>') }),
    ]) {
      expect(await extract({ bytes, ext: 'pptx' })).toMatchObject({
        status: 'failed',
        code: 'invalid-document',
      });
    }
    const bytes = zipSync({ [name]: new Uint8Array(8 * 1024 * 1024 + 1) });
    expect(await extract({ bytes, ext: 'pptx' })).toMatchObject({
      status: 'failed',
      code: 'too-large',
    });
  });

  it('gives a section per sheet and a table per run of rows', async () => {
    const result = await extract({
      bytes: fixture('sample.xlsx'),
      ext: 'xlsx',
    });
    expect(result).toMatchObject({ status: 'ready' });
    if (result.status !== 'ready') return;
    expect(result.markdown).toContain('## Budget');
    expect(result.markdown).toContain('| item | note |');
    expect(rowsToMarkdown([['a|b', ''], ['x']])).toBe(
      '| a\\|b |\n| --- |\n| x |',
    );
  });

  it.each(['xlsx', 'xls', 'xlsm'] as const)(
    'preserves sheets, formatted values and literal text in .%s files',
    async (ext) => {
      const workbook = XLSX.utils.book_new();
      const sheet = XLSX.utils.aoa_to_sheet([
        ['Name', 'Value'],
        ['__proto__', 42],
        ['Text | line\nbreak', '=not a formula'],
      ]);
      sheet.B2.z = '0.00';
      XLSX.utils.book_append_sheet(workbook, sheet, 'Values');
      XLSX.utils.book_append_sheet(
        workbook,
        XLSX.utils.aoa_to_sheet([['Language'], ['中文']]),
        'Notes',
      );
      const bytes = new Uint8Array(
        XLSX.write(workbook, { type: 'buffer', bookType: ext }) as Buffer,
      );
      const result = await extract({ bytes, ext });
      expect(result).toMatchObject({ status: 'ready', hasText: true });
      if (result.status !== 'ready') return;
      expect(result.markdown).toContain('| __proto__ | 42.00 |');
      expect(result.markdown).toContain(
        '| Text \\| line break | =not a formula |',
      );
      expect(result.markdown).toContain('## Notes\n\n| Language |');
      expect(result.markdown).toContain('| 中文 |');
    },
  );

  it('stores images and other types only', async () => {
    expect(isParsed('png')).toBe(false);
    expect(isParsed('PDF')).toBe(true);
    expect(await extract({ bytes: fixture('sample.png'), ext: 'png' })).toEqual(
      { status: 'unsupported' },
    );
  });

  it('fails a file it cannot read, without failing the server', async () => {
    const result = await extract({
      bytes: new TextEncoder().encode('not a document'),
      ext: 'docx',
    });
    expect(result.status).toBe('failed');
  });
  it('enforces the authorized per-request byte limit in the worker', async () => {
    const parse = workerExtractor({ maxInputBytes: 1 });
    const request = { bytes: new TextEncoder().encode('text'), ext: 'txt' };
    expect(await parse(request, { maxInputBytes: 4 })).toMatchObject({
      status: 'ready',
      markdown: 'text',
    });
    expect(await parse(request, { maxInputBytes: 3 })).toMatchObject({
      status: 'failed',
      code: 'too-large',
    });
  });
  it('preserves caller bytes, normalizes extensions and rejects excess output', async () => {
    const bytes = fixture('sample.docx');
    const original = bytes.slice();
    expect(await extract({ bytes, ext: 'DOCX' })).toMatchObject({
      status: 'ready',
    });
    expect(bytes).toEqual(original);
    expect(
      await extract({ bytes, ext: 'docx' }, { maxOutputChars: 2 }),
    ).toMatchObject({ code: 'too-large' });
    expect(
      await workerExtractor({ maxInputBytes: 1 })({ bytes, ext: 'docx' }),
    ).toMatchObject({ code: 'too-large' });
    expect(await extract({ bytes: new Uint8Array(), ext: 'txt' })).toEqual({
      status: 'ready',
      markdown: '',
      hasText: false,
    });
    expect(
      await extract({
        bytes: new TextEncoder().encode('{broken'),
        ext: 'json',
      }),
    ).toMatchObject({ markdown: expect.stringContaining('{broken') });
    expect(await extract({ bytes, ext: 'ppt' })).toEqual({
      status: 'unsupported',
    });
  });
  it.each([
    ['9007199254740993'],
    ['-12345678901234567890'],
    ['0.12345678901234567891'],
    ['1.10'],
    ['1e400'],
  ])('keeps the number %s in a JSON file as written', async (number) => {
    expect(
      await extract({
        bytes: new TextEncoder().encode(`{"id":${number},"list":[${number}]}`),
        ext: 'json',
      }),
    ).toEqual({
      status: 'ready',
      hasText: true,
      markdown: `\`\`\`json\n{\n  "id": ${number},\n  "list": [\n    ${number}\n  ]\n}\n\`\`\``,
    });
  });
  it('distinguishes generated page headings from actual text without changing Markdown', async () => {
    expect(
      await extract({ bytes: fixture('blank-pages.pdf'), ext: 'pdf' }),
    ).toEqual({
      status: 'ready',
      markdown: '## Page 1\n\n## Page 2',
      hasText: false,
    });
  });

  it('can omit embedded DOCX image data before the text budget while preserving default Markdown', async () => {
    const request = { bytes: fixture('image-text.docx'), ext: 'docx' };
    const original = await extract(request);
    expect(original).toMatchObject({ status: 'ready' });
    if (original.status === 'ready')
      expect(original.markdown).toContain('data:image/png;base64,');
    expect(await extract(request, { maxOutputChars: 100_000 })).toMatchObject({
      code: 'too-large',
    });
    const result = await extract(request, {
      maxOutputChars: 100_000,
      omitEmbeddedImages: true,
    });
    expect(result).toMatchObject({
      status: 'ready',
      hasText: true,
      markdown: 'Quokka embedded image text marker',
    });
    expect(
      await extract(request, { maxOutputChars: 1, omitEmbeddedImages: true }),
    ).toMatchObject({ code: 'too-large' });
    expect(
      await extract(
        { bytes: fixture('image-only.docx'), ext: 'docx' },
        { maxOutputChars: 100_000, omitEmbeddedImages: true },
      ),
    ).toMatchObject({ status: 'ready', markdown: '', hasText: false });
  });
});
