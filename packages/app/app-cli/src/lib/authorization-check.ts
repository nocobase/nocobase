import * as t from '@babel/types';
import { existsSync, globSync, readFileSync, realpathSync } from 'node:fs';
import path from 'node:path';
import {
  Source,
  fields,
  items,
  name,
  type Fields,
} from './authorization-source.ts';
import { parse } from '@babel/parser';

export interface AuthorizationProblem {
  file: string;
  line: number;
  code: string;
  message: string;
}
interface Unit {
  contextOnly: boolean;
  packageName: string;
  source: Source;
  relative: string;
}
interface Site {
  unit: Unit;
  node: t.Node;
}
interface Resource extends Site {
  definition: Fields;
  surface: string;
}
interface Route {
  path: string;
  scoped: boolean;
  surfaces: Set<string>;
}
interface Usage extends Site {
  check: unknown;
  kind: string;
  surface?: string;
  route?: Route;
  table?: unknown;
  slot?: unknown;
}

const clientRoutes = new Map([
  ['defineAppRoutes', 'app'],
  ['defineSystemSettingsRoutes', 'settings'],
  ['definePersonalSettingsRoutes', 'personal'],
  ['definePortalRoutes', 'portal'],
]);
const methods = new Set(['get', 'post', 'put', 'patch', 'delete', 'all']);
const checks = new Set([
  'guard',
  'require',
  'policy',
  'policies',
  'authorize',
  'check',
  'can',
]);

// These existing placements order built-in sections during the compatibility period.
// Consume each exception once, so an additional call in the same file also fails.
const oldCalls = [
  'authorization/server/route-administration.ts:ui.place:ROLES_RESOURCE_ID',
  'authz-default-access/server/authorization.ts:ui.place:DEFAULT_ACCESS_SETTINGS',
  'authz-sharing-rules/server/authorization.ts:ui.place:SHARING_RULES_SETTINGS',
  'authz-restriction-rules/server/authorization.ts:ui.place:RESTRICTION_RULES_SETTINGS',
  'table-views/server/access.ts:ui.place:TABLE_VIEWS_RESOURCE',
  'knowledge/server/providers/authorization.ts:ui.place:resource',
  'auth-ldap/server/settings.ts:ui.place:LDAP_DIRECTORY_SETTINGS',
  'auth-ldap/server/settings.ts:settings.add:LDAP_DIRECTORY_SETTINGS',
].map((key) => '@nocobase/app-plugin-' + key);

function property(node: t.Node, key: string): string {
  if (!t.isObjectExpression(node)) return name(node);
  const prop = node.properties.find(
    (p) => t.isObjectProperty(p) && name(p.key) === key,
  );
  return t.isObjectProperty(prop) ? name(prop.value) : '';
}

function translation(messages: unknown, key: string): unknown {
  const object = fields(messages);
  if (Object.hasOwn(object, key)) return object[key];
  const dot = key.indexOf('.');
  if (dot > 0)
    return translation(object[key.slice(0, dot)], key.slice(dot + 1));
}

class Catalog {
  readonly problems: AuthorizationProblem[] = [];
  readonly resources = new Map<string, Resource>();
  readonly conflictingIds = new Set<string>();
  readonly pages = new Map<string, string>();
  readonly records = new Set([
    'allRecords',
    'recordsIOwn',
    'recordsICreated',
    'customFilter',
  ]);
  readonly usages: Usage[] = [];
  readonly locales = new Map<string, unknown>();
  readonly legacy = new Set(oldCalls);
  readonly root: string;
  constructor(root: string) {
    this.root = root;
  }
  report({ unit, node }: Site, code: string, message: string): void {
    if (unit.contextOnly) return;
    this.problems.push({
      file: path.relative(this.root, unit.source.file),
      line: node.loc?.start.line ?? 1,
      code,
      message,
    });
  }
  register(site: Site, definition: Fields): void {
    const { id } = definition;
    if (typeof id !== 'string') {
      this.report(
        site,
        'RESOURCE_ID',
        'Declare a statically readable resource ID.',
      );
      return;
    }
    const surface =
      typeof definition.surface === 'string' ? definition.surface : 'app';
    const prev = this.resources.get(id);
    if (prev && prev.surface !== surface) {
      this.conflictingIds.add(id);
      this.report(
        site,
        'RESOURCE_SURFACE',
        `Resource ${id} belongs to both ${prev.surface} and ${surface}.`,
      );
    } else this.resources.set(id, { ...site, definition, surface });
  }
  client(
    site: Site,
    routes: unknown,
    surface: string,
    inherited = false,
  ): void {
    for (const entry of items(routes)) {
      const row = fields(entry);
      const page =
        Object.hasOwn(row, 'componentLoader') ||
        Object.hasOwn(row, 'component');
      const label =
        typeof row.name === 'string'
          ? row.name
          : typeof row.path === 'string'
            ? row.path
            : 'Unnamed route';
      if (!page && Object.hasOwn(row, 'authz'))
        this.report(
          site,
          'GROUP_AUTHZ',
          `${label} is a navigation group. Move authz to a page.`,
        );
      if (
        page &&
        !inherited &&
        surface !== 'personal' &&
        row.auth !== 'optional' &&
        row.auth !== 'guest' &&
        !Object.hasOwn(row, 'authz')
      )
        this.report(
          site,
          'MISSING_AUTHZ',
          `Declare authz on protected page ${label}.`,
        );
      for (const check of items(row.authz)) {
        const resource = fields(fields(check).resource);
        if (resource.type === 'page') {
          if (typeof resource.id !== 'string' || !resource.id.trim()) {
            this.report(
              site,
              'PAGE_ID',
              'Declare a statically readable page ID for ' + label + '.',
            );
            continue;
          }
          // Portal page keys are local to the manifest. Seeds and usedOn use the qualified ID.
          const id = surface.startsWith('portal:')
            ? surface + '/' + resource.id
            : resource.id;
          if (surface.startsWith('portal:'))
            this.pages.set(surface + '/*', surface);
          const previous = this.pages.get(id);
          if (previous && previous !== surface)
            this.report(
              site,
              'PAGE_SURFACE',
              `Page ${id} is shared by ${previous} and ${surface}.`,
            );
          this.pages.set(id, surface);
        } else this.usages.push({ ...site, check, kind: 'client', surface });
      }
      if (row.children)
        this.client(site, row.children, surface, inherited || page);
    }
  }
  title(site: Site, value: unknown, id: string): void {
    const { key, ns } = fields(value);
    if (typeof value === 'string' && value.trim() && value !== id) return;
    if (typeof key !== 'string') {
      this.report(
        site,
        'MISSING_TITLE',
        `Provide a localized title for ${id}.`,
      );
      return;
    }
    for (const lang of ['en-US', 'zh-CN']) {
      const catalog =
        (typeof ns === 'string' ? ns : site.unit.packageName) + '/' + lang;
      const text = translation(this.locales.get(catalog), key);
      if (typeof text !== 'string' || !text.trim() || text === id)
        this.report(
          site,
          'MISSING_TRANSLATION',
          `Missing ${catalog} translation for ${key} (${id}).`,
        );
    }
  }
  record(site: Site, value: unknown): void {
    const key = typeof value === 'string' ? value : fields(value).key;
    if (typeof key === 'string' && !this.records.has(key))
      this.report(
        site,
        'UNKNOWN_RECORD_ACCESS',
        `Unknown record access key ${key}.`,
      );
  }
  validate(): void {
    for (const [id, resource] of this.resources) {
      const d = resource.definition;
      this.title(resource, d.title, id);
      for (const page of items(d.usedOn)) {
        const key = typeof page === 'string' ? page : fields(page).page;
        if (typeof key === 'string' && !this.pages.has(key))
          this.report(
            resource,
            'UNKNOWN_PAGE',
            `${id}.usedOn refers to unknown page ${key}.`,
          );
      }
      for (const key of items(d.recordAccess)) this.record(resource, key);
      for (const [action, meta] of Object.entries(fields(d.actions))) {
        this.title(resource, fields(meta).title, action);
        for (const slot of items(fields(meta).scopes)) {
          const key = fields(slot).slot;
          if (
            typeof key === 'string' &&
            !Object.hasOwn(fields(d.collections), key)
          )
            this.report(
              resource,
              'UNKNOWN_SLOT',
              `Unknown collection slot ${id}.${key}.`,
            );
        }
      }
    }
    for (const use of this.usages) this.validateUse(use);
  }
  validateUse(use: Usage): void {
    const { resource, action } = fields(use.check);
    const { type, id } = fields(resource);
    if (type === 'page') {
      if (use.kind === 'seed') {
        if (typeof id === 'string' && !this.pages.has(id))
          this.report(use, 'UNKNOWN_PAGE', `Unknown page grant ${id}.`);
        if (action && action !== 'access')
          this.report(use, 'UNKNOWN_ACTION', 'Pages only support access.');
      } else
        this.report(
          use,
          'SERVER_PAGE',
          'Use an action check on the server. Page access belongs in the browser.',
        );
      return;
    }
    if (type !== 'resource' || typeof id !== 'string') return;
    if (this.conflictingIds.has(id)) return;
    const entry = this.resources.get(id);
    if (!entry) {
      this.report(use, 'UNKNOWN_RESOURCE', `Unknown resource ${id}.`);
      return;
    }
    const { definition: d, surface } = entry;
    const actions = fields(d.actions);
    if (
      typeof action === 'string' &&
      d.actions !== undefined &&
      !Object.hasOwn(actions, action)
    ) {
      this.report(use, 'UNKNOWN_ACTION', `Unknown action ${id}/${action}.`);
      return;
    }
    if (
      use.surface &&
      use.surface !== surface &&
      use.surface !== 'personal' &&
      !(use.surface === 'portal' && surface.startsWith('portal:'))
    )
      this.report(
        use,
        'ROUTE_SURFACE',
        `A ${use.surface} route uses ${surface} resource ${id}.`,
      );
    if (use.route) {
      const route = use.route;
      if (route.surfaces.size && !route.surfaces.has(surface))
        this.report(
          use,
          'ROUTE_SURFACE',
          `Route ${route.path ?? ''} mixes authorization surfaces.`,
        );
      route.surfaces.add(surface);
      // A can() probe may redact optional fields on a less privileged route.
      if (
        use.kind !== 'can' &&
        route.scoped &&
        (d.humanOnly || fields(actions[String(action)]).humanOnly)
      )
        this.report(
          use,
          'HUMAN_ONLY',
          `${id}/${String(action)} requires a person. Remove scopedKeys: true.`,
        );
    }
    if (use.kind === 'policy' && !d.collection)
      this.report(
        use,
        'POLICY_COLLECTION',
        `${id} needs a single collection for policy().`,
      );
    if (use.kind === 'policies' && !d.collections && !d.collection)
      this.report(
        use,
        'POLICY_COLLECTION',
        `${id} has no collection bindings.`,
      );
    if (use.kind === 'withPolicy') {
      const table =
        typeof use.slot === 'string'
          ? (fields(d.collections)[use.slot] ??
            (d.collection === use.slot ? d.collection : undefined))
          : d.collection;
      const scopes = fields(actions[String(action)]).scopes;
      if (
        !table ||
        table !== use.table ||
        (Array.isArray(scopes) &&
          !scopes.some((s) => fields(s).slot === use.slot))
      )
        this.report(
          use,
          'POLICY_TABLE',
          `${id}/${String(action)} policy does not bind table ${String(use.table)}.`,
        );
    }
  }
}

function scan(unit: Unit, catalog: Catalog): void {
  const { source, relative } = unit;
  const server = relative.startsWith('server/');
  const seed = /(?:^|\/)seeds?(?:-data)?(?:\/|\.)/.test(relative);
  const loops: t.ForOfStatement[] = [];
  const routes: { node: t.CallExpression; route: Route }[] = [];
  // Hono paths are relative to the mounted router. Only registrations on the
  // same receiver in this module share an endpoint or inherit its middleware.
  const routers = new Map<
    string,
    { scopedPaths: string[]; endpoints: Map<string, Set<string>> }
  >();

  t.traverseFast(source.tree, (node) => {
    const site = { unit, node };
    if (t.isForOfStatement(node)) loops.push(node);
    if (seed && t.isObjectExpression(node)) {
      const obj = fields(source.value(node));
      if (typeof obj.resourceId === 'string' && typeof obj.action === 'string')
        catalog.usages.push({
          ...site,
          kind: 'seed',
          check: {
            resource: { type: 'resource', id: obj.resourceId },
            action: obj.action,
          },
        });
      if (obj.resource && obj.action)
        catalog.usages.push({ ...site, kind: 'seed', check: obj });
      if (obj.resource && Array.isArray(obj.actions))
        for (const action of obj.actions)
          catalog.usages.push({
            ...site,
            kind: 'seed',
            check: {
              resource: obj.resource,
              action:
                typeof action === 'string' ? action : fields(action).action,
            },
          });
      if (obj.type === 'recordAccess') catalog.record(site, obj);
      if (obj.recordAccessKey) catalog.record(site, obj.recordAccessKey);
      for (const value of Object.values(fields(obj.scopes)))
        catalog.record(site, value);
    }
    if (!t.isCallExpression(node)) return;
    const method = name(node.callee);
    const receiver = t.isMemberExpression(node.callee)
      ? node.callee.object
      : undefined;
    const [first, second] = node.arguments;
    const api = name(receiver) + '.' + method;
    if (
      ['ui.place', 'settings.add', 'compositeResources.define'].includes(api)
    ) {
      if (
        !catalog.legacy.delete(
          `${unit.packageName}/${relative}:${api}:${property(first, 'id')}`,
        )
      )
        catalog.report(
          site,
          'DEPRECATED_API',
          `Replace ${api} with resources.define().`,
        );
    }
    if (api === 'resources.define') {
      for (const env of source.variants(node, loops))
        catalog.register(site, fields(source.value(first, env)));
    }
    const surface = clientRoutes.get(method);
    if (surface) {
      const options = source.value(first);
      if (surface === 'portal' && !Array.isArray(options)) {
        const portal = fields(options);
        const id =
          fields(portal.manifest).name ??
          portal.id ??
          portal.portalId ??
          portal.key;
        catalog.client(
          site,
          portal.routes,
          typeof id === 'string' ? 'portal:' + id : 'portal',
        );
      } else catalog.client(site, options, surface);
    }
    if (seed) {
      if (method === 'scope' && receiver) {
        let builder = receiver;
        while (
          t.isCallExpression(builder) &&
          t.isMemberExpression(builder.callee)
        )
          builder = builder.callee.object;
        if (
          t.isCallExpression(builder) &&
          [
            'defineDefaultAccessRule',
            'defineSharingRule',
            'defineRestrictionRule',
          ].includes(name(builder.callee))
        ) {
          const resource = source.value(builder.arguments[1]);
          catalog.usages.push({
            ...site,
            kind: 'seed',
            check: { resource, action: source.value(first) },
          });
        }
      }
      if (method === 'grant') {
        const check = source.value(first);
        if (fields(check).action)
          catalog.usages.push({ ...site, check, kind: 'seed' });
        if (second) catalog.record(site, fields(source.value(second)).scope);
      }
      if (method === 'recordAccess') catalog.record(site, source.value(first));
    }
    if (!server) return;
    if (
      (methods.has(method) || method === 'use') &&
      receiver &&
      node.arguments.length > 1
    ) {
      const url = source.value(first);
      if (typeof url === 'string' && (url.startsWith('/') || url === '*')) {
        let router = receiver;
        while (
          t.isCallExpression(router) &&
          t.isMemberExpression(router.callee) &&
          (methods.has(name(router.callee)) || name(router.callee) === 'use')
        )
          router = router.callee.object;
        const key = source.receiverKey(router);
        let state = routers.get(key);
        if (!state) {
          state = { scopedPaths: [], endpoints: new Map() };
          routers.set(key, state);
        }
        const { scopedPaths, endpoints } = state;
        const middleware = node.arguments
          .slice(1)
          .map((arg) => fields(source.value(arg)));
        const scoped = middleware.some((arg) => arg.scopedKeys === true);
        if (method === 'use') {
          if (scoped) scopedPaths.push(url);
        } else {
          const endpoint = method + ' ' + url;
          const surfaces = endpoints.get(endpoint) ?? new Set<string>();
          endpoints.set(endpoint, surfaces);
          const route = {
            path: endpoint,
            scoped:
              scoped ||
              scopedPaths.some(
                (p) =>
                  p === '*' ||
                  p === url ||
                  (p.endsWith('*') && url.startsWith(p.slice(0, -1))),
              ),
            surfaces,
          };
          routes.unshift({ node, route });
          for (const [i, arg] of middleware.entries()) {
            if (arg.guard && t.isIdentifier(node.arguments[i + 1]))
              for (const check of items(arg.guard))
                catalog.usages.push({ ...site, check, kind: 'guard', route });
          }
        }
      }
    }
    const route = routes.find(
      (r) => r.node.start! <= node.start! && r.node.end! >= node.end!,
    )?.route;
    if (checks.has(method) && receiver) {
      for (const env of source.variants(node, loops))
        for (const check of items(source.value(first, env)))
          catalog.usages.push({ ...site, check, kind: method, route });
    }
    if (method === 'withPolicy') {
      const table = fields(source.value(receiver)).repositoryTable;
      const policy = fields(source.value(first));
      if (typeof table === 'string' && policy.policyKind)
        catalog.usages.push({
          ...site,
          check: policy.check,
          kind: method,
          table,
          slot: policy.slot,
        });
    }
  });
}

export function checkAuthorization(root: string): AuthorizationProblem[] {
  const catalog = new Catalog(root);
  const modules = new Map<string, Source>();
  const units: Unit[] = [];
  let skillOnlyPlugin = false;
  // A workspace may host multiple application templates. Discover their composition
  // roots, then follow each application's plugin imports just as in a standalone app.
  const templates = globSync('packages/templates/*/server/plugins.ts', {
    cwd: root,
  });
  const apps = templates.length
    ? templates.map((file) => path.dirname(path.dirname(path.join(root, file))))
    : [root];
  const roots = new Set(apps);
  if (templates.length)
    for (const p of globSync('packages/{plugins,examples}/*/package.json', {
      cwd: root,
    }))
      roots.add(path.dirname(path.join(root, p)));
  for (const app of apps)
    for (const file of globSync('packages/**/package.json', {
      cwd: app,
      exclude: (p) =>
        ['node_modules', 'dist', 'tests', 'skills'].includes(path.basename(p)),
    }))
      roots.add(path.dirname(path.join(app, file)));
  // A workspace plugin can use a page mounted by its host and label keys from
  // another plugin. Load only that supporting client context for a scoped check.
  const workspace = path.resolve(root, '../../..');
  const pluginTarget =
    path.dirname(root) === path.join(workspace, 'packages', 'plugins') &&
    existsSync(path.join(root, 'package.json')) &&
    existsSync(path.join(workspace, 'pnpm-workspace.yaml'));
  const context = new Map<string, string[]>();
  if (pluginTarget) {
    for (const file of globSync('packages/templates/*/server/plugins.ts', {
      cwd: workspace,
    })) {
      const dir = path.dirname(path.dirname(path.join(workspace, file)));
      context.set(dir, ['client/**/*.{ts,tsx,js,jsx}']);
    }
    for (const file of globSync('packages/plugins/*/package.json', {
      cwd: workspace,
    })) {
      const dir = path.dirname(path.join(workspace, file));
      if (!roots.has(dir))
        context.set(dir, [
          '{client/locales,locales}/**/*{en-US,zh-CN}.{ts,js}',
        ]);
    }
    for (const dir of context.keys()) roots.add(dir);
  }
  for (const dir of roots) {
    for (const entry of context.has(dir)
      ? []
      : ['client/plugins.ts', 'server/plugins.ts']) {
      const file = path.join(dir, entry);
      if (!existsSync(file)) continue;
      for (const statement of parse(readFileSync(file, 'utf8'), {
        sourceType: 'module',
        plugins: ['typescript'],
      }).program.body) {
        if (
          !t.isImportDeclaration(statement) ||
          statement.importKind === 'type'
        )
          continue;
        const pkg = statement.source.value.replace(
          /\/(client|server)(\/.*)?$/,
          '',
        );
        if (
          !/^(?:@[\w.-]+\/)?[\w-][\w.-]*$/.test(pkg) ||
          pkg === statement.source.value
        )
          continue;

        const location = path.join(dir, 'node_modules', pkg);
        if (existsSync(location)) roots.add(realpathSync(location));
      }
    }
    const manifest = path.join(dir, 'package.json');
    const metadata = existsSync(manifest)
      ? fields(JSON.parse(readFileSync(manifest, 'utf8')))
      : {};
    // A preinstalled guidance package can be a valid standalone target with
    // no runtime code. Still scan any source files present in the checkout.
    if (
      dir === root &&
      fields(metadata.nocobase).pluginPolicy === 'preinstall-only' &&
      Array.isArray(metadata.files) &&
      metadata.files.length === 1 &&
      metadata.files[0] === 'skills'
    )
      skillOnlyPlugin = globSync('skills/*/SKILL.md', { cwd: dir }).length > 0;
    const packageName =
      typeof metadata.name === 'string' ? metadata.name : path.basename(dir);
    // A standalone example may reuse a sibling's resources, e.g. invoice printing uses the sales catalog.
    if (dir === root)
      for (const pkg of Object.keys(fields(metadata.peerDependencies))) {
        if (!/^@nocobase\/app-plugin-[a-z-]+-example$/.test(pkg)) continue;
        const location = path.join(dir, 'node_modules', pkg);
        if (existsSync(location)) roots.add(realpathSync(location));
      }
    for (const file of globSync(
      context.get(dir) ?? [
        '{client,server,shared,locales,database}/**/*.{ts,tsx,js,jsx}',
        '*.{ts,js}',
      ],
      {
        cwd: dir,
        exclude: (p) =>
          ['tests', 'node_modules', 'migrations', '__tests__'].includes(
            path.basename(p),
          ),
      },
    )) {
      if (/\.(?:d|test|spec)\.ts[x]?$/.test(file)) continue;
      const relative = file.split(path.sep).join('/');
      const full = path.join(dir, file);
      const code = readFileSync(full, 'utf8');
      if (relative.includes('locales/') && !/(en-US|zh-CN)\./.test(relative))
        continue;
      const source = new Source(full, code, modules, metadata);
      const key = relative.replace(/\.[jt]sx?$/, '');
      modules.set(path.join(dir, key), source);
      modules.set(packageName + '/' + key, source);
      units.push({
        source,
        relative,
        packageName,
        contextOnly: context.has(dir),
      });
    }
  }
  for (const unit of units) {
    const { source, relative, packageName } = unit;
    const lang = /^(?:client\/)?locales\/(en-US|zh-CN)\./.exec(relative)?.[1];
    if (lang)
      catalog.locales.set(packageName + '/' + lang, {
        ...fields(catalog.locales.get(packageName + '/' + lang)),
        ...fields(source.exported('default')),
      });
    if (relative.startsWith('server/'))
      t.traverseFast(source.tree, (node) => {
        if (
          t.isCallExpression(node) &&
          name(node.callee) === 'defineRecordAccess'
        ) {
          const key = source.value(node.arguments[0]);
          if (typeof key === 'string') catalog.records.add(key);
        }
      });
  }
  for (const unit of units)
    if (!unit.relative.includes('locales/')) scan(unit, catalog);
  catalog.validate();
  if (!skillOnlyPlugin && !units.some((unit) => !unit.contextOnly))
    throw new Error('No application or plugin sources found.');
  return catalog.problems;
}
