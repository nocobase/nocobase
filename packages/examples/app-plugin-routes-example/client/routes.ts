import {
  defineAppRoutes,
  pageAccess,
  defineSystemSettingsRoutes,
  SYSTEM_SETTINGS_CATEGORIES,
  type AppClientRouteContribution,
} from '@nocobase/app-client/plugins';
import {
  CircleCheckBig,
  FilePlus,
  FolderKanban,
  Library,
  Inbox,
  Plus,
  Send,
  Settings2,
} from 'lucide-react';

const workspaceList = () => import('./pages/workspace/workspace-list.js');
const libraryDocuments = () => import('./pages/library/library-documents.js');

const routes: AppClientRouteContribution = defineAppRoutes([
  {
    name: 'index',
    path: '/routes-example',
    auth: 'required',
    authz: pageAccess('index'),
    componentLoader: () => import('./pages/routes-example-page.js'),
  },
  {
    // A module with its own sidebar (`sidebar`): inside it the shell replaces the main menu with the children below,
    // Back above them, the primary action under Back and the settings page as a footer shortcut. The main menu keeps
    // this route as one entry.
    name: 'workspace',
    path: '/routes-workspace',
    auth: 'required',
    authz: pageAccess('workspace'),
    navigation: { title: 'workspaceTitle', icon: FolderKanban },
    breadcrumb: { title: 'workspaceTitle' },
    sidebar: {
      primaryAction: { routeId: 'workspace-new' },
      footerItems: [{ routeId: 'exampleSettings', icon: Settings2 }],
    },
    componentLoader: () => import('./pages/workspace/workspace-layout.js'),
    children: [
      {
        // A group without a path: a heading in the sidebar that adds no URL segment.
        name: 'workspace-requests',
        navigation: { title: 'workspaceGroup', order: 10 },
        children: [
          {
            name: 'workspace-inbox',
            path: 'inbox',
            navigation: {
              title: 'workspaceInbox',
              icon: Inbox,
              order: 10,
              badge: () => ({ count: 3 }),
            },
            componentLoader: workspaceList,
          },
          {
            name: 'workspace-mine',
            path: 'mine',
            navigation: { title: 'workspaceMine', icon: Send, order: 20 },
            componentLoader: workspaceList,
          },
          {
            name: 'workspace-done',
            path: 'done',
            navigation: {
              title: 'workspaceDone',
              icon: CircleCheckBig,
              order: 30,
            },
            componentLoader: workspaceList,
          },
        ],
      },
      {
        name: 'workspace-new',
        path: 'new',
        // Optional, so the primary action is not listed in the menu as well.
        navigation: {
          title: 'workspaceNew',
          icon: Plus,
          visibility: 'optional',
        },
        componentLoader: () => import('./pages/workspace/workspace-new.js'),
      },
      {
        name: 'workspace-request',
        path: ':requestId',
        breadcrumb: { title: 'workspaceRequestTitle' },
        componentLoader: () => import('./pages/workspace/workspace-request.js'),
      },
    ],
  },
  {
    // A module whose sidebar draws navigation from its data (`sidebar.contentLoader`): a folder tree and labels take the
    // place of the menu built from its children, while Back, the primary action and the footer shortcut stay the
    // shell's. The shell loads the content only once the viewer enters the library.
    name: 'library',
    path: '/routes-library',
    auth: 'required',
    authz: pageAccess('library'),
    navigation: { title: 'libraryTitle', icon: Library },
    breadcrumb: { title: 'libraryTitle' },
    sidebar: {
      primaryAction: { routeId: 'library-new' },
      footerItems: [{ routeId: 'exampleSettings', icon: Settings2 }],
      contentLoader: () => import('./pages/library/library-sidebar.js'),
    },
    componentLoader: () => import('./pages/library/library-layout.js'),
    children: [
      {
        name: 'library-new',
        path: 'new',
        navigation: {
          title: 'libraryNew',
          icon: FilePlus,
          visibility: 'optional',
        },
        componentLoader: () => import('./pages/library/library-new.js'),
      },
      {
        name: 'library-folder',
        path: 'folders/:folderId',
        breadcrumb: { title: 'libraryFolder' },
        componentLoader: libraryDocuments,
      },
      {
        name: 'library-label',
        path: 'labels/:labelId',
        breadcrumb: { title: 'libraryLabel' },
        componentLoader: libraryDocuments,
      },
    ],
  },
]);

/**
 * A settings page contributed by the plugin. It joins the built-in System category with `parent`; its path is
 * relative to `/settings`, so it opens at `/settings/routes-example`. The settings page has its own stable page grant.
 */
export const settingsRoutes: AppClientRouteContribution =
  defineSystemSettingsRoutes([
    {
      parent: SYSTEM_SETTINGS_CATEGORIES.system,
      name: 'exampleSettings',
      authz: pageAccess('settings.routesExample'),
      path: '/routes-example',
      navigation: {
        title: 'settingsTitle',
        description: 'settingsDescription',
      },
      breadcrumb: { title: 'settingsTitle' },
      componentLoader: () => import('./pages/routes-example-settings-page.js'),
    },
  ]);

export default routes;
