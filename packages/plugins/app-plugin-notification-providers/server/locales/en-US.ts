import type { LocaleResource } from '@nocobase/i18n';

const enUS = {
  providers: {
    email: 'Email',
    smtp: 'SMTP',
    resend: 'Resend',
    feishuWebhook: 'Feishu group bot',
    dingtalkWebhook: 'DingTalk group bot',
    wecomWebhook: 'WeCom group bot',
    sms: 'SMS',
  },
  summary: {
    mailer: 'Mailer',
    server: 'Server',
    encryption: 'Encryption',
    username: 'Username',
    password: 'Password',
    sender: 'Sender',
    apiKey: 'API key',
    webhook: 'Webhook',
    signingSecret: 'Signing secret',
    signatureVerificationSecret: 'Signing secret',
    service: 'Service',
    signName: 'Signature',
    templates: 'Templates',
    accessKeyId: 'AccessKey ID',
    accessKeySecret: 'AccessKey secret',
    endpoint: 'Endpoint',
    secretId: 'SecretId',
    secretKey: 'SecretKey',
    sdkAppId: 'SDK AppID',
    region: 'Region',
  },
  fields: {
    provider: 'Sending service',
    defaultMailer: 'Default sender',
    replyTo: 'Reply-to address',
    host: 'SMTP host',
    port: 'Port',
    secure: 'Use TLS',
    aliyun: 'Alibaba Cloud SMS',
    tencent: 'Tencent Cloud SMS',
    notificationTemplate: 'Notification template ID',
  },
  usedBy: {
    passwordReset: 'Password reset',
    emailVerification: 'Email verification',
    invitations: 'User invitations',
  },
  issues: {
    emailOrigin:
      'Set app.publicOrigin or APP_PUBLIC_ORIGIN to include links to this app in emails.',
    dingtalkSecret:
      "No signing secret is set. A DingTalk robot with signing turned on rejects every request without a valid signature: set secret to the robot's signing secret, or protect the robot with keywords or an IP allowlist instead.",
    smsNoPhoneDirectory:
      "No source of user phone numbers: enable the Verification plugin, which keeps users' verified numbers. Until then this channel only sends to numbers a message names, and cannot send a test.",
    smsNoNotificationTemplate:
      'No template is named notification. Add one with title and body variables under templates to send notifications to users and to test this channel.',
  },
  errors: {
    channelsLink: 'Notification channels',
    sms: {
      signatureInvalid: {
        summary: 'The SMS signature does not exist or has not been approved',
        action:
          "Check in the SMS provider's console that the signature is approved, then enter it in the channel exactly as shown there.",
      },
      templateInvalid: {
        summary: 'The SMS template does not exist or has not been approved',
        action:
          "Check in the SMS provider's console that the template is approved and belongs to this account, then correct the template ID in the channel.",
      },
      paramsInvalid: {
        summary: 'The SMS template variables are missing or not accepted',
        action:
          "Compare the variables of the template in the SMS provider's console with the template params of the channel, and check the length and content each variable allows.",
      },
      invalidPhone: {
        summary: 'The SMS provider does not accept this phone number',
        action:
          'Check the number and its country code. If they are correct, ask the SMS provider whether the number is blocked.',
      },
      authFailed: {
        summary: 'The SMS provider refused the access key',
        action:
          'Check the access key and its secret in the channel, and that the key is active and allowed to send SMS.',
      },
      regionNotAllowed: {
        summary: 'Sending SMS to this country or region is not allowed',
        action:
          "Allow the country or region in the SMS provider's console, and use a signature and a template approved for it.",
      },
      endpointInvalid: {
        summary: 'The SMS endpoint address is wrong',
        action:
          "Correct the endpoint of the channel, or remove it to use the provider's default address.",
      },
      insufficientBalance: {
        summary: 'The SMS account has no balance or SMS package left',
        action:
          "Top up the account or buy an SMS package in the provider's console, then retry the delivery.",
      },
      rateLimited: {
        summary: 'The SMS provider limited the sending frequency',
        action:
          "Wait before retrying. If this happens often, raise the frequency limit in the SMS provider's console.",
      },
      providerUnavailable: {
        summary: 'The SMS provider could not be reached or did not answer',
        action:
          "Check that the server can reach the SMS provider's API. Look at the provider's sending records before sending again, because the message may have been sent.",
      },
      aborted: {
        summary: 'The SMS request ended before the provider answered',
        action:
          "Look at the SMS provider's sending records before sending again, because the message may have been sent.",
      },
      rejected: {
        summary: 'The SMS provider rejected the message',
        action:
          "Find this phone number in the SMS provider's sending records to see the reason.",
      },
    },
    webhook: {
      signatureInvalid: {
        summary: "The group bot's signature check failed",
        action:
          "Copy the bot's signing secret into the channel again, and check that the server's clock is correct.",
      },
      keywordMissing: {
        summary: "The message contains none of the group bot's keywords",
        action:
          "In the bot's security settings, add a keyword that every message contains, or use another security setting instead of keywords.",
      },
      ipNotAllowed: {
        summary: "The server's IP address is not on the group bot's allowlist",
        action:
          "Add the server's outbound IP address to the allowlist in the bot's security settings.",
      },
      securityCheck: {
        summary: "The message did not pass the group bot's security settings",
        action:
          "Check the signing secret, the keywords and the IP allowlist in the bot's security settings.",
      },
      webhookInvalid: {
        summary:
          'The webhook address is invalid or the group bot is no longer available',
        action:
          'Check that the bot is still in the group and turned on, then copy its webhook address into the channel again.',
      },
      refused: {
        summary: 'The group bot refused the request',
        action:
          'Check the webhook address and the signing secret in the channel.',
      },
      messageInvalid: {
        summary: 'The group bot did not accept the message format or content',
        action: 'Shorten the message and check its format, then send it again.',
      },
      rateLimited: {
        summary: 'Messages are sent to the group bot too often',
        action:
          'Wait a minute before retrying, and send fewer messages to this group.',
      },
      rejected: {
        summary: 'The group bot service did not accept the message',
        action:
          "Look up the error code in the platform's documentation and check the bot's settings. If the service is down, retry later.",
      },
      unreachable: {
        summary:
          'The group bot service could not be reached or did not answer in time',
        action:
          "Check the server's network, DNS, proxy and firewall, and that it can open the webhook address over HTTPS.",
      },
    },
    email: {
      authFailed: {
        summary: 'The mail server refused the username or password',
        action:
          'Check the username and password of the sender. Some mail services require an app password, or SMTP to be turned on in the mailbox settings.',
      },
      connectionFailed: {
        summary: 'Could not connect to the mail server',
        action:
          'Check the SMTP host, port and TLS setting (port 465 uses TLS, port 587 usually does not), and that the firewall allows the connection.',
      },
      timeout: {
        summary: 'The mail server did not answer in time',
        action:
          'Check the SMTP host, port and TLS setting. A blocked port or the wrong TLS setting often causes this.',
      },
      tlsFailed: {
        summary: 'The secure connection to the mail server failed',
        action:
          "Check that the TLS setting matches the port, and that the mail server's certificate is valid for the SMTP host.",
      },
      hostNotFound: {
        summary: "The mail server's host name could not be found",
        action:
          'Check the spelling of the SMTP host and the DNS settings of the server.',
      },
      addressRefused: {
        summary: 'The mail server refused the sender or recipient address',
        action:
          'Check that the recipient exists, and that the sender address belongs to the sign-in account or a verified domain.',
      },
      contentRefused: {
        summary: 'The mail service refused the content of the email',
        action:
          'Check the size, links and attachments of the email, and whether the mail service marked it as spam.',
      },
      resendKeyInvalid: {
        summary: 'Resend refused the API key',
        action:
          "Create an API key with sending access in Resend and enter it in the sender's settings.",
      },
      resendDomain: {
        summary: 'Resend refused the sender address or the email',
        action:
          "Verify the sender's domain in Resend and use a sender address on that domain. Until a domain is verified, Resend only sends to your own address.",
      },
      quotaExceeded: {
        summary: 'The Resend sending quota is used up',
        action: 'Wait until the quota resets, or upgrade the plan in Resend.',
      },
      rateLimited: {
        summary: 'Too many emails are being sent at once',
        action:
          'Wait a while before retrying. If this happens often, raise the sending limit of the mail service or spread out large sends.',
      },
      resendUnreachable: {
        summary: 'Resend could not be reached',
        action:
          'Check that the server can open https://api.resend.com through its network, proxy and firewall.',
      },
      unavailable: {
        summary: 'The mail service is unavailable or refused the email',
        action: 'Check the status of the mail service and retry later.',
      },
    },
  },
};

export type NotificationProvidersResource = LocaleResource<typeof enUS>;
export default enUS;
