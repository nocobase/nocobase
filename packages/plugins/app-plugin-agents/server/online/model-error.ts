/**
 * Why a model call failed:
 *
 * | code              | means                                                                  | worth retrying |
 * | ----------------- | ---------------------------------------------------------------------- | -------------- |
 * | `config`          | the service or model is not there (unknown, disabled, deleted)         | no             |
 * | `auth`            | the service's credentials were refused, or it has none                 | no             |
 * | `quota`           | the account is out of credit or quota                                  | no             |
 * | `rateLimit`       | too many requests now                                                  | yes, later     |
 * | `network`         | the provider could not be reached, or failed on its side (5xx)          | yes            |
 * | `contextOverflow` | the request is longer than the model takes                             | no             |
 * | `filtered`        | the provider's content filter stopped it                               | no             |
 * | `badResponse`     | any other refusal of the request (400)                                 | no             |
 * | `aborted`         | the caller's signal aborted it                                         | no             |
 * | `unknown`         | anything else                                                          | no             |
 */
export const MODEL_ERRORS = [
  'config',
  'auth',
  'quota',
  'rateLimit',
  'network',
  'contextOverflow',
  'filtered',
  'badResponse',
  'aborted',
  'unknown',
] as const;

export type ModelErrorCode = (typeof MODEL_ERRORS)[number];

/** What a failed model call throws. */
export class ModelError extends Error {
  public override readonly name: string = 'ModelError';
  public readonly code: ModelErrorCode;
  /** The provider's HTTP status, when it answered with one. */
  public readonly status: number | null;

  public constructor(
    code: ModelErrorCode,
    message: string,
    options: { readonly status?: number | null; readonly cause?: unknown } = {},
  ) {
    super(message, { cause: options.cause });
    this.code = code;
    this.status = options.status ?? null;
  }
}
