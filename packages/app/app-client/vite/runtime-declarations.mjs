import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

function packageRoot(file) {
  let dir = path.dirname(file);
  while (!existsSync(path.join(dir, 'package.json'))) {
    const parent = path.dirname(dir);
    if (parent === dir)
      throw new Error('Shared module has no owning package: ' + file);
    dir = parent;
  }
  return dir;
}

/** Emit the host's component types with their relative imports intact. */
export function componentDeclarations(root, sources) {
  const require = createRequire(path.join(root, 'package.json'));
  const ts = require('typescript');
  const roots = new Map();
  const files = [
    ...new Set(
      [...sources.values()].filter(
        (file) => path.isAbsolute(file) && /\.[cm]?tsx?$/u.test(file),
      ),
    ),
  ];
  for (const file of files) {
    const owner = packageRoot(file);
    if (!roots.has(owner)) {
      const name = JSON.parse(
        readFileSync(path.join(owner, 'package.json'), 'utf8'),
      ).name;
      roots.set(owner, owner === root ? 'app' : 'packages/' + name);
    }
  }
  const config = ts.readConfigFile(
    path.join(root, 'tsconfig.json'),
    ts.sys.readFile,
  );
  const options = ts.parseJsonConfigFileContent(
    config.config ?? {},
    ts.sys,
    root,
  ).options;
  const program = ts.createProgram(files, {
    ...options,
    noEmit: false,
    noEmitOnError: false,
    declaration: true,
    emitDeclarationOnly: true,
    declarationMap: false,
    isolatedDeclarations: false,
    incremental: false,
    composite: false,
    tsBuildInfoFile: undefined,
    rootDir: undefined,
    outDir: path.join(root, 'node_modules/.cache/runtime-module-types'),
  });
  const assets = new Map(),
    entries = new Map();
  for (const source of program.getSourceFiles()) {
    const owner = [...roots.keys()].find(
      (dir) =>
        source.fileName.startsWith(dir + path.sep) &&
        !path
          .relative(dir, source.fileName)
          .split(path.sep)
          .includes('node_modules'),
    );
    if (!owner) continue;
    const rel = path.relative(owner, source.fileName).split(path.sep).join('/');
    const location =
      'runtime-modules/types/' +
      roots.get(owner) +
      '/' +
      rel.replace(
        /(?:\.d)?\.(ts|tsx|mts|cts)$/u,
        (_suffix, ext) => '.d.' + (ext === 'tsx' ? 'ts' : ext),
      );
    if (source.isDeclarationFile) assets.set(location, source.text);
    else {
      const emitted = program.emit(
        source,
        (_out, content) => assets.set(location, content),
        undefined,
        true,
      );
      if (emitted.emitSkipped || !assets.has(location)) {
        const errors = emitted.diagnostics.map((d) =>
          ts.flattenDiagnosticMessageText(d.messageText, '\n'),
        );
        throw new Error(
          'Cannot emit shared declarations for ' +
            source.fileName +
            '\n' +
            errors.join('\n'),
        );
      }
    }
    entries.set(source.fileName, location);
  }
  return { assets, entries };
}
