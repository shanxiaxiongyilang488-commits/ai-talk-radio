import { personas } from '$lib/ai/personas'
import { runAI } from '$lib/ai/router'

export async function* runDiscussion(
  topic: string,
  turnCount: number,
  prompt: string,
  agents: Record<string, any>
) {
  const speakers = Object.keys(agents)

  for (let i = 0; i < turnCount; i++) {
    const speaker = speakers[i % speakers.length] as keyof typeof personas
    const persona = personas[speaker]

    if (!persona) continue

    const systemPrompt = [
      ...persona.system,
      prompt
    ].join("\n")

    const messages = [
      { role: "system", content: systemPrompt },
      { role: "user", content: topic }
    ]

    console.log("🧍 speaker:", speaker)
    console.log("🧠 brain:", persona.brain)

    const text = await runAI(speaker, messages)

    yield {
      speaker,
      text
    }
  }
}