// Multi-agent discussion API endpoint

import { json } from '@sveltejs/kit';
import { DiscussionOrchestrator } from '$lib/discussion/orchestrator';
import type { StartDiscussionRequest, DiscussionResponse } from '$lib/discussion/types';

export async function POST({ request }) {
  try {
    const body = await request.json() as StartDiscussionRequest;

    // Validation
    if (!body.topic || body.topic.trim().length === 0) {
      return json(
        { success: false, error: "Topic is required" },
        { status: 400 }
      );
    }

    if (body.maxTurns && (body.maxTurns < 3 || body.maxTurns > 30)) {
      return json(
        { success: false, error: "maxTurns must be between 3 and 30" },
        { status: 400 }
      );
    }

    // Pass topic, maxTurns, and agentModels (per-agent AI model selection) to orchestrator → runAI
    const { topic, maxTurns, agentModels } = body;
    const orchestrator = new DiscussionOrchestrator();
    const discussion = await orchestrator.startDiscussion({ topic, maxTurns, agentModels });

    const response: DiscussionResponse = {
      success: true,
      discussion,
      isComplete: discussion.status === "completed",
    };

    return json(response);

  } catch (error) {
    console.error("Discussion error:", error);
    return json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error"
      },
      { status: 500 }
    );
  }
}
