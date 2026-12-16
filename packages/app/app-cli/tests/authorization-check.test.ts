import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { checkAuthorization } from '../src/lib/authorization-check.ts';

let root: string;
function write(file: string, source: string) {
  const target = path.join(root, file);
  mkdirSync(path.dirname(target), { recursive: true });
  writeFileSync(target, source);
}

const register = `import {id} from '../shared/access.js';
authz.resources.define({id,collection:'orders',title:{key:'title',ns:'sales'},usedOn:[{page:'orders'}],
 actions:{view:{title:'View orders'},edit:{title:'Edit orders',humanOnly:'Requires a session'}}});`;

beforeEach(() => {
  root = mkdtempSync(path.join(tmpdir(), 'authorization-'));
  write('package.json', '{"name":"sales"}');
  write(
    'shared/access.ts',
    `export const id='sales.orders'; export const view=actionAccess(id,'view');export const page=pageAccess('orders');`,
  );
  write('server/provider.ts', register);
  write('client/locales/en-US.ts', "export default {title:'Orders'};");
  write('client/locales/zh-CN.ts', "export default {title:'订单'};");
  write(
    'client/routes.ts',
    `import {page,view} from '../shared/access.js';
 defineAppRoutes([{name:'group',children:[{componentLoader:load,authz:page,children:[{componentLoader:load},{componentLoader:load,authz:[view,'unrestricted']}]}]}]);`,
  );
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

it('accepts separate page and action grants, inherited children, optional pages and scoped reads', () => {
  write(
    'client/public.ts',
    `defineAppRoutes([{auth:'guest',componentLoader:load}]);definePersonalSettingsRoutes([{componentLoader:load}]);`,
  );
  write(
    'server/routes.ts',
    `import {view} from '../shared/access.js';
 router.get('/orders',auth.required({scopedKeys:true}),authz.guard(view),async c=>{
 const policy=await c.var.authz.policy(view);return db.repository('orders').withPolicy(policy);
 });`,
  );
  write(
    'database/seeds/orders.ts',
    `import {view,page} from '../../shared/access.js';
 definePermissionSet('reader').grant(page).grant(view,{scope:'recordsIOwn'});`,
  );
  expect(checkAuthorization(root)).toEqual([]);
});

it('qualifies local portal page keys for resource placements and grants', () => {
  write(
    'client/portal.ts',
    `import manifest from '../package.json' with { type: 'json' };
    definePortalRoutes({manifest,routes:[{componentLoader:load,authz:pageAccess('orders')}]});`,
  );
  write(
    'server/portal.ts',
    `import manifest from '../package.json' with { type: 'json' };
    authz.resources.define({id:'warehouse',surface:portalSurface(manifest.name),usedOn:['portal:sales/orders'],title:'Warehouse',actions:{}});`,
  );
  write(
    'database/seeds/portal.ts',
    `definePermissionSet('staff').grant(pageAccess('portal:sales/orders')).grant(portalAllPagesAccess('sales'));`,
  );
  expect(checkAuthorization(root)).toEqual([]);
});

it('checks plugin imports and examples in a workspace with a custom template', () => {
  const template = 'packages/templates/shop';
  write(template + '/server/plugins.ts', "import sales from 'sales/server';");
  write(
    template + '/node_modules/sales/server/provider.ts',
    "authz.resources.define({id:'counter',title:'Counter',actions:{open:{title:'Open'}}});",
  );
  write('packages/examples/order-form/package.json', '{"name":"order-form"}');
  write(
    'packages/examples/order-form/server/routes.ts',
    "authz.guard(actionAccess('counter','typo'));",
  );
  expect(checkAuthorization(root)).toEqual([
    expect.objectContaining({ code: 'UNKNOWN_ACTION' }),
  ]);
});

it('accepts a Skill-only plugin without treating an empty source directory as a plugin', () => {
  const plugin = path.join(root, 'documentation');
  write(
    'documentation/package.json',
    JSON.stringify({
      name: 'docs',
      nocobase: { pluginPolicy: 'preinstall-only' },
      files: ['skills'],
    }),
  );
  expect(() => checkAuthorization(plugin)).toThrow(
    'No application or plugin sources found.',
  );
  write('documentation/skills/docs/SKILL.md', '# Documentation');
  expect(checkAuthorization(plugin)).toEqual([]);
  write(
    'documentation/server/routes.ts',
    "authz.guard(pageAccess('forbidden'));",
  );
  expect(checkAuthorization(plugin)).toEqual([
    expect.objectContaining({ code: 'SERVER_PAGE' }),
  ]);
});

it('resolves template pages and shared translations while reporting only the selected plugin', () => {
  const plugin = 'packages/plugins/store';
  write('pnpm-workspace.yaml', 'packages: ["packages/*/*"]');
  write('packages/templates/shop/server/plugins.ts', 'export default [];');
  write(
    'packages/templates/shop/client/routes.ts',
    "defineSystemSettingsRoutes([{componentLoader,authz:pageAccess('catalog')}]);",
  );
  write('packages/plugins/labels/package.json', '{"name":"labels"}');
  write(
    'packages/plugins/labels/client/locales/en-US.ts',
    "import labels from './settings-en-US.js'; export default {...labels};",
  );
  write(
    'packages/plugins/labels/client/locales/settings-en-US.ts',
    "export default {label:'Inventory'};",
  );
  write(
    'packages/plugins/labels/client/locales/zh-CN.ts',
    "export default {label:'库存'};",
  );
  write(
    'packages/plugins/labels/server/bad.ts',
    "authz.guard(pageAccess('catalog'));",
  );
  write(plugin + '/package.json', '{"name":"store"}');
  write(
    plugin + '/server/provider.ts',
    "authz.resources.define({id:'items',surface:'settings',title:{ns:'labels',key:'label'},usedOn:['catalog'],actions:{}});",
  );
  const target = path.join(root, plugin);
  expect(checkAuthorization(target)).toEqual([]);
  write(
    plugin + '/server/routes.ts',
    "ctx.require(actionAccess('items','bad'));",
  );
  expect(checkAuthorization(target)).toEqual([
    expect.objectContaining({
      file: path.normalize('server/routes.ts'),
      code: 'UNKNOWN_ACTION',
    }),
  ]);
});

it('scans workspace plugins even when the template does not import them', () => {
  write('packages/templates/shop/server/plugins.ts', 'export default [];');
  write('packages/plugins/catalog/package.json', '{"name":"catalog"}');
  const file = 'packages/plugins/catalog/server/provider.ts';
  write(
    file,
    "authz.resources.define({id:'stock',title:'Stock',usedOn:['missing'],actions:{}});",
  );
  expect(checkAuthorization(root)).toEqual([
    expect.objectContaining({
      file: path.normalize(file),
      code: 'UNKNOWN_PAGE',
    }),
  ]);
});

const settings = `authz.resources.define({id:'admin',surface:'settings',title:'System',actions:{read:{title:'Read'}}});`;
const admin = "authz.guard(actionAccess('admin','read'))";
const orders = "authz.guard(actionAccess('sales.orders','view'))";

it('keeps relative endpoints on separately mounted routers in different files independent', () => {
  write(
    'server/settings.ts',
    `${settings} export const router = new Hono(); router.get('/',${admin},handler);`,
  );
  write(
    'server/orders.ts',
    `export const router = new Hono(); router.get('/',${orders},handler);`,
  );
  write(
    'server/routes.ts',
    `import {router as settings} from './settings.js';
    import {router as orders} from './orders.js';
    app.route('/settings',settings).route('/orders',orders);`,
  );
  expect(checkAuthorization(root)).toEqual([]);
});

it('keeps scoped key middleware and surfaces local to a child router', () => {
  write(
    'server/routes.ts',
    `${settings}
    const a = new Hono(), b = new Hono();
    a.use('*',auth.required({scopedKeys:true}));
    a.get('/',${admin},handler);
    b.get('/',authz.guard(actionAccess('sales.orders','edit')),handler);`,
  );
  expect(checkAuthorization(root)).toEqual([]);
});

it('diagnoses a dynamic client page ID at its route declaration', () => {
  write(
    'client/settings.ts',
    `defineSystemSettingsRoutes([{componentLoader, authz:pageAccess(ids.x)}]);`,
  );
  expect(checkAuthorization(root)).toEqual([
    expect.objectContaining({
      code: 'PAGE_ID',
      message: expect.stringContaining('statically readable page ID'),
    }),
  ]);
});

it.each([
  [
    'server/chain.ts',
    `${settings} router.get('/',${admin},handler).get('/',${orders},handler);`,
    'ROUTE_SURFACE',
  ],
  [
    'server/same.ts',
    `${settings} router.get('/',${admin},${orders},handler);`,
    'ROUTE_SURFACE',
  ],
  [
    'server/loop.ts',
    `for(const check of [actionAccess('sales.orders','view'),pageAccess('orders')]) ctx.require(check);`,
    'SERVER_PAGE',
  ],
  [
    'client/portal.ts',
    `import manifest from '../package.json' with { type: 'json' };
    definePortalRoutes({manifest,routes:[{componentLoader:load,authz:actionAccess('sales.orders','view')}]});`,
    'ROUTE_SURFACE',
  ],
  [
    'client/portal.ts',
    `definePortalRoutes({id:'store',routes:[{name:'overview',componentLoader:load}]});`,
    'MISSING_AUTHZ',
  ],
  [
    'server/other.ts',
    `router.use('/orders/*',auth.required({scopedKeys:true}));const guard=authz.guard(actionAccess('sales.orders','edit'));router.put('/orders/:id',guard,handler);`,
    'HUMAN_ONLY',
  ],
  [
    'server/table.ts',
    `const {orders}=await ctx.policies(actionAccess('sales.orders','view'));const repo=tx.repository('invoices');repo.withPolicy(orders);`,
    'POLICY_TABLE',
  ],
  [
    'database/seeds/bad.ts',
    `defineDefaultAccessRule('one',{type:'resource',id:'sales.orders'}).scope('typo','orders',selection.recordAccess('allRecords'));`,
    'UNKNOWN_ACTION',
  ],

  [
    'server/page.ts',
    `import {page} from '../shared/access.js';authz.guard([page]);`,
    'SERVER_PAGE',
  ],
  [
    'server/page.ts',
    `ctx.require({resource:{type:'page',id:'orders'},action:'access'});`,
    'SERVER_PAGE',
  ],
  [
    'server/probe.ts',
    `ctx.can({resource:{type:'page',id:'orders'},action:'access'});`,
    'SERVER_PAGE',
  ],
  [
    'server/admin.ts',
    `authz.resources.define({id:'sales.orders',surface:'settings',title:'Sales',actions:{}});`,
    'RESOURCE_SURFACE',
  ],
  [
    'server/mixed.ts',
    `authz.resources.define({id:'admin',surface:'settings',title:'System',actions:{read:{title:'Read'}}});
 router.get('/x',authz.guard(actionAccess('admin','read')),()=>{});router.get('/x',authz.guard(actionAccess('sales.orders','view')),()=>{});`,
    'ROUTE_SURFACE',
  ],
  [
    'client/bad.ts',
    `defineAppRoutes([{children:[{name:'orders',componentLoader:load}]}]);`,
    'MISSING_AUTHZ',
  ],
  [
    'client/bad.ts',
    `defineSystemSettingsRoutes([{name:'group',authz:'skip',children:[]}]);`,
    'GROUP_AUTHZ',
  ],
  [
    'client/bad.ts',
    `defineAppRoutes([{componentLoader:load,authz:actionAccess('unknown','edit')}]);`,
    'UNKNOWN_RESOURCE',
  ],
  [
    'client/bad.ts',
    `defineAppRoutes([{componentLoader:load,authz:[actionAccess('sales.orders','typo')]}]);`,
    'UNKNOWN_ACTION',
  ],
  [
    'server/bad.ts',
    `authz.guard(actionAccess('ghost','read'));`,
    'UNKNOWN_RESOURCE',
  ],
  [
    'server/bad.ts',
    `ctx.require(actionAccess('sales.orders','typo'));`,
    'UNKNOWN_ACTION',
  ],
  [
    'server/bad.ts',
    `ctx.policy(actionAccess('orders','view'));`,
    'UNKNOWN_RESOURCE',
  ],
  [
    'server/bad.ts',
    `ctx.policies(actionAccess('sales.orders','delete'));`,
    'UNKNOWN_ACTION',
  ],
  [
    'server/bad.ts',
    `import {view} from '../shared/access.js'; const p=await ctx.policy(view);db.repository<Order>('invoices').withPolicy(p);`,
    'POLICY_TABLE',
  ],
  [
    'server/bad.ts',
    `authz.resources.define({id:'billing',title:'Billing',collections:{invoice:'invoices'},actions:{view:{title:'Read',scopes:[{slot:'invoice',on:'read'}]}}});const p=await ctx.policies(actionAccess('billing','view'));tx.repository('orders').withPolicy(p.invoice);`,
    'POLICY_TABLE',
  ],
  [
    'server/provider.ts',
    register.replace("page:'orders'", "page:'ghost'"),
    'UNKNOWN_PAGE',
  ],
  [
    'database/seeds/bad.ts',
    `definePermissionSet('reader').grant(actionAccess('ghost','view'));`,
    'UNKNOWN_RESOURCE',
  ],
  [
    'database/seeds/bad.ts',
    `const grants=[{resource:{type:'resource',id:'sales.orders'},actions:[{action:'publish'}]}];`,
    'UNKNOWN_ACTION',
  ],
  [
    'database/seeds/bad.ts',
    `definePermissionSet('reader').grant(actionAccess('sales.orders','view'),{scope:'bad'});`,
    'UNKNOWN_RECORD_ACCESS',
  ],
  [
    'database/seeds/bad.ts',
    `const grant={recordAccessKey:'ghost'};`,
    'UNKNOWN_RECORD_ACCESS',
  ],
  ['client/locales/zh-CN.ts', 'export default {};', 'MISSING_TRANSLATION'],
  [
    'client/locales/en-US.ts',
    "export default {title:'sales.orders'};",
    'MISSING_TRANSLATION',
  ],
  [
    'server/bad.ts',
    `router.post('/orders',auth.required({scopedKeys:true}),authz.guard(actionAccess('sales.orders','edit')),handler);`,
    'HUMAN_ONLY',
  ],
  ...['settings.add', 'compositeResources.define', 'ui.place'].map((method) => [
    'server/legacy.ts',
    `authz.${method}({});`,
    'DEPRECATED_API',
  ]),
])('diagnoses %s with %s as %s', (file, code, expected) => {
  write(file, code);
  expect(checkAuthorization(root)).toEqual([
    expect.objectContaining({
      code: expected,
      line: expect.any(Number),
      file: expect.any(String),
    }),
  ]);
});
