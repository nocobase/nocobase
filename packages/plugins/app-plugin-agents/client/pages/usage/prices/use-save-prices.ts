/**
 * Saving the model prices (`PUT /api/agents/prices`). The page changes one row at a time but the server replaces the
 * whole table, so each change is made from the latest table the page holds, one after another, and against its
 * revision: a change made meanwhile by someone else is refused (`REVISION_CONFLICT`) and the latest prices are read
 * again rather than overwritten. A saved change refreshes the usage reports, whose costs come from the prices.
 */
import { useTranslation } from '@nocobase/i18n/client';
import { useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';

import type { PricesAnswer, PricesInput } from '../../../../shared/reports.js';
import { agentsKeys } from '../../../api/keys.js';
import { useAgentsApi } from '../../../hooks/use-agents-api.js';
import { useNotify } from '../../../hooks/use-notify.js';
import { isRevisionConflict } from '../../../lib/revision.js';
import { PriceChangedError } from './model.js';

export interface PriceSaver {
  /** Saves the table `change` makes of the latest one; resolves with the saved table. */
  readonly save: (
    change: (latest: PricesAnswer) => PricesInput,
  ) => Promise<PricesAnswer>;
  /** Whether a change is being saved. */
  readonly pending: boolean;
}

export function useSavePrices(): PriceSaver {
  const api = useAgentsApi();
  const queryClient = useQueryClient();
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const [pending, setPending] = useState(0);
  const save = (change: (latest: PricesAnswer) => PricesInput) => {
    const run = async () => {
      const latest: PricesAnswer =
        queryClient.getQueryData<PricesAnswer>(agentsKeys.prices) ??
        (await queryClient.fetchQuery<PricesAnswer>({
          queryKey: agentsKeys.prices,
          queryFn: () => api.prices(),
        }));
      try {
        const saved = await api.savePrices(change(latest));
        queryClient.setQueryData(agentsKeys.prices, saved);
        // Costs are worked out from the prices whenever a report is read.
        void queryClient.invalidateQueries({ queryKey: ['agents', 'usage'] });
        return saved;
      } catch (error) {
        if (isRevisionConflict(error))
          await queryClient.invalidateQueries({ queryKey: agentsKeys.prices });
        throw error;
      }
    };
    const result = queue.current.then(run, run);
    queue.current = result.catch(() => undefined);
    setPending((count) => count + 1);
    void result
      .catch(() => undefined)
      .finally(() => setPending((count) => count - 1));
    return result;
  };
  return { save, pending: pending > 0 };
}

/** Reports a failed save: a change someone else made meanwhile in words, anything else as the API said it. */
export function usePriceFailure(): (error: unknown) => void {
  const { t } = useTranslation();
  const notify = useNotify();
  return (error) =>
    isRevisionConflict(error) || error instanceof PriceChangedError
      ? notify.error(null, t('prices.price.conflict'))
      : notify.error(error);
}
