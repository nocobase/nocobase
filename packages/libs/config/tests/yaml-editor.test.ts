import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';

import { ConfigError } from '../src/index.js';
import {
  applyConfigChanges,
  ConfigEditError,
  configTextRevision,
  isConfigPath,
} from '../src/yaml-editor.js';

const source =
  '# Settings\nlogging:\n  level: info # verbosity\n  format: json\n';

describe('applyConfigChanges', () => {
  it('updates a scalar in place and reports new paths', () => {
    const edited = applyConfigChanges(source, [
      { op: 'set', path: 'logging.level', value: 'warn' },
      { op: 'set', path: 'mailers.0', value: { host: 'mail.local' } },
    ]);
    expect(edited.text).toContain(
      '# Settings\nlogging:\n  level: warn # verbosity\n  format: json',
    );
    expect(parse(edited.text)).toMatchObject({
      mailers: { '0': { host: 'mail.local' } },
    });
    expect(edited.changed).toEqual(['logging.level', 'mailers.0']);
    expect(edited.created).toEqual(['mailers.0']);
    expect(edited.revision).toBe(configTextRevision(edited.text));
  });

  it('keeps the existing comment when replacing a value with a collection', () => {
    const edited = applyConfigChanges(
      'config:\n  locked: [] # Locked paths\n',
      [{ op: 'set', path: 'config.locked', value: ['logging.level'] }],
    );
    expect(edited.text).toContain('# Locked paths');
    expect(parse(edited.text)).toEqual({
      config: { locked: ['logging.level'] },
    });
  });

  it('preserves the exact text for equal values and repeated changes that cancel out', () => {
    const text = 'logging: { level: "info", format: json }\n';
    expect(
      applyConfigChanges(text, [
        { op: 'set', path: 'logging.level', value: 'warn' },
        { op: 'set', path: 'logging.format', value: 'json' },
        { op: 'set', path: 'logging.level', value: 'info' },
      ]),
    ).toMatchObject({
      text,
      changed: [],
      unchanged: ['logging.level', 'logging.format'],
    });
  });

  it('applies repeated assignments in order and keeps null as a value', () => {
    const result = applyConfigChanges(source, [
      { op: 'set', path: 'logging.level', value: 'debug' },
      { op: 'set', path: 'logging.level', value: null },
    ]);
    expect(result.text).toContain('level: null # verbosity');
    expect(result.changed).toEqual(['logging.level']);
  });

  it('removes a leaf, keeps its empty parent and leaves unrelated comments', () => {
    const result = applyConfigChanges(
      '# App\nlogging:\n  # Logging section\n  level: debug\nother: yes # keep\n',
      [{ op: 'unset', path: 'logging.level' }],
    );
    expect(result.text).toContain('# Logging section');
    expect(result.text).toContain('other: yes # keep');
    expect(parse(result.text)).toEqual({ logging: {}, other: 'yes' });
    expect(result.changed).toEqual(['logging.level']);
  });

  it('removes maps only with entry and reports missing paths', () => {
    expect(() =>
      applyConfigChanges(source, [{ op: 'unset', path: 'logging' }]),
    ).toThrow(
      expect.objectContaining({ reason: 'not-a-leaf', path: 'logging' }),
    );
    const result = applyConfigChanges(
      source,
      [
        { op: 'unset', path: 'logging' },
        { op: 'unset', path: 'missing.child' },
      ],
      { entry: true },
    );
    expect(parse(result.text)).toEqual({});
    expect(result.missing).toEqual(['missing.child']);
  });

  it.each(['', 'null', '~'])(
    'sets children under a null intermediate written as %j and keeps its comments',
    (value) => {
      const text =
        source + '# Named senders\nmailers: ' + value + ' # keep mailers\n';
      const edited = applyConfigChanges(text, [
        { op: 'set', path: 'mailers.system.transport', value: 'smtp' },
      ]);
      expect(edited.created).toEqual(['mailers.system.transport']);
      expect(parse(edited.text)).toMatchObject({
        mailers: { system: { transport: 'smtp' } },
      });
      expect(edited.text).toContain(source);
      expect(edited.text).toContain(
        '# Named senders\nmailers:\n  # keep mailers\n  system:',
      );
    },
  );

  it.each(['[x]', '42'])(
    'rejects intermediate %s and the entire batch',
    (value) => {
      const text = `key: ${value}\n${source}`;
      expect(() =>
        applyConfigChanges(text, [
          { op: 'set', path: 'logging.level', value: 'warn' },
          { op: 'set', path: 'key.child', value: 'test' },
        ]),
      ).toThrow(expect.objectContaining({ reason: 'not-a-map' }));
      expect(applyConfigChanges(text, [])).toMatchObject({ text, changed: [] });
    },
  );

  it('still rejects an unset through a null value', () => {
    expect(() =>
      applyConfigChanges('mailers:\n', [
        { op: 'unset', path: 'mailers.system' },
      ]),
    ).toThrow(expect.objectContaining({ reason: 'not-a-map' }));
  });

  it.each(['', '  \n', '# keep\n', '---\n# keep\n'])(
    'starts an empty map in %j',
    (text) => {
      const edited = applyConfigChanges(text, [
        { op: 'set', path: 'key', value: 1 },
      ]);
      expect(parse(edited.text)).toEqual({ key: 1 });
      if (text.includes('# keep')) expect(edited.text).toContain('# keep');
    },
  );

  it.each([
    ['top: [unterminated', 'invalid-yaml'],
    ['- item\n', 'not-a-mapping'],
    ['null\n', 'not-a-mapping'],
  ])('rejects %j without quoting its values', (text, reason) => {
    const edit = () => applyConfigChanges(text, []);
    expect(edit).toThrow(ConfigEditError);
    expect(edit).toThrow(ConfigError);
    expect(edit).toThrow(expect.objectContaining({ reason }));
  });

  it('rejects an invalid path anywhere in a batch', () => {
    expect(() =>
      applyConfigChanges(source, [
        { op: 'set', path: 'logging.level', value: 'warn' },
        { op: 'set', path: 'logging.__proto__.test', value: true },
      ]),
    ).toThrow(expect.objectContaining({ reason: 'invalid-path' }));
  });
});

describe('configuration paths and revisions', () => {
  it('allows one to sixteen segments with letters, digits, underscores and hyphens', () => {
    expect(isConfigPath('A0-_')).toBe(true);
    expect(isConfigPath(Array(16).fill('a').join('.'))).toBe(true);
    for (const invalid of [
      '',
      'a..b',
      '.a',
      'a.',
      'a%b',
      'a\n',
      'a.__proto__',
      'prototype',
      'constructor.x',
      Array(17).fill('a').join('.'),
    ]) {
      expect(isConfigPath(invalid)).toBe(false);
    }
  });

  it('hashes the exact text to the first sixteen lowercase hex digits', () => {
    expect(configTextRevision('')).toBe('e3b0c44298fc1c14');
    expect(configTextRevision('abc')).toBe('ba7816bf8f01cfea');
    expect(configTextRevision('abc\n')).not.toBe(configTextRevision('abc'));
  });
});
