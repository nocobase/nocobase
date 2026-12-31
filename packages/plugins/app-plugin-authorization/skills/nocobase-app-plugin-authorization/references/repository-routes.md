# Protect Repository routes

Use `defineRepositoryApiRoutes` for simple, single-collection CRUD. Declare only the methods callers need and a restrictive static policy. Authenticate the isolated router, then mount `authz.database.authorizeRepository` ahead of generated handlers. The resource reference comes from `authz.resources.define` with `collection: 'orders'`. Use the exposure name for `repository`.

```ts
routes.use('*', auth.required({ scopedKeys: true }));
routes.use(
  '*',
  authz.database.authorizeRepository({
    repository: 'orders',
    resource: viewOrders.resource,
    actions: {
      findMany: 'view',
      findOne: 'view',
      count: 'view',
      createOne: 'create',
    },
  }),
);
routes.route('/', await orderRoutes.createRouter(app));
```

Here `orderRoutes` is the generated contribution. Map every exposed method to an action with the right database operation. The middleware narrows the static policy. Never expose system tables, and give each method behind a shared scoped-key opt-in its own action, with the `risk` it deserves.

## Use custom handlers for workflows

For multiple slots, persisted-state conditions, side effects or custom responses, authenticate and call `authz.guard(submit)` before `describeRoute` and `apiValidator`. After validation use the [quote bindings](fluent-registration.md#choose-the-binding) with `submit = actionAccess('sales.quotes', 'submit')`.

```ts
const { quote, project } = await c.var.authz.policies(submit);
await db.transaction(async (tx) => {
  const quotes = tx.repository<QuoteRow>('quotes').withPolicy(quote);
  const projects = tx.repository<ProjectRow>('projects').withPolicy(project);
  const draft = await quotes.findOne({
    filter: { id: quoteId, status: 'draft' },
  });
  if (!draft) throw quoteNotFound();
  const parent = await projects.findOne({ filter: { id: draft.projectId } });
  if (!parent) throw projectNotFound();
  await submitDraft(quotes, draft.id);
});
```

Ensure the necessary read fields are available and pass the bound repository into the service. Apply the state predicate again on write. For creation, validate referenced rows under their own read slots and use the create policy for the insert. Check both allowed and rejected targets, hidden fields and rollback after a failed operation.
