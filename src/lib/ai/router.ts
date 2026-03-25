import { runOpenAI } from './openai'
import { runClaude } from './claude'
import { runGemini } from './gemini'
import { personas } from './personas'

export async function runAI(
  agent: keyof typeof personas,
  messages: any
) {
  // ✅ 安全化（ここ超重要）
  if (!Array.isArray(messages)) {
    console.error("❌ messages壊れてる:", messages)
    messages = []
  }

  console.log("🔥 runAI received messages:", messages)
  console.log("🔥 isArray:", Array.isArray(messages))

  const persona = personas[agent]

  if (!persona) {
    throw new Error("persona not found: " + agent)
  }

  const { brain, model } = persona

  console.log("===== AI ROUTER =====")
  console.log("agent:", agent)
  console.log("brain:", brain)
  console.log("model:", model)
  console.log("=====================")

  // 🔥 OpenAI
  if (brain === "openai") {
    return await runOpenAI(messages, model)
  }

  // 🔥 Claude
  if (brain === "claude") {
    return await runClaude(messages, model)
  }

  // 🔥 Gemini（※引数順修正）
  if (brain === "gemini") {
    return await runGemini(agent, messages)
  }

  // 🔥 Local（仮）
  if (brain === "local") {
    return "ローカルAI"
  }

  throw new Error("unknown brain: " + brain)
}