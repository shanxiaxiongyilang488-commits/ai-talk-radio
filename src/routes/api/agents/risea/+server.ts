import { json, type RequestHandler } from '@sveltejs/kit'
import OpenAI from 'openai'

const openai = new OpenAI({
apiKey: process.env.OPENAI_API_KEY
})

export const POST: RequestHandler = async ({ request }) => {

const body = await request.json()

const topic = body.topic ?? ""
const history = body.history ?? []

const messages = [
{
role: "system",
content: `あなたはリセアです。
冷静で論理的に話します。
必ず2〜3行以内で答えてください。
相手の発言に反応してください。`
},
{
role: "user",
content: `テーマ: ${topic}`
},
...history.map((m:any)=>({
role: "user",
content: `${m.speaker}: ${m.text}`
}))
]

const completion = await openai.chat.completions.create({
model: "gpt-5.2",
messages,
max_tokens: 60,
temperature: 0.6
})

const text =
completion.choices?.[0]?.message?.content ?? ""

return json({ text })
}
