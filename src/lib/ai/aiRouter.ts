import { personas } from "./personas";
import { chatOpenAI } from "./openai";

type HistoryItem = { speaker: string; text: string };

function buildMessages(
  agent: string,
  topic: string,
  history: HistoryItem[],
  prompt?: string
) {

  const persona = personas[agent];

  const historyText = history
    .slice(-8)
    .map(h => `${h.speaker}: ${h.text}`)
    .join("\n");

  return [
    {
      role: "system",
      content: persona.system.join("\n")
    },
    {
      role: "system",
      content: prompt ?? ""
    },
    {
      role: "user",
      content: `
テーマ
${topic}

会話履歴
${historyText}

相手の意見の「1つのポイント」にだけ反応してください
・1〜2文で返答
・長文は禁止
・会話口調
`
    }
  ] as any;
}

export async function runAI(params: {
  agent: string;
  model?: string;
  topic: string;
  history: HistoryItem[];
  prompt?: string;
  temperature?: number;
}) {
  const provider = process.env.AI_PROVIDER ?? "openai";
  const modelName = params.model ?? (provider === "openai" ? process.env.OPENAI_MODEL ?? "gpt-4o-mini" : process.env.LOCAL_MODEL);

  const messages = buildMessages(
  params.agent,
  params.topic,
  params.history,
  params.prompt
);

  // -------- OpenAI --------

  if(provider === "openai"){

    return {
              text: await chatOpenAI({
          apiKey: process.env.OPENAI_API_KEY!,
          model: modelName,
          messages
        })
    };


  }

  // -------- Local (LM Studio etc) --------

  if(provider === "local"){

    const res = await fetch(
      `${process.env.LOCAL_BASE_URL}/chat/completions`,
      {
        method:"POST",
        headers:{
          "Content-Type":"application/json"
        },
        body:JSON.stringify({
          model: modelName,
          messages
        })
      }
    );

    const data = await res.json();

    return {
      text:data.choices?.[0]?.message?.content ?? ""
    };

  }

  throw new Error(`Unknown provider ${provider}`);
}