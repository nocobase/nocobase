import { existsSync, readFileSync, readdirSync } from 'node:fs';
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
  // Deployed applications prune development dependencies, including @types/react.
  // Resolve the public packages in the build host and ship the declaration
  // graph used by these entry points with the application.
  const external = new Map();
  for (const source of sources.values()) {
    if (path.isAbsolute(source)) continue;
    const resolved = ts.resolveModuleName(
      source,
      path.join(root, 'client/index.tsx'),
      options,
      ts.sys,
    ).resolvedModule;
    if (resolved && /\.d\.[cm]?ts$/u.test(resolved.resolvedFileName))
      external.set(source, resolved.resolvedFileName);
  }
  const program = ts.createProgram([...files, ...external.values()], {
    ...options,
    types: [],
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
  // Follow imports from emitted declarations. Implementation-only imports
  // (including server types pulled in by a component) are outside the SDK.
  const dependencyPaths = new Map();
  const queue = new Set(external.values());
  function follow(file, content) {
    const info = ts.preProcessFile(content, true, true);
    for (const { fileName: name } of info.importedFiles) {
      const match = ts.resolveModuleName(
        name,
        file,
        options,
        ts.sys,
      ).resolvedModule;
      if (!match) continue;
      const absolute = match.resolvedFileName;
      if (
        !absolute.includes(path.sep + 'node_modules' + path.sep) ||
        !/\.d\.[cm]?ts$/u.test(absolute)
      )
        continue;
      queue.add(absolute);
      if (
        !name.startsWith('.') &&
        !path.isAbsolute(name) &&
        !dependencyPaths.has(name)
      )
        dependencyPaths.set(name, absolute);
    }
    for (const ref of info.referencedFiles) {
      const absolute = path.resolve(path.dirname(file), ref.fileName);
      if (
        absolute.includes(path.sep + 'node_modules' + path.sep) &&
        /\.d\.[cm]?ts$/u.test(absolute) &&
        existsSync(absolute)
      )
        queue.add(absolute);
    }
  }
  for (const [file, location] of entries) follow(file, assets.get(location));
  for (const file of queue) {
    const pieces = file.split(path.sep);
    const start = pieces.lastIndexOf('node_modules');
    if (start < 0) continue;
    const end = start + (pieces[start + 1].startsWith('@') ? 3 : 2);
    const prefix = 'runtime-modules/types/dependencies/';
    const location = prefix + pieces.slice(start + 1).join('/');
    const dir = pieces.slice(0, end).join(path.sep);
    const dest = prefix + pieces.slice(start + 1, end).join('/') + '/';
    if (!assets.has(dest + 'package.json')) {
      const {
        name,
        type,
        types,
        typings,
        typesVersions,
        exports: packageExports,
        main,
      } = JSON.parse(readFileSync(path.join(dir, 'package.json'), 'utf8'));
      assets.set(
        dest + 'package.json',
        JSON.stringify({
          name,
          type,
          types,
          typings,
          typesVersions,
          exports: packageExports,
          main,
        }),
      );
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        if (
          entry.isFile() &&
          /^(?:licen[cs]e|notice|copyright)(?:[.-]|$)/iu.test(entry.name)
        )
          assets.set(
            dest + entry.name,
            readFileSync(path.join(dir, entry.name), 'utf8'),
          );
      }
    }
    const content = readFileSync(file, 'utf8');
    if (assets.has(location) && assets.get(location) !== content)
      throw new Error('Incompatible public declaration versions: ' + location);
    entries.set(file, location);
    assets.set(location, content);
    follow(file, content);
  }
  for (const [source, file] of [...dependencyPaths, ...external]) {
    const entry = entries.get(file);
    if (entry) entries.set(source, entry);
  }
  return { assets, entries };
}
