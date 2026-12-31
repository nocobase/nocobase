/**
 * The frame of the node panel beside the flow (ui.md 5.5): the step's type and name, its menu, the tabs it offers and
 * the content of the chosen tab. The community version page fills it read-only; Approvals Pro adds its tabs, the
 * name editor and the step menu.
 */
import { cn } from 'cn';
import { X } from 'lucide-react';
import type { ReactElement, ReactNode } from 'react';

import { Badge } from '#components/ui/badge';
import { Button } from '#components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '#components/ui/tabs';
import { TypeChip } from '../components/flow-diagram/node-visuals.js';
import { useApprovalFlowsTranslation } from '../lib/i18n.js';

/** A card beside the graph, the phone's sheet, or inside the code or list view. */
export type NodePanelVariant = 'panel' | 'sheet' | 'embedded';

export interface NodePanelTab<T extends string = string> {
  readonly value: T;
  readonly label: string;
  /** A count shown beside the label, such as the step's events. */
  readonly count?: number;
}

export interface NodePanelFrameProps<T extends string = string> {
  readonly variant: NodePanelVariant;
  readonly type?: string | undefined;
  readonly title: string;
  readonly subtitle?: string | undefined;
  /** Shown instead of the title, such as a field that renames the step. */
  readonly nameEditor?: ReactNode;
  readonly menu?: ReactNode;
  /** The tabs offered; none shows only the content. */
  readonly tabs?: readonly NodePanelTab<T>[];
  readonly tab?: T | undefined;
  readonly onTab?: ((tab: T) => void) | undefined;
  readonly showClose?: boolean;
  readonly onClose: () => void;
  readonly children: ReactNode;
}

export function NodePanelFrame<T extends string = string>({
  variant,
  type,
  title,
  subtitle,
  nameEditor,
  menu,
  tabs,
  tab,
  onTab,
  showClose = true,
  onClose,
  children,
}: NodePanelFrameProps<T>): ReactElement {
  const { t } = useApprovalFlowsTranslation();
  return (
    <aside
      aria-label={title}
      className={cn(
        'flex min-h-0 flex-col overflow-hidden bg-card',
        variant === 'panel'
          ? 'max-h-[calc(100vh-2rem)] rounded-xl text-card-foreground ring-1 ring-foreground/10'
          : variant === 'embedded'
            ? 'h-full'
            : 'flex-1',
      )}
    >
      <div className='flex items-start gap-2.5 px-4 pt-4 pb-3 md:px-5'>
        <div className='min-w-0 flex-1'>
          <div className='flex items-center gap-1.5'>
            {type && (
              <TypeChip
                type={type}
                label={
                  ['start', 'approve', 'handle', 'cc', 'branch'].includes(type)
                    ? t(`admin.flowView.nodeTypes.${type}`)
                    : type
                }
              />
            )}
            <h2 aria-label={title} className='min-w-0 text-base font-semibold'>
              {nameEditor ?? title}
            </h2>
          </div>
          {subtitle ? (
            <p className='text-xs text-muted-foreground'>{subtitle}</p>
          ) : null}
        </div>
        {menu}
        {showClose ? (
          <Button
            size='icon-sm'
            variant='ghost'
            aria-label={t('admin.designerView.close')}
            onClick={onClose}
          >
            <X aria-hidden />
          </Button>
        ) : null}
      </div>
      {tabs?.length && tab !== undefined && onTab ? (
        <Tabs
          value={tab}
          onValueChange={(next) => onTab(next as T)}
          className='shrink-0 overflow-x-auto px-4 shadow-[inset_0_-1px_0_0_var(--border)] md:px-5'
        >
          <TabsList variant='line' className='w-max gap-4'>
            {tabs.map((entry) => (
              <TabsTrigger
                key={entry.value}
                value={entry.value}
                className='px-0'
              >
                {entry.label}
                {entry.count ? (
                  <Badge variant='secondary' className='h-4 min-w-4 px-1'>
                    {entry.count}
                  </Badge>
                ) : null}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      ) : (
        <div className='shrink-0 border-b' />
      )}

      <div className='grid min-h-0 flex-1 content-start gap-5 overflow-y-auto p-4 md:p-5'>
        {children}
      </div>
      {variant === 'sheet' ? (
        <div className='shrink-0 border-t p-3'>
          <Button className='w-full' onClick={onClose}>
            {t('admin.designerView.done')}
          </Button>
        </div>
      ) : null}
    </aside>
  );
}
