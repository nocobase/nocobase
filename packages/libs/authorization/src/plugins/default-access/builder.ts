import type { ResourceReference } from '../../core/resources.js';
import {
  COMPOSITE_RESOURCE_TYPE,
  type CompositeResourceActions,
  type CompositeResourceReference,
} from '../../core/composite.js';
import type { RecordSelection } from '../../core/selection.js';
import { appendRuleAction } from '../internal/rules.js';
import type { DefaultAccessRule } from './model.js';

export class DefaultAccessRuleBuilder<A extends CompositeResourceActions> {
  constructor(
    private readonly resource:
      CompositeResourceReference<A> | ResourceReference,
    private readonly definition: DefaultAccessRule,
  ) {}

  scope<N extends keyof A & string>(
    action: N,
    scopeKey: keyof A[N] & string,
    selection: RecordSelection,
  ): DefaultAccessRuleBuilder<A> {
    if ('scope' in this.resource) this.resource.scope(action, scopeKey);
    else if (!action || !scopeKey)
      throw new TypeError('A rule needs an action and a scope key');
    return new DefaultAccessRuleBuilder(this.resource, {
      ...this.definition,
      actions: appendRuleAction(this.definition.actions, {
        action,
        scopeKey,
        selection,
      }),
    });
  }

  build(): DefaultAccessRule {
    return structuredClone(this.definition);
  }
}

export function defineDefaultAccessRule<A extends CompositeResourceActions>(
  key: string,
  resource: CompositeResourceReference<A> | ResourceReference,
): DefaultAccessRuleBuilder<A> {
  if (!key) throw new TypeError('A rule needs a key');
  return new DefaultAccessRuleBuilder(resource, {
    key,
    resource:
      'name' in resource
        ? { type: COMPOSITE_RESOURCE_TYPE, id: resource.name }
        : { type: 'resource', id: resource.id },
    actions: [],
  });
}
