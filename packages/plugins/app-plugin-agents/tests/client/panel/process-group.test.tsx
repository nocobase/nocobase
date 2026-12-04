import { appResources } from './fixtures/i18n.js';
import type { AIToolPart, AppUIMessage } from '../../../client/chat.js';
import {
  createTestI18nRuntime,
  TestI18nProvider,
} from '@nocobase/i18n/testing';
import { fireEvent, render, screen, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, expect, it } from 'vitest';
import { agentsUi } from '../../../client/ui-registry.js';
import { MessageItem } from '../../../client/panel/message-item.js';
import {
  outputText,
  outputTail,
  processGroups,
  stepOf,
  toolStep,
  webSources,
} from '../../../client/panel/process-steps.js';
import enUS from '../../../client/locales/en-US.js';

const runtime = await createTestI18nRuntime({
  application: { namespace: '@nocobase/test-app', resources: appResources },
  namespaces: { '@nocobase/app-plugin-agents': enUS },
});
const undos: (() => void)[] = [];
afterEach(() => {
  for (const undo of undos.splice(0)) undo();
});

type Part = AppUIMessage['parts'][number];

function tool(
  toolName: string,
  input: unknown,
  result?: { output?: unknown; error?: string },
  id = toolName,
): AIToolPart {
  const base = { type: 'dynamic-tool' as const, toolName, toolCallId: id };
  if (result?.error !== undefined)
    return {
      ...base,
      state: 'output-error',
      input,
      errorText: result.error,
    } as AIToolPart;
  if (result)
    return {
      ...base,
      state: 'output-available',
      input,
      output: result.output,
    } as AIToolPart;
  return { ...base, state: 'input-available', input } as AIToolPart;
}

function mount(parts: Part[], streaming = false): ReturnType<typeof render> {
  const message: AppUIMessage = {
    id: 'reply',
    role: 'assistant',
    metadata: {
      conversationId: 'conversation',
      executionId: 'execution',
      createdAt: '2026-12-01T00:00:00.000Z',
      revision: 1,
    },
    parts,
  };
  const view = (node: ReactNode) => (
    <TestI18nProvider runtime={runtime}>
      <ol>{node}</ol>
    </TestI18nProvider>
  );
  return render(
    view(
      <MessageItem
        message={message}
        agentName={() => 'Agent'}
        streaming={streaming}
      />,
    ),
  );
}

it('names the same work alike for Claude Code, Codex, ACP agents, MCP servers and the online agent', () => {
  const steps = [
    tool('Bash', { command: 'pnpm test' }),
    tool('exec_command', { command: ['bash', '-lc', 'cd /repo && pnpm test'] }),
    tool('Run tests', { kind: 'execute', command: 'pnpm test' }),
    tool('bash', { command: 'pnpm test' }),
  ].map((part) => toolStep(part));
  expect(steps.map((step) => [step.kind, step.subject])).toEqual([
    ['execute', 'pnpm test'],
    ['execute', 'pnpm test'],
    ['execute', 'pnpm test'],
    ['execute', 'pnpm test'],
  ]);
  expect(
    toolStep(
      tool('apply_patch', {
        input: '*** Begin Patch\n*** Delete File: a.ts\n*** End Patch',
      }),
    ),
  ).toMatchObject({ kind: 'edit', action: 'delete', subject: 'a.ts' });
  expect(
    toolStep(tool('mcp__nb-studio__issue_get', { key: 'PM-15' })),
  ).toMatchObject({
    kind: 'other',
    label: 'nb-studio',
    subject: 'issue_get · PM-15',
    generic: false,
  });
  expect(toolStep(tool('skill', { name: 'release' }))).toMatchObject({
    kind: 'skill',
    subject: 'release',
  });
  expect(
    toolStep(tool('orders_query', { customer: 'ACME' }, { output: 12 }), {
      label: 'Query orders',
      summary: (input, output) =>
        `${(input as { customer: string }).customer} · ${String(output)}`,
    }),
  ).toMatchObject({
    label: 'Query orders',
    subject: 'ACME · 12',
    generic: false,
  });
  expect(toolStep(tool('orders_query', {}))).toMatchObject({
    subject: 'orders_query',
    generic: true,
  });
});

it('reads what a tool returned as text, never as a JSON envelope or literal escapes', () => {
  expect(outputText({ stdout: 'a\nb\n', stderr: 'warn', exitCode: 1 })).toBe(
    'a\nb\nwarn',
  );
  expect(outputText('[{"type":"text","text":"{\\"key\\":\\"PM-15\\"}"}]')).toBe(
    '{\n  "key": "PM-15"\n}',
  );
  expect(outputText('"line one\\nline two"')).toBe('line one\nline two');
  expect(outputText('plain\ttext')).toBe('plain\ttext');
  expect(
    stepOf(
      tool(
        'bash',
        { command: 'false' },
        { output: { stdout: '', stderr: '', exitCode: 2 } },
      ),
      'k',
      false,
    ),
  ).toMatchObject({ status: 'failed', exitCode: 2 });
  expect(
    stepOf(
      tool('Bash', { command: 'x' }, { error: 'Exit code 127\nnot found' }),
      'k',
      false,
    ),
  ).toMatchObject({ status: 'failed', exitCode: 127 });
  expect(stepOf(tool('Bash', { command: 'x' }), 'k', false).status).toBe(
    'interrupted',
  );
  const long = Array.from({ length: 250 }, (_, index) => `line ${index + 1}`);
  expect(outputTail(long.join('\n'))).toMatchObject({
    total: 250,
    omitted: 50,
    text: long.slice(50).join('\n'),
  });
  expect(
    webSources(
      tool(
        'WebSearch',
        { query: 'timeouts' },
        {
          output:
            'Web search results for query: "timeouts"\n\nLinks: [{"title":"Timeouts | Playwright","url":"https://playwright.dev/docs/test-timeouts"},{"title":"Bad","url":"javascript:alert(1)"}]\n\nSummary',
        },
      ),
    ),
  ).toEqual([
    {
      title: 'Timeouts | Playwright',
      url: 'https://playwright.dev/docs/test-timeouts',
      host: 'playwright.dev',
    },
  ]);
});

it('folds reasoning and tool calls into one group, broken only by what needs its own place', () => {
  const parts: Part[] = [
    { type: 'reasoning', text: 'Look first.', state: 'done' },
    tool('Read', { file_path: 'a.ts' }, { output: 'x' }),
    { type: 'reasoning', text: '  ', state: 'done' },
    { type: 'reasoning', text: 'Then run.', state: 'done' },
    tool('Bash', { command: 'pnpm test' }, { output: 'ok' }),
    tool('card', {}, { output: {} }),
    tool('Grep', { pattern: 'x' }, { output: 'a.ts' }),
    { type: 'text', text: 'Done.' },
  ];
  const grouped = processGroups(
    parts,
    (part) => part,
    (part) => part.toolCallId === 'card',
  );
  expect(
    grouped.map((entry) =>
      entry.type === 'process' ? entry.items.length : entry.item.type,
    ),
  ).toEqual([4, 'dynamic-tool', 1, 'text']);
});

it('shows a finished reply’s process as one folded line with what it did, and opens a failed one by itself', () => {
  const view = mount([
    {
      type: 'reasoning',
      text: 'The failure is a timeout. Look at the test.',
      state: 'done',
    },
    tool('Read', { file_path: 'e2e/sign-in.test.ts' }, { output: '1\n2\n3' }),
    tool('Bash', { command: 'pnpm test' }, { output: 'line one\\nline two' }),
    { type: 'reasoning', text: 'Edit next.', state: 'done' },
    tool(
      'Edit',
      { file_path: 'a.ts', old_string: 'a', new_string: 'a\nb' },
      {
        output: 'The file a.ts has been updated.',
      },
    ),
    { type: 'text', text: 'The answer.' },
  ]);
  const line = screen.getByRole('button', {
    name: 'Thought 2 times · Read 1 file · Ran 1 command · Edited 1 file',
  });
  expect(line).toHaveAttribute('aria-expanded', 'false');
  expect(screen.getByText('The answer.')).toBeVisible();
  fireEvent.click(line);
  // A thought reads as its first sentence; the edit as its diff, without the tool's own receipt.
  expect(screen.getByText('The failure is a timeout.')).toBeVisible();
  expect(screen.getByText('+1')).toBeVisible();
  fireEvent.click(screen.getByText('a.ts', { selector: 'code' }));
  expect(view.container.querySelector('[data-chat-diff]')).not.toBeNull();
  expect(screen.queryByText(/has been updated/u)).toBeNull();
  view.unmount();

  const failed = mount([
    tool(
      'Bash',
      { command: 'pnpm build' },
      { error: 'Exit code 2\nerror TS2339' },
    ),
  ]);
  const group = failed.container.querySelector('[data-chat-part="process"]')!;
  expect(
    within(group as HTMLElement).getAllByRole('button')[0],
  ).toHaveAttribute('aria-expanded', 'true');
  expect(screen.getByText('1 failed')).toBeVisible();
  expect(screen.getByText('Exit code 2')).toBeVisible();
});

it('keeps a live group open on its current step and shows the thought being written whole', () => {
  mount(
    [
      {
        type: 'reasoning',
        text: 'First read the test. Then run it.',
        state: 'done',
      },
      tool('Read', { file_path: 'a.ts' }, { output: 'x' }),
      tool('Bash', { command: 'pnpm test --repeat-each 20' }),
    ],
    true,
  );
  const line = screen.getByRole('button', {
    name: 'Thought · Read 1 file · Ran 1 command · In progress…',
  });
  expect(line).toHaveAttribute('aria-expanded', 'true');
  expect(screen.getByText('pnpm test --repeat-each 20')).toBeVisible();
});

it('renders a thought as untrusted Markdown, not executable HTML', () => {
  const view = mount([
    {
      type: 'reasoning',
      text: '<script>window.reasoningExecuted = true</script>\n\n[unsafe](javascript:alert(1))',
      state: 'done',
    },
  ]);
  fireEvent.click(screen.getByRole('button', { name: 'Thought' }));
  expect(view.container.querySelector('script')).toBeNull();
  expect(view.container.querySelector('a[href^="javascript:"]')).toBeNull();
});

it('names an application’s tool by its registered label and summary', () => {
  undos.push(
    agentsUi.toolRenderers.add({
      name: 'orders_query',
      label: 'Query orders',
      summary: (input) =>
        `${(input as { customer: string }).customer} · this month`,
    }),
  );
  mount([
    tool('orders_query', { customer: 'ACME' }, { output: { count: 12 } }),
  ]);
  fireEvent.click(screen.getByRole('button', { name: 'Used 1 tool' }));
  expect(screen.getByText('Query orders')).toBeVisible();
  expect(screen.getByText('ACME · this month')).toBeVisible();
  expect(() => agentsUi.toolRenderers.add({ name: 'nothing' })).toThrow(
    /needs a component, a label or a summary/u,
  );
});
