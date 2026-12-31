import {
  defineClientPlugin,
  type AppClientPluginFactory,
} from '@nocobase/app-client/plugins';

const verification: AppClientPluginFactory = defineClientPlugin({
  packageName: '@nocobase/app-plugin-verification',
});
export default verification;

export {
  changePhonePurpose,
  type CodeTiming,
  type IssueStepUpTokenInput,
  type PhoneView,
  type SendVerificationCodeInput,
  type StepUpCredential,
} from '../shared/contracts.js';
export {
  bindPhone,
  getMyVerifiedPhone,
  getVerificationRateLimit,
  issueStepUpToken,
  sendVerificationCode,
  type BindVerifiedPhoneInput,
  type VerificationRateLimit,
} from './api.js';
export {
  useBindPhone,
  useIssueStepUpToken,
  useMyVerifiedPhone,
  useSendVerificationCode,
  type VerificationAction,
} from './hooks.js';
