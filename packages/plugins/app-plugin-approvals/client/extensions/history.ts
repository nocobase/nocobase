import { useCallback, useMemo } from 'react';

import { useApprovalFlowsTranslation } from '../lib/i18n.js';

import type {
  ApprovalDocument,
  ApprovalEventView,
  ApprovalTaskView,
} from '../../shared/views.js';
import {
  firstAnswer,
  useApprovalSlots,
  type HistoryExtension,
  type TimelineRow,
  type ValueKind,
} from './slots.js';

type Required<T> = { [K in keyof T]-?: NonNullable<T[K]> };

/** Every extension's history contributions as one: the first that answers wins, sets and tones are merged. */
export type History = Required<HistoryExtension>;

export function combineHistories(
  extensions: readonly HistoryExtension[],
): History | undefined {
  if (!extensions.length) return undefined;
  const first = <R>(
    answer: (extension: HistoryExtension) => R | undefined | null,
    empty: (value: R) => boolean = () => false,
  ): R | undefined => {
    for (const extension of extensions) {
      const value = answer(extension);
      if (value !== undefined && value !== null && !empty(value)) return value;
    }
    return undefined;
  };
  return {
    pending: (event: ApprovalEventView) =>
      extensions.some((extension) => extension.pending?.(event) ?? false),
    seatPeople: (tasks: readonly ApprovalTaskView[]) =>
      first((extension) => extension.seatPeople?.(tasks)),
    signerName: (task: ApprovalTaskView) =>
      first((extension) => extension.signerName?.(task)),
    vacantCaption: (tasks: readonly ApprovalTaskView[]) =>
      first((extension) => extension.vacantCaption?.(tasks)),
    seatLines: (tasks: readonly ApprovalTaskView[]) =>
      first(
        (extension) => extension.seatLines?.(tasks),
        (lines) => lines.length === 0,
      ) ?? [],
    events: Object.assign(
      {},
      ...extensions.map((extension) => extension.events ?? {}),
    ) as History['events'],
    taskStatuses: Object.assign(
      {},
      ...extensions.map((extension) => extension.taskStatuses ?? {}),
    ) as History['taskStatuses'],
    moves: new Set(
      extensions.flatMap((extension) => [...(extension.moves ?? [])]),
    ),
    eventRow: (event: ApprovalEventView, document: ApprovalDocument) =>
      first((extension) => extension.eventRow?.(event, document)) ?? null,
    taskDetails: (
      task: ApprovalTaskView,
      transfer: ApprovalEventView | undefined,
      action: string,
    ): Pick<TimelineRow, 'action' | 'badge'> =>
      first(
        (extension) => extension.taskDetails?.(task, transfer, action),
        (details) => !details.action && !details.badge,
      ) ?? {},
  };
}

/** The history contributions of every installed extension, or `undefined` when none contributes. */
export function useHistory(): History | undefined {
  const { histories } = useApprovalSlots();
  return useMemo(() => combineHistories(histories), [histories]);
}

/**
 * A value's wording: an extension's for a value it introduced (`valueLabels`), otherwise this plugin's
 * (`center.<kind>.<value>`), otherwise the value itself.
 */
export function useValueLabel(): (kind: ValueKind, value: string) => string {
  const { valueLabels } = useApprovalSlots();
  const { t } = useApprovalFlowsTranslation();
  return useCallback(
    (kind: ValueKind, value: string) =>
      firstAnswer(valueLabels, kind, value) ??
      t(`center.${kind}.${value}`, { defaultValue: value }),
    [valueLabels, t],
  );
}
