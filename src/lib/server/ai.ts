import OpenAI from "openai"

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
})

export async function askAI(model: string, systemPrompt: string, message: string) {

  const completion = await client.chat.completions.create({

    model,

    messages: [
      { role:"system", content:systemPrompt },
      { role:"user", content:message }
    ]

  })

  return completion.choices[0].message.content ?? ""

}
