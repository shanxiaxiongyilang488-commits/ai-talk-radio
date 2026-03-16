// Type definitions for multi-agent discussion system

export type PersonaKey = "muryi" | "risea" | "menoa";

export type DiscussionTurn = {
  turnNumber: number;
  speaker: PersonaKey;
  displayName: string;
  text: string;
  timestamp: string;
};

export type DiscussionState = {
  id: string;
  topic: string;
  turns: DiscussionTurn[];
  maxTurns: number;
  status: "active" | "completed" | "error";
};

export type StartDiscussionRequest = {
  topic: string;
  maxTurns?: number; // Default 12
  agentModels?: Record<PersonaKey, string>;
};

export type DiscussionResponse = {
  success: boolean;
  discussion?: DiscussionState;
  isComplete?: boolean;
  error?: string;
};
