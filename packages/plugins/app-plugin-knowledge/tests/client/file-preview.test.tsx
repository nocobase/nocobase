// The preview of a stored file. Its type and name are the uploader's claims, so only bytes that are a PDF reach the
// unsandboxed frame, and only as `application/pdf`; other content is shown as inert text or offered as a download.
import { readFileSync } from 'node:fs';
import path from 'node:path';

import { render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  FilePreview,
  type FileRecord,
} from '../../client/extensions/file-preview/file-preview.js';
import { resolveFilePreviewKind } from '../../client/extensions/file-preview/lib/file-preview.js';

const MARKUP =
  '<html xmlns="http://www.w3.org/1999/xhtml"><script>window.marker = 1</script></html>';

const record = (filename: string, mimeType: string): FileRecord => ({
  id: 'f1',
  disk: '',
  key: '',
  filename,
  ext: path.extname(filename).slice(1),
  mimeType,
  size: 1,
  createdAt: '2026-10-02T08:00:00.000Z',
  updatedAt: '2026-10-02T08:00:00.000Z',
  contentUrl: '/api/knowledge/docs/d1/file',
});

describe('resolveFilePreviewKind', () => {
  it.each([
    ['report.pdf', 'application/pdf', 'pdf'],
    ['report.pdf', 'Application/PDF; charset=binary', 'pdf'],
    ['report.pdf', 'application/octet-stream', 'pdf'],
    ['report.pdf', 'text/xsl', 'unsupported'],
    ['report.pdf', 'text/xml', 'unsupported'],
    ['report.pdf', 'text/html', 'unsupported'],
    ['report.pdf', 'application/xslt+xml', 'unsupported'],
    ['report.pdf', 'application/x-unknown', 'unsupported'],
    ['report.pdf', 'text/plain', 'text'],
    ['style.xsl', 'text/xsl', 'unsupported'],
    ['photo.png', 'image/png', 'image'],
    ['notes.txt', 'text/plain', 'text'],
    ['notes.md', 'text/markdown', 'markdown'],
  ])('shows %s stored as %s as %s', (filename, mimeType, kind) => {
    expect(resolveFilePreviewKind(record(filename, mimeType))).toBe(kind);
  });
});

describe('FilePreview', () => {
  const createObjectURL = vi.fn((_blob: Blob) => 'blob:preview');
  const answer = (body: BodyInit, type: string) =>
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () => new Response(body, { headers: { 'Content-Type': type } }),
      ),
    );

  beforeEach(() => {
    createObjectURL.mockClear();
    vi.stubGlobal(
      'URL',
      Object.assign(class extends URL {}, {
        createObjectURL,
        revokeObjectURL: vi.fn(),
      }),
    );
  });
  afterEach(() => vi.unstubAllGlobals());

  it.each(['application/pdf', 'application/octet-stream', 'text/xsl'])(
    'frames a PDF as application/pdf when it is served as %s',
    async (served) => {
      answer(
        readFileSync(
          path.resolve(import.meta.dirname, '../fixtures/sample.pdf'),
        ),
        served,
      );
      render(<FilePreview file={record('report.pdf', 'application/pdf')} />);
      expect(await screen.findByTitle('report.pdf')).toHaveAttribute(
        'src',
        'blob:preview',
      );
      expect(createObjectURL.mock.calls[0]![0].type).toBe('application/pdf');
    },
  );

  it.each(['application/pdf', 'application/octet-stream', 'text/xsl'])(
    'never frames markup named .pdf and served as %s',
    async (served) => {
      answer(MARKUP, served);
      const { container } = render(
        <FilePreview file={record('report.pdf', 'application/pdf')} />,
      );
      expect(await screen.findByRole('alert')).toBeInTheDocument();
      expect(container.querySelector('iframe')).toBeNull();
      expect(createObjectURL).not.toHaveBeenCalled();
    },
  );

  it('shows markup stored as plain text as its source', async () => {
    answer(MARKUP, 'text/plain');
    const { container } = render(
      <FilePreview file={record('report.pdf', 'text/plain')} />,
    );
    await waitFor(() =>
      expect(container.querySelector('pre')).toHaveTextContent(MARKUP),
    );
    expect(container.querySelector('iframe, script')).toBeNull();
  });
});
