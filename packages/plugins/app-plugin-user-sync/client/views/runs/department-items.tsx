import { useLocale, useTranslation } from '@nocobase/i18n/client';
import { Building2Icon } from 'lucide-react';
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';

import type { ItemNote, RunItem } from '../../../shared/runs.js';
import { ListFeedback } from '../../components/list-feedback.js';
import { Button } from '../../components/ui/button.js';
import { useLoad, useUserSyncApi } from '../../lib/api.js';
import {
  departmentLines,
  followsParent,
  hasNews,
  onlyNews,
  type DepartmentLine,
} from '../../lib/department-tree.js';
import { describeError } from '../../lib/errors.js';
import { USER_SYNC_NAMESPACE } from '../../namespace.js';
import { ChangeBadge, OutcomeBadge } from './badges.js';
import { DepartmentTable } from './department-table.js';
import { ItemsHeading } from './items-heading.js';
import { Lines } from './run-items.js';
import { useRunText } from './run-text.js';

/** What happens, or happened, to the departments, in the tree they form afterwards. */
export function DepartmentItems({
  runId,
  planVersion,
  onOutdated,
}: {
  readonly runId: string;
  /** The preview to read; omitted once the sync has finished. */
  readonly planVersion?: string;
  readonly onOutdated?: () => void;
}): ReactElement {
  const { t } = useTranslation(USER_SYNC_NAMESPACE);
  const { locale } = useLocale();
  const api = useUserSyncApi();
  const text = useRunText();
  const [all, setAll] = useState(false);
  const list = useLoad(
    () =>
      api.runItems(runId, {
        planVersion,
        kind: 'department',
        page: 1,
        pageSize: 1,
      }),
    JSON.stringify([runId, planVersion]),
  );
  const { data, error } = list;
  useEffect(() => {
    if (error && describeError(error).reason === 'USER_SYNC_PLAN_OUTDATED')
      onOutdated?.();
  }, [error, onOutdated]);

  const lines = useMemo(
    () =>
      data ? departmentLines(data.data, data.meta.root ?? null, locale) : [],
    [data, locale],
  );
  const news = useMemo(() => onlyNews(lines), [lines]);
  const shown = all ? lines : news;
  const preview = planVersion !== undefined;
  const renderCells = useCallback(
    (line: DepartmentLine): readonly [ReactNode, ReactNode] | null =>
      hasNews(line)
        ? [
            <LineChange key='change' line={line} />,
            hasNotes(line) ? (
              <LineNotes key='notes' line={line} preview={preview} />
            ) : null,
          ]
        : null,
    [preview],
  );
  const changed = lines.filter(({ item }) => item?.result).length;
  const unchanged = lines.filter((line) => line.item && !hasNews(line)).length;
  return (
    <section className='space-y-3'>
      <ItemsHeading
        title={t('item.departments')}
        count={data ? changed : undefined}
        description={
          shown.length
            ? t(preview ? 'tree.hint' : 'tree.hintRecord')
            : undefined
        }
      >
        {unchanged ? (
          <Button variant='outline' onClick={() => setAll(!all)}>
            {all
              ? t('tree.showChanged')
              : t('tree.showAll', {
                  count: unchanged,
                  value: text.number(unchanged),
                })}
          </Button>
        ) : null}
      </ItemsHeading>
      {!data ? (
        <ListFeedback
          state={list.loading ? 'loading' : 'failed'}
          placeholder={{ density: 'inline' }}
          onRetry={list.reload}
        />
      ) : shown.length ? (
        <DepartmentTable
          items={shown}
          columns={[
            t(preview ? 'tree.name' : 'item.department'),
            t('tree.change'),
            t('item.notes'),
          ]}
          isMuted={(line) => !hasNews(line)}
          startsFolded={({ children }) =>
            children.every(({ item: { item } }) => item && followsParent(item))
          }
          renderCells={renderCells}
        />
      ) : (
        <ListFeedback
          state='empty'
          placeholder={{
            density: 'inline',
            empty: { icon: <Building2Icon />, title: t('item.empty') },
          }}
        />
      )}
    </section>
  );
}

function LineChange({
  line: { item, container },
}: {
  readonly line: DepartmentLine;
}): ReactElement | null {
  if (container) return <OutcomeBadge outcome='create' />;
  // An existing department that was in the way.
  if (!item) return <ChangeBadge change='renamed' />;
  if (!item.result) return null;
  if (item.result !== 'update') return <OutcomeBadge outcome={item.result} />;
  const fields = item.changes.map(({ field }) => field);
  return fields.length ? (
    <span className='flex flex-wrap gap-1'>
      {fields.includes('name') ? <ChangeBadge change='renamed' /> : null}
      {fields.includes('parent') ? <ChangeBadge change='moved' /> : null}
    </span>
  ) : (
    <OutcomeBadge outcome='update' />
  );
}

/** The renamed department has a line of its own. */
const notesOf = (item: RunItem): readonly ItemNote[] =>
  item.notes.filter(({ code }) => code !== 'DEPARTMENT_RENAMED');

const hasNotes = ({ item, renamed, container }: DepartmentLine): boolean =>
  !!container ||
  !!renamed ||
  (!!item && item.changes.length + notesOf(item).length > 0);

function LineNotes({
  line: { item, renamed, container },
  preview,
}: {
  readonly line: DepartmentLine;
  readonly preview: boolean;
}): ReactElement | null {
  const { t } = useTranslation(USER_SYNC_NAMESPACE);
  const text = useRunText();
  if (container) return <Lines lines={[t('tree.container')]} />;
  if (renamed)
    return (
      <Lines
        lines={[
          t(preview ? 'tree.renames' : 'tree.renamedBefore', {
            name: renamed.from,
            count: renamed.memberCount,
            value: text.number(renamed.memberCount),
          }),
        ]}
      />
    );
  if (!item) return null;
  return (
    <Lines
      lines={[
        ...item.changes.map((change) => text.change(change, 'department')),
        ...notesOf(item).map(text.note),
      ]}
    />
  );
}
