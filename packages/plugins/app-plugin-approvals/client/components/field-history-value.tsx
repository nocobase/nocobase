import type { ReactElement } from 'react';

import { asRecord } from '#lib/document-history';
import { formatShownValue } from '#lib/format';
import { useApprovalFlowsTranslation } from '#lib/i18n';
import {
  NEW_ROW_ID,
  REMOVED_ROW,
} from '../../shared/definition/field-model.js';
import type { ApprovalFieldView } from '../../shared/views.js';
import { AttachmentField } from './attachment-field.js';

export function FieldHistoryValue({
  field,
  value,
  documentId,
}: {
  field: ApprovalFieldView;
  value: unknown;
  documentId: string;
}): ReactElement {
  const { t, i18n } = useApprovalFlowsTranslation();
  if (field.widget === 'file' || field.widget === 'files')
    return <AttachmentField target={{ documentId }} value={value} />;
  return <>{formatShownValue(t, field, value, i18n.language)}</>;
}

/** Compare the stored whole-field values by the row IDs issued by the approval service. */
export function SubtableHistory({
  field,
  from,
  to,
  documentId,
}: {
  field: ApprovalFieldView;
  from: unknown;
  to: unknown;
  documentId: string;
}): ReactElement | null {
  const rows = (value: unknown) =>
    new Map(
      (Array.isArray(value) ? value : [value]).flatMap((item: unknown) => {
        const row = asRecord(item);
        const key =
          row?.[field.relation?.targetKey ?? 'id'] ?? row?.[NEW_ROW_ID];
        return row && row[REMOVED_ROW] !== true
          ? [
              [
                typeof key === 'string' || typeof key === 'number'
                  ? String(key)
                  : '',
                row,
              ] as const,
            ]
          : [];
      }),
    );
  const before = rows(from);
  const after = rows(to);
  const ids = new Set([...before.keys(), ...after.keys()]);
  const changes = [...ids].flatMap((id) => {
    const previous = before.get(id);
    const next = after.get(id);
    const cells = (field.columns ?? []).flatMap((column) => {
      const left = previous
        ? previous[column.name]
        : column.from
          ? next?.[column.from]
          : undefined;
      const right = next?.[column.name];
      if (JSON.stringify(left) === JSON.stringify(right)) return [];
      const view: ApprovalFieldView = {
        ...column,
        interface: column.type,
        title: column.title ?? column.name,
        permission: 'read',
        ...(column.labels ? { options: { labels: column.labels } } : {}),
      };
      return [{ view, left, right }];
    });
    return cells.length ? [{ id, cells }] : [];
  });
  if (!changes.length) return null;
  return (
    <ol className='grid w-full min-w-0 gap-2'>
      {changes.map(({ id, cells }) => (
        <li key={id} className='grid gap-1 rounded-md border p-2'>
          {cells.map(({ view, left, right }) => (
            <div className='flex flex-wrap gap-x-2' key={view.name}>
              <span className='font-medium'>{view.title}</span>
              <span className='text-muted-foreground'>
                <FieldHistoryValue
                  field={view}
                  value={left}
                  documentId={documentId}
                />
              </span>
              <span aria-hidden>→</span>
              <span>
                <FieldHistoryValue
                  field={view}
                  value={right}
                  documentId={documentId}
                />
              </span>
            </div>
          ))}
        </li>
      ))}
    </ol>
  );
}
