/**
 * What a tool that cannot be added from yet needs: the sign-in command to run on the runtime (with the raw output on
 * request), or why its version or detection failed.
 */
import { useTranslation } from '@nocobase/i18n/client';
import { useState, type ReactElement } from 'react';

import type { AvailableModelGroup } from '../../../../shared/agents.js';
import { TOOL_SIGN_IN } from '../../../../shared/model-catalog.js';
import { Button } from '../../../components/ui/button.js';
import { REASON_CLAMP_LENGTH } from './model.js';

/** Setup actions and diagnostic output have different jobs: keep the command visible once, with raw output opt-in. */
export function SetupGuidance({
  group,
}: {
  readonly group: AvailableModelGroup;
}): ReactElement {
  const { t } = useTranslation();
  const command = TOOL_SIGN_IN[group.tool];
  if (group.status !== 'needsSetup')
    return (
      <ExpandableText
        text={
          (group.statusDetail ??
            t(
              group.status === 'versionTooOld'
                ? 'agents.available.minimumVersionUnknown'
                : 'agents.available.noDetail',
            )) +
          (group.status === 'versionTooOld'
            ? ' ' + t('agents.available.upgradeAdvice')
            : '')
        }
      />
    );
  const [before, after] = t('agents.available.setupCommand', {
    command: '\u0000',
  }).split('\u0000');
  return (
    <div className='space-y-2 pt-3 text-sm text-muted-foreground'>
      <p>
        {command ? (
          <>
            {before}
            <code className='rounded bg-muted px-1 py-0.5 font-mono text-foreground'>
              {command}
            </code>
            {after}
          </>
        ) : (
          t('agents.available.setupUnknown')
        )}
      </p>
      {group.statusDetail ? (
        <details>
          <summary className='cursor-pointer'>
            {t('agents.available.details')}
          </summary>
          <p className='whitespace-pre-wrap break-words pt-2'>
            {group.statusDetail}
          </p>
        </details>
      ) : null}
    </div>
  );
}

function ExpandableText({ text }: { readonly text: string }): ReactElement {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);
  const long = text.length > REASON_CLAMP_LENGTH;
  return (
    <p className='pt-3 text-sm text-muted-foreground'>
      {long && !expanded ? `${text.slice(0, REASON_CLAMP_LENGTH)}…` : text}
      {long ? (
        <Button
          type='button'
          variant='link'
          size='sm'
          className='h-auto p-0 pl-1 align-baseline'
          onClick={() => setExpanded((value) => !value)}
        >
          {t(
            expanded
              ? 'agents.available.showLess'
              : 'agents.available.showMore',
          )}
        </Button>
      ) : null}
    </p>
  );
}
