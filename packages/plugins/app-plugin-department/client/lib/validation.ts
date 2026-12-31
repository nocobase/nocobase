/** Checks a department name the way the server does: required, at most 100 characters, without "/". */
export function nameProblem(name: string): string | undefined {
  const trimmed = name.trim();
  if (!trimmed) return 'validation.nameRequired';
  if (trimmed.length > 100) return 'validation.nameTooLong';
  if (trimmed.includes('/')) return 'errors.DEPARTMENT_NAME_INVALID';
  return undefined;
}
