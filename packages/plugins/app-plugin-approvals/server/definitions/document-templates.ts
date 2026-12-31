import type {
  ApprovalInfo,
  FieldPermissions,
  FlowNode,
} from '../../shared/definition/types.js';
import { placedNodes } from '../../shared/definition/node-paths.js';

function sharedColumns(nodes: readonly FlowNode[]): string[] {
  const columns = ['start', 'resubmit'];
  for (const { node } of placedNodes(nodes))
    if (['approve', 'handle', 'cc'].includes(node.type)) columns.push(node.key);
  return columns;
}

export function sharedDocumentFields(
  nodes: readonly FlowNode[],
  permissions: FieldPermissions,
): Set<string> {
  const columns = sharedColumns(nodes);
  return new Set(
    Object.entries(permissions.fields)
      .filter(([, row]) =>
        columns.every(
          (column) => Object.hasOwn(row, column) && row[column] !== 'hide',
        ),
      )
      .map(([name]) => name),
  );
}

/**
 * Whether a title's `{{documentNo}}` is the document's number: only when the approval numbers its documents and has no
 * field of that name.
 */
export const isDocumentNo = (
  reference: string,
  approval: ApprovalInfo,
  hasField: (name: string) => boolean,
): boolean =>
  reference === 'documentNo' &&
  approval.numbering !== undefined &&
  !hasField(reference);

/** A stored title or reference may be reused by any participant, including a returned applicant. */
export function unsafeDocumentReferences(
  approval: ApprovalInfo,
  shared: ReadonlySet<string>,
  hasField: (name: string) => boolean,
): Map<string, string> {
  const unsafe = new Map<string, string>();
  const check = (member: string, template?: string) => {
    for (const match of (template ?? '').matchAll(/\{\{\s*([^}]*?)\s*\}\}/g)) {
      const field = match[1];
      if (
        member !== 'refKey' &&
        (field === 'applicant.nickname' ||
          isDocumentNo(field, approval, hasField))
      )
        continue;
      if (field.startsWith('applicant.') || !shared.has(field)) {
        unsafe.set(member, field);
        break;
      }
    }
  };
  check('title', approval.title);
  check('refKey', approval.refKey);
  for (const [locale, template] of Object.entries(
    approval.localizedTitles ?? {},
  ))
    check('localizedTitles/' + locale, template);
  return unsafe;
}
