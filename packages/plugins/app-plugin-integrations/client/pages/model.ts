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
import {
  displayStateOf,
  purposeLabel,
  type DisplayState,
} from './connection-utils.js';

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

/**
 * A card as the plugin manifests declare it. Several plugins may declare one card, such as Mail and a sign-in plugin
 * both declaring `google`: its title, description and icon come from the first declaration that has one, by package
 * name, and its purposes are all of theirs.
 */
export interface IntegrationCardManifest {
  readonly id: string;
  readonly title: LocalizedText;
  readonly description: LocalizedText | null;
  readonly icon: string | null;
  readonly purposes: readonly string[];
  /** Every plugin's declaration of the card, by package name. */
  readonly declarations: readonly IntegrationCatalogEntryView[];
}

/**
 * One card of the page, and the page behind it: an external service, the integrations of its family (one per thing it
 * is used for, such as Gmail's mail), and the plugins that declare it but are not registered yet.
 */
export interface IntegrationCardModel {
  /** The id in its address: the integration's, or its family's. */
  readonly key: string;
  /** Empty while no plugin that declares the card is registered. */
  readonly kinds: readonly IntegrationKind[];
  /** What the plugin manifests declare for this card. */
  readonly manifest: IntegrationCardManifest | undefined;
}

/** The catalog's declarations merged by card id, each card's in package name order. */
export function mergeCatalog(
  entries: readonly IntegrationCatalogEntryView[],
): Map<string, IntegrationCardManifest> {
  const byCard = new Map<string, IntegrationCatalogEntryView[]>();
  for (const entry of entries) {
    const declarations = byCard.get(entry.id) ?? [];
    // One declaration per plugin: a manifest that names a card twice is read once.
    if (!declarations.some((other) => other.packageName === entry.packageName))
      declarations.push(entry);
    byCard.set(entry.id, declarations);
  }
  const merged = new Map<string, IntegrationCardManifest>();
  for (const [id, unsorted] of byCard) {
    // Code point order, not the locale's: every viewer and every server merges the same way.
    const declarations = [...unsorted].sort((left, right) =>
      left.packageName < right.packageName
        ? -1
        : left.packageName > right.packageName
          ? 1
          : 0,
    );
    const [first] = declarations;
    if (!first) continue;
    merged.set(id, {
      id,
      title: first.title,
      description:
        declarations.find((entry) => entry.description !== null)?.description ??
        null,
      icon: declarations.find((entry) => entry.icon !== null)?.icon ?? null,
      purposes: [...new Set(declarations.flatMap((entry) => entry.purposes))],
      declarations,
    });
  }
  return merged;
}

/** The plugins that declare the card but are not registered: each a tab on its page that says how to enable it. */
export function pendingDeclarations(
  card: IntegrationCardModel,
): readonly IntegrationCatalogEntryView[] {
  return card.manifest?.declarations.filter((entry) => !entry.enabled) ?? [];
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

/** What one kind is for, as its form names it, such as `mail` for Gmail. */
export function kindPurposes(kind: IntegrationKind): readonly string[] {
  return kind.form?.purposes ?? [];
}

/** The purposes a card is tagged with: every one its manifests declare, then those its forms name. */
export function cardPurposes(card: IntegrationCardModel): readonly string[] {
  return [
    ...new Set([
      ...(card.manifest?.purposes ?? []),
      ...card.kinds.flatMap(kindPurposes),
    ]),
  ];
}

/**
 * The purposes on an enabled card that only a plugin not registered yet brings, shown muted. A card no plugin of which
 * is registered is not enabled as a whole, so none of its purposes is singled out.
 */
export function inactivePurposes(
  card: IntegrationCardModel,
): ReadonlySet<string> {
  if (card.kinds.length === 0) return new Set();
  const active = new Set([
    ...card.kinds.flatMap(kindPurposes),
    ...(card.manifest?.declarations ?? [])
      .filter((entry) => entry.enabled)
      .flatMap((entry) => entry.purposes),
  ]);
  return new Set(
    pendingDeclarations(card)
      .flatMap((entry) => entry.purposes)
      .filter((purpose) => !active.has(purpose)),
  );
}

/**
 * What a declaration not registered yet is called on its card's page: the names of the purposes it declares, else its
 * package's name.
 */
export function declarationTitle(
  entry: IntegrationCatalogEntryView,
  t: Translate,
): string {
  return entry.purposes.length > 0
    ? entry.purposes
        .map((purpose) => purposeLabel(t, purpose, undefined))
        .join(t('page.purposeSeparator'))
    : entry.packageName;
}

/**
 * What a kind's line on a card with several is called: what it is for, such as Mail, unless another kind of the card
 * is for the same, or it names no purpose; then its own name, such as Gmail mail.
 */
export function kindLabel(
  card: IntegrationCardModel,
  kind: IntegrationKind,
  t: Translate,
): string {
  const purposes = kindPurposes(kind);
  const shared = card.kinds.some(
    (other) =>
      other !== kind &&
      kindPurposes(other).some((purpose) => purposes.includes(purpose)),
  );
  if (purposes.length === 0 || shared) return kindTitle(kind, t);
  return purposes
    .map((purpose) => purposeLabel(t, purpose, kind.form))
    .join(t('page.purposeSeparator'));
}

/** Every entry a card, or one of its kinds, holds, saved on the page or not. */
export function entryCount(card: Pick<IntegrationCardModel, 'kinds'>): number {
  return card.kinds.reduce(
    (sum, kind) => sum + kind.connections.length + kind.staticEntries.length,
    0,
  );
}

/** How many records depend on the entries of a card, or of one of its kinds; null when none of its kinds counts them. */
export function usageCount(
  card: Pick<IntegrationCardModel, 'kinds'>,
): number | null {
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
  card: Pick<IntegrationCardModel, 'kinds'>,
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

/** Where one kind of a card stands, as `cardState` reads a card. */
export function kindState(
  kind: IntegrationKind,
): DisplayState | 'notConnected' {
  const state = cardState({ kinds: [kind] });
  return state === 'notEnabled' ? 'notConnected' : state;
}

/**
 * The page's cards: the integrations the server registers grouped by family, each with its connections and its
 * configuration files' entries, the manifests declaring the same id titling it; then a card for each declared one no
 * registered plugin brings, while a plugin that declares it is not registered. `orderCards` puts them in the page's
 * order.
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
  // Connections of an integration no longer registered have no card: nothing on the page can open or change them, and
  // the plugin's manifest card says how to enable it again, when they come back as they were.

  const manifests = mergeCatalog(input.catalog);
  const result: IntegrationCardModel[] = [...cards].map(([key, kinds]) => ({
    key,
    kinds,
    manifest: manifests.get(key),
  }));
  for (const manifest of manifests.values())
    if (
      !cards.has(manifest.id) &&
      manifest.declarations.some((entry) => !entry.enabled)
    )
      result.push({ key: manifest.id, kinds: [], manifest });
  return result;
}

/** The cards enabled first, then by title in the interface's language; cards of one title keep their order. */
export function orderCards<Card extends Pick<IntegrationCardModel, 'kinds'>>(
  cards: readonly Card[],
  title: (card: Card) => string,
  language: string,
): Card[] {
  const collator = new Intl.Collator(language, { sensitivity: 'base' });
  return cards
    .map((card) => ({ card, title: title(card) }))
    .sort(
      (left, right) =>
        Number(left.card.kinds.length === 0) -
          Number(right.card.kinds.length === 0) ||
        collator.compare(left.title, right.title),
    )
    .map(({ card }) => card);
}

/**
 * What the page can be narrowed to: every purpose its cards show, in the order they first appear; none while there are
 * fewer than two to choose between.
 */
export function purposeOptions(
  purposes: readonly (readonly string[])[],
): readonly string[] {
  const options = [...new Set(purposes.flat())];
  return options.length > 1 ? options : [];
}

/** The purpose the address's `purpose` asks for, when it is one of the options; otherwise every card shows. */
export function selectedPurpose(
  requested: string | null,
  options: readonly string[],
): string | null {
  return requested !== null && options.includes(requested) ? requested : null;
}

/** Whether a card with these purposes shows under the selected purpose; one without any shows only under All. */
export function matchesPurpose(
  purposes: readonly string[] | undefined,
  selected: string | null,
): boolean {
  return selected === null || (purposes ?? []).includes(selected);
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
