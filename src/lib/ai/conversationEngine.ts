import { getNextSpeaker } from "./conversationManager"
import { personas } from "./personas"
import { runAI } from "./aiRouter"

export async function runConversation(userMessage: string, history:any[]) {

  const speaker = getNextSpeaker()

  const persona = personas[speaker]

  const prompt = `
これまでの会話:
${JSON.stringify(history)}

ユーザーの発言:
${userMessage}

キャラクターとして自然に返答してください。
`

  const text = await runAI(
    persona.system,
    prompt
  )

  return {
    speaker,
    text
  }
}