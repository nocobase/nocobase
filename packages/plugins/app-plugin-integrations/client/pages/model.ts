import {
  familyIdOf,
  type IntegrationFormDefinition,
  type IntegrationFormRegistry,
} from '../registry.js';
import type {
  ConnectionView,
  IntegrationCatalogEntryView,
  IntegrationStaticEntryView,
  IntegrationView,
  LocalizedText,
} from '../types.js';
import { displayStateOf, type DisplayState } from './connection-utils.js';

/** One kind of an integration's card: an integration the server registers, its form, and its entries. */
export interface IntegrationKind {
  readonly id: string;
  /** Undefined for connections whose integration's plugin is no longer registered. */
  readonly definition: IntegrationView | undefined;
  readonly form: IntegrationFormDefinition | undefined;
  /** The connections saved on the page, oldest first. */
  readonly connections: readonly ConnectionView[];
  /** The entries the configuration files or code hold, read-only. */
  readonly staticEntries: readonly IntegrationStaticEntryView[];
}

/** One card of the page, and the page behind it: an integration, or a family of them, with every kind it holds. */
export interface IntegrationCardModel {
  /** The id in its address: the integration's, or its family's. */
  readonly key: string;
  /** Empty for a plugin that is installed but not registered. */
  readonly kinds: readonly IntegrationKind[];
  /** What the plugin manifest declares for this card. */
  readonly manifest: IntegrationCatalogEntryView | undefined;
}

/** A manifest's text in the interface's language, else English, else the first it has. */
export function localize(
  text: LocalizedText | null | undefined,
  language: string,
): string | null {
  if (text === null || text === undefined) return null;
  if (typeof text === 'string') return text;
  return (
    text[language] ??
    text[language.split('-')[0] ?? ''] ??
    text['en-US'] ??
    Object.values(text)[0] ??
    null
  );
}

type Translate = (key: string, options?: Record<string, unknown>) => string;

/** A kind's own name, such as Gmail: its form's title, else its id. */
export function kindTitle(kind: IntegrationKind, t: Translate): string {
  const title = kind.form?.title;
  return title ? t(title.key, { ns: title.ns }) : kind.id;
}

/** The card's name: the manifest's, else the family's or the only form's title, else its id. */
export function cardTitle(
  card: IntegrationCardModel,
  t: Translate,
  language: string,
): string {
  const fromManifest = localize(card.manifest?.title, language);
  if (fromManifest) return fromManifest;
  for (const kind of card.kinds) {
    const family = kind.form?.family;
    if (typeof family === 'object' && family.title)
      return t(family.title.key, { ns: family.title.ns });
  }
  const [only] = card.kinds;
  return card.kinds.length === 1 && only ? kindTitle(only, t) : card.key;
}

/** What the card says the integration is: the manifest's description, else the only form's. */
export function cardDescription(
  card: IntegrationCardModel,
  t: Translate,
  language: string,
): string | null {
  const fromManifest = localize(card.manifest?.description, language);
  if (fromManifest) return fromManifest;
  const [only] = card.kinds;
  const description =
    card.kinds.length === 1 ? only?.form?.description : undefined;
  return description ? t(description.key, { ns: description.ns }) : null;
}

/** The purposes a card is tagged with: the manifest's, else those its forms name. */
export function cardPurposes(card: IntegrationCardModel): readonly string[] {
  if (card.manifest && card.manifest.purposes.length > 0)
    return card.manifest.purposes;
  return [...new Set(card.kinds.flatMap((kind) => kind.form?.purposes ?? []))];
}

/** Every entry a card holds, saved on the page or not. */
export function entryCount(card: IntegrationCardModel): number {
  return card.kinds.reduce(
    (sum, kind) => sum + kind.connections.length + kind.staticEntries.length,
    0,
  );
}

/** How many records depend on the card's entries, or null when none of its kinds counts them. */
export function usageCount(card: IntegrationCardModel): number | null {
  let total: number | null = null;
  for (const kind of card.kinds)
    for (const entry of [...kind.connections, ...kind.staticEntries])
      if (entry.usage !== null) total = (total ?? 0) + entry.usage;
  return total;
}

const STATE_RANK: Readonly<Record<DisplayState, number>> = {
  error: 5,
  ok: 4,
  configured: 3,
  unchecked: 2,
  disabled: 1,
};

/**
 * Where a card stands: not enabled while its plugin is not registered, not connected without an entry, else the state
 * of its entries that most needs to be seen, an error first.
 */
export function cardState(
  card: IntegrationCardModel,
): DisplayState | 'notConnected' | 'notEnabled' {
  if (card.kinds.length === 0) return 'notEnabled';
  const states: DisplayState[] = card.kinds.flatMap((kind) => [
    ...kind.connections.map((connection) =>
      displayStateOf(connection, kind.definition?.testable !== false),
    ),
    ...kind.staticEntries.map((entry): DisplayState =>
      entry.enabled ? 'configured' : 'disabled',
    ),
  ]);
  if (states.length === 0) return 'notConnected';
  return states.reduce((worst, state) =>
    STATE_RANK[state] > STATE_RANK[worst] ? state : worst,
  );
}

/** Whether a card is laid out as one connection: one kind, kept as a single entry rather than under names. */
export function isSingle(card: IntegrationCardModel): boolean {
  const [only] = card.kinds;
  return (
    card.kinds.length === 1 &&
    only !== undefined &&
    only.definition?.config?.entries !== 'named'
  );
}

/**
 * The page's cards: the integrations the server registers grouped by family, in the order they were registered, each
 * with its connections and its configuration files' entries, the manifest entry of the same id titling it; then a card
 * for each manifest entry whose plugin is installed but not registered.
 */
export function buildCards(input: {
  readonly definitions: readonly IntegrationView[];
  readonly connections: readonly ConnectionView[];
  readonly catalog: readonly IntegrationCatalogEntryView[];
  readonly forms: IntegrationFormRegistry;
}): IntegrationCardModel[] {
  const cards = new Map<string, IntegrationKind[]>();
  const definitions = new Map(
    input.definitions.map((definition) => [definition.id, definition]),
  );
  const keyOf = (id: string) => {
    const form = input.forms.get(id);
    return definitions.get(id)?.family ?? familyIdOf(form) ?? id;
  };
  const add = (id: string) => {
    const key = keyOf(id);
    const kinds = cards.get(key) ?? [];
    if (!kinds.some((kind) => kind.id === id)) {
      const definition = definitions.get(id);
      kinds.push({
        id,
        definition,
        form: input.forms.get(id),
        connections: input.connections.filter(
          (connection) => connection.integration === id,
        ),
        staticEntries: definition?.config?.staticEntries ?? [],
      });
    }
    cards.set(key, kinds);
  };
  for (const definition of input.definitions) {
    // A kind needs its form to be created from the page; one without it shows only when it has something to show.
    if (
      input.forms.get(definition.id) ||
      input.connections.some(
        (connection) => connection.integration === definition.id,
      ) ||
      (definition.config?.staticEntries.length ?? 0) > 0
    )
      add(definition.id);
  }
  // Connections of an integration no longer registered keep a card, so they can still be seen and removed.
  for (const connection of input.connections)
    if (!definitions.has(connection.integration)) add(connection.integration);

  const manifests = new Map(input.catalog.map((entry) => [entry.id, entry]));
  const result: IntegrationCardModel[] = [...cards].map(([key, kinds]) => ({
    key,
    kinds,
    manifest: manifests.get(key),
  }));
  for (const entry of input.catalog)
    if (!entry.enabled && !cards.has(entry.id))
      result.push({ key: entry.id, kinds: [], manifest: entry });
  return result;
}

/** `pnpm nocobase plugin register …` for the packages given, as the Plugins page writes it. */
export function registerCommand(packages: readonly string[]): string {
  return `pnpm nocobase plugin register ${packages
    .map((name) =>
      name.startsWith('@nocobase/app-plugin-')
        ? name.slice('@nocobase/app-plugin-'.length)
        : name,
    )
    .join(' ')}`;
}

/** The values an enable prompt's `{{variables}}` take. */
export interface PromptVariables {
  readonly registerCommand: string;
  readonly appName: string;
  readonly origin: string;
  readonly basePath: string;
}

/** A prompt with its variables filled in; a variable it does not know is left as written. */
export function fillPrompt(prompt: string, values: PromptVariables): string {
  return prompt.replace(/\{\{\s*(\w+)\s*\}\}/gu, (match, name: string) =>
    Object.hasOwn(values, name) ? values[name as keyof PromptVariables] : match,
  );
}
