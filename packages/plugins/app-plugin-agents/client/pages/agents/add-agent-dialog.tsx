/**
 * "Add agent": how the new agent is reached. Over a model API opens the new agent's page; on a machine opens the models
 * runtimes reported, to pick tools and models from.
 */
import { useTranslation } from '@nocobase/i18n/client';
import { useQuery } from '@tanstack/react-query';
import { CloudIcon, TerminalIcon } from 'lucide-react';
import { useState, type ReactElement, type ReactNode } from 'react';

import { agentsKeys } from '../../api/keys.js';
import { Button } from '../../components/ui/button.js';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../../components/ui/dialog.js';
import { RadioGroup, RadioGroupItem } from '../../components/ui/radio-group.js';
import { useAgentsApi } from '../../hooks/use-agents-api.js';
import type { AgentKind } from './model.js';

export function AddAgentDialog({
  open,
  onOpenChange,
  onOnline,
  onRunner,
}: {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly onOnline: () => void;
  readonly onRunner: () => void;
}): ReactElement {
  const { t } = useTranslation();
  const api = useAgentsApi();
  const [kind, setKind] = useState<AgentKind>('online');
  const runners = useQuery({
    queryKey: agentsKeys.runners,
    queryFn: () => api.runners(),
    enabled: open,
  });
  const online =
    runners.data?.filter((runner) => runner.status === 'online').length ?? 0;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='sm:max-w-lg' data-testid='agents-add-dialog'>
        <DialogHeader>
          <DialogTitle>{t('agentPage.addDialog.title')}</DialogTitle>
          <DialogDescription>
            {t('agentPage.addDialog.description')}
          </DialogDescription>
        </DialogHeader>
        <RadioGroup
          value={kind}
          onValueChange={(value) =>
            setKind(value === 'runner' ? 'runner' : 'online')
          }
          className='gap-3'
        >
          <Choice
            value='online'
            selected={kind === 'online'}
            icon={<CloudIcon />}
            title={t('agentPage.addDialog.online.title')}
            description={t('agentPage.addDialog.online.description')}
            needs={t('agentPage.addDialog.online.needs')}
          />
          <Choice
            value='runner'
            selected={kind === 'runner'}
            icon={<TerminalIcon />}
            title={t('agentPage.addDialog.runner.title')}
            description={t('agentPage.addDialog.runner.description')}
            needs={t('agentPage.addDialog.runner.needs', { count: online })}
          />
        </RadioGroup>
        <DialogFooter>
          <Button variant='outline' onClick={() => onOpenChange(false)}>
            {t('actions.cancel')}
          </Button>
          <Button
            onClick={kind === 'online' ? onOnline : onRunner}
            data-testid='agents-add-continue'
          >
            {t('agentPage.addDialog.continue')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Choice({
  value,
  selected,
  icon,
  title,
  description,
  needs,
}: {
  readonly value: AgentKind;
  readonly selected: boolean;
  readonly icon: ReactNode;
  readonly title: string;
  readonly description: string;
  readonly needs: string;
}): ReactElement {
  return (
    <label
      className={
        selected
          ? 'flex cursor-pointer items-start gap-3 rounded-lg border border-primary bg-primary/5 p-4'
          : 'flex cursor-pointer items-start gap-3 rounded-lg border p-4 hover:bg-muted/50'
      }
      data-testid={`agents-add-${value}`}
    >
      <span
        aria-hidden='true'
        className='inline-flex size-8 shrink-0 items-center justify-center rounded-md border bg-background [&_svg]:size-4'
      >
        {icon}
      </span>
      <span className='min-w-0 flex-1 space-y-1'>
        <span className='block text-sm font-medium'>{title}</span>
        <span className='block text-sm text-muted-foreground'>
          {description}
        </span>
        <span className='block text-xs text-muted-foreground'>{needs}</span>
      </span>
      <RadioGroupItem value={value} aria-label={title} />
    </label>
  );
}
