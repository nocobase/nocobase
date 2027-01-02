/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { useApp } from '@nocobase/client-v2';
import { FlowModelRenderer, FlowViewContextProvider } from '@nocobase/flow-engine';
import { useMemoizedFn, useRequest } from 'ahooks';
import { Alert, Button, Spin } from 'antd';
import React, { useEffect } from 'react';
import type { AdminField } from '../../common/types';
import { useT } from '../locale';
import type { PublicFormV2DesignModel } from '../models/PublicFormV2DesignModel';
import { FORM_WIDTH, FormSurface } from './FormSurface';
import { useRootEngine } from './useRuntime';

const SAVE_DELAY = 300;

type Props = { formKey: string; fields: AdminField[]; onChanged: () => void };

/** The form as a regular block of NocoBase with its settings, the way visitors will see it. */
export function Designer({ formKey, fields, onChanged }: Props) {
  const t = useT();
  const engine = useRootEngine();
  const {
    data: model,
    error,
    refresh,
  } = useRequest(async () => {
    // The menus only list models that are loaded.
    await Promise.all([engine.preloadModelLoaders(), engine.context.dataSourceManager.ensureLoaded()]);
    return engine.loadModel<PublicFormV2DesignModel>({ uid: formKey, refresh: true });
  });
  model?.setFields(fields);

  useEffect(
    () => () => {
      engine.removeModelWithSubModels(formKey);
    },
    [engine, formKey],
  );
  useSavedModels(onChanged);

  if (error || model === null) {
    return (
      <Alert
        type="error"
        showIcon
        message={t('The configuration could not be loaded')}
        action={<Button onClick={refresh}>{t('Try again')}</Button>}
      />
    );
  }
  return (
    <div style={{ maxWidth: FORM_WIDTH, margin: '0 auto', padding: '16px 0 32px' }}>
      {model ? (
        <FlowViewContextProvider context={model.context}>
          <FormSurface>
            <FlowModelRenderer model={model} />
          </FormSurface>
        </FlowViewContextProvider>
      ) : (
        <div style={{ textAlign: 'center', padding: 64 }}>
          <Spin />
        </div>
      )}
    </div>
  );
}

/** The blocks save themselves. This notices it, so that the state of the form is read again. */
function useSavedModels(onSaved: () => void) {
  const app = useApp();
  const handleSaved = useMemoizedFn(onSaved);
  useEffect(() => {
    const { response } = app.apiClient.axios.interceptors;
    let timer: ReturnType<typeof setTimeout>;
    const id = response.use((result) => {
      if (/(^|\/)flowModels:/.test(result.config.url ?? '') && result.config.method?.toLowerCase() !== 'get') {
        clearTimeout(timer);
        timer = setTimeout(handleSaved, SAVE_DELAY);
      }
      return result;
    });
    return () => {
      clearTimeout(timer);
      response.eject(id);
    };
  }, [app, handleSaved]);
}
