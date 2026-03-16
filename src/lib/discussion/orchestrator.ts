// Discussion orchestrator for 3-agent discussions

import { SpeakerSelector } from './speakerSelector';
import { runAI } from '../ai/aiRouter';
import { personas } from '../ai/personas';
import type { DiscussionState, DiscussionTurn, StartDiscussionRequest } from './types';

export class DiscussionOrchestrator {
  private selector = new SpeakerSelector();
  private agentModels?: Record<string, string>;

  async startDiscussion(request: StartDiscussionRequest): Promise<DiscussionState> {
    const { topic, maxTurns = 12, agentModels } = request;
    this.agentModels = agentModels;

    const discussion: DiscussionState = {
      id: `disc_${Date.now()}`,
      topic,
      turns: [],
      maxTurns,
      status: "active",
    };

    // Reset selector for new discussion
    this.selector.reset();

    // Run discussion turns
    for (let i = 0; i < maxTurns; i++) {
      const turn = await this.generateTurn(discussion, i + 1);
      discussion.turns.push(turn);
    }

    discussion.status = "completed";
    return discussion;
  }

  private async generateTurn(discussion: DiscussionState, turnNumber: number): Promise<DiscussionTurn> {
    // Select next speaker
    const speaker = this.selector.selectNextSpeaker();
    const persona = personas[speaker];

    // Build history context (last 8 turns)
    const recentHistory = discussion.turns.slice(-8);
    const historyForAI = recentHistory.map(t => ({
      speaker: t.displayName,
      text: t.text
    }));

    // Call AI router: each speaker uses their assigned model from agentModels[speaker], else persona default
    const result = await runAI({
      agent: speaker,
      model: this.agentModels?.[speaker] ?? persona.defaultModel,
      topic: discussion.topic,
      history: historyForAI
    });

    // Create turn
    const turn: DiscussionTurn = {
      turnNumber,
      speaker,
      displayName: persona.name,
      text: result.text,
      timestamp: new Date().toISOString(),
    };

    return turn;
  }
}
