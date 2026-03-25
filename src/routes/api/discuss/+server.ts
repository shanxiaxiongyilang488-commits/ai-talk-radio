import { runDiscussion } from '$lib/discussion/engine'
import { personas } from '$lib/ai/personas'

export async function POST({ request }) {
  const raw = await request.text()
  const body = JSON.parse(raw)

  const { topic, turnCount, prompt } = body

  const selectedAgents = {
    menoa: personas.menoa,
    muryi: personas.muryi,
    risea: personas.risea
  }

  const stream = new ReadableStream({
    async start(controller) {
      const enc = new TextEncoder()

      const send = (data: object) => {
        controller.enqueue(enc.encode(`data: ${JSON.stringify(data)}\n\n`))
      }

      try {
        for await (const turn of runDiscussion(
          topic,
          turnCount,
          prompt,
          selectedAgents
        )) {
          send(turn)
        }
      } catch (err) {
        send({ error: err instanceof Error ? err.message : 'unknown error' })
      }

      send({ done: true })
      controller.close()
    }
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive'
    }
  })
}