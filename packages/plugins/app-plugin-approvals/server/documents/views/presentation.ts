import { chunked } from '../../batches.js';
import { compatibleDraft } from '../relations.js';
import type { DatabaseConnection } from '@nocobase/db';
import { COLLECTIONS } from '../../../shared/names.js';
import type { DocumentFields, DocumentState } from '../lifecycle.js';
import type { CompiledNode, FlowModel } from '../../compiler/index.js';
import { documentTitle, modelText } from '../../engine/engine.js';
import { type TaskRow } from '../../engine/rows.js';
import { fieldAccess, visibleValues } from '../fields.js';
import { type ApprovalUserRef } from '../users.js';
import type { ApprovalPageAssets } from '../../../shared/views.js';
import { type Id, type Viewer, type Identity } from './shared.js';
import type { ViewContext } from './context.js';

export function draftTitle(
  ctx: ViewContext,
  document: Pick<DocumentFields, 'id' | 'title' | 'localizedTitles'>,
  model: FlowModel,
  draft: ReturnType<typeof compatibleDraft>,
  applicant: ApprovalUserRef | undefined,
  locale?: string,
): string {
  const access = fieldAccess(model, [], 'start');
  const fallback = ctx.options.defaultLocale ?? 'en-US';
  const templates = model.approval.localizedTitles;
  const language = [locale, fallback].find(
    (lang) => lang && Object.hasOwn(templates ?? {}, lang),
  );
  if (
    model.unsafeReferences.has(
      language ? 'localizedTitles/' + language : 'title',
    )
  )
    return `${modelText(model, model.approval.name, locale)} #${String(document.id)}`;
  return documentTitle(
    model,
    visibleValues(draft.values, access),
    { ...applicant },
    String(document.id),
    language ? templates?.[language] : model.approval.title,
    language ?? fallback,
  );
}

export function nodeName(
  model: FlowModel,
  key: string,
  locale?: string,
): string {
  const node: CompiledNode | undefined = model.places.get(key)?.node;
  if (!node) return key;
  const name = modelText(model, node.name, locale);
  // A branch nobody named only has the key the compiler made up for it; the check warns about it instead.
  return node.type === 'branch' && name === `node.${key}` ? '' : name;
}

export async function formPage(
  ctx: ViewContext,
  model: FlowModel,
  node: string | null,
  locale?: string,
): Promise<{ ui: ApprovalPageAssets | null; uiUnavailable?: boolean }> {
  const ui = await page(
    ctx,
    model,
    node,
    locale ?? ctx.options.defaultLocale ?? 'en-US',
  );
  return {
    ui,
    ...(!ui && node && model.files.has(`steps/${node}.tsx`)
      ? { uiUnavailable: true }
      : {}),
  };
}

/** A node's own page in `model`'s version, or `null` for the default form (package.md 6.3). */
export async function page(
  ctx: ViewContext,
  model: FlowModel,
  node: string | null,
  locale?: string,
): Promise<ApprovalPageAssets | null> {
  if (!node || !ctx.options.uiCode) return null;
  const assets = await ctx.options.uiCode.page(model.key, model.files, node);
  if (!assets || !locale) return assets;
  return {
    ...assets,
    texts: {
      ...Object.fromEntries(
        [...model.locales.values()].reverse().flatMap(Object.entries),
      ),
      ...model.locales.get(locale),
    },
  };
}

/**
 * Whose page a person sees on a document (api.md section 4): the node of their open task; the start form while
 * they are the applicant of a draft or a returned document; otherwise the last node they handled.
 */
export function pageNode(
  ctx: ViewContext,
  status: DocumentState,
  identity: Identity,
  myOpen: readonly TaskRow[],
  runTasks: readonly TaskRow[],
  viewer: Viewer,
): string | null {
  if (myOpen[0]) return myOpen[0].nodeKey;
  if (identity.applicant && (status === 'draft' || status === 'returned'))
    return 'start';
  const handled = runTasks.filter(
    (task) =>
      task.assigneeId === viewer.id && ctx.acted().includes(task.status),
  );
  return handled[handled.length - 1]?.nodeKey ?? null;
}

export async function versionNo(
  ctx: ViewContext,
  versionId: Id,
): Promise<number> {
  const row = await ctx
    .db()
    .repository<{ id: Id; no: number }>(COLLECTIONS.versions)
    .findOne({ filter: { id: versionId } });
  return row?.no ?? 0;
}

export async function versionNosOf(
  db: DatabaseConnection,
  versionIds: readonly Id[],
  existing: Map<string, number> = new Map<string, number>(),
): Promise<Map<string, number>> {
  const missing = [
    ...new Set(versionIds.map(String).filter((id) => !existing.has(id))),
  ];
  for (const batch of chunked(missing)) {
    const rows = await db
      .repository<{ id: Id; no: number }>(COLLECTIONS.versions)
      .findMany({
        filter: (f) => f.or(batch.map((id) => f.number('id').eq(id))),
        select: (s) => s.fields('id', 'no'),
      });
    for (const row of rows) existing.set(String(row.id), row.no);
  }
  for (const id of missing) if (!existing.has(id)) existing.set(id, 0);
  return existing;
}
