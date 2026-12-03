/** The `agents` section the Agent page offers to start from when nothing is configured (`docs/agents-config.md`). */
export const CONFIG_EXAMPLE: string = `agents:
  modelServices:
    services:
      deepseek:
        provider: deepseek
        apiKeyEnv: DEEPSEEK_API_KEY
  agents:
    daily:
      chat: { service: deepseek, model: deepseek-chat }
      name: { en-US: Daily assistant, zh-CN: 日常助手 }
      description: Answers everyday questions and looks up data
    reviewer:
      coding: { tool: codex, model: gpt-5.5 }
      description: Code review and CI failure analysis
  defaultAgent: daily
`;
