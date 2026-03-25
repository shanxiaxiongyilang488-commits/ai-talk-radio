<script lang="ts">

let audioCtx: AudioContext | null = null
import { onMount, onDestroy } from 'svelte'
import CharacterSettingsModal from '$lib/components/CharacterSettingsModal.svelte'
import CharacterList from '$lib/components/CharacterList.svelte'
import { MODEL_LABELS, BRAIN_LABELS, VOICE_ENGINE_LABELS } from '$lib/types'
import type { CharacterSettings, Turn } from '$lib/types'

// ── State ──────────────────────────────────────────────────────────────────
let characterSettings: CharacterSettings = $state({})

let topic = $state('AIが作った音楽は人間に受け入れられるようになるか')
let turnCount = $state(6)
let prompt = $state('・1〜2文で返答\n・長文は禁止\n・会話口調')

let isGenerating = $state(false)
let isPlaying = $state(false)
let muted = $state(false)

let speakingAgent = $state<string | null>(null)
let playingTurnIndex = $state<number | null>(null)

let allTurns = $state<Turn[]>([])
let errorMsg = $state('')

let showAgentSettings = $state(false)
let selectedAgent = $state<string | null>(null)

// ── Color palette ──────────────────────────────────────────────────────────
const COLOR_PALETTE = ['#ff8c42', '#4a90e2', '#26a69a', '#c084fc', '#f87171', '#34d399']

function agentColor(key: string): string {
  const keys = Object.keys(characterSettings)
  const idx = keys.indexOf(key)
  return COLOR_PALETTE[(idx >= 0 ? idx : 0) % COLOR_PALETTE.length]
}

// ── Personas ───────────────────────────────────────────────────────────────
async function fetchPersonas() {
  try {
    const res = await fetch('/api/personas')
    const data = await res.json()
    const incoming = data.personas ?? {}
    // 既存の変更を保持しつつ、新規キーのみincomingから取る
    characterSettings = { ...incoming, ...characterSettings }
    console.log('[fetchPersonas] merged. keys:', Object.keys(characterSettings))
  } catch (err) {
    console.error('Failed to load personas', err)
  }
}

onMount(() => fetchPersonas())
async function speakTurn(speakerKey: string, text: string) {
  if (muted) return

  try {
    console.log("TTS request:", speakerKey, text)

    const char = characterSettings[speakerKey]
    const voiceId = char?.voiceId
    const engine = char?.voiceEngine ?? 'elevenlabs'

    console.log('[speakTurn] speakerKey:', speakerKey)
    console.log('[speakTurn] engine:', engine, '/ voiceId:', voiceId)

    if (!voiceId) {
      console.warn("[speakTurn] voiceIdが見つかりません:", speakerKey)
      return
    }

    const res = await fetch("/api/speak", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, voiceId, engine })
    })

    if (!res.ok) {
      const errText = await res.text()
      console.error("TTS error:", errText)
      return
    }

    const blob = await res.blob()
    const url = URL.createObjectURL(blob)

    if (currentAudio) {
      currentAudio.pause()
      currentAudio = null
    }

    await new Promise<void>((resolve) => {
      currentAudio = new Audio(url)
      currentAudio.onended = () => {
        URL.revokeObjectURL(url)
        currentAudio = null
        speakingAgent = null
        resolve()
      }
      currentAudio.onerror = () => {
        URL.revokeObjectURL(url)
        currentAudio = null
        speakingAgent = null
        resolve()
      }
      currentAudio.play().catch(() => resolve())
    })
  } catch (err) {
    console.error("speakTurn error:", err)
    speakingAgent = null
  }
}
// ── Voice ──────────────────────────────────────────────────────────────────
let currentAudio: HTMLAudioElement | null = null



onDestroy(() => {
  if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel()
})

// ── Discussion (SSE streaming) ─────────────────────────────────────────────
async function startDiscussion() {
  if (isGenerating || isPlaying) return

  isGenerating = true
  allTurns = []
  speakingAgent = null
  playingTurnIndex = null
  errorMsg = ''

  try {
  const res = await fetch('/api/discuss', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
    topic,
    turnCount,
    prompt,
    agent: selectedAgent || 'risea',
    systemPrompt: prompt
  }),
  });
    if (!res.ok || !res.body) {
      errorMsg = `APIエラー: ${res.status}`
      isGenerating = false
      return
    }

    const reader = res.body.getReader()
    const decoder = new TextDecoder()
    let buf = ''

    while (true) {
      const { value, done } = await reader.read()
      if (done) break

      buf += decoder.decode(value, { stream: true })
      const lines = buf.split('\n')
      buf = lines.pop() ?? ''

      for (const line of lines) {
        if (!line.startsWith('data: ')) continue
        let parsed: any
        try { parsed = JSON.parse(line.slice(6)) } catch { continue }

        if (parsed.done) {
          isGenerating = false
          speakingAgent = null
          return
        }

        if (parsed.error && !parsed.text) {
          errorMsg = `ターン${parsed.turn + 1}エラー: ${parsed.error}`
          continue
        }

        const turn: Turn = { speaker: parsed.speaker, text: parsed.text }
        allTurns = [...allTurns, turn]
        playingTurnIndex = allTurns.length - 1
        speakingAgent = parsed.speaker
        scrollToBottom()
        playAll()
        
      }
    }
  } catch (err) {
    errorMsg = '討論生成エラー: ' + (err instanceof Error ? err.message : String(err))
  }

  isGenerating = false
  speakingAgent = null
}

// ── Playback ───────────────────────────────────────────────────────────────
async function playAll() {
  if (isPlaying) return
  if (isPlaying || allTurns.length === 0) return
  isPlaying = true
  

  for (let i = 0; i < allTurns.length; i++) {
  if (!isPlaying) break

  const turn = allTurns[i]
  playingTurnIndex = i
  speakingAgent = turn.speaker
  scrollToTurn(i)

  await speakTurn(turn.speaker, turn.text)
}

  isPlaying = false
  speakingAgent = null
  playingTurnIndex = null
}

function stopPlayback() {
  isPlaying = false
  speakingAgent = null
  playingTurnIndex = null
  
}

async function replayTurn(i: number) {
  if (!allTurns[i]) return
  stopPlayback()
  isPlaying = true
  playingTurnIndex = i
  speakingAgent = allTurns[i].speaker
  await speakTurn(allTurns[i].speaker, allTurns[i].text)
  isPlaying = false
  speakingAgent = null
  playingTurnIndex = null
}

// ── Scroll ─────────────────────────────────────────────────────────────────
function scrollToTurn(i: number) {
  document.getElementById(`turn-${i}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
}

function scrollToBottom() {
  setTimeout(() => {
    const el = document.getElementById(`turn-${allTurns.length - 1}`)
    el?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, 50)
}

// ── Character editor ───────────────────────────────────────────────────────
function openCharacterSettings(key: string) {
  selectedAgent = key
  showAgentSettings = true
}

function handleAddCharacter() {
  alert('キャラクター追加（未実装）')
}

function getModelColorClass(_model?: string) { return '' }
</script>

<svelte:head>
  <style>body { margin: 0; background: #0d0d12; }</style>
</svelte:head>

<div class="page">
  <div class="dashboard">

    <!-- Character list -->
    <section class="dashboard-section dashboard-panel"></section>
    <!-- ── Header ───────────────────────────────────────────────────────── -->
    <header class="dashboard-section">
      <div class="show-banner">
        <div class="show-title">AI Talk Radio</div>
        <div class="show-meta">
          {#if topic}
            <span class="show-topic">{topic}</span>
          {/if}
          {#if allTurns.length > 0 || isGenerating}
            <span class="show-turns">TURN {allTurns.length} / {turnCount}</span>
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
            min="2"
            max="30"
            disabled={isGenerating || isPlaying}
          />
        </label>

        <button
          class="btn btn-start"
          onclick={startDiscussion}
          disabled={isGenerating || isPlaying}
        >
          {isGenerating ? '生成中...' : isPlaying ? '再生中...' : '討論開始'}
        </button>

        {#if allTurns.length > 0 && !isGenerating}
          {#if isPlaying}
            <button class="btn btn-secondary" onclick={stopPlayback}>■ 停止</button>
          {:else}
            <button class="btn btn-secondary" onclick={playAll}>▶ 全て再生</button>
          {/if}
        {/if}

        <button
          class="btn btn-mute"
          onclick={() => { muted = !muted; if (muted && typeof speechSynthesis !== 'undefined') speechSynthesis.cancel() }}
        >
          {muted ? '🔇 OFF' : '🔊 ON'}
        </button>
      </div>

      <div class="prompt-row">
        <textarea
          class="prompt-input"
          bind:value={prompt}
          rows="2"
          placeholder="AIへの追加指示（例: 1〜2文で返答）"
          disabled={isGenerating || isPlaying}
        ></textarea>
      </div>

      {#if errorMsg}
        <div class="error-bar">{errorMsg}</div>
      {/if}
    </header>

    <!-- ── Stage ─────────────────────────────────────────────────────────── -->
    <section class="dashboard-section stage">
      {#each Object.entries(characterSettings) as [key, char]}
        {@const color = agentColor(key)}
        {@const isSpeaking = speakingAgent === key}
        <div
          class="agent-card"
          onclick={() => openCharacterSettings(key)}
          style="
            box-shadow: {isSpeaking ? `0 0 0 2px ${color}, 0 0 24px ${color}70` : 'none'};
            background: {isSpeaking ? `${color}17` : 'transparent'};
            border-color: {isSpeaking ? color : '#2a2a38'};
          "
        >
          <div class="avatar-ring" class:pulse={isSpeaking} style="--pulse-color: {color}60">
            {#if char.avatar}
              <img class="agent-avatar" src={char.avatar} alt={char.name} />
            {:else}
              <span class="agent-avatar-initial" style="color:{color}">
                {char.name.slice(0, 1)}
              </span>
            {/if}
          </div>

          <span class="agent-name" style="color: {isSpeaking ? color : '#c0c0d0'}">
            {char.name}
          </span>

          <div class="agent-meta">
            <span class="agent-badge brain">{BRAIN_LABELS[char.brain] ?? char.brain ?? ''}</span>
            <span class="agent-badge voice">{VOICE_ENGINE_LABELS[char.voiceEngine] ?? char.voiceEngine ?? ''}</span>
          </div>

          <div class="speaking-dots" style="visibility: {isSpeaking ? 'visible' : 'hidden'}">
            <span class="dot" style="background:{color}"></span>
            <span class="dot" style="background:{color}; animation-delay:0.2s"></span>
            <span class="dot" style="background:{color}; animation-delay:0.4s"></span>
          </div>
        </div>
      {/each}
    </section>

    <!-- ── Loading ────────────────────────────────────────────────────────── -->
    {#if isGenerating}
      <div class="loading-bar">
        <span class="spinner"></span>
        AIが討論を生成しています... ({allTurns.length} / {turnCount} ターン完了)
      </div>
    {/if}

    <!-- ── Transcript ─────────────────────────────────────────────────────── -->
    {#if allTurns.length > 0}
      <section class="dashboard-section">
        <h2 class="transcript-title">討論ログ</h2>
        <div class="transcript">
          {#each allTurns as turn, i}
            {@const color = agentColor(turn.speaker)}
            {@const char = characterSettings[turn.speaker] ?? { name: turn.speaker }}
            {@const isActive = playingTurnIndex === i}
            <div
              id="turn-{i}"
              class="turn-row"
              style="
                box-shadow: {isActive ? `0 0 0 1.5px ${color}, 0 0 14px ${color}38` : 'none'};
                border-color: {isActive ? color : '#24242f'};
                background: {isActive ? `${color}17` : '#16161e'};
              "
            >
              {#if char.avatar}
                <img
                  class="turn-avatar"
                  src={char.avatar}
                  alt={char.name}
                  style="border-color: {color}"
                />
              {:else}
                <div class="turn-avatar turn-avatar-initial" style="border-color:{color}; color:{color}">
                  {char.name.slice(0, 1)}
                </div>
              {/if}

              <div class="bubble">
                <div class="bubble-header">
                  <span class="bubble-name" style="color:{color}">{char.name}</span>
                  <span class="turn-num">#{i + 1}</span>
                  {#if isActive && isPlaying}
                    <span class="live-badge" style="border-color:{color}; color:{color}">▶ 再生中</span>
                  {/if}
                  <button
                    class="replay-btn"
                    onclick={() => replayTurn(i)}
                    disabled={isPlaying || isGenerating}
                    title="このターンを再生"
                  >
                    {playingTurnIndex === i && isPlaying ? '▶...' : '▶'}
                  </button>
                </div>
                <p class="bubble-text">{turn.text}</p>
              </div>
            </div>
          {/each}
        </div>
      </section>
    {/if}

  </div>

  <!-- ── Character settings modal ─────────────────────────────────────────── -->
  <CharacterSettingsModal
    open={showAgentSettings}
    agentKey={selectedAgent}
    name={selectedAgent ? (characterSettings[selectedAgent]?.name ?? '') : ''}
    avatar={selectedAgent ? (characterSettings[selectedAgent]?.avatar ?? '') : ''}
    brain={selectedAgent ? (characterSettings[selectedAgent]?.brain ?? 'openai') : 'openai'}
    voiceEngine={selectedAgent ? (characterSettings[selectedAgent]?.voiceEngine ?? 'browserTTS') : 'browserTTS'}
    voiceId={selectedAgent ? (characterSettings[selectedAgent]?.voiceId ?? '') : ''}
    systemPrompt={selectedAgent ? (characterSettings[selectedAgent]?.systemPrompt ?? '') : ''}
    onsave={(data) => {
      if (selectedAgent) {
        const key = selectedAgent
        characterSettings = {
          ...characterSettings,
          [key]: { ...characterSettings[key], ...data }
        }
        console.log('[onsave] key:', key)
        console.log('[onsave] voiceEngine:', characterSettings[key]?.voiceEngine)
        console.log('[onsave] voiceId:', characterSettings[key]?.voiceId)
      }
    }}
    onclose={() => {
      showAgentSettings = false
      selectedAgent = null
    }}
  />
</div>

<style>
  /* ── Base ─────────────────────────────────────────────────────────────── */
  .page {
    min-height: 100vh;
    font-family: system-ui, -apple-system, 'Segoe UI', sans-serif;
    color: #e0e0ee;
    padding: 32px 24px 80px;
  }

  .dashboard {
    max-width: 900px;
    margin: 0 auto;
    display: flex;
    flex-direction: column;
  }

  .dashboard-section { margin-bottom: 32px; }
  .dashboard-panel { margin-bottom: 28px; }

  /* ── Character list panel (global) ────────────────────────────────────── */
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

  :global(.character-row:last-child) { border-bottom: none; }
  :global(.character-row.hoverable:hover) { background: #21213a; }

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

  /* ── Header ───────────────────────────────────────────────────────────── */
  header { margin-bottom: 0; }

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
    background: rgba(255, 255, 255, 0.05);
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
    border: 1px solid rgba(239, 68, 68, 0.5);
    border-radius: 20px;
    background: rgba(239, 68, 68, 0.1);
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
    margin-bottom: 10px;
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

  .prompt-row { margin-bottom: 4px; }

  .prompt-input {
    width: 100%;
    padding: 8px 12px;
    background: #1b1b26;
    border: 1px solid #30303f;
    border-radius: 8px;
    color: #b0b0c8;
    font-size: 0.85rem;
    resize: vertical;
    box-sizing: border-box;
    font-family: inherit;
  }
  .prompt-input:focus { outline: none; border-color: #505060; }
  .prompt-input:disabled { opacity: 0.5; }

  /* ── Buttons ──────────────────────────────────────────────────────────── */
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

  /* ── Stage ────────────────────────────────────────────────────────────── */
  .stage {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 24px;
    padding: 24px 0;
  }

  .agent-card {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 10px;
    padding: 20px 24px 16px;
    border: 2px solid #2a2a38;
    border-radius: 20px;
    width: 160px;
    cursor: pointer;
    transition: box-shadow 0.3s ease, border-color 0.3s ease, background 0.3s ease;
  }

  .avatar-ring {
    --pulse-color: rgba(255, 255, 255, 0.2);
    width: 80px;
    height: 80px;
    min-width: 80px;
    min-height: 80px;
    border-radius: 50%;
    overflow: hidden;
    flex-shrink: 0;
  }
  .avatar-ring.pulse { animation: pulse-ring 1.3s ease-in-out infinite; }

  @keyframes pulse-ring {
    0%, 100% { box-shadow: 0 0 0 0 var(--pulse-color); }
    50%       { box-shadow: 0 0 0 8px var(--pulse-color); }
  }

  .agent-avatar { width: 100%; height: 100%; object-fit: cover; display: block; }

  .agent-avatar-initial {
    width: 100%;
    height: 100%;
    display: grid;
    place-items: center;
    font-weight: 700;
    font-size: 28px;
  }

  .turn-avatar-initial {
    display: grid;
    place-items: center;
    font-weight: 700;
    font-size: 18px;
    background: #0f0f1a;
    border-radius: 50%;
  }

  .agent-name {
    font-size: 0.95rem;
    font-weight: 700;
    letter-spacing: 0.03em;
    transition: color 0.3s;
  }

  .agent-meta {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
  }

  .agent-badge {
    font-size: 0.68rem;
    padding: 2px 8px;
    border-radius: 20px;
    font-weight: 600;
    letter-spacing: 0.04em;
    white-space: nowrap;
  }

  .agent-badge.brain {
    background: rgba(124, 92, 191, 0.2);
    border: 1px solid rgba(124, 92, 191, 0.4);
    color: #c084fc;
  }

  .agent-badge.voice {
    background: rgba(74, 144, 226, 0.15);
    border: 1px solid rgba(74, 144, 226, 0.35);
    color: #7eb8f7;
  }

  /* ── Speaking dots ────────────────────────────────────────────────────── */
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

  /* ── Loading ──────────────────────────────────────────────────────────── */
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

  /* ── Transcript ───────────────────────────────────────────────────────── */
  .transcript-title {
    font-size: 0.9rem;
    font-weight: 700;
    letter-spacing: 0.06em;
    color: #888;
    margin: 0 0 16px 0;
    text-transform: uppercase;
  }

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

  .bubble-name { font-weight: 700; font-size: 0.95rem; }
  .turn-num { font-size: 0.75rem; color: #484858; flex: 1; }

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
