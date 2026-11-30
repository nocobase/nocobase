/**
 * Agent management › Usage › Prices without React: what is priced, and the draft of edits saved as the whole table, each
 * price keyed by its source and model.
 */
import type { ModelPrice, PricesAnswer } from '../../shared/reports.js';
import type { ModelServiceView } from '../../shared/models.js';
import { describe, expect, it } from 'vitest';

import {
  onlineKey,
  exactPrice,
  onlinePairs,
  parseAmount,
  toolKey,
} from '../../client/pages/usage/prices/model.js';
import {
  EMPTY_DRAFT,
  changeCount,
  draftAmounts,
  draftInput,
  removeRow,
  setAmounts,
  setCurrency,
  setSubscription,
  toolModelPriced,
} from '../../client/pages/usage/prices/price-draft.js';
import {
  connectedTools,
  onlineRows,
  unpricedCount,
} from '../../client/pages/usage/prices/price-rows.js';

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

    // Typing a row puts it in the draft; typing it back takes it out.
    const key = onlineKey('team', 'gpt-x');
    let draft = setAmounts(EMPTY_DRAFT, answer, key, {
      input: '1',
      cacheRead: '',
      output: '2',
    });
    expect(changeCount(draft, answer)).toBe(1);
    expect(
      changeCount(
        setAmounts(draft, answer, key, draftAmounts(EMPTY_DRAFT, answer, key)),
        answer,
      ),
    ).toBe(0);
    draft = setAmounts(draft, answer, toolKey('codex', 'gpt-5-codex'), {
      input: '1.25',
      cacheRead: '',
      output: '10',
    });
    draft = removeRow(draft, toolKey('codex', 'gpt-5*'));
    draft = setSubscription(draft, answer, 'codex', true);
    draft = setCurrency(draft, answer, 'EUR');
    expect(changeCount(draft, answer)).toBe(5);
    const input = draftInput(draft, answer)!;
    expect(input.subscriptions).toEqual(['claude', 'codex']);
    expect(input.prices).toEqual([
      expect.objectContaining({ modelService: 'azure', currency: 'EUR' }),
      {
        tool: 'online',
        modelService: 'team',
        model: 'gpt-x',
        inputPerM: 1,
        outputPerM: 2,
        // An empty cache read price is the input price.
        cacheReadPerM: 1,
        cacheWritePerM: 0,
        currency: 'EUR',
        note: 'list price',
      },
      {
        tool: 'codex',
        modelService: null,
        model: 'gpt-5-codex',
        inputPerM: 1.25,
        outputPerM: 10,
        cacheReadPerM: 1.25,
        cacheWritePerM: 0,
        currency: 'EUR',
        note: null,
      },
    ]);
    expect(
      draftInput(
        setAmounts(EMPTY_DRAFT, answer, key, {
          input: '-1',
          cacheRead: '',
          output: '',
        }),
        answer,
      ),
    ).toBeNull();
  });

  it('keeps saved amounts exact and prices a tool’s model by its own row or a rule', () => {
    const answer: PricesAnswer = {
      items: [
        price({
          inputPerM: 1e-7,
          cacheReadPerM: 1e-7,
          outputPerM: 0.123456789,
        }),
        price({
          id: 'r',
          tool: 'claude',
          modelService: null,
          model: 'claude-*',
        }),
      ],
      subscriptions: [],
      seen: [
        { tool: 'claude', model: 'claude-opus' },
        { tool: 'codex', model: 'gpt-5' },
      ],
    };
    expect(
      draftAmounts(EMPTY_DRAFT, answer, onlineKey('team', 'gpt-x')),
    ).toEqual({
      input: '1e-7',
      cacheRead: '',
      output: '0.123456789',
    });
    expect(toolModelPriced(EMPTY_DRAFT, answer, 'claude', 'claude-opus')).toBe(
      true,
    );
    expect(toolModelPriced(EMPTY_DRAFT, answer, 'codex', 'gpt-5')).toBe(false);
    expect(
      toolModelPriced(
        removeRow(EMPTY_DRAFT, toolKey('claude', 'claude-*')),
        answer,
        'claude',
        'claude-opus',
      ),
    ).toBe(false);
    expect(connectedTools(answer, ['gemini'])).toEqual(
      expect.arrayContaining(['claude', 'codex', 'gemini']),
    );
    const services = [
      { ...service('team', 'openai-compatible') },
      {
        ...service('lab', 'openai-compatible'),
        models: [{ value: 'new', label: 'new' }],
      },
    ];
    expect(onlineRows(services, answer).map((row) => row.key.model)).toEqual([
      'gpt-x',
      'new',
    ]);
    // lab/new has no price and codex runs an unpriced model.
    expect(unpricedCount(answer, services, [])).toBe(2);
  });
});
