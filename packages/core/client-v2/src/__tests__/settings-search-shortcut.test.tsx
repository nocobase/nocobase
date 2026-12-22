/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import React from 'react';
import * as ReactRouterDOM from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('../acl/aclCheckReadiness', () => ({
  useACLCheckReady: () => true,
}));

vi.mock('../hooks/useApp', () => ({
  useApp: () => ({
    router: {
      isSkippedAuthCheckRoute: () => false,
    },
  }),
}));

vi.mock('../settings-center/useSettingsSearch', () => ({
  useSettingsSearch: () => ({
    recentItems: [],
    search: vi.fn(() => []),
  }),
}));

vi.mock('react-i18next', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react-i18next')>();
  return {
    ...actual,
    useTranslation: () => ({ t: (key: string) => key }),
  };
});

const macShortcut = { key: 'k', metaKey: true };

const platforms: Array<{
  acceptedModifier: KeyboardEventInit;
  label: string;
  name: string;
  platform: string;
  rejectedModifier: KeyboardEventInit;
}> = [
  {
    acceptedModifier: { metaKey: true },
    label: '⌘K',
    name: 'macOS',
    platform: 'MacIntel',
    rejectedModifier: { ctrlKey: true },
  },
  {
    acceptedModifier: { ctrlKey: true },
    label: 'Ctrl+K',
    name: 'Windows',
    platform: 'Win32',
    rejectedModifier: { metaKey: true },
  },
  {
    acceptedModifier: { ctrlKey: true },
    label: 'Ctrl+K',
    name: 'Linux',
    platform: 'Linux x86_64',
    rejectedModifier: { metaKey: true },
  },
];

async function renderSettingsSearch(platform: string) {
  Object.defineProperty(window.navigator, 'platform', {
    configurable: true,
    value: platform,
  });
  vi.resetModules();
  vi.doMock('react', () => ({ ...React, default: React }));
  vi.doMock('react-router-dom', () => ReactRouterDOM);

  const { SettingsSearch } = await import('../settings-app/SettingsSearch');
  return render(
    <ReactRouterDOM.MemoryRouter initialEntries={['/settings/system-settings']}>
      <button type="button">Outside control</button>
      <SettingsSearch />
    </ReactRouterDOM.MemoryRouter>,
  );
}

function dispatchShortcut(
  init: KeyboardEventInit,
  options: {
    alreadyPrevented?: boolean;
  } = {},
) {
  const event = new KeyboardEvent('keydown', {
    bubbles: true,
    cancelable: true,
    ...init,
  });
  if (options.alreadyPrevented) {
    event.preventDefault();
  }
  fireEvent(window, event);
  return event;
}

describe('SettingsSearch shortcut', () => {
  afterEach(() => {
    cleanup();
    vi.doUnmock('react');
    vi.doUnmock('react-router-dom');
    Reflect.deleteProperty(window.navigator, 'platform');
  });

  it.each(platforms)('displays $label on $name', async ({ acceptedModifier, label, platform }) => {
    await renderSettingsSearch(platform);

    const trigger = screen.getByTitle('Search settings');
    expect(trigger).toHaveTextContent(label);
    expect(trigger).toHaveAttribute('aria-keyshortcuts', acceptedModifier.metaKey ? 'Meta+K' : 'Control+K');
  });

  it.each(platforms)('leaves browser Find available on $name', async ({ acceptedModifier, platform }) => {
    await renderSettingsSearch(platform);

    const event = dispatchShortcut({ key: 'f', ...acceptedModifier });

    expect(event.defaultPrevented).toBe(false);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it.each(platforms)(
    'opens only for the exact platform shortcut on $name',
    async ({ acceptedModifier, platform, rejectedModifier }) => {
      await renderSettingsSearch(platform);

      const shortcut = { key: 'k', ...acceptedModifier };
      const rejectedShortcuts: Array<{
        name: string;
        init: KeyboardEventInit;
        alreadyPrevented?: boolean;
      }> = [
        { name: 'K without a modifier', init: { key: 'k' } },
        { name: 'the other platform modifier + K', init: { key: 'k', ...rejectedModifier } },
        { name: 'the create version shortcut', init: { key: 'v', ...acceptedModifier, altKey: true } },
        { name: 'Shift with the platform shortcut', init: { ...shortcut, shiftKey: true } },
        { name: 'Alt with the platform shortcut', init: { ...shortcut, altKey: true } },
        { name: 'Ctrl+Meta+K', init: { ...shortcut, ctrlKey: true, metaKey: true } },
        {
          name: 'an already handled platform shortcut',
          init: shortcut,
          alreadyPrevented: true,
        },
      ];

      for (const shortcut of rejectedShortcuts) {
        const event = dispatchShortcut(shortcut.init, { alreadyPrevented: shortcut.alreadyPrevented });
        expect(screen.queryByRole('dialog'), shortcut.name).not.toBeInTheDocument();
        expect(event.defaultPrevented, shortcut.name).toBe(shortcut.alreadyPrevented === true);
      }

      const repeatEvent = dispatchShortcut({ ...shortcut, repeat: true });
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(repeatEvent.defaultPrevented).toBe(true);

      const event = dispatchShortcut(shortcut);

      expect(event.defaultPrevented).toBe(true);
      expect(screen.getByRole('dialog')).toBeInTheDocument();
    },
  );

  it.each([
    { activation: 'click', key: null },
    { activation: 'Enter', key: 'Enter' },
    { activation: 'Space', key: ' ' },
  ])('closes immediately with Escape after opening by $activation', async ({ key }) => {
    await renderSettingsSearch('MacIntel');

    const outsideControl = screen.getByRole('button', { name: 'Outside control' });
    const trigger = screen.getByTitle('Search settings');
    const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    if (key) {
      trigger.focus();
      fireEvent.keyDown(trigger, { key });
      expect(trigger).toHaveFocus();
      fireEvent(document.activeElement as Element, event);
    } else {
      outsideControl.focus();
      trigger.focus();
      fireEvent.click(trigger);
      expect(trigger).toHaveFocus();
      fireEvent(document.activeElement as Element, event);
    }

    expect(event.defaultPrevented).toBe(true);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();

    const closedEvent = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    fireEvent(trigger, closedEvent);
    expect(closedEvent.defaultPrevented).toBe(false);
  });

  it('moves focus to the trigger before opening from the platform shortcut', async () => {
    await renderSettingsSearch('MacIntel');

    const outsideControl = screen.getByRole('button', { name: 'Outside control' });
    const trigger = screen.getByTitle('Search settings');
    outsideControl.focus();

    const shortcutEvent = new KeyboardEvent('keydown', {
      ...macShortcut,
      bubbles: true,
      cancelable: true,
    });
    fireEvent(outsideControl, shortcutEvent);

    expect(shortcutEvent.defaultPrevented).toBe(true);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(trigger).toHaveFocus();

    const escapeEvent = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    fireEvent(document.activeElement as Element, escapeEvent);
    expect(escapeEvent.defaultPrevented).toBe(true);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(outsideControl).toHaveFocus();
  });

  it('keeps immediate Escape from reaching a lower overlay', async () => {
    await renderSettingsSearch('MacIntel');

    const trigger = screen.getByTitle('Search settings');
    fireEvent.click(trigger);
    const lowerOverlayKeyDown = vi.fn();
    window.addEventListener('keydown', lowerOverlayKeyDown);

    const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    fireEvent(trigger, event);
    window.removeEventListener('keydown', lowerOverlayKeyDown);

    expect(lowerOverlayKeyDown).not.toHaveBeenCalled();
  });

  it('closes from the dialog Escape path and restores the original focus', async () => {
    await renderSettingsSearch('MacIntel');

    const outsideControl = screen.getByRole('button', { name: 'Outside control' });
    outsideControl.focus();
    dispatchShortcut(macShortcut);
    const input = screen.getByPlaceholderText('Search settings');
    act(() => input.focus());
    expect(input).toHaveFocus();

    const escapeEvent = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    fireEvent(input, escapeEvent);

    expect(escapeEvent.defaultPrevented).toBe(true);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(outsideControl).toHaveFocus();
  });

  it('closes before a downstream capture handler consumes Escape', async () => {
    await renderSettingsSearch('MacIntel');

    dispatchShortcut(macShortcut);
    const input = screen.getByPlaceholderText('Search settings');
    act(() => input.focus());
    const downstreamCapture = vi.fn((event: KeyboardEvent) => {
      input.blur();
      event.stopPropagation();
    });
    document.addEventListener('keydown', downstreamCapture, true);

    const escapeEvent = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    try {
      fireEvent(input, escapeEvent);
    } finally {
      document.removeEventListener('keydown', downstreamCapture, true);
    }

    expect(escapeEvent.defaultPrevented).toBe(true);
    expect(downstreamCapture).not.toHaveBeenCalled();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('closes when the browser consumes Escape by blurring the input', async () => {
    await renderSettingsSearch('MacIntel');

    const outsideControl = screen.getByRole('button', { name: 'Outside control' });
    outsideControl.focus();
    dispatchShortcut(macShortcut);
    const input = screen.getByPlaceholderText('Search settings');
    act(() => input.focus());

    act(() => input.blur());

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(outsideControl).toHaveFocus();
  });

  it('keeps the dialog open when a pointer action blurs the input', async () => {
    await renderSettingsSearch('MacIntel');

    dispatchShortcut(macShortcut);
    const input = screen.getByPlaceholderText('Search settings');
    act(() => input.focus());

    fireEvent.pointerDown(input);
    act(() => input.blur());
    fireEvent.pointerUp(input);

    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('keeps focus inside the dialog when the platform shortcut is pressed again', async () => {
    await renderSettingsSearch('MacIntel');

    dispatchShortcut(macShortcut);
    const input = screen.getByPlaceholderText('Search settings');
    act(() => input.focus());
    expect(input).toHaveFocus();
    fireEvent.change(input, { target: { value: 'portal' } });

    const shortcutEvent = new KeyboardEvent('keydown', {
      ...macShortcut,
      bubbles: true,
      cancelable: true,
    });
    fireEvent(input, shortcutEvent);

    expect(shortcutEvent.defaultPrevented).toBe(true);
    expect(input).toHaveValue('');
    expect(input).toHaveFocus();
  });
});
