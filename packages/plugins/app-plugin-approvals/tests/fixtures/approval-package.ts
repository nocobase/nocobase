import {
  notificationsSchema,
  eventOverridesSchema,
  noticeOverrideSchema,
} from '../../shared/schemas/notifications.js';
import { nodeEvents } from '../../shared/notifications/templates.js';
import {
  ApprovalExtensionRegistry,
  type ApprovalCheckExtension,
} from '../../server/spi.js';
import {
  defaultNoticeRule,
  channelOptions,
  overrideChannels,
} from '../../shared/notifications/templates.js';
// The purchase approval of docs/approval/spec/flow.example.json and env.example.json as an approval package, with an
// application that has its collection, fields and roles: the base the definition tests break one thing at a time.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import type {
  ApprovalCheckContext,
  ApprovalPackage,
} from '../../server/definitions/check.js';

const spec = (name: string): unknown =>
  JSON.parse(
    readFileSync(
      fileURLToPath(new URL(`./spec/${name}`, import.meta.url)),
      'utf8',
    ),
  ) as unknown;

/** The example files of the specification. */
export const exampleFlow = (): Record<string, unknown> =>
  spec('flow.example.json') as Record<string, unknown>;
export const exampleEnv = (): Record<string, unknown> =>
  spec('env.example.json') as Record<string, unknown>;

const columns = {
  start: 'edit',
  resubmit: 'edit',
  mgr: 'read',
  ceo: 'read',
  it: 'read',
  fin: 'read',
  office: 'read',
  cc: 'read',
};

export function baseFiles(): Record<string, unknown> {
  return {
    'approval.json': {
      name: 'approval.name',
      icon: 'shopping-cart',
      category: 'category.purchase',
      refKey: 'purchases:{{title}}',
      title: '{{title}} · {{applicant.nickname}}',
      summary: ['total', 'supplier'],
    },
    'model.json': {
      fields: [
        { name: 'id', type: 'integer' },
        { name: 'title', type: 'string' },
        { name: 'total', type: 'decimal' },
        { name: 'supplier', type: 'string' },
        { name: 'note', type: 'string' },
        { name: 'urgent', type: 'boolean' },
        { name: 'neededBy', type: 'date' },
        { name: 'items', type: 'hasMany', fields: [] },
      ],
    },
    'flow.json': exampleFlow(),
    'env.json': exampleEnv(),
    'permissions.json': {
      fields: {
        title: { ...columns, start: 'req' },
        total: { ...columns, start: 'req' },
        supplier: { ...columns },
        note: { start: 'edit', fin: 'edit', office: 'req' },
      },
    },
    'locales/en-US.json': {
      'approval.name': 'Purchase',
      category: { purchase: 'Purchasing' },
      'node.mgr': 'Department manager',
      'gate.g1': 'Amount',
      'br.g1.b1': 'Over 10000',
      'br.g1.b2': 'Lenovo',
      'br.g1.else': 'Other',
      'node.ceo': 'General manager',
      'node.it': 'IT',
      'node.fin': 'Finance',
      'node.office': 'Office',
      'node.cc': 'Copy',
    },
    'steps/start.tsx': 'export default function Start() { return null; }\n',
    'steps/fin.tsx': 'export default function Finance() { return null; }\n',
  };
}

/** A package from files: objects are written as JSON with two-space indentation, `undefined` leaves a file out. */
export function approvalPackage(
  overrides: Record<string, unknown> = {},
  key = 'purchase',
): ApprovalPackage {
  const files = new Map<string, string>();
  for (const [file, content] of Object.entries({
    ...baseFiles(),
    ...overrides,
  })) {
    if (content === undefined) continue;
    files.set(
      file,
      typeof content === 'string'
        ? content
        : `${JSON.stringify(content, null, 2)}\n`,
    );
  }
  return { key, files };
}

export const checkContext: ApprovalCheckContext = {
  applicantFields: new Map([
    ['username', 'string'],
    ['nickname', 'string'],
    ['level', 'integer'],
  ]),
  roles: new Set(['member', 'purchaser', 'dept-manager', 'gm', 'it', 'office']),
};

/** A copy of the example flow changed by `change`. */
export function changedFlow(
  change: (flow: any) => void,
): Record<string, unknown> {
  const flow = exampleFlow();
  change(flow);
  return flow;
}

/** These definition tests validate structure without executing the example's optional handlers. */
export function exampleChecks(): ApprovalCheckExtension[] {
  const runtime = new ApprovalExtensionRegistry();
  const unexpected = (): never => {
    throw new Error('Static checks must not execute the flow.');
  };
  runtime.files.push(
    {
      matches: (file) => file === 'notifications.json',
      schema: notificationsSchema,
    },
    { matches: (file) => /^(connections\/|env\..+\.json)/.test(file) },
    {
      matches: (file) => file.startsWith('steps/'),
      stepKey: (file) => /^steps\/([^/]+)\.tsx$/.exec(file)?.[1],
    },
  );
  const task = { notifications: eventOverridesSchema(nodeEvents('approve')) };
  runtime.fields.push({
    definitions: { override: noticeOverrideSchema },
    approve: task,
    handle: task,
    cc: { notifications: eventOverridesSchema(nodeEvents('cc')) },
    actions: { delegate: { type: 'boolean' } },
  });
  runtime.decisions.set('dedupe', {
    run: unexpected,
    fields: {
      settings: { dedupe: { type: 'boolean' } },
      approve: { dedupe: { type: 'boolean' } },
    },
    check: (settings, node) =>
      !settings?.dedupe && node.dedupe === false
        ? {
            field: 'dedupe',
            code: 'DEDUPE_INEFFECTIVE',
            message: 'No deduplication.',
          }
        : undefined,
  });
  runtime.empty.set('admin', unexpected);
  runtime.empty.set('autoApprove', unexpected);
  runtime.policies.set('vote', {
    name: 'vote',
    settings: { type: 'object' },
    evaluate: unexpected,
  });
  runtime.taskActions.set('transfer', {
    run: unexpected,
    fields: { actions: { transfer: { type: 'boolean' } } },
  });
  runtime.taskActions.set('addSigners', {
    run: unexpected,
    fields: { actions: { addSigner: { enum: [false, 'back', 'next'] } } },
  });
  runtime.seatResolver = {
    resolveSeat: unexpected,
    recordSeat: unexpected,
  };
  // The field visibility checker only needs a set of reachable channels.
  runtime.noticeResolver = (
    config,
    event,
    overrides,
    context = event,
    availableChannels,
  ) => {
    const rule = defaultNoticeRule(context, availableChannels);
    const defaults = Array.isArray(config.channels)
      ? config.channels
      : rule.channels;
    return {
      ...rule,
      channels: [
        ...new Set([...defaults, ...overrideChannels(overrides?.[event])]),
      ].filter(
        (type) =>
          channelOptions(overrides?.[event], type).enabled ??
          channelOptions(config.events?.[event], type).enabled ??
          defaults.includes(type),
      ),
    };
  };
  runtime.versionMeta = { read: unexpected, write: unexpected };
  return [
    { runtime, createTestOutbox: unexpected, checkPages: async () => [] },
  ];
}

export function withoutOptionalActions(flow: any): void {
  for (const node of flow.nodes) {
    if (node.actions) {
      delete node.actions.addSigner;
      delete node.actions.transfer;
    }
    for (const branch of node.branches ?? []) withoutOptionalActions(branch);
  }
}
