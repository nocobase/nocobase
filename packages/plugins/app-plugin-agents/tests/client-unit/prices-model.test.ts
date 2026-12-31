/**
 * Agent management › Usage › Prices without React: what is priced, and the price table changed one row at a time, each price
 * keyed by its source and model.
 */
import type {
  ModelPrice,
  OnlinePricedModel,
  PricesAnswer,
} from '../../shared/reports.js';
import { describe, expect, it } from 'vitest';

import {
  amountProblem,
  currencyOptions,
  onlineKey,
  exactPrice,
  parseAmount,
  pricedServices,
  toolKey,
  withoutPrice,
  withPrice,
  withSubscription,
} from '../../client/pages/usage/prices/model.js';

const values = (inputPerM: number, outputPerM: number) => ({
  inputPerM,
  outputPerM,
  cacheReadPerM: inputPerM,
  cacheWritePerM: inputPerM,
  currency: 'USD',
  note: null,
});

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

describe('the prices model', () => {
  it('groups the priceable models by service, enabled ones as the server orders them', () => {
    const model = (
      modelService: string,
      serviceStatus: OnlinePricedModel['serviceStatus'],
      name: string,
      kind: OnlinePricedModel['kind'] = 'chat',
    ): OnlinePricedModel => ({
      modelService,
      serviceTitle: serviceStatus === 'deleted' ? null : modelService,
      serviceStatus,
      model: name,
      kind,
    });
    expect(
      pricedServices([
        model('a', 'enabled', 'chat-1'),
        model('a', 'enabled', 'embed-1', 'embedding'),
        model('gone', 'deleted', 'rerank-1', 'rerank'),
      ]).map((service) => [
        service.name,
        service.status,
        service.models.map((item) => item.model),
      ]),
    ).toEqual([
      ['a', 'enabled', ['chat-1', 'embed-1']],
      ['gone', 'deleted', ['rerank-1']],
    ]);
  });

  it('reads an amount: required, a number from 0 to a million', () => {
    expect(parseAmount(' 0.5 ')).toBe(0.5);
    expect(parseAmount('0')).toBe(0);
    for (const text of ['', '-1', 'x', 'Infinity', '1e309', '1000001'])
      expect(parseAmount(text)).toBeNull();
    expect(amountProblem('')).toBe('required');
    expect(amountProblem('-1')).toBe('invalid');
    expect(amountProblem('1e-7')).toBeNull();
  });

  it('offers the price’s own currency first when it is not a common one', () => {
    expect(currencyOptions('usd')[0]).toBe('USD');
    expect(currencyOptions('CHF')[0]).toBe('CHF');
    expect(currencyOptions('CHF')).toContain('USD');
  });

  it('sets one price of a source against the revision read, keeping the rest of the table', () => {
    const answer: PricesAnswer = {
      items: [
        price({}),
        price({ id: 'p2', modelService: 'azure', inputPerM: 5 }),
        price({ id: 'p3', tool: 'codex', modelService: null, model: 'gpt-5*' }),
      ],
      subscriptions: ['claude'],
      seen: [],
      online: [],
      revision: 'r1',
    };
    expect(exactPrice(answer.items, onlineKey('azure', 'GPT-X'))?.id).toBe(
      'p2',
    );
    expect(exactPrice(answer.items, onlineKey('other', 'gpt-x'))).toBeNull();

    const changed = withPrice(answer, onlineKey('team', 'gpt-x'), {
      ...values(1, 2),
      currency: 'EUR',
      note: 'Contract',
    });
    expect(changed.revision).toBe('r1');
    expect(changed.subscriptions).toEqual(['claude']);
    expect(changed.prices).toHaveLength(3);
    expect(changed.prices[0]).toEqual({
      tool: 'online',
      modelService: 'team',
      model: 'gpt-x',
      inputPerM: 1,
      outputPerM: 2,
      cacheReadPerM: 1,
      cacheWritePerM: 1,
      currency: 'EUR',
      note: 'Contract',
    });
    expect(changed.prices[1]).toMatchObject({
      modelService: 'azure',
      inputPerM: 5,
      note: 'list price',
    });

    const added = withPrice(
      answer,
      toolKey('codex', ' gpt-5-codex '),
      values(1.25, 10),
    );
    expect(added.prices.at(-1)).toEqual({
      tool: 'codex',
      modelService: null,
      model: 'gpt-5-codex',
      ...values(1.25, 10),
    });

    const removed = withoutPrice(answer, toolKey('codex', 'gpt-5*'));
    expect(removed.prices.map((item) => item.modelService)).toEqual([
      'team',
      'azure',
    ]);
    expect(removed.revision).toBe('r1');
    expect(withSubscription(answer, 'codex', true)).toMatchObject({
      subscriptions: ['claude', 'codex'],
      revision: 'r1',
    });
    expect(withSubscription(answer, 'claude', false).subscriptions).toEqual([]);
  });
});
