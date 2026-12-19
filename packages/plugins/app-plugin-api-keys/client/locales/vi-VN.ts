import auditLabels from '../../locales/vi-VN.js';
import type { LocaleResource } from '@nocobase/i18n';

import enUS from './en-US.js';
import { untranslated } from './untranslated.js';

// Apart from where the key rules come from and how they are saved, the API keys pages are not translated into this
// language yet and show in English.
const resource: LocaleResource<typeof enUS> = {
  ...untranslated(enUS, 'vi-VN', {
    rules: {
      restored: 'Đã khôi phục quy tắc',
      allowed: 'cho phép',
      notAllowed: 'không cho phép',
      sourceLabel: 'Nguồn:',
      source: {
        default: 'Mặc định',
        config: 'config.yml',
        environment: 'Biến môi trường',
        store: 'Đã lưu tại đây',
        code: 'Mã ứng dụng',
      },
      reason: {
        environment: 'Thay đổi {{name}} để đổi quy tắc này.',
        locked: 'Bị khóa bởi bản triển khai (config.locked).',
        notWritable: 'Do bản triển khai thiết lập; hãy đổi trong config.yml.',
      },
      restoreConfig: 'Khôi phục giá trị trong config.yml ({{value}})',
      restoreDefault: 'Khôi phục giá trị mặc định ({{value}})',
      storeDisabled:
        'Ứng dụng này không lưu cài đặt khi đang chạy (config.store.type: none). Hãy đổi quy tắc trong config.yml hoặc các biến môi trường API_KEYS_*, rồi khởi động lại.',
      shadowed:
        'Đã lưu, nhưng một biến môi trường vẫn quyết định giá trị đang dùng: {{names}}.',
      errors: {
        conflict:
          'Người khác đã thay đổi cài đặt trước. Quy tắc mới nhất đã được tải; hãy kiểm tra và lưu lại.',
        conflictPending:
          'Người khác đã thay đổi cài đặt trước và máy chủ này chưa tải thay đổi đó. Thay đổi của bạn vẫn được giữ; hãy lưu lại sau giây lát.',
        readOnly: 'Ứng dụng này không thể lưu quy tắc khi đang chạy.',
        locked: 'Bản triển khai khóa một quy tắc bạn đã thay đổi.',
        invalid:
          'Có quy tắc nằm ngoài phạm vi. Hãy kiểm tra giá trị và lưu lại.',
        forbidden: 'Bạn không được phép thay đổi quy tắc.',
        failed: 'Không thể lưu quy tắc.',
      },
      leave: {
        title: 'Bỏ các thay đổi chưa lưu?',
        description: 'Các thay đổi của bạn đối với quy tắc khóa chưa được lưu.',
        keep: 'Tiếp tục chỉnh sửa',
        discard: 'Bỏ thay đổi',
      },
    },
  }),
  ...auditLabels,
};

export default resource;
