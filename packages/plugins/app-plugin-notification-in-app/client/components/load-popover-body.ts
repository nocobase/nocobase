/** Downloads the header popover's contents. In a module of its own so that a test can fail the download. */
export async function loadPopoverBody(): Promise<
  typeof import('./inbox-popover-body.js').InboxPopoverBody
> {
  return (await import('./inbox-popover-body.js')).InboxPopoverBody;
}
