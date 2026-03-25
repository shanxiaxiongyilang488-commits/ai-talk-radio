export type BrainEngine = 'openai' | 'claude' | 'gemini' | 'qwen'

export type VoiceEngine = 'elevenlabs' | 'voicevox' | 'browserTTS' | 'qwenTTS'



export type Character = {
  id: string 
  name: string
  avatar?: string
  brain: BrainEngine
  voiceEngine: VoiceEngine
  voiceId: string
  systemPrompt: string
  tts?: "voicevox" | "elevenlabs"
}

export type CharacterSettings = Record<string, Character>

export type Turn = {
  speaker: string
  text: string
}

export const BRAIN_LABELS: Record<BrainEngine, string> = {
  openai: 'OpenAI',
  claude: 'Claude',
  gemini: 'Gemini',
  qwen: 'Qwen',
}

export const VOICE_ENGINE_LABELS: Record<VoiceEngine, string> = {
  elevenlabs: 'ElevenLabs',
  voicevox: 'VoiceVox',
  browserTTS: 'Browser TTS',
  qwenTTS: 'Qwen TTS',
}

// legacy compat
export const MODEL_LABELS: Record<string, string> = {
  openai: 'OpenAI',
  claude: 'Claude',
  qwen: 'Qwen',
  'gpt-4o-mini': 'GPT-4o mini',
  'gpt-4o': 'GPT-4o',
  gemini: 'Gemini',
}

