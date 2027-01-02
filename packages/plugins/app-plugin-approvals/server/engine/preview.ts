import type { CompiledNode, FlowModel } from '../compiler/index.js';
import { numericDocumentValues } from '../documents/fields.js';
import { ApprovalFlowsError } from '../errors.js';

import { matchChildren, chooseBranch, nodeAfter, stepOutput } from './flow.js';
import { type NodeRunRow } from './rows.js';

import { text } from './titles.js';
import { type PathStep } from './types.js';

import type { EngineContext } from './context.js';
export class PathPreview {
  public constructor(private readonly ctx: EngineContext) {}
  /**
   * The path a document of `initiatorId` with `record` would take from `from` (the first node when left out):
   * branches chosen on the values as they are, the people each node would get now (api.md section 3, `previewPath`).
   * Nothing is written. A node whose people cannot be resolved has none.
   */
  public async previewPath(
    model: FlowModel,
    record: Readonly<Record<string, unknown>>,
    initiatorId: string,
    from?: CompiledNode,
    history: readonly NodeRunRow[] = [],
    simulate = false,
    pluginResults?: import('../node-types.js').PluginPreviewResults,
  ): Promise<PathStep[]> {
    const people = await this.ctx.data.snapshot(model, initiatorId, []);
    const applicant = await this.ctx.store.user(
      this.ctx.options.database.connection(),
      initiatorId,
    );
    // History is ordered by execution. Preview assumes each remaining work step succeeds.
    const outputs = new Map<
      string,
      { outcome: string | null; values?: unknown }
    >();
    const previewPlugin = async (
      node: Extract<CompiledNode, { type: 'plugin' }>,
      matchedKeys: readonly string[] | undefined,
    ) => {
      const plugin = this.ctx.options.extensions?.nodeTypes.get(
        node.pluginType,
      );
      if (!plugin) return;
      const result = pluginResults?.get(node.key);
      if (result) {
        if (result.kind !== 'complete') return;
        if (!plugin.outcomes.includes(result.outcome))
          throw new ApprovalFlowsError(
            'INVALID_ARGUMENT',
            'Undeclared approval node outcome.',
          );
        if (result.save) record = { ...record, ...result.save };
        outputs.set(node.key, stepOutput(result.outcome, result));
        return {};
      }
      const preview = await plugin.preview?.(node.compiled, {
        initiatorId,
        record,
        ...(matchedKeys ? { matchedKeys } : {}),
      });
      outputs.set(node.key, {
        values: preview?.values,
        outcome: preview?.outcome ?? plugin.outcomes[0] ?? null,
      });
      return { description: preview?.description };
    };
    for (const row of history) {
      const visit = model.places.get(row.nodeKey)?.node;
      if (visit?.type === 'plugin')
        for (const branch of visit.container?.branches ?? [])
          outputs.set(branch.key, { outcome: null });
      if (row.status === 'completed')
        outputs.set(row.nodeKey, stepOutput(row.outcome, row.ext ?? {}));
      else if (row.status === 'active' && visit?.type === 'plugin') {
        if (row.ext?.missingAtEntry) return [];
        // A running container has already selected its children. The document may have changed since entry.
        const keys = visit.container
          ? history
              .filter((child) => child.ext?.containerRunId === String(row.id))
              .map((child) => child.nodeKey)
          : undefined;
        if (!(await previewPlugin(visit, keys))) return [];
      } else if (
        row.status === 'active' &&
        (row.nodeType === 'approve' || row.nodeType === 'handle')
      )
        outputs.set(row.nodeKey, {
          outcome: row.nodeType === 'approve' ? 'approved' : 'done',
        });
    }
    const steps: PathStep[] = [];
    const queue: CompiledNode[] = [];
    let node: CompiledNode | undefined = from ?? model.nodes[0];
    for (let guard = 0; node && guard < model.places.size + 1; guard++) {
      if (node.type === 'plugin') {
        const keys = node.container
          ? matchChildren(node.container.branches, {
              values: numericDocumentValues(model, record),
              relationKey: (field) =>
                model.documentModel.properties[field]?.source?.targetKey,
              steps: outputs,
              ...(applicant ? { applicant } : {}),
            }).keys
          : undefined;
        const preview = await previewPlugin(node, keys);
        // A path that stops here shows none of the children, so the container counts as one step.
        const skippedChildren = preview
          ? (node.container?.branches.length ?? 0) - (keys?.length ?? 0)
          : 0;
        steps.push({
          nodeKey: node.key,
          name: text(model, node.name),
          type: node.pluginType,
          assignees: [],
          ...(preview?.description ? { description: preview.description } : {}),
          ...(skippedChildren ? { skippedChildren } : {}),
        });
        if (!preview) break;
        if (node.container && keys) {
          for (const branch of node.container.branches)
            outputs.set(branch.key, { outcome: null });
          for (const key of keys) {
            const child = model.places.get(key)?.node;
            if (child?.type === 'approve' || child?.type === 'handle')
              queue.push(child);
          }
        }
        if (queue.length) {
          node = queue.shift();
          continue;
        }
        node = nodeAfter(model, node.key);
        continue;
      }
      if (node.type === 'branch') {
        const { branch } = chooseBranch(node, {
          values: numericDocumentValues(model, record),
          relationKey: (field) =>
            model.documentModel.properties[field]?.source?.targetKey,
          steps: outputs,
          ...(applicant ? { applicant } : {}),
        });
        outputs.set(node.key, { outcome: branch?.key ?? null });
        node = branch?.nodes[0] ?? nodeAfter(model, node.key);
        continue;
      }
      const plan = people.plans?.get(node.key);
      if (plan && simulate) {
        const { assignees } = await this.ctx.progression.evaluatePlan(
          plan,
          node.key,
          this.ctx.options.database.connection(),
          people.active,
          record,
          initiatorId,
          applicant,
        );
        steps.push({
          nodeKey: node.key,
          name: text(model, node.name),
          type: node.type,
          assignees,
          ...(!assignees.length && node.type !== 'cc'
            ? { empty: this.ctx.progression.emptyPolicy(model) }
            : {}),
        });
        if (node.type !== 'cc')
          outputs.set(node.key, {
            outcome: node.type === 'approve' ? 'approved' : 'done',
          });
      } else if (plan) {
        steps.push({
          nodeKey: node.key,
          name: text(model, node.name),
          type: node.type,
          assignees: [],
          deferred: true,
        });
        if (node.type !== 'cc')
          outputs.set(node.key, {
            outcome: node.type === 'approve' ? 'approved' : 'done',
          });
      } else if (node.type === 'cc')
        steps.push({
          nodeKey: node.key,
          name: text(model, node.name),
          type: 'cc',
          assignees: this.ctx.progression.assigneesOf(people, node),
        });
      else {
        outputs.set(node.key, {
          outcome: node.type === 'approve' ? 'approved' : 'done',
        });
        let assignees: string[];
        try {
          assignees = this.ctx.progression.assigneesOf(people, node);
        } catch (error) {
          if (
            !(error instanceof ApprovalFlowsError) ||
            error.code !== 'ASSIGNEE_UNAVAILABLE'
          )
            throw error;
          assignees = [];
        }
        steps.push({
          nodeKey: node.key,
          name: text(model, node.name),
          type: node.type,
          assignees,
          policy: this.ctx.progression.policy(node),
          ...(assignees.length
            ? {
                verdict: this.ctx.progression.evaluate(
                  node,
                  assignees.map((userId, i) => ({
                    id: String(i + 1),
                    order: i + 1,
                    state: 'inactive',
                    userId,
                  })),
                ),
              }
            : {}),
          ...(assignees.length === 0
            ? { empty: this.ctx.progression.emptyPolicy(model) }
            : {}),
          ...(model.settings.onApplicant === 'autoApprove' &&
          assignees.includes(initiatorId)
            ? { auto: 'applicant' as const }
            : {}),
        });
      }
      const place = model.places.get(node.key);
      if (place?.container)
        steps[steps.length - 1] = {
          ...steps[steps.length - 1],
          containerKey: place.parent?.node,
        };
      node = queue.shift() ?? nodeAfter(model, node.key);
    }
    return steps;
  }
}
