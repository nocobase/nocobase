/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { createViewScopedEngine, DataSourceManager, type FlowEngine, type FlowModel } from '@nocobase/flow-engine';
import type { FormInstance } from 'antd';
import { MODELS } from '../../common/constants';
import type { ModelNode, PublicField, PublicForm } from '../../common/types';
import { ApiError } from '../api';
import { fieldErrorMessage, uploadErrorMessage } from '../components/errors';
import { type Translate, translatorOf } from '../locale';
import { createOptionsApi, type LoadOptions } from './optionsApi';
import { type Upload, Uploads } from './uploads';
import { ErrorMarks } from './errorMarks';
import { invalidFields, toSubmission } from './values';

export type Transport = {
  options: LoadOptions;
  upload: Upload;
  /** Rejects with an ApiError. Invalid fields are marked here, `onProblem` receives the rest. */
  submit: (values: Record<string, unknown>) => Promise<void>;
};

type Options = {
  form: PublicForm;
  transport: Transport;
  /** What the form starts with, for example after a new version was published. */
  values?: Record<string, unknown>;
  isPhone: () => boolean;
  onProblem: (error: unknown) => void;
  /** Everything that the server complained about has been changed since. */
  onCorrected: () => void;
};

/** What the models of this plugin find as `ctx.publicFormsV2`. It is missing in the settings. */
export type PublicFormV2Host = {
  fileOf(name: string): PublicField['file'];
  isBusy(): boolean;
  submit(values: Record<string, unknown>): Promise<void>;
  fail(error: unknown): void;
};

export type Runtime = {
  engine: FlowEngine;
  model: FlowModel;
  getValues(): Record<string, unknown>;
  setValues(values: Record<string, unknown>): void;
  dispose(): void;
};

type InvalidForm = { errorFields: { name: (string | number)[] }[] };
const isInvalidForm = (error: unknown): error is InvalidForm =>
  Array.isArray((error as InvalidForm | undefined)?.errorFields);

/**
 * An engine of its own for what a visitor sees. The model classes and field components are those of the application,
 * but the models, the API client and the collections are private, so nothing else on the page is involved.
 */
function createEngine(root: FlowEngine, load: LoadOptions, inputArgs: object, isPhone: () => boolean) {
  const engine = createViewScopedEngine(root);
  const { context } = engine;
  const shared = root.context.dataSourceManager;
  const dataSourceManager = new DataSourceManager();
  dataSourceManager.setFlowEngine(engine);
  dataSourceManager.setCollectionFieldInterfaceManager(shared.collectionFieldInterfaceManager);
  dataSourceManager.upsertDataSource({ key: 'main', displayName: 'Main' });
  context.defineProperty('dataSourceManager', { value: dataSourceManager });
  context.defineProperty('api', { value: createOptionsApi(load, root.context.i18n?.language) });
  context.defineProperty('flowSettingsEnabled', { value: false });
  context.defineProperty('publicFormRuntime', { value: true });
  // Permissions are not a matter of the browser here. The server accepts the published fields and nothing else.
  context.defineProperty('skipAclCheck', { value: true });
  context.defineProperty('isMobileLayout', { get: isPhone, cache: false });
  context.defineProperty('view', {
    value: { type: 'embed', inputArgs, Header: null, Footer: null, close: () => undefined, update: () => undefined },
  });
  return { engine, context, dataSourceManager };
}

type CreateOptions = Parameters<FlowEngine['createModelAsync']>[0];
const VISITOR_MODELS: Record<string, string> = {
  CascadeSelectFieldModel: MODELS.cascade,
  CascadeSelectListFieldModel: MODELS.cascadeList,
};

/** A copy of the published models. Some components are replaced here, so that this needs no new version of a form. */
const optionsOf = (node: ModelNode) =>
  JSON.parse(JSON.stringify(node), (key, value) => (key === 'use' && VISITOR_MODELS[value]) || value) as CreateOptions;

export async function createFormRuntime(root: FlowEngine, options: Options): Promise<Runtime> {
  const { form, transport, values = {}, isPhone, onProblem, onCorrected } = options;
  const { engine, context, dataSourceManager } = createEngine(root, transport.options, { formData: values }, isPhone);
  const t: Translate = translatorOf(context);
  dataSourceManager.getDataSource('main').setCollections(structuredClone(form.collections));

  const uploads = new Uploads(transport.upload, (error, name, field) =>
    context.message.error(uploadErrorMessage(error, name, field, t)),
  );
  const fields = new Map(form.fields.map((field) => [field.name, field]));
  const antdForm = (): FormInstance => model.context.form;
  const scrollTo = (name: string | (string | number)[]) =>
    antdForm().scrollToField(name, { block: 'center', focus: true });

  const marks = new ErrorMarks(antdForm);
  const host: PublicFormV2Host = {
    fileOf: (name) => fields.get(name)?.file,
    isBusy() {
      if (uploads.isBusy) {
        context.message.info(t('Please wait until the files are uploaded.'));
      }
      return uploads.isBusy;
    },
    submit: (input) => transport.submit(toSubmission(form.fields, input)),
    fail(error) {
      if (isInvalidForm(error)) {
        marks.watch(error.errorFields.map(({ name }) => name));
        scrollTo(error.errorFields[0].name);
        return;
      }
      const invalid = error instanceof ApiError ? invalidFields(form.fields, error.fields) : [];
      if (invalid.length) {
        marks.set(invalid.map(({ name, code, field }) => ({ name, error: fieldErrorMessage(code, field, t) })));
        scrollTo(invalid[0].name);
      }
      onProblem(error);
    },
  };
  context.defineProperty('publicFormsV2', { value: host });

  const model = await engine.createModelAsync(optionsOf(form.form));
  model.emitter.on('formValuesChange', () => {
    if (marks.update()) {
      onCorrected();
    }
  });
  const grid = model.subModels.grid as FlowModel | undefined;
  for (const item of (grid?.subModels.items ?? []) as FlowModel[]) {
    const field = fields.get(item.getStepParams('fieldSettings', 'init')?.fieldPath);
    if (item.use === MODELS.item && field?.file) {
      uploads.attach(item.subModels.field as FlowModel, field);
    }
  }
  return {
    engine,
    model,
    getValues: () => antdForm()?.getFieldsValue(true) ?? values,
    setValues: (next) => antdForm().setFieldsValue(next),
    dispose: () => disposeEngine(engine, model),
  };
}

/** Renders the text that is shown after a submission. It needs no data at all. */
export async function createTextRuntime(root: FlowEngine, node: ModelNode, isPhone: () => boolean): Promise<Runtime> {
  const load = () => Promise.reject(new Error('No data is available here'));
  const { engine } = createEngine(root, load, {}, isPhone);
  const model = await engine.createModelAsync(optionsOf(node));
  return {
    engine,
    model,
    getValues: () => ({}),
    setValues: () => undefined,
    dispose: () => disposeEngine(engine, model),
  };
}

function disposeEngine(engine: FlowEngine, model: FlowModel) {
  engine.removeModelWithSubModels(model.uid);
  engine.unlinkFromStack();
}
