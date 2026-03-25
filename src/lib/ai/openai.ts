
import OpenAI from "openai";

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

export async function runOpenAI(messages: any[], model: string) {
  console.log("🔥 OPENAI CALL");
  console.log("model:", model);
  console.log("message count:", messages.length);
  console.log("OPENAI KEY:", process.env.OPENAI_API_KEY)

  try {
    const res = await client.chat.completions.create({
      model,
      messages,
    });

    const text = res.choices[0]?.message?.content ?? "";

    console.log("===== OPENAI RESPONSE =====");
    console.log("text:", text);

    return text;

  } catch (err) {
    console.error("❌ OPENAI ERROR:", err);
    throw err;
  }
}

