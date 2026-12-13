import { describe, expect, it } from 'vitest';

import {
  buildCards,
  inactivePurposes,
  kindLabel,
  matchesPurpose,
  mergeCatalog,
  orderCards,
  pendingDeclarations,
  purposeOptions,
  selectedPurpose,
  type IntegrationCardModel,
  type IntegrationKind,
} from '../../client/pages/model.js';
import {
  DefaultIntegrationFormRegistry,
  type IntegrationFormDefinition,
} from '../../client/registry.js';
import type {
  IntegrationCatalogEntryView,
  IntegrationView,
} from '../../client/types.js';

const entry = (
  changes: Partial<IntegrationCatalogEntryView>,
): IntegrationCatalogEntryView => ({
  id: 'google',
  packageName: '@acme/app-plugin-x',
  title: 'X',
  description: null,
  icon: null,
  purposes: [],
  enabled: true,
  registrationUnknown: false,
  register: [],
  prompt: null,
  ...changes,
});

const definition = (id: string, family: string): IntegrationView => ({
  id,
  family,
  secretFields: [],
  capabilities: [],
  webhook: false,
  longLived: false,
  testable: false,
  context: null,
  config: null,
});

const kind = (id: string, purposes: readonly string[]): IntegrationKind => ({
  id,
  definition: undefined,
  form: {
    id,
    title: { key: id, ns: 'test' },
    purposes,
    Form: () => null,
  } satisfies IntegrationFormDefinition,
  connections: [],
  staticEntries: [],
});

const t = (key: string) => key;

describe('cards several plugins declare', () => {
  it('merges the declarations of one card by package name, whatever order the catalog answers them in', () => {
    const merged = mergeCatalog([
      entry({
        packageName: '@nocobase/app-plugin-mail',
        title: 'Google (Mail)',
        description: 'Mail',
        icon: '<svg id="mail"/>',
        purposes: ['mail'],
      }),
      entry({
        packageName: '@nocobase/app-plugin-auth-google',
        title: 'Google',
        purposes: ['signIn', 'mail'],
        enabled: false,
      }),
      entry({ id: 'microsoft', packageName: '@nocobase/app-plugin-mail' }),
    ]);
    expect([...merged.keys()]).toEqual(['google', 'microsoft']);
    // The first by package name gives the title; the first that has one the description and icon; purposes are all.
    expect(merged.get('google')).toMatchObject({
      title: 'Google',
      description: 'Mail',
      icon: '<svg id="mail"/>',
      purposes: ['signIn', 'mail'],
    });
    expect(
      merged.get('google')?.declarations.map((item) => item.packageName),
    ).toEqual([
      '@nocobase/app-plugin-auth-google',
      '@nocobase/app-plugin-mail',
    ]);
  });

  it('puts the kinds of every plugin on the card of their family, the plugins not registered beside them', () => {
    const forms = new DefaultIntegrationFormRegistry();
    for (const id of ['mail-gmail', 'auth-google'])
      forms.register({ id, Form: () => null });
    const cards = buildCards({
      definitions: [
        definition('mail-gmail', 'google'),
        definition('auth-google', 'google'),
      ],
      connections: [],
      catalog: [
        entry({ packageName: '@nocobase/app-plugin-mail', purposes: ['mail'] }),
        entry({
          packageName: '@nocobase/app-plugin-notify-google',
          purposes: ['notifications'],
          enabled: false,
        }),
        entry({
          id: 'feishu',
          packageName: '@nocobase/app-plugin-feishu',
          enabled: false,
        }),
        // Declared and registered, but registering nothing yet: no card.
        entry({ id: 'slack', packageName: '@nocobase/app-plugin-slack' }),
      ],
      forms,
    });
    expect(
      cards.map((card) => ({
        key: card.key,
        kinds: card.kinds.map((item) => item.id),
        pending: pendingDeclarations(card).map((item) => item.packageName),
      })),
    ).toEqual([
      {
        key: 'google',
        kinds: ['mail-gmail', 'auth-google'],
        pending: ['@nocobase/app-plugin-notify-google'],
      },
      { key: 'feishu', kinds: [], pending: ['@nocobase/app-plugin-feishu'] },
    ]);
    expect([...inactivePurposes(cards[0]!)]).toEqual(['notifications']);
    // Not enabled as a whole: nothing singled out.
    expect([...inactivePurposes(cards[1]!)]).toEqual([]);
  });

  it('names a kind’s line by its purpose, unless another kind is for the same or it has none', () => {
    const card: IntegrationCardModel = {
      key: 'google',
      kinds: [
        kind('mail-gmail', ['mail']),
        kind('mail-other', ['mail']),
        kind('auth-google', ['signIn']),
        kind('bare', []),
      ],
      manifest: undefined,
    };
    expect(card.kinds.map((item) => kindLabel(card, item, t))).toEqual([
      'mail-gmail',
      'mail-other',
      'signIn',
      'bare',
    ]);
  });
});

describe('the page’s order and filter', () => {
  it('puts enabled cards first, then by title in the interface’s language', () => {
    const cards = [
      { key: 'zeta', kinds: [kind('z', [])] },
      { key: 'feishu', kinds: [] },
      { key: 'Éclair', kinds: [kind('e', [])] },
      { key: 'alpha', kinds: [kind('a', [])] },
    ];
    expect(
      orderCards(cards, (card) => card.key, 'en-US').map((card) => card.key),
    ).toEqual(['alpha', 'Éclair', 'zeta', 'feishu']);
  });

  it.each([
    {
      purposes: [['mail'], ['mail']],
      requested: 'mail',
      options: [],
      selected: null,
    },
    {
      purposes: [['mail'], ['signIn', 'mail'], []],
      requested: 'signIn',
      options: ['mail', 'signIn'],
      selected: 'signIn',
    },
    {
      purposes: [['mail'], ['signIn']],
      requested: 'unknown',
      options: ['mail', 'signIn'],
      selected: null,
    },
  ])(
    'offers $options for $purposes and selects $selected for ?purpose=$requested',
    ({ purposes, requested, options, selected }) => {
      const offered = purposeOptions(purposes);
      expect(offered).toEqual(options);
      expect(selectedPurpose(requested, offered)).toBe(selected);
    },
  );

  it.each([
    { purposes: ['mail'], selected: null, shown: true },
    { purposes: undefined, selected: null, shown: true },
    { purposes: ['mail'], selected: 'mail', shown: true },
    { purposes: ['signIn'], selected: 'mail', shown: false },
    { purposes: undefined, selected: 'mail', shown: false },
  ])(
    'shows a card for $purposes under $selected: $shown',
    ({ purposes, selected, shown }) => {
      expect(matchesPurpose(purposes, selected)).toBe(shown);
    },
  );
});
