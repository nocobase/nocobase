import auditLabels from '../../locales/en-US.js';
const messages = {
  resourceTitle: 'Restriction rules',
};

const enUS: typeof messages & typeof auditLabels = {
  ...auditLabels,
  ...messages,
};

export default enUS;
