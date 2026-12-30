// Runs the integration suites against real directory servers: a Samba Active Directory domain controller and
// OpenLDAP, from docker-compose.yml. Starts them in a disposable Compose project with random published ports, runs each
// suite on its own with the servers' addresses in the environment, and removes the project, its volumes and orphans
// afterwards. KEEP_TEST_LDAP=1 keeps the servers for inspection. Arguments are passed to Vitest; a test file argument
// narrows the run to that suite.
//
// With LDAP_TEST_AD_LDAPS_URL (and the other LDAP_TEST_AD_* variables and LDAP_TEST_CA_FILE) already set, no container
// starts: only the Active Directory suite runs, against the domain controller they name, after the variables are
// checked: all of them set, an ldaps:// and an ldap:// URL without credentials, a readable CA file. Use a disposable
// test domain and an administrator restricted to it; the run removes what it creates unless LDAP_TEST_KEEP_ENTRIES=1.
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { X509Certificate } from 'node:crypto';
import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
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
  'tests/server/client-certificate.test.ts',
  'tests/server/user-sync-directories.test.ts',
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

/** The problems of an external domain controller's variables; empty when the run may start. */
async function externalProblems(env) {
  const problems = [];
  for (const name of [
    'LDAP_TEST_AD_LDAPS_URL',
    'LDAP_TEST_AD_LDAP_URL',
    'LDAP_TEST_AD_BASE_DN',
    'LDAP_TEST_AD_ADMIN_DN',
    'LDAP_TEST_AD_ADMIN_PASSWORD',
    'LDAP_TEST_AD_UPN_SUFFIX',
    'LDAP_TEST_CA_FILE',
  ])
    if (!env[name]) problems.push(`${name} is not set.`);
  for (const [name, protocol] of [
    ['LDAP_TEST_AD_LDAPS_URL', 'ldaps:'],
    ['LDAP_TEST_AD_LDAP_URL', 'ldap:'],
  ]) {
    if (!env[name]) continue;
    let url;
    try {
      url = new URL(env[name]);
    } catch {
      problems.push(`${name} is not a URL.`);
      continue;
    }
    if (
      url.protocol !== protocol ||
      !url.hostname ||
      url.username ||
      url.password ||
      (url.pathname && url.pathname !== '/') ||
      url.search ||
      url.hash
    )
      problems.push(
        `${name} must be a ${protocol}// URL made of a host and an optional port.`,
      );
  }
  if (env.LDAP_TEST_CA_FILE)
    try {
      new X509Certificate(await readFile(env.LDAP_TEST_CA_FILE));
    } catch {
      problems.push(
        'LDAP_TEST_CA_FILE cannot be read as a PEM or DER certificate.',
      );
    }
  if (
    env.LDAP_TEST_AD_PLAIN_BIND !== undefined &&
    !['accepted', 'refused'].includes(env.LDAP_TEST_AD_PLAIN_BIND)
  )
    problems.push('LDAP_TEST_AD_PLAIN_BIND must be accepted or refused.');
  return problems;
}

let exitCode = 0;
if (suites.length === 0) {
  console.error(
    `[auth-ldap] No integration suite matches ${requested.join(', ')}.`,
  );
  exitCode = 1;
} else if (process.env.LDAP_TEST_AD_LDAPS_URL) {
  const problems = await externalProblems(process.env);
  const unsupported = suites.filter(
    (suite) => !suite.endsWith('active-directory.test.ts'),
  );
  if (requested.length && unsupported.length)
    problems.push(
      `Against an external domain controller only active-directory.test.ts runs, not ${unsupported.join(', ')}.`,
    );
  if (problems.length) {
    for (const problem of problems) console.error(`[auth-ldap] ${problem}`);
    exitCode = 1;
  } else {
    console.error(
      `[auth-ldap] Using the domain controller at ${process.env.LDAP_TEST_AD_LDAPS_URL}; no container starts.`,
    );
    exitCode = await runSuites(
      ['tests/server/active-directory.test.ts'],
      process.env,
    );
  }
} else
  try {
    console.error(`[auth-ldap] Starting the directory servers (${project}).`);
    await compose(['run', '--rm', 'certs']);
    await compose([
      'up',
      '--detach',
      '--wait',
      'samba',
      'openldap',
      'openldap-mtls',
    ]);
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
      LDAP_TEST_MTLS_URL: `ldap://127.0.0.1:${await publishedPort('openldap-mtls', 389)}`,
      LDAP_TEST_MTLS_LDAPS_URL: `ldaps://127.0.0.1:${await publishedPort('openldap-mtls', 636)}`,
    };
    // The client certificates the mutual-TLS server is tested with.
    for (const [variable, file] of [
      ['LDAP_TEST_CLIENT_CERT_FILE', 'client.pem'],
      ['LDAP_TEST_CLIENT_KEY_FILE', 'client.key'],
      ['LDAP_TEST_ROGUE_CERT_FILE', 'rogue-client.pem'],
      ['LDAP_TEST_ROGUE_KEY_FILE', 'rogue-client.key'],
    ]) {
      environment[variable] = path.join(directory, file);
      await writeFile(
        environment[variable],
        await compose(
          [
            'exec',
            '-T',
            'openldap-mtls',
            'cat',
            `/container/service/slapd/assets/certs/${file}`,
          ],
          { capture: true },
        ),
      );
    }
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
