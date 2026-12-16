import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

import pagesDeDE from '../../shared/locales/pages.de-DE.js';

const deDE: LocaleResource<typeof enUS> = {
  ...pagesDeDE,
  content: {
    memberSyncPending:
      'Der Inhalt ist noch nicht vollständig heruntergeladen. Er ist nach der nächsten Synchronisierung des Mitglieds lesbar.',
    tooLarge:
      'Der Text überschreitet die Anzeigebeschränkung von 16 MiB. Öffnen Sie es in Ihrem ursprünglichen Postfach. Anhänge können weiterhin heruntergeladen werden.',
    deferred:
      'Nur Nachrichtendetails werden synchronisiert. Laden Sie den Text bei Bedarf herunter.',
    failed:
      'Nachrichteninhalt konnte nicht synchronisiert werden. Andere Nachrichten werden weiterhin synchronisiert.',
    size: 'Nachrichtengröße: {{size}} MiB',
    retry: 'Nachrichtentext laden',
    loading: 'Wird geladen…',
    retryFailed:
      'Inhalt konnte nicht geladen werden. Sie können es erneut versuchen.',
  },
  pagination: {
    label: 'Paginierung',
    page: 'Seite {{page}} · {{pageSize}} pro Seite',
    total: '{{count}}-Datensätze',
    pageSize: 'Zeilen pro Seite',
    perPage: '{{count}} pro Seite',
    selectPage: 'Seite {{page}}',
    jumpTo: 'Gehe zur Seite',
    go: 'Geh',
    pageOf: 'Seite {{page}} von {{pageCount}}',
    firstPage: 'Erste Seite',
    lastPage: 'Letzte Seite',
  },
  logs: {
    pagination: 'Protokoll-Paginierung',
    page: 'Seite {{page}} · {{pageSize}} pro Seite',
  },
  nav: {
    myAccounts: 'Meine Postfächer',
    mail: 'Postfächer',
    unread: '{{count}} ungelesene Nachrichten',
    syncLogs: 'Protokolle synchronisieren',
    sendLogs: 'Protokolle senden',
    devAccounts: 'Meine Postfächer',
    devBulkSend: 'Massenversand',
  },
  actions: {
    refresh: 'Aktualisieren',
  },
  workspace: {
    pagination: 'Nachrichtenseiten',
    pageNumber: 'Seite {{page}}',
    pageRange: '{{start}}-{{end}} von {{total}}',
    noResults: '0 Ergebnisse',
    accountOfMessage: 'Konto',
    clearSearch: 'Suche löschen',
    filter: 'Filter',
    loadingConversation: 'Unterhaltung wird geladen…',
    noMatchingAccounts: 'Keine passenden Konten',
    participantHint:
      'Zeigt E-Mails, die diese Person gesendet oder empfangen hat.',
    participantDomainHint:
      'Geben Sie eine vollständige Adresse ein oder @domain für alle Personen dieser Domain.',
    removeParticipantFilter: 'Teilnehmerfilter {{value}} entfernen',
    selectMessageHint:
      'Wählen Sie eine Unterhaltung aus der Liste oder grenzen Sie sie mit „Filter“ ein.',
    batch: {
      actions: 'Aktionen für ausgewählte Nachrichten',
      addLabel: 'Label hinzufügen',
      clear: 'Auswahl aufheben',
      deleteConfirm: '{{count}} ausgewählte Unterhaltungen löschen?',
      deleteDescription:
        'Nachrichten werden in den Papierkorb verschoben; Nachrichten im Papierkorb werden endgültig gelöscht.',
      result: 'Erfolgreich: {{succeeded}}. Fehlgeschlagen: {{failed}}.',
      select: '{{subject}} auswählen',
      selectAll: 'Alle auf dieser Seite auswählen',
      selected: '{{count}} ausgewählt',
    },
    imapSourceRequired:
      'Öffnen Sie den Quellordner, bevor Sie diese Nachricht verschieben oder löschen.',
    imapTrashMissing:
      'Dieses Konto hat keinen Papierkorb. Verwenden Sie Ihren E-Mail-Client.',
    deleteUnsupported:
      'Dieses Konto unterstützt das Löschen nicht. Verwenden Sie Ihren E-Mail-Client.',
    imapScheduled:
      'Brechen Sie den geplanten Versand ab, bevor Sie diesen Entwurf löschen.',
    invalidRecipient:
      'Korrigieren Sie die E-Mail-Adresse oder den Anzeigenamen: {{value}}. Verwenden Sie höchstens 100 Empfänger pro Feld.',
    senderLabel: 'Von',
    attachmentNumber: 'Anhang {{number}}',
    pendingDelivery:
      'Diese Sendeanfragen konnten nicht bestätigt werden. Ihr Inhalt bleibt hier erhalten.',
    reconcileDelivery: 'Setzen Sie die ursprüngliche Sendeanforderung fort',
    pendingDeliveryOffline:
      'Der E-Mail-Dienst kann nicht erreicht werden. Die ursprüngliche Anfrage ist noch erhalten.',
    sentContent: 'Nachrichteninhalt',
    deleteImage: 'Bild löschen',
    scheduledSaved: 'Geplant. Unter „Entwürfe“ anzeigen oder abbrechen.',
    scheduledCancelFailed:
      'Der Versand hat begonnen oder der Status hat sich geändert. Aktualisieren Sie, um den Sendestatus zu überprüfen.',
    scheduledPending: 'Geplant',
    scheduledPendingCompact: 'Geplant',
    cancelScheduled: 'Geplanten Versand abbrechen',
    cancelScheduledEdit: 'Zeitplan abbrechen und bearbeiten',
    reviewDeliveryBeforeSending:
      'Überprüfen Sie die Zustellungsergebnisse und entfernen Sie bereits akzeptierte Empfänger, bevor Sie erneut senden.',
    deliveryReviewed:
      'Ich habe die Lieferung überprüft und die Empfänger korrigiert',
    resizeImage: 'Bildgröße ändern',
    quotedContent: 'Zitierter Inhalt',
    removeQuote: 'Zitierte Inhalte entfernen',
    restoreQuote: 'Zitierten Inhalt wiederherstellen',
    quotedMessage: 'Zitierte Nachricht',
    uploadImage: 'Bild hochladen',
    invalidImageType: 'Wählen Sie ein PNG-, JPEG-, GIF- oder WebP-Bild.',
    inlineImagesFailed:
      'Einige Bilder konnten nicht angehängt werden und bleiben in die Nachricht eingebettet, wo manche Mail-Apps sie nicht anzeigen.',
    previousPage: 'Vorherige Seite',
    nextPage: 'Nächste Seite',
    submissionUnknown:
      'Das Sendeergebnis konnte nicht bestätigt werden. Überprüfen Sie Ihr Postfach beim Anbieter, bevor Sie erneut senden.',
    submissionPartial:
      'Der Anbieter hat diese Empfänger abgelehnt: {{recipients}}. Sendeanfragen für die anderen Empfänger wurden angenommen. Nur an die abgelehnten Adressen erneut senden.',
    submissionFailed:
      'Eine oder mehrere Nachrichten konnten nicht gesendet werden. Überprüfen Sie das Zustellungsergebnis, bevor Sie es erneut versuchen.',
    keepEditing: 'Bearbeiten Sie weiter',
    closeDraftTitle: 'Diese Nachricht schließen?',
    discardChanges: 'Nicht gespeicherte Änderungen verwerfen',
    dismiss: 'Abweisen',
    accepted: 'Nachricht steht zur Zustellung in der Warteschlange.',
    loadedCount: '{{count}} geladen',
    mailboxNavigation: 'Postfächer und Ordner',
    backToMessages: 'Zurück zur Nachrichtenliste',
    closeNavigation: 'Postfachnavigation schließen',
    retry: 'Versuchen Sie es erneut',
    noAccountsTitle: 'Verbinden Sie Ihr erstes Postfach',
    connectAccount: 'E-Mail-Konto verbinden',
    title: 'Postfächer',
    allAccounts: 'Alle Konten',
    allMail: 'Alle Post',
    search: 'E-Mails durchsuchen',
    participant: 'Teilnehmer',
    participantPlaceholder: 'Sender, recipient or @domain',
    participantInvalid:
      'Geben Sie eine gültige vollständige E-Mail-Adresse oder @domain ein.',
    unreadOnly: 'Ungelesen',
    starredOnly: 'Mit einem Stern versehen',
    folders: 'Ordner',
    accounts: 'Konten',
    defaultFolders: {
      inbox: 'Posteingang',
      sent: 'Gesendet',
      drafts: 'Entwürfe',
      trash: 'Müll',
      junk: 'Spam',
      archive: 'Archivieren',
    },
    systemFolders: {
      allMail: 'Alle E-Mails',
      chat: 'Chats',
      important: 'Wichtig',
      starred: 'Mit einem Stern versehen',
      unread: 'Ungelesen',
      personal: 'Persönlich',
      social: 'Sozial',
      promotions: 'Werbeaktionen',
      updates: 'Aktualisierungen',
      forums: 'Foren',
    },
    noAccounts:
      'Verbinden Sie unter „Meine Postfächer“ ein Postfach, um synchronisierte Nachrichten anzuzeigen.',
    empty: 'Keine Nachrichten stimmen mit dieser Postfachansicht überein.',
    selectMessage: 'Wählen Sie eine Nachricht aus, um sie zu lesen.',
    conversation: '{{count}}-Nachrichten in dieser Konversation',
    subjectCount: '{{count}}-Nachrichten in dieser Konversation',
    attachmentCount: '{{count}} Anhänge',
    unknownSender: 'Unbekannter Absender',
    noSubject: '(kein Thema)',
    loadEarlier: 'Frühere Nachrichten laden',
    loading: 'E-Mail wird geladen…',
    syncAll: 'Alle Postfächer synchronisieren',
    incrementalRefresh: 'Postfach synchronisieren',
    syncing: 'Synchronisierung...',
    archive: 'Archivieren',
    delete: 'Löschen',
    permanentlyDelete: 'Endgültig löschen',
    permanentlyDeleteConfirm:
      'Diese Nachricht dauerhaft löschen? Diese Aktion kann nicht rückgängig gemacht werden.',
    download: 'Herunterladen',
    downloadOriginal: 'Original herunterladen',
    downloadOriginalFailed:
      'Die Originalnachricht konnte nicht heruntergeladen werden.',
    downloadFailed: 'Der Anhang konnte nicht heruntergeladen werden.',
    markRead: 'Mark las',
    markUnread: 'Als ungelesen markieren',
    star: 'Stern',
    unstar: 'Stern entfernen',
    collapseMessage: 'Nachricht ausblenden',
    expandMessage: 'Nachricht erweitern',
    compose: 'Verfassen',
    composerTitle: 'Neue Nachricht',
    replyLatest: 'Auf die letzte Nachricht antworten',
    forwardLatest: 'Letzte Nachricht weiterleiten',
    composer: {
      new: 'Neue Nachricht',
      reply: 'Antworten',
      forward: 'Weiterleiten',
      edit: 'Entwurf bearbeiten',
    },
    closeComposer: 'E-Mail-Editor schließen',
    to: 'Zu',
    cc: 'Cc',
    bcc: 'v.Chr',
    showCc: 'Cc',
    showBcc: 'v.Chr',
    from: 'Absenderadresse',
    noSenders: 'Keine Absenderadressen verfügbar',
    collapseRecipients: 'Empfänger reduzieren',
    expandRecipients: 'Empfänger erweitern',
    subject: 'Betreff',
    messageBody: 'Eine Nachricht schreiben…',
    messageBodyLabel: 'Nachrichtentext',
    forwardedMessage: 'Weitergeleitete Nachricht',
    editor: {
      toolbar: 'Formatierung',
      bold: 'Fett',
      italic: 'Kursiv',
      underline: 'Unterstreichen',
      bulletList: 'Aufzählungsliste',
      numberedList: 'Nummerierte Liste',
      undo: 'Rückgängig machen',
      redo: 'Wiederholen',
      clearFormatting: 'Formatierung löschen',
      fontSize: 'Schriftgröße',
      heading: 'Überschriftenebene',
      link: 'Link einfügen',
      image: 'Bild einfügen',
      normal: 'Normal',
      heading1: 'Überschrift 1',
      heading2: 'Überschrift 2',
      heading3: 'Überschrift 3',
      heading4: 'Überschrift 4',
      heading5: 'Überschrift 5',
      heading6: 'Überschrift 6',
      fontSizeSmall: 'Klein',
      fontSizeNormal: 'Normal',
      fontSizeLarge: 'Groß',
      linkAddress: 'Linkadresse',
      imageAddress: 'Bildadresse',
      insert: 'Einfügen',
      removeLink: 'Link entfernen',
      invalidAddress: 'Geben Sie eine Adresse ein, die mit https:// beginnt.',
    },
    scheduledAt: 'Später senden (optional)',
    scheduleSendToggle: 'Senden planen',
    scheduledAtRequired: 'Wählen Sie eine Sendezeit.',
    cancel: 'Abbrechen',
    send: 'Senden',
    sending: 'Senden…',
    scheduleSend: 'Senden planen',
    saveDraft: 'Entwurf speichern',
    draftSaving: 'Speichern…',
    draftSaved: 'Entwurf gespeichert',
    draftPending: 'Nicht gespeicherte Änderungen',
    draftSaveFailed: 'Entwurf nicht gespeichert',
    draftConflict: {
      title: 'Der Remote-Entwurf hat sich während der Bearbeitung geändert.',
      remoteSummary: 'Remote-Version: {{subject}}',
      viewRemote: 'Remote-Version anzeigen',
      attachments: '{{count}} Remote-Anhänge',
      useRemote: 'Lokale Änderungen verwerfen und Remote verwenden',
    },
    unsavedChangesConfirm:
      'Diese Nachricht enthält Änderungen, die nicht gespeichert wurden. Trotzdem schließen?',
    recoveryAvailable:
      'Eine unvollendete Nachricht kann wiederhergestellt werden.',
    restoreDraft: 'Wiederherstellen',
    discardRecovery: 'Verwerfen',
    recipientRequired: 'Fügen Sie mindestens einen Empfänger hinzu.',
    emptySubjectConfirm: 'Diese Nachricht ohne Betreff senden?',
    messageRequired: 'Fügen Sie einen Nachrichtentext hinzu.',
    reply: 'Antworten',
    forward: 'Weiterleiten',
    editDraft: 'Entwurf bearbeiten',
    applyTemplate: 'Vorlage anwenden',
    uploadingAttachment: 'Hochladen…',
    addAttachment: 'Anhang hinzufügen',
    removeAttachment: '{{fileName}} entfernen',
    labels: 'Etiketten',
    note: 'Notiz',
    notePlaceholder: 'Eine private Notiz hinzufügen…',
    more: 'Weitere Aktionen',
    saveNote: 'Notiz speichern',
    todo: 'Zu tun',
    markTodo: 'Markieren Sie, was zu tun ist',
    cancelTodo: 'To-Do-Markierung entfernen',
    completeTodo: 'Als abgeschlossen markieren',
    editNote: 'Notiz bearbeiten',
    addLabel: 'Beschriftung hinzufügen',
    signature: 'Unterschrift',
    template: 'Vorlage',
    defaultSignature: 'Standardsignatur',
    noSignature: 'Keine Unterschrift',
    templateReplaceConfirm:
      'Dies ersetzt den vorhandenen Betreff und Nachrichtentext. Weitermachen?',
  },
  templates: {
    list: 'Vorlagen',
    loading: 'Vorlagen werden geladen…',
    empty: 'Noch keine Vorlagen.',
    emptyHint: 'Erstellen Sie eine, um sie im Composer wiederzuverwenden.',
    formEyebrow: 'Vorlageneinrichtung',
    new: 'Neue Vorlage',
    edit: 'Vorlage bearbeiten',
    name: 'Vorlagenname',
    delete: 'Vorlage löschen',
    deleteTitle: 'Vorlage löschen?',
    deleteDescription:
      'Dadurch wird die Vorlage dauerhaft gelöscht. Diese Aktion kann nicht rückgängig gemacht werden.',
    deleting: 'Löschen…',
    close: 'Schließen',
    deleteAction: '{{name}} löschen',
    add: 'Vorlage hinzufügen',
    save: 'Vorlage speichern',
    cancel: 'Abbrechen',
    saving: 'Speichern…',
    variablesHelp:
      'Um Angaben des Datensatzes einzusetzen, aus dem Sie schreiben, etwa den Kundennamen, geben Sie sein Feld in doppelten geschweiften Klammern ein: {{record.customer.name}}. Eine Angabe, die der Datensatz nicht hat, bleibt wie eingegeben.',
  },
  labels: {
    list: 'Etiketten',
    loading: 'Etiketten werden geladen…',
    empty: 'Noch keine Etiketten.',
    emptyHint: 'Erstellen Sie eines, um Nachrichten visuell zu organisieren.',
    formEyebrow: 'Label-Setup',
    new: 'Neues Etikett',
    edit: 'Beschriftung bearbeiten',
    name: 'Labelname',
    namePlaceholder: 'z.B. Kunden',
    color: 'Farbe',
    colorOption: 'Wählen Sie {{color}}',
    preview: 'Vorschau',
    previewName: 'Labelname',
    add: 'Beschriftung hinzufügen',
    save: 'Etikett speichern',
    cancel: 'Abbrechen',
    adding: 'Label wird hinzugefügt…',
    saving: 'Speichern…',
    deleting: 'Löschen…',
    delete: 'Label löschen',
    editAction: '{{name}} bearbeiten',
    deleteAction: '{{name}} löschen',
    deleteTitle: 'Label löschen?',
    deleteDescription:
      'Dadurch wird das Label gelöscht und aus allen Nachrichten entfernt. Die Nachrichten werden nicht gelöscht.',
    close: 'Schließen',
    colors: {
      slate: 'Schiefer',
      red: 'Rot',
      orange: 'Orange',
      amber: 'Bernstein',
      green: 'Grün',
      sky: 'Himmel',
      blue: 'Blau',
      violet: 'Violett',
      pink: 'Rosa',
    },
  },
  personal: {
    discardTitle: 'Nicht gespeicherte Änderungen verwerfen?',
    discardDescription:
      'Ihre Änderungen wurden nicht gespeichert. Wenn Sie fortfahren, gehen sie verloren.',
    keepEditing: 'Weiter bearbeiten',
    discard: 'Änderungen verwerfen',
    clearSearch: 'Suche löschen',
    searchSignatures: 'Signaturen suchen',
    searchTemplates: 'Vorlagen suchen',
    searchLabels: 'Labels suchen',
    signatureSaved: 'Signatur gespeichert',
    templateSaved: 'Vorlage gespeichert',
    labelSaved: 'Label gespeichert',
    defaultSignature: 'Als Standardsignatur verwenden',
    defaultSignatureHint:
      'Wird neuen Nachrichten aus diesem Konto hinzugefügt. Jedes Konto hat eine Standardsignatur.',
    imageTooLarge: 'Wählen Sie ein Bild mit höchstens 512 KB.',
    imageUnsupported: 'Wählen Sie ein PNG-, JPEG-, GIF- oder WebP-Bild.',
    goToMail: 'Zu Postfächer',
    goToMailSettings: 'Zu den Postfacheinstellungen',
    goToAccounts: 'Zu Konten',
    signaturesNeedAccount:
      'Eine Signatur gehört zu einem Mailkonto. Verbinden Sie zuerst ein Konto.',
    moreActions: 'Weitere Aktionen',
    showPassword: 'Passwort anzeigen',
    hidePassword: 'Passwort verbergen',
  },
  settings: {
    eyebrow: 'Kommunikation',
    loading: 'E-Mail-Konfiguration wird geladen…',
    authorizationSuccess:
      'Konto verbunden. Wählen Sie die zu synchronisierenden Ordner, um den Import zu starten. Die erste Synchronisierung kann einige Zeit dauern; den Fortschritt sehen Sie in den Synchronisierungsprotokollen.',
    authorizationFailure:
      'Das E-Mail-Konto konnte nicht verbunden werden. Versuchen Sie es erneut.',
    initialSync: {
      title: 'Erstes Synchronisierungsdatum',
      description:
        'Wählen Sie das anfängliche Startdatum der Synchronisierung für neue Konten. Das Speicherdatum jedes Kontos wird in der Kontoliste angezeigt.',
      receivedAfter: 'Nachher empfangene Nachrichten importieren',
      pickDate: 'Wählen Sie ein Datum',
    },
    syncFolders: {
      title: 'Synchronisierungsumfang bestätigen',
      descriptionFirst:
        'Das Konto ist verbunden. Bestätigen Sie den Umfang, um die erste Synchronisierung zu starten.',
      description:
        'Bestätigen Sie die zu synchronisierenden Ordner. Automatische Synchronisierungen verwenden denselben Umfang.',
      scope: 'Synchronisierungsumfang',
      allFolders: 'Gesamtes Postfach',
      allFoldersHint: 'Synchronisiert alle Ordner, auch später erstellte.',
      someFolders: 'Ausgewählte Ordner',
      someFoldersHint:
        'Synchronisiert nur die markierten Ordner; neue Ordner fügen Sie selbst hinzu.',
      loading: 'Ordner werden geladen…',
      listingFailed:
        'Die Ordnerliste konnte nicht vom Mailserver gelesen werden.',
      retry: 'Erneut versuchen',
      waiting: 'Ordnerliste wird vom Mailserver abgerufen…',
      selectedCount: '{{count}} von {{total}} Ordnern ausgewählt',
      selectAll: 'Alle auswählen',
      clearAll: 'Auswahl aufheben',
      emptySelection: 'Wählen Sie mindestens einen Ordner aus.',
      sentHint:
        '„Gesendet“ ist nicht ausgewählt, daher fehlen Ihre eigenen Antworten möglicherweise in Unterhaltungen. Das Senden funktioniert weiterhin.',
      removeTitle: 'Lokale Nachrichten außerhalb des Umfangs löschen?',
      removeDescription:
        'Diese Änderung löscht {{count}} lokale Nachrichten und ihre lokalen Daten. Nachrichten auf dem Mailserver werden nicht gelöscht, und Nachrichten in einem ausgewählten Ordner bleiben erhalten.',
      back: 'Zurück',
      confirm: 'Lokale Nachrichten löschen und synchronisieren',
      saving: 'Wird gespeichert…',
      cancel: 'Abbrechen',
      submit: 'Bestätigen und synchronisieren',
      outcomeInitial: 'Synchronisiert Nachrichten ab {{date}}.',
      outcomeIncremental:
        'Synchronisiert neue und geänderte Nachrichten seit der letzten Synchronisierung.',
      outcomeRescan:
        'Synchronisiert erneut mit dem neuen Umfang; vorhandene Nachrichten werden nicht doppelt hinzugefügt.',
      pending: 'Ordner wählen, um die Synchronisierung zu starten',
    },
    providers: {
      title: 'Postfach verbinden',
      description:
        'Wählen Sie einen Kontotyp und autorisieren Sie ihn oder geben Sie die Zugangsdaten des Postfachs ein. Wählen Sie nach dem Verbinden die zu synchronisierenden Ordner; Nachrichten werden ab dem Startdatum der ersten Synchronisierung importiert. Die erste Synchronisierung kann je nach Nachrichtenanzahl und Netzwerk einige Zeit dauern. Den Fortschritt sehen Sie in den Synchronisierungsprotokollen.',
      accountType: 'E-Mail-Kontotyp',
      chooseAccountType: 'Wählen Sie einen Kontotyp aus',
      emptyTitle: 'Keine E-Mail-Anbieter konfiguriert',
      emptyDescription:
        'Bitten Sie einen Administrator, einen Gmail-, Microsoft- oder IMAP/SMTP-Anbieter zu konfigurieren.',
      connect: 'Konto verbinden',
      connecting: 'Verbinden…',
      connected: '{{count}} verbunden',
      configurationRequired:
        'Bitten Sie zunächst einen Administrator, diesen E-Mail-Anbieter zu konfigurieren',
      emailAddress: 'E-Mail-Adresse',
      username: 'Benutzername (optional)',
      usernameDescription:
        'Normalerweise Ihre E-Mail-Adresse. Lassen Sie das Feld leer, um die von Ihnen eingegebene E-Mail-Adresse zu verwenden.',
      password: 'Passwort',
      displayName: 'Absendername (optional)',
    },
    accounts: {
      emptyTitle: 'Keine Konten verbunden',
      sync: 'Synchron',
      syncProgress: '{{messages}}-Nachrichten in {{pages}}-Batches',
      deactivate: 'Deaktivieren',
      deactivateTitle: 'Mailkonto deaktivieren?',
      deactivateDescription:
        'Dieses Konto synchronisiert und sendet keine E-Mails mehr und wird unter „Postfächer“ ausgeblendet. Synchronisierte E-Mails bleiben unter „Team-Postfächer“ verfügbar. Sie können das Konto später wieder aktivieren.',
      deactivateCancel: 'Abbrechen',
      deactivateConfirm: 'Konto deaktivieren',
      deactivating: 'Deaktivieren…',
      activate: 'Aktivieren',
      remove: 'Konto entfernen',
      removalFailed: 'Entfernung fehlgeschlagen; automatisch erneut versuchen',
      removing: 'Entfernen…',
      removeTitle: 'E-Mail-Konto entfernen?',
      removeDescription:
        'Dadurch werden synchronisierte E-Mails, Ordner, Signaturen, Synchronisierungsdatensätze und Autorisierungsdaten gelöscht, die in dieser App gespeichert sind. Es werden keine E-Mails von Ihrem Provider gelöscht.',
      removeLocalDataNotice:
        'Nur die lokalen Kontodaten dieser Anwendung werden entfernt.',
      removeCancel: 'Abbrechen',
      removeConfirm: 'Konto entfernen',
    },
    identities: {
      title: 'Kontounterschriften',
      list: 'Unterschriften',
      loading: 'Signaturen werden geladen…',
      empty: 'Noch keine Unterschriften.',
      emptyHint: 'Erstellen Sie eines für ein verbundenes E-Mail-Konto.',
      formEyebrow: 'Signatur-Setup',
      new: 'Neue Signatur',
      edit: 'Signatur bearbeiten',
      cancel: 'Abbrechen',
      account: 'E-Mail-Konto',
      chooseAccount: 'Wählen Sie ein E-Mail-Konto aus',
      signatureFor: 'Signaturtext',
      signaturePlaceholder: 'Signatur an ausgehende Nachrichten angehängt',
      saving: 'Speichern…',
      save: 'Signatur speichern',
      name: 'Signaturname',
      add: 'Signatur hinzufügen',
      default: 'Standard',
      clearDefault: 'Standard löschen',
      makeDefault: 'Als Standard festlegen',
      delete: 'Signatur löschen',
      deleteTitle: 'Signatur löschen?',
      deleteDescription:
        'Dadurch wird die Signatur dauerhaft gelöscht. Diese Aktion kann nicht rückgängig gemacht werden.',
      deleting: 'Löschen…',
      close: 'Schließen',
    },
    sendLogs: {
      eyebrow: 'Postfächer',
      title: 'Protokolle senden',
      description:
        'Überprüfen Sie aktuelle Einsendungen und Ergebnisse der E-Mail-Zustellung.',
    },
  },
  dev: {
    sendHub: {
      sendSeparately: 'Separat senden',
      bulkNoCopies:
        'Separates Senden unterstützt weder Cc noch Bcc. Löschen Sie sie, um sie separat zu senden.',
      bulkHelp:
        'Separat senden erstellt für jeden Empfänger (bis zu 100) eine unabhängige Nachricht; Doppelte Adressen werden entfernt.',
      compose: 'Verfassen',
      bulk: 'Massenversand',
      bulkSubmitted:
        'Charge übermittelt. Sehen Sie sich den Zustellungsfortschritt in den E-Mail-Protokollen an.',
    },
    eyebrow: 'Entwicklungstools',
    title: 'Postspielplatz',
    description:
      'Üben Sie die Sende- und Synchronisierungs-APIs für ein verbundenes Konto aus. Diese Route ist von Produktions-Builds ausgeschlossen.',
    accountsTitle: 'Meine Postfächer',
    accountsDescription:
      'Verbinden und verwalten Sie Ihre E-Mail-Konten und wählen Sie aus, wann mit der Synchronisierung von Nachrichten begonnen werden soll.',
    connectedAccountsTitle: 'Verbundene Konten',
    connectedAccountsDescription:
      'E-Mail-Konten und deren gespeicherte Erstsynchronisierungsdaten verwalten.',
    connectedAccountsEmptyDescription:
      'Wählen Sie „Konto verbinden“, um Ihr erstes Postfach zu verbinden.',
    associateAccount: 'Konto verbinden',
    templateManagement: 'Vorlagen',
    labelManagement: 'Etiketten',
    templateManagementTitle: 'Vorlagenverwaltung',
    templateManagementDescription:
      'Wiederverwendbare E-Mail-Vorlagen verwalten.',
    labelManagementTitle: 'Etikettenverwaltung',
    labelManagementDescription: 'Postetiketten verwalten.',
    closePanel: 'Schließen',
    accountColumn: 'Konto',
    providerColumn: 'Anbieter',
    statusColumn: 'Status',
    initialSyncColumn: 'Anfangsdatum der Synchronisierung',
    actionsColumn: 'Aktionen',
    signatureManagement: 'Unterschriften',
    signatureManagementTitle: 'Signaturverwaltung',
    signatureManagementDescription:
      'Signaturen für jedes verbundene Konto verwalten.',
    syncLogsCategory: 'Laufzeitverlauf',
    sendLogsCategory: 'Lieferhistorie',
    management: {
      pageSize: 'Nachrichten pro Seite',
      perPage: '{{count}} pro Seite',
      providerMessageId: 'Nachrichten-ID des Anbieters',
      loadMore: 'Weitere Nachrichten laden',
    },
    bulkSend: {
      previousLogs: 'Vorherige Seite',
      nextLogs: 'Nächste Seite',
      category: 'Operationen',
      description:
        'Erstellen Sie für jeden Empfänger eine unabhängige Einreichung und überprüfen Sie jedes Ergebnis.',
      title: 'Massenversand',
      sender: 'Absenderadresse',
      noSenders: 'Keine Absenderadressen verfügbar',
      recipients: 'Empfänger',
      clearRecipients: 'Leeren',
      recipientPlaceholder:
        'Eine Adresse pro Zeile oder durch Kommas oder Semikolons getrennt',
      duplicatesRemoved: 'Duplikate entfernt',
      removeRecipient: 'Empfänger entfernen',
      body: 'Nachrichtentext',
      bodyPlaceholder: 'Schreiben Sie für jeden Empfänger eine Nachricht.',
      review: 'Bewertungsempfänger',
      signatureSelected: 'Signatur: {{name}}',
      accountRequired: 'Wählen Sie ein Konto und eine Absenderadresse.',
      recipientRequired: 'Fügen Sie mindestens einen gültigen Empfänger hinzu.',
      invalidRecipient:
        'Entfernen oder korrigieren Sie zuerst ungültige Empfängeradressen.',
      tooManyRecipients: 'Der Massenversand unterstützt maximal 100 Empfänger.',
      contentRequired:
        'Fügen Sie zunächst einen Betreff und einen Nachrichtentext hinzu.',
      templateConfirm:
        'Dies ersetzt den vorhandenen Betreff und Nachrichtentext. Weitermachen?',
      reviewTitle: 'Massenversand prüfen',
      attachments: 'Anhänge',
      sendNow: 'Jetzt senden',
      back: 'Zurück zur Bearbeitung',
      confirm: 'Bestätigen und senden',
      sending: 'Einreichen…',
      resultsTitle: 'Lieferergebnisse',
      recipient: 'Empfänger',
    },
    sendPageTitle: 'E-Mail senden',
    sendCategory: 'Operationen',
    sendPageDescription:
      'Führen Sie den E-Mail-Versand API gegen ein verbundenes Konto und dessen primäre Adresse aus.',
    account: 'Konto',
    send: {
      title: 'Senden Sie eine Nachricht',
      description:
        'Jede Übermittlung erhält einen neuen Idempotenzschlüssel und durchläuft den Mail-Sendevorgang.',
      to: 'Zu',
      toPlaceholder: 'alice@example.com, bob@example.com',
      from: 'Absenderadresse',
      noSenders: 'Keine Absenderadressen verfügbar',
      subject: 'Betreff',
      subjectPlaceholder: 'NocoBase Mail-Test',
      body: 'Nur-Text-Körper',
      bodyPlaceholder:
        'Diese Nachricht wurde von der NocoBase Mail-Entwicklungsseite gesendet.',
      sending: 'Einreichen…',
      submit: 'Nachricht senden',
      accepted: 'Einreichung',
      templateConfirm:
        'Dies ersetzt den vorhandenen Betreff und Nachrichtentext. Weitermachen?',
    },
    sync: {
      title: 'Postfach synchronisieren',
      description:
        'Begrenzte Erstsynchronisierung für ein neues Konto verwenden. Verwenden Sie die inkrementelle Synchronisierung, nachdem ein Basiscursor vorhanden ist.',
      mode: 'Modus',
      initial: 'Initiale',
      incremental: 'Inkrementell',
      receivedAfter: 'Nachher empfangene Nachrichten importieren',
      start: 'Synchronisierung starten',
      run: 'Sync-Lauf',
    },
    messages: {
      title: 'Synchronisierte Nachrichten',
      empty:
        'Es sind keine lokalen Nachrichten verfügbar. Führen Sie zunächst eine Synchronisierung durch.',
      noSubject: '(kein Thema)',
      unknownSender: 'Unbekannter Absender',
    },
  },
  capabilities: {
    receive: 'Empfangen',
    send: 'Senden',
    incrementalSync: 'Inkrementelle Synchronisierung',
    pushNotifications: 'Push-Benachrichtigungen',
    folders: 'Ordner',
    labels: 'Anbieterbezeichnungen',
    drafts: 'Entwürfe',
    moveMessage: 'Nachrichten verschieben',
    aliases: 'Aliase',
    downloadOriginal: 'Original herunterladen',
  },
  status: {
    account: {
      connecting: 'Verbinden',
      active: 'Aktiv',
      reauthorizationRequired: 'Erneute Autorisierung erforderlich',
      suspended: 'Deaktiviert',
      revoked: 'Widerrufen',
      removalFailed: 'Entfernung fehlgeschlagen; automatisch erneut versuchen',
      removing: 'Entfernen',
    },
    sync: {
      partial: 'Teilweise abgeschlossen',
      pending: 'Ausstehend',
      running: 'Wird ausgeführt',
      completed: 'Abgeschlossen',
      failed: 'Fehlgeschlagen',
      cancelled: 'Abgebrochen',
    },
    syncPhase: {
      preparing: 'Vorbereitung',
      history: 'Synchronisierungsverlauf',
      catchUp: 'Aufholen',
      incremental: 'Inkrementelle Synchronisierung',
      completed: 'Abgeschlossen',
    },
    submission: {
      partial: 'Teilweise vom Anbieter akzeptiert',
      cancelled: 'Abgebrochen',
      pending: 'Ausstehend',
      submitting: 'Einreichen',
      accepted: 'Vom Anbieter akzeptiert',
      failed: 'Fehlgeschlagen',
      unknown: 'Unbekannt',
    },
  },
  errors: {
    messageNotFound: 'E-Mail-Nachricht wurde nicht gefunden.',
    requestFailed: 'Mail-Anfrage fehlgeschlagen.',
    authorizationFailed: 'E-Mail-Autorisierung konnte nicht gestartet werden.',
    syncFailed: 'Die Postfachsynchronisierung konnte nicht gestartet werden.',
    sendFailed: 'Die Nachricht konnte nicht gesendet werden.',
    gmailRateLimitExceeded:
      'Gmail schränkt Anfragen für dieses Postfach vorübergehend ein. Warten Sie, bevor Sie es erneut versuchen. Eine erneute Verbindung wird nicht helfen.',
    gmailUserRateLimitExceeded:
      'Dieses Postfach hat das Anforderungslimit pro Benutzer von Gmail erreicht. Warten Sie, bevor Sie es erneut versuchen. Durch eine erneute Verbindung wird das Limit nicht aufgehoben.',
    gmailDailyLimitExceeded:
      'Das Tageskontingent Gmail API wurde erreicht. Warten Sie, bis das Kontingent zurückgesetzt ist, oder bitten Sie Ihren Google Workspace-Administrator, das Projektkontingent zu überprüfen.',
    gmailDomainPolicy:
      'Ihr Google Workspace-Administrator blockiert diesen Gmail-Vorgang. Bitten Sie sie, die Domain-Richtlinie für diese App zu lesen.',
    gmailInsufficientPermissions:
      'Dieses Google-Konto hat nicht die erforderlichen Gmail-Berechtigungen erteilt. Schließen Sie es erneut an und genehmigen Sie den angeforderten Zugriff.',
    gmailAuthError:
      'Google hat die Mailbox-Anmeldeinformationen abgelehnt. Verbinden Sie das Google-Konto erneut und versuchen Sie es erneut.',
    gmailApiNotEnabled:
      'Der Gmail API ist für dieses Google-Projekt nicht aktiviert. Bitten Sie den App-Administrator, es zu aktivieren.',
    authentication:
      'Die Autorisierung des E-Mail-Kontos ist ungültig oder abgelaufen. Verbinden Sie das Konto erneut und versuchen Sie es erneut.',
    configuration:
      'Die Konfiguration des E-Mail-Anbieters ist unvollständig oder ungültig. Bitten Sie den E-Mail-Administrator, die Kontoeinstellungen zu überprüfen.',
    recipient:
      'Der E-Mail-Anbieter hat einen oder mehrere Empfänger abgelehnt. Überprüfen Sie die Adressen und Empfängerrichtlinien.',
    content:
      'Der Anbieter hat den Nachrichteninhalt abgelehnt. Überprüfen Sie die Nachrichtengröße, das Format und die Anhänge.',
    rateLimit:
      'Der E-Mail-Anbieter schränkt Anfragen vorübergehend ein. Warten Sie, bevor Sie es erneut versuchen. Durch eine erneute Verbindung wird das Limit nicht aufgehoben.',
    network:
      'Der Maildienst konnte nicht erreicht werden. Überprüfen Sie die Netzwerkverbindung und versuchen Sie es erneut.',
    timeout:
      'Der Postdienst hat nicht rechtzeitig geantwortet. Überprüfen Sie den Postfachstatus, bevor Sie es erneut versuchen.',
    provider:
      'Der E-Mail-Anbieter hat den Vorgang abgelehnt. Überprüfen Sie die Anbietereinstellungen und den Fehlercode unten.',
    unknown:
      'Der E-Mail-Vorgang ist aus einem unerwarteten Grund fehlgeschlagen. Teilen Sie dem E-Mail-Administrator den folgenden Fehlercode mit.',
  },
  configForms: {
    section: {
      title: 'Postfächer',
      description:
        'Mail-Provider, über die Mitglieder ihre Postfächer verbinden, und wie Mails synchronisiert werden',
      providers: 'Mail-Provider',
    },
    callback: {
      title: 'OAuth-Weiterleitungs-URL',
      description:
        'Tragen Sie diese URL in der Google Cloud Console oder in Microsoft Entra ID ein, bevor Sie einen Gmail- oder Microsoft-365-Provider hinzufügen.',
    },
    variants: {
      gmail: {
        title: 'Gmail',
        description: 'Gmail oder Google Workspace über Google OAuth',
        hint: 'Legen Sie in der Google Cloud Console einen OAuth-Client vom Typ Webanwendung an und tragen Sie die über den Providern angezeigte OAuth-Weiterleitungs-URL als autorisierten Weiterleitungs-URI ein. Kopieren Sie dann Client-ID und Clientschlüssel hierher.',
      },
      microsoft: {
        title: 'Microsoft 365',
        description: 'Exchange Online über Microsoft Entra ID',
        hint: 'Registrieren Sie eine Anwendung in Microsoft Entra ID, tragen Sie die über den Providern angezeigte OAuth-Weiterleitungs-URL als Web-Umleitungs-URI ein, erstellen Sie einen geheimen Clientschlüssel und kopieren Sie Anwendungs-(Client-)ID und Schlüssel hierher.',
      },
      'imap-smtp': {
        title: 'IMAP / SMTP',
        description:
          'Jeder Maildienst mit IMAP und SMTP, etwa ein Firmenmailserver',
        hint: 'Hier stehen nur die Serveradressen, ein Geheimnis ist nicht nötig. Mitglieder geben beim Verbinden ihres Postfachs ihre Adresse und ihr Passwort oder App-Passwort ein.',
      },
    },
    fields: {
      enabled: {
        title: 'Aktiviert',
        description:
          'Mitglieder können über diesen Provider neue Postfächer verbinden.',
      },
      clientId: {
        title: 'Client-ID',
      },
      clientSecret: {
        title: 'Geheimer Clientschlüssel',
        description:
          'Wird verschlüsselt gespeichert. Beim Bearbeiten leer lassen, um den aktuellen zu behalten.',
      },
      scopes: {
        title: 'Bereiche',
        description:
          'OAuth-Bereiche, die statt der Standardbereiche angefordert werden.',
      },
      pushTopicName: {
        title: 'Pub/Sub-Thema',
        description:
          'Das Google-Cloud-Pub/Sub-Thema für die Echtzeitsynchronisation, etwa projects/<project>/topics/<topic>. Legen Sie auch die Push-Webhook-URL fest.',
      },
      tenant: {
        title: 'Mandant',
        description:
          'common, organizations oder die ID Ihres Verzeichnisses (Mandanten).',
      },
      imapHost: {
        title: 'IMAP-Host',
      },
      imapPort: {
        title: 'IMAP-Port',
      },
      imapSecure: {
        title: 'IMAP über TLS',
        description: 'Verbindet von Anfang an mit TLS, meist über Port 993.',
      },
      smtpHost: {
        title: 'SMTP-Host',
      },
      smtpPort: {
        title: 'SMTP-Port',
      },
      smtpSecure: {
        title: 'SMTP über TLS',
        description: 'Verbindet von Anfang an mit TLS, meist über Port 465.',
      },
      sentCopyMode: {
        title: 'Kopie gesendeter Mails',
        description:
          'server: Der Mailserver speichert gesendete Mails. client: Die Anwendung legt eine Kopie im Ordner „Gesendet“ ab, für Server, die das nicht tun.',
      },
      automaticSyncIntervalMs: {
        title: 'Intervall der automatischen Synchronisation (ms)',
        description:
          'Wie oft verbundene Postfächer synchronisiert werden; mindestens 60000.',
      },
      syncBatchSize: {
        title: 'Nachrichten pro Synchronisationsstapel',
        description: 'Von 1 bis 200.',
      },
      logRetentionDays: {
        title: 'Aufbewahrung der Protokolle (Tage)',
        description:
          'Wie lange abgeschlossene Synchronisationen und Sendungen aufbewahrt werden; 0 bewahrt sie unbegrenzt auf.',
      },
      oauthCallbackUrl: {
        title: 'OAuth-Weiterleitungspfad',
        description:
          'Wohin Google und Microsoft nach der Autorisierung zurückkehren. Festgelegt in config.yml oder über MAIL_OAUTH_CALLBACK_URL.',
      },
      oauthReturnUrl: {
        title: 'Seite nach der Autorisierung',
        description:
          'Wohin Mitglieder nach dem Verbinden eines Postfachs gelangen.',
      },
      pushEnabled: {
        title: 'Push aktiviert',
        description:
          'Schaltet den sofortigen Empfang neuer E-Mails ein oder aus. Benötigt auch die Push-Webhook-URL und das Geheimnis.',
      },
      pushWebhookUrl: {
        title: 'Push-Webhook-URL',
        description:
          'Die öffentliche URL, an die Gmail Push-Benachrichtigungen sendet.',
      },
      pushWebhookSecret: {
        title: 'Push-Webhook-Geheimnis',
        description:
          'Belegt, dass Push-Benachrichtigungen aus Ihrem Pub/Sub-Abonnement stammen.',
      },
      jobs: {
        title: 'Jobs-Konfiguration',
        description:
          'Die Jobs-Konfiguration für Synchronisation und geplante Sendungen; leer folgt sie jobs.default.',
      },
    },
  },
};

export default deDE;
