import fs from "fs/promises"
import path from "path"
import YAML from "yaml"

const PERSONA_DIR = path.resolve("src/routes/personas")

export async function POST({ request }) {

  const { key, config } = await request.json()

  const file = path.join(PERSONA_DIR, `${key}.yaml`)

  const yaml = YAML.stringify(config)

  await fs.writeFile(file, yaml)

  return new Response(JSON.stringify({ ok:true }))

}
