import { describe, expect, it } from 'vitest';
import { configureAppCli } from '../src/config.ts';
import { setOriginalArgv, unknownCommandError } from '../src/dynamic/index.ts';
import { commandDocs } from '../src/docs.ts';
import {
  CliCommandSchema,
  CliManifestSchema,
} from '../src/dynamic/manifest.ts';
import { send } from '../src/dynamic/execute.ts';
import { renderAnswer } from '../src/dynamic/output.ts';
import { errorJsonOf } from '../src/lib/envelope.ts';
import { AppApiError } from '../src/lib/http.ts';
import { asCliError } from '../src/lib/command.ts';
import type { CliCommand, CliManifest } from '../src/parse/manifest.ts';
import { TEST_CLI } from './helpers.ts';

const command: CliCommand = {
  id: 'issue:comment:list',
  summary: 'List comments',
  method: 'GET',
  path: '/comments',
  parameters: [],
  output: { kind: 'list', columns: ['content'] },
  identities: ['person'],
};
const manifest: CliManifest = {
  version: 4,
  etag: 'test',
  identity: { kind: 'person', userId: 'one', displayName: 'One' },
  commands: [command],
  withheld: [
    {
      id: 'issue:comment:delete',
      summary: 'Delete',
      identities: ['person'],
      reason: 'action',
      action: 'delete',
    },
  ],
};

describe('CLI experience', () => {
  it('ignores future manifest fields but rejects malformed upload limits', () => {
    const parameter = {
      name: 'file',
      field: 'file',
      in: 'file',
      type: 'string',
      required: false,
      env: ['FILE', { file: 'CONFIG', path: 'input.file' }],
      upload: {
        method: 'POST',
        path: '/files',
        part: 'file',
        field: 'id',
        multiple: false,
        maxBytes: 1024,
      },
    };
    const input = {
      ...manifest,
      future: true,
      commands: [
        {
          ...command,
          future: true,
          parameters: [{ ...parameter, future: true }],
        },
      ],
    };
    expect(CliManifestSchema.parse(input)).toEqual({
      ...manifest,
      commands: [{ ...command, parameters: [parameter] }],
    });
    const invalid = {
      ...parameter,
      upload: { ...parameter.upload, maxBytes: 1.5 },
    };
    const result = CliCommandSchema.safeParse({
      ...command,
      parameters: [invalid],
    });
    expect(result.error?.issues[0]?.path).toEqual([
      'parameters',
      0,
      'upload',
      'maxBytes',
    ]);
  });

  it('ranks distinct command suggestions by distance then name before the help fallback', () => {
    configureAppCli(TEST_CLI);
    const commands = [
      'issues',
      'issue',
      'issue',
      'issue:show',
      'issud',
      'issue:list',
    ].map((id) => ({ ...command, id }));
    const error = errorJsonOf(unknownCommandError({ commands }, ['issu']));
    expect(error.suggestions.map((item) => item.message)).toEqual([
      'Did you mean issud?',
      'Did you mean issue?',
      'Did you mean issues?',
      'List available commands.',
    ]);
  });

  it('documents required and alternative actions from the manifest', () => {
    configureAppCli(TEST_CLI);
    const parsed = CliCommandSchema.parse({
      ...command,
      action: 'issues/view',
      requiresAll: ['projects/view', 'teams/view'],
      requiresAny: ['issues/edit', 'issues/manage'],
    });
    const docs = commandDocs(parsed, 'acme');
    expect(docs).toContain(
      'The caller must hold all of projects/view, teams/view.',
    );
    expect(docs).toContain(
      'The caller must hold one of issues/edit, issues/manage.',
    );
  });

  it('retains invalid fields from the response in JSON and plain output', async () => {
    const fieldViolations = [
      { field: 'scopes.fin', description: 'Expected an array' },
    ];
    const invalid = () =>
      Response.json(
        {
          error: {
            code: 400,
            status: 'INVALID_ARGUMENT',
            reason: 'INVALID_INPUT',
            domain: 'records',
            message: 'Invalid input',
            fieldViolations,
          },
        },
        { status: 400 },
      );
    const error = await send(
      new URL('https://example.test/env'),
      { method: 'PATCH' },
      { fetch: async () => invalid() },
    ).catch((e: unknown) => e);
    expect(errorJsonOf(error)).toMatchObject({
      code: 'INVALID_INPUT',
      details: { fieldViolations },
    });
    expect(asCliError(error).message).toContain(
      'scopes.fin: Expected an array',
    );
  });

  it.each([
    {
      message: 'Move the issue to In progress.',
      run: {
        command: 'acme',
        args: ['issue', 'update', 'PM-12', '--status', 'in_progress'],
      },
    },
    {
      message: 'Create the issue with --status in_progress to start work.',
    },
  ])(
    'preserves API advice in JSON and terminal output: $message',
    (suggestion) => {
      const suggestions = [suggestion];
      const error = new AppApiError(
        400,
        'CANNOT_START',
        'An issue must be In progress to start work.',
        { suggestions },
      );
      expect(errorJsonOf(error)).toMatchObject({
        code: 'CANNOT_START',
        suggestions,
        details: { metadata: { suggestions } },
      });
      expect(asCliError(error).message).toContain(suggestion.message);
      if (suggestion.run)
        expect(asCliError(error).message).toContain(
          'acme issue update PM-12 --status in_progress',
        );
    },
  );

  it('keeps the existing hints when API suggestions are absent or malformed', () => {
    for (const metadata of [
      undefined,
      {},
      { suggestions: 'bad' },
      { suggestions: [{ run: 'shell' }] },
    ]) {
      expect(
        errorJsonOf(
          new AppApiError(401, 'UNAUTHENTICATED', 'Sign in.', metadata),
          'acme',
        ).suggestions,
      ).toEqual([
        { message: 'Sign in again with `acme login --server <url>`.' },
      ]);
    }
  });

  it('suggests offered commands for nested and top-level typos in structured errors', () => {
    configureAppCli(TEST_CLI);
    const error = errorJsonOf(
      unknownCommandError(manifest, ['issue', 'comment', 'lsit']),
    );
    expect(error.code).toBe('INVALID_USAGE');
    expect(error.suggestions[0]).toEqual({
      message: 'Did you mean issue comment list?',
      run: { command: 'acme', args: ['issue', 'comment', 'list', '--help'] },
    });
    expect(
      errorJsonOf(unknownCommandError(manifest, ['isssue'])).suggestions[0]?.run
        ?.args,
    ).toEqual(['issue', '--help']);
    expect(
      JSON.stringify(
        errorJsonOf(
          unknownCommandError(manifest, ['issue', 'comment', 'delet']),
        ),
      ),
    ).not.toContain('delete');
    expect(
      errorJsonOf(unknownCommandError(manifest, ['zzzzzz'])).suggestions,
    ).toHaveLength(1);
  });

  it('suggests static commands before signing in', () => {
    configureAppCli(TEST_CLI);
    setOriginalArgv([], ['whoami', 'login']);
    expect(
      errorJsonOf(unknownCommandError({ commands: [] }, ['whoam']))
        .suggestions[0]?.run?.args,
    ).toEqual(['whoami', '--help']);
    setOriginalArgv([]);
  });

  it('adds one hint only when a displayed field was truncated', () => {
    const long = { content: { nested: 'x'.repeat(160) } };
    for (const data of [long, [long, long]]) {
      const output = renderAnswer(command, { data });
      expect(output.match(/Use --json/gu)).toHaveLength(1);
      expect(output).toContain('…');
    }
    for (const data of [
      { content: 'short…' },
      [{ content: 'short' }],
      { content: `https://example.test/${'x'.repeat(200)}` },
    ])
      expect(renderAnswer(command, { data })).not.toContain('Use --json');
  });
});
