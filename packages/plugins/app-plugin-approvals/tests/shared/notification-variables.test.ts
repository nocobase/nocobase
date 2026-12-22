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

it('notice.permission: falls back to the safe document title without recovering an omitted reference', () => {
  const message = createMessageRenderer(
    'returned',
    {
      document: {
        id: '53',
        title: 'Leave #53',
        refKey: null,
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
            '{{document.title}}|{{document.refKey}}|{{values.private}}',
        },
      ],
    ]),
    'fr-FR',
    'en-US',
  )({ body: 'custom.return' }, 'in-app');
  expect(message.title).toContain('Leave #53');
  expect(message.body).toBe('Leave #53||');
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
