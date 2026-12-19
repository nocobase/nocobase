export interface AccessCheck<T extends string = string> {
  readonly resource: { readonly type: T; readonly id: string };
  readonly action: string;
}

export function pageAccess(pageId: string): AccessCheck<'page'> {
  return { resource: { type: 'page', id: pageId }, action: 'access' };
}

export function actionAccess(
  resourceId: string,
  action: string,
): AccessCheck<'resource'> {
  return { resource: { type: 'resource', id: resourceId }, action };
}
