import { json } from '@sveltejs/kit';
import { loadPersonas, savePersona } from '$lib/personas/loader.server';

export async function GET() {
  const personas = loadPersonas();
  return json({ personas });
}

export async function POST({ request }) {
  const data = await request.json();
  const { key, config } = data;
  if (!key || typeof key !== 'string') {
    return json({ success: false, error: 'key required' }, { status: 400 });
  }
  try {
    savePersona(key, config ?? {});
    return json({ success: true });
  } catch (err) {
    return json(
      { success: false, error: err instanceof Error ? err.message : 'Failed to save' },
      { status: 500 }
    );
  }
}
