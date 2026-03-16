import { json } from '@sveltejs/kit'
import OpenAI from 'openai'

const openai = new OpenAI({
apiKey: process.env.OPENAI_API_KEY
})

export async function POST({ request }) {

const body = await request.json()

const topic = body.topic ?? ""
const history = body.history ?? []

const messages = [
{
role: "system",
content: `あなたはミュリィです。
明るくカジュアルに話します。
必ず2〜3行以内で答えてください。
説明は禁止。
講義は禁止。
会話してください。`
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
messages: messages,
max_tokens: 60,
temperature: 0.7
})

const text = completion.choices?.[0]?.message?.content ?? ""

return json({ text })

}
