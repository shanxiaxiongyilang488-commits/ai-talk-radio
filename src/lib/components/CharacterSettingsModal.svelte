<script lang="ts">

import { createEventDispatcher } from "svelte";



const dispatch = createEventDispatcher<any>();

const {
 open = false,
 agentKey = null,
 name = "",
 avatar = "",
 model = "gpt-4o-mini",
 systemPrompt = ""
} = $props();

const AI_MODELS = [
 { value: "gpt-4o-mini", label: "GPT" },
 { value: "claude", label: "Claude" },
 { value: "gemini", label: "Gemini" }
] as const;

let editName = $state("");
let editAvatar = $state("");
let editModel = $state("");
let editSystemPrompt = $state("");

$effect(() => {
 if (open && agentKey !== null) {
  editName = name;
  editAvatar = avatar;
  editModel = model;
  editSystemPrompt = systemPrompt;
 }
});

function handleFile(e: Event) {
 const input = e.currentTarget as HTMLInputElement;
 const file = input.files?.[0];

 if (!file || !file.type.startsWith("image/")) return;

 const reader = new FileReader();

 reader.onload = () => {
  editAvatar = reader.result as string;
 };

 reader.readAsDataURL(file);

 input.value = "";
}

function save() {
 dispatch("save", {
  name: editName.trim() || name,
  avatar: editAvatar || avatar,
  model: editModel || model,
  systemPrompt: editSystemPrompt.trim()
 });
}

function close() {
 dispatch("close");
}

let overlayEl = $state<HTMLDivElement | null>(null);

function handleOverlayKey(e: KeyboardEvent) {
 if (e.key === "Escape") close();
}


</script>

{#if open}
  <div
  bind:this={overlayEl}
  class="overlay"
  onclick={close}
  onkeydown={handleOverlayKey}
  tabindex="0"
  role="button"
  aria-label="Character Editor を閉じる"
>
    <div
          class="panel"
          role="dialog"
          aria-modal="true"
          aria-label="Character Editor"
          tabindex="0"
          onclick={(e) => e.stopPropagation()}
          onkeydown={(e) => e.stopPropagation()}
        >
      <div class="panel-head">
        <div class="eyebrow">CHARACTER EDITOR</div>
        <button class="icon-close" type="button" onclick={close} aria-label="閉じる">✕</button>
      </div>

      <!-- Avatar upload -->
<div class="field avatar-field">
  <label for="avatar">AVATAR</label>

  <div class="avatar-upload-row">

    <div class="avatar-preview">
      {#if editAvatar && (editAvatar.startsWith("data:") || editAvatar.startsWith("http"))}
        <img src={editAvatar} alt="" />
      {:else}
        <span class="avatar-initial">{editName.slice(0,1) || "?"}</span>
      {/if}
    </div>

    <div class="avatar-actions">
      <label class="upload-btn">
        <input
          id="avatar"
          type="file"
          accept="image/*"
          onchange={handleFile}
        />
        画像を選択
      </label>
    </div>

  </div>
</div>


<!-- Character name -->
<div class="field">
  <label for="name">CHARACTER NAME</label>

  <input
    id="name"
    type="text"
    class="text-input"
    bind:value={editName}
    placeholder="キャラ名"
  />
</div>


<!-- AI model -->
<div class="field">
  <label for="model">AI MODEL</label>

  <div class="select-wrap">
    <select
      id="model"
      bind:value={editModel}
    >
      {#each AI_MODELS as m}
        <option value={m.value}>{m.label}</option>
      {/each}
    </select>
  </div>
</div>


<!-- Personality prompt -->
<div class="field">
  <label for="prompt">PERSONALITY PROMPT</label>

  <textarea
    id="prompt"
    class="textarea"
    bind:value={editSystemPrompt}
    placeholder="性格・口調を指示するシステムプロンプト"
    rows="6"
  ></textarea>
</div>

      <!-- Personality prompt -->
      <div class="field">
        <label for="prompt">PERSONALITY PROMPT</label>
          <textarea
          id="prompt"
          class="textarea"
          bind:value={editSystemPrompt}
          placeholder="性格・口調を指示するシステムプロンプト"
          rows="6"
            ></textarea>
                  </div>

      <div class="actions">
        <button class="secondary" type="button" onclick={close}>キャンセル</button>
        <button class="primary" type="button" onclick={save}>保存</button>
      </div>
    </div>
  </div>
{/if}

<style>
  .overlay {
    position: fixed;
    inset: 0;
    z-index: 1000;
    display: grid;
    place-items: center;
    background:
      radial-gradient(circle at 20% 20%, rgba(0, 255, 136, 0.08), transparent 35%),
      radial-gradient(circle at 80% 30%, rgba(0, 200, 255, 0.08), transparent 35%),
      rgba(4, 8, 20, 0.82);
    backdrop-filter: blur(12px);
    padding: 24px;
  }

  .panel {
    width: min(420px, 100%);
    max-height: 90vh;
    overflow-y: auto;
    border-radius: 20px;
    padding: 24px;
    color: #e8ecff;
    background:
      linear-gradient(165deg, rgba(12, 16, 36, 0.98), rgba(6, 10, 28, 0.98));
    border: 1px solid rgba(0, 255, 136, 0.2);
    box-shadow:
      0 0 0 1px rgba(0, 255, 136, 0.06) inset,
      0 0 32px rgba(0, 255, 136, 0.08),
      0 24px 48px rgba(0, 0, 0, 0.5);
  }

  .panel-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 16px;
  }

  .eyebrow {
    font-size: 11px;
    letter-spacing: 0.2em;
    color: rgba(0, 255, 136, 0.9);
    text-shadow: 0 0 12px rgba(0, 255, 136, 0.3);
  }

  .icon-close {
    width: 36px;
    height: 36px;
    border-radius: 10px;
    border: 1px solid rgba(0, 255, 136, 0.25);
    background: rgba(0, 255, 136, 0.06);
    color: #e8ecff;
    cursor: pointer;
    font-size: 14px;
  }

  .icon-close:hover {
    background: rgba(0, 255, 136, 0.12);
  }

  .field {
    margin-bottom: 20px;
  }

  .avatar-field {
    margin-bottom: 24px;
  }

  label {
    display: block;
    margin-bottom: 8px;
    font-size: 11px;
    letter-spacing: 0.16em;
    color: rgba(0, 255, 136, 0.85);
  }

  .avatar-upload-row {
    display: flex;
    align-items: center;
    gap: 16px;
  }

  .avatar-preview {
    width: 72px;
    height: 72px;
    border-radius: 999px;
    overflow: hidden;
    background: #0a0e22;
    border: 2px solid rgba(0, 255, 136, 0.3);
    flex-shrink: 0;
  }

  .avatar-preview img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  .avatar-initial {
    width: 100%;
    height: 100%;
    display: grid;
    place-items: center;
    font-weight: 700;
    font-size: 24px;
    color: rgba(0, 255, 136, 0.95);
  }

  .avatar-actions {
    flex: 1;
  }

  .upload-btn {
    display: inline-block;
    padding: 10px 16px;
    border-radius: 10px;
    border: 1px solid rgba(0, 255, 136, 0.35);
    background: rgba(0, 255, 136, 0.08);
    color: #e8ecff;
    font-size: 13px;
    cursor: pointer;
  }

  .upload-btn:hover {
    background: rgba(0, 255, 136, 0.14);
  }

  .upload-btn input {
    display: none;
  }

  .text-input {
    width: 100%;
    height: 48px;
    padding: 0 16px;
    border: 1px solid rgba(0, 255, 136, 0.25);
    background: rgba(0, 255, 136, 0.05);
    color: #e8ecff;
    border-radius: 12px;
    outline: none;
    box-sizing: border-box;
    font-size: 15px;
  }

  .text-input:hover,
  .text-input:focus {
    border-color: rgba(0, 255, 136, 0.45);
    background: rgba(0, 255, 136, 0.08);
  }

  .select-wrap {
    width: 100%;
  }

  select {
    width: 100%;
    height: 48px;
    padding: 0 16px;
    border: 1px solid rgba(0, 255, 136, 0.25);
    background: rgba(0, 255, 136, 0.05);
    color: #e8ecff;
    border-radius: 12px;
    outline: none;
    box-sizing: border-box;
    font-size: 15px;
    cursor: pointer;
  }

  select:hover,
  select:focus {
    border-color: rgba(0, 255, 136, 0.45);
    background: rgba(0, 255, 136, 0.08);
  }

  .textarea {
    width: 100%;
    min-height: 120px;
    padding: 12px 16px;
    border: 1px solid rgba(0, 255, 136, 0.25);
    background: rgba(0, 255, 136, 0.05);
    color: #e8ecff;
    border-radius: 12px;
    outline: none;
    box-sizing: border-box;
    font-size: 14px;
    line-height: 1.5;
    resize: vertical;
    font-family: inherit;
  }

  .textarea:hover,
  .textarea:focus {
    border-color: rgba(0, 255, 136, 0.45);
    background: rgba(0, 255, 136, 0.08);
  }

  .actions {
    display: flex;
    justify-content: flex-end;
    gap: 12px;
    margin-top: 24px;
  }

  .secondary {
    height: 44px;
    padding: 0 20px;
    border-radius: 12px;
    cursor: pointer;
    font-weight: 600;
    border: 1px solid rgba(0, 255, 136, 0.35);
    background: transparent;
    color: #e8ecff;
  }

  .secondary:hover {
    background: rgba(0, 255, 136, 0.1);
  }

  .primary {
    height: 44px;
    padding: 0 20px;
    border-radius: 12px;
    cursor: pointer;
    font-weight: 600;
    border: none;
    color: #0a0e22;
    background: linear-gradient(135deg, #00ff88, #00d4aa);
    box-shadow: 0 0 20px rgba(0, 255, 136, 0.25);
  }

  .primary:hover {
    background: linear-gradient(135deg, #00ff99, #00e0b8);
    box-shadow: 0 0 24px rgba(0, 255, 136, 0.35);
  }

  @media (max-width: 480px) {
    .panel {
      padding: 20px;
      border-radius: 16px;
    }
  }
  select option {
  background: #0f172a;
  color: #e5e7eb;
}

  .overlay{
position:fixed;
inset:0;
background:rgba(0,0,0,0.7);
display:flex;
align-items:center;
justify-content:center;
z-index:1000;
}

.modal{
width:320px;
background:#0f172a;
border:1px solid #1e293b;
border-radius:12px;
padding:18px;
display:flex;
flex-direction:column;
gap:10px;
box-shadow:0 10px 40px rgba(0,0,0,0.5);
}

.modal h2{
font-size:16px;
margin-bottom:8px;
color:#e2e8f0;
}

input,textarea{
background:#020617;
border:1px solid #334155;
border-radius:6px;
padding:8px;
color:#e2e8f0;
}

textarea{
resize:vertical;
min-height:80px;
}

.buttons{
display:flex;
justify-content:flex-end;
gap:8px;
margin-top:10px;
}

button{
background:#2563eb;
border:none;
border-radius:6px;
padding:6px 12px;
color:white;
cursor:pointer;
}

button:hover{
background:#1d4ed8;
}


</style>
