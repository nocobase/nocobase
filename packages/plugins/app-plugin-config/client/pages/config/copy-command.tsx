import { useToaster } from '@nocobase/app-client';
import { Copy } from 'lucide-react';
import type { ReactElement } from 'react';

import { Button } from '#components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '#components/ui/tooltip';

import type { Translate } from '../../lib/format.js';

/** Copies a CLI command and says so in a toast; `label` shows the command on the button itself. */
export function CopyCommand({
  command,
  label = false,
  t,
}: {
  readonly command: string;
  readonly label?: boolean;
  readonly t: Translate;
}): ReactElement {
  const toaster = useToaster();
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(command);
      toaster.show({
        type: 'success',
        title: t('workspace.copied'),
        description: command,
      });
    } catch {
      toaster.show({ type: 'error', title: t('workspace.copyFailed') });
    }
  };
  if (label)
    return (
      <Button
        type='button'
        size='sm'
        variant='outline'
        className='max-w-full font-mono text-xs'
        aria-label={`${t('workspace.copy')}: ${command}`}
        onClick={() => void copy()}
      >
        <Copy aria-hidden />
        <span className='truncate'>{command}</span>
      </Button>
    );
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            type='button'
            size='icon-sm'
            variant='ghost'
            aria-label={`${t('workspace.copy')}: ${command}`}
            onClick={() => void copy()}
          />
        }
      >
        <Copy aria-hidden />
      </TooltipTrigger>
      <TooltipContent>{t('workspace.copy')}</TooltipContent>
    </Tooltip>
  );
}
