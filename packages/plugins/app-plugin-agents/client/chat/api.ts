import { ApiClientError } from '@nocobase/app-client';
import { DefaultChatTransport, UI_MESSAGE_STREAM_HEADERS } from 'ai';
import { chatPath } from '../../shared/conversations.js';
import type {
  AppUIMessage,
  AppUIToolApprovalInput,
} from '../../shared/online-agent.js';
import type { OnlineAgentResendOptions } from '../../shared/resend.js';
import { ChatDataApi } from './data-api.js';

export class ChatApi extends ChatDataApi {
  /** Use the host's authenticated HTTP boundary; framing, parsing and replay remain the SDK's. */
  public transport(
    id: string,
    accepted: (clientId: string) => void,
    resent?: (options: OnlineAgentResendOptions) => Promise<void>,
    reconnecting?: () => (available: boolean) => void,
  ): DefaultChatTransport<AppUIMessage> {
    return new DefaultChatTransport<AppUIMessage>({
      api: chatPath('messages', id),
      prepareSendMessagesRequest: ({ messages, body }) => {
        if (body?.resendInput)
          return {
            api: `${chatPath('conversation', id)}/resend`,
            body: body.resendInput as OnlineAgentResendOptions,
          };
        if (body?.approvalInput)
          return {
            api: `${chatPath('conversation', id)}/approval`,
            body: body.approvalInput as AppUIToolApprovalInput,
          };
        const current = messages.at(-1)!;
        return {
          body: {
            ...body,
            message: {
              id: current.id,
              role: 'user',
              parts: current.parts.filter((part) => part.type === 'text'),
            },
          },
        };
      },
      prepareReconnectToStreamRequest: () => ({ api: chatPath('events', id) }),
      fetch: async (input, init) => {
        const recovered = init?.method === 'GET' ? reconnecting?.() : undefined;
        try {
          const body =
            typeof init?.body === 'string'
              ? (JSON.parse(init.body) as Record<string, unknown>)
              : undefined;
          const stream = await this.api.stream({
            path:
              typeof input === 'string'
                ? input
                : input instanceof URL
                  ? input.toString()
                  : input.url,
            method: init?.method === 'POST' ? 'POST' : 'GET',
            ...(body ? { json: body } : {}),
            ...(init?.signal ? { signal: init.signal } : {}),
          });
          recovered?.(true);
          const path =
            typeof input === 'string'
              ? input
              : input instanceof URL
                ? input.toString()
                : input.url;
          if (init?.method === 'POST' && path.endsWith('/resend')) {
            try {
              await resent?.(body as OnlineAgentResendOptions);
            } catch (error) {
              await stream.cancel().catch(() => {});
              throw error;
            }
          }
          if (
            init?.method === 'POST' &&
            body?.message &&
            typeof body.message === 'object' &&
            'id' in body.message &&
            typeof body.message.id === 'string'
          )
            accepted(body.message.id);
          return new Response(stream, { headers: UI_MESSAGE_STREAM_HEADERS });
        } catch (error) {
          if (error instanceof ApiClientError && error.status === 204) {
            recovered?.(false);
            return new Response(null, { status: 204 });
          }
          throw error;
        }
      },
    });
  }
}
