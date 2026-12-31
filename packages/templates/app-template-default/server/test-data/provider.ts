import {
  lstatSync,
  realpathSync,
  mkdirSync,
  writeFileSync,
  renameSync,
} from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { ServiceProvider } from '@nocobase/service-provider';
import type { Application } from '@nocobase/app-server/application';
import { loggingToken } from '@nocobase/app-server/logging';
import { databaseManagerToken } from '@nocobase/db';
import type { Knex } from 'knex';
import { notificationServiceToken } from '@nocobase/notification';
import { authorizationToken } from '@nocobase/app-plugin-authorization';
import { Fixtures, dates } from './fixtures.js';

export function assertPostgresTarget(
  mode: string,
  host: unknown,
  database: unknown,
  schema?: unknown,
) {
  if (
    host !== '127.0.0.1' ||
    database !== 'test_' + mode ||
    (schema ?? 'public') !== 'public'
  )
    throw new Error(
      'Test data requires dedicated loopback PostgreSQL database test_' + mode,
    );
}

function isolatedDatabase(app: Application, mode: string) {
  const { config, paths } = app;
  const port = config.get<number>('server.port');
  if (
    !port ||
    config.get('server.host') !== '127.0.0.1' ||
    config.get('app.publicOrigin') !== `http://127.0.0.1:${port}` ||
    config.get('app.sampleData')
  )
    throw new Error(
      'Test data requires a matching loopback origin and listener with samples disabled',
    );
  const root = paths.storage();
  const file = paths.storage('database.sqlite');
  if (
    basename(root) !== `test-${mode}` ||
    realpathSync(root) !== root ||
    config.get('drive.default') !== 'local' ||
    config.get('drive.disks.local.driver') !== 'fs' ||
    config.get('drive.disks.local.location') !== root ||
    config.get('database.default') !== 'main'
  )
    throw new Error(
      'Test data requires dedicated local test-' + mode + ' storage',
    );
  const dialect = config.get('database.connections.main.dialect');
  if (dialect === 'postgres') {
    assertPostgresTarget(
      mode,
      config.get('database.connections.main.host'),
      config.get('database.connections.main.database'),
      config.get('database.connections.main.schema'),
    );
  } else if (
    dialect !== 'sqlite' ||
    config.get('database.connections.main.filename') !== file ||
    !lstatSync(file).isFile() ||
    lstatSync(file).nlink !== 1
  )
    throw new Error('Test data requires its own database.sqlite');
  for (const service of ['jobs', 'queue', 'messageBroker']) {
    if ((config.get(service + '.default') ?? 'memory') !== 'memory')
      throw new Error('Test data requires local jobs and queue');
  }
  return dialect === 'postgres';
}

export default class TestDataProvider extends ServiceProvider<Application> {
  readonly name = 'app/test-data';
  override async ready() {
    const mode = this.app.config.get('app.testData');
    if (mode === undefined) return;
    if (mode !== 'quality' && mode !== 'perf')
      throw new Error('APP_TEST_DATA must be quality or perf');
    const started = Date.now();
    const postgres = isolatedDatabase(this.app, mode);
    const directory = this.app.paths.storage(
      mode === 'quality' ? 'quality' : 'performance',
    );
    mkdirSync(directory, { recursive: true });
    if (realpathSync(directory) !== directory)
      throw new Error('Test manifest directory must be local');
    const password = this.app.config.get<string>('users.initialAdmin.password');
    if (!password || password.length < 12 || password.length > 128)
      throw new Error(
        'Set a private INITIAL_ADMIN_PASSWORD (12–128 characters)',
      );
    const db = await this.app.container
      .resolve(databaseManagerToken)
      .connection('main')
      .client<Knex>();
    const templateId = 'fixture.reminder';
    const title = 'Fixture reminder title';
    this.app.container.resolve(notificationServiceToken).templates.register({
      id: templateId,
      contributor: 'fixtures',
      category: 'Reminders',
      name: 'Fixture reminder',
      trigger: 'Sample event',
      recipients: 'Owner',
      businessRule: 'Once',
      languagePolicy: 'English',
      channels: { 'in-app': 'on' },
      variables: [],
      sample: {},
      defaults: { 'en-US': { title: 'Reminder', body: 'Review the task.' } },
    });
    const data = await db.transaction(async (tx) => {
      const data = await Fixtures.open(
        tx,
        this.app.container
          .resolve(authorizationToken)
          .resources.list()
          .flatMap(({ id, actions }) =>
            Object.keys(actions).map((action) => id + '/' + action),
          )
          .sort(),
        postgres ? 'test_' + mode : undefined,
      );
      if (mode === 'quality') {
        const { quality } = await import('./quality/index.js');
        await quality(data, password, this.app);
        const schedule = await tx<{ id: string; key: string }>(
          'schedule_definitions',
        )
          .where('key', '@nocobase/app-plugin-agents:ArchivedConversationPurge')
          .first('id');
        if (schedule) data.values.scheduleId = schedule.id;
      } else {
        const { performanceData } = await import('./perf/index.js');
        performanceData(data);
      }
      const id = 'fixture-reminder-en';
      data.add(
        'notification_templates',
        {
          id,
          template_id: templateId,
          locale: 'en-US',
          channel_type: '*',
          title,
          revision: 1,
          updated_by: data.admin,
          ...dates,
        },
        {
          id,
          templateId,
          locale: 'en-US',
          channelType: '*',
          updatedBy: data.admin,
        },
      );
      data.values.templateId = templateId;
      data.values.dispatchId = 'notice-1';
      data.protected.push({
        entity: 'notification_templates',
        id,
        markers: [title],
        read: ['admin'],
        write: ['admin'],
        readBack: '/api/notifications/templates/' + templateId + '/preview',
        boundary: 'settings',
      });
      await data.save(tx, postgres);
      return data;
    });
    const publish = (name: string, value: unknown) => {
      const temp = join(directory, crypto.randomUUID());
      writeFileSync(temp, JSON.stringify(value) + '\n', {
        flag: 'wx',
        mode: 0o600,
      });
      renameSync(temp, join(directory, name));
    };
    for (const [key, bytes] of data.files) {
      const file = this.app.paths.storage(key);
      const dir = dirname(file);
      let parent = this.app.paths.storage();
      for (const part of dirname(key).split('/')) {
        parent = join(parent, part);
        mkdirSync(parent, { recursive: true });
        if (realpathSync(parent) !== parent)
          throw new Error('Test files require local storage');
      }
      const temp = join(dir, crypto.randomUUID());
      writeFileSync(temp, bytes, { flag: 'wx', mode: 0o600 });
      renameSync(temp, file);
    }
    if (mode === 'perf')
      publish('params.json', {
        params: data.values,
        paths: data.paths,
        missing: data.missing,
      });
    publish('manifest.json', data.manifest());
    this.app.container
      .resolve(loggingToken)
      .getLogger('test-data')
      .info(
        {
          directory,
          elapsedMs: Date.now() - started,
          counts: data.counts,
        },
        'Test data ready',
      );
  }
}
