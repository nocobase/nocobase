import type { DatabaseConnection } from '@nocobase/db';

import {
  formatDocumentNumber,
  numberingPeriod,
  parseNumbering,
} from '../../shared/definition/numbering.js';
import { COLLECTIONS } from '../../shared/names.js';
import type { DocumentFields } from '../documents/lifecycle.js';

import { fail } from './errors.js';

interface NumberCounter {
  readonly id: string | number;
  readonly approvalKey: string;
  readonly period: string;
  readonly value: number;
}

/** The value of the column whose unique index keeps `documentNo` unique within one approval. */
export const documentNumberKey = (
  approvalKey: string,
  documentNo: string,
): string => `${approvalKey}:${documentNo}`;

/**
 * Takes the next number of `approvalKey` in the submission's transaction `db`, so a submission that fails gives it
 * back. The caller holds the approval's lock (`lockStartVersion`), and the counter's row stays locked until the
 * transaction ends.
 */
export async function takeDocumentNumber(
  db: DatabaseConnection,
  approvalKey: string,
  template: string,
  now: Date,
  timeZone: string | undefined,
): Promise<string> {
  const { numbering } = parseNumbering(template);
  // The check blocks such a version from being used; submitting without a number would hide the mistake.
  if (!numbering)
    fail('INVALID_ARGUMENT', 'The document number format is not valid.', {
      field: 'numbering',
    });
  const period = numberingPeriod(
    numbering,
    now,
    // Without a setting, the server's.
    timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone,
  );
  const counters = db.repository<NumberCounter>(COLLECTIONS.numberCounters);
  const { record } = await counters.upsertOne({
    filter: { approvalKey, period },
    create: { approvalKey, period, value: 1 },
    update: { value: { increment: 1 } },
  });
  const taken = Number(record.value);
  // After the template changes, another period's counter can reach a number the earlier template already gave out,
  // such as `{{YYYY}}{{0000}}` before and `{{YYYYMM}}{{00}}` now. Skip those: gaps are allowed, duplicates are not.
  const documents = db.repository<DocumentFields>(COLLECTIONS.documents);
  let value = taken;
  let documentNo = formatDocumentNumber(numbering, period, value);
  while (
    await documents.exists({
      filter: { documentNoKey: documentNumberKey(approvalKey, documentNo) },
    })
  )
    documentNo = formatDocumentNumber(numbering, period, ++value);
  if (value !== taken)
    await counters.updateMany({
      filter: { approvalKey, period },
      values: { value },
    });
  return documentNo;
}
