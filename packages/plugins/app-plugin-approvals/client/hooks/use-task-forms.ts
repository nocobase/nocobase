import { useMemo, useState } from 'react';

import type { FormValues } from '#lib/form-values';
import type { ApprovalDocument } from '../../shared/views.js';

const same = (a: unknown, b: unknown): boolean =>
  JSON.stringify(a) === JSON.stringify(b);

const without = <T>(
  record: Record<string, T>,
  key: string,
): Record<string, T> =>
  Object.fromEntries(Object.entries(record).filter(([name]) => name !== key));

/** What the page last showed, to tell when input no longer fits it. */
interface Shown {
  readonly round: string;
  readonly revision: number | undefined;
  readonly severalSteps: boolean;
  /** The values each task's form started from. */
  readonly initials: Record<string, FormValues>;
}

/**
 * What the viewer typed on a document, for each of their tasks. A new round, status or revision, or a changed value,
 * drops it. While the tasks belong to several steps, others act beside the viewer and each step shows its own
 * fields, so there only a new value under one of the fields the viewer changed drops that task's input.
 */
export function useTaskForms(
  document: ApprovalDocument,
  formKey: string,
  severalSteps: boolean,
): {
  readonly initial: FormValues;
  readonly values: FormValues;
  readonly opinion: string;
  readonly errors: Record<string, string>;
  /** A changed field or an opinion that has not been sent. */
  readonly dirty: boolean;
  readonly change: (name: string, value: unknown) => void;
  readonly setOpinion: (value: string) => void;
  readonly setErrors: (errors: Record<string, string>) => void;
} {
  const initial = useMemo<FormValues>(
    () => ({ ...document.values }),
    [document.values],
  );
  /** Only the changed fields, so another view of the document can lie under them. */
  const [drafts, setDrafts] = useState<Record<string, FormValues>>({});
  const [opinions, setOpinions] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const round = JSON.stringify([document.status, document.run?.id]);
  const revision = document.run?.revision;
  const [shown, setShown] = useState<Shown>({
    round,
    revision,
    severalSteps,
    initials: { [formKey]: initial },
  });
  const lenient = severalSteps || shown.severalSteps;
  const keeps =
    shown.round === round && (lenient || shown.revision === revision);
  const known = shown.initials[formKey];
  const changed = known !== initial && !same(known, initial);
  if (
    !keeps ||
    changed ||
    shown.revision !== revision ||
    shown.severalSteps !== severalSteps
  ) {
    setShown({
      round,
      revision,
      severalSteps,
      initials: { ...(keeps ? shown.initials : {}), [formKey]: initial },
    });
    if (!keeps) {
      setDrafts({});
      setOpinions({});
      setErrors({});
    } else if (
      known &&
      changed &&
      (!lenient ||
        Object.keys(drafts[formKey] ?? {}).some(
          (name) => !same(known[name], initial[name]),
        ))
    ) {
      setDrafts(without(drafts, formKey));
      setOpinions(without(opinions, formKey));
      setErrors({});
    }
  }
  const draft = drafts[formKey];
  const values = useMemo(() => ({ ...initial, ...draft }), [initial, draft]);
  // Input of a task that is over, or that somebody else took, holds nobody back.
  const open = new Set([
    formKey,
    ...document.myTasks
      .filter((task) => task.status === 'pending')
      .map((task) => task.id),
  ]);
  return {
    initial,
    values,
    opinion: opinions[formKey] ?? '',
    errors,
    dirty:
      Object.entries(drafts).some(
        ([key, fields]) =>
          open.has(key) &&
          Object.entries(fields).some(
            ([name, value]) => !same(value, shown.initials[key]?.[name]),
          ),
      ) ||
      Object.entries(opinions).some(
        ([key, opinion]) => open.has(key) && opinion.trim() !== '',
      ),
    change: (name, value) => {
      setDrafts((current) => ({
        ...current,
        [formKey]: { ...current[formKey], [name]: value },
      }));
      if (errors[name]) setErrors(without(errors, name));
    },
    setOpinion: (value) =>
      setOpinions((current) => ({ ...current, [formKey]: value })),
    setErrors,
  };
}
