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
      'Tài khoản dịch vụ không thể đăng nhập; nó chỉ hoạt động thông qua các phím API.',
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
  },
  settings: {
    title: 'Xác thực',
    navigationDescription:
      'Cách mọi người đăng nhập, đăng ký, khôi phục mật khẩu và duy trì đăng nhập.',
    description:
      'Ai có thể đăng nhập và bằng cách nào, mọi người có tự đăng ký được không, mật khẩu được khôi phục ra sao và phiên đăng nhập kéo dài bao lâu. Thay đổi cài đặt đăng ký, mật khẩu và phiên tại đây: thay đổi đã lưu áp dụng ngay cho các lần đăng nhập và yêu cầu mới. Phương thức đăng nhập được thêm trong mã và liệt kê ở đây.',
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
      method: 'Phương thức',
      config: 'Cấu hình',
      status: 'Trạng thái',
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
      methods: 'Cách đăng nhập',
      registration: 'Đăng ký',
      password: 'Mật khẩu và khôi phục',
      session: 'Phiên và bảo mật',
    },
    issues: {
      title_one: '{{count}} mục cần chú ý',
      title_other: '{{count}} mục cần chú ý',
      passwordResetUnavailable:
        'Khôi phục mật khẩu đang tắt: người quên mật khẩu phải nhờ quản trị viên đặt lại.',
      publicOriginMissing:
        'app.publicOrigin chưa được đặt: không thể tạo liên kết trong email và URL callback đăng nhập của bên thứ ba.',
      registrationFeedback:
        'Đăng ký bằng email đã có tài khoản sẽ không đưa ra hướng dẫn nào cho người dùng. Hãy bật đăng nhập sau khi đăng ký, xác minh email hoặc thông báo cho người dùng hiện có.',
      view: 'Xem',
    },
    status: {
      enabled: 'Bật',
      incomplete: 'Chưa hoàn tất',
      notConfigured: 'Chưa cấu hình',
    },
    methods: {
      details: 'Chi tiết',
      howToEnable: 'Cách bật',
      addProvider: 'Thêm nhà cung cấp',
      missingSettings: '{{provider}} thiếu {{settings}}',
      migration: 'Di chuyển cơ sở dữ liệu',
      noteRedeploy:
        'Bật một phương thức đăng nhập cần sửa mã hoặc cấu hình rồi triển khai lại; các phương thức cần bảng mới (xác thực hai yếu tố, khóa truy cập) còn cần di chuyển cơ sở dữ liệu.',
      noteUsers:
        'Vô hiệu hóa người dùng, đặt lại mật khẩu hoặc thu hồi phiên của họ từ menu thao tác trên dòng của họ trong Người dùng.',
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
    signInPage: {
      title: 'Nội dung trang đăng nhập hiển thị',
      password: 'Email hoặc tên người dùng và mật khẩu',
      signUp: 'Chưa có tài khoản? Đăng ký',
      forgotPassword: 'Quên mật khẩu',
      providers: 'Đăng nhập bằng {{names}}',
      noProviders: 'Nút đăng nhập bằng bên thứ ba',
      noButton: 'đã cấu hình, không có nút trên trang đăng nhập',
      notRendered: 'đã bật, nhưng trang đăng nhập của bạn không hiển thị',
      hidden: 'không hiển thị',
    },
    registration: {
      title: 'Tự đăng ký',
      selfSignUp: 'Mọi người có thể tự đăng ký',
      selfSignUpHint:
        'Trang đăng nhập hiển thị “Chưa có tài khoản? Đăng ký”. Tắt sẽ ẩn lối vào và máy chủ từ chối đăng ký; có thể bật lại sau.',
      allowed: 'Cho phép',
      notAllowed: 'Không cho phép',
      autoSignIn: 'Đăng nhập ngay sau khi đăng ký',
      requireEmailVerification: 'Xác minh email',
      requireEmailVerificationHint:
        'Tài khoản mới xác nhận địa chỉ email trước khi đăng nhập.',
      required: 'Bắt buộc',
      notRequired: 'Không bắt buộc',
      invite: 'Lời mời',
      inviteAction: 'Mời trong Người dùng',
      inviteDescription:
        'Khi tắt tự đăng ký, thành viên mới tham gia qua liên kết mời được gửi từ Người dùng.',
      autoSignInHint:
        'Mọi người được đăng nhập ngay sau khi đăng ký. Nếu tắt mục này và cả xác minh email, việc đăng ký bằng email đã có tài khoản sẽ không báo gì cho người đó.',
      requireEmailVerificationNoSender:
        'Tài khoản mới xác nhận địa chỉ email trước khi đăng nhập. Cần cách gửi email xác minh mà ứng dụng chưa có.',
      inviteLabel: 'Liên kết mời',
      inviteValue: 'Gửi từ Người dùng',
    },
    password: {
      title: 'Quy tắc mật khẩu',
      username: 'Tên người dùng',
      usernameValue:
        '{{min}}–{{max}} chữ cái, chữ số, dấu gạch dưới hoặc dấu chấm, không phân biệt hoa thường',
      minLength: 'Độ dài tối thiểu',
      minLengthHint:
        'Mật khẩu ngắn hơn sẽ bị từ chối khi đăng ký, đổi hoặc đặt lại mật khẩu.',
      maxLength: 'Độ dài tối đa',
      maxLengthHint: 'Mật khẩu dài hơn sẽ bị từ chối.',
      characters: 'ký tự',
      usernameHint: 'Đặt bởi username() trong mã.',
    },
    reset: {
      title: 'Quên mật khẩu (khôi phục qua email)',
      off: 'Tắt',
      custom:
        'Ứng dụng gửi email đặt lại bằng callback sendResetPassword riêng, được ưu tiên hơn các kiểm tra bên dưới.',
      enabled: 'Khôi phục qua email',
      senderMailer: 'Dùng trình gửi thư {{name}}',
      senderInline: 'Dùng auth.email ({{provider}})',
      sender_legacyChannel: 'Dùng kênh thông báo cũ',
      sender_custom: 'Callback riêng của ứng dụng',
      sender_none: 'Chưa cấu hình trình gửi thư',
      publicOrigin: 'Địa chỉ công khai của ứng dụng',
      publicOriginMissing: 'chưa đặt nên không thể tạo liên kết đặt lại',
      availableNote:
        'Trang đăng nhập hiển thị “Quên mật khẩu”, và mọi người đặt lại mật khẩu từ liên kết trong email.',
      unavailableNote:
        'Trang đăng nhập chỉ hiển thị “Quên mật khẩu” khi mục này bật, đã chọn dịch vụ gửi thư và đã đặt địa chỉ công khai. Trước đó, người quên mật khẩu phải nhờ quản trị viên đặt lại trong Người dùng.',
      customLabel: 'Email đặt lại mật khẩu',
      mailer: 'Dịch vụ gửi email đặt lại mật khẩu',
      mailerHint:
        'Đang dùng: {{sender}}. Email đặt lại bị giới hạn theo địa chỉ email và IP.',
      mailerMissing:
        'Chưa có dịch vụ gửi thư nào; hãy thêm dịch vụ gửi thư cho ứng dụng trước.',
      mailerDeployment: 'Theo cấu hình triển khai',
      mailerDeploymentNamed: 'Theo cấu hình triển khai ({{name}})',
      mailerDefault: '{{name}} (mặc định)',
      publicOriginHint:
        'Liên kết trong email đặt lại được tạo từ địa chỉ này. Hãy đặt app.publicOrigin trong cấu hình triển khai.',
    },
    session: {
      title: 'Phiên',
      expiresIn: 'Duy trì đăng nhập trong',
      expiresInHint:
        'Một lần đăng nhập kéo dài bao lâu; được tự động gia hạn khi đang dùng.',
      updateAge: 'Khoảng làm mới',
      updateAgeValue: 'Tối đa một lần mỗi {{duration}}',
      storage: 'Lưu trữ tại',
      storageHint:
        'Lưu vào cơ sở dữ liệu giúp phiên còn sau khi khởi động lại và quản trị viên có thể thu hồi trong Người dùng.',
      storage_database: 'Cơ sở dữ liệu',
      storage_cache: 'Chỉ bộ nhớ đệm',
      cookieCache: 'Bộ nhớ đệm cookie',
      cookieCacheHint:
        'Khi bật, thiết bị đã đăng xuất vẫn giữ trạng thái đăng nhập cho đến khi phiên trong bộ nhớ đệm hết hạn.',
      cookie: 'Cookie',
      httpsOnly: 'Chỉ HTTPS',
      httpAndHttps: 'HTTP và HTTPS',
      updateAgeHint:
        'Phiên đang dùng được gia hạn nhiều nhất với tần suất này. Không được dài hơn thời gian giữ đăng nhập.',
      cookieHint:
        'Do cấu hình triển khai đặt: đổi thuộc tính cookie sẽ đăng xuất mọi người.',
    },
    security: {
      title: 'Khóa và cookie',
      signingKeys: 'Khóa ký',
      signingKeysHint:
        'Được quản lý trong bí mật của ứng dụng và không bao giờ hiển thị ở đây. Xóa phiên bản cũ sẽ đăng xuất mọi người.',
      keys_authSecret: 'Một auth.secret duy nhất, không có phiên bản',
      keys_authSecrets_one:
        'Đặt trong auth.secrets · hiện tại v{{version}}, giữ {{count}} phiên bản cũ',
      keys_authSecrets_other:
        'Đặt trong auth.secrets · hiện tại v{{version}}, giữ {{count}} phiên bản cũ',
      keys_secretsKeys_one:
        'Lấy từ secrets.keys · hiện tại v{{version}}, giữ {{count}} phiên bản cũ',
      keys_secretsKeys_other:
        'Lấy từ secrets.keys · hiện tại v{{version}}, giữ {{count}} phiên bản cũ',
      oauthTokens: 'Token của bên thứ ba',
      encrypted: 'Lưu trữ đã mã hóa',
      notEncrypted: 'Lưu trữ không mã hóa',
      rateLimit: 'Giới hạn tần suất đăng nhập',
      rateLimitHint:
        'Giới hạn tần suất chấp nhận yêu cầu đăng nhập và các yêu cầu xác thực khác từ cùng một địa chỉ.',
      rateLimitEnabled: 'Giới hạn yêu cầu',
      rateLimitWindow: 'Khung thời gian',
      rateLimitWindowHint: 'Yêu cầu được đếm trong khoảng thời gian này.',
      rateLimitMax: 'Số yêu cầu mỗi khung',
      rateLimitMaxHint:
        'Các yêu cầu tiếp theo từ cùng địa chỉ bị từ chối cho đến hết khung thời gian.',
      requests: 'yêu cầu',
      oauthTokensHint:
        'Do cấu hình triển khai đặt: đổi sẽ khiến các token đã lưu không đọc được.',
    },
    blocked: {
      title: 'Tài khoản không thể đăng nhập',
      disabled: 'Người dùng bị vô hiệu hóa',
      disabledDescription:
        'Khi đăng nhập sẽ báo tài khoản bị vô hiệu hóa; các thiết bị đang đăng nhập của họ bị đăng xuất và các kết nối thời gian thực bị đóng.',
      service: 'Tài khoản dịch vụ',
      serviceDescription:
        'Danh tính đứng sau các khóa API hệ thống; chúng chỉ gọi API bằng khóa và không thể đăng nhập bằng mật khẩu hay đăng nhập một lần.',
      cannotSignIn: 'Không thể đăng nhập',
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
      readOnlyFrom: 'Không thể đổi tại đây · đặt bởi',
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
          'Ứng dụng chưa gửi được email xác minh. Hãy thêm cách gửi email xác minh trong mã (emailVerification.sendVerificationEmail) trước khi bật.',
        invalid: 'Giá trị này không được chấp nhận.',
        conflict:
          'Người khác đã thay đổi các cài đặt này trước. Giá trị mới nhất đã được tải và thay đổi của bạn được giữ lại; hãy kiểm tra rồi lưu lại.',
        readOnly: 'Không thể lưu các cài đặt này tại đây.',
        locked:
          'Một cài đặt bạn đổi bị cấu hình triển khai cố định và không thể đổi tại đây.',
        forbidden: 'Bạn không có quyền thay đổi các cài đặt này.',
        failed: 'Không lưu được cài đặt. Hãy thử lại.',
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
    twoFactor: {
      title: 'Bật xác thực hai yếu tố',
      description:
        'Khi bật, mọi người thiết lập ứng dụng xác thực trong Tài khoản và bảo mật, và sau mật khẩu họ nhập mã gồm 6 chữ số. Việc này cần thay đổi mã, di chuyển cơ sở dữ liệu và triển khai lại: hãy đưa lời nhắc bên dưới cho tác nhân phát triển của bạn (Claude Code, Codex và tương tự, trong kho mã của ứng dụng). Trang này không lưu gì cả.',
      note1:
        'Không ai bị buộc phải dùng: mỗi người tự thiết lập trong Tài khoản và bảo mật.',
      after:
        'Trong Cách đăng nhập, dòng này hiển thị Bật, và Tài khoản và bảo mật có thêm mục Xác thực hai yếu tố.',
    },
    passkey: {
      title: 'Bật khóa truy cập',
      description:
        'Khi bật, mọi người thêm khóa truy cập (vân tay, khuôn mặt hoặc khóa bảo mật) trong Tài khoản và bảo mật, và trang đăng nhập hiển thị “Đăng nhập bằng khóa truy cập”. Việc này cần thay đổi mã, di chuyển cơ sở dữ liệu và triển khai lại: hãy đưa lời nhắc bên dưới cho tác nhân phát triển của bạn (Claude Code, Codex và tương tự, trong kho mã của ứng dụng). Trang này không lưu gì cả.',
      note1:
        'Khóa truy cập chỉ hoạt động qua HTTPS (trừ localhost); nếu không, trình duyệt sẽ từ chối.',
      note2:
        'Đổi tên miền sau khi triển khai sẽ làm mọi khóa truy cập đã thêm mất hiệu lực.',
      after:
        'Trong Cách đăng nhập, dòng này hiển thị Bật, trang đăng nhập hiển thị “Đăng nhập bằng khóa truy cập”, và Tài khoản và bảo mật có thêm mục Khóa truy cập.',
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
        'Bật đăng nhập một lần với {{name}} trong ứng dụng NocoBase này (Better Auth genericOAuth, OIDC).',
      add: 'Trong server/config/auth.ts, thêm genericOAuth từ better-auth/plugins vào plugins, giữ nguyên các plugin đã có, với providerId {{id}} và discoveryUrl {{discovery}}. Đọc clientId và clientSecret từ các biến môi trường {{prefix}}_CLIENT_ID và {{prefix}}_CLIENT_SECRET; tuyệt đối không ghi chúng vào mã. Trình duyệt không cần plugin phía client: đăng nhập và liên kết đều đi qua signIn.social và linkSocial.',
    },
    application: 'Ứng dụng là {{appName}}, truy cập tại {{origin}}.',
    oauth: {
      intro:
        'Bật đăng nhập bằng {{name}} trong ứng dụng NocoBase này. {{name}} không phải là nhà cung cấp mạng xã hội tích hợp sẵn của Better Auth, nên hãy kết nối nó bằng plugin OAuth chung (genericOAuth, OAuth 2.0 hoặc OIDC) thay vì socialProviders, vốn chỉ chấp nhận các id tích hợp sẵn.',
      add: 'Trong server/config/auth.ts, thêm genericOAuth từ better-auth/plugins vào plugins, giữ nguyên các plugin đã có, với providerId {{id}}. Nếu {{name}} công bố khám phá OIDC, hãy đặt discoveryUrl của nó và không đặt accountSubject: Better Auth lấy id tài khoản từ claim sub. Nếu không, hãy đặt authorizationUrl, tokenUrl và userInfoUrl theo tài liệu của {{name}}: khi đó Better Auth đọc id tài khoản từ trường id của thông tin người dùng, và chỉ khi {{name}} gọi id tài khoản ổn định bằng tên khác, chẳng hạn user_id, mới thêm accountSubject đọc trường đó, ví dụ ({ profile }) => String(profile.user_id). Chỉ dùng mapProfileToUser cho dữ liệu hồ sơ như email, tên và ảnh. Đọc clientId và clientSecret từ các biến môi trường {{prefix}}_CLIENT_ID và {{prefix}}_CLIENT_SECRET; tuyệt đối không ghi chúng vào mã. Trình duyệt không cần plugin phía client: đăng nhập và liên kết đều đi qua signIn.social và linkSocial.',
    },
    social: {
      intro:
        'Bật đăng nhập bằng {{name}} trong ứng dụng NocoBase này (Better Auth socialProviders.{{id}}).',
      add: 'Trong server/config/auth.ts, thêm {{id}} vào socialProviders. Đọc clientId và clientSecret từ các biến môi trường {{prefix}}_CLIENT_ID và {{prefix}}_CLIENT_SECRET; tuyệt đối không ghi chúng vào mã.',
    },
    firstSignIn: {
      create:
        'Lần đăng nhập đầu tiên: tự động tạo tài khoản, với cùng các vai trò như tự đăng ký (disableSignUp: false).',
      existing:
        'Lần đăng nhập đầu tiên: chỉ tài khoản hiện có (disableSignUp: true). Mọi người được mời trong Người dùng trước, và liên kết {{name}} trong Tài khoản và bảo mật trước khi đăng nhập bằng nó.',
    },
    matching:
      'Khớp tài khoản theo danh tính của nhà cung cấp (issuer + subject) và không bao giờ gộp chúng vào người dùng hiện có theo email: đặt account.accountLinking.disableImplicitLinking: true.',
    callback:
      'URL callback là {{callback}}. Đảm bảo app.publicOrigin là {{origin}}.',
    checkProvider:
      'Kiểm tra trang đăng nhập hiển thị “Đăng nhập bằng {{name}}” (cũng nêu tên nhà cung cấp trong authentication({ signInButtons })) và Tài khoản và bảo mật có thể liên kết và hủy liên kết {{name}}.',
    testsProvider:
      'Thêm một bài kiểm thử luồng đăng nhập và chạy lint, typecheck, test and build. Không cần di chuyển cơ sở dữ liệu.',
    configIntro: 'Cấu hình để bắt đầu:',
    config: {
      noImplicitLinking:
        'không bao giờ liên kết lượt đăng nhập với người dùng hiện có theo email',
      chooseOne: 'Dùng một trong hai cách.',
      discovery:
        'A. Nhà cung cấp công bố OIDC discovery: Better Auth lấy ID tài khoản từ claim sub; không đặt accountSubject.',
      plainOauth:
        'B. OAuth 2.0 thuần: Better Auth đọc ID tài khoản từ trường id trong thông tin người dùng.',
      accountSubject:
        'Chỉ khi nhà cung cấp đặt tên khác cho ID tài khoản ổn định của mình, chẳng hạn user_id:',
      profileOnly:
        'Chỉ là dữ liệu hồ sơ: ID tài khoản không bao giờ lấy từ đây.',
      noClientPlugin:
        'Trình duyệt không cần plugin client: đăng nhập và liên kết đi qua signIn.social và linkSocial.',
    },
    doneProvider:
      'Khi xong, hãy cho tôi biết bạn đã thay đổi những tệp nào và quá trình triển khai phải đặt những biến môi trường nào.',
    twoFactor: {
      intro:
        'Bật xác thực hai yếu tố trong ứng dụng NocoBase này (plugin Better Auth chính thức twoFactor).',
      add: 'Trong server/config/auth.ts, thêm twoFactor({ issuer: {{appName}} }) từ better-auth/plugins vào plugins, và trong client/config/auth.ts thêm twoFactorClient() từ better-auth/client/plugins, giữ nguyên các plugin đã có.',
      migration:
        'Thêm một migration trong database/main/migrations/ theo lược đồ twoFactor của phiên bản better-auth đã cài (Skill có bản cho 1.7.21): tạo bảng twoFactor và thêm twoFactorEnabled vào user, kèm down. Không chạy migrate hay tạo lược đồ của chính better-auth.',
      account:
        'Thêm mục Xác thực hai yếu tố vào Tài khoản và bảo mật (mở rộng trang hoặc thay thế bằng authentication({ accountSecurityComponentLoader })): mọi người bật bằng mật khẩu, quét mã bằng ứng dụng xác thực, xác minh mã, giữ mã dự phòng và có thể tắt lại. Tính năng này vẫn là tùy chọn với mọi người.',
      signIn:
        'Trên trang đăng nhập, khi đăng nhập trả về twoFactorRedirect, hãy yêu cầu mã và hoàn tất bằng twoFactor.verifyTotp, hoặc twoFactor.verifyBackupCode với mã dự phòng.',
      tests:
        'Xác nhận Tài khoản và bảo mật hiển thị mục Xác thực hai yếu tố. Thêm một bài kiểm thử migration và một bài kiểm thử luồng đăng nhập, rồi chạy lint, typecheck, test and build.',
    },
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
        'Xác nhận Tài khoản và bảo mật hiển thị mục Khóa truy cập và trang đăng nhập hiển thị nút khóa truy cập. Thêm một bài kiểm thử migration và chạy lint, typecheck, test and build.',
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
      'Id riêng của Better Auth cho {{name}}, mà socialProviders yêu cầu. Với nhà cung cấp khác, hãy chọn Khác.',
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
  account: {
    title: 'Tài khoản và bảo mật',
    navigationDescription: 'Thông tin đăng nhập, mật khẩu và thiết bị của bạn.',
    description:
      'Thông tin đăng nhập, mật khẩu và các thiết bị bạn đang đăng nhập. Thay đổi ở đây chỉ ảnh hưởng đến bạn.',
    cancel: 'Hủy',
    save: 'Lưu',
    failed: 'Đã xảy ra sự cố. Vui lòng thử lại.',
    loadFailed: 'Không thể tải các tài khoản đăng nhập của bạn.',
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
