import type {
  CollectionDetail,
  CollectionEntry,
  DatabaseExplorerClient,
} from '@nocobase/app-plugin-database-explorer/client';
import { ListNoResults } from '@nocobase/app-client';
import { useTranslation } from '@nocobase/i18n/client';
import {
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  KeyRound,
  Search,
  X,
} from 'lucide-react';
import { cn } from 'cn';
import { useEffect, useMemo, useRef, type ReactElement } from 'react';
import { Link } from 'react-router';
import { Badge } from '#components/ui/badge';
import { buttonVariants } from '#components/ui/button';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '#components/ui/collapsible';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '#components/ui/input-group';
import { Skeleton } from '#components/ui/skeleton';
import { Tabs, TabsList, TabsTrigger } from '#components/ui/tabs';
import { EmptyNotice, FailureNotice } from './feedback.js';
import {
  constraintRows,
  fieldMatches,
  fieldRows,
  indexRows,
  isRelationType,
  viewSql,
  warningNotes,
  withKeys,
  type FieldAttribute,
  type FieldRow,
  type WarningNote,
} from './model.js';
import { Name } from './name.js';
import { PhysicalView } from './physical.js';
import {
  describeFailure,
  isReading,
  useElementWidth,
  useRead,
  useReportReading,
  type ReportReading,
} from './read.js';
import {
  Item,
  ItemList,
  Section,
  SqlSection,
  Tag,
  type Translate,
} from './structure.js';

/**
 * From this panel width the fields show as a table; below it, as stacked
 * blocks. Measured on the panel itself, because a navigation sidebar or an
 * assistant beside it leaves the panel narrow on a wide screen.
 */
const WIDE_PANEL = 560;

export type StructureView = 'logical' | 'physical';

export interface FieldsPanelProps {
  readonly client: DatabaseExplorerClient;
  readonly connection: string;
  /** Whether the connection's database has its own schema level; false for SQLite, MySQL and OceanBase. */
  readonly hasSchemas: boolean;
  readonly table: string;
  /** The table's listing entry, once the list has loaded. */
  readonly entry: CollectionEntry | undefined;
  /** Names of the connection's tables, to link references only to tables that exist. */
  readonly knownTables: ReadonlySet<string> | undefined;
  readonly query: string;
  readonly onQuery: (value: string) => void;
  readonly view: StructureView;
  readonly onView: (view: StructureView) => void;
  /** Changes when the page's Refresh button is pressed. */
  readonly refreshCount: number;
  /** Told whether this table's definition or physical structure is being read. */
  readonly onReadingChange: ReportReading;
  readonly backLink: string;
  readonly tableLink: (name: string) => string;
}

export function FieldsPanel({
  client,
  connection,
  hasSchemas,
  table,
  entry,
  knownTables,
  query,
  onQuery,
  view,
  onView,
  refreshCount,
  onReadingChange,
  backLink,
  tableLink,
}: FieldsPanelProps): ReactElement {
  const { t } = useTranslation();
  const [panelRef, width] = useElementWidth();
  const wide = width === undefined || width >= WIDE_PANEL;
  // The panel is keyed by connection and table, so this read belongs to one table for its whole life.
  const detail = useRead<CollectionDetail>(
    `${connection}\n${table}`,
    ({ signal, refresh }) =>
      client.collection(connection, table, { signal, refresh }),
  );
  const { reload } = detail;
  useReportReading(onReadingChange, 'fields', isReading(detail));
  const seenRefresh = useRef(refreshCount);
  useEffect(() => {
    if (seenRefresh.current === refreshCount) return;
    seenRefresh.current = refreshCount;
    reload();
  }, [refreshCount, reload]);

  const definition =
    detail.status === 'ready' ? detail.data.collection.collection : undefined;
  const rows = useMemo(
    () => (definition ? fieldRows(definition) : []),
    [definition],
  );
  const matched = useMemo(
    () => rows.filter((row) => fieldMatches(query, row)),
    [rows, query],
  );
  const failure =
    detail.status === 'error' ? describeFailure(detail.error) : undefined;
  const title = definition?.title ?? entry?.title;
  const kind = definition?.kind ?? entry?.kind ?? 'table';
  const tableName = entry?.tableName;
  // The schema comes from the listing, or from the definition when the page opened on a link before the list loaded.
  const schemaName = entry?.schema ?? definition?.db?.schema;
  const schema = hasSchemas ? schemaName || undefined : undefined;
  const description = definition?.description ?? entry?.description;
  const comment = definition?.db?.comment;

  return (
    <section
      ref={panelRef}
      aria-labelledby='database-explorer-fields-heading'
      // Clipping only where the panel scrolls inside itself: on a narrow page the
      // back bar and column headings stick to the page, which clipping would stop.
      className='flex min-w-0 flex-col lg:min-h-0 lg:overflow-hidden'
    >
      {/* On a narrow screen the way back to the tables stays in view while the fields scroll. */}
      <div className='sticky top-0 z-20 flex h-11 items-center gap-2 border-b bg-card px-2 lg:hidden'>
        <Link
          to={backLink}
          className={cn(
            buttonVariants({ variant: 'ghost', size: 'sm' }),
            'shrink-0',
          )}
        >
          <ArrowLeft aria-hidden='true' />
          {t('databaseExplorer.backToTables')}
        </Link>
        <span
          aria-hidden='true'
          className='min-w-0 truncate text-sm text-muted-foreground'
        >
          {title ?? table}
        </span>
      </div>
      <header className='flex shrink-0 flex-wrap items-start gap-x-4 gap-y-3 border-b p-4'>
        <div className='flex min-w-0 flex-1 basis-60 flex-col gap-2'>
          <div className='flex min-w-0 flex-wrap items-center gap-2'>
            <h2
              id='database-explorer-fields-heading'
              tabIndex={-1}
              className='font-heading text-base font-semibold wrap-anywhere outline-none focus-visible:ring-3 focus-visible:ring-ring/50'
            >
              <Name value={title ?? table} />
            </h2>
            {/* ui-component-exception: labels the object kind beside its name, not a status */}
            <Badge variant='outline'>
              {t(`databaseExplorer.kind.${kind}`, { defaultValue: kind })}
            </Badge>
          </div>
          <dl className='flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground'>
            <Meta label={t('databaseExplorer.collectionName')} value={table} />
            {tableName && tableName !== table ? (
              <Meta label={t('databaseExplorer.tableName')} value={tableName} />
            ) : null}
            {schema ? (
              <Meta label={t('databaseExplorer.schema')} value={schema} />
            ) : null}
          </dl>
          {description || comment ? (
            <div className='flex flex-col gap-1 text-sm text-muted-foreground'>
              {description ? (
                <p className='wrap-anywhere'>{description}</p>
              ) : null}
              {comment && comment !== description ? (
                <p className='wrap-anywhere'>
                  <span className='text-xs'>
                    {t('databaseExplorer.tableComment')}
                  </span>{' '}
                  {comment}
                </p>
              ) : null}
            </div>
          ) : null}
        </div>
        <Tabs
          value={view}
          onValueChange={(value) => onView(value as StructureView)}
          className='shrink-0'
        >
          <TabsList aria-label={t('databaseExplorer.structureView')}>
            <TabsTrigger value='logical' className='px-2.5'>
              {t('databaseExplorer.view.logical')}
            </TabsTrigger>
            <TabsTrigger value='physical' className='px-2.5'>
              {t('databaseExplorer.view.physical')}
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </header>

      {view === 'physical' ? (
        <div className='lg:min-h-0 lg:flex-1 lg:overflow-y-auto'>
          <PhysicalView
            client={client}
            connection={connection}
            table={table}
            refreshCount={refreshCount}
            onReadingChange={onReadingChange}
          />
        </div>
      ) : detail.status === 'loading' ? (
        <FieldsPlaceholder />
      ) : detail.status === 'error' || !definition ? (
        <FailureNotice
          failure={failure ?? 'failed'}
          retrying={isReading(detail)}
          onRetry={reload}
        />
      ) : (
        <LogicalView
          t={t}
          table={table}
          rows={rows}
          matched={matched}
          query={query}
          onQuery={onQuery}
          notes={warningNotes(detail.data.collection.warnings)}
          wide={wide}
          definition={definition}
          knownTables={knownTables}
          tableLink={tableLink}
        />
      )}
    </section>
  );
}

function LogicalView({
  t,
  table,
  rows,
  matched,
  query,
  onQuery,
  notes,
  wide,
  definition,
  knownTables,
  tableLink,
}: {
  t: Translate;
  table: string;
  rows: readonly FieldRow[];
  matched: readonly FieldRow[];
  query: string;
  onQuery: (value: string) => void;
  notes: readonly WarningNote[];
  wide: boolean;
  definition: CollectionDetail['collection']['collection'];
  knownTables: ReadonlySet<string> | undefined;
  tableLink: (name: string) => string;
}): ReactElement {
  const searchRef = useRef<HTMLInputElement>(null);
  const clearSearch = () => {
    onQuery('');
    searchRef.current?.focus();
  };
  // Without any field there is nothing to search or count.
  const bare = !rows.length && !query.trim();
  const indexes = indexRows(definition);
  const constraints = constraintRows(definition);
  const sql = viewSql(definition);
  const cell = { t, knownTables, tableLink };
  return (
    <>
      {bare && !notes.length ? null : (
        <Collapsible className='shrink-0 border-b'>
          <div className='flex flex-wrap items-center gap-3 px-4 py-3'>
            {bare ? null : (
              <InputGroup className='w-full sm:max-w-sm'>
                <InputGroupAddon>
                  <Search aria-hidden='true' />
                </InputGroupAddon>
                <InputGroupInput
                  ref={searchRef}
                  type='search'
                  aria-label={t('databaseExplorer.searchFields')}
                  placeholder={t('databaseExplorer.searchFields')}
                  value={query}
                  onChange={(event) => onQuery(event.target.value)}
                />
                {query ? (
                  <InputGroupAddon align='inline-end'>
                    <InputGroupButton
                      // A larger target on touch screens, where the small one is hard to hit.
                      size='icon-xs'
                      className='max-sm:size-8'
                      aria-label={t('databaseExplorer.clearSearch')}
                      title={t('databaseExplorer.clearSearch')}
                      onClick={clearSearch}
                    >
                      <X />
                    </InputGroupButton>
                  </InputGroupAddon>
                ) : null}
              </InputGroup>
            )}
            {matched.length ? (
              <p
                role='status'
                aria-live='polite'
                className='text-xs text-muted-foreground sm:ml-auto'
              >
                {query.trim()
                  ? t('databaseExplorer.fieldsMatched', {
                      count: matched.length,
                      total: rows.length,
                    })
                  : t('databaseExplorer.fieldCount', { count: rows.length })}
              </p>
            ) : null}
            {notes.length ? (
              <CollapsibleTrigger className='flex items-center gap-1 rounded-md text-xs text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 [&[data-panel-open]>svg]:rotate-90'>
                <ChevronRight
                  aria-hidden='true'
                  className='size-3.5 shrink-0 transition-transform'
                />
                {t('databaseExplorer.warnings', { count: notes.length })}
              </CollapsibleTrigger>
            ) : null}
          </div>
          {notes.length ? (
            <CollapsibleContent>
              <div className='max-h-40 overflow-y-auto border-t bg-muted/30 px-4 py-3 text-xs text-muted-foreground'>
                <p className='mb-2'>
                  {t('databaseExplorer.warningDescription')}
                </p>
                <ul className='list-disc pl-4 wrap-anywhere'>
                  {withKeys(
                    notes.map((note) => noteText(t, note)),
                    (text) => text,
                  ).map(({ key, item }) => (
                    <li key={key}>{item}</li>
                  ))}
                </ul>
              </div>
            </CollapsibleContent>
          ) : null}
        </Collapsible>
      )}
      <div className='lg:min-h-0 lg:flex-1 lg:overflow-y-auto'>
        {bare ? (
          <EmptyNotice notice='noFields' />
        ) : !matched.length ? (
          <ListNoResults density='inline' onClear={clearSearch} />
        ) : wide ? (
          <FieldTable table={table} rows={matched} {...cell} />
        ) : (
          <FieldList table={table} rows={matched} {...cell} />
        )}
        {indexes.length ? (
          <Section title={t('databaseExplorer.indexes')} count={indexes.length}>
            <ItemList label={t('databaseExplorer.indexes')}>
              {withKeys(
                indexes,
                (index) => `${index.name ?? ''}:${index.keys.join(',')}`,
              ).map(({ key, item: index }) => (
                <Item
                  key={key}
                  name={index.name ?? `(${index.keys.join(', ')})`}
                  tags={
                    <>
                      {index.method ? <Tag mono>{index.method}</Tag> : null}
                      {index.unique ? (
                        <Tag tone='key'>
                          {t('databaseExplorer.attribute.unique')}
                        </Tag>
                      ) : null}
                      {index.partial ? (
                        <Tag tone='caution'>
                          {t('databaseExplorer.index.partial')}
                        </Tag>
                      ) : null}
                    </>
                  }
                  detail={[
                    index.name ? `(${index.keys.join(', ')})` : undefined,
                    index.predicate ? `WHERE ${index.predicate}` : undefined,
                  ]
                    .filter(Boolean)
                    .join(' ')}
                />
              ))}
            </ItemList>
          </Section>
        ) : null}
        {constraints.length ? (
          <Section
            title={t('databaseExplorer.constraints')}
            count={constraints.length}
          >
            <ItemList label={t('databaseExplorer.constraints')}>
              {withKeys(
                constraints,
                (constraint) =>
                  `${constraint.kind}:${constraint.name ?? ''}:${constraint.detail}`,
              ).map(({ key, item: constraint }) => (
                <Item
                  key={key}
                  name={
                    <span className='inline-flex flex-wrap items-center gap-2'>
                      <Tag
                        tone={constraint.kind === 'unique' ? 'key' : 'caution'}
                      >
                        {constraint.kind === 'unique' ? 'UNIQUE' : 'CHECK'}
                      </Tag>
                      {constraint.name ?? null}
                    </span>
                  }
                  detail={constraint.detail}
                />
              ))}
            </ItemList>
          </Section>
        ) : null}
        {sql ? (
          <SqlSection
            title={t('databaseExplorer.sql.viewDefinition')}
            sql={sql}
          />
        ) : null}
      </div>
    </>
  );
}

function noteText(t: Translate, note: WarningNote): string {
  if (!note.kind) return note.message;
  const aspect = note.aspect
    ? t(`databaseExplorer.aspect.${note.aspect}`, { defaultValue: note.aspect })
    : t('databaseExplorer.aspect.unknown');
  return t(`databaseExplorer.warning.${note.kind}`, { aspect });
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div className='flex min-w-0 gap-1'>
      <dt>{label}</dt>
      <dd className='font-mono text-foreground wrap-break-word'>
        <Name value={value} />
      </dd>
    </div>
  );
}

interface CellProps {
  readonly t: Translate;
  readonly knownTables: ReadonlySet<string> | undefined;
  readonly tableLink: (name: string) => string;
}

interface FieldCellProps extends CellProps {
  readonly row: FieldRow;
}

function FieldName({ row, t }: FieldCellProps): ReactElement {
  const note = [row.title, row.description].filter(Boolean).join(' · ');
  return (
    <>
      <div className='flex flex-wrap items-center gap-x-2 gap-y-1'>
        <span className='min-w-0 font-medium wrap-break-word'>
          <Name value={row.name} />
        </span>
        {row.primaryKey ? (
          // ui-component-exception: a field marker (primary key), not a status or other enumerated value
          <Badge variant='secondary' data-size='sm'>
            <KeyRound aria-hidden='true' />
            {t('databaseExplorer.primaryKey')}
          </Badge>
        ) : null}
      </div>
      {note ? (
        <span className='mt-0.5 block text-xs text-muted-foreground wrap-anywhere'>
          {note}
        </span>
      ) : null}
    </>
  );
}

function attributeText(t: Translate, attribute: FieldAttribute): string {
  switch (attribute.kind) {
    case 'default':
      return t('databaseExplorer.attribute.default', {
        value: attribute.value,
      });
    case 'length':
    case 'precision':
      return t(`databaseExplorer.attribute.${attribute.kind}`, {
        value: attribute.value,
      });
    case 'values':
      return t('databaseExplorer.attribute.values', {
        count: attribute.values.length,
      });
    default:
      return t(`databaseExplorer.attribute.${attribute.kind}`);
  }
}

function FieldType({
  row,
  t,
  align = 'start',
}: FieldCellProps & { align?: 'start' | 'end' }): ReactElement {
  const showNative =
    row.nativeType !== undefined &&
    row.nativeType.toLocaleLowerCase() !== row.type.toLocaleLowerCase();
  return (
    <div
      className={cn(
        'flex flex-col gap-1',
        align === 'end' ? 'items-end text-right' : 'items-start',
      )}
    >
      <span
        className={cn(
          'flex flex-wrap items-baseline gap-x-2 gap-y-0.5',
          align === 'end' && 'justify-end',
        )}
      >
        <code className='font-mono text-xs wrap-anywhere'>{row.type}</code>
        {showNative ? (
          <span className='font-mono text-xs text-muted-foreground wrap-anywhere'>
            {row.nativeType}
          </span>
        ) : null}
      </span>
      {align === 'start' ? <Attributes row={row} t={t} /> : null}
    </div>
  );
}

function Attributes({ row, t }: { row: FieldRow; t: Translate }) {
  if (!row.attributes.length) return null;
  return (
    <span className='flex flex-wrap gap-1'>
      {row.attributes.map((attribute) => (
        <Tag
          key={attribute.kind}
          mono={attribute.kind === 'default'}
          tone={attribute.kind === 'unique' ? 'key' : 'plain'}
          title={
            attribute.kind === 'values'
              ? attribute.values.join(', ')
              : undefined
          }
        >
          {attributeText(t, attribute)}
        </Tag>
      ))}
    </span>
  );
}

/** Yes or No only when the definition says so; otherwise that it was not reported, never a guess. */
function FieldNullable({ row, t }: FieldCellProps): ReactElement {
  if (row.relation)
    return (
      <span
        className='text-muted-foreground'
        title={t('databaseExplorer.relationNullable')}
      >
        {t('databaseExplorer.notApplicable')}
      </span>
    );
  return row.nullable === undefined ? (
    <span className='text-muted-foreground'>
      {t('databaseExplorer.notReported')}
    </span>
  ) : (
    <>{t(`databaseExplorer.${row.nullable ? 'yes' : 'no'}`)}</>
  );
}

function FieldReferences({
  row,
  t,
  knownTables,
  tableLink,
}: FieldCellProps): ReactElement {
  if (!row.references.length)
    return (
      <span className='text-muted-foreground'>
        <span aria-hidden='true'>—</span>
        <span className='sr-only'>{t('databaseExplorer.none')}</span>
      </span>
    );
  return (
    <ul className='flex flex-col gap-1'>
      {withKeys(
        row.references,
        // Two foreign keys may name the same table and fields; repeats are numbered.
        (reference) =>
          `${reference.relation ?? ''}:${reference.collection}:${reference.fields?.join(',') ?? ''}`,
      ).map(({ key, item: reference }) => (
        <li key={key} className='wrap-anywhere'>
          {knownTables?.has(reference.collection) ? (
            <Link
              to={tableLink(reference.collection)}
              className='rounded-sm font-medium text-foreground underline-offset-4 outline-none hover:underline focus-visible:underline focus-visible:ring-3 focus-visible:ring-ring/50'
            >
              <Name value={reference.collection} />
            </Link>
          ) : (
            <span className='font-medium'>
              <Name value={reference.collection} />
            </span>
          )}
          {reference.fields?.length ? (
            <span className='text-muted-foreground'>
              .{reference.fields.join(', ')}
            </span>
          ) : null}
          {reference.relation ? (
            <span className='ml-2 inline-flex align-middle'>
              <Tag>
                {isRelationType(reference.relation)
                  ? t(`databaseExplorer.relation.${reference.relation}`)
                  : reference.relation}
              </Tag>
            </span>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

/** Rows shaped like the fields that are loading, so switching tables keeps the panel's size instead of collapsing it. */
function FieldsPlaceholder(): ReactElement {
  const { t } = useTranslation();
  return (
    <div
      role='status'
      aria-busy='true'
      className='flex min-h-64 flex-col gap-3 p-4'
    >
      <span className='sr-only'>{t('databaseExplorer.loading')}</span>
      <Skeleton aria-hidden='true' className='h-8 w-full sm:max-w-xs' />
      {['w-2/3', 'w-1/2', 'w-3/5', 'w-2/5', 'w-4/5'].map((width) => (
        <Skeleton key={width} aria-hidden='true' className={cn('h-5', width)} />
      ))}
    </div>
  );
}

const HEAD = 'h-12 px-3 text-left align-middle font-semibold text-foreground';
const CELL = 'px-3 py-2.5 align-top';

function FieldTable({
  table,
  rows,
  ...cell
}: CellProps & {
  table: string;
  rows: readonly FieldRow[];
}): ReactElement {
  const { t } = cell;
  // A plain table rather than the Table primitive, whose own horizontal scroll
  // container would keep the column headings from sticking to the scrolling
  // panel. Its headings carry the primitive's slot, so they take the shared
  // table heading style.
  return (
    <table
      aria-label={t('databaseExplorer.fieldsOf', { table })}
      className='w-full table-fixed text-sm'
    >
      {/* On a narrow page the headings stick below the back bar (h-11); in the panel, to its top. */}
      {/* ui-component-exception: the sticky header draws its bottom border as an inset shadow in the border token, since a sticky row loses its border */}
      <thead
        data-slot='table-header'
        className='sticky top-11 z-10 bg-hover shadow-[inset_0_-1px_0_var(--border)] lg:top-0'
      >
        <tr>
          <th
            data-slot='table-head'
            scope='col'
            className={cn(HEAD, 'w-[34%]')}
          >
            {t('databaseExplorer.column.field')}
          </th>
          <th
            data-slot='table-head'
            scope='col'
            className={cn(HEAD, 'w-[31%]')}
          >
            {t('databaseExplorer.column.type')}
          </th>
          <th data-slot='table-head' scope='col' className={cn(HEAD, 'w-28')}>
            {t('databaseExplorer.column.nullable')}
          </th>
          <th data-slot='table-head' scope='col' className={HEAD}>
            {t('databaseExplorer.column.references')}
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr
            key={row.name}
            className='border-b last:border-b-0 hover:bg-hover'
          >
            <td className={CELL}>
              <FieldName row={row} {...cell} />
            </td>
            <td className={CELL}>
              <FieldType row={row} {...cell} />
            </td>
            <td className={CELL}>
              <FieldNullable row={row} {...cell} />
            </td>
            <td className={CELL}>
              <FieldReferences row={row} {...cell} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** A narrow panel's field nullability as one short tag; relation fields have none to show. */
function NullableTag({ row, t }: { row: FieldRow; t: Translate }) {
  if (row.relation) return null;
  const state =
    row.nullable === undefined ? 'unknown' : row.nullable ? 'yes' : 'no';
  return (
    <span className={cn(state === 'no' && 'text-foreground')}>
      {t(`databaseExplorer.nullableTag.${state}`)}
    </span>
  );
}

/**
 * The narrow form of the table: per field its name and type, then only what
 * applies to it — so a long table stays scannable without sideways scrolling.
 */
function FieldList({
  table,
  rows,
  ...cell
}: CellProps & {
  table: string;
  rows: readonly FieldRow[];
}): ReactElement {
  const { t } = cell;
  return (
    <ul
      aria-label={t('databaseExplorer.fieldsOf', { table })}
      className='flex flex-col'
    >
      {rows.map((row) => (
        <li
          key={row.name}
          className='flex flex-col gap-1.5 border-b px-4 py-2.5 last:border-b-0'
        >
          <div className='flex items-start justify-between gap-3'>
            <div className='min-w-0'>
              <FieldName row={row} {...cell} />
            </div>
            <div className='max-w-[45%] shrink-0'>
              <span className='sr-only'>
                {t('databaseExplorer.column.type')}
              </span>
              <FieldType row={row} {...cell} align='end' />
            </div>
          </div>
          <div className='flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground'>
            <NullableTag row={row} t={t} />
            <Attributes row={row} t={t} />
            {row.references.length ? (
              <div className='flex min-w-0 items-baseline gap-1'>
                <ArrowRight
                  aria-hidden='true'
                  className='size-3 shrink-0 self-center'
                />
                <span className='sr-only'>
                  {t('databaseExplorer.column.references')}
                </span>
                <FieldReferences row={row} {...cell} />
              </div>
            ) : null}
          </div>
        </li>
      ))}
    </ul>
  );
}
