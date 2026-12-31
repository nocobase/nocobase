import auditLabels from '../../locales/en-US.js';
const messages = {
  resourceTitle: 'Default access',
};

const enUS: typeof messages & typeof auditLabels = {
  ...auditLabels,
  ...messages,
};

export default enUS;
