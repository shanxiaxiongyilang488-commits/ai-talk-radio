// src/routes/api/ai/[persona]/+server.ts
import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getPersonaConfig, isPersonaId } from '$lib/server/ai/personas';
import { runResponsesText } from '$lib/server/ai/openai';

type IncomingMessage = {
  role: 'user' | 'assistant';
  content: string;
};

export const POST: RequestHandler = async ({ params, request }) => {
  const personaParam = params.persona;

  if (!personaParam || !isPersonaId(personaParam)) {
    throw error(404, 'Unknown persona');
  }

  const persona = getPersonaConfig(personaParam);

  const body = (await request.json().catch(() => null)) as
    | {
        topic?: string;
        messages?: IncomingMessage[];
      }
    | null;

  const topic = body?.topic?.trim() || '';
  const messages = Array.isArray(body?.messages) ? body!.messages : [];

  // topic があるなら、最初の user 発言に混ぜる（API側で統一）
  const injectedMessages: IncomingMessage[] =
    topic.length > 0
      ? [
          {
            role: 'user',
            content: `討論テーマ：${topic}\n\n（以下、会話を続けてください）`
          },
          ...messages
        ]
      : messages;

  const text = await runResponsesText({
    model: persona.model,
    system: persona.system,
    messages: injectedMessages,
    temperature: persona.temperature
  });

  return json({
    ok: true,
    persona: {
      id: persona.id,
      displayName: persona.displayName,
      model: persona.model
    },
    text
  });
};