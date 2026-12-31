/** What an MCP client needs to reach this application's MCP Server, per client, with the API key left out. */
/** The server name every snippet registers, so a client's tools read as `nocobase-app`. */
export const MCP_CLIENT_SERVER_NAME = 'nocobase-app';

const KEY_PLACEHOLDER = '<YOUR_API_KEY>';

/** The environment variable the Codex and OpenCode snippets read the key from, as those clients recommend. */
export const MCP_CLIENT_KEY_ENV = 'NOCOBASE_API_KEY';

export type ClientTab =
  'claudeCode' | 'cursor' | 'codex' | 'opencode' | 'prompt';
export const MCP_CLIENT_TABS: readonly ClientTab[] = [
  'claudeCode',
  'cursor',
  'codex',
  'opencode',
  'prompt',
];

/** Translates a key under `mcp.dialog.snippets`, with interpolated values. */
export type SnippetText = (
  key: string,
  values?: Readonly<Record<string, string>>,
) => string;

/** The configuration an MCP client needs for `url`, with the API key left as a placeholder. */
export function mcpClientSnippet(
  tab: ClientTab,
  url: string,
  text: SnippetText,
): string {
  const name = MCP_CLIENT_SERVER_NAME;
  const json = (value: unknown) => JSON.stringify(value, null, 2);
  const server = (typed: boolean) =>
    json({
      mcpServers: {
        [name]: {
          ...(typed ? { type: 'http' } : {}),
          url,
          headers: { Authorization: `Bearer ${KEY_PLACEHOLDER}` },
        },
      },
    });
  const exportKey = `export ${MCP_CLIENT_KEY_ENV}="${KEY_PLACEHOLDER}"`;
  switch (tab) {
    case 'claudeCode':
      return [
        text('claudeCodeCli'),
        `claude mcp add --transport http ${name} \\`,
        `  ${url} \\`,
        `  --header "Authorization: Bearer ${KEY_PLACEHOLDER}"`,
        '',
        text('claudeCodeFile'),
        server(true),
      ].join('\n');
    case 'cursor':
      return `${text('cursor')}\n${server(false)}`;
    case 'codex':
      // https://learn.chatgpt.com/docs/extend/mcp: `bearer_token_env_var` sends `Authorization: Bearer $VAR`.
      return [
        text('keyEnv', { env: MCP_CLIENT_KEY_ENV }),
        exportKey,
        '',
        text('codexCli'),
        `codex mcp add ${name} --url ${url} \\`,
        `  --bearer-token-env-var ${MCP_CLIENT_KEY_ENV}`,
        '',
        text('codexFile'),
        `[mcp_servers.${name}]`,
        `url = "${url}"`,
        `bearer_token_env_var = "${MCP_CLIENT_KEY_ENV}"`,
      ].join('\n');
    case 'opencode':
      // https://opencode.ai/docs/mcp-servers/: servers sit under `mcp.servers`; `oauth: false` for a header credential.
      return [
        text('keyEnv', { env: MCP_CLIENT_KEY_ENV }),
        exportKey,
        '',
        text('opencodeFile'),
        json({
          $schema: 'https://opencode.ai/config.json',
          mcp: {
            servers: {
              [name]: {
                type: 'remote',
                url,
                oauth: false,
                headers: {
                  Authorization: `Bearer {env:${MCP_CLIENT_KEY_ENV}}`,
                },
              },
            },
          },
        }),
      ].join('\n');
    case 'prompt':
      // The person fills the key in themselves: the prompt never has the agent ask for it.
      return text('prompt', { name, url, key: KEY_PLACEHOLDER });
  }
}
