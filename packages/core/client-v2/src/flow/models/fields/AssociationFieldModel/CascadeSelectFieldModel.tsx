/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { Cascader, Space, Button } from 'antd';
import {
  CollectionField,
  EditableItemModel,
  FilterableItemModel,
  MultiRecordResource,
  tExpr,
} from '@nocobase/flow-engine';
import { DeleteOutlined } from '@ant-design/icons';
import { css, cx } from '@emotion/css';
import { debounce, castArray, omit, last, isEqual } from 'lodash';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { DndContext, closestCenter, PointerSensor, useSensor, useSensors, DragEndEvent } from '@dnd-kit/core';
import { arrayMove, SortableContext, verticalListSortingStrategy, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { AssociationFieldModel } from './AssociationFieldModel';
import { transformNestedData } from '../ClickableFieldModel';
import { syncQuickEditPreventClose } from '../../../internal/utils/quickEditViewContainer';

type CascadeHydrateStatus = 'pending' | 'done';

function isPlainRecord(value: unknown): value is Record<string, any> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function normalizeLabelKeys(labelKeyOrKeys?: string | string[]): string[] {
  const list = Array.isArray(labelKeyOrKeys) ? labelKeyOrKeys : [labelKeyOrKeys];
  return Array.from(new Set(list.filter((item): item is string => !!item && typeof item === 'string')));
}

function normalizeCascadeFieldKey(key: unknown): string | undefined {
  if (typeof key === 'string' && key) {
    return key;
  }
  if (Array.isArray(key) && key.length === 1 && typeof key[0] === 'string') {
    return key[0];
  }
  return undefined;
}

function getDefaultCascadeFieldNames(field: CollectionField) {
  const targetCollection = field?.targetCollection;
  const value = normalizeCascadeFieldKey(targetCollection?.filterTargetKey) || 'id';
  const label = targetCollection?.titleCollectionField?.name || value;
  return { label, value };
}

function getRecordDisplayLabel(item: any, labelKeyOrKeys?: string | string[]): string | null {
  if (!isPlainRecord(item)) return null;
  const labelKeys = normalizeLabelKeys(labelKeyOrKeys);
  for (const key of labelKeys) {
    const value = item?.[key];
    if (value != null && value !== '') {
      return String(value);
    }
  }
  return null;
}

function toCascadeTkKey(value: any): string | null {
  if (value == null) return null;
  if (typeof value === 'object') {
    try {
      return JSON.stringify(value);
    } catch {
      return null;
    }
  }
  return String(value);
}

export function collectCascadeHydrationCandidate(options: {
  value: any;
  valueKey: string;
  labelKey?: string;
  labelKeys?: string[];
  statusMap: Map<string, CascadeHydrateStatus>;
}): { item: Record<string, any>; tk: any; tkKey: string } | null {
  const { value, valueKey, labelKey, labelKeys, statusMap } = options;
  const normalizedLabelKeys = normalizeLabelKeys(labelKeys?.length ? labelKeys : labelKey);
  const item = isPlainRecord(value) ? value : null;
  const tk = item?.[valueKey];
  const activeTkKey = toCascadeTkKey(tk);

  for (const key of Array.from(statusMap.keys())) {
    if (!activeTkKey || key !== activeTkKey) {
      statusMap.delete(key);
    }
  }

  const itemLabel = getRecordDisplayLabel(item, normalizedLabelKeys);
  if (!item || tk == null || itemLabel != null || !activeTkKey) {
    return null;
  }

  const status = statusMap.get(activeTkKey);
  if (status === 'pending' || status === 'done') {
    return null;
  }

  statusMap.set(activeTkKey, 'pending');
  return { item, tk, tkKey: activeTkKey };
}

export function markCascadeHydrationDone(
  statusMap: Map<string, CascadeHydrateStatus>,
  tkKey: string | null | undefined,
) {
  if (!tkKey) return;
  statusMap.set(tkKey, 'done');
}

export function buildDisplayPathFromValue(value: any, labelKeyOrKeys: string | string[]): string[] {
  const labelKeys = normalizeLabelKeys(labelKeyOrKeys);
  return transformNestedData(value)
    .map((item) => getRecordDisplayLabel(item, labelKeys))
    .filter((label) => label != null && label !== '')
    .map((label) => String(label));
}

export function findOptionPathByTk(options: any[], tk: any, valueKey: string): any[] {
  if (!Array.isArray(options) || tk == null) return [];

  const walk = (nodes: any[], parentPath: any[]): any[] => {
    if (!Array.isArray(nodes) || !nodes.length) return [];
    for (const node of nodes) {
      if (!node || typeof node !== 'object') continue;
      const currentPath = [...parentPath, node];
      if (node[valueKey] === tk) {
        return currentPath;
      }
      const found = walk(node.children, currentPath);
      if (found.length) {
        return found;
      }
    }
    return [];
  };

  return walk(options, []);
}

function buildTree(data, idField = 'id', parentField = 'parentId') {
  const map = new Map();
  const tree = [];
  // 1. 初始化每个节点，并给每个节点加一个 children 数组
  data.forEach((item) => {
    map.set(item[idField], { ...item, children: [] });
  });
  // 2. 遍历每个节点，找父节点，把自己放到父节点的 children 中
  map.forEach((node) => {
    if (node[parentField] != null && map.has(node[parentField])) {
      map.get(node[parentField]).children.push(node);
    } else {
      // 没有父节点，就是顶层节点
      tree.push(node);
    }
  });

  return tree;
}

function buildParentChain(options = []) {
  return options.reduce((parent, cur) => {
    return {
      ...cur,
      parent: parent ? omit(parent, ['children']) : null,
    };
  }, null);
}

function serializeSelection(item: unknown) {
  // A non-leaf selection still references its loaded subtree. Keep the record and its parent path for display.
  return isPlainRecord(item) && Array.isArray(item.children) && item.children.length > 0
    ? omit(item, ['children'])
    : item;
}

interface Props {
  value: any[]; // 当前选中数组，每一项是 Cascader 的 value
  onChange?: (val: any[]) => void;
  options: any[]; // Cascader 数据源
  fieldNames?: any; // Cascader fieldNames
  disabled?: boolean;
  [key: string]: any;
}

const SortableItem: React.FC<{
  id: string;
  item: any;
  index: number;
  onChange: (index: number, val: any) => void;
  onRemove: (index: number) => void;
  options: any[];
  fieldNames?: any;
  disabled?: boolean;
  others?: any;
  [key: string]: any;
}> = ({ id, item, index, onChange, onRemove, options, fieldNames, disabled, underDefaultValueConfig, ...others }) => {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    marginBottom: 8,
    maxWidth: '100%',
  };
  const initOptions = buildTree(transformNestedData(item));
  const popupClassName = `mul-cascade-scroll-${others.name || id}`;

  const bindScroll = () => {
    const popup = document.querySelector(`.${popupClassName}`);
    if (!popup) return;

    const firstUl = popup.querySelector('ul');
    if (!firstUl) return;

    if ((firstUl as any)._hasScrollBound) return;

    firstUl.addEventListener('scroll', (event) => {
      others.onPopupScroll?.(event);
    });

    (firstUl as any)._hasScrollBound = true;
  };
  return (
    <div ref={setNodeRef} style={style} {...attributes}>
      <Space
        className={css`
          width: 100%;
          display: flex;
          .ant-space-item:nth-child(1) {
            flex: 3;
            max-width: 96%;
          }
        `}
      >
        {/* <div {...listeners}>
          <DragOutlined style={{ color: 'GrayText' }} />
        </div> */}

        <Cascader
          key={id}
          options={options || initOptions}
          style={{ width: '100%' }}
          popupClassName={cx(
            popupClassName,
            css`
              .ant-cascader-menu {
                max-width: 100%;
                overflow-x: hidden;
                text-overflow: ellipsis;
              }
              .ant-cascader-menu-item {
                overflow-x: hidden;
                text-overflow: ellipsis;
                max-width: 1000px;
              }
              .ant-cascader-menu-item-content {
                overflow: hidden;
                text-overflow: ellipsis;
                max-width: 100%;
              }
            `,
          )}
          fieldNames={fieldNames}
          onChange={(value, item) => {
            const isTreeTemplate = others?.collectionField?.targetCollection?.template === 'tree';
            if (underDefaultValueConfig || isTreeTemplate) {
              onChange(index, buildParentChain(item));
            } else {
              const val = last(item);
              onChange(index, val);
            }
          }}
          changeOnSelect
          disabled={disabled}
          showSearch
          defaultValue={transformNestedData(item).map((v) => {
            const valueKey = fieldNames?.value || 'id';
            return v?.[valueKey];
          })}
          {...others}
          onDropdownVisibleChange={(visible) => {
            others.onDropdownVisibleChange(visible);
            if (visible) {
              setTimeout(bindScroll, 100);
            }
          }}
        />
        <div>
          <DeleteOutlined onClick={() => onRemove(index)} style={{ color: 'GrayText' }} />
        </div>
      </Space>
    </div>
  );
};

const DynamicCascadeList: React.FC<Props> = ({ value = [], onChange, options, fieldNames, disabled, ...others }) => {
  const sensors = useSensors(useSensor(PointerSensor));
  const { t } = useTranslation();
  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      const oldIndex = value.findIndex((_, i) => `item-${i}` === active.id);
      const newIndex = value.findIndex((_, i) => `item-${i}` === over.id);
      const newValue = arrayMove(value, oldIndex, newIndex);
      onChange?.(newValue);
    }
  };

  const handleChange = (index: number, val: any) => {
    const newValue = [...value];
    if (val) {
      newValue[index] = val;
      onChange?.(newValue);
    }
    onChange?.(newValue);
  };

  const handleRemove = (index: number) => {
    const newValue = value.filter((_, i) => i !== index);
    onChange?.(newValue);
  };

  const handleAdd = () => {
    onChange?.([...value, []]);
  };
  return (
    <div>
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={value?.map((_, i) => `item-${i}`)} strategy={verticalListSortingStrategy}>
          {value?.map((item, index) => (
            <SortableItem
              key={index}
              id={`item-${index}`}
              item={item}
              index={index}
              onChange={handleChange}
              onRemove={handleRemove}
              options={options}
              fieldNames={fieldNames}
              disabled={disabled}
              {...others}
            />
          ))}
        </SortableContext>
      </DndContext>
      <Button type="dashed" style={{ width: '100%' }} onClick={handleAdd}>
        {t('Select record')}
      </Button>
    </div>
  );
};

export class CascadeSelectInnerFieldModel extends AssociationFieldModel {
  declare resource: MultiRecordResource;

  get collectionField(): CollectionField {
    return this.context.collectionField;
  }

  onInit(options) {
    super.onInit(options);
    // Ignore previously saved trees. An empty array would hide the initial path built from the selected value.
    this.setDataSource(undefined);
    // 暴露 target collection 给变量选择器
    this.context.defineProperty('collection', {
      get: () => this.context.collectionField?.targetCollection,
    });
  }

  // antd Cascader 对应的事件绑定
  set onPopupScroll(fn) {
    this.setProps({ onPopupScroll: fn });
  }
  set onDropdownVisibleChange(fn) {
    this.setProps({
      onDropdownVisibleChange: (visible: boolean) => {
        syncQuickEditPreventClose(this, visible);
        fn(visible);
      },
    });
  }
  set onSearch(fn) {
    this.setProps({ onSearch: fn });
  }
  set onLoadData(fn) {
    this.setProps({ loadData: fn });
  }

  setDataSource(dataSource) {
    this.setProps({ options: dataSource });
  }
  getDataSource() {
    return this.props.options;
  }

  serialize() {
    const data = super.serialize();
    // Only the live Cascader needs the records loaded on open, scroll or search.
    data.props = omit(data.props, ['options']);
    const { value } = data.props;
    if (value != null) {
      data.props.value = Array.isArray(value) ? value.map(serializeSelection) : serializeSelection(value);
    }
    return data;
  }

  getFilterValue() {
    const fieldNames = this.props.fieldNames || { label: 'label', value: 'value' };
    return Array.isArray(this.props.value)
      ? this.props.value.map((item) => item[fieldNames.value])
      : this.props.value?.[fieldNames.value];
  }
}

const ToOneCascadeSelect: React.FC<any> = (props: any) => {
  const { onChange, onSearch, underDefaultValueConfig, fieldNames, options, disabled } = props;
  const initOptions = buildTree(transformNestedData(props.value));
  const popupClassName = `cascade-scroll-${props.name || props.id}`;
  const labelKeys = React.useMemo(
    () =>
      Array.from(
        new Set(
          [fieldNames?.label, props?.collectionField?.targetCollection?.titleField, 'name', 'title', 'label'].filter(
            (item): item is string => !!item,
          ),
        ),
      ),
    [fieldNames?.label, props?.collectionField?.targetCollection?.titleField],
  );
  const valueKey = fieldNames?.value || props?.collectionField?.targetCollection?.filterTargetKey || 'id';
  const hydrateStatusRef = React.useRef<Map<string, CascadeHydrateStatus>>(new Map());

  const valuePathFromValue = React.useMemo(
    () =>
      transformNestedData(props.value)
        .map((item) => item?.[valueKey])
        .filter((item) => item != null),
    [props.value, valueKey],
  );

  const cascaderValue = React.useMemo(() => {
    if (valuePathFromValue.length > 1) {
      return valuePathFromValue;
    }
    const leafTk = valuePathFromValue[0];
    if (leafTk == null) {
      return valuePathFromValue;
    }

    const optionPath = findOptionPathByTk(options || [], leafTk, valueKey);
    if (optionPath.length > 1) {
      const pathValues = optionPath.map((item) => item?.[valueKey]).filter((item) => item != null);
      if (pathValues.length > 1) {
        return pathValues;
      }
    }
    return valuePathFromValue;
  }, [options, valueKey, valuePathFromValue]);

  const displayPathFromValue = React.useMemo(
    () => buildDisplayPathFromValue(props.value, labelKeys),
    [props.value, labelKeys],
  );

  React.useEffect(() => {
    const resource: MultiRecordResource | undefined = props.resource;
    if (!resource || typeof resource.get !== 'function') return;

    const candidate = collectCascadeHydrationCandidate({
      value: props.value,
      valueKey,
      labelKeys,
      statusMap: hydrateStatusRef.current,
    });
    if (!candidate) return;

    void (async () => {
      try {
        const record = await resource.get(candidate.tk);
        if (!isPlainRecord(record)) {
          return;
        }

        const merged = {
          ...(isPlainRecord(props.value) ? props.value : {}),
          ...record,
        };

        const afterDisplayPath = buildDisplayPathFromValue(merged, labelKeys);
        const hasLabel = afterDisplayPath.length > 0;

        if (!hasLabel) {
          return;
        }

        if (!isEqual(merged, props.value)) {
          onChange?.(merged);
        }
      } catch {
        // ignore hydration errors and keep current display fallback
      } finally {
        markCascadeHydrationDone(hydrateStatusRef.current, candidate.tkKey);
      }
    })();
  }, [labelKeys, onChange, props.resource, props.value, valueKey]);

  const renderDisplay = React.useCallback(
    (labels: Array<string | number> = []) => {
      const normalized = (labels || [])
        .map((label) => (label == null ? '' : String(label)))
        .filter((label) => label !== '');

      if (displayPathFromValue.length) {
        const looksLikeRawTk =
          normalized.length === 1 && cascaderValue.length === 1 && normalized[0] === String(cascaderValue[0]);

        if (!normalized.length || looksLikeRawTk) {
          return displayPathFromValue.join(' / ');
        }
      }

      return normalized.join(' / ');
    },
    [cascaderValue, displayPathFromValue],
  );

  const bindScroll = () => {
    const popup = document.querySelector(`.${popupClassName}`);
    if (!popup) return;

    const firstUl = popup.querySelector('ul');
    if (!firstUl) return;

    if ((firstUl as any)._hasScrollBound) return;

    firstUl.addEventListener('scroll', (event) => {
      props.onPopupScroll?.(event);
    });

    (firstUl as any)._hasScrollBound = true;
  };
  return (
    <Cascader
      disabled={disabled}
      popupClassName={cx(
        popupClassName,
        css`
          .ant-cascader-menu {
            max-width: 100%;
            overflow-x: hidden;
            text-overflow: ellipsis;
          }
          .ant-cascader-menu-item {
            overflow-x: hidden;
            text-overflow: ellipsis;
            max-width: 1000px;
          }
          .ant-cascader-menu-item-content {
            overflow: hidden;
            text-overflow: ellipsis;
            max-width: 100%;
          }
        `,
      )}
      changeOnSelect
      options={options || initOptions}
      onDropdownVisibleChange={(visible) => {
        props.onDropdownVisibleChange(visible);
        if (visible) {
          setTimeout(() => {
            bindScroll();
          }, 100);
        }
      }}
      fieldNames={fieldNames}
      showSearch={true}
      onSearch={(value) => onSearch(value)}
      displayRender={renderDisplay}
      onChange={(value, item) => {
        const isTreeTemplate = props?.collectionField?.targetCollection?.template === 'tree';
        if (underDefaultValueConfig || isTreeTemplate) {
          onChange(buildParentChain(item));
        } else {
          const val = last(item);
          onChange(val);
        }
      }}
      value={cascaderValue.length ? cascaderValue : undefined}
    />
  );
};

// 对一
export class CascadeSelectFieldModel extends CascadeSelectInnerFieldModel {
  render() {
    return (
      <ToOneCascadeSelect
        {...this.props}
        resource={this.resource}
        collectionField={this.collectionField}
        underDefaultValueConfig={this.use !== 'CascadeSelectFieldModel'}
      />
    );
  }
}

// 对多
export class CascadeSelectListFieldModel extends CascadeSelectInnerFieldModel {
  render() {
    return (
      <DynamicCascadeList
        name={this.props.name}
        disabled={this.props.disabled}
        options={this.props.options}
        onDropdownVisibleChange={this.props.onDropdownVisibleChange}
        onPopupScroll={this.props.onPopupScroll}
        fieldNames={this.props.fieldNames}
        showSearch={true}
        onSearch={(value) => this.props.onSearch(value)}
        onChange={(value) => {
          this.props.onChange(value);
        }}
        collectionField={this.collectionField}
        value={castArray(this.props.value).filter(Boolean)}
        underDefaultValueConfig={this.use !== 'CascadeSelectListFieldModel'}
      />
    );
  }
}

// 基础分页控制
const paginationState = {
  page: 1,
  pageSize: 40,
  loading: false,
  hasMore: true,
};

/** --------------------------- 事件绑定 --------------------------- */
CascadeSelectInnerFieldModel.registerFlow({
  key: 'eventSettings',
  sort: 900,
  steps: {
    bindEvent: {
      handler(ctx) {
        const labelFieldName = ctx.model.props.fieldNames.label;

        // 打开下拉加载根节点
        ctx.model.onDropdownVisibleChange = (open) => {
          if (open) {
            ctx.model.dispatchEvent('dropdownOpen', {
              apiClient: ctx.app.apiClient,
              form: ctx.model.context.form,
            });
          } else {
            ctx.model.resource.removeFilterGroup(labelFieldName);
            paginationState.page = 1;
          }
        };

        // 滚动分页加载
        ctx.model.onPopupScroll = (e) => {
          ctx.model.dispatchEvent('popupScroll', {
            event: e,
            apiClient: ctx.app.apiClient,
          });
        };

        // 搜索
        ctx.model.onSearch = (searchText) => {
          ctx.model.dispatchEvent('search', {
            searchText,
            apiClient: ctx.app.apiClient,
          });
        };

        // 懒加载（点击展开节点）
        ctx.model.onLoadData = async (selectedOptions) => {
          const targetOption = selectedOptions[selectedOptions.length - 1];
          ctx.model.dispatchEvent('loadChildren', {
            targetOption,
            apiClient: ctx.app.apiClient,
          });
        };
      },
    },
  },
});

/** --------------------------- 下拉展开加载根节点 --------------------------- */
CascadeSelectInnerFieldModel.registerFlow({
  key: 'dropdownOpenSettings',
  on: 'dropdownOpen',
  steps: {
    loadData: {
      async handler(ctx) {
        const resource = ctx.model.resource;
        const options = ctx.model.getDataSource();
        resource.setPage(1);
        resource.setRequestParameters({ tree: true });
        await ctx.model.applyFlow('selectSettings');
        await resource.refresh();

        const data = resource.getData().map((item) => ({
          ...item,
          isLeaf: !item.children?.length,
          children: item.children,
        }));
        ctx.model.setDataSource(data);
        paginationState.hasMore = data.length >= paginationState.pageSize;
        paginationState.page = 2;
      },
    },
  },
});

/** --------------------------- 滚动分页加载 --------------------------- */
CascadeSelectInnerFieldModel.registerFlow({
  key: 'popupScrollSettings',
  on: 'popupScroll',
  steps: {
    loadData: {
      async handler(ctx) {
        const event = ctx.inputArgs?.event;
        const { scrollTop, scrollHeight, clientHeight } = event.target;
        if (scrollTop + clientHeight < scrollHeight - 20) return;
        if (paginationState.loading || !paginationState.hasMore) return;

        paginationState.loading = true;
        try {
          const resource = ctx.model.resource;
          resource.setPage(paginationState.page);
          await resource.refresh();
          const data = resource.getData().map((item) => ({
            ...item,
            isLeaf: !item.children?.length,
            children: item.children,
          }));

          const current = ctx.model.getDataSource() || [];
          ctx.model.setDataSource([...current, ...data]);
          if (data.length < paginationState.pageSize) {
            paginationState.hasMore = false;
          } else {
            paginationState.page++;
          }
        } finally {
          paginationState.loading = false;
        }
      },
    },
  },
});

async function originalHandler(ctx, params) {
  try {
    const targetCollection = ctx.model.collectionField.targetCollection;
    const labelFieldName = ctx.model.props.fieldNames.label;
    const targetLabelField = targetCollection.getField(labelFieldName);

    const targetInterface = targetLabelField.getInterfaceOptions();

    const operator =
      targetLabelField.type === 'string' || targetLabelField.dataType === 'string'
        ? '$includes'
        : targetInterface?.filterable?.operators?.[0]?.value || '$includes';

    const searchText = ctx.inputArgs.searchText?.trim();
    const resource = ctx.model.resource;
    const key = `${labelFieldName}.${operator}`;
    if (searchText === '') {
      resource.removeFilterGroup(labelFieldName);
    } else {
      resource.setPage(1);
      resource.addFilterGroup(labelFieldName, {
        [key]: searchText,
      });
    }
    await resource.refresh();
    const data = resource.getData().map((item) => ({
      ...item,
      isLeaf: !item.children?.length,
      children: item.children,
    }));
    ctx.model.setDataSource(data);
    if (data.length < paginationState.pageSize) {
      paginationState.hasMore = false;
    } else {
      paginationState.hasMore = true;
      paginationState.page++;
    }
    ctx.model.setProps({
      searchText: searchText,
    });
  } catch (error) {
    console.error('CascadeSelectFieldModel search flow error:', error);
    ctx.model.setDataSource([]);
  }
}

const debouncedHandler = debounce(originalHandler, 500);

// 模糊搜索
CascadeSelectInnerFieldModel.registerFlow({
  key: 'searchSettings',
  on: 'search',
  steps: {
    step1: {
      handler: debouncedHandler,
    },
  },
});

/** --------------------------- 初始化 Resource --------------------------- */
CascadeSelectInnerFieldModel.registerFlow({
  key: 'cascadeSelectSettings',
  sort: 200,
  steps: {
    init: {
      handler(ctx) {
        const resource = ctx.createResource(MultiRecordResource);
        const collectionField = ctx.model.context.collectionField;
        const { target, dataSourceKey } = collectionField;
        resource.setDataSourceKey(dataSourceKey);
        resource.setResourceName(target);
        resource.setPageSize(paginationState.pageSize);
        ctx.model.resource = resource;
      },
    },
  },
});

/** --------------------------- 可视化配置 --------------------------- */
CascadeSelectInnerFieldModel.registerFlow({
  key: 'selectSettings',
  title: tExpr('Cascader select settings'),
  sort: 800,
  steps: {
    fieldNames: { use: 'titleField' },
    dataScope: { use: 'dataScope' },
    sortingRule: { use: 'sortingRule' },
  },
});

CascadeSelectFieldModel.define({
  label: tExpr('Cascader'),
});

CascadeSelectListFieldModel.define({
  label: tExpr('Cascader'),
});

EditableItemModel.bindModelToInterface('CascadeSelectFieldModel', ['m2o', 'o2o', 'oho', 'obo'], {
  when: (ctx, field) => field.targetCollection?.template === 'tree',
  isDefault: true,
  order: 60,
});

FilterableItemModel.bindModelToInterface('CascadeSelectFieldModel', ['m2o', 'o2o', 'oho', 'obo'], {
  when: (ctx, field) => field.targetCollection?.template === 'tree',
  isDefault: true,
  order: 60,
  defaultProps: (ctx, field) => ({
    fieldNames: getDefaultCascadeFieldNames(field),
  }),
});

EditableItemModel.bindModelToInterface('CascadeSelectListFieldModel', ['m2m', 'o2m', 'mbm'], {
  when: (ctx, field) => field.targetCollection?.template === 'tree',
  isDefault: true,
  order: 60,
});
