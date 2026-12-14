/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import minimatch from 'minimatch';
import { describe, expect, it } from 'vitest';
import { getSettingsAclSnippet } from '../plugin';

describe('getSettingsAclSnippet', () => {
  it('uses the short name for a plugin installed from a preset', () => {
    expect(getSettingsAclSnippet('file-previewer-pro')).toBe('pm.file-previewer-pro.configuration');
  });

  it('strips the scope and the plugin- prefix of an uploaded package name', () => {
    // Plugins installed from an uploaded tarball keep their package name, which contains a slash.
    expect(getSettingsAclSnippet('@onetwosmall/plugin-file-previewer-pro')).toBe('pm.file-previewer-pro.configuration');
  });

  it('stays inside the pm.* rule of the "Allows to configure plugins" permission', () => {
    for (const pluginName of ['file-previewer-pro', '@onetwosmall/plugin-file-previewer-pro']) {
      const snippet = getSettingsAclSnippet(pluginName);
      expect(minimatch(snippet, 'pm.*')).toBe(true);
      // `*` in the stored `pm.*` rule never matches a slash, which is why the snippet name must not contain one.
      expect(snippet.includes('/')).toBe(false);
    }
  });
});
