import { describe, expect, it } from 'vitest';

import {
  dnKey,
  escapeDnValue,
  escapeFilterValue,
  parseDn,
  renderDn,
  renderFilter,
  sameDn,
} from '../../server/index.js';
import { leadingRdnValue, trimDn } from '../../server/directory/dn.js';
import { unknownPlaceholders } from '../../server/directory/escape.js';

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

describe('DN parsing and comparison (RFC 4514)', () => {
  it.each([
    [
      ' CN=Sales , OU=Groups,DC=Example,DC=com ',
      'cn=sales,ou=groups,dc=example,dc=com',
    ],
    ['CN=Plant\\20A,DC=example', 'cn=Plant A,dc=example'],
    ['CN=Smith\\, John,DC=example', 'CN=Smith\\2C John,DC=example'],
    ['CN=a+UID=b,DC=example', 'uid=B+cn=A,dc=example'],
    // UTF-8 hex escapes and the literal character are the same value.
    ['CN=Caf\\C3\\A9,DC=example', 'CN=Café,DC=example'],
    ['2.5.4.3=Sales,0.9.2342.19200300.100.1.25=example', 'cn=sales,dc=example'],
    // Every separator, with spaces around it, may follow a BER value.
    ['CN=#04024869 ; OU=Users', 'cn=#04024869,ou=Users'],
    ['CN=#04024869 + UID=b,DC=example', 'uid=b+cn=#04024869,dc=example'],
    // `=` needs no escape inside a value.
    ['CN=a=b,DC=example', 'CN=a\\=b,DC=example'],
    // An escaped trailing space is part of the value; unescaped ones around separators are not.
    ['CN=Sales\\ ,DC=example', 'CN=Sales\\20 , DC=example'],
  ])('compares %j and %j as the same DN', (left, right) => {
    expect(sameDn(left, right)).toBe(true);
  });

  it.each([
    // An escaped comma is part of the value, not a separator.
    ['CN=Smith\\, John,DC=example', 'CN=Smith,CN=John,DC=example'],
    ['CN=Sales,OU=Groups,DC=example', 'CN=Sales,OU=Partners,DC=example'],
    ['CN=a+UID=b,DC=example', 'CN=a,UID=b,DC=example'],
    ['CN=Sales,DC=example', 'CN=Sales'],
    // A BER value is never the same as a string value, even one spelling the same characters.
    ['CN=#04024869,DC=example', 'CN=\\#04024869,DC=example'],
    ['CN=Sales\\ ,DC=example', 'CN=Sales,DC=example'],
    // Only the naming attributes with caseIgnoreMatch compare without case; others compare exactly.
    ['employeeNumber=AB12,DC=example', 'employeeNumber=ab12,DC=example'],
    // Values are not normalized: a decomposed accent and a byte-order mark are part of the value.
    ['CN=Cafe\u0301,DC=example', 'CN=Caf\u00e9,DC=example'],
    ['CN=\\EF\\BB\\BFSales,DC=example', 'CN=Sales,DC=example'],
  ])('tells %j and %j apart', (left, right) => {
    expect(sameDn(left, right)).toBe(false);
  });

  it.each([
    'Sales',
    'CN=Sales,',
    '=Sales',
    'CN=a\\',
    'CN=a\\zz',
    'C N=x',
    'CN=a"b',
    // The RFC 2253 quoted form is not accepted rather than decoded differently.
    'CN="Smith, John",DC=example',
    'CN=#0,DC=example',
    // Only a separator may follow a BER value: anything else would be read as one.
    'CN=#0401xOU=Users',
    'CN=#0401 xOU=Users',
    'CN=#0401=OU=Users',
    'CN=#0401\\,OU=Users',
    'CN=\\C3,DC=example',
  ])('refuses %j as a DN', (text) => {
    expect(parseDn(text)).toBeUndefined();
    expect(dnKey(text)).toBeUndefined();
    expect(sameDn(text, text)).toBe(false);
  });

  it('reads attribute types that are names of object properties as themselves', () => {
    expect(parseDn('constructor=a,toString=b')).toEqual([
      [{ type: 'constructor', value: 'a', ber: false }],
      [{ type: 'tostring', value: 'b', ber: false }],
    ]);
  });

  it.each([
    ['  CN=Sales,DC=example  ', 'CN=Sales,DC=example'],
    ['CN=Sales\\ ', 'CN=Sales\\ '],
    ['CN=Sales\\  ', 'CN=Sales\\ '],
    // An escaped backslash does not escape the space after it.
    ['CN=Sales\\\\ ', 'CN=Sales\\\\'],
    ['   ', undefined],
  ])('trims %j to %j, keeping an escaped trailing space', (text, trimmed) => {
    expect(trimDn(text)).toBe(trimmed);
  });

  it.each([
    ['CN=Sales,OU=Groups,DC=example,DC=com', 'Sales'],
    ['CN=Smith\\, John,OU=Staff,DC=example,DC=com', 'Smith, John'],
    ['cn=Plant\\20A,dc=example', 'Plant A'],
    ['CN=a+UID=b,DC=example', undefined],
    ['CN=#04024869,DC=example', undefined],
  ])('reads the leading RDN value of %j', (dn, value) => {
    expect(leadingRdnValue(dn)).toBe(value);
  });
});
