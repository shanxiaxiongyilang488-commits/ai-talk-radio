export async function callOpenAI({ apiKey, model, system, history }) {

  const messages = [
    { role: "system", content: system }
  ]

  for (const m of history.slice(-12)) {
    messages.push({
      role: "user",
      content: m.text
    })
  }

  const res = await fetch(
    "https://api.openai.com/v1/chat/completions",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model,
        messages,
        temperature: 0.8
      })
    }
  )

  const data = await res.json()

  return data.choices[0].message.content
}