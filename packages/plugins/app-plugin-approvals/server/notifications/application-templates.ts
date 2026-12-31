import {
  isUniqueConstraintViolation,
  type DatabaseConnection,
} from '@nocobase/db';
import { COLLECTIONS } from '../../shared/names.js';
import {
  type ApplicationNoticeTemplates,
  type TemplateParts,
} from '../../shared/notifications/templates.js';

interface TemplateRow {
  event: string;
  channelType: string;
  locale: string;
  revision: number;
  title: string | null;
  body: string | null;
}

function overrides(row: TemplateRow): TemplateParts {
  return {
    ...(row.title && { title: row.title }),
    ...(row.body && { body: row.body }),
  };
}

function hasOverrides(row: TemplateRow): boolean {
  return Boolean(row.title?.trim() || row.body?.trim());
}

export async function applicationTemplates(
  db: DatabaseConnection,
  events: readonly string[],
): Promise<ApplicationNoticeTemplates> {
  const rows = await db
    .repository<TemplateRow>(COLLECTIONS.noticeTemplates)
    .findMany({
      filter: (f) => f.or(events.map((event) => f.string('event').eq(event))),
    });
  const templates: ApplicationNoticeTemplates = Object.create(
    null,
  ) as ApplicationNoticeTemplates;
  for (const row of rows) {
    if (!hasOverrides(row)) continue;
    ((templates[row.event] ??= Object.create(null) as Record<
      string,
      Record<string, TemplateParts>
    >)[row.channelType] ??= {})[row.locale] = overrides(row);
  }
  return templates;
}

/** Every saved edition of an event, restored ones included. */
export async function templateEditions(
  db: DatabaseConnection,
  event: string,
): Promise<
  readonly {
    readonly channelType: string;
    readonly locale: string;
    readonly revision: number;
    readonly title: string | null;
    readonly body: string | null;
  }[]
> {
  return db
    .repository<TemplateRow>(COLLECTIONS.noticeTemplates)
    .findMany({ filter: { event } });
}

export async function templateEdition(
  db: DatabaseConnection,
  event: string,
  channelType: string,
  locale: string,
): Promise<{ revision: number; overrides: TemplateParts }> {
  const row = await db
    .repository<TemplateRow>(COLLECTIONS.noticeTemplates)
    .findOne({ filter: { event, channelType, locale } });
  return row
    ? { revision: row.revision, overrides: overrides(row) }
    : { revision: 0, overrides: {} };
}

export async function saveTemplate(
  db: DatabaseConnection,
  event: string,
  channelType: string,
  locale: string,
  parts: TemplateParts,
  revision: number,
): Promise<'saved' | 'conflict'> {
  const repository = db.repository<TemplateRow>(COLLECTIONS.noticeTemplates);
  const values = {
    title: parts.title ?? null,
    body: parts.body ?? null,
    revision: revision + 1,
  };
  if (revision) {
    const { updatedCount } = await repository.updateMany({
      filter: { event, channelType, locale, revision },
      values,
    });
    return updatedCount === 1 ? 'saved' : 'conflict';
  }
  try {
    await repository.createOne({
      values: { event, channelType, locale, ...values },
    });
    return 'saved';
  } catch (error) {
    if (isUniqueConstraintViolation(error)) return 'conflict';
    throw error;
  }
}
