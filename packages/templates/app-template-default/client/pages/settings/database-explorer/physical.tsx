import type {
  DatabaseExplorerClient,
  PhysicalCollectionDetail,
} from '@nocobase/app-plugin-database-explorer/client';
import { useTranslation } from '@nocobase/i18n/client';
import { useEffect, useRef, type ReactElement } from 'react';
import { LoadingLine, Recovery, StatusLine } from './feedback.js';
import { withKeys, type PhysicalSchema } from './model.js';
import {
  describeFailure,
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

type Column = PhysicalSchema['columns'][number];
type ForeignKey = PhysicalSchema['foreignKeys'][number];
type Index = PhysicalSchema['indexes'][number];

/**
 * The table or view as the database stores it. Mounted only when the person
 * asks for it: reading it is a full inspection of its own, which the logical
 * definition shown first does not need.
 */
export function PhysicalView({
  client,
  connection,
  table,
  refreshCount,
  onReadingChange,
}: {
  client: DatabaseExplorerClient;
  connection: string;
  table: string;
  /** Changes when the page's Refresh button is pressed. */
  refreshCount: number;
  /** Told whether the physical structure is being read. */
  onReadingChange: ReportReading;
}): ReactElement {
  const { t } = useTranslation();
  const detail = useRead<PhysicalCollectionDetail>(
    `${connection}\n${table}`,
    ({ signal, refresh }) =>
      client.physicalCollection(connection, table, { signal, refresh }),
  );
  const { reload } = detail;
  useReportReading(onReadingChange, 'physical', detail.status === 'loading');
  const seenRefresh = useRef(refreshCount);
  useEffect(() => {
    if (seenRefresh.current === refreshCount) return;
    seenRefresh.current = refreshCount;
    reload();
  }, [refreshCount, reload]);

  if (detail.status === 'loading')
    return <LoadingLine label={t('databaseExplorer.physical.loading')} />;
  if (detail.status === 'error') {
    const failure = describeFailure(detail.error);
    return (
      <div className='flex flex-col items-center gap-2 pb-4'>
        <StatusLine notice={failure} />
        <Recovery failure={failure} onRetry={reload} />
      </div>
    );
  }
  const schema = detail.data.schema.physical;
  return <PhysicalSections schema={schema} t={t} />;
}

const ACTIONS: Readonly<Record<string, string>> = {
  noAction: 'NO ACTION',
  restrict: 'RESTRICT',
  cascade: 'CASCADE',
  setNull: 'SET NULL',
  setDefault: 'SET DEFAULT',
};

function PhysicalSections({
  schema,
  t,
}: {
  schema: PhysicalSchema;
  t: Translate;
}): ReactElement {
  const primary = new Set(schema.primaryKey?.columns ?? []);
  // Every unique constraint is listed by its own name, including one an index backs: the index row names the
  // index, which need not share the constraint's name, and a table with only named unique keys would otherwise
  // show no constraints at all.
  const uniqueConstraints = schema.uniqueConstraints;
  return (
    <div>
      <Section
        title={t('databaseExplorer.physical.columns')}
        count={schema.columns.length}
      >
        <ItemList label={t('databaseExplorer.physical.columns')}>
          {schema.columns.map((column) => (
            <ColumnItem
              key={column.columnName}
              column={column}
              primary={primary.has(column.columnName)}
              t={t}
            />
          ))}
        </ItemList>
      </Section>
      {schema.foreignKeys.length ? (
        <Section
          title={t('databaseExplorer.physical.foreignKeys')}
          count={schema.foreignKeys.length}
        >
          <ItemList label={t('databaseExplorer.physical.foreignKeys')}>
            {withKeys(
              schema.foreignKeys,
              (key) => `${key.name ?? ''}:${key.columns.join(',')}`,
            ).map(({ key, item }) => (
              <ForeignKeyItem key={key} foreignKey={item} />
            ))}
          </ItemList>
        </Section>
      ) : null}
      {schema.indexes.length ? (
        <Section
          title={t('databaseExplorer.physical.indexes')}
          count={schema.indexes.length}
        >
          <ItemList label={t('databaseExplorer.physical.indexes')}>
            {withKeys(schema.indexes, (index) => index.name).map(
              ({ key, item }) => (
                <IndexItem key={key} index={item} t={t} />
              ),
            )}
          </ItemList>
        </Section>
      ) : null}
      {uniqueConstraints.length || schema.checkConstraints.length ? (
        <Section
          title={t('databaseExplorer.physical.constraints')}
          count={uniqueConstraints.length + schema.checkConstraints.length}
        >
          <ItemList label={t('databaseExplorer.physical.constraints')}>
            {withKeys(
              uniqueConstraints,
              (constraint) =>
                `unique:${constraint.name ?? ''}:${constraint.columns.join(',')}`,
            ).map(({ key, item: constraint }) => (
              <Item
                key={key}
                name={constraint.name ?? `(${constraint.columns.join(', ')})`}
                tags={<Tag tone='key'>UNIQUE</Tag>}
                detail={
                  constraint.name ? `(${constraint.columns.join(', ')})` : null
                }
              />
            ))}
            {withKeys(
              schema.checkConstraints,
              (constraint) =>
                `check:${constraint.name ?? ''}:${constraint.expression}`,
            ).map(({ key, item: constraint }) => (
              <Item
                key={key}
                name={constraint.name ?? constraint.expression}
                tags={<Tag tone='caution'>CHECK</Tag>}
                detail={constraint.name ? constraint.expression : null}
              />
            ))}
          </ItemList>
        </Section>
      ) : null}
      {schema.viewDefinition ? (
        <SqlSection
          title={t('databaseExplorer.sql.viewDefinition')}
          sql={schema.viewDefinition}
        />
      ) : null}
    </div>
  );
}

function ColumnItem({
  column,
  primary,
  t,
}: {
  column: Column;
  primary: boolean;
  t: Translate;
}): ReactElement {
  const facts = [
    column.default
      ? `DEFAULT ${column.default.expression}`
      : t('databaseExplorer.physical.noDefault'),
    column.generated?.expression
      ? `GENERATED ${column.generated.expression}`
      : undefined,
    column.comment,
  ].filter(Boolean);
  return (
    <Item
      name={column.columnName}
      tags={
        <>
          <Tag mono>{column.nativeType}</Tag>
          {primary ? (
            <Tag tone='key'>{t('databaseExplorer.primaryKey')}</Tag>
          ) : null}
          <Tag tone={column.nullable ? 'plain' : 'key'}>
            {column.nullable
              ? t('databaseExplorer.nullableTag.yes')
              : 'NOT NULL'}
          </Tag>
          {column.autoIncrement ? (
            <Tag>{t('databaseExplorer.attribute.autoIncrement')}</Tag>
          ) : null}
        </>
      }
      detail={facts.join(' · ')}
    />
  );
}

function ForeignKeyItem({
  foreignKey,
}: {
  foreignKey: ForeignKey;
}): ReactElement {
  const target = foreignKey.referencedCollection;
  const actions = [
    foreignKey.onDelete
      ? `ON DELETE ${ACTIONS[foreignKey.onDelete] ?? foreignKey.onDelete}`
      : undefined,
    foreignKey.onUpdate
      ? `ON UPDATE ${ACTIONS[foreignKey.onUpdate] ?? foreignKey.onUpdate}`
      : undefined,
  ].filter(Boolean);
  const path = `(${foreignKey.columns.join(', ')}) → ${target.tableName}(${foreignKey.referencedColumns.join(', ')})`;
  return (
    <Item
      name={foreignKey.name ?? path}
      tags={foreignKey.name ? <Tag mono>{path}</Tag> : null}
      detail={actions.join(' · ')}
    />
  );
}

function IndexItem({ index, t }: { index: Index; t: Translate }): ReactElement {
  const constraints = [
    ...(index.backsConstraints ?? []),
    ...(index.backsConstraint ? [index.backsConstraint] : []),
  ];
  const keys = index.keys.map((key) =>
    [
      key.columnName ?? key.expression,
      key.order === 'desc' ? 'DESC' : undefined,
    ]
      .filter(Boolean)
      .join(' '),
  );
  return (
    <Item
      name={index.name}
      tags={
        <>
          {index.method ? <Tag mono>{index.method}</Tag> : null}
          {constraints.some((reference) => reference.kind === 'primaryKey') ? (
            <Tag tone='key'>{t('databaseExplorer.primaryKey')}</Tag>
          ) : null}
          {index.unique ? (
            <Tag tone='key'>{t('databaseExplorer.attribute.unique')}</Tag>
          ) : null}
          {/* PostgreSQL reports a partial index by its predicate alone. */}
          {index.partial || index.predicate ? (
            <Tag tone='caution'>{t('databaseExplorer.index.partial')}</Tag>
          ) : null}
          {index.valid === undefined ? null : (
            <Tag tone={index.valid ? 'plain' : 'caution'}>
              {t(`databaseExplorer.index.${index.valid ? 'valid' : 'invalid'}`)}
            </Tag>
          )}
        </>
      }
      detail={[
        `(${keys.join(', ')})`,
        index.predicate ? `WHERE ${index.predicate}` : undefined,
      ]
        .filter(Boolean)
        .join(' ')}
    />
  );
}
