import { temporalDefault } from '../../../shared/definition/field-model.js';
import { fieldViews } from '../../../shared/field-display.js';
import { relationOptions } from '../relations.js';
import { COLLECTIONS } from '../../../shared/names.js';
import type { FlowModel } from '../../compiler/index.js';
import type { FlowRow } from '../../definitions/service.js';
import { ApprovalFlowsError } from '../../errors.js';
import { modelText } from '../../engine/engine.js';
import { type RequestRow } from '../../engine/rows.js';
import { checkWritable, fieldAccess } from '../fields.js';
import { modelDisplay } from '../display.js';
import { modelFields } from '../../../shared/definition/model.js';
import { userRefs } from '../users.js';
import type {
  ApprovalFlowCard,
  ApprovalFieldView,
  ApprovalStartForm,
  ApprovalPathStepView,
} from '../../../shared/views.js';
import { type Viewer, fail } from './shared.js';
import type { ViewContext } from './context.js';
import { versionNo, formPage, nodeName } from './presentation.js';
import { documentDetail } from './detail.js';

// ---------------------------------------------------------------------------------------------------------------
// Starting (section 3).

/** The approvals `viewer` may start now. */
export async function startable(
  ctx: ViewContext,
  viewer: Viewer,
): Promise<ApprovalFlowCard[]> {
  const db = ctx.db();
  const flows = await db.repository<FlowRow>(COLLECTIONS.flows).findMany({
    sort: (s) => s.field('key').asc(),
  });
  const enabled = new Set(
    (
      await db
        .repository<{ key: string; enabled: boolean }>(COLLECTIONS.settings)
        .findMany({ filter: { enabled: true } })
    ).map((row) => row.key),
  );
  const cards: ApprovalFlowCard[] = [];
  for (const flow of flows) {
    if (flow.currentVersionId === null || !enabled.has(flow.key)) continue;
    const model = await ctx.options.definitions.versionFor(flow.key);
    if (!model || !(await ctx.options.engine.isInitiator(model, viewer.id)))
      continue;
    cards.push(card(model, viewer.locale));
  }
  return cards;
}

function card(model: FlowModel, locale?: string): ApprovalFlowCard {
  const { approval } = model;
  return {
    key: model.key,
    name: modelText(model, approval.name, locale),
    icon: approval.icon ?? 'file-check',
    category: approval.category
      ? modelText(model, approval.category, locale)
      : '',
    ...(approval.description
      ? { description: modelText(model, approval.description, locale) }
      : {}),
  };
}

export async function startForm(
  ctx: ViewContext,
  key: string,
  viewer: Viewer,
  requestId?: string,
  draftId?: string,
): Promise<ApprovalStartForm> {
  const model = await ctx.options.engine.startable(key, viewer.id, draftId);
  const description = model.approval.description
    ? modelText(model, model.approval.description, viewer.locale)
    : undefined;
  const formFields = fieldViews(
    fieldAccess(model, [], 'start'),
    modelFields(model.documentModel),
    modelDisplay(model, viewer.locale),
    model.approval.startFormOrder,
  );
  const usesActor = (field: ApprovalFieldView) =>
    (field.permission === 'edit' || field.permission === 'req') &&
    field.relation?.kind === 'person' &&
    model.documentModel.properties[field.name]?.source?.defaultValue ===
      '{{actor.id}}';
  const actor = formFields.some(usesActor)
    ? (await userRefs(ctx.db(), [viewer.id])).get(viewer.id)
    : undefined;
  const receipt = requestId
    ? await ctx
        .db()
        .repository<RequestRow>(COLLECTIONS.requests)
        .findOne({
          filter: {
            runId: '0',
            requestId,
            operation: `start:${key}:${viewer.id}`,
          },
        })
    : undefined;
  const createdDocumentId =
    receipt?.operation === `start:${key}:${viewer.id}` &&
    receipt.requestId === requestId
      ? receipt?.response.documentId
      : undefined;
  const defaultTime = new Date();
  return {
    key,
    viewerId: viewer.id,
    ...(typeof createdDocumentId === 'string' ? { createdDocumentId } : {}),
    versionId: model.versionId,
    revision: model.revision,
    versionNo: await versionNo(ctx, model.versionId),
    name: modelText(model, model.approval.name, viewer.locale),
    icon: model.approval.icon ?? 'file-check',
    ...(description ? { description } : {}),
    fields: formFields.map((field) => {
      if (actor && usesActor(field))
        return {
          ...field,
          defaultValue: field.relation?.multiple ? [actor] : actor,
        };
      const source = model.documentModel.properties[field.name]?.source;
      const defaultValue =
        source && !source.readOnly
          ? temporalDefault(source, defaultTime, viewer.timeZone)
          : undefined;
      if (defaultValue !== undefined) return { ...field, defaultValue };
      if (field.permission === 'read') {
        const { defaultValue: _default, ...withoutDefault } = field;
        return withoutDefault;
      }
      return field;
    }),
    draftAllowed: model.start.draft,
    ...(await formPage(ctx, model, 'start', viewer.locale)),
  };
}

export async function hasStartablePeopleField(
  ctx: ViewContext,
  key: string,
  viewer: Viewer,
): Promise<boolean> {
  const model = await ctx.options.engine
    .startable(key, viewer.id)
    .catch((error: unknown) => {
      if (
        error instanceof ApprovalFlowsError &&
        (error.code === 'NOT_INITIATOR' || error.code === 'APPROVAL_DISABLED')
      )
        return undefined;
      throw error;
    });
  if (!model) return false;
  const people = (
    field: import('../../../shared/definition/field-model.js').DocumentField,
  ): boolean =>
    field.target === 'users' || (field.fields?.some(people) ?? false);
  return Object.values(model.documentModel.properties).some(
    ({ source }) =>
      source &&
      !source.readOnly &&
      ['edit', 'req'].includes(model.access('start', source.name) ?? '') &&
      people(source),
  );
}

export async function startRelationOptions(
  ctx: ViewContext,
  key: string,
  viewer: Viewer,
  field: string,
  documentId?: string,
  targetKey?: string,
  bindings?: Readonly<Record<string, unknown>>,
  all?: boolean,
  q?: string,
): Promise<import('@nocobase/lifecycle').JsonObject[]> {
  const top = field.split('.')[0];
  let model: FlowModel | undefined;
  if (documentId) {
    const document = await documentDetail(ctx, documentId, viewer);
    if (
      document.approvalKey !== key ||
      !document.fields.some(
        ({ name, permission }) =>
          name === top && (permission === 'req' || permission === 'edit'),
      )
    )
      fail('FIELD_NOT_WRITABLE', 'The relation is not writable here.');
    model = document.version
      ? await ctx.options.definitions.model(document.version.id)
      : await ctx.options.definitions.versionFor(key);
  } else {
    model = await ctx.options.engine.startable(key, viewer.id);
    checkWritable(model, 'start', { [top]: null });
  }
  if (!model) fail('APPROVAL_DISABLED', 'The approval has no current version.');
  if (model.documentModel.properties[top]?.readOnly)
    fail('FIELD_NOT_WRITABLE', 'The relation is not writable here.');
  return relationOptions(
    ctx.db(),
    model,
    viewer.authorization,
    field,
    targetKey,
    bindings,
    all,
    q,
  );
}

/** The path a document with `values` would take if `viewer` submitted it now. */
export async function previewPath(
  ctx: ViewContext,
  key: string,
  viewer: Viewer,
  values: Readonly<Record<string, unknown>>,
  expected?: {
    draftId?: string | undefined;
    versionId?: string | undefined;
    revision?: number | undefined;
  },
): Promise<ApprovalPathStepView[]> {
  const model = await ctx.options.engine.startable(
    key,
    viewer.id,
    expected?.draftId,
  );
  if (
    (expected?.versionId !== undefined &&
      expected.versionId !== model.versionId) ||
    (expected?.revision !== undefined && expected.revision !== model.revision)
  )
    fail('DOCUMENT_CHANGED', 'Refresh the form to preview this version.');
  const steps = await ctx.options.engine.previewPath(model, values, viewer.id);
  const refs = await userRefs(
    ctx.db(),
    steps.flatMap((step) => step.assignees),
  );
  return steps.map((step) => ({
    ...step,
    // The engine names a step in the first locale it finds; the launch page shows it in the viewer's.
    name: nodeName(model, step.nodeKey, viewer.locale),
    assignees: step.assignees.map((id) => refs.get(id)!),
  }));
}
