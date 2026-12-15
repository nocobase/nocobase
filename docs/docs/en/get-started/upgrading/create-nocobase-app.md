# Upgrading a create-nocobase-app Installation

:::warning Preparation before upgrading

- Be sure to back up the database first
- Stop the running NocoBase instance
- If email password recovery is enabled, check the sub-application’s registered domain or set [APP_PUBLIC_ORIGIN](../installation/env.md#app_public_origin) for the main application and sub-applications without a domain.

:::

## 1. Stop the running NocoBase instance

If NocoBase is running in the foreground, press `Ctrl + C` to stop it. If PM2 manages your production instance, run the `pm2-stop` command.

```bash
yarn nocobase pm2-stop
```

## 2. Execute the upgrade command

Run `yarn nocobase upgrade` from the project directory.

```bash
# Switch to the corresponding directory
cd my-nocobase-app
# Execute the upgrade command
yarn nocobase upgrade
# Start
yarn dev
```

### Upgrading to a specific version

Open `package.json` in the project root and set both `@nocobase/cli` and `@nocobase/devtools` to the version you want to upgrade to. NocoBase does not support downgrades.

```diff
{
  "dependencies": {
-   "@nocobase/cli": "1.5.11"
+   "@nocobase/cli": "1.6.0-beta.8"
  },
  "devDependencies": {
-   "@nocobase/devtools": "1.5.11"
+   "@nocobase/devtools": "1.6.0-beta.8"
  }
}
```

Install the updated dependencies, then run the upgrade command.

```bash
yarn install
yarn nocobase upgrade --skip-code-update
```