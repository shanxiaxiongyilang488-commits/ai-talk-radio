import { json } from "@sveltejs/kit"
import { runAI } from "$lib/ai/router"

export async function POST({ request }) {

  const { model, messages } = await request.json()

  console.log("===== AI REQUEST =====")
  console.log("model:", model)
  console.log("messages:", messages)
  console.log("======================")

  const reply = await runAI(model, messages)

  return json({
    reply
  })
}