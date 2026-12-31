import { ApiClientError } from '@nocobase/app-client';
import { describe, expect, it } from 'vitest';

import type { KnowledgeDocSummary } from '../shared/knowledge.js';
import { errorText } from '../client/hooks/use-notify.js';
import enUS from '../client/locales/en-US.js';
import { leadingTitleLine, tocOf } from '../client/lib/toc.js';
import { ancestorsOf, childrenOf, forest } from '../client/lib/tree.js';

const doc = (
  id: string,
  parentId: string | null,
  sortOrder = 0,
): KnowledgeDocSummary =>
  ({ id, parentId, sortOrder, title: id }) as KnowledgeDocSummary;

describe('the tree of a space', () => {
  const docs = [
    doc('b', null, 2),
    doc('a', null, 1),
    doc('a1', 'a'),
    doc('a1x', 'a1'),
    doc('lost', 'gone'),
  ];

  it('nests entries under their parents in order, and roots an entry whose parent is missing', () => {
    const roots = forest(docs);
    expect(roots.map((node) => node.doc.id)).toEqual(['lost', 'a', 'b']);
    expect(roots[1]?.children[0]?.children[0]?.doc.id).toBe('a1x');
    expect(childrenOf(docs, 'a').map((item) => item.id)).toEqual(['a1']);
  });

  it('lists what is above an entry, its parent first', () => {
    expect(ancestorsOf(docs, 'a1x')).toEqual(['a1', 'a']);
    expect(ancestorsOf(docs, 'a')).toEqual([]);
  });
});

describe('a leading title', () => {
  it('is the first heading when it is an h1 repeating the title', () => {
    expect(leadingTitleLine('\n# Release flow\n\nText', 'release flow')).toBe(
      2,
    );
    expect(
      leadingTitleLine('Intro\n# Release flow', 'Release flow'),
    ).toBeNull();
    expect(leadingTitleLine('## Release flow', 'Release flow')).toBeNull();
    expect(leadingTitleLine('# Other', 'Release flow')).toBeNull();
  });

  it('is left out of the table of contents', () => {
    const content = '# Guide\n## One\n## Two\n## Three';
    expect(tocOf(content).map((item) => item.text)).toEqual([
      'Guide',
      'One',
      'Two',
      'Three',
    ]);
    expect(tocOf(content, 1).map((item) => item.text)).toEqual([
      'One',
      'Two',
      'Three',
    ]);
  });
});

describe('a failed request in words', () => {
  const t = (key: string, options?: Record<string, unknown>) => {
    const reason = key.replace('errors.', '');
    return (
      (enUS.errors as Record<string, string>)[reason] ??
      String(options?.defaultValue ?? key)
    );
  };
  const refused = (reason: string) =>
    new ApiClientError('Server text', {
      status: 404,
      reason,
      method: 'GET',
      url: '/',
    });

  it('names what is missing, and falls back rather than show the server’s message', () => {
    expect(errorText(t, refused('DOC_NOT_FOUND'), 'Fallback')).toBe(
      enUS.errors.DOC_NOT_FOUND,
    );
    expect(errorText(t, refused('SOMETHING_ELSE'), 'Fallback')).toBe(
      'Fallback',
    );
  });
});
