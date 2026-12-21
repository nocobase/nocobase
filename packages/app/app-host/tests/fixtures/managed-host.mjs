// Load the real source CLI in the supervised process, without a second launcher process.
import { flushCompileCache } from 'node:module';
import { register } from 'tsx/esm/api';

register();
await import('../../src/cli.ts');
// The crash tests kill the process before Node can flush its cache at exit.
flushCompileCache();
