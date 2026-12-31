/**
 * A controlled role editor. Page access: a tree of checkboxes, in collapsible groups, that decides which pages a role
 * opens and the operations a page turns on by default. Business operations: one row per object, its actions side by
 * side with View first, each with its data scope, set once for every page that uses the object. System settings: one
 * row per settings module, a switch that opens its page and its actions in an aligned grid. Hosts add tabs of their
 * own, such as Members. The host owns the catalog, loading, Save and persistence; this component only edits the draft
 * it is given. The rows lay out in columns when their list is wide enough and stack when it is not.
 */
import {
  ArrowUpRightIcon,
  BlocksIcon,
  BriefcaseBusinessIcon,
  ChevronDownIcon,
  Code2Icon,
  InfoIcon,
  LayoutGridIcon,
  SearchIcon,
  ShieldAlertIcon,
  SlidersHorizontalIcon,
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
  type ComponentProps,
  type ReactElement,
  type ReactNode,
} from 'react';
import { ListEmpty, ListNoResults } from '@nocobase/app-client';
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
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '#components/ui/tooltip';
import { HumanOnlyTag } from './human-only-tag.js';
import {
  applyQuickSet,
  applyQuickSetMany,
  quickSelection,
  quickToggle,
  quickSetManyRemovals,
  enableDefaults,
  menuActionCount,
  menuLeaves,
  pageAccessGaps,
  settingsLevel,
  configurationLocked,
  dependentsOf,
  effectiveScopeValue,
  permissionChanges,
  blockedLeaderObject,
  followedObject,
  filterObjects,
  findAction,
  isMenuChecked,
  isMenuToggleable,
  menuCheckState,
  menuWarnings,
  mergeNotices,
  narrowerOptions,
  objectStatus,
  orderedActions,
  ownScopeValue,
  quickSetRemovals,
  setActionEnabled,
  setMenuChecked,
  setScopeValue,
  settingsPageMissing,
  settingsPageObject,
  slotOptions,
  viewActionOf,
  viewScopeLabel,
  viewScopeReady,
  viewScopeValue,
  type PermissionAction,
  type PermissionChange,
  type PermissionGrants,
  type PermissionMenuNode,
  type PermissionMenuWarning,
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
  /** @deprecated Tabs show only their icon and title; ignored. */
  readonly count?: string | undefined;
  readonly content: ReactNode;
}

export interface PermissionEditorLabels {
  readonly menusTab: string;
  readonly objectsTab: string;
  readonly settingsTab: string;
  readonly noMenus: string;
  readonly openView: (action: string) => string;
  /** An action named with its object, as `openView` receives it on a page of several objects. */
  readonly objectAction?:
    ((object: string, action: string) => string) | undefined;
  /** @deprecated No longer shown; an empty page reads as "Opens empty" with its fix. */
  readonly emptyPage?: ((menu: string, object: string) => string) | undefined;
  /** @deprecated The editor shows no counts. */
  readonly attention?: ((count: number) => string) | undefined;
  /** @deprecated The editor shows no counts. */
  readonly objectEnabled?:
    ((enabled: number, total: number) => string) | undefined;
  /** @deprecated The editor shows no counts. */
  readonly objectOff?: string | undefined;
  /** @deprecated View sits among the other operations; there is no View column. */
  readonly viewColumn?: string | undefined;
  /** @deprecated The editor shows no counts. */
  readonly groupEnabled?:
    ((enabled: number, total: number) => string) | undefined;
  /** @deprecated The editor shows no counts. */
  readonly operationCount?:
    ((enabled: number, total: number) => string) | undefined;
  /** @deprecated The editor shows no counts. */
  readonly settingsGroupEnabled?:
    ((enabled: number, total: number) => string) | undefined;
  /** @deprecated The editor shows no counts. */
  readonly groupChecked?:
    ((checked: number, total: number) => string) | undefined;
  /** @deprecated The editor shows no counts. */
  readonly tabChanges?: ((count: number) => string) | undefined;
  /** A menu without a permission of its own: it shows while this action is on, set on the object. */
  readonly opensWith: (action: string) => string;
  readonly objects: string;
  readonly search: string;
  readonly clearSearch: string;
  readonly noResults: string;
  readonly empty: string;
  /** The column titles of the Operations table. */
  readonly objectColumn: string;
  readonly operationsColumn: string;
  /** The group of ungrouped objects, while the others are in groups of their own. */
  readonly otherGroup: string;
  /** The checkbox of an object, a group or every object: on turns every operation but risky ones on, off turns all off. */
  readonly selectObject: (object: string) => string;
  readonly selectGroup: (group: string) => string;
  readonly selectAll: string;
  readonly quickAllHint: string;
  /** A follower's scope tag while it follows View. */
  readonly sameAsViewShort: string;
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
  /** Before turning on several high-risk actions at once in credential mode. */
  readonly confirmRiskyMany?:
    ((actions: readonly string[]) => string) | undefined;
  readonly confirmRiskyTitle: string;
  readonly confirmRiskyAction: string;
  readonly cancel: string;
  readonly dismiss: string;
  readonly notice: (notice: PermissionNotice) => string;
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
  /** The switch that lets a role open a settings page. */
  readonly enterPage: string;
  readonly searchSettings: string;
  /** Above the settings pages: the ones this role sees in System settings. */
  readonly settingsVisible: (pages: readonly string[]) => string;
  readonly settingsNoneVisible: string;
  /** Compact summary pill in the System settings toolbar: opened pages out of pages with an entry. */
  readonly settingsPagesOpen?:
    ((visible: number, total: number) => string) | undefined;
  /** Beside a public page, which has no checkbox. */
  readonly publicPage: string;
  readonly searchPages: string;
  readonly onlyChecked: string;
  readonly noMatchingPages: string;
  readonly toggleGroup: (group: string) => string;
  readonly usedOnLabel: string;
  readonly pageOpens: string;
  readonly pageClosed: string;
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
  /** The Enter page cell of a settings capability without a page of its own, on a narrow list. */
  readonly noSettingsPageEntry: string;
  /** A settings module whose actions are on while its page is not open. */
  readonly pageNotOpen: string;
  readonly openPage: string;
  /** @deprecated No longer shown inline; unlinked resources work without cluttering the row. */
  readonly noPageNeeded?: string | undefined;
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
  /** @deprecated Tabs show only their icon and title; ignored. */
  readonly showTabCounts?: boolean;
  /** Tabs after the built-in ones. */
  readonly tabs?: readonly PermissionEditorExtraTab[] | undefined;
  /** @deprecated Tabs show no change counts; ignored. */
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
  /**
   * Shows the first of these objects, in the table's order, each time a new request is passed: opens Business
   * operations, clears the search and filter and unfolds its group. The host moves the focus, such as to a control
   * of its own in that object's row.
   */
  readonly revealObjects?: { readonly ids: readonly string[] } | undefined;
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
  /**
   * Ask before turning on a high-risk operation. Defaults to `Boolean(credential)`: credentials confirm in place,
   * while role editors review every high-risk grant together before saving.
   */
  readonly confirmHighRisk?: boolean | undefined;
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
  noMenus: 'No menus',
  openView: (action) => `Turn on “${action}”`,
  objectAction: (object, action) => `${object}: ${action}`,
  opensWith: (action) => `Shown with “${action}”`,
  objects: 'Business operations',
  search: 'Search objects or actions',
  clearSearch: 'Clear search',
  noResults: 'No matching objects or actions',
  empty: 'No business objects to configure',
  objectColumn: 'Module',
  operationsColumn: 'Operations',
  otherGroup: 'Other',
  selectObject: (object) => `All operations on ${object}`,
  selectGroup: (group) => `All operations in ${group}`,
  selectAll: 'All operations',
  quickAllHint: 'Turns on or off all configurable operations',
  sameAsViewShort: 'Same as view',
  objectsHint:
    'Checking a page also checks the default operations that can be turned on automatically. Permission changes take effect only after you save them. Click a tag to adjust the data scope; a dashed tag uses the view scope and changes with it.',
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
    'This role has every permission, including ones added later. Its permissions are read-only.',
  confirmDisable: (actions, dependents) =>
    `Turning off ${list(actions)} also turns off ${list(dependents)}, which ${dependents.length === 1 ? 'needs' : 'need'} it.`,
  confirm: 'Turn off',
  confirmDisableTitle: 'Turn these off too?',
  confirmRisky: (action) => `“${action}” is a high-risk operation.`,
  confirmRiskyMany: (actions) =>
    `This turns on ${actions.length} high-risk operations: ${list(actions)}.`,
  confirmRiskyTitle: 'Turn on a high-risk operation?',
  confirmRiskyAction: 'Turn on',
  cancel: 'Cancel',
  dismiss: 'Dismiss',
  opensEmpty: 'Opens empty',
  defaultsAdded: (actions) =>
    `Also allowed ${list(actions.map((action) => `“${action}”`))} with the default scope.`,
  adjustOperations: 'Adjust operations',
  usedOn: (pages) => `Used on: ${list(pages)}`,
  notOnPage: 'Not used on any page',
  missingPage: (pages) =>
    `This role cannot open ${list(pages.map((page) => `“${page}”`))}: these operations work only through other pages or the API.`,
  sensitive: 'Sensitive',
  highRisk: 'High risk',
  settingsPageColumn: 'Module',
  settingsEntryColumn: 'Enter page',
  settingsActionsColumn: 'Operations',
  enterPage: 'Enter page',
  searchSettings: 'Search settings pages or operations',
  settingsVisible: (pages) =>
    `This role sees in System settings: ${list(pages)}.`,
  settingsNoneVisible: 'This role sees no System settings pages.',
  settingsPagesOpen: (visible, total) => `${visible} / ${total} pages open`,
  publicPage: 'Everyone',
  searchPages: 'Search pages',
  onlyChecked: 'Only checked',
  noMatchingPages: 'No matching pages',
  toggleGroup: (group) => `Show or hide ${group}`,
  usedOnLabel: 'Used on',
  pageOpens: 'This role opens this page',
  pageClosed: 'This role cannot open this page',
  notice: (notice) =>
    notice.kind === 'scope-reset'
      ? `${list(notice.actions)} ${notice.actions.length === 1 ? 'is' : 'are'} now limited to the view scope (${notice.view}) and will not widen when view does.`
      : notice.kind === 'auto-enabled'
        ? `Also turned on ${list(notice.actions)}, which this needs.`
        : notice.kind === 'missing-requirement'
          ? [
              `${list(notice.blocked)} ${notice.blocked.length === 1 ? 'stays' : 'stay'} off.`,
              notice.actions.length
                ? `Turn on ${list(notice.actions)} first: ${notice.actions.length === 1 ? 'it is' : 'they are'} never turned on automatically.`
                : '',
              notice.managed.length
                ? `${list(notice.managed)} ${notice.managed.length === 1 ? 'is' : 'are'} managed by the application and cannot be turned on here.`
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
    const other = followedObject(object, slot, objects, grants);
    const same = other
      ? labels.sameAsObjectView(other.label, viewLabel)
      : labels.sameAsView(viewLabel);
    // The scope View has now, as a value of its own that stays when View changes; then the narrower ones.
    const offered = [
      ...(viewScopeReady(object, grants, slot, objects)
        ? [
            {
              value: viewValue,
              label: viewLabel,
              disabled: options.find((option) => option.value === viewValue)
                ?.disabled,
            },
          ]
        : []),
      ...narrowerOptions(object, grants, slot, objects),
    ];
    // Opening a role shows what it stores: a value wider than View, or one View does not list, stays visible as itself
    // until an administrator changes it or changes View.
    const stored =
      own !== undefined && !offered.some((option) => option.value === own)
        ? [
            {
              value: own,
              label:
                options.find((option) => option.value === own)?.label ??
                (own === viewValue ? viewLabel : own),
            },
          ]
        : [];
    return (
      <ScopeSelect
        label={accessibleName}
        options={[{ value: FOLLOW, label: same }, ...offered, ...stored]}
        value={own ?? FOLLOW}
        following={own === undefined}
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

/** A list of rows that lay out by the list's own width, so a narrow column of a wide screen stacks like a phone. */
const LIST_FRAME = '@container/list min-w-0 overflow-hidden rounded-lg border';
/** A row of Business operations: stacked while its list is narrow, the module beside its operations once it is wide. */
const OBJECT_ROW =
  'grid min-w-0 grid-cols-1 gap-x-4 gap-y-2 border-t px-3.5 py-2.5 @min-[40rem]/list:grid-cols-[minmax(8rem,11rem)_minmax(0,1fr)]';
/**
 * A row of System settings: the module and the switch that opens its page on one line, then its actions; three columns,
 * module, page and actions, once its list is wide.
 */
const SETTINGS_ROW =
  'grid min-w-0 grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-2 border-t px-3.5 py-2.5 @min-[40rem]/list:grid-cols-[9rem_5.5rem_minmax(0,1fr)] @min-[40rem]/list:gap-x-3 @min-[50rem]/list:grid-cols-[10rem_5.5rem_minmax(0,1fr)] @min-[50rem]/list:gap-x-4';
/**
 * The operations of a business or settings module: each as wide as its name and tags, wrapping to the next line when
 * the row is full, so a long name or a risk tag never breaks inside a narrow column.
 */
const OPERATION_LIST = 'flex min-w-0 flex-wrap items-start gap-x-5 gap-y-2';
/** The cell under or beside a module: its operations and the lines about them, aligned with the module's title. */
const ROW_BODY =
  'col-span-full grid min-w-0 content-start gap-2 pl-6.5 @min-[40rem]/list:col-span-1 @min-[40rem]/list:pl-0';
/** The column titles above the rows. */
const COLUMN_HEAD =
  'border-t-0 bg-muted/50 py-2 text-xs font-medium text-muted-foreground';
/**
 * The column titles of a list whose rows sit under group bars, or have no select-all: shown only once the columns are,
 * and without a fill, so the group bars below read as the next level.
 */
const COLUMN_HEAD_PLAIN = 'hidden bg-transparent @min-[40rem]/list:grid';
/**
 * The boxes of the editor. One that can be changed is white even on a grey group bar; one that cannot is grey and fully
 * opaque, so a locked checked box never looks like a lighter checked or partly selected one.
 */
const LOCKED_BOX =
  'bg-background data-disabled:cursor-not-allowed data-disabled:opacity-100 data-disabled:border-muted-foreground/30 data-disabled:bg-muted data-disabled:text-muted-foreground data-disabled:data-checked:border-muted-foreground/30 data-disabled:data-checked:bg-muted data-disabled:data-indeterminate:border-muted-foreground/30 data-disabled:data-indeterminate:bg-muted dark:data-disabled:data-checked:bg-muted dark:data-disabled:data-indeterminate:bg-muted';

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
    // Following View reads apart from a scope of its own that happens to be the same.
    return {
      text:
        own === undefined
          ? labels.sameAsViewShort
          : own === viewValue && !options.some((option) => option.value === own)
            ? (viewScopeLabel(object, grants, slot, objects) ?? own)
            : labelOf(own),
      following: own === undefined,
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
 * a popover; a dashed tag follows View and a solid one is a scope of its own.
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
  if (!parts.length) return null;
  // Several scopes show the first one and how many more the popover holds; the accessible name lists them all.
  const text =
    parts.length > 1
      ? `${parts[0]?.text ?? ''} +${parts.length - 1}`
      : (parts[0]?.text ?? '');
  const fullText = parts.map((part) => part.text).join(', ');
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

function usePinnableTooltip() {
  const [state, setState] = useState<'closed' | 'open' | 'pinned'>('closed');
  const onOpenChange: ComponentProps<typeof Tooltip>['onOpenChange'] = (
    next,
    { reason },
  ) => {
    if (
      state === 'pinned' &&
      (reason === 'trigger-hover' || reason === 'trigger-focus')
    )
      return;
    setState(next ? 'open' : 'closed');
  };
  return {
    open: state !== 'closed',
    onOpenChange,
    togglePin: () =>
      setState((current) => (current === 'pinned' ? 'closed' : 'pinned')),
  };
}

/** Neutral shield icon of a high-risk action, with a hover/click tooltip explaining the risk. */
function RiskTag({
  label,
  details,
}: {
  readonly label: string;
  readonly details: readonly string[];
}): ReactElement {
  const { open, onOpenChange, togglePin } = usePinnableTooltip();
  const hasDetail = details.length > 0;
  return (
    <Tooltip open={open} onOpenChange={onOpenChange}>
      <TooltipTrigger
        closeOnClick={false}
        render={
          <button
            type='button'
            data-slot='permission-risk'
            data-risk='high'
            aria-label={label}
            onClick={togglePin}
            className='-ml-0.5 inline-flex size-5 shrink-0 cursor-help items-center justify-center rounded text-muted-foreground/80 transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring'
          />
        }
      >
        <ShieldAlertIcon aria-hidden className='size-3.5' />
      </TooltipTrigger>
      <TooltipContent
        className={hasDetail ? 'flex-col items-start gap-1' : undefined}
      >
        <span className={hasDetail ? 'font-medium' : undefined}>{label}</span>
        {details.map((line) => (
          <span key={line} className='leading-snug opacity-90'>
            {line}
          </span>
        ))}
      </TooltipContent>
    </Tooltip>
  );
}

/** Compact summary pill in the System settings toolbar, with a hover/click tooltip listing open pages. */
function SettingsPagesSummary({
  label,
  detail,
}: {
  readonly label: string;
  readonly detail: string;
}): ReactElement {
  const { open, onOpenChange, togglePin } = usePinnableTooltip();
  return (
    <Tooltip open={open} onOpenChange={onOpenChange}>
      <TooltipTrigger
        closeOnClick={false}
        render={
          <button
            type='button'
            data-slot='permission-settings-summary'
            onClick={togglePin}
            className='inline-flex h-7 shrink-0 cursor-help items-center gap-1.5 rounded-md border bg-muted/40 px-2.5 text-xs text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50'
          />
        }
      >
        <InfoIcon aria-hidden className='size-3.5 shrink-0' />
        <span className='whitespace-nowrap tabular-nums'>{label}</span>
      </TooltipTrigger>
      <TooltipContent className='max-w-sm leading-snug'>
        {detail}
      </TooltipContent>
    </Tooltip>
  );
}

/**
 * One action: a checkbox with its name, tooltip details for sensitive/described or high-risk actions, and its data
 * scope while on.
 */
function OperationItem({
  object,
  objects,
  action,
  grants,
  readOnly,
  labels,
  controlId,
  credential,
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
  readonly credential: boolean;
  readonly onToggle: (action: PermissionAction, enabled: boolean) => void;
  readonly onScope: (
    action: PermissionAction,
    slotId: string,
    value: string | undefined,
  ) => void;
}): ReactElement {
  const enabled = Boolean(grants[action.id]);
  const locked = readOnly || Boolean(action.managed);
  const humanOnly = credential ? action.humanOnly : undefined;
  const highRiskDetails =
    action.risk === 'high'
      ? [
          ...new Set(
            [
              action.warning,
              action.description,
              object.notice,
              !humanOnly && action.managed ? labels.managed : undefined,
            ].filter((item): item is string => Boolean(item)),
          ),
        ]
      : [];
  const labelTipDetails =
    action.risk === 'high'
      ? []
      : [
          ...new Set(
            [
              action.description,
              !humanOnly && action.managed ? labels.managed : undefined,
            ].filter((item): item is string => Boolean(item)),
          ),
        ];
  const showLabelTooltip =
    action.risk === 'sensitive' || labelTipDetails.length > 0;
  const srDescription = [
    ...new Set(
      [
        action.risk === 'high'
          ? labels.highRisk
          : action.risk === 'sensitive'
            ? labels.sensitive
            : undefined,
        action.description,
        action.risk === 'high' ? action.warning : undefined,
        action.risk === 'high' ? object.notice : undefined,
        humanOnly ?? (action.managed ? labels.managed : undefined),
      ].filter((item): item is string => Boolean(item)),
    ),
  ].join(' ');
  const labelEl = (
    <label
      htmlFor={controlId}
      className={cn(
        'min-w-0 cursor-pointer text-sm leading-5 break-words',
        enabled && 'font-medium',
        locked && 'cursor-default',
        humanOnly && locked && 'text-muted-foreground',
        action.lapsed
          ? 'text-muted-foreground line-through'
          : showLabelTooltip &&
              'underline decoration-muted-foreground/45 decoration-dotted underline-offset-[3px] hover:decoration-muted-foreground/80',
      )}
    >
      {action.label}
    </label>
  );
  return (
    <div
      data-slot='permission-action'
      data-enabled={enabled ? '' : undefined}
      data-risk={action.risk}
      className='inline-flex max-w-full min-w-0 items-start gap-1.5'
    >
      <Checkbox
        id={controlId}
        checked={enabled}
        disabled={locked}
        aria-describedby={
          srDescription ? `${controlId}-description` : undefined
        }
        className={cn('mt-0.5', LOCKED_BOX)}
        onCheckedChange={(on: boolean) => onToggle(action, on)}
      />
      <span className='flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1'>
        {showLabelTooltip ? (
          <Tooltip>
            <TooltipTrigger render={labelEl} />
            <TooltipContent
              className={
                action.risk === 'sensitive' && labelTipDetails.length > 0
                  ? 'flex-col items-start gap-0.5'
                  : undefined
              }
            >
              {action.risk === 'sensitive' && (
                <span
                  className={
                    labelTipDetails.length > 0 ? 'font-medium' : undefined
                  }
                >
                  {labels.sensitive}
                </span>
              )}
              {labelTipDetails.map((line) => (
                <span
                  key={line}
                  className={cn(
                    'leading-snug',
                    action.risk === 'sensitive' && 'opacity-90',
                  )}
                >
                  {line}
                </span>
              ))}
            </TooltipContent>
          </Tooltip>
        ) : (
          labelEl
        )}
        {srDescription && (
          <span id={`${controlId}-description`} className='sr-only'>
            {srDescription}
          </span>
        )}
        {action.risk === 'high' && (
          <RiskTag label={labels.highRisk} details={highRiskDetails} />
        )}
        {humanOnly && (
          <HumanOnlyTag title={humanOnly} label={labels.humanOnly} />
        )}
        {action.lapsed && (
          <span
            data-slot='permission-lapsed'
            className='inline-flex shrink-0 rounded bg-amber-500/10 px-1.5 text-xs leading-5 whitespace-nowrap text-amber-800 dark:text-amber-300'
          >
            {labels.lapsed}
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
      </span>
    </div>
  );
}

/** A line about a row, aligned with its operations: a page it cannot open, a data rule in effect, what an action allows. */
function InlineHint({
  tone = 'info',
  icon,
  slot,
  role,
  action,
  children,
}: {
  readonly tone?: 'info' | 'warning' | 'danger';
  readonly icon?: ReactNode;
  readonly slot?: string;
  readonly role?: 'note';
  /** A one-click fix, such as opening the page. */
  readonly action?: ReactNode;
  readonly children: ReactNode;
}): ReactElement {
  return (
    <div
      role={role}
      data-slot={slot}
      data-tone={tone}
      className={cn(
        'flex min-w-0 flex-wrap items-start justify-between gap-x-3 gap-y-0.5 text-xs leading-5',
        tone === 'warning'
          ? 'text-amber-700 dark:text-amber-400'
          : tone === 'danger'
            ? 'text-destructive'
            : 'text-muted-foreground',
      )}
    >
      <span className='flex min-w-0 flex-1 basis-48 items-start gap-1.5'>
        <span aria-hidden className='mt-1 flex shrink-0 [&>svg]:size-3'>
          {icon ?? (tone === 'warning' ? <TriangleAlertIcon /> : <InfoIcon />)}
        </span>
        <span className='min-w-0'>{children}</span>
      </span>
      {action}
    </div>
  );
}

/** The one-click fix of an {@link InlineHint}: a link-styled button. */
function HintAction({
  slot,
  onClick,
  children,
}: {
  readonly slot?: string;
  readonly onClick: () => void;
  readonly children: ReactNode;
}): ReactElement {
  return (
    <Button
      type='button'
      variant='link'
      size='xs'
      data-slot={slot}
      className='h-5 shrink-0 p-0 text-xs'
      onClick={onClick}
    >
      {children}
    </Button>
  );
}

/**
 * The title bar of a group in every tab: its checkbox on the left and a chevron on the right that folds it. Groups start
 * unfolded.
 */
function GroupHeader({
  title,
  count,
  checkbox,
  expanded,
  toggleLabel,
  onToggle,
  className,
}: {
  readonly title: string;
  readonly count?: string | undefined;
  readonly checkbox: ReactNode;
  readonly expanded: boolean;
  readonly toggleLabel: string;
  readonly onToggle: () => void;
  readonly className?: string;
}): ReactElement {
  return (
    <div
      data-slot='permission-group-header'
      className={cn(
        'flex min-w-0 items-center gap-2.5 bg-muted px-3.5 py-2',
        className,
      )}
    >
      {checkbox}
      <h2 className='flex min-w-0 flex-1'>
        {/* The group reads as a section label above its modules: smaller, spaced capitals in a muted colour, with the
            arrow right after the title rather than at the far edge of a wide list. */}
        <button
          type='button'
          aria-expanded={expanded}
          aria-label={toggleLabel}
          className='flex min-w-0 flex-1 cursor-pointer items-center gap-1.5 rounded-sm text-left text-xs font-semibold tracking-wide text-muted-foreground uppercase outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50'
          onClick={onToggle}
        >
          <span className='min-w-0 break-words'>{title}</span>
          {count && (
            <span className='shrink-0 font-normal tracking-normal text-muted-foreground/75 normal-case tabular-nums'>
              {count}
            </span>
          )}
          <ChevronDownIcon
            aria-hidden
            className={cn(
              'size-4 shrink-0 transition-transform',
              !expanded && '-rotate-90',
            )}
          />
        </button>
      </h2>
    </div>
  );
}

/** The order of actions in a settings row: View, then ordinary, sensitive and high-risk ones, each as declared. */
function riskRank(action: PermissionAction): number {
  if (action.managed && action.humanOnly) return 4;
  if (action.view) return 0;
  return action.risk === 'high' ? 3 : action.risk === 'sensitive' ? 2 : 1;
}

/** The labels of the objects a page lists, for the tooltip of its link to them. */
function objectNames(
  ids: readonly string[],
  objects: readonly PermissionObject[],
): string {
  return ids
    .flatMap((id) => objects.find((item) => item.id === id)?.label ?? [])
    .join(', ');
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
  source,
  empty,
  flash,
  collapsed,
  onToggleGroup,
  onCheck,
  onOpenAction,
  onOpenObject,
  onTurnOn,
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
  /** Every menu by id, as declared: a group a search narrowed still checks, and shows, all its menus. */
  readonly source: ReadonlyMap<string, PermissionMenuNode>;
  /** Checked menus that would open empty, with each object they list and the action on it that fills the page. */
  readonly empty: ReadonlyMap<string, readonly PermissionMenuWarning[]>;
  readonly flash: MenuFlash | undefined;
  /** Groups folded away; a search unfolds every group it keeps. */
  readonly collapsed: ReadonlySet<string>;
  readonly onToggleGroup: (id: string) => void;
  readonly onCheck: (node: PermissionMenuNode, checked: boolean) => void;
  readonly onOpenAction: (actionId: string) => void;
  readonly onOpenObject: (objectId: string) => void;
  readonly onTurnOn: (action: PermissionAction) => void;
  /** Takes back the operations the flash names; absent when there is nothing to take back. */
  readonly onUndo?: (() => void) | undefined;
  readonly showIds: boolean;
}): ReactElement {
  return (
    <>
      {nodes.map((node) => {
        const group = Boolean(node.children?.length);
        const whole = source.get(node.id) ?? node;
        const state = menuCheckState(whole, value);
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
        const missing = empty.get(node.id) ?? [];
        const folded = group && collapsed.has(node.id);
        const checkbox = (
          <Checkbox
            id={controlId}
            aria-label={group ? node.label : undefined}
            // A public page opens for everyone: it shows checked, and cannot be changed.
            checked={state === 'checked'}
            indeterminate={state === 'mixed'}
            disabled={readOnly || !isMenuToggleable(whole)}
            className={LOCKED_BOX}
            onCheckedChange={(checked: boolean) =>
              onCheck(node, state === 'mixed' ? true : checked)
            }
          />
        );
        // Pages sit on the same line as the checkbox of their top-level group; deeper levels are indented.
        const indent = {
          paddingInlineStart: `${0.875 + Math.max(0, depth - 1) * 1.625}rem`,
        };
        return (
          <Fragment key={node.id}>
            {group && depth === 0 ? (
              <li
                data-slot='permission-menu-group'
                className='border-t first:border-t-0'
              >
                <GroupHeader
                  title={node.label}
                  checkbox={checkbox}
                  expanded={!folded}
                  toggleLabel={labels.toggleGroup(node.label)}
                  onToggle={() => onToggleGroup(node.id)}
                />
              </li>
            ) : (
              <li
                data-slot={group ? 'permission-menu-group' : 'permission-menu'}
                className='flex min-w-0 items-start gap-2.5 border-t py-2 pr-3.5 first:border-t-0 hover:bg-muted/30'
                style={indent}
              >
                <span className='flex shrink-0 pt-0.5'>{checkbox}</span>
                <div className='grid min-w-0 flex-1 gap-0.5'>
                  <div className='flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1'>
                    <label
                      htmlFor={controlId}
                      className={cn(
                        'min-w-0 text-sm leading-5 break-words',
                        group
                          ? 'font-semibold'
                          : !node.public && 'cursor-pointer',
                      )}
                    >
                      {node.label}
                    </label>
                    {!group && node.public && (
                      <span
                        data-slot='permission-menu-public'
                        className='rounded bg-muted px-1.5 text-[11px] leading-[1.125rem] text-muted-foreground'
                      >
                        {labels.publicPage}
                      </span>
                    )}
                    {missing.length > 0 && (
                      <>
                        <span
                          data-slot='permission-menu-empty'
                          className='rounded bg-amber-500/10 px-1.5 text-[11px] leading-[1.125rem] text-amber-800 dark:text-amber-300'
                        >
                          {labels.opensEmpty}
                        </span>
                        {!readOnly &&
                          missing.map((warning) => (
                            <HintAction
                              key={warning.action.id}
                              onClick={() => onTurnOn(warning.action)}
                            >
                              {labels.openView(
                                // A page of several objects: each fix names its object.
                                (node.uses?.primary?.length ?? 0) > 1 &&
                                  !warning.action.label.includes(
                                    warning.object.label,
                                  )
                                  ? (labels.objectAction?.(
                                      warning.object.label,
                                      warning.action.label,
                                    ) ??
                                      `${warning.object.label}: ${warning.action.label}`)
                                  : warning.action.label,
                              )}
                            </HintAction>
                          ))}
                      </>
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
                  {showIds && node.code && <IdCode code={node.code} />}
                </div>
                {count && (
                  <Button
                    type='button'
                    variant='link'
                    size='xs'
                    data-slot='permission-menu-operations'
                    title={objectNames(uses, objects) || undefined}
                    className='h-5 shrink-0 gap-0.5 p-0 text-xs text-muted-foreground hover:text-foreground'
                    onClick={() => onOpenObject(count.object.id)}
                  >
                    {labels.adjustOperations}
                    <ArrowUpRightIcon aria-hidden className='size-3' />
                  </Button>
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
            )}
            {flash?.menu === node.id && (
              <li
                role='status'
                data-slot='permission-menu-defaults'
                className='flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 border-t bg-primary/5 py-1.5 pr-3.5 text-xs text-muted-foreground'
                style={{
                  paddingInlineStart: `${2.5 + Math.max(0, depth - 1) * 1.625}rem`,
                }}
              >
                <span className='min-w-0'>
                  {labels.defaultsAdded(flash.actions)}
                </span>
                {/* A page links to its operations on its own row already. */}
                {group && (
                  <Button
                    type='button'
                    variant='link'
                    size='xs'
                    className='h-auto p-0 text-xs'
                    onClick={() => onOpenObject(flash.object)}
                  >
                    {labels.adjustOperations}
                  </Button>
                )}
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
                source={source}
                empty={empty}
                flash={flash}
                collapsed={collapsed}
                onToggleGroup={onToggleGroup}
                onCheck={onCheck}
                onOpenAction={onOpenAction}
                onOpenObject={onOpenObject}
                onTurnOn={onTurnOn}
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

/**
 * An internal id, shown only with "Show permission IDs": in small monospace under its title, breaking after a dot or
 * a slash rather than squeezing the title beside it.
 */
function IdCode({ code }: { readonly code: string }): ReactElement {
  // Each part keyed by where it starts in the id.
  const texts = code.split(/(?<=[./])/);
  const parts = texts.map((text, index) => ({
    text,
    start: texts.slice(0, index).join('').length,
  }));
  return (
    <code
      data-slot='permission-id'
      title={code}
      className='block min-w-0 font-mono text-[11px] leading-4 break-words text-muted-foreground'
    >
      {parts.map((part) => (
        <Fragment key={part.start}>
          {part.text}
          {part.start + part.text.length < code.length && <wbr />}
        </Fragment>
      ))}
    </code>
  );
}

/** What the open tab lists: everything, what is on, what is risky, or what needs attention. */
type PermissionFilter = 'all' | 'enabled' | 'risky' | 'warnings';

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
  /** Requirements that are never turned on automatically, each offered as one click that turns it on. */
  readonly fixes?: readonly string[];
  /** Something asked for stayed off: a warning, rather than news of what was done. */
  readonly blocked?: boolean;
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
  defaultObjectId,
  revealObjects,
  labels,
  className,
  tabs: extraTabs = NO_TABS,
  menuDefaults,
  builtInTabs = ALL_TABS,
  objectHints,
  lapsed,
  onRemoveLapsed,
  credential = false,
  confirmHighRisk,
}: PermissionEditorProps): ReactElement {
  const words: PermissionEditorLabels = { ...DEFAULT_LABELS, ...labels };
  const shouldConfirmHighRisk = confirmHighRisk ?? credential;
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
    // A host that stores the draft and reads it back may return the same permissions in another form.
    if (
      !shown.expected ||
      permissionChanges(shown.expected, value, menus, objects, settings).length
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
  const emptyMenus = new Map<string, PermissionMenuWarning[]>();
  for (const warning of warnings)
    emptyMenus.set(warning.menu.id, [
      ...(emptyMenus.get(warning.menu.id) ?? []),
      warning,
    ]);
  const menuIndex = useMemo(() => {
    const index = new Map<string, PermissionMenuNode>();
    const walk = (nodes: readonly PermissionMenuNode[]): void => {
      for (const node of nodes) {
        index.set(node.id, node);
        if (node.children) walk(node.children);
      }
    };
    walk(menus);
    return index;
  }, [menus]);
  const gaps = pageAccessGaps(menus, objects, value);
  const hintsOf = (objectId: string): readonly PermissionObjectHint[] =>
    objectHints?.[objectId] ?? [];
  const warnedObject = (objectId: string): boolean =>
    hintsOf(objectId).some((hint) => hint.tone === 'warning');

  /** The action that opens a settings page: its first object's View, or that object's first action. */
  const entryOf = (
    page: PermissionSettingsPage,
  ): PermissionAction | undefined => {
    if (credential || page.standalone) return undefined;
    const first = page.objects[0];
    return first ? (viewActionOf(first) ?? first.actions[0]) : undefined;
  };
  // Objects are grouped only while the application names more than one group; then the ungrouped ones form Other.
  const grouped =
    new Set(objects.flatMap((object) => (object.group ? [object.group] : [])))
      .size > 1;
  const groupOf = (object: PermissionObject): string =>
    grouped ? (object.group ?? words.otherGroup) : '';
  const objectRisky = (object: PermissionObject): boolean =>
    object.actions.some((action) => action.risk);
  const objectWarned = (object: PermissionObject): boolean =>
    gaps.some((gap) => gap.object.id === object.id) ||
    warnings.some((warning) => warning.object.id === object.id) ||
    warnedObject(object.id);
  /** Whether an object passes the filter pill of Business operations. */
  const passesFilter = (object: PermissionObject): boolean =>
    (filter !== 'enabled' || objectStatus(object, value.grants).enabled > 0) &&
    (filter !== 'risky' || objectRisky(object)) &&
    (filter !== 'warnings' || objectWarned(object));
  /**
   * Shows an object in Business operations, before the focus moves to it: clears the search only when it hides the
   * object, resets the filter only when the object does not pass it, and unfolds its group.
   */
  const reveal = (object: PermissionObject): void => {
    if (!filterObjects([object], query).length) setQuery('');
    if (!passesFilter(object)) setFilter('all');
    setToast(undefined);
    setPending(undefined);
    setCollapsedGroups((current) => {
      const key = `objects:${groupOf(object)}`;
      if (!current.has(key)) return current;
      const next = new Set(current);
      next.delete(key);
      return next;
    });
  };
  // A host's request to show an object applies once, while rendering, so the object is in the page it commits.
  const [revealed, setRevealed] = useState(revealObjects);
  if (revealed !== revealObjects) {
    setRevealed(revealObjects);
    // Groups list in the order they first appear, with Other last, as the table shows them.
    const groupOrder = [...new Set(objects.map(groupOf))].sort(
      (left, right) =>
        Number(left === words.otherGroup) - Number(right === words.otherGroup),
    );
    const object = objects
      .filter((item) => revealObjects?.ids.includes(item.id))
      .sort(
        (left, right) =>
          groupOrder.indexOf(groupOf(left)) -
          groupOrder.indexOf(groupOf(right)),
      )[0];
    if (object) {
      reveal(object);
      setRequestedTab('objects');
    }
  }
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
    // Several actions that turned on the same requirement read as one message.
    const turnedOn = [
      ...new Set(
        changeNotices.flatMap((notice) =>
          notice.kind === 'auto-enabled' ? notice.actions : [],
        ),
      ),
    ];
    // Actions kept off for the same requirement, too.
    const merged = mergeNotices(
      changeNotices.some((notice) => notice.kind === 'auto-enabled')
        ? [
            ...changeNotices.filter((notice) => notice.kind !== 'auto-enabled'),
            { kind: 'auto-enabled', actions: turnedOn },
          ]
        : changeNotices,
    );
    const messages = [...new Set([...extra, ...merged.map(words.notice)])];
    const fixes = [
      ...new Set(
        merged.flatMap((notice) =>
          notice.kind === 'missing-requirement' ? notice.ids : [],
        ),
      ),
    ];
    const changedOthers =
      extra.length > 0 ||
      changeNotices.some(
        (notice) =>
          notice.kind === 'auto-enabled' || notice.kind === 'scope-reset',
      );
    setShown({ value, expected: next });
    setToast(
      messages.length
        ? {
            messages,
            ...(changedOthers ? { undo: undoTo } : {}),
            ...(fixes.length ? { fixes } : {}),
            ...(merged.some((notice) => notice.kind === 'missing-requirement')
              ? { blocked: true }
              : {}),
          }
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
  const confirmBatchHighRisk = (
    candidate: PermissionChange,
    applyDraft: (draft: PermissionValue) => PermissionChange,
  ): boolean => {
    if (!shouldConfirmHighRisk) return false;
    const addedHighRisk = Object.keys(candidate.grants)
      .filter((actionId) => !value.grants[actionId])
      .flatMap((actionId) => {
        const found = findAction(allObjects, actionId);
        return found?.action.risk === 'high' ? [found] : [];
      });
    if (!addedHighRisk.length) return false;
    setToast(undefined);
    if (addedHighRisk.length === 1) {
      const first = addedHighRisk[0];
      if (!first) return false;
      const { action, object } = first;
      setPending({
        message: [words.confirmRisky(action.label), action.warning]
          .filter(Boolean)
          .join(' '),
        detail: object.notice,
        apply: (draft) => {
          const change = applyDraft(draft);
          return {
            value: { menus: draft.menus, grants: change.grants },
            notices: change.notices,
          };
        },
      });
      return true;
    }
    const details = [
      ...new Set(
        addedHighRisk.flatMap(({ action, object }) =>
          [action.warning, object.notice].filter((line): line is string =>
            Boolean(line),
          ),
        ),
      ),
    ];
    const qualifyLabels =
      new Set(addedHighRisk.map(({ object }) => object.id)).size > 1 ||
      new Set(addedHighRisk.map(({ action }) => action.label)).size <
        addedHighRisk.length;
    setPending({
      message: (words.confirmRiskyMany ?? DEFAULT_LABELS.confirmRiskyMany!)(
        addedHighRisk.map(({ action, object }) =>
          qualifyLabels ? `${object.label}: ${action.label}` : action.label,
        ),
      ),
      detail: details.length ? (
        <ul className='grid list-disc gap-1 pl-4'>
          {details.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      ) : undefined,
      apply: (draft) => {
        const change = applyDraft(draft);
        return {
          value: { menus: draft.menus, grants: change.grants },
          notices: change.notices,
        };
      },
    });
    return true;
  };
  const toggle = (action: PermissionAction, enabled: boolean): void => {
    if (readOnly) return;
    if (enabled) {
      // Credentials confirm high-risk actions in place; role editors review them together before saving.
      if (action.risk === 'high' && shouldConfirmHighRisk) {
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
      // A page that already has something to show opens as it is, so no unrelated permission is added.
      const page = settings.find(
        (item) => !item.standalone && entryOf(item)?.id === action.id,
      );
      const linked =
        page?.defaults && settingsPageMissing(page, change.grants).length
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
    const change = applyQuickSet(allObjects, value.grants, object, mode);
    if (
      mode === 'all' &&
      confirmBatchHighRisk(change, (draft) =>
        applyQuickSet(allObjects, draft.grants, object, mode),
      )
    )
      return;
    const { others } = quickSetRemovals(allObjects, value.grants, object, mode);
    commit(
      change,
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
    const change = applyQuickSetMany(allObjects, value.grants, targets, mode);
    if (
      mode === 'all' &&
      confirmBatchHighRisk(change, (draft) =>
        applyQuickSetMany(allObjects, draft.grants, targets, mode),
      )
    )
      return;
    const others = quickSetManyRemovals(
      allObjects,
      value.grants,
      targets,
      mode,
    );
    commit(
      change,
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
  const check = (shown: PermissionMenuNode, checked: boolean): void => {
    // A group a search narrowed checks all its menus, and turns on what each of them opens with.
    const node = menuIndex.get(shown.id) ?? shown;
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
    const object = objects.find((item) => item.id === objectId);
    if (!object) return;
    reveal(object);
    setRequestedTab('objects');
    setFlash(undefined);
    focusObject(objectId);
  };
  const openAction = (actionId: string): void => {
    const found = findAction(allObjects, actionId);
    if (!found) return;
    reveal(found.object);
    setRequestedTab('objects');
    focusObject(found.object.id);
  };

  // Saving is offered while there is something to save: a bar that stays at the bottom of the screen, so the changes
  // made far down a long list can be saved without scrolling back.
  const footerBar = (
    <div
      data-slot='permission-save-bar'
      className='sticky bottom-3 z-10 mx-3 mb-3 flex min-w-0 flex-wrap items-center gap-2 rounded-lg border bg-card px-4 py-2.5 text-card-foreground shadow-sm'
    >
      <span
        role='status'
        className='mr-auto inline-flex items-center gap-1.5 text-sm text-muted-foreground'
      >
        <span aria-hidden className='size-1.5 rounded-full bg-amber-500' />
        {words.unsaved}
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
        // The message stays at the top of the scrolling list while the list is in view, so a change made far down it,
        // such as one kept off for a requirement, is explained where the person is looking, with its fix beside it. In a
        // framed editor an opaque strip above it hides the rows scrolling underneath.
        <div
          data-slot='permission-toast-bar'
          className={cn(
            'sticky z-20 min-w-0 bg-card',
            framed ? 'top-0 -mt-2 pt-2' : 'top-2 rounded-md',
          )}
        >
          <div
            role='status'
            data-slot='permission-toast'
            data-tone={toast.blocked ? 'warning' : 'info'}
            className={cn(
              'flex min-w-0 flex-wrap items-start gap-x-3 gap-y-1.5 rounded-md border px-3 py-2 text-sm shadow-md',
              toast.blocked
                ? 'border-amber-500/30 bg-amber-500/10'
                : 'border-primary/20 bg-primary/5',
            )}
          >
            {toast.blocked ? (
              <TriangleAlertIcon
                aria-hidden
                className='mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400'
              />
            ) : (
              <InfoIcon
                aria-hidden
                className='mt-0.5 size-4 shrink-0 text-primary'
              />
            )}
            <div className='grid min-w-0 flex-1 basis-60 gap-0.5'>
              {toast.messages.map((message) => (
                <span key={message} className='min-w-0'>
                  {message}
                </span>
              ))}
            </div>
            <div className='flex shrink-0 flex-wrap items-center gap-1.5'>
              {!readOnly &&
                toast.fixes?.map((fix) => {
                  const found = findAction(allObjects, fix);
                  return found ? (
                    <Button
                      key={fix}
                      type='button'
                      variant='outline'
                      size='xs'
                      data-slot='permission-toast-fix'
                      onClick={() => toggle(found.action, true)}
                    >
                      {words.openView(found.action.label)}
                    </Button>
                  ) : null;
                })}
              {toast.undo && !readOnly && (
                <Button
                  type='button'
                  variant='outline'
                  size='xs'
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
                className='text-muted-foreground'
                onClick={() => setToast(undefined)}
              >
                <XIcon aria-hidden />
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );

  const needle = query.trim().toLocaleLowerCase();
  const matches = (...texts: readonly (string | undefined)[]): boolean =>
    !needle || texts.some((text) => text?.toLocaleLowerCase().includes(needle));
  const renderToolbar = (summary?: ReactNode): ReactElement => (
    <div
      data-slot='permission-toolbar'
      className='flex min-w-0 flex-wrap items-center justify-between gap-x-4 gap-y-2'
    >
      <div
        role='group'
        aria-label={words.filterAll}
        data-slot='permission-filters'
        className='inline-flex max-w-full min-w-0 flex-wrap items-center gap-px rounded-md bg-muted p-0.5'
      >
        {(credential
          ? FILTERS.filter((key) => key !== 'warnings')
          : // Page access has nothing risky to filter by.
            tab === 'menus'
            ? FILTERS.filter((key) => key !== 'risky')
            : FILTERS
        ).map((key) => (
          <button
            key={key}
            type='button'
            aria-pressed={filter === key}
            data-slot='permission-filter'
            className='inline-flex h-6 cursor-pointer items-center rounded-[calc(var(--radius-md)-2px)] px-2.5 text-xs font-medium whitespace-nowrap text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 aria-pressed:bg-background aria-pressed:text-foreground aria-pressed:shadow-xs dark:aria-pressed:bg-input/40'
            onClick={() => setFilter(key)}
          >
            {key === 'all'
              ? words.filterAll
              : key === 'enabled'
                ? words.filterEnabled
                : key === 'risky'
                  ? words.filterRisky
                  : words.filterWarnings}
          </button>
        ))}
      </div>
      <div className='flex min-w-0 flex-wrap items-center gap-2'>
        {summary}
        <Tooltip>
          <TooltipTrigger
            render={
              <button
                type='button'
                role='switch'
                aria-checked={showIds}
                aria-label={words.showIds}
                data-slot='permission-show-ids'
                onClick={() => setShowIds((on) => !on)}
                className={cn(
                  'inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-md border text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50',
                  showIds &&
                    'border-primary/40 bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary',
                )}
              />
            }
          >
            <Code2Icon aria-hidden className='size-3.5' />
          </TooltipTrigger>
          <TooltipContent>{words.showIds}</TooltipContent>
        </Tooltip>
        <div className='w-full @min-[40rem]/permissions:w-56'>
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
  const noMatches = (title: string): ReactElement => (
    <ListNoResults
      density='inline'
      title={title}
      onClear={() => {
        setQuery('');
        setFilter('all');
        // The button leaves with the message it belongs to.
        searchRef.current?.focus();
      }}
    />
  );
  const panelClass = cn('grid min-w-0 gap-3 py-4', framed && 'px-4');
  // An unrestricted role already says its permissions are read-only in the description above the tabs.
  const readOnlyHint = readOnly && !unrestricted && (
    <p className='text-xs text-muted-foreground'>{words.readOnly}</p>
  );
  const menusPanel = (
    <div className={panelClass}>
      {readOnlyHint}
      {menus.length > 0 && renderToolbar()}
      {messages}
      {menus.length && !shownMenus.length ? (
        noMatches(words.noMatchingPages)
      ) : menus.length ? (
        <div className={LIST_FRAME}>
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
              source={menuIndex}
              empty={emptyMenus}
              flash={flash}
              onCheck={check}
              onOpenAction={openAction}
              onOpenObject={openObject}
              onTurnOn={(action) => toggle(action, true)}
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
      <InlineHint
        key={hint.text}
        slot='permission-object-hint'
        tone={hint.tone ?? 'info'}
      >
        {hint.text}
      </InlineHint>
    ));
  const footnoteLine = (object: PermissionObject): ReactElement | null =>
    object.footnote ? (
      <p
        key={`${object.id}-footnote`}
        data-slot='permission-object-footnote'
        className='min-w-0 text-xs text-muted-foreground'
      >
        {object.footnote}
      </p>
    ) : null;
  const operationItem = (
    object: PermissionObject,
    action: PermissionAction,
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
      credential={credential}
      onToggle={toggle}
      onScope={(target, slotId, scope) =>
        commit(
          setScopeValue(allObjects, value.grants, target.id, slotId, scope),
        )
      }
    />
  );

  const objectRow = (object: PermissionObject): ReactElement => {
    const titleId = `${id}-object-${object.id}`;
    const { basic, business } = orderedActions(object);
    // View sits first among the operations, its data scope right beside it.
    const actions = [...basic, ...business];
    const status = objectStatus(object, value.grants);
    const selection = quickSelection([object], value.grants, allObjects);
    const settable = object.actions.some((action) => !action.managed);
    const allHumanOnly =
      credential &&
      object.actions.length > 0 &&
      object.actions.every((action) =>
        Boolean(action.managed && action.humanOnly),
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
    return (
      <section
        key={object.id}
        aria-labelledby={titleId}
        data-slot='permission-object'
        data-state={status.state}
        className={OBJECT_ROW}
      >
        <div className='flex min-w-0 items-start gap-2.5'>
          <Checkbox
            aria-label={words.selectObject(object.label)}
            title={words.quickAllHint}
            checked={selection === 'all'}
            indeterminate={selection === 'some'}
            disabled={readOnly || !settable}
            className={cn('mt-0.5', LOCKED_BOX)}
            onCheckedChange={() =>
              quick(object, quickToggle([object], value.grants, allObjects))
            }
          />
          <div className='grid min-w-0 content-start gap-0.5'>
            <h3
              id={titleId}
              tabIndex={-1}
              title={object.description}
              className={cn(
                'text-sm leading-5 font-semibold break-words outline-none',
                allHumanOnly && 'text-muted-foreground',
              )}
            >
              {object.label}
            </h3>
            {showIds && object.code && <IdCode code={object.code} />}
            {/* A credential opens no page, so it has nothing to say about an object no page uses. */}
            {credential && !pages.length ? null : (
              <p
                data-slot='permission-object-used-on'
                className='text-xs break-words text-muted-foreground'
              >
                {pages.length ? words.usedOn(pages) : words.notOnPage}
              </p>
            )}
          </div>
        </div>
        <div className={ROW_BODY}>
          {actions.length > 0 && (
            <ul data-slot='permission-actions' className={OPERATION_LIST}>
              {actions.map((action) => (
                <li key={action.id} className='max-w-full min-w-0'>
                  {operationItem(object, action)}
                </li>
              ))}
            </ul>
          )}
          {gap && (
            <InlineHint
              role='note'
              slot='permission-object-page-gap'
              tone='warning'
              action={
                !readOnly && (
                  <HintAction
                    slot='permission-object-open-page'
                    onClick={() => openPages(gap.menus)}
                  >
                    {words.openPage}
                  </HintAction>
                )
              }
            >
              {words.missingPage(gap.menus.map((menu) => menu.label))}
            </InlineHint>
          )}
          {hintLines(object.id)}
          {footnoteLine(object)}
        </div>
      </section>
    );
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
      return settingsPageMissing(page, value.grants).length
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
      (matches(page.label, page.group, page.code, ...(page.parentPath ?? [])) ||
        page.objects.some((object) =>
          object.actions.some((action) => matches(action.label)),
        )) &&
      (filter !== 'enabled' || settingsLevel(page, value.grants) !== 'none') &&
      (filter !== 'risky' || pageRisky(page)) &&
      (filter !== 'warnings' || pageWarned(page)),
  );
  const settingsGrouped =
    new Set(settings.map((page) => page.group ?? '')).size > 1;
  const settingsGroupOf = (page: PermissionSettingsPage): string =>
    settingsGrouped && !page.group && page.standalone
      ? words.otherGroup
      : (page.group ?? '');
  const settingsGroups = [...new Set(shownSettings.map(settingsGroupOf))].sort(
    (left, right) => {
      if (left === right) return 0;
      if (left === '') return -1;
      if (right === '') return 1;
      if (left === words.otherGroup) return 1;
      if (right === words.otherGroup) return -1;
      return 0;
    },
  );
  const settingsWithEntry = settings.filter((page) => Boolean(entryOf(page)));
  const visibleSettings = settingsWithEntry.filter(canOpenPage);
  // A credential opens no page: its rows have no page column.
  const settingsRowClass = credential ? OBJECT_ROW : SETTINGS_ROW;
  const toggleCollapsed = (key: string): void =>
    setCollapsedGroups((current) => {
      const next = new Set(current);
      if (!next.delete(key)) next.add(key);
      return next;
    });
  const isFolded = (key: string): boolean =>
    !filtering && collapsedGroups.has(key);
  const settingsRow = (page: PermissionSettingsPage): ReactElement => {
    const titleId = `${id}-settings-${page.id}`;
    const entry = entryOf(page);
    const entryObject = page.objects[0];
    const entryOn = Boolean(entry && value.grants[entry.id]);
    const status = objectStatus(settingsPageObject(page), value.grants);
    const selection = quickSelection(page.objects, value.grants, allObjects);
    const settable = page.objects.some((object) =>
      object.actions.some((action) => !action.managed),
    );
    const allHumanOnly =
      credential &&
      page.objects.some((object) => object.actions.length > 0) &&
      page.objects.every((object) =>
        object.actions.every((action) =>
          Boolean(action.managed && action.humanOnly),
        ),
      );
    const access = pageAccessState(page);
    const displayedParentPath =
      settingsGrouped && page.group && page.parentPath?.[0] === page.group
        ? page.parentPath.slice(1)
        : (page.parentPath ?? []);
    // Every action of the page's objects but the one that opens it, in one aligned grid: View, then ordinary, sensitive
    // and high-risk ones. A name two objects share says which object it belongs to.
    const items = page.objects
      .flatMap((object) =>
        object.actions
          .filter((action) => action.id !== entry?.id)
          .map((action) => ({ object, action })),
      )
      .map((item, index) => ({ ...item, index }))
      .sort(
        (left, right) =>
          riskRank(left.action) - riskRank(right.action) ||
          left.index - right.index,
      );
    const shared = new Set(
      items
        .map((item) => item.action.label)
        .filter((label, index, all) => all.indexOf(label) !== index),
    );
    const named = items.map(({ object, action }) => ({
      object,
      action: shared.has(action.label)
        ? { ...action, label: `${object.label}: ${action.label}` }
        : action,
    }));
    const missing = settingsPageMissing(page, value.grants);
    return (
      <section
        key={page.id}
        aria-labelledby={titleId}
        data-slot='permission-settings-page'
        data-state={status.state}
        className={settingsRowClass}
      >
        <div className='flex min-w-0 items-start gap-2.5'>
          <Checkbox
            aria-label={words.selectObject(page.label)}
            title={words.quickAllHint}
            checked={selection === 'all'}
            indeterminate={selection === 'some'}
            disabled={readOnly || !settable}
            className={cn('mt-0.5', LOCKED_BOX)}
            onCheckedChange={() =>
              quickMany(
                page.objects,
                quickToggle(page.objects, value.grants, allObjects),
                page.label,
              )
            }
          />
          <div className='grid min-w-0 content-start gap-0.5'>
            {displayedParentPath.length ? (
              <p
                data-slot='permission-settings-parent'
                className='text-xs leading-4 break-words text-muted-foreground'
              >
                {displayedParentPath.join(' › ')}
              </p>
            ) : null}
            <h3
              id={titleId}
              title={page.description}
              className={cn(
                'text-sm leading-5 font-semibold break-words',
                allHumanOnly && 'text-muted-foreground',
              )}
            >
              {page.label}
            </h3>
            {showIds && (page.code ?? entryObject?.code) && (
              <IdCode code={(page.code ?? entryObject?.code)!} />
            )}
          </div>
        </div>
        {!credential && (
          // Beside the module's title on a narrow list, its own column once wide.
          <div className='flex min-w-0 items-start justify-end @min-[40rem]/list:justify-center'>
            {page.standalone || !entry || !entryObject ? (
              <span
                data-slot='permission-settings-no-page'
                title={words.noSettingsPageEntry}
                className='text-xs leading-5 text-muted-foreground'
              >
                <span className='@min-[40rem]/list:hidden'>
                  {words.noSettingsPageEntry}
                </span>
                <span aria-hidden className='hidden @min-[40rem]/list:inline'>
                  —
                </span>
              </span>
            ) : (
              <label
                data-slot='permission-settings-entry'
                title={entry.description}
                className={cn(
                  'inline-flex h-5 items-center gap-2 text-xs text-muted-foreground',
                  !readOnly && !entry.managed && 'cursor-pointer',
                )}
              >
                <span
                  className={cn(
                    '@min-[40rem]/list:sr-only',
                    entryOn && 'font-medium text-foreground',
                  )}
                >
                  {words.enterPage}
                </span>
                <Switch
                  size='sm'
                  checked={entryOn}
                  disabled={readOnly || Boolean(entry.managed)}
                  onCheckedChange={(on: boolean) => toggle(entry, on)}
                />
              </label>
            )}
          </div>
        )}
        <div className={ROW_BODY}>
          {named.length > 0 && (
            <ul data-slot='permission-actions' className={OPERATION_LIST}>
              {named.map(({ object, action }) => (
                <li key={action.id} className='max-w-full min-w-0'>
                  {operationItem(object, action)}
                </li>
              ))}
            </ul>
          )}
          {access === 'warn' && entry && (
            <InlineHint
              role='note'
              slot='permission-settings-page-gap'
              tone='warning'
              action={
                !readOnly && (
                  <HintAction onClick={() => toggle(entry, true)}>
                    {words.openPage}
                  </HintAction>
                )
              }
            >
              {words.pageNotOpen}
            </InlineHint>
          )}
          {access === 'missing' && (
            <InlineHint
              role='note'
              slot='permission-settings-missing-view'
              tone='warning'
              action={
                !readOnly && (
                  <span className='flex flex-wrap gap-x-3'>
                    {missing.map((id) => {
                      const found = findAction(allObjects, id);
                      return found ? (
                        <HintAction
                          key={id}
                          onClick={() => toggle(found.action, true)}
                        >
                          {words.openView(found.action.label)}
                        </HintAction>
                      ) : null;
                    })}
                  </span>
                )
              }
            >
              {words.pageMissingView}
            </InlineHint>
          )}
          {page.objects.flatMap((object) => hintLines(object.id))}
          {page.objects.map(footnoteLine)}
        </div>
      </section>
    );
  };
  const shownSettingsTargets = shownSettings.flatMap((page) => page.objects);
  const allSettingsSelection = quickSelection(
    shownSettingsTargets,
    value.grants,
    allObjects,
  );
  const anySettingsSettable = shownSettingsTargets.some((object) =>
    object.actions.some((action) => !action.managed),
  );
  const settingsSummary =
    !credential && settingsWithEntry.length > 0 ? (
      <SettingsPagesSummary
        label={(words.settingsPagesOpen ?? DEFAULT_LABELS.settingsPagesOpen!)(
          visibleSettings.length,
          settingsWithEntry.length,
        )}
        detail={
          visibleSettings.length
            ? words.settingsVisible(visibleSettings.map((page) => page.label))
            : words.settingsNoneVisible
        }
      />
    ) : undefined;
  const settingsPanel = (
    <div className={panelClass}>
      {readOnlyHint}
      {renderToolbar(settingsSummary)}
      {messages}
      {shownSettings.length ? (
        <div data-slot='permission-settings-table' className={LIST_FRAME}>
          <div
            data-slot='permission-settings-head'
            className={cn(settingsRowClass, COLUMN_HEAD)}
          >
            <div className='flex min-w-0 items-center gap-2.5'>
              <Checkbox
                aria-label={words.selectAll}
                title={words.quickAllHint}
                checked={allSettingsSelection === 'all'}
                indeterminate={allSettingsSelection === 'some'}
                disabled={readOnly || !anySettingsSettable}
                className={LOCKED_BOX}
                onCheckedChange={() =>
                  quickMany(
                    shownSettingsTargets,
                    quickToggle(shownSettingsTargets, value.grants, allObjects),
                    words.selectAll,
                  )
                }
              />
              <span aria-hidden>{words.settingsPageColumn}</span>
            </div>
            {!credential && (
              <span
                aria-hidden
                className='hidden text-center whitespace-nowrap @min-[40rem]/list:inline'
              >
                {words.settingsEntryColumn}
              </span>
            )}
            <span aria-hidden className='hidden @min-[40rem]/list:inline'>
              {words.settingsActionsColumn}
            </span>
          </div>
          {settingsGroups.map((group) => {
            const shownMembers = shownSettings.filter(
              (page) => settingsGroupOf(page) === group,
            );
            const targets = shownMembers.flatMap((page) => page.objects);
            const selection = quickSelection(targets, value.grants, allObjects);
            const groupSettable = targets.some((object) =>
              object.actions.some((action) => !action.managed),
            );
            const enabledInGroup = shownMembers.filter(
              (page) => settingsLevel(page, value.grants) !== 'none',
            ).length;
            const key = `settings:${group}`;
            const folded = settingsGrouped && Boolean(group) && isFolded(key);
            return (
              <div
                key={group}
                role='group'
                aria-label={group || undefined}
                data-slot='permission-settings-group'
                className='min-w-0'
              >
                {settingsGrouped && group && (
                  <GroupHeader
                    className='border-t'
                    title={group}
                    count={`${enabledInGroup}/${shownMembers.length}`}
                    expanded={!folded}
                    toggleLabel={words.toggleGroup(group)}
                    onToggle={() => toggleCollapsed(key)}
                    checkbox={
                      <Checkbox
                        aria-label={words.selectGroup(group)}
                        title={words.quickAllHint}
                        checked={selection === 'all'}
                        indeterminate={selection === 'some'}
                        disabled={readOnly || !groupSettable}
                        className={LOCKED_BOX}
                        onCheckedChange={() =>
                          quickMany(
                            targets,
                            quickToggle(targets, value.grants, allObjects),
                            group,
                          )
                        }
                      />
                    }
                  />
                )}
                {!folded && shownMembers.map(settingsRow)}
              </div>
            );
          })}
        </div>
      ) : (
        noMatches(words.noResults)
      )}
    </div>
  );

  const shownObjects = filterObjects(objects, query).filter(passesFilter);
  const groups = [...new Set(shownObjects.map(groupOf))].sort(
    (left, right) =>
      Number(left === words.otherGroup) - Number(right === words.otherGroup),
  );
  const shownLapsed = (lapsed ?? []).filter(
    (grant) =>
      filter !== 'enabled' &&
      filter !== 'risky' &&
      matches(grant.label, grant.object),
  );
  const objectsSelection = grouped
    ? undefined
    : quickSelection(shownObjects, value.grants, allObjects);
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
      {(objects.length > 0 || Boolean(lapsed?.length)) && renderToolbar()}
      {readOnlyHint}
      {messages}
      {shownObjects.length ? (
        <nav
          aria-label={words.objects}
          data-slot='permission-object-table'
          className={LIST_FRAME}
        >
          <div
            className={cn(
              OBJECT_ROW,
              COLUMN_HEAD,
              // Grouped objects select from their group bars, so the head holds titles only.
              grouped && COLUMN_HEAD_PLAIN,
            )}
          >
            <div className='flex min-w-0 items-center gap-2.5'>
              {grouped ? (
                <span aria-hidden className='size-4 shrink-0' />
              ) : (
                <Checkbox
                  aria-label={words.selectAll}
                  title={words.quickAllHint}
                  checked={objectsSelection === 'all'}
                  indeterminate={objectsSelection === 'some'}
                  disabled={
                    readOnly ||
                    !shownObjects.some((object) =>
                      object.actions.some((action) => !action.managed),
                    )
                  }
                  className={LOCKED_BOX}
                  onCheckedChange={() =>
                    quickMany(
                      shownObjects,
                      quickToggle(shownObjects, value.grants, allObjects),
                      words.selectAll,
                    )
                  }
                />
              )}
              <span aria-hidden>{words.objectColumn}</span>
            </div>
            <span aria-hidden className='hidden @min-[40rem]/list:inline'>
              {words.operationsColumn}
            </span>
          </div>
          {groups.map((group) => {
            const shown = shownObjects.filter(
              (object) => groupOf(object) === group,
            );
            const selection = quickSelection(shown, value.grants, allObjects);
            const groupSettable = shown.some((object) =>
              object.actions.some((action) => !action.managed),
            );
            const key = `objects:${group}`;
            const folded = grouped && isFolded(key);
            return (
              <div
                key={group}
                role='group'
                aria-label={group || undefined}
                data-slot='permission-object-group'
                className='min-w-0'
              >
                {grouped && (
                  <GroupHeader
                    className='border-t'
                    title={group}
                    expanded={!folded}
                    toggleLabel={words.toggleGroup(group)}
                    onToggle={() => toggleCollapsed(key)}
                    checkbox={
                      <Checkbox
                        aria-label={words.selectGroup(group)}
                        title={words.quickAllHint}
                        checked={selection === 'all'}
                        indeterminate={selection === 'some'}
                        disabled={readOnly || !groupSettable}
                        className={LOCKED_BOX}
                        onCheckedChange={() =>
                          quickMany(
                            shown,
                            quickToggle(shown, value.grants, allObjects),
                            group,
                          )
                        }
                      />
                    }
                  />
                )}
                {!folded && shown.map(objectRow)}
              </div>
            );
          })}
        </nav>
      ) : (
        <div data-slot='permission-objects-empty'>
          {objects.length ? (
            noMatches(words.noResults)
          ) : (
            <ListEmpty density='inline' title={words.empty} />
          )}
        </div>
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
                    ? `${grant.object}: ${grant.label}`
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

  return (
    <TooltipProvider>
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
                  </TabsTrigger>
                )}
                {visibleBuiltIns.includes('objects') && (
                  <TabsTrigger value='objects' className={TAB_TRIGGER}>
                    <BriefcaseBusinessIcon aria-hidden />
                    {words.objectsTab}
                  </TabsTrigger>
                )}
                {visibleBuiltIns.includes('settings') && (
                  <TabsTrigger value='settings' className={TAB_TRIGGER}>
                    <SlidersHorizontalIcon aria-hidden />
                    {words.settingsTab}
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
    </TooltipProvider>
  );
}
