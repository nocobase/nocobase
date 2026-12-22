/**
 * Immutable first-generation templates. Versions without an explicit template generation use v1. The event this
 * package does not produce on its own (`unassigned`) takes its defaults from the package that
 * does, through `ApprovalNoticeExtensions.addDefaults`.
 */
export const titlesV1 = {
  'en-US': {
    todo: '{{approval.name}}: “{{document.title}}” is waiting for you',
    cc: '{{approval.name}}: “{{document.title}}” was copied to you',
    approved: 'Your {{approval.name}} “{{document.title}}” was approved',
    rejected: 'Your {{approval.name}} “{{document.title}}” was rejected',
    returned: 'Your {{approval.name}} “{{document.title}}” was returned to you',

    terminated: 'Your {{approval.name}} “{{document.title}}” was terminated',
  },
  'zh-CN': {
    todo: '{{approval.name}}：「{{document.title}}」等你处理',
    cc: '{{approval.name}}：「{{document.title}}」抄送给你',
    approved: '你的{{approval.name}}「{{document.title}}」已通过',
    rejected: '你的{{approval.name}}「{{document.title}}」已驳回',
    returned: '你的{{approval.name}}「{{document.title}}」已退回给你',

    terminated: '你的{{approval.name}}「{{document.title}}」已终止',
  },
  'zh-TW': {
    todo: '{{approval.name}}：「{{document.title}}」等你處理',
    cc: '{{approval.name}}：「{{document.title}}」副本給你',
    approved: '你的{{approval.name}}「{{document.title}}」已通過',
    rejected: '你的{{approval.name}}「{{document.title}}」已拒絕',
    returned: '你的{{approval.name}}「{{document.title}}」已退回給你',

    terminated: '你的{{approval.name}}「{{document.title}}」已終止',
  },
  'ja-JP': {
    todo: '{{approval.name}}：「{{document.title}}」があなたの処理を待っています',
    cc: '{{approval.name}}：「{{document.title}}」がCCされました',
    approved: 'あなたの{{approval.name}}「{{document.title}}」が承認されました',
    rejected: 'あなたの{{approval.name}}「{{document.title}}」が却下されました',
    returned:
      'あなたの{{approval.name}}「{{document.title}}」が差し戻されました',

    terminated:
      'あなたの{{approval.name}}「{{document.title}}」は終了されました',
  },
  'de-DE': {
    todo: '{{approval.name}}: „{{document.title}}“ wartet auf Sie',
    cc: '{{approval.name}}: „{{document.title}}“ wurde Ihnen in Kopie gesendet',
    approved: 'Ihr {{approval.name}} „{{document.title}}“ wurde genehmigt',
    rejected: 'Ihr {{approval.name}} „{{document.title}}“ wurde abgelehnt',
    returned:
      'Ihr {{approval.name}} „{{document.title}}“ wurde an Sie zurückgegeben',

    terminated: 'Ihr {{approval.name}} „{{document.title}}“ wurde beendet',
  },
  'es-ES': {
    todo: '{{approval.name}}: «{{document.title}}» te espera',
    cc: '{{approval.name}}: se te ha enviado una copia de «{{document.title}}»',
    approved: 'Tu {{approval.name}} «{{document.title}}» se ha aprobado',
    rejected: 'Tu {{approval.name}} «{{document.title}}» se ha rechazado',
    returned: 'Tu {{approval.name}} «{{document.title}}» se te ha devuelto',

    terminated: 'Tu {{approval.name}} «{{document.title}}» ha finalizado',
  },
  'fr-FR': {
    todo: '{{approval.name}} : « {{document.title}} » vous attend',
    cc: '{{approval.name}} : « {{document.title}} » vous a été mis en copie',
    approved: 'Votre {{approval.name}} « {{document.title}} » a été approuvé',
    rejected: 'Votre {{approval.name}} « {{document.title}} » a été refusé',
    returned:
      'Votre {{approval.name}} « {{document.title}} » vous a été renvoyé',

    terminated: 'Votre {{approval.name}} « {{document.title}} » a été arrêté',
  },
  'id-ID': {
    todo: '{{approval.name}}: “{{document.title}}” menunggu Anda',
    cc: '{{approval.name}}: “{{document.title}}” ditembuskan kepada Anda',
    approved: '{{approval.name}} “{{document.title}}” Anda telah disetujui',
    rejected: '{{approval.name}} “{{document.title}}” Anda telah ditolak',
    returned:
      '{{approval.name}} “{{document.title}}” Anda dikembalikan kepada Anda',

    terminated: '{{approval.name}} “{{document.title}}” Anda telah dihentikan',
  },
  'pt-BR': {
    todo: '{{approval.name}}: “{{document.title}}” está esperando por você',
    cc: '{{approval.name}}: “{{document.title}}” foi copiado para você',
    approved: 'Seu {{approval.name}} “{{document.title}}” foi aprovado',
    rejected: 'Seu {{approval.name}} “{{document.title}}” foi rejeitado',
    returned: 'Seu {{approval.name}} “{{document.title}}” foi devolvido a você',

    terminated: 'Seu {{approval.name}} “{{document.title}}” foi encerrado',
  },
  'vi-VN': {
    todo: '{{approval.name}}: “{{document.title}}” đang chờ bạn',
    cc: '{{approval.name}}: “{{document.title}}” đã được gửi bản sao cho bạn',
    approved: '{{approval.name}} “{{document.title}}” của bạn đã được duyệt',
    rejected: '{{approval.name}} “{{document.title}}” của bạn đã bị từ chối',
    returned: '{{approval.name}} “{{document.title}}” của bạn đã được trả lại',

    terminated: '{{approval.name}} “{{document.title}}” của bạn đã bị chấm dứt',
  },
} as const;

export const bodiesV1: Readonly<
  Record<
    keyof typeof titlesV1,
    Readonly<Record<keyof (typeof titlesV1)['en-US'], string>>
  >
> = {
  'en-US': {
    todo: '“{{document.title}}” is at step “{{node.name}}” and waiting for your action.',
    cc: '“{{document.title}}” was copied to you at step “{{node.name}}” for your information.',
    approved:
      'Your {{approval.name}} “{{document.title}}” has been approved. Open it to view the details.',
    rejected:
      'Your {{approval.name}} “{{document.title}}” was rejected. Open it to view the comments and details.',
    returned:
      'Your {{approval.name}} “{{document.title}}” was returned for changes. Open it to review the feedback and resubmit.',

    terminated:
      'Your {{approval.name}} “{{document.title}}” was terminated by an administrator. Open it to view the reason.',
  },
  'zh-CN': {
    todo: '「{{document.title}}」当前在「{{node.name}}」环节，请及时查看并处理。',
    cc: '「{{document.title}}」在「{{node.name}}」环节抄送给你，请知悉。',
    approved:
      '你提交的{{approval.name}}「{{document.title}}」已全部审批通过，可前往查看详情。',
    rejected:
      '你提交的{{approval.name}}「{{document.title}}」已被驳回，请查看审批意见与详情。',
    returned:
      '你提交的{{approval.name}}「{{document.title}}」已被退回，请查看意见并修改后重新提交。',

    terminated:
      '你提交的{{approval.name}}「{{document.title}}」已被管理员终止，可前往查看原因。',
  },
  'zh-TW': {
    todo: '「{{document.title}}」目前在「{{node.name}}」環節，請及時查看並處理。',
    cc: '「{{document.title}}」在「{{node.name}}」環節副本給你，請知悉。',
    approved:
      '你提交的{{approval.name}}「{{document.title}}」已全部審批通過，可前往查看詳情。',
    rejected:
      '你提交的{{approval.name}}「{{document.title}}」已被拒絕，請查看審批意見與詳情。',
    returned:
      '你提交的{{approval.name}}「{{document.title}}」已被退回，請查看意見並修改後重新提交。',

    terminated:
      '你提交的{{approval.name}}「{{document.title}}」已被管理員終止，可前往查看原因。',
  },
  'ja-JP': {
    todo: '「{{document.title}}」は「{{node.name}}」ステップであなたの処理を待っています。確認して処理してください。',
    cc: '「{{document.title}}」が「{{node.name}}」ステップであなたにCCされました。内容をご確認ください。',
    approved:
      'あなたが提出した{{approval.name}}「{{document.title}}」はすべて承認されました。詳細を確認できます。',
    rejected:
      'あなたが提出した{{approval.name}}「{{document.title}}」は却下されました。コメントと詳細を確認してください。',
    returned:
      'あなたが提出した{{approval.name}}「{{document.title}}」は差し戻されました。コメントを確認し、修正して再提出してください。',

    terminated:
      'あなたが提出した{{approval.name}}「{{document.title}}」は管理者によって終了されました。理由を確認できます。',
  },
  'de-DE': {
    todo: '„{{document.title}}“ befindet sich im Schritt „{{node.name}}“ und wartet auf Ihre Bearbeitung.',
    cc: '„{{document.title}}“ wurde Ihnen im Schritt „{{node.name}}“ zur Kenntnis in Kopie gesendet.',
    approved:
      'Ihr {{approval.name}} „{{document.title}}“ wurde genehmigt. Öffnen Sie es, um die Details zu sehen.',
    rejected:
      'Ihr {{approval.name}} „{{document.title}}“ wurde abgelehnt. Öffnen Sie es, um Kommentare und Details zu sehen.',
    returned:
      'Ihr {{approval.name}} „{{document.title}}“ wurde zur Überarbeitung zurückgegeben. Öffnen Sie es, um das Feedback zu lesen und es erneut einzureichen.',

    terminated:
      'Ihr {{approval.name}} „{{document.title}}“ wurde von der Administration beendet. Öffnen Sie es, um den Grund zu sehen.',
  },
  'es-ES': {
    todo: '«{{document.title}}» está en el paso «{{node.name}}» y espera tu acción.',
    cc: 'Se te ha enviado una copia de «{{document.title}}» en el paso «{{node.name}}» para tu información.',
    approved:
      'Tu {{approval.name}} «{{document.title}}» se ha aprobado. Ábrelo para ver los detalles.',
    rejected:
      'Tu {{approval.name}} «{{document.title}}» se ha rechazado. Ábrelo para ver los comentarios y los detalles.',
    returned:
      'Tu {{approval.name}} «{{document.title}}» se te ha devuelto para que lo modifiques. Ábrelo para revisar los comentarios y volver a enviarlo.',

    terminated:
      'Un administrador ha finalizado tu {{approval.name}} «{{document.title}}». Ábrelo para ver el motivo.',
  },
  'fr-FR': {
    todo: '« {{document.title}} » est à l’étape « {{node.name}} » et attend votre action.',
    cc: '« {{document.title}} » vous a été mis en copie à l’étape « {{node.name}} » pour information.',
    approved:
      'Votre {{approval.name}} « {{document.title}} » a été approuvé. Ouvrez-le pour voir les détails.',
    rejected:
      'Votre {{approval.name}} « {{document.title}} » a été refusé. Ouvrez-le pour voir les commentaires et les détails.',
    returned:
      'Votre {{approval.name}} « {{document.title}} » vous a été renvoyé pour modification. Ouvrez-le pour consulter les commentaires et le soumettre à nouveau.',

    terminated:
      'Votre {{approval.name}} « {{document.title}} » a été arrêté par un administrateur. Ouvrez-le pour voir la raison.',
  },
  'id-ID': {
    todo: '“{{document.title}}” berada di langkah “{{node.name}}” dan menunggu tindakan Anda.',
    cc: '“{{document.title}}” ditembuskan kepada Anda di langkah “{{node.name}}” sebagai informasi.',
    approved:
      '{{approval.name}} “{{document.title}}” Anda telah disetujui. Buka untuk melihat detailnya.',
    rejected:
      '{{approval.name}} “{{document.title}}” Anda telah ditolak. Buka untuk melihat komentar dan detailnya.',
    returned:
      '{{approval.name}} “{{document.title}}” Anda dikembalikan untuk diperbaiki. Buka untuk meninjau masukan dan mengirim ulang.',

    terminated:
      '{{approval.name}} “{{document.title}}” Anda telah dihentikan oleh administrator. Buka untuk melihat alasannya.',
  },
  'pt-BR': {
    todo: '“{{document.title}}” está na etapa “{{node.name}}” aguardando sua ação.',
    cc: '“{{document.title}}” foi copiado para você na etapa “{{node.name}}” para seu conhecimento.',
    approved:
      'Seu {{approval.name}} “{{document.title}}” foi aprovado. Abra-o para ver os detalhes.',
    rejected:
      'Seu {{approval.name}} “{{document.title}}” foi rejeitado. Abra-o para ver os comentários e os detalhes.',
    returned:
      'Seu {{approval.name}} “{{document.title}}” foi devolvido para ajustes. Abra-o para revisar os comentários e reenviar.',

    terminated:
      'Seu {{approval.name}} “{{document.title}}” foi encerrado por um administrador. Abra-o para ver o motivo.',
  },
  'vi-VN': {
    todo: '“{{document.title}}” đang ở bước “{{node.name}}” và chờ bạn xử lý.',
    cc: '“{{document.title}}” đã được gửi bản sao cho bạn ở bước “{{node.name}}” để bạn nắm thông tin.',
    approved:
      '{{approval.name}} “{{document.title}}” của bạn đã được duyệt. Mở để xem chi tiết.',
    rejected:
      '{{approval.name}} “{{document.title}}” của bạn đã bị từ chối. Mở để xem nhận xét và chi tiết.',
    returned:
      '{{approval.name}} “{{document.title}}” của bạn đã được trả lại để chỉnh sửa. Mở để xem góp ý và gửi lại.',

    terminated:
      '{{approval.name}} “{{document.title}}” của bạn đã bị quản trị viên chấm dứt. Mở để xem lý do.',
  },
};

/** The URL is a template variable, never a transport footer. */
export function defaultBody(
  language: keyof typeof titlesV1,
  event: keyof (typeof titlesV1)['en-US'],
  channel?: string,
): string {
  return withDocumentLink(bodiesV1[language][event], channel);
}

export function withDocumentLink(body: string, channel?: string): string {
  return channel === 'email' ? body + '\n\n{{document.url}}' : body;
}
