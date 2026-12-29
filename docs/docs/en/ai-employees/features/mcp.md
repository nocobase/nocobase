---
pkg: "@nocobase/plugin-ai"
title: "Connect AI Employees to MCP"
description: "Connect MCP services to AI Employees, test MCP service availability, and manage MCP tool call permissions."
keywords: "AI Employee skills,MCP,Model Context Protocol,tools"
---

# MCP Integration

AI Employees can connect to MCP services that follow the Model Context Protocol (MCP). Once connected, AI Employees can use the tools provided by those MCP services to complete tasks.

## MCP Configuration

Open the MCP settings module. Here, you can add new MCP services and manage the ones that are already connected.

![20260323095943](https://static-docs.nocobase.com/20260323095943.png)

## Add a remote MCP service

In **MCP settings**, click **Add new**. Enter a unique name, a display title and an optional description. Choose HTTP (Streamable) or SSE, enter the service URL and add any required headers. The settings page and API accept only the literal values `http` and `sse` for `transport`.

Only the URL and header values support variables. You can use environment variables in both. Select **Depends on current user** to also use current user and NocoBase request variables. Keep header names and the transport fixed.

![20260323103906](https://static-docs.nocobase.com/20260323103906.png)

### Availability Test

Click **Test flight** to check the connection. If **Depends on current user** is selected, the test uses your account and the current request.

![20260323105608](https://static-docs.nocobase.com/20260323105608.png)

## Deploy and migrate Stdio services

:::warning Migration required

Upgrading disables legacy Stdio services marked **Migration required**. Only **View configuration** and **View tools** are available. Viewing tools does not connect to the service. It shows only tools with saved permissions, so the list may be empty or incomplete. You cannot test, enable, edit or delete the service or change tool permissions. AI Employees cannot call its tools.

:::

Ask a deployment administrator to review the command, arguments and environment variables and add the service to `storage/ai/mcp/servers.json`. If you set `STORAGE_PATH`, use `$STORAGE_PATH/ai/mcp/servers.json`. The file contains a JSON array. Set the NocoBase environment variable `CATALOG_PATH` to the executable path, such as `/opt/mcp/catalog`.

```json
[
  {
    "name": "catalog",
    "transport": "stdio",
    "command": "{{ $env.CATALOG_PATH }}"
  }
]
```

Give each service a unique `name`. Keep the original `name` when migrating. Supply `command` and, optionally, `args` and `env`. Omit `enabled` and `fromFile`.

When testing or opening a connection, NocoBase expands `$env` variables only in `command`, individual `args` entries and `env` values. It leaves `env` keys and `transport` unchanged. Stdio does not support current user or request variables. If a variable is missing and has no default, the service cannot connect.

Save the file and restart NocoBase. Refreshing the page or rebuilding connections does not reload the file. Check that **Migration required** disappears in **MCP settings**. The migrated service stays disabled. Enable it manually to see the full tool list. Services already managed by the file keep their previous enabled state.

You can test, enable and disable file-managed services in the UI. To change their connection settings, edit the file and restart. Removing an entry from the file leaves the saved service in place. Disable it in the UI first if you want it to stop running.

## View MCP Services

Click the `View` button in the MCP service list to see the list of tools provided by that MCP service.

In the tool list, you can also configure permissions for how AI Employees use each tool. If a tool is set to `Ask`, the system will ask for confirmation before calling it. If it is set to `Allow`, the tool will be called directly when needed.

![20260323111106](https://static-docs.nocobase.com/20260323111106.png)

## Use MCP Services

After enabling the MCP services you want to use in the MCP configuration module, AI Employees will automatically use the tools provided by those services during conversations to complete tasks.

![20260323110535](https://static-docs.nocobase.com/20260323110535.png)
