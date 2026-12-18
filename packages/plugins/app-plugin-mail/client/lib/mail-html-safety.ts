import { resolveAppUrl } from '@nocobase/app-client';

const HTML_NAMESPACE = 'http://www.w3.org/1999/xhtml';

/**
 * Subtrees no mail sanitizer keeps. `form` goes before any traversal because
 * named controls inside it shadow DOM properties such as `children` and
 * `attributes`; foreign `svg`/`math` content goes because its lowercase tag
 * names and parsing rules escape HTML allow-lists.
 */
const DANGEROUS_SUBTREES =
  'form, svg, math, script, noscript, template, iframe, frame, frameset, object, embed, applet, base, meta, link, input, button, select, textarea, option, optgroup, datalist, output, keygen, portal, xmp, plaintext, noembed, noframes';

// Read DOM state through the prototypes so markup can never shadow it. They
// are looked up on first use: server code imports this module without a DOM.
const elementQuerySelectorAll = method<Element, [string], NodeListOf<Element>>(
  () => Element.prototype,
  'querySelectorAll',
);
const documentQuerySelectorAll = method<
  Document,
  [string],
  NodeListOf<Element>
>(() => Document.prototype, 'querySelectorAll');
const elementRemove = method<Element, [], void>(
  () => Element.prototype,
  'remove',
);
const elementReplaceWith = method<Element, Node[], void>(
  () => Element.prototype,
  'replaceWith',
);
const elementGetAttributeNames = method<Element, [], string[]>(
  () => Element.prototype,
  'getAttributeNames',
);
const elementRemoveAttribute = method<Element, [string], void>(
  () => Element.prototype,
  'removeAttribute',
);
const firstElementChild = getter<Element, Element | null>(
  () => Element.prototype,
  'firstElementChild',
);
const nextElementSibling = getter<Element, Element | null>(
  () => Element.prototype,
  'nextElementSibling',
);
const childNodes = getter<Node, NodeListOf<ChildNode>>(
  () => Node.prototype,
  'childNodes',
);
const localName = getter<Element, string>(() => Element.prototype, 'localName');
const namespaceURI = getter<Element, string | null>(
  () => Element.prototype,
  'namespaceURI',
);

/**
 * Parses HTML into a document without a browsing context: nothing it contains
 * loads, runs or reaches the App's DOM. Dangerous subtrees and `name`
 * attributes, which would shadow document properties, are already gone.
 */
export function parseInertHtml(html: string): Document {
  const document = new DOMParser().parseFromString(html, 'text/html');
  for (const element of documentQuerySelectorAll(
    document,
    DANGEROUS_SUBTREES,
  )) {
    elementRemove(element);
  }
  for (const element of documentQuerySelectorAll(document, '[name]')) {
    elementRemoveAttribute(element, 'name');
  }
  return document;
}

/** Removes every dangerous subtree below an element of a live editor or document. */
export function removeDangerousSubtrees(root: Element): void {
  for (const element of elementQuerySelectorAll(root, DANGEROUS_SUBTREES)) {
    elementRemove(element);
  }
}

/** A snapshot of an element's child elements, taken before any is changed. */
export function elementChildren(element: Element): Element[] {
  const children: Element[] = [];
  for (
    let child = firstElementChild(element);
    child;
    child = nextElementSibling(child)
  ) {
    children.push(child);
  }
  return children;
}

/** The upper-case HTML tag name, or undefined for SVG, MathML and other foreign content. */
export function htmlTagName(element: Element): string | undefined {
  return namespaceURI(element) === HTML_NAMESPACE
    ? localName(element).toUpperCase()
    : undefined;
}

export function attributeNames(element: Element): string[] {
  return elementGetAttributeNames(element);
}

export function removeAttribute(element: Element, name: string): void {
  elementRemoveAttribute(element, name);
}

export function removeElement(element: Element): void {
  elementRemove(element);
}

/** Replaces an element with its children. */
export function unwrapElement(element: Element): void {
  elementReplaceWith(element, ...childNodes(element));
}

/**
 * Whether mail markup may load an image from this URL: an http(s) address on
 * another host, an embedded image, or, where allowed, a `cid:` reference that
 * the caller resolves against the message's own attachments afterwards. An
 * address on the App's host is refused whatever its path, scheme or port,
 * because the browser would send the user's cookies with the request; the
 * authenticated attachment URLs the App generates itself are added only after
 * sanitizing, by the code that matched their CID.
 */
export function isSafeMailImageSource(
  value: string,
  allowContentId = false,
): boolean {
  const source = value.trim();
  if (/^data:image\/(?:gif|jpe?g|png|webp);base64,/iu.test(source)) {
    return true;
  }
  if (allowContentId && /^cid:/iu.test(source)) return true;
  if (!/^https?:\/\//iu.test(source)) return false;
  let host: string;
  try {
    host = new URL(source).hostname;
  } catch {
    return false;
  }
  return !appHostnames().has(host);
}

/** The host names the App is served from, as the browser sends cookies to them. */
function appHostnames(): ReadonlySet<string> {
  const hosts = new Set<string>();
  const location = globalThis.location as Location | undefined;
  if (!location?.href) return hosts;
  hosts.add(location.hostname);
  try {
    hosts.add(new URL(resolveAppUrl('/'), location.href).hostname);
  } catch {
    // The page's own host is still refused.
  }
  return hosts;
}

/**
 * Neutralizes CSS that could reach the App's origin or load executable
 * resources: `@import`, URLs that are not safe image sources, and functions
 * that take a URL as a string. Escapes are decoded first, so `u\72l(` cannot
 * hide a URL from the checks; the decoded text is what is returned, with `<`
 * escaped again so it is safe as the text of a `style` element.
 */
export function sanitizeMailCss(css: string): string {
  return (
    decodeCssEscapes(css)
      .replace(/\/\*[\s\S]*?(?:\*\/|$)/gu, '')
      .replace(/@(?:import|namespace)\b[^;{}]*;?/giu, '')
      .replace(
        /\b(?:-webkit-|-moz-)?(?:image-set|image|cross-fade|element|src|expression)\s*\(/giu,
        'blocked(',
      )
      .replace(/-moz-binding|\bbehavior\s*:/giu, 'blocked:')
      .replace(
        /\burl\(\s*(?:"([^"\n]*)"|'([^'\n]*)'|([^)'"\s]*))\s*\)|\burl\(/giu,
        (match, double?: string, single?: string, bare?: string) => {
          const source = double ?? single ?? bare;
          return source !== undefined && isSafeMailImageSource(source)
            ? match
            : 'blocked(';
        },
      )
      // A decoded `<` would let `</style>` end the element when the document is
      // serialized and parsed again; as a CSS escape it means the same to CSS.
      .replaceAll('<', '\\3c ')
  );
}

function decodeCssEscapes(css: string): string {
  return css.replace(
    /\\(?:([\da-f]{1,6})[\t\n\f\r ]?|([^\n\f\r\da-f]))/giu,
    (_, hex?: string, character?: string) => {
      if (character !== undefined) return character;
      const code = Number.parseInt(hex ?? '', 16);
      return code > 0 && code <= 0x10ffff && (code < 0xd800 || code > 0xdfff)
        ? String.fromCodePoint(code)
        : '�';
    },
  );
}

function getter<T, V>(prototype: () => object, name: string): (target: T) => V {
  let read: unknown;
  return (target) => {
    read ??= Reflect.get(
      Object.getOwnPropertyDescriptor(prototype(), name) ?? {},
      'get',
    );
    if (typeof read !== 'function') {
      throw new Error(`Missing DOM accessor ${name}`);
    }
    return Reflect.apply(read, target, []) as V;
  };
}

function method<T, A extends unknown[], R>(
  prototype: () => object,
  name: string,
): (target: T, ...args: A) => R {
  let call: unknown;
  return (target, ...args) => {
    call ??= Object.getOwnPropertyDescriptor(prototype(), name)?.value;
    if (typeof call !== 'function') {
      throw new Error(`Missing DOM method ${name}`);
    }
    return Reflect.apply(call, target, args) as R;
  };
}
