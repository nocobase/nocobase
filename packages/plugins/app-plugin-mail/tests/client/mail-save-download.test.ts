import { afterEach, expect, it, vi } from 'vitest';

import { saveMailDownload } from '../../client/lib/mail-save-download.js';

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function bytes(text: string): ReadableStream<Uint8Array> {
  return new ReadableStream({
    start(controller) {
      controller.enqueue(new TextEncoder().encode(text));
      controller.close();
    },
  });
}

it.each([
  ['application/pdf', 'application/pdf'],
  ['text/plain; charset=utf-8', 'text/plain; charset=utf-8'],
  ['text/html\r\nX-Injected: 1', 'application/octet-stream'],
  ['not a type', 'application/octet-stream'],
  ['', 'application/octet-stream'],
])(
  'saves a download declared as %j with the type %j',
  async (declared, saved) => {
    let blob: Blob | undefined;
    vi.spyOn(URL, 'createObjectURL').mockImplementation((value) => {
      blob = value as Blob;
      return 'blob:file';
    });
    vi.spyOn(URL, 'revokeObjectURL').mockReturnValue(undefined);
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockReturnValue(undefined);
    await saveMailDownload(bytes('file'), declared, 'file.bin');
    expect(blob?.type).toBe(saved);
    expect(await blob?.text()).toBe('file');
  },
);

it('creates no file from a download that fails while reading', async () => {
  let reads = 0;
  const stream = new ReadableStream<Uint8Array>({
    pull(controller) {
      reads += 1;
      if (reads === 1) controller.enqueue(new Uint8Array([1]));
      else controller.error(new Error('Connection reset'));
    },
  });
  const create = vi.spyOn(URL, 'createObjectURL');
  await expect(
    saveMailDownload(stream, 'application/pdf', 'file.pdf'),
  ).rejects.toThrow('Connection reset');
  expect(create).not.toHaveBeenCalled();
});

it('releases the file address even when the browser refuses the download', async () => {
  vi.useFakeTimers();
  vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:file');
  const revoke = vi.spyOn(URL, 'revokeObjectURL').mockReturnValue(undefined);
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {
    throw new Error('Downloads blocked');
  });
  await expect(
    saveMailDownload(bytes('file'), 'application/pdf', 'file.pdf'),
  ).rejects.toThrow('Downloads blocked');
  expect(document.querySelector('a[download]')).toBeNull();
  vi.runAllTimers();
  expect(revoke).toHaveBeenCalledWith('blob:file');
});
