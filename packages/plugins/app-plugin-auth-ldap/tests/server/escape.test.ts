import { describe, expect, it } from 'vitest';

import {
  escapeDnValue,
  escapeFilterValue,
  normalizeDn,
  renderDn,
  renderFilter,
} from '../../server/index.js';
import {
  firstRdnValue,
  unknownPlaceholders,
} from '../../server/directory/escape.js';

describe('filter escaping (RFC 4515)', () => {
  it.each([
    ['alice', 'alice'],
    ['*', '\\2a'],
    ['admin)(|(objectClass=*)', 'admin\\29\\28|\\28objectClass=\\2a\\29'],
    ['a\\b', 'a\\5cb'],
    ['nul\0byte', 'nul\\00byte'],
    ['山田', '山田'],
    ['o’brien', 'o’brien'],
  ])('escapes %j as %j', (value, escaped) => {
    expect(escapeFilterValue(value)).toBe(escaped);
  });

  it('fills a filter template with escaped values, so an injection stays one assertion value', () => {
    expect(
      renderFilter('(&(objectClass=user)(sAMAccountName={{username}}))', {
        username: '*)(objectClass=*',
      }),
    ).toBe(
      '(&(objectClass=user)(sAMAccountName=\\2a\\29\\28objectClass=\\2a))',
    );
    expect(renderFilter('(uid={{ username }})', { username: 'a' })).toBe(
      '(uid=a)',
    );
  });

  it('refuses a placeholder without a value instead of widening the filter', () => {
    expect(() => renderFilter('(member={{dn}})', { username: 'a' })).toThrow(
      '{{dn}}',
    );
  });

  it('names the placeholders a template kind does not offer', () => {
    expect(unknownPlaceholders('(uid={{username}})', 'userFilter')).toEqual([]);
    expect(
      unknownPlaceholders('(&(uid={{username}})(o={{tenant}}))', 'userFilter'),
    ).toEqual(['tenant']);
    expect(unknownPlaceholders('(member={{dn}})', 'groupFilter')).toEqual([]);
  });
});

describe('DN escaping (RFC 4514)', () => {
  it.each([
    ['alice', 'alice'],
    ['Smith, John', 'Smith\\, John'],
    ['a+b=c', 'a\\+b\\=c'],
    ['"quoted"', '\\"quoted\\"'],
    ['<tag>;', '\\<tag\\>\\;'],
    ['back\\slash', 'back\\\\slash'],
    [' leading', '\\ leading'],
    ['trailing ', 'trailing\\ '],
    ['#hash', '\\#hash'],
    ['mid#hash', 'mid#hash'],
    ['nul\0', 'nul\\00'],
  ])('escapes %j as %j', (value, escaped) => {
    expect(escapeDnValue(value)).toBe(escaped);
  });

  it('fills a DN template so a typed name cannot add RDNs', () => {
    expect(
      renderDn('uid={{username}},ou=people,dc=example,dc=org', {
        username: 'eve,ou=admins',
      }),
    ).toBe('uid=eve\\,ou\\=admins,ou=people,dc=example,dc=org');
  });
});

describe('DN comparison', () => {
  it('compares spellings of the same DN equal', () => {
    expect(normalizeDn(' CN=Sales , OU=Groups,DC=Example,DC=com ')).toBe(
      normalizeDn('cn=sales,ou=groups,dc=example,dc=com'),
    );
  });

  it.each([
    ['CN=Sales,OU=Groups,DC=example,DC=com', 'Sales'],
    ['CN=Smith\\, John,OU=Staff,DC=example,DC=com', 'Smith, John'],
    ['cn=Plant\\20A,dc=example', 'Plant A'],
    ['CN=a+UID=b,DC=example', 'a'],
  ])('reads the first RDN value of %j', (dn, value) => {
    expect(firstRdnValue(dn)).toBe(value);
  });
});
