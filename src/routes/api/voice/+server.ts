import type { RequestHandler } from '@sveltejs/kit'

export const POST: RequestHandler = async ({ request }) => {
  const { engine, voiceId, text } = await request.json()

  if (!text) return new Response('text required', { status: 400 })

  if (engine === 'elevenlabs') return elevenLabsTTS(voiceId, text)
  if (engine === 'qwenTTS') return qwenTTS(voiceId, text)

  return new Response(`unknown engine: ${engine}`, { status: 400 })
}

async function elevenLabsTTS(voiceId: string, text: string): Promise<Response> {
  const apiKey = process.env.ELEVENLABS_API_KEY
  if (!apiKey) return new Response('ELEVENLABS_API_KEY not set', { status: 500 })

  const id = voiceId || process.env.ELEVENLABS_DEFAULT_VOICE_ID || ''
  if (!id) return new Response('voiceId required for ElevenLabs', { status: 400 })

  const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${id}`, {
    method: 'POST',
    headers: {
      'xi-api-key': apiKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      text,
      model_id: 'eleven_multilingual_v2',
      voice_settings: { stability: 0.5, similarity_boost: 0.75 },
    }),
  })

  if (!res.ok) return new Response(await res.text(), { status: res.status })
  const audio = await res.arrayBuffer()
  return new Response(audio, { headers: { 'Content-Type': 'audio/mpeg' } })
}

async function qwenTTS(voiceId: string, text: string): Promise<Response> {
  const apiKey = process.env.QWEN_API_KEY
  const baseURL = process.env.QWEN_TTS_BASE_URL ?? 'https://dashscope.aliyuncs.com/api/v1'
  if (!apiKey) return new Response('QWEN_API_KEY not set', { status: 500 })

  const res = await fetch(`${baseURL}/services/aigc/multimodal-generation/generation`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'X-DashScope-Async': 'disable',
    },
    body: JSON.stringify({
      model: 'qwen-audio-turbo',
      input: { text },
      parameters: { voice: voiceId || 'zhixiaobai' },
    }),
  })

  if (!res.ok) return new Response(await res.text(), { status: res.status })
  const audio = await res.arrayBuffer()
  return new Response(audio, { headers: { 'Content-Type': 'audio/mpeg' } })
}
