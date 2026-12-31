/**
 * Escaping for the two places user input reaches an LDAP server: a search filter (RFC 4515) and a distinguished name
 * (RFC 4514). Every value typed on the sign-in page goes through one of them; nothing else builds a filter or a DN from
 * input.
 */

/** Escapes an assertion value for a search filter (RFC 4515 §3): `*`, `(`, `)`, `\` and NUL become `\XX`. */
export function escapeFilterValue(value: string): string {
  return value.replace(
    /[\\*()\0]/gu,
    (character) => `\\${character.charCodeAt(0).toString(16).padStart(2, '0')}`,
  );
}

/**
 * Escapes an attribute value for a distinguished name (RFC 4514 §2.4): `"`, `+`, `,`, `;`, `<`, `>`, `\` and `=`
 * anywhere, a leading space or `#`, a trailing space, and NUL.
 */
export function escapeDnValue(value: string): string {
  const characters = [...value];
  return characters
    .map((character, index) => {
      if (character === '\0') return '\\00';
      if (/["+,;<>\\=]/u.test(character)) return `\\${character}`;
      if (index === 0 && (character === ' ' || character === '#'))
        return `\\${character}`;
      if (index === characters.length - 1 && character === ' ') return '\\ ';
      return character;
    })
    .join('');
}

/** The placeholders a template may use, by template kind. */
export const TEMPLATE_PLACEHOLDERS = {
  userFilter: ['username'],
  userDn: ['username'],
  groupFilter: ['dn', 'username'],
} as const;

export type TemplateKind = keyof typeof TEMPLATE_PLACEHOLDERS;

const PLACEHOLDER = /\{\{\s*([A-Za-z]+)\s*\}\}/gu;

/** The placeholders a template uses that its kind does not offer; empty when the template is valid. */
export function unknownPlaceholders(
  template: string,
  kind: TemplateKind,
): string[] {
  const allowed = new Set<string>(TEMPLATE_PLACEHOLDERS[kind]);
  return [...template.matchAll(PLACEHOLDER)]
    .map((match) => match[1] ?? '')
    .filter((name) => !allowed.has(name));
}

/**
 * Fills a filter template, such as `(sAMAccountName={{username}})`, escaping every value for a filter. A placeholder
 * the values do not hold is an error rather than an empty string, which would widen the filter.
 */
export function renderFilter(
  template: string,
  values: Readonly<Record<string, string>>,
): string {
  return render(template, values, escapeFilterValue);
}

/** Fills a DN template, such as `uid={{username}},ou=people,dc=example,dc=org`, escaping every value for a DN. */
export function renderDn(
  template: string,
  values: Readonly<Record<string, string>>,
): string {
  return render(template, values, escapeDnValue);
}

function render(
  template: string,
  values: Readonly<Record<string, string>>,
  escape: (value: string) => string,
): string {
  return template.replace(PLACEHOLDER, (_match, name: string) => {
    const value = values[name];
    if (value === undefined)
      throw new Error(`The template placeholder {{${name}}} has no value.`);
    return escape(value);
  });
}

/** Whether a template uses at least one of `names` as a placeholder. */
export function usesPlaceholder(
  template: string,
  names: readonly string[],
): boolean {
  return [...template.matchAll(PLACEHOLDER)].some((match) =>
    names.includes(match[1] ?? ''),
  );
}
