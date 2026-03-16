import { json } from "@sveltejs/kit"
import { runAI } from "$lib/ai/router"

export async function POST({ request }) {

  const { model, messages } = await request.json()

  const reply = await runAI(model, messages)

  return json({
    reply
  })
}