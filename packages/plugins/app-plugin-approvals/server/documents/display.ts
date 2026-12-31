/** Display defaults and hints from the form fields in `model.json` (D21). */
import {
  modelDisplayEntry,
  modelFieldAt,
} from '../../shared/definition/model.js';
import {
  fieldDisplay,
  type FieldDisplay,
  type FieldFacts,
} from '../../shared/field-display.js';
import type { FlowModel } from '../compiler/index.js';

export function modelDisplay(
  model: FlowModel | undefined,
  locale: string | undefined,
): (field: FieldFacts) => FieldDisplay {
  const text = (key: string): string | undefined => {
    if (!model) return undefined;
    const preferred = locale ? model.locales.get(locale)?.[key] : undefined;
    if (typeof preferred === 'string') return preferred;
    for (const messages of model.locales.values())
      if (typeof messages[key] === 'string') return messages[key];
    return undefined;
  };
  return (field) =>
    fieldDisplay(
      field,
      modelDisplayEntry(modelFieldAt(model?.documentModel, field.name)),
      text,
    );
}
