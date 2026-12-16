import { describe, expect, it } from 'vitest';

import type { AgentView } from '../../shared/agents.js';
import { unusableReasonText } from '../../client/pages/agents/unusable-reason.js';
import enUS from '../../client/locales/en-US.js';
import zhCN from '../../client/locales/zh-CN.js';

const chat = (overrides: Partial<AgentView>): AgentView =>
  ({
    id: 'chat-1',
    source: 'service',
    status: 'enabled',
    chat: {
      modelService: 'acme',
      model: 'fast',
      effort: null,
      webSearch: true,
    },
    serviceTitle: 'Acme AI',
    serviceProblem: null,
    unusable: null,
    ...overrides,
  }) as AgentView;
const coding = (unusable: AgentView['unusable']): AgentView =>
  ({
    id: 'runner-1',
    source: 'runner',
    status: 'enabled',
    chat: null,
    unusable,
  }) as AgentView;

describe('unusableReasonText', () => {
  it('names each reason a Chat Agent cannot answer, in short and with where to fix it', () => {
    expect(
      unusableReasonText(chat({ unusable: 'modelUnavailable' }), 'Acme AI'),
    ).toEqual({
      short: {
        key: 'agents.source.modelUnavailable',
        values: { service: 'Acme AI' },
      },
      hint: {
        key: 'agents.unusable.modelUnavailable',
        values: { service: 'Acme AI', model: 'fast' },
      },
    });
    expect(
      unusableReasonText(
        chat({ unusable: 'serviceUnavailable', serviceProblem: 'off' }),
        'Acme AI',
      ),
    ).toEqual({
      short: {
        key: 'agents.source.serviceOff',
        values: { service: 'Acme AI' },
      },
      hint: {
        key: 'agents.unusable.serviceOff',
        values: { service: 'Acme AI' },
      },
    });
    expect(
      unusableReasonText(
        chat({ unusable: 'serviceUnavailable', serviceProblem: 'noKey' }),
        'Acme AI',
      ),
    ).toEqual({
      short: {
        key: 'agents.source.serviceNoKey',
        values: { service: 'Acme AI' },
      },
      hint: {
        key: 'agents.unusable.serviceNoKey',
        values: { service: 'Acme AI' },
      },
    });
    const gone = {
      short: { key: 'agents.source.gone', values: {} },
      hint: { key: 'agents.unusable.serviceGone', values: {} },
    };
    expect(
      unusableReasonText(
        chat({
          unusable: 'serviceUnavailable',
          serviceProblem: 'gone',
          serviceTitle: null,
        }),
        'acme',
      ),
    ).toEqual(gone);
    // An older server that only says the service is unavailable.
    expect(
      unusableReasonText(
        chat({ unusable: 'serviceUnavailable', serviceProblem: undefined }),
        'Acme AI',
      ),
    ).toEqual({
      short: {
        key: 'agents.source.serviceUnavailable',
        values: { service: 'Acme AI' },
      },
      hint: {
        key: 'agents.source.serviceUnavailable',
        values: { service: 'Acme AI' },
      },
    });
    expect(unusableReasonText(chat({}), 'Acme AI')).toBeNull();
  });

  it('says why a Coding Agent cannot answer now, with no short form of its own', () => {
    expect(unusableReasonText(coding('noRunner'), 'Claude Code')).toEqual({
      short: null,
      hint: { key: 'agents.enable.noRunnerNow', values: {} },
    });
    expect(unusableReasonText(coding('othersPersonal'), 'Claude Code')).toEqual(
      {
        short: null,
        hint: { key: 'agents.enable.personalOnly', values: {} },
      },
    );
    expect(unusableReasonText(coding(null), 'Claude Code')).toBeNull();
  });
});

describe('unusable reason wording', () => {
  const keys = [
    'agents.source.gone',
    'agents.source.serviceOff',
    'agents.source.serviceNoKey',
    'agents.source.serviceUnavailable',
    'agents.source.modelUnavailable',
    'agents.unusable.serviceGone',
    'agents.unusable.serviceOff',
    'agents.unusable.serviceNoKey',
    'agents.unusable.modelUnavailable',
    'agents.enable.noRunnerNow',
    'agents.enable.personalOnly',
  ];
  const at = (resource: unknown, key: string) =>
    key
      .split('.')
      .reduce<unknown>(
        (node, part) => (node as Record<string, unknown> | undefined)?.[part],
        resource,
      );
  for (const [locale, resource] of [
    ['en-US', enUS],
    ['zh-CN', zhCN],
  ] as const)
    it(`has every reason in ${locale}`, () => {
      expect(
        keys.filter((key) => typeof at(resource, key) !== 'string'),
      ).toEqual([]);
    });
});
