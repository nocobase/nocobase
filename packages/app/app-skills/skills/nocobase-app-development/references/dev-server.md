# The development server

Read this when you report or open the application's address, when `pnpm dev` restarts, refuses to start or watches too much, or when you develop the client against another running application.

## Application access URLs

When reporting or opening this application's address, use the `Local:` URL printed by `pnpm dev`, including the application base path. In normal full-stack development, the Hono server proxies Vite: the user-facing entry uses the server port (`APP_SERVER_PORT`, default 13000), while Vite's port (normally 5173) serves the frontend development process. A response from Vite alone does not verify the application entry.

For an existing run without available startup output, identify its process and working directory, confirm the actual server listening port and configured base path, and check that URL before sharing it. Occupied ports advance automatically, so do not assume defaults. Report when the run belongs to another checkout. Use a host reachable by the user; `localhost` refers to the machine where the browser runs.

With `PROXY_TARGET_URL`, the local Hono server is skipped and Vite becomes the local application entry. Use the printed `Local:` URL in this mode too; `APP_SERVER_PORT` selects its local port (default 5173). See [remote backend development](#remote-backend-development) below.

## Local network access

`pnpm dev` binds the application entry and Vite to `127.0.0.1` by default so the development endpoints and source files are accessible only from the development machine. To share the full-stack development app on a trusted LAN, opt in explicitly:

```bash
APP_VITE_DEV_HOST=0.0.0.0 APP_SERVER_HOST=0.0.0.0 pnpm dev
```

Startup warns that both listeners are exposed on external network interfaces. Replace `127.0.0.1` in the printed `Local:` URL with the development machine's LAN IP and keep its port and base path. The browser also needs access to the Vite port for HMR. For sign-in, set `APP_PUBLIC_ORIGIN` or `app.publicOrigin` to the protocol, LAN host and application port the browser uses, without the base path.

When developing with `PROXY_TARGET_URL`, set only `APP_VITE_DEV_HOST=0.0.0.0` to expose the local Vite entry. `APP_SERVER_HOST` controls the local application listener in full-stack development.

## Isolated UI verification

Use [`pnpm nocobase screenshot`](screenshots.md) to start a disposable app for UI verification. It selects its own loopback ports and Vite cache. Keep it running with `--serve` for repeated captures and use Ctrl+C to stop it. Keep default development ports available to the processes that already own them.

## Stopping a development server

Use Ctrl+C in the terminal that started a foreground server. For a background server, signal the exact PID you recorded when you started it. If you have only the task's dedicated listening port, find its listener PID and check that the process's working directory belongs to this task before sending `SIGTERM` to that PID. If you cannot verify ownership, leave the process running.

The machine may also host the Runner and other tasks' development servers. Never use `pkill -f`, `pgrep | kill`, `killall`, or any other name, pattern, or path match to terminate processes. The Runner automatically cleans up leftover child processes when its run ends.

## What restarts the development run

Changes to `.env` and `.env.local` (including creation, atomic replacement, and deletion) restart the full development run after its previous processes exit. The new run reloads environment files, ports, proxy settings, and startup hooks; explicit shell variables still take precedence. Use the newly printed URL if the port or base path changes. This also applies in proxy mode. `config.yml` changes restart only the local server. `NOCOBASE_STRICT_STARTUP=true` disables both automatic restarts.

In normal watch mode the public entry port stays open while the application backend restarts on a private loopback port. New connections wait up to 30 seconds for that backend, so shared-package edits can update client modules even during a server restart. Requests already sent to the old backend are never replayed; a pending API call or realtime connection can still be interrupted. Keep using the printed `Local:` URL rather than the private backend port. Strict startup and remote-backend mode do not use this connection proxy.

If the backend exits unexpectedly before it first starts listening, `pnpm dev` stops the proxy and Vite and exits with an error. After the first successful listen, a broken edit leaves the watcher running and pauses forwarding. Fix and save the source file to resume at the same `Local:` URL.

A backend port conflict (`EADDRINUSE`) stops `pnpm dev` even during a reload. Check which process owns the reported address and port. Leave unrelated processes running and restart `pnpm dev` to select a free port. Wait for its new `Local:` URL before sending requests.

Changes to `package.json`, the lockfile, and the package manager's install state restart the local server once they have been quiet for a few seconds. An install writes several of them over as long as fetching and linking take, so restarting on the first write would bring the server back against a half-installed `node_modules` — and the next write would arrive while it was still shutting down, which is where the watcher escalates to SIGKILL. Waiting for quiet turns one install into one restart.

## One development server per application

One development server runs per application root; a second is refused with the first one's process id. Nothing else catches it, because the port check advances to the next free port and the duplicate then fails on the migration lock the first server holds, long before it binds anything. `NOCOBASE_DEV_ALLOW_MULTIPLE=true` starts one anyway. A run that only proxies a remote backend does not take the lock, and a lock left behind by a killed run is taken over rather than reported.

`pnpm dev` also shortens the shutdown budget, through `APP_SHUTDOWN_TIMEOUT_MS`, to less than the five seconds the file watcher waits before force-killing the server. The deployment defaults — a 30 second HTTP drain behind a load balancer — would never be reached here, and a force-killed server never releases its migration lock. Set the variable explicitly to override it in either direction.

Tests that start auxiliary Vite servers must use an isolated temporary `cacheDir`, including when their fixture links the application's `node_modules`. Never delete or rewrite a running development server's dependency cache. See [testing and verification](testing.md) for cache ownership and recovery.

## File watching

`pnpm dev` checks native file watching before starting its children. If watcher resources are exhausted or native events are unavailable, it uses polling for client and server hot updates and disables annotations in older applications that still integrate them, with a warning. The current Default template does not integrate annotations. An explicit `CHOKIDAR_USEPOLLING=true` selects the same mode. Configuration files use stat polling so atomic saves and newly created files restart the server without native directory watchers.

Vite must exclude the application's entire `dist/` tree from development file watching. Its default exclusion covers only `dist/client`; watching the compiled server and vendored packages can cause `EMFILE` after a build. Keep the exclusion scoped to this application so linked workspace dependencies, including their `dist/` files, still receive hot updates.

## Remote backend development

Treat `/main` in examples as a default, never as a fixed route. Local `APP_BASE_PATH` resolves from the command-line environment, then `.env.local`, then `.env`, with `/main` as the fallback. Determine the remote application's actual public mount path separately and include it in `PROXY_TARGET_URL`; local and remote paths may differ. For example, `APP_BASE_PATH=/local PROXY_TARGET_URL=http://127.0.0.1:13000/crm pnpm dev` forwards local `/local/api` and `/local/ws` to remote `/crm/api` and `/crm/ws`.

For local client debugging against another running application, use `PROXY_TARGET_URL=<remote-application-base-url> pnpm dev` (for example, `https://backend.example.com/main`, without `/api`). This starts Vite, proxies API and WebSocket paths, and skips the local server and its watchers. Existing `beforeDev` hooks still run. Open the printed Local URL. Client edits reload locally; backend edits require running or deploying the target separately. Requests, including writes, use the target's data and permissions. See the application's README.MD for authentication and path mapping requirements. Unset the variable to develop both sides locally.

The proxy maps same-origin browser HTTP and WebSocket Origin headers to the target origin, with matching Referer paths mapped to the target app base. It preserves foreign origins and does not add missing Origin headers. Keep backend origin checks enabled. Test browser handshakes with an explicit Origin; an Origin-less Node WebSocket test does not verify browser compatibility. Production does not use this Vite adaptation: configure `APP_PUBLIC_ORIGIN` and preserve public Host/protocol information through the reverse proxy.

Use `APP_SERVER_PORT` for the local entry port in both development modes. With `PROXY_TARGET_URL` it selects Vite's preferred port, defaulting to 5173; without it, it selects the public application port, defaulting to 13000, and Vite still starts from 5173. If occupied, the port advances automatically. Open the printed Local URL and keep the remote service address in `PROXY_TARGET_URL`; this variable does not change it.

## Development logging

`pnpm dev` owns the ready banner and public URL; `APP_SERVER_START_LOG=false` suppresses the underlying listener announcement through the `env` of `server/config/server.ts`. Keep that mapping when editing deployment environment settings. Request starts, request headers and config diagnostics use DEBUG; the normal INFO output contains completion summaries. See the Logging section of [the Skill](../SKILL.md#logging) for hosted logging and upgrade limits.
