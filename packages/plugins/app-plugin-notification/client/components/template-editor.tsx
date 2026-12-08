import { useState, type ReactElement } from 'react';
import { ApiClientError, useApiClient } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import type { NotificationTemplateEdition } from '../../shared/templates.js';
import { useCanManageNotifications } from '../settings/hooks.js';
import { Input } from './ui/input.js';
import { Textarea } from './ui/textarea.js';
import { Button } from './ui/button.js';

export function TemplateEditor({
  id,
  locale,
  edition,
  reload,
}: {
  id: string;
  locale: string;
  edition: NotificationTemplateEdition;
  reload: () => void;
}): ReactElement | null {
  const api = useApiClient();
  const { t } = useTranslation('@nocobase/app-plugin-notification');
  const canManage = useCanManageNotifications();
  const [title, setTitle] = useState(edition.overrides.title ?? '');
  const [body, setBody] = useState(edition.overrides.body ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<
    'invalidTemplate' | 'templateChanged' | 'failed'
  >();
  if (!canManage) return null;
  async function save() {
    setBusy(true);
    setError(undefined);
    try {
      await api.request({
        method: 'PUT',
        path: `notifications/kinds/${encodeURIComponent(id)}/template`,
        json: {
          locale,
          revision: edition.revision,
          overrides: {
            ...(title.trim() && { title }),
            ...(body.trim() && { body }),
          },
        },
      });
      reload();
    } catch (cause) {
      setError(
        cause instanceof ApiClientError && cause.status === 409
          ? 'templateChanged'
          : cause instanceof ApiClientError && cause.status === 400
            ? 'invalidTemplate'
            : 'failed',
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <fieldset disabled={busy} className='space-y-3'>
      <legend className='font-medium text-sm'>
        {t('templates.applicationDefault')}
      </legend>
      <p className='text-xs text-muted-foreground'>
        {t('templates.inheritHint')}
      </p>
      <label className='grid gap-1 text-sm'>
        {t('templates.messageTitle')}
        <Input
          value={title}
          maxLength={2000}
          placeholder={edition.defaults.title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </label>
      <label className='grid gap-1 text-sm'>
        {t('templates.messageBody')}
        <Textarea
          value={body}
          maxLength={16000}
          placeholder={edition.defaults.body}
          onChange={(e) => setBody(e.target.value)}
        />
      </label>
      <Button
        size='sm'
        onClick={() => void save()}
        disabled={
          title === (edition.overrides.title ?? '') &&
          body === (edition.overrides.body ?? '')
        }
      >
        {t('templates.save')}
      </Button>
      {error && (
        <p role='alert'>
          {t(`templates.${error}`)}{' '}
          {error === 'templateChanged' && (
            <Button variant='link' onClick={reload}>
              {t('templates.retry')}
            </Button>
          )}
        </p>
      )}
    </fieldset>
  );
}
