import auditLabels from '../../locales/fr-FR.js';
import type { LocaleResource } from '@nocobase/i18n';

import enUS from './en-US.js';
import { untranslated } from './untranslated.js';

// Apart from where the key rules come from and how they are saved, the API keys pages are not translated into this
// language yet and show in English.
const resource: LocaleResource<typeof enUS> = {
  ...untranslated(enUS, 'fr-FR', {
    rules: {
      restored: 'Règle restaurée',
      allowed: 'autorisé',
      notAllowed: 'non autorisé',
      sourceLabel: 'Source :',
      source: {
        default: 'Par défaut',
        config: 'config.yml',
        environment: 'Variable d’environnement',
        store: 'Enregistré ici',
        code: 'Code de l’application',
      },
      reason: {
        environment: 'Modifiez {{name}} pour changer cette règle.',
        locked: 'Verrouillée par le déploiement (config.locked).',
        notWritable:
          'Définie par le déploiement ; modifiez-la dans config.yml.',
      },
      restoreConfig: 'Restaurer la valeur de config.yml ({{value}})',
      restoreDefault: 'Restaurer la valeur par défaut ({{value}})',
      storeDisabled:
        'Cette application n’enregistre pas de paramètres pendant son exécution (config.store.type: none). Modifiez les règles dans config.yml ou les variables d’environnement API_KEYS_*, puis redémarrez.',
      shadowed:
        'Enregistré, mais une variable d’environnement garde la valeur en vigueur : {{names}}.',
      errors: {
        conflict:
          'Quelqu’un d’autre a modifié les paramètres en premier. Les règles les plus récentes sont chargées ; vérifiez-les et enregistrez à nouveau.',
        conflictPending:
          'Quelqu’un d’autre a modifié les paramètres en premier et ce serveur n’a pas encore chargé sa modification. Vos changements sont conservés ; enregistrez à nouveau dans un instant.',
        readOnly:
          'Cette application ne peut pas enregistrer les règles pendant son exécution.',
        locked: 'Le déploiement verrouille une règle que vous avez modifiée.',
        invalid:
          'Une règle est hors limites. Vérifiez les valeurs et enregistrez à nouveau.',
        forbidden: 'Vous ne pouvez pas modifier les règles.',
        failed: 'Impossible d’enregistrer les règles.',
      },
      leave: {
        title: 'Abandonner les modifications non enregistrées ?',
        description:
          'Vos modifications des règles de clés n’ont pas été enregistrées.',
        keep: 'Continuer la modification',
        discard: 'Abandonner les modifications',
      },
    },
  }),
  ...auditLabels,
};

export default resource;
