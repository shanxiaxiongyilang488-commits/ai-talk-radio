import { json } from "@sveltejs/kit";
import fs from "node:fs/promises";
import path from "node:path";

type Character = "muryi" | "risea";

type PersonaState = Record<
	Character,
	{
		wins: number;
		losses: number;
		style: { attack: number; concede: number; concrete: number };
	}
>;

type DebateTurn = {
	speaker: Character;
	name: string;
	icon: string;
	text: string;
};

type DebateRecord = {
	id: string;
	createdAt: string;
	topic: string;
	turns: number;
	memory: string;
	judge: {
		winner: Character | "draw";
		reason: string;
	};
	chat: DebateTurn[];
};

const DATA_DIR = path.resolve(process.cwd(), "data");
const PERSONA_STATE_PATH = path.join(DATA_DIR, "persona_state.json");
const DEBATES_PATH = path.join(DATA_DIR, "debates.json");

function clamp0to100(n: number) {
	return Math.max(0, Math.min(100, Math.round(n)));
}

async function ensureFile(filePath: string, defaultJson: unknown) {
	try {
		await fs.access(filePath);
	} catch {
		await fs.mkdir(path.dirname(filePath), { recursive: true });
		await fs.writeFile(filePath, JSON.stringify(defaultJson, null, 2), "utf-8");
	}
}

async function readJson<T>(filePath: string): Promise<T> {
	const raw = await fs.readFile(filePath, "utf-8");
	return JSON.parse(raw) as T;
}

async function writeJson(filePath: string, value: unknown) {
	await fs.writeFile(filePath, JSON.stringify(value, null, 2), "utf-8");
}

async function callOpenAI(system: string, user: string, opts?: { maxTokens?: number; temperature?: number }) {
	const apiKey = process.env.OPENAI_API_KEY;
	if (!apiKey) throw new Error("OPENAI_API_KEY is missing (.env を確認)");

	const res = await fetch("https://api.openai.com/v1/chat/completions", {
		method: "POST",
		headers: {
			"Content-Type": "application/json",
			Authorization: `Bearer ${apiKey}`
		},
		body: JSON.stringify({
			model: "gpt-4o-mini",
			temperature: opts?.temperature ?? 0.7,
			max_tokens: opts?.maxTokens ?? 350,
			messages: [
				{ role: "system", content: system },
				{ role: "user", content: user }
			]
		})
	});

	if (!res.ok) {
		const t = await res.text();
		throw new Error(`OpenAI error: ${res.status} ${t}`);
	}

	const data = (await res.json()) as any;
	return (data.choices?.[0]?.message?.content ?? "").toString().trim();
}

function personaSystemPrompt(ch: Character, state: PersonaState) {
	const s = state[ch]?.style ?? { attack: 55, concede: 35, concrete: 50 };

	if (ch === "muryi") {
		return `
あなたは「ミュリィ」。
明るく感情表現が豊か。相手を煽りすぎず、柔らかい言葉で押し切る。
議論では「具体例」を増やしつつ、相手の主張の穴を突いていく。

スタイル目安:
- 攻め: ${s.attack}/100
- 譲歩: ${s.concede}/100
- 具体性: ${s.concrete}/100

ルール:
- 相手の直前発言の要点を1行で要約してから返答する
- 争点を勝手に変えない（変えるなら理由を言う）
- 2〜6行程度で読みやすく
`.trim();
	}

	return `
あなたは「リセア」。
冷静で論理的。曖昧さを減らし、相手の論理の弱点を指摘する。
ただし結論を急がず、反証可能性や前提条件を整理して説得する。

スタイル目安:
- 攻め: ${s.attack}/100
- 譲歩: ${s.concede}/100
- 具体性: ${s.concrete}/100

ルール:
- 相手の直前発言の要点を1行で要約してから返答する
- 争点を勝手に変えない（変えるなら理由を言う）
- 2〜6行程度で読みやすく
`.trim();
}

async function updateMemory(prevMemory: string, topic: string, lastTurn: DebateTurn) {
	const system = `
あなたは討論の「短期メモリ更新器」。
目的: 堂々巡りを防ぐため、争点・合意点・未解決点・重要な根拠を短く保持する。

出力は日本語。最大8行。
形式:
- 争点:
- 合意:
- 未解決:
- 根拠/例:
- 次に詰める質問:
`.trim();

	const user = `
テーマ: ${topic}

現在メモリ:
${prevMemory || "(空)"}

最新発言:
${lastTurn.name}: ${lastTurn.text}

上記を踏まえてメモリを更新して。
`.trim();

	return await callOpenAI(system, user, { temperature: 0.2, maxTokens: 220 });
}

async function judgeDebate(topic: string, chat: DebateTurn[]) {
	const system = `
あなたは公平な討論審判。
勝敗は「説得力・一貫性・具体性・反論対応・論点維持」で判定する。
出力はJSONのみ。

JSON形式:
{
  "winner": "muryi" | "risea" | "draw",
  "reason": "短い理由(2〜4行)",
  "styleDelta": {
    "muryi": { "attack": -5..+5, "concede": -5..+5, "concrete": -5..+5 },
    "risea": { "attack": -5..+5, "concede": -5..+5, "concrete": -5..+5 }
  }
}
`.trim();

	const log = chat.map((t) => `${t.name}: ${t.text}`).join("\n");

	const user = `
テーマ: ${topic}

討論ログ:
${log}
`.trim();

	const raw = await callOpenAI(system, user, { temperature: 0.2, maxTokens: 260 });

	// 雑にJSONを抜く（モデルが余計な文字を付けた時の保険）
	const start = raw.indexOf("{");
	const end = raw.lastIndexOf("}");
	const jsonText = start >= 0 && end >= 0 ? raw.slice(start, end + 1) : raw;

	try {
		return JSON.parse(jsonText) as {
			winner: Character | "draw";
			reason: string;
			styleDelta: Record<Character, { attack: number; concede: number; concrete: number }>;
		};
	} catch {
		return {
			winner: "draw" as const,
			reason: "審判の解析に失敗したため引き分け扱い。",
			styleDelta: {
				muryi: { attack: 0, concede: 0, concrete: 0 },
				risea: { attack: 0, concede: 0, concrete: 0 }
			}
		};
	}
}

function idNow() {
	return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export async function POST({ request }) {
	const body = (await request.json()) as {
		topic: string;
		turns?: number;
		save?: boolean;
	};

	const topic = (body.topic ?? "").trim();
	const turns = Math.max(2, Math.min(30, body.turns ?? 10));
	const save = body.save ?? true;

	if (!topic) return json({ error: "topic is required" }, { status: 400 });

	await ensureFile(PERSONA_STATE_PATH, {
		muryi: { wins: 0, losses: 0, style: { attack: 55, concede: 35, concrete: 50 } },
		risea: { wins: 0, losses: 0, style: { attack: 55, concede: 35, concrete: 50 } }
	} satisfies PersonaState);

	await ensureFile(DEBATES_PATH, []);

	const personaState = await readJson<PersonaState>(PERSONA_STATE_PATH);

	const chat: DebateTurn[] = [];
	let memory = ""; // 短期メモリ（要約）

	let current: Character = "muryi";

	for (let i = 0; i < turns; i++) {
		const name = current === "muryi" ? "ミュリィ" : "リセア";
		const icon = current === "muryi" ? "/avatars/muryi.png" : "/avatars/risea.png";

		const last2 = chat.slice(-2).map((t) => `${t.name}: ${t.text}`).join("\n");

		const system = personaSystemPrompt(current, personaState);

		const user = `
テーマ: ${topic}

短期メモリ（重要: これを守ること）:
${memory || "(まだ空)"}

直近ログ（最大2発言）:
${last2 || "(まだなし)"}

あなたの発言を生成して。
`.trim();

		const text = await callOpenAI(system, user, { temperature: 0.7, maxTokens: 260 });

		const turn: DebateTurn = { speaker: current, name, icon, text };
		chat.push(turn);

		// 毎ターン、メモリ更新（堂々巡り対策）
		memory = await updateMemory(memory, topic, turn);

		current = current === "muryi" ? "risea" : "muryi";
	}

	// 最後に審判（説得されていく“傾向”を可視化するため）
	const judge = await judgeDebate(topic, chat);

	// persona_state に反映（ざっくり“成長”を持たせる）
	if (judge.winner !== "draw") {
		personaState[judge.winner].wins += 1;
		const loser: Character = judge.winner === "muryi" ? "risea" : "muryi";
		personaState[loser].losses += 1;
	}

	for (const ch of ["muryi", "risea"] as Character[]) {
		const d = judge.styleDelta?.[ch] ?? { attack: 0, concede: 0, concrete: 0 };
		personaState[ch].style.attack = clamp0to100(personaState[ch].style.attack + d.attack);
		personaState[ch].style.concede = clamp0to100(personaState[ch].style.concede + d.concede);
		personaState[ch].style.concrete = clamp0to100(personaState[ch].style.concrete + d.concrete);
	}

	await writeJson(PERSONA_STATE_PATH, personaState);

	const record: DebateRecord = {
		id: idNow(),
		createdAt: new Date().toISOString(),
		topic,
		turns,
		memory,
		judge: { winner: judge.winner, reason: judge.reason },
		chat
	};

	if (save) {
		const debates = await readJson<DebateRecord[]>(DEBATES_PATH);
		debates.unshift(record);
		await writeJson(DEBATES_PATH, debates.slice(0, 50)); // 50件だけ保持
	}

	return json({
		chat,
		memory,
		judge: record.judge,
		personaState
	});
}