// Keep in sync with docs/approval/spec/approval.schema.json.
import type { JsonSchema } from './types.js';

export const approvalSchema: JsonSchema = {
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  $id: 'https://schemas.nocobase.com/approval/approval.json',
  title: 'NocoBase approval',
  description:
    'approval.json of an approval package: what the approval is called, where it is listed, its title template, optional refKey template and summary fields from model.json (package.md section 2).',
  type: 'object',
  additionalProperties: false,
  required: ['name'],
  properties: {
    $schema: {
      type: 'string',
    },
    name: {
      type: 'string',
      minLength: 1,
      description: 'A locale key such as approval.name, or literal text.',
    },
    description: {
      type: 'string',
      description: 'Shown under the name when starting an approval.',
    },
    icon: {
      type: 'string',
      minLength: 1,
      maxLength: 64,
      description: 'A lucide icon name, such as receipt.',
    },
    category: {
      type: 'string',
      minLength: 1,
      description:
        'A locale key or literal text; the approvals one can start are grouped by it.',
    },
    title: {
      type: 'string',
      minLength: 1,
      description:
        "Title template of a document: text with {{field}}, {{applicant.field}} and {{documentNo}} placeholders. Defaults to the approval's name and the document number or id.",
    },
    numbering: {
      type: 'string',
      minLength: 1,
      // Its syntax and length are checked with the rest of the template (`parseNumbering`), which says where it is wrong.
      description:
        'Document number template, e.g. CG-{{YYYYMM}}-{{0000}}: fixed text, exactly one {{0000}} sequence whose zeros give its width, and any dates made of YYYY or YY, MM and DD in any order with separators, e.g. {{YYYY-MM}} or {{YYYY}}/{{MM}}. The smallest unit restarts the sequence each year, month or day; a month needs a year, and a day needs both. At most 64 characters. Without it documents have no number.',
    },
    localizedTitles: {
      type: 'object',
      propertyNames: { pattern: '^[A-Za-z]{2,8}(-[A-Za-z0-9]{1,8})*$' },
      additionalProperties: { type: 'string', minLength: 1 },
      description:
        'Document title templates by viewing language, snapshotted alongside title.',
    },
    refKey: {
      type: 'string',
      minLength: 1,
      description:
        'Optional business reference key template, e.g. contracts:{{contractId}}, rendered on submit/resubmit when the caller does not pass refKey explicitly.',
    },
    startFormOrder: {
      type: 'array',
      uniqueItems: true,
      items: { type: 'string', minLength: 1 },
      description:
        'Order of the top-level fields in the default start and resubmit forms. Unlisted fields follow in model order.',
    },
    summary: {
      type: 'array',
      maxItems: 6,
      uniqueItems: true,
      items: {
        type: 'string',
        minLength: 1,
      },
      description:
        "Top-level fields from model.json projected onto a document's card in lists, in order.",
    },
  },
};
