type CharacterVoice = {
  voiceEngine: string
  voiceId: string
}

/** クライアントサイドで呼び出す音声再生関数 */
export async function speak(character: CharacterVoice, text: string): Promise<void> {
  if (!text) return

  switch (character.voiceEngine) {
    case 'browserTTS':
      return speakBrowser(text)
    case 'voicevox':
      return speakVoiceVox(character.voiceId, text)
    case 'elevenlabs':
      return speakViaProxy('elevenlabs', character.voiceId, text)
    case 'qwenTTS':
      return speakViaProxy('qwenTTS', character.voiceId, text)
    default:
      return speakBrowser(text)
  }
}

/** speechSynthesis (Web Speech API) */
function speakBrowser(text: string): Promise<void> {
  return new Promise((resolve) => {
    if (typeof speechSynthesis === 'undefined') {
      resolve()
      return
    }
    speechSynthesis.cancel()
    const utt = new SpeechSynthesisUtterance(text)
    utt.lang = 'ja-JP'
    utt.rate = 1.05
    utt.pitch = 1.0
    utt.onend = () => resolve()
    utt.onerror = () => resolve()
    speechSynthesis.speak(utt)
  })
}

/** VoiceVox (localhost:50021) */
async function speakVoiceVox(speakerId: string, text: string): Promise<void> {
  const id = speakerId || '1'
  try {
    const queryRes = await fetch(
      `http://localhost:50021/audio_query?text=${encodeURIComponent(text)}&speaker=${id}`,
      { method: 'POST' },
    )
    if (!queryRes.ok) return speakBrowser(text)
    const query = await queryRes.json()

    const synthRes = await fetch(`http://localhost:50021/synthesis?speaker=${id}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(query),
    })
    if (!synthRes.ok) return speakBrowser(text)

    const blob = await synthRes.blob()
    await playBlob(blob)
  } catch {
    return speakBrowser(text)
  }
}

/** ElevenLabs / Qwen TTS → /api/voice proxy 経由 */
async function speakViaProxy(engine: string, voiceId: string, text: string): Promise<void> {
  try {
    const res = await fetch('/api/voice', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ engine, voiceId, text }),
    })
    if (!res.ok) return speakBrowser(text)
    const blob = await res.blob()
    await playBlob(blob)
  } catch {
    return speakBrowser(text)
  }
}

/** Blob を Audio で再生 */
function playBlob(blob: Blob): Promise<void> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(blob)
    const audio = new Audio(url)
    audio.onended = () => {
      URL.revokeObjectURL(url)
      resolve()
    }
    audio.onerror = () => {
      URL.revokeObjectURL(url)
      resolve()
    }
    audio.play().catch(() => resolve())
  })
}
