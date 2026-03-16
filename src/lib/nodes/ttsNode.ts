export const TTSNode = {
  id: "tts",

  async run(input: any) {

    await fetch("/api/speak", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        text: input.text,
        speaker: "risea"
      })
    })

    return input
  }
}