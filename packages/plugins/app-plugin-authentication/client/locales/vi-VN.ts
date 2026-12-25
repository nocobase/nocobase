import auditLabels from '../../locales/vi-VN.js';
import type { LocaleResource } from '@nocobase/i18n';

import type enUS from './en-US.js';

const viVN: LocaleResource<typeof enUS> = {
  ...auditLabels,
  errors: {
    generic: 'Đã xảy ra lỗi. Vui lòng thử lại.',
    network:
      'Không thể truy cập máy chủ. Hãy kiểm tra kết nối của bạn và thử lại.',
    rateLimited: 'Quá nhiều lần thử. Vui lòng đợi một lát và thử lại.',
    INVALID_EMAIL_OR_PASSWORD: 'Email hoặc mật khẩu không chính xác.',
    INVALID_USERNAME_OR_PASSWORD:
      'Tên người dùng hoặc mật khẩu không chính xác.',
    INVALID_PASSWORD: 'Mật khẩu không chính xác.',
    INVALID_EMAIL: 'Nhập địa chỉ email hợp lệ.',
    INVALID_USERNAME:
      'Tên người dùng chỉ có thể chứa các chữ cái, chữ số, dấu gạch dưới và dấu chấm.',
    USERNAME_TOO_SHORT: 'Tên người dùng này quá ngắn.',
    USERNAME_TOO_LONG: 'Tên người dùng này quá dài.',
    USERNAME_IS_ALREADY_TAKEN: 'Tên người dùng này đã được sử dụng.',
    USER_ALREADY_EXISTS: 'Tài khoản có email này đã tồn tại.',
    USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL:
      'Tài khoản có email này đã tồn tại. Sử dụng một email khác.',
    PASSWORD_TOO_SHORT: 'Mật khẩu này quá ngắn.',
    RESET_PASSWORD_DISABLED:
      'Đặt lại mật khẩu tự phục vụ không được bật. Liên hệ với quản trị viên để đặt lại mật khẩu của bạn.',
    PASSWORD_TOO_LONG: 'Mật khẩu này quá dài.',
    EMAIL_NOT_VERIFIED: 'Xác minh địa chỉ email của bạn trước khi đăng nhập.',
    INVALID_TOKEN: 'Liên kết này không hợp lệ hoặc đã hết hạn.',
    TOKEN_EXPIRED: 'Liên kết này đã hết hạn.',
    ACCOUNT_DISABLED:
      'Tài khoản này bị vô hiệu hóa. Liên hệ với quản trị viên của bạn.',
    SERVICE_ACCOUNT_NO_LOGIN:
      'Tài khoản dịch vụ không thể đăng nhập; tài khoản này chỉ hoạt động qua khóa API.',
    invalidOriginWithAddress:
      'Nguồn gốc này không đáng tin cậy. Đặt app.publicOrigin trong config.yml thành {{origin}}, khởi động lại ứng dụng và thử lại.',
    INVALID_ORIGIN:
      'Nguồn gốc này không đáng tin cậy. Kiểm tra app.publicOrigin trong config.yml, khởi động lại ứng dụng và thử lại.',
    FAILED_TO_UNLINK_LAST_ACCOUNT:
      'Bạn không thể hủy liên kết cách đăng nhập duy nhất của mình.',
    INVALID_CSRF_ORIGIN:
      'Yêu cầu này đến từ một trang web khác và đã bị từ chối. Tải lại trang và thử lại.',
    SESSION_NOT_FRESH:
      'Để bảo mật, hãy đăng xuất rồi đăng nhập lại, sau đó thử lại.',
    ACCOUNT_NOT_FOUND:
      'Không tìm thấy tài khoản này. Hãy tải lại trang và thử lại.',
    APP_ACCESS_DENIED:
      'Tài khoản của bạn không có quyền truy cập ứng dụng này.',
    SESSION_EXPIRED:
      'Phiên đăng nhập đã hết hạn. Hãy đăng nhập lại rồi thử lại.',
    SOCIAL_ACCOUNT_ALREADY_LINKED:
      'Tài khoản bên ngoài này đã được liên kết với người dùng khác.',
    LINKED_ACCOUNT_ALREADY_EXISTS: 'Bạn đã liên kết tài khoản này rồi.',
    CREDENTIAL_ACCOUNT_NOT_FOUND: 'Tài khoản của bạn chưa có mật khẩu.',
    INVALID_CODE:
      'Mã không đúng. Hãy kiểm tra giờ trên điện thoại và nhập mã đang hiển thị.',
    INVALID_BACKUP_CODE: 'Mã dự phòng này không đúng hoặc đã được dùng.',
    TOO_MANY_ATTEMPTS_REQUEST_NEW_CODE:
      'Nhập sai mã quá nhiều lần. Hãy đăng nhập lại bằng mật khẩu.',
    ACCOUNT_TEMPORARILY_LOCKED:
      'Nhập sai mã quá nhiều lần nên tài khoản tạm thời bị khóa. Hãy thử lại sau 15 phút.',
    INVALID_TWO_FACTOR_COOKIE:
      'Đã quá thời gian chờ. Hãy đăng nhập lại bằng mật khẩu.',
    TWO_FACTOR_NOT_ENABLED: 'Tài khoản này chưa thiết lập xác thực hai yếu tố.',
    TOTP_ALREADY_ENABLED:
      'Xác thực hai yếu tố đã được thiết lập. Hãy tải lại trang.',
  },
  settings: {
    title: 'Xác thực',
    navigationDescription:
      'Cách mọi người đăng nhập, đăng ký, khôi phục mật khẩu và duy trì đăng nhập.',
    description:
      'Cách mọi người đăng nhập, đăng ký, khôi phục mật khẩu và duy trì đăng nhập.',
    loadFailed: 'Không thể tải cài đặt xác thực.',
    retry: 'Thử lại',
    yes: 'Có',
    no: 'Không',
    source: {
      env: 'Biến môi trường',
      file: 'config.yml',
      code: 'Mã',
      default: 'Mặc định',
      store: 'Lưu tại đây',
    },
    columns: {
      source: 'Nguồn',
    },
    duration: {
      days_one: '{{count}} ngày',
      days_other: '{{count}} ngày',
      hours_one: '{{count}} giờ',
      hours_other: '{{count}} giờ',
      minutes_one: '{{count}} phút',
      minutes_other: '{{count}} phút',
      seconds_one: '{{count}} giây',
      seconds_other: '{{count}} giây',
    },
    tabs: {
      authenticators: 'Cách đăng nhập',
      session: 'Phiên và bảo mật',
    },
    status: {
      enabled: 'Bật',
      incomplete: 'Chưa hoàn tất',
      disabled: 'Tắt',
      error: 'Chưa được dùng',
      notConfigured: 'Chưa cấu hình',
    },
    methods: {
      missingSettings: '{{provider}} thiếu {{settings}}',
      migration: 'Di chuyển cơ sở dữ liệu',
      password: {
        title: 'Mật khẩu',
        descriptionEmail: 'Email và mật khẩu',
        description: 'Email hoặc tên người dùng và mật khẩu',
      },
      device: {
        title: 'Đăng nhập bằng dòng lệnh',
        description:
          'Phê duyệt đăng nhập của công cụ dòng lệnh trong trình duyệt (/device)',
      },
      apiKey: {
        title: 'Khóa API',
        description: 'Chương trình gọi API mà không qua trang đăng nhập',
      },
      sso: {
        title: 'Đăng nhập một lần (OIDC)',
        description:
          'Feishu, DingTalk, WeCom, Okta, Microsoft Entra ID và nhiều hơn nữa',
      },
      social: {
        title: 'Tài khoản mạng xã hội',
        description: 'Google, GitHub, Microsoft và nhiều hơn nữa',
      },
      twoFactor: {
        title: 'Xác thực hai yếu tố',
        description: 'Nhập mã dùng một lần sau mật khẩu',
      },
      passkey: {
        title: 'Khóa truy cập',
        description: 'Đăng nhập bằng vân tay, khuôn mặt hoặc khóa bảo mật',
      },
    },
    registration: {
      title: 'Tự đăng ký',
      selfSignUp: 'Mọi người có thể tự đăng ký',
      allowed: 'Cho phép',
      notAllowed: 'Không cho phép',
      autoSignIn: 'Đăng nhập ngay sau khi đăng ký',
      requireEmailVerification: 'Xác minh email',
      required: 'Bắt buộc',
      notRequired: 'Không bắt buộc',
      invite: 'Lời mời',
      inviteAction: 'Mời trong Người dùng',
      inviteLabel: 'Liên kết mời',
      inviteValue: 'Gửi từ Người dùng',
      inviteEmail: 'Email lời mời',
    },
    password: {
      username: 'Tên người dùng',
      usernameValue:
        '{{min}}–{{max}} chữ cái, chữ số, dấu gạch dưới hoặc dấu chấm, không phân biệt hoa thường',
      minLength: 'Độ dài tối thiểu',
      maxLength: 'Độ dài tối đa',
      characters: 'ký tự',
    },
    reset: {
      enabled: 'Khôi phục qua email',
      senderMailer: 'Dùng trình gửi thư {{name}}',
      senderInline: 'Dùng auth.email ({{provider}})',
      sender_legacyChannel: 'Dùng kênh thông báo cũ',
      sender_custom: 'Callback riêng của ứng dụng',
      sender_none: 'Chưa cấu hình trình gửi thư',
      publicOrigin: 'Địa chỉ công khai của ứng dụng',
      publicOriginMissing: 'Chưa đặt nên không thể tạo liên kết đặt lại',
      customLabel: 'Email đặt lại mật khẩu',
      mailer: 'Dịch vụ gửi thư',
      mailerDefault: 'Dịch vụ gửi thư mặc định ({{name}})',
      mailerDefaultNone: 'Dịch vụ gửi thư mặc định',
      addMailChannel: 'Thêm kênh email trong Thông báo',
    },
    session: {
      title: 'Phiên',
      expiresIn: 'Duy trì đăng nhập trong',
      updateAge: 'Khoảng làm mới',
      updateAgeValue: 'Tối đa một lần mỗi {{duration}}',
      storage: 'Lưu trữ tại',
      storage_database: 'Cơ sở dữ liệu',
      storage_cache: 'Chỉ bộ nhớ đệm',
      cookieCache: 'Bộ nhớ đệm cookie',
      cookie: 'Cookie',
      httpsOnly: 'Chỉ HTTPS',
      httpAndHttps: 'HTTP và HTTPS',
    },
    security: {
      title: 'Khóa và cookie',
      signingKeys: 'Khóa ký',
      keys_authSecret: 'Một auth.secret duy nhất, không có phiên bản',
      keys_authSecrets_one:
        'Đặt trong auth.secrets, hiện tại v{{version}}, giữ {{count}} phiên bản cũ',
      keys_authSecrets_other:
        'Đặt trong auth.secrets, hiện tại v{{version}}, giữ {{count}} phiên bản cũ',
      keys_secretsKeys_one:
        'Lấy từ secrets.keys, hiện tại v{{version}}, giữ {{count}} phiên bản cũ',
      keys_secretsKeys_other:
        'Lấy từ secrets.keys, hiện tại v{{version}}, giữ {{count}} phiên bản cũ',
      oauthTokens: 'Token của bên thứ ba',
      encrypted: 'Lưu trữ đã mã hóa',
      notEncrypted: 'Lưu trữ không mã hóa',
      rateLimit: 'Giới hạn tần suất đăng nhập',
      rateLimitEnabled: 'Giới hạn yêu cầu',
      rateLimitWindow: 'Khung thời gian',
      rateLimitMax: 'Số yêu cầu mỗi khung',
      requests: 'yêu cầu',
    },
    blocked: {
      title: 'Tài khoản không thể đăng nhập',
      disabled: 'Người dùng bị vô hiệu hóa',
      service: 'Tài khoản dịch vụ',
      none: 'Không có',
      count_one: '{{count}} tài khoản',
      count_other: '{{count}} tài khoản',
    },
    off: 'Tắt',
    form: {
      unsaved: 'Có thay đổi chưa lưu',
      discard: 'Hủy thay đổi',
      save: 'Lưu',
      saved: 'Đã lưu cài đặt',
      savedNow: 'Các lần đăng nhập và yêu cầu mới đã dùng cài đặt này.',
      shadowed:
        'Chưa được dùng: biến môi trường {{name}} vẫn đang đặt giá trị.',
      overridden: 'Chưa được dùng: cấu hình triển khai vẫn đang đặt giá trị.',
      discardTitle: 'Hủy các thay đổi chưa lưu?',
      discardDescription:
        'Thay đổi của bạn chưa được lưu. Nếu tiếp tục, chúng sẽ bị mất.',
      keepEditing: 'Tiếp tục chỉnh sửa',
      readOnlyFrom: 'Không thể đổi tại đây, đặt bởi',
      unit: 'Đơn vị',
      units: {
        seconds: 'giây',
        minutes: 'phút',
        hours: 'giờ',
        days: 'ngày',
      },
      viewOnly:
        'Bạn có thể xem nhưng không thể thay đổi các cài đặt này: cần quyền Cấu hình của Xác thực.',
      storeDisabled:
        'Không thể lưu các cài đặt này tại đây vì ứng dụng không có kho cấu hình. Hãy đổi trong config.yml rồi khởi động lại.',
      noStore:
        'Không thể đổi các cài đặt này khi ứng dụng đang chạy. Hãy đổi trong config.yml rồi khởi động lại.',
      errors: {
        range: 'Nhập một số nguyên từ {{min}} đến {{max}}.',
        durationRange: 'Nhập khoảng thời gian từ {{min}} đến {{max}}.',
        minAboveMax: 'Độ dài tối thiểu không được lớn hơn độ dài tối đa.',
        updateAgeAboveExpiry: 'Không được dài hơn thời gian giữ đăng nhập.',
        noVerificationSender:
          'Chưa có dịch vụ gửi thư nào gửi được email xác minh. Hãy thêm kênh email trước.',
        noResetSender:
          'Chưa có dịch vụ gửi thư nào gửi được email đặt lại mật khẩu. Hãy thêm kênh email trước.',
        invalid: 'Giá trị này không được chấp nhận.',
        conflict:
          'Người khác đã thay đổi các cài đặt này trước. Giá trị mới nhất đã được tải và thay đổi của bạn được giữ lại; hãy kiểm tra rồi lưu lại.',
        readOnly: 'Không thể lưu các cài đặt này tại đây.',
        locked:
          'Một cài đặt bạn đổi bị cấu hình triển khai cố định và không thể đổi tại đây.',
        forbidden: 'Bạn không có quyền thay đổi các cài đặt này.',
        failed: 'Không lưu được cài đặt. Hãy thử lại.',
        partial: 'Chỉ một phần thay đổi đã được lưu.',
      },
    },
  },
  guide: {
    handOver: 'Giao cho tác nhân',
    promptHint:
      'Được điền sẵn từ cấu hình của ứng dụng này; hãy chỉnh sửa trước khi sao chép nếu cần.',
    publicOriginMissing:
      'app.publicOrigin chưa được đặt, nên lời nhắc dùng địa chỉ bạn đang truy cập ({{origin}}). Hãy xác nhận đó là địa chỉ công khai.',
    notes: 'Ghi chú',
    after: 'Sau khi triển khai',
    passkey: {
      title: 'Bật khóa truy cập',
      description:
        'Khi bật, mọi người thêm khóa truy cập (vân tay, khuôn mặt hoặc khóa bảo mật) trong Tài khoản và bảo mật, và trang đăng nhập hiển thị “Đăng nhập bằng khóa truy cập”. Việc này cần thay đổi mã, di chuyển cơ sở dữ liệu và triển khai lại: hãy đưa lời nhắc bên dưới cho tác nhân phát triển của bạn (Claude Code, Codex và tương tự, trong kho mã của ứng dụng). Trang này không lưu gì cả.',
      note1:
        'Khóa truy cập chỉ hoạt động qua HTTPS (trừ localhost); nếu không, trình duyệt sẽ từ chối.',
      note2:
        'Đổi tên miền sau khi triển khai sẽ làm mọi khóa truy cập đã thêm mất hiệu lực.',
      after:
        'Trang đăng nhập hiển thị “Đăng nhập bằng khóa truy cập”, và Tài khoản và bảo mật có thêm mục Khóa truy cập.',
    },
  },
  prompt: {
    title: 'Lời nhắc',
    copy: 'Sao chép lời nhắc',
    label: 'Lời nhắc cho tác nhân phát triển của bạn',
    followSignIn:
      'Làm theo tài liệu tham khảo “Adding sign-in methods” của Skill nocobase-app-plugin-authentication:',
    followPlugin:
      'Làm theo tài liệu tham khảo “Enabling an official Better Auth plugin” của Skill nocobase-app-plugin-authentication:',
    discoveryUnknown:
      '(URL khám phá OIDC mà {{name}} công bố, kết thúc bằng /.well-known/openid-configuration)',
    sso: {
      intro:
        'Bật đăng nhập một lần với {{name}} trong ứng dụng NocoBase này (auth.authenticators, type: oidc).',
      add: 'Trong server/config/auth.ts, thêm {{id}} với type: oidc và discoveryUrl {{discovery}} vào authenticators, giữ nguyên các mục đã có.',
    },
    application: 'Ứng dụng là {{appName}}, truy cập tại {{origin}}.',
    oauth: {
      intro:
        'Bật đăng nhập bằng {{name}} trong ứng dụng NocoBase này. type: social không hỗ trợ {{name}}, nên hãy kết nối trong auth.authenticators bằng type: oidc, loại này cũng nhận các endpoint của nhà cung cấp OAuth 2.0.',
      add: 'Trong server/config/auth.ts, thêm {{id}} với type: oidc vào authenticators, giữ nguyên các mục đã có. Nếu {{name}} công bố khám phá OIDC, hãy đặt discoveryUrl của nó. Nếu không, hãy đặt authorizationUrl, tokenUrl và userInfoUrl theo tài liệu của {{name}}; khi đó thông tin người dùng phải trả về id tài khoản trong sub hoặc id, cùng với email. Nếu {{name}} hoạt động khác, hãy đăng ký một loại trình xác thực cho nó như mục “Provide a type from the application” trong tài liệu tham khảo authenticators của Skill mô tả.',
    },
    social: {
      intro:
        'Bật đăng nhập bằng {{name}} trong ứng dụng NocoBase này (auth.authenticators, type: social).',
      add: 'Trong server/config/auth.ts, thêm {{id}} với type: social và provider: {{id}} vào authenticators, giữ nguyên các mục đã có.',
    },
    custom: {
      intro:
        'Bật đăng nhập một lần với {{name}} trong ứng dụng NocoBase này. Cách đăng nhập của {{name}} không theo chuẩn OIDC nên type: oidc không kết nối được: hãy đăng ký một loại trình xác thực cho nó và cấu hình trong auth.authenticators.',
      add: 'Như mục “Provide a type from the application” trong tài liệu tham khảo authenticators của Skill mô tả, đăng ký loại {{type}} qua authenticatorTypesToken trong server/providers/{{id}}-sign-in.ts và thêm provider đó vào server/providers/index.ts. Sau đó thêm {{id}} với loại này vào authenticators trong server/config/auth.ts, giữ nguyên các mục đã có.',
      feishu:
        'Client ID là App ID của ứng dụng Feishu và client secret là App Secret; tài khoản được nhận diện bằng union_id. Để nhận địa chỉ email, hãy bật quyền contact:user.email:readonly trong ứng dụng Feishu và yêu cầu quyền đó trong scopes.',
      dingtalk:
        'Client ID và client secret là của ứng dụng DingTalk, ứng dụng này cần quyền Contact.User.Read; tài khoản được nhận diện bằng unionId. Để chỉ cho phép tổ chức của bạn, hãy yêu cầu các scope openid và corpid rồi từ chối token có corpId khác.',
      wecom:
        'Client ID là CorpID của doanh nghiệp, client secret là Secret của ứng dụng và agentId là AgentId của ứng dụng; tài khoản được nhận diện bằng userid. Trong bảng quản trị WeCom, đặt tên miền của {{origin}} làm tên miền callback cho đăng nhập web của ứng dụng và thêm địa chỉ IP đi ra của máy chủ vào danh sách IP tin cậy.',
    },
    credentials:
      'Ánh xạ clientId và clientSecret trong env từ các biến môi trường {{prefix}}_CLIENT_ID và {{prefix}}_CLIENT_SECRET; tuyệt đối không ghi chúng vào mã.',
    firstSignIn: {
      create:
        'Lần đăng nhập đầu tiên: tự động tạo tài khoản, với cùng các vai trò như tự đăng ký (signUp: create).',
      existing:
        'Lần đăng nhập đầu tiên: chỉ tài khoản hiện có (signUp: existing). Mọi người được mời trong Người dùng trước, và liên kết {{name}} trong Tài khoản và bảo mật trước khi đăng nhập bằng nó.',
    },
    matching:
      'authenticators khớp tài khoản theo danh tính của nhà cung cấp và không bao giờ gộp chúng vào người dùng hiện có theo email, nên hãy giữ nguyên account.accountLinking.',
    callback:
      'URL callback là {{callback}}. Đảm bảo app.publicOrigin là {{origin}}.',
    checkProvider:
      'Kiểm tra trang đăng nhập hiển thị “Đăng nhập bằng {{name}}” và Tài khoản và bảo mật có thể liên kết và hủy liên kết {{name}}. Cả hai tự hiển thị nên không cần sửa client/plugins.ts; chỉ trang đăng nhập chưa gọi useAuthenticatorSignInButtons() mới cần thêm vào.',
    testsProvider:
      'Thêm một bài kiểm thử luồng đăng nhập và chạy lint, typecheck, test và build. Không cần migration cơ sở dữ liệu.',
    configIntro: 'Cấu hình để bắt đầu:',
    config: {
      merge: 'gộp vào defineAuthConfig() hiện có và giữ nguyên các mục đã có',
      discovery: 'A. Nhà cung cấp công bố OIDC discovery.',
      endpoints:
        'B. OAuth 2.0 thuần: dùng mục này thay thế. Thông tin người dùng phải trả về sub hoặc id, và email.',
      placeholderEmail:
        'Better Auth yêu cầu có địa chỉ email; địa chỉ kết thúc bằng .invalid không bao giờ nhận thư.',
      authCode: 'DingTalk trả mã về trong authCode; Better Auth đọc code.',
      corpToken:
        'Không bao giờ trả về access token của doanh nghiệp: Better Auth sẽ lưu nó như của chính người này.',
    },
    doneProvider:
      'Khi xong, hãy cho tôi biết bạn đã thay đổi những tệp nào và quá trình triển khai phải đặt những biến môi trường nào.',
    passkey: {
      intro:
        'Bật khóa truy cập trong ứng dụng NocoBase này (plugin Better Auth chính thức passkey, từ gói @better-auth/passkey).',
      add: "Cài @better-auth/passkey cùng phiên bản với better-auth. Trong server/config/auth.ts, thêm passkey từ @better-auth/passkey vào plugins với rpName {{appName}}, đọc rpID (tên máy chủ) và origin từ app.publicOrigin thay vì viết cứng; địa chỉ công khai là {{origin}}, nên hãy đặt app.publicOrigin bằng nó. Truyền schema: { passkey: { fields: { credentialID: 'credentialId' } } }, vì tên cột kiểu snake_case không thể viết lại thành credentialID. Trong client/config/auth.ts, thêm passkeyClient từ @better-auth/passkey/client, giữ nguyên các plugin đã có.",
      migration:
        'Thêm một migration trong database/main/migrations/ theo lược đồ passkey của phiên bản đã cài (Skill có bản cho 1.7.21), lưu credentialID thành credentialId: tạo bảng passkey, kèm down. Không chạy migrate hay tạo lược đồ của chính better-auth.',
      account:
        'Thêm mục Khóa truy cập vào Tài khoản và bảo mật (mở rộng trang hoặc thay thế bằng authentication({ accountSecurityComponentLoader })) để mọi người thêm, đổi tên và xóa khóa truy cập của mình.',
      signIn:
        'Thêm “Đăng nhập bằng khóa truy cập” vào trang đăng nhập (signIn.passkey).',
      tests:
        'Xác nhận Tài khoản và bảo mật hiển thị mục Khóa truy cập và trang đăng nhập hiển thị nút khóa truy cập. Thêm một bài kiểm thử migration và chạy lint, typecheck, test và build.',
    },
    doneMethod:
      'Khi xong, hãy cho tôi biết bạn đã thay đổi những tệp nào và cần lưu ý gì khi triển khai.',
  },
  sso: {
    breadcrumb: 'Bật đăng nhập một lần hoặc đăng nhập bằng mạng xã hội',
    title: 'Bật đăng nhập một lần (OIDC)',
    socialTitle: 'Bật đăng nhập bằng mạng xã hội',
    description:
      'Tạo một ứng dụng với nhà cung cấp danh tính, rồi đưa lời nhắc bên dưới cho tác nhân phát triển của bạn (Claude Code, Codex và tương tự, trong kho mã của ứng dụng). Client secret nằm trong các biến môi trường của bản triển khai và không bao giờ được nhập ở đây. Trang này không lưu gì cả.',
    provider: 'Nhà cung cấp danh tính',
    presets: { feishu: 'Feishu', dingtalk: 'DingTalk', wecom: 'WeCom' },
    other: 'Khác',
    id: 'Mã định danh',
    idLocked:
      'Id của {{name}}, là một phần của URL callback. Với nhà cung cấp khác, hãy chọn Khác.',
    idHint:
      'Là một phần của URL callback. Không đổi sau khi triển khai, nếu không các tài khoản đã liên kết sẽ ngừng hoạt động.',
    createApp: '1. Tạo ứng dụng trong {{name}}',
    copy: 'Sao chép',
    copied: 'Đã sao chép',
    callbackHint:
      'Nhập URL callback này làm URL chuyển hướng trong bảng điều khiển nhà phát triển của {{name}}, và ghi lại client ID và client secret.',
    publicOriginMissing:
      'app.publicOrigin chưa được đặt, nên URL callback dùng địa chỉ bạn đang truy cập. Hãy xác nhận đó là địa chỉ công khai.',
    firstSignIn: '2. Lần đăng nhập đầu tiên',
    create: 'Tự động tạo tài khoản',
    createHint:
      'Lần đăng nhập đầu tiên bằng {{name}} tạo một người dùng mới, với cùng các vai trò như tự đăng ký.',
    existing: 'Chỉ tài khoản hiện có',
    existingHint:
      'Mời mọi người trong Người dùng trước; họ liên kết {{name}} trong Tài khoản và bảo mật trước khi đăng nhập bằng nó.',
    handOver: '3. Giao cho tác nhân',
    promptHint:
      'Cập nhật theo các lựa chọn ở trên; hãy chỉnh sửa trước khi sao chép nếu cần.',
    deploy: '4. Triển khai',
    deployDescription:
      'Đặt {{prefix}}_CLIENT_ID và {{prefix}}_CLIENT_SECRET trong bản triển khai rồi triển khai lại. Trong Cách đăng nhập, dòng này hiển thị Bật, và trang đăng nhập hiển thị “Đăng nhập bằng {{name}}”.',
    back: 'Quay lại',
  },
  authenticatorUi: {
    listFailed: 'Không thể tải các phương thức.',
    loadFailed: 'Không thể tải phần này của trang.',
    copy: 'Sao chép {{name}}',
    copied: 'Đã sao chép',
    copyFailed: 'Không thể sao chép. Hãy chọn văn bản và tự sao chép.',
    columns: {
      name: 'Tên',
      type: 'Loại',
      config: 'Cấu hình trong {{path}}',
    },
    signIn: {
      failed: 'Không thể đăng nhập. Vui lòng thử lại.',
      notLinked:
        'Tài khoản này chưa được liên kết với người dùng. Hãy đăng nhập bằng cách khác rồi liên kết trong Tài khoản và bảo mật.',
      signUpDisabled:
        'Không có người dùng nào ứng với tài khoản này. Hãy yêu cầu quản trị viên cấp quyền.',
      cancelled: 'Đã hủy đăng nhập.',
    },
    form: {
      addTitle: 'Thêm phương thức',
      addDescription: 'Được dùng ngay sau khi lưu, không cần khởi động lại.',
      nameHint:
        'Chữ thường, chữ số và dấu gạch nối, bắt đầu bằng chữ cái. Không thể đổi về sau.',
      callbackUrl: 'URL gọi lại',
      callbackHint: 'Đăng ký địa chỉ này với nhà cung cấp danh tính.',
      locked: 'Do cấu hình triển khai quy định nên không thể đổi ở đây.',
      onePerLine: 'Mỗi dòng một mục.',
      choose: 'Chọn',
      keepSecret: 'Đã lưu. Để trống để giữ nguyên.',
      test: 'Kiểm tra kết nối',
      testPassed: 'Kết nối hoạt động.',
      testFailed: 'Không thể kiểm tra kết nối. Vui lòng thử lại.',
      saved: 'Đã lưu {{name}}',
      saveFailed: 'Không thể lưu phương thức. Vui lòng thử lại.',
      errors: {
        required: 'Hãy điền mục này.',
        name: 'Dùng tối đa 32 chữ thường, chữ số và dấu gạch nối, bắt đầu bằng chữ cái.',
        nameTaken: 'Tên này đã được dùng.',
      },
      added: 'Đã thêm {{name}}',
      create: 'Thêm và bật',
      advanced: 'Cài đặt nâng cao',
    },
    restore: {
      title: 'Khôi phục {{name}}?',
      description:
        'Các cài đặt lưu tại đây sẽ bị gỡ và cài đặt triển khai được dùng lại.',
      action: 'Khôi phục cài đặt triển khai',
      done: 'Đã khôi phục {{name}}',
    },
    identityChange: {
      title: 'Thay đổi cách nhận diện tài khoản?',
      description:
        '{{name}} có {{total}} tài khoản đã liên kết. Sau thay đổi này, nhà cung cấp có thể nhận diện những người này theo cách khác và họ có thể không đăng nhập được nữa.',
      action: 'Vẫn thay đổi',
    },
    actionsFor: 'Thao tác với {{name}}',
    use: 'Dùng {{name}}',
    turnOn: 'Bật',
    turnOff: 'Tắt',
    turnedOn: 'Đã bật {{name}}',
    turnedOff: 'Đã tắt {{name}}',
    toggleFailed: 'Không thể thay đổi {{name}}. Vui lòng thử lại.',
    linkedAccounts: 'Tài khoản đã liên kết',
    usedByLabel: 'Được dùng bởi',
    usedBy: 'Được dùng bởi {{names}}',
    inCode:
      'Mã của ứng dụng cấu hình mục này trong {{path}} nên tại đây chỉ hiển thị.',
    notOnPage: 'Đang bật nhưng trang đăng nhập của bạn không hiển thị.',
    openSettings: 'Mở cài đặt',
    password: {
      title: 'Email và mật khẩu',
      rules: 'Đăng nhập và mật khẩu',
      registration: 'Đăng ký và lời mời',
      recovery: 'Khôi phục mật khẩu',
      off: 'Không ai có thể đăng nhập, đăng ký hoặc khôi phục tài khoản bằng mật khẩu. Mật khẩu, tên người dùng và các cài đặt này vẫn được giữ.',
      username: 'Đăng nhập bằng tên người dùng',
      usernameHint: 'Khi tắt, chỉ có thể đăng nhập bằng email và mật khẩu.',
    },
    commandLine: {
      bearer: 'Truy cập bằng token Bearer',
      bearerHint: 'Công cụ dòng lệnh gọi API bằng token này sau khi đăng nhập.',
    },
    apiKeys: {
      description:
        'Khóa được tạo và thu hồi trên trang khóa API. Khi tắt, các khóa hiện có vẫn được giữ nhưng không được chấp nhận.',
      manage: 'Quản lý khóa API',
    },
    twoFactor: {
      description:
        'Yêu cầu mã dùng một lần sau mật khẩu. Không bắt buộc: mỗi người tự thiết lập trong Tài khoản và bảo mật.',
    },
    activation: {
      title: 'Kích hoạt {{name}}',
      hint: 'Đưa dòng này cho agent phát triển của bạn. Sau khi triển khai lại ứng dụng, bạn có thể thêm loại này tại đây.',
    },
    remove: {
      title: 'Xóa {{name}}?',
      description:
        'Từ giờ mọi người không thể đăng nhập bằng cách này nữa và các cài đặt của nó sẽ bị xóa.',
      linked:
        'Từ giờ mọi người không thể đăng nhập bằng cách này nữa và các cài đặt của nó sẽ bị xóa. Tài khoản đã liên kết: {{total}}.',
      action: 'Xóa',
      done: 'Đã xóa {{name}}',
      failed: 'Không thể xóa {{name}}. Vui lòng thử lại.',
    },
  },
  twoFactorSignIn: {
    title: 'Xác thực hai yếu tố',
    description: 'Nhập mã gồm 6 chữ số từ ứng dụng xác thực của bạn.',
    code: 'Mã xác minh',
    backupDescription:
      'Nhập một trong các mã dự phòng bạn đã lưu. Mỗi mã chỉ dùng được một lần.',
    backupCode: 'Mã dự phòng',
    trust: 'Tin cậy thiết bị này trong {{duration}}',
    submit: 'Xác minh',
    useBackup: 'Dùng mã dự phòng',
    useApp: 'Dùng ứng dụng xác thực',
    back: 'Quay lại đăng nhập',
  },
  account: {
    title: 'Tài khoản và bảo mật',
    navigationDescription: 'Thông tin đăng nhập, mật khẩu và thiết bị của bạn.',
    description:
      'Thông tin đăng nhập, mật khẩu và các thiết bị bạn đang đăng nhập. Thay đổi ở đây chỉ ảnh hưởng đến bạn.',
    cancel: 'Hủy',
    save: 'Lưu',
    failed: 'Đã xảy ra sự cố. Vui lòng thử lại.',
    loadFailed: 'Không thể tải các tài khoản đăng nhập của bạn.',
    profile: {
      title: 'Hồ sơ',
      name: 'Tên hiển thị',
      change: 'Đổi tên hiển thị',
      changed: 'Đã đổi tên hiển thị',
    },
    signIn: {
      title: 'Thông tin đăng nhập',
      username: 'Tên người dùng',
      email: 'Email',
      contactAdmin:
        'Hãy nhờ quản trị viên đổi tên người dùng hoặc email của bạn.',
    },
    password: {
      title: 'Mật khẩu',
      changedAt: 'Đổi lần cuối {{date}}',
      change: 'Đổi mật khẩu',
      none: 'Bạn đăng nhập không cần mật khẩu, thông qua một tài khoản đã liên kết.',
      mismatch: 'Mật khẩu mới không khớp.',
      changed: 'Đã đổi mật khẩu',
      current: 'Mật khẩu hiện tại',
      new: 'Mật khẩu mới',
      confirm: 'Xác nhận mật khẩu mới',
      revokeOthers: 'Đăng xuất khỏi các thiết bị khác',
      revokeOthersCount_one: 'Đăng xuất khỏi các thiết bị khác ({{count}})',
      revokeOthersCount_other: 'Đăng xuất khỏi các thiết bị khác ({{count}})',
    },
    twoFactor: {
      title: 'Xác thực hai yếu tố',
      descriptionOn:
        'Khi đăng nhập, sau mật khẩu bạn cần nhập mã từ ứng dụng xác thực.',
      descriptionOff:
        'Khi đăng nhập, sau mật khẩu bạn cần nhập mã từ ứng dụng xác thực, nên không ai có thể đăng nhập chỉ bằng mật khẩu của bạn.',
      noPassword:
        'Tài khoản của bạn chưa có mật khẩu nên không cần bước thứ hai.',
      setUp: 'Thiết lập',
      newCodes: 'Tạo mã dự phòng mới',
      turnOff: 'Tắt',
      setUpTitle: 'Thiết lập xác thực hai yếu tố',
      setUpDescription:
        'Bạn cần một ứng dụng xác thực trên điện thoại, chẳng hạn Google Authenticator, Microsoft Authenticator hoặc 1Password. Nhập mật khẩu để bắt đầu.',
      continue: 'Tiếp tục',
      scan: 'Quét mã QR bằng ứng dụng xác thực, rồi nhập mã mà ứng dụng hiển thị.',
      qrCode: 'Mã QR cho ứng dụng xác thực',
      keyHint: 'Không quét được? Nhập khóa này vào ứng dụng:',
      key: 'Khóa thiết lập',
      code: 'Mã gồm 6 chữ số',
      verify: 'Xác minh và bật',
      codesTitle: 'Lưu mã dự phòng',
      codesDescription:
        'Khi không có điện thoại, mỗi mã cho phép đăng nhập một lần. Mã chỉ hiển thị lúc này, hãy cất ở nơi an toàn.',
      copyCodes: 'Sao chép mã',
      done: 'Tôi đã lưu',
      newCodesTitle: 'Tạo mã dự phòng mới?',
      newCodesDescription:
        'Các mã dự phòng hiện tại sẽ không còn dùng được. Nhập mật khẩu để tiếp tục.',
      createCodes: 'Tạo mã mới',
      turnOffTitle: 'Tắt xác thực hai yếu tố?',
      turnOffDescription:
        'Khi đăng nhập sẽ chỉ cần mật khẩu, và các mã dự phòng không còn dùng được. Nhập mật khẩu để tiếp tục.',
      turnedOn: 'Đã bật xác thực hai yếu tố',
      turnedOff: 'Đã tắt xác thực hai yếu tố',
    },
    devices: {
      title: 'Thiết bị đang đăng nhập',
      count_one: '{{count}} thiết bị',
      count_other: '{{count}} thiết bị',
      signOutOthers: 'Đăng xuất khỏi tất cả thiết bị khác',
      signedOutOthers: 'Đã đăng xuất khỏi tất cả thiết bị khác',
      signOutOthersTitle: 'Đăng xuất khỏi tất cả thiết bị khác?',
      signOutOthersDescription_one:
        '{{count}} thiết bị khác sẽ phải đăng nhập lại. Thiết bị này vẫn đăng nhập.',
      signOutOthersDescription_other:
        '{{count}} thiết bị khác sẽ phải đăng nhập lại. Thiết bị này vẫn đăng nhập.',
      loadFailed: 'Không thể tải các thiết bị của bạn.',
      commandLine: '{{client}} · dòng lệnh',
      unknown: 'Thiết bị không xác định',
      noAddress: 'Không rõ địa chỉ',
      current: 'Thiết bị này',
      lastUsed: 'Dùng lần cuối {{date}}',
      signOut: 'Đăng xuất',
      signedOut: 'Đã đăng xuất thiết bị',
      note: 'Các công cụ dòng lệnh được phê duyệt qua /device cũng hiển thị ở đây; đăng xuất một công cụ sẽ thu hồi đăng nhập của nó. Khóa API không được liệt kê ở đây.',
    },
    linked: {
      title: 'Tài khoản đã liên kết',
      description:
        'Tài khoản đăng nhập một lần và mạng xã hội bạn có thể dùng để đăng nhập',
      linkedAs: 'Đã liên kết · {{id}}',
      notLinked: 'Chưa liên kết',
      link: 'Liên kết',
      unlink: 'Hủy liên kết',
      unlinked: 'Đã hủy liên kết tài khoản',
      unlinkTitle: 'Hủy liên kết {{name}}?',
      unlinkDescription:
        'Bạn sẽ không thể đăng nhập bằng {{name}} cho đến khi liên kết lại.',
      loadFailed: 'Không thể tải các tài khoản đã liên kết của bạn.',
      lastMethod:
        'Bạn không thể hủy liên kết cách đăng nhập duy nhất của mình.',
    },
  },
};

export default viVN;
