// src/lib/ai/openai.ts

type ChatMsg = { role: "system" | "user" | "assistant"; content: string };

export async function chatOpenAI(opts: {
  apiKey: string;
  model: string;
  messages: ChatMsg[];
  baseUrl?: string; // 省略時は OpenAI 公式
}): Promise<string> {
  const baseUrl = (opts.baseUrl ?? "https://api.openai.com/v1").replace(/\/$/, "");
  const url = `${baseUrl}/chat/completions`;
  const model = opts.model === "gpt" ? "gpt-4o-mini" : opts.model;

  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${opts.apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      messages: opts.messages,
      temperature: 0.8,
    }),
  });

  if (!res.ok) {
    const t = await res.text().catch(() => "");
    throw new Error(`OpenAI API error: ${res.status} ${res.statusText} ${t}`);
  }

  const data = (await res.json()) as any;
  const text = data?.choices?.[0]?.message?.content;
  if (!text) throw new Error("OpenAI API: empty response");
  return String(text).trim();
}