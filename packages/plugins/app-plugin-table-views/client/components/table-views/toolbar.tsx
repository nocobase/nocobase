import { useLocale, useTranslation } from '@nocobase/i18n/client';
import { DownloadIcon, Settings2Icon } from 'lucide-react';
import { useState, type ReactElement } from 'react';
import { cn } from 'cn';

import { TABLE_VIEWS_NS } from '../../locales/namespace.js';
import { Button } from '../ui/button.js';
import { Spinner } from '../ui/spinner.js';
import { describeFilter } from './describe.js';
import type { TableViewsController } from './table-views.js';
import { TableViewSettings } from './view-settings.js';

/**
 * The plugin's part of the table's toolbar. `start` is the default-range note beside the table's own search and
 * filter: a grey dashed tag naming the default conditions, which opens them in the settings. `end` holds Export and
 * Table settings, whose dot says the person has settings of their own, and the settings drawer itself.
 */
export function TableSettingsToolbar<TData>({
  views,
  phone,
  part,
}: {
  readonly views: TableViewsController<TData>;
  readonly phone: boolean;
  readonly part: 'start' | 'end';
}): ReactElement | null {
  const { t } = useTranslation(TABLE_VIEWS_NS);
  const { locale } = useLocale();
  const [exporting, setExporting] = useState(false);
  const [exportFailed, setExportFailed] = useState(false);

  if (part === 'start') {
    if (views.loadError)
      return (
        <span className='inline-flex items-center gap-1 text-xs text-destructive'>
          {t('tableViews.loadFailed')}
          <Button variant='link' size='xs' onClick={views.reload}>
            {t('tableViews.retry')}
          </Button>
        </span>
      );
    if (!views.draft.filters.length) return null;
    const text = views.draft.filters
      .map((filter) =>
        describeFilter(views.source, views.columns as never, filter, t, locale),
      )
      .join(t('tableViews.and'));
    const label = t('tableViews.defaultRange', { conditions: text });
    // On a phone the note takes a row of its own under the controls, so the buttons stay beside the search.
    const className = cn(
      'inline-flex h-7 max-w-full min-w-0 items-center rounded-md border border-dashed border-muted-foreground/40 px-2 text-xs text-muted-foreground',
      phone ? 'order-last w-full' : 'md:max-w-80',
    );
    return views.canCustomize ? (
      <button
        type='button'
        data-slot='table-settings-default-range'
        title={label}
        className={cn(className, 'hover:bg-muted hover:text-foreground')}
        onClick={() => views.openSettings('filters')}
      >
        <span className='truncate'>{label}</span>
      </button>
    ) : (
      <span
        data-slot='table-settings-default-range'
        title={label}
        className={className}
      >
        <span className='truncate'>{label}</span>
      </span>
    );
  }

  const runExport = async () => {
    if (!views.exportCsv || exporting) return;
    setExporting(true);
    setExportFailed(false);
    try {
      await views.exportCsv();
    } catch {
      setExportFailed(true);
    } finally {
      setExporting(false);
    }
  };
  const loading = views.settings === undefined && !views.loadError;
  const settingsLabel = views.personalized
    ? t('tableViews.settingsCustomized')
    : t('tableViews.settings');
  return (
    <>
      {exportFailed ? (
        <span role='alert' className='text-xs text-destructive'>
          {t('tableViews.exportFailed')}
        </span>
      ) : null}
      {views.exportCsv ? (
        <Button
          variant='outline'
          size={phone ? 'icon' : 'default'}
          aria-label={
            phone
              ? exporting
                ? t('tableViews.exporting')
                : t('tableViews.export')
              : undefined
          }
          aria-busy={exporting}
          disabled={exporting}
          onClick={() => void runExport()}
        >
          {exporting ? (
            <Spinner aria-label={t('tableViews.exporting')} />
          ) : (
            <DownloadIcon />
          )}
          {phone
            ? null
            : exporting
              ? t('tableViews.exporting')
              : t('tableViews.export')}
        </Button>
      ) : null}
      {views.canCustomize || loading ? (
        // Until the settings are read the button shows disabled, so nothing on the row moves and nothing opens before the
        // permission is known.
        <Button
          variant='outline'
          size={phone ? 'icon' : 'default'}
          className='relative'
          disabled={loading}
          aria-label={phone || views.personalized ? settingsLabel : undefined}
          data-slot='table-settings-button'
          onClick={() => views.openSettings()}
        >
          <Settings2Icon />
          {phone ? null : t('tableViews.settings')}
          {views.personalized ? (
            <span
              aria-hidden='true'
              data-slot='table-settings-dot'
              className='absolute -top-1 -right-1 size-2 rounded-full bg-primary'
            />
          ) : null}
        </Button>
      ) : null}
      {views.canCustomize ? (
        <TableViewSettings views={views} phone={phone} />
      ) : null}
    </>
  );
}
