import { GoogleGenerativeAI } from "@google/generative-ai"

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!)

export async function runGemini(
  speaker: string,
  messages: any[]
) {
  console.log("🎤 speaker received:", speaker)
  console.log("📨 messages received:", messages)

  // ✅ 安全化
  if (!Array.isArray(messages)) {
    console.error("❌ messages壊れてる:", messages)
    messages = []
  }

  const model = "gemini-2.0-flash"
  const geminiModel = genAI.getGenerativeModel({ model })

  // 🔥 messages → 文章化
  const prompt = messages
    .map((m) => `${m.role}: ${m.content}`)
    .join("\n")

  console.log("🧠 GEMINI PROMPT:\n", prompt)

  const result = await geminiModel.generateContent(prompt)

  const text =
    result.response.candidates?.[0]?.content?.parts?.[0]?.text

  console.log("💬 GEMINI TEXT:", text)

  return text || "(Gemini応答なし)"
}