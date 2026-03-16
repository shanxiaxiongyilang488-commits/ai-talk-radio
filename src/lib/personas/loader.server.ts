// Server-only: loads and saves persona YAML files from src/personas

import fs from 'fs';
import path from 'path';
import YAML from 'yaml';

const PERSONAS_DIR = path.resolve(process.cwd(), 'src/personas');

export type PersonaConfig = {
  name: string;
  avatar: string;
  model: string;
  systemPrompt: string;
};

function normalizePersona(raw: unknown): PersonaConfig {
  const o = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  return {
    name: typeof o.name === 'string' ? o.name : '',
    avatar: typeof o.avatar === 'string' ? o.avatar : '',
    model: typeof o.model === 'string' ? o.model : 'gpt-4o-mini',
    systemPrompt: typeof o.systemPrompt === 'string' ? o.systemPrompt : '',
  };
}

/** Read all persona YAML files from the personas directory. */
export function loadPersonas(): Record<string, PersonaConfig> {
  const personas: Record<string, PersonaConfig> = {};
  if (!fs.existsSync(PERSONAS_DIR)) {
    return personas;
  }
  const files = fs.readdirSync(PERSONAS_DIR, 'utf8');
  for (const file of files) {
    if (!file.endsWith('.yaml') && !file.endsWith('.yml')) continue;
    const key = file.replace(/\.(yaml|yml)$/, '');
    const filePath = path.join(PERSONAS_DIR, file);
    try {
      const content = fs.readFileSync(filePath, 'utf8');
      const parsed = YAML.parse(content);
      personas[key] = normalizePersona(parsed);
    } catch {
      // skip invalid or unreadable files
    }
  }
  return personas;
}

/** Save a single persona as a YAML file. Creates directory if needed. */
export function savePersona(key: string, config: unknown): void {
  const normalized = normalizePersona(config);
  const yaml = YAML.stringify(normalized);
  if (!fs.existsSync(PERSONAS_DIR)) {
    fs.mkdirSync(PERSONAS_DIR, { recursive: true });
  }
  const filePath = path.join(PERSONAS_DIR, `${key}.yaml`);
  fs.writeFileSync(filePath, yaml, 'utf8');
}
