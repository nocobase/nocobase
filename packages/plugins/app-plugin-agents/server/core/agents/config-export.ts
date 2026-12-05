/**
 * The model services and agents in use, written as the `agents` section of config.yml (`docs/agents-config.md`): what
 * an older deployment pastes into its configuration to stop storing them. Keys are never written: each service gets
 * an `apiKeyEnv` to set.
 */
import { stringify } from 'yaml';

import type { Agent } from '../../../shared/agents.js';
import type { I18nText } from '../../../shared/i18n.js';
import type { ModelServiceView } from '../../../shared/models.js';

/** A key from a name: lowercase letters, digits and dashes. */
export function configKeyOf(name: string, fallback: string): string {
  const slug = name
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/gu, '-')
    .replace(/^-+|-+$/gu, '')
    .slice(0, 48);
  return slug || fallback;
}

const envNameOf = (service: string): string =>
  `${service.toUpperCase().replace(/[^A-Z0-9]+/gu, '_')}_API_KEY`;

const localized = (
  text: string | null,
  i18n: I18nText | null,
): string | Record<string, string> | undefined =>
  i18n?.values ? { ...i18n.values } : (text ?? undefined);

export function configExport(input: {
  readonly services: readonly ModelServiceView[];
  readonly agents: readonly (Agent & { readonly configKey?: string })[];
  readonly defaultAgentId: string | null;
}): string {
  const services: Record<string, unknown> = {};
  for (const service of input.services) {
    // The models agents name are offered by naming them; list the rest.
    const named = new Set(
      input.agents.flatMap((agent) =>
        agent.chat?.modelService === service.name ? [agent.chat.model] : [],
      ),
    );
    const models = service.models
      .filter((model) => !(model.kind === 'chat' && named.has(model.value)))
      .map((model) => ({
        value: model.value,
        ...(model.label !== model.value ? { label: model.label } : {}),
        ...(model.kind !== 'chat' ? { kind: model.kind } : {}),
        ...(model.dimensions ? { dimensions: model.dimensions } : {}),
      }));
    services[service.name] = {
      provider: service.provider,
      ...(service.titleText?.values
        ? { title: { ...service.titleText.values } }
        : service.title !== service.name
          ? { title: service.title }
          : {}),
      ...(service.baseUrl ? { baseUrl: service.baseUrl } : {}),
      apiKeyEnv: envNameOf(service.name),
      ...(service.enabled ? {} : { enabled: false }),
      ...(models.length ? { models } : {}),
    };
  }
  const agents: Record<string, unknown> = {};
  let defaultAgent: string | undefined;
  for (const agent of input.agents) {
    let key = agent.configKey ?? configKeyOf(agent.name, agent.id);
    for (let n = 2; key in agents; n += 1)
      key = `${agent.configKey ?? configKeyOf(agent.name, agent.id)}-${n}`;
    if (agent.id === input.defaultAgentId) defaultAgent = key;
    const name = localized(agent.name, agent.nameText);
    const description = localized(agent.description, agent.descriptionText);
    agents[key] = agent.chat
      ? {
          chat: { service: agent.chat.modelService, model: agent.chat.model },
          name,
          ...(description ? { description } : {}),
          ...(agent.chat.effort ? { effort: agent.chat.effort } : {}),
          ...(agent.chat.webSearch ? {} : { webSearch: false }),
          ...(agent.chatRoles?.length
            ? { chatRoles: [...agent.chatRoles] }
            : {}),
          ...(agent.status === 'enabled' ? {} : { enabled: false }),
        }
      : {
          coding: { tool: agent.tool, model: agent.model },
          name,
          ...(description ? { description } : {}),
          ...(agent.modelEntries[0]?.effort
            ? { effort: agent.modelEntries[0].effort }
            : {}),
          ...(agent.toolPolicy?.permissionMode
            ? { permissionMode: agent.toolPolicy.permissionMode }
            : {}),
          ...(agent.chatRoles?.length
            ? { chatRoles: [...agent.chatRoles] }
            : {}),
          ...(agent.status === 'enabled' ? {} : { enabled: false }),
        };
  }
  return stringify({
    agents: {
      ...(defaultAgent ? { defaultAgent } : {}),
      modelServices: { services },
      agents,
    },
  });
}
