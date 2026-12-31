/**
 * Maps how a Claude Code run ended (SDK result, assistant error code, thrown
 * error) to a protocol FailureReason, so the server can decide whether to
 * retry.
 */
import type { FailureReason } from './types.ts';

export interface ClaudeFailureSignal {
  /** The run was stopped by the runner or the abort signal. */
  aborted?: boolean;
  /** An error thrown by the SDK or the process. */
  error?: unknown;
  /** `subtype` of the final result message, when it is not 'success'. */
  resultSubtype?: string;
  /** `errors` of an error result, or the result text of a failed success. */
  resultErrors?: readonly string[];
  /** `terminal_reason` of the final result message. */
  terminalReason?: string;
  /** `startup_failure_reason` of a startup error result. */
  startupFailureReason?: string;
  /** `api_error_status` of the final result message. */
  apiErrorStatus?: number | null;
  /** The last `error` code seen on an assistant or api_retry message. */
  assistantError?: string;
}

export interface ClassifiedFailure {
  reason: FailureReason;
  message: string;
}

const ASSISTANT_ERRORS: Readonly<Record<string, FailureReason>> = {
  authentication_failed: 'toolAuth',
  oauth_org_not_allowed: 'toolAuth',
  account_on_hold: 'toolAuth',
  verification_required: 'toolAuth',
  cloud_credential_error: 'toolAuth',
  billing_error: 'toolQuota',
  rate_limit: 'toolRateLimit',
  overloaded: 'toolNetwork',
  server_error: 'toolNetwork',
  model_not_found: 'modelUnavailable',
  invalid_request: 'unknown',
  max_output_tokens: 'unknown',
  unknown: 'unknown',
};

const STARTUP_FAILURES: Readonly<Record<string, FailureReason>> = {
  gateway_signin_required: 'toolAuth',
  gateway_access_denied: 'toolAuth',
  org_verify_failed: 'toolAuth',
  org_pin_mismatch: 'toolAuth',
  org_pin_api_key_conflict: 'toolAuth',
  provider_not_allowed: 'toolAuth',
  proxy_invalid: 'toolNetwork',
  remote_settings_required_unavailable: 'toolNetwork',
  cwd_unavailable: 'setupFailed',
  worktree_unverified: 'setupFailed',
  worktree_resume_refused: 'setupFailed',
};

const CONTEXT_TERMINAL_REASONS = new Set(['prompt_too_long', 'blocking_limit']);

const TRANSIENT_PROVIDER_ERROR =
  /\b(?:ECONNRESET|ECONNREFUSED|ETIMEDOUT|ENOTFOUND|EAI_AGAIN|socket hang up|fetch failed|network error|overloaded|internal server error|bad gateway|gateway timeout|service unavailable|temporarily unavailable)\b|\b(?:HTTP(?:\/\d(?:\.\d)?)?(?: error)?|status(?: code)?)[ \t]*(?:[:=][ \t]*)?5\d\d\b|^[ \t]*(?:50[234]\b|5\d\d[ \t]*:)/im;

const MODEL_UNAVAILABLE_PATTERNS = [
  /\b(?:model_not_found|unknown model|invalid model)\b/i,
  /\bmodel(?:[ \t]+(?:\\?(["'`])[^\n]{1,120}?\\?\1|\([\w./:@-]+\)|(?!(?:service|upstream|gateway|endpoint)\b)[\w./:@-]+))?[ \t]+(?:(?:is )?not (?:found|supported|accessible)|(?:does|may) not exist|do(?:es)? not have access)\b/i,
  /\bselected model\b[^;\n]{0,120}\.\s+it may not exist\b/i,
  /\b(?:do(?:es)? not|don['’]t|doesn['’]t) have access to (?:(?:the (?:selected )?|this )model\b|(["'`])[\w./:@-]+\1|[\w.]+[-/][\w./:-]+\b)/i,
];

// A 5xx or transport failure is retryable even when its description mentions a missing model.
// A model-specific refusal can be reported as 403 or 404.
export function classifyProviderAvailability(
  message: string,
  status?: number | null,
): 'toolNetwork' | 'modelUnavailable' | undefined {
  if (
    (status != null && status >= 500 && status < 600) ||
    TRANSIENT_PROVIDER_ERROR.test(message)
  ) {
    return 'toolNetwork';
  }
  if (MODEL_UNAVAILABLE_PATTERNS.some((pattern) => pattern.test(message))) {
    return 'modelUnavailable';
  }
}

// Providers can return the same 429 for a spent allowance and for a temporary throttle.
// Only wording that says the allowance itself is gone counts: a plain 429 or "quota" stays with the callers' own rules.
const EXHAUSTED_PATTERNS = [
  /\busage[ _-]limit[ _-](?:reached|exceeded|exhausted)\b/i,
  /\b(?:hit|reached|exceeded) (?:your |the )?(?:free )?usage limit\b/i,
  /\bsubscribe\b[^\n]{0,120}\bto keep going\b/i,
  /\bfree usage (?:reached|exceeded|exhausted)\b/i,
  // Claude Code's "You've hit your limit · resets 3pm", with or without the window it names.
  /\b(?:hit|reached) your (?:(?:session|daily|weekly|monthly|opus|sonnet) )?limit\b/i,
  // Error codes of OpenCode's and OpenAI's services, whose text can read like a temporary throttle.
  /\b(?:\w*UsageLimitError|MonthlyLimitError|CreditsError|insufficient_quota)\b/,
  // A prepaid account without money left, such as DeepSeek's HTTP 402.
  /\binsufficient (?:account )?balance\b|\bpayment required\b/i,
];

export function usageExhausted(message: string): boolean {
  return EXHAUSTED_PATTERNS.some((pattern) => pattern.test(message));
}

/** Claude Code's refusal to work for the root user, which it writes to stderr before anything else. */
export function refusedForRoot(message: string): boolean {
  return /cannot be used with root\b/i.test(message);
}

const TEXT_RULES: readonly (readonly [RegExp, FailureReason])[] = [
  [
    /prompt is too long|context (window|length)|too many tokens/i,
    'contextOverflow',
  ],
  [
    /not logged in|please run \/login|invalid api key|authentication|unauthori[sz]ed|oauth token|\bstatus(?: code)? 40[13]\b/i,
    'toolAuth',
  ],
  [/credit balance|billing|usage limit|quota|out of credits/i, 'toolQuota'],
  [
    /rate.?limit|\b(?:status(?: code)?|HTTP) 429\b|^429\b|too many requests/i,
    'toolRateLimit',
  ],
  [
    /executable|native cli binary|failed to launch|ENOENT|EACCES|process exited|exited with code|killed by signal|spawn/i,
    'toolProcess',
  ],
];

function messageOf(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === 'string') return error;
  if (error === undefined || error === null) return '';
  try {
    return JSON.stringify(error);
  } catch {
    return Object.prototype.toString.call(error);
  }
}

function isAbortError(error: unknown): boolean {
  return (
    error instanceof Error &&
    (error.name === 'AbortError' || error.constructor.name === 'AbortError')
  );
}

export function classifyClaudeFailure(
  signal: ClaudeFailureSignal,
): ClassifiedFailure {
  const parts = [
    messageOf(signal.error),
    ...(signal.resultErrors ?? []),
    signal.resultSubtype && signal.resultSubtype !== 'success'
      ? signal.resultSubtype
      : '',
  ].filter(Boolean);
  const message =
    parts.join('; ') ||
    signal.assistantError ||
    signal.terminalReason ||
    'Claude Code run failed';

  if (signal.aborted || isAbortError(signal.error))
    return { reason: 'cancelled', message: message || 'aborted' };

  if (signal.startupFailureReason) {
    if (signal.startupFailureReason in STARTUP_FAILURES) {
      return { reason: STARTUP_FAILURES[signal.startupFailureReason], message };
    }
    return { reason: 'toolProcess', message };
  }

  if (
    signal.terminalReason &&
    CONTEXT_TERMINAL_REASONS.has(signal.terminalReason)
  ) {
    return { reason: 'contextOverflow', message };
  }

  if (usageExhausted(message)) return { reason: 'toolQuota', message };
  if (refusedForRoot(message)) return { reason: 'setupFailed', message };

  const status = signal.apiErrorStatus;
  const availability = classifyProviderAvailability(message, status);
  if (availability === 'toolNetwork') return { reason: availability, message };

  if (signal.assistantError && signal.assistantError in ASSISTANT_ERRORS) {
    const reason = ASSISTANT_ERRORS[signal.assistantError];
    if (reason !== 'unknown') {
      return {
        reason: reason === 'toolAuth' ? (availability ?? reason) : reason,
        message,
      };
    }
  }

  if (availability) return { reason: availability, message };

  if (typeof status === 'number') {
    if (status === 401 || status === 403)
      return { reason: 'toolAuth', message };
    if (status === 429) return { reason: 'toolRateLimit', message };
    if (status === 413) return { reason: 'contextOverflow', message };
  }

  if (signal.resultSubtype === 'error_max_budget_usd')
    return { reason: 'toolQuota', message };

  for (const [pattern, reason] of TEXT_RULES) {
    if (pattern.test(message)) return { reason, message };
  }
  return { reason: 'unknown', message };
}

/** ACP request failures can carry the HTTP status as the JSON-RPC code or hide it in the detail. */
export function classifyAcpFailure(
  message: string,
  status?: number,
): FailureReason | undefined {
  if (
    usageExhausted(message) ||
    /\b(?:quota_exhausted|insufficient_quota)\b/i.test(message)
  )
    return 'toolQuota';
  const availability = classifyProviderAvailability(message, status);
  if (availability) return availability;
  if (
    /\bconnection (?:closed|lost|reset|aborted)|\bdisconnected\b|\bbroken pipe\b/i.test(
      message,
    )
  )
    return 'toolNetwork';
  if (
    status === 401 ||
    /\b401\b|not logged in|invalid api key|authentication (?:failed|required)|sign[ -]in required|unauthori[sz]ed|unauthenticated|expired (?:access )?token/i.test(
      message,
    )
  )
    return 'toolAuth';
  if (
    /\b(?:rate[ _-]?limit(?:ed|ing)?|(?:requests|tokens) per (?:minute|second)|RPM|TPM)\b/i.test(
      message,
    )
  )
    return 'toolRateLimit';
  if (
    /quota(?: has been| is)?[ _-](?:reached|exceeded|exhausted|depleted)|(?:exceeded|exhausted|reached) (?:your |the )?(?:[\w-]+ ){0,4}quota|no (?:remaining )?quota|out of (?:quota|credits)|credit balance|usage[ _-]limit|\b(?:requests|tokens) per day\b/i.test(
      message,
    )
  )
    return 'toolQuota';
  if (status === 403 || /\b403\b/.test(message)) return 'toolAuth';
  // Google also uses RESOURCE_EXHAUSTED for temporary throttling and model capacity shortages.
  if (
    status === 429 ||
    /\b429\b|too many requests|resource(?: has been| is)?[ _-]?exhausted|no capacity available/i.test(
      message,
    )
  )
    return 'toolRateLimit';
}
