export const LLMNode = {
  id: "llm",

  async run(input: any) {

    const res = await fetch("http://localhost:1234/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "qwen",
        messages: [
          { role: "system", content: "短く話すAIキャラ" },
          { role: "user", content: input.topic }
        ]
      })
    })

    const json = await res.json()

    return {
      ...input,
      text: json.choices[0].message.content
    }
  }
}