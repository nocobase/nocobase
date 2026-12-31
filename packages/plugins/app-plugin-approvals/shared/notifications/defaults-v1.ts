/**
 * Built-in first-generation templates. Versions without an explicit template generation use v1. The event this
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
    rejected: '你的{{approval.name}}「{{document.title}}」已拒绝',
    returned: '你的{{approval.name}}「{{document.title}}」已退回给你',

    terminated: '你的{{approval.name}}「{{document.title}}」已终止',
  },
  'zh-TW': {
    todo: '{{approval.name}}：「{{document.title}}」待您處理',
    cc: '{{approval.name}}：「{{document.title}}」以副本傳送給您',
    approved: '您的{{approval.name}}「{{document.title}}」已核准',
    rejected: '您的{{approval.name}}「{{document.title}}」已駁回',
    returned: '您的{{approval.name}}「{{document.title}}」已退回給您',

    terminated: '您的{{approval.name}}「{{document.title}}」已終止',
  },
  'ja-JP': {
    todo: '{{approval.name}}：「{{document.title}}」が対応待ちです',
    cc: '{{approval.name}}：「{{document.title}}」が CC で届きました',
    approved: '{{approval.name}}「{{document.title}}」が承認されました',
    rejected: '{{approval.name}}「{{document.title}}」が却下されました',
    returned: '{{approval.name}}「{{document.title}}」が差し戻されました',
    terminated: '{{approval.name}}「{{document.title}}」が強制終了されました',
  },
  'de-DE': {
    todo: '{{approval.name}}: „{{document.title}}“ wartet auf Sie',
    cc: '{{approval.name}}: „{{document.title}}“ wurde Ihnen in Kopie gesendet',
    approved:
      'Ihr Antrag „{{document.title}}“ ({{approval.name}}) wurde genehmigt',
    rejected:
      'Ihr Antrag „{{document.title}}“ ({{approval.name}}) wurde abgelehnt',
    returned:
      'Ihr Antrag „{{document.title}}“ ({{approval.name}}) wurde zur Überarbeitung zurückgegeben',

    terminated:
      'Ihr Antrag „{{document.title}}“ ({{approval.name}}) wurde beendet',
  },
  'es-ES': {
    todo: '{{approval.name}}: «{{document.title}}» te espera',
    cc: '{{approval.name}}: se te ha enviado una copia de «{{document.title}}»',
    approved:
      'Tu solicitud «{{document.title}}» ({{approval.name}}) se ha aprobado',
    rejected:
      'Tu solicitud «{{document.title}}» ({{approval.name}}) se ha rechazado',
    returned:
      'Tu solicitud «{{document.title}}» ({{approval.name}}) se te ha devuelto',

    terminated:
      'Tu solicitud «{{document.title}}» ({{approval.name}}) ha sido finalizada',
  },
  'fr-FR': {
    todo: '{{approval.name}} : « {{document.title}} » vous attend',
    cc: '{{approval.name}} : vous êtes en copie de « {{document.title}} »',
    approved:
      'Votre demande « {{document.title}} » ({{approval.name}}) a été approuvée',
    rejected:
      'Votre demande « {{document.title}} » ({{approval.name}}) a été refusée',
    returned:
      'Votre demande « {{document.title}} » ({{approval.name}}) vous a été renvoyée',

    terminated:
      'Votre demande « {{document.title}} » ({{approval.name}}) a été interrompue',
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
    approved:
      'Sua solicitação “{{document.title}}” ({{approval.name}}) foi aprovada',
    rejected:
      'Sua solicitação “{{document.title}}” ({{approval.name}}) foi rejeitada',
    returned:
      'Sua solicitação “{{document.title}}” ({{approval.name}}) foi devolvida para ajustes',

    terminated:
      'Sua solicitação “{{document.title}}” ({{approval.name}}) foi encerrada',
  },
  'vi-VN': {
    todo: '{{approval.name}}: “{{document.title}}” đang chờ bạn',
    cc: '{{approval.name}}: “{{document.title}}” đã được đồng gửi cho bạn',
    approved:
      '{{approval.name}} “{{document.title}}” của bạn đã được phê duyệt',
    rejected: '{{approval.name}} “{{document.title}}” của bạn đã bị từ chối',
    returned: '{{approval.name}} “{{document.title}}” của bạn đã được trả lại',

    terminated: '{{approval.name}} “{{document.title}}” của bạn đã bị chấm dứt',
  },
  'ko-KR': {
    todo: '{{approval.name}}: 처리할 문서 “{{document.title}}”',
    cc: '{{approval.name}}: 참조 문서 “{{document.title}}”',
    approved: '{{approval.name}} “{{document.title}}” 문서가 승인되었습니다',
    rejected: '{{approval.name}} “{{document.title}}” 문서가 반려되었습니다',
    returned:
      '{{approval.name}} “{{document.title}}” 문서에 보완 요청이 있습니다',
    terminated:
      '{{approval.name}} “{{document.title}}” 문서가 강제 종료되었습니다',
  },
  'ru-RU': {
    todo: '{{approval.name}}: «{{document.title}}» ждёт ваших действий',
    cc: '{{approval.name}}: вам отправлена копия «{{document.title}}»',
    approved: '{{approval.name}}: заявка «{{document.title}}» согласована',
    rejected: '{{approval.name}}: заявка «{{document.title}}» отклонена',
    returned:
      '{{approval.name}}: заявка «{{document.title}}» возвращена на доработку',
    terminated:
      '{{approval.name}}: заявка «{{document.title}}» принудительно завершена',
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
      '你提交的{{approval.name}}「{{document.title}}」已拒绝，请查看审批意见与详情。',
    returned:
      '你提交的{{approval.name}}「{{document.title}}」已被退回，请查看意见并修改后重新提交。',

    terminated:
      '你提交的{{approval.name}}「{{document.title}}」已被管理员终止，可前往查看原因。',
  },
  'zh-TW': {
    todo: '「{{document.title}}」目前在「{{node.name}}」關卡，請儘快檢視並處理。',
    cc: '「{{document.title}}」在「{{node.name}}」關卡以副本傳送給您，請參閱。',
    approved:
      '您提交的{{approval.name}}「{{document.title}}」已全部核准，可前往檢視詳細資料。',
    rejected:
      '您提交的{{approval.name}}「{{document.title}}」已被駁回，請檢視簽核意見與詳細資料。',
    returned:
      '您提交的{{approval.name}}「{{document.title}}」已被退回，請檢視意見並修改後重新提交。',

    terminated:
      '您提交的{{approval.name}}「{{document.title}}」已被管理員終止，可前往檢視原因。',
  },
  'ja-JP': {
    todo: '「{{document.title}}」が「{{node.name}}」ステップで対応待ちです。内容を確認して対応してください。',
    cc: '「{{node.name}}」ステップで「{{document.title}}」が CC で届きました。内容をご確認ください。',
    approved:
      '提出した{{approval.name}}「{{document.title}}」が承認されました。申請を開くと詳細を確認できます。',
    rejected:
      '提出した{{approval.name}}「{{document.title}}」が却下されました。申請を開いて、コメントと詳細を確認してください。',
    returned:
      '提出した{{approval.name}}「{{document.title}}」が差し戻されました。コメントを確認し、修正して再提出してください。',
    terminated:
      '提出した{{approval.name}}「{{document.title}}」を管理者が強制終了しました。申請を開くと理由を確認できます。',
  },
  'de-DE': {
    todo: '„{{document.title}}“ befindet sich im Schritt „{{node.name}}“ und wartet auf Ihre Bearbeitung.',
    cc: '„{{document.title}}“ wurde Ihnen im Schritt „{{node.name}}“ zur Kenntnis in Kopie gesendet.',
    approved:
      'Ihr Antrag „{{document.title}}“ ({{approval.name}}) wurde genehmigt. Öffnen Sie ihn, um die Details zu sehen.',
    rejected:
      'Ihr Antrag „{{document.title}}“ ({{approval.name}}) wurde abgelehnt. Öffnen Sie ihn, um Kommentare und Details zu sehen.',
    returned:
      'Ihr Antrag „{{document.title}}“ ({{approval.name}}) wurde zur Überarbeitung zurückgegeben. Öffnen Sie ihn, um das Feedback zu lesen und ihn erneut einzureichen.',

    terminated:
      'Ihr Antrag „{{document.title}}“ ({{approval.name}}) wurde von der Administration beendet. Öffnen Sie ihn, um den Grund zu sehen.',
  },
  'es-ES': {
    todo: '«{{document.title}}» está en el paso «{{node.name}}» y espera tu acción.',
    cc: 'Se te ha enviado una copia de «{{document.title}}» en el paso «{{node.name}}» para tu información.',
    approved:
      'Tu solicitud «{{document.title}}» ({{approval.name}}) se ha aprobado. Ábrela para ver los detalles.',
    rejected:
      'Tu solicitud «{{document.title}}» ({{approval.name}}) se ha rechazado. Ábrela para ver los comentarios y los detalles.',
    returned:
      'Tu solicitud «{{document.title}}» ({{approval.name}}) se te ha devuelto para que la modifiques. Ábrela para revisar los comentarios y volver a enviarla.',

    terminated:
      'Un administrador ha finalizado tu solicitud «{{document.title}}» ({{approval.name}}). Ábrela para ver el motivo.',
  },
  'fr-FR': {
    todo: '« {{document.title}} » est à l’étape « {{node.name}} » et attend votre action.',
    cc: 'Vous êtes en copie de « {{document.title}} » à l’étape « {{node.name}} », pour information.',
    approved:
      'Votre demande « {{document.title}} » ({{approval.name}}) a été approuvée. Ouvrez-la pour voir les détails.',
    rejected:
      'Votre demande « {{document.title}} » ({{approval.name}}) a été refusée. Ouvrez-la pour voir les commentaires et les détails.',
    returned:
      'Votre demande « {{document.title}} » ({{approval.name}}) vous a été renvoyée pour modification. Ouvrez-la pour consulter les commentaires et la soumettre à nouveau.',

    terminated:
      'Votre demande « {{document.title}} » ({{approval.name}}) a été interrompue par un administrateur. Ouvrez-la pour en voir le motif.',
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
      'Sua solicitação “{{document.title}}” ({{approval.name}}) foi aprovada. Abra-a para ver os detalhes.',
    rejected:
      'Sua solicitação “{{document.title}}” ({{approval.name}}) foi rejeitada. Abra-a para ver os comentários e os detalhes.',
    returned:
      'Sua solicitação “{{document.title}}” ({{approval.name}}) foi devolvida para ajustes. Abra-a para revisar os comentários e reenviar.',

    terminated:
      'Sua solicitação “{{document.title}}” ({{approval.name}}) foi encerrada por um administrador. Abra-a para ver o motivo.',
  },
  'vi-VN': {
    todo: '“{{document.title}}” đang ở bước “{{node.name}}” và chờ bạn xử lý.',
    cc: '“{{document.title}}” đã được đồng gửi cho bạn ở bước “{{node.name}}” để bạn nắm thông tin.',
    approved:
      '{{approval.name}} “{{document.title}}” của bạn đã được phê duyệt. Mở để xem chi tiết.',
    rejected:
      '{{approval.name}} “{{document.title}}” của bạn đã bị từ chối. Mở để xem nhận xét và chi tiết.',
    returned:
      '{{approval.name}} “{{document.title}}” của bạn đã được trả lại để chỉnh sửa. Mở để xem góp ý và gửi lại.',

    terminated:
      '{{approval.name}} “{{document.title}}” của bạn đã bị quản trị viên chấm dứt. Mở để xem lý do.',
  },
  'ko-KR': {
    todo: '“{{document.title}}” 문서가 “{{node.name}}” 단계에서 처리를 기다리고 있습니다. 확인 후 처리해 주세요.',
    cc: '“{{node.name}}” 단계에서 “{{document.title}}” 문서의 참조자로 지정되었습니다. 업무에 참고하세요.',
    approved:
      '기안하신 {{approval.name}} “{{document.title}}” 문서가 승인되었습니다. 문서를 열어 자세한 내용을 확인하세요.',
    rejected:
      '기안하신 {{approval.name}} “{{document.title}}” 문서가 반려되었습니다. 문서를 열어 의견과 자세한 내용을 확인하세요.',
    returned:
      '기안하신 {{approval.name}} “{{document.title}}” 문서에 보완 요청이 있습니다. 의견을 확인하고 수정한 후 다시 제출해 주세요.',
    terminated:
      '기안하신 {{approval.name}} “{{document.title}}” 문서를 관리자가 강제 종료했습니다. 문서를 열어 사유를 확인하세요.',
  },
  'ru-RU': {
    todo: 'Заявка «{{document.title}}» находится на этапе «{{node.name}}» и ждёт ваших действий.',
    cc: 'На этапе «{{node.name}}» вам отправлена копия заявки «{{document.title}}» для ознакомления.',
    approved:
      'Ваша заявка «{{document.title}}» ({{approval.name}}) согласована. Откройте её, чтобы посмотреть подробности.',
    rejected:
      'Ваша заявка «{{document.title}}» ({{approval.name}}) отклонена. Откройте её, чтобы посмотреть комментарии и подробности.',
    returned:
      'Ваша заявка «{{document.title}}» ({{approval.name}}) возвращена на доработку. Откройте её, посмотрите замечания, внесите исправления и отправьте заново.',
    terminated:
      'Администратор принудительно завершил согласование вашей заявки «{{document.title}}» ({{approval.name}}). Откройте её, чтобы узнать причину.',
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

const DOCUMENT_LINK = /\{\{\s*document\.url\s*\}\}/gu;

/** Whether the text links to the document, with or without spaces inside the braces. */
export function hasDocumentLink(text: string): boolean {
  return text.search(DOCUMENT_LINK) >= 0;
}

export function withoutDocumentLink(text: string): string {
  return text.replace(DOCUMENT_LINK, '');
}

export function withDocumentLink(body: string, channel?: string): string {
  return channel === 'email' ? body + '\n\n{{document.url}}' : body;
}
