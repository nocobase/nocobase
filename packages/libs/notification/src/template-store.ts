import { randomUUID } from 'node:crypto';
import {
  isUniqueConstraintViolation,
  type DatabaseManager,
  type Row,
} from '@nocobase/db';
export const DEFAULT_TEMPLATE_CHANNEL = '*';

export interface NotificationTemplateKey {
  readonly templateId: string;
  readonly channelType: string;
  readonly locale: string;
}

export interface NotificationTemplateOverride {
  readonly defaults?: { title: string; body: string };
  readonly title: string | null;
  readonly body: string | null;
  readonly revision: number;
  readonly updatedById?: string | null;
  readonly updatedAt?: string;
}

export interface NotificationTemplateSaveInput {
  readonly title: string | null;
  readonly body: string | null;
  readonly expectedRevision: number;
  readonly updatedById?: string;
}

export interface NotificationTemplateStore {
  get(
    key: NotificationTemplateKey,
  ): Promise<NotificationTemplateOverride | undefined>;

  save(
    key: NotificationTemplateKey,
    input: NotificationTemplateSaveInput,
  ): Promise<'saved' | 'conflict'>;

  listMany?(
    templateIds: readonly string[],
  ): Promise<
    readonly (NotificationTemplateKey & NotificationTemplateOverride)[]
  >;
  list?(
    templateId: string,
  ): Promise<
    readonly (NotificationTemplateKey & NotificationTemplateOverride)[]
  >;
}
interface TemplateRow extends Row {
  id: string;
  templateId: string;
  channelType: string;
  locale: string;
  title: string | null;
  body: string | null;
  revision: number;
  createdAt: string;
  updatedBy: string | null;
  updatedAt: string;
}

/** Drivers return an instant as a `Date`, as ISO text, or as text without a zone, which is stored in UTC. */
function isoTime(value: unknown): string {
  const text = String(value);
  const time =
    value instanceof Date
      ? value
      : new Date(
          /^\d{4}-\d{2}-\d{2}[T ][\d:.]+$/u.test(text)
            ? text.replace(' ', 'T') + 'Z'
            : text,
        );
  return Number.isNaN(time.getTime()) ? text : time.toISOString();
}

function templateOverride(row: TemplateRow): NotificationTemplateOverride {
  return {
    title: row.title,
    body: row.body,
    revision: Number(row.revision),
    updatedById: row.updatedBy,
    updatedAt: isoTime(row.updatedAt),
  };
}

export class DatabaseNotificationTemplateStore implements NotificationTemplateStore {
  private tableExists = false;
  constructor(protected readonly database: DatabaseManager) {}

  /** During installation and rolling upgrades the plugin migration may not have run yet. */
  private async ready(): Promise<boolean> {
    this.tableExists ||= Boolean(
      await this.database.collections().getPhysical('notificationTemplates'),
    );
    return this.tableExists;
  }

  async get(
    key: NotificationTemplateKey,
  ): Promise<NotificationTemplateOverride | undefined> {
    if (!(await this.ready())) return undefined;
    const [row] = await this.database
      .query()
      .selectFrom<TemplateRow>('notificationTemplates')
      .select(['title', 'body', 'revision', 'updatedBy', 'updatedAt'])
      .where('templateId', '=', key.templateId)
      .where('channelType', '=', key.channelType)
      .where('locale', '=', key.locale)
      .execute<TemplateRow>();
    return row ? templateOverride(row) : undefined;
  }

  async list(
    templateId: string,
  ): Promise<
    readonly (NotificationTemplateKey & NotificationTemplateOverride)[]
  > {
    return this.listMany([templateId]);
  }
  async listMany(
    templateIds: readonly string[],
  ): Promise<
    readonly (NotificationTemplateKey & NotificationTemplateOverride)[]
  > {
    if (!templateIds.length || !(await this.ready())) return [];
    const rows = await this.database
      .query()
      .selectFrom<TemplateRow>('notificationTemplates')
      .select([
        'templateId',
        'channelType',
        'locale',
        'title',
        'body',
        'revision',
        'updatedBy',
        'updatedAt',
      ])
      .where('templateId', 'in', [...templateIds])
      .execute<TemplateRow>();
    return rows.map((row) => ({
      templateId: row.templateId,
      channelType: row.channelType,
      locale: row.locale,
      ...templateOverride(row),
    }));
  }

  async save(
    key: NotificationTemplateKey,
    input: NotificationTemplateSaveInput,
  ): Promise<'saved' | 'conflict'> {
    const now = new Date().toISOString();
    const fields = {
      title: input.title,
      body: input.body,
      revision: input.expectedRevision + 1,
      updatedBy: input.updatedById ?? null,
      updatedAt: now,
    };

    if (input.expectedRevision > 0) {
      const { updatedCount } = await this.database
        .query()
        .updateTable<TemplateRow>('notificationTemplates')
        .set(fields)
        .where('templateId', '=', key.templateId)
        .where('channelType', '=', key.channelType)
        .where('locale', '=', key.locale)
        .where('revision', '=', input.expectedRevision)
        .execute();
      return (updatedCount ?? 0) === 1 ? 'saved' : 'conflict';
    }

    try {
      await this.database
        .query()
        .insertInto<TemplateRow>('notificationTemplates')
        .values({ id: randomUUID(), createdAt: now, ...key, ...fields })
        .execute();
      return 'saved';
    } catch (error) {
      if (isUniqueConstraintViolation(error)) return 'conflict';
      throw error;
    }
  }
}
