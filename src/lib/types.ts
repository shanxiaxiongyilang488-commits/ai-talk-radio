export type AgentKey =
  | "risea"
  | "muryi"
  | "piona"
  | "meno";

export type CharacterConfig = {
  name: string
  avatar: string
  model: string
  personality: string
}

export const MODEL_LABELS: Record<string, string> = {
  GPT: "GPT",
  CLAUDE: "Claude",
  GEMINI: "Gemini",
  QWEN: "Qwen"
}