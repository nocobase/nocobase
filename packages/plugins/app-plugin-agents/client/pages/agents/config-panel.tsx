/**
 * What the Agent page says about the configuration that defines its agents (`docs/agents-config.md`): the problems
 * found in config.yml's `agents` section, each entry skipped until it is fixed; an example to start from when nothing
 * is configured; and "Export as configuration", the services and agents in use (an earlier version's stored ones too)
 * as the section to paste.
 */
import { useTranslation } from '@nocobase/i18n/client';
import { useQuery } from '@tanstack/react-query';
import { BotIcon, FileDownIcon, TriangleAlertIcon } from 'lucide-react';
import { useState, type ReactElement } from 'react';

import { agentsKeys } from '../../api/keys.js';
import { AgListSkeleton, AgLoadError } from '../../components/ag-states.js';
import { CommandLine } from '../../components/command-line.js';
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from '../../components/ui/alert.js';
import { Button } from '../../components/ui/button.js';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '../../components/ui/dialog.js';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '../../components/ui/empty.js';
import { useAgentsApi } from '../../hooks/use-agents-api.js';
import { CONFIG_EXAMPLE } from './config-example.js';

/** The problems in the configuration's `agents` section; nothing when there are none. */
export function ConfigProblems(): ReactElement | null {
  const { t } = useTranslation();
  const api = useAgentsApi();
  const status = useQuery({
    queryKey: agentsKeys.configStatus,
    queryFn: () => api.configStatus(),
  });
  const problems = status.data?.problems ?? [];
  if (problems.length === 0) return null;
  return (
    <Alert
      variant={
        problems.some((problem) => problem.level === 'error')
          ? 'destructive'
          : 'default'
      }
      data-testid='agents-config-problems'
    >
      <TriangleAlertIcon />
      <AlertTitle>
        {t('agents.config.problemsTitle', { count: problems.length })}
      </AlertTitle>
      <AlertDescription className='min-w-0 break-words'>
        <p>{t('agents.config.problemsHint')}</p>
        <ul className='mt-1 list-disc space-y-0.5 pl-5'>
          {problems.map((problem) => (
            <li key={`${problem.path}:${problem.message}`}>
              <code className='font-mono text-xs break-all'>
                {problem.path}
              </code>
              {': '}
              {problem.message}
            </li>
          ))}
        </ul>
      </AlertDescription>
    </Alert>
  );
}

/** No agent at all: where they are defined, and an example to start from. */
export function ConfigEmpty(): ReactElement {
  const { t } = useTranslation();
  return (
    <Empty className='border border-dashed' data-testid='agents-empty'>
      <EmptyHeader>
        <EmptyMedia variant='icon'>
          <BotIcon />
        </EmptyMedia>
        <EmptyTitle>{t('agents.config.emptyTitle')}</EmptyTitle>
        <EmptyDescription>{t('agents.config.emptyHint')}</EmptyDescription>
      </EmptyHeader>
      <EmptyContent className='w-full max-w-2xl text-left'>
        <CommandLine command={CONFIG_EXAMPLE} expanded />
      </EmptyContent>
    </Empty>
  );
}

/** "Export as configuration" and its dialog. */
export function ConfigExport(): ReactElement {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        variant='outline'
        onClick={() => setOpen(true)}
        data-testid='agents-config-export'
      >
        <FileDownIcon data-icon='inline-start' />
        {t('agents.config.export')}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className='flex max-h-[calc(100dvh-2rem)] flex-col sm:max-w-2xl'>
          <DialogHeader>
            <DialogTitle>{t('agents.config.export')}</DialogTitle>
            <DialogDescription>
              {t('agents.config.exportHint')}
            </DialogDescription>
          </DialogHeader>
          {open ? <ExportBody /> : null}
        </DialogContent>
      </Dialog>
    </>
  );
}

function ExportBody(): ReactElement {
  const { t } = useTranslation();
  const api = useAgentsApi();
  const exported = useQuery({
    queryKey: agentsKeys.configExport,
    queryFn: () => api.configExport(),
    staleTime: 0,
  });
  if (exported.isError && !exported.data)
    return (
      <AgLoadError
        title={t('agents.config.exportFailed')}
        error={exported.error}
        onRetry={() => void exported.refetch()}
      />
    );
  if (!exported.data) return <AgListSkeleton rows={2} />;
  return (
    <div className='min-h-0 overflow-y-auto' data-testid='agents-config-yaml'>
      <CommandLine command={exported.data.yaml} expanded />
    </div>
  );
}
