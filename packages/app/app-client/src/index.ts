export {
  getAvatarInitials,
  type AvatarInitialsOptions,
} from './avatar-initials.js';
export {
  watchReadiness,
  type RealtimeReadiness,
  type ReadinessOptions,
} from './realtime-readiness.js';
export { refreshRealtimeQueries } from './realtime-query.js';
export { createUuid } from './create-uuid.js';
export { copyText, type CopyTextOptions } from './copy-text.js';
export {
  apiClientToken,
  ClientApplication,
  createApp,
  realtimeClientToken,
  type ClientApplicationOptions,
  type ClientApplicationRenderConfigFactory,
} from './application.js';
export {
  AppClientProviders,
  AppClientRoot,
  type AppClientProvidersProps,
  type AppClientRootProps,
} from './app-client.js';
export { ClientApplicationContext } from './application-context.js';
export { resolveAppBase, resolveAppUrl, resolveAssetUrl } from './client.js';
export {
  ApiClientError,
  buildFindManyOptions,
  createApiClient,
  type ApiClient,
  type ApiJsonRequestOptions,
  type ApiRequestOptions,
  type CreateApiClientOptions,
  type RemoteFindManyOptions,
  type RemoteFindManyOptionsJson,
  type RemoteRepository,
  type RemoteRepositoryQuery,
} from '@nocobase/api-client';
export {
  useApiClient,
  useClientApplication,
  useHasRoute,
  useHeaderActions,
  useService,
  useUserMenuItems,
} from './hooks.js';
export {
  PageBreadcrumbProvider,
  usePageBreadcrumb,
  usePageBreadcrumbLevels,
  type PageBreadcrumbLevel,
} from './page-breadcrumb.js';
export {
  UnsavedChangesContext,
  useGuardedClose,
  useUnsavedChanges,
  useUnsavedChangesGuard,
  type UnsavedChangesGuard,
  type UnsavedChangesScope,
} from './unsaved-changes.js';
export {
  resolveToaster,
  toasterToken,
  errorToastOptions,
  useToaster,
  type ToastAction,
  type Toaster,
  type ToastOptions,
  type ToastType,
} from './toaster.js';
export type {
  RealtimeClient,
  RealtimeSubscription,
  RealtimeSubscriptionState,
  RealtimeConnectionState,
  RealtimeWatchOptions,
  RealtimeErrorEvent,
  RealtimeEvent,
  RealtimeListener,
} from '@nocobase/realtime/client';
export {
  createAppClientConfig,
  defineAppConfig,
  defaultAppConfigs,
  type AppConfigFactory,
  defineAppClientRenderConfig,
  normalizeAppClientBasename,
  type AppClientConfig,
  type AppClientConfigContext,
  type AppClientConfigFactory,
  type AppClientConfigMap,
  type AppClientConfigPrimitive,
  type AppClientConfigValue,
  type AppClientPublicConfig,
  type AppClientReactProvider,
  type AppClientRenderConfig,
} from './config.js';
export type {
  PublicAppConfig,
  PublicConfigPath,
  PublicConfigValue,
} from './public-config.js';
export {
  createAppI18nRuntime,
  readStoredLocale,
  writeStoredLocale,
  type AppClientLocaleContribution,
  type CreateAppI18nRuntimeOptions,
} from './i18n.js';
export { APP_CLIENT_NAMESPACE } from './namespace.js';
export { default as appClientLocales } from './locales/index.js';
export {
  applyUserMenuItemOverrides,
  defineUserMenuItemOverrides,
  defineUserMenuItems,
  resolveUserMenuItems,
  type AppClientRegisteredUserMenuItem,
  type AppClientUserMenuItemDefinition,
  type AppClientUserMenuItemOverride,
  type AppClientUserMenuItemProps,
  type AppClientUserMenuItems,
} from './user-menu-items.js';
export {
  AppAsideOutlet,
  AppLayoutProviders,
  defineLayoutExtensions,
  useLayoutExtensions,
  type AppClientLayoutExtensionDefinition,
  type AppClientLayoutExtensions,
  type AppClientRegisteredLayoutExtension,
} from './layout-extensions.js';
export {
  applyClientRouteComponentOverrides,
  applyHeaderActionOverrides,
  badgeCount,
  defineAppRoutes,
  defineHeaderActionOverrides,
  defineHeaderActions,
  defineClientPlugin,
  defineClientPlugins,
  defineClientReactProviders,
  defineClientRouteComponentOverrides,
  defineClientSourceExtension,
  definePersonalSettingsRoutes,
  defineSettingsCategories,
  defineSystemSettingsRoutes,
  isPersonalSettingsRoute,
  isSystemSettingsRoute,
  PERSONAL_SETTINGS_CATEGORIES,
  PERSONAL_SETTINGS_ROUTE_PATH,
  resolveAppClientContributions,
  resolveHeaderActions,
  SYSTEM_SETTINGS_CATEGORIES,
  SYSTEM_SETTINGS_ROUTE_PATH,
} from './plugins.js';
export type {
  AppClientAppRoutesContribution,
  AppClientRouteContributionOptions,
  AppClientBadge,
  AppClientBadgeHook,
  AppClientBadgeTone,
  AppClientHeaderActionDefinition,
  AppClientHeaderActionOverride,
  AppClientHeaderActions,
  AppClientRegisteredHeaderAction,
  AppClientPersonalSettingsRoutesContribution,
  AppClientSystemSettingsRoutesContribution,
  AppClientRouteSurface,
  AppClientSettingsRouteSurface,
  AppClientContribution,
  AppClientContributions,
  AppClientContributionSource,
  AppClientLocales,
  AppClientPluginContributions,
  AppClientPluginDefinition,
  AppClientPluginFactory,
  AppClientPluginRegistration,
  AppClientPlugins,
  AppClientReactProviderDefinition,
  AppClientReactProviderLayer,
  AppClientReactProviders,
  AppClientRegisteredReactProvider,
  AppClientRegisteredRoute,
  AppClientRegisteredServiceProvider,
  AppClientRouteAuth,
  AppClientRouteAuthz,
  AppClientRouteAuthzCheck,
  AppClientRouteComponentLoader,
  AppClientRouteComponentModule,
  AppClientRouteComponentOverrideDefinition,
  AppClientRouteContribution,
  AppClientRouteDefinition,
  AppClientRoutePageDefinition,
  AppClientRouteGroupDefinition,
  AppClientRoutes,
  AppClientServiceProviders,
  AppClientNavigationVisibility,
  AppClientRouteIcon,
  AppClientRouteNavigation,
  AppClientRoutePresentation,
  AppClientRoutePresentationKind,
  ClientServiceProviderConstructor,
  ClientServiceProviderContext,
  ResolveAppClientContributionsOptions,
  ResolvedAppClientContributions,
  AppClientSettingsCategoryOverride,
  AppClientSettingsCategoryOverrides,
  PersonalSettingsCategory,
  SystemSettingsCategory,
} from './plugins.js';

export { useOverlayBackDismiss } from './overlay-back-stack.js';
export { NavigationGuardProvider } from './navigation-guard-provider.js';
export {
  isOverlayEntryChange,
  NavigationGuardContext,
  overlayEntryDepth,
  overlayEntryState,
  useNavigationGuard,
  type NavigationAttempt,
  type NavigationGuard,
} from './navigation-guard.js';

export {
  useRealtimeTopic,
  useRealtimeReadiness,
  useRealtimeRefresh,
  useRealtimeConnectionState,
  createRealtimeRefresh,
  type UseRealtimeTopicOptions,
  type UseRealtimeRefreshOptions,
  type RealtimeRefresh,
  type RealtimeRefreshOptions,
  type RealtimeRefreshSnapshot,
  type UseRealtimeRefreshResult,
} from './realtime.js';
export {
  resolveListState,
  listStateShowsData,
  type ListState,
  type ListSnapshot,
} from './list-state.js';

export {
  SubmissionController,
  deriveSubmissionKey,
  PendingSubmissionError,
  SubmissionTimeoutError,
  useSubmission,
  type Submission,
  type SubmissionOptions,
  type SubmissionStorage,
} from './submission.js';

export {
  FormFeedback,
  formFeedbackErrors,
  normalizeFormFieldPath,
  type FormFeedbackMessages,
  type FormFeedbackField,
  type FormFeedbackError,
  type FormFeedbackState,
  type FormFeedbackAttempt,
  type FormFeedbackViolation,
  type FormFeedbackOptions,
} from './form-feedback.js';
export {
  AppLocalePreferenceContext,
  type AppLocalePreference,
} from './locale-preference.js';
export {
  usePendingFeedback,
  type PendingFeedback,
} from './pending-feedback.js';
export {
  RouteChildPageHostContext,
  RouteOverlayContext,
  RouteOverlayHostContext,
  type RouteChildPageHostConfig,
  type RouteChildPageHostValue,
  type RouteOverlayContextValue,
  type RouteOverlayHostConfig,
  type RouteOverlayHostValue,
} from './route-containers.js';
export {
  PersonalSettingsBackground,
  PersonalSettingsDialogRoutes,
} from './personal-settings-router.js';
export { usePersonalSettingsNavigation } from './personal-settings-navigation.js';
