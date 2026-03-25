
import Anthropic from '@anthropic-ai/sdk'
import { ANTHROPIC_API_KEY } from '$env/static/private'

const client = new Anthropic({
  apiKey: ANTHROPIC_API_KEY,
})

export async function runClaude(messages: any[], model: string) {
  console.log("🧠 CLAUDE CALL")
  console.log("model:", model)
  console.log("API KEY:", ANTHROPIC_API_KEY)

  const res = await client.messages.create({
    model,
    max_tokens: 300,
    messages: messages.map((m) => ({
      role: m.role === "assistant" ? "assistant" : "user",
      content: m.content,
    })),
  })

  const textBlock = res.content.find((c) => c.type === "text")
  return textBlock?.text || ""
}