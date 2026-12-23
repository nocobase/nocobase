import type { LocaleResource } from '@nocobase/i18n';

import type admin from './admin.en-US.js';

const flowView: LocaleResource<(typeof admin)['flowView']> = {
  diagram: {
    label: 'Ablaufdiagramm',
    zoom: 'Zoom',
    zoomIn: 'Vergrößern',
    zoomOut: 'Verkleinern',
    zoomReset: 'Zoom zurücksetzen',
    fit: 'Einpassen',
    applicant: 'Antragsteller',
    initiators: 'Wer starten kann:',
    ccTo: 'Gesendet an',
    approvers: 'Genehmigende',
    handlers: 'Bearbeitende',
    end: 'Ende',
    emptyBranch: 'In diesem Zweig ist nichts zu tun',
    priority: 'Priorität {{n}}',
    fallback: 'Standardzweig',
    fallbackSummary: 'Keine andere Bedingung trifft zu',
  },
  nodeTypes: {
    start: 'Start',
    approve: 'Genehmigen',
    handle: 'Bearbeiten',
    branch: 'Bedingung',
    cc: 'Kopie',
  },
  people: {
    allUsers: 'Alle Benutzer',
    missing: 'Noch niemand',
    roleEmpty: 'Die Rolle hat keine Mitglieder',
    rolesCount_one: '{{count}} Rolle',
    rolesCount_other: '{{count}} Rollen',
    usersCount_one: '{{count}} Benutzer',
    usersCount_other: '{{count}} Benutzer',
    role: 'Rolle „{{role}}“',
    specific: 'Ausgewählt: {{names}}',
    applicant: 'Antragsteller',
    subject: 'der antragstellenden Person',
    andMore_one: '{{names}} und {{count}} weitere',
    andMore_other: '{{names}} und {{count}} weitere',
    separator: ', ',
  },
  modes: {
    any: 'Eine Person',
    all: 'Alle',
    seq: 'Einstimmig, der Reihe nach',
  },
  tags: {
    draft: 'Entwürfe erlaubt',
    return: 'Zurückgeben möglich',
  },
  details: {
    branches: 'Zweige',
    condition: 'Bedingung',
    steps_one: '{{count}} Schritt',
    steps_other: '{{count}} Schritte',
    noSteps: 'Keine Schritte',
  },
  fields: {
    empty: 'Diese Version hat keine Formularfelder.',
  },
  notifications: {
    title: 'Benachrichtigungen',
    description:
      'Wer worüber informiert wird und über welche Kanäle, sofern die Anwendung sie eingerichtet hat.',
    event: 'Ereignis',
    recipients: 'Empfänger',
    channels: 'Kanäle',
    customized:
      'Diese Version legt in notifications.json oder an ihren Schritten eigene Kanäle fest. Sie wirken mit Approvals Pro; bis dahin werden die folgenden Kanäle verwendet.',
    events: {
      todo: 'Eine Aufgabe wartet',
      cc: 'Ein Antrag wird in Kopie gesendet',
      approved: 'Genehmigt',
      rejected: 'Abgelehnt',
      returned: 'Zurückgegeben',
    },
    eventRecipients: {
      todo: 'Die Bearbeiter des Schritts',
      cc: 'Die Personen in Kopie',
      approved: 'Der Antragsteller',
      rejected: 'Der Antragsteller',
      returned: 'Der Antragsteller',
    },
    channelNames: {
      'in-app': 'In-App-Nachricht',
      email: 'E-Mail',
      'web-push': 'Web-Push',
    },
  },
};

export default flowView;
