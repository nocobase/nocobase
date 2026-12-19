/**
 * The Runs tab: the runs of every Schedule, newest planned time first, filtered by Schedule, result and time range
 * (the last 30 days by default), page by page. Schedules removed from code keep their history here. A row opens the
 * run's sheet.
 */
import { useMemo, useState, type ReactElement } from 'react';

import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from '../../components/ui/combobox.js';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/select.js';
import {
  usePagedOccurrences,
  useSchedulerApi,
  type Occurrence,
  type Schedule,
} from '../../lib/api.js';
import { RESULT_GROUPS, type ResultGroup } from '../../lib/schedule-state.js';
import { useSchedulerTranslation } from '../../lib/i18n.js';
import { OccurrenceList } from './occurrence-list.js';
import { LoadError, Notes, ResetButton, Segments } from './parts.js';

const RANGES = { day: 1, week: 7, month: 30, quarter: 90 } as const;
type Range = keyof typeof RANGES;
const DAY_MS = 24 * 60 * 60 * 1000;

const DEFAULT_RANGE: Range = 'month';

function rangeFrom(name: Range): { name: Range; from: string } {
  return {
    name,
    from: new Date(Date.now() - RANGES[name] * DAY_MS).toISOString(),
  };
}

export function RunsTab({
  schedules,
  now,
  onOpen,
}: {
  readonly schedules: readonly Schedule[];
  readonly now: number;
  readonly onOpen: (occurrence: Occurrence) => void;
}): ReactElement {
  const { t } = useSchedulerTranslation();
  const api = useSchedulerApi();
  const [scheduleId, setScheduleId] = useState('');
  const [group, setGroup] = useState<ResultGroup>('all');
  // The range starts when it is chosen, so paging does not shift it as time passes.
  const [range, setRange] = useState(() => rangeFrom(DEFAULT_RANGE));
  const titles = useMemo(
    () => new Map(schedules.map((schedule) => [schedule.id, schedule.title])),
    [schedules],
  );
  const filters = {
    ...(scheduleId ? { scheduleId } : {}),
    statuses: RESULT_GROUPS[group],
    from: range.from,
  };
  const runs = usePagedOccurrences(
    (pageToken) => api.listOccurrences(filters, pageToken),
    JSON.stringify(filters),
  );
  return (
    <div className='space-y-4'>
      <div className='flex flex-wrap items-center gap-2'>
        <ScheduleCombobox
          schedules={schedules}
          value={scheduleId}
          onChange={setScheduleId}
        />
        <Select
          items={(Object.keys(RANGES) as Range[]).map((name) => ({
            value: name,
            label: t(`runs.ranges.${name}`),
          }))}
          value={range.name}
          onValueChange={(name) => {
            if (name) setRange(rangeFrom(name));
          }}
        >
          <SelectTrigger
            aria-label={t('runs.columns.planned')}
            className='font-normal'
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {(Object.keys(RANGES) as Range[]).map((name) => (
              <SelectItem key={name} value={name}>
                {t(`runs.ranges.${name}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Segments
          label={t('runs.columns.result')}
          value={group}
          onChange={setGroup}
          options={(Object.keys(RESULT_GROUPS) as ResultGroup[]).map(
            (name) => ({ value: name, label: t(`runs.groups.${name}`) }),
          )}
        />
        {scheduleId || group !== 'all' || range.name !== DEFAULT_RANGE ? (
          <ResetButton
            onClick={() => {
              setScheduleId('');
              setGroup('all');
              setRange(rangeFrom(DEFAULT_RANGE));
            }}
          />
        ) : null}
      </div>
      {runs.error ? (
        <LoadError
          title={t('page.loadFailed')}
          error={runs.error}
          onRetry={runs.reload}
        />
      ) : null}
      <OccurrenceList
        items={runs.items}
        loading={runs.loading}
        hasMore={runs.hasMore}
        onMore={runs.more}
        onOpen={onOpen}
        now={now}
        emptyText={t('runs.noRuns')}
        titleOf={(occurrence) =>
          titles.get(occurrence.scheduleId) ?? occurrence.scheduleId
        }
      />
      <Notes items={[t('runs.notes.order'), t('runs.notes.removed')]} />
    </div>
  );
}

interface ScheduleOption {
  readonly value: string;
  readonly label: string;
}

/**
 * Which Schedule's runs to show, as a field to type in that narrows a long list; clearing it returns to all
 * Schedules. Closed, it shows the choice; opened, it is an empty search with the choice as its placeholder.
 */
function ScheduleCombobox({
  schedules,
  value,
  onChange,
}: {
  readonly schedules: readonly Schedule[];
  readonly value: string;
  readonly onChange: (value: string) => void;
}): ReactElement {
  const { t } = useSchedulerTranslation();
  const options = useMemo<ScheduleOption[]>(
    () => [
      { value: '', label: t('runs.allTasks') },
      ...schedules.map((schedule) => ({
        value: schedule.id,
        label: schedule.title,
      })),
    ],
    [schedules, t],
  );
  const selected = options.find((option) => option.value === value) ?? null;
  const [search, setSearch] = useState<string>();
  const chosen = selected?.label ?? '';
  return (
    <Combobox<ScheduleOption>
      inputValue={search ?? chosen}
      isItemEqualToValue={(item, other) => item.value === other.value}
      itemToStringLabel={(option) => option.label}
      items={options}
      onInputValueChange={(next, details) => {
        if (details.reason === 'input-change') setSearch(next);
      }}
      onOpenChange={(open) => setSearch(open ? '' : undefined)}
      onValueChange={(next) => {
        setSearch(undefined);
        onChange(next?.value ?? '');
      }}
      value={selected}
    >
      <ComboboxInput
        aria-label={t('runs.columns.task')}
        className='w-full sm:w-60'
        placeholder={chosen}
        showClear={value !== ''}
      />
      <ComboboxContent className='w-max min-w-(--anchor-width) max-w-[min(var(--available-width),24rem)]'>
        <ComboboxEmpty className='px-3 py-2 text-left text-sm text-muted-foreground'>
          {t('runs.noTaskMatches')}
        </ComboboxEmpty>
        <ComboboxList>
          {(option: ScheduleOption) => (
            <ComboboxItem
              key={option.value}
              title={option.label}
              value={option}
            >
              <span className='truncate'>{option.label}</span>
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}
