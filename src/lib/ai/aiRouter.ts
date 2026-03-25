import { runOpenAI } from './openai'
import { runClaude } from './claude'
import { runGemini } from './gemini'

export async function runAI(
  agent: string,
  messages: any[],
  personas: any
) {
  const persona = personas[agent]

  if (!persona) {
    throw new Error("persona not found: " + agent)
  }

  const brain = persona.brain
  const model = persona.model

  console.log("===== AI ROUTER =====")
  console.log("agent:", agent)
  console.log("brain:", brain)
  console.log("model:", model)

  if (brain === "openai") {
    console.log("🔥 USING OPENAI")
    return await runOpenAI(messages, model)
  }

  if (brain === "claude") {
    console.log("🧠 USING CLAUDE")
    return await runClaude(messages, model)
  }

  if (brain === "gemini") {
    console.log("🌈 USING GEMINI")
   return await runGemini(agent, messages)
  }

  if (brain === "local") {
    return "ローカルAI"
  }

  throw new Error("unknown brain: " + brain)
}