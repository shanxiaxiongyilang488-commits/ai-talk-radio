import { runAI } from '$lib/ai/aiRouter'
import { personas } from '$lib/ai/personas'

export async function POST({ request }: any) {

  try {

    const body = await request.json()

    const history = body.history || []
    const topic = body.topic || "AIについて"

    const persona = personas.menoa

    const prompt = `
議論テーマ:
${topic}

これまでの議論:
${JSON.stringify(history)}

あなたの意見を簡潔に述べてください。
`

    const text = await runAI(
      persona.provider,
      persona.system,
      prompt
    )

    return new Response(
      JSON.stringify({
        text
      }),
      {
        headers: {
          "Content-Type": "application/json"
        }
      }
    )

  } catch (error) {

    console.error(error)

    return new Response(
      JSON.stringify({
        text: "メノア: エラーが発生しました"
      }),
      {
        status: 500
      }
    )

  }

}