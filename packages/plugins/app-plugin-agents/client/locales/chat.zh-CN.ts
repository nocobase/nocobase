import type { ChatLocale } from './chat.en-US.js';

const chatZhCN: ChatLocale = {
  chat: {
    askCard: {
      title: '需要你决定',
      approve: '批准',
      reject: '拒绝',
      approved: '批准，继续吧。',
      rejected: '拒绝，不要这样做。',
    },
    starters: {
      summarize: '总结这个页面的内容',
      draft: '就此起草一段简短的说明',
      find: '找出我今天需要处理的记录',
      all: '全部',
      waiting: '等你回复',
      running: '运行中',
      untitled: '未命名',
      recent: '最近的对话',
    },
    failure: {
      title: 'Agent 没能完成回答',
      unknown: '没有返回原因。可以重试，或请管理员检查模型服务。',
      resend: '重新发送',
      checkServices: '检查模型服务',
      switchAgent: '换个 Agent 重新发送',
    },
    agentGroups: {
      api: '模型 API',
      machine: '机器上的 Agent',
    },
    thinking: {
      levels: {
        'provider-default': '默认',
        none: '关闭',
        minimal: '极低',
        low: '低',
        medium: '中',
        high: '高',
        xhigh: '超高',
      },
      adjusted:
        '当前模型不支持「{{requested}}」思考等级，本次回复使用了「{{used}}」。',
      adjustedToDefault:
        '当前模型不支持「{{requested}}」思考等级，本次回复使用了厂商默认设置。',
      warning: '模型可能未在本次回复中应用「{{level}}」思考等级。',
    },
    executionFailed:
      '执行失败。再次执行前请查看已保存历史，核对可能已完成的操作。',
    untitled: '未命名对话',
    renamed: '标题已修改',
    archivedNamed: '已归档“{{title}}”',
    unarchived: '对话已恢复',
    undo: '撤销',
    sendFailed: '消息没有发出，请重试。',
    availability: {
      online: '在线',
      agentMissing: '已删除',
      agentArchived: '未启用',
      forbidden: '你无权使用',
      noModel: '请先配置聊天模型',
      noRunner: '暂无运行环境，选不了',
      othersPersonal: '只有别人的个人运行环境能运行',
      modelUnavailable: '模型不可用',
    },
    offline: {
      fallbackDone: '这条对话已改用其他 Agent',
      restoreDone: '已切回',
      newSession: 'Agent 会开一个新会话，重新读这条对话。',
    },
    fileInputFailures: {
      imageCapability:
        '所选模型尚未配置图片输入能力，请切换已确认支持图片的模型。',
      unsupportedFormat:
        '所选模型尚未配置此格式的文件输入能力，当前也没有适用的文本提取器。请换用支持的文档格式，或已确认支持此类文件的模型。',
      formatMismatch:
        '附件的文件名与内容类型不一致，请检查文件格式后重新上传。',
      invalidInline: '附件数据无效或过大，请重新上传或使用更小的文件。',
      fileTooLarge: '单个附件大小超出限制，请使用更小的文件。',
      inputTooLarge: '会话附件总大小超出限制，请缩小文件或新建会话。',
      documentTooLarge:
        '附件提取出的文字超出限制，请拆分文档或使用更小的文件。',
      contextTooLarge: '会话附件的文字总量超出限制，请缩小文件或新建会话。',
      fileCount: '会话文件输入已超过 100 个，请新建会话。',
      nativeFileCount:
        '附件数量超出文件输入限制，请减少附件，或改用可提取文字的文档。',
      unreadable:
        '附件中没有可读取的文字。纯图片或扫描文档需要先做 OCR 文字识别。',
      extractionFailed:
        '无法提取附件文字，请检查文档是否损坏或受密码保护，然后重新上传。',
      extractionTimeout: '附件文字提取超时，请使用更小的文件或稍后重试。',
      preparationFailed: '无法准备附件，请检查文件访问权限和格式后重试。',
    },
    notice: {
      switchedToDefault:
        '已临时改用系统默认的 {{name}}，等 {{own}} 恢复后可以切回。',
      switchedToOnline:
        '{{own}} 现在没有你能用的运行环境，先由 {{name}} 回答，等 {{own}} 恢复后可以切回。',
      onlineFallbackUnavailable:
        '在线兜底 Agent 暂时无法回答（{{reason}}），这条对话仍由 {{own}} 等待可用的运行环境。',
      switchedAgent: '已切换到 {{name}}，保留此对话的历史。',
      switchedBack: '已切回 {{name}}。',
      runFailed: 'Agent 没有回复就停止了。',
      runFailedReason: 'Agent 没有回复就停止了：{{reason}}',
      runCancelled: '已请求取消。',
    },
    consultation: {
      unavailableTitle: '咨询对象不可见',
      snapshotTitle: '当时请求的对象：{{name}}',
      title: '咨询了 {{name}}',
    },
    steps: {
      thinking: '正在思考…',
      reading: '正在查 {{subject}}',
      working: '正在执行 {{subject}}',
    },
    agents: {
      personalOnly: '仅个人运行环境',
      hint: '列出已启用的 Agent，你现在用不了的会写明原因。回答跑在运行环境上，第一条回复要等运行环境领取，通常十几秒。',
      chooseFor: '选择 Agent',
      empty: '没有你可以选择的 Agent',
      none: '没有 Agent',
      unknown: '未知 Agent',
      placeholder: '选择 Agent',
      myDefault: '我的默认',
      systemDefault: '系统默认',
    },
  },
  chatProfile: {
    loadFailed: '无法加载你的 Agent 设置',
    defaultAgent: '我的默认对话 Agent',
    systemDefault: '系统默认',
    systemDefaultNamed: '系统默认（{{name}}）',
    noDefault: '还没有设置系统默认。',
    saved: '默认对话 Agent 已保存',
  },
};

export default chatZhCN;
