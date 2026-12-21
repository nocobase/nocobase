import path from 'node:path';
import {
  defineServerPlugin,
  type AppServerPlugin,
} from '@nocobase/app-server/plugins';

export { render, type RenderOptions } from './render.js';
export { inspect, type Inspection, type TemplateError } from './inspect.js';
export type { Formatter } from './formatters.js';

const plugin: AppServerPlugin = defineServerPlugin({
  baseDir: path.resolve(import.meta.dirname, '..'),
  packageName: '@nocobase/app-plugin-template-print',
});

export default plugin;
