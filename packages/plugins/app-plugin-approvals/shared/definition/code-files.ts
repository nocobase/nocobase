/**
 * Interface code (api.md section 2.1): the package files whose change needs the code permission (an extension's). The server
 * refuses such a change without it, and the designer explains why instead of offering one.
 */
const CODE_FILE =
  /^(?:steps\/[^/]+\.tsx|components\/.+|lib\/.+|hooks\/.+|hooks\.ts)$/;

export function isCodeFile(path: string): boolean {
  return CODE_FILE.test(path);
}

/**
 * Whether fixing a problem needs the code permission. A problem of the hooks or of compiling the interface
 * needs it wherever it points: a hook that fails to load, or a step that fails to compile, may name only `hooks/` or
 * `steps/`, which no file matches.
 */
export function problemNeedsCode(problem: {
  readonly code: string;
  readonly file: string;
}): boolean {
  return (
    problem.code.startsWith('HOOKS_') ||
    problem.code === 'UI_COMPILE' ||
    problem.code === 'UI_IMPORT' ||
    isCodeFile(problem.file)
  );
}
