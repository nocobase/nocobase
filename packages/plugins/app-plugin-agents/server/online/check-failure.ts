import type { ModelCheckFailure } from '../../shared/models.js';

/**
 * A check or a model list that failed. `failure` names a reason this application words itself, so a page can say it in
 * the reader's language, and the message is its English; without one the message is what the provider said.
 */
export class CheckFailedError extends Error {
  public override readonly name: string = 'CheckFailedError';

  public constructor(
    message: string,
    public readonly failure?: ModelCheckFailure,
  ) {
    super(message);
  }
}
