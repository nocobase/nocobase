/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { SettingOutlined } from '@ant-design/icons';
import { css } from '@emotion/css';
import { SubTableFieldModel } from '@nocobase/client-v2';
import { AddSubModelButton, FlowSettingsButton, tExpr as coreExpr } from '@nocobase/flow-engine';
import { Typography } from 'antd';
import React from 'react';
import { DEFAULT_ROWS, MAX_ROWS, MODELS } from '../../common/constants';
import { translatorOf } from '../locale';
import { overrideFlow } from './overrideFlow';

// All rows are on one page. An error in a row on another page could not be seen.
const table = css`
  > .ant-form-item {
    margin-bottom: 0 !important;
  }
  .ant-table-pagination {
    display: none;
  }
`;

/** The sub-table of NocoBase for records that a visitor creates. */
export class PublicFormV2SubTableModel extends SubTableFieldModel {
  getColumns() {
    const button = (
      <AddSubModelButton model={this} subModelKey="columns" subModelBaseClasses={[MODELS.column]} keepDropdownOpen>
        <FlowSettingsButton icon={<SettingOutlined />}>{this.translate('Fields')}</FlowSettingsButton>
      </AddSubModelButton>
    );
    const columns: { key?: string; title?: React.ReactNode }[] = super.getColumns();
    return columns.map((column) => (column.key === 'addColumn' ? { ...column, title: button } : column)) as ReturnType<
      SubTableFieldModel['getColumns']
    >;
  }

  render() {
    const count: number = this.props.maxRows ?? DEFAULT_ROWS;
    const isFull = this.getCurrentValue().length >= count;
    return (
      <div className={table}>
        {React.cloneElement(super.render(), { allowAddNew: !isFull, allowSelectExistingRecord: false })}
        {isFull ? (
          <Typography.Text type="secondary" style={{ display: 'block', marginTop: 6 }}>
            {translatorOf(this.context)('Up to {{count}} rows', { count })}
          </Typography.Text>
        ) : null}
      </div>
    );
  }
}

PublicFormV2SubTableModel.define({ label: coreExpr('Subtable (Inline editing)') });

PublicFormV2SubTableModel.registerFlow(
  overrideFlow(SubTableFieldModel, 'subTableColumnSettings', ({ init, enableIndexColumn }) => ({
    init,
    enableIndexColumn,
    rows: {
      handler(ctx) {
        ctx.model.setProps({ pageSize: MAX_ROWS, allowDisassociation: true });
      },
    },
  })),
);
PublicFormV2SubTableModel.registerFlow(overrideFlow(SubTableFieldModel, 'selectExitRecordSettings', () => ({})));

export default PublicFormV2SubTableModel;
