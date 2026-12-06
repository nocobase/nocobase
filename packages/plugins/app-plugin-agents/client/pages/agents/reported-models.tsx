/**
 * The models runtimes report, read-only: a Coding Agent is added by naming its tool and model in the configuration
 * (`docs/agents-config.md`), so each reported model without an agent offers "Copy configuration" to paste there.
 */
import { copyText } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { useQuery } from '@tanstack/react-query';
import { CopyIcon } from 'lucide-react';
import type { ReactElement } from 'react';

import type { AvailableModel } from '../../../shared/agents.js';
import { TOOL_LABELS } from '../../../shared/model-catalog.js';
import { agentsKeys } from '../../api/keys.js';
import { AgListSkeleton, AgLoadError } from '../../components/ag-states.js';
import { AgTag } from '../../components/ag-tag.js';
import { Button } from '../../components/ui/button.js';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '../../components/ui/sheet.js';
import { useAgentsApi } from '../../hooks/use-agents-api.js';
import { useNotify } from '../../hooks/use-notify.js';
import { reportedModelSnippet } from './agent-kind-utils.js';

export function ReportedModels({
  open,
  onClose,
}: {
  readonly open: boolean;
  readonly onClose: () => void;
}): ReactElement {
  const { t } = useTranslation();
  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <SheetContent
        className='w-full gap-0 data-[side=right]:w-full data-[side=right]:sm:max-w-[640px]'
        data-testid='reported-models'
      >
        <SheetHeader className='shrink-0 border-b'>
          <SheetTitle>{t('agents.reported.title')}</SheetTitle>
          <SheetDescription>
            {t('agents.reported.description')}
          </SheetDescription>
        </SheetHeader>
        {open ? <ReportedList /> : null}
      </SheetContent>
    </Sheet>
  );
}

function ReportedList(): ReactElement {
  const { t } = useTranslation();
  const api = useAgentsApi();
  const groups = useQuery({
    queryKey: [...agentsKeys.availableModelsAll, 'reported'],
    queryFn: async () => {
      const page = await api.availableModelGroups({});
      return Promise.all(
        page.data.map(async (group) => ({
          group,
          models: (await api.availableModelRows(group.tool, { pageSize: 100 }))
            .data,
        })),
      );
    },
  });
  if (groups.isError && !groups.data)
    return (
      <div className='p-4'>
        <AgLoadError
          title={t('agents.loadFailed')}
          error={groups.error}
          onRetry={() => void groups.refetch()}
        />
      </div>
    );
  if (!groups.data)
    return (
      <div className='p-4'>
        <AgListSkeleton />
      </div>
    );
  if (groups.data.length === 0)
    return (
      <p className='p-4 text-sm text-muted-foreground'>
        {t('agents.reported.none')}
      </p>
    );
  return (
    <div className='min-h-0 flex-1 space-y-4 overflow-y-auto p-4'>
      {groups.data.map(({ group, models }) => (
        <section
          key={group.tool}
          className='rounded-lg border'
          data-testid={`reported-group-${group.tool}`}
        >
          <h3 className='flex items-center gap-2 border-b px-3 py-2 font-medium'>
            {TOOL_LABELS[group.tool] ?? group.tool}
            <span className='text-xs font-normal text-muted-foreground'>
              {t('agents.reported.runners', { count: group.runnerCount })}
            </span>
          </h3>
          <div className='divide-y'>
            {models.map((model) => (
              <ReportedRow key={model.model} model={model} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

function ReportedRow({
  model,
}: {
  readonly model: AvailableModel;
}): ReactElement {
  const { t, i18n } = useTranslation();
  const notify = useNotify();
  return (
    <div
      className='flex items-center gap-3 px-3 py-2'
      data-testid={`reported-model-${model.tool}-${model.model}`}
    >
      <div className='min-w-0 flex-1'>
        <div className='truncate'>{model.displayModel ?? model.model}</div>
        <div className='truncate font-mono text-xs text-muted-foreground'>
          {model.model}
        </div>
      </div>
      {model.agentId ? (
        <AgTag tone='grey'>{t('agents.reported.declared')}</AgTag>
      ) : (
        <Button
          type='button'
          size='sm'
          variant='outline'
          onClick={() => {
            void copyText(reportedModelSnippet(model, i18n?.language)).then(
              (copied) => {
                if (copied) notify.success(t('agents.config.copied'));
                else notify.error(new Error(t('agents.config.copyFailed')));
              },
            );
          }}
          data-testid={`reported-model-copy-${model.tool}-${model.model}`}
        >
          <CopyIcon />
          {t('agents.config.copy')}
        </Button>
      )}
    </div>
  );
}
