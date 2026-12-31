import { useTranslation } from '@nocobase/i18n/client';
import { useMemo } from 'react';
import type { PermissionEditorLabels } from '../components/permission-editor.js';

/** Every visible string of the permission editor, in the application's language. */
export function usePermissionEditorLabels(): PermissionEditorLabels {
  const { t, i18n } = useTranslation('@nocobase/app-plugin-authorization');
  return useMemo(() => {
    const format = new Intl.ListFormat(i18n.language, { type: 'conjunction' });
    const list = (items: readonly string[]): string => format.format(items);
    const k = (key: string, values?: Record<string, unknown>): string =>
      t(`settings.permissionEditor.${key}`, values);
    return {
      menusTab: k('menusTab'),
      objectsTab: k('objectsTab'),
      settingsTab: k('settingsTab'),
      noMenus: k('noMenus'),
      openView: (action) => k('openView', { action }),
      objectAction: (object, action) =>
        t('settings.review.ownerAction', { owner: object, action }),
      opensWith: (action) => k('opensWith', { action }),
      objects: k('objects'),
      search: k('search'),
      clearSearch: k('clearSearch'),
      noResults: k('noResults'),
      empty: k('empty'),
      objectColumn: k('objectColumn'),
      operationsColumn: k('operationsColumn'),
      otherGroup: k('otherGroup'),
      selectObject: (object) => k('selectObject', { object }),
      selectGroup: (group) => k('selectGroup', { group }),
      selectAll: k('selectAll'),
      quickAllHint: k('quickAllHint'),
      sameAsViewShort: k('sameAsViewShort'),
      objectsHint: k('objectsHint'),
      onlyEnabled: k('onlyEnabled'),
      sameAsView: (scope) => k('sameAsView', { scope }),
      sameAsObjectView: (object, scope) =>
        k('sameAsObjectView', { object, scope }),
      needsView: (object) => k('needsView', { object }),
      scopeFor: (action, scope) =>
        scope
          ? k('scopeForSlot', { action, scope })
          : k('scopeFor', { action }),
      managed: k('managed'),
      unsaved: t('settings.unsaved'),
      readOnly: t('settings.permissionReadOnlyHint'),
      unrestrictedTitle: k('unrestrictedTitle'),
      unrestrictedDescription: k('unrestrictedDescription'),
      confirmDisable: (actions, dependents) =>
        k('confirmDisable', {
          actions: list(actions),
          dependents: list(dependents),
          count: dependents.length,
        }),
      confirm: k('confirm'),
      confirmDisableTitle: k('confirmDisableTitle'),
      confirmRisky: (action) => k('confirmRisky', { action }),
      confirmRiskyMany: (actions) =>
        k('confirmRiskyMany', {
          actions: list(actions),
          count: actions.length,
        }),
      confirmRiskyTitle: k('confirmRiskyTitle'),
      confirmRiskyAction: k('confirmRiskyAction'),
      cancel: t('settings.cancel'),
      dismiss: k('dismiss'),
      opensEmpty: k('opensEmpty'),
      defaultsAdded: (actions) =>
        k('defaultsAdded', {
          actions: list(actions.map((text) => k('quoted', { text }))),
        }),
      adjustOperations: k('adjustOperations'),
      usedOn: (pages) => k('usedOn', { pages: list(pages) }),
      notOnPage: k('notOnPage'),
      missingPage: (pages) =>
        k('missingPage', {
          pages: list(pages.map((text) => k('quoted', { text }))),
        }),
      sensitive: k('sensitive'),
      highRisk: k('highRisk'),
      settingsPageColumn: k('settingsPageColumn'),
      settingsEntryColumn: k('settingsEntryColumn'),
      settingsActionsColumn: k('settingsActionsColumn'),
      enterPage: k('enterPage'),
      searchSettings: k('searchSettings'),
      settingsVisible: (pages) => k('settingsVisible', { pages: list(pages) }),
      settingsNoneVisible: k('settingsNoneVisible'),
      settingsPagesOpen: (visible, total) =>
        k('settingsPagesOpen', { visible, total }),
      publicPage: k('publicPage'),
      searchPages: k('searchPages'),
      onlyChecked: k('onlyChecked'),
      noMatchingPages: k('noMatchingPages'),
      toggleGroup: (group) => k('toggleGroup', { group }),
      usedOnLabel: k('usedOnLabel'),
      pageOpens: k('pageOpens'),
      pageClosed: k('pageClosed'),
      humanOnly: k('humanOnly'),
      lapsed: k('lapsed'),
      filterAll: k('filterAll'),
      filterEnabled: k('filterEnabled'),
      filterRisky: k('filterRisky'),
      filterWarnings: k('filterWarnings'),
      searchTab: k('searchTab'),
      undo: k('undo'),
      showIds: k('showIds'),
      noSettingsPageEntry: k('noSettingsPageEntry'),
      pageNotOpen: k('pageNotOpen'),
      openPage: k('openPage'),
      noPageNeeded: k('noPageNeeded'),
      pageMissingView: k('pageMissingView'),
      turnedOff: (actions, dependents) =>
        dependents.length
          ? k('turnedOffWith', {
              actions: list(actions),
              dependents: list(dependents),
              count: dependents.length,
            })
          : k('turnedOff', { actions: list(actions) }),
      lapsedHeading: k('lapsedHeading'),
      lapsedHint: k('lapsedHint'),
      removeLapsed: k('removeLapsed'),
      notice: (notice) => {
        switch (notice.kind) {
          case 'scope-reset':
            return k('noticeScopeReset', {
              actions: list(notice.actions),
              view: notice.view,
              count: notice.actions.length,
            });
          case 'auto-enabled':
            return k('noticeAutoEnabled', { actions: list(notice.actions) });
          case 'missing-requirement':
            return [
              k('noticeStaysOff', {
                actions: list(notice.blocked),
                count: notice.blocked.length,
              }),
              notice.actions.length
                ? k('noticeTurnOnFirst', {
                    actions: list(notice.actions),
                    count: notice.actions.length,
                  })
                : '',
              notice.managed.length
                ? k('noticeManagedRequirement', {
                    actions: list(notice.managed),
                    count: notice.managed.length,
                  })
                : '',
            ]
              .filter(Boolean)
              .join(' ');
          case 'managed-dependent':
            return k('noticeManagedDependent', {
              actions: list(notice.actions),
              count: notice.actions.length,
            });
        }
      },
    };
  }, [t, i18n.language]);
}
