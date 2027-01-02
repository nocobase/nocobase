/**
 * The node panel of the community version page (ui.md 5.5): the designer's panel for the step chosen on the flow. Its
 * rules, field permissions and events are facts here, because flow.json decides them; its people can be changed for
 * this environment (`PeopleEditor`).
 */
import { useMemo, useState, type ReactElement, type ReactNode } from 'react';

import { Badge } from '#components/ui/badge';
import { nodeName } from '../lib/flow-describe.js';
import { useApprovalSlots } from '../extensions/slots.js';
import { useApprovalFlowsTranslation } from '../lib/i18n.js';
import type { PackageText } from '../lib/package-text.js';
import type {
  FieldAccess,
  FieldPermissions,
  Flow,
  FlowNode,
  HookManifestItem,
} from '../../shared/definition.js';
import { allowsDraft, applyEnv } from '../../shared/definition.js';
import type { ApprovalEnvView } from '../../shared/management-views.js';
import { containerBranches, findNode, placedNodes } from './flow-model.js';
import { HookEvents } from './hook-events.js';
import { stepHooks } from './hook-steps.js';
import type { FlowDescriber, SettingView } from '../extensions/slots.js';
import { useFlowDescribers } from '../hooks/use-flow-describers.js';
import { settlementMode } from '../../shared/definition/approval-mode.js';
import { NodePanelFrame, type NodePanelVariant } from './node-panel-frame.js';
import { PeopleEditor } from './people-editor.js';
import { Fact, Facts, Hint, Row, Section } from './primitives.js';

type ReadOnlyTab = 'settings' | 'fields' | 'events';
type HandlingNode = Extract<FlowNode, { type: 'approve' | 'handle' }>;

const isHandling = (node: FlowNode): node is HandlingNode =>
  node.type === 'approve' || node.type === 'handle';
const ignore = (): void => undefined;

/** The settings extensions add, on or off. */
function ExtensionFacts({
  settings,
}: {
  readonly settings: readonly SettingView[];
}): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  return (
    <>
      {settings.map((setting) => (
        <Fact
          key={setting.key}
          label={setting.label}
          {...(setting.hint ? { hint: setting.hint } : {})}
          value={
            setting.checked && setting.detail
              ? setting.detail
              : t(`admin.environmentPeople.${setting.checked ? 'on' : 'off'}`)
          }
        />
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
  /** Offers closing the panel, which a sheet needs; beside the flow it always stays. */
  readonly showClose?: boolean;
  readonly onClose?: () => void;
  /** Optional initiator count summary shown beneath `PeopleEditor` on the `start` node. */
  readonly initiatorCount?: ReactNode;
}

function StartSettings({
  flow,
}: Pick<ReadOnlyNodePanelProps, 'flow'>): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  const flowDescribers = useFlowDescribers();
  const extra = flowDescribers.flatMap(
    (describer) => describer.flowSettings?.(flow) ?? [],
  );
  const settings = flow.settings ?? {};
  return (
    <>
      <Section title={t('admin.start.submitting')}>
        <Facts>
          <Fact
            label={t('admin.start.draft')}
            hint={t('admin.start.draftHint')}
            value={t(
              `admin.environmentPeople.${allowsDraft(flow.start ?? {}) ? 'on' : 'off'}`,
            )}
          />
        </Facts>
      </Section>
      <Section title={t('admin.designerView.settings.rules')}>
        <Facts>
          <Fact
            label={t('admin.designerView.settings.withdraw')}
            value={t(
              `admin.designerView.settings.withdraw_${settings.withdraw ?? 'beforeFirstAction'}`,
            )}
          />
          <Fact
            label={t('admin.designerView.settings.onEmpty')}
            value={t(
              `admin.designerView.settings.onEmpty_${
                settings.onEmpty ??
                flowDescribers.find((d) => d.defaultEmpty)?.defaultEmpty ??
                'fail'
              }`,
            )}
          />
          <Fact
            label={t('admin.designerView.settings.onApplicant')}
            value={t(
              `admin.designerView.settings.onApplicant_${settings.onApplicant ?? 'normal'}`,
            )}
          />
          <ExtensionFacts settings={extra} />
        </Facts>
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
  fieldTitle,
}: Pick<ReadOnlyNodePanelProps, 'flow' | 'fieldTitle'> & {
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
  const method =
    first((describer) => describer.method?.(node)) ??
    (settlementMode(node) === 'all' ? 'all' : 'any');
  const extension = flowDescribers
    .flatMap((describer) => describer.methods ?? [])
    .find((option) => option.value === method);
  const onOff = (on: boolean): string =>
    t(`admin.environmentPeople.${on ? 'on' : 'off'}`);
  return (
    <>
      {when ? (
        <Section title={t('admin.flowView.details.condition')}>
          <Condition when={when} />
        </Section>
      ) : null}
      <Section title={t('admin.designerView.settings.rules')}>
        <Facts>
          <Fact
            label={modeLabel}
            hint={
              extension
                ? extension.hint
                : t(`admin.designerView.settings.methodHint_${method}`)
            }
            value={
              extension?.label ??
              t(`admin.designerView.settings.method_${method}`)
            }
          />
          {approve ? (
            <Fact
              label={t('admin.designerView.settings.reject')}
              hint={
                first((describer) => describer.rejectHint?.(node)) ??
                t('admin.designerView.settings.rejectHint')
              }
              value={onOff(actions.reject ?? true)}
            />
          ) : null}
          <Fact
            label={t('admin.designerView.settings.return')}
            hint={t('admin.designerView.settings.returnHint')}
            value={
              returns === false || !returns.length
                ? onOff(false)
                : returns.map((target) => (
                    <span key={target} className='block'>
                      {t(`admin.designerView.settings.return_${target}`)}
                    </span>
                  ))
            }
          />
          <ExtensionFacts
            settings={flowDescribers.flatMap(
              (describer) => describer.nodeSettings?.(node, flow) ?? [],
            )}
          />
        </Facts>
      </Section>
      <Section title={t('admin.designerView.settings.comments')}>
        <Facts>
          {approve ? (
            <>
              <Fact
                label={t('admin.designerView.settings.approveNeedsComment')}
                value={onOff(actions.approveNeedsComment ?? false)}
              />
              <Fact
                label={t('admin.designerView.settings.rejectNeedsComment')}
                value={onOff(actions.rejectNeedsComment ?? true)}
              />
            </>
          ) : (
            <Fact
              label={t('admin.designerView.settings.doneNeedsComment')}
              value={onOff(actions.doneNeedsComment ?? false)}
            />
          )}
        </Facts>
      </Section>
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
  permissions,
  fieldTitle,
}: {
  readonly column: string;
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
            <Badge variant='outline' className='shrink-0 font-normal'>
              {t(`admin.designerView.access.${access}`)}
            </Badge>
          </li>
        );
      })}
    </ul>
  );
}

/** What a step's settings say: its people, which can be changed for this environment, and its rules as facts. */
export function ReadOnlyNodeSettings({
  flow: definition,
  nodeKey,
  env,
  title,
  fieldTitle,
  text,
  roleTitle,
  initiatorCount,
}: Pick<
  ReadOnlyNodePanelProps,
  | 'flow'
  | 'nodeKey'
  | 'env'
  | 'fieldTitle'
  | 'text'
  | 'roleTitle'
  | 'initiatorCount'
> & {
  /** The step's name. */
  readonly title: string;
}): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  const flow = useMemo(() => applyEnv(definition, env), [definition, env]);
  const node = nodeKey === 'start' ? undefined : findNode(flow, nodeKey)?.node;
  const type = node?.type ?? 'start';
  const plugin = useApprovalSlots().nodeTypes.find(
    (item) => item.type === type,
  );
  return (
    <>
      <PeopleEditor
        flow={definition}
        env={env}
        stepKey={nodeKey}
        name={title}
        title={
          node && isHandling(node)
            ? t(
                node.type === 'approve'
                  ? 'admin.flowView.diagram.approvers'
                  : 'admin.flowView.diagram.handlers',
              )
            : node
              ? t('admin.designerView.settings.ccTo')
              : t('admin.start.who')
        }
        roleTitle={roleTitle}
        fieldTitle={fieldTitle}
      />
      {!node ? initiatorCount : null}
      {!node ? (
        <StartSettings flow={flow} />
      ) : isHandling(node) ? (
        <HandlingSettings node={node} flow={flow} fieldTitle={fieldTitle} />
      ) : node.type === 'cc' ? (
        <Hint>{t('admin.designerView.settings.ccHint')}</Hint>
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
    </>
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
  showClose = false,
  onClose = ignore,
  initiatorCount,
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
        showClose={showClose}
        onClose={onClose}
      >
        {events}
      </NodePanelFrame>
    );
  if (nodeKey !== 'start' && !node)
    return (
      <NodePanelFrame
        variant={variant}
        title={t('admin.designerView.missing')}
        showClose={showClose}
        onClose={onClose}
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
      showClose={showClose}
      onClose={onClose}
    >
      {shown === 'events' ? (
        events
      ) : shown === 'fields' ? (
        <FieldsTab
          column={nodeKey}
          permissions={permissions}
          fieldTitle={fieldTitle}
        />
      ) : null}
      {/* Hidden rather than removed, so people being changed stay while another tab is looked at. */}
      <div hidden={shown !== 'settings'} className='grid gap-5'>
        <ReadOnlyNodeSettings
          flow={definition}
          nodeKey={nodeKey}
          env={env}
          title={title}
          fieldTitle={fieldTitle}
          text={text}
          roleTitle={roleTitle}
          initiatorCount={initiatorCount}
        />
      </div>
    </NodePanelFrame>
  );
}
