// Speaker selection with anti-repetition logic

import type { PersonaKey } from './types';

export class SpeakerSelector {
  private speakers: PersonaKey[] = ["muryi", "risea", "menoa"];
  private lastSpeaker: PersonaKey | null = null;
  private secondLastSpeaker: PersonaKey | null = null;

  selectNextSpeaker(): PersonaKey {
    // Filter out invalid choices
    const validChoices = this.speakers.filter(speaker => {
      // No consecutive turns (A→A)
      if (speaker === this.lastSpeaker) return false;

      // No A→B→A patterns
      if (speaker === this.secondLastSpeaker && this.lastSpeaker !== null) {
        return false;
      }

      return true;
    });

    // If no valid choices (shouldn't happen with 3 agents), use any non-last
    if (validChoices.length === 0) {
      return this.speakers.find(s => s !== this.lastSpeaker) || this.speakers[0];
    }

    // Simple rotation among valid choices
    const nextSpeaker = validChoices[Math.floor(Math.random() * validChoices.length)];

    // Update history
    this.secondLastSpeaker = this.lastSpeaker;
    this.lastSpeaker = nextSpeaker;

    return nextSpeaker;
  }

  reset() {
    this.lastSpeaker = null;
    this.secondLastSpeaker = null;
  }
}
