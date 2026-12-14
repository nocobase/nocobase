/**
 * A controlled role editor. Page access: a tree of checkboxes that decides which pages a role opens, with the number
 * of operations each page's objects allow and the operations a page turns on by default. Operations: a list of
 * objects beside the selected object's actions, where each action and its data scope is set once for every page that
 * uses the object. System settings: None, View or Manage per settings page, or action by action. Hosts add tabs of
 * their own, such as Members. The host owns the catalog, loading, Save and persistence; this component only edits the
 * draft it is given.
 */
import {
  BlocksIcon,
  BriefcaseBusinessIcon,
  CircleCheckIcon,
  ChevronDownIcon,
  InfoIcon,
  LayoutGridIcon,
  LockIcon,
  SlidersHorizontalIcon,
  SearchIcon,
  TriangleAlertIcon,
  XIcon,
} from 'lucide-react';
import {
  Fragment,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';
import { cn } from 'cn';
import { Button } from '#components/ui/button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '#components/ui/alert-dialog';
import { Checkbox } from '#components/ui/checkbox';
import {
  Popover,
  PopoverContent,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from '#components/ui/popover';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '#components/ui/input-group';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '#components/ui/select';
import { Switch } from '#components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '#components/ui/tabs';
import {
  applyQuickSet,
  applyQuickSetMany,
  quickSelection,
  quickSetManyRemovals,
  enableDefaults,
  menuActionCount,
  menuLeaves,
  pageAccessGaps,
  settingsLevel,
  configurationLocked,
  dependentsOf,
  effectiveScopeValue,
  blockedLeaderObject,
  followedObject,
  filterObjects,
  findAction,
  isMenuChecked,
  isMenuToggleable,
  menuCheckState,
  menuCount,
  menuWarnings,
  narrowerOptions,
  objectCount,
  objectStatus,
  orderedActions,
  ownScopeValue,
  quickSetRemovals,
  setActionEnabled,
  setMenuChecked,
  setScopeValue,
  settingsCount,
  settingsPageObject,
  slotOptions,
  viewActionOf,
  viewScopeLabel,
  viewScopeValue,
  type PermissionAction,
  type PermissionChange,
  type PermissionGrants,
  type PermissionMenuNode,
  type PermissionNotice,
  type PermissionObject,
  type PermissionPageGap,
  type PermissionQuickSet,
  type PermissionScopeSlot,
  type PermissionSettingsPage,
  type PermissionValue,
} from './permission-editor-model.js';

export type {
  PermissionAction,
  PermissionGrant,
  PermissionGrants,
  PermissionMenuNode,
  PermissionMenuUses,
  PermissionNotice,
  PermissionObject,
  PermissionRisk,
  PermissionScopeOption,
  PermissionScopeSlot,
  PermissionSettingsPage,
  PermissionValue,
} from './permission-editor-model.js';

export type PermissionEditorTab = 'menus' | 'objects' | 'settings';

/** A host tab after the built-in ones, such as a role's members. */
export interface PermissionEditorExtraTab {
  readonly value: string;
  readonly label: ReactNode;
  readonly icon?: ReactNode;
  /** The tab's count pill, such as how many of its items are on. */
  readonly count?: string | undefined;
  readonly content: ReactNode;
}

export interface PermissionEditorLabels {
  readonly menusTab: string;
  readonly objectsTab: string;
  readonly settingsTab: string;
  readonly tabCount: (count: number, total: number) => string;
  readonly noMenus: string;
  readonly emptyPage: (menu: string, object: string) => string;
  readonly openView: (action: string) => string;
  /** A menu without a permission of its own: it shows while this action is on, set on the object. */
  readonly opensWith: (action: string) => string;
  readonly attention: (count: number) => string;
  readonly objects: string;
  readonly search: string;
  readonly clearSearch: string;
  readonly noResults: string;
  readonly empty: string;
  readonly objectEnabled: (enabled: number, total: number) => string;
  readonly objectOff: string;
  /** The column titles of the Operations table. */
  readonly objectColumn: string;
  readonly viewColumn: string;
  readonly operationsColumn: string;
  /** The checkbox of an object, a group or every object: on turns every operation but risky ones on, off turns all off. */
  readonly selectObject: (object: string) => string;
  readonly selectGroup: (group: string) => string;
  readonly selectAll: string;
  readonly quickAllHint: string;
  /** A follower's scope tag while it follows View. */
  readonly sameAsViewShort: string;
  readonly groupEnabled: (enabled: number, total: number) => string;
  readonly objectsHint: string;
  readonly onlyEnabled: string;
  readonly sameAsView: (scope: string) => string;
  /** A slot following another object's View, such as the customers a Contacts action reads. */
  readonly sameAsObjectView: (object: string, scope: string) => string;
  /** Beside a scope that follows another View which is off: it keeps its value until that View is on. */
  readonly needsView: (object: string) => string;
  readonly scopeFor: (action: string, scope?: string) => string;
  readonly managed: string;
  readonly unsaved: string;
  readonly readOnly: string;
  readonly unrestrictedTitle: string;
  readonly unrestrictedDescription: string;
  readonly confirmDisable: (
    actions: readonly string[],
    dependents: readonly string[],
  ) => string;
  readonly confirm: string;
  readonly confirmDisableTitle: string;
  /** Before turning on a high-risk action; its warning follows. */
  readonly confirmRisky: (action: string) => string;
  readonly confirmRiskyTitle: string;
  readonly confirmRiskyAction: string;
  readonly cancel: string;
  readonly dismiss: string;
  readonly notice: (notice: PermissionNotice) => string;
  /** A page's "x / y operations", opening its object in the Operations tab. */
  readonly operationCount: (enabled: number, total: number) => string;
  /** Beside a checked page none of whose listed objects can be viewed. */
  readonly opensEmpty: string;
  /** Under a page just checked: the operations it turned on. */
  readonly defaultsAdded: (actions: readonly string[]) => string;
  readonly adjustOperations: string;
  readonly usedOn: (pages: readonly string[]) => string;
  readonly notOnPage: string;
  /** An object with operations on whose pages the role cannot open. */
  readonly missingPage: (pages: readonly string[]) => string;
  readonly sensitive: string;
  readonly highRisk: string;
  /** The column titles of the System settings table. */
  readonly settingsPageColumn: string;
  readonly settingsEntryColumn: string;
  readonly settingsActionsColumn: string;
  readonly searchSettings: string;
  /** Beside a settings group: how many of its pages this role sees. */
  readonly settingsGroupEnabled: (enabled: number, total: number) => string;
  /** Above the settings pages: the ones this role sees in System settings. */
  readonly settingsVisible: (pages: readonly string[]) => string;
  readonly settingsNoneVisible: string;
  /** Beside a public page, which has no checkbox. */
  readonly publicPage: string;
  readonly searchPages: string;
  readonly onlyChecked: string;
  readonly noMatchingPages: string;
  /** Beside a group: how many of its pages are checked. */
  readonly groupChecked: (checked: number, total: number) => string;
  readonly toggleGroup: (group: string) => string;
  readonly usedOnLabel: string;
  readonly pageOpens: string;
  readonly pageClosed: string;
  /** Unsaved changes on a tab, as its badge's accessible name. */
  readonly tabChanges: (count: number) => string;
  /** The tag of an action only a person may take, in an editor of what a credential may do. */
  readonly humanOnly: string;
  /** The tag of an action no longer in effect. */
  readonly lapsed: string;
  /** The filter pills above each tab. */
  readonly filterAll: string;
  readonly filterEnabled: string;
  readonly filterRisky: string;
  readonly filterWarnings: string;
  /** The search box of the open tab. */
  readonly searchTab: string;
  /** Takes back the change a message describes. */
  readonly undo: string;
  /** Shows internal page and resource ids beside their titles. */
  readonly showIds: string;
  /** The heading of settings capabilities without a page of their own, and their Page access cell. */
  readonly noSettingsPage: string;
  readonly noSettingsPageEntry: string;
  /** A settings module whose actions are on while its page is not open. */
  readonly pageNotOpen: string;
  readonly openPage: string;
  /** A settings module whose only actions are on objects that work without its page. */
  readonly noPageNeeded: string;
  /** A settings page that opens, while what it lists cannot be viewed. */
  readonly pageMissingView: string;
  /** Turned off at once, with what needed it; the message offers Undo. */
  readonly turnedOff: (
    actions: readonly string[],
    dependents: readonly string[],
  ) => string;
  /** Grants this application no longer declares, kept until removed. */
  readonly lapsedHeading: string;
  readonly lapsedHint: string;
  readonly removeLapsed: string;
}

export interface PermissionEditorProps {
  /** The sidebar's menus. Groups hold menus; a public menu shows as fixed. */
  readonly menus: readonly PermissionMenuNode[];
  /** Business objects with their actions, each set once whichever menus use it. */
  readonly objects: readonly PermissionObject[];
  /**
   * System settings pages and the settings objects they use, set in their own tab. Their entries are not menus: each
   * shows while the action that opens it is on. Leave empty to hide the tab.
   */
  readonly settings?: readonly PermissionSettingsPage[] | undefined;
  readonly value: PermissionValue;
  readonly onChange: (next: PermissionValue) => void;
  /** The role has every permission, such as Administrator: only an explanation is shown. */
  readonly unrestricted?: boolean | undefined;
  readonly readOnly?: boolean | undefined;
  /** Shown above the tabs: the role's name and host actions such as "Duplicate as new role". */
  readonly header?: ReactNode;
  /** Host actions in the footer, normally Discard changes and Save. */
  readonly footer?: ReactNode;
  /** The draft differs from what is saved. */
  readonly dirty?: boolean | undefined;
  readonly defaultTab?: PermissionEditorTab | undefined;
  readonly tabVariant?: 'line' | 'folder';
  readonly framed?: boolean;
  /** Shows each tab's count pill; on by default. */
  readonly showTabCounts?: boolean;
  /** Tabs after the built-in ones. */
  readonly tabs?: readonly PermissionEditorExtraTab[] | undefined;
  /** Unsaved changes by tab value, shown as a badge on the tab. */
  readonly tabBadges?: Readonly<Record<string, number>> | undefined;
  /**
   * The built-in tabs shown, in their order; defaults to all three. An editor of what a credential may do leaves out
   * page access, which only a role has.
   */
  readonly builtInTabs?: readonly PermissionEditorTab[] | undefined;
  /**
   * The actions each page turns on when it is checked, by menu id, at their default scopes. Risky and managed actions
   * are never turned on this way.
   */
  readonly menuDefaults?:
    Readonly<Record<string, readonly string[]>> | undefined;
  /** The object opened first; defaults to the first one. */
  readonly defaultObjectId?: string | undefined;
  readonly labels?: Partial<PermissionEditorLabels> | undefined;
  readonly className?: string | undefined;
  /**
   * Lines shown under an object, by object id, such as the data rules in effect on its table. A warning also counts
   * for the Warnings filter.
   */
  readonly objectHints?:
    Readonly<Record<string, readonly PermissionObjectHint[]>> | undefined;
  /** Grants that name operations no longer declared: listed under Business operations, struck through. */
  readonly lapsed?: readonly PermissionLapsedGrant[] | undefined;
  readonly onRemoveLapsed?: ((id: string) => void) | undefined;
  /**
   * An editor of what a credential such as an API key may do, which never opens a page: System settings has two
   * columns, a module and the actions it allows, with no page to warn about, and there is no Warnings filter.
   */
  readonly credential?: boolean | undefined;
}

/** A line under an object; `warning` draws attention, such as a default access that opens every record. */
export interface PermissionObjectHint {
  readonly text: string;
  readonly tone?: 'info' | 'warning' | undefined;
}

/** A stored grant the catalog no longer declares, as the editor lists it. */
export interface PermissionLapsedGrant {
  readonly id: string;
  readonly label: string;
  /** The object it belonged to, when known. */
  readonly object?: string | undefined;
}

const NO_SETTINGS: readonly PermissionSettingsPage[] = [];
const ALL_TABS: readonly PermissionEditorTab[] = [
  'menus',
  'objects',
  'settings',
];
const NO_TABS: readonly PermissionEditorExtraTab[] = [];
const NO_GROUPS: ReadonlySet<string> = new Set();

const list = (items: readonly string[]): string =>
  new Intl.ListFormat('en', { type: 'conjunction' }).format(items);

const TAB_TRIGGER = 'flex-none gap-1.5 py-0.5 whitespace-nowrap';

const DEFAULT_LABELS: PermissionEditorLabels = {
  menusTab: 'Page access',
  objectsTab: 'Business operations',
  settingsTab: 'System settings',
  tabCount: (count, total) => `${count} / ${total}`,
  noMenus: 'No menus',
  emptyPage: (menu, object) =>
    `“${menu}” is checked, but this role cannot view ${object} yet, so the page opens empty.`,
  openView: (action) => `Turn on “${action}”`,
  opensWith: (action) => `Shown with “${action}”`,
  attention: (count) =>
    `${count} ${count === 1 ? 'menu needs' : 'menus need'} attention`,
  objects: 'Business operations',
  search: 'Search objects or actions',
  clearSearch: 'Clear search',
  noResults: 'No matching objects or actions',
  empty: 'No business objects to configure',
  objectEnabled: (enabled, total) => `${enabled} of ${total} on`,
  objectOff: 'Off',
  objectColumn: 'Business object',
  viewColumn: 'View · record scope',
  operationsColumn: 'Other operations',
  selectObject: (object) => `All operations on ${object}`,
  selectGroup: (group) => `All operations in ${group}`,
  selectAll: 'All operations',
  quickAllHint: 'Turns on every operation except high-risk ones',
  sameAsViewShort: 'Same as view',
  groupEnabled: (enabled, total) => `${enabled} of ${total} objects on`,
  objectsHint:
    'Checking a page turns on the operations it uses; adjust them here. A check takes effect at once; click a scope tag to change the data scope, and a dashed tag means it is the same as view.',
  onlyEnabled: 'Only show enabled',
  sameAsView: (scope) => `Same as view (${scope})`,
  sameAsObjectView: (object, scope) => `Same as ${object} view (${scope})`,
  needsView: (object) => `Needs ${object} view`,
  scopeFor: (action, scope) =>
    scope ? `${action}: ${scope}` : `Data scope of ${action}`,
  managed: 'Managed by the application',
  unsaved: 'Unsaved changes',
  readOnly: 'These permissions are read-only.',
  unrestrictedTitle: 'All permissions (unrestricted)',
  unrestrictedDescription:
    'This role can open every menu and perform every action on all data. There is nothing to set.',
  confirmDisable: (actions, dependents) =>
    `Turning off ${list(actions)} also turns off ${list(dependents)}, which ${dependents.length === 1 ? 'needs' : 'need'} it.`,
  confirm: 'Turn off',
  confirmDisableTitle: 'Turn these off too?',
  confirmRisky: (action) => `“${action}” is a high-risk operation.`,
  confirmRiskyTitle: 'Turn on a high-risk operation?',
  confirmRiskyAction: 'Turn on',
  cancel: 'Cancel',
  dismiss: 'Dismiss',
  operationCount: (enabled, total) => `${enabled}/${total} operations`,
  opensEmpty: 'Opens empty',
  defaultsAdded: (actions) =>
    `Also allowed ${list(actions.map((action) => `“${action}”`))} with the default scope.`,
  adjustOperations: 'Adjust in Business operations',
  usedOn: (pages) => `Used on: ${list(pages)}`,
  notOnPage: 'Not used on any page',
  missingPage: (pages) =>
    `This role cannot open ${list(pages.map((page) => `“${page}”`))}: these operations work only through other pages or the API.`,
  sensitive: 'Sensitive',
  highRisk: 'High risk',
  settingsPageColumn: 'Settings module',
  settingsEntryColumn: 'Page access',
  settingsActionsColumn: 'Action access',
  searchSettings: 'Search settings pages or operations',
  settingsGroupEnabled: (enabled, total) => `${enabled} of ${total} pages open`,
  settingsVisible: (pages) =>
    `This role sees in System settings: ${list(pages)}.`,
  settingsNoneVisible: 'This role sees no System settings pages.',
  publicPage: 'Everyone',
  searchPages: 'Search pages',
  onlyChecked: 'Only checked',
  noMatchingPages: 'No matching pages',
  groupChecked: (checked, total) => `${checked}/${total} checked`,
  toggleGroup: (group) => `Show or hide ${group}`,
  usedOnLabel: 'Used on',
  pageOpens: 'This role opens this page',
  pageClosed: 'This role cannot open this page',
  tabChanges: (count) =>
    `${count} unsaved ${count === 1 ? 'change' : 'changes'}`,
  notice: (notice) =>
    notice.kind === 'scope-reset'
      ? `${list(notice.actions)} now ${notice.actions.length === 1 ? 'follows' : 'follow'} the view scope (${notice.view}) again.`
      : notice.kind === 'auto-enabled'
        ? `Also turned on ${list(notice.actions)}, which this needs.`
        : notice.kind === 'missing-requirement'
          ? [
              `${notice.action} stays off.`,
              notice.actions.length
                ? `It needs ${list(notice.actions)}, which ${notice.actions.length === 1 ? 'is' : 'are'} never turned on automatically. Turn ${notice.actions.length === 1 ? 'it' : 'them'} on first.`
                : '',
              notice.managed.length
                ? `It needs ${list(notice.managed)}, which ${notice.managed.length === 1 ? 'is' : 'are'} managed by the application and cannot be turned on here.`
                : '',
            ]
              .filter(Boolean)
              .join(' ')
          : `Nothing was turned off: ${list(notice.actions)} ${notice.actions.length === 1 ? 'is' : 'are'} managed by the application and ${notice.actions.length === 1 ? 'needs' : 'need'} it.`,
  humanOnly: 'People only',
  lapsed: 'Lapsed',
  filterAll: 'All',
  filterEnabled: 'Enabled',
  filterRisky: 'High risk / sensitive',
  filterWarnings: 'Warnings',
  searchTab: 'Search this tab',
  undo: 'Undo',
  showIds: 'Show permission IDs',
  noSettingsPage: 'Capabilities without a settings page',
  noSettingsPageEntry: 'No page of its own',
  pageNotOpen: 'Actions are on, but this role cannot open the page.',
  openPage: 'Open the page',
  noPageNeeded: 'No page needed',
  pageMissingView:
    'The page opens, but this role cannot view what it lists, so it opens empty.',
  turnedOff: (actions, dependents) =>
    dependents.length
      ? `Turned off ${list(actions)}, and ${list(dependents)}, which ${dependents.length === 1 ? 'needs' : 'need'} it.`
      : `Turned off ${list(actions)}.`,
  lapsedHeading: 'No longer available',
  lapsedHint:
    'These grants name operations the application no longer declares. They do nothing; remove them to clean up the role.',
  removeLapsed: 'Remove',
};

const FOLLOW = '__same-as-view__';

function ScopeSelect({
  label,
  options,
  value,
  disabled,
  following,
  onChange,
}: {
  readonly label: string;
  readonly options: readonly {
    value: string;
    label: string;
    disabled?: boolean | undefined;
  }[];
  readonly value: string;
  readonly disabled: boolean;
  readonly following?: boolean | undefined;
  readonly onChange: (value: string) => void;
}): ReactElement {
  return (
    <Select
      items={options}
      value={value}
      disabled={disabled}
      onValueChange={(next: string | null) => {
        if (next !== null) onChange(next);
      }}
    >
      <SelectTrigger
        size='sm'
        aria-label={label}
        data-following={following ? '' : undefined}
        // Long scope names wrap onto more lines instead of being cut off with an ellipsis.
        className={cn(
          'w-full min-w-0 py-1 text-left whitespace-normal data-[size=sm]:h-auto data-[size=sm]:min-h-7 *:data-[slot=select-value]:line-clamp-none',
          following === true && 'border-dashed text-muted-foreground',
        )}
      >
        <SelectValue className='break-words' />
      </SelectTrigger>
      <SelectContent className='w-auto max-w-[min(var(--container-sm),var(--available-width))] min-w-(--anchor-width)'>
        <SelectGroup>
          {options.map((option) => (
            <SelectItem
              key={option.value}
              value={option.value}
              disabled={option.disabled}
              className='*:min-w-0 *:shrink *:whitespace-normal'
            >
              {option.label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}

function ScopeControl({
  object,
  objects,
  action,
  slot,
  grants,
  disabled,
  labels,
  onScope,
}: {
  readonly object: PermissionObject;
  readonly objects: readonly PermissionObject[];
  readonly action: PermissionAction;
  readonly slot: PermissionScopeSlot;
  readonly grants: PermissionGrants;
  readonly disabled: boolean;
  readonly labels: PermissionEditorLabels;
  readonly onScope: (slotId: string, value: string | undefined) => void;
}): ReactElement | null {
  const accessibleName = labels.scopeFor(action.label, slot.label);
  const options = slotOptions(object, slot, objects);
  const own = ownScopeValue(object, grants, action, slot, objects);
  const viewValue = viewScopeValue(object, grants, slot, objects);
  // The View it follows is off: show the value it keeps, read-only, and what turning it back on needs.
  const blocked = grants[action.id]
    ? blockedLeaderObject(object, slot, objects, grants)
    : undefined;
  if (blocked) {
    const value = own ?? '';
    const shown = options.some((option) => option.value === value)
      ? options
      : [...options, { value, label: value }];
    return (
      <div className='grid min-w-0 gap-1'>
        <ScopeSelect
          label={accessibleName}
          options={shown}
          value={value}
          disabled
          onChange={() => undefined}
        />
        <p
          data-slot='permission-scope-needs-view'
          className='text-xs text-amber-700 dark:text-amber-400'
        >
          {labels.needsView(blocked.label)}
        </p>
      </div>
    );
  }
  if (slot.followsView && viewValue !== undefined) {
    const viewLabel =
      viewScopeLabel(object, grants, slot, objects) ?? viewValue;
    const narrower = narrowerOptions(object, grants, slot, objects);
    const other = followedObject(object, slot, objects, grants);
    const same = other
      ? labels.sameAsObjectView(other.label, viewLabel)
      : labels.sameAsView(viewLabel);
    // Opening a role shows what it stores: a value wider than View, or one View does not list, stays visible as itself
    // until an administrator changes it or changes View.
    const stored =
      own !== undefined &&
      own !== viewValue &&
      !narrower.some((option) => option.value === own)
        ? {
            value: own,
            label: options.find((option) => option.value === own)?.label ?? own,
          }
        : undefined;
    if (!narrower.length && !stored)
      return (
        <span className='flex min-h-7 items-center text-xs text-muted-foreground'>
          {same}
        </span>
      );
    const picked =
      stored?.value ??
      (narrower.some((option) => option.value === own) ? own : undefined);
    return (
      <ScopeSelect
        label={accessibleName}
        options={[
          { value: FOLLOW, label: same },
          ...narrower,
          ...(stored ? [stored] : []),
        ]}
        value={picked ?? FOLLOW}
        following={picked === undefined}
        disabled={disabled}
        onChange={(next) =>
          onScope(slot.id, next === FOLLOW ? undefined : next)
        }
      />
    );
  }
  if (!options.length) return null;
  return (
    <ScopeSelect
      label={accessibleName}
      options={options}
      value={effectiveScopeValue(object, grants, action, slot, objects) ?? ''}
      disabled={disabled}
      onChange={(next) => onScope(slot.id, next)}
    />
  );
}

/**
 * A slot's extra controls, such as a custom filter. Locked, as on a follower or a read-only row, its summary still shows
 * but every control in it is natively disabled, so neither a click nor the keyboard opens it.
 */
function SlotConfiguration({
  locked,
  className,
  children,
}: {
  readonly locked: boolean;
  readonly className?: string;
  readonly children: ReactNode;
}): ReactElement {
  return (
    <fieldset
      data-slot='permission-scope-configuration'
      disabled={locked}
      className={cn('m-0 min-w-0 border-0 p-0', className)}
    >
      {children}
    </fieldset>
  );
}

/** The columns of the Operations table: the object's checkbox, the object, View with its scope, the other operations. */
const OBJECT_ROW =
  'grid min-w-0 grid-cols-[2rem_minmax(0,1fr)] gap-x-2 gap-y-2 px-2 @min-[44rem]/permissions:grid-cols-[2rem_minmax(8rem,13rem)_minmax(10rem,15rem)_minmax(0,1fr)] @min-[44rem]/permissions:gap-x-4';
/** The System settings table: a narrow Page access column, so the actions get the room. */
const SETTINGS_ROW =
  'grid min-w-0 grid-cols-[2rem_minmax(0,1fr)] gap-x-2 gap-y-2 px-2 @min-[44rem]/permissions:grid-cols-[2rem_minmax(8rem,13rem)_minmax(7rem,9rem)_minmax(0,1fr)] @min-[44rem]/permissions:gap-x-4';
/** The System settings table of a credential: no Page access column. */
const CREDENTIAL_SETTINGS_ROW =
  'grid min-w-0 grid-cols-[2rem_minmax(0,1fr)] gap-x-2 gap-y-2 px-2 @min-[44rem]/permissions:grid-cols-[2rem_minmax(8rem,13rem)_minmax(0,1fr)] @min-[44rem]/permissions:gap-x-4';
const SELECT_BOX =
  'data-disabled:cursor-not-allowed data-disabled:opacity-50 data-indeterminate:border-primary data-indeterminate:bg-primary/60';

interface ScopeSummary {
  readonly text: string;
  /** Follows View, shown as a dashed tag. */
  readonly following: boolean;
  /** Follows another object's View that is off: kept as it is until that View is on. */
  readonly blocked: boolean;
  /** There is something to pick, so the tag opens the scope's controls. */
  readonly choosable: boolean;
}

/** What one scope slot of an action is set to, in a word or two, mirroring what {@link ScopeControl} offers. */
function slotSummary(
  object: PermissionObject,
  objects: readonly PermissionObject[],
  action: PermissionAction,
  slot: PermissionScopeSlot,
  grants: PermissionGrants,
  labels: PermissionEditorLabels,
): ScopeSummary | undefined {
  const options = slotOptions(object, slot, objects);
  const labelOf = (value: string): string =>
    options.find((option) => option.value === value)?.label ?? value;
  const configurable = Boolean(slot.configuration);
  const blocked = blockedLeaderObject(object, slot, objects, grants);
  const own = ownScopeValue(object, grants, action, slot, objects);
  // The value it keeps, read-only in the popover beside what turning it back on needs.
  if (blocked)
    return {
      text: own === undefined ? labels.needsView(blocked.label) : labelOf(own),
      following: false,
      blocked: true,
      choosable: true,
    };
  const viewValue = viewScopeValue(object, grants, slot, objects);
  if (slot.followsView && viewValue !== undefined) {
    const narrower = narrowerOptions(object, grants, slot, objects);
    const stored =
      own !== undefined &&
      own !== viewValue &&
      !narrower.some((option) => option.value === own);
    const picked =
      stored || narrower.some((option) => option.value === own)
        ? own
        : undefined;
    return picked === undefined
      ? {
          text: labels.sameAsViewShort,
          following: true,
          blocked: false,
          choosable: narrower.length > 0 || configurable,
        }
      : {
          text: labelOf(picked),
          following: false,
          blocked: false,
          choosable: true,
        };
  }
  if (!options.length) return undefined;
  const current = effectiveScopeValue(object, grants, action, slot, objects);
  return {
    text: current === undefined ? '' : labelOf(current),
    following: false,
    blocked: false,
    choosable: options.length > 1 || configurable,
  };
}

/**
 * An enabled action's data scope as a small tag beside it. A tag with something to pick opens the scope's controls in
 * a popover; a dashed tag follows View. A follower with nothing narrower to pick shows no tag.
 */
function ScopeTag({
  object,
  objects,
  action,
  grants,
  disabled,
  labels,
  onScope,
}: {
  readonly object: PermissionObject;
  readonly objects: readonly PermissionObject[];
  readonly action: PermissionAction;
  readonly grants: PermissionGrants;
  readonly disabled: boolean;
  readonly labels: PermissionEditorLabels;
  readonly onScope: (slotId: string, value: string | undefined) => void;
}): ReactElement | null {
  const slots = action.scopes ?? [];
  const parts = slots
    .map((slot) => slotSummary(object, objects, action, slot, grants, labels))
    .filter((part): part is ScopeSummary => Boolean(part?.text));
  const choosable = parts.some((part) => part.choosable);
  const following = parts.every((part) => part.following);
  const blocked = parts.some((part) => part.blocked);
  // Nothing to say: a follower that can only be the same as View.
  if (!parts.length || (following && !choosable)) return null;
  // Several scopes show the first one and how many more the popover holds; the accessible name lists them all.
  const text =
    parts.length > 1
      ? `${parts[0]?.text ?? ''} +${parts.length - 1}`
      : (parts[0]?.text ?? '');
  const fullText = parts.map((part) => part.text).join(' · ');
  const className = cn(
    'inline-flex max-w-full min-w-0 items-center gap-0.5 rounded-full border bg-background px-2 text-xs leading-5',
    following && 'border-dashed text-muted-foreground',
    blocked && 'border-amber-500/50 text-amber-700 dark:text-amber-400',
  );
  if (!choosable)
    return (
      <span data-slot='permission-scope-tag' className={className}>
        <span className='truncate'>{text}</span>
      </span>
    );
  const title = labels.scopeFor(action.label);
  return (
    <Popover>
      <PopoverTrigger
        data-slot='permission-scope-tag'
        aria-label={`${title}: ${fullText}`}
        className={cn(
          className,
          'cursor-pointer hover:border-primary focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none',
        )}
      >
        <span className='truncate'>{text}</span>
        <ChevronDownIcon aria-hidden className='size-3 shrink-0' />
      </PopoverTrigger>
      <PopoverContent align='start' className='w-80 max-w-[calc(100vw-2rem)]'>
        <PopoverHeader>
          <PopoverTitle>{title}</PopoverTitle>
        </PopoverHeader>
        {slots.map((slot) => (
          <div
            key={slot.id}
            data-slot='permission-scope'
            className='grid min-w-0 gap-1'
          >
            {slot.label && (
              <span className='text-xs text-muted-foreground'>
                {slot.label}
              </span>
            )}
            <ScopeControl
              object={object}
              objects={objects}
              action={action}
              slot={slot}
              grants={grants}
              disabled={disabled}
              labels={labels}
              onScope={onScope}
            />
            {slot.warning && (
              <p role='note' className='text-xs font-medium text-destructive'>
                {slot.warning}
              </p>
            )}
            {slot.configuration && (
              <SlotConfiguration
                locked={disabled || configurationLocked(object, slot, objects)}
              >
                {slot.configuration}
              </SlotConfiguration>
            )}
          </div>
        ))}
      </PopoverContent>
    </Popover>
  );
}

/** One action in the Operations table: a checkbox with its name, its risk and, while on, its data scope. */
function OperationItem({
  object,
  objects,
  action,
  grants,
  readOnly,
  labels,
  controlId,
  dimmed,
  onToggle,
  onScope,
}: {
  readonly object: PermissionObject;
  readonly objects: readonly PermissionObject[];
  readonly action: PermissionAction;
  readonly grants: PermissionGrants;
  readonly readOnly: boolean;
  readonly labels: PermissionEditorLabels;
  readonly controlId: string;
  readonly dimmed: boolean;
  readonly onToggle: (action: PermissionAction, enabled: boolean) => void;
  readonly onScope: (
    action: PermissionAction,
    slotId: string,
    value: string | undefined,
  ) => void;
}): ReactElement {
  const enabled = Boolean(grants[action.id]);
  const locked = readOnly || Boolean(action.managed);
  const description = [
    action.description,
    action.humanOnly ?? (action.managed ? labels.managed : undefined),
  ]
    .filter(Boolean)
    .join(' · ');
  return (
    <div
      data-slot='permission-action'
      data-enabled={enabled ? '' : undefined}
      className={cn(
        'inline-flex max-w-full min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1 rounded-md border px-2 py-1',
        enabled ? 'border-foreground/40 bg-background' : 'border-border',
        dimmed && !enabled && 'border-dashed',
      )}
    >
      <Checkbox
        id={controlId}
        checked={enabled}
        disabled={locked}
        aria-describedby={description ? `${controlId}-description` : undefined}
        className='data-disabled:cursor-not-allowed data-disabled:opacity-50'
        onCheckedChange={(on: boolean) => onToggle(action, on)}
      />
      <label
        htmlFor={controlId}
        title={description || undefined}
        className={cn(
          'cursor-pointer text-sm leading-5 break-words',
          dimmed && 'text-muted-foreground',
          locked && 'cursor-default',
          action.humanOnly && locked && 'text-muted-foreground',
          action.lapsed && 'text-muted-foreground line-through',
        )}
      >
        {action.label}
      </label>
      {description && (
        <span id={`${controlId}-description`} className='sr-only'>
          {description}
        </span>
      )}
      {action.humanOnly && (
        <HumanOnlyTag title={action.humanOnly} label={labels.humanOnly} />
      )}
      {action.lapsed && (
        <span
          data-slot='permission-lapsed'
          className='inline-flex rounded bg-amber-500/10 px-1.5 text-xs leading-5 text-amber-800 dark:text-amber-300'
        >
          {labels.lapsed}
        </span>
      )}
      {action.risk && (
        <span
          data-slot='permission-risk'
          className={cn(
            'inline-flex rounded px-1.5 text-xs leading-5',
            action.risk === 'high'
              ? 'bg-destructive/10 text-destructive'
              : 'bg-amber-500/10 text-amber-800 dark:text-amber-300',
          )}
        >
          {action.risk === 'high' ? labels.highRisk : labels.sensitive}
        </span>
      )}
      {enabled && !!action.scopes?.length && (
        <ScopeTag
          object={object}
          objects={objects}
          action={action}
          grants={grants}
          disabled={locked}
          labels={labels}
          onScope={(slotId, value) => onScope(action, slotId, value)}
        />
      )}
      {enabled && action.warning && (
        <p className='basis-full text-xs leading-5 text-destructive'>
          {action.warning}
        </p>
      )}
    </div>
  );
}

/** The labels of the objects a page lists, for its operation count's tooltip. */
function objectNames(
  ids: readonly string[],
  objects: readonly PermissionObject[],
): string {
  return ids
    .flatMap((id) => objects.find((item) => item.id === id)?.label ?? [])
    .join(' · ');
}

/**
 * The menus a search and "only checked" keep. A group whose name matches keeps all its menus; another group keeps the
 * menus that match. Public menus open for everyone, so "only checked" leaves them out.
 */
function filterMenus(
  nodes: readonly PermissionMenuNode[],
  query: string,
  onlyChecked: boolean,
  value: PermissionValue,
): readonly PermissionMenuNode[] {
  const needle = query.trim().toLocaleLowerCase();
  if (!needle && !onlyChecked) return nodes;
  const keep = (node: PermissionMenuNode, matched: boolean): boolean =>
    (matched || node.label.toLocaleLowerCase().includes(needle)) &&
    (!onlyChecked || (!node.public && isMenuChecked(node, value)));
  return nodes.flatMap((node): PermissionMenuNode[] => {
    if (!node.children?.length) return keep(node, !needle) ? [node] : [];
    const matched = !needle || node.label.toLocaleLowerCase().includes(needle);
    const children = matched
      ? filterMenus(node.children, '', onlyChecked, value)
      : filterMenus(node.children, query, onlyChecked, value);
    return children.length ? [{ ...node, children }] : [];
  });
}

/** The operations a page just turned on, shown under it until the next change. */
interface MenuFlash {
  readonly menu: string;
  readonly actions: readonly string[];
  /** The object to open from the notice. */
  readonly object: string;
  /** The draft before the page was checked, for Undo. */
  readonly undo?: PermissionValue | undefined;
}

function MenuRows({
  nodes,
  depth,
  value,
  objects,
  readOnly,
  labels,
  idPrefix,
  empty,
  flash,
  collapsed,
  onToggleGroup,
  onCheck,
  onOpenAction,
  onOpenObject,
  onUndo,
  showIds,
}: {
  readonly nodes: readonly PermissionMenuNode[];
  readonly depth: number;
  readonly value: PermissionValue;
  readonly objects: readonly PermissionObject[];
  readonly readOnly: boolean;
  readonly labels: PermissionEditorLabels;
  readonly idPrefix: string;
  /** Checked menus that would open empty. */
  readonly empty: ReadonlySet<string>;
  readonly flash: MenuFlash | undefined;
  /** Groups folded away; a search unfolds every group it keeps. */
  readonly collapsed: ReadonlySet<string>;
  readonly onToggleGroup: (id: string) => void;
  readonly onCheck: (node: PermissionMenuNode, checked: boolean) => void;
  readonly onOpenAction: (actionId: string) => void;
  readonly onOpenObject: (objectId: string) => void;
  /** Takes back the operations the flash names; absent when there is nothing to take back. */
  readonly onUndo?: (() => void) | undefined;
  readonly showIds: boolean;
}): ReactElement {
  return (
    <>
      {nodes.map((node) => {
        const group = Boolean(node.children?.length);
        const state = menuCheckState(node, value);
        const controlId = `${idPrefix}-${node.id}`;
        const uses = [
          ...(node.uses?.primary ?? []),
          ...(node.uses?.related ?? []).filter(
            (id) => !node.uses?.primary?.includes(id),
          ),
        ];
        const count = group
          ? undefined
          : menuActionCount(node, objects, value.grants);
        const opensEmpty = empty.has(node.id);
        const folded = group && collapsed.has(node.id);
        const groupTotals = group ? menuCount([node], value) : undefined;
        return (
          <Fragment key={node.id}>
            <li
              data-slot={group ? 'permission-menu-group' : 'permission-menu'}
              className={cn(
                'flex min-w-0 items-center gap-3 border-t py-2 pr-3 first:border-t-0',
                group && 'bg-muted/40',
              )}
              style={{ paddingInlineStart: `${0.75 + depth * 1.25}rem` }}
            >
              {!group && node.public ? (
                // A public page opens for everyone: there is nothing to check, only a tag beside its name.
                <span aria-hidden className='size-4 shrink-0' />
              ) : (
                <Checkbox
                  id={controlId}
                  checked={state === 'checked'}
                  indeterminate={state === 'mixed'}
                  disabled={readOnly || !isMenuToggleable(node)}
                  className='data-disabled:cursor-not-allowed data-disabled:opacity-50 data-indeterminate:border-primary data-indeterminate:bg-primary/60'
                  onCheckedChange={(checked: boolean) =>
                    onCheck(node, state === 'mixed' ? true : checked)
                  }
                />
              )}
              <div className='flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1'>
                <label
                  htmlFor={!group && node.public ? undefined : controlId}
                  className={cn(
                    'min-w-0 text-sm break-words',
                    group ? 'font-semibold' : !node.public && 'cursor-pointer',
                  )}
                >
                  {node.label}
                </label>
                {showIds && node.code && <IdCode code={node.code} />}
                {!group && node.public && (
                  <span
                    data-slot='permission-menu-public'
                    className='rounded bg-muted px-1.5 text-xs leading-5 text-muted-foreground'
                  >
                    {labels.publicPage}
                  </span>
                )}
                {count && (
                  <Button
                    type='button'
                    variant='link'
                    size='xs'
                    data-slot='permission-menu-operations'
                    title={objectNames(uses, objects) || undefined}
                    className={cn(
                      'h-auto rounded px-1.5 py-0 text-xs leading-5 tabular-nums no-underline hover:underline',
                      opensEmpty
                        ? 'bg-amber-500/10 text-amber-800 dark:text-amber-300'
                        : count.enabled
                          ? 'bg-primary/10 text-primary'
                          : 'bg-muted text-muted-foreground',
                    )}
                    onClick={() => onOpenObject(count.object.id)}
                  >
                    {labels.operationCount(count.enabled, count.total)}
                  </Button>
                )}
                {opensEmpty && (
                  <span
                    data-slot='permission-menu-empty'
                    className='inline-flex items-center gap-1 text-xs leading-5 text-amber-800 dark:text-amber-300'
                  >
                    <TriangleAlertIcon aria-hidden className='size-3' />
                    {labels.opensEmpty}
                  </span>
                )}
                {!group && node.opensWith && (
                  <Button
                    type='button'
                    variant='link'
                    size='xs'
                    className='h-auto p-0 text-xs'
                    onClick={() => onOpenAction(node.opensWith!)}
                  >
                    {labels.opensWith(
                      findAction(objects, node.opensWith)?.action.label ??
                        node.opensWith,
                    )}
                  </Button>
                )}
              </div>
              {groupTotals && groupTotals.total > 0 && (
                <span className='shrink-0 text-xs text-muted-foreground tabular-nums'>
                  {labels.groupChecked(groupTotals.checked, groupTotals.total)}
                </span>
              )}
              {group && (
                <Button
                  type='button'
                  variant='ghost'
                  size='icon-xs'
                  aria-expanded={!folded}
                  aria-label={labels.toggleGroup(node.label)}
                  onClick={() => onToggleGroup(node.id)}
                >
                  <ChevronDownIcon
                    aria-hidden
                    className={cn(
                      'transition-transform',
                      folded && '-rotate-90',
                    )}
                  />
                </Button>
              )}
            </li>
            {flash?.menu === node.id && (
              <li
                role='status'
                data-slot='permission-menu-defaults'
                className='flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 border-t bg-emerald-500/5 px-3 py-1.5 text-xs text-emerald-900 dark:text-emerald-200'
                style={{ paddingInlineStart: `${2.5 + depth * 1.25}rem` }}
              >
                <span className='min-w-0'>
                  {labels.defaultsAdded(flash.actions)}
                </span>
                <Button
                  type='button'
                  variant='link'
                  size='xs'
                  className='h-auto p-0 text-xs'
                  onClick={() => onOpenObject(flash.object)}
                >
                  {labels.adjustOperations}
                </Button>
                {onUndo && (
                  <Button
                    type='button'
                    variant='link'
                    size='xs'
                    className='h-auto p-0 text-xs'
                    onClick={onUndo}
                  >
                    {labels.undo}
                  </Button>
                )}
              </li>
            )}
            {group && !folded && (
              <MenuRows
                nodes={node.children ?? []}
                depth={depth + 1}
                value={value}
                objects={objects}
                readOnly={readOnly}
                labels={labels}
                idPrefix={idPrefix}
                empty={empty}
                flash={flash}
                collapsed={collapsed}
                onToggleGroup={onToggleGroup}
                onCheck={onCheck}
                onOpenAction={onOpenAction}
                onOpenObject={onOpenObject}
                onUndo={onUndo}
                showIds={showIds}
              />
            )}
          </Fragment>
        );
      })}
    </>
  );
}

/** An internal id, shown only with "Show permission IDs". */
function IdCode({ code }: { readonly code: string }): ReactElement {
  return (
    <code
      data-slot='permission-id'
      className='rounded bg-muted px-1 font-mono text-[11px] leading-5 break-all text-muted-foreground'
    >
      {code}
    </code>
  );
}

/** What the open tab lists: everything, what is on, what is risky, or what needs attention. */
type PermissionFilter = 'all' | 'enabled' | 'risky' | 'warnings';

/** The lock of an action only a person may take: an inline SVG, so it shows on every platform. */
function HumanOnlyTag({
  title,
  label,
}: {
  readonly title: string;
  readonly label: string;
}): ReactElement {
  return (
    <span
      data-slot='permission-human-only'
      title={title}
      className='inline-flex items-center gap-1 rounded bg-muted px-1.5 text-xs leading-5 text-muted-foreground'
    >
      <LockIcon aria-hidden className='size-3' />
      {label}
    </span>
  );
}

function TabBadge({
  count,
  labels,
}: {
  readonly count: number | undefined;
  readonly labels: PermissionEditorLabels;
}): ReactElement | null {
  if (!count) return null;
  return (
    <span
      data-slot='permission-tab-changes'
      aria-label={labels.tabChanges(count)}
      className='rounded-full bg-amber-500/15 px-1.5 text-xs leading-5 font-normal text-amber-800 tabular-nums dark:text-amber-300'
    >
      {count}
    </span>
  );
}

interface PendingRisk {
  readonly message: string;
  /** More about the risk, such as the notice of the action's object. */
  readonly detail?: ReactNode;
  readonly apply: (value: PermissionValue) => {
    readonly value: PermissionValue;
    readonly notices: readonly PermissionNotice[];
  };
}

/** What the last change did besides itself, with the draft before it so it can be taken back. */
interface Toast {
  readonly messages: readonly string[];
  readonly undo?: PermissionValue | undefined;
}

const FILTERS: readonly PermissionFilter[] = [
  'all',
  'enabled',
  'risky',
  'warnings',
];

/** A controlled editor: the application owns its catalog, the draft's persistence and Save. */
export function PermissionEditor({
  menus,
  objects,
  value: givenValue,
  onChange,
  unrestricted = false,
  readOnly: givenReadOnly = false,
  header,
  footer,
  dirty = false,
  settings = NO_SETTINGS,
  defaultTab = 'menus',
  tabVariant = 'line',
  framed = true,
  showTabCounts = true,
  defaultObjectId,
  labels,
  className,
  tabs: extraTabs = NO_TABS,
  tabBadges,
  menuDefaults,
  builtInTabs = ALL_TABS,
  objectHints,
  lapsed,
  onRemoveLapsed,
  credential = false,
}: PermissionEditorProps): ReactElement {
  const words: PermissionEditorLabels = { ...DEFAULT_LABELS, ...labels };
  const id = useId();
  const searchRef = useRef<HTMLInputElement>(null);
  // An unrestricted role holds everything: its tabs show every page and action on, read-only.
  const readOnly = givenReadOnly || unrestricted;
  const everything = useMemo<PermissionValue | undefined>(
    () =>
      unrestricted
        ? {
            menus: menuLeaves(menus)
              .filter((menu) => !menu.public && isMenuToggleable(menu))
              .map((menu) => menu.id),
            grants: Object.fromEntries(
              [...objects, ...settings.flatMap((page) => page.objects)]
                .flatMap((object) => object.actions)
                .map((action) => [action.id, {}]),
            ),
          }
        : undefined,
    [unrestricted, menus, objects, settings],
  );
  const value = everything ?? givenValue;
  // Business operations always shows, with an empty state, so every role editor has the same tabs; System settings
  // shows when the application has settings pages.
  const visibleBuiltIns = builtInTabs.filter(
    (key) => key !== 'settings' || settings.length > 0,
  );
  const availableTabs = [
    ...visibleBuiltIns,
    ...extraTabs.map((extra) => extra.value),
  ];
  const [requestedTab, setRequestedTab] = useState<string>(defaultTab);
  const tab = availableTabs.includes(requestedTab)
    ? requestedTab
    : availableTabs[0];
  const [flash, setFlash] = useState<MenuFlash | undefined>();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<PermissionFilter>('all');
  const [showIds, setShowIds] = useState(false);
  const [toast, setToast] = useState<Toast | undefined>();
  const [collapsedGroups, setCollapsedGroups] = useState<ReadonlySet<string>>(
    () => new Set(),
  );
  const [pending, setPending] = useState<PendingRisk | undefined>();
  // A host that turns read-only while a confirmation is open cancels it.
  if (readOnly && pending) setPending(undefined);
  // Messages and a pending confirmation describe the draft they came from. When the host replaces the draft itself,
  // such as discarding changes or loading another revision, they no longer apply.
  const [shown, setShown] = useState<{
    readonly value: PermissionValue;
    readonly expected: PermissionValue | undefined;
  }>({ value, expected: undefined });
  if (shown.value !== value) {
    setShown({ value, expected: undefined });
    if (
      !shown.expected ||
      JSON.stringify(shown.expected) !== JSON.stringify(value)
    ) {
      setToast(undefined);
      setPending(undefined);
      setFlash(undefined);
    }
  }
  // Requirements may cross between business and settings objects, so the rules see them all.
  const allObjects = useMemo(
    () => [...objects, ...settings.flatMap((page) => page.objects)],
    [objects, settings],
  );
  const warnings = menuWarnings(menus, objects, value);
  const emptyMenus = new Set(warnings.map((warning) => warning.menu.id));
  const gaps = pageAccessGaps(menus, objects, value);
  const menuTotals = menuCount(menus, value);
  const objectTotals = objectCount(objects, value.grants);
  const settingsTotals = settingsCount(settings, value.grants);
  // A credential counts the operations it may perform, as its own permissions read; a role counts objects and pages.
  const enabledActions = (targets: readonly PermissionObject[]): number =>
    targets
      .flatMap((object) => object.actions)
      .filter((action) => value.grants[action.id]).length;
  const hintsOf = (objectId: string): readonly PermissionObjectHint[] =>
    objectHints?.[objectId] ?? [];
  const warnedObject = (objectId: string): boolean =>
    hintsOf(objectId).some((hint) => hint.tone === 'warning');

  /** Shows an object in Business operations, clearing what would hide it, before the focus moves to it. */
  const reveal = (): void => {
    setQuery('');
    setFilter('all');
    setToast(undefined);
    setPending(undefined);
  };
  const focusObject = (objectId: string): void => {
    requestAnimationFrame(() => {
      const title = document.getElementById(`${id}-object-${objectId}`);
      title?.focus();
      title?.scrollIntoView?.({ block: 'start' });
    });
  };
  // The object a host opens first, such as from a link to one of its rules, takes the focus once.
  useEffect(() => {
    if (!defaultObjectId || defaultTab !== 'objects') return;
    const title = document.getElementById(`${id}-object-${defaultObjectId}`);
    title?.focus();
    title?.scrollIntoView?.({ block: 'start' });
  }, [id, defaultObjectId, defaultTab]);
  /**
   * Applies a change. What it did besides the change itself is reported in a message; `extra` adds lines of the
   * caller's own, and a message for a change that also turned other actions on or off offers Undo.
   */
  const commitValue = (
    next: PermissionValue,
    changeNotices: readonly PermissionNotice[],
    extra: readonly string[] = [],
    /** What Undo restores; the draft before the change unless only what it turned on besides should go. */
    undoTo: PermissionValue = value,
  ): void => {
    // A change that alters nothing, such as a select echoing the value it was given, keeps the current message.
    if (
      !changeNotices.length &&
      !extra.length &&
      JSON.stringify(next) === JSON.stringify(value)
    ) {
      setPending(undefined);
      return;
    }
    const messages = [...extra, ...changeNotices.map(words.notice)];
    const changedOthers =
      extra.length > 0 ||
      changeNotices.some((notice) => notice.kind === 'auto-enabled');
    setShown({ value, expected: next });
    setToast(
      messages.length
        ? { messages, ...(changedOthers ? { undo: undoTo } : {}) }
        : undefined,
    );
    setPending(undefined);
    setFlash(undefined);
    onChange(next);
  };
  const commit = (change: PermissionChange, extra?: readonly string[]): void =>
    commitValue(
      { menus: value.menus, grants: change.grants },
      change.notices,
      extra,
    );
  const undo = (previous: PermissionValue): void => {
    if (readOnly) return;
    setShown({ value, expected: previous });
    setToast(undefined);
    setFlash(undefined);
    onChange(previous);
  };
  const toggle = (action: PermissionAction, enabled: boolean): void => {
    if (readOnly) return;
    if (enabled) {
      // A high-risk action is turned on only after reading what it lets a person do.
      if (action.risk === 'high') {
        setToast(undefined);
        setPending({
          message: [words.confirmRisky(action.label), action.warning]
            .filter(Boolean)
            .join(' '),
          apply: (draft) => {
            const change = setActionEnabled(
              allObjects,
              draft.grants,
              action.id,
              true,
            );
            return {
              value: { menus: draft.menus, grants: change.grants },
              notices: change.notices,
            };
          },
          detail: findAction(allObjects, action.id)?.object.notice,
        });
        return;
      }
      const change = setActionEnabled(
        allObjects,
        value.grants,
        action.id,
        true,
      );
      // Opening a settings page turns on what its resources declare for it (`defaultFor`); Undo takes back only those.
      const page = settings.find(
        (item) => !item.standalone && entryOf(item)?.id === action.id,
      );
      const linked = page?.defaults?.length
        ? enableDefaults(allObjects, change.grants, page.defaults)
        : undefined;
      if (linked?.added.length) {
        commitValue(
          { menus: value.menus, grants: linked.grants },
          [...change.notices, ...linked.notices],
          [
            words.defaultsAdded(
              linked.added.map(
                (added) => findAction(allObjects, added)?.action.label ?? added,
              ),
            ),
          ],
          { menus: value.menus, grants: change.grants },
        );
        return;
      }
      commit(change);
      return;
    }
    // Turning off what others need turns them off too, at once; the message names them and offers Undo.
    const dependents = dependentsOf(allObjects, value.grants, [action.id]);
    const cascaded =
      dependents.length && !dependents.some((item) => item.managed)
        ? [
            words.turnedOff(
              [action.label],
              dependents.map((item) => item.label),
            ),
          ]
        : [];
    commit(
      setActionEnabled(allObjects, value.grants, action.id, false),
      cascaded,
    );
  };
  const quick = (object: PermissionObject, mode: PermissionQuickSet): void => {
    if (readOnly) return;
    const { others } = quickSetRemovals(allObjects, value.grants, object, mode);
    commit(
      applyQuickSet(allObjects, value.grants, object, mode),
      others.length
        ? [
            words.turnedOff(
              [object.label],
              others.map((item) => item.label),
            ),
          ]
        : [],
    );
  };
  const quickMany = (
    targets: readonly PermissionObject[],
    mode: PermissionQuickSet,
    group: string,
  ): void => {
    if (readOnly) return;
    const others = quickSetManyRemovals(
      allObjects,
      value.grants,
      targets,
      mode,
    );
    commit(
      applyQuickSetMany(allObjects, value.grants, targets, mode),
      others.length
        ? [
            words.turnedOff(
              [group],
              others.map((item) => item.label),
            ),
          ]
        : [],
    );
  };
  const check = (node: PermissionMenuNode, checked: boolean): void => {
    if (readOnly || node.public || !isMenuToggleable(node)) return;
    const next = setMenuChecked(menus, value, node.id, checked);
    // Checking a page turns on the operations it opens with, so it does not open empty.
    const opened = checked
      ? menuLeaves([node]).filter(
          (leaf) =>
            next.menus.includes(leaf.id) && !value.menus.includes(leaf.id),
        )
      : [];
    const defaults = opened.flatMap((leaf) => menuDefaults?.[leaf.id] ?? []);
    const change = defaults.length
      ? enableDefaults(allObjects, next.grants, defaults)
      : undefined;
    commitValue(
      change ? { menus: next.menus, grants: change.grants } : next,
      change?.notices ?? [],
    );
    const first = change?.added[0];
    if (change && first) {
      const owner = findAction(allObjects, first);
      setFlash({
        menu: opened.length === 1 && opened[0] ? opened[0].id : node.id,
        actions: change.added.map(
          (id) => findAction(allObjects, id)?.action.label ?? id,
        ),
        object: owner?.object.id ?? '',
        // Undo takes back only the operations the page turned on; the page stays checked and shows what it lacks.
        undo: next,
      });
    }
  };
  /** Opens the pages an object's operations are used on, from its "page not open" note. */
  const openPages = (pages: readonly PermissionMenuNode[]): void => {
    if (readOnly) return;
    let next = value;
    for (const page of pages) next = setMenuChecked(menus, next, page.id, true);
    commitValue(next, []);
  };
  const openObject = (objectId: string): void => {
    if (!objects.some((object) => object.id === objectId)) return;
    reveal();
    setRequestedTab('objects');
    setFlash(undefined);
    focusObject(objectId);
  };
  const openAction = (actionId: string): void => {
    const found = findAction(allObjects, actionId);
    if (!found) return;
    reveal();
    setRequestedTab('objects');
    focusObject(found.object.id);
  };

  const status =
    tab === 'menus'
      ? warnings.length
        ? words.attention(warnings.length)
        : undefined
      : undefined;
  // Saving is offered while there is something to save: a bar that stays at the bottom of the screen, so the changes
  // made far down a long list can be saved without scrolling back.
  const footerBar = (
    <div
      data-slot='permission-save-bar'
      className='sticky bottom-3 z-10 mx-3 mb-3 flex min-w-0 flex-wrap items-center gap-2 rounded-lg border bg-card px-4 py-2.5 text-card-foreground shadow-sm'
    >
      <span
        role='status'
        className='mr-auto inline-flex flex-wrap items-center gap-x-3 gap-y-1 text-sm'
      >
        <span className='inline-flex items-center gap-1.5'>
          <span aria-hidden className='size-1.5 rounded-full bg-amber-400' />
          {words.unsaved}
        </span>
        {status && <span className='text-muted-foreground'>{status}</span>}
      </span>
      {footer && (
        <div className='flex flex-wrap items-center gap-2'>{footer}</div>
      )}
    </div>
  );
  const saveBar = dirty && !unrestricted && footer ? footerBar : null;

  const messages = (
    <>
      <AlertDialog
        open={Boolean(pending)}
        onOpenChange={(open: boolean) => {
          if (!open) setPending(undefined);
        }}
      >
        <AlertDialogContent size='sm'>
          <AlertDialogHeader>
            <AlertDialogTitle>{words.confirmRiskyTitle}</AlertDialogTitle>
            <AlertDialogDescription>{pending?.message}</AlertDialogDescription>
          </AlertDialogHeader>
          {pending?.detail && (
            <div className='rounded-lg border bg-muted/40 px-3 py-2 text-sm text-muted-foreground'>
              {pending.detail}
            </div>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel>{words.cancel}</AlertDialogCancel>
            <AlertDialogAction
              variant='destructive'
              onClick={() => {
                if (readOnly || !pending) return;
                const change = pending.apply(value);
                commitValue(change.value, change.notices);
              }}
            >
              {words.confirmRiskyAction}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      {toast && (
        <div
          role='status'
          data-slot='permission-toast'
          className='flex min-w-0 flex-wrap items-start gap-x-3 gap-y-1 rounded-lg border bg-foreground px-3 py-2 text-sm text-background shadow-sm'
        >
          <div className='grid min-w-0 flex-1 basis-60 gap-0.5'>
            {toast.messages.map((message) => (
              <span key={message} className='min-w-0'>
                {message}
              </span>
            ))}
          </div>
          <div className='flex shrink-0 items-center gap-2'>
            {toast.undo && !readOnly && (
              <Button
                type='button'
                variant='link'
                size='xs'
                className='h-auto p-0 text-sm text-background underline'
                onClick={() => toast.undo && undo(toast.undo)}
              >
                {words.undo}
              </Button>
            )}
            <Button
              type='button'
              variant='ghost'
              size='icon-xs'
              aria-label={words.dismiss}
              className='text-background hover:bg-background/10 hover:text-background'
              onClick={() => setToast(undefined)}
            >
              <XIcon aria-hidden />
            </Button>
          </div>
        </div>
      )}
    </>
  );

  const needle = query.trim().toLocaleLowerCase();
  const matches = (...texts: readonly (string | undefined)[]): boolean =>
    !needle || texts.some((text) => text?.toLocaleLowerCase().includes(needle));
  const toolbar = (
    <div
      data-slot='permission-toolbar'
      className='flex min-w-0 flex-wrap items-center justify-between gap-x-4 gap-y-2'
    >
      <div
        role='group'
        aria-label={words.filterAll}
        className='flex min-w-0 flex-wrap items-center gap-1.5'
      >
        {(credential
          ? FILTERS.filter((key) => key !== 'warnings')
          : FILTERS
        ).map((key) => (
          <Button
            key={key}
            type='button'
            size='xs'
            variant={filter === key ? 'default' : 'outline'}
            aria-pressed={filter === key}
            data-slot='permission-filter'
            className='rounded-full'
            onClick={() => setFilter(key)}
          >
            {key === 'all'
              ? words.filterAll
              : key === 'enabled'
                ? words.filterEnabled
                : key === 'risky'
                  ? words.filterRisky
                  : words.filterWarnings}
          </Button>
        ))}
      </div>
      <div className='flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2'>
        <label className='inline-flex cursor-pointer items-center gap-2 text-xs text-muted-foreground'>
          <Switch
            size='sm'
            checked={showIds}
            onCheckedChange={(on: boolean) => setShowIds(on)}
          />
          {words.showIds}
        </label>
        <div className='w-full @min-[44rem]/permissions:w-64'>
          <InputGroup>
            <InputGroupAddon>
              <SearchIcon aria-hidden />
            </InputGroupAddon>
            <InputGroupInput
              ref={searchRef}
              value={query}
              aria-label={words.searchTab}
              placeholder={words.searchTab}
              onChange={(event) => setQuery(event.target.value)}
            />
            {query && (
              <InputGroupAddon align='inline-end'>
                <InputGroupButton
                  type='button'
                  size='icon-xs'
                  aria-label={words.clearSearch}
                  onClick={() => {
                    setQuery('');
                    searchRef.current?.focus();
                  }}
                >
                  <XIcon aria-hidden />
                </InputGroupButton>
              </InputGroupAddon>
            )}
          </InputGroup>
        </div>
      </div>
    </div>
  );

  const shownMenus =
    filter === 'risky'
      ? []
      : filter === 'warnings'
        ? filterMenus(menus, query, false, value).flatMap(
            function keep(node): PermissionMenuNode[] {
              if (!node.children?.length)
                return emptyMenus.has(node.id) ? [node] : [];
              const children = node.children.flatMap(keep);
              return children.length ? [{ ...node, children }] : [];
            },
          )
        : filterMenus(menus, query, filter === 'enabled', value);
  const filtering = Boolean(needle) || filter !== 'all';
  const panelClass = cn('grid min-w-0 gap-3 py-4', framed && 'px-4');
  const menusPanel = (
    <div className={panelClass}>
      {readOnly && (
        <p className='text-xs text-muted-foreground'>{words.readOnly}</p>
      )}
      {warnings.map((warning) => (
        <div
          key={`${warning.menu.id}:${warning.object.id}`}
          data-slot='permission-menu-warning'
          className='flex min-w-0 flex-wrap items-center gap-2 rounded-lg border border-amber-500/40 bg-amber-500/5 px-3 py-2 text-sm text-amber-900 dark:text-amber-200'
        >
          <TriangleAlertIcon aria-hidden className='size-4 shrink-0' />
          <span className='min-w-0 flex-1 basis-60'>
            {words.emptyPage(warning.menu.label, warning.object.label)}
          </span>
          {!readOnly && (
            <Button
              type='button'
              variant='outline'
              size='sm'
              onClick={() => toggle(warning.action, true)}
            >
              {words.openView(warning.action.label)}
            </Button>
          )}
        </div>
      ))}
      {menus.length > 0 && toolbar}
      {messages}
      {menus.length && !shownMenus.length ? (
        <p role='status' className='text-sm text-muted-foreground'>
          {words.noMatchingPages}
        </p>
      ) : menus.length ? (
        <div className='min-w-0 overflow-hidden rounded-lg border'>
          <ul data-slot='permission-menus' className='min-w-0'>
            <MenuRows
              nodes={shownMenus}
              collapsed={filtering ? NO_GROUPS : collapsedGroups}
              onToggleGroup={(groupId) =>
                setCollapsedGroups((current) => {
                  const next = new Set(current);
                  if (!next.delete(groupId)) next.add(groupId);
                  return next;
                })
              }
              depth={0}
              value={value}
              objects={objects}
              readOnly={readOnly}
              labels={words}
              idPrefix={`${id}-menu`}
              empty={emptyMenus}
              flash={flash}
              onCheck={check}
              onOpenAction={openAction}
              onOpenObject={openObject}
              onUndo={
                flash?.undo && !readOnly
                  ? () => flash.undo && undo(flash.undo)
                  : undefined
              }
              showIds={showIds}
            />
          </ul>
        </div>
      ) : (
        <p className='text-sm text-muted-foreground'>{words.noMenus}</p>
      )}
    </div>
  );

  const hintLines = (objectId: string): ReactElement[] =>
    hintsOf(objectId).map((hint) => (
      <p
        key={hint.text}
        data-slot='permission-object-hint'
        data-tone={hint.tone ?? 'info'}
        className={cn(
          'col-span-full col-start-2 flex min-w-0 items-start gap-1.5 rounded-md px-2.5 py-1.5 text-xs',
          hint.tone === 'warning'
            ? 'border border-amber-500/40 bg-amber-500/5 text-amber-900 dark:text-amber-200'
            : 'bg-muted/60 text-muted-foreground',
        )}
      >
        {hint.tone === 'warning' ? (
          <TriangleAlertIcon aria-hidden className='mt-0.5 size-3 shrink-0' />
        ) : (
          <InfoIcon aria-hidden className='mt-0.5 size-3 shrink-0' />
        )}
        <span className='min-w-0'>{hint.text}</span>
      </p>
    ));

  const objectRow = (object: PermissionObject): ReactElement => {
    const titleId = `${id}-object-${object.id}`;
    const view = viewActionOf(object);
    const { basic, business } = orderedActions(object);
    const others = [...basic, ...business].filter((action) => !action.view);
    const viewOn = Boolean(view && value.grants[view.id]);
    const status = objectStatus(object, value.grants);
    const selection = quickSelection([object], value.grants);
    const settable = object.actions.some(
      (action) => !action.risk && !action.managed,
    );
    const gap = gaps.find(
      (item: PermissionPageGap) => item.object.id === object.id,
    );
    // The pages that list this object.
    const usedBy = menuLeaves(menus)
      .filter(
        (menu) =>
          menu.uses?.primary?.includes(object.id) ||
          menu.uses?.related?.includes(object.id),
      )
      .map((menu) => menu.label);
    const pages = usedBy.length ? usedBy : (object.usedOn ?? []);
    const item = (action: PermissionAction): ReactElement => (
      <OperationItem
        key={action.id}
        object={object}
        objects={allObjects}
        action={action}
        grants={value.grants}
        readOnly={readOnly}
        labels={words}
        controlId={`${id}-${action.id}`}
        // Operations need View: while it is off they read as unavailable, and checking one turns View on.
        dimmed={Boolean(view) && !action.view && !viewOn}
        onToggle={toggle}
        onScope={(target, slotId, scope) =>
          commit(
            setScopeValue(allObjects, value.grants, target.id, slotId, scope),
          )
        }
      />
    );
    return (
      <section
        key={object.id}
        aria-labelledby={titleId}
        data-slot='permission-object'
        data-state={status.state}
        className={cn(OBJECT_ROW, 'border-t py-2.5')}
      >
        <div className='flex justify-center pt-0.5'>
          <Checkbox
            aria-label={words.selectObject(object.label)}
            title={words.quickAllHint}
            checked={selection === 'all'}
            indeterminate={selection === 'some'}
            disabled={readOnly || !settable}
            className={SELECT_BOX}
            onCheckedChange={() =>
              quick(object, selection === 'all' ? 'none' : 'all')
            }
          />
        </div>
        <div className='grid min-w-0 content-start gap-0.5'>
          <div className='flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1'>
            <h3
              id={titleId}
              tabIndex={-1}
              title={object.description}
              className='text-sm font-semibold outline-none'
            >
              {object.label}
            </h3>
            <span
              className={cn(
                'rounded px-1.5 text-xs leading-5 tabular-nums',
                status.enabled
                  ? 'bg-primary/10 text-primary'
                  : 'bg-muted text-muted-foreground',
              )}
            >
              <span aria-hidden>
                {status.enabled}/{status.total}
              </span>
              <span className='sr-only'>
                {status.enabled
                  ? words.objectEnabled(status.enabled, status.total)
                  : words.objectOff}
              </span>
            </span>
          </div>
          {showIds && object.code && <IdCode code={object.code} />}
          {gap ? (
            <div
              role='note'
              data-slot='permission-object-page-gap'
              className='grid min-w-0 justify-items-start gap-1 text-xs text-amber-700 dark:text-amber-400'
            >
              <span className='flex min-w-0 items-start gap-1'>
                <TriangleAlertIcon
                  aria-hidden
                  className='mt-0.5 size-3 shrink-0'
                />
                <span className='min-w-0'>
                  {words.missingPage(gap.menus.map((menu) => menu.label))}
                </span>
              </span>
              {!readOnly && (
                <Button
                  type='button'
                  variant='outline'
                  size='xs'
                  data-slot='permission-object-open-page'
                  onClick={() => openPages(gap.menus)}
                >
                  {words.openPage}
                </Button>
              )}
            </div>
          ) : credential && !pages.length ? null : (
            // A credential opens no page, so it has nothing to say about an object no page uses.
            <p
              data-slot='permission-object-used-on'
              className='text-xs break-words text-muted-foreground'
            >
              {pages.length ? words.usedOn(pages) : words.notOnPage}
            </p>
          )}
        </div>
        <div className='col-start-2 min-w-0 @min-[44rem]/permissions:col-start-auto'>
          {view ? (
            item(view)
          ) : (
            <span
              aria-hidden
              className='hidden text-muted-foreground/50 @min-[44rem]/permissions:inline'
            >
              —
            </span>
          )}
        </div>
        <div className='col-start-2 min-w-0 @min-[44rem]/permissions:col-start-auto'>
          {others.length ? (
            <ul
              data-slot='permission-actions'
              className='flex min-w-0 flex-wrap gap-2'
            >
              {others.map((action) => (
                <li key={action.id} className='min-w-0'>
                  {item(action)}
                </li>
              ))}
            </ul>
          ) : (
            <span
              aria-hidden
              className='hidden text-muted-foreground/50 @min-[44rem]/permissions:inline'
            >
              —
            </span>
          )}
        </div>
        {hintLines(object.id)}
        {object.notice && (
          <div
            data-slot='permission-object-notice'
            className='col-span-full col-start-2 flex min-w-0 items-start gap-2 rounded-lg border bg-muted/40 px-3 py-2 text-sm text-muted-foreground'
          >
            <InfoIcon aria-hidden className='mt-0.5 size-4 shrink-0' />
            <div className='min-w-0'>{object.notice}</div>
          </div>
        )}
        {object.footnote && (
          <p
            data-slot='permission-object-footnote'
            className='col-span-full col-start-2 min-w-0 text-xs text-muted-foreground'
          >
            {object.footnote}
          </p>
        )}
      </section>
    );
  };

  /** The action that opens a settings page: its first object's View, or that object's first action. */
  const entryOf = (
    page: PermissionSettingsPage,
  ): PermissionAction | undefined => {
    if (credential || page.standalone) return undefined;
    const first = page.objects[0];
    return first ? (viewActionOf(first) ?? first.actions[0]) : undefined;
  };
  const canOpenPage = (page: PermissionSettingsPage): boolean => {
    const entry = entryOf(page);
    return Boolean(entry && value.grants[entry.id]);
  };
  /**
   * A module whose actions are on while its page is closed: `warn` when an action needs the page, `fine` when only
   * objects that work without it (`linkPage: false`) are on.
   */
  const pageAccessState = (
    page: PermissionSettingsPage,
  ): 'warn' | 'fine' | 'missing' | undefined => {
    const entry = entryOf(page);
    if (!entry) return undefined;
    if (value.grants[entry.id])
      // The page opens, but what it lists cannot be viewed: it opens empty.
      return page.defaults?.some((id) => !value.grants[id])
        ? 'missing'
        : undefined;
    const on = page.objects.filter((object) =>
      object.actions.some(
        (action) => action.id !== entry.id && value.grants[action.id],
      ),
    );
    if (!on.length) return undefined;
    return on.some((object) => !page.unlinked?.includes(object.id))
      ? 'warn'
      : 'fine';
  };
  const pageRisky = (page: PermissionSettingsPage): boolean =>
    page.objects.some((object) => object.actions.some((action) => action.risk));
  const pageWarned = (page: PermissionSettingsPage): boolean =>
    pageAccessState(page) === 'warn' ||
    pageAccessState(page) === 'missing' ||
    page.objects.some((object) => warnedObject(object.id));
  const shownSettings = settings.filter(
    (page) =>
      (matches(page.label, page.code) ||
        page.objects.some((object) =>
          object.actions.some((action) => matches(action.label)),
        )) &&
      (filter !== 'enabled' || settingsLevel(page, value.grants) !== 'none') &&
      (filter !== 'risky' || pageRisky(page)) &&
      (filter !== 'warnings' || pageWarned(page)),
  );
  const settingsGroups = [
    ...new Set(shownSettings.map((page) => page.group ?? '')),
  ];
  const settingsGrouped =
    new Set(settings.map((page) => page.group ?? '')).size > 1;
  const visibleSettings = settings.filter(canOpenPage);
  const settingsRowClass = credential ? CREDENTIAL_SETTINGS_ROW : SETTINGS_ROW;
  const settingsItem = (
    object: PermissionObject,
    action: PermissionAction,
    dimmed: boolean,
  ): ReactElement => (
    <OperationItem
      key={action.id}
      object={object}
      objects={allObjects}
      action={action}
      grants={value.grants}
      readOnly={readOnly}
      labels={words}
      controlId={`${id}-${action.id}`}
      dimmed={dimmed}
      onToggle={toggle}
      onScope={(target, slotId, scope) =>
        commit(
          setScopeValue(allObjects, value.grants, target.id, slotId, scope),
        )
      }
    />
  );
  // A settings object's notice explains what its actions allow: it shows once any of them is on, and before turning on
  // a high-risk one.
  const noticeShown = (object: PermissionObject): boolean =>
    object.actions.some((action) => value.grants[action.id]);
  const settingsRow = (page: PermissionSettingsPage): ReactElement => {
    const titleId = `${id}-settings-${page.id}`;
    const entry = entryOf(page);
    const entryObject = page.objects[0];
    const entryOn = Boolean(entry && value.grants[entry.id]);
    const status = objectStatus(settingsPageObject(page), value.grants);
    const selection = quickSelection(page.objects, value.grants);
    const settable = page.objects.some((object) =>
      object.actions.some((action) => !action.risk && !action.managed),
    );
    const access = pageAccessState(page);
    // The page's other actions, object by object; an object's label shows when the page holds several.
    const lines = page.objects
      .map((object) => ({
        object,
        actions: [
          ...orderedActions(object).basic,
          ...orderedActions(object).business,
        ].filter((action) => action.id !== entry?.id),
      }))
      .filter((line) => line.actions.length > 0);
    return (
      <section
        key={page.id}
        aria-labelledby={titleId}
        data-slot='permission-settings-page'
        data-state={status.state}
        className={cn(settingsRowClass, 'border-t py-2.5')}
      >
        <div className='flex justify-center pt-0.5'>
          <Checkbox
            aria-label={words.selectObject(page.label)}
            title={words.quickAllHint}
            checked={selection === 'all'}
            indeterminate={selection === 'some'}
            disabled={readOnly || !settable}
            className={SELECT_BOX}
            onCheckedChange={() =>
              quickMany(
                page.objects,
                selection === 'all' ? 'none' : 'all',
                page.label,
              )
            }
          />
        </div>
        <div className='grid min-w-0 content-start gap-0.5'>
          <div className='flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1'>
            <h3
              id={titleId}
              title={page.description}
              className='text-sm font-semibold'
            >
              {page.label}
            </h3>
            <span
              className={cn(
                'rounded px-1.5 text-xs leading-5 tabular-nums',
                status.enabled
                  ? 'bg-primary/10 text-primary'
                  : 'bg-muted text-muted-foreground',
              )}
            >
              <span aria-hidden>
                {status.enabled}/{status.total}
              </span>
              <span className='sr-only'>
                {status.enabled
                  ? words.objectEnabled(status.enabled, status.total)
                  : words.objectOff}
              </span>
            </span>
          </div>
          {showIds && (page.code ?? entryObject?.code) && (
            <IdCode code={(page.code ?? entryObject?.code)!} />
          )}
        </div>
        {!credential && (
          <div className='col-start-2 grid min-w-0 content-start justify-items-start gap-1.5 @min-[44rem]/permissions:col-start-auto'>
            {page.standalone ? (
              <span
                data-slot='permission-settings-no-page'
                className='rounded bg-muted px-1.5 text-xs leading-5 text-muted-foreground'
              >
                {words.noSettingsPageEntry}
              </span>
            ) : (
              entry && entryObject && settingsItem(entryObject, entry, false)
            )}
            {access === 'fine' && (
              <span
                data-slot='permission-settings-page-optional'
                className='inline-flex items-center gap-1 rounded bg-emerald-500/10 px-1.5 text-xs leading-5 text-emerald-800 dark:text-emerald-300'
              >
                <CircleCheckIcon aria-hidden className='size-3' />
                {words.noPageNeeded}
              </span>
            )}
          </div>
        )}
        <div className='col-start-2 grid min-w-0 content-start gap-3 @min-[44rem]/permissions:col-start-auto'>
          {lines.length ? (
            lines.map(({ object, actions }) => (
              <div key={object.id} className='grid min-w-0 gap-1.5'>
                {lines.length > 1 && (
                  <span className='text-xs leading-5 font-semibold'>
                    {object.label}
                  </span>
                )}
                <ul
                  data-slot='permission-actions'
                  className='flex min-w-0 flex-wrap gap-2'
                >
                  {actions.map((action) => (
                    <li key={action.id} className='min-w-0'>
                      {settingsItem(
                        object,
                        action,
                        Boolean(entry) &&
                          object === entryObject &&
                          !entryOn &&
                          !page.standalone,
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))
          ) : (
            <span
              aria-hidden
              className='hidden text-muted-foreground/50 @min-[44rem]/permissions:inline'
            >
              —
            </span>
          )}
        </div>
        {access === 'warn' && entry && entryObject && (
          <div
            role='note'
            data-slot='permission-settings-page-gap'
            className='col-span-full col-start-2 flex min-w-0 flex-wrap items-center gap-2 rounded-md border border-amber-500/40 bg-amber-500/5 px-2.5 py-1.5 text-xs text-amber-900 dark:text-amber-200'
          >
            <TriangleAlertIcon aria-hidden className='size-3 shrink-0' />
            <span className='min-w-0 flex-1 basis-48'>{words.pageNotOpen}</span>
            {!readOnly && (
              <Button
                type='button'
                variant='outline'
                size='xs'
                onClick={() => toggle(entry, true)}
              >
                {words.openPage}
              </Button>
            )}
          </div>
        )}
        {access === 'missing' && (
          <div
            role='note'
            data-slot='permission-settings-missing-view'
            className='col-span-full col-start-2 flex min-w-0 flex-wrap items-center gap-2 rounded-md border border-amber-500/40 bg-amber-500/5 px-2.5 py-1.5 text-xs text-amber-900 dark:text-amber-200'
          >
            <TriangleAlertIcon aria-hidden className='size-3 shrink-0' />
            <span className='min-w-0 flex-1 basis-48'>
              {words.pageMissingView}
            </span>
            {!readOnly &&
              (page.defaults ?? [])
                .filter((id) => !value.grants[id])
                .map((id) => {
                  const found = findAction(allObjects, id);
                  return found ? (
                    <Button
                      key={id}
                      type='button'
                      variant='outline'
                      size='xs'
                      onClick={() => toggle(found.action, true)}
                    >
                      {words.openView(found.action.label)}
                    </Button>
                  ) : null;
                })}
          </div>
        )}
        {page.objects.flatMap((object) => hintLines(object.id))}
        {page.objects.map(
          (object) =>
            noticeShown(object) &&
            object.notice && (
              <div
                key={object.id}
                data-slot='permission-object-notice'
                className='col-span-full col-start-2 flex min-w-0 items-start gap-2 rounded-lg border bg-muted/40 px-3 py-2 text-xs text-muted-foreground'
              >
                <InfoIcon aria-hidden className='mt-0.5 size-4 shrink-0' />
                <div className='min-w-0'>{object.notice}</div>
              </div>
            ),
        )}
        {page.objects.map(
          (object) =>
            object.footnote && (
              <p
                key={`${object.id}-footnote`}
                data-slot='permission-object-footnote'
                className='col-span-full col-start-2 min-w-0 text-xs text-muted-foreground'
              >
                {object.footnote}
              </p>
            ),
        )}
      </section>
    );
  };
  const settingsPanel = (
    <div className={panelClass}>
      {readOnly && (
        <p className='text-xs text-muted-foreground'>{words.readOnly}</p>
      )}
      {!credential && (
        <p
          data-slot='permission-settings-summary'
          className='rounded-lg bg-muted/50 px-3 py-2 text-sm'
        >
          {visibleSettings.length
            ? words.settingsVisible(visibleSettings.map((page) => page.label))
            : words.settingsNoneVisible}
        </p>
      )}
      {toolbar}
      {messages}
      {shownSettings.length ? (
        <div
          data-slot='permission-settings-table'
          className='min-w-0 overflow-hidden rounded-lg border'
        >
          <div
            aria-hidden
            className={cn(
              settingsRowClass,
              'hidden bg-muted/40 py-2 text-xs font-medium text-muted-foreground @min-[44rem]/permissions:grid',
            )}
          >
            <span />
            <span>{words.settingsPageColumn}</span>
            {!credential && <span>{words.settingsEntryColumn}</span>}
            <span>{words.settingsActionsColumn}</span>
          </div>
          {settingsGroups.map((group) => {
            const members = settings.filter(
              (page) => (page.group ?? '') === group,
            );
            const targets = members.flatMap((page) => page.objects);
            const selection = quickSelection(targets, value.grants);
            const withPages = credential
              ? []
              : members.filter((page) => !page.standalone);
            const opened = withPages.filter(canOpenPage).length;
            return (
              <div
                key={group}
                role='group'
                aria-label={group || undefined}
                data-slot='permission-settings-group'
                className='min-w-0'
              >
                {settingsGrouped && group && (
                  <div
                    className={cn(
                      settingsRowClass,
                      'items-center border-t bg-muted/60 py-2',
                    )}
                  >
                    <div className='flex justify-center'>
                      <Checkbox
                        aria-label={words.selectGroup(group)}
                        title={words.quickAllHint}
                        checked={selection === 'all'}
                        indeterminate={selection === 'some'}
                        disabled={readOnly}
                        className={SELECT_BOX}
                        onCheckedChange={() =>
                          quickMany(
                            targets,
                            selection === 'all' ? 'none' : 'all',
                            group,
                          )
                        }
                      />
                    </div>
                    <div className='col-span-full col-start-2 flex min-w-0 flex-wrap items-baseline gap-x-2'>
                      <h2 className='text-sm font-semibold'>{group}</h2>
                      <span className='text-xs text-muted-foreground tabular-nums'>
                        {withPages.length
                          ? words.settingsGroupEnabled(opened, withPages.length)
                          : words.objectEnabled(
                              objectCount(targets, value.grants).enabled,
                              objectCount(targets, value.grants).total,
                            )}
                      </span>
                    </div>
                  </div>
                )}
                {shownSettings
                  .filter((page) => (page.group ?? '') === group)
                  .map(settingsRow)}
              </div>
            );
          })}
        </div>
      ) : (
        <p role='status' className='px-2 py-3 text-sm text-muted-foreground'>
          {words.noResults}
        </p>
      )}
    </div>
  );

  const objectRisky = (object: PermissionObject): boolean =>
    object.actions.some((action) => action.risk);
  const objectWarned = (object: PermissionObject): boolean =>
    gaps.some((gap) => gap.object.id === object.id) ||
    warnings.some((warning) => warning.object.id === object.id) ||
    warnedObject(object.id);
  const shownObjects = filterObjects(objects, query).filter(
    (object) =>
      (filter !== 'enabled' ||
        objectStatus(object, value.grants).enabled > 0) &&
      (filter !== 'risky' || objectRisky(object)) &&
      (filter !== 'warnings' || objectWarned(object)),
  );
  const groups = [...new Set(shownObjects.map((object) => object.group ?? ''))];
  // Group titles only tell groups apart, so a single group shows none.
  const grouped = new Set(objects.map((object) => object.group ?? '')).size > 1;
  const shownLapsed = (lapsed ?? []).filter(
    (grant) =>
      filter !== 'enabled' &&
      filter !== 'risky' &&
      matches(grant.label, grant.object),
  );
  const objectsPanel = (
    <div className={panelClass}>
      {/* The hint explains how pages turn operations on; a credential opens no page. */}
      {objects.length > 0 && !credential && (
        <p
          data-slot='permission-objects-hint'
          className='flex min-w-0 items-start gap-2 rounded-lg bg-primary/5 px-3 py-2 text-xs text-muted-foreground'
        >
          <InfoIcon aria-hidden className='mt-0.5 size-3.5 shrink-0' />
          <span className='min-w-0'>{words.objectsHint}</span>
        </p>
      )}
      {(objects.length > 0 || Boolean(lapsed?.length)) && toolbar}
      {readOnly && (
        <p className='text-xs text-muted-foreground'>{words.readOnly}</p>
      )}
      {messages}
      {shownObjects.length ? (
        <nav
          aria-label={words.objects}
          data-slot='permission-object-table'
          className='min-w-0 overflow-hidden rounded-lg border'
        >
          <div
            aria-hidden={grouped}
            className={cn(
              OBJECT_ROW,
              'bg-muted/40 py-2 text-xs font-medium text-muted-foreground',
              grouped && 'hidden @min-[44rem]/permissions:grid',
            )}
          >
            <div className='flex justify-center'>
              {!grouped && (
                <Checkbox
                  aria-label={words.selectAll}
                  title={words.quickAllHint}
                  checked={quickSelection(objects, value.grants) === 'all'}
                  indeterminate={
                    quickSelection(objects, value.grants) === 'some'
                  }
                  disabled={readOnly}
                  className={SELECT_BOX}
                  onCheckedChange={() =>
                    quickMany(
                      objects,
                      quickSelection(objects, value.grants) === 'all'
                        ? 'none'
                        : 'all',
                      words.selectAll,
                    )
                  }
                />
              )}
            </div>
            <span className={cn(!grouped && 'self-center')}>
              {words.objectColumn}
            </span>
            <span className='hidden @min-[44rem]/permissions:inline'>
              {words.viewColumn}
            </span>
            <span className='hidden @min-[44rem]/permissions:inline'>
              {words.operationsColumn}
            </span>
          </div>
          {groups.map((group) => {
            const members = objects.filter(
              (object) => (object.group ?? '') === group,
            );
            const shown = shownObjects.filter(
              (object) => (object.group ?? '') === group,
            );
            const selection = quickSelection(members, value.grants);
            const enabled = members.filter(
              (object) => objectStatus(object, value.grants).enabled,
            ).length;
            return (
              <div
                key={group}
                role='group'
                aria-label={group || undefined}
                data-slot='permission-object-group'
                className='min-w-0'
              >
                {grouped && group && (
                  <div
                    className={cn(
                      OBJECT_ROW,
                      'items-center border-t bg-muted/60 py-2',
                    )}
                  >
                    <div className='flex justify-center'>
                      <Checkbox
                        aria-label={words.selectGroup(group)}
                        title={words.quickAllHint}
                        checked={selection === 'all'}
                        indeterminate={selection === 'some'}
                        disabled={readOnly}
                        className={SELECT_BOX}
                        onCheckedChange={() =>
                          quickMany(
                            members,
                            selection === 'all' ? 'none' : 'all',
                            group,
                          )
                        }
                      />
                    </div>
                    <div className='col-span-full col-start-2 flex min-w-0 flex-wrap items-baseline gap-x-2'>
                      <h2 className='text-sm font-semibold'>{group}</h2>
                      <span className='text-xs text-muted-foreground tabular-nums'>
                        {words.groupEnabled(enabled, members.length)}
                      </span>
                    </div>
                  </div>
                )}
                {shown.map(objectRow)}
              </div>
            );
          })}
        </nav>
      ) : (
        <p
          role='status'
          data-slot='permission-objects-empty'
          className='rounded-lg border border-dashed px-3 py-6 text-center text-sm text-muted-foreground'
        >
          {objects.length ? words.noResults : words.empty}
        </p>
      )}
      {shownLapsed.length > 0 && (
        <section
          data-slot='permission-lapsed-list'
          aria-label={words.lapsedHeading}
          className='grid min-w-0 gap-2 rounded-lg border border-dashed border-amber-500/50 bg-amber-500/5 px-3 py-2.5'
        >
          <div className='grid gap-0.5'>
            <h3 className='text-sm font-semibold'>{words.lapsedHeading}</h3>
            <p className='text-xs text-muted-foreground'>{words.lapsedHint}</p>
          </div>
          <ul className='flex min-w-0 flex-wrap gap-2'>
            {shownLapsed.map((grant) => (
              <li
                key={grant.id}
                data-slot='permission-lapsed-grant'
                className='inline-flex min-w-0 flex-wrap items-center gap-1.5 rounded-md border border-dashed border-amber-500/50 bg-background px-2 py-1 text-sm'
              >
                <span className='min-w-0 break-words text-muted-foreground line-through'>
                  {grant.object
                    ? `${grant.object} · ${grant.label}`
                    : grant.label}
                </span>
                <span className='rounded bg-amber-500/10 px-1.5 text-xs leading-5 text-amber-800 dark:text-amber-300'>
                  {words.lapsed}
                </span>
                {showIds && <IdCode code={grant.id} />}
                {onRemoveLapsed && !readOnly && (
                  <Button
                    type='button'
                    variant='link'
                    size='xs'
                    className='h-auto p-0 text-xs'
                    onClick={() => onRemoveLapsed(grant.id)}
                  >
                    {words.removeLapsed}
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );

  const tabCount = (count: string, key: string): ReactElement | null =>
    showTabCounts ? (
      <span
        data-slot='permission-tab-count'
        data-tab={key}
        className='rounded-full bg-muted px-1.5 text-xs leading-5 font-normal text-muted-foreground tabular-nums group-data-active/tabs-trigger:bg-primary/10 group-data-active/tabs-trigger:text-primary'
      >
        {count}
      </span>
    ) : null;

  return (
    <div
      data-slot='permission-editor'
      className={cn(
        '@container/permissions min-w-0',
        framed && 'rounded-lg border bg-card text-card-foreground',
        className,
      )}
    >
      {(header || unrestricted) && (
        <div
          className={cn(
            'pb-1',
            framed && 'px-4 pt-3',
            tabVariant === 'folder' && 'bg-muted/50 pb-3',
          )}
        >
          {header ?? (
            <h2 className='text-base font-semibold'>
              {words.unrestrictedTitle}
            </h2>
          )}
          {unrestricted && (
            <p className='mt-3 text-sm text-muted-foreground'>
              {words.unrestrictedDescription}
            </p>
          )}
        </div>
      )}
      {tab && (
        <Tabs
          className='gap-0'
          value={tab}
          onValueChange={(next: string) => {
            setRequestedTab(next);
            setToast(undefined);
            setPending(undefined);
            setFlash(undefined);
            setQuery('');
            setFilter('all');
          }}
        >
          <div
            className={cn(
              'overflow-x-auto',
              framed && 'px-4',
              tabVariant === 'folder' &&
                'bg-muted/50 shadow-[inset_0_-1px_var(--border)]',
            )}
          >
            <TabsList
              variant={tabVariant}
              activateOnFocus={tabVariant === 'folder'}
              className={cn(
                tabVariant === 'folder'
                  ? 'flex w-max group-data-horizontal/tabs:h-9'
                  : // On a phone the tabs wrap onto a second row, so every area stays in reach without scrolling.
                    'flex w-full flex-wrap justify-start gap-x-3 gap-y-0 py-0 group-data-horizontal/tabs:h-auto [&>*]:h-10',
              )}
            >
              {visibleBuiltIns.includes('menus') && (
                <TabsTrigger value='menus' className={TAB_TRIGGER}>
                  <LayoutGridIcon aria-hidden />
                  {words.menusTab}
                  {tabCount(
                    words.tabCount(menuTotals.checked, menuTotals.total),
                    'menus',
                  )}
                  <TabBadge count={tabBadges?.menus} labels={words} />
                </TabsTrigger>
              )}
              {visibleBuiltIns.includes('objects') && (
                <TabsTrigger value='objects' className={TAB_TRIGGER}>
                  <BriefcaseBusinessIcon aria-hidden />
                  {words.objectsTab}
                  {tabCount(
                    String(
                      credential
                        ? enabledActions(objects)
                        : objectTotals.enabled,
                    ),
                    'objects',
                  )}
                  <TabBadge count={tabBadges?.objects} labels={words} />
                </TabsTrigger>
              )}
              {visibleBuiltIns.includes('settings') && (
                <TabsTrigger value='settings' className={TAB_TRIGGER}>
                  <SlidersHorizontalIcon aria-hidden />
                  {words.settingsTab}
                  {tabCount(
                    credential
                      ? String(
                          enabledActions(
                            settings.flatMap((page) => page.objects),
                          ),
                        )
                      : words.tabCount(
                          settingsTotals.enabled,
                          settingsTotals.total,
                        ),
                    'settings',
                  )}
                  <TabBadge count={tabBadges?.settings} labels={words} />
                </TabsTrigger>
              )}
              {extraTabs.map((extra) => (
                <TabsTrigger
                  key={extra.value}
                  value={extra.value}
                  className={TAB_TRIGGER}
                >
                  {extra.icon ?? <BlocksIcon aria-hidden />}
                  {extra.label}
                  {extra.count !== undefined &&
                    tabCount(extra.count, extra.value)}
                  <TabBadge count={tabBadges?.[extra.value]} labels={words} />
                </TabsTrigger>
              ))}
            </TabsList>
          </div>
          <TabsContent key={tab} value={tab}>
            {extraTabs.some((extra) => extra.value === tab) ? (
              <div className={cn('min-w-0 py-4', framed && 'px-4')}>
                {extraTabs.find((extra) => extra.value === tab)?.content}
              </div>
            ) : tab === 'menus' && builtInTabs.includes('menus') ? (
              menusPanel
            ) : tab === 'settings' &&
              settings.length &&
              builtInTabs.includes('settings') ? (
              settingsPanel
            ) : tab === 'objects' ? (
              objectsPanel
            ) : null}
          </TabsContent>
        </Tabs>
      )}
      {saveBar}
    </div>
  );
}
