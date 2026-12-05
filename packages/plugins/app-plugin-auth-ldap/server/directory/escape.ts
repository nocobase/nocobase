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

/**
 * A DN in one spelling, so that two spellings of the same group compare equal: attribute types and values lower-cased,
 * spaces around `,` `=` and `+` removed. It is a comparison key, not a DN to send back to a server.
 */
export function normalizeDn(dn: string): string {
  return dn
    .trim()
    .replace(/\s*([,=+])\s*/gu, '$1')
    .toLowerCase();
}

/** The value of a DN's first RDN, such as `Sales` for `CN=Sales,OU=Groups,DC=example,DC=com`, unescaped. */
export function firstRdnValue(dn: string): string {
  let value = '';
  let started = false;
  for (let index = 0; index < dn.length; index += 1) {
    const character = dn[index];
    if (character === '\\' && index + 1 < dn.length) {
      const next = dn.slice(index + 1, index + 3);
      if (/^[0-9a-f]{2}$/iu.test(next)) {
        value += String.fromCharCode(Number.parseInt(next, 16));
        index += 2;
      } else {
        value += dn[index + 1];
        index += 1;
      }
      continue;
    }
    if (!started) {
      if (character === '=') started = true;
      continue;
    }
    if (character === ',' || character === '+') break;
    value += character;
  }
  return value.trim();
}
