import { randomUUID } from 'node:crypto';
import {
  apiErrorHandler,
  apiErrorResponse,
  defineApiRoutes,
  describeRoute,
  resolver,
} from '@nocobase/app-server/router';
import { Hono } from 'hono';
import {
  demoDataToken,
  chunksOf,
  decodeChatRequest,
  tokens,
  tags,
  security,
  ChatCompletion,
  toolCalls,
  requireModelKey,
} from '@nocobase/app-plugin-demo-mode/server/route-kit/models';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { type AppApiRouteContribution } from '@nocobase/app-server/router';
/** `POST /api/demoMode/models/v1/chat/completions`. */
const route: AppApiRouteContribution<AppPluginApplication> =
  defineApiRoutes<AppPluginApplication>((app) => {
    const { container } = app;
    const router = new Hono();

    const service = container.resolve(demoDataToken);
    return router.onError(apiErrorHandler).post(
      '/demoMode/models/v1/chat/completions',
      requireModelKey(container),
      describeRoute({
        tags,
        summary: 'Answer a chat completion with the simulated model',
        operationId: 'demoModeCreateChatCompletion',
        description:
          'An OpenAI-compatible chat completion, streamed when `stream` is true, answered from the demo dataset’s scripts and never from a real model. It may call the tools the request offers. Needs the key the service was given, as a bearer token.',
        security,
        responses: {
          200: {
            description:
              'An OpenAI chat completion, or server-sent events when the request sets stream to true.',
            content: {
              'application/json': { schema: resolver(ChatCompletion) },
              'text/event-stream': {
                schema: {
                  type: 'string',
                  description:
                    'OpenAI chat.completion.chunk objects in data events, followed by data: [DONE].',
                },
              },
            },
          },
          401: apiErrorResponse(
            401,
            'The key is missing or wrong (`DEMO_MODEL_KEY_REQUIRED`).',
          ),
        },
      }),
      async (context) => {
        const body: unknown = await context.req.json().catch(() => ({}));
        const request = decodeChatRequest(body);
        const output = await service.models.respond(request);
        const id = `chatcmpl-${randomUUID()}`;
        const created = Math.floor(Date.now() / 1000);
        const model = request.model;
        const prompt = tokens(
          request.messages.map((message) => message.content).join('\n'),
        );
        const answer =
          output.kind === 'text'
            ? output.text
            : JSON.stringify(output.calls.map((call) => call.arguments));
        const usage = {
          prompt_tokens: prompt,
          completion_tokens: tokens(answer),
          total_tokens: prompt + tokens(answer),
        };
        const finish = output.kind === 'tools' ? 'tool_calls' : 'stop';
        const stream = Boolean((body as { stream?: unknown } | null)?.stream);
        if (!stream)
          return context.json({
            id,
            object: 'chat.completion',
            created,
            model,
            choices: [
              {
                index: 0,
                message:
                  output.kind === 'text'
                    ? { role: 'assistant', content: output.text }
                    : {
                        role: 'assistant',
                        content: null,
                        tool_calls: toolCalls(output),
                      },
                finish_reason: finish,
              },
            ],
            usage,
          });
        const chunk = (delta: object, finishReason: string | null = null) => ({
          id,
          object: 'chat.completion.chunk',
          created,
          model,
          choices: [{ index: 0, delta, finish_reason: finishReason }],
        });
        const events: object[] = [chunk({ role: 'assistant', content: '' })];
        if (output.kind === 'text')
          for (const piece of chunksOf(output.text))
            events.push(chunk({ content: piece }));
        else events.push(chunk({ tool_calls: toolCalls(output) }));
        events.push(chunk({}, finish));
        events.push({
          id,
          object: 'chat.completion.chunk',
          created,
          model,
          choices: [],
          usage,
        });
        const encoder = new TextEncoder();
        return new Response(
          new ReadableStream<Uint8Array>({
            start(controller) {
              for (const event of events)
                controller.enqueue(
                  encoder.encode(`data: ${JSON.stringify(event)}\n\n`),
                );
              controller.enqueue(encoder.encode('data: [DONE]\n\n'));
              controller.close();
            },
          }),
          {
            headers: {
              'content-type': 'text/event-stream; charset=utf-8',
              'cache-control': 'no-cache',
            },
          },
        );
      },
    );
  });
export default route;
