/**
 * The Docker backend under a real managed App Host, against a fake Engine whose running containers really listen:
 * deployments pull the release image by digest, start the container and switch only once it is healthy and reachable,
 * the Host forwards requests (streaming, cookies, upgrades) to it, the idle stop, dormancy and removal act on
 * containers, a restarted Host adopts what still runs, and logs come from the container.
 */
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import {
  FileOperationLog,
  createAppHost,
  type AppHost,
  type HostScope,
} from '@nocobase/app-host';
import { createLogger, type Logger } from '@nocobase/logging';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createDockerBackend } from '../src/backend.js';
import type { DockerSettings } from '../src/config.js';
import { LABEL } from '../src/naming.js';
import { FakeDocker, type FakeContainer } from './fake-docker.js';
import { specFor, testRelease } from './release.js';

const v1 = testRelease('1.0.0');
const v2 = testRelease('2.0.0');
const broken = testRelease('3.0.0-broken');

let docker: FakeDocker;
const hosts: AppHost[] = [];
const dirs: string[] = [];

beforeEach(() => {
  docker = new FakeDocker();
  docker.health = (version) =>
    version?.includes('broken') ? 'unhealthy' : 'healthy';
});

afterEach(async () => {
  await Promise.all(hosts.splice(0).map((host) => host.close('test')));
  await docker.close();
  await Promise.all(
    dirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })),
  );
});

function scope(
  config: Record<string, unknown> = {},
  secret: Record<string, unknown> = {},
): HostScope {
  return { id: 'staging', backend: 'docker', backendConfig: config, secret };
}

async function startHost(
  options: {
    readonly settings?: Partial<DockerSettings>;
    readonly logger?: Logger;
    readonly dir?: string;
    readonly start?: boolean;
  } = {},
): Promise<{ host: AppHost; url: string; dir: string }> {
  const dir =
    options.dir ?? (await mkdtemp(path.join(os.tmpdir(), 'docker-host-')));
  if (!options.dir) dirs.push(dir);
  const host = createAppHost({
    mode: 'managed',
    port: 0,
    appRevisionsDir: path.join(dir, 'revisions'),
    appVolumesDir: path.join(dir, 'volumes'),
    artifact: {
      driver: 'fs',
      location: path.join(dir, 'artifacts'),
      visibility: 'private',
    },
    evictionIntervalMs: 0,
    operations: new FileOperationLog(path.join(dir, 'control')),
    backends: [
      createDockerBackend({
        logger: options.logger,
        createApi: () => docker,
        endpoint: 'unix:///test/docker.sock',
        settings: { namePrefix: 't-', ...options.settings },
        sleep: () => new Promise((resolve) => setTimeout(resolve, 1)),
        pollIntervalMs: 0,
        reachTimeoutMs: 200,
        hostname: 'not-a-container',
      }),
    ],
  });
  hosts.push(host);
  await host.start();
  const { port } = host.server.address() as AddressInfo;
  return { host, url: `http://127.0.0.1:${port}`, dir };
}

function appContainers(appId: string): FakeContainer[] {
  return [...docker.containers.values()].filter(
    (container) =>
      container.body.Labels?.[LABEL.app] === appId &&
      container.body.Labels[LABEL.role] === 'app',
  );
}

async function json(
  url: string,
  init?: RequestInit,
): Promise<{
  version: string;
  container: string;
  path: string;
  method: string;
  body: string;
  forwardedFor: string | null;
}> {
  const response = await fetch(url, init);
  expect(response.status).toBe(200);
  return (await response.json()) as never;
}

describe('the Docker backend', () => {
  it('describes itself and refuses settings it cannot use', async () => {
    const { host } = await startHost();
    const [backend] = (await host.management.describeHost()).backends;
    expect(backend).toMatchObject({
      name: 'docker',
      kind: 'external-service',
      capabilities: { onDemand: true, rollout: 'start-first', images: true },
    });
    expect(await host.management.checkScope(scope())).toMatchObject({
      ok: true,
      details: {
        endpoint: 'unix:///test/docker.sock',
        platform: 'linux/arm64',
        reach: 'published (127.0.0.1)',
      },
    });
    for (const [config, message] of [
      [{ bogus: true }, /Unknown setting bogus/],
      [{ endpoint: '/var/run/docker.sock' }, /Unknown setting endpoint/],
    ] as const)
      expect(
        await host.management.checkScope(scope(config as never)),
      ).toMatchObject({ ok: false, message: expect.stringMatching(message) });
  });

  it('pulls the release image by digest, starts the container and forwards requests to it', async () => {
    const { host, url } = await startHost();
    const logs: Record<string, unknown>[] = [];
    const spec = specFor('shop', v1, {
      scope: scope(
        {},
        {
          registryAuth: {
            serveraddress: 'registry.test',
            username: 'puller',
            password: 'pull-pass',
          },
        },
      ),
      images: [
        {
          ref: 'registry.test/team/shop',
          digest: `sha256:${'f'.repeat(64)}`,
          platform: 'linux/amd64',
        },
        {
          ref: 'registry.test/team/shop',
          digest: v1.digest,
          platform: 'linux/arm64',
        },
      ],
    });
    const status = await host.management.applyDeployment(spec, (entry) =>
      logs.push(entry as never),
    );
    expect(status.deployments).toMatchObject([
      {
        appId: 'shop',
        observedState: 'running',
        operationId: spec.operationId,
        version: '1.0.0',
      },
    ]);
    // The fake Engine is linux/arm64: its image, pulled by digest with the registry's credentials.
    expect(docker.pullAuth).toEqual([
      {
        reference: `registry.test/team/shop@${v1.digest}`,
        serveraddress: 'registry.test',
        username: 'puller',
        password: 'pull-pass',
      },
    ]);
    expect(logs.find((entry) => entry.artifact)).toMatchObject({
      artifact: {
        kind: 'image',
        ref: 'registry.test/team/shop',
        digest: v1.digest,
        platform: 'linux/arm64',
      },
    });

    const [container] = appContainers('shop');
    expect(container!.body.Image).toBe(
      `t-shop:d-${v1.digest.replace('sha256:', '').slice(0, 12)}`,
    );
    const env = container!.body.Env!;
    expect(env).toEqual(
      expect.arrayContaining([
        'APP_BASE_PATH=/shop',
        'APP_SERVER_PORT=13000',
        'APP_CONFIG_FILE=/app/config.yml',
      ]),
    );
    expect(container!.body.HostConfig).toMatchObject({
      Mounts: [
        { Type: 'volume', Source: 't-shop-storage', Target: '/app/storage' },
      ],
      NetworkMode: 't-apps',
      CapDrop: ['ALL'],
      SecurityOpt: ['no-new-privileges'],
      PortBindings: { '13000/tcp': [{ HostIp: '127.0.0.1', HostPort: '' }] },
    });
    expect(JSON.stringify(container!.body)).not.toContain('docker.sock');
    expect(container!.files.get('/app')!.toString()).toContain(
      'greeting: hello 1.0.0',
    );
    // No credentials in the definition the registry keeps.
    expect(JSON.stringify(host.registry.definition('shop'))).not.toContain(
      'pull-pass',
    );

    // The Host forwards requests as they arrived: path, method, body, cookies, the client's address.
    const answer = await json(`${url}/shop/orders?x=1`, {
      method: 'POST',
      body: 'hello',
    });
    expect(answer).toMatchObject({
      version: '1.0.0',
      path: '/shop/orders?x=1',
      method: 'POST',
      body: 'hello',
      forwardedFor: '127.0.0.1',
    });
    const page = await fetch(`${url}/shop/`);
    expect(page.headers.getSetCookie()).toEqual(['a=1; Path=/', 'b=2; Path=/']);
    // Streams pass through as they come.
    const stream = await fetch(`${url}/shop/stream`);
    expect(await stream.text()).toBe('data: one\n\ndata: two\n\n');
    // Upgrades are joined end to end.
    const echoed = await new Promise<string>((resolve, reject) => {
      const request = http.request(`${url}/shop/ws`, {
        headers: {
          connection: 'Upgrade',
          upgrade: 'websocket',
          'sec-websocket-version': '13',
          'sec-websocket-key': 'dGhlIHNhbXBsZSBub25jZQ==',
        },
      });
      request.on('upgrade', (_res, socket) => {
        socket.once('data', (chunk: Buffer) => {
          resolve(chunk.toString('utf8'));
          socket.destroy();
        });
        socket.write('ping');
      });
      request.on('error', reject);
      request.end();
    });
    expect(echoed).toBe('ping');
  });

  it("gives the container the App's variables, after which its own come", async () => {
    const { host } = await startHost();
    const spec = {
      ...specFor('vars', v1, {
        scope: scope(),
        images: [
          {
            ref: 'registry.test/team/vars',
            digest: v1.digest,
            platform: 'linux/arm64',
          },
        ],
      }),
      env: {
        DB_PASSWORD: 's3cret',
        APP_SERVER_PORT: '1',
        NODE_ENV: 'development',
      },
    };
    const logs: unknown[] = [];
    await host.management.applyDeployment(spec, (entry) => logs.push(entry));
    const env = appContainers('vars')[0]!.body.Env!;
    expect(env).toContain('DB_PASSWORD=s3cret');
    expect(env).toContain('APP_SERVER_PORT=13000');
    expect(env).toContain('NODE_ENV=production');
    expect(env).not.toContain('APP_SERVER_PORT=1');
    expect(JSON.stringify(logs)).not.toContain('s3cret');
  });

  it.each(['HTTP', 'WebSocket'])(
    'logs failed %s connections without exposing the container endpoint',
    async (transport) => {
      const logs: string[] = [];
      const logger = createLogger(
        {},
        {
          write(line: string) {
            logs.push(line);
          },
        },
      );
      const { host, url } = await startHost({ logger });
      await host.management.applyDeployment(
        specFor('shop', v1, { scope: scope() }),
      );
      const [container] = appContainers('shop');
      const port = container.port;
      await docker.stopContainer(container.id);
      const upgrade = transport === 'WebSocket';
      const response = await new Promise<http.IncomingMessage>(
        (resolve, reject) => {
          http
            .get(
              url + '/shop/ws',
              {
                headers: upgrade
                  ? { connection: 'Upgrade', upgrade: 'websocket' }
                  : {},
              },
              resolve,
            )
            .on('error', reject);
        },
      );
      expect(response.statusCode).toBe(502);
      let text = '';
      for await (const chunk of response) text += String(chunk);
      if (upgrade) expect(text).toBe('');
      else
        expect(JSON.parse(text)).toEqual({
          error: "The App's container did not answer.",
          code: 'APP_UNREACHABLE',
        });
      expect(logs.join('')).toContain(`ECONNREFUSED 127.0.0.1:${port}`);
    },
  );

  it('switches start-first without a failed request, and keeps the running version when the new one is unhealthy', async () => {
    const { host, url } = await startHost();
    await host.management.applyDeployment(
      specFor('shop', v1, { scope: scope() }),
    );
    const [old] = appContainers('shop');

    // Requests keep flowing while the next release deploys.
    let running = true;
    const failures: string[] = [];
    const versions = new Set<string>();
    const traffic = (async () => {
      while (running) {
        try {
          const response = await fetch(`${url}/shop/`);
          if (response.status !== 200) failures.push(String(response.status));
          else
            versions.add(
              ((await response.json()) as { version: string }).version,
            );
        } catch (error) {
          failures.push(String(error));
        }
      }
    })();
    const second = specFor('shop', v2, { scope: scope() });
    const status = await host.management.applyDeployment(second);
    await new Promise((resolve) => setTimeout(resolve, 50));
    running = false;
    await traffic;
    expect(failures).toEqual([]);
    expect(versions).toEqual(new Set(['1.0.0', '2.0.0']));
    expect(status.deployments[0]).toMatchObject({
      observedState: 'running',
      version: '2.0.0',
    });
    // The new container started before the old one stopped, and the old one is gone.
    const order = docker.calls.filter((call) =>
      /^(start|stop|remove) t-shop/.test(call),
    );
    const [current] = appContainers('shop');
    expect(order.indexOf(`start ${current!.name}`)).toBeLessThan(
      order.indexOf(`stop ${old!.name}`),
    );
    expect(appContainers('shop')).toHaveLength(1);

    // A release that never becomes healthy never takes traffic; the running one stays.
    const failed = await host.management.applyDeployment(
      specFor('shop', broken, { scope: scope() }),
    );
    expect(failed.deployments[0]).toMatchObject({ observedState: 'failed' });
    expect(failed.deployments[0]!.error).toContain('health check');
    expect(appContainers('shop')).toHaveLength(1);
    expect((await json(`${url}/shop/`)).version).toBe('2.0.0');
    expect(
      (await host.management.getStatus({ scope: 'staging' })).deployments[0],
    ).toMatchObject({ app: { state: 'active' } });
  });

  it('rolls back with the image it kept, and pulls one that was pruned again', async () => {
    const { host, url } = await startHost({
      settings: { image: { platform: null, keep: 1 } },
    });
    const settings = scope();
    await host.management.applyDeployment(
      specFor('shop', v1, { scope: settings }),
    );
    await host.management.applyDeployment(
      specFor('shop', v2, { scope: settings }),
    );
    // keep: 1 removed the 1.0.0 image once 2.0.0 ran.
    const tag = (digest: string) =>
      `t-shop:d-${digest.replace('sha256:', '').slice(0, 12)}`;
    expect(docker.images.has(tag(v1.digest))).toBe(false);
    await host.management.applyDeployment(
      specFor('shop', v1, { scope: settings }),
    );
    expect((await json(`${url}/shop/`)).version).toBe('1.0.0');
    expect(
      docker.pulled.filter((reference) => reference.endsWith(v1.digest)),
    ).toHaveLength(2);
  });

  it.each(['sqlite', 'postgres'])(
    'reports a missing platform image before starting a %s release',
    async (dialect) => {
      const { host } = await startHost();
      const refused = await host.management.applyDeployment(
        specFor('shop', v2, {
          scope: scope(),
          config: `database: { connections: { main: { dialect: ${dialect} } } }`,
          images: [
            {
              ref: 'registry.test/team/shop',
              digest: v2.digest,
              platform: 'linux/amd64',
            },
          ],
        }),
      );
      expect(refused.deployments[0]).toMatchObject({
        observedState: 'failed',
        error: expect.stringMatching(/no image for linux\/arm64/),
      });
      expect(appContainers('shop')).toHaveLength(0);
    },
  );

  it('keeps the registry pull error when preparing a PostgreSQL image', async () => {
    const { host } = await startHost();
    vi.spyOn(docker, 'pullImage').mockRejectedValueOnce(
      Object.assign(new Error('Registry access denied'), { code: 'EACCES' }),
    );
    const status = await host.management.applyDeployment({
      ...specFor('shop', v1, { scope: scope() }),
      env: { DB_DIALECT: 'postgres' },
    });
    expect(status.deployments[0]).toMatchObject({
      observedState: 'failed',
      errorCode: 'EACCES',
      error: 'Registry access denied',
    });
    expect(docker.containers.size).toBe(0);
  });

  it('checks a dormant PostgreSQL start before replacing configuration or creating the app container', async () => {
    const { host } = await startHost();
    const spec = specFor('shop', v1, {
      scope: scope(),
      idleStopMs: 1,
      dormantAfterMs: 1_000,
    });
    await host.management.applyDeployment(spec);
    await host.registry.sweep(Date.now() + 2_000);
    expect(host.registry.isDormant('shop')).toBe(true);
    const original = host.registry.definition('shop')!;
    const commands: FakeContainer[] = [];
    docker.onStart = (container) => commands.push(container);
    await expect(
      host.management.startDeployment({
        ...spec,
        operationId: 'rejected',
        config: {
          ...spec.config!,
          content: 'database: { connections: { main: { dialect: postgres } } }',
        },
      }),
    ).rejects.toMatchObject({ code: 'POSTGRES_SCHEMA_BACKUP_REQUIRED' });
    expect(commands.map((item) => item.body.Cmd?.slice(2))).toEqual([
      ['backup', 'capabilities', '--json'],
    ]);
    expect(host.registry.isDormant('shop')).toBe(true);
    expect(appContainers('shop')).toHaveLength(0);
    expect(await readFile(original.configPath!, 'utf8')).toBe(
      spec.config!.content,
    );
    expect((await host.management.getStatus()).deployments[0]).toMatchObject({
      operationId: spec.operationId,
      errorCode: 'POSTGRES_SCHEMA_BACKUP_REQUIRED',
    });
  });

  it('stops an idle App and starts it on the next request, makes it dormant and creates it again', async () => {
    const { host, url } = await startHost();
    await host.management.applyDeployment(
      specFor('shop', v1, {
        scope: scope(),
        idleStopMs: 1,
        dormantAfterMs: 60_000,
      }),
    );
    const [container] = appContainers('shop');
    await host.registry.sweep(Date.now() + 1000);
    expect(container!.status).toBe('exited');
    expect(
      (await host.management.getStatus({ scope: 'staging' })).deployments[0],
    ).toMatchObject({ observedState: 'stopped' });
    // The next request starts the same container again.
    expect((await json(`${url}/shop/`)).container).toBe(container!.name);
    expect(appContainers('shop')).toHaveLength(1);

    // Dormancy removes the container and keeps its volume; the next request creates it from the kept image.
    await host.registry.sweep(Date.now() + 120_000);
    expect(appContainers('shop')).toHaveLength(0);
    expect(docker.volumes.has('t-shop-storage')).toBe(true);
    expect(host.registry.isDormant('shop')).toBe(true);
    expect((await json(`${url}/shop/`)).version).toBe('1.0.0');
    expect(appContainers('shop')).toHaveLength(1);
    // The kept image, not another pull.
    expect(docker.pulled).toHaveLength(1);
  });

  it('leaves containers running when the Host stops, and the next Host adopts them', async () => {
    const first = await startHost();
    const spec = specFor('shop', v1, { scope: scope() });
    await first.host.management.applyDeployment(spec);
    const [container] = appContainers('shop');
    await first.host.close('restart');
    hosts.splice(hosts.indexOf(first.host), 1);
    expect(container!.status).toBe('running');

    const next = await startHost({ dir: first.dir });
    await next.host.management.restoreDeploymentSet({
      scope: scope(),
      revision: 1,
      deployments: [{ ...spec, activation: 'lazy' }],
    });
    expect(next.host.registry.isActive('shop')).toBe(true);
    expect(
      docker.calls.filter((call) => call.startsWith('create t-shop')),
    ).toHaveLength(1);
    expect((await json(`${next.url}/shop/`)).container).toBe(container!.name);
    // The deployment's outcome outlived the Host.
    expect(
      await next.host.management.getOperation(spec.operationId!, {
        scope: scope(),
      }),
    ).toMatchObject({ state: 'succeeded' });
  });

  it('answers at its own host name, finds a container on a new port, applies new configuration and removes an App with its data', async () => {
    const { host, url } = await startHost();
    await host.management.applyDeployment(
      specFor('site', v1, {
        scope: scope(),
        hostname: 'site.apps.example.com',
      }),
    );
    const [container] = appContainers('site');
    expect(container!.body.Env).toContain('APP_BASE_PATH=/');
    const { port } = new URL(url);
    const get = (requestPath: string): Promise<string> =>
      new Promise((resolve, reject) => {
        http
          .get(
            {
              host: '127.0.0.1',
              port,
              path: requestPath,
              headers: { host: 'site.apps.example.com' },
            },
            (res) => {
              let text = '';
              res.setEncoding('utf8');
              res.on('data', (chunk: string) => (text += chunk));
              res.on('end', () => resolve(text));
            },
          )
          .on('error', reject);
      });
    expect(JSON.parse(await get('/catalog'))).toMatchObject({
      path: '/catalog',
    });

    // Docker restarted the container on its own, on another published port: the Host finds it there.
    await docker.restartContainer(container!.id);
    expect(JSON.parse(await get('/again'))).toMatchObject({ path: '/again' });

    // New configuration is copied in and the container restarted.
    await host.management.publishAppConfig('site', 'greeting: changed\n');
    expect(container!.files.get('/app')!.toString()).toContain(
      'greeting: changed',
    );

    await host.management.removeDeployment('site', { purgeData: true });
    expect(appContainers('site')).toHaveLength(0);
    expect(docker.volumes.has('t-site-storage')).toBe(false);
    expect(
      [...docker.images.keys()].filter((image) => image.startsWith('t-site:')),
    ).toEqual([]);
  });

  it('keeps the container and puts the previous configuration back when a published one fails its health check', async () => {
    const { host, url } = await startHost();
    docker.health = (_version, container) =>
      container.files.get('/app')?.toString().includes('broken: true')
        ? 'unhealthy'
        : 'healthy';
    await host.management.applyDeployment(
      specFor('site', v1, { scope: scope() }),
    );
    const [container] = appContainers('site');

    expect(
      await host.management.publishAppConfig('site', 'broken: true\n'),
    ).toMatchObject({ ok: false, reason: 'CONFIG_PUBLISH_FAILED' });
    expect(appContainers('site').map((item) => item.id)).toEqual([
      container!.id,
    ]);
    expect(container!.files.get('/app')!.toString()).toContain('hello 1.0.0');
    expect((await json(`${url}/site/`)).version).toBe('1.0.0');
    expect(
      (await host.management.getStatus()).deployments[0]?.needsAttention,
    ).toBeUndefined();

    // A restart that comes back unhealthy keeps the container, which then starts again with the App's configuration.
    let failures = 1;
    docker.health = () => (failures-- > 0 ? 'unhealthy' : 'healthy');
    await expect(host.management.restartApp('site')).rejects.toThrow();
    expect(appContainers('site').map((item) => item.id)).toEqual([
      container!.id,
    ]);
    expect((await json(`${url}/site/`)).version).toBe('1.0.0');
  });

  it('keeps the published configuration and its backups when a restored App fails to start', async () => {
    const first = await startHost();
    const spec = specFor('site', v1, { scope: scope() });
    await first.host.management.applyDeployment(spec);
    expect(
      await first.host.management.publishAppConfig(
        'site',
        'greeting: published\n',
      ),
    ).toMatchObject({ ok: true });
    const configs = path.join(first.dir, 'volumes', 'site', 'configs');
    const files = (await readdir(configs)).sort();
    expect(files).toHaveLength(2);
    await first.host.close('restart');
    hosts.splice(hosts.indexOf(first.host), 1);

    // The container is gone and its replacement never becomes healthy: the restore fails, the published files stay.
    for (const container of appContainers('site'))
      await docker.removeContainer(container.id);
    docker.health = () => 'unhealthy';
    const second = await startHost({ dir: first.dir });
    await second.host.management
      .restoreDeploymentSet({
        scope: scope(),
        revision: 2,
        deployments: [spec],
      })
      .catch(() => undefined);
    expect(
      (await second.host.management.getStatus()).deployments[0],
    ).toMatchObject({ observedState: 'failed' });
    expect((await readdir(configs)).sort()).toEqual(files);
    expect(
      await readFile(
        path.join(configs, `config.${spec.config!.revision}.yml`),
        'utf8',
      ),
    ).toBe('greeting: published\n');
  });

  it.each(['stop', 'stopped-spec', 'restore'] as const)(
    'purges Docker resources after %s without making the stopped App routable',
    async (mode) => {
      const first = await startHost();
      const spec = specFor('site', v1, { scope: scope() });
      await first.host.management.applyDeployment(spec);
      if (mode === 'stop') await first.host.management.stopDeployment('site');
      else
        await first.host.management.applyDeploymentSet({
          revision: 2,
          deployments: [{ ...spec, desiredState: 'stopped' }],
        });
      expect(first.host.registry.has('site')).toBe(false);
      expect(appContainers('site')).toHaveLength(0);
      expect(docker.volumes.has('t-site-storage')).toBe(true);
      expect((await fetch(`${first.url}/site/`)).status).toBe(404);
      let host = first.host;
      if (mode === 'restore') {
        await host.close('restart');
        hosts.splice(hosts.indexOf(host), 1);
        host = (await startHost({ dir: first.dir })).host;
        await host.management.restoreDeploymentSet({
          scope: scope(),
          revision: 3,
          deployments: [{ ...spec, desiredState: 'stopped' }],
        });
        expect(host.registry.has('site')).toBe(false);
      }
      await host.management.removeDeployment('site', { purgeData: true });
      expect(docker.volumes.has('t-site-storage')).toBe(false);
      expect(
        [...docker.images.keys()].filter((image) =>
          image.startsWith('t-site:'),
        ),
      ).toEqual([]);
    },
  );

  it('retains the Docker data volume when removing a stopped App without purgeData', async () => {
    const { host } = await startHost();
    await host.management.applyDeployment(
      specFor('site', v1, { scope: scope() }),
    );
    await host.management.stopDeployment('site');
    await host.management.removeDeployment('site', { purgeData: false });
    expect(appContainers('site')).toHaveLength(0);
    expect(docker.volumes.has('t-site-storage')).toBe(true);
  });

  it('purges business data by scope after a Host restart with no App definition', async () => {
    const first = await startHost();
    await first.host.management.applyDeployment(
      specFor('site', v1, { scope: scope() }),
    );
    await docker.ensureVolume('t-site-backups', {});
    await first.host.close('restart');
    hosts.splice(hosts.indexOf(first.host), 1);
    const { host } = await startHost({ dir: first.dir });
    expect(docker.volumes.has('t-site-storage')).toBe(true);
    expect(
      (
        await host.management.removeDeploymentKeepingBackups!('site', {
          scope: scope(),
        })
      ).deployments,
    ).toEqual([]);
    expect(appContainers('site')).toHaveLength(0);
    expect(docker.volumes.has('t-site-storage')).toBe(false);
    expect(docker.volumes.has('t-site-backups')).toBe(true);
  });

  it('reads the container log as journal pages', async () => {
    const { host } = await startHost();
    await host.management.applyDeployment(
      specFor('shop', v1, { scope: scope() }),
    );
    appContainers('shop')[0]!.logs.push(
      {
        stream: 'stdout',
        time: '2026-10-02T01:00:00.1Z',
        text: '{"level":30,"time":1,"msg":"listening"}',
      },
      {
        stream: 'stderr',
        time: '2026-10-02T01:00:01.123456789Z',
        text: 'warning: password=hunter2',
      },
    );
    const page = await host.management.readAppLogs('shop', {
      fromStart: true,
    });
    expect(page.entries).toHaveLength(2);
    expect(page.entries[0]).toMatchObject({ level: 'info', msg: 'listening' });
    expect(page.entries[1]!.msg).toContain('[REDACTED]');
  });

  it('checks the candidate PostgreSQL image before switching traffic', async () => {
    const { host, url } = await startHost();
    const commands: FakeContainer[] = [];
    docker.onStart = (container) => {
      if (container.body.Cmd?.[3] !== 'capabilities') return;
      commands.push(container);
      container.logs.push({
        stream: 'stdout',
        time: new Date().toISOString(),
        text: JSON.stringify({
          schemaVersion: 1,
          ok: true,
          command: 'backup capabilities',
          status: commands.length === 1 ? 'success' : 'partial-success',
          result: { postgres: { schemaBackup: true, schemaRestore: true } },
        }),
      });
    };
    const options = {
      scope: scope(),
      config: 'database: { connections: { main: { dialect: postgres } } }',
    };
    const first = await host.management.applyDeployment(
      specFor('shop', v1, options),
    );
    expect(first.deployments[0]).toMatchObject({ observedState: 'running' });
    const before = await json(`${url}/shop/`);
    // Another operation is still using a command container on the current release.
    const app = appContainers('shop')[0]!;
    const backup = await docker.createContainer('online-backup', {
      Image: app.body.Image,
      Labels: { ...app.body.Labels, [LABEL.role]: 'command' },
      Cmd: ['node', 'dist/cli/index.js', 'backup', 'create'],
    });
    await docker.startContainer(backup);

    const next = await host.management.applyDeployment(
      specFor('shop', v2, options),
    );
    expect(next.deployments[0]).toMatchObject({
      observedState: 'failed',
      errorCode: 'POSTGRES_SCHEMA_BACKUP_REQUIRED',
    });
    expect(commands.map((item) => item.body.Image)).toEqual([
      `t-shop:d-${v1.digest.slice(7, 19)}`,
      `t-shop:d-${v2.digest.slice(7, 19)}`,
    ]);
    expect(commands[1]!.body.Cmd).toEqual([
      'node',
      'dist/cli/index.js',
      'backup',
      'capabilities',
      '--json',
    ]);
    expect(docker.containers.get(backup)?.status).toBe('running');
    expect(docker.containers.has(commands[1]!.id)).toBe(false);
    expect(await json(`${url}/shop/`)).toMatchObject({
      container: before.container,
      version: v1.version,
    });
  });

  it("runs backup commands in one-off containers on the App's image, volumes, network and configuration", async () => {
    const { host } = await startHost();
    const service = host.management;
    const spec = {
      ...specFor('shop', v1, { scope: scope() }),
      env: { SHOP_TOKEN: 'secret' },
    };
    await service.applyDeployment(spec);
    const commands: FakeContainer[] = [];
    const answers: Record<string, unknown> = {
      create: {
        file: '/app/backups/b-1.tar.gz',
        size: 10,
        sha256: 'a'.repeat(64),
      },
      verify: { ok: true },
      inspect: {
        connections: [{ name: 'main', mode: 'dump' }],
        disks: [{ name: 'local', mode: 'files' }],
        limitations: [],
      },
      restore: { connections: [{ name: 'main', status: 'restored' }] },
    };
    docker.onStart = (container) => {
      if (container.body.Labels?.[LABEL.role] !== 'command') return;
      commands.push(container);
      const cmd = container.body.Cmd ?? [];
      const command =
        cmd[0] === 'node' && cmd[1] === 'dist/cli/index.js'
          ? cmd[3]
          : undefined;
      if (command && command in answers)
        container.logs.push({
          stream: 'stdout',
          time: new Date().toISOString(),
          text: JSON.stringify({ ok: true, result: answers[command] }),
        });
    };

    const backup = await service.createBackup!('shop', {
      operationId: 'b-1',
      scope: scope(),
    });
    expect(backup).toMatchObject({
      backupId: 'b-1',
      complete: true,
      sha256: 'a'.repeat(64),
      artifact: v1.digest,
    });
    // A leftover archive is removed first, then create, verify and inspect run.
    expect(
      commands.map((container) => container.body.Cmd?.slice(0, 4)),
    ).toEqual([
      [
        'node',
        '-e',
        expect.stringContaining('rmSync'),
        '/app/backups/b-1.tar.gz',
      ],
      ['node', 'dist/cli/index.js', 'backup', 'create'],
      ['node', 'dist/cli/index.js', 'backup', 'verify'],
      ['node', 'dist/cli/index.js', 'backup', 'inspect'],
    ]);
    const create = commands[1]!;
    expect(create.body.Cmd).toEqual([
      'node',
      'dist/cli/index.js',
      'backup',
      'create',
      '--output',
      '/app/backups/b-1.tar.gz',
      '--json',
    ]);
    expect(create.body.Image).toBe(appContainers('shop')[0]!.body.Image);
    expect(create.body.Env).toEqual(
      expect.arrayContaining([
        'SHOP_TOKEN=secret',
        'NODE_ENV=production',
        'APP_CONFIG_FILE=/app/config.yml',
      ]),
    );
    expect(create.body.HostConfig).toMatchObject({
      Mounts: [
        { Type: 'volume', Source: 't-shop-storage', Target: '/app/storage' },
        { Type: 'volume', Source: 't-shop-backups', Target: '/app/backups' },
      ],
      NetworkMode: 't-apps',
      CapDrop: ['ALL'],
    });
    expect([...create.files.keys()]).toEqual(['/app']);
    // Every command container is gone once it exited.
    expect(
      [...docker.containers.values()].filter(
        (container) => container.body.Labels?.[LABEL.role] === 'command',
      ),
    ).toEqual([]);

    // A restore stops the App before the command and starts the deployment after it.
    commands.length = 0;
    const before = appContainers('shop')[0]!;
    const restored = await service.restoreBackup!('shop', {
      operationId: 'r-1',
      scope: scope(),
      backupId: 'b-1',
      deployment: { ...spec, operationId: 'r-1' },
    });
    expect(restored.restore).toEqual(answers.restore);
    expect(restored.status.deployments).toMatchObject([
      { appId: 'shop', observedState: 'running' },
    ]);
    // The archive is verified with the deployment's image while the App still runs, then restored once it stopped.
    expect(
      commands.map((container) => container.body.Cmd?.slice(2, 4)),
    ).toEqual([
      ['backup', 'verify'],
      ['backup', 'restore'],
    ]);
    expect(docker.calls.indexOf(`create ${commands[0]!.name}`)).toBeLessThan(
      docker.calls.indexOf(`stop ${before.name}`),
    );
    expect(docker.calls.indexOf(`stop ${before.name}`)).toBeLessThan(
      docker.calls.indexOf(`create ${commands[1]!.name}`),
    );
    expect(appContainers('shop')[0]!.status).toBe('running');

    // An image without the command-line tool is refused as such.
    docker.onStart = (container) => {
      if (container.body.Labels?.[LABEL.role] !== 'command') return;
      if (container.body.Cmd?.[1] !== 'dist/cli/index.js') return;
      container.exitCode = 1;
      container.logs.push({
        stream: 'stderr',
        time: new Date().toISOString(),
        text: "Error: Cannot find module '/app/dist/cli/index.js'",
      });
    };
    await expect(
      service.createBackup!('shop', { operationId: 'b-2', scope: scope() }),
    ).rejects.toMatchObject({ code: 'BACKUP_COMMAND_UNAVAILABLE' });

    await expect(
      service.deleteBackup!('shop', 'b-1', { scope: scope() }),
    ).resolves.toEqual({ deleted: true });

    // Removed with its data kept, the App's backups are still deleted from its backup volume, by the image that
    // wrote them, with nothing else mounted and no network.
    docker.onStart = (container) => {
      if (container.body.Labels?.[LABEL.role] !== 'command') return;
      commands.push(container);
      const command = container.body.Cmd?.[3];
      if (container.body.Cmd?.[1] === 'dist/cli/index.js' && command)
        container.logs.push({
          stream: 'stdout',
          time: new Date().toISOString(),
          text: JSON.stringify({ ok: true, result: answers[command] }),
        });
    };
    for (const operationId of ['b-3', 'b-4'])
      await service.createBackup!('shop', { operationId, scope: scope() });
    await service.removeDeployment('shop', { purgeData: false });
    commands.length = 0;
    await expect(
      service.deleteBackup!('shop', 'b-3', { scope: scope() }),
    ).resolves.toEqual({ deleted: true });
    expect(commands).toHaveLength(1);
    expect(commands[0]!.body).toMatchObject({
      Image: create.body.Image,
      Cmd: [
        'node',
        '-e',
        expect.stringContaining('rmSync'),
        '/app/backups/b-3.tar.gz',
      ],
      HostConfig: {
        Mounts: [
          { Type: 'volume', Source: 't-shop-backups', Target: '/app/backups' },
        ],
        NetworkMode: 'none',
      },
    });
    // A removal that fails keeps the record, so the delete can be asked again.
    docker.onStart = (container) => {
      if (container.body.Labels?.[LABEL.role] === 'command')
        container.exitCode = 1;
    };
    await expect(
      service.deleteBackup!('shop', 'b-4', { scope: scope() }),
    ).rejects.toThrow(/Could not remove backup b-4/);
    docker.onStart = undefined;
    // Purged, the App's data takes its backups and their records with it.
    await service.applyDeployment({ ...spec, operationId: 'd-again' });
    await service.removeDeployment('shop', { purgeData: true });
    expect(docker.volumes.has('t-shop-backups')).toBe(false);
    await expect(
      service.deleteBackup!('shop', 'b-4', { scope: scope() }),
    ).resolves.toEqual({ deleted: false });
  });

  it("backs up with its platform's image and deletes backups whose image was pruned", async () => {
    const { host } = await startHost();
    const service = host.management;
    const other = `sha256:${'f'.repeat(64)}`;
    const images = (arm64: string, amd64First = true) => {
      const list = [
        {
          ref: 'registry.test/team/shop',
          digest: other,
          platform: 'linux/amd64',
        },
        {
          ref: 'registry.test/team/shop',
          digest: arm64,
          platform: 'linux/arm64',
        },
      ];
      return amd64First ? list : list.reverse();
    };
    const deploy = (
      operationId: string,
      release: typeof v1,
      list = images(release.digest),
    ) => ({
      ...specFor('shop', release, { scope: scope(), images: list }),
      operationId,
    });
    const commands: FakeContainer[] = [];
    docker.onStart = (container) => {
      if (container.body.Labels?.[LABEL.role] !== 'command') return;
      commands.push(container);
      const cmd = container.body.Cmd ?? [];
      if (cmd[1] !== 'dist/cli/index.js') return;
      const result = {
        create: { size: 10, sha256: 'a'.repeat(64) },
        verify: { ok: true },
        inspect: {
          connections: [{ name: 'main', mode: 'dump' }],
          disks: [{ name: 'local', mode: 'files' }],
          limitations: [],
        },
        restore: { connections: [{ name: 'main', status: 'restored' }] },
      }[cmd[3] as 'create'];
      container.logs.push({
        stream: 'stdout',
        time: new Date().toISOString(),
        text: JSON.stringify({ ok: true, result }),
      });
    };
    await service.applyDeployment(deploy('d-1', v1));
    // The engine is arm64: the backup is of the arm64 image, though the list names amd64 first.
    const backup = await service.createBackup!('shop', {
      operationId: 'b-1',
      scope: scope(),
    });
    expect(backup.artifact).toBe(v1.digest);

    // The same release with its images listed the other way round restores.
    await expect(
      service.restoreBackup!('shop', {
        operationId: 'r-order',
        scope: scope(),
        backupId: 'b-1',
        deployment: deploy('r-order', v1, images(v1.digest, false)),
      }),
    ).resolves.toMatchObject({
      restore: { connections: [{ name: 'main', status: 'restored' }] },
    });
    // The first image unchanged but this platform's another: refused before the App stops.
    commands.length = 0;
    await expect(
      service.restoreBackup!('shop', {
        operationId: 'r-other',
        scope: scope(),
        backupId: 'b-1',
        deployment: deploy('r-other', v1, images(v2.digest)),
      }),
    ).rejects.toMatchObject({ code: 'BACKUP_ARTIFACT_MISMATCH' });
    expect(commands).toEqual([]);
    expect(appContainers('shop')[0]!.status).toBe('running');

    // After an upgrade the image that took the backups is pruned; the App's current image removes them.
    await service.createBackup!('shop', { operationId: 'b-2', scope: scope() });
    await service.applyDeployment(deploy('d-2', v2));
    for (const reference of [...docker.images.keys()])
      if (reference.includes(v1.digest.slice(7, 19)))
        docker.images.delete(reference);
    commands.length = 0;
    await expect(
      service.deleteBackup!('shop', 'b-1', { scope: scope() }),
    ).resolves.toEqual({ deleted: true });
    expect(commands.map((container) => container.body.Image)).toEqual([
      appContainers('shop')[0]!.body.Image,
    ]);
    expect(commands[0]!.body.Cmd?.[3]).toBe('/app/backups/b-1.tar.gz');
    await expect(
      service.deleteBackup!('shop', 'b-1', { scope: scope() }),
    ).resolves.toEqual({ deleted: false });

    // With no image of the App left, the one that wrote the backup is pulled by digest and dropped again.
    await service.removeDeployment('shop', { purgeData: false });
    docker.images.clear();
    commands.length = 0;
    await expect(
      service.deleteBackup!('shop', 'b-2', { scope: scope() }),
    ).resolves.toEqual({ deleted: true });
    const reference = `registry.test/team/shop@${v1.digest}`;
    expect(docker.pulled.at(-1)).toBe(reference);
    expect(commands.map((container) => container.body.Image)).toEqual([
      reference,
    ]);
    expect(docker.images.has(reference)).toBe(false);
  });
});
