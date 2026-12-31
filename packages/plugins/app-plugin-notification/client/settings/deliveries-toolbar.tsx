import { cn } from 'cn';
import { SearchIcon, XIcon } from 'lucide-react';
import type { FormEvent, ReactElement, ReactNode, RefObject } from 'react';

import {
  MobileFilterField,
  MobileFilterSheet,
} from '../components/mobile-filter-sheet.js';
import { Button } from '../components/ui/button.js';
import { Input } from '../components/ui/input.js';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select.js';
import { Tabs, TabsList, TabsTrigger } from '../components/ui/tabs.js';
import { useIsPhone } from '../components/use-is-phone.js';
import { useNotificationText } from '../text.js';
import {
  DELIVERY_OUTCOMES,
  type NotificationChannelView,
  type NotificationKindListItem,
} from './api.js';
import { useChannelTypeDisplay } from './channel-display.js';
import {
  DELIVERY_RANGES,
  type DeliveriesFilter,
  type DeliveriesView,
} from './deliveries-query.js';

/** The outcome groups in the order the log offers them: the ones that need someone first. */
const OUTCOMES: readonly NonNullable<DeliveriesFilter['status']>[] = [
  ...DELIVERY_OUTCOMES,
  'skipped',
];
/** The change choosing an outcome makes; the sends that left somebody out cannot be filtered by channel. */
const outcomeChange = (
  status: DeliveriesFilter['status'],
): Partial<DeliveriesFilter> =>
  status === 'skipped' ? { status, channel: undefined } : { status };
/** The value of a filter's "All" choice. */
const ALL = 'all';

export interface DeliveriesToolbarProps {
  readonly filter: DeliveriesFilter;
  readonly view: DeliveriesView;
  readonly channels: readonly NotificationChannelView[];
  readonly kinds: readonly NotificationKindListItem[];
  readonly search: string;
  readonly searchRef: RefObject<HTMLInputElement | null>;
  readonly onSearchChange: (value: string) => void;
  /** Applies a change to the filters, starting again at the first page. */
  readonly onChange: (change: Partial<DeliveriesFilter>) => void;
  readonly onClear: () => void;
  /** Whether to offer clearing the filters here; the message shown without a match clears them itself. */
  readonly clearable: boolean;
}

/** The filters above the delivery log: all in view from a tablet up, behind one button on a phone. */
export function DeliveriesToolbar(props: DeliveriesToolbarProps): ReactElement {
  return useIsPhone() ? (
    <PhoneToolbar {...props} />
  ) : (
    <WideToolbar {...props} />
  );
}

function PhoneToolbar(props: DeliveriesToolbarProps): ReactElement {
  const { t } = useNotificationText();
  return (
    <div
      role='toolbar'
      aria-label={t('deliveries.filters')}
      className='flex items-center gap-2'
    >
      <SearchField {...props} className='min-w-0 flex-1' />
      <MobileFilterSheet
        title={t('deliveries.filters')}
        count={props.view.filterCount}
        clearLabel={t('deliveries.clearFilters')}
        onClear={props.onClear}
      >
        <MobileFilterField label={t('deliveries.outcome')}>
          <OutcomeSelect {...props} className='w-full' />
        </MobileFilterField>
        {props.filter.status === 'skipped' ? null : (
          <MobileFilterField label={t('deliveries.channel')}>
            <ChannelSelect {...props} className='w-full' />
          </MobileFilterField>
        )}
        <MobileFilterField label={t('deliveries.kind')}>
          <KindSelect {...props} className='w-full' />
        </MobileFilterField>
        <MobileFilterField label={t('deliveries.time')}>
          <RangeSelect {...props} className='w-full' />
        </MobileFilterField>
      </MobileFilterSheet>
    </div>
  );
}

function WideToolbar(props: DeliveriesToolbarProps): ReactElement {
  const { t } = useNotificationText();
  return (
    <div
      role='toolbar'
      aria-label={t('deliveries.filters')}
      className='space-y-3'
    >
      <OutcomeTabs {...props} />
      <div className='flex flex-wrap items-center gap-2'>
        {props.filter.status === 'skipped' ? null : (
          <ChannelSelect {...props} className='w-full sm:w-auto sm:min-w-44' />
        )}
        <KindSelect {...props} className='w-full sm:w-auto sm:min-w-40' />
        <RangeSelect {...props} className='w-full sm:w-auto' />
        <SearchField
          {...props}
          className='w-full sm:w-auto sm:min-w-72 sm:flex-1 lg:max-w-md'
        />
        {props.clearable ? (
          <Button variant='ghost' onClick={props.onClear}>
            {t('deliveries.clearFilters')}
          </Button>
        ) : null}
      </div>
    </div>
  );
}

type FieldProps = DeliveriesToolbarProps & { readonly className: string };

function SearchField({
  filter,
  search,
  searchRef,
  onSearchChange,
  onChange,
  className,
}: FieldProps): ReactElement {
  const { t } = useNotificationText();
  const label = t(
    filter.status === 'skipped'
      ? 'deliveries.skipped.search'
      : 'deliveries.search',
  );
  const apply = () => onChange({ q: search.trim() || undefined });
  return (
    <form
      role='search'
      onSubmit={(event: FormEvent) => {
        event.preventDefault();
        apply();
      }}
      className={cn('relative', className)}
    >
      <SearchIcon
        aria-hidden
        className='pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground'
      />
      <Input
        ref={searchRef}
        className='pr-8 pl-8'
        aria-label={label}
        placeholder={label}
        value={search}
        onChange={(event) => onSearchChange(event.target.value)}
        onBlur={() => {
          if ((filter.q ?? '') !== search.trim()) apply();
        }}
      />
      {search ? (
        <Button
          type='button'
          variant='ghost'
          size='icon-xs'
          className='absolute top-1/2 right-1.5 -translate-y-1/2'
          aria-label={t('deliveries.clearSearch')}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => {
            onSearchChange('');
            onChange({ q: undefined });
          }}
        >
          <XIcon />
        </Button>
      ) : null}
    </form>
  );
}

/** One filter as a select; "All" reads as no value. */
function FilterSelect({
  label,
  value,
  all,
  shown,
  options,
  className,
  onSelect,
}: {
  readonly label: string;
  readonly value: string | undefined;
  /** The wording of "All". */
  readonly all: string;
  /** The wording of the chosen value. */
  readonly shown: ReactNode;
  readonly options: readonly {
    readonly value: string;
    readonly label: ReactNode;
  }[];
  readonly className: string;
  readonly onSelect: (value: string | undefined) => void;
}): ReactElement {
  return (
    <Select
      value={value ?? ALL}
      onValueChange={(next) =>
        onSelect(!next || next === ALL ? undefined : next)
      }
    >
      <SelectTrigger aria-label={label} className={className}>
        <SelectValue>{value ? shown : all}</SelectValue>
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={ALL}>{all}</SelectItem>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function OutcomeSelect({
  filter,
  onChange,
  className,
}: FieldProps): ReactElement {
  const { t } = useNotificationText();
  return (
    <FilterSelect
      label={t('deliveries.outcome')}
      value={filter.status}
      all={t('deliveries.all')}
      shown={filter.status && t(`deliveries.outcomes.${filter.status}`)}
      options={OUTCOMES.map((outcome) => ({
        value: outcome,
        label: t(`deliveries.outcomes.${outcome}`),
      }))}
      className={className}
      onSelect={(status) =>
        onChange(outcomeChange(status as DeliveriesFilter['status']))
      }
    />
  );
}

function OutcomeTabs({
  filter,
  onChange,
}: DeliveriesToolbarProps): ReactElement {
  const { t } = useNotificationText();
  return (
    <Tabs
      className='min-w-0'
      value={filter.status ?? ALL}
      onValueChange={(next) =>
        onChange(
          outcomeChange(
            next === ALL ? undefined : (next as DeliveriesFilter['status']),
          ),
        )
      }
    >
      <div className='max-w-full overflow-x-auto'>
        <TabsList aria-label={t('deliveries.outcome')}>
          <TabsTrigger className='flex-none px-2.5' value={ALL}>
            {t('deliveries.all')}
          </TabsTrigger>
          {OUTCOMES.map((outcome) => (
            <TabsTrigger
              className='flex-none px-2.5'
              key={outcome}
              value={outcome}
            >
              {t(`deliveries.outcomes.${outcome}`)}
            </TabsTrigger>
          ))}
        </TabsList>
      </div>
    </Tabs>
  );
}

function ChannelSelect({
  filter,
  channels,
  onChange,
  className,
}: FieldProps): ReactElement {
  const { t } = useNotificationText();
  const display = useChannelTypeDisplay();
  return (
    <FilterSelect
      label={t('deliveries.channel')}
      value={filter.channel}
      all={t('deliveries.allChannels')}
      shown={filter.channel}
      options={channels.map((channel) => ({
        value: channel.name,
        label: (
          <>
            {display.typeName(channel)} ({channel.name})
          </>
        ),
      }))}
      className={className}
      onSelect={(channel) => onChange({ channel })}
    />
  );
}

function KindSelect({
  filter,
  kinds,
  onChange,
  className,
}: FieldProps): ReactElement {
  const { t, text } = useNotificationText();
  const chosen = kinds.find((kind) => kind.id === filter.kind);
  return (
    <FilterSelect
      label={t('deliveries.kind')}
      value={filter.kind}
      all={t('deliveries.allKinds')}
      shown={chosen ? text(chosen.name) : filter.kind}
      options={kinds.map((kind) => ({
        value: kind.id,
        label: text(kind.name),
      }))}
      className={className}
      onSelect={(kind) => onChange({ kind })}
    />
  );
}

/** "All" is a range of its own here, unlike in the other filters: leaving it out means the default range. */
function RangeSelect({ view, onChange, className }: FieldProps): ReactElement {
  const { t } = useNotificationText();
  return (
    <Select
      value={view.range}
      onValueChange={(value) => onChange({ range: value ?? undefined })}
    >
      <SelectTrigger aria-label={t('deliveries.time')} className={className}>
        <SelectValue>{t(`deliveries.ranges.${view.range}`)}</SelectValue>
      </SelectTrigger>
      <SelectContent>
        {DELIVERY_RANGES.map((value) => (
          <SelectItem key={value} value={value}>
            {t(`deliveries.ranges.${value}`)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
