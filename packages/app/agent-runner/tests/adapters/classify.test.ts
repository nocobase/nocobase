import { describe, expect, it } from 'vitest';

import { classifyClaudeFailure } from '../../src/agent/adapters/classify.ts';
import type { ClaudeFailureSignal } from '../../src/agent/adapters/classify.ts';
import { classifyCodexFailure } from '../../src/agent/adapters/codex/classify.ts';
import { classifyOpencodeFailure } from '../../src/agent/adapters/opencode/classify.ts';
import { classifyPiFailure } from '../../src/agent/adapters/pi/protocol.ts';
import type { FailureReason } from '../../src/agent/adapters/types.ts';

const abortError = Object.assign(
  new Error('Claude Code process aborted by user'),
  { name: 'AbortError' },
);

const cases: [string, ClaudeFailureSignal, FailureReason][] = [
  ['an abort', { aborted: true }, 'cancelled'],
  ['an AbortError', { error: abortError }, 'cancelled'],
  [
    'a known startup failure',
    { startupFailureReason: 'gateway_signin_required' },
    'toolAuth',
  ],
  [
    'an unknown startup failure',
    { startupFailureReason: 'cli_version_too_old' },
    'toolProcess',
  ],
  ['a missing cwd', { startupFailureReason: 'cwd_unavailable' }, 'setupFailed'],
  [
    'a context overflow',
    { terminalReason: 'prompt_too_long' },
    'contextOverflow',
  ],
  [
    'an auth error code',
    { assistantError: 'authentication_failed' },
    'toolAuth',
  ],
  ['a billing error code', { assistantError: 'billing_error' }, 'toolQuota'],
  ['a rate limit code', { assistantError: 'rate_limit' }, 'toolRateLimit'],
  ['an overload code', { assistantError: 'overloaded' }, 'toolNetwork'],
  ['a 401 status', { apiErrorStatus: 401 }, 'toolAuth'],
  ['a 429 status', { apiErrorStatus: 429 }, 'toolRateLimit'],
  ['a 529 status', { apiErrorStatus: 529 }, 'toolNetwork'],
  ['a budget stop', { resultSubtype: 'error_max_budget_usd' }, 'toolQuota'],
  [
    'a login message',
    { resultErrors: ['Not logged in · Please run /login'] },
    'toolAuth',
  ],
  [
    'a quota message',
    { resultErrors: ['Your credit balance is too low'] },
    'toolQuota',
  ],
  [
    'a network error',
    { error: new Error('fetch failed: ECONNRESET') },
    'toolNetwork',
  ],
  [
    'a missing binary',
    { error: new Error('Claude Code executable not found at /x/claude') },
    'toolProcess',
  ],
  [
    'a crashed process',
    { error: new Error('Claude Code process exited with code 1') },
    'toolProcess',
  ],
  [
    'an unknown model',
    { assistantError: 'model_not_found', resultErrors: ['no such model'] },
    'modelUnavailable',
  ],
  [
    'a model the account cannot use',
    {
      apiErrorStatus: 404,
      resultErrors: [
        "There's an issue with the selected model (gpt-6). It may not exist or you may not have access to it.",
      ],
    },
    'modelUnavailable',
  ],
  ['max turns', { resultSubtype: 'error_max_turns' }, 'unknown'],
  [
    'an invalid request code',
    { assistantError: 'invalid_request', resultErrors: ['bad'] },
    'unknown',
  ],
];

describe('classifyClaudeFailure', () => {
  it.each(cases)('maps %s', (_name, signal, reason) => {
    expect(classifyClaudeFailure(signal).reason).toBe(reason);
  });

  it('does not read ordinary numbers as HTTP statuses', () => {
    expect(
      classifyClaudeFailure({ resultErrors: ['edited 500 lines in 401 files'] })
        .reason,
    ).toBe('unknown');
  });

  it('builds a message from the available parts', () => {
    expect(
      classifyClaudeFailure({
        error: new Error('boom'),
        resultErrors: ['stderr tail'],
      }).message,
    ).toBe('boom; stderr tail');
    expect(classifyClaudeFailure({}).message).toBe('Claude Code run failed');
  });
});

describe.each([
  ['Claude', (message: string) => classifyClaudeFailure({ error: message })],
  ['Codex', (message: string) => classifyCodexFailure({ message })],
  [
    'OpenCode',
    (message: string) => classifyOpencodeFailure({ error: message }),
  ],
  ['Pi', (message: string) => classifyPiFailure({ message })],
] as const)('%s provider failure messages', (_tool, classify) => {
  it.each([
    ['HTTP 503: Model service temporarily unavailable', 'toolNetwork'],
    ['503 model upstream service unavailable', 'toolNetwork'],
    ['502 Bad Gateway: model upstream unavailable', 'toolNetwork'],
    ['504: model upstream unavailable', 'toolNetwork'],
    ['529: unknown model', 'toolNetwork'],
    ['HTTP 500: model_not_found', 'toolNetwork'],
    ['HTTP/2 507: invalid model', 'toolNetwork'],
    ['model upstream temporarily unavailable', 'toolNetwork'],
    ['model service unavailable', 'toolNetwork'],
    ['model overloaded', 'toolNetwork'],
    ['gateway timeout for an unknown model', 'toolNetwork'],
    ['fetch failed for an invalid model: ECONNRESET', 'toolNetwork'],
    ['ETIMEDOUT while checking the model', 'toolNetwork'],
    ['model_not_found', 'modelUnavailable'],
    ['unknown model', 'modelUnavailable'],
    ['invalid model', 'modelUnavailable'],
    ['model "Agent-Coding-Model" not found', 'modelUnavailable'],
    ['Model "provider/model-v1.2" is not supported', 'modelUnavailable'],
    ['You do not have access to this model', 'modelUnavailable'],
    [
      'Your account does not have access to claude-opus-4-6',
      'modelUnavailable',
    ],
    ['The model is unavailable', 'unknown'],
    ['Model service config not found', 'unknown'],
    ['Your account does not have access to this organization', 'unknown'],
  ] as const)('classifies %s as %s', (message, reason) => {
    expect(classify(message)).toEqual({ reason, message });
  });
});

describe('structured provider failure statuses', () => {
  it('classifies a Claude 503 before a model-not-found code', () => {
    expect(
      classifyClaudeFailure({
        apiErrorStatus: 503,
        assistantError: 'model_not_found',
      }).reason,
    ).toBe('toolNetwork');
  });

  it('classifies an OpenCode 503 before model-not-found text', () => {
    expect(
      classifyOpencodeFailure({ status: 503, error: 'model_not_found' }).reason,
    ).toBe('toolNetwork');
  });

  it('classifies an OpenCode 403 as model-specific when the account lacks model access', () => {
    expect(
      classifyOpencodeFailure({
        errorType: 'provider.auth',
        status: 403,
        error: 'Your account does not have access to claude-opus-4-6',
      }).reason,
    ).toBe('modelUnavailable');
  });

  it('classifies a Codex 403 as model-specific when the account lacks model access', () => {
    expect(
      classifyCodexFailure({
        codexErrorInfo: { httpConnectionFailed: { httpStatusCode: 403 } },
        message: 'Your account does not have access to claude-opus-4-6',
      }).reason,
    ).toBe('modelUnavailable');
  });
});
