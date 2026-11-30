/** Why an agent cannot chat now and where that is fixed, for the Agent page's summary and an agent's own page. */
import { describe, expect, it } from 'vitest';

import type { AgentView } from '../../shared/agents.js';
import type { ModelServiceView } from '../../shared/models.js';
import type { ApiAgent } from '../../client/pages/agents/api-agent-name.js';
import {
  apiWhy,
  fixOf,
  runnerWhy,
  whyText,
} from '../../client/pages/agents/unusable.js';

const apiAgent = (extra: Partial<ApiAgent> = {}): ApiAgent =>
  ({
    id: 'a1',
    name: 'Analyst',
    status: 'enabled',
    modelService: 'anthropic',
    model: 'claude',
    ...extra,
  }) as ApiAgent;
const service = (extra: Partial<ModelServiceView> = {}): ModelServiceView => ({
  name: 'anthropic',
  title: 'Anthropic',
  provider: 'anthropic',
  baseUrl: null,
  apiKeySet: true,
  enabled: true,
  models: [],
  ...extra,
});

describe('why an agent cannot chat now', () => {
  it('reads a model API agent’s service: refused, off or gone, and a missing default model', () => {
    const refused = apiWhy(
      apiAgent(),
      [service({ lastCheckError: '401 invalid x-api-key' })],
      true,
    );
    expect(refused).toMatchObject({ kind: 'service', reason: 'refused' });
    expect(whyText(refused!)).toEqual({
      key: 'agents.why.service.refused',
      values: { service: 'Anthropic', message: '401 invalid x-api-key' },
    });
    expect(fixOf(refused!, 'a1')).toEqual({
      to: 'models?edit=anthropic',
      label: 'agents.why.fix.replaceKey',
    });
    expect(
      apiWhy(apiAgent(), [service({ enabled: false })], true),
    ).toMatchObject({ reason: 'off' });
    expect(apiWhy(apiAgent(), [], true)).toMatchObject({ reason: 'missing' });
    expect(apiWhy(apiAgent(), [service()], true)).toBeNull();
    expect(apiWhy(apiAgent({ modelService: null }), [], false)).toEqual({
      kind: 'noDefault',
    });
    expect(apiWhy(apiAgent({ status: 'disabled' }), [], false)).toBeNull();
  });

  it('reads a runner agent’s reason only while it is on', () => {
    const runner = (unusable: AgentView['unusable'], status = 'enabled') =>
      ({ status, unusable }) as AgentView;
    expect(runnerWhy(runner('noRunner'))).toEqual({
      kind: 'runner',
      reason: 'noRunner',
    });
    expect(runnerWhy(runner('notConfigured'))).toEqual({
      kind: 'runner',
      reason: 'unreported',
    });
    expect(runnerWhy(runner('noRunner', 'disabled'))).toBeNull();
    expect(runnerWhy(runner(null))).toBeNull();
    expect(fixOf({ kind: 'runner', reason: 'noRunner' }, 'x').to).toBe(
      'runtimes',
    );
  });
});
