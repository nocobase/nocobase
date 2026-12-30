/**
 * The node panel of the community version page (ui.md 5.5): the designer's panel for the step chosen on the flow, with
 * its settings, its field permissions and its events shown as the designer shows them, and nothing that changes them.
 */
import { Info } from 'lucide-react';
import { useMemo, useState, type ReactElement, type ReactNode } from 'react';

import { Badge } from '#components/ui/badge';
import { Checkbox } from '#components/ui/checkbox';
import { Label } from '#components/ui/label';
import { RadioGroup, RadioGroupItem } from '#components/ui/radio-group';
import {
  assigneeSummary,
  nodeName,
  scopeSummary,
} from '../lib/flow-describe.js';
import { useApprovalSlots } from '../extensions/slots.js';
import { useApprovalFlowsTranslation } from '../lib/i18n.js';
import type { PackageText } from '../lib/package-text.js';
import type {
  FieldAccess,
  FieldPermissions,
  Flow,
  FlowNode,
  HookManifestItem,
  ReturnTarget,
} from '../../shared/definition.js';
import { allowsDraft, applyEnv } from '../../shared/definition.js';
import type { ApprovalEnvView } from '../../shared/management-views.js';
import { containerBranches, findNode, placedNodes } from './flow-model.js';
import { HookEvents } from './hook-events.js';
import { stepHooks } from './hook-steps.js';
import { AccessSegments } from './access-control.js';
import { accessChoices } from './access.js';
import type { FlowDescriber, SettingView } from '../extensions/slots.js';
import { useFlowDescribers } from '../hooks/use-flow-describers.js';
import { settlementMode } from '../../shared/definition/approval-mode.js';
import { NodePanelFrame, type NodePanelVariant } from './node-panel-frame.js';
import {
  Choice,
  Hint,
  RadioCards,
  Row,
  Section,
  Toggle,
  Toggles,
} from './primitives.js';

type ReadOnlyTab = 'settings' | 'fields' | 'events';
type HandlingNode = Extract<FlowNode, { type: 'approve' | 'handle' }>;

const RETURN_TARGETS: readonly ReturnTarget[] = [
  'applicant',
  'previous',
  'visited',
];
const ignore = (): void => undefined;

/** The switches of the settings extensions add, as the designer shows them. */
function ExtensionToggles({
  settings,
}: {
  readonly settings: readonly SettingView[];
}): ReactElement {
  return (
    <>
      {settings.map((setting) => (
        <Toggle
          key={setting.key}
          label={setting.label}
          {...(setting.hint ? { hint: setting.hint } : {})}
          checked={setting.checked}
          disabled
          onChange={ignore}
        >
          {setting.checked && setting.detail ? (
            <p className='text-sm'>{setting.detail}</p>
          ) : null}
        </Toggle>
      ))}
    </>
  );
}

export interface ReadOnlyNodePanelProps {
  readonly flow: Flow;
  /** `start`, `end` or a step's key. */
  readonly nodeKey: string;
  readonly env: ApprovalEnvView | undefined;
  readonly permissions: FieldPermissions | undefined;
  /** A field's title, to name each row of the field permissions. */
  readonly fieldTitle: (name: string) => string;
  readonly text: PackageText;
  readonly roleTitle: (key: string) => string;
  /** The version's files and events, for the code and effects of the step's events. */
  readonly files: Readonly<Record<string, string>>;
  readonly hooks: readonly HookManifestItem[];
  readonly functionTitle?: (name: string) => string;
  readonly variant?: NodePanelVariant;
}

/** Who a step's setting names, as a line in a box. */
function People({ children }: { readonly children: ReactNode }): ReactElement {
  return (
    <p className='rounded-lg border border-input bg-card px-3 py-2.5 text-sm'>
      {children}
    </p>
  );
}

function StartSettings({
  flow,
  env,
  roleTitle,
}: Pick<ReadOnlyNodePanelProps, 'flow' | 'env' | 'roleTitle'>): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  const flowDescribers = useFlowDescribers();
  const extra = flowDescribers.flatMap(
    (describer) => describer.flowSettings?.(flow) ?? [],
  );
  const start = flow.start ?? {};
  const settings = flow.settings ?? {};
  const all = Boolean(start.allUsers);
  return (
    <>
      <Section title={t('admin.start.who')}>
        <RadioGroup
          aria-label={t('admin.start.who')}
          value={all ? 'all' : 'selected'}
          disabled
          className='flex flex-wrap gap-4'
        >
          {(['all', 'selected'] as const).map((value) => (
            <div key={value} className='flex items-center gap-2'>
              <RadioGroupItem value={value} id={`start-who-${value}`} />
              <Label htmlFor={`start-who-${value}`} className='font-normal'>
                {t(
                  `admin.start.${value === 'all' ? 'allUsers' : 'selectedUsers'}`,
                )}
              </Label>
            </div>
          ))}
        </RadioGroup>
        {all ? null : (
          <People>
            {start.initiators?.length
              ? scopeSummary(
                  t,
                  env,
                  'start',
                  roleTitle,
                  start.initiators,
                  flowDescribers,
                )
              : t('admin.basic.initiatorsEmpty')}
          </People>
        )}
      </Section>
      <Section title={t('admin.start.submitting')}>
        <Toggles>
          <Toggle
            label={t('admin.start.draft')}
            hint={t('admin.start.draftHint')}
            checked={allowsDraft(start)}
            disabled
            onChange={ignore}
          />
        </Toggles>
      </Section>
      <Section title={t('admin.designerView.settings.rules')}>
        <Choice
          label={t('admin.designerView.settings.withdraw')}
          value={settings.withdraw ?? 'beforeFirstAction'}
          disabled
          options={(['beforeFirstAction', 'beforeEnd', 'never'] as const).map(
            (value) => ({
              value,
              label: t(`admin.designerView.settings.withdraw_${value}`),
            }),
          )}
          onChange={ignore}
        />
        <Choice
          label={t('admin.designerView.settings.onEmpty')}
          value={
            settings.onEmpty ??
            flowDescribers.find((d) => d.defaultEmpty)?.defaultEmpty ??
            'fail'
          }
          disabled
          options={(['fail', 'admin', 'autoApprove'] as const).map((value) => ({
            value,
            label: t(`admin.designerView.settings.onEmpty_${value}`),
          }))}
          onChange={ignore}
        />
        <Choice
          label={t('admin.designerView.settings.onApplicant')}
          value={settings.onApplicant ?? 'normal'}
          disabled
          options={(['normal', 'autoApprove'] as const).map((value) => ({
            value,
            label: t(`admin.designerView.settings.onApplicant_${value}`),
          }))}
          onChange={ignore}
        />
        {extra.length ? (
          <Toggles>
            <ExtensionToggles settings={extra} />
          </Toggles>
        ) : null}
      </Section>
    </>
  );
}

/** When a container's child takes part, for a child that has a condition. */
function childCondition(flow: Flow, key: string): string | undefined {
  for (const { node } of placedNodes(flow.nodes))
    for (const child of containerBranches(node))
      if (child.node.key === key) return child.when;
  return undefined;
}

function Condition({ when }: { readonly when: string }): ReactElement {
  return (
    <code className='rounded-md bg-muted px-2 py-1.5 font-mono text-xs break-words'>
      {when}
    </code>
  );
}

function HandlingSettings({
  node,
  flow,
  env,
  roleTitle,
  fieldTitle,
}: Pick<ReadOnlyNodePanelProps, 'flow' | 'env' | 'roleTitle' | 'fieldTitle'> & {
  readonly node: HandlingNode;
}): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  const flowDescribers = useFlowDescribers(fieldTitle);
  const when = childCondition(flow, node.key);
  const approve = node.type === 'approve';
  const actions = (node.actions ?? {}) as NonNullable<
    HandlingNode['actions']
  > & {
    reject?: boolean;
    approveNeedsComment?: boolean;
    rejectNeedsComment?: boolean;
    doneNeedsComment?: boolean;
  };
  const returns = actions.return === undefined ? ['applicant'] : actions.return;
  const first = <R,>(answer: (d: FlowDescriber) => R | undefined) =>
    flowDescribers.reduce<R | undefined>(
      (found, describer) => found ?? answer(describer),
      undefined,
    );
  const modeLabel = t(
    approve
      ? 'admin.designerView.settings.mode'
      : 'admin.designerView.settings.handlingMode',
  );
  const modes = [
    ...(['any', 'all'] as const).map((value) => ({
      value,
      label: t(`admin.designerView.settings.method_${value}`),
      hint: t(`admin.designerView.settings.methodHint_${value}`),
    })),
    ...(approve
      ? flowDescribers.flatMap((describer) => describer.methods ?? [])
      : []),
  ];
  const method =
    first((describer) => describer.method?.(node)) ??
    (settlementMode(node) === 'all' ? 'all' : 'any');
  return (
    <>
      {when ? (
        <Section title={t('admin.flowView.details.condition')}>
          <Condition when={when} />
        </Section>
      ) : null}
      <Section
        title={t(
          approve
            ? 'admin.flowView.diagram.approvers'
            : 'admin.flowView.diagram.handlers',
        )}
      >
        <People>
          {assigneeSummary(t, node, env, roleTitle, flowDescribers)}
        </People>
      </Section>
      <Section title={modeLabel}>
        <RadioCards
          label={modeLabel}
          value={method}
          disabled
          options={modes}
          onChange={ignore}
        />
      </Section>
      <Section title={t('admin.designerView.settings.actions')}>
        <Toggles>
          {approve ? (
            <Toggle
              label={t('admin.designerView.settings.reject')}
              hint={
                first((describer) => describer.rejectHint?.(node)) ??
                t('admin.designerView.settings.rejectHint')
              }
              checked={actions.reject ?? true}
              disabled
              onChange={ignore}
            />
          ) : null}
          <Toggle
            label={t('admin.designerView.settings.return')}
            hint={t('admin.designerView.settings.returnHint')}
            checked={returns !== false}
            disabled
            onChange={ignore}
          >
            {returns !== false
              ? RETURN_TARGETS.map((target) => (
                  <div key={target} className='flex items-center gap-2'>
                    <Checkbox
                      id={`${node.key}-return-${target}`}
                      checked={returns.includes(target)}
                      disabled
                    />
                    <Label
                      htmlFor={`${node.key}-return-${target}`}
                      className='text-sm font-normal'
                    >
                      {t(`admin.designerView.settings.return_${target}`)}
                    </Label>
                  </div>
                ))
              : null}
          </Toggle>
          <ExtensionToggles
            settings={flowDescribers.flatMap(
              (describer) => describer.nodeSettings?.(node, flow) ?? [],
            )}
          />
        </Toggles>
      </Section>
      <Section title={t('admin.designerView.settings.comments')}>
        <Toggles>
          {approve ? (
            <>
              <Toggle
                label={t('admin.designerView.settings.approveNeedsComment')}
                checked={actions.approveNeedsComment ?? false}
                disabled
                onChange={ignore}
              />
              <Toggle
                label={t('admin.designerView.settings.rejectNeedsComment')}
                checked={actions.rejectNeedsComment ?? true}
                disabled
                onChange={ignore}
              />
            </>
          ) : (
            <Toggle
              label={t('admin.designerView.settings.doneNeedsComment')}
              checked={actions.doneNeedsComment ?? false}
              disabled
              onChange={ignore}
            />
          )}
        </Toggles>
      </Section>
    </>
  );
}

function CcSettings({
  node,
  env,
  roleTitle,
  fieldTitle,
}: Pick<ReadOnlyNodePanelProps, 'env' | 'roleTitle' | 'fieldTitle'> & {
  readonly node: Extract<FlowNode, { type: 'cc' }>;
}): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  const flowDescribers = useFlowDescribers(fieldTitle);
  const others = node.to.filter((to) => to.type !== 'applicant');
  const applicant = node.to.some((to) => to.type === 'applicant');
  return (
    <>
      <Section title={t('admin.designerView.settings.ccTo')}>
        {others.length ? (
          <People>
            {scopeSummary(t, env, node.key, roleTitle, others, flowDescribers)}
          </People>
        ) : null}
        <Toggles>
          <Toggle
            label={t('admin.designerView.settings.ccApplicant')}
            checked={applicant}
            disabled
            onChange={ignore}
          />
        </Toggles>
      </Section>
      <p className='flex gap-2 rounded-lg bg-muted px-3 py-2.5 text-xs text-muted-foreground'>
        <Info aria-hidden className='mt-px size-3.5 shrink-0' />
        {t('admin.designerView.settings.ccHint')}
      </p>
    </>
  );
}

function BranchSettings({
  node,
  text,
}: Pick<ReadOnlyNodePanelProps, 'text'> & {
  readonly node: Extract<FlowNode, { type: 'branch' }>;
}): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  const branches = node.branches ?? [];
  const conditional = branches.filter((branch) => !branch.else);
  const fallback = branches.filter((branch) => branch.else);
  return (
    <Section title={t('admin.flowView.details.branches')}>
      {conditional.map((branch, index) => (
        <div
          key={branch.key}
          className='grid gap-2 rounded-lg border border-input bg-card p-3'
        >
          <div className='flex items-center gap-1.5'>
            <Badge className='h-5 shrink-0 bg-chart-3/10 px-1.5 font-normal text-chart-3'>
              {t('admin.flowView.diagram.priority', { n: index + 1 })}
            </Badge>
            <span className='min-w-0 truncate text-sm font-medium'>
              {text(branch.name)}
            </span>
            <span className='ml-auto shrink-0 text-xs text-muted-foreground'>
              {branch.nodes.length
                ? t('admin.flowView.details.steps', {
                    count: branch.nodes.length,
                  })
                : t('admin.flowView.details.noSteps')}
            </span>
          </div>
          <Row label={t('admin.flowView.details.condition')}>
            <Condition when={branch.when ?? 'true'} />
          </Row>
        </div>
      ))}
      {fallback.map((branch) => (
        <div
          key={branch.key}
          className='grid gap-1 rounded-lg border border-dashed border-input p-3'
        >
          <div className='flex items-center gap-1.5'>
            <Badge variant='secondary' className='h-5 px-1.5 font-normal'>
              {t('admin.flowView.diagram.fallback')}
            </Badge>
            <span className='truncate text-sm font-medium'>
              {text(branch.name)}
            </span>
          </div>
          <p className='text-xs text-muted-foreground'>
            {t('admin.flowView.diagram.fallbackSummary')}
          </p>
        </div>
      ))}
      <Hint>{t('admin.designerView.settings.fallbackHint')}</Hint>
    </Section>
  );
}

function FieldsTab({
  column,
  cc,
  permissions,
  fieldTitle,
}: {
  readonly column: string;
  readonly cc: boolean;
  readonly permissions: FieldPermissions | undefined;
  readonly fieldTitle: (name: string) => string;
}): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  const rows = Object.keys(permissions?.fields ?? {});
  if (!rows.length)
    return (
      <p className='text-sm text-muted-foreground'>
        {t('admin.flowView.fields.empty')}
      </p>
    );
  return (
    <ul className='divide-y rounded-lg border'>
      {rows.map((name) => {
        const title = fieldTitle(name);
        const access: FieldAccess =
          permissions?.fields[name]?.[column] ?? 'hide';
        return (
          <li
            key={name}
            className='flex flex-wrap items-center justify-between gap-2 px-3 py-2'
          >
            <span className='min-w-0 flex-1'>
              <span className='block truncate text-sm font-medium'>
                {title}
              </span>
              <span className='block truncate font-mono text-xs text-muted-foreground'>
                {name}
              </span>
            </span>
            <AccessSegments
              value={access}
              choices={accessChoices(cc)}
              label={title}
              disabled
              onChange={ignore}
            />
          </li>
        );
      })}
    </ul>
  );
}

export function ReadOnlyNodePanel({
  flow: definition,
  nodeKey,
  env,
  permissions,
  fieldTitle,
  text,
  roleTitle,
  files,
  hooks,
  functionTitle,
  variant = 'embedded',
}: ReadOnlyNodePanelProps): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  const [tab, setTab] = useState<ReadOnlyTab>('settings');
  const flow = useMemo(() => applyEnv(definition, env), [definition, env]);
  const node: FlowNode | undefined =
    nodeKey === 'start' || nodeKey === 'end'
      ? undefined
      : findNode(flow, nodeKey)?.node;
  const tabs = [
    { value: 'settings' as const, label: t('admin.designerView.tabSettings') },
    { value: 'fields' as const, label: t('admin.designerView.tabFields') },
    {
      value: 'events' as const,
      label: t('admin.tabs.events'),
      count: stepHooks(hooks, nodeKey).length,
    },
  ];
  const events = (
    <HookEvents
      node={nodeKey}
      flow={flow}
      env={env}
      items={hooks}
      files={files}
      text={text}
      fieldTitle={fieldTitle}
      {...(functionTitle ? { functionTitle } : {})}
    />
  );
  const slots = useApprovalSlots();
  // Only events happen after the approval ends.
  if (nodeKey === 'end')
    return (
      <NodePanelFrame
        variant={variant}
        title={t('admin.flowView.diagram.end')}
        showClose={false}
        onClose={ignore}
      >
        {events}
      </NodePanelFrame>
    );
  if (nodeKey !== 'start' && !node)
    return (
      <NodePanelFrame
        variant={variant}
        title={t('admin.designerView.missing')}
        showClose={false}
        onClose={ignore}
      >
        <p className='text-sm text-muted-foreground'>
          {t('admin.designerView.missingHint')}
        </p>
      </NodePanelFrame>
    );
  const type = node?.type ?? 'start';
  const plugin = slots.nodeTypes.find((item) => item.type === type);
  const title = node
    ? plugin && !node.name
      ? plugin.name
      : nodeName(t, node, text)
    : text(flow.start?.name) || t('admin.flowView.diagram.applicant');
  const withFields = ['approve', 'handle', 'cc', 'start'].includes(type);
  const shown = withFields ? tab : 'settings';
  return (
    <NodePanelFrame
      key={nodeKey}
      variant={variant}
      type={type}
      title={title}
      {...(withFields ? { tabs, tab: shown, onTab: setTab } : {})}
      showClose={false}
      onClose={ignore}
    >
      {shown === 'events' ? (
        events
      ) : shown === 'fields' ? (
        <FieldsTab
          column={nodeKey}
          cc={type === 'cc'}
          permissions={permissions}
          fieldTitle={fieldTitle}
        />
      ) : !node ? (
        <StartSettings flow={flow} env={env} roleTitle={roleTitle} />
      ) : node.type === 'approve' || node.type === 'handle' ? (
        <HandlingSettings
          node={node}
          flow={flow}
          env={env}
          roleTitle={roleTitle}
          fieldTitle={fieldTitle}
        />
      ) : node.type === 'cc' ? (
        <CcSettings
          node={node}
          env={env}
          roleTitle={roleTitle}
          fieldTitle={fieldTitle}
        />
      ) : node.type === 'branch' ? (
        <BranchSettings node={node} text={text} />
      ) : plugin ? (
        <plugin.Settings
          config={Reflect.get(node, 'config')}
          people={env?.nodes[nodeKey]?.['users'] ?? []}
          readOnly
        />
      ) : (
        <p>{t('center.unavailableNode', { type })}</p>
      )}
    </NodePanelFrame>
  );
}
