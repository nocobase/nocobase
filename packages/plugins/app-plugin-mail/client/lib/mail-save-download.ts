/** Saves a downloaded stream as a file in the browser, under the given name. */
export async function saveMailDownload(
  stream: ReadableStream<Uint8Array>,
  contentType: string,
  fileName: string,
): Promise<void> {
  const blob = await new Response(stream, {
    headers: { 'content-type': contentType },
  }).blob();
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  // Safari starts the download only from an anchor in the document, and reads the URL after `click()` returns.
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
