import type { ReactElement, ReactNode } from 'react';

/** A link to an integration's own pages, opened in a new tab. */
function externalLink(href: string, children: string): ReactElement {
  return (
    <a
      className='text-primary underline-offset-4 hover:underline'
      href={href}
      target='_blank'
      rel='noreferrer'
    >
      {children}
    </a>
  );
}

/**
 * A setup step's words with the place they name turned into a link to it, such as `Create a bot in the [Azure portal].`,
 * so the place is named once. A translation may write the place in lower case inside its sentence; one that does not
 * name it at all gets the link after its words.
 */
export function linkWithin(
  text: string,
  words: string,
  href: string,
): ReactNode {
  const at = words
    ? text.toLocaleLowerCase().indexOf(words.toLocaleLowerCase())
    : -1;
  if (at < 0)
    return (
      <>
        {text} {externalLink(href, words)}
      </>
    );
  return (
    <>
      {text.slice(0, at)}
      {externalLink(href, text.slice(at, at + words.length))}
      {text.slice(at + words.length)}
    </>
  );
}
