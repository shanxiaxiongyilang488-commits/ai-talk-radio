import { json } from '@sveltejs/kit';
import { runAI } from '$lib/ai/aiRouter';

export async function GET() {
  const { text } = await runAI({
    agent: 'menoa',
    topic: '討論に使える面白いテーマを1文で提案してください。例：「AIに創造性はあるか？」「SNSは人を幸せにするか？」。テーマだけを返してください。',
    history: []
  });

  return json({ topic: text });
}
