// Runs the integration suites against real directory servers: a Samba Active Directory domain controller and
// OpenLDAP, from docker-compose.yml. Starts them in a disposable Compose project with random published ports, runs each
// suite on its own with the servers' addresses in the environment, and removes the project, its volumes and orphans
// afterwards. KEEP_TEST_LDAP=1 keeps the servers for inspection. Arguments are passed to Vitest; a test file argument
// narrows the run to that suite.
//
// With LDAP_TEST_AD_LDAPS_URL (and the other LDAP_TEST_AD_* variables and LDAP_TEST_CA_FILE) already set, no container
// starts: only the Active Directory suite runs, against the domain controller they name.
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const packageRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);
const composeFile = path.join(packageRoot, 'docker-compose.yml');
const project = `nocobase-auth-ldap-${randomBytes(4).toString('hex')}`;
const SUITES = [
  'tests/server/active-directory.test.ts',
  'tests/server/openldap.test.ts',
];

function run(command, args, { capture = false, env = process.env } = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: packageRoot,
      env,
      stdio: capture ? ['ignore', 'pipe', 'inherit'] : 'inherit',
    });
    let output = '';
    child.stdout?.on('data', (chunk) => {
      output += chunk;
    });
    child.on('error', reject);
    child.on('close', (code, signal) =>
      resolve({ code: code ?? 1, signal, output }),
    );
  });
}

async function compose(args, options) {
  const result = await run(
    'docker',
    ['compose', '--project-name', project, '--file', composeFile, ...args],
    options,
  );
  if (result.code !== 0)
    throw new Error(
      `docker compose ${args.join(' ')} exited with ${result.code}`,
    );
  return result.output;
}

async function publishedPort(service, port) {
  const output = await compose(['port', service, String(port)], {
    capture: true,
  });
  const match = /:(\d+)\s*$/u.exec(output.trim());
  if (!match)
    throw new Error(`No published port for ${service}:${port}: ${output}`);
  return match[1];
}

const vitestArguments = process.argv.slice(2);
const requested = vitestArguments.filter((argument) =>
  argument.endsWith('.test.ts'),
);
const suites = requested.length
  ? SUITES.filter((suite) => requested.some((file) => suite.endsWith(file)))
  : SUITES;
const passThrough = vitestArguments.filter(
  (argument) => !argument.endsWith('.test.ts'),
);

/** Runs each suite on its own, like the database integration suites: each starts its own application. */
async function runSuites(list, environment) {
  let code = 0;
  for (const suite of list) {
    console.error(`[auth-ldap] Running ${suite}.`);
    const result = await run(
      'pnpm',
      [
        'exec',
        'vitest',
        'run',
        suite,
        '--reporter=verbose',
        '--maxWorkers=1',
        ...passThrough,
      ],
      { env: environment },
    );
    if (result.code !== 0) code = result.code;
  }
  return code;
}

let exitCode = 0;
if (process.env.LDAP_TEST_AD_LDAPS_URL) {
  console.error(
    `[auth-ldap] Using the domain controller at ${process.env.LDAP_TEST_AD_LDAPS_URL}; no container starts.`,
  );
  exitCode = await runSuites(
    suites.filter((suite) => suite.endsWith('active-directory.test.ts')),
    process.env,
  );
} else
  try {
    console.error(`[auth-ldap] Starting the directory servers (${project}).`);
    await compose(['run', '--rm', 'certs']);
    await compose(['up', '--detach', '--wait', 'samba', 'openldap']);
    const directory = await mkdtemp(path.join(tmpdir(), 'nocobase-auth-ldap-'));
    const caFile = path.join(directory, 'ca.pem');
    await writeFile(
      caFile,
      await compose(['exec', '-T', 'samba', 'cat', '/certs/ca.pem'], {
        capture: true,
      }),
    );
    const environment = {
      ...process.env,
      LDAP_TEST_CA_FILE: caFile,
      LDAP_TEST_AD_LDAP_URL: `ldap://127.0.0.1:${await publishedPort('samba', 389)}`,
      LDAP_TEST_AD_LDAPS_URL: `ldaps://127.0.0.1:${await publishedPort('samba', 636)}`,
      LDAP_TEST_AD_BASE_DN: 'DC=corp,DC=example,DC=test',
      LDAP_TEST_AD_ADMIN_DN:
        'CN=Administrator,CN=Users,DC=corp,DC=example,DC=test',
      LDAP_TEST_AD_ADMIN_PASSWORD: 'Adm1n-Test-Passw0rd',
      LDAP_TEST_AD_UPN_SUFFIX: 'corp.example.test',
      LDAP_TEST_OPENLDAP_URL: `ldap://127.0.0.1:${await publishedPort('openldap', 389)}`,
      LDAP_TEST_OPENLDAP_BASE_DN: 'dc=example,dc=test',
      LDAP_TEST_OPENLDAP_ADMIN_DN: 'cn=admin,dc=example,dc=test',
      LDAP_TEST_OPENLDAP_ADMIN_PASSWORD: 'admin-test-password',
    };
    exitCode = await runSuites(suites, environment);
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    exitCode = 1;
  } finally {
    if (process.env.KEEP_TEST_LDAP === '1')
      console.error(`[auth-ldap] Keeping ${project} for inspection.`);
    else
      await compose(['down', '--volumes', '--remove-orphans']).catch(
        () => undefined,
      );
  }
process.exitCode = exitCode;
