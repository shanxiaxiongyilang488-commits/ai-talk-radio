import OpenAI from 'openai'

type Message = { role: 'system' | 'user' | 'assistant'; content: string }

type CharacterBrain = {
  brain: string
  systemPrompt?: string
}

export async function generateReply(character: CharacterBrain, messages: Message[]): Promise<string> {
  switch (character.brain) {
    case 'openai':
      return callOpenAI(messages, process.env.OPENAI_MODEL ?? 'gpt-4o-mini')
    case 'claude':
      // Claude via OpenAI-compatible proxy or fallback to OpenAI
      if (process.env.CLAUDE_BASE_URL) {
        return callOpenAI(
          messages,
          process.env.CLAUDE_MODEL ?? 'claude-3-5-sonnet-20241022',
          process.env.CLAUDE_API_KEY ?? process.env.OPENAI_API_KEY,
          process.env.CLAUDE_BASE_URL,
        )
      }
      return callOpenAI(messages, process.env.OPENAI_MODEL ?? 'gpt-4o-mini')
    case 'qwen':
      return callOpenAI(
        messages,
        process.env.QWEN_MODEL ?? 'qwen-turbo',
        process.env.QWEN_API_KEY ?? 'none',
        process.env.QWEN_BASE_URL ?? 'http://localhost:1234/v1',
      )
    default:
      return callOpenAI(messages, process.env.OPENAI_MODEL ?? 'gpt-4o-mini')
  }
}

async function callOpenAI(
  messages: Message[],
  model: string,
  apiKey?: string,
  baseURL?: string,
): Promise<string> {
  const client = new OpenAI({
    apiKey: apiKey ?? process.env.OPENAI_API_KEY,
    ...(baseURL ? { baseURL } : {}),
  })
  const res = await client.chat.completions.create({ model, messages })
  return res.choices[0].message.content ?? ''
}
