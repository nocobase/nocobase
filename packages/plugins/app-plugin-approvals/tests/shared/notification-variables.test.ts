import { expect, it } from 'vitest';
import { translation } from '../../shared/notifications/templates.js';
import { createMessageRenderer } from '../../shared/notifications/render.js';

it('renders visible scalar fields for each template part and omits hidden, missing and structured values', () => {
  const template = [
    '{{values.amount}}',
    '{{values.paid}}',
    '{{values.category}}',
    '{{values.private}}',
    '{{values.missing}}',
    '{{values.details}}',
    '{{values.comment}}',
  ].join('|');
  const message = createMessageRenderer(
    'todo',
    {
      document: { id: '1', title: 'Expense', refKey: null, status: 'running' },
      approval: { key: 'expense', name: 'Expense' },
      action: { type: 'submit', comment: null },
      values: {
        amount: 1234.5,
        paid: false,
        category: 'travel',
        private: 'confidential',
        details: { secret: 'confidential' },
        comment: '{{values.private}}',
      },
    },
    {
      type: 'object',
      properties: {
        amount: {
          type: 'number',
          'x-widget': 'money',
          'x-currency': 'CNY',
          'x-decimals': 2,
        },
        paid: { type: 'boolean' },
        category: { type: 'string', enum: ['travel'] },
        private: { type: 'string' },
        missing: { type: 'string' },
        details: { type: 'object' },
        comment: { type: 'string' },
      },
    },
    (name, part) =>
      name !== 'private' && (name !== 'amount' || part === 'body'),
    new Map([
      [
        'zh-CN',
        { 'notice.summary': template, 'option.category.travel': '差旅' },
      ],
    ]),
    'zh-CN',
    'en-US',
  )({ title: 'notice.summary', body: 'notice.summary' }, 'in-app');
  expect(message).toEqual({
    title: '|否|差旅||||{{values.private}}',
    body: '¥1,234.50|否|差旅||||{{values.private}}',
  });
});

it.each([
  ['ko-KR', '결재 중 / 아니요'],
  ['ru-RU', 'На согласовании / Нет'],
  ['xx-XX', 'In approval / No'],
])(
  'fills the status and yes/no values in the language of a %s recipient',
  (locale, title) => {
    const render = createMessageRenderer(
      'todo',
      {
        document: { id: '1', title: 'Trip', refKey: null, status: 'running' },
        approval: { key: 'trip', name: 'Trip' },
        action: { type: 'submit', comment: null },
        values: { paid: false },
      },
      { type: 'object', properties: { paid: { type: 'boolean' } } },
      () => true,
      new Map([
        [
          'en-US',
          { 'notice.summary': '{{document.status}} / {{values.paid}}' },
        ],
      ]),
      locale,
      'en-US',
    );
    expect(render({ title: 'notice.summary' }, 'in-app').title).toBe(title);
  },
);

// The approval's name is written by its owner in any gender and number, so a result agrees with a fixed noun instead.
it.each([
  [
    'es-ES',
    'Tu solicitud «A-1» (',
    /Tu (?!solicitud)|Ábrelo|lo modifiques|enviarlo/,
    ['Solicitud de compra', 'Permiso', 'Vacaciones'],
  ],
  [
    'pt-BR',
    'Sua solicitação “A-1” (',
    /Seu |Abra-o|aprovado|rejeitado|devolvido|encerrado/,
    ['Licença', 'Reembolso', 'Férias'],
  ],
  [
    'de-DE',
    'Ihr Antrag „A-1“ (',
    /Öffnen Sie es|es erneut/,
    ['Reisekostenabrechnung', 'Urlaub', 'Überstunden'],
  ],
  [
    'fr-FR',
    'Votre demande «\u00A0A-1\u00A0» (',
    /Ouvrez-le /,
    ['Note de frais', 'Congé', 'Achats'],
  ],
])(
  'words each result in %s around a fixed noun, whatever the approval is called',
  (locale, subject, mismatched, names) => {
    for (const name of names)
      for (const event of [
        'approved',
        'rejected',
        'returned',
        'terminated',
      ] as const) {
        const { title, body } = createMessageRenderer(
          event,
          {
            document: { id: '1', title: 'A-1', refKey: null, status: event },
            approval: { key: 'k', name },
            action: { type: event, comment: null },
            values: {},
          },
          { type: 'object', properties: {} },
          () => true,
          new Map(),
          locale,
          'en-US',
        )({}, 'in-app');
        expect(title).toContain(subject + name + ') ');
        // A sentence may open with who ended it.
        expect(body.toLowerCase()).toContain(
          (subject + name + ')').toLowerCase(),
        );
        expect(title + body).not.toMatch(mismatched);
      }
  },
);

it('notice.permission: falls back to the safe document title without recovering an omitted reference', () => {
  const message = createMessageRenderer(
    'returned',
    {
      document: {
        id: '53',
        title: 'Leave #53',
        refKey: null,
        documentNo: null,
        status: 'returned',
      },
      approval: { key: 'leave', name: 'Leave' },
      action: { type: 'return', comment: null },
      values: {
        private: 'HiddenMarker',
        refKey: 'HiddenMarker',
        title: 'HiddenMarker',
      },
    },
    { type: 'object', properties: { private: { type: 'string' } } },
    () => false,
    new Map([
      [
        'en-US',
        {
          'custom.return':
            '{{document.title}}|{{document.documentNo}}|{{document.refKey}}|{{values.private}}',
        },
      ],
    ]),
    'fr-FR',
    'en-US',
  )({ body: 'custom.return' }, 'in-app');
  expect(message.title).toContain('Leave #53');
  expect(message.body).toBe('Leave #53|#53||');
});

it('uses the same missing-language fallback regardless of file insertion order', () => {
  const entries = [
    ['zh-CN', { title: '已通过' }],
    ['de-DE', { title: 'Genehmigt' }],
  ] as const;
  for (const order of [entries, [...entries].reverse()])
    expect(
      translation(
        new Map<string, { title: string }>(order),
        'title',
        'en-US',
        'en-US',
      ),
    ).toBe('Genehmigt');
});

it('keeps links in the email template only and omits an unavailable link without a dangling paragraph', () => {
  const body = (url?: string) =>
    createMessageRenderer(
      'approved',
      {
        document: {
          id: '42',
          title: 'Travel',
          refKey: null,
          status: 'approved',
          url,
        },
        approval: { key: 'leave', name: 'Leave' },
        action: { type: 'approve', comment: null },
        values: {},
      },
      { type: 'object', properties: {} },
      () => false,
      new Map(),
      'en-US',
      'en-US',
    );
  const link = 'https://team.example.test/team/approvals/42';
  const text = body(link)({}, 'in-app').body;
  expect(text).not.toContain('https://');
  expect(body(link)({}, 'email').body).toBe(text + '\n\n' + link);
  expect(body()({}, 'email').body).toBe(text);
});

it('accepts spaces inside the braces, as notification templates do', () => {
  const render = (body: string, url: string | undefined, channel = 'in-app') =>
    createMessageRenderer(
      'todo',
      {
        document: {
          id: '1',
          title: 'Trip',
          refKey: null,
          status: 'running',
          url,
        },
        approval: { key: 'trip', name: 'Trip' },
        action: { type: 'submit', comment: null },
        values: { city: 'Paris' },
      },
      { type: 'object', properties: { city: { type: 'string' } } },
      () => true,
      new Map(),
      'en-US',
      'en-US',
      { todo: { default: { 'en-US': { title: 'New', body } } } },
    )({}, channel).body;
  expect(render('{{ document.title }} {{ values.city }}', undefined)).toBe(
    'Trip Paris',
  );
  expect(render('{{ document title }}', undefined)).toBe('');
  const link = 'https://app.example.test/1';
  // The email already has its link, so none is added.
  expect(render('See {{ document.url }}', link, 'email')).toBe(`See ${link}`);
  expect(render('See\n\n{{ document.url }}', undefined)).toBe('See');
});
