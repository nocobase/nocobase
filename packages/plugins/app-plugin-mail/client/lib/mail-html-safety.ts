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
 * Whether a root-relative URL is one of this plugin's authenticated attachment
 * paths. Mail markup may not point anywhere else on the App's origin, because
 * the browser would send the user's cookies with the request.
 */
export function isMailAttachmentPath(value: string): boolean {
  const prefix = resolveAppUrl('/api/mail/');
  if (!value.startsWith(prefix)) return false;
  const path = value.slice(prefix.length);
  if (/%(?:2e|2f|5c)|\\/iu.test(path)) return false;
  return /^(?:attachments\/[\w~-][\w.~%-]*|(?:management\/)?accounts\/[\w~-][\w.~%-]*\/messages\/[\w~-][\w.~%-]*\/attachments\/[\w~-][\w.~%-]*)$/u.test(
    path,
  );
}

/** Whether mail markup may load an image from this URL. */
export function isSafeMailImageSource(
  value: string,
  allowContentId = false,
): boolean {
  const source = value.trim();
  if (/^https?:\/\//iu.test(source)) return true;
  if (/^data:image\/(?:gif|jpe?g|png|webp);base64,/iu.test(source)) {
    return true;
  }
  if (allowContentId && /^cid:/iu.test(source)) return true;
  return isMailAttachmentPath(source);
}

/**
 * Neutralizes CSS that could reach the App's origin or load executable
 * resources: `@import`, URLs that are not safe image sources, and functions
 * that take a URL as a string. Escapes are decoded first, so `u\72l(` cannot
 * hide a URL from the checks; the decoded text is what is returned.
 */
export function sanitizeMailCss(css: string): string {
  return decodeCssEscapes(css)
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
