/**
 * Agent management › Usage › Prices without React: what is priced, and the draft of the price table saved at once, each
 * price keyed by its source and model.
 */
import type { ModelPrice, PricesAnswer } from '../../shared/reports.js';
import type { ModelServiceView } from '../../shared/models.js';
import { describe, expect, it } from 'vitest';

import {
  changeCount,
  draftInput,
  draftInvalid,
  emptyDraft,
  exactPrice,
  keyId,
  onlineKey,
  onlinePairs,
  parseAmount,
  textsOf,
  toolKey,
  type PricesDraft,
} from '../../client/pages/usage/prices/model.js';

function service(
  name: string,
  provider: ModelServiceView['provider'],
): ModelServiceView {
  return {
    name,
    title: name,
    provider,
    baseUrl: null,
    apiKeySet: true,
    enabled: true,
    models: [{ value: 'gpt-x', label: 'gpt-x' }],
  };
}

function price(overrides: Partial<ModelPrice>): ModelPrice {
  return {
    id: 'p1',
    tool: 'online',
    modelService: 'team',
    model: 'gpt-x',
    inputPerM: 3,
    outputPerM: 15,
    cacheReadPerM: 0.3,
    cacheWritePerM: 0,
    currency: 'USD',
    note: 'list price',
    updatedAt: '2026-10-01T00:00:00.000Z',
    ...overrides,
  };
}

describe('the models page model', () => {
  it('prices each enabled service’s models, by service and model', () => {
    expect(
      onlinePairs([
        service('a', 'openai-compatible'),
        { ...service('c', 'deepseek'), models: [] },
        service('d', 'openai-compatible'),
      ]).map(({ service: item, models }) => [item.name, models]),
    ).toEqual([
      ['a', ['gpt-x']],
      ['d', ['gpt-x']],
    ]);
  });

  it('reads an amount', () => {
    expect(parseAmount('')).toBe(0);
    expect(parseAmount(' 0.5 ')).toBe(0.5);
    expect(parseAmount('-1')).toBeNull();
    expect(parseAmount('x')).toBeNull();
  });

  it('sets one price of a source, keeping the rest of the row and the table', () => {
    const answer: PricesAnswer = {
      items: [
        price({}),
        price({ id: 'p2', modelService: 'azure', inputPerM: 5 }),
        price({ id: 'p3', tool: 'codex', modelService: null, model: 'gpt-5*' }),
      ],
      subscriptions: ['claude'],
      seen: [],
    };
    expect(exactPrice(answer.items, onlineKey('azure', 'GPT-X'))?.id).toBe(
      'p2',
    );
    expect(exactPrice(answer.items, onlineKey('other', 'gpt-x'))).toBeNull();

    const draft = emptyDraft(answer);
    expect(changeCount(answer, draft)).toBe(0);
    expect(draftInput(answer, draft).prices).toHaveLength(3);
    expect(textsOf(answer.items[0]!)).toEqual({
      input: '3',
      cacheRead: '0.3',
      output: '15',
    });

    const team = onlineKey('team', 'gpt-x');
    const added = toolKey('codex', 'gpt-5-codex');
    const pattern = toolKey('codex', 'gpt-5*');
    const edited: PricesDraft = {
      ...draft,
      edits: new Map([
        [
          keyId(team),
          { key: team, texts: { input: '1', cacheRead: '0.3', output: '2' } },
        ],
        [
          keyId(added),
          { key: added, texts: { input: '1.25', cacheRead: '', output: '10' } },
        ],
      ]),
      removed: new Map([[keyId(pattern), pattern]]),
      subscriptions: ['claude', 'codex'],
    };
    expect(changeCount(answer, edited)).toBe(4);
    expect(draftInvalid(edited)).toBe(false);
    const saved = draftInput(answer, edited);
    expect(saved.subscriptions).toEqual(['claude', 'codex']);
    expect(saved.prices).toEqual([
      {
        tool: 'online',
        modelService: 'team',
        model: 'gpt-x',
        inputPerM: 1,
        outputPerM: 2,
        cacheReadPerM: 0.3,
        cacheWritePerM: 0,
        currency: 'USD',
        note: 'list price',
      },
      expect.objectContaining({ modelService: 'azure', inputPerM: 5 }),
      {
        tool: 'codex',
        modelService: null,
        model: 'gpt-5-codex',
        inputPerM: 1.25,
        cacheReadPerM: 0,
        outputPerM: 10,
        currency: 'USD',
      },
    ]);
  });

  it('removes a row emptied of every amount, refuses a bad amount and moves every price to a new currency', () => {
    const answer: PricesAnswer = {
      items: [price({}), price({ id: 'p2', modelService: 'azure' })],
      subscriptions: [],
      seen: [],
    };
    const team = onlineKey('team', 'gpt-x');
    const emptied: PricesDraft = {
      ...emptyDraft(answer),
      edits: new Map([
        [
          keyId(team),
          { key: team, texts: { input: '', cacheRead: '', output: '' } },
        ],
      ]),
    };
    expect(
      draftInput(answer, emptied).prices.map((item) => item.modelService),
    ).toEqual(['azure']);
    const bad: PricesDraft = {
      ...emptyDraft(answer),
      edits: new Map([
        [
          keyId(team),
          { key: team, texts: { input: '-1', cacheRead: '', output: '' } },
        ],
      ]),
    };
    expect(draftInvalid(bad)).toBe(true);
    const yuan: PricesDraft = { ...emptyDraft(answer), currency: 'CNY' };
    expect(changeCount(answer, yuan)).toBe(1);
    expect(
      draftInput(answer, yuan).prices.map((item) => item.currency),
    ).toEqual(['CNY', 'CNY']);
  });
});
