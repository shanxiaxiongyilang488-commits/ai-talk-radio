import { runDiscussion } from '$lib/discussion/engine'

export async function POST({ request }) {
  const { topic, turnCount = 6, prompt = '' } = await request.json()

  if (!topic) return new Response('topic required', { status: 400 })

  const stream = new ReadableStream({
    async start(controller) {
      const enc = new TextEncoder()
      const send = (data: object) => {
        controller.enqueue(enc.encode(`data: ${JSON.stringify(data)}\n\n`))
      }

      try {
        for await (const turn of runDiscussion(topic, turnCount, prompt)) {
          send(turn)
        }
      } catch (err) {
        send({ error: err instanceof Error ? err.message : 'unknown error' })
      }

      send({ done: true })
      controller.close()
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    },
  })
}
