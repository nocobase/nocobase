import { useCallback, type RefCallback } from 'react';

/** The tokens the pictures draw in, each read in both schemes. */
const TOKENS = ['primary', 'primary-foreground'] as const;

/** A declaration of a custom property, which is what a theme's rules consist of. */
const DECLARES_VARIABLE = /[{;]\s*--[\w-]+\s*:/u;

/**
 * A ref for the element around the pictures that sets the theme's brand colors in both schemes on it, as
 * `--preview-light-primary`, `--preview-dark-primary` and their `-foreground`s. The page's own `--primary` holds only
 * the scheme the page is in. A color that cannot be read is left unset, so what uses it names the page's own token as
 * its fallback.
 */
export function useThemeColors(
  theme: string | undefined,
): RefCallback<HTMLElement> {
  return useCallback(
    (element) => {
      if (element) setThemeColors(element, theme);
    },
    [theme],
  );
}

/**
 * Applies the page's theme rules to an empty frame's root, once in each scheme, and reads the colors there: the
 * browser resolves the cascade as it does for the page, and the page itself never changes scheme.
 */
function setThemeColors(element: HTMLElement, theme: string | undefined): void {
  const frame = document.createElement('iframe');
  frame.setAttribute('aria-hidden', 'true');
  frame.tabIndex = -1;
  frame.style.cssText =
    'position:absolute;width:0;height:0;border:0;visibility:hidden';
  document.body.append(frame);
  try {
    const page = frame.contentDocument;
    const view = frame.contentWindow;
    if (!page || !view) return;
    const root = page.importNode(document.documentElement, false);
    if (theme) root.dataset.theme = theme;
    const sheet = page.createElement('style');
    root.append(sheet);
    page.replaceChild(root, page.documentElement);
    for (const rule of themeRules())
      sheet.sheet?.insertRule(rule, sheet.sheet.cssRules.length);

    for (const scheme of ['light', 'dark'] as const) {
      root.classList.toggle('dark', scheme === 'dark');
      root.classList.toggle('light', scheme === 'light');
      const style = view.getComputedStyle(root);
      for (const token of TOKENS)
        element.style.setProperty(
          `--preview-${scheme}-${token}`,
          style.getPropertyValue(`--${token}`).trim(),
        );
    }
  } finally {
    frame.remove();
  }
}

/** The page's rules that declare custom properties, in order. A style sheet of another origin cannot be read. */
function themeRules(): string[] {
  return [...document.styleSheets].flatMap((sheet) => {
    try {
      return [...sheet.cssRules]
        .map((rule) => rule.cssText)
        .filter((rule) => DECLARES_VARIABLE.test(rule));
    } catch {
      return [];
    }
  });
}
