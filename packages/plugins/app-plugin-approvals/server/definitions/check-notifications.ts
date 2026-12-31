import type {
  FieldPermissions,
  FlowNode,
} from '../../shared/definition/types.js';
import {
  DEFAULT_TEMPLATE_CHANNEL,
  NOTICE_CHANNEL_ORDER,
  channelOptions,
  noticeScopes,
  sortNoticeChannels,
  type NoticeResolver,
  noticeColumns,
  noticeEvents,
  nodeEvents,
  type NoticeExtension,
  noticeVariables,
  type EventOverrides,
  overrideChannels,
  renderNotice,
  type NoticeConfig,
  type Messages,
  NOTIFICATIONS_FILE,
} from '../../shared/notifications/templates.js';

type Report = (
  file: string,
  path: string,
  message: string,
  params: Record<string, string>,
) => void;

const nodeOverrides = (node: FlowNode): EventOverrides | undefined =>
  node.notifications;

export function checkNotifications(
  config: NoticeConfig,
  locations: readonly { node: FlowNode; pointer: string }[],
  fields: readonly string[],
  permissions: FieldPermissions | undefined,
  locales: Messages,
  report: Report,
  extensions?: readonly NoticeExtension[],
  resolve?: NoticeResolver,
  extraFields?: (event: string) => readonly string[],
  registered: readonly NoticeExtension[] = [],
): void {
  const nodes = locations.map(({ node }) => node);
  const checkScope = (
    file: string,
    path: string,
    entries?: EventOverrides,
    owner?: FlowNode,
  ) => {
    const context: Record<string, string> = owner ? { node: owner.key } : {};
    for (const event of Object.keys(entries ?? {})) {
      const extension =
        registered.find((e) => e.event === event) ??
        extensions?.find((e) => e.event === event);
      const basis = noticeEvents.find((e) => e === event) ?? extension?.context;
      if (!basis || (owner && !nodeEvents(owner.type).includes(basis))) {
        // The offline checker can validate the structure of a namespaced event without loading its contributor.
        if (event.includes('.') && extensions)
          report(
            file,
            path + '/' + event,
            'Unknown or inapplicable approval event ' + event,
            { event, ...context },
          );
        continue;
      }
      const rule = entries?.[event];
      if (!rule) continue;
      const params = { ...context, event };
      const allowed = new Set([
        ...noticeVariables(basis, fields),
        ...(extraFields?.(basis) ?? []),
        ...(extension?.variables.map((v) => v.name) ?? []),
      ]);
      for (const [channel, options] of Object.entries(rule)) {
        if (typeof options === 'boolean') continue;
        for (const part of ['title', 'body'] as const) {
          const key = options[part];
          if (!key) continue;
          const at = path + '/' + event + '/' + channel + '/' + part;
          const effective =
            channel === DEFAULT_TEMPLATE_CHANNEL
              ? [
                  ...new Set(
                    sortNoticeChannels([
                      ...NOTICE_CHANNEL_ORDER,
                      ...(config.channels ?? []),
                      ...overrideChannels(rule),
                      // A step may add a channel of its own that still uses this shared copy.
                      ...(owner
                        ? []
                        : nodes.flatMap((node) =>
                            overrideChannels(nodeOverrides(node)?.[event]),
                          )),
                    ])
                      .filter(
                        (type) =>
                          channelOptions(rule, type)[part] === undefined,
                      )
                      .flatMap((type) =>
                        noticeScopes(
                          config,
                          event,
                          part,
                          type,
                          owner,
                          nodes,
                          basis,
                          resolve,
                        ),
                      ),
                  ),
                ]
              : noticeScopes(
                  config,
                  event,
                  part,
                  channel,
                  owner,
                  nodes,
                  basis,
                  resolve,
                );
          let present = false;
          for (const [language, messages] of locales) {
            const template = messages[key];
            if (typeof template !== 'string' || !template.trim()) continue;
            present = true;
            const error = (message: string, token: string, scope?: string) =>
              report(
                file,
                at,
                `${file}${at} (${language}, ${key}): ${message}`,
                {
                  ...params,
                  channel,
                  key,
                  language,
                  token,
                  ...(scope ? { affectedNode: scope } : {}),
                },
              );
            renderNotice(
              template,
              (variable) => {
                if (!allowed.has(variable))
                  error(
                    'Unknown variable {{' + variable + '}}.',
                    '{{' + variable + '}}',
                  );
                else if (variable.startsWith('values.') && permissions) {
                  const field = variable.slice(7);
                  for (const scope of effective) {
                    const visible = noticeColumns(basis, scope, nodes).some(
                      (column) => {
                        const access = permissions.fields[field]?.[column];
                        return access !== undefined && access !== 'hide';
                      },
                    );
                    if (!visible)
                      error(
                        'Hidden variable {{' +
                          variable +
                          '}}' +
                          (scope ? ' for node "' + scope + '"' : '') +
                          '.',
                        '{{' + variable + '}}',
                        scope,
                      );
                  }
                }
                return '';
              },
              (syntax) =>
                error(
                  'Invalid placeholder ' +
                    syntax +
                    (fields.includes(syntax.slice(2, -2))
                      ? '; use {{values.' + syntax.slice(2, -2) + '}}.'
                      : '.'),
                  syntax,
                ),
            );
          }
          if (!present)
            report(
              file,
              at,
              'No translation for "' + key + '" (' + event + ').',
              {
                ...params,
                channel,
                key,
              },
            );
        }
      }
    }
  };
  checkScope(NOTIFICATIONS_FILE, '/events', config.events);
  for (const { node, pointer } of locations)
    if (node.notifications)
      checkScope(
        'flow.json',
        pointer + '/notifications',
        node.notifications,
        node,
      );
}
