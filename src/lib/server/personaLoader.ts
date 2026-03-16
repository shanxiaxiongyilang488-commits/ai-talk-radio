import fs from "fs/promises"
import path from "path"
import YAML from "yaml"

const PERSONA_DIR = path.resolve("src/routes/personas")

export type Persona = {
  name: string
  avatar: string
  model: string
  systemPrompt: string
}

export async function loadPersona(key: string): Promise<Persona> {

  const file = path.join(PERSONA_DIR, `${key}.yaml`)
  const text = await fs.readFile(file, "utf-8")
  return YAML.parse(text)

}

export async function loadAllPersonas() {

  const files = await fs.readdir(PERSONA_DIR)

  const personas: Record<string, Persona> = {}

  for (const file of files) {

    if (!file.endsWith(".yaml")) continue

    const key = file.replace(".yaml","")

    personas[key] = await loadPersona(key)

  }

  return personas
}
