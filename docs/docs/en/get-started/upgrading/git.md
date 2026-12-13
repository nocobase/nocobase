# Upgrading a Git Source Installation

:::warning Preparation Before Upgrading

- Be sure to back up your database first
- Stop the running NocoBase instance (`Ctrl + C`)
- If email password recovery is enabled, check the sub-application’s registered domain or set [APP_PUBLIC_ORIGIN](../installation/env.md#app_public_origin) for the main application and sub-applications without a domain.

:::

## 1. Switch to the NocoBase project directory

```bash
cd my-nocobase-app
```

## 2. Pull the latest code

```bash
git pull
```

## 3. Delete cache and old dependencies (optional)

If the upgrade fails, try clearing the cache and removing the old dependencies. The next step reinstalls them.

```bash
# Clear nocobase cache
yarn nocobase clean
# Delete dependencies
yarn rimraf -rf node_modules # equivalent to rm -rf node_modules
```

## 4. Update dependencies

Installing dependencies can take more than ten minutes, depending on your network and system configuration.

```bash
yarn install
```

## 5. Run the upgrade command

```bash
yarn nocobase upgrade
```

## 6. Start NocoBase

```bash
yarn dev
```

:::tip Production Environment Tip

Avoid deploying directly from source in production. See [Production Deployment](../deployment/production.md) for the recommended setup.

:::

## 7. Upgrading third-party plugins

Refer to [Install and Upgrade Plugins](../install-upgrade-plugins.mdx)