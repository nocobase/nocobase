---
'@nocobase/app-server': minor
'@nocobase/app-client': minor
'@nocobase/app-cli': minor
'@nocobase/app-testing': minor
'@nocobase/app-plugin-users': minor
'@nocobase/app-template-default': minor
'@nocobase/app-skills': minor
---

An application can take over a page or an API route a plugin provides by ejecting it. `nocobase plugin eject <package> <unit...>` copies the unit's source from the installed plugin into `client/overrides/<package>/` or `server/overrides/<package>/`, at the path it has in the plugin, and regenerates the registration modules `client/overrides/index.ts` and `server/overrides/index.ts`. `--list` shows what a plugin lets an application eject, `--status` says which copies have upstream changes after a plugin upgrade, `--merged` records a merged copy, `--check` verifies the directories against the registrations, `--sync` regenerates the registrations, and `--remove` gives a unit back to the plugin.

The server runtime definition accepts `apiRouteOverrides`: each listed route replaces the plugin endpoint with the same method and path in place, so matching order does not change. Start fails when an override matches no plugin endpoint, when it registers anything but its endpoints, and when an endpoint is overridden twice; a duplicate of a plugin's route outside `apiRouteOverrides` stays an error. `Application#overriddenApiRoutes` lists what was replaced. A client route component override can keep the route's dialog, drawer or child-page presentation with `presentation: 'inherit'`.

User management is the first plugin whose pages and routes can be ejected. The Users list and the user form are thin pages built from hooks and components the plugin now exports (`useUsersList`, `UsersTable`, `useUserForm`, `UserFormFrame` and the cells, filters and fields they compose), and each endpoint of the `users` resource is one route file built from `@nocobase/app-plugin-users/server/route-kit`. An application's copy can add a field to the list, the form and the endpoints in a few lines, saved in the same request and transaction as the rest of the user. The plugin's client is published as TypeScript source with declarations and the package ships its server source. An anonymous request to a path under `/api/users/` that no route answers is now `404` instead of `401`; existing endpoints still answer `401`.

The Default template wires both registration modules into its runtime definitions and tests that every overridden route still requires sign-in and that the overrides directories match their registrations. `@nocobase/app-testing` adds `requestOverriddenApiRoutesAnonymously()` and an `application` option of `renderWithApp()` that loads the application's own translations. The application, upgrade, plugin development and Users Skills describe the workflow, with a worked example of adding a field to user management.
