// LEGACY COMPAT ONLY — DO NOT COPY INTO NEW CODE
import {
  NotificationTemplateRegistry as Core,
  NotificationTemplateInvalidError,
  type NotificationTemplateActor,
  type NotificationTemplateEdition,
  type NotificationTemplateContent,
  type NotificationKindDefinition as Definition,
  type NotificationTemplateRegistryOptions,
} from '@nocobase/notification';
class TemplateStoreConflictError extends NotificationTemplateInvalidError {
  readonly code = 'TEMPLATE_STORE_CONFLICT';

  constructor(id: string) {
    super();
    this.message = `Specify either store or applicationTemplate for notification template "${id}", never both.`;
  }
}

/** @deprecated Use NotificationTemplateStore from @nocobase/notification. Removed in phase 4. */
export interface LegacyEdition {
  readonly applicationTemplate?: {
    /** Keep a separate edition per declared channel type and locale. Defaults to the first declared type. */
    readonly byChannel?: boolean;
    read(
      locale: string,
      channelType?: string,
    ): Promise<NotificationTemplateEdition>;
    /** `actor` names who saved, for the contributor to record with the change. */
    save(
      locale: string,
      overrides: NotificationTemplateEdition['overrides'],
      revision: number,
      actor?: NotificationTemplateActor,
      channelType?: string,
    ): Promise<'saved' | 'invalid' | 'conflict'>;
    sample(
      locale: string,
      source: NotificationTemplateContent,
      channelType?: string,
    ): NotificationTemplateContent;
  };
}
/** @deprecated Use NotificationTemplateDefinition from @nocobase/notification. Removed in phase 4. */
export type NotificationTemplateDefinition =
  import('@nocobase/notification').NotificationTemplateDefinition &
    LegacyEdition;
/** @deprecated Use NotificationKindDefinition from @nocobase/notification. Removed in phase 4. */
export type NotificationKindDefinition = Definition & LegacyEdition;
/** @deprecated Use NotificationService.templates from @nocobase/notification. Removed in phase 4. */
export class LegacyTemplateRegistryAdapter {
  readonly core: Core;
  constructor(options: NotificationTemplateRegistryOptions = {}, core?: Core) {
    this.core = core ?? new Core(options);
  }
  register(d: NotificationKindDefinition): () => void {
    const app = d.applicationTemplate;
    if (!app) return this.core.register(d);
    if (d.store) throw new TemplateStoreConflictError(d.id);
    return this.core.register({
      ...d,
      byChannel: app.byChannel ?? false,
      sampleText: app.sample.bind(app),
      store: {
        async get(key) {
          const edition = await app.read(
            key.locale,
            ...(key.channelType === '*' ? [] : [key.channelType]),
          );
          return {
            ...edition,
            title: edition.overrides.title ?? null,
            body: edition.overrides.body ?? null,
          };
        },
        async save(key, input) {
          const actor = input.updatedById
            ? { userId: input.updatedById }
            : undefined;
          const overrides = {
            ...(input.title !== null && { title: input.title }),
            ...(input.body !== null && { body: input.body }),
          };
          const result =
            key.channelType !== '*'
              ? await app.save(
                  key.locale,
                  overrides,
                  input.expectedRevision,
                  actor,
                  key.channelType,
                )
              : actor
                ? await app.save(
                    key.locale,
                    overrides,
                    input.expectedRevision,
                    actor,
                  )
                : await app.save(key.locale, overrides, input.expectedRevision);
          if (result === 'invalid')
            throw new NotificationTemplateInvalidError();
          return result;
        },
      },
    });
  }
  list(): ReturnType<Core['list']> {
    return this.core.list();
  }
  get(...args: Parameters<Core['get']>): ReturnType<Core['get']> {
    return this.core.get(...args);
  }
  kind(id: string): ReturnType<Core['kind']> {
    return this.core.kind(id);
  }
  templateSummary(id: string): ReturnType<Core['templateSummary']> {
    return this.core.templateSummary(id);
  }
  preview(
    template: string,
    locale: string,
    draft?: NotificationTemplateEdition['overrides'],
    channelType?: string,
    previewChannelType?: string,
  ): ReturnType<Core['preview']> {
    return this.core.preview({
      template,
      locale,
      ...(draft && { draft }),
      ...(channelType && { channelType }),
      ...(previewChannelType && { previewChannelType }),
    });
  }
  async saveTemplate(
    template: string,
    locale: string,
    overrides: NotificationTemplateEdition['overrides'],
    expectedRevision: number,
    actor?: NotificationTemplateActor,
    channelType?: string,
  ): Promise<'saved' | 'conflict' | 'invalid' | 'unavailable'> {
    if (!this.core.editable(template)) return 'unavailable';
    try {
      return (
        await this.core.save({
          template,
          locale,
          title: overrides.title ?? null,
          body: overrides.body ?? null,
          expectedRevision,
          ...(actor && { updatedBy: actor.userId }),
          ...(channelType && { channelType }),
        })
      ).status;
    } catch (e) {
      if (e instanceof NotificationTemplateInvalidError) return 'invalid';
      throw e;
    }
  }
}
