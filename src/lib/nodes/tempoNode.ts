export const TempoNode = {
  id: "tempo",

  async run(input: any) {

    const text = input.text
    const base = 400
    const perChar = 30

    const pause = base + text.length * perChar

    return {
      ...input,
      pause
    }
  }
}