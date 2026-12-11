import { Monitor, Moon, Palette, Sun } from 'lucide-react';
import { useTranslation } from '@nocobase/i18n/client';
import type { ReactElement } from 'react';
import {
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
} from '#components/ui/dropdown-menu';
import { COLOR_MODES, isColorMode, useAppTheme } from './theme-context';
import { themePresets } from './theme-presets';

export const COLOR_MODE_ICONS = {
  light: Sun,
  dark: Moon,
  system: Monitor,
} as const;

/** Account-menu appearance choices; the existing providers own persistence. */
export function ThemeSettings(): ReactElement {
  const { mode, setMode, preset, setPreset } = useAppTheme();
  const { t } = useTranslation();

  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger className='gap-2'>
        <Palette aria-hidden='true' className='size-4' />
        {t('appearance.title', { defaultValue: 'Theme' })}
      </DropdownMenuSubTrigger>
      <DropdownMenuSubContent className='min-w-44'>
        <DropdownMenuRadioGroup
          value={mode}
          onValueChange={(value) => {
            if (isColorMode(value)) setMode(value);
          }}
          aria-label={t('appearance.mode', { defaultValue: 'Color mode' })}
        >
          <DropdownMenuLabel>
            {t('appearance.mode', { defaultValue: 'Color mode' })}
          </DropdownMenuLabel>
          {COLOR_MODES.map((item) => {
            const ModeIcon = COLOR_MODE_ICONS[item];
            return (
              <DropdownMenuRadioItem
                key={item}
                value={item}
                closeOnClick={false}
              >
                <ModeIcon aria-hidden='true' className='size-4' />
                {t('appearance.' + item, {
                  defaultValue: item[0].toUpperCase() + item.slice(1),
                })}
              </DropdownMenuRadioItem>
            );
          })}
        </DropdownMenuRadioGroup>
        <DropdownMenuSeparator />
        <DropdownMenuRadioGroup
          value={preset}
          onValueChange={(value) => {
            const selected = themePresets.find((item) => item.id === value);
            if (selected) setPreset(selected.id);
          }}
          aria-label={t('appearance.preset', { defaultValue: 'Theme' })}
        >
          <DropdownMenuLabel>
            {t('appearance.preset', { defaultValue: 'Theme' })}
          </DropdownMenuLabel>
          {themePresets.map((item) => (
            <DropdownMenuRadioItem
              key={item.id}
              value={item.id}
              closeOnClick={false}
            >
              {t(item.labelKey, {
                defaultValue:
                  item.id.charAt(0).toUpperCase() + item.id.slice(1),
              })}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuSubContent>
    </DropdownMenuSub>
  );
}
