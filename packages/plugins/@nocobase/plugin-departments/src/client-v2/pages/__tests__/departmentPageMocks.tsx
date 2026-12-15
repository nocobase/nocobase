/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import React from 'react';

interface TableProps<T> {
  dataSource?: T[];
  columns?: Array<{
    dataIndex?: string;
    render?: (value: unknown, record: T, index: number) => React.ReactNode;
  }>;
  rowSelection?: {
    selectedRowKeys?: React.Key[];
    onChange?: (keys: React.Key[], records: T[]) => void;
    getCheckboxProps?: (record: T) => { disabled?: boolean };
  };
  expandable?: {
    rowExpandable?: (record: T) => boolean;
    onExpand?: (expanded: boolean, record: T) => void;
    onExpandedRowsChange?: (keys: React.Key[]) => void;
  };
}

export function Table<T extends { id: React.Key; children?: T[] }>({
  dataSource = [],
  columns = [],
  rowSelection,
  expandable,
}: TableProps<T>) {
  return (
    <>
      {dataSource.map((row, index) => (
        <div key={row.id} data-testid={`table-row-${row.id}`}>
          {rowSelection && (
            <input
              type="checkbox"
              aria-label={`select-${row.id}`}
              checked={rowSelection.selectedRowKeys?.includes(row.id) ?? false}
              disabled={rowSelection.getCheckboxProps?.(row)?.disabled}
              onChange={({ target }) =>
                rowSelection.onChange?.(target.checked ? [row.id] : [], target.checked ? [row] : [])
              }
            />
          )}
          {expandable?.rowExpandable?.(row) && (
            <button
              type="button"
              onClick={() => {
                expandable.onExpand?.(true, row);
                expandable.onExpandedRowsChange?.([row.id]);
              }}
            >
              expand-{String(row.id)}
            </button>
          )}
          {columns.map(({ dataIndex, render }, i) => {
            const value = dataIndex ? row[dataIndex] : row;
            return <span key={i}>{render ? render(value, row, index) : value}</span>;
          })}
          {!!row.children?.length && (
            <Table dataSource={row.children} columns={columns} rowSelection={rowSelection} expandable={expandable} />
          )}
        </div>
      ))}
    </>
  );
}

export function CollectionFilter() {
  return null;
}

export function DrawerFormLayout({
  title,
  children,
  onSubmit,
  submitText,
  cancelText,
}: {
  title?: React.ReactNode;
  children?: React.ReactNode;
  onSubmit?: () => Promise<void> | void;
  submitText?: React.ReactNode;
  cancelText?: React.ReactNode;
}) {
  return (
    <div role="dialog" aria-label={String(title)}>
      {children}
      <button type="button" onClick={onSubmit}>
        {submitText ?? 'Submit'}
      </button>
      <button type="button">{cancelText ?? 'Cancel'}</button>
    </div>
  );
}

export function getItemActiveColors(token: { controlItemBgActive: string }) {
  return { bg: token.controlItemBgActive };
}
