import type { AccountEmailResource } from './en-US.js';

const viVN: AccountEmailResource = {
  passwordResetEmail: {
    subject: '{{app}} — Đặt lại mật khẩu',
    intro: 'Đặt lại mật khẩu {{app}} của bạn qua liên kết này:',
    action: 'Đặt lại mật khẩu',
    ignore: 'Nếu bạn không yêu cầu việc này, hãy bỏ qua email này.',
  },
  emailVerificationEmail: {
    subject: '{{app}} — Xác minh email',
    intro: 'Xác minh địa chỉ email {{app}} của bạn qua liên kết này:',
    action: 'Xác minh email',
    ignore: 'Nếu bạn không đăng ký, hãy bỏ qua email này.',
  },
};

export default viVN;
