/** Import a server-compiled ESM artifact through the browser's module loader and content security policy. */
export function loadRuntimeModule<T extends object>(url: string): Promise<T> {
  return import(/* @vite-ignore */ httpUrl(url)) as Promise<T>;
}
function httpUrl(url: string): string {
  const target = new URL(url, document.baseURI);
  if (target.protocol !== 'http:' && target.protocol !== 'https:')
    throw new TypeError('Expected an HTTP module URL.');
  return target.href;
}
const preloaded = new Set<string>();
/** Warm an authorized module without evaluating it (for example when focusing a link). */
export function preloadRuntimeModule(url: string): void {
  const href = httpUrl(url);
  if (preloaded.has(href)) return;
  const link = document.createElement('link');
  link.rel = 'modulepreload';
  link.href = href;
  link.crossOrigin = 'anonymous';
  preloaded.add(href);
  link.addEventListener(
    'error',
    () => {
      preloaded.delete(href);
      link.remove();
    },
    { once: true },
  );
  document.head.append(link);
}

interface StyleEntry {
  link: HTMLLinkElement;
  users: number;
  ready: Promise<void>;
}
const styles = new Map<string, StyleEntry>();
/** Share a stylesheet across mounted views and remove it when the last consumer leaves. */
export function acquireRuntimeStylesheet(url: string): {
  ready: Promise<void>;
  release: () => void;
} {
  const href = httpUrl(url);
  let entry = styles.get(href);
  if (!entry) {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    const ready = new Promise<void>((resolve, reject) => {
      link.addEventListener('load', () => resolve(), { once: true });
      link.addEventListener(
        'error',
        () => {
          if (styles.get(href)?.link === link) styles.delete(href);
          link.remove();
          reject(new Error('Runtime stylesheet failed to load.'));
        },
        { once: true },
      );
    });
    entry = { link, users: 0, ready };
    styles.set(href, entry);
    document.head.append(link);
  }
  const current = entry;
  current.users++;
  let released = false;
  return {
    ready: current.ready,
    release() {
      if (released) return;
      released = true;
      if (--current.users === 0) {
        current.link.remove();
        if (styles.get(href) === current) styles.delete(href);
      }
    },
  };
}
