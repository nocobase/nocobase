import { appResources } from './fixtures/i18n.js';
import type { AIToolPart, AppUIMessage } from '../../../client/chat.js';
import {
  createTestI18nRuntime,
  TestI18nProvider,
} from '@nocobase/i18n/testing';
import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import type { ReactNode } from 'react';
import { ClientApplicationContext } from '@nocobase/app-client';
import { afterEach, expect, it, vi } from 'vitest';
import {
  useRetryCarries,
  useRunToolActivity,
} from '../../../client/chat/ui-hooks.js';
import { agentsUi } from '../../../client/ui-registry.js';
import { MessageItem } from '../../../client/panel/message-item.js';
import { runToolActivity } from '../../../client/chat/run-tool-activity.js';
import { SubAgentCard } from '../../../client/panel/process-group.js';
import { RunFailureCard } from '../../../client/panel/run-failure-card.js';
import {
  diffStat,
  durationText,
  lineDiff,
  outputText,
  outputTail,
  processGroups,
  stepOf,
  toolStep,
  webSources,
} from '../../../client/panel/process-steps.js';
import enUS from '../../../client/locales/en-US.js';
import zhCN from '../../../client/locales/zh-CN.js';

const runtime = await createTestI18nRuntime({
  application: { namespace: '@nocobase/test-app', resources: appResources },
  namespaces: { '@nocobase/app-plugin-agents': enUS },
});
// The run's events as the agents API answers them, by run: each read returns what follows `after`.
const labelRuntime = await createTestI18nRuntime({
  namespaces: {
    '@nocobase/app-plugin-agents': {
      'en-US': () => Promise.resolve({ default: enUS }),
      'zh-CN': () => Promise.resolve({ default: zhCN }),
    },
    '@acme/orders': {
      'en-US': () =>
        Promise.resolve({ default: { 'Query orders': 'Query orders' } }),
      'zh-CN': () =>
        Promise.resolve({ default: { 'Query orders': '查询订单' } }),
    },
  },
});
const runEvents = vi.hoisted(() => ({
  byRun: new Map<string, Record<string, unknown>[]>(),
  reads: [] as { runId: string; after: number }[],
  /** Each run's status and inputs (`GET me/agents/runs/{id}`); a run not listed has ended. */
  status: new Map<string, string>(),
  inputs: new Map<string, Record<string, unknown>[]>(),
  failing: new Set<string>(),
}));
vi.mock('../../../client/api/client.js', async (original) => ({
  ...(await original<typeof import('../../../client/api/client.js')>()),
  AgentsApi: class {
    run(runId: string) {
      if (runEvents.failing.has(runId))
        return Promise.reject(new Error('forbidden'));
      return Promise.resolve({
        status: runEvents.status.get(runId) ?? 'completed',
        inputs: runEvents.inputs.get(runId) ?? [],
      });
    }
    runEvents(runId: string, after: number) {
      runEvents.reads.push({ runId, after });
      const events = (runEvents.byRun.get(runId) ?? []).filter(
        (event) => (event.seq as number) > after,
      );
      return Promise.resolve({
        events,
        lastSeq: Math.max(after, ...events.map((event) => event.seq as number)),
      });
    }
  },
}));
// An application around the panel: the run's events can be read.
const app = { services: { resolve: () => ({}) } } as never;
const at = (second: number) =>
  new Date(Date.UTC(2026, 0, 1, 0, 0, second)).toISOString();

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

function mount(
  parts: Part[],
  streaming = false,
  i18n = runtime,
): ReturnType<typeof render> {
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
    <TestI18nProvider runtime={i18n}>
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
  // Folded, the group's line still says which command failed and how.
  const folded = within(group as HTMLElement).getAllByRole('button')[0];
  expect(folded).toHaveTextContent('1 failed · Exit code 2');
  fireEvent.click(folded);
  expect(folded).toHaveAttribute('aria-expanded', 'false');
  expect(folded).toHaveTextContent('1 failed · Exit code 2');
});

it('marks a call failed only by its failure state or a command’s exit code', () => {
  const done = (part: AIToolPart, observed?: number) =>
    stepOf(
      part,
      'k',
      false,
      undefined,
      observed === undefined
        ? undefined
        : { durationMs: 10, exitCode: observed },
    );
  // An application tool's own `code` and a file mentioning an exit code are results, not failures.
  expect(
    done(tool('orders_create', {}, { output: { code: 200, id: 7 } })),
  ).toMatchObject({ status: 'done', exitCode: null });
  expect(
    done(
      tool(
        'Read',
        { file_path: 'notes.md' },
        { output: 'The job ended with exit code 2.' },
      ),
    ),
  ).toMatchObject({ status: 'done', exitCode: null });
  expect(
    done(
      tool(
        'bash',
        { command: 'false' },
        { output: { stdout: '', exitCode: 2 } },
      ),
    ),
  ).toMatchObject({ status: 'failed', exitCode: 2 });
  // Codex records a command's exit code with its result in the run's events.
  expect(
    done(tool('exec_command', { command: 'make' }, { output: 'ok' }), 1),
  ).toMatchObject({ status: 'failed', exitCode: 1, durationMs: 10 });
  expect(
    done(
      tool(
        'Bash',
        { command: 'make' },
        { error: 'Exit code 127\nmake: not found' },
      ),
    ),
  ).toMatchObject({ status: 'failed', exitCode: 127 });
});

it('counts a whole deletion as removed lines only', () => {
  expect(diffStat(lineDiff('only line', ''))).toEqual({ added: 0, removed: 1 });
  expect(diffStat(lineDiff(null, 'a\nb'))).toEqual({ added: 2, removed: 0 });
  expect(diffStat(lineDiff('a', 'a\nb'))).toEqual({ added: 1, removed: 0 });
  expect(durationText(400)).toBe('0.4s');
  expect(durationText(72_000)).toBe('1m12s');
  expect(durationText(null)).toBeNull();
});

it('pairs a run’s tool events into calls with their times, exit codes and sub-agent steps', () => {
  const at = (second: number) =>
    new Date(Date.UTC(2026, 0, 1, 0, 0, second)).toISOString();
  const activity = runToolActivity([
    {
      seq: 1,
      at: at(0),
      type: 'toolUse',
      tool: 'Task',
      input: {},
      meta: { toolUseId: 'task' },
    },
    {
      seq: 2,
      at: at(1),
      type: 'toolUse',
      tool: 'Bash',
      input: { command: 'ls' },
      meta: { toolUseId: 'a', parentToolUseId: 'task' },
    },
    {
      seq: 3,
      at: at(2),
      type: 'toolUse',
      tool: 'List files',
      input: { command: 'ls -a', kind: 'execute' },
      meta: { toolUseId: 'a' },
    },
    {
      seq: 4,
      at: at(3),
      type: 'toolResult',
      tool: 'Bash',
      output: 'x',
      meta: {
        toolUseId: 'a',
        parentToolUseId: 'task',
        exitCode: 2,
        isError: true,
      },
    },
    {
      seq: 5,
      at: at(9),
      type: 'toolResult',
      tool: 'Task',
      output: 'done',
      meta: { toolUseId: 'task' },
    },
    {
      seq: 6,
      at: at(9),
      type: 'toolResult',
      tool: 'Read',
      output: 'orphan',
      meta: { toolUseId: 'unknown' },
    },
  ]);
  expect(activity.children).toEqual({ task: ['a'] });
  expect(activity.calls.a).toMatchObject({
    tool: 'List files',
    input: { command: 'ls -a', kind: 'execute' },
    startedAt: at(1),
    durationMs: 2000,
    exitCode: 2,
    isError: true,
  });
  expect(activity.calls.task).toMatchObject({
    durationMs: 9000,
    parentToolUseId: null,
  });
  expect(Object.keys(activity.calls)).toEqual(['task', 'a']);
});

it.each([
  [
    'a todo list',
    'TodoWrite',
    { todos: [{ content: 'Ship', status: 'pending' }] },
  ],
  ['a sub-agent', 'Task', { description: 'Check the tests' }],
])(
  'keeps the approval buttons of %s waiting for the person',
  (_name, toolName, input) => {
    mount([
      {
        type: 'dynamic-tool',
        toolName,
        toolCallId: 'waiting',
        state: 'approval-requested',
        input,
        approval: { id: 'approval' },
      } as AIToolPart,
    ]);
    expect(screen.getByRole('button', { name: 'Approve' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Deny' })).toBeVisible();
    expect(document.querySelector('[data-chat-part="plan"]')).toBeNull();
    expect(document.querySelector('[data-chat-part="sub-agent"]')).toBeNull();
  },
);

it('renders a card registered for a sub-agent tool in place of the sub-agent card', () => {
  undos.push(
    agentsUi.toolRenderers.add({
      name: 'Task',
      component: () => <p>Custom task card</p>,
    }),
  );
  mount([tool('Task', { description: 'Check' }, { output: 'Done.' })]);
  expect(screen.getByText('Custom task card')).toBeVisible();
  expect(document.querySelector('[data-chat-part="sub-agent"]')).toBeNull();
});

it('shows a sub-agent’s steps and time when the run’s events give them, and neither when they do not', () => {
  const task = tool(
    'Task',
    { description: 'Check the flaky test' },
    { output: '50 passed.' },
  );
  const call = (id: string, toolName: string, input: unknown) => ({
    toolUseId: id,
    tool: toolName,
    input,
    startedAt: '2026-01-01T00:00:00.000Z',
    endedAt: '2026-01-01T00:00:02.000Z',
    durationMs: 2000,
    output: 'ok',
    isError: false,
    exitCode: null,
    parentToolUseId: 'Task',
  });
  const view = render(
    <TestI18nProvider runtime={runtime}>
      <SubAgentCard
        part={task}
        live={false}
        durationMs={160_000}
        calls={[
          call('a', 'Bash', { command: 'pnpm test' }),
          call('b', 'Read', { file_path: 'a.ts' }),
        ]}
      />
    </TestI18nProvider>,
  );
  expect(screen.getByText('Done · 2 steps · 2m40s')).toBeVisible();
  fireEvent.click(
    screen.getByRole('button', { name: 'Ran 1 command · Read 1 file' }),
  );
  expect(screen.getByText('pnpm test')).toBeVisible();
  view.rerender(
    <TestI18nProvider runtime={runtime}>
      <SubAgentCard part={task} live={false} />
    </TestI18nProvider>,
  );
  expect(screen.getByText('Done')).toBeVisible();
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

it.each([
  ['a translation key', { key: 'Query orders', ns: '@acme/orders' }],
  [
    'a function',
    () => (labelRuntime.getLocale() === 'zh-CN' ? '查询订单' : 'Query orders'),
  ],
] as const)(
  'names a tool by its label alone, given as %s, in the current language',
  async (_form, label) => {
    await labelRuntime.changeLanguage('en-US');
    undos.push(agentsUi.toolRenderers.add({ name: 'orders_query', label }));
    mount(
      [tool('orders_query', { customer: 'ACME' }, { output: { count: 12 } })],
      false,
      labelRuntime,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Used 1 tool' }));
    const row = screen.getByText('Query orders').closest('li')!;
    // Without a summary the label stands alone: never the raw tool name beside it.
    expect(row).not.toHaveTextContent('orders_query');
    await act(() => labelRuntime.changeLanguage('zh-CN'));
    expect(await screen.findByText('查询订单')).toBeVisible();
    expect(screen.queryByText('Query orders')).toBeNull();
  },
);

it('reads a queued turn’s events by its run, and keeps unreported sub-agent steps unknown', async () => {
  runEvents.byRun.set('run-queued', [
    {
      seq: 1,
      at: at(0),
      type: 'toolUse',
      tool: 'Task',
      input: {},
      meta: { toolUseId: 'task' },
    },
    {
      seq: 2,
      at: at(1),
      type: 'toolUse',
      tool: 'Bash',
      input: { command: 'ls' },
      meta: { toolUseId: 'child', parentToolUseId: 'task' },
    },
    {
      seq: 3,
      at: at(3),
      type: 'toolResult',
      tool: 'Bash',
      output: 'a',
      meta: { toolUseId: 'child', parentToolUseId: 'task' },
    },
    {
      seq: 4,
      at: at(9),
      type: 'toolResult',
      tool: 'Task',
      output: 'Done.',
      meta: { toolUseId: 'task' },
    },
  ]);
  runEvents.byRun.set('run-flat', [
    {
      seq: 1,
      at: at(0),
      type: 'toolUse',
      tool: 'Task',
      input: {},
      meta: { toolUseId: 'task' },
    },
    {
      seq: 2,
      at: at(12),
      type: 'toolResult',
      tool: 'Task',
      output: 'Done.',
      meta: { toolUseId: 'task' },
    },
  ]);
  const reply = (id: string, runId: string): AppUIMessage => ({
    id,
    role: 'assistant',
    metadata: {
      conversationId: 'conversation',
      executionId: runId,
      createdAt: '2026-12-01T00:00:00.000Z',
      revision: 1,
    },
    parts: [
      tool('Task', { description: 'Check' }, { output: 'Done.' }, 'task'),
    ],
  });
  const view = render(
    <ClientApplicationContext.Provider value={app}>
      <TestI18nProvider runtime={runtime}>
        <ol>
          {/* A turn a queued message started: the projection suffixes the message's id to the run's. */}
          <MessageItem
            message={reply('runner:run-queued:message-2', 'run-queued')}
            agentName={() => 'Agent'}
          />
        </ol>
      </TestI18nProvider>
    </ClientApplicationContext.Provider>,
  );
  expect(await screen.findByText('Done · 1 step · 9s')).toBeVisible();
  expect(runEvents.reads.map((read) => read.runId)).toContain('run-queued');
  view.rerender(
    <ClientApplicationContext.Provider value={app}>
      <TestI18nProvider runtime={runtime}>
        <ol>
          {/* A runner that reports the sub-agent's call but not which calls it made. */}
          <MessageItem
            message={reply('runner:run-flat', 'run-flat')}
            agentName={() => 'Agent'}
          />
        </ol>
      </TestI18nProvider>
    </ClientApplicationContext.Provider>,
  );
  expect(await screen.findByText('Done · 12s')).toBeVisible();
  expect(screen.queryByText(/0 steps/u)).toBeNull();
});

it('reads a run’s events after those it holds, and its last ones once more when it ends', async () => {
  runEvents.byRun.set('run-tail', [
    {
      seq: 1,
      at: at(0),
      type: 'toolUse',
      tool: 'Bash',
      input: { command: 'make' },
      meta: { toolUseId: 'last' },
    },
  ]);
  const hook = renderHook(({ live }) => useRunToolActivity('run-tail', live), {
    initialProps: { live: true },
    wrapper: ({ children }) => (
      <ClientApplicationContext.Provider value={app}>
        {children}
      </ClientApplicationContext.Provider>
    ),
  });
  await waitFor(() => expect(hook.result.current.calls.last).toBeDefined());
  expect(hook.result.current.calls.last.endedAt).toBeNull();
  // The call returns and the run ends between two reads.
  runEvents.byRun.get('run-tail')!.push({
    seq: 2,
    at: at(4),
    type: 'toolResult',
    tool: 'Bash',
    output: 'done',
    meta: { toolUseId: 'last', exitCode: 2 },
  });
  hook.rerender({ live: false });
  await waitFor(() =>
    expect(hook.result.current.calls.last).toMatchObject({
      durationMs: 4000,
      exitCode: 2,
    }),
  );
  const reads = runEvents.reads.filter((read) => read.runId === 'run-tail');
  expect(reads.map((read) => read.after)).toEqual([0, 1]);
});

it('keeps reading a run an earlier turn of it was shown for, until the run itself ends', async () => {
  // A queued message started a second turn of the run; the first turn's view opens while the second one works.
  runEvents.status.set('run-turns', 'running');
  runEvents.byRun.set('run-turns', [
    {
      seq: 1,
      at: at(0),
      type: 'toolUse',
      tool: 'Bash',
      input: { command: 'ls' },
      meta: { toolUseId: 'first' },
    },
    {
      seq: 2,
      at: at(1),
      type: 'toolResult',
      tool: 'Bash',
      output: 'a',
      meta: { toolUseId: 'first' },
    },
  ]);
  const wrapper = ({ children }: { children: ReactNode }) => (
    <ClientApplicationContext.Provider value={app}>
      {children}
    </ClientApplicationContext.Provider>
  );
  const earlier = renderHook(() => useRunToolActivity('run-turns', false), {
    wrapper,
  });
  await waitFor(() => expect(earlier.result.current.calls.first).toBeDefined());
  const later = renderHook(
    ({ live }) => useRunToolActivity('run-turns', live),
    { initialProps: { live: true }, wrapper },
  );
  // The second turn calls a tool, which returns; then the run ends.
  runEvents.byRun.get('run-turns')!.push(
    {
      seq: 3,
      at: at(5),
      type: 'toolUse',
      tool: 'Bash',
      input: { command: 'make' },
      meta: { toolUseId: 'second' },
    },
    {
      seq: 4,
      at: at(8),
      type: 'toolResult',
      tool: 'Bash',
      output: 'b',
      meta: { toolUseId: 'second', exitCode: 2 },
    },
  );
  runEvents.status.set('run-turns', 'completed');
  later.rerender({ live: false });
  await waitFor(() =>
    expect(later.result.current.calls.second).toMatchObject({
      durationMs: 3000,
      exitCode: 2,
    }),
  );
  // Both views share what was read; the reads only continued after what was held.
  expect(earlier.result.current.calls.second).toBeDefined();
  const afters = runEvents.reads
    .filter((read) => read.runId === 'run-turns')
    .map((read) => read.after);
  expect(afters[0]).toBe(0);
  expect(afters.at(-1)).toBeGreaterThanOrEqual(2);
  expect(afters.filter((after) => after === 0)).toHaveLength(1);
});

it('offers Retry only when the run’s inputs say a retry gives the agent the turn’s message again', async () => {
  const input = (messageId: string, handledAt: string | null) => ({
    id: messageId,
    type: 'comment',
    payload: { trigger: 'message', messageId },
    handledAt,
  });
  // The run failed before its agent took message A; B was queued behind it: a retry carries both.
  runEvents.inputs.set('run-unhandled', [input('A', null), input('B', null)]);
  // The agent had taken A before the run failed: a retry would carry only B.
  runEvents.inputs.set('run-handled', [input('A', at(1)), input('B', null)]);
  runEvents.failing.add('run-hidden');
  const wrapper = ({ children }: { children: ReactNode }) => (
    <ClientApplicationContext.Provider value={app}>
      {children}
    </ClientApplicationContext.Provider>
  );
  const carries = (runId: string, messageId: string | null) =>
    renderHook(() => useRetryCarries(runId, messageId), { wrapper }).result;
  const unhandled = carries('run-unhandled', 'A');
  const handled = carries('run-handled', 'A');
  const hidden = carries('run-hidden', 'A');
  await waitFor(() => expect(unhandled.current).toBe('carries'));
  await waitFor(() => expect(handled.current).toBe('drops'));
  await waitFor(() => expect(hidden.current).toBe('unknown'));
  expect(carries('run-unhandled', null).current).toBe('unknown');
});

it('offers Retry for a run that failed before its agent had the message, and says to send it again otherwise', () => {
  const view = render(
    <TestI18nProvider runtime={runtime}>
      <RunFailureCard
        runId='run'
        reason='cliUnavailable'
        onRetry={() => Promise.resolve()}
      />
    </TestI18nProvider>,
  );
  expect(screen.getByRole('button', { name: 'Retry' })).toBeVisible();
  view.rerender(
    <TestI18nProvider runtime={runtime}>
      <RunFailureCard runId='run' reason='runnerOffline' sendAgain />
    </TestI18nProvider>,
  );
  expect(screen.queryByRole('button', { name: 'Retry' })).toBeNull();
  expect(screen.getByText(/Send it again to continue/u)).toBeVisible();
});
