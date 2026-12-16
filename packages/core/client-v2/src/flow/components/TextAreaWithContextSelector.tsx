/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * 轻量变量输入组件：左侧 TextArea + 右侧 FlowContextSelector
 * 点击变量选择器后，将形如 {{ ctx.xxx.yyy }} 的变量插入到当前光标位置。
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Button, Input } from 'antd';
import { css } from '@emotion/css';
import type { TextAreaRef } from 'antd/es/input/TextArea';
import { FlowContextSelector, useFlowContext, type MetaTreeNode } from '@nocobase/flow-engine';

export interface TextAreaWithContextSelectorProps {
  value?: string;
  onChange?: (v: string) => void;
  placeholder?: string;
  rows?: number;
  maxRows?: number;
  style?: React.CSSProperties;
  disabled?: boolean;
  /** Limit the $env group to plain-text variables for fields such as URLs. */
  plainTextEnvOnly?: boolean;
  /**
   * Custom meta tree for the variable picker. Accepts an array, a sync getter,
   * or an async getter — same shape as `FlowContextSelector`'s `metaTree`. If
   * omitted, the full `ctx.getPropertyMetaTree()` is used (legacy default).
   */
  metaTree?: MetaTreeNode[] | (() => MetaTreeNode[] | Promise<MetaTreeNode[]>);
  /**
   * Format a picked meta node into the string inserted at the caret. When
   * omitted, the FlowContextSelector default (`{{ ctx.X.Y }}`) is used.
   * Override to match a different storage convention — e.g. NocoBase server
   * templates use `{{$X.Y}}` without the `ctx.` prefix.
   */
  formatPathToValue?: (meta: MetaTreeNode) => string;
}

function withPlainTextEnv(node: MetaTreeNode): MetaTreeNode {
  if (node.name !== '$env') return node;

  // registerEnvProperty maps encrypted entries to "string". Only "default" identifies plain text.
  const isPlainText = (variable: MetaTreeNode) => variable.type === 'default';
  const loadChildren = async () => {
    // Cache the full list as FlowContextSelector does. Only the picker-local copy gets filtered children.
    if (typeof node.children === 'function') {
      node.children = await node.children();
    }
    return node.children?.filter(isPlainText) ?? [];
  };
  return {
    ...node,
    selectable: false,
    children: typeof node.children === 'function' ? loadChildren : node.children?.filter(isPlainText),
  };
}

/**
 * TextArea 与变量选择器的组合，紧凑排版，边框无缝拼接。
 */
export const TextAreaWithContextSelector: React.FC<TextAreaWithContextSelectorProps> = ({
  value = '',
  onChange,
  placeholder,
  rows = 3,
  maxRows = 24,
  style,
  disabled,
  plainTextEnvOnly,
  metaTree,
  formatPathToValue,
}) => {
  const flowCtx = useFlowContext();
  const [innerValue, setInnerValue] = useState<string>(value || '');
  const ref = useRef<TextAreaRef>(null);

  // 外部 value 变化时同步内部显示
  useEffect(() => {
    setInnerValue(value || '');
  }, [value]);

  const handleTextChange = useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      const next = e?.target?.value ?? '';
      setInnerValue(next);
      onChange?.(next);
    },
    [onChange],
  );

  // 将指定文本插入到当前光标位置
  const insertAtCaret = useCallback(
    (toInsert: string) => {
      const el = ref.current?.resizableTextArea?.textArea as HTMLTextAreaElement | undefined;
      if (!el) {
        const next = (innerValue || '') + (toInsert || '');
        setInnerValue(next);
        onChange?.(next);
        return;
      }
      const start = el.selectionStart ?? innerValue?.length ?? 0;
      const end = el.selectionEnd ?? start;
      const prev = innerValue || '';
      const next = prev.slice(0, start) + toInsert + prev.slice(end);
      setInnerValue(next);
      onChange?.(next);
      // 插入后选中刚插入的变量文本，与 v1 RawTextArea 行为一致：
      // 用户可立即按删除键移除整段变量，或继续输入直接替换。
      requestAnimationFrame(() => {
        const pos = start + (toInsert?.length || 0);
        el.setSelectionRange(start, pos);
        el.focus();
      });
    },
    [innerValue, onChange],
  );

  const handleVariableSelected = useCallback(
    (varValue: string) => {
      if (!varValue) return;
      insertAtCaret(varValue);
    },
    [insertAtCaret],
  );

  // 使用函数形式提供变量树，保证与运行时上下文一致；当外部传入则尊重外部值。
  const resolvedMetaTree = useMemo(() => {
    const tree = metaTree ?? (() => flowCtx.getPropertyMetaTree?.());
    if (!plainTextEnvOnly) return tree;
    return async () => {
      const nodes = typeof tree === 'function' ? await tree() : tree;
      return nodes?.map(withPlainTextEnv) ?? [];
    };
  }, [flowCtx, metaTree, plainTextEnvOnly]);

  return (
    <div style={{ position: 'relative', width: '100%', ...style }}>
      <Input.TextArea
        ref={ref}
        value={innerValue}
        onChange={handleTextChange}
        autoSize={{ minRows: rows, maxRows }}
        placeholder={placeholder}
        disabled={disabled}
        style={{ width: '100%' }}
      />
      <div
        style={{
          position: 'absolute',
          top: 0,
          right: 0,
          zIndex: 1,
          lineHeight: 0,
        }}
      >
        <FlowContextSelector
          metaTree={resolvedMetaTree}
          disabled={disabled}
          formatPathToValue={formatPathToValue}
          onChange={(val) => handleVariableSelected(val)}
        >
          <Button
            type="default"
            style={{ fontStyle: 'italic', fontFamily: 'New York, Times New Roman, Times, serif' }}
            className={css`
              &:not(:hover) {
                border-right-color: transparent;
                border-top-color: transparent;
                background-color: transparent;
              }
            `}
          >
            x
          </Button>
        </FlowContextSelector>
      </div>
    </div>
  );
};

export default TextAreaWithContextSelector;
