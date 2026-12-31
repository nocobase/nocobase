# Translation Guide

Use this guide when writing or reviewing interface text in the 12 languages NocoBase 3 ships: `en-US`, `zh-CN`, `zh-TW`, `ja-JP`, `ko-KR`, `ru-RU`, `de-DE`, `es-ES`, `fr-FR`, `id-ID`, `pt-BR` and `vi-VN`. It covers core and commercial plugins, client and server text. [Plugin internationalization](i18n.md) covers files, keys and loaders.

Aim for what a native speaker expects to read in software, not for a match with the English sentence. English defines the meaning; the target language decides the wording.

Read the shared rules, the glossary table and the section for your language; the other language sections are not needed.

## Translate a message

1. Find the key in the source code and see where it appears: button, heading, column, hint, status, error, email. The same English word often needs different translations.
2. Check who acts and on what. “Expired” in a key list describes a key; “View” may be a button, a permission or a saved view.
3. Take the terms from the glossary below, then write the sentence from scratch in the target language.
4. Read the result without the English. Rewrite anything that sounds translated.
5. Look at the page in that language when the text is new, long, or built from several parts.

## Rules for every language

- **Keep unchanged**: `{{placeholders}}`, tags, text in backticks, Markdown markers, line breaks, and tokens such as `#label` or `@stage1`. Placeholders may move within the sentence.
- **Leave in English**: product and brand names (NocoBase, Gmail, DingTalk, Claude Code), standards and formats (API, CLI, MCP, LDAP, OAuth, URL, JSON, Webhook), file names, commands, configuration keys, environment variables, IDs and code. The word around them is translated: “API key” becomes API キー.
- **Never copy English as a placeholder**: a message left in English on purpose belongs in the checker’s exception list, `scripts/i18n-kept-english.mjs` in the NocoBase source repository, with a reason. “Technical term” alone is not a reason.
- **One concept, one term**: do not vary a glossary term for style. When two concepts appear together, they must not share a word.
- **Be brief on controls**: buttons, tabs, columns and badges have little room. Shorten the wording before you abbreviate.
- **Name the action on the confirming button**: Delete, Revoke, Leave. Avoid a bare “OK” or “Yes”.
- **Errors**: say what happened, then what to do. Do not blame the reader or apologise.
- **Irreversible actions**: state the consequence plainly, then say it cannot be undone.
- **Final punctuation**: labels, buttons, statuses, short toasts and one-line empty states take none, in every language and even when the English ends with a full stop. An empty state of several sentences takes it. Full sentences in dialog descriptions, hints, errors and validation messages take it when the English does.
- **Instructions for a coding agent**: judge by the content and where it is used, not by the key. A complete prompt the reader copies into an agent addresses a tool, so use the direct form natural for that, such as German _du_ or Russian _ты_, and keep code and paths unchanged. Titles, buttons and hints around a prompt are ordinary interface text: `brief.agentPrompt` is a heading, although its name ends in `Prompt`.

### Plurals

This section applies to messages chosen by a number, whose keys end in `_one`, `_other` and so on. Supply every form the language needs:

| Languages                                            | Forms                             |
| ---------------------------------------------------- | --------------------------------- |
| `zh-CN`, `zh-TW`, `ja-JP`, `ko-KR`, `id-ID`, `vi-VN` | `_other`                          |
| `en-US`, `de-DE`                                     | `_one`, `_other`                  |
| `es-ES`, `fr-FR`, `pt-BR`                            | `_one`, `_many`, `_other`         |
| `ru-RU`                                              | `_one`, `_few`, `_many`, `_other` |

- Every form that shows the number uses `{{count}}`. The English `_one` sometimes leaves it out, so take the variables from the English `_other`: “Every day” / “Every {{count}} days” is `_other` {{count}}日ごと in Japanese and {{count}}일마다 in Korean.
- Russian `_one` also covers 21, 31 and 101, so it always needs `{{count}}`; otherwise 21 days would read as “every day”. Use Раз в {{count}} день (`_one`), Раз в {{count}} дня (`_few`, `_other`) and Раз в {{count}} дней (`_many`).
- French and Brazilian Portuguese use `_one` for 0. Add `_zero` when the singular text has no number. French keeps the singular in it (0 entrée transmise), Brazilian Portuguese takes the plural (0 entradas entregues).
- Russian `_other` is for fractions: 1,5 дня.
- Other variables stay exactly as they are and select no plural form. “Disabled automatically after {{days}} idle days” receives only `days`: do not rename it to `{{count}}`. Avoid agreement with a colon: «Ключ отключён автоматически. Дней без использования: {{days}}».
- The key decides, not the text. `transcript.inputDelivered_one` / `_other` is a plural key. `chat.transcript.inputDelivered` also contains `{{count}}` but its number is filled in later, so it has one form that must suit every number.
- A sentence with two separate numbers cannot take its plural from one of them. Put the unit before both: “Jetons : {{input}} en entrée, {{output}} en sortie”, not “{{input}} jetons en entrée”, which reads wrong for 0 and 1.
- A colon form does not replace the plural keys: when a key has plural forms, supply all of them even if their text is the same.

### Sentences built from parts

Some screens join separate messages. Read the code before translating these, and ask for one complete message per case when no wording works in every language.

| Where                                         | How it is joined                                   | Risk                                                                                                                                                                                  |
| --------------------------------------------- | -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Approvals, `center.dialog.confirm` | “Confirm: {{action}}” with the action’s title, on the button that confirms | 確認：却下 reads like a log line. Name the action alone, {{action}}, as the title and hint above already ask for confirmation |
| Approvals, `center.done` | “{{action}}: done” with the action’s title | The action may have a custom name, and Russian participles must agree with the noun. Quote the name: 「{{action}}」を実行しました, “{{action}}” 작업을 완료했습니다, Действие «{{action}}» выполнено |
| Approvals, `center.taskStatus.*` | `center.flow.personStatus`, “{{name}} {{status}}”, joins a person and the status | Russian past tense needs the person’s gender. Use an impersonal status after a colon: {{name}}: согласовано |
| Notifications, `settings.runtime.requestsPer`, `seconds`, `attempts` | Number input, “times per”, number input, “seconds” | Each unit follows the number typed before it, so it needs the plural forms without `{{count}}`; Russian uses «с» for seconds. Word order differs in Japanese and Korean                                                                                                                                             |

`center.taskStatus.cancelled` is “no longer needed”, not a cancelled request: 対応不要, 처리 불필요, Действие больше не требуется.

## Glossary

The tables give the dictionary form. Inflect and capitalise it as the sentence requires. Terms that are section titles keep the form of the title, such as the plural “Business operations”. Parentheses in the English column say which meaning the row covers.

### Meanings that are easy to confuse

- **Lease token**: the internal token that locks a delivery while a worker sends it. Never use the word for renting a home: リーストークン, 리스 토큰, служебный токен, 鎖定權杖（lease token）, internes Sperr-Token, token interno de bloqueo, jeton de verrouillage, token penguncian (lease), token interno de bloqueio.
- **Low-level (debug view)**: a view with technical detail. A literal “low level” sounds like poor quality in most languages: use the word for detailed or technical.
- **Keyboard hints**: “Open” and “Move” beside a key name are actions, not a status or a command to move an item: 開く and 移動, 열기 and 이동, Открыть and Навигация.
- **Unsaved changes in a form** are not a draft: say that the changes were not saved.
- **Withdraw, cancel, terminate**: the applicant withdraws a request that is still in approval, within the limits the flow sets; the applicant cancels a request that was returned to them, giving it up; an administrator terminates a running one. All three end the approval, but each belongs to a different state or person, so do not describe them as interchangeable.
- **Reject and return**: rejecting ends the request; returning does not. Returned to the applicant, the request is changed and submitted again. Returned to an earlier step, it continues from that step and nobody resubmits it. Use the general term for the button and wherever the target is unknown, and “Return for changes” only when the target is the applicant. For the one previous step use 前のステップに戻す / 이전 단계로 돌려보내기 / вернуть на предыдущий этап; when any earlier step may be chosen use 以前の任意のステップに戻す / 이전에 거친 단계 중 하나로 돌려보내기 / вернуть на любой из пройденных этапов.
- **Any one and everyone**: how many people must act, in approval steps and in handling steps alike. With “any one”, the first valid result decides, and it may be a rejection. With “everyone”, all must act, but one rejection ends an approval step. Do not translate either as “approval by …”.
- **Pending and queued**: “Queued” waits for the system; “Pending” usually waits for a person, so name what is awaited. Where “Pending” describes a file, a sync or a delivery the system has yet to process, use the word for waiting: 待機中, 대기 중, Ожидает.
- **Task, issue and scheduled task**: Task and Issue may share a word because they normally appear on different pages. Beside scheduled tasks or approval tasks, add the qualifier: スケジュールタスク, 예약 작업, задача по расписанию.
- **Draft**: an approval request or email that was not submitted, or a version of an approval flow that was not published. Korean uses different words.
- **Delete and remove**: deleting destroys the item; removing only takes it out of this list, group or role.
- **Revoke and cancel**: revoking a key makes it invalid for good; “Cancel” closes the dialog. They stand side by side, so they need different words.
- **Inbox**: the mail inbox and the in-app notification list are different places. German, Spanish, French, Indonesian, Brazilian Portuguese and Vietnamese may use one word for both only while they never appear together; otherwise name the notification list after notifications.
- **Owner**: the owner of a system key is the person responsible for it and receives its reminders; the owner of an agent or record possesses it.
- **Permission and licence**: “Business operations” on the Roles page means what a role may do in the business modules. It has nothing to do with a business licence.
- **Model**: always an AI model, never a sample or a fashion model.
- **Issue**: a unit of work in Studio, never a magazine issue or a problem.

### Japanese, Korean and Russian

**Access and people**

| en-US                          | zh-CN           | ja-JP                     | ko-KR             | ru-RU                    |
| ------------------------------ | --------------- | ------------------------- | ----------------- | ------------------------ |
| Role                           | 角色            | ロール                    | 역할              | роль                     |
| Permission                     | 权限            | 権限                      | 권한              | право (доступа)          |
| Permission set                 | 权限集          | 権限セット                | 권한 세트         | набор прав               |
| Assign (a role)                | 分配            | 割り当てる                | 할당              | назначить                |
| Grant (a permission)           | 授予            | 付与する                  | 부여              | предоставить             |
| Operation (what a role may do) | 操作            | 操作                      | 기능              | действие                 |
| Business operations            | 业务操作        | 業務操作                  | 업무 기능         | бизнес-операции          |
| Data scope                     | 数据范围        | データ範囲                | 데이터 범위       | область данных           |
| Default access                 | 默认访问        | 既定のアクセス範囲        | 기본 접근 범위    | доступ по умолчанию      |
| Sensitive (operation) | 敏感 | 要注意 | 주의 | повышенный риск |
| High risk (operation) | 高危 | 高リスク | 고위험 | высокий риск |
| Sharing rule                   | 共享规则        | 共有ルール                | 공유 규칙         | правило общего доступа   |
| Restriction rule               | 限制规则        | 制限ルール                | 제한 규칙         | правило ограничения      |
| Member                         | 成员            | メンバー                  | 구성원            | участник                 |
| Member of a department          | 部门成员        | 部署のメンバー            | 부서 구성원       | сотрудник отдела         |
| User                           | 用户            | ユーザー                  | 사용자            | пользователь             |
| Administrator                  | 管理员          | 管理者                    | 관리자            | администратор            |
| Owner (responsible person)     | 负责人          | 担当者                    | 담당자            | ответственный            |
| Owner (of a record or agent)   | 所有者          | 所有者                    | 소유자            | владелец                 |
| Department                     | 部门            | 部署                      | 부서              | отдел                    |
| Organization                   | 组织            | 組織                      | 조직              | организация              |
| Job title                      | 职位            | 役職                      | 직책              | должность                |
| Account                        | 账号            | アカウント                | 계정              | учётная запись           |
| Service account                | 服务账号        | サービスアカウント        | 서비스 계정       | служебная учётная запись |
| Sign in / Sign out             | 登录 / 退出登录 | サインイン / サインアウト | 로그인 / 로그아웃 | войти / выйти            |

**API keys**

| en-US             | zh-CN         | ja-JP               | ko-KR           | ru-RU                     |
| ----------------- | ------------- | ------------------- | --------------- | ------------------------- |
| API key           | API 密钥      | API キー            | API 키          | API-ключ                  |
| Personal API key  | 个人 API 密钥 | 個人 API キー       | 개인 API 키     | личный API-ключ           |
| System key        | 系统密钥      | システムキー        | 시스템 키       | системный ключ            |
| Secret            | 密钥          | シークレット        | 시크릿          | секрет                    |
| Access token      | 访问令牌      | アクセストークン    | 액세스 토큰     | токен доступа             |
| Revoke (a key)    | 撤销          | 失効させる          | 폐기            | отозвать                  |
| Rotate (a key)    | 轮换          | ローテーション      | 교체            | перевыпустить             |
| Expires / Expired | 到期 / 已过期 | 有効期限 / 期限切れ | 만료일 / 만료됨 | действует до / срок истёк |
| Never expires     | 永不过期      | 無期限              | 만료 없음       | бессрочно                 |
| Secrets key (encrypts stored secrets) | 密钥加密服务 | シークレット暗号化キー | 비밀 값 암호화 키 | ключ шифрования секретов |

**Approvals**

| en-US                                 | zh-CN       | ja-JP              | ko-KR                                | ru-RU                   |
| ------------------------------------- | ----------- | ------------------ | ------------------------------------ | ----------------------- |
| Approvals (the feature)               | 审批        | 承認               | 결재                                 | согласование            |
| Approval request                      | 审批单      | 承認申請           | 결재 문서                            | заявка                  |
| Approval flow                         | 审批流程    | 承認フロー         | 결재 프로세스 (on a request: 결재선) | маршрут согласования    |
| Applicant                             | 申请人      | 申請者             | 기안자                               | инициатор               |
| Approver                              | 审批人      | 承認者             | 결재자                               | согласующий             |
| Assignee                              | 处理人      | 担当者             | 담당자                               | исполнитель             |
| Step                                  | 节点        | ステップ           | 단계                                 | этап                    |
| Approve                               | 同意        | 承認               | 승인                                 | согласовать             |
| Reject (ends the request)             | 拒绝        | 却下               | 반려                                 | отклонить               |
| Return (any target)                   | 退回        | 差し戻し           | 돌려보내기                           | вернуть                 |
| Return for changes (to the applicant) | 退回修改    | 差し戻し           | 보완 요청                            | вернуть на доработку    |
| Withdraw (by the applicant)           | 撤回        | 取り下げ           | 회수                                 | отозвать                |
| Cancel request                        | 撤销申请    | 申請を取り消す     | 기안 취소                            | отменить заявку         |
| Terminate (by an administrator)       | 终止        | 強制終了           | 강제 종료                            | принудительно завершить |
| Transfer (a task)                     | 转交        | 担当者を変更       | 담당자 변경                          | передать                |
| Copy / CC                             | 抄送        | CC                 | 참조                                 | копия                   |
| Any one / Everyone (must respond)     | 或签 / 会签 | いずれか1人 / 全員 | 한 명만 처리 / 전원 처리             | достаточно одного / все |
| Draft (unsubmitted request or email)  | 草稿        | 下書き             | 임시 저장                            | черновик                |
| Draft (unpublished version)           | 草稿        | 下書き             | 초안                                 | черновик                |

**Notifications and mail**

| en-US                 | zh-CN    | ja-JP        | ko-KR      | ru-RU                    |
| --------------------- | -------- | ------------ | ---------- | ------------------------ |
| Notification          | 通知     | 通知         | 알림       | уведомление              |
| Channel               | 渠道     | チャネル     | 채널       | канал                    |
| Template              | 模板     | テンプレート | 템플릿     | шаблон                   |
| Recipient             | 接收人   | 受信者       | 수신자     | получатель               |
| Delivery log          | 发送记录 | 配信ログ     | 전송 기록  | журнал доставки          |
| In-app message        | 站内信   | アプリ内通知 | 앱 내 알림 | уведомление в приложении |
| Inbox (mail)          | 收件箱   | 受信トレイ   | 받은편지함 | Входящие                 |
| Inbox (notifications) | 站内信   | 通知一覧     | 알림함     | Входящие                 |
| Provider              | 服务商   | プロバイダー | 제공업체   | провайдер                |

**Agents, runs and schedules**

| en-US                     | zh-CN    | ja-JP              | ko-KR       | ru-RU                |
| ------------------------- | -------- | ------------------ | ----------- | -------------------- |
| Agent                     | Agent    | エージェント       | 에이전트    | агент                |
| Runtime                   | 运行环境 | 実行環境           | 실행 환경   | среда выполнения     |
| Skill                     | 技能     | スキル             | 스킬        | навык                |
| Prompt                    | 提示词   | プロンプト         | 프롬프트    | промпт               |
| Conversation              | 对话     | 会話               | 대화        | диалог               |
| Model service             | 模型服务 | モデルサービス     | 모델 서비스 | сервис моделей       |
| Token (usage)             | token    | トークン           | 토큰        | токен                |
| Task                      | 任务     | タスク             | 작업        | задача               |
| Schedule (scheduled task) | 定时任务 | スケジュールタスク | 예약 작업   | задача по расписанию |
| Run (one execution)       | 运行     | 実行               | 실행        | запуск               |
| Run now                   | 立即执行 | 今すぐ実行         | 지금 실행   | запустить сейчас     |
| Knowledge base            | 知识库   | ナレッジベース     | 지식 베이스 | база знаний          |
| Coding tool               | 编码工具 | コーディングツール | 코딩 도구   | инструмент разработки |
| Reasoning effort, thinking level | 推理强度 | 推論レベル         | 추론 수준   | уровень рассуждений  |
| Quota (of a coding tool)  | 额度     | 利用枠             | 할당량      | квота                |
| Chat Agent, Coding Agent (kinds of agent) | Chat Agent, Coding Agent | Chat Agent, Coding Agent | Chat Agent, Coding Agent | Chat Agent, Coding Agent |

**Building and running applications**

| en-US               | zh-CN       | ja-JP               | ko-KR        | ru-RU                          |
| ------------------- | ----------- | ------------------- | ------------ | ------------------------------ |
| Application         | 应用        | アプリケーション    | 애플리케이션 | приложение                     |
| Plugin              | 插件        | プラグイン          | 플러그인     | плагин                         |
| Deploy / Deployment | 部署        | デプロイ            | 배포         | развернуть / развёртывание     |
| Release             | 发布版本    | リリース            | 릴리스       | релиз                          |
| Publish             | 发布        | 公開                | 게시         | опубликовать                   |
| Environment         | 环境        | 環境                | 환경         | среда                          |
| Preview             | 预览        | プレビュー          | 미리 보기    | предпросмотр                   |
| Issue (Studio)      | 任务        | タスク              | 작업         | задача                         |
| Project             | 项目        | プロジェクト        | 프로젝트     | проект                         |
| Repository          | 仓库        | リポジトリ          | 저장소       | репозиторий                    |
| Backup / Restore    | 备份 / 恢复 | バックアップ / 復元 | 백업 / 복원  | резервная копия / восстановить |
| System settings     | 系统设置    | システム設定        | 시스템 설정  | настройки системы              |
| Audit log           | 审计日志    | 監査ログ            | 감사 로그    | журнал аудита                  |

**Data**

| en-US        | zh-CN  | ja-JP                       | ko-KR     | ru-RU         |
| ------------ | ------ | --------------------------- | --------- | ------------- |
| Record       | 记录   | レコード                    | 레코드    | запись        |
| Field        | 字段   | 項目 (database: フィールド) | 필드      | поле          |
| Table        | 数据表 | テーブル                    | 테이블    | таблица       |
| View (saved) | 视图   | ビュー                      | 뷰        | представление |
| Filter       | 筛选   | 絞り込み                    | 필터      | фильтр        |
| Attachment   | 附件   | 添付ファイル                | 첨부 파일 | вложение      |

**Common buttons**

| en-US                   | zh-CN       | ja-JP                          | ko-KR               | ru-RU                                                                 |
| ----------------------- | ----------- | ------------------------------ | ------------------- | --------------------------------------------------------------------- |
| Save                    | 保存        | 保存                           | 저장                | Сохранить                                                             |
| Cancel                  | 取消        | キャンセル                     | 취소                | Отмена                                                                |
| Create                  | 创建        | 作成                           | 만들기              | Создать                                                               |
| Edit                    | 编辑        | 編集                           | 편집                | Изменить                                                              |
| Delete (destroys it)    | 删除        | 削除                           | 삭제                | Удалить                                                               |
| Remove (only from here) | 移除        | 外す (a link or binding: 解除) | 제거                | Убрать                                                                |
| Discard changes         | 放弃修改    | 変更を破棄                     | 변경 사항 버리기    | Сбросить изменения                                                    |
| Refresh                 | 刷新        | 再読み込み                     | 새로 고침           | Обновить                                                              |
| Try again               | 重试        | 再試行                         | 다시 시도           | Повторить                                                             |
| Import / Export         | 导入 / 导出 | インポート / エクスポート      | 가져오기 / 내보내기 | Импортировать / Экспортировать (headings and menus: Импорт / Экспорт) |
| Enable / Disable        | 启用 / 停用 | 有効にする / 無効にする        | 활성화 / 비활성화   | Включить / Отключить                                                  |
| Actions (table column)  | 操作        | 操作                           | 관리                | Действия                                                              |

**Common statuses**

| en-US                       | zh-CN           | ja-JP          | ko-KR         | ru-RU                             |
| --------------------------- | --------------- | -------------- | ------------- | --------------------------------- |
| Enabled / Disabled          | 已启用 / 已停用 | 有効 / 無効    | 활성 / 비활성 | Включено / Отключено (standalone) |
| Running                     | 运行中          | 実行中         | 실행 중       | Выполняется                       |
| Queued                      | 排队中          | 待機中         | 대기 중       | В очереди                         |
| Pending (a person must act) | 待处理          | 対応待ち       | 처리 대기     | Ожидает действий                  |
| Succeeded / Failed          | 成功 / 失败     | 成功 / 失敗    | 성공 / 실패   | Успешно / Ошибка                  |
| Cancelled                   | 已取消          | キャンセル済み | 취소됨        | Отменено (standalone)             |
| Default                     | 默认            | 既定           | 기본값        | По умолчанию                      |
| Built-in                    | 内置            | 組み込み       | 기본 제공     | Встроенный (agrees with its noun) |

### Traditional Chinese, German, Spanish and French

**Access and people**

| en-US                          | zh-TW        | de-DE                  | es-ES                          | fr-FR                         |
| ------------------------------ | ------------ | ---------------------- | ------------------------------ | ----------------------------- |
| Role                           | 角色         | Rolle                  | rol                            | rôle                          |
| Permission                     | 權限         | Berechtigung           | permiso                        | autorisation                  |
| Permission set                 | 權限集       | Berechtigungssatz      | conjunto de permisos           | jeu d’autorisations           |
| Assign (a role)                | 指派         | zuweisen               | asignar                        | attribuer                     |
| Grant (a permission)           | 授予         | erteilen               | conceder                       | accorder                      |
| Operation (what a role may do) | 操作         | Aktion                 | acción                         | action                        |
| Business operations            | 業務操作     | Geschäftsvorgänge      | operaciones de negocio         | opérations métier             |
| Data scope                     | 資料範圍     | Datenbereich           | alcance de datos               | périmètre de données          |
| Default access                 | 預設存取範圍 | Standardzugriff        | acceso predeterminado          | accès par défaut              |
| Sharing rule                   | 共用規則     | Freigaberegel          | regla de uso compartido        | règle de partage              |
| Restriction rule               | 限制規則     | Einschränkungsregel    | regla de restricción           | règle de restriction          |
| Member                         | 成員         | Mitglied               | miembro                        | membre                        |
| User                           | 使用者       | Benutzer               | usuario                        | utilisateur                   |
| Administrator                  | 管理員       | Administrator          | administrador                  | administrateur                |
| Owner (responsible person)     | 負責人       | Verantwortliche Person | responsable                    | responsable                   |
| Owner (of a record or agent)   | 擁有者       | Eigentümer             | propietario                    | propriétaire                  |
| Department                     | 部門         | Abteilung              | departamento                   | service                       |
| Organization                   | 組織         | Organisation           | organización                   | organisation                  |
| Job title                      | 職位         | Position               | puesto                         | poste                         |
| Account                        | 帳號         | Konto                  | cuenta                         | compte                        |
| Service account                | 服務帳號     | Dienstkonto            | cuenta de servicio             | compte de service             |
| Sign in / Sign out             | 登入 / 登出  | Anmelden / Abmelden    | Iniciar sesión / Cerrar sesión | Se connecter / Se déconnecter |

**API keys**

| en-US             | zh-TW         | de-DE                      | es-ES                 | fr-FR               |
| ----------------- | ------------- | -------------------------- | --------------------- | ------------------- |
| API key           | API 金鑰      | API-Schlüssel              | clave de API          | clé API             |
| Personal API key  | 個人 API 金鑰 | persönlicher API-Schlüssel | clave de API personal | clé API personnelle |
| System key        | 系統金鑰      | Systemschlüssel            | clave del sistema     | clé système         |
| Secret            | 密鑰          | Secret                     | secreto               | secret              |
| Access token      | 存取權杖      | Zugriffstoken              | token de acceso       | jeton d’accès       |
| Revoke (a key)    | 撤銷          | widerrufen                 | revocar               | révoquer            |
| Rotate (a key)    | 輪替          | rotieren                   | rotar                 | renouveler          |
| Expires / Expired | 到期 / 已過期 | Läuft ab / Abgelaufen      | Caduca / Caducada     | Expire / Expirée    |
| Never expires     | 永不過期      | Läuft nie ab               | No caduca             | N’expire jamais     |

**Approvals**

| en-US                                 | zh-TW           | de-DE                         | es-ES                   | fr-FR                      |
| ------------------------------------- | --------------- | ----------------------------- | ----------------------- | -------------------------- |
| Approvals (the feature)               | 簽核            | Genehmigungen                 | aprobaciones            | approbations               |
| Approval request                      | 簽核單          | Genehmigungsantrag            | solicitud de aprobación | demande d’approbation      |
| Approval flow                         | 簽核流程        | Genehmigungsablauf            | flujo de aprobación     | circuit d’approbation      |
| Applicant                             | 申請人          | Antragsteller                 | solicitante             | demandeur                  |
| Approver                              | 簽核人          | Genehmigende Person           | aprobador               | approbateur                |
| Assignee                              | 處理人          | Bearbeiter                    | persona asignada        | personne chargée           |
| Step                                  | 關卡            | Schritt                       | paso                    | étape                      |
| Approve                               | 核准            | genehmigen                    | aprobar                 | approuver                  |
| Reject (ends the request)             | 駁回            | ablehnen                      | rechazar                | refuser                    |
| Return (any target)                   | 退回            | zurückgeben                   | devolver                | renvoyer                   |
| Return for changes (to the applicant) | 退回修改        | zur Überarbeitung zurückgeben | devolver para corregir  | renvoyer pour modification |
| Withdraw (by the applicant)           | 撤回            | zurückziehen                  | retirar                 | retirer                    |
| Cancel request                        | 取消申請        | Antrag stornieren             | anular la solicitud     | annuler la demande         |
| Terminate (by an administrator)       | 終止            | beenden                       | finalizar               | interrompre                |
| Transfer (a task)                     | 轉交            | übertragen                    | transferir              | transférer                 |
| Copy / CC                             | 副本            | Kopie                         | copia                   | copie                      |
| Any one / Everyone (must respond)     | 任一人 / 所有人 | Eine Person / Alle            | Cualquiera / Todos      | Une personne / Tous        |
| Draft (unsubmitted request or email)  | 草稿            | Entwurf                       | borrador                | brouillon                  |
| Draft (unpublished version)           | 草稿            | Entwurf                       | borrador                | brouillon                  |

**Notifications and mail**

| en-US                 | zh-TW    | de-DE            | es-ES                    | fr-FR                      |
| --------------------- | -------- | ---------------- | ------------------------ | -------------------------- |
| Notification          | 通知     | Benachrichtigung | notificación             | notification               |
| Channel               | 管道     | Kanal            | canal                    | canal                      |
| Template              | 範本     | Vorlage          | plantilla                | modèle                     |
| Recipient             | 收件者   | Empfänger        | destinatario             | destinataire               |
| Delivery log          | 傳送記錄 | Zustellprotokoll | registro de envíos       | journal d’envoi            |
| In-app message        | 站內通知 | In-App-Nachricht | mensaje en la aplicación | message dans l’application |
| Inbox (mail)          | 收件匣   | Posteingang      | Bandeja de entrada       | Boîte de réception         |
| Inbox (notifications) | 站內通知 | Posteingang      | Bandeja de entrada       | Boîte de réception         |
| Provider              | 供應商   | Anbieter         | proveedor                | fournisseur                |

**Agents, runs and schedules**

| en-US                     | zh-TW    | de-DE            | es-ES                | fr-FR                     |
| ------------------------- | -------- | ---------------- | -------------------- | ------------------------- |
| Agent                     | Agent    | Agent            | agente               | agent                     |
| Runtime                   | 執行環境 | Laufzeitumgebung | entorno de ejecución | environnement d’exécution |
| Skill                     | 技能     | Skill            | habilidad            | compétence                |
| Prompt                    | 提示詞   | Prompt           | prompt               | prompt                    |
| Conversation              | 對話     | Unterhaltung     | conversación         | conversation              |
| Model service             | 模型服務 | Modelldienst     | servicio de modelos  | service de modèles        |
| Token (usage)             | Token    | Token            | token                | jeton                     |
| Task                      | 任務     | Aufgabe          | tarea                | tâche                     |
| Schedule (scheduled task) | 排程任務 | geplante Aufgabe | tarea programada     | tâche planifiée           |
| Run (one execution)       | 執行     | Ausführung       | ejecución            | exécution                 |
| Run now                   | 立即執行 | Jetzt ausführen  | Ejecutar ahora       | Exécuter maintenant       |
| Knowledge base            | 知識庫   | Wissensdatenbank | base de conocimiento | base de connaissances     |

**Building and running applications**

| en-US               | zh-TW       | de-DE                          | es-ES                          | fr-FR                  |
| ------------------- | ----------- | ------------------------------ | ------------------------------ | ---------------------- |
| Application         | 應用程式    | Anwendung                      | aplicación                     | application            |
| Plugin              | 外掛        | Plugin                         | plugin                         | plugin                 |
| Deploy / Deployment | 部署        | bereitstellen / Bereitstellung | desplegar / despliegue         | déployer / déploiement |
| Release             | 發行版本    | Release                        | versión                        | version                |
| Publish             | 發布        | veröffentlichen                | publicar                       | publier                |
| Environment         | 環境        | Umgebung                       | entorno                        | environnement          |
| Preview             | 預覽        | Vorschau                       | vista previa                   | aperçu                 |
| Issue (Studio)      | 任務        | Aufgabe                        | tarea                          | tâche                  |
| Project             | 專案        | Projekt                        | proyecto                       | projet                 |
| Repository          | 儲存庫      | Repository                     | repositorio                    | dépôt                  |
| Backup / Restore    | 備份 / 還原 | Sicherung / Wiederherstellen   | copia de seguridad / restaurar | sauvegarde / restaurer |
| System settings     | 系統設定    | Systemeinstellungen            | Configuración del sistema      | Paramètres système     |
| Audit log           | 稽核記錄    | Audit-Protokoll                | registro de auditoría          | journal d’audit        |

**Data**

| en-US        | zh-TW  | de-DE     | es-ES           | fr-FR          |
| ------------ | ------ | --------- | --------------- | -------------- |
| Record       | 記錄   | Datensatz | registro        | enregistrement |
| Field        | 欄位   | Feld      | campo           | champ          |
| Table        | 資料表 | Tabelle   | tabla           | table          |
| View (saved) | 檢視   | Ansicht   | vista           | vue            |
| Filter       | 篩選   | Filter    | filtro          | filtre         |
| Attachment   | 附件   | Anhang    | archivo adjunto | pièce jointe   |

**Common buttons**

| en-US                   | zh-TW       | de-DE                     | es-ES                | fr-FR                        |
| ----------------------- | ----------- | ------------------------- | -------------------- | ---------------------------- |
| Save                    | 儲存        | Speichern                 | Guardar              | Enregistrer                  |
| Cancel                  | 取消        | Abbrechen                 | Cancelar             | Annuler                      |
| Create                  | 建立        | Erstellen                 | Crear                | Créer                        |
| Edit                    | 編輯        | Bearbeiten                | Editar               | Modifier                     |
| Delete (destroys it)    | 刪除        | Löschen                   | Eliminar             | Supprimer                    |
| Remove (only from here) | 移除        | Entfernen                 | Quitar               | Retirer                      |
| Discard changes         | 捨棄變更    | Änderungen verwerfen      | Descartar cambios    | Abandonner les modifications |
| Refresh                 | 重新整理    | Aktualisieren             | Actualizar           | Actualiser                   |
| Try again               | 重試        | Erneut versuchen          | Reintentar           | Réessayer                    |
| Import / Export         | 匯入 / 匯出 | Importieren / Exportieren | Importar / Exportar  | Importer / Exporter          |
| Enable / Disable        | 啟用 / 停用 | Aktivieren / Deaktivieren | Activar / Desactivar | Activer / Désactiver         |
| Actions (table column)  | 操作        | Aktionen                  | Acciones             | Actions                      |

**Common statuses**

| en-US                       | zh-TW           | de-DE                        | es-ES                  | fr-FR              |
| --------------------------- | --------------- | ---------------------------- | ---------------------- | ------------------ |
| Enabled / Disabled          | 已啟用 / 已停用 | Aktiviert / Deaktiviert      | Activado / Desactivado | Activé / Désactivé |
| Running                     | 執行中          | Wird ausgeführt              | En ejecución           | En cours           |
| Queued                      | 排隊中          | In Warteschlange             | En cola                | En file d’attente  |
| Pending (a person must act) | 待處理          | Ausstehend                   | Pendiente              | En attente         |
| Succeeded / Failed          | 成功 / 失敗     | Erfolgreich / Fehlgeschlagen | Correcto / Error       | Réussi / Échec     |
| Cancelled                   | 已取消          | Abgebrochen                  | Cancelado              | Annulé             |
| Default                     | 預設            | Standard                     | Predeterminado         | Par défaut         |
| Built-in                    | 內建            | Integriert                   | Integrado              | Intégré            |

### Indonesian, Brazilian Portuguese and Vietnamese

**Access and people**

| en-US                          | id-ID             | pt-BR                     | vi-VN                     |
| ------------------------------ | ----------------- | ------------------------- | ------------------------- |
| Role                           | peran             | papel                     | vai trò                   |
| Permission                     | izin              | permissão                 | quyền                     |
| Permission set                 | set izin          | conjunto de permissões    | bộ quyền                  |
| Assign (a role)                | tetapkan          | atribuir                  | gán                       |
| Grant (a permission)           | berikan           | conceder                  | cấp                       |
| Operation (what a role may do) | tindakan          | ação                      | thao tác                  |
| Business operations            | operasi bisnis    | operações de negócio      | thao tác nghiệp vụ        |
| Data scope                     | cakupan data      | escopo de dados           | phạm vi dữ liệu           |
| Default access                 | akses bawaan      | acesso padrão             | phạm vi truy cập mặc định |
| Sharing rule                   | aturan berbagi    | regra de compartilhamento | quy tắc chia sẻ           |
| Restriction rule               | aturan pembatasan | regra de restrição        | quy tắc hạn chế           |
| Member                         | anggota           | membro                    | thành viên                |
| User                           | pengguna          | usuário                   | người dùng                |
| Administrator                  | administrator     | administrador             | quản trị viên             |
| Owner (responsible person)     | penanggung jawab  | responsável               | người phụ trách           |
| Owner (of a record or agent)   | pemilik           | proprietário              | chủ sở hữu                |
| Department                     | departemen        | departamento              | phòng ban                 |
| Organization                   | organisasi        | organização               | tổ chức                   |
| Job title                      | jabatan           | cargo                     | chức vụ                   |
| Account                        | akun              | conta                     | tài khoản                 |
| Service account                | akun layanan      | conta de serviço          | tài khoản dịch vụ         |
| Sign in / Sign out             | Masuk / Keluar    | Entrar / Sair             | Đăng nhập / Đăng xuất     |

**API keys**

| en-US             | id-ID                          | pt-BR                | vi-VN                    |
| ----------------- | ------------------------------ | -------------------- | ------------------------ |
| API key           | kunci API                      | chave de API         | khóa API                 |
| Personal API key  | kunci API pribadi              | chave de API pessoal | khóa API cá nhân         |
| System key        | kunci sistem                   | chave do sistema     | khóa hệ thống            |
| Secret            | rahasia                        | segredo              | khóa bí mật              |
| Access token      | token akses                    | token de acesso      | mã truy cập              |
| Revoke (a key)    | cabut                          | revogar              | thu hồi                  |
| Rotate (a key)    | rotasi                         | rotacionar           | xoay vòng                |
| Expires / Expired | Kedaluwarsa pada / Kedaluwarsa | Expira em / Expirada | Hết hạn vào / Đã hết hạn |
| Never expires     | Tidak pernah kedaluwarsa       | Nunca expira         | Không hết hạn            |

**Approvals**

| en-US                                 | id-ID                   | pt-BR                    | vi-VN                     |
| ------------------------------------- | ----------------------- | ------------------------ | ------------------------- |
| Approvals (the feature)               | persetujuan             | aprovações               | phê duyệt                 |
| Approval request                      | pengajuan persetujuan   | solicitação de aprovação | yêu cầu phê duyệt         |
| Approval flow                         | alur persetujuan        | fluxo de aprovação       | quy trình phê duyệt       |
| Applicant                             | pemohon                 | solicitante              | người đề nghị             |
| Approver                              | penyetuju               | aprovador                | người duyệt               |
| Assignee                              | penanggung jawab        | pessoa designada         | người xử lý               |
| Step                                  | langkah                 | etapa                    | bước                      |
| Approve                               | setujui                 | aprovar                  | phê duyệt                 |
| Reject (ends the request)             | tolak                   | rejeitar                 | từ chối                   |
| Return (any target)                   | kembalikan              | devolver                 | trả lại                   |
| Return for changes (to the applicant) | kembalikan untuk revisi | devolver para ajustes    | trả lại để chỉnh sửa      |
| Withdraw (by the applicant)           | tarik kembali           | retirar                  | rút lại                   |
| Cancel request                        | batalkan pengajuan      | cancelar a solicitação   | hủy yêu cầu               |
| Terminate (by an administrator)       | hentikan                | encerrar                 | chấm dứt                  |
| Transfer (a task)                     | alihkan                 | transferir               | chuyển giao               |
| Copy / CC                             | tembusan                | cópia                    | đồng gửi                  |
| Any one / Everyone (must respond)     | Salah satu / Semua      | Qualquer um / Todos      | Một người bất kỳ / Tất cả |
| Draft (unsubmitted request or email)  | draf                    | rascunho                 | bản nháp                  |
| Draft (unpublished version)           | draf                    | rascunho                 | bản nháp                  |

**Notifications and mail**

| en-US                 | id-ID                | pt-BR                  | vi-VN                    |
| --------------------- | -------------------- | ---------------------- | ------------------------ |
| Notification          | notifikasi           | notificação            | thông báo                |
| Channel               | saluran              | canal                  | kênh                     |
| Template              | templat              | modelo                 | mẫu                      |
| Recipient             | penerima             | destinatário           | người nhận               |
| Delivery log          | log pengiriman       | registro de envios     | nhật ký gửi              |
| In-app message        | pesan dalam aplikasi | mensagem no aplicativo | thông báo trong ứng dụng |
| Inbox (mail)          | Kotak masuk          | Caixa de entrada       | Hộp thư đến              |
| Inbox (notifications) | Kotak masuk          | Caixa de entrada       | Hộp thư                  |
| Provider              | penyedia             | provedor               | nhà cung cấp             |

**Agents, runs and schedules**

| en-US                     | id-ID              | pt-BR                | vi-VN            |
| ------------------------- | ------------------ | -------------------- | ---------------- |
| Agent                     | agen               | agente               | tác nhân         |
| Runtime                   | lingkungan runtime | ambiente de execução | môi trường chạy  |
| Skill                     | keterampilan       | habilidade           | kỹ năng          |
| Prompt                    | prompt             | prompt               | câu lệnh         |
| Conversation              | percakapan         | conversa             | cuộc trò chuyện  |
| Model service             | layanan model      | serviço de modelos   | dịch vụ mô hình  |
| Token (usage)             | token              | token                | token            |
| Task                      | tugas              | tarefa               | tác vụ           |
| Schedule (scheduled task) | tugas terjadwal    | tarefa agendada      | tác vụ theo lịch |
| Run (one execution)       | eksekusi           | execução             | lần chạy         |
| Run now                   | Jalankan sekarang  | Executar agora       | Chạy ngay        |
| Knowledge base            | basis pengetahuan  | base de conhecimento | cơ sở tri thức   |

**Building and running applications**

| en-US               | id-ID               | pt-BR                    | vi-VN               |
| ------------------- | ------------------- | ------------------------ | ------------------- |
| Application         | aplikasi            | aplicação                | ứng dụng            |
| Plugin              | plugin              | plugin                   | plugin              |
| Deploy / Deployment | deploy / deployment | implantar / implantação  | triển khai          |
| Release             | rilis               | versão                   | bản phát hành       |
| Publish             | terbitkan           | publicar                 | xuất bản            |
| Environment         | lingkungan          | ambiente                 | môi trường          |
| Preview             | pratinjau           | pré-visualização         | xem trước           |
| Issue (Studio)      | tugas               | tarefa                   | công việc           |
| Project             | proyek              | projeto                  | dự án               |
| Repository          | repositori          | repositório              | kho mã nguồn        |
| Backup / Restore    | cadangan / pulihkan | backup / restaurar       | sao lưu / khôi phục |
| System settings     | Pengaturan sistem   | Configurações do sistema | Cài đặt hệ thống    |
| Audit log           | log audit           | log de auditoria         | nhật ký kiểm tra    |

**Data**

| en-US        | id-ID    | pt-BR        | vi-VN        |
| ------------ | -------- | ------------ | ------------ |
| Record       | catatan  | registro     | bản ghi      |
| Field        | bidang   | campo        | trường       |
| Table        | tabel    | tabela       | bảng         |
| View (saved) | tampilan | visualização | chế độ xem   |
| Filter       | filter   | filtro       | bộ lọc       |
| Attachment   | lampiran | anexo        | tệp đính kèm |

**Common buttons**

| en-US                   | id-ID                  | pt-BR                | vi-VN       |
| ----------------------- | ---------------------- | -------------------- | ----------- |
| Save                    | Simpan                 | Salvar               | Lưu         |
| Cancel                  | Batal                  | Cancelar             | Hủy         |
| Create                  | Buat                   | Criar                | Tạo         |
| Edit                    | Edit                   | Editar               | Chỉnh sửa   |
| Delete (destroys it)    | Hapus                  | Excluir              | Xóa         |
| Remove (only from here) | Keluarkan              | Remover              | Gỡ bỏ       |
| Discard changes         | Buang perubahan        | Descartar alterações | Bỏ thay đổi |
| Refresh                 | Muat ulang             | Atualizar            | Làm mới     |
| Try again               | Coba lagi              | Tentar novamente     | Thử lại     |
| Import / Export         | Impor / Ekspor         | Importar / Exportar  | Nhập / Xuất |
| Enable / Disable        | Aktifkan / Nonaktifkan | Ativar / Desativar   | Bật / Tắt   |
| Actions (table column)  | Tindakan               | Ações                | Thao tác    |

**Common statuses**

| en-US                       | id-ID             | pt-BR                | vi-VN                 |
| --------------------------- | ----------------- | -------------------- | --------------------- |
| Enabled / Disabled          | Aktif / Nonaktif  | Ativado / Desativado | Đã bật / Đã tắt       |
| Running                     | Sedang berjalan   | Em execução          | Đang chạy             |
| Queued                      | Dalam antrean     | Na fila              | Đang xếp hàng         |
| Pending (a person must act) | Menunggu tindakan | Pendente             | Chờ xử lý             |
| Succeeded / Failed          | Berhasil / Gagal  | Concluído / Falhou   | Thành công / Thất bại |
| Cancelled                   | Dibatalkan        | Cancelado            | Đã hủy                |
| Default                     | Bawaan            | Padrão               | Mặc định              |
| Built-in                    | Bawaan sistem     | Integrado            | Tích hợp sẵn          |

## Japanese (`ja-JP`)

**Tone**: polite です・ます in sentences. Labels, buttons, columns and statuses are nouns or short verb phrases without です.

- **Buttons**: a noun for common actions (保存, 削除, 編集). With an object, use object + を + noun without する when the verb is a noun plus する (キーを作成, 担当者を変更). Other verbs keep their dictionary form: 申請を取り消す, 失効させる, 外す, 有効にする.
- **Empty states**: one line without 。: API キーはまだありません.
- **Questions**: 〜しますか？ Instructions: 〜してください. Results: 〜しました. Failures: 〜できませんでした.
- **Subject**: leave it out. Do not write あなた; use 自分 or 本人 when the person matters.
- **Passive**: prefer the plain result (ドキュメントを作成しました) to a translated passive (ドキュメントが作成されました).
- **Avoid**: これにより, それら, 彼ら, 〜することができます. They nearly always mark a sentence translated word for word.
- **Katakana**: keep the long vowel (ユーザー, サーバー, フォルダー, プロバイダー). Do not put spaces inside a compound.
- **Spacing**: one half-width space between Japanese and Latin words (API キー). None between a number or number placeholder and what it counts: 1つ, {{count}}件, {{count}}日ごと. None next to 「」, （） or punctuation. Put 「」 around a name placeholder.
- **Punctuation**: full-width 。、？：（）, and 「」 around names. A label and its value take a full-width colon: 最終通信：{{time}}.
- **Counters**: 件 for records, runs and requests, 人 for people, 個 or つ for things.

**Word choices**

- **Sign in** is サインイン, not ログイン.
- **Default** is 既定 and a default value is 既定値, not デフォルト.
- **Department** is 部署, not 部門. **Deployment** is デプロイ; 部署 never means deployment in Japanese.
- **Status** is 状態, not ステータス.
- **Pending** is never 保留中, which means somebody put it on hold. Name what is awaited: 対応待ち, 承認待ち for an approval, レビュー待ち for a review, 承諾待ち for an invitation; 待機中 when the system is waiting.
- **Refresh** is 再読み込み. 更新 is updating data or a version.
- **Remove** is 外す for members, roles and tags, and 解除 for a link or binding.
- **Schedule** alone (スケジュール) is only the time plan; the scheduled task is スケジュールタスク.
- **In-app notification list** is 通知一覧. 受信トレイ is only the mail inbox, and 受信箱 reads as a mailbox translated from Chinese.
- **Email**: メールアドレス for the address, メール for the message.
- **Revoke** is 失効させる for keys and 取り消す for invitations.
- **Field** is 項目 in business forms and フィールド in the database pages.

**Examples**

| Where                             | English                                                                         | Translation                                                                                        |
| --------------------------------- | ------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Button                            | Create key                                                                      | キーを作成                                                                                         |
| Confirmation                      | Delete “{{name}}”? Members will lose the permissions granted only by this role. | ロール「{{name}}」を削除しますか？このロールでのみ付与されていた権限は失われます。                 |
| Result message                    | Key revoked                                                                     | キーを失効させました                                                                               |
| Load error                        | Could not load. Try again.                                                      | 読み込めませんでした。もう一度お試しください。                                                     |
| Validation                        | Choose at least one permission.                                                 | 権限を1つ以上選択してください。                                                                    |
| Empty state                       | You have no API keys yet.                                                       | API キーはまだありません                                                                           |
| Empty approval list               | Nothing is waiting for you                                                      | 対応待ちの申請はありません                                                                         |
| Hint under a field                | Rotate it before it expires; rotating keeps its identity and permissions.       | 有効期限が切れる前にローテーションしてください。サービスアカウントと権限はそのまま引き継がれます。 |
| Page description                  | Set what each role can open and do, and the data it can see.                    | ロールごとに、開けるページ、実行できる操作、閲覧できるデータを設定します。                         |
| Irreversible consequence          | Whatever uses this key stops working at once. This cannot be undone.            | このキーを使っている連携はすぐに動作しなくなります。この操作は元に戻せません。                     |
| Explanation in an approval dialog | Withdrawing ends the approval. Start it again if you need to.                   | 取り下げると、この申請は終了します。必要な場合は、あらためて申請してください。                     |
| Reason for a refusal              | Only a person may do this; an API key never can.                                | この操作は API キーでは実行できません。ユーザー本人が行ってください。                              |

**Mistakes to avoid**

These translations were found in the packs and replaced or due to be. They show what a literal translation gets wrong.

| Key                                               | English                                 | Mistake                                    | Use                                         | Why                                                                                                               |
| ------------------------------------------------- | --------------------------------------- | ------------------------------------------ | ------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Authorization, `sections.business`                | Business operations                     | 営業許可                                   | 業務操作                                    | Means a business licence                                                                                          |
| Agents, `skills.import`                           | Import                                  | 輸入                                       | インポート                                  | Means importing goods                                                                                             |
| Agents, `runtimes.policy.title`                   | Local policy                            | 地域政策                                   | ローカルポリシー                            | Means a government’s regional policy                                                                              |
| Agents, `transcript.inputDelivered_other`         | {{count}} inputs delivered to the agent | {{count}} 入力がAgentに配信されました      | エージェントに{{count}}件の入力が届きました | No counter. Japanese uses only `_other`; its unused `_one`, 代理店に納品, means goods delivered to a sales agency |
| Agents, `usage.groups.person`                     | Woken by                                | 目覚めたのは                               | 起動ユーザー                                | Literal: “the one who woke up was”                                                                                |
| Agents, `runtimes.lastSeen`                       | Last seen {{time}}                      | 最後に見た {{time}}                        | 最終通信：{{time}}                          | Literal: somebody looked at it. Later requests can also refresh the time, so it is not when the runtime connected                         |
| Agents, `runs.attempt`                            | attempt {{attempt}} of {{max}}          | {{attempt}} の {{max}} を試みます          | 全{{max}}回中{{attempt}}回目                | The sentence has no meaning                                                                                       |
| Agents, `brief.agentPrompt`                       | Agent prompt (written by you)           | エージェント プロンプト (あなたが作成した) | エージェントのプロンプト（自分で作成）      | Uses あなた, a space inside the compound and half-width parentheses                                               |
| Files, `files.status.pending`                     | Pending                                 | 保留中                                     | 待機中                                      | Means put on hold; the file is waiting for the system                                                             |
| Knowledge, `knowledge.proposals.statuses.pending` | Pending                                 | 保留中                                     | レビュー待ち                                | Means put on hold; the proposal waits for a reviewer                                                              |
| Schedules, `tasks.columns.task`                   | Task and owner                          | タスクと所有者                             | スケジュールタスクと範囲                    | The column shows the task and its scope, never an owner                                                           |

## Korean (`ko-KR`)

**Tone**: formal 합니다 style. Labels, buttons and statuses are nouns.

- **Statements and results**: 〜합니다, 〜했습니다.
- **Confirmations**: 〜하시겠습니까?, not 〜할까요?, which belongs to the 해요 style and clashes with the 합니다 sentence after it.
- **Errors, validation and requests**: 〜해 주세요 (다시 시도해 주세요).
- **Guidance through steps**: 〜하세요. This and 〜해 주세요 are the only 해요 forms in use; avoid the stiff 하십시오.
- **Conditions**: 필요한 경우, not 필요하면.
- **Empty states**: 등록된 … 없습니다, on one line without a full stop. Do not carry over “yet” as 아직.
- **Subject**: leave it out. Never write 당신; use 내 or 본인 when the person matters.
- **Particles after a placeholder**: 을/를, 이/가 and 은/는 depend on the last sound of the value. Put a noun after it instead: “{{name}}” 역할을 삭제하시겠습니까? Write 을(를) only when no noun fits.
- **Order**: the condition or purpose comes first and the action last: 연결을 테스트하려면 모델을 선택하세요.
- **Failures**: 〜하지 못했습니다 when an attempt failed, 〜할 수 없습니다 when it is not possible or allowed.
- **Avoid**: 그들, 그것, 〜에 의해, and doubled passives such as 〜되어집니다.
- **Reasoning effort** and **thinking level** are both 추론 수준. Never 사고 수준: 사고 reads as an accident first. 생각하는 중… stays for a model that is thinking.
- **Spacing**: follow standard word spacing. Counters attach to digits and placeholders: {{count}}개, 30일. Particles attach directly to Latin words: API 키로, config.yml에서.
- **Quotation marks**: “ ” around names, not 「 」.

**Word choices**

- **Approvals** use the vocabulary of Korean e-approval systems: 결재 for the process, 기안자 for the applicant, 승인 and 반려 for approve and reject, 회수 for withdraw, 참조 for CC. Approving an agent’s tool call is 승인, not 결재.
- **Return** is 돌려보내기, and 보완 요청 only when the request goes back to the applicant for changes. 반려 already means reject, so using it here would mislead approvers.
- **Approval flow** is 결재 프로세스 for the process an administrator designs, and 결재선 for the line of approvers shown on a request.
- **The kind of request** an applicant picks from a list or a filter is 결재 양식, not 결재 프로세스: the applicant chooses a form, the administrator designs a process.
- **Any one / Everyone** is 한 명만 처리 / 전원 처리, in approval and handling steps alike. Do not use 승인 here: the first decision can be a rejection, and a single rejection ends an approval step even in “Everyone” mode. 응답 sounds like a survey or a reply to a message.
- **Draft** is 임시 저장 for an unsubmitted request or email and 초안 for an unpublished version of a flow.
- **Pending** is 처리 대기, 결재 대기 for an approval, 검토 대기 for a review, 수락 대기 for an invitation; 대기 중 when the system is waiting.
- **Revoke** is 폐기 for keys. 취소 is the Cancel button in the same dialog.
- **작업** is only a Task or Issue, and scheduled tasks are 예약 작업. The Actions column is 관리 on every page, an operation a role may do is 기능, and Business operations is 업무 기능. The fixed sentence 이 작업은 되돌릴 수 없습니다 stays.
- **Create** is 만들기 on buttons and 만들었습니다 in results; use 생성 in compounds such as 생성일.
- **Member** is 구성원, not 멤버. **Provider** is 제공업체, not 제공자 or 공급자.
- **In-app notification list** is 알림함. 받은편지함 is only the mail inbox.

**Examples**

| Where                             | English                                                                         | Translation                                                                           |
| --------------------------------- | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| Button                            | Create key                                                                      | 키 만들기                                                                             |
| Confirmation                      | Delete “{{name}}”? Members will lose the permissions granted only by this role. | “{{name}}” 역할을 삭제하시겠습니까? 구성원은 이 역할로만 부여받은 권한을 더 이상 사용할 수 없습니다. |
| Result message                    | Key revoked                                                                     | 키를 폐기했습니다                                                                     |
| Load error                        | Could not load. Try again.                                                      | 불러오지 못했습니다. 다시 시도해 주세요.                                              |
| Validation                        | Choose at least one permission.                                                 | 권한을 하나 이상 선택해 주세요.                                                       |
| Empty state                       | You have no API keys yet.                                                       | 등록된 API 키가 없습니다                                                              |
| Empty approval list               | Nothing is waiting for you                                                      | 처리할 문서가 없습니다                                                                |
| Hint under a field                | Rotate it before it expires; rotating keeps its identity and permissions.       | 만료되기 전에 키를 교체하세요. 교체해도 서비스 계정과 권한은 그대로 유지됩니다.       |
| Page description                  | Set what each role can open and do, and the data it can see.                    | 역할별로 열 수 있는 페이지, 사용할 수 있는 기능, 볼 수 있는 데이터를 설정합니다.      |
| Irreversible consequence          | Whatever uses this key stops working at once. This cannot be undone.            | 이 키를 사용하는 연동이 즉시 중단됩니다. 이 작업은 되돌릴 수 없습니다.                |
| Explanation in an approval dialog | Withdrawing ends the approval. Start it again if you need to.                   | 회수하면 결재가 종료됩니다. 필요한 경우 다시 기안해 주세요.                           |
| Reason for a refusal              | Only a person may do this; an API key never can.                                | 이 기능은 사용자만 직접 사용할 수 있으며 API 키로는 사용할 수 없습니다.                          |

**Mistakes to avoid**

These translations were found in the packs and replaced or due to be.

| Key                                 | English                            | Mistake                            | Use                                      | Why                                                                                   |
| ----------------------------------- | ---------------------------------- | ---------------------------------- | ---------------------------------------- | ------------------------------------------------------------------------------------- |
| Agents, `usage.groups.person`       | Woken by                           | 깨운 사람                          | 실행자                                   | Literal: the person who woke somebody up                                              |
| Agents, `runtimes.revoke.title`     | Revoke the credential of {{name}}? | {{name}}의 자격 증명을 취소할까요? | “{{name}}”의 자격 증명을 폐기하시겠습니까? | Keep 자격 증명: the credential is revoked, not the runtime                            |
| Agents, `runtimes.revoke.confirm`   | Revoke                             | 취소                               | 폐기                                     | Same word as the Cancel button                                                        |
| Agents, `brief.agentPrompt`         | Agent prompt (written by you)      | Agent 프롬프트(직접 작성)          | 에이전트 프롬프트(직접 작성)             | Agent is 에이전트                                                                     |
| Schedules, `tasks.columns.*`        | Task and owner … Actions           | 작업 및 소유자 … 작업              | 예약 작업 및 범위 … 관리                 | Two columns appear to have the same name, and the first shows a scope, never an owner |
| In-app notifications, `inbox.title` | Inbox                              | 받은편지함                         | 알림함                                   | Reads as a mail inbox                                                                 |
| Agents, `agents.detail.discard`     | Discard changes                    | 변경 사항 취소                     | 변경 사항 버리기                         | Unclear beside 취소                                                                   |

## Russian (`ru-RU`)

**Tone**: neutral and businesslike. Address the reader as вы in lower case, and only when needed. No “пожалуйста”, and no “Вы уверены, что…”: ask directly, as in «Удалить роль?».

- **Buttons**: a perfective infinitive (Сохранить, Создать ключ, Отозвать, Импортировать), never an imperative. The one noun is the customary Отмена; menu entries and headings may be nouns (Импорт, Экспорт).
- **Headings, menus and columns**: nouns in sentence case (Права доступа, not Права Доступа).
- **Instructions**: the imperative (Выберите роль).
- **Failures**: start with «Не удалось…» and an infinitive.
- **Agreement**: a status agrees with its noun: ключ отозван, роль удалена, приглашение отозвано. The neuter (Включено, Отменено) is only for a standalone status whose noun is unknown; otherwise write Ключ отключён, Заявка отменена. Built-in agrees too: встроенная роль, встроенное правило.
- **People**: do not guess gender or write «удалил(а)». Use a noun or a colon: «Удаление: {{name}}», «Кто пригласил: {{name}}».
- **Placeholders do not decline**: put a noun before them, роль «{{name}}», and use a colon for people: «Получатель: {{name}}», not «пользователю {{name}}», which still asks for a declined name.
- **Counts**: use the four plural forms, or avoid agreement with a colon: «Выбрано: {{count}}». A plural key still needs all four.
- **Empty states**: one line without a full stop. «У вас пока нет…» is only for personal pages; on shared or system pages write «API-ключей пока нет».
- **Verbs over noun chains**: «Чтобы изменить роль, …», not «Для осуществления изменения роли…». Avoid является and данный.
- **Spelling and quotation marks**: always write ё (учётная, ещё, включён). Use «ёлочки», and an em dash with spaces: только пользователь — через API-ключ.
- **Length**: Russian is often longer than English. Check buttons, tabs and column headers on the page, and shorten before accepting a truncated label.

**Word choices**

- **Permission** is право, and the heading is «Права доступа». Do not alternate with разрешение.
- **Sensitive** operations are «Повышенный риск», one step below «Высокий риск». «Чувствительный» describes data, not an action, and reads as a literal translation beside “Reset password”.
- **Account** is учётная запись, not аккаунт. **Provider** is провайдер, not поставщик.
- **Approvals** use согласование, согласовать and отклонить, as Russian document systems do. Return is «Вернуть», and «Вернуть на доработку» only when the request goes back to the applicant. Terminate is «Принудительно завершить». Approving an agent’s tool call is «Разрешить».
- **The kind of request** an applicant picks from a list or a filter is «вид заявки»; «маршрут согласования» is what the administrator sets up.
- **Prompt** is промпт. Запрос means a request and is misleading beside API requests.
- **Conversation** with an agent is диалог. Разговор suggests a spoken conversation, and беседа a group chat.
- **Discard changes** is «Сбросить изменения». The same message often serves both the button beside Save and the dialog for leaving the page, and «Не сохранять» makes no sense beside Save. Use «Не сохранять» only for a key that appears solely in that dialog. «Отменить изменения» looks like «Отмена».
- **Any one / Everyone** is «Достаточно одного» / «Все». Любой один doubles the meaning.
- **Pending** is «Ожидает действий», «На согласовании» for an approval, «На рассмотрении» for a review, «Ожидает принятия» for an invitation, and «Ожидает» when the system is waiting. «В очереди» is only Queued.
- **Email**: «электронная почта» for the address or channel, «письмо» for the message.

**Examples**

| Where                             | English                                                                         | Translation                                                                                  |
| --------------------------------- | ------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Button                            | Create key                                                                      | Создать ключ                                                                                 |
| Confirmation                      | Delete “{{name}}”? Members will lose the permissions granted only by this role. | Удалить роль «{{name}}»? Участники потеряют права, предоставленные только этой ролью.        |
| Result message                    | Key revoked                                                                     | Ключ отозван                                                                                 |
| Load error                        | Could not load. Try again.                                                      | Не удалось загрузить данные. Повторите попытку.                                              |
| Validation                        | Choose at least one permission.                                                 | Выберите хотя бы одно право.                                                                 |
| Empty state                       | You have no API keys yet.                                                       | У вас пока нет API-ключей                                                                    |
| Empty approval list               | Nothing is waiting for you                                                      | Нет заявок, требующих ваших действий                                                         |
| Hint under a field                | Rotate it before it expires; rotating keeps its identity and permissions.       | Перевыпустите ключ до истечения срока: служебная учётная запись и права не изменятся.        |
| Page description                  | Set what each role can open and do, and the data it can see.                    | Настройте для каждой роли доступные страницы, действия и данные.                             |
| Irreversible consequence          | Whatever uses this key stops working at once. This cannot be undone.            | Интеграции, использующие этот ключ, сразу перестанут работать. Отменить это действие нельзя. |
| Explanation in an approval dialog | Withdrawing ends the approval. Start it again if you need to.                   | После отзыва согласование завершится. При необходимости отправьте заявку заново.             |
| Reason for a refusal              | Only a person may do this; an API key never can.                                | Это действие может выполнить только пользователь — через API-ключ оно недоступно.            |

**Mistakes to avoid**

These translations were found in the packs and replaced or due to be.

| Key                                  | English                                   | Mistake                                       | Use                                                            | Why                                                             |
| ------------------------------------ | ----------------------------------------- | --------------------------------------------- | -------------------------------------------------------------- | --------------------------------------------------------------- |
| Agents, `usage.groups.person`        | Woken by                                  | Кто разбудил                                  | Инициатор запуска                                              | Literal: who woke somebody up. Кто запустил suits a detail page |
| Agents, `skills.editor.write`        | Write                                     | Текст                                         | Редактор                                                       | A tab for editing, beside a preview                             |
| Agents, `brief.agentPrompt`          | Agent prompt (written by you)             | Запрос Agent (написан вами)                   | Промпт агента (ваш текст)                                      | Запрос reads as a request; Agent is not inflected               |
| Schedules, `tasks.columns.task`      | Task and owner                            | Задача и владелец                             | Задача и область                                               | The column shows the task and its scope, never an owner         |
| Agents, `envVars.auditAction.delete` | deleted                                   | удалил(а)                                     | удаление                                                       | Guesses the person’s gender                                     |
| API keys, `rules.reason.locked`      | Locked by the deployment (config.locked). | Заблокировано развертыванием (config.locked). | Изменение запрещено настройками развёртывания (config.locked). | Literal, and ё is missing                                       |

## Other languages

### English (`en-US`)

English is the source for the other 11 languages. Use sentence case, short sentences and plain verbs. Give a word one meaning per screen, and do not build sentences from fragments. If a message can be read in two ways, correct the English first.

The first column of Schedules (`tasks.columns.task`) reads “Task and owner” but shows the task and its scope, never an owner. Translate it as “Task and scope”.

### Simplified Chinese (`zh-CN`)

Address the reader as 你, not 您. Buttons are verbs (保存, 创建密钥); omit 请 on buttons and use it in instructions. Use 「」 around names and full-width punctuation. Agent stays in English. `nocobase plugin eject` is 接管.

### Traditional Chinese (`zh-TW`)

Write for Taiwan; never convert `zh-CN` character by character. Address the reader as 您. Use 「」 around names and full-width punctuation.

- Taiwan terms: 使用者, 設定, 儲存, 搜尋, 預設, 登入, 範本, 專案, 外掛, 檔案, 資料, 連結.
- **Permission** is 權限, never 許可權. **Approvals** are 簽核, not 審批.
- **Agent** stays in English: 代理 also means a proxy. **Token** as usage stays in English: 代幣 is a coin.
- **Coding tool** is 程式設計工具, never 編碼工具: 編碼 means encoding characters or video. **Endpoint** is 端點, and connecting to a service is 連線 or 連接, not 接入.
- **Import / Export** are 匯入 / 匯出, not 進口 / 出口. **Model service** is 模型服務, not 模特兒服務.

| Where               | English                                                                         | Translation                                                |
| ------------------- | ------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| Button              | Create key                                                                      | 建立金鑰                                                   |
| Confirmation        | Delete “{{name}}”? Members will lose the permissions granted only by this role. | 要刪除角色「{{name}}」嗎？成員將失去僅由此角色授予的權限。 |
| Result message      | Key revoked                                                                     | 已撤銷金鑰                                                 |
| Load error          | Could not load. Try again.                                                      | 無法載入，請再試一次。                                     |
| Validation          | Choose at least one permission.                                                 | 請至少選擇一項權限。                                       |
| Empty state         | You have no API keys yet.                                                       | 您還沒有 API 金鑰                                          |
| Empty approval list | Nothing is waiting for you                                                      | 目前沒有待您處理的簽核                                     |

### German (`de-DE`)

Use _Sie_. Buttons are infinitives with the object first (Schlüssel erstellen). Write compounds together or with a hyphen (API-Schlüssel), and use „…“ around names. Long compounds break narrow columns, so check them on the page.

- **API key** is API-Schlüssel, never API-Taste (a keyboard key). **Model services** are Modelldienste, not Musterdienste.
- **Business operations** are Geschäftsvorgänge, not Geschäftsgenehmigungen.

| Where               | English                                                                         | Translation                                                                                                     |
| ------------------- | ------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| Button              | Create key                                                                      | Schlüssel erstellen                                                                                             |
| Confirmation        | Delete “{{name}}”? Members will lose the permissions granted only by this role. | Rolle „{{name}}“ löschen? Mitglieder verlieren die Berechtigungen, die sie nur über diese Rolle erhalten haben. |
| Result message      | Key revoked                                                                     | Schlüssel widerrufen                                                                                            |
| Load error          | Could not load. Try again.                                                      | Laden fehlgeschlagen. Versuchen Sie es erneut.                                                                  |
| Validation          | Choose at least one permission.                                                 | Wählen Sie mindestens eine Berechtigung aus.                                                                    |
| Empty state         | You have no API keys yet.                                                       | Sie haben noch keine API-Schlüssel                                                                              |
| Empty approval list | Nothing is waiting for you                                                      | Keine Anträge warten auf Sie                                                                                    |

### Spanish (`es-ES`)

Use _tú_ throughout, never _usted_. Buttons are infinitives (Guardar), instructions are imperatives (Elige un rol). Use opening ¿ and ¡, «…» around names and European vocabulary.

- **API key** is clave de API, never Tecla API. **Model services** are servicios de modelos, not servicios modelo.
- **Business operations** are operaciones de negocio, not permisos comerciales.
- Statuses agree with their noun: clave revocada, usuario desactivado.

| Where               | English                                                                         | Translation                                                                               |
| ------------------- | ------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Button              | Create key                                                                      | Crear clave                                                                               |
| Confirmation        | Delete “{{name}}”? Members will lose the permissions granted only by this role. | ¿Eliminar el rol «{{name}}»? Los miembros perderán los permisos que solo otorga este rol. |
| Result message      | Key revoked                                                                     | Clave revocada                                                                            |
| Load error          | Could not load. Try again.                                                      | No se pudo cargar. Inténtalo de nuevo.                                                    |
| Validation          | Choose at least one permission.                                                 | Elige al menos un permiso.                                                                |
| Empty state         | You have no API keys yet.                                                       | Aún no tienes claves de API                                                               |
| Empty approval list | Nothing is waiting for you                                                      | No tienes solicitudes pendientes                                                          |

### French (`fr-FR`)

Use _vous_. Buttons are infinitives (Enregistrer), instructions are imperatives (Choisissez un rôle). Put a non-breaking space inside « … » and before : ; ? !, and use the typographic apostrophe ’.

- **API key** is clé API, never Touche API. **Model services** are services de modèles, not services modèles.
- **Business operations** are opérations métier, not autorisations professionnelles.
- Statuses agree with their noun: clé révoquée, compte désactivé.

| Where               | English                                                                         | Translation                                                                                               |
| ------------------- | ------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Button              | Create key                                                                      | Créer une clé                                                                                             |
| Confirmation        | Delete “{{name}}”? Members will lose the permissions granted only by this role. | Supprimer le rôle « {{name}} » ? Les membres perdront les autorisations accordées uniquement par ce rôle. |
| Result message      | Key revoked                                                                     | Clé révoquée                                                                                              |
| Load error          | Could not load. Try again.                                                      | Chargement impossible. Réessayez.                                                                         |
| Validation          | Choose at least one permission.                                                 | Choisissez au moins une autorisation.                                                                     |
| Empty state         | You have no API keys yet.                                                       | Vous n’avez pas encore de clé API                                                                         |
| Empty approval list | Nothing is waiting for you                                                      | Aucune demande ne vous attend                                                                             |

### Indonesian (`id-ID`)

Use _Anda_, capitalised, and never _kamu_. Buttons are base verbs without a prefix (Simpan, Hapus, Buat). Do not double nouns after a number. Prefer established Indonesian words (unggah, unduh, kata sandi).

- **Business operations** are operasi bisnis, not izin usaha (a business licence).
- **Refresh** is Muat ulang; do not alternate with Segarkan.
- **Runtime** is lingkungan runtime in titles, labels and page names. A sentence that already names it may shorten it to runtime.
- **Default** as a label is Bawaan. Inside a sentence, secara default is fine.

| Where               | English                                                                         | Translation                                                                               |
| ------------------- | ------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Button              | Create key                                                                      | Buat kunci                                                                                |
| Confirmation        | Delete “{{name}}”? Members will lose the permissions granted only by this role. | Hapus peran “{{name}}”? Anggota akan kehilangan izin yang hanya diberikan oleh peran ini. |
| Result message      | Key revoked                                                                     | Kunci dicabut                                                                             |
| Load error          | Could not load. Try again.                                                      | Gagal memuat. Coba lagi.                                                                  |
| Validation          | Choose at least one permission.                                                 | Pilih minimal satu izin.                                                                  |
| Empty state         | You have no API keys yet.                                                       | Anda belum memiliki kunci API                                                             |
| Empty approval list | Nothing is waiting for you                                                      | Tidak ada pengajuan yang menunggu Anda                                                    |

### Brazilian Portuguese (`pt-BR`)

Use _você_. Buttons are infinitives (Salvar, Excluir), instructions are imperatives (Escolha um papel). Use Brazilian vocabulary: usuário, arquivo, tela, senha, salvar.

- **Role** is papel. Função also means a job or a function.
- **Business operations** are operações de negócio, not permissões comerciais.

| Where               | English                                                                         | Translation                                                                                      |
| ------------------- | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Button              | Create key                                                                      | Criar chave                                                                                      |
| Confirmation        | Delete “{{name}}”? Members will lose the permissions granted only by this role. | Excluir o papel “{{name}}”? Os membros perderão as permissões concedidas somente por este papel. |
| Result message      | Key revoked                                                                     | Chave revogada                                                                                   |
| Load error          | Could not load. Try again.                                                      | Não foi possível carregar. Tente novamente.                                                      |
| Validation          | Choose at least one permission.                                                 | Escolha pelo menos uma permissão.                                                                |
| Empty state         | You have no API keys yet.                                                       | Você ainda não tem chaves de API                                                                 |
| Empty approval list | Nothing is waiting for you                                                      | Nenhuma solicitação aguarda você                                                                 |

### Vietnamese (`vi-VN`)

Address the reader as _bạn_ when needed, otherwise omit the subject. Buttons are verbs (Lưu, Xóa). Mark completed results with đã and ongoing work with đang. Check every diacritic.

- **API key** is khóa API, never phím API (a keyboard key). **Saving…** is Đang lưu…, never Tiết kiệm… (saving money).
- **Import / Export** are Nhập / Xuất, not Nhập khẩu / Xuất khẩu (foreign trade).
- **Model** is mô hình, never người mẫu (a fashion model) or kiểu mẫu (a sample).

| Where               | English                                                                         | Translation                                                                 |
| ------------------- | ------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| Button              | Create key                                                                      | Tạo khóa                                                                    |
| Confirmation        | Delete “{{name}}”? Members will lose the permissions granted only by this role. | Xóa vai trò “{{name}}”? Thành viên sẽ mất các quyền chỉ do vai trò này cấp. |
| Result message      | Key revoked                                                                     | Đã thu hồi khóa                                                             |
| Load error          | Could not load. Try again.                                                      | Không tải được. Hãy thử lại.                                                |
| Validation          | Choose at least one permission.                                                 | Chọn ít nhất một quyền.                                                     |
| Empty state         | You have no API keys yet.                                                       | Bạn chưa có khóa API nào                                                    |
| Empty approval list | Nothing is waiting for you                                                      | Không có yêu cầu phê duyệt nào đang chờ bạn                                 |

## Review a translation

1. Read the translation and its place on the page without the English. Mark anything stiff, unclear or unlike software.
2. Compare it with the English for meaning, omissions, glossary terms, placeholders, plurals and markup.
3. Record each problem with the key, current text, type of problem, suggested text and reason. The translator changes it or explains why not.

Someone other than the translator reviews. When a review changes a glossary term, update this guide and every use of the term in the same change.
