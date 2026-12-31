import {
  DEFAULT_TEMPLATE_CHANNEL,
  EVENT_ENABLED_KEY,
  channelOptions,
  defaultNoticeChannels,
  eventContext,
  isNodeEvent,
  nodeEvents,
  placedNodes,
  sortNoticeChannels,
  overrideChannels as channelsOf,
  type EventOverrides,
  type Flow,
  type FlowNode,
  type NoticeConfig,
  type NoticeExtension,
  type NoticeOverride,
  type NoticeRule,
  type TemplateParts,
} from '../../shared/definition.js';
import {
  defaultNoticeRule,
  type Messages,
  type NoticeResolver,
} from '../../shared/notifications/templates.js';

export type NoticePart = 'enabled' | 'title' | 'body';
export type ApprovalChannelMode = 'default' | 'custom' | 'mute';
export type RuleDeliveryMode = 'inherit' | 'custom' | 'off';
export type CustomRuleScope = 'flow' | `node:${string}`;

export interface NoticePolicyChange {
  readonly mode: ApprovalChannelMode;
  readonly channels?: readonly string[];
}

export interface CustomRuleDraft {
  readonly event: string;
  readonly scope: CustomRuleScope;
  readonly deliveryMode: RuleDeliveryMode;
  readonly channels: readonly string[];
  readonly customCopy: boolean;
  /** Shared generic copy per locale. */
  readonly defaultCopy: Readonly<Record<string, TemplateParts>>;
  /** Per-channel copy overrides per channel and locale. */
  readonly channelCopy: Readonly<
    Record<string, Readonly<Record<string, TemplateParts>>>
  >;
}

export interface NoticeRuleRow {
  readonly key: string;
  readonly event: string;
  readonly scope: CustomRuleScope;
  readonly nodeKey?: string;
  readonly deliveryMode: RuleDeliveryMode;
  readonly channels: readonly string[];
  readonly customCopy: boolean;
  readonly defaultCopy: Readonly<Record<string, TemplateParts>>;
  readonly channelCopy: Readonly<
    Record<string, Readonly<Record<string, TemplateParts>>>
  >;
  readonly overrideChannels: readonly string[];
  readonly rule: NoticeRule;
  /** True when toggled on in the UI and now identical to inherited defaults. */
  readonly redundant?: boolean;
}

export interface NoticeTableEditor {
  readonly setPolicy: (policy: NoticePolicyChange) => void;
  readonly saveRule: (
    draft: CustomRuleDraft,
    previous?: { readonly event: string; readonly scope: CustomRuleScope },
  ) => void;
  readonly deleteRule: (target: {
    readonly event: string;
    readonly scope: CustomRuleScope;
  }) => void;
  /** A collection field's title, for the variables offered while writing a template. */
  readonly fieldTitle?: (name: string) => string | undefined;
}

export function ruleKey(event: string, scope: CustomRuleScope): string {
  return `${event}\0${scope}`;
}

export function scopeNodeKey(scope: CustomRuleScope): string | undefined {
  return scope === 'flow' ? undefined : scope.slice(5);
}

export function approvalChannelMode(config: NoticeConfig): ApprovalChannelMode {
  if (config.enabled === false) return 'mute';
  if (Array.isArray(config.channels) && config.channels.length > 0)
    return 'custom';
  return 'default';
}

export function approvalBaseChannels(
  config: NoticeConfig,
  availableChannels?: readonly string[],
): string[] {
  if (config.enabled === false) return [];
  if (Array.isArray(config.channels) && config.channels.length > 0)
    return sortNoticeChannels(config.channels);
  return defaultNoticeChannels(availableChannels);
}

/**
 * Channels inherited by a custom rule at `(event, scope)`, ignoring the approval-wide mute flag
 * so rule editors reflect the underlying inheritance chain even while muted.
 * - Flow scope inherits approval-level default channels (ignoring `config.events[event]`).
 * - Node scope inherits the effective channels of the approval-level event (including `config.events[event]`).
 */
export function inheritedEventChannels(
  config: NoticeConfig,
  event: string,
  scope: CustomRuleScope,
  basis: string,
  resolveRule: NoticeResolver = (_c, ev, _ov, ctx, available) =>
    defaultNoticeRule(ctx ?? ev, available),
  availableChannels?: readonly string[],
): string[] {
  const unmuted: NoticeConfig =
    scope === 'flow'
      ? { ...config, enabled: undefined, events: undefined }
      : { ...config, enabled: undefined };
  return sortNoticeChannels(
    resolveRule(unmuted, event, undefined, basis, availableChannels).channels,
  );
}

/** The custom texts a draft would save, as `[channel, locale, part, text]`; empty when it keeps the inherited text. */
function copyEntries(
  draft: Pick<CustomRuleDraft, 'customCopy' | 'defaultCopy' | 'channelCopy'>,
): string[][] {
  if (!draft.customCopy) return [];
  return Object.entries({
    ...draft.channelCopy,
    [DEFAULT_TEMPLATE_CHANNEL]: draft.defaultCopy,
  }).flatMap(([channel, localized]) =>
    Object.entries(localized).flatMap(([locale, parts]) =>
      (['title', 'body'] as const).flatMap((part) =>
        parts[part]?.trim() ? [[channel, locale, part, parts[part]]] : [],
      ),
    ),
  );
}

export function hasCustomCopyContent(
  draft: Pick<CustomRuleDraft, 'customCopy' | 'defaultCopy' | 'channelCopy'>,
): boolean {
  return copyEntries(draft).length > 0;
}

/** Whether closing the drawer would lose a change made to the rule. */
export function ruleDraftChanged(
  draft: CustomRuleDraft,
  initial: CustomRuleDraft,
): boolean {
  const saved = (value: CustomRuleDraft) =>
    JSON.stringify([
      value.event,
      value.scope,
      value.deliveryMode,
      value.deliveryMode === 'custom' ? value.channels : [],
      copyEntries(value)
        .map((entry) => JSON.stringify(entry))
        .sort(),
    ]);
  return saved(draft) !== saved(initial);
}

function readLocalizedParts(
  parts: TemplateParts,
  messages: Messages,
): Record<string, TemplateParts> {
  const result: Record<string, TemplateParts> = {};
  if (!parts.title && !parts.body) return result;
  for (const [locale, dict] of messages) {
    const title = parts.title ? dict[parts.title] : undefined;
    const body = parts.body ? dict[parts.body] : undefined;
    if (title?.trim() || body?.trim()) {
      result[locale] = {
        ...(title?.trim() ? { title } : {}),
        ...(body?.trim() ? { body } : {}),
      };
    }
  }
  return result;
}

function hasExplicitChannelToggle(override: NoticeOverride): boolean {
  if (override === false) return false;
  return (
    override[EVENT_ENABLED_KEY] === false ||
    channelsOf(override).some(
      (type) => channelOptions(override, type).enabled !== undefined,
    )
  );
}

function parseOverrideRow(
  event: string,
  scope: CustomRuleScope,
  override: NoticeOverride,
  config: NoticeConfig,
  nodeOverrides: EventOverrides | undefined,
  basis: string,
  messages: Messages,
  resolveRule: NoticeResolver,
  availableChannels?: readonly string[],
): NoticeRuleRow {
  const effective = resolveRule(
    config,
    event,
    nodeOverrides,
    basis,
    availableChannels,
  );
  const nodeKey = scopeNodeKey(scope);
  if (override === false) {
    return {
      key: ruleKey(event, scope),
      event,
      scope,
      ...(nodeKey ? { nodeKey } : {}),
      deliveryMode: 'off',
      channels: [],
      customCopy: false,
      defaultCopy: {},
      channelCopy: {},
      overrideChannels: [],
      rule: effective,
    };
  }

  const unmutedEffective = resolveRule(
    { ...config, enabled: undefined },
    event,
    nodeOverrides,
    basis,
    availableChannels,
  );
  const explicitToggle = hasExplicitChannelToggle(override);
  const deliveryMode: RuleDeliveryMode = !explicitToggle
    ? 'inherit'
    : unmutedEffective.channels.length === 0
      ? 'off'
      : 'custom';

  const defaultOpt = channelOptions(override, DEFAULT_TEMPLATE_CHANNEL);
  const defaultCopy = readLocalizedParts(defaultOpt, messages);

  const channelCopy: Record<string, Record<string, TemplateParts>> = {};
  const overrideChannels: string[] = [];
  for (const type of channelsOf(override)) {
    const entry = channelOptions(override, type);
    if (entry.title || entry.body) {
      overrideChannels.push(type);
      channelCopy[type] = readLocalizedParts(entry, messages);
    }
  }

  const hasDefaultKey = Boolean(defaultOpt.title || defaultOpt.body);
  const customCopy = hasDefaultKey || overrideChannels.length > 0;

  // When a legacy rule only set per-channel copy without `default`, preserve it cleanly.
  const channels =
    deliveryMode === 'off'
      ? []
      : deliveryMode === 'custom'
        ? unmutedEffective.channels
        : inheritedEventChannels(
            config,
            event,
            scope,
            basis,
            resolveRule,
            availableChannels,
          );

  return {
    key: ruleKey(event, scope),
    event,
    scope,
    ...(nodeKey ? { nodeKey } : {}),
    deliveryMode,
    channels,
    customCopy,
    defaultCopy,
    channelCopy,
    overrideChannels: sortNoticeChannels(overrideChannels),
    rule: effective,
  };
}

export function extractCustomRules(
  config: NoticeConfig,
  flow: Flow | undefined,
  events: readonly string[],
  extensions: readonly NoticeExtension[],
  messages: Messages,
  resolveRule: NoticeResolver = (_c, ev, _ov, ctx, available) =>
    defaultNoticeRule(ctx ?? ev, available),
  availableChannels?: readonly string[],
): NoticeRuleRow[] {
  const rows: NoticeRuleRow[] = [];
  const order = new Map(events.map((ev, idx) => [ev, idx]));
  const rank = (ev: string) => order.get(ev) ?? Number.MAX_SAFE_INTEGER;
  const nodes: readonly FlowNode[] = [...placedNodes(flow?.nodes ?? [])].map(
    (entry) => entry.node,
  );

  for (const [event, override] of Object.entries(config.events ?? {})) {
    if (override === undefined) continue;
    if (!events.includes(event)) continue;
    const basis = eventContext(event, extensions);
    rows.push(
      parseOverrideRow(
        event,
        'flow',
        override,
        config,
        undefined,
        basis,
        messages,
        resolveRule,
        availableChannels,
      ),
    );
  }

  for (const node of nodes) {
    if (!node.notifications) continue;
    for (const [event, override] of Object.entries(node.notifications)) {
      if (override === undefined) continue;
      if (!events.includes(event)) continue;
      const basis = eventContext(event, extensions);
      if (!isNodeEvent(basis) || !nodeEvents(node.type).includes(basis))
        continue;
      rows.push(
        parseOverrideRow(
          event,
          `node:${node.key}`,
          override,
          config,
          node.notifications,
          basis,
          messages,
          resolveRule,
          availableChannels,
        ),
      );
    }
  }

  return rows.sort((a, b) => {
    const byEvent = rank(a.event) - rank(b.event);
    if (byEvent !== 0) return byEvent;
    if (a.scope === 'flow' && b.scope !== 'flow') return -1;
    if (b.scope === 'flow' && a.scope !== 'flow') return 1;
    return a.scope.localeCompare(b.scope);
  });
}

export function nodeSelectableEvents(
  nodeType: string,
  extensions: readonly NoticeExtension[],
): readonly string[] {
  if (nodeType === 'cc') {
    return [
      'cc',
      ...extensions.filter((e) => e.context === 'cc').map((e) => e.event),
    ];
  }
  if (nodeType === 'approve' || nodeType === 'handle') {
    // Only node-actionable task events (exclude admin `unassigned` and `urge` from node panel).
    return [
      'todo',
      ...extensions
        .filter((e) => e.context === 'todo' && e.event !== 'urge')
        .map((e) => e.event),
    ];
  }
  return [];
}
