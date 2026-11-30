import { tempDir, removeDir } from './helpers.ts';

export default function setup(): () => void {
  // Share Node's compile cache across the real CLI, daemon and worker subprocesses in this run.
  const previous = process.env.NODE_COMPILE_CACHE;
  const directory = tempDir('runner-test-compile-');
  process.env.NODE_COMPILE_CACHE = directory;
  return () => {
    if (previous === undefined) delete process.env.NODE_COMPILE_CACHE;
    else process.env.NODE_COMPILE_CACHE = previous;
    removeDir(directory);
  };
}
