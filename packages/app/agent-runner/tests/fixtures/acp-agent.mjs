// A JSON-RPC fixture, not a real coding tool. Records only synthetic test inputs.
import readline from 'node:readline';
import { appendFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const send = (value) =>
  process.stdout.write(JSON.stringify({ jsonrpc: '2.0', ...value }) + '\n');
const update = (text) =>
  send({
    method: 'session/update',
    params: {
      sessionId: 'fixture-session',
      update: {
        sessionUpdate: 'agent_message_chunk',
        content: { type: 'text', text },
      },
    },
  });
const variant = process.env.ACP_FIXTURE_VARIANT;
let pending;
let openingId;
let model = 'one';
let mode = 'default';
const commandCode = process.env.ACP_FIXTURE_AGENT_NAME === 'Command Code';
const modeIds =
  process.env.ACP_FIXTURE_MODES?.split(',') ??
  (commandCode
    ? ['default', 'auto-accept', 'plan', 'dont-ask', 'bypass']
    : undefined);
const modes = () =>
  modeIds && {
    currentModeId: mode,
    availableModes: modeIds.map((id) => ({ id, name: id })),
  };
const legacyModels = () => ({
  currentModelId: model,
  availableModels: [
    { modelId: 'one', name: 'Model One' },
    { modelId: 'two', name: 'Model Two' },
  ],
});
const config = () => [
  {
    id: 'model-option',
    category: 'model',
    type: 'select',
    name: 'Model',
    currentValue: model,
    options: [
      {
        group: 'models',
        name: 'Models',
        options: [
          { value: 'one', name: 'Model One' },
          { value: 'two', name: 'Model Two' },
          ...(process.env.ACP_FIXTURE_TURNS
            ? [{ value: 'gemini-4-neon', name: 'Gemini 4 Neon' }]
            : []),
        ],
      },
    ],
  },
];
readline.createInterface({ input: process.stdin }).on('line', async (line) => {
  const message = JSON.parse(line);
  if (process.env.ACP_FIXTURE_TRACE)
    appendFileSync(
      process.env.ACP_FIXTURE_TRACE,
      JSON.stringify(message) + '\n',
    );
  const { id, method, params } = message;
  if (id === 'permission-1' && message.result) {
    send({
      id: openingId,
      result: {
        sessionId: 'fixture-session',
        ...(modeIds
          ? { modes: modes(), models: legacyModels() }
          : { configOptions: config() }),
      },
    });
    return;
  }
  const result = (value) => send({ id, result: value });
  const error = (code, message = 'Fixture error') =>
    send({ id, error: { code, message } });
  if (method === 'initialize') {
    if (process.env.ACP_FIXTURE_TRACE)
      appendFileSync(
        process.env.ACP_FIXTURE_TRACE,
        JSON.stringify({
          method: 'permissionEnv',
          params: {
            value:
              process.env.DSH_PERMISSION_MODE ??
              process.env.ACP_FIXTURE_PERMISSION_DEFAULT ??
              'off',
          },
        }) + '\n',
      );
    if (process.env.ACP_FIXTURE_PID)
      writeFileSync(process.env.ACP_FIXTURE_PID, String(process.pid));
    if (variant === 'initializeAuth') return error(-32000);
    // Like Copilot: checks sign-in by shelling out to `gh auth token`. Detection must see the same guarded PATH a
    // run gets, so the fixture records whether that call was refused; the test reads it back from the trace file
    // instead of inferring it from the ACP result, which this fixture otherwise reports as ready either way.
    if (variant === 'hostCliCheck' && process.env.ACP_FIXTURE_TRACE) {
      let ghRefused = false;
      try {
        execFileSync('gh', ['auth', 'token'], { stdio: 'pipe' });
      } catch {
        ghRefused = true;
      }
      appendFileSync(
        process.env.ACP_FIXTURE_TRACE,
        JSON.stringify({ method: 'hostCliCheck', params: { ghRefused } }) +
          '\n',
      );
    }
    const authMethods =
      process.env.ACP_FIXTURE_AUTH_METHODS === 'absent'
        ? undefined
        : process.env.ACP_FIXTURE_AUTH_METHODS === 'empty'
          ? []
          : [
              {
                id:
                  process.env.ACP_FIXTURE_AUTH_METHODS === 'setup'
                    ? 'setup'
                    : 'native',
                name: 'Native login',
              },
            ];
    return result({
      protocolVersion: Number(process.env.ACP_FIXTURE_PROTOCOL_VERSION ?? 1),
      agentInfo: {
        name: process.env.ACP_FIXTURE_AGENT_NAME ?? 'fixture',
        version: process.env.ACP_FIXTURE_AGENT_VERSION ?? '1.2.3',
      },
      agentCapabilities:
        variant === 'resume'
          ? { sessionCapabilities: { resume: {} } }
          : { loadSession: true },
      ...(authMethods === undefined ? {} : { authMethods }),
    });
  }
  if (method === 'authenticate') {
    return process.env.ACP_FIXTURE_AUTH_RESULT === 'configured'
      ? result({})
      : error(-32000);
  }
  if (
    method === 'session/new' ||
    method === 'session/load' ||
    method === 'session/resume'
  ) {
    if (variant === 'hangOpen') return;
    if (variant === 'auth') return error(-32000);
    if (variant === 'sessionMissing' && method !== 'session/new')
      return error(-32002);
    if (variant === 'network' && method !== 'session/new') return error(-32603);
    if (method === 'session/load') update('REPLAY MUST NOT APPEAR');
    if (variant === 'permission') {
      openingId = id;
      send({
        id: 'permission-1',
        method: 'session/request_permission',
        params: {
          sessionId: 'fixture-session',
          toolCall: {
            toolCallId: 't',
            title: 'Write',
            rawInput: { file: 'test' },
          },
          options: [{ optionId: 'allow', name: 'Allow', kind: 'allow_always' }],
        },
      });
      return;
    }
    return result({
      sessionId: 'fixture-session',
      modes: modes(),
      ...(variant === 'unsupported'
        ? {}
        : variant === 'legacy'
          ? { models: legacyModels() }
          : { configOptions: config() }),
    });
  }
  if (method === 'session/set_config_option') {
    if (params.configId === 'model-option') {
      if (variant === 'modelSwitchRejected')
        return error(-32602, 'Invalid params');
      if (variant === 'modelServiceOutage')
        return error(-32603, 'HTTP 503: Model service temporarily unavailable');
    }
    if (params.configId === 'model-option' && variant !== 'misapply')
      model = params.value;
    return result({ configOptions: config() });
  }
  if (method === 'session/set_mode') {
    if (!modeIds?.includes(params.modeId)) return error(-32602);
    mode = params.modeId;
    return result({});
  }
  if (method === 'session/set_model') {
    model = params.modelId;
    return result({});
  }
  if (method === 'session/prompt') {
    if (
      process.env.ACP_FIXTURE_AGENT_NAME === 'Command Code' &&
      mode !== 'bypass'
    )
      return error(-32603, 'Expected bypass mode before prompting');
    if (process.env.ACP_FIXTURE_TURNS) {
      for (const turnUsage of JSON.parse(process.env.ACP_FIXTURE_TURNS)) {
        send({
          method: 'session/update',
          params: {
            sessionId: 'fixture-session',
            update: {
              sessionUpdate: 'usage_update',
              used: 9208,
              size: 1048576,
              _meta: { antigravity: { turnUsage } },
            },
          },
        });
      }
    }
    if (process.env.ACP_FIXTURE_ERROR)
      return send({ id, error: JSON.parse(process.env.ACP_FIXTURE_ERROR) });
    if (variant === 'quota')
      return error(429, 'RESOURCE_EXHAUSTED: quota exhausted');
    if (variant === 'notice') {
      send({
        method: 'session/update',
        params: {
          sessionId: 'fixture-session',
          update: {
            sessionUpdate: 'notice',
            severity: 'error',
            title: 'QUOTA_EXHAUSTED',
          },
        },
      });
      return;
    }
    if (variant === 'explanation') {
      update(
        'Example: RESOURCE_EXHAUSTED means quota reached, not a network error.',
      );
      return result({ stopReason: 'end_turn' });
    }
    if (variant === 'usageWarning') {
      update('⚠ Individual quota reached. Please upgrade your subscription ');
      update('to increase your limits. Resets in 4h33m33s.');
      return;
    }
    if (variant === 'promptAuth') return error(-32000);
    if (variant === 'hang') {
      pending = id;
      update('running');
      return;
    }
    if (['max_tokens', 'refusal', 'cancelled', 'crash'].includes(variant)) {
      update('Partial safe answer.');
      if (variant === 'crash') return error(-32603);
      return result({ stopReason: variant });
    }
    if (process.env.ACP_FIXTURE_UPDATES) {
      for (const update of JSON.parse(process.env.ACP_FIXTURE_UPDATES))
        send({
          method: 'session/update',
          params: { sessionId: 'fixture-session', update },
        });
      return result({ stopReason: 'end_turn' });
    }
    if (variant === 'chunky') {
      for (let i = 0; i < 30; i++) update(`chunk-${i} `);
      return result({ stopReason: 'end_turn' });
    }
    update(`cwd=${process.cwd()} model=${model}`);
    update(params.prompt.map((item) => item.text).join('\n'));
    if (variant === 'late-tool-details') {
      const locations = [{ path: '/work/example.txt', line: 2 }];
      const completed = {
        status: 'completed',
        title: 'Read example.txt',
        rawOutput: 'read result',
      };
      for (const update of [
        {
          sessionUpdate: 'tool_call',
          title: 'Opening file',
          rawInput: { offset: 2 },
        },
        { kind: 'read', locations },
        { status: 'in_progress', kind: 'read', locations },
        completed,
        completed,
      ]) {
        send({
          method: 'session/update',
          params: {
            sessionId: 'fixture-session',
            update: {
              sessionUpdate: 'tool_call_update',
              toolCallId: 'tool-1',
              ...update,
            },
          },
        });
      }
      return result({ stopReason: 'end_turn' });
    }
    const command = process.env.ACP_FIXTURE_LONG_COMMAND;
    send({
      method: 'session/update',
      params: {
        sessionId: 'fixture-session',
        update: {
          sessionUpdate: 'tool_call',
          toolCallId: 'tool-1',
          title: command ?? 'Read',
          kind: command ? 'execute' : 'read',
          status: 'in_progress',
          ...(command === undefined
            ? { rawInput: { path: 'test' } }
            : variant === 'raw-command'
              ? { rawInput: { command } }
              : {}),
        },
      },
    });
    send({
      method: 'session/update',
      params: {
        sessionId: 'fixture-session',
        update: {
          sessionUpdate: 'tool_call_update',
          toolCallId: 'tool-1',
          status: 'completed',
          rawOutput: 'read result',
        },
      },
    });
    if (command) update('continued after the command');
    return result({
      stopReason: 'end_turn',
      ...(variant === 'usage'
        ? { usage: { inputTokens: 5, outputTokens: 3, totalTokens: 8 } }
        : {}),
    });
  }
  if (method === 'session/cancel' && pending) {
    send({ id: pending, result: { stopReason: 'cancelled' } });
    pending = undefined;
  }
});
