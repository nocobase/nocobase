/** What an MCP client needs to reach this application's MCP Server, per client, with the API key left out. */
/** The server name every snippet registers, so a client's tools read as `nocobase-app`. */
export const MCP_CLIENT_SERVER_NAME = 'nocobase-app';

const KEY_PLACEHOLDER = '<YOUR_API_KEY>';

export type ClientTab = 'claudeCode' | 'cursor' | 'claudeDesktop' | 'generic';
export const MCP_CLIENT_TABS: readonly ClientTab[] = [
  'claudeCode',
  'cursor',
  'claudeDesktop',
  'generic',
];

/** The configuration an MCP client needs for `url`, with the API key left as a placeholder. */
export function mcpClientSnippet(
  tab: ClientTab,
  url: string,
  comment: (key: string) => string,
): string {
  const server = (typed: boolean) =>
    JSON.stringify(
      {
        mcpServers: {
          [MCP_CLIENT_SERVER_NAME]: {
            ...(typed ? { type: 'http' } : {}),
            url,
            headers: { Authorization: `Bearer ${KEY_PLACEHOLDER}` },
          },
        },
      },
      null,
      2,
    );
  switch (tab) {
    case 'claudeCode':
      return [
        comment('claudeCodeCli'),
        `claude mcp add --transport http ${MCP_CLIENT_SERVER_NAME} \\`,
        `  ${url} \\`,
        `  --header "Authorization: Bearer ${KEY_PLACEHOLDER}"`,
        '',
        comment('claudeCodeFile'),
        server(true),
      ].join('\n');
    case 'cursor':
      return `${comment('cursor')}\n${server(false)}`;
    case 'claudeDesktop':
      return `${comment('claudeDesktop')}\n${server(true)}`;
    case 'generic':
      return [
        'Endpoint (Streamable HTTP, stateless):',
        `  POST ${url}`,
        '',
        comment('genericHeaders'),
        `  Authorization: Bearer ${KEY_PLACEHOLDER}`,
        `  X-API-Key: ${KEY_PLACEHOLDER}`,
        '',
        comment('genericClients'),
      ].join('\n');
  }
}
