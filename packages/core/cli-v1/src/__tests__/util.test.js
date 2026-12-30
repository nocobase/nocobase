/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

/* eslint-env jest */

const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const { colorizedDevLogEnv, createRunWithPrefixLabel } = require('../util')._test;

describe('cli-v1 util helpers', () => {
  test('colorizedDevLogEnv enables color for dev child output by default', () => {
    expect(colorizedDevLogEnv({})).toEqual({ FORCE_COLOR: '1' });
  });

  test('colorizedDevLogEnv keeps explicit FORCE_COLOR', () => {
    expect(colorizedDevLogEnv({ FORCE_COLOR: '3' })).toEqual({ FORCE_COLOR: '3' });
  });

  test('colorizedDevLogEnv removes inherited NO_COLOR so dev logs stay colored', () => {
    expect(colorizedDevLogEnv({ NO_COLOR: '1', TERM: 'dumb' })).toEqual({
      FORCE_COLOR: '1',
      TERM: 'dumb',
    });
  });

  test('createRunWithPrefixLabel colorizes prefixed output even when the parent disables colors', () => {
    expect(createRunWithPrefixLabel('client', 'cyan')).toBe('\u001b[36m[client]\u001b[39m');
  });
});

describe('cli-v1 initEnv module resolution', () => {
  let root;
  let project;
  let projectModules;
  let storage;
  let globalModules;
  let customModules;
  let entry;

  beforeEach(() => {
    root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'nocobase-cli-node-path-')));
    project = path.join(root, 'source');
    projectModules = path.join(project, 'node_modules');
    storage = path.join(root, 'storage');
    globalModules = path.join(root, 'pnpm-global', 'node_modules');
    customModules = path.join(root, 'custom', 'node_modules');
    entry = path.join(storage, '.app-dev', 'src', 'index.js');
    // A generated dev entry lives outside the project's node_modules ancestors.
    fs.mkdirSync(path.join(projectModules, '@nocobase', 'server'), { recursive: true });
    fs.mkdirSync(path.dirname(entry), { recursive: true });
    fs.writeFileSync(
      path.join(projectModules, '@nocobase', 'server', 'index.js'),
      "module.exports = 'project-server';",
    );
    fs.writeFileSync(entry, "process.stdout.write(require('@nocobase/server'));");
  });

  afterEach(() => {
    fs.rmSync(root, { recursive: true, force: true });
  });

  function runDevEntry(nodePath) {
    const env = {
      ...(process.platform === 'win32' ? { SystemRoot: process.env.SystemRoot } : {}),
      STORAGE_PATH: storage,
      TZ: 'UTC',
      DB_TIMEZONE: '+00:00',
      ...(nodePath === undefined ? {} : { NODE_PATH: nodePath }),
    };
    const script = `
      const { execFileSync } = require('child_process');
      const { initEnv } = require(process.argv[1]);
      initEnv();
      initEnv();
      const result = execFileSync(process.execPath, [process.argv[2]], { encoding: 'utf8' });
      process.stdout.write(JSON.stringify({ nodePath: process.env.NODE_PATH, result }));
    `;
    return JSON.parse(
      execFileSync(process.execPath, ['-e', script, require.resolve('../util'), entry], {
        cwd: project,
        env,
        encoding: 'utf8',
      }),
    );
  }

  test('resolves a sibling-storage dev entry without an inherited NODE_PATH', () => {
    expect(runDevEntry()).toEqual({ nodePath: projectModules, result: 'project-server' });
  });

  test('resolves a sibling-storage dev entry with pnpm and custom NODE_PATH entries', () => {
    const inherited = [globalModules, customModules].join(path.delimiter);
    expect(runDevEntry(inherited)).toEqual({
      nodePath: [globalModules, customModules, projectModules].join(path.delimiter),
      result: 'project-server',
    });
  });

  test('preserves an existing project path without appending duplicates', () => {
    const inherited = [globalModules, projectModules, customModules].join(path.delimiter);
    expect(runDevEntry(inherited)).toEqual({ nodePath: inherited, result: 'project-server' });
  });

  test('includes project modules when NODE_PATH is provided by dotenv', () => {
    fs.writeFileSync(path.join(project, '.env'), `NODE_PATH=${globalModules}\n`);
    expect(runDevEntry()).toEqual({
      nodePath: [globalModules, projectModules].join(path.delimiter),
      result: 'project-server',
    });
  });
});
