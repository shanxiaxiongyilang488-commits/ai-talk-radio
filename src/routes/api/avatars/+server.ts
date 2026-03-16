import { json } from '@sveltejs/kit';
import fs from 'fs';
import path from 'path';

const AVATAR_EXTS = ['.png', '.jpg', '.jpeg', '.gif', '.webp'];

export async function GET() {
  const avatarsDir = path.join(process.cwd(), 'static', 'avatars');
  let files: string[] = [];
  try {
    if (fs.existsSync(avatarsDir)) {
      files = fs.readdirSync(avatarsDir)
        .filter((f) => AVATAR_EXTS.includes(path.extname(f).toLowerCase()))
        .sort();
    }
  } catch (_) {
    // ignore
  }
  return json({ avatars: files });
}
