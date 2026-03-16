import { loadPersonas } from '$lib/personas/loader.server'
import { generateReply } from '$lib/brain/aiEngine'

export type DiscussionTurn = {
  turn: number
  speaker: string
  name: string
  text: string
  error?: string
}

/**
 * 討論を非同期ジェネレーターとして実行する (サーバーサイド専用)
 * キャラクターをラウンドロビンで順番に発言させ、各ターンを yield する
 */
export async function* runDiscussion(
  topic: string,
  turnCount: number,
  extraPrompt = '',
): AsyncGenerator<DiscussionTurn> {
  const personas = loadPersonas()
  const keys = Object.keys(personas)
  if (keys.length === 0) throw new Error('No personas found')

  const count = Math.min(Math.max(turnCount, 1), 30)
  const history: { name: string; text: string }[] = []

  for (let i = 0; i < count; i++) {
    const key = keys[i % keys.length]
    const persona = personas[key]

    const contextLines =
      history.length > 0
        ? history.map((h) => `【${h.name}】${h.text}`).join('\n')
        : '（まだ誰も発言していません）'

    const userContent =
      `# 討論テーマ\n${topic}\n\n` +
      `# これまでの発言\n${contextLines}\n\n` +
      `# あなたの番（${persona.name}）\n` +
      (extraPrompt ? extraPrompt + '\n' : '') +
      '上記の流れを踏まえて、あなたの意見を述べてください。'

    const messages: { role: 'system' | 'user'; content: string }[] = [
      {
        role: 'system',
        content:
          persona.systemPrompt ||
          `あなたは${persona.name}です。「${topic}」について討論しています。`,
      },
      { role: 'user', content: userContent },
    ]

    try {
      const text = await generateReply(
        { brain: persona.brain ?? persona.model ?? 'openai', systemPrompt: persona.systemPrompt },
        messages,
      )
      history.push({ name: persona.name, text })
      yield { turn: i, speaker: key, name: persona.name, text }
    } catch (err) {
      const error = err instanceof Error ? err.message : 'unknown error'
      yield { turn: i, speaker: key, name: persona.name, text: '', error }
    }
  }
}
