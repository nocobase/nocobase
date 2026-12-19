import { z } from 'zod';

export const modelFailureReasons = [
  'rateLimit',
  'quota',
  'authentication',
  'timeout',
  'contextOverflow',
  'unavailable',
] as const;

export type ModelFailureReason = (typeof modelFailureReasons)[number];

// Provider bodies and exception messages may contain requests or secrets. Only known codes can leave the server.
const providerCodes = [
  'rate_limit_exceeded',
  'rate_limit_error',
  'insufficient_quota',
  'invalid_api_key',
  'authentication_error',
  'permission_denied',
  'permission_error',
  'request_timeout',
  'timeout_error',
  'context_length_exceeded',
  'model_not_found',
  'overloaded_error',
  'server_error',
  'api_error',
  'RESOURCE_EXHAUSTED',
  'UNAUTHENTICATED',
  'PERMISSION_DENIED',
  'DEADLINE_EXCEEDED',
  'UNAVAILABLE',
] as const;

export interface ModelFailureDetails {
  readonly status?: number;
  readonly code?: (typeof providerCodes)[number];
}

export const modelFailureDetailsSchema: z.ZodType<ModelFailureDetails> =
  z.object({
    status: z
      .number()
      .int()
      .min(400)
      .max(599)
      .optional()
      .describe('HTTP status returned by the model provider.'),
    code: z
      .enum(providerCodes)
      .optional()
      .describe('Recognized error code returned by the model provider.'),
  });
