import {
  userPreferencesServiceToken,
  USER_LOCALE_PREFERENCE_KEY,
} from '@nocobase/app-plugin-users/server';
import {
  type NotificationTemplateRegistry,
  DEFAULT_TEMPLATE_CHANNEL as SHARED,
  notificationLocaleResolverToken,
  notificationServiceToken,
  resolveNotificationTargetUrl,
} from '@nocobase/notification';
import { activeUserIds } from '../engine/people.js';
import { chunked } from '../batches.js';

import { databaseManagerToken } from '@nocobase/db';
import { loggingToken } from '@nocobase/app-server/logging';
import {
  approvalNoticeKind,
  DEFAULT_TEMPLATE_CHANNEL,
  isNodeEvent,
  noticeColumns,
  defaultNoticeRule,
  deliveryChannels,
  hasBuiltinDefaults,
  type ApplicationNoticeTemplates,
  type RegisteredNoticeDefaults,
} from '../../shared/notifications/templates.js';
import { createMessageRenderer } from '../../shared/notifications/render.js';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import { i18nToken } from '@nocobase/app-server/i18n';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';

import { RESOURCE_TYPE, businessResource } from '../../shared/access.js';
import { USER_COLLECTION } from '../../shared/names.js';
import {
  approvalExtensionsToken,
  approvalNoticeExtensionsToken,
} from '../tokens.js';
import {
  visibleTitle,
  visibleReference,
  type ApprovalNotice,
  type ApprovalNotifier,
} from '../engine/engine.js';

/** The approval's page by its numeric id; the route never changes (ui.md section 2). */
export function documentPath(documentId: string): string {
  return `/approvals/${encodeURIComponent(documentId)}`;
}

/** Members of the permission sets that grant `approvalFlows.documents/manage`, the root set included. */
export async function administrators(
  app: AppPluginApplication,
  verify = false,
): Promise<string[]> {
  const { container } = app;
  if (!container.has(authorizationToken)) return [];
  const auth = container.resolve(authorizationToken);
  const { permissionSets } = auth;
  const root =
    app.config.get<{ permissionSets?: { rootSet?: string } }>('authorization')
      ?.permissionSets?.rootSet ?? 'root';
  const keys = (await permissionSets.list())
    .filter(
      (set) =>
        set.key === root ||
        set.grants.some(
          (grant) =>
            // Stored grants keep the type they were written with: the business's resource or the former type.
            (grant.resource.type === 'resource' ||
              grant.resource.type === RESOURCE_TYPE) &&
            (grant.resource.id === 'approvalFlows.documents' ||
              grant.resource.id === '*') &&
            grant.actions.some(
              (action) => action.action === 'manage' || action.action === '*',
            ),
        ),
    )
    .map((set) => set.key);
  const users = new Set<string>();
  for (const key of keys)
    for (const assignment of await permissionSets.listAssignments(key))
      if (assignment.subject.type === 'user') users.add(assignment.subject.id);
  if (!verify) return [...users];
  const eligible: string[] = [];
  for (const id of users) {
    const principal = { type: 'user', id };
    const context = auth.for({
      principal,
      subjects: [
        { type: 'authenticated', id: '*' },
        ...(await auth.subjects.resolveFor(principal)),
      ],
    });
    const resource = { type: RESOURCE_TYPE, id: 'approvalFlows.documents' };
    if (
      (await context.can({ resource, action: 'view' })) &&
      (await context.can({ resource, action: 'manage' }))
    )
      eligible.push(id);
  }
  return eligible;
}

/** The default texts other packages registered for the built-in events this package has none for. */
export function registeredDefaults(
  app: AppPluginApplication,
): RegisteredNoticeDefaults {
  return app.container.has(approvalNoticeExtensionsToken)
    ? app.container.resolve(approvalNoticeExtensionsToken).defaults()
    : {};
}

export function documentUrl(
  app: AppPluginApplication,
  id: string,
): string | undefined {
  return resolveNotificationTargetUrl(
    { type: 'route', path: documentPath(id) },
    {
      publicOrigin: app.config.get<string>('app.publicOrigin'),
      publicBasePath: app.config.get<string>('app.publicBasePath'),
    },
  );
}

async function recipientContent(
  app: AppPluginApplication,
  notice: ApprovalNotice,
  userId: string,
  locale: string,
  fallback: string,
  defaults: ApplicationNoticeTemplates,
  url: string | undefined,
  builtins: RegisteredNoticeDefaults,
) {
  const { container } = app;
  const { type } = notice;
  const auth = container.has(authorizationToken)
    ? container.resolve(authorizationToken)
    : undefined;
  const principal = { type: 'user', id: userId };
  const needsAccess =
    type === 'unassigned' ||
    [notice.actor, notice.applicant].some((p) => p && p.id !== userId);
  const context =
    auth && needsAccess
      ? auth.for({
          principal,
          subjects: [
            { type: 'authenticated', id: '*' },
            ...(await auth.subjects.resolveFor(principal)),
          ],
        })
      : undefined;
  if (type === 'unassigned' && !notice.userIds.includes(userId)) {
    const resource = businessResource('approvalFlows.documents');
    if (
      !context ||
      !(await context.can({ resource, action: 'view' })) ||
      !(await context.can({ resource, action: 'manage' }))
    )
      return undefined;
  }
  const policy =
    auth && context
      ? await auth.database.policyFor(USER_COLLECTION, context)
      : undefined;
  const person = async (snapshot: ApprovalNotice['applicant']) => {
    if (!snapshot || snapshot.id === userId) return snapshot;
    // The approval detail exposes the display name. Additional attributes require a readable user row and field.
    const publicFields = snapshot.nickname
      ? { nickname: snapshot.nickname }
      : {};
    if (!policy?.read) return publicFields;
    const db = container
      .resolve(databaseManagerToken)
      .connection()
      .withPolicies({ [USER_COLLECTION]: policy }, { id: userId });
    const row = await db
      .repository(USER_COLLECTION)
      .findOne({ filter: { id: snapshot.id } });
    return {
      ...publicFields,
      ...(row && Object.hasOwn(row, 'username') && snapshot.username
        ? { username: snapshot.username }
        : {}),
      ...(row && Object.hasOwn(row, 'email') && snapshot.email
        ? { email: snapshot.email }
        : {}),
    };
  };
  const applicant = await person(notice.applicant);
  const actor =
    notice.actor?.id === notice.applicant?.id
      ? applicant
      : await person(notice.actor);
  // No words for this reader means they may not know the reason, so the recorded comment must not stand in for them.
  const action = notice.describe
    ? {
        ...notice.action,
        comment: (await notice.describe({ userId, locale })) ?? null,
      }
    : notice.action;
  return renderRecipientMessages(
    { ...notice, action },
    userId,
    locale,
    fallback,
    defaults,
    url,
    applicant,
    actor,
    builtins,
  );
}

export function renderRecipientMessages(
  notice: ApprovalNotice,
  userId: string,
  locale: string,
  fallback: string,
  defaults: ApplicationNoticeTemplates,
  url: string | undefined,
  applicant:
    { nickname?: string; username?: string; email?: string } | undefined,
  actor: { nickname?: string; username?: string } | undefined,
  builtins?: RegisteredNoticeDefaults,
): Record<string, { title: string; body: string }> {
  const { model, type, nodeKey } = notice;
  const node = nodeKey ? model.places.get(nodeKey)?.node : undefined;
  // An extension can notify the applicant while the document is returned, regardless of its event name.
  // Restrict the fields without changing the event's template or a separate task recipient's permissions.
  // The owner of a vacant seat reads it with that node's fields, like a to-do, not as a manager.
  const columns = noticeColumns(
    type === 'unassigned' && notice.userIds.includes(userId)
      ? 'todo'
      : notice.status === 'returned' && !isNodeEvent(type)
        ? 'returned'
        : type,
    nodeKey ?? undefined,
    [...model.places.values()].map((p) => p.node),
  );
  const values = JSON.parse(notice.document.data) as Record<string, unknown>;
  const rule = notice.rule ?? defaultNoticeRule(type, notice.channelTypes);
  const allowed = new Map<string, boolean>();
  const render = createMessageRenderer(
    type,
    {
      document: {
        url,
        title: visibleTitle(
          model,
          notice.document,
          notice.document.id,
          locale,
          fallback,
        ),
        refKey: visibleReference(model, notice.document.refKey, values),
        id: String(notice.document.id),
        documentNo: notice.document.documentNo ?? null,
        status: notice.status,
      },
      approval: { key: model.key, name: model.approval.name },
      node,
      actor,
      applicant,
      action: notice.action,
      values,
    },
    model.documentModel,
    // A named participant may have different field access from the template's normal recipients.
    (field) => {
      if (!allowed.has(field))
        allowed.set(
          field,
          !notice.direct &&
            columns.some((column) => model.access(column, field) !== 'hide'),
        );
      return allowed.get(field)!;
    },
    model.locales,
    locale,
    fallback,
    defaults,
    notice.extension,
    {
      ...notice.variables,
    },
    notice.bodySuffix?.(locale),
    builtins,
  );
  return Object.fromEntries(
    notice.channelTypes.map((channel) => [
      channel,
      render(rule.byChannel[channel] ?? {}, channel),
    ]),
  );
}

/** One platform send per recipient keeps localized content and field permissions isolated. */
export function createApprovalNotifier(
  app: AppPluginApplication,
  channels: () => readonly string[],
): ApprovalNotifier | undefined {
  const { container } = app;
  if (!container.has(notificationServiceToken) || !container.has(i18nToken))
    return undefined;
  const service = container.resolve(notificationServiceToken);
  const i18n = container.resolve(i18nToken);
  const preferences = container.has(notificationLocaleResolverToken)
    ? container.resolve(notificationLocaleResolverToken)
    : undefined;
  const logger = container.has(loggingToken)
    ? container.resolve(loggingToken).getLogger('approval-flows')
    : undefined;
  return {
    get channelTypes() {
      return channels();
    },
    async send(notices) {
      const builtins = registeredDefaults(app);
      for (const input of notices) {
        let notice = input;
        if (!notice.channelTypes.length) continue;
        // A built-in event nobody supplied texts for, such as a vacant step without Approvals Pro, is not sent.
        if (!notice.extension && !hasBuiltinDefaults(notice.type, builtins))
          continue;
        let recipients = [...new Set(notice.userIds)];
        let defaults: ApplicationNoticeTemplates;
        let fallback: string;
        let locales: ReadonlyMap<string, unknown> | undefined;
        try {
          // Direct sends have no engine snapshot. Resolve the version's rule once for all recipients.
          if (!notice.rule && container.has(approvalExtensionsToken)) {
            const resolve = container.resolve(
              approvalExtensionsToken,
            ).noticeResolver;
            if (resolve) {
              const { model, nodeKey, extension, type } = notice;
              const rule = resolve(
                model.notifications ?? {},
                extension?.event ?? type,
                nodeKey
                  ? model.places.get(nodeKey)?.node.notifications
                  : undefined,
                type,
                notice.channelTypes,
              );
              const channelTypes = deliveryChannels(rule, notice.channelTypes);
              if (!channelTypes.length) continue;
              notice = { ...notice, rule, channelTypes };
            }
          }
          // A vacant seat also notifies its owner, who may name the handler.
          if (notice.type === 'unassigned')
            recipients = [
              ...new Set([...notice.userIds, ...(await administrators(app))]),
            ];
          const db = container.resolve(databaseManagerToken).connection();
          const enabled: string[] = [];
          for (const ids of chunked(recipients)) {
            const active = await activeUserIds(ids, db);
            enabled.push(...ids.filter((id) => active.has(id)));
          }
          recipients = enabled;
          if (!recipients.length) continue;
          fallback = i18n.getDefaultLocale();
          // Users hosts predating the core locale SPI still expose their preference service.
          locales = preferences
            ? await preferences.resolve(recipients)
            : container.has(userPreferencesServiceToken)
              ? await container
                  .resolve(userPreferencesServiceToken)
                  .getForUsers(recipients, USER_LOCALE_PREFERENCE_KEY)
              : undefined;
          defaults = await readNoticeTemplates(service.templates, [
            notice.extension?.event ?? notice.type,
          ]);
        } catch {
          // An administrator lookup can fail before the audience is known. Never log template data or provider errors.
          for (const userId of recipients.length ? recipients : [null])
            logger?.warn(
              { key: notice.key, userId },
              'Could not prepare the approval notification.',
            );
          continue;
        }
        for (const userId of recipients) {
          try {
            const chosen = locales?.get(userId);
            const locale = typeof chosen === 'string' ? chosen : fallback;
            const data = await recipientContent(
              app,
              notice,
              userId,
              locale,
              fallback,
              defaults,
              documentUrl(app, String(notice.document.id)),
              builtins,
            );
            if (!data) continue;
            const referenceId = String(notice.document.id);
            await service.send({
              template: approvalNoticeKind(
                notice.extension?.event ?? notice.type,
              ),
              to: { users: [userId], channelTypes: notice.channelTypes },
              data,
              target: { type: 'route', path: documentPath(referenceId) },
              source: { type: 'approvalFlows.document', referenceId },
              idempotencyKey: notice.key + ':user:' + userId,
            });
          } catch {
            logger?.warn(
              { key: notice.key, userId },
              'Could not deliver approval notification.',
            );
          }
        }
      }
    },
  };
}

/** Translate the registry keys back to the versioned approval format. */
export async function readNoticeTemplates(
  registry: NotificationTemplateRegistry,
  events: readonly string[],
): Promise<ApplicationNoticeTemplates> {
  const result: ApplicationNoticeTemplates = Object.create(
    null,
  ) as ApplicationNoticeTemplates;
  const keys = new Map(
    events.map((event) => [approvalNoticeKind(event), event]),
  );
  for (const row of await registry.listOverrides([...keys.keys()])) {
    const event = keys.get(row.templateId);
    if (!event) continue;
    const channel =
      row.channelType === SHARED ? DEFAULT_TEMPLATE_CHANNEL : row.channelType;
    const channels = (result[event] ??= Object.create(null) as NonNullable<
      ApplicationNoticeTemplates[string]
    >);
    (channels[channel] ??= {})[row.locale] = {
      ...(row.title && { title: row.title }),
      ...(row.body && { body: row.body }),
    };
  }
  return result;
}
