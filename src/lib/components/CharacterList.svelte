<script lang="ts">

export type Character = {
  name: string
  avatar?: string
  model?: string
}

export type CharacterSettings = Record<string, Character>

let {
  characterSettings,
  MODEL_LABELS,
  getModelColorClass,
  onedit,
  onaddcharacter
}: {
  characterSettings: CharacterSettings
  MODEL_LABELS: Record<string, string>
  getModelColorClass: (model: string) => string
  onedit?: (key: string) => void
  onaddcharacter?: () => void
} = $props()

function handleEdit(key: string) {
  onedit?.(key)
}

function handleAdd() {
  onaddcharacter?.()
}

</script>

<div class="character-list-panel">
  {#each Object.entries(characterSettings) as [key, char]}
    <button
      type="button"
      class="character-row hoverable"
      onclick={() => handleEdit(key)}
    >
      <div class="avatar-list-circle">
        {#if char.avatar}
          <img src={char.avatar} alt={char.name} />
        {:else}
          <span>{char.name.slice(0, 1) || "?"}</span>
        {/if}
      </div>

      <div style="flex:1; min-width:0;">
        <div style="font-size:0.9rem; font-weight:600; color:#e0e0ee; text-align:left;">
          {char.name}
        </div>
        <div style="font-size:0.78rem; color:#9ca3af; text-align:left;">
          <span class="model-dot {getModelColorClass(char.model ?? '')}"></span>
            {MODEL_LABELS[char.model ?? ''] ?? char.model}
        </div>
      </div>
    </button>
  {/each}

  <button
    type="button"
    class="character-row"
    onclick={handleAdd}
    style="justify-content:center; border-bottom:none;"
  >
    <span style="font-size:0.9rem; font-weight:600; color:#a5b4fc;">
      ＋ 新しいキャラクター
    </span>
  </button>
</div>

<style>
  .avatar-list-circle {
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
  .avatar-list-circle img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }
</style>
