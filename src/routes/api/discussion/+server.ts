import { loadPersona } from "$lib/server/personaLoader"
import { askAI } from "$lib/server/ai"

export async function POST({ request }) {

  const { topic, turns } = await request.json()

  const characters = ["muryi", "risea", "menoa"]

  let lastMessage = topic
  const messages = []

  let speakerIndex = 0

  for (let i = 0; i < turns; i++) {

    const key = characters[speakerIndex]

    const persona = await loadPersona(key)

    const reply = await askAI(
      persona.model,
      persona.systemPrompt,
      lastMessage
    )

    messages.push({
      speaker: key,
      text: reply
    })

    lastMessage = reply

    speakerIndex = (speakerIndex + 1) % characters.length

  }

  return new Response(JSON.stringify(messages))

}
