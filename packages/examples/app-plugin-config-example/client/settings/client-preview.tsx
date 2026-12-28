import { useApiClient, useService } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import { useState, type ReactElement } from 'react';

import { EXAMPLE_PACKAGE } from '../../shared/access.js';
import { StatusBadge } from '../components/status-badge.js';
import { Button } from '../components/ui/button.js';
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from '../components/ui/card.js';
import { Input } from '../components/ui/input.js';
import { exampleClientSettingsToken } from '../service-provider.js';
import type { ExamplePreviewResponse } from './types.js';
import { useErrorToast } from './use-example-settings.js';

function ValueList({
  title,
  values,
}: {
  readonly title: string;
  readonly values: Readonly<Record<string, unknown>>;
}): ReactElement {
  return (
    <div className='rounded-lg border bg-muted/30 p-3'>
      <div className='text-xs text-muted-foreground'>{title}</div>
      <dl className='mt-1.5 space-y-1 font-mono text-xs'>
        {Object.entries(values).map(([name, value]) => (
          <div key={name} className='flex flex-wrap justify-between gap-x-2'>
            <dt>{name}</dt>
            <dd>{String(value)}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** The values the browser resolves, and a query that uses them. */
export function ClientPreview(): ReactElement {
  const { t } = useTranslation(EXAMPLE_PACKAGE);
  const api = useApiClient();
  const showError = useErrorToast();
  const example = useService(exampleClientSettingsToken);
  const [query, setQuery] = useState('alpha');
  const [result, setResult] = useState<ExamplePreviewResponse | null>(null);
  const [hint, setHint] = useState<string | null>(null);
  const [running, setRunning] = useState(false);

  const run = async (): Promise<void> => {
    if (!example.canRunQuery(query)) {
      setHint(t('client.minLengthError', { count: example.minQueryLength }));
      setResult(null);
      return;
    }
    setHint(null);
    setRunning(true);
    try {
      const response = await api.request<{ data: ExamplePreviewResponse }>({
        path: '/example/preview',
        method: 'POST',
        json: { query },
      });
      setResult(response.data);
    } catch (error) {
      showError(error, t('toasts.previewFailed'));
    } finally {
      setRunning(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{t('client.title')}</h2>
        </CardTitle>
        <CardAction>
          <StatusBadge tone={example.hasCustomFormatter ? 'info' : 'neutral'}>
            {example.hasCustomFormatter
              ? t('client.customFormatter')
              : t('client.defaultFormatter')}
          </StatusBadge>
        </CardAction>
      </CardHeader>
      <CardContent className='flex flex-1 flex-col gap-4'>
        <div className='grid grid-cols-2 gap-3'>
          <ValueList
            title={t('client.publicSection')}
            values={{
              'example.enabled': example.enabled,
              'example.pageSize': example.pageSize,
            }}
          />
          <ValueList
            title={t('client.clientSection')}
            values={{
              labelPrefix: example.labelPrefix,
              minQueryLength: example.minQueryLength,
            }}
          />
        </div>
        <div className='flex flex-1 flex-col gap-3 rounded-lg border p-3.5'>
          <div className='flex gap-2'>
            <Input
              type='text'
              className='flex-1'
              aria-label={t('client.queryLabel')}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') void run();
              }}
            />
            <Button type='button' disabled={running} onClick={() => void run()}>
              {running ? t('client.running') : t('client.previewButton')}
            </Button>
          </div>
          {hint ? (
            <p className='text-sm text-(--status-warning)'>{hint}</p>
          ) : null}
          {result ? (
            <div className='space-y-2'>
              <div className='text-xs text-muted-foreground'>
                {t('client.resultSummary', {
                  provider: result.provider,
                  total: result.totalMatched,
                  shown: result.items.length,
                })}
              </div>
              <div className='divide-y rounded-lg border'>
                {result.items.map((item) => (
                  <div key={item.id} className='p-2.5'>
                    <div className='text-sm font-medium'>
                      {example.formatTitle(item)}
                    </div>
                    <div className='text-xs text-muted-foreground'>
                      {item.summary}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}
