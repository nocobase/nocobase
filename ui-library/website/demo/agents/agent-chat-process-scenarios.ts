/**
 * Sample replies for every state of an agent's reply in the chat: at work, finished, needing the person, failed,
 * the edge cases and system messages. The process gallery (`agent-chat-process.tsx`) shows each in a panel-wide frame;
 * the agent-chat demo's sample conversations reuse some of them. `?lang=zh-CN` gives the Chinese sample text.
 */
import type * as Chat from '@nocobase/app-plugin-agents/client/chat';

type Message = Chat.AppUIMessage;
type Part = Message['parts'][number];

const zh =
  typeof window !== 'undefined' &&
  new URLSearchParams(window.location.search).get('lang') === 'zh-CN';
const L = (en: string, cn: string): string => (zh ? cn : en);

const now = Date.now();
const ago = (minutes: number): string =>
  new Date(now - minutes * 60_000).toISOString();

let sequence = 0;

/** A message of a sample reply; ids are unique across the gallery. */
function message(
  role: Message['role'],
  parts: Part[],
  fields: Partial<NonNullable<Message['metadata']>> = {},
): Message {
  sequence += 1;
  return {
    id: `process-${sequence}`,
    role,
    metadata: {
      conversationId: 'process-gallery',
      createdAt: ago(12),
      revision: 1,
      seq: sequence,
      ...(role === 'assistant'
        ? { agentId: 'coder', executionId: `run-${sequence}` }
        : {}),
      ...fields,
    },
    parts,
  };
}

const user = (
  text: string,
  fields: Partial<NonNullable<Message['metadata']>> = {},
  files: Part[] = [],
): Message =>
  message('user', [{ type: 'text', text, state: 'done' }, ...files], fields);

const agent = (
  parts: Part[],
  fields: Partial<NonNullable<Message['metadata']>> = {},
): Message => message('assistant', parts, fields);

const think = (text: string, streaming = false): Part => ({
  type: 'reasoning',
  text,
  state: streaming ? 'streaming' : 'done',
});

const text = (value: string, streaming = false): Part => ({
  type: 'text',
  text: value,
  state: streaming ? 'streaming' : 'done',
});

let calls = 0;

/** A tool call: running without a result, returned with `output`, failed with `error`. */
function call(
  toolName: string,
  input: Chat.AppUIJson,
  result?: { output?: Chat.AppUIJson; error?: string },
): Part {
  calls += 1;
  const base = {
    type: 'dynamic-tool' as const,
    toolName,
    toolCallId: `call-${calls}`,
  };
  if (result?.error !== undefined)
    return { ...base, state: 'output-error', input, errorText: result.error };
  if (result)
    return {
      ...base,
      state: 'output-available',
      input,
      output: result.output ?? '',
    };
  return { ...base, state: 'input-available', input };
}

type RunEvent = ReturnType<typeof Chat.useLiveRunEvents>[number];

/** The run events behind the replies that have them (`withRun`), read by the preview's `useRunToolActivity`. */
export const PROCESS_RUN_EVENTS: Record<string, RunEvent[]> = {};

/**
 * A reply as a runner run's (`runner:<runId>`), with the events the run recorded for its tool calls: each started and
 * returned after the time `durations` gives it, in order; `children` are the calls the sub-agent (Task) made.
 */
function withRun(
  runId: string,
  reply: Message,
  durations: readonly number[],
  children: readonly {
    readonly tool: string;
    readonly input: Chat.AppUIJson;
    readonly output: string;
    readonly ms: number;
  }[] = [],
): Message {
  const events: RunEvent[] = [];
  let at = now - 20 * 60_000;
  let seq = 0;
  const event = (fields: Omit<RunEvent, 'seq' | 'at'>, ms = 0): void => {
    at += ms;
    seq += 1;
    events.push({ seq, at: new Date(at).toISOString(), ...fields });
  };
  let index = 0;
  for (const part of reply.parts) {
    if (part.type !== 'dynamic-tool') continue;
    const ms = durations[index] ?? 1000;
    index += 1;
    event({
      type: 'toolUse',
      tool: part.toolName,
      input: part.input,
      meta: { toolUseId: part.toolCallId },
    });
    let spent = 0;
    if (/^task$/iu.test(part.toolName))
      children.forEach((child, number) => {
        const id = `${part.toolCallId}-child-${number + 1}`;
        event({
          type: 'toolUse',
          tool: child.tool,
          input: child.input,
          meta: { toolUseId: id, parentToolUseId: part.toolCallId },
        });
        event(
          {
            type: 'toolResult',
            tool: child.tool,
            output: child.output,
            meta: { toolUseId: id, parentToolUseId: part.toolCallId },
          },
          child.ms,
        );
        spent += child.ms;
      });
    if (part.state === 'output-available' || part.state === 'output-error')
      event(
        {
          type: 'toolResult',
          tool: part.toolName,
          output:
            part.state === 'output-error'
              ? part.errorText
              : typeof part.output === 'string'
                ? part.output
                : JSON.stringify(part.output),
          meta: {
            toolUseId: part.toolCallId,
            isError: part.state === 'output-error',
          },
        },
        Math.max(0, ms - spent),
      );
  }
  PROCESS_RUN_EVENTS[runId] = events;
  return {
    ...reply,
    id: `runner:${runId}`,
    metadata: { ...reply.metadata!, executionId: runId },
  };
}

const turn = (
  durationMs: number,
  tokens: { input: number; cached?: number; output: number },
  outcome: 'completed' | 'cancelled' | 'failed' = 'completed',
): Part => ({
  type: 'data-turn',
  data: {
    durationMs,
    inputTokens: tokens.input,
    ...(tokens.cached ? { cacheReadTokens: tokens.cached } : {}),
    outputTokens: tokens.output,
    outcome,
  },
});

const phase = (
  value: 'waiting' | 'preparing' | 'starting' | 'thinking',
): Part => ({ type: 'data-phase', data: { phase: value } });

const notice = (payload: Chat.AppUIJson & { code: string }): Part => ({
  type: 'data-business',
  data: { kind: payload.code, id: `notice-${(calls += 1)}`, payload },
});

const ASK = L(
  'The sign-in test fails now and then. Can you find out why?',
  '登录测试偶发失败，查一下',
);
const E2E = 'pnpm test:e2e sign-in --repeat-each 20';
const TEST_OUTPUT = [
  ...Array.from(
    { length: 6 },
    (_, index) =>
      `  ✓  ${index + 9} [chromium] › sign-in.test.ts:12:3 › signs in (${1200 + index * 13}ms)`,
  ),
  '  ✘  15 [chromium] › sign-in.test.ts:12:3 › signs in (30000ms)',
  '',
  '    Error: Timed out 5000ms waiting for expect(page).toHaveURL("/")',
  '',
  '  1 failed',
  '  19 passed (1.2m)',
].join('\n');
const SIGN_IN = 'packages/auth/client/src/sign-in.tsx';
const READ_SIGN_IN = [
  '    86→      await refresh();',
  '    87→      navigate(redirect ?? "/", { replace: true });',
  '    88→    } catch (error) {',
].join('\n');
const CAUSE = L(
  'The cause: `refresh()` returns before the session is ready, and the page navigates right away (`sign-in.tsx:88`).',
  '原因是 `refresh()` 返回后 session 还没就绪就跳转了（`sign-in.tsx:88`）。',
);
const FIRST_THOUGHT = L(
  'The failure is a timeout. Look at the test first, then run it a few times to confirm.',
  '失败是超时。先看测试文件，再重复跑几次确认。',
);
const editSignIn = (): Part =>
  call(
    'Edit',
    {
      file_path: SIGN_IN,
      old_string:
        '      await refresh();\n      navigate(redirect ?? "/", { replace: true });',
      new_string:
        '      await refresh();\n      await session.ready;\n      navigate(redirect ?? "/", { replace: true });',
    },
    { output: `The file ${SIGN_IN} has been updated successfully.` },
  );
const BUILD_ERROR = [
  '> tsc -p tsconfig.build.json',
  '',
  "src/sign-in.tsx(87,21): error TS2339: Property 'ready' does not exist on type 'Session'.",
  ' ELIFECYCLE  Command failed with exit code 2.',
].join('\n');
const PUSH = 'git push origin HEAD:refs/heads/fix/v3-sign-in-redirect';

/** One frame of the gallery: the messages, and how the conversation stands around them. */
export interface ProcessScenario {
  readonly key: string;
  readonly title: string;
  readonly note: string;
  /** The conversation's title in the frame's header. */
  readonly conversation: string;
  readonly messages: readonly {
    readonly message: Message;
    /** The reply being received now. */
    readonly streaming?: boolean;
    /** The agent works on the conversation (a queued message still waits). */
    readonly working?: boolean;
    readonly failure?: {
      readonly started: boolean;
      /** Retry carries the message over: the run failed before its agent had it. */
      readonly retry?: boolean;
      /** The agent may have had the message: only sending it again continues. */
      readonly sendAgain?: boolean;
    };
    /** Waits for the person's decision: its buttons are enabled. */
    readonly approval?: boolean;
  }[];
  readonly running?: boolean;
}

export interface ProcessScenarioGroup {
  readonly key: string;
  readonly title: string;
  readonly dark?: boolean;
  readonly scenarios: readonly ProcessScenario[];
}

const runner = L('Fix the flaky sign-in test', '修复登录测试');

export const PROCESS_SCENARIOS: readonly ProcessScenarioGroup[] = [
  {
    key: 'running',
    title: L('At work', '运行中'),
    scenarios: [
      {
        key: 'queued-run',
        title: L('1. Waiting for a runtime', '1. 排队等待执行机'),
        note: L(
          'No runtime has picked the run up: only the stage shows.',
          'Runner 还没接手：只显示阶段',
        ),
        conversation: runner,
        running: true,
        messages: [
          { message: user(ASK) },
          { message: agent([phase('waiting')]), streaming: true },
        ],
      },
      {
        key: 'starting',
        title: L('2. Starting', '2. 启动阶段'),
        note: L(
          'Preparing the workspace and starting the agent; finished stages are ticked.',
          '准备工作区、启动 Agent，已完成的阶段打勾',
        ),
        conversation: runner,
        running: true,
        messages: [
          { message: user(ASK) },
          { message: agent([phase('starting')]), streaming: true },
        ],
      },
      {
        key: 'thinking-live',
        title: L('3. Reasoning being written', '3. 推理生成中'),
        note: L(
          'The thought is open and grows as it is written.',
          '思考行默认展开并逐字出现；结束后自动收起',
        ),
        conversation: runner,
        running: true,
        messages: [
          { message: user(ASK) },
          {
            message: agent([
              think(
                L(
                  'The failure is a timeout. Look at the test file first, then run it again a few times to see whether',
                  '失败是超时，先看测试文件，再重复跑几次确认是不是',
                ),
                true,
              ),
            ]),
            streaming: true,
          },
        ],
      },
      {
        key: 'tool-running',
        title: L('4. Running a tool', '4. 工具执行中'),
        note: L(
          'Finished calls one per row, the running one spins; the summary says it is in progress.',
          '已完成的调用一行一个，正在运行的转圈；概要行带「进行中」',
        ),
        conversation: runner,
        running: true,
        messages: [
          { message: user(ASK) },
          {
            message: agent([
              think(FIRST_THOUGHT),
              call(
                'Read',
                { file_path: 'e2e/sign-in.test.ts' },
                { output: READ_SIGN_IN },
              ),
              call('Bash', { command: E2E }),
            ]),
            streaming: true,
          },
        ],
      },
      {
        key: 'text-streaming',
        title: L('5. Writing the answer', '5. 文字流式输出中'),
        note: L(
          'The process folds away; the answer grows with a cursor.',
          '过程已收起，正文逐字出现，末尾闪烁光标',
        ),
        conversation: runner,
        running: true,
        messages: [
          { message: user(ASK) },
          {
            message: agent([
              think(FIRST_THOUGHT),
              call(
                'Read',
                { file_path: 'e2e/sign-in.test.ts' },
                { output: READ_SIGN_IN },
              ),
              call('Bash', { command: E2E }, { output: TEST_OUTPUT }),
              text(
                L(
                  'Run 15 timed out: `refresh()` returns before the session is ready, so',
                  '第 15 次超时：`refresh()` 返回后 session 还没就绪就跳转了，我',
                ),
                true,
              ),
            ]),
            streaming: true,
          },
        ],
      },
      {
        key: 'queued-message',
        title: L('6. A message while it works', '6. 工作时追加消息'),
        note: L(
          'Sent while the agent works: marked queued, handled after this turn.',
          'Agent 运行中用户再发一条：排队标记，当前这轮会接着处理',
        ),
        conversation: runner,
        running: true,
        messages: [
          { message: user(ASK) },
          { message: agent([call('Bash', { command: E2E })]), streaming: true },
          {
            message: user(L('Also check the sign-up page.', '顺便看下注册页'), {
              queue: 'queued',
            }),
            working: true,
          },
        ],
      },
    ],
  },
  {
    key: 'done',
    title: L('Finished', '正常完成'),
    scenarios: [
      {
        key: 'finished',
        title: L(
          '7. Reasoning and commands (default)',
          '7. 推理 + 执行命令（默认）',
        ),
        note: L(
          'Finished, everything folds into one line: the answer and the time come first.',
          '完成后全部收起，首屏就是结论和用时',
        ),
        conversation: runner,
        messages: [
          { message: user(ASK) },
          {
            message: agent([
              think(FIRST_THOUGHT),
              call(
                'Read',
                { file_path: 'e2e/sign-in.test.ts' },
                { output: READ_SIGN_IN },
              ),
              call('Bash', { command: E2E }, { output: TEST_OUTPUT }),
              think(
                L(
                  'Run 15 timed out; look at the navigation after sign-in.',
                  '第 15 次超时，看登录后的跳转逻辑。',
                ),
              ),
              call(
                'Grep',
                { pattern: 'navigate\\(', path: 'packages/auth/client/src' },
                { output: `${SIGN_IN}:87\n${SIGN_IN}:112` },
              ),
              think(
                L(
                  'The session is not ready when refresh returns; wait for it.',
                  'refresh 返回后 session 未就绪，加等待。',
                ),
              ),
              editSignIn(),
              text(CAUSE),
              turn(78_000, { input: 12_000, cached: 48_000, output: 1300 }),
            ]),
          },
        ],
      },
      {
        key: 'finished-open',
        title: L(
          '8. Reasoning and commands (open)',
          '8. 推理 + 执行命令（展开）',
        ),
        note: L(
          'Open the thought to read it; open a command for its terminal output.',
          '点开思考看推理；点开命令看终端输出（限高可滚动）',
        ),
        conversation: runner,
        messages: [
          {
            message: withRun(
              'run-finished-open',
              agent([
                think(FIRST_THOUGHT),
                call(
                  'Read',
                  { file_path: 'e2e/sign-in.test.ts' },
                  { output: READ_SIGN_IN },
                ),
                call('Bash', { command: E2E }, { output: TEST_OUTPUT }),
                text(CAUSE),
              ]),
              [300, 72_000],
            ),
          },
        ],
      },
      {
        key: 'finished-open-no-events',
        title: L(
          '8. Reasoning and commands (open) — no run events',
          '8. 推理 + 执行命令（展开）（无运行事件）',
        ),
        note: L(
          'Without the run’s events: no times and no step count.',
          '缺运行事件时：不显示耗时与步数。',
        ),
        conversation: runner,
        messages: [
          {
            message: agent([
              think(FIRST_THOUGHT),
              call(
                'Read',
                { file_path: 'e2e/sign-in.test.ts' },
                { output: READ_SIGN_IN },
              ),
              call('Bash', { command: E2E }, { output: TEST_OUTPUT }),
              text(CAUSE),
            ]),
          },
        ],
      },
      {
        key: 'read-search',
        title: L('9. Reading and searching', '9. 读文件 + 搜索'),
        note: L(
          'Glob, Grep and Read: a path or pattern per row, with what came back on the right.',
          'Glob / Grep / Read：一行写路径或模式，右侧结果数；读文件带行号',
        ),
        conversation: L('Sign-in redirect', '登录跳转'),
        messages: [
          {
            message: agent([
              call(
                'Glob',
                { pattern: 'packages/auth/**/*sign-in*' },
                {
                  output: [
                    SIGN_IN,
                    'packages/auth/client/src/__tests__/sign-in.test.tsx',
                    'packages/auth/server/src/actions/sign-in.ts',
                  ].join('\n'),
                },
              ),
              call(
                'Grep',
                { pattern: 'navigate\\(', path: 'packages/auth' },
                { output: `${SIGN_IN}:87\n${SIGN_IN}:112` },
              ),
              call(
                'Read',
                { file_path: SIGN_IN, offset: 60, limit: 30 },
                { output: READ_SIGN_IN },
              ),
              text(
                L(
                  'After sign-in, `sign-in.tsx:88` navigates.',
                  '登录成功后在 `sign-in.tsx:88` 跳转。',
                ),
              ),
            ]),
          },
        ],
      },
      {
        key: 'edits',
        title: L('10. Editing files', '10. 编辑文件'),
        note: L(
          'Edit, Write, apply_patch, delete and move: the diff and its line counts, without the tool’s own receipt.',
          'Edit / Write / apply_patch / 删除 / 移动：显示 diff 和增删行数；不再重复工具的「已更新」回执',
        ),
        conversation: runner,
        messages: [
          {
            message: agent([
              editSignIn(),
              call(
                'Write',
                {
                  file_path: 'packages/auth/client/src/session.ts',
                  content:
                    'export const session = {\n  ready: Promise.resolve(),\n};',
                },
                { output: 'File created successfully.' },
              ),
              call(
                'apply_patch',
                {
                  input: [
                    '*** Begin Patch',
                    '*** Update File: packages/auth/client/src/index.ts',
                    '@@',
                    " export * from './sign-in';",
                    "+export * from './session';",
                    '*** End Patch',
                  ].join('\n'),
                },
                { output: 'Success.' },
              ),
              call(
                'apply_patch',
                {
                  input: [
                    '*** Begin Patch',
                    '*** Delete File: packages/auth/client/src/legacy-redirect.ts',
                    '*** End Patch',
                  ].join('\n'),
                },
                { output: 'Success.' },
              ),
              call(
                'Move file',
                {
                  kind: 'move',
                  path: 'utils/session.ts → client/src/session.ts',
                },
                { output: '' },
              ),
              text(L('Changed 5 files.', '已修改 5 个文件。')),
            ]),
          },
        ],
      },
      {
        key: 'plan',
        title: L('11. Todo list', '11. 待办计划'),
        note: L(
          'TodoWrite and ACP plans: a progress card, only its latest version.',
          'TodoWrite / ACP plan：进度卡，不当作工具调用；同一回复只显示最新一版',
        ),
        conversation: runner,
        messages: [
          {
            message: agent([
              call(
                'TodoWrite',
                {
                  todos: [
                    { content: 'Find the timeout', status: 'in_progress' },
                  ],
                },
                { output: '' },
              ),
              {
                type: 'data-plan',
                data: {
                  entries: [
                    {
                      content: L('Find the timeout', '定位超时原因'),
                      status: 'completed',
                    },
                    {
                      content: L('Fix the sign-in race', '修复登录跳转竞争'),
                      status: 'completed',
                    },
                    {
                      content: L(
                        'Run the e2e test repeatedly',
                        '重复运行 e2e 验证',
                      ),
                      status: 'in_progress',
                    },
                    {
                      content: L('Write a changeset', '写 changeset'),
                      status: 'pending',
                    },
                    { content: L('Open a PR', '开 PR'), status: 'pending' },
                  ],
                },
              },
              text(
                L(
                  'The plan is set; the verification is running.',
                  '计划已列好，正在跑验证。',
                ),
              ),
            ]),
          },
        ],
      },
      {
        key: 'web',
        title: L(
          '12. Web search and fetch (runtime)',
          '12. 联网（Runner 的 WebSearch / WebFetch）',
        ),
        note: L(
          'A search shows its query, a fetch its URL; open, the sources as links rather than JSON.',
          '搜索写查询词、访问写网址；展开列出可点的来源链接，而不是 JSON',
        ),
        conversation: L('Timeout settings', '超时配置'),
        messages: [
          {
            message: agent([
              call(
                'WebSearch',
                { query: 'playwright toHaveURL default timeout' },
                {
                  output:
                    'Web search results for query: "playwright toHaveURL default timeout"\n\nLinks: [{"title":"Assertions | Playwright","url":"https://playwright.dev/docs/test-assertions"},{"title":"Timeouts | Playwright","url":"https://playwright.dev/docs/test-timeouts"}]\n\nThe default expect timeout is 5 seconds.',
                },
              ),
              call(
                'WebFetch',
                { url: 'https://playwright.dev/docs/test-timeouts' },
                {
                  output:
                    'Timeouts\n\nPlaywright Test has multiple configurable timeouts.\nexpect timeout: 5000ms',
                },
              ),
              text(
                L(
                  'The default is **5 seconds**; change it with `expect.timeout`.',
                  '默认是 **5 秒**，可用 `expect.timeout` 调整。',
                ),
              ),
            ]),
          },
        ],
      },
      {
        key: 'native-search',
        title: L(
          '13. The online agent’s web search',
          '13. 原生在线 Agent 的联网搜索',
        ),
        note: L(
          'Its own card stays: the query and its sources.',
          '保留现有 webSearch 卡片：查询词 + 来源列表，正文引用来源',
        ),
        conversation: L('Timeout settings', '超时配置'),
        messages: [
          {
            message: agent(
              [
                {
                  type: 'tool-webSearch',
                  toolCallId: 'native-search',
                  state: 'output-available',
                  input: { queries: ['playwright expect timeout'] },
                  output: {
                    results: [
                      {
                        query: 'playwright expect timeout',
                        status: 'success',
                        findings: L(
                          'The default expect timeout is 5 seconds; set expect.timeout to change it.',
                          'expect 默认超时 5 秒，可通过 expect.timeout 修改。',
                        ),
                        sources: [
                          {
                            title: 'Timeouts | Playwright',
                            url: 'https://playwright.dev/docs/test-timeouts',
                          },
                          {
                            title: 'Assertions | Playwright',
                            url: 'https://playwright.dev/docs/test-assertions',
                          },
                        ],
                      },
                    ],
                  },
                },
                text(L('The default is 5 seconds [1].', '默认 5 秒 [1]。')),
              ],
              { agentId: 'online' },
            ),
          },
        ],
      },
      {
        key: 'mcp',
        title: L('14. MCP and application tools', '14. MCP / 业务工具'),
        note: L(
          'An MCP call reads as server · tool; what it returned is read out and its JSON indented.',
          'MCP 显示为「服务 · 工具」，类型栏不截断；返回的文本先解析，JSON 格式化后显示',
        ),
        conversation: L('Follow up', '跟进任务'),
        messages: [
          {
            message: agent([
              call(
                'mcp__nb-studio__issue_get',
                { key: 'PM-15' },
                {
                  output: JSON.stringify([
                    {
                      type: 'text',
                      text: JSON.stringify({
                        key: 'PM-15',
                        title: L('Invite emails', '邀请邮件'),
                        status: 'in_progress',
                        assignee: L('Coding agent', '编码 Agent'),
                      }),
                    },
                  ]),
                },
              ),
              call(
                'mcp__nb-studio__issue_search',
                { query: L('Release 1.4 open', '发布 1.4 未完成') },
                { output: '[{"type":"text","text":"PM-15, PM-16"}]' },
              ),
              text(L('PM-15 is in progress.', 'PM-15 正在进行。')),
            ]),
          },
        ],
      },
      {
        key: 'sub-agent',
        title: L('15. Sub-agent (Task)', '15. 子 Agent（Task）'),
        note: L(
          'A card of its own: the task, how it stands and what it concluded.',
          '独立卡片：任务、状态、步数和结论',
        ),
        conversation: L('Follow up', '跟进任务'),
        messages: [
          {
            message: withRun(
              'run-sub-agent',
              agent([
                call(
                  'Task',
                  {
                    description: L('Check the flaky test', '检查不稳定测试'),
                    prompt: 'Run the sign-in e2e test 50 times.',
                  },
                  {
                    output: L(
                      'Ran the sign-in e2e test 50 times: 50 passed, 0 failed.',
                      '重复运行登录 e2e 50 次：50 通过，0 失败。',
                    ),
                  },
                ),
                text(
                  L(
                    'The sub-agent confirmed the fix holds.',
                    '子 Agent 确认修复后不再偶发失败。',
                  ),
                ),
              ]),
              [160_000],
              [
                {
                  tool: 'Bash',
                  input: { command: 'pnpm test:e2e sign-in --repeat-each 50' },
                  output: '50 passed (2.3m)',
                  ms: 140_000,
                },
                {
                  tool: 'Read',
                  input: { file_path: 'e2e/sign-in.test.ts' },
                  output: 'await expect(page).toHaveURL("/");',
                  ms: 200,
                },
                {
                  tool: 'Read',
                  input: { file_path: 'packages/auth/client/src/sign-in.tsx' },
                  output: 'await session.ready;',
                  ms: 300,
                },
                {
                  tool: 'Bash',
                  input: { command: 'git diff --stat' },
                  output: ' 2 files changed, 4 insertions(+)',
                  ms: 1_500,
                },
              ],
            ),
          },
        ],
      },
      {
        key: 'sub-agent-no-events',
        title: L(
          '15. Sub-agent (Task) — no run events',
          '15. 子 Agent（Task）（无运行事件）',
        ),
        note: L(
          'Without the run’s events: no times and no step count.',
          '缺运行事件时：不显示耗时与步数。',
        ),
        conversation: L('Follow up', '跟进任务'),
        messages: [
          {
            message: agent([
              call(
                'Task',
                {
                  description: L('Check the flaky test', '检查不稳定测试'),
                  prompt: 'Run the sign-in e2e test 50 times.',
                },
                {
                  output: L(
                    'Ran the sign-in e2e test 50 times: 50 passed, 0 failed.',
                    '重复运行登录 e2e 50 次：50 通过，0 失败。',
                  ),
                },
              ),
              text(
                L(
                  'The sub-agent confirmed the fix holds.',
                  '子 Agent 确认修复后不再偶发失败。',
                ),
              ),
            ]),
          },
        ],
      },
      {
        key: 'sub-agent-no-children',
        title: L(
          '15. Sub-agent (Task) — steps not reported',
          '15. 子 Agent（Task）（未上报子步骤）',
        ),
        note: L(
          'The run recorded the sub-agent call but not which calls it made: its time shows, its step count does not.',
          '运行记录了子 Agent 调用但未上报它的子调用：显示耗时，不显示步数。',
        ),
        conversation: L('Follow up', '跟进任务'),
        messages: [
          {
            message: withRun(
              'run-sub-agent-no-children',
              agent([
                call(
                  'Task',
                  {
                    description: L('Check the flaky test', '检查不稳定测试'),
                    prompt: 'Run the sign-in e2e test 50 times.',
                  },
                  {
                    output: L(
                      'Ran the sign-in e2e test 50 times: 50 passed, 0 failed.',
                      '重复运行登录 e2e 50 次：50 通过，0 失败。',
                    ),
                  },
                ),
                text(
                  L(
                    'The sub-agent confirmed the fix holds.',
                    '子 Agent 确认修复后不再偶发失败。',
                  ),
                ),
              ]),
              [160_000],
            ),
          },
        ],
      },
      {
        key: 'consultation',
        title: L('16. Consulting another agent', '16. 咨询其他 Agent'),
        note: L(
          'The consultation card as before: who was asked and how it stands.',
          '沿用现有咨询卡：问了谁、状态，展开看对方步骤和回答',
        ),
        conversation: L('Plan the onboarding release', '规划新手引导'),
        messages: [
          {
            message: message(
              'system',
              [
                notice({
                  code: 'consultation',
                  callId: 'call-consult',
                  runId: 'run-consult',
                  agentId: 'coder',
                  agentName: L('Coding agent', '编码 Agent'),
                  question: L(
                    'How long until PM-15 is done?',
                    'PM-15 还要多久？',
                  ),
                  state: 'completed',
                  answer: L(
                    'The templates are done; testing finishes today.',
                    '邮件模板已完成，预计今天联调完。',
                  ),
                  error: null,
                  usage: { inputTokens: 1840, outputTokens: 212 },
                }),
              ],
              { agentId: 'online' },
            ),
          },
          {
            message: agent(
              [text(L('PM-15 should be done today.', 'PM-15 预计今天完成。'))],
              { agentId: 'online' },
            ),
          },
        ],
      },
      {
        key: 'long-answer',
        title: L('17. A long answer', '17. 长回答排版'),
        note: L(
          'Headings, lists and quotes; code blocks with their language and Copy; tables scroll sideways.',
          '标题、列表、引用；代码块带语言和复制；表格横向滚动不挤压',
        ),
        conversation: L('Summary of changes', '改动总结'),
        messages: [
          {
            message: agent([
              text(
                L(
                  '#### Summary\n\nFixed the sign-in redirect that failed now and then.\n\n```ts\nawait refresh();\nawait session.ready; // wait for the session\nnavigate(redirect ?? "/", { replace: true });\n```\n\n| File | Change |\n| --- | --- |\n| `packages/auth/client/src/sign-in.tsx` | Waits for the session |\n| `packages/auth/client/src/session.ts` | New |\n\n1. `pnpm --filter @nocobase/auth test` passes\n2. The e2e test passed 50 times in a row\n\n> typecheck still reports one type error.',
                  '#### 改动总结\n\n修复了登录后偶发跳转失败的问题。\n\n```ts\nawait refresh();\nawait session.ready; // 等 session 就绪\nnavigate(redirect ?? "/", { replace: true });\n```\n\n| 文件 | 变更 |\n| --- | --- |\n| `packages/auth/client/src/sign-in.tsx` | 等待 session 就绪 |\n| `packages/auth/client/src/session.ts` | 新增 |\n\n1. `pnpm --filter @nocobase/auth test` 通过\n2. e2e 重复 50 次全部通过\n\n> typecheck 仍有一个类型错误待修。',
                ),
              ),
              turn(258_000, { input: 12_000, output: 1300 }),
            ]),
          },
        ],
      },
      {
        key: 'attachments',
        title: L('18. Files and images', '18. 附件与图片'),
        note: L(
          'Files of both sides read as file cards; images as thumbnails that open larger.',
          '用户和 Agent 的附件都显示为文件卡；图片显示缩略图，可点开预览',
        ),
        conversation: L('Sign-in screenshots', '登录页截图'),
        messages: [
          {
            message: user(
              L('This is the screenshot of the failure.', '这是失败时的截图'),
              {},
              [
                {
                  type: 'file',
                  filename: 'sign-in-fail.png',
                  mediaType: 'image/png',
                  url: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="130" height="82"><rect width="130" height="82" fill="%23dbe4ff"/></svg>',
                },
                {
                  type: 'file',
                  filename: 'sign-in.log',
                  mediaType: 'text/plain',
                  url: 'data:text/plain,timeout',
                },
              ],
            ),
          },
          {
            message: agent([
              text(L('The screenshot after the fix:', '修复后的截图如下：')),
              {
                type: 'file',
                filename: 'after-fix.png',
                mediaType: 'image/png',
                url: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="130" height="82"><rect width="130" height="82" fill="%23dcfce7"/></svg>',
              },
              {
                type: 'file',
                filename: 'e2e-report.html',
                mediaType: 'text/html',
                url: 'data:text/html,report',
              },
            ]),
          },
        ],
      },
    ],
  },
  {
    key: 'person',
    title: L('Needs the person', '需要人'),
    scenarios: [
      {
        key: 'approval',
        title: L('19. Waiting for approval', '19. 等待确认'),
        note: L(
          'Never folded: an amber card with the command and what it does.',
          '不折叠进过程组：橙色卡写清命令和影响',
        ),
        conversation: L('Push the branch', '推送分支'),
        running: true,
        messages: [
          {
            message: agent(
              [
                call(
                  'bash',
                  { command: 'pnpm --filter @nocobase/auth test' },
                  {
                    output: {
                      stdout: 'Tests 12 passed',
                      stderr: '',
                      exitCode: 0,
                    },
                  },
                ),
                {
                  type: 'tool-bash',
                  toolCallId: 'push',
                  state: 'approval-requested',
                  input: {
                    command: PUSH,
                    description: L(
                      'Pushes the local branch to the remote repository.',
                      '会把本地分支推送到远程仓库。',
                    ),
                  },
                  approval: { id: 'approval-push' },
                },
              ],
              { agentId: 'online' },
            ),
            approval: true,
          },
        ],
      },
      {
        key: 'approved',
        title: L('20. Approved', '20. 已批准'),
        note: L(
          'The card becomes a one-line receipt; the command follows as an ordinary step.',
          '卡片收成一行回执，命令随后作为普通步骤出现',
        ),
        conversation: L('Push the branch', '推送分支'),
        messages: [
          {
            message: agent(
              [
                {
                  type: 'tool-bash',
                  toolCallId: 'pushed',
                  state: 'output-available',
                  input: { command: PUSH },
                  output: {
                    stdout: '',
                    stderr:
                      'To github.com:nocobase/nocobase.git\n * [new branch] HEAD -> fix/v3-sign-in-redirect',
                    exitCode: 0,
                  },
                  approval: { id: 'approval-pushed', approved: true },
                },
                text(L('The branch is pushed.', '分支已推送。')),
                turn(12_000, { input: 900, output: 120 }),
              ],
              { agentId: 'online' },
            ),
          },
        ],
      },
      {
        key: 'denied',
        title: L('21. Denied', '21. 已拒绝'),
        note: L(
          'A one-line receipt with the reason; the agent carries on or stops.',
          '一行拒绝回执（含理由）；Agent 据此继续或停下',
        ),
        conversation: L('Push the branch', '推送分支'),
        messages: [
          {
            message: agent(
              [
                {
                  type: 'tool-bash',
                  toolCallId: 'denied',
                  state: 'output-denied',
                  input: { command: 'git push …' },
                  approval: {
                    id: 'approval-denied',
                    approved: false,
                    reason: L(
                      'Not yet, wait for the review',
                      '先别推，等 review',
                    ),
                  },
                },
                text(
                  L(
                    'All right, the branch stays local for now.',
                    '好的，先不推送，分支保留在本地。',
                  ),
                ),
                turn(30_000, { input: 1100, output: 90 }),
              ],
              { agentId: 'online' },
            ),
          },
        ],
      },
    ],
  },
  {
    key: 'failed',
    title: L('Failures and endings', '异常与结束'),
    scenarios: [
      {
        key: 'command-failed',
        title: L('22. A command failed', '22. 命令失败'),
        note: L(
          'A group with a failed step opens by itself; the step is red with its exit code.',
          '含失败步骤的组自动展开，失败行标红并写退出码；回复可以继续',
        ),
        conversation: L('Full build', '完整构建'),
        messages: [
          {
            message: withRun(
              'run-command-failed',
              agent([
                call(
                  'Bash',
                  { command: 'pnpm --filter @nocobase/auth build' },
                  { error: `Exit code 2\n${BUILD_ERROR}` },
                ),
                text(
                  L(
                    'The build failed: `Session` has no `ready`; I will add the type.',
                    '构建失败：`Session` 类型缺少 `ready`，我来补上类型。',
                  ),
                ),
              ]),
              [3_200],
            ),
          },
        ],
      },
      {
        key: 'command-failed-no-events',
        title: L(
          '22. A command failed — no run events',
          '22. 命令失败（无运行事件）',
        ),
        note: L(
          'Without the run’s events: no times and no step count.',
          '缺运行事件时：不显示耗时与步数。',
        ),
        conversation: L('Full build', '完整构建'),
        messages: [
          {
            message: agent([
              call(
                'Bash',
                { command: 'pnpm --filter @nocobase/auth build' },
                { error: `Exit code 2\n${BUILD_ERROR}` },
              ),
              text(
                L(
                  'The build failed: `Session` has no `ready`; I will add the type.',
                  '构建失败：`Session` 类型缺少 `ready`，我来补上类型。',
                ),
              ),
            ]),
          },
        ],
      },
      {
        key: 'stopped',
        title: L('23. Stopped by the person', '23. 用户手动停止'),
        note: L(
          'Where it stopped is plain; the turn ends with “Stopped”.',
          '停在哪一步一目了然；末尾「已停止」',
        ),
        conversation: L('Full build', '完整构建'),
        messages: [
          {
            message: agent([
              call('Bash', { command: 'pnpm test:e2e --repeat-each 50' }),
              turn(47_000, { input: 2100, output: 40 }, 'cancelled'),
            ]),
          },
        ],
      },
      {
        key: 'interrupted',
        title: L(
          '24. Runtime offline, reply interrupted',
          '24. 执行机掉线 / 回复中断',
        ),
        note: L(
          'A red card with the reason: the agent already had the message, so it asks to send it again and offers the run’s record.',
          '红色卡写原因：Agent 已收到消息，提示重新发送并提供查看运行记录',
        ),
        conversation: L('Full build', '完整构建'),
        messages: [
          {
            message: agent([
              call('Bash', { command: 'pnpm --filter @nocobase/auth build' }),
              turn(31_000, { input: 3100, output: 200 }, 'failed'),
            ]),
          },
          {
            message: message('system', [
              notice({
                code: 'runFailed',
                runId: 'run-interrupted',
                reason: 'runnerOffline',
              }),
            ]),
            failure: { started: true, sendAgain: true },
          },
        ],
      },
      {
        key: 'not-started',
        title: L(
          '25. The run failed before replying',
          '25. 运行失败（没有输出）',
        ),
        note: L(
          'Failed with no output: it says why, rather than “stopped before answering”.',
          '没有任何输出就失败时，说明原因而不是「没有回复就停止了」',
        ),
        conversation: L('Release notes', '发布说明'),
        messages: [
          {
            message: user(
              L('Write the release notes for 1.4.', '写一下 1.4 的发布说明'),
            ),
          },
          {
            message: message('system', [
              notice({
                code: 'runFailed',
                runId: 'run-not-started',
                reason: 'startTimeout',
              }),
            ]),
            failure: { started: false, retry: true },
          },
        ],
      },
    ],
  },
  {
    key: 'edge',
    title: L('Edge cases', '边界情况'),
    scenarios: [
      {
        key: 'parallel',
        title: L('26. Parallel calls', '26. 并行调用'),
        note: L(
          'Calls started together spin side by side; each ticks off as it returns.',
          '同时发起的多个调用并排转圈，完成一个打勾一个',
        ),
        conversation: L('Check dependencies', '检查依赖'),
        running: true,
        messages: [
          {
            message: agent([
              call(
                'Read',
                { file_path: 'package.json' },
                { output: '{\n  "name": "auth"\n}' },
              ),
              call('Read', { file_path: 'pnpm-lock.yaml' }),
              call('Bash', { command: 'pnpm why playwright' }),
              call(
                'Grep',
                {
                  pattern: '"@playwright/test"',
                  path: 'packages/*/package.json',
                },
                { output: 'packages/auth/package.json' },
              ),
            ]),
            streaming: true,
          },
        ],
      },
      {
        key: 'no-output',
        title: L('27. Calls with no output', '27. 没有输出的调用'),
        note: L(
          'A row with nothing to show does not open.',
          '无输出的行不能展开，只有一行',
        ),
        conversation: L('Tidy up', '整理目录'),
        messages: [
          {
            message: agent([
              call(
                'Bash',
                { command: 'mkdir -p packages/auth/client/src/session' },
                { output: '' },
              ),
              call('Bash', { command: 'git add -A' }, { output: '' }),
              text(L('The directory is ready.', '目录已建好。')),
            ]),
          },
        ],
      },
      {
        key: 'long-output',
        title: L('28. Very long output', '28. 超长输出'),
        note: L(
          'Only its last 200 lines, scrolling inside a bounded height.',
          '只显示末尾 200 行，限高滚动',
        ),
        conversation: L('All tests', '全量测试'),
        messages: [
          {
            message: agent([
              call(
                'Bash',
                { command: 'pnpm -r test' },
                {
                  output: [
                    ...Array.from(
                      { length: 5013 },
                      (_, index) =>
                        ` ✓ packages/app-client/src/__tests__/case-${index + 1}.test.ts (${(index % 7) + 1} tests)`,
                    ),
                    '',
                    ' Test Files  412 passed (412)',
                    '      Tests  5,931 passed (5,931)',
                  ].join('\n'),
                },
              ),
            ]),
          },
        ],
      },
      {
        key: 'long-process',
        title: L(
          '29. A long process (20+ calls)',
          '29. 很长的过程（20+ 次调用）',
        ),
        note: L(
          'Still one line; open, it scrolls inside the group.',
          '仍然只占一行概要；展开后组内滚动',
        ),
        conversation: L('Refactor', '批量重构'),
        messages: [
          {
            message: agent([
              think(
                L(
                  'Read the files first, then refactor them one by one.',
                  '先读文件，再逐个重构。',
                ),
              ),
              ...Array.from({ length: 9 }, (_, index) =>
                call(
                  'Read',
                  {
                    file_path: `packages/auth/client/src/file-${index + 1}.ts`,
                  },
                  { output: 'export {};' },
                ),
              ),
              ...Array.from({ length: 6 }, (_, index) =>
                call(
                  'Bash',
                  { command: `pnpm vitest run case-${index + 1}` },
                  { output: 'Tests 4 passed' },
                ),
              ),
              ...Array.from({ length: 4 }, (_, index) =>
                call(
                  'Edit',
                  {
                    file_path: `packages/auth/client/src/file-${index + 1}.ts`,
                    old_string: 'export {};',
                    new_string:
                      'export {};\nexport const ready = true;\nexport const done = true;',
                  },
                  { output: 'The file has been updated.' },
                ),
              ),
              ...Array.from({ length: 3 }, (_, index) =>
                call(
                  'Grep',
                  { pattern: `pattern-${index + 1}` },
                  { output: 'a.ts' },
                ),
              ),
              text(
                L(
                  'Refactored 4 files; all 6 test groups pass.',
                  '已重构 4 个文件，6 组测试全部通过。',
                ),
              ),
              turn(552_000, {
                input: 213_000,
                cached: 1_800_000,
                output: 11_000,
              }),
            ]),
          },
        ],
      },
      {
        key: 'tool-names',
        title: L('30. Tools of different agents', '30. 不同 Agent 的工具命名'),
        note: L(
          'Claude Code (Bash), Codex (exec_command, apply_patch) and ACP (execute) read alike.',
          'Claude Code（Bash/Read）、Codex（exec_command/apply_patch）、ACP（execute/edit）统一成同样的类型和文案',
        ),
        conversation: L('Several agents', '多 Agent'),
        messages: [
          {
            message: agent([
              call('Bash', { command: 'pnpm test' }, { output: 'ok' }),
              call(
                'exec_command',
                { command: ['bash', '-lc', 'cd /repo && pnpm test'] },
                { output: 'ok' },
              ),
              call(
                'Run pnpm test',
                { kind: 'execute', command: 'pnpm test' },
                { output: 'ok' },
              ),
              call(
                'apply_patch',
                {
                  input:
                    '*** Begin Patch\n*** Update File: sign-in.tsx\n@@\n-old\n+new\n*** End Patch',
                },
                { output: 'Success.' },
              ),
            ]),
          },
        ],
      },
    ],
  },
  {
    key: 'system',
    title: L('System messages', '系统消息'),
    scenarios: [
      {
        key: 'system-notices',
        title: L(
          '31. System messages in a conversation',
          '31. 会话里的系统消息',
        ),
        note: L(
          'Switching agents and other notices stand apart from the replies.',
          '切换 Agent、关联任务、业务卡片等居中细标签或卡片，不混在回复里',
        ),
        conversation: L('Release follow-up', '发布跟进'),
        messages: [
          {
            message: user(
              L('Let the online agent continue.', '交给在线 Agent 继续吧'),
            ),
          },
          {
            message: message('system', [
              notice({
                code: 'switchedToDefault',
                agentId: 'online',
                fromAgentId: 'coder',
              }),
            ]),
          },
          {
            message: agent(
              [
                text(
                  L(
                    'Created PM-18 for the empty states.',
                    '已为空状态创建任务 PM-18。',
                  ),
                ),
              ],
              { agentId: 'online' },
            ),
          },
        ],
      },
    ],
  },
  {
    key: 'dark',
    title: L('Dark mode', '深色模式'),
    dark: true,
    scenarios: [
      {
        key: 'dark-running',
        title: L('32. Dark: at work', '32. 深色：执行中'),
        note: '',
        conversation: runner,
        running: true,
        messages: [
          { message: user(ASK) },
          {
            message: agent([
              think(FIRST_THOUGHT),
              call(
                'Read',
                { file_path: 'e2e/sign-in.test.ts' },
                { output: READ_SIGN_IN },
              ),
              call('Bash', { command: E2E }),
            ]),
            streaming: true,
          },
        ],
      },
      {
        key: 'dark-failed',
        title: L('33. Dark: a failure and a diff', '33. 深色：失败 + diff'),
        note: '',
        conversation: L('Full build', '完整构建'),
        messages: [
          {
            message: agent([
              editSignIn(),
              call(
                'Bash',
                { command: 'pnpm --filter @nocobase/auth build' },
                { error: `Exit code 2\n${BUILD_ERROR}` },
              ),
              turn(31_000, { input: 3100, output: 200 }, 'failed'),
            ]),
          },
        ],
      },
      {
        key: 'dark-approval',
        title: L('34. Dark: approval and plan', '34. 深色：等待确认 + 计划'),
        note: '',
        conversation: L('Push the branch', '推送分支'),
        running: true,
        messages: [
          {
            message: agent(
              [
                {
                  type: 'data-plan',
                  data: {
                    entries: [
                      { content: L('Fix', '修复'), status: 'completed' },
                      { content: L('Verify', '验证'), status: 'completed' },
                      { content: L('Push', '推送'), status: 'in_progress' },
                    ],
                  },
                },
                {
                  type: 'tool-bash',
                  toolCallId: 'dark-push',
                  state: 'approval-requested',
                  input: { command: PUSH },
                  approval: { id: 'approval-dark' },
                },
              ],
              { agentId: 'online' },
            ),
            approval: true,
          },
        ],
      },
    ],
  },
];
