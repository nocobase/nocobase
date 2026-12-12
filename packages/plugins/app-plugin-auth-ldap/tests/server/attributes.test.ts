import { describe, expect, it } from 'vitest';

import {
  activeDirectoryBindReason,
  allText,
  firstText,
  formatObjectGuid,
  parseUserAccountControl,
  stableIdentifier,
  type RawEntry,
} from '../../server/directory/attributes.js';

describe('Active Directory encodings', () => {
  it('formats objectGUID bytes with the first three groups little-endian', () => {
    // The GUID {f81d4fae-7dec-11d0-a765-00a0c91e6bf6} as Active Directory stores it.
    const bytes = Buffer.from('ae4f1df8ec7dd011a76500a0c91e6bf6', 'hex');
    expect(formatObjectGuid(bytes)).toBe(
      'f81d4fae-7dec-11d0-a765-00a0c91e6bf6',
    );
    expect(() => formatObjectGuid(Buffer.alloc(15))).toThrow('16 bytes');
  });

  it.each([
    ['512', { disabled: false, lockedOut: false, passwordExpired: false }],
    ['514', { disabled: true, lockedOut: false, passwordExpired: false }],
    ['66050', { disabled: true, lockedOut: false, passwordExpired: false }],
    ['528', { disabled: false, lockedOut: true, passwordExpired: false }],
    ['8389120', { disabled: false, lockedOut: false, passwordExpired: true }],
    [undefined, { disabled: false, lockedOut: false, passwordExpired: false }],
    [
      'not a number',
      { disabled: false, lockedOut: false, passwordExpired: false },
    ],
  ])('reads userAccountControl %j', (value, state) => {
    expect(parseUserAccountControl(value)).toEqual(state);
  });

  it.each([
    [
      '80090308: LdapErr: DSID-0C09044E, comment: AcceptSecurityContext error, data 52e, v4563',
      'invalid credentials',
    ],
    ['… data 533, v4563', 'account disabled'],
    ['… data 775, v4563', 'account locked out'],
    ['… data 532, v4563', 'password expired'],
    ['Invalid credentials during a bind operation.', undefined],
  ])('explains the bind diagnostic %j', (message, reason) => {
    expect(activeDirectoryBindReason(message)).toBe(reason);
  });
});

describe('entry attributes', () => {
  const entry: RawEntry = {
    dn: 'CN=Alice,OU=Staff,DC=example,DC=com',
    sAMAccountName: 'alice',
    Mail: ['  Alice@Example.com  '],
    memberOf: ['CN=A,DC=example,DC=com', 'CN=B,DC=example,DC=com', ' '],
    objectGUID: Buffer.from('ae4f1df8ec7dd011a76500a0c91e6bf6', 'hex'),
    entryUUID: 'D2D6A6F2-3F5A-4C7A-9E1B-3B8C5D0E2F11',
  };

  it('finds attributes whatever their case and skips empty values', () => {
    expect(firstText(entry, 'mail')).toBe('Alice@Example.com');
    expect(firstText(entry, 'missing')).toBeUndefined();
    expect(allText(entry, 'MEMBEROF')).toEqual([
      'CN=A,DC=example,DC=com',
      'CN=B,DC=example,DC=com',
    ]);
  });

  it.each([
    ['objectGUID', 'f81d4fae-7dec-11d0-a765-00a0c91e6bf6'],
    ['entryUUID', 'd2d6a6f2-3f5a-4c7a-9e1b-3b8c5d0e2f11'],
    ['dn', 'cn=alice,ou=staff,dc=example,dc=com'],
  ] as const)('reads the stable identifier %s', (attribute, id) => {
    expect(stableIdentifier(entry, attribute)).toBe(id);
  });

  it('refuses identifiers that are not what their kind promises', () => {
    expect(
      stableIdentifier({ ...entry, objectGUID: Buffer.alloc(8) }, 'objectGUID'),
    ).toBeUndefined();
    expect(
      stableIdentifier({ ...entry, entryUUID: 'not-a-uuid' }, 'entryUUID'),
    ).toBeUndefined();
  });
});
