/**
 * A runtime's coding tools tab: the tools found on its machine, each with its state, whether it is turned on, its own
 * concurrency limit and its quota (`ToolTable`), and the supported tools it did not find folded below. The switches
 * and limits are part of the sheet's draft and saved with its footer's button.
 */
import { useTranslation } from '@nocobase/i18n/client';
import { ChevronRightIcon } from 'lucide-react';
import type { ReactElement } from 'react';

import type { RunnerSummary } from '../../../shared/runners.js';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '../../components/ui/collapsible.js';
import { noCodingToolsFound } from '../../lib/runner-tools.js';
import { detectedTools, undetectedTools } from './model.js';
import { switchTool, type RunnerDraft } from './runner-draft.js';
import { ToolTable } from './runner-tools.js';
import { OverTotalHint } from './tool-slots-fields.js';

export function RunnerToolsTab({
  runner,
  draft,
  invalid,
  editable,
  now,
  onChange,
}: {
  readonly runner: RunnerSummary;
  readonly draft: RunnerDraft;
  readonly invalid: boolean;
  readonly editable: boolean;
  readonly now: number;
  readonly onChange: (draft: RunnerDraft) => void;
}): ReactElement {
  const { t } = useTranslation();
  const switched = new Set(draft.enabled);
  const found = detectedTools(runner);
  const missing = undetectedTools(runner);
  const table = (tools: typeof found) => (
    <ToolTable
      runner={runner}
      now={now}
      tools={tools}
      switched={switched}
      limits={draft.toolSlots}
      invalid={invalid}
      editable={editable}
      onSwitch={(tool, on) =>
        onChange({ ...draft, enabled: switchTool(draft.enabled, tool, on) })
      }
      onLimits={(toolSlots) => onChange({ ...draft, toolSlots })}
    />
  );
  return (
    <div className='space-y-3'>
      <p className='text-sm text-muted-foreground'>
        {t('runtimesPage.sheet.toolsHint')}
      </p>
      {noCodingToolsFound(runner) ? (
        <p className='text-sm text-muted-foreground'>
          {t('runtimes.pathHint')}
        </p>
      ) : null}
      {found.length > 0 ? table(found) : null}
      {invalid ? (
        <p className='text-sm text-destructive' role='alert'>
          {t('runtimes.toolSlots.invalid')}
        </p>
      ) : null}
      <OverTotalHint
        tools={draft.enabled}
        draft={draft.toolSlots}
        total={draft.slots}
      />
      {missing.length > 0 ? (
        <Collapsible defaultOpen={found.length === 0}>
          <CollapsibleTrigger className='group flex items-center gap-1 text-sm text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring'>
            <ChevronRightIcon
              aria-hidden='true'
              className='size-4 transition-transform group-data-panel-open:rotate-90'
            />
            {t('runtimesPage.sheet.undetected', { count: missing.length })}
          </CollapsibleTrigger>
          <CollapsibleContent className='pt-3'>
            {table(missing)}
          </CollapsibleContent>
        </Collapsible>
      ) : null}
    </div>
  );
}
