import {
  modelDisplayEntry,
  modelFields,
  type ApprovalModel,
} from '../definition/model.js';
import { fieldDisplay } from '../field-display.js';
import { formatShownValue } from '../value-format.js';
import type { DisplayStatus } from '../locales/document-display.en-US.js';
import { documentDisplay } from '../locales/document-display.js';
import {
  builtinTemplate,
  noticeTemplate,
  renderNotice,
  translation,
  type ApplicationNoticeTemplates,
  type ChannelOptions,
  type NoticeExtension,
  type RegisteredNoticeDefaults,
  type TemplateParts,
  type Messages,
  type NoticeEvent,
} from './templates.js';
import { withDocumentLink } from './defaults-v1.js';

export interface NoticeFact {
  readonly document: {
    id: string;
    url?: string | undefined;
    title: string;
    refKey: string | null;
    documentNo?: string | null;
    status: DisplayStatus;
  };
  readonly approval: { key: string; name: string };
  readonly node?: { key: string; name: string } | undefined;
  readonly actor?: { nickname?: string; username?: string } | undefined;
  readonly applicant?:
    { nickname?: string; username?: string; email?: string } | undefined;
  readonly action: { type: string; comment: string | null };
  readonly values: Readonly<Record<string, unknown>>;
}

// SQL_ASCII PostgreSQL counts bytes for varchar(500). encodeInto stops before a partial character.
function inboxTitle(title: string): string {
  const { read } = new TextEncoder().encodeInto(title, new Uint8Array(500));
  return title.slice(0, read);
}

export function createMessageRenderer(
  event: NoticeEvent,
  fact: NoticeFact,
  model: ApprovalModel,
  visible: (name: string, part: 'title' | 'body') => boolean,
  messages: Messages,
  locale: string,
  fallback: string,
  defaults?: ApplicationNoticeTemplates,
  extension?: NoticeExtension,
  extraValues?: Readonly<Record<string, string>>,
  bodySuffix?: string,
  /** Defaults of the built-in events whose texts another package supplies. */
  builtins?: RegisteredNoticeDefaults,
): (rule: ChannelOptions, channel: string) => Required<TemplateParts> {
  const labels = documentDisplay(locale);
  const text = (key: string) => translation(messages, key, locale, fallback);
  const name = (key: string) =>
    text(key) ?? (/^[\w-]+(?:\.[\w-]+)+$/.test(key) ? '' : key);
  const vars: Record<string, string | undefined | null> = {
    ...extraValues,
    'document.url': fact.document.url,
    'document.id': fact.document.id,
    // A template may show the number without knowing which approvals have one.
    'document.documentNo': fact.document.documentNo ?? `#${fact.document.id}`,
    'document.refKey': fact.document.refKey,
    'document.title': fact.document.title,
    'document.status': labels.status[fact.document.status],
    'approval.key': fact.approval.key,
    'approval.name': name(fact.approval.name),
    'node.key': fact.node?.key,
    'node.name': fact.node && name(fact.node.name),
    'action.type': fact.action.type,
    'action.comment': fact.action.comment,
    'actor.nickname': fact.actor?.nickname,
    'actor.username': fact.actor?.username,
    'applicant.nickname': fact.applicant?.nickname,
    'applicant.email': fact.applicant?.email,
    'applicant.username': fact.applicant?.username,
  };
  const fields = modelFields(model);
  const format = (field: string): string => {
    const info = fields.find((f) => f.name === field);
    const value = fact.values[field];
    if (!info || value == null || typeof value === 'object' || value === '')
      return '';
    const display = fieldDisplay(
      info,
      modelDisplayEntry(model.properties[field]),
      text,
    );
    return formatShownValue(
      (k) =>
        k === 'center.people.separator'
          ? ', '
          : k === 'center.values.yes'
            ? labels.values.yes
            : labels.values.no,
      {
        interface: info.type,
        widget: display.widget,
        ...(display.decimals !== undefined
          ? { decimals: display.decimals }
          : {}),
        ...(display.currency ? { currency: display.currency } : {}),
        ...(display.labels ? { options: { labels: display.labels } } : {}),
      },
      value,
      locale,
    );
  };
  const formatted = new Map<string, string>();
  const substitute = (key: string, part: 'title' | 'body') => {
    if (!key.startsWith('values.')) return vars[key] ?? '';
    const field = key.slice(7);
    if (!visible(field, part)) return '';
    if (!formatted.has(field)) formatted.set(field, format(field));
    return formatted.get(field)!;
  };
  return (rule, channel) => {
    const render = (
      part: 'title' | 'body',
      key: string | undefined,
      application = defaults,
    ) => {
      let source = noticeTemplate(
        event,
        part,
        key,
        messages,
        locale,
        fallback,
        application,
        extension,
        channel,
        builtins,
      );
      if (
        part === 'body' &&
        key &&
        rule.sharedBody &&
        channel === 'email' &&
        !source.includes('{{document.url}}')
      ) {
        source = withDocumentLink(source, 'email');
      }
      // Node cancellations share the final notice channels, but do not imply an administrator intervened.
      if (
        event === 'terminated' &&
        fact.document.status === 'withdrawn' &&
        !extension
      ) {
        source =
          part === 'title'
            ? '{{approval.name}} {{document.title}} ({{document.status}})'
            : '{{action.comment}} {{document.url}}';
      }
      if (
        part === 'body' &&
        bodySuffix &&
        !extension &&
        source ===
          builtinTemplate(event, part, locale, fallback, channel, builtins)
      ) {
        // Keep the suffix with the message, before the email link paragraph.
        const body = builtinTemplate(
          event,
          part,
          locale,
          fallback,
          undefined,
          builtins,
        );
        source = body + bodySuffix + source.slice(body.length);
      }
      // Remove empty link paragraphs before substitution, so field values are never re-parsed or trimmed.
      const template =
        !fact.document.url && source.includes('{{document.url}}')
          ? source
              .replaceAll('{{document.url}}', '')
              .replace(/\r?\n(?:[ \t]*\r?\n){2,}/g, '\n\n')
              .trim()
          : source;
      return renderNotice(template, (variable) => substitute(variable, part));
    };
    const title =
      render('title', rule.title).trim() ||
      render('title', undefined).trim() ||
      render('title', undefined, {}).trim() ||
      renderNotice(
        builtinTemplate(event, 'title', locale, fallback, undefined, builtins),
        (variable) => substitute(variable, 'title'),
      ).trim();
    return {
      title: inboxTitle(title),
      body: render('body', rule.body),
    };
  };
}
