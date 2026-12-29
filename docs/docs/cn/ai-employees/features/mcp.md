---
pkg: "@nocobase/plugin-ai"
title: "AI 员工接入 MCP"
description: "为 AI 员工接入 MCP 服务，测试 MCP 服务可用性，并管理 MCP 工具调用权限。"
keywords: "AI 员工技能,MCP,Model Context Protocol,tools"
---

# MCP 接入

AI 员工可以接入遵循 Model Context Protocol (MCP) 协议的 MCP 服务，接入 MCP 服务后 AI 员工就可以使用 MCP 服务提供的工具完成任务。


## MCP 配置

进入 MCP 配置模块，在这里可以添加新的 MCP 服务，维护已接入的 MCP 服务。

![20260323095943](https://static-docs.nocobase.com/20260323095943.png)

## 添加远程 MCP 服务

在「MCP 配置」中点击「添加」，填写唯一的名称、显示用的标题和可选的描述。选择 HTTP（Streamable）或 SSE，填写服务 URL，按需添加请求头。在页面或 API 中配置远程服务时，`transport` 只能填固定值 `http` 或 `sse`。

只有 URL 和请求头的值支持变量。你可以使用环境变量。勾选「依赖当前用户信息」后，还可以使用当前用户和 NocoBase 请求中的变量。请求头名称和传输方式不能使用变量。

![20260323103906](https://static-docs.nocobase.com/20260323103906.png)

### 可用性测试

点击「可用性测试」检查连接。启用「依赖当前用户信息」时，测试使用你的用户信息和当前请求。

![20260323105608](https://static-docs.nocobase.com/20260323105608.png)

## 部署和迁移 Stdio 服务

:::warning 注意

升级后，标记为「需要迁移」的历史 Stdio 服务会自动停用。迁移前只能「查看配置」和「查看工具」。查看工具时不会连接服务，只显示已保存权限设置的工具，列表可能为空或不完整。你无法测试连接、启用、编辑或删除服务，也无法修改工具权限。AI 员工无法调用这些工具。

:::

请部署管理员审核命令、参数和环境变量，将服务配置写入 `storage/ai/mcp/servers.json`。如果设置了 `STORAGE_PATH`，文件位置是 `$STORAGE_PATH/ai/mcp/servers.json`。文件内容是一个 JSON 数组。比如，服务安装在 `/opt/mcp/catalog`，请先在 NocoBase 中将环境变量 `CATALOG_PATH` 设为这个路径。

```json
[
  {
    "name": "catalog",
    "transport": "stdio",
    "command": "{{ $env.CATALOG_PATH }}"
  }
]
```

每个服务的 `name` 必须唯一。迁移时沿用原来的 `name`。`command` 必填，`args` 和 `env` 可选。文件中不要填写 `enabled` 或 `fromFile`。

NocoBase 在测试或建立连接时，仅在 `command`、`args` 的每一项和 `env` 的值中展开 `$env` 变量。`env` 的键名和 `transport` 保持原值。Stdio 不支持当前用户和请求变量。如果引用的变量不存在且未指定默认值，该服务将无法连接。

保存文件后重启 NocoBase。刷新页面或重建连接不会重新读取文件。回到「MCP 配置」，确认「需要迁移」标记已消失。迁移后的服务仍处于停用状态，请手动启用，再查看完整的工具列表。原本由文件管理的服务保留原来的启用状态。

文件管理的服务可以在页面中测试、启用或停用。修改连接配置需要更新文件并重启。移除文件中的条目不会删除已保存的服务，停止使用时请先在页面中停用。

## 查看 MCP 服务

点击 MCP 服务列表上的`查看`按钮可以查看 MCP 服务提供的工具列表。

在 MCP 服务的工具列表里还可以设置 AI 员工使用该工具的权限配置，工具权限设置为 `Ask` 时，调用前会询问是否允许调用；设置为 `Allow` 时，在需要时会直接调用工具。

![20260323111106](https://static-docs.nocobase.com/20260323111106.png)

## 使用 MCP 服务

在 MCP 配置模块中启用需要使用的 MCP 服务后，和 AI 员工对话时，AI 员工会自动使用 MCP 服务提供的工具完成任务。

![20260323110535](https://static-docs.nocobase.com/20260323110535.png)
