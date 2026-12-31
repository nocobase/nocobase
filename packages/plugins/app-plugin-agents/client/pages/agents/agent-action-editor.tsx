/**
 * Agent action permissions editor: two scope radio cards (`caller_business` vs `custom`) and, when `custom` is chosen,
 * the shared permission table from `@nocobase/app-plugin-authorization` in actions-only mode (no record-level data
 * scopes, since record scopes are always inherited from the waking user).
 */
import {
  PermissionEditor,
  type PermissionEditorExtraTab,
  type PermissionEditorTab,
} from '@nocobase/app-plugin-authorization/client/permission-editor';
import {
  loadKeyPermissionParts,
  loadPermissionEditorLabels,
  loadSettingsMenuSlots,
} from '@nocobase/app-plugin-authorization/client/settings';
import { useTranslation } from '@nocobase/i18n/client';
import { cn } from 'cn';
import { GlobeIcon } from 'lucide-react';
import { lazy, Suspense, useMemo, useState, type ReactElement } from 'react';

import type {
  AgentActionOption,
  AgentActionScope,
} from '../../../shared/agents.js';
import { Button } from '../../components/ui/button.js';
import { Skeleton } from '../../components/ui/skeleton.js';
import { useText } from '../../hooks/use-vocabulary.js';
import { useAgentActions } from '../../lib/action-catalog.js';
import {
  actionsFromPermissionValue,
  applyAgentActionTemplate,
  buildAgentPermissionModel,
  permissionValueFromActions,
  settingsMenuResources,
  type AgentActionTemplateId,
} from './agent-action-model.js';

export interface AgentActionEditorProps {
  readonly scope: AgentActionScope;
  readonly onScopeChange: (scope: AgentActionScope) => void;
  readonly value: readonly string[];
  readonly onChange: (value: string[]) => void;
  readonly disabled: boolean;
}

interface MatrixProps {
  readonly options: readonly AgentActionOption[];
  readonly value: readonly string[];
  readonly onChange: (value: string[]) => void;
  readonly disabled: boolean;
}

const SharedActionMatrix = lazy(async () => {
  const [parts, labelsModule, menuModule] = await Promise.all([
    loadKeyPermissionParts(),
    loadPermissionEditorLabels(),
    loadSettingsMenuSlots(),
  ]);
  const { KeyQuickBar } = parts;
  const { useSettingsMenuSlots } = menuModule;
  const { usePermissionEditorLabels } = labelsModule;

  return {
    default: function AgentPermissionMatrix({
      options,
      value,
      onChange,
      disabled,
    }: MatrixProps): ReactElement {
      const { t } = useTranslation('@nocobase/app-plugin-agents');
      const text = useText();
      const labels = usePermissionEditorLabels();
      // The role editor's System settings rows for every settings action the agent catalog lists, placed by the pages
      // that use them rather than by what the signed-in person may grant, so settings follow the settings menu and are
      // found by their parents.
      const menuResources = useMemo(
        () => settingsMenuResources(options),
        [options],
      );
      const menu = useSettingsMenuSlots(menuResources);
      const [template, setTemplate] = useState<string>('');
      const [activePortal, setActivePortal] = useState<string>('');

      const model = useMemo(
        () => buildAgentPermissionModel(options, text, labels.humanOnly, menu),
        [options, text, labels.humanOnly, menu],
      );

      const nonPortalActionKeys = useMemo(
        () =>
          new Set([
            ...model.objects.flatMap((object) =>
              object.actions.map((action) => action.id),
            ),
            ...model.settings.flatMap((page) =>
              page.objects.flatMap((object) =>
                object.actions.map((action) => action.id),
              ),
            ),
          ]),
        [model.objects, model.settings],
      );

      const mainValue = useMemo(
        () =>
          permissionValueFromActions(
            value.filter(
              (key) =>
                model.grantableKeys.has(key) && nonPortalActionKeys.has(key),
            ),
          ),
        [value, model.grantableKeys, nonPortalActionKeys],
      );

      const currentPortal =
        model.portals.find((group) => group.surface === activePortal) ??
        model.portals[0];

      const portalTabs = useMemo<readonly PermissionEditorExtraTab[]>(() => {
        if (!model.portals.length || !currentPortal) return [];
        const activeSurfaceKeys = new Set(
          currentPortal.objects.flatMap((object) =>
            object.actions.map((action) => action.id),
          ),
        );
        const portalValue = permissionValueFromActions(
          value.filter(
            (key) => model.grantableKeys.has(key) && activeSurfaceKeys.has(key),
          ),
        );
        return [
          {
            value: 'portals',
            label: t('actionEditor.portals'),
            icon: <GlobeIcon aria-hidden className='size-4' />,
            content: (
              <div className='grid min-w-0 gap-3'>
                {model.portals.length > 1 ? (
                  <div className='flex flex-wrap gap-2'>
                    {model.portals.map((group) => (
                      <Button
                        key={group.surface}
                        type='button'
                        size='sm'
                        variant={
                          group.surface === currentPortal.surface
                            ? 'secondary'
                            : 'outline'
                        }
                        aria-pressed={group.surface === currentPortal.surface}
                        onClick={() => setActivePortal(group.surface)}
                      >
                        {group.surface}
                      </Button>
                    ))}
                  </div>
                ) : null}
                <PermissionEditor
                  key={currentPortal.surface}
                  menus={[]}
                  objects={currentPortal.objects}
                  settings={[]}
                  value={portalValue}
                  onChange={(next) => {
                    if (disabled) return;
                    setTemplate('');
                    const kept = value.filter(
                      (key) =>
                        model.grantableKeys.has(key) &&
                        !activeSurfaceKeys.has(key),
                    );
                    onChange(actionsFromPermissionValue(next, kept));
                  }}
                  readOnly={disabled}
                  framed={false}
                  credential
                  builtInTabs={['objects']}
                  defaultTab='objects'
                  labels={labels}
                />
              </div>
            ),
          },
        ];
      }, [
        model.portals,
        model.grantableKeys,
        currentPortal,
        value,
        disabled,
        onChange,
        labels,
        t,
      ]);

      const builtInTabs = useMemo<readonly PermissionEditorTab[]>(() => {
        const tabs: PermissionEditorTab[] = [];
        if (
          model.objects.length ||
          (!model.settings.length && !model.portals.length)
        )
          tabs.push('objects');
        if (model.settings.length) tabs.push('settings');
        return tabs;
      }, [model.objects.length, model.settings.length, model.portals.length]);

      const templates = useMemo(() => {
        const items: {
          readonly id: AgentActionTemplateId;
          readonly title: string;
        }[] = [];
        if (model.objects.length || model.portals.length) {
          items.push({
            id: 'businessReadOnly',
            title: t('actionEditor.templates.businessReadOnly'),
          });
        }
        if (model.settings.length) {
          items.push({
            id: 'opsReadOnly',
            title: t('actionEditor.templates.opsReadOnly'),
          });
        }
        return items;
      }, [
        model.objects.length,
        model.portals.length,
        model.settings.length,
        t,
      ]);

      const quickBar =
        !disabled && (templates.length > 0 || value.length > 0) ? (
          <KeyQuickBar
            templates={templates}
            template={template}
            onTemplate={(id) => {
              const chosen = id as AgentActionTemplateId;
              setTemplate(chosen);
              onChange(applyAgentActionTemplate(chosen, options, value));
            }}
            clear={() => {
              setTemplate('');
              onChange([]);
            }}
          />
        ) : undefined;

      return (
        <div className='grid min-w-0 gap-3' data-testid='agent-action-matrix'>
          <PermissionEditor
            menus={[]}
            objects={model.objects}
            settings={model.settings}
            value={mainValue}
            onChange={(next) => {
              if (disabled) return;
              setTemplate('');
              const kept = value.filter(
                (key) =>
                  model.grantableKeys.has(key) && !nonPortalActionKeys.has(key),
              );
              onChange(actionsFromPermissionValue(next, kept));
            }}
            readOnly={disabled}
            framed
            credential
            builtInTabs={builtInTabs}
            tabs={portalTabs}
            defaultTab={
              !model.objects.length && model.settings.length
                ? 'settings'
                : 'objects'
            }
            header={quickBar}
            labels={labels}
          />
        </div>
      );
    },
  };
});

export function AgentActionEditor({
  scope,
  onScopeChange,
  value,
  onChange,
  disabled,
}: AgentActionEditorProps): ReactElement {
  const { t } = useTranslation('@nocobase/app-plugin-agents');
  const options = useAgentActions();

  return (
    <section
      aria-label={t('actionEditor.title')}
      className='grid min-w-0 gap-4 text-sm'
      data-testid='agent-action-editor'
    >
      <div className='space-y-1'>
        <h2 className='text-sm font-medium'>{t('actionEditor.scopeTitle')}</h2>
        <p className='text-sm text-muted-foreground'>
          {t('actionEditor.hint')}
        </p>
      </div>

      <div
        role='radiogroup'
        aria-label={t('actionEditor.scopeTitle')}
        className='grid min-w-0 gap-3 md:grid-cols-2'
      >
        <ScopeChoice
          selected={scope === 'caller_business'}
          disabled={disabled}
          title={t('actionEditor.scopes.callerBusiness.title')}
          description={t('actionEditor.scopes.callerBusiness.description')}
          testId='agent-scope-caller-business'
          onSelect={() => onScopeChange('caller_business')}
        />
        <ScopeChoice
          selected={scope === 'custom'}
          disabled={disabled}
          title={t('actionEditor.scopes.custom.title')}
          description={t('actionEditor.scopes.custom.description')}
          testId='agent-scope-custom'
          onSelect={() => onScopeChange('custom')}
        />
      </div>

      {scope === 'custom' ? (
        options ? (
          <Suspense fallback={<Skeleton className='h-64 w-full' />}>
            <SharedActionMatrix
              options={options}
              value={value}
              onChange={onChange}
              disabled={disabled}
            />
          </Suspense>
        ) : (
          <Skeleton className='h-64 w-full' />
        )
      ) : null}
    </section>
  );
}

function ScopeChoice({
  selected,
  disabled,
  title,
  description,
  testId,
  onSelect,
}: {
  readonly selected: boolean;
  readonly disabled: boolean;
  readonly title: string;
  readonly description: string;
  readonly testId: string;
  readonly onSelect: () => void;
}): ReactElement {
  return (
    <button
      type='button'
      role='radio'
      aria-checked={selected}
      disabled={disabled}
      data-testid={testId}
      onClick={onSelect}
      className={cn(
        'flex items-start gap-3 rounded-lg border px-4 py-3 text-left transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none',
        selected
          ? 'border-primary bg-primary/[0.03] ring-1 ring-primary/20'
          : 'border-border hover:bg-muted/40',
        disabled && 'cursor-default opacity-75 hover:bg-transparent',
      )}
    >
      <span
        aria-hidden='true'
        className={cn(
          'mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border transition-colors',
          selected
            ? 'border-primary bg-primary'
            : 'border-muted-foreground/40 bg-background',
        )}
      >
        {selected ? (
          <span className='size-1.5 rounded-full bg-primary-foreground' />
        ) : null}
      </span>
      <span className='min-w-0 flex-1 space-y-0.5'>
        <span className='block font-medium text-foreground'>{title}</span>
        <span className='block text-xs text-muted-foreground'>
          {description}
        </span>
      </span>
    </button>
  );
}
