/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import type { FlowModel } from '@nocobase/flow-engine';
import type { PublicField, UploadResult } from '../../common/types';
import { ApiError } from '../api';

export type Upload = (field: string, file: File) => Promise<UploadResult>;
type Uploaded = { id: string; filename: string; title: string; extname: string; size: number; mimetype: string };
type FileData = { file: File; onSuccess: (response: Uploaded) => void; onError: (error: Error) => void };

const listOf = (value: unknown): Uploaded[] => (Array.isArray(value) ? value : value ? [value] : []);

/**
 * Lets the upload component of NocoBase send its files through this plugin. A flow of an instance replaces the one of
 * the class with the same key, so the regular upload, which needs access to the file collection, is never used.
 */
export class Uploads {
  private pending = 0;

  constructor(
    private readonly upload: Upload,
    private readonly report: (error: unknown, name: string, field: PublicField) => void,
  ) {}

  get isBusy() {
    return this.pending > 0;
  }

  attach(model: FlowModel, field: PublicField) {
    let running = 0;
    let done: Uploaded[] = [];
    let hasFailed = false;
    const max = field.file?.maxCount ?? 1;

    const send = async ({ file, onSuccess, onError }: FileData) => {
      const isFull = listOf(model.props.value).length + done.length + running >= max;
      running += 1;
      this.pending += 1;
      try {
        if (isFull) {
          throw new ApiError('TOO_MANY_FILES');
        }
        const { id, name, size } = await this.upload(field.name, file);
        const dot = name.lastIndexOf('.');
        const uploaded = {
          id,
          filename: name,
          title: dot > 0 ? name.slice(0, dot) : name,
          extname: dot > 0 ? name.slice(dot) : '',
          size,
          mimetype: file.type,
        };
        done.push(uploaded);
        onSuccess(uploaded);
      } catch (error) {
        hasFailed = true;
        this.report(error, file.name, field);
        onError(error as Error);
      } finally {
        running -= 1;
        this.pending -= 1;
        if (!running) {
          if (hasFailed) {
            // The component reports nothing while one of its files has failed, not even the files that were uploaded.
            const files = [...listOf(model.props.value), ...done];
            const empty = model.props.value === null ? undefined : null;
            model.props.onChange?.(max > 1 ? files : files[0] ?? empty);
          }
          done = [];
          hasFailed = false;
        }
      }
    };

    model.registerFlow({
      key: 'customRequestSettings',
      on: 'customRequest',
      steps: { upload: { handler: (ctx) => send(ctx.inputArgs.fileData) } },
    });
  }
}
