import {
  ownsNoticeDefaults,
  type BuiltinNoticeDefaults,
  type NoticeEvent,
  type NoticeExtension,
  type RegisteredNoticeDefaults,
} from '../../shared/notifications/templates.js';

export function extensionValues(
  variables: NoticeExtension['variables'],
  values: Readonly<Record<string, string>> | undefined,
): Record<string, string> {
  return Object.fromEntries(
    variables.flatMap(({ name }) => {
      const value = values?.[name];
      return typeof value === 'string' ? [[name, value]] : [];
    }),
  );
}

/** The extensions available to this application's package checker and designer. */
export class ApprovalNoticeExtensions {
  private readonly events = new Map<string, NoticeExtension>();
  private readonly builtins = new Map<NoticeEvent, BuiltinNoticeDefaults>();

  public add(definition: NoticeExtension): () => void {
    if (this.events.has(definition.event))
      throw new Error('Approval event already registered: ' + definition.event);
    this.events.set(definition.event, definition);
    return () => {
      if (this.events.get(definition.event) === definition)
        this.events.delete(definition.event);
    };
  }

  public list(): readonly NoticeExtension[] {
    return [...this.events.values()];
  }

  /**
   * Supplies the default texts of a built-in event this package produces no texts for (such as
   * `unassigned`), by locale. Without them the event's notification kind is not offered and nothing is sent.
   */
  public addDefaults(
    event: NoticeEvent,
    defaults: BuiltinNoticeDefaults,
  ): () => void {
    if (ownsNoticeDefaults(event))
      throw new Error('Approval event has its own defaults: ' + event);
    if (this.builtins.has(event))
      throw new Error('Approval event defaults already registered: ' + event);
    if (!Object.keys(defaults).length)
      throw new Error('Approval event defaults require a locale: ' + event);
    this.builtins.set(event, defaults);
    return () => {
      if (this.builtins.get(event) === defaults) this.builtins.delete(event);
    };
  }

  public defaults(): RegisteredNoticeDefaults {
    return Object.fromEntries(this.builtins);
  }
}
