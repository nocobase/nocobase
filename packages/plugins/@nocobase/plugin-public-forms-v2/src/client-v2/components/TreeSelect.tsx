/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { DeleteOutlined } from '@ant-design/icons';
import { css } from '@emotion/css';
import { Button, Cascader, Empty, message, Select, Spin } from 'antd';
import { Button as MobileButton, CascaderView, CheckList, Popup, SearchBar } from 'antd-mobile';
import React, { useEffect, useState } from 'react';
import { KEY_FIELD, TITLE_FIELD } from '../../common/constants';
import type { Translate } from '../locale';
import { type TreeRecord, chainOf, findPath, searchTree, toChain, withoutRepeated } from '../runtime/tree';

type Common = {
  /** Undefined until the list was opened for the first time. */
  options?: TreeRecord[];
  isPhone: boolean;
  t: Translate;
  onOpenChange: (isOpen: boolean) => void;
  onSearch: (text: string) => void;
};
type OneProps = Common & {
  id?: string;
  value: TreeRecord | null | undefined;
  onChange: (value: TreeRecord | null) => void;
};

const menus = css`
  max-width: calc(100vw - 16px);
  overflow-x: auto;
`;
const fieldNames = { label: TITLE_FIELD, value: KEY_FIELD, children: 'children' } as const;
const keyOf = (record: TreeRecord) => record[KEY_FIELD];
const textOf = (path: TreeRecord[]) => path.map((record) => record[TITLE_FIELD]).join(' / ');

function DesktopSelect({ id, value, options, onChange, onOpenChange, onSearch }: OneProps) {
  const chosen = chainOf(value);
  return (
    <Cascader
      id={id}
      style={{ width: '100%' }}
      popupClassName={menus}
      options={options ?? []}
      fieldNames={fieldNames}
      changeOnSelect
      showSearch
      value={chosen.map(keyOf)}
      // The options may be a search result that does not contain what was chosen before.
      displayRender={() => textOf(chosen)}
      onChange={(_, path) => onChange(toChain((path ?? []) as unknown as TreeRecord[]))}
      onSearch={onSearch}
      onDropdownVisibleChange={onOpenChange}
    />
  );
}

/** One level at a time, because the columns of a cascader do not fit on a phone. */
function PhoneSelect({ id, value, options, onChange, onOpenChange, onSearch, t }: OneProps) {
  const [isOpen, setOpen] = useState(false);
  const [path, setPath] = useState<TreeRecord[]>([]);
  const [text, setText] = useState('');
  const chosen = chainOf(value);
  const toggle = (next: boolean) => {
    setOpen(next);
    setText('');
    setPath(chosen);
    onOpenChange(next);
  };
  const search = (next: string) => {
    setText(next);
    onSearch(next);
  };
  const confirm = () => {
    onChange(toChain(path));
    toggle(false);
  };
  const found = text.trim() ? searchTree(options ?? [], text) : undefined;
  return (
    <>
      <Select
        id={id}
        style={{ width: '100%' }}
        open={false}
        value={chosen.length ? textOf(chosen) : undefined}
        onClick={() => toggle(true)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            toggle(true);
          }
        }}
      />
      <Popup visible={isOpen} onMaskClick={() => toggle(false)} destroyOnClose>
        <div style={{ margin: 10 }}>
          <SearchBar
            placeholder={t('Search')}
            value={text}
            onChange={search}
            onCancel={() => toggle(false)}
            cancelText={t('Cancel')}
            showCancelButton={() => true}
          />
        </div>
        <div style={{ height: '50vh', overflowY: 'auto' }}>
          {!options ? (
            <Spin style={{ display: 'block', margin: '48px auto' }} />
          ) : found ? (
            <CheckList
              value={[]}
              onChange={([index]) => {
                if (index !== undefined) {
                  setPath(found[Number(index)]);
                  setText('');
                }
              }}
            >
              {found.map((item, index) => (
                <CheckList.Item key={String(keyOf(item[item.length - 1]))} value={index}>
                  {textOf(item)}
                </CheckList.Item>
              ))}
              {found.length ? null : <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t('No data')} />}
            </CheckList>
          ) : (
            <CascaderView
              options={options as unknown as React.ComponentProps<typeof CascaderView>['options']}
              fieldNames={fieldNames}
              placeholder={t('Please select')}
              value={findPath(options, path).map((record) => keyOf(record) as string)}
              onChange={(keys) =>
                setPath(
                  findPath(
                    options,
                    keys.map((key) => ({ [KEY_FIELD]: key })),
                  ),
                )
              }
            />
          )}
        </div>
        <div style={{ padding: '12px 0 calc(12px + env(safe-area-inset-bottom, 0px))' }}>
          <MobileButton block color="primary" onClick={confirm}>
            {t('Confirm')}
          </MobileButton>
        </div>
      </Popup>
    </>
  );
}

export const TreeSelect = (props: OneProps) =>
  props.isPhone ? <PhoneSelect {...props} /> : <DesktopSelect {...props} />;

type ListProps = Common & {
  id?: string;
  value: (TreeRecord | null)[];
  onChange: (value: (TreeRecord | null)[]) => void;
};

/** Several records of a tree, one below the other. What is shown always follows the value. */
export function TreeSelectList({ id, value, onChange, onOpenChange, t, ...props }: ListProps) {
  const [open, setOpen] = useState<number>();
  const unique = withoutRepeated(value);
  const isRepeated = open === undefined && unique !== value;
  useEffect(() => {
    // On the way to a record its parents are selected for a moment, so this has to wait until the list is closed.
    if (isRepeated) {
      message.info(t('This record is already selected'));
      onChange(unique);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isRepeated]);
  return (
    <>
      {value.map((item, index) => (
        <div key={index} style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <TreeSelect
              {...props}
              t={t}
              value={item}
              onChange={(next) => onChange(value.map((old, position) => (position === index ? next : old)))}
              onOpenChange={(isOpen) => {
                setOpen(isOpen ? index : undefined);
                onOpenChange(isOpen);
              }}
            />
          </div>
          <Button
            type="text"
            icon={<DeleteOutlined />}
            title={t('Remove entry')}
            aria-label={t('Remove entry')}
            onClick={() => onChange(value.filter((_, position) => position !== index))}
          />
        </div>
      ))}
      <Button id={id} type="dashed" block onClick={() => onChange([...value, null])}>
        {t('Select record')}
      </Button>
    </>
  );
}
