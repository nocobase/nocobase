/**
 * Keeps a runtime module's generated styles inside the element it renders in. Tailwind generates a utility for every
 * candidate it finds in the source, comments and strings included, and the stylesheet is loaded into the host page:
 * unscoped, a stray `hidden` in a comment hides every `hidden md:block` element of the application. Each style rule is
 * therefore prefixed with `:where(<scope>) `, which matches only inside the scope element and adds no specificity.
 */
import { Features, transform, type Selector } from 'lightningcss';

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function run(
  css: string,
  options: Omit<Parameters<typeof transform>[0], 'filename' | 'code'>,
): string {
  return decoder.decode(
    transform({
      filename: 'runtime-module.css',
      code: encoder.encode(css),
      ...options,
    }).code,
  );
}

/** The selector components of `:where(<scope>) `: parsed by lightningcss itself from a probe rule. */
function scopePrefix(scope: string): Selector {
  let prefix: Selector | undefined;
  run(`:where(${scope}) .probe {}`, {
    visitor: {
      Rule: {
        style(rule) {
          prefix ??= rule.value.selectors[0]?.slice(0, -1);
          return rule;
        },
      },
    },
  });
  if (!prefix?.length)
    throw new Error(`The style scope "${scope}" is not a selector.`);
  return prefix;
}

export function scopeStyles(css: string, scope: string): string {
  const prefix = scopePrefix(scope);
  // Flatten nesting first: a nested rule is relative to its parent and must not be prefixed again.
  const flat = run(css, { include: Features.Nesting, errorRecovery: true });
  // Only the selectors of rules are visited, not the ones inside `:is()` or `:where()`, nor keyframe selectors. A
  // `Rule` visitor would have to round-trip every declaration, which fails on values such as `var(--x, .25rem)`.
  return run(flat, {
    errorRecovery: true,
    visitor: { Selector: (selector) => [...prefix, ...selector] },
  });
}
