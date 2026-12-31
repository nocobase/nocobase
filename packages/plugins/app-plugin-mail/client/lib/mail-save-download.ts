/** A MIME type such as `application/pdf`, optionally with parameters; anything else is saved as plain bytes. */
const MIME_TYPE =
  /^[a-z0-9!#$&^_.+-]+\/[a-z0-9!#$&^_.+-]+(?:\s*;\s*[a-z0-9!#$&^_.+-]+=(?:[a-z0-9!#$&^_.+-]+|"[^"\\\r\n]*"))*$/iu;

/** Saves a downloaded stream as a file in the browser, under the given name. */
export async function saveMailDownload(
  stream: ReadableStream<Uint8Array>,
  contentType: string,
  fileName: string,
): Promise<void> {
  let data: Blob;
  try {
    data = await new Response(stream).blob();
  } catch (error) {
    // Release the connection behind a download that could not be read to its end.
    await stream.cancel(error).catch(() => undefined);
    throw error;
  }
  const type = MIME_TYPE.test(contentType.trim())
    ? contentType.trim()
    : 'application/octet-stream';
  const url = URL.createObjectURL(new Blob([data], { type }));
  const anchor = document.createElement('a');
  try {
    anchor.href = url;
    anchor.download = fileName;
    // Safari starts the download only from an anchor in the document, and reads the URL after `click()` returns.
    document.body.append(anchor);
    anchor.click();
  } finally {
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
