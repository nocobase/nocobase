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
  anchor.click();
  URL.revokeObjectURL(url);
}
