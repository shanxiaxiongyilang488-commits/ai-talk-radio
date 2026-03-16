<script lang="ts">
import { onMount } from "svelte"
import CharacterSettingsModal from "$lib/components/CharacterSettingsModal.svelte"
import CharacterList from "$lib/components/CharacterList.svelte"
import type { AgentKey, CharacterConfig } from "$lib/types"
import { MODEL_LABELS } from "$lib/types"


function getDefaultCharacterConfig() {
  return {
    model: "",
    systemPrompt: ""
  }
}

let personas = $state([])

// ── Agent metadata ─────────────────────────────────────────────────────────
const AGENTS = {
  muryi: {
    name: "ミュリィ",
    avatar: "/avatars/muryi.png",
    color: "#ff8c42",
    cardGlow: "0 0 0 2px #ff8c42, 0 0 24px rgba(255,140,66,0.45)",
    turnGlow: "0 0 0 1.5px #ff8c42, 0 0 14px rgba(255,140,66,0.22)",
    bgSoft: "rgba(255,140,66,0.09)",
    pulseColor: "rgba(255,140,66,0.38)"
  },
  risea: {
    name: "リセア",
    avatar: "/avatars/risea.png",
    color: "#4a90e2",
    cardGlow: "0 0 0 2px #4a90e2, 0 0 24px rgba(74,144,226,0.45)",
    turnGlow: "0 0 0 1.5px #4a90e2, 0 0 14px rgba(74,144,226,0.22)",
    bgSoft: "rgba(74,144,226,0.09)",
    pulseColor: "rgba(74,144,226,0.38)"
  },
  menoa: {
    name: "メノア",
    avatar: "/avatars/menoa.png",
    color: "#26a69a",
    cardGlow: "0 0 0 2px #26a69a, 0 0 24px rgba(38,166,154,0.45)",
    turnGlow: "0 0 0 1.5px #26a69a, 0 0 14px rgba(38,166,154,0.22)",
    bgSoft: "rgba(38,166,154,0.09)",
    pulseColor: "rgba(38,166,154,0.38)"
  }
} as const;

type Character = {
  name: string
  avatar?: string
  model?: string
}

type CharacterSettings = Record<string, Character>

type AgentKey = "muryi" | "risea" | "menoa"

type Turn = {
  speaker: AgentKey
  text: string
}

let characterSettings: CharacterSettings = {}



function getModelColorClass(model?: string){
  if(!model) return ""
  if(model==="openai") return "model-openai"
  if(model==="qwen") return "model-qwen"
  if(model==="local") return "model-local"
  return ""
}

function openCharacterSettings(key: AgentKey){
  selectedAgent = key
  showAgentSettings = true
}

function handleAddCharacter(){
  alert("キャラクター追加（未実装）")
}

let topic = $state("AIが作った音楽は人間に受け入れられるようになるか")
let turnCount = $state(10)

let isGenerating = $state(false)
let isPlaying = $state(false)
let muted = $state(false)

let speakingAgent = $state<AgentKey | null>(null)
let playingTurnIndex = $state<number | null>(null)

let allTurns = $state<Turn[]>([])
let visibleTurns = $state<Turn[]>([])

let errorMsg = $state("")

let prompt = $state("・1〜2文で返答\n・長文は禁止\n・会話口調")

let showAgentSettings = $state(false)
let selectedAgent = $state<AgentKey | null>(null)

async function startDiscussion(){

  isGenerating = true

  try{

    const res = await fetch("/api/discussion",{
      method:"POST",
      headers:{
        "Content-Type":"application/json"
      },
      body:JSON.stringify({
        topic,
        turns:turnCount
      })
    })

    const data = await res.json()

    allTurns = data
    visibleTurns = data

  }catch(err){

    errorMsg = "討論生成エラー"

  }

  isGenerating = false
}

function playAll() {
  isPlaying = true
  playingTurnIndex = 0
  speakingAgent = visibleTurns[0]?.speaker ?? null
}

function replayTurn(i:number){
  if(!visibleTurns[i]) return
  playingTurnIndex = i
  speakingAgent = visibleTurns[i].speaker
}

function fetchPersonas(){
  console.log("reload personas")
}



</script>


<svelte:head>
  <style>body { margin: 0; background: #0d0d12; }</style>
</svelte:head>

<div class="page">
  <div class="dashboard">
    <!-- ── AI Character List Panel ────────────────────────────────── -->
    <section class="dashboard-section dashboard-panel">
      <CharacterList
        {characterSettings}
        onaddcharacter={handleAddCharacter}
        onedit={(key) => openCharacterSettings(key as AgentKey)}
        {MODEL_LABELS}
        {getModelColorClass}
      />
    </section>

    <!-- ── Header ─────────────────────────────────────────────────────────── -->
    <header class="dashboard-section">

    <!-- Talk show banner -->
    <div class="show-banner">
      <div class="show-title">AI Talk Radio</div>

      <div class="show-meta">
        {#if topic}
          <span class="show-topic">{topic}</span>
        {/if}

        {#if visibleTurns.length > 0 || isGenerating}
          <span class="show-turns">
            TURN {visibleTurns.length} / {turnCount}
          </span>
        {/if}
      </div>

      {#if isGenerating || isPlaying}
        <div class="live-indicator">
          <span class="live-dot"></span>
          <span class="live-text">LIVE</span>
        </div>
      {/if}
    </div>

    <div class="controls">
      <input
        class="topic-input"
        type="text"
        bind:value={topic}
        placeholder="討論テーマを入力"
        disabled={isGenerating || isPlaying}
      />

      <label class="turn-label">
        ターン
        <input
          class="turn-input"
          type="number"
          bind:value={turnCount}
          min="3"
          max="30"
          disabled={isGenerating || isPlaying}
        />
      </label>

      <button
        class="btn btn-start"
        on:click={startDiscussion}
        disabled={isGenerating || isPlaying}
      >
        {isGenerating ? "生成中..." : isPlaying ? "再生中..." : "討論開始"}
      </button>

      {#if allTurns.length > 0 && !isGenerating}
        <button
          class="btn btn-secondary"
          on:click={playAll}
          disabled={isPlaying}
        >全て再生</button>
      {/if}

      <button class="btn btn-mute" on:click={() => (muted = !muted)}>
        {muted ? "🔇 OFF" : "🔊 ON"}
      </button>
    </div>

    {#if errorMsg}
      <div class="error-bar">{errorMsg}</div>
    {/if}
  </header>

    <!-- ── Stage: agent spotlight ─────────────────────────────────────────── -->
    <section class="dashboard-section stage">
    {#each Object.entries(AGENTS) as [key, agent]}
      {@const agentKey = key as AgentKey}
      {@const isSpeaking = speakingAgent === agentKey}
      {@const char = characterSettings[agentKey] ?? getDefaultCharacterConfig()}
      <div
        class="agent-card"
        on:click={() => openCharacterSettings(agentKey)}
        style="
          box-shadow: {isSpeaking ? agent.cardGlow : 'none'};
          background: {isSpeaking ? agent.bgSoft : 'transparent'};
          border-color: {isSpeaking ? agent.color : '#2a2a38'};
        "
      >
        <div
          class="avatar-ring"
          class:pulse={isSpeaking}
          style="--pulse-color: {agent.pulseColor}"
        >
          <img class="agent-avatar" src={char.avatar} alt={char.name} />
        </div>

        <span class="agent-name" style="color: {isSpeaking ? agent.color : '#c0c0d0'}">
          {char.name}
        </span>
        <span class="agent-model">
          MODEL_LABELS[characterSettings?.[agentKey]?.model] ?? ""
          </span>
        <div class="speaking-dots" style="visibility: {isSpeaking ? 'visible' : 'hidden'}">
          <span class="dot" style="background:{agent.color}"></span>
          <span class="dot" style="background:{agent.color}; animation-delay:0.2s"></span>
          <span class="dot" style="background:{agent.color}; animation-delay:0.4s"></span>
        </div>
      </div>
    {/each}
  </section>

    <!-- ── Loading ────────────────────────────────────────────────────────── -->
    {#if isGenerating}
      <div class="loading-bar">
        <span class="spinner"></span>
        AIが議論を生成しています...
      </div>
    {/if}

    <!-- ── Transcript ─────────────────────────────────────────────────────── -->
    <section class="dashboard-section">
      <h2 class="transcript-title">討論ログ</h2>
      <div class="transcript">
    {#each visibleTurns as turn, i}
      {@const agent = AGENTS[turn.speaker]}
      {@const char = characterSettings[turn.speaker] ?? getDefaultCharacterConfig()}
      {@const isActive = playingTurnIndex === i}
      <div
        class="turn-row"
        style="
          box-shadow: {isActive ? agent.turnGlow : 'none'};
          border-color: {isActive ? agent.color : '#24242f'};
          background: {isActive ? agent.bgSoft : '#16161e'};
        "
      >
        <img
          class="turn-avatar"
          src={char.avatar}
          alt={char.name}
          style="border-color: {agent.color}"
        />

        <div class="bubble">
          <div class="bubble-header">
            <span class="bubble-name" style="color:{agent.color}">{char.name}</span>
            <span class="turn-num">#{i + 1}</span>

            {#if isActive}
              <span class="live-badge" style="border-color:{agent.color}; color:{agent.color}">
                ▶ 再生中
              </span>
            {/if}

            <button
              class="replay-btn"
              on:click={() => replayTurn(i)}
              disabled={isPlaying || isGenerating}
              title="このターンを再生"
            >
              {playingTurnIndex === i ? "▶..." : "▶"}
            </button>
          </div>

          <p class="bubble-text">{turn.text}</p>
        </div>
      </div>
    {/each}
      </div>
    </section>
  </div>

  <CharacterSettingsModal
  open={showAgentSettings}
  agentKey={selectedAgent}

  
  on:save={async (e) => {

  await fetch("/save", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      agentKey: selectedAgent,
      ...e.detail
    })
  })

  await fetchPersonas()

}}

  on:close={() => {
  showAgentSettings = false;
  selectedAgent = null;
}}
/>
</div>

<style>
  /* ── Base ────────────────────────────────────────────────────────────── */
  .page {
    min-height: 100vh;
    font-family: system-ui, -apple-system, "Segoe UI", sans-serif;
    color: #e0e0ee;
    padding: 32px 24px 80px;
  }

  .dashboard {
    max-width: 900px;
    margin: 0 auto;
    display: flex;
    flex-direction: column;
    gap: 0;
  }

  .dashboard-section {
    margin-bottom: 32px;
  }

  .dashboard-section:last-child {
    margin-bottom: 0;
  }

  .dashboard-panel {
    margin-bottom: 28px;
  }

  /* ── Character List Panel (global: rendered by child component) ───────── */
  :global(.character-list-panel) {
    background: #161620;
    border-radius: 14px;
    border: 1px solid #23233a;
    box-shadow: 0 4px 20px rgba(0, 0, 0, 0.2);
    padding: 16px 20px;
  }

  :global(.character-row) {
    display: flex;
    align-items: center;
    gap: 14px;
    padding: 12px 8px;
    border-bottom: 1px solid #23233a;
    cursor: pointer;
    transition: background 0.15s;
    min-height: 56px;
  }

  :global(.character-row:last-child) {
    border-bottom: none;
  }

  :global(.character-row.hoverable:hover) {
    background: #21213a;
  }

  :global(.avatar-list-circle) {
    width: 44px;
    height: 44px;
    min-width: 44px;
    min-height: 44px;
    border-radius: 50%;
    overflow: hidden;
    border: 2px solid #34344a;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    background: #131327;
  }

  :global(.avatar-list-circle img) {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }

  .model-dot {
    width: 10px;
    height: 10px;
    border-radius: 100%;
    display: inline-block;
    vertical-align: middle;
    margin-right: 3px;
    margin-bottom: 1px;
    border: 1.5px solid #23233a;
  }
  .model-gpt {
    background: #19c37d;
  }
  .model-claude {
    background: #ff8c42;
  }
  .model-gemini {
    background: #4285f4;
  }

  /* ── Header ──────────────────────────────────────────────────────────── */
  header { margin-bottom: 0; }

  /* Talk show banner */
  .show-banner {
    display: flex;
    align-items: center;
    gap: 16px;
    padding: 14px 20px;
    margin-bottom: 16px;
    background: linear-gradient(90deg, #0f0f1a 0%, #1a1030 50%, #0f0f1a 100%);
    border: 1px solid #2e2040;
    border-radius: 12px;
    flex-wrap: wrap;
  }

  .show-title {
    font-size: 1.35rem;
    font-weight: 900;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    background: linear-gradient(90deg, #c084fc, #818cf8, #38bdf8);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
    white-space: nowrap;
    flex-shrink: 0;
  }

  .show-meta {
    display: flex;
    align-items: center;
    gap: 14px;
    flex: 1;
    min-width: 0;
    flex-wrap: wrap;
  }

  .show-topic {
    font-size: 0.88rem;
    color: #b0b0c8;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    max-width: 400px;
    padding: 3px 10px;
    background: rgba(255,255,255,0.05);
    border-radius: 20px;
    border: 1px solid #30304a;
  }

  .show-turns {
    font-size: 0.78rem;
    font-weight: 700;
    letter-spacing: 0.08em;
    color: #6060a0;
    white-space: nowrap;
  }

  .live-indicator {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 4px 10px;
    border: 1px solid rgba(239,68,68,0.5);
    border-radius: 20px;
    background: rgba(239,68,68,0.1);
    flex-shrink: 0;
  }

  .live-dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: #ef4444;
    animation: live-blink 1s ease-in-out infinite;
    flex-shrink: 0;
  }

  @keyframes live-blink {
    0%, 100% { opacity: 1; box-shadow: 0 0 6px #ef4444; }
    50%       { opacity: 0.35; box-shadow: none; }
  }

  .live-text {
    font-size: 0.72rem;
    font-weight: 900;
    letter-spacing: 0.14em;
    color: #ef4444;
  }

  .controls {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    align-items: center;
  }

  .topic-input {
    flex: 1;
    min-width: 200px;
    padding: 9px 13px;
    background: #1b1b26;
    border: 1px solid #30303f;
    border-radius: 8px;
    color: #e0e0ee;
    font-size: 0.95rem;
  }
  .topic-input:focus { outline: none; border-color: #505060; }
  .topic-input:disabled { opacity: 0.5; }

  .turn-label {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 0.85rem;
    color: #888;
    white-space: nowrap;
  }
  .turn-input {
    width: 58px;
    padding: 8px 6px;
    background: #1b1b26;
    border: 1px solid #30303f;
    border-radius: 8px;
    color: #e0e0ee;
    font-size: 0.9rem;
    text-align: center;
  }
  .turn-input:disabled { opacity: 0.5; }

  .btn {
    padding: 9px 18px;
    border: none;
    border-radius: 8px;
    font-size: 0.9rem;
    font-weight: 700;
    cursor: pointer;
    transition: opacity 0.15s, transform 0.1s;
  }
  .btn:disabled { opacity: 0.4; cursor: not-allowed; }
  .btn:not(:disabled):active { transform: scale(0.97); }

  .btn-start {
    background: linear-gradient(135deg, #7c5cbf 0%, #4a90e2 100%);
    color: #fff;
  }
  .btn-secondary {
    background: #1b1b26;
    border: 1px solid #40405a;
    color: #ccc;
  }
  .btn-mute {
    background: #1b1b26;
    border: 1px solid #40405a;
    color: #ccc;
    min-width: 80px;
  }

  .error-bar {
    margin-top: 10px;
    padding: 10px 14px;
    background: #2c1616;
    color: #f87171;
    border-radius: 8px;
    font-size: 0.88rem;
  }

  /* ── Stage ───────────────────────────────────────────────────────────── */
  .stage {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 24px;
    max-width: 100%;
    padding: 24px 0;
  }

  .agent-card {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12px;
    padding: 24px 28px 18px;
    border: 2px solid #2a2a38;
    border-radius: 20px;
    width: 160px;
    transition: box-shadow 0.3s ease, border-color 0.3s ease, background 0.3s ease;
  }

  .avatar-ring {
    --pulse-color: rgba(255,255,255,0.2);
    width: 80px;
    height: 80px;
    min-width: 80px;
    min-height: 80px;
    border-radius: 50%;
    overflow: hidden;
    flex-shrink: 0;
  }
  .avatar-ring.pulse {
    animation: pulse-ring 1.3s ease-in-out infinite;
  }

  @keyframes pulse-ring {
    0%, 100% { box-shadow: 0 0 0 0 var(--pulse-color); }
    50%       { box-shadow: 0 0 0 8px var(--pulse-color); }
  }

  .agent-avatar {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }

  .agent-name {
    font-size: 0.95rem;
    font-weight: 700;
    letter-spacing: 0.03em;
    transition: color 0.3s;
  }

  .agent-model {
    font-size: 0.8rem;
    color: #888;
  }

  /* ── Speaking dots ───────────────────────────────────────────────────── */
  .speaking-dots {
    display: flex;
    gap: 5px;
    height: 14px;
    align-items: center;
  }

  .dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    animation: dot-bounce 1.2s infinite ease-in-out;
  }

  @keyframes dot-bounce {
    0%, 80%, 100% { transform: translateY(0);    opacity: 0.35; }
    40%            { transform: translateY(-5px); opacity: 1; }
  }

  /* ── Transcript section title ────────────────────────────────────────── */
  .transcript-title {
    font-size: 0.9rem;
    font-weight: 700;
    letter-spacing: 0.06em;
    color: #888;
    margin: 0 0 16px 0;
    text-transform: uppercase;
  }

  /* ── Loading ─────────────────────────────────────────────────────────── */
  .loading-bar {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 16px 20px;
    background: #1b1b26;
    border-radius: 12px;
    margin-bottom: 24px;
    font-size: 0.9rem;
    color: #888;
    border: 1px solid #2a2a38;
  }

  .spinner {
    display: inline-block;
    width: 18px;
    height: 18px;
    border: 3px solid #333;
    border-top-color: #7c5cbf;
    border-radius: 50%;
    animation: spin 0.75s linear infinite;
    flex-shrink: 0;
  }

  @keyframes spin { to { transform: rotate(360deg); } }

  /* ── Transcript ──────────────────────────────────────────────────────── */
  .transcript {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  .turn-row {
    display: flex;
    gap: 16px;
    align-items: flex-start;
    padding: 18px 20px;
    background: #16161e;
    border: 1.5px solid #24242f;
    border-radius: 16px;
    transition: box-shadow 0.25s ease, border-color 0.25s ease, background 0.25s ease;
  }

  .turn-avatar {
    width: 44px;
    height: 44px;
    min-width: 44px;
    min-height: 44px;
    border-radius: 50%;
    object-fit: cover;
    flex-shrink: 0;
    border: 2px solid transparent;
  }

  .bubble { flex: 1; min-width: 0; }

  .bubble-header {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 7px;
    flex-wrap: wrap;
  }

  .bubble-name {
    font-weight: 700;
    font-size: 0.95rem;
  }

  .turn-num {
    font-size: 0.75rem;
    color: #484858;
    flex: 1;
  }

  .live-badge {
    font-size: 0.72rem;
    font-weight: 700;
    padding: 2px 7px;
    border: 1px solid;
    border-radius: 20px;
    letter-spacing: 0.04em;
    animation: badge-pulse 1s ease-in-out infinite;
  }

  @keyframes badge-pulse {
    0%, 100% { opacity: 1; }
    50%       { opacity: 0.55; }
  }

  .replay-btn {
    padding: 3px 10px;
    font-size: 0.78rem;
    font-weight: 600;
    background: #22222f;
    border: 1px solid #38384a;
    border-radius: 6px;
    color: #999;
    cursor: pointer;
    transition: background 0.15s, color 0.15s;
  }
  .replay-btn:hover:not(:disabled) { background: #2e2e3e; color: #ddd; }
  .replay-btn:disabled { opacity: 0.35; cursor: not-allowed; }

  .bubble-text {
    margin: 0;
    font-size: 0.95rem;
    line-height: 1.72;
    color: #c8c8da;
    white-space: pre-wrap;
    word-break: break-word;
  }
</style>
