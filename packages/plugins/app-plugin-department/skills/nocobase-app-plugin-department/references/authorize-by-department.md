# Grant contract access

In the role editor, grant the relevant contracts action and choose My department (department.myDepartment) or My department and below (department.myDepartmentAndBelow). The first includes every current assignment, the second also includes descendants. Add Records I own for independent owner access. Test with a peer, a child department member and an unrelated account.

The wildcard scope applies to registered main-database resources with a static departmentId scalar. The resource and authorization plugin determine available scopes. There is no business table allowlist. Switch affected roles before renaming or dropping the field or scoped requests will be denied. Scope calculation errors must deny access. Redirected historical IDs follow the receiving department, sealed IDs grant no department access. Never use a browser filter as authorization.
