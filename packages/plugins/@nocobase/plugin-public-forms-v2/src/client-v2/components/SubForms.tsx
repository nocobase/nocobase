/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { CloseOutlined, PlusOutlined } from '@ant-design/icons';
import { type FlowModel, FlowModelRenderer } from '@nocobase/flow-engine';
import { Button, Card, Divider, Form, Typography } from 'antd';
import React, { createRef, useEffect, useMemo, useRef } from 'react';
import { translatorOf } from '../locale';

type Path = (string | number)[];

let created = 0;

type RowProps = { model: FlowModel; index: number; onRemove: () => void };

/**
 * One sub-form of the list. Its models know the number of the row and remember what is entered, so they are never
 * handed on to another row: the list renders a new one as soon as the number changes.
 */
function SubForm({ model, index, onRemove }: RowProps) {
  const t = translatorOf(model.context);
  // It is kept, because the whole form is taken apart before the last sub-form is gone.
  const source = useRef(model.subModels.grid as FlowModel).current;
  const grid = useMemo(() => {
    const fork = source.createFork();
    const row = `${model.context.collectionField.name}:${index}`;
    (fork as unknown as { gridContainerRef: React.RefObject<HTMLDivElement> }).gridContainerRef = createRef();
    fork.context.defineProperty('fieldKey', { value: `row-${(created += 1)}` });
    fork.context.defineProperty('fieldIndex', { value: [row] });
    fork.context.defineProperty('fieldPathArray', { value: model.parent?.context.fieldPathArray ?? [] });
    return fork;
  }, [source, model, index]);
  useEffect(() => {
    const key: string = grid.context.fieldKey;
    return () => {
      source.mapSubModels('items', (item) => {
        (item.subModels.field as FlowModel | undefined)?.getFork(key)?.dispose();
        item.getFork(`${key}:${item.uid}`)?.dispose();
      });
      grid.dispose();
    };
  }, [grid, source]);
  return (
    <>
      <div style={{ textAlign: 'right' }}>
        <Button
          type="text"
          size="small"
          icon={<CloseOutlined />}
          title={t('Remove entry')}
          aria-label={t('Remove entry')}
          onClick={onRemove}
        />
      </div>
      <FlowModelRenderer model={grid} showFlowSettings={false} />
    </>
  );
}

type RowsProps = {
  model: FlowModel;
  rows: { key: number; name: number }[];
  maxRows: number;
  isRequired: boolean;
  add: (value: object) => void;
  remove: (index: number) => void;
};

function Rows({ model, rows, maxRows, isRequired, add, remove }: RowsProps) {
  const t = translatorOf(model.context);
  const isStarted = useRef(false);
  const isEmpty = !rows.length;
  const handleAdd = () => add({ __is_new__: true });
  // One sub-form has to be filled in anyway, so it is there from the start. Otherwise visitors add the first one.
  useEffect(() => {
    if (isRequired && isEmpty && !isStarted.current) {
      add({ __is_new__: true });
    }
    isStarted.current ||= isRequired;
  }, [add, isEmpty, isRequired]);
  return (
    <>
      <Card>
        {rows.map(({ key, name }, position) => (
          <React.Fragment key={`${key}:${name}`}>
            {position ? <Divider /> : null}
            <SubForm model={model} index={name} onRemove={() => remove(name)} />
          </React.Fragment>
        ))}
        {rows.length < maxRows ? (
          <>
            {isEmpty ? null : <Divider />}
            <Button type="link" icon={<PlusOutlined />} style={{ paddingInline: 0 }} onClick={handleAdd}>
              {t('Add new')}
            </Button>
          </>
        ) : null}
      </Card>
      {rows.length >= maxRows ? (
        <Typography.Text type="secondary" style={{ display: 'block', marginTop: 6 }}>
          {t('Up to {{count}} entries', { count: maxRows })}
        </Typography.Text>
      ) : null}
    </>
  );
}

type Props = { model: FlowModel; name: Path; maxRows: number; isRequired: boolean };

/**
 * The list of sub-forms that visitors fill in. The one of NocoBase finds the models of a row by the number that it
 * had at first, so after a row was removed two rows could share the same models.
 */
export function SubForms({ model, name, ...props }: Props) {
  return (
    <Form.List name={name}>
      {(rows, { add, remove }) => <Rows {...props} model={model} rows={rows} add={add} remove={remove} />}
    </Form.List>
  );
}
