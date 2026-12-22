/** Every reason a run fails or a request is refused with has wording in each locale, so nobody sees a raw key. */
import { FAILURE_REASONS } from '@nocobase/agent-protocol';
import { describe, expect, it } from 'vitest';

import { TRANSLATED_DETAILS } from '../../client/hooks/use-notify.js';
import locales from '../../client/locales/index.js';

type Messages = Record<string, unknown>;

describe('failure wording', () => {
  it.each(Object.entries(locales))(
    'names every reason in %s',
    async (_locale, load) => {
      const { default: resource } = (await load()) as unknown as {
        default: { failures: Messages; errors: { details: Messages } };
      };
      const missing = (group: Messages, keys: Iterable<string>) =>
        [...keys].filter((key) => typeof group[key] !== 'string');

      expect(missing(resource.failures, FAILURE_REASONS)).toEqual([]);
      expect(missing(resource.errors.details, TRANSLATED_DETAILS)).toEqual([]);
    },
  );
});
