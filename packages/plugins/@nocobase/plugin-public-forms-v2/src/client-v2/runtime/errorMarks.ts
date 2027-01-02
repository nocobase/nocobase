/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import type { FormInstance } from 'antd';
import { isEqual } from 'lodash';

type Path = (string | number)[];

/**
 * The errors that a submission has left on the fields. The form checks a changed field again only if it has rules, and
 * a sub-form as a whole not even then. So an error is taken away here as soon as the value is another one.
 */
export class ErrorMarks {
  private marks: { name: Path; value: unknown }[] = [];

  constructor(private readonly form: () => Pick<FormInstance, 'getFieldValue' | 'setFields'>) {}

  /** Remembers the values that were refused. */
  watch(names: Path[]) {
    this.marks = names.map((name) => ({ name, value: this.form().getFieldValue(name) }));
  }

  set(errors: { name: Path; error: string }[]) {
    this.form().setFields(errors.map(({ name, error }) => ({ name, errors: [error] })));
    this.watch(errors.map(({ name }) => name));
  }

  /** Returns true when this was the last one. */
  update() {
    const isChanged = ({ name, value }: { name: Path; value: unknown }) =>
      !isEqual(this.form().getFieldValue(name), value);
    const changed = this.marks.filter(isChanged);
    if (!changed.length) {
      return false;
    }
    this.marks = this.marks.filter((mark) => !changed.includes(mark));
    this.form().setFields(changed.map(({ name }) => ({ name, errors: [] })));
    return !this.marks.length;
  }
}
