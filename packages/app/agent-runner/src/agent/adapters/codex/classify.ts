/**
 * Maps how a Codex run ended (a turn error's `codexErrorInfo`, an RPC
 * error, the process exit) to a protocol FailureReason.
 */
import { classifyClaudeFailure, usageExhausted } from '../classify.ts';
import type { FailureReason } from '../types.ts';
import type { CodexErrorInfo } from './protocol.ts';

export interface CodexFailureSignal {
  aborted?: boolean;
  /** The failed turn's `codexErrorInfo`, or the last non-retried error's. */
  codexErrorInfo?: CodexErrorInfo | null;
  /** Error message (turn error, RPC error or process failure). */
  message?: string;
  /** The app-server exited or could not be started. */
  processFailed?: boolean;
}

export interface ClassifiedFailure {
  reason: FailureReason;
  message: string;
}

const ERROR_INFO: Readonly<Record<string, FailureReason>> = {
  contextWindowExceeded: 'contextOverflow',
  sessionBudgetExceeded: 'toolQuota',
  usageLimitExceeded: 'toolQuota',
  rateLimitExceeded: 'toolRateLimit',
  serverOverloaded: 'toolNetwork',
  flexUnavailable: 'toolNetwork',
  internalServerError: 'toolNetwork',
  httpConnectionFailed: 'toolNetwork',
  responseStreamConnectionFailed: 'toolNetwork',
  responseStreamDisconnected: 'toolNetwork',
  responseTooManyFailedAttempts: 'toolNetwork',
  unauthorized: 'toolAuth',
  sandboxError: 'toolProcess',
};

/**
 * Signed in with ChatGPT, the app-server looks up the account's workspace before
 * it calls a model. It reports a failure of that lookup only in the message
 * (`codexErrorInfo` is `other`, or an RPC error -32603), and folds every cause
 * except a 401 into "failed".
 */
const ROUTING_UNREACHABLE = /workspace routing discovery (?:failed|timed out)/i;
const ROUTING_SIGN_IN =
  /workspace routing discovery unauthorized \(401\)|selected workspace missing from routing discovery|workspace routing requires a ChatGPT account id|Sign in to a government workspace to use the configured government backend/i;

function infoKey(info: CodexErrorInfo | null | undefined): string | undefined {
  if (!info) return undefined;
  if (typeof info === 'string') return info;
  return Object.keys(info)[0];
}

function httpStatus(info: CodexErrorInfo | null | undefined): number | null {
  if (!info || typeof info === 'string') return null;
  const value = Object.values(info)[0];
  return value?.httpStatusCode ?? null;
}

export function classifyCodexFailure(
  signal: CodexFailureSignal,
): ClassifiedFailure {
  const message = signal.message || 'Codex run failed';
  if (signal.aborted) return { reason: 'cancelled', message };

  if (ROUTING_SIGN_IN.test(message)) return { reason: 'toolAuth', message };
  if (ROUTING_UNREACHABLE.test(message))
    return { reason: 'toolNetwork', message };

  const key = infoKey(signal.codexErrorInfo);
  if (key === 'usageLimitExceeded' || usageExhausted(message))
    return { reason: 'toolQuota', message };
  const status = httpStatus(signal.codexErrorInfo);
  const shared = classifyClaudeFailure({
    error: message,
    apiErrorStatus: status,
  });
  if (shared.reason === 'toolNetwork' || status === 401 || status === 403)
    return shared;
  if (status === 429) return { reason: 'toolRateLimit', message };

  if (key && key in ERROR_INFO) {
    const reason = ERROR_INFO[key];
    if (reason === 'toolAuth' && shared.reason === 'modelUnavailable')
      return shared;
    return { reason, message };
  }

  if (shared.reason !== 'unknown') return shared;
  if (signal.processFailed) return { reason: 'toolProcess', message };
  return { reason: 'unknown', message };
}
