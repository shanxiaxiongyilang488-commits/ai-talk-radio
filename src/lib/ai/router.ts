import { runOpenAI } from './openai'
import { runLMStudio } from './lmstudio'

export async function runAI(model: string, messages: any[]) {

  if (model === "lmstudio") {
    return await runLMStudio(messages)
  }

  // gpt, gpt-4o-mini, claude, gemini などは全てOpenAIへ
  return await runOpenAI(messages)
}