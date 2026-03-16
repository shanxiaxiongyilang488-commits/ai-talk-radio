import fs from 'fs'
import path from 'path'
import YAML from 'yaml'

const PERSONAS_DIR = path.resolve(process.cwd(), 'src/personas')

export type PersonaConfig = {
  name: string
  avatar: string
  brain: string       // openai | claude | qwen
  voiceEngine: string // elevenlabs | voicevox | browserTTS | qwenTTS
  voiceId: string
  systemPrompt: string
  /** @deprecated use brain */
  model?: string
}

function normalizePersona(raw: unknown): PersonaConfig {
  const o = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {}
  const model = typeof o.model === 'string' ? o.model : 'openai'
  // legacy: model フィールドを brain にマッピング
  const rawBrain = typeof o.brain === 'string' ? o.brain : model
  const brain = normalizeBrain(rawBrain)
  return {
    name: typeof o.name === 'string' ? o.name : '',
    avatar: typeof o.avatar === 'string' ? o.avatar : '',
    brain,
    voiceEngine: typeof o.voiceEngine === 'string' ? o.voiceEngine : 'browserTTS',
    voiceId: typeof o.voiceId === 'string' ? o.voiceId : '',
    systemPrompt: typeof o.systemPrompt === 'string' ? o.systemPrompt : '',
    model: brain,
  }
}

function normalizeBrain(value: string): string {
  if (value === 'openai' || value.startsWith('gpt')) return 'openai'
  if (value === 'claude' || value.startsWith('claude')) return 'claude'
  if (value === 'qwen' || value.startsWith('qwen')) return 'qwen'
  return 'openai'
}

export function loadPersonas(): Record<string, PersonaConfig> {
  const personas: Record<string, PersonaConfig> = {}
  if (!fs.existsSync(PERSONAS_DIR)) return personas

  const files = fs.readdirSync(PERSONAS_DIR, 'utf8')
  for (const file of files) {
    if (!file.endsWith('.yaml') && !file.endsWith('.yml')) continue
    const key = file.replace(/\.(yaml|yml)$/, '')
    const filePath = path.join(PERSONAS_DIR, file)
    try {
      const content = fs.readFileSync(filePath, 'utf8')
      const parsed = YAML.parse(content)
      personas[key] = normalizePersona(parsed)
    } catch {
      // skip invalid files
    }
  }
  return personas
}

export function savePersona(key: string, config: unknown): void {
  const normalized = normalizePersona(config)
  const yaml = YAML.stringify(normalized)
  if (!fs.existsSync(PERSONAS_DIR)) fs.mkdirSync(PERSONAS_DIR, { recursive: true })
  const filePath = path.join(PERSONAS_DIR, `${key}.yaml`)
  fs.writeFileSync(filePath, yaml, 'utf8')
}
